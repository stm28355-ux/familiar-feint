// 対戦・図鑑・記録の画面
import { FAMILIARS, FAMILIAR_ORDER, CHIPS, manaOf, bonusOrbs, C } from '../core/data.js';
import { decodeProgram, encodeProgram, cloneBoard, STRING_VERSION } from '../core/program.js';
import { MATCHES, MATCH, UNLOCKS, PEOPLE } from '../core/story.js';
import { chipIcon } from './chips.js';
import { DESC, defaultVal } from './desk.js';
import { paintFaces } from './story-ui.js';
import { drawFamiliar, poseOf, drawStage, drawProj, drawMoveFx } from './art.js';
import { createFight, stepFight, actPhase } from '../core/fight.js';
import { parseGrid } from '../core/program.js';
import { sfx } from './audio.js';
import { BOTS } from '../core/bots.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s || '').replace(/[<>&"'`]/g, '');

export function createExtra(app) {
  const X = { book: 'fam', vs: { a: '', b: '' }, see: null };

  // ── 対戦：2つの文字列を貼って戦う ──
  X.renderVs = () => {
    const p = app.prog();
    if (!p.trainDone) { $('versus').innerHTML = '<div class="panel pad"><b>対戦</b><p class="hint">稽古6 に勝つと開く。</p></div>'; return; }
    if (!X.vs.a) X.vs.a = encodeProgram(app.fam, app.boards[app.fam]);
    const side = (k, title) => {
      const info = X.check(X.vs[k]);
      return `<div class="panel pad vs-side"><b>${title}</b>
        <textarea class="str" id="vs-${k}" placeholder="FF1-…">${esc(X.vs[k])}</textarea>
        ${k === 'a' ? '<div class="row"><button class="btn" id="vs-mine">今の机の術式を入れる</button><button class="btn" data-saved="a">保存した術式を入れる</button></div>' : '<div class="row"><button class="btn" data-saved="b">保存した術式を入れる</button><button class="btn" id="vs-bot">AI の見本を入れる</button><button class="btn" id="vs-swap">左右を入れ替える</button></div>'}
        <div class="vs-info">${info.html}</div></div>`;
    };
    const A = X.check(X.vs.a);
    const B = X.check(X.vs.b);
    const ok = A.ok && B.ok;
    const rule = ok && (A.mana > C.MANA_LIMIT || B.mana > C.MANA_LIMIT) ? 'unlimited' : 'normal';
    X.vsFams = [A.ok ? A.d.famId : null, B.ok ? B.d.famId : null];
    $('versus').innerHTML = `<div class="vs-head"><b>対戦</b><span class="hint">文字列を2つ貼ると、同じ決まりで戦う。相手の文字列は、相手に術式の机の「文字列を写す」で写して送ってもらう。同じ2つなら、何度見ても同じ試合になる。</span></div>
      <canvas id="vs-cv" class="scr-banner" width="960" height="170"></canvas>
      <div class="vs-grid">${side('a', 'あなた（左）')}${side('b', '相手（右）')}</div>
      <div class="row" style="justify-content:center">${ok ? `<span class="rule ${rule}">決まり：${rule === 'normal' ? '通常（魔力の上限 100）' : 'アンリミテッド（上限を超えた術式がある。気力は両方 +4）'}</span>` : '<span class="hint">左右の両方に、正しい術式の文字列を入れる</span>'}
      <button class="btn primary" id="vs-go" ${ok ? '' : 'disabled title="左右の両方に、正しい術式の文字列を入れると押せる"'}>▷ 戦う</button></div>`;
    paintFaces($('versus'));
    X.animStart();
    ['a', 'b'].forEach((k) => { $(`vs-${k}`).oninput = (e) => { X.vs[k] = e.target.value.trim(); X.renderVs(); $(`vs-${k}`).focus(); }; });
    $('vs-mine').onclick = () => { X.vs.a = encodeProgram(app.fam, app.boards[app.fam]); X.renderVs(); };
    // 一人でも試せるよう、相手の欄に AI の見本を入れられる
    $('vs-bot').onclick = () => {
      app.modal('AI の見本を相手に入れる', `<p class="hint">相手（右）の欄に、AI が組んだ術式の文字列を入れる。</p><div class="vs-bots">${BOTS.map((b) => `<button class="btn" data-bot="${b.id}"><canvas width="28" height="28" data-famicon="${b.fam}"></canvas>${FAMILIARS[b.fam].name}「${b.name}」<small>${b.board.size}×${b.board.size}</small></button>`).join('')}</div>`);
      paintFaces($('modal-body'));
      document.querySelectorAll('.vs-bots [data-bot]').forEach((el) => { el.onclick = () => { const b = BOTS.find((x) => x.id === el.dataset.bot); X.vs.b = encodeProgram(b.fam, { ...b.board, name: b.name }); app.closeModal(); X.renderVs(); }; });
    };
    // 机で保存した術式（どの使い魔の物でも）を、左か右の欄に入れる
    document.querySelectorAll('#versus [data-saved]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.saved;
        const list = FAMILIAR_ORDER.flatMap((fam) => (app.saved[fam] || []).map((sv, i) => ({ fam, i, sv })));
        const esc2 = (t) => String(t).replace(/[<>&"'`]/g, '');
        app.modal(`保存した術式を${k === 'a' ? 'あなた（左）' : '相手（右）'}に入れる`, list.length
          ? `<div class="vs-bots">${list.map(({ fam, i, sv }) => `<button class="btn" data-fam="${fam}" data-i="${i}"><canvas width="28" height="28" data-famicon="${fam}"></canvas>${FAMILIARS[fam].name}「${esc2(sv.name)}」</button>`).join('')}</div>`
          : '<p class="hint">まだない。術式の机の右下で名前を付けて「保存」すると、ここに出る。</p>');
        paintFaces($('modal-body'));
        document.querySelectorAll('.vs-bots [data-fam]').forEach((el) => {
          el.onclick = () => { X.vs[k] = app.saved[el.dataset.fam][Number(el.dataset.i)].str; app.closeModal(); X.renderVs(); };
        });
      };
    });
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
      if (!X.see || !p.owned.includes(X.see.fam)) X.see = { fam: p.owned.includes(app.fam) ? app.fam : 'fox', k: 0 };
      const sf = FAMILIARS[X.see.fam];
      const sm = sf.sp[X.see.k];
      const L = sm.untilLand || sm.a >= 999 ? `出だし ${sm.s ?? 0}・着地まで・戻り ${sm.r ?? 0}` : `出だし ${sm.s ?? 0}・本体 ${sm.a}・戻り ${sm.r ?? 0}`;
      body = `<div class="book-see panel"><canvas id="see-cv" width="720" height="190"></canvas><div><b>${sf.name}の ${X.see.k + 1} ${sm.name}</b><p>${sm.short}</p><p class="hint">長さ（刻み）：${L}。1秒＝60刻み。気力 ${sm.cost}玉</p><p class="hint">下の ▷ を押すと、その技を見られる。</p></div></div><div class="book-grid">${FAMILIAR_ORDER.map((id) => {
        const f = FAMILIARS[id];
        const have = p.owned.includes(id);
        const from = MATCHES.find((m) => m.gives === id);
        return `<div class="book-card${have ? '' : ' off'}" style="--fc:${f.color}"><canvas width="96" height="96" data-famicon="${id}" ${have ? '' : 'data-shadow="1"'}></canvas>
          <div><b>${f.name}</b><small>${f.style}</small>
          <div class="hint" style="margin:2px 0">魔力 ${f.mana}・体力 ${f.hp}・気力 ${f.orbs}玉</div>
          <ul>${f.sp.map((m, k) => `<li>${have ? `<button class="sp-see${X.see && X.see.fam === id && X.see.k === k ? ' on' : ''}" data-see="${id}:${k}">▷ ${k + 1} ${m.name}</button>` : `<b>${k + 1} ${m.name}</b>`} ${m.short}</li>`).join('')}</ul>
          ${have ? '' : `<span class="tag gift">もらえる：${from ? from.title : '最初から'}</span>`}</div></div>`;
      }).join('')}</div>`;
    } else {
      const when = {};
      for (const [k, list] of Object.entries(UNLOCKS)) for (const c of list) when[c] = k === 'start' ? '最初から' : MATCH[k] ? `${MATCH[k].title}の後` : k;
      for (const m of MATCHES) for (const c of m.teach || []) when[c] = `${m.title}で教わる`;
      body = `<div class="chip-book">${Object.keys(CHIPS).map((k) => {
        const open = p.chips.has(k);
        return `<div class="chip-row${open ? '' : ' off'}">${open ? chipIcon({ t: k, v: defaultVal(k) }, app.fam, 36) : '<span class="lock">？</span>'}<div><b>${CHIPS[k].name}</b>${CHIPS[k].vals ? `<small>（${CHIPS[k].vals.join('・')}）</small>` : ''}<div class="hint" style="margin:0">${open ? DESC[k] || '' : when[k] || ''}</div></div></div>`;
      }).join('')}</div>`;
    }
    $('book').innerHTML = `<div class="vs-head"><b>図鑑</b>${tabs}</div>${body}`;
    $('book').querySelectorAll('[data-book]').forEach((b) => { b.onclick = () => { X.book = b.dataset.book; sfx.click(); X.renderBook(); }; });
    $('book').querySelectorAll('[data-see]').forEach((b) => { b.onclick = () => { const [fam, k] = b.dataset.see.split(':'); X.see = { fam, k: Number(k) }; sfx.click(); X.renderBook(); }; });
    if (X.book === 'fam') startSee(app, X.see);
    paintFaces($('book'));
    shadowize($('book'));
  };

  // ── 記録（増えると嬉しい数だけ） ──
  X.renderRec = () => {
    const r = app.rec;
    const stars = MATCHES.reduce((s, m) => s + (app.story.stars[m.id] || 0), 0);
    const rStars = MATCHES.filter((m) => m.kind !== 't').reduce((s, m) => s + (app.story.stars['r-' + m.id] || 0), 0);
    const tile = (n, lab) => `<div class="rec-tile"><b>${n}</b><span>${lab}</span></div>`;
    $('records').innerHTML = `<div class="vs-head"><b>記録</b></div>
      <canvas id="rec-cv" class="scr-banner" width="960" height="150"></canvas>
      <div class="rec-grid">${tile(r.storyWins, '物語で勝った回数')}${tile(r.vsWins, '対戦で勝った回数')}${tile(r.maxCombo, '最大のつなぎ')}${tile(r.fastest ? `${r.fastest}秒` : '―', '一番速く倒した')}${tile(`${stars} / ${MATCHES.length * 3}`, '物語の★')}${app.prog().cleared ? tile(`${rStars} / ${MATCHES.filter((m) => m.kind !== 't').length * 3}`, '本気の再戦の★') : ''}</div>
      <h3 class="map-row-h">使い魔ごとの勝ち</h3><div class="rec-fam">${FAMILIAR_ORDER.filter((id) => app.prog().owned.includes(id)).map((id) => `<div class="row"><canvas width="40" height="40" data-famicon="${id}"></canvas><b>${FAMILIARS[id].name}</b><span>${r.famWins[id] || 0} 勝</span></div>`).join('')}</div>`;
    paintFaces($('records'));
    X.animStart();
  };

  // ── 対戦と記録の上の絵（開いている間だけ動かす） ──
  let raf = 0, tick = 0;
  X.animStart = () => { if (!raf) raf = requestAnimationFrame(X.anim); };
  X.anim = () => {
    raf = 0;
    if (app.screen !== 'versus' && app.screen !== 'records') return;
    tick++;
    if (tick % 2 === 0) {
      const t = tick / 2;
      const vs = document.getElementById('vs-cv');
      if (vs && app.screen === 'versus') {
        const c = vs.getContext('2d');
        c.imageSmoothingEnabled = false;
        drawStage(c, vs.width, vs.height, 150, t, 'arena');
        const [fa, fb] = X.vsFams || [];
        const big = (id) => (id === 'golem' || id === 'knight' || id === 'tree' ? 1.5 : 1.75);
        if (fa) drawFamiliar(c, fa, poseOf({ mode: 'idle' }, t, fa), 300, 150, big(fa), 1);
        if (fb) drawFamiliar(c, fb, poseOf({ mode: 'idle' }, t, fb), 660, 150, big(fb), -1);
        else {
          c.fillStyle = 'rgba(12,10,22,0.75)';
          c.beginPath(); c.ellipse(660, 110, 40, 46, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#8a84a6'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.fillText('?', 660, 126);
        }
        const pulse = 1 + Math.sin(t / 12) * 0.06;
        c.save(); c.translate(480, 92); c.scale(pulse, pulse);
        c.font = '900 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 8; c.strokeStyle = '#1a0e20'; c.strokeText('VS', 0, 0);
        c.fillStyle = '#ffd25a'; c.fillText('VS', 0, 0);
        c.restore();
      }
      const rc = document.getElementById('rec-cv');
      if (rc && app.screen === 'records') {
        const c = rc.getContext('2d');
        c.imageSmoothingEnabled = false;
        drawStage(c, rc.width, rc.height, 132, t, 'throne');
        const owned = FAMILIAR_ORDER.filter((id) => app.prog().owned.includes(id));
        const n = owned.length;
        owned.forEach((id, i) => {
          const x = n === 1 ? 480 : 90 + (i * 780) / Math.max(1, n - 1);
          const hop = (t + i * 23) % 180 < 12 ? Math.sin(((t + i * 23) % 180) / 12 * Math.PI) * 8 : 0;
          drawFamiliar(c, id, poseOf({ mode: 'idle' }, t + i * 7, id), x, 132 - hop, id === 'golem' || id === 'knight' || id === 'tree' ? 1.0 : 1.15, i % 2 ? -1 : 1);
        });
      }
    }
    raf = requestAnimationFrame(X.anim);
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

// ── 図鑑の動く見本：選んだ技を、立っているだけの人形に向けてくり返す ──
let SEE = null;
function startSee(app, see) {
  const cv = document.getElementById('see-cv');
  if (!cv) return;
  const fresh = !SEE;
  SEE = { cv, see, st: null, idle: 0, frame: SEE ? SEE.frame : 0 };
  reset();
  if (fresh) requestAnimationFrame(tick);
  function reset() {
    const m = FAMILIARS[see.fam].sp[see.k];
    // 返す技は相手に打たせる。浮くは跳んでから。鏡返しは狐火を返す
    let rows = [`S>  x:${see.k + 1}>  z:40>`];
    let opp = { fam: 'doll', board: parseGrid(['S>  z:60>']), hp: 9999 };
    let reach = m.proj ? 2600 : m.hits ? Math.max(200, Math.min(...m.hits.map((h) => h.box[1])) - 450) : 900;
    if (m.kind === 'hover') rows = ['S>  j>  x:1>  z:40>'];
    if (m.kind === 'counter') { opp = { ...opp, board: parseGrid(['S>  s>  z:60>']) }; reach = 300; }
    if (m.id === 'kagamigaeshi') { rows = ['S>  z:20>  x:1>  z:40>']; opp = { fam: 'fox', board: parseGrid(['S>  x:1>  z:60>']), hp: 9999 }; reach = 1500; }
    const st = createFight({ fam: see.fam, board: parseGrid(rows), bonus: 20 }, opp, { stageBodies: 8 });
    st.fighters[0].x = 1600;
    st.fighters[1].x = Math.min(st.W - 400, 1600 + 2 * C.HALF_W + reach);
    SEE.st = st; SEE.idle = 0;
  }
  function tick() {
    if (!SEE || !document.body.contains(SEE.cv) || app.screen !== 'book') { SEE = null; return; }
    const { cv, st } = SEE;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    if (!st.over) stepFight(st);
    st.fighters[1].hp = st.fighters[1].maxHp;
    const me = st.fighters[0];
    if (st.t > 25 && me.mode === 'idle' && !st.projs.length) SEE.idle++; else SEE.idle = 0;
    if (SEE.idle > 30 || st.t > 420 || st.over) reset();
    const W = cv.width; const H = cv.height; const k = W / SEE.st.W; const g = H - 30;
    drawStage(c, W, H, g, SEE.frame, 'dojo');
    for (const f of SEE.st.fighters) {
      const P = poseOf(f, SEE.frame + f.side * 17, f.fam.id);
      drawFamiliar(c, f.fam.id, P, f.x * k, g - f.y * k, Math.max(1, Math.round((1000 * k) / 56)), f.face);
      drawMoveFx(c, f, f.x * k, g - f.y * k, k, actPhase(f), f.act ? f.act.t : 0, SEE.frame);
    }
    for (const p of SEE.st.projs) drawProj(c, p, p.x * k, g - (p.y + (p.def.box[2] + p.def.box[3]) / 2) * k, Math.max(0.8, k * 7.5), SEE.frame);
    SEE.frame++;
    requestAnimationFrame(tick);
  }
}
