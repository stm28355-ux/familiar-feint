// 物語の画面：地図・ひとこと・この試合の机の札・結果の★と開いた物
import { MATCHES, MATCH, PEOPLE, UNLOCKS, progressOf, starsOf, REMATCH_IDS, rematchOf, matchOf } from '../core/story.js';
import { STORY_ANSWERS } from '../core/story-answers.js';
import { FAMILIARS, CHIPS, manaOf, bonusOrbs } from '../core/data.js';
import { cloneBoard, decodeProgram } from '../core/program.js';
import { drawFace, drawFamiliar, poseOf, PLACE_OF, drawStage } from './art.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const KIND = { t: '稽古', m: 'メイン', s: 'サイド', r: '本気' };

export function faceCanvas(who, size = 56) {
  return `<canvas class="face" width="${size}" height="${size}" data-face="${who}"></canvas>`;
}
export function paintFaces(root = document) {
  root.querySelectorAll('canvas[data-face]').forEach((cv) => {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#2a2540';
    c.fillRect(0, 0, cv.width, cv.height);
    drawFace(c, PEOPLE[cv.dataset.face], 0, 0, cv.width);
  });
  root.querySelectorAll('canvas[data-famicon]').forEach((cv) => {
    const c = cv.getContext('2d');
    const id = cv.dataset.famicon;
    c.clearRect(0, 0, cv.width, cv.height);
    const k = Math.min(cv.width, cv.height) / 80;
    if (cv.dataset.place) drawStage(c, cv.width, cv.height, Math.round(cv.height * 0.86), 0, cv.dataset.place);
    drawFamiliar(c, id, poseOf({ mode: 'idle' }, 0, id), cv.width / 2, (cv.dataset.place ? 76 : 74) * k, (id === 'golem' || id === 'knight' || id === 'tree' ? 1.1 : 1.25) * k, cv.dataset.place ? -1 : 1);
  });
}

