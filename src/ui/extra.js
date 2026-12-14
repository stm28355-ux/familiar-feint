// 対戦・図鑑・記録の画面
import { FAMILIARS, FAMILIAR_ORDER, CHIPS, manaOf, bonusOrbs, C } from '../core/data.js';
import { decodeProgram, encodeProgram, cloneBoard, STRING_VERSION } from '../core/program.js';
import { MATCHES, MATCH, UNLOCKS, PEOPLE } from '../core/story.js';
import { chipIcon } from './chips.js';
import { DESC } from './desk.js';
import { paintFaces } from './story-ui.js';
import { drawFamiliar, poseOf } from './art.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s || '').replace(/[<>&"'`]/g, '');

export function createExtra(app) {
  const X = { book: 'fam', vs: { a: '', b: '' } };

  // ── 対戦：2つの文字列を貼って戦う ──
  X.renderVs = () => {
    const p = app.prog();
    if (!p.trainDone) { $('versus').innerHTML = '<div class="panel pad"><b>対戦</b><p class="hint">稽古6 に勝つと開く。</p></div>'; return; }
    if (!X.vs.a) X.vs.a = encodeProgram(app.fam, app.boards[app.fam]);
    const side = (k, title) => {
      const info = X.check(X.vs[k]);
      return `<div class="panel pad vs-side"><b>${title}</b>
        <textarea class="str" id="vs-${k}" placeholder="FF1-…">${esc(X.vs[k])}</textarea>
        ${k === 'a' ? '<div class="row"><button class="btn" id="vs-mine">今の机の術式を入れる</button></div>' : '<div class="row"><button class="btn" id="vs-swap">左右を入れ替える</button></div>'}
        <div class="vs-info">${info.html}</div></div>`;
    };
    const A = X.check(X.vs.a);
    const B = X.check(X.vs.b);
    const ok = A.ok && B.ok;
    const rule = ok && (A.mana > C.MANA_LIMIT || B.mana > C.MANA_LIMIT) ? 'unlimited' : 'normal';
    $('versus').innerHTML = `<div class="vs-head"><b>対戦</b><span class="hint">文字列を2つ貼ると、同じ決まりで戦う。同じ2つの文字列は、何度見ても同じ試合になる。</span></div>
      <div class="vs-grid">${side('a', 'あなた（左）')}${side('b', '相手（右）')}</div>
      <div class="row" style="justify-content:center"><span class="rule ${rule}">${ok ? (rule === 'normal' ? '通常（魔力の上限 100）' : 'アンリミテッド（上限を超えた術式がある。気力は両方 +4）') : '2つとも正しい文字列を入れる'}</span>
      <button class="btn primary" id="vs-go" ${ok ? '' : 'disabled title="左右の両方に、正しい術式の文字列を入れると押せる"'}>▷ 戦う</button></div>`;
    paintFaces($('versus'));
    ['a', 'b'].forEach((k) => { $(`vs-${k}`).oninput = (e) => { X.vs[k] = e.target.value.trim(); X.renderVs(); $(`vs-${k}`).focus(); }; });
    $('vs-mine').onclick = () => { X.vs.a = encodeProgram(app.fam, app.boards[app.fam]); X.renderVs(); };
    $('vs-swap').onclick = () => { [X.vs.a, X.vs.b] = [X.vs.b, X.vs.a]; X.renderVs(); };
    if (ok) $('vs-go').onclick = () => {
      const spec = (I) => ({ fam: I.d.famId, board: cloneBoard(I.d.board), name: I.d.board.name || '術式', bonus: bonusOrbs(I.d.famId, I.d.board.size, rule) });
      app.fightStory = null;
      app.fightVs = true;
      app.launch({ ...spec(A), you: false }, spec(B));
    };
  };
  X.check = (s) => {
    if (!s) return { ok: false, html: '<span class="hint">まだ空</span>' };
    try {
      const d = decodeProgram(s);
      const mana = manaOf(d.famId, d.board.size);
      const f = FAMILIARS[d.famId];
      const old = d.version !== STRING_VERSION ? '<div class="warn">版が違う文字列。今の決まりで戦う</div>' : '';
      return { ok: true, d, mana, html: `<div class="row"><canvas width="44" height="44" data-famicon="${d.famId}"></canvas><div><b>${f.name}</b>「${esc(d.board.name) || '術式'}」<br><small>${d.board.size}×${d.board.size}・魔力 ${mana}${mana > C.MANA_LIMIT ? '（上限を超える）' : ''}</small></div></div>${old}` };
    } catch (e) {
      return { ok: false, html: `<div class="warn">${esc(e.message)}</div>` };
    }
  };

  // ── 図鑑：使い魔と紋 ──
  X.renderBook = () => {
    const p = app.prog();
    const tabs = `<div class="seg"><button data-book="fam" class="${X.book === 'fam' ? 'on' : ''}">使い魔</button><button data-book="chip" class="${X.book === 'chip' ? 'on' : ''}">紋</button></div>`;
    let body = '';
    if (X.book === 'fam') {
      body = `<div class="book-grid">${FAMILIAR_ORDER.map((id) => {
        const f = FAMILIARS[id];
        const have = p.owned.includes(id);
        const from = MATCHES.find((m) => m.gives === id);
        return `<div class="book-card${have ? '' : ' off'}" style="--fc:${f.color}"><canvas width="96" height="96" data-famicon="${id}" ${have ? '' : 'data-shadow="1"'}></canvas>
          <div><b>${f.name}</b><small>${f.style}</small>
          <div class="hint" style="margin:2px 0">魔力 ${f.mana}・体力 ${f.hp}・気力 ${f.orbs}玉</div>
          <ul>${f.sp.map((m, k) => `<li><b>${k + 1} ${m.name}</b> ${m.short}</li>`).join('')}</ul>
          ${have ? '' : `<span class="tag gift">もらえる：${from ? from.title : '最初から'}</span>`}</div></div>`;
      }).join('')}</div>`;
    } else {
      const when = {};
      for (const [k, list] of Object.entries(UNLOCKS)) for (const c of list) when[c] = k === 'start' ? '最初から' : MATCH[k] ? `${MATCH[k].title}の後` : k;
      for (const m of MATCHES) for (const c of m.teach || []) when[c] = `${m.title}で教わる`;
      body = `<div class="chip-book">${Object.keys(CHIPS).map((k) => {
        const open = p.chips.has(k);
        return `<div class="chip-row${open ? '' : ' off'}">${open ? chipIcon({ t: k, v: 0 }, app.fam, 36) : '<span class="lock">？</span>'}<div><b>${CHIPS[k].name}</b>${CHIPS[k].vals ? `<small>（${CHIPS[k].vals.join('・')}）</small>` : ''}<div class="hint" style="margin:0">${open ? DESC[k] || '' : when[k] || ''}</div></div></div>`;
      }).join('')}</div>`;
    }
    $('book').innerHTML = `<div class="vs-head"><b>図鑑</b>${tabs}</div>${body}`;
    $('book').querySelectorAll('[data-book]').forEach((b) => { b.onclick = () => { X.book = b.dataset.book; sfx.click(); X.renderBook(); }; });
    paintFaces($('book'));
    shadowize($('book'));
  };

  // ── 記録（増えると嬉しい数だけ） ──
  X.renderRec = () => {
    const r = app.rec;
    const stars = Object.values(app.story.stars).reduce((s, v) => s + v, 0);
    const tile = (n, lab) => `<div class="rec-tile"><b>${n}</b><span>${lab}</span></div>`;
    $('records').innerHTML = `<div class="vs-head"><b>記録</b></div>
      <div class="rec-grid">${tile(r.storyWins, '物語で勝った回数')}${tile(r.vsWins, '対戦で勝った回数')}${tile(r.maxCombo, '最大のつなぎ')}${tile(r.fastest ? `${r.fastest}秒` : '―', '一番速く倒した')}${tile(`${stars} / ${MATCHES.length * 3}`, '集めた★')}</div>
      <h3 class="map-row-h">使い魔ごとの勝ち</h3><div class="rec-fam">${FAMILIAR_ORDER.filter((id) => app.prog().owned.includes(id)).map((id) => `<div class="row"><canvas width="40" height="40" data-famicon="${id}"></canvas><b>${FAMILIARS[id].name}</b><span>${r.famWins[id] || 0} 勝</span></div>`).join('')}</div>`;
    paintFaces($('records'));
  };

  return X;
}

// 持っていない使い魔は影で出す
function shadowize(root) {
  root.querySelectorAll('canvas[data-shadow]').forEach((cv) => {
    const c = cv.getContext('2d');
    c.save();
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#0c0a16';
    c.fillRect(0, 0, cv.width, cv.height);
    c.restore();
  });
}
