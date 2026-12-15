// 物語の画面：地図・ひとこと・この試合の机の札・結果の★と開いた物
import { MATCHES, MATCH, PEOPLE, UNLOCKS, progressOf, starsOf, REMATCH_IDS, rematchOf, matchOf } from '../core/story.js';
import { STORY_ANSWERS } from '../core/story-answers.js';
import { FAMILIARS, CHIPS, manaOf, bonusOrbs } from '../core/data.js';
import { cloneBoard, decodeProgram } from '../core/program.js';
import { drawFace, drawFamiliar, poseOf, PLACE_OF, drawStage } from './art.js';
import { sfx } from './audio.js';
import { drawWorld, NODE_POS } from './world.js';

// 勝つと使えるようになる盤の大きさ（core/audit.js の sizesAt と同じ）
const BOARD_OPEN = { m2: '7×7 の盤', m4: '9×9 の盤' };

const $ = (id) => document.getElementById(id);
const KIND = { t: '稽古', m: 'メイン', s: 'サイド', r: '本気' };

// place を渡すと、その人の試合の場を後ろに描く
export function faceCanvas(who, size = 56, place = '') {
  return `<canvas class="face" width="${size}" height="${size}" data-face="${who}"${place ? ` data-bg="${place}"` : ''}></canvas>`;
}
export function paintFaces(root = document) {
  root.querySelectorAll('canvas[data-face]').forEach((cv) => {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    if (cv.dataset.bg) drawStage(c, cv.width, cv.height, Math.round(cv.height * 0.92), 0, cv.dataset.bg);
    else { c.fillStyle = '#2a2540'; c.fillRect(0, 0, cv.width, cv.height); }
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

  // ── 地図：夜の学院のまわりの絵の上に試合を置く。右の札で選んだ試合を見て挑む ──
  S.sel = null;
  S.layer = 'story';
  let raf = 0, tick = 0;
  const isOpen = (m, p) => (m.kind === 'r' ? p.cleared : p.open.includes(m.id));
  const listOf = (p) => (S.layer === 'rematch' && p.cleared ? REMATCH_IDS.map(rematchOf) : MATCHES);
  // 次に遊ぶ試合（開いていて★がまだ無い一番はじめ。なければ最後に開いた試合）
  const nextOf = (list, p) => list.find((m) => isOpen(m, p) && !app.story.stars[m.id]) || [...list].reverse().find((m) => isOpen(m, p)) || list[0];
  const starsHtml = (n) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  const posOf = (m) => NODE_POS[m.base || m.id];

  S.render = () => {
    const p = app.prog();
    if (!p.cleared) S.layer = 'story';
    const list = listOf(p);
    if (!S.sel || !list.some((m) => m.id === S.sel)) S.sel = nextOf(list, p).id;
    // ★は物語（20試合・60）と本気の再戦（14試合・42）を分けて数える（記録の画面と同じ）
    const total = MATCHES.reduce((a, m) => a + (app.story.stars[m.id] || 0), 0);
    const maxStars = MATCHES.length * 3;
    const rTotal = REMATCH_IDS.reduce((a, id) => a + (app.story.stars['r-' + id] || 0), 0);
    const node = (m) => {
      const open = isOpen(m, p);
      const stars = app.story.stars[m.id] || 0;
      const [x, y] = posOf(m);
      const base = m.base ? MATCH[m.base] : m;
      const label = base.kind === 's' ? base.title.split(' ')[1] : base.title.split(' ')[0];
      const nextUp = open && !stars;
      return `<button class="node k-${m.kind}${open ? '' : ' locked'}${stars ? ' won' : ''}${nextUp ? ' next' : ''}${m.id === S.sel ? ' sel' : ''}" data-match="${m.id}" style="left:${x}%;top:${y}%" title="${open ? m.title : 'まだ開いていない'}">
        <span class="nd-ring">${open ? faceCanvas(m.who, 40) : '<span class="lock">？</span>'}${m.gives && open && !stars ? '<span class="nd-gift" title="勝つと使い魔がもらえる">✦</span>' : ''}</span>
        <span class="nd-lab">${label}</span>${open ? starsHtml(stars) : ''}</button>`;
    };
    const links = [];
    for (const m of list) for (const o of (m.kind === 'r' ? [] : m.open)) links.push([NODE_POS[o], NODE_POS[m.id], isOpen(m, p)]);
    $('map').innerHTML = `
      <div class="map-left"><div class="map-world" id="map-world"><canvas id="world-cv" width="480" height="300"></canvas>${list.map(node).join('')}</div></div>
      <aside class="map-side">
        <div class="ms-head"><b>物語</b><span class="ms-stat">★ <b>${total}</b> / ${maxStars}${p.cleared ? `　本気 ★ <b>${rTotal}</b> / ${REMATCH_IDS.length * 3}` : ''}　使い魔 <b>${p.owned.length}</b> / 10</span></div>
        ${p.cleared ? `<div class="seg ms-layer"><button data-layer="story" class="${S.layer === 'story' ? 'on' : ''}">物語</button><button data-layer="rematch" class="${S.layer === 'rematch' ? 'on' : ''}">本気の再戦</button></div>` : ''}
        <div id="ms-detail"></div>
        <div class="ms-legend"><span><i class="lg k-t"></i>稽古</span><span><i class="lg k-m"></i>メイン</span><span><i class="lg k-s"></i>サイド</span>${p.cleared ? '<span><i class="lg k-r"></i>本気</span>' : ''}<span><b class="nd-gift-s">✦</b>使い魔がもらえる</span></div>
      </aside>`;
    S.links = links;
    S.detail();
    paintFaces($('map'));
    $('map').querySelectorAll('[data-match]').forEach((b) => {
      // 1回押すと選ぶ。選んでいる点をもう一度押すか、右の「挑む」で始める（会話が出るだけなので、押しまちがえても戻れる）
      b.onclick = () => { if (b.disabled) return; if (S.sel === b.dataset.match) { if (isOpen(matchOf(b.dataset.match), app.prog())) S.choose(b.dataset.match); return; } S.sel = b.dataset.match; sfx.click(); $('map').querySelectorAll('.node').forEach((n) => n.classList.toggle('sel', n === b)); S.detail(); };
      b.ondblclick = () => { if (isOpen(matchOf(b.dataset.match), app.prog())) S.choose(b.dataset.match); };
    });
    $('map').querySelectorAll('[data-layer]').forEach((b) => { b.onclick = () => { S.layer = b.dataset.layer; S.sel = null; sfx.click(); S.render(); }; });
    S.fit();
    if (!raf) raf = requestAnimationFrame(S.paint);
  };

  // 右の札：選んだ試合
  S.detail = () => {
    const box = $('ms-detail');
    if (!box) return;
    const p = app.prog();
    const m = matchOf(S.sel);
    const open = isOpen(m, p);
    const who = PEOPLE[m.who];
    const stars = app.story.stars[m.id] || 0;
    if (!open) {
      const need = m.open.map((o) => MATCH[o].title).join('・');
      box.innerHTML = `<div class="ms-card locked"><div class="ms-place lockbg"><span class="lock big">？</span></div><small>${KIND[m.kind]}</small><b class="ms-title">まだ開いていない</b><p class="hint">${need} に勝つと開く。</p></div>`;
      return;
    }
    const reward = m.gives ? (p.owned.includes(m.gives) ? `<span class="tag got">✦ なかま：${FAMILIARS[m.gives].name}</span>` : `<span class="tag gift">✦ もらえる：${FAMILIARS[m.gives].name}</span>`) : '';
    // 勝つと開く物：紋と盤の大きさ（開いた後は「開いた」）
    const opensList = [...(UNLOCKS[m.id] || []).map((k) => CHIPS[k].name), ...(BOARD_OPEN[m.id] ? [BOARD_OPEN[m.id]] : [])];
    const opens = opensList.length ? `<span class="tag${stars ? ' got' : ''}">${stars ? '開いた' : '開く'}：${opensList.join('・')}</span>` : '';
    const row = (ok, text) => `<li class="${ok ? 'ok' : ''}">${ok ? '★' : '☆'} ${text}</li>`;
    box.innerHTML = `<div class="ms-card k-${m.kind}">
      <canvas class="ms-place" width="300" height="120" data-famicon="${m.opp.fam}" data-place="${PLACE_OF[m.who]}"></canvas>
      <div class="ms-who">${faceCanvas(m.who, 56, PLACE_OF[m.who])}<div><small>${KIND[m.kind]}・${who.role}</small><b class="ms-title">${m.title.replace(/^(稽古|メイン|サイド|本気：)\d? ?/, '')}</b><small>${who.name}</small></div></div>
      <div class="ms-opp"><canvas width="44" height="44" data-famicon="${m.opp.fam}"></canvas><div><small>相手の使い魔</small><b>${FAMILIARS[m.opp.fam].name}</b><span>${FAMILIARS[m.opp.fam].style}・体力 ${m.opp.hp || FAMILIARS[m.opp.fam].hp}</span></div></div>
      <ul class="ms-stars">${row(stars >= 1, '勝つ')}${row(stars >= 2, '体力を半分以上残して勝つ')}${row(stars >= 3, `魔力 ${m.star3} 以下で勝つ`)}</ul>
      <div class="ms-mana">あなたが渡せる魔力 <b>${m.mana}</b>${manaOf(m.opp.fam, m.opp.board.size) > m.mana ? `<small>相手は ${manaOf(m.opp.fam, m.opp.board.size)}（上限に縛られない）</small>` : ''}</div>
      ${reward || opens ? `<div class="mc-tags">${reward}${opens}</div>` : ''}
      <button class="btn primary ms-go" id="ms-go">▷ 挑む（話を聞いて机へ）</button></div>`;
    paintFaces(box);
    $('ms-go').onclick = () => S.choose(m.id);
  };

  // 地図の絵を、左の欄に収まる 16:10 の大きさにする
  S.fit = () => {
    const left = document.querySelector('.map-left');
    const w = document.getElementById('map-world');
    if (!left || !w) return;
    const r = left.getBoundingClientRect();
    const k = Math.min(r.width / 16, r.height / 10);
    w.style.width = `${Math.floor(k * 16)}px`;
    w.style.height = `${Math.floor(k * 10)}px`;
  };
  window.addEventListener('resize', () => { if (app.screen === 'map') S.fit(); });

  // 絵は地図を開いている間だけ動かす（30コマ/秒）
  S.paint = () => {
    raf = 0;
    const cv = document.getElementById('world-cv');
    if (app.screen !== 'map' || !cv) return;
    tick++;
    if (tick % 2 === 0) drawWorld(cv.getContext('2d'), cv.width, cv.height, tick / 2, S.links || []);
    raf = requestAnimationFrame(S.paint);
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
      // ×・Esc・窓の外で閉じたら、残りの文を飛ばして続き（机へ・なかまの知らせ・地図へ）に進む
      app.modal(P.name, `<div class="talk">${faceCanvas(who, 96, PLACE_OF[who])}<div><small>${P.role}</small><p class="bubble">${lines[i]}</p><div class="row" style="justify-content:flex-end"><button class="btn primary" id="talk-next">${i === lines.length - 1 ? 'わかった' : '次へ'}</button></div></div></div>`, () => { if (done) done(); });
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
      <div class="hint" style="margin:2px 0">相手：${FAMILIARS[m.opp.fam].name}（${m.opp.board.name}・${m.opp.board.size}×${m.opp.board.size}・魔力 ${manaOf(m.opp.fam, m.opp.board.size)}）　あなたが渡せる魔力 ${m.mana}${manaOf(m.opp.fam, m.opp.board.size) > m.mana ? '（相手は上限に縛られない）' : ''}</div>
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

  // 物語の試合を始める（挑めない理由があれば机へ戻して知らせる）。「もう一度」や上の「試合」からもここを通す
  S.tryStart = () => {
    const is = S.issues();
    if (is.length) { app.toast(is[0]); app.show('desk'); return false; }
    S.start();
    return true;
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
      ${news.length ? `<div class="news">${news.map((n) => `<div>${n}</div>`).join('')}</div>` : got ? '' : `<p class="hint">${res.winner < 0 ? '引き分けは勝ちにならない。60秒のうちに倒すか、体力の割合で上回ろう。' : '負けても何もなくならない。'}相手の動きの帯と、光った紋を見直そう。行き詰まったら「お手本」。</p>`}</div>`;
  };
  S.afterResult = () => {
    const m = S.afterTalk;
    S.afterTalk = null;
    if (!m) return false;
    S.talk(m.who, m.after, () => {
      if (m.gives) {
        const toMap = () => { app.ctx = null; app.show('map'); };
        app.modal('使い魔がなかまになった', `<div class="talk"><canvas width="96" height="96" data-famicon="${m.gives}"></canvas><div><b>${FAMILIARS[m.gives].name}</b><p>${FAMILIARS[m.gives].style}。術式の机の上の列で選べる。</p><div class="row" style="justify-content:flex-end"><button class="btn primary" id="gift-ok">地図へ</button></div></div></div>`, toMap);
        paintFaces($('modal-body'));
        $('gift-ok').onclick = () => { app.closeModal(); toMap(); };
      } else { app.ctx = null; app.show('map'); }
    });
    return true;
  };

  return S;
}