export function createStory(app) {
  const S = {};

  // ── 地図 ──
  S.render = () => {
    const p = app.prog();
    const card = (m) => {
      const open = m.kind === 'r' ? p.cleared : p.open.includes(m.id);
      const stars = app.story.stars[m.id] || 0;
      const who = PEOPLE[m.who];
      const reward = m.gives ? `<span class="tag gift">もらえる：${FAMILIARS[m.gives].name}</span>` : '';
      const opens = UNLOCKS[m.id] ? `<span class="tag">開く：${UNLOCKS[m.id].map((k) => CHIPS[k].name).join('・')}</span>` : '';
      return `<button class="mcard k-${m.kind}${open ? '' : ' locked'}${stars ? ' won' : ''}" data-match="${m.id}" ${open ? '' : 'disabled'}>
        <div class="mc-top">${open ? faceCanvas(m.who, 44) : '<span class="lock">？</span>'}<div><small>${m.kind === 'r' ? KIND.r : m.title.split(' ')[0]}</small><b>${open ? m.title.replace(/^(稽古|メイン|サイド|本気：)\d? ?/, '') : '……'}</b><small>${open ? who.name : ''}</small></div></div>
        <div class="mc-bot">${open ? `<canvas class="mc-place" width="104" height="44" data-famicon="${m.opp.fam}" data-place="${PLACE_OF[m.who]}"></canvas>` : ''}<span class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span><span class="mana-lim">魔力 ${m.mana}</span></div>
        ${open ? `<div class="mc-tags">${reward}${opens}</div>` : ''}
      </button>`;
    };
    const t = MATCHES.filter((m) => m.kind === 't');
    const mains = MATCHES.filter((m) => m.kind === 'm');
    const sides = MATCHES.filter((m) => m.kind === 's');
    const total = Object.values(app.story.stars).reduce((s, v) => s + v, 0);
    const rem = REMATCH_IDS.map(rematchOf);
    const maxStars = (MATCHES.length + (p.cleared ? rem.length : 0)) * 3;
    $('map').innerHTML = `
      <div class="map-head"><div><b>物語</b><span class="hint">勝つと紋・盤・使い魔が増える。負けても何もなくならない。</span></div>
        <div class="map-stat">集めた★ <b>${total}</b> / ${maxStars}　使い魔 <b>${p.owned.length}</b> / 10　渡せる魔力 <b>${p.mana}</b></div></div>
      <h3 class="map-row-h">稽古（師匠ハルマ）</h3><div class="map-row">${t.map(card).join('')}</div>
      <h3 class="map-row-h">メイン（学院の術師たち）</h3><div class="map-row">${mains.map(card).join('')}</div>
      <h3 class="map-row-h">サイド（勝つと使い魔がもらえる）</h3><div class="map-row">${sides.map(card).join('')}</div>
      ${p.cleared ? `<div class="clear-box"><b>クリア！</b> 全員と本気で再戦できる（すべての使い魔・魔力100）。試し場では AI の術式とも戦える。対戦では文字列を貼って戦える。</div><h3 class="map-row-h">本気の再戦</h3><div class="map-row">${rem.map(card).join('')}</div>` : ''}`;
    paintFaces($('map'));
    $('map').querySelectorAll('[data-match]').forEach((b) => { b.onclick = () => S.choose(b.dataset.match); });
  };

  // 試合を選ぶ → ひとこと → 机へ
  S.choose = (id) => {
    const m = matchOf(id);
    app.ctx = { match: id };
    const p = app.prog();
    if (!p.owned.includes(app.fam)) app.fam = 'fox';
    sfx.click();
    S.talk(m.who, m.talk, () => { app.show('desk'); });
  };

  // ── ひとこと（押すと次へ） ──
  S.talk = (who, lines, done) => {
    let i = 0;
    const step = () => {
      if (i >= lines.length) { app.closeModal(); if (done) done(); return; }
      const P = PEOPLE[who];
      app.modal(P.name, `<div class="talk">${faceCanvas(who, 96)}<div><small>${P.role}</small><p>${lines[i]}</p><div class="row" style="justify-content:flex-end"><button class="btn primary" id="talk-next">${i === lines.length - 1 ? 'わかった' : '次へ'}</button></div></div></div>`);
      paintFaces($('modal-body'));
      $('talk-next').onclick = () => { i++; sfx.click(); step(); };
      $('talk-next').focus();
    };
    step();
  };

  // ── 机の右上の札（この試合） ──
  S.matchPanel = () => {
    const id = app.ctx && app.ctx.match;
    if (!id) return '';
    const m = matchOf(id);
    const P = PEOPLE[m.who];
    const issues = S.issues();
    const stars = app.story.stars[id] || 0;
    return `<div class="match-card">${faceCanvas(m.who, 48)}<div><small>${KIND[m.kind]}・${P.name}</small><b>${m.title}</b>
      <div class="hint" style="margin:2px 0">相手：${FAMILIARS[m.opp.fam].name}（${m.opp.board.name}・${m.opp.board.size}×${m.opp.board.size}）　渡せる魔力 ${m.mana}</div>
      <div class="hint" style="margin:0">★ 勝つ／体力を半分以上残す／魔力 ${m.star3} 以下で勝つ　<span class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span></div></div></div>
      ${issues.length ? `<div class="warn">${issues.join('<br>')}</div>` : ''}
      <div class="row"><button class="btn primary" id="m-go" ${issues.length ? 'disabled' : ''}>▷ この試合に挑む</button><button class="btn" id="m-ans">お手本</button><button class="btn" id="m-map">地図へ</button></div>`;
  };
  S.bindPanel = () => {
    const go = $('m-go');
    if (!go) return;
    paintFaces($('side'));
    go.onclick = () => S.start();
    $('m-map').onclick = () => { app.ctx = null; app.show('map'); };
    $('m-ans').onclick = () => S.answer();
  };

  // 今の机で挑めない理由
  S.issues = () => {
    const id = app.ctx && app.ctx.match;
    if (!id) return [];
    const m = matchOf(id);
    const p = app.prog();
    const bd = app.boards[app.fam];
    const out = [];
    if (!p.owned.includes(app.fam)) out.push(`${FAMILIARS[app.fam].name}はまだ持っていない`);
    const used = manaOf(app.fam, bd.size);
    if (used > m.mana) out.push(`魔力が ${used - m.mana} 多い（${used} / ${m.mana}）。小さい盤か、軽い使い魔に`);
    if (!p.sizes.includes(bd.size)) out.push(`${bd.size}×${bd.size} の盤はまだ使えない`);
    const now = app.chipsNow();
    const locked = [...new Set(bd.cells.filter(Boolean).map((c) => c.t))].filter((t) => !now.has(t));
    if (locked.length) out.push(`まだ開いていない紋がある：${locked.map((t) => CHIPS[t].name).join('・')}`);
    return out;
  };

  S.start = () => {
    const m = matchOf(app.ctx.match);
    const bd = cloneBoard(app.boards[app.fam]);
    const a = { fam: app.fam, board: bd, name: bd.name || 'あなたの術式', you: true, bonus: bonusOrbs(app.fam, bd.size, 'normal', m.mana) };
    const b = { fam: m.opp.fam, board: cloneBoard(m.opp.board), name: `${PEOPLE[m.who].name}の${m.opp.board.name}`, hp: m.opp.hp, who: PEOPLE[m.who].name.replace(/^.*の/, ''), bonus: bonusOrbs(m.opp.fam, m.opp.board.size, 'normal', m.mana), place: PLACE_OF[m.who] };
    app.fightStory = { id: m.id, mana: manaOf(app.fam, bd.size) };
    app.launch(a, b);
  };

  // お手本を机に写す（今の盤は戻せる）
  S.answer = () => {
    const m = matchOf(app.ctx.match);
    const src = m.kind === 'r' ? null : m.answer ? { fam: m.answer.fam, board: m.answer.board } : STORY_ANSWERS[m.id] ? decodeProgram(STORY_ANSWERS[m.id]) : null;
    if (!src) { app.toast('本気の再戦にお手本はない'); return; }
    app.modal('お手本', `<p>この試合に勝てる術式の一つを、灯り狐の盤に写す。今の盤は Ctrl+Z で戻せる。</p><p class="hint">自分で考えたいときは閉じる。</p><div class="row" style="justify-content:center"><button class="btn primary" id="ans-ok">写す</button><button class="btn" id="ans-no">閉じる</button></div>`);
    $('ans-no').onclick = () => app.closeModal();
    $('ans-ok').onclick = () => {
      app.closeModal();
      app.fam = src.fam || 'fox';
      app.desk.pushUndo();
      const bd = cloneBoard(src.board);
      bd.name = 'お手本';
      app.boards[app.fam] = bd;
      app.save();
      app.desk.render();
      app.toast('お手本を写した');
    };
  };

  // ── 試合の後：★・開いた物・ひとこと ──
  S.result = (st) => {
    const f = app.fightStory;
    if (!f) return '';
    app.fightStory = null;
    const m = matchOf(f.id);
    const before = app.prog();
    const res = { winner: st.winner, hpPct: st.fighters.map((x) => Math.round((100 * x.hp) / x.maxHp)) };
    const got = starsOf(m, res, f.mana);
    const old = app.story.stars[m.id] || 0;
    if (got > old) app.story.stars[m.id] = got;
    app.record(st, 'story');
    app.save();
    const after = app.prog();
    const news = [];
    if (got > 0 && !old) {
      const chips = [...after.chips].filter((c) => !before.chips.has(c));
      if (chips.length) news.push(`新しい紋：${chips.map((c) => CHIPS[c].name).join('・')}`);
      const fams = after.owned.filter((x) => !before.owned.includes(x));
      if (fams.length) news.push(`新しい使い魔：${fams.map((x) => FAMILIARS[x].name).join('・')}`);
      const sizes = after.sizes.filter((x) => !before.sizes.includes(x));
      if (sizes.length) news.push(`新しい盤：${sizes.map((x) => `${x}×${x}`).join('・')}`);
      if (after.mana > before.mana) news.push(`渡せる魔力：${before.mana} → ${after.mana}`);
      const opened = after.open.filter((x) => !before.open.includes(x));
      if (opened.length) news.push(`新しい試合：${opened.map((x) => MATCH[x].title).join('・')}`);
    }
    S.afterTalk = got > 0 && !old ? m : null;
    const line = (ok, text) => `<li class="${ok ? 'ok' : ''}">${ok ? '★' : '☆'} ${text}</li>`;
    return `<div class="story-res"><ul class="star-list">${line(got >= 1, '勝つ')}${line(got >= 1 && res.hpPct[0] >= 50, '体力を半分以上残して勝つ')}${line(got >= 1 && f.mana <= m.star3, `魔力 ${m.star3} 以下で勝つ（今 ${f.mana}）`)}</ul>
      ${news.length ? `<div class="news">${news.map((n) => `<div>${n}</div>`).join('')}</div>` : got ? '' : '<p class="hint">負けても何もなくならない。相手の動きの帯と、光った紋を見直そう。行き詰まったら「お手本」。</p>'}</div>`;
  };
  S.afterResult = () => {
    const m = S.afterTalk;
    S.afterTalk = null;
    if (!m) return false;
    S.talk(m.who, m.after, () => {
      if (m.gives) {
        app.modal('使い魔がなかまになった', `<div class="talk"><canvas width="96" height="96" data-famicon="${m.gives}"></canvas><div><b>${FAMILIARS[m.gives].name}</b><p>${FAMILIARS[m.gives].style}。術式の机の上の列で選べる。</p><div class="row" style="justify-content:flex-end"><button class="btn primary" id="gift-ok">地図へ</button></div></div></div>`);
        paintFaces($('modal-body'));
        $('gift-ok').onclick = () => { app.closeModal(); app.ctx = null; app.show('map'); };
      } else { app.ctx = null; app.show('map'); }
    });
    return true;
  };

  return S;
}
