// 試合の画面：場・体力と気力・読んでいる紋・行動の帯
import { createFight, stepFight, actPhase, orbs, moveState } from '../core/fight.js';
import { C, FAMILIARS } from '../core/data.js';
import { boardSVG } from './chips.js';
import { drawFamiliar, drawStage, drawProj, drawFx, poseOf, famPal, drawMoveFx } from './art.js';
import { sfx } from './audio.js';

// 技の始まりの音（ない技はふつうの音だけ）
const MOVE_SND = {
  hinoiki: 'fire', raiya: 'zap', rakurai: 'thunder', tanemaki: 'seed', kagamigaeshi: 'mirror', matataki: 'blink', surinuke: 'blink',
  uku: 'wind', tsumuji: 'wind', kyukouka: 'whoosh', fumitsuke: 'stomp', jinarashi: 'stomp', tosshin: 'charge', yaritsuki: 'spear',
  nebari: 'roots', kamae: 'stance', atemi: 'stance', dollkamae: 'stance', tatesusumi: 'stance', habataki: 'wind', chugaeri: 'whoosh',
  haraiage: 'whoosh', tsubasauchi: 'whoosh', obibarai: 'whoosh', ashibarai: 'whoosh', hikkaki: 'whoosh',
};
const PROJ_SILENT = new Set(['raiya', 'rakurai', 'tanemaki', 'tsumuji', 'jinarashi']);
import { secInt } from './text.js';

const $ = (id) => document.getElementById(id);

const BAND = [
  ['出だし', '#f5c542'], ['本体', '#ff5a4a'], ['戻り', '#5a8cff'], ['動く技', '#5fd6a0'], ['歩く・しゃがむ', '#3d7a5c'],
  ['ガード', '#9ab4e8'], ['のけぞり・崩れ', '#b85ad6'], ['倒れ', '#6a3a8a'], ['空中', '#3a6f8f'], ['待ち', '#2a2f3d'],
];

function bandColor(f) {
  const m = f.mode;
  if (m === 'act') {
    if (!f.act.m.atk) return BAND[3][1];
    return BAND[actPhase(f)][1];
  }
  if (m === 'walk' || m === 'crouch') return BAND[4][1];
  if (m === 'guard' || m === 'block') return BAND[5][1];
  if (m === 'hit' || m === 'crush') return BAND[6][1];
  if (m === 'down') return BAND[7][1];
  if (m === 'jump' || m === 'hover') return BAND[8][1];
  return BAND[9][1];
}

export function createArena(app) {
  const A = { st: null, playing: true, speed: 1, acc: 0, last: 0, fx: [], stop: 0, band: [[], []], pop: [], frame: 0, specs: null, running: false, done: false };
  const cv = $('stage');
  const ctx = cv.getContext('2d');
  const bc = $('band');
  const bctx = bc.getContext('2d');

  $('band-legend').innerHTML = BAND.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('') + '<span><i style="background:#ffffff;width:3px"></i>切る</span>';

  A.start = (a, b) => {
    A.specs = [a, b];
    A.st = createFight(a, b, { stageBodies: app.settings.d2 });
    A.fx = []; A.band = [[], []]; A.pop = []; A.acc = 0; A.stop = 0; A.done = false; A.playing = true;
    A.cuts = [[], []];
    renderHeads();
    renderMinis(true);
    sfx.start();
    syncPlay();
    if (!A.running) { A.running = true; A.last = performance.now(); requestAnimationFrame(loop); }
  };

  function renderHeads() {
    A.specs.forEach((s, k) => {
      const f = FAMILIARS[s.fam];
      $(`mini-h${k}`).innerHTML = `<b style="color:${f.color}">${f.name}</b><span>${String(s.name || '').replace(/[<>&"'`]/g, '')}</span><span class="tag">${s.board.size}×${s.board.size}</span>`;
    });
  }

  let lastMini = -1;
  function renderMinis(force) {
    if (!A.st) return;
    if (!force && A.st.t === lastMini) return;
    lastMini = A.st.t;
    A.st.fighters.forEach((f, k) => {
      const n = f.prog.bd.size;
      const cs = n === 5 ? 44 : n === 7 ? 34 : 27;
      $(`mini${k}`).innerHTML = boardSVG(f.prog.bd, A.specs[k].fam, { cell: cs, read: f.prog.read, pc: f.prog.pc });
    });
  }

  function step1() {
    const st = A.st;
    if (!st || st.over) return;
    stepFight(st);
    st.fighters.forEach((f, k) => {
      A.band[k].push(bandColor(f));
      if (A.band[k].length > 280) A.band[k].shift();
    });
    for (const e of st.events) onEvent(e);
    if (st.over && !A.done) { A.done = true; A.pop = []; setTimeout(showResult, 700); }
  }

  const k = () => cv.width / A.st.W;
  const ground = () => cv.height - 46;
  const toX = (x) => x * k();
  const toY = (y) => ground() - y * k();

  function onEvent(e) {
    const st = A.st;
    if (A.silent) return;
    if (e.type === 'start') {
      const f = st.fighters[e.side];
      const m = f.fam.sp.find((s) => s.id === e.move);
      if (m) A.pop.push({ side: e.side, text: m.name, age: 0, life: 50 });
      const snd = MOVE_SND[e.move];
      if (snd) sfx[snd]();
      return;
    }
    const x = toX(e.x ?? 0);
    const y = toY((e.y ?? 0) + 600);
    if (e.type === 'hit') {
      A.fx.push({ type: 'hit', x, y, age: 0, life: 14 });
      e.kd ? sfx.heavy() : sfx.hit();
      if (e.combo >= 2) A.pop.push({ side: 1 - e.side, text: `${e.combo}つなぎ`, age: 0, life: 45, combo: true });
    } else if (e.type === 'throw') {
      A.fx.push({ type: 'throw', x, y: toY(300), age: 0, life: 18 }); sfx.throw();
    } else if (e.type === 'guard') {
      const f = st.fighters[e.side];
      A.fx.push({ type: 'guard', x: x + f.face * 30, y, age: 0, life: 10 }); sfx.guard();
    } else if (e.type === 'crush') {
      A.fx.push({ type: 'crush', x, y, age: 0, life: 24 }); sfx.crush();
      A.pop.push({ side: e.side, text: '崩れ', age: 0, life: 50 });
    } else if (e.type === 'cut') {
      A.fx.push({ type: 'cut', x, y: toY(e.y + 500), age: 0, life: 16 }); sfx.cut();
      A.cuts[e.side].push(A.st.t);
      if (app.settings.d4 === 1) A.stop = 6;
    } else if (e.type === 'counter') {
      A.fx.push({ type: 'counter', x, y, age: 0, life: 16 }); sfx.counter();
      A.pop.push({ side: e.side, text: '返し', age: 0, life: 50 });
    } else if (e.type === 'clash' || e.type === 'tech') {
      A.fx.push({ type: e.type, x, y: toY(400), age: 0, life: 14 }); sfx.clash();
    } else if (e.type === 'proj') {
      if (!PROJ_SILENT.has(e.move)) sfx.proj();
    } else if (e.type === 'ko' || e.type === 'time') {
      const you = A.specs[0].you;
      if (e.side < 0) sfx.lose(); else if (!you || e.side === 0) sfx.win(); else sfx.lose();
    }
  }

  function loop(now) {
    if (!A.running) return;
    const dt = Math.min(100, now - A.last);
    A.last = now;
    if (app.screen === 'arena' && A.st) {
      if (A.playing && !A.st.over) {
        if (A.stop > 0) { A.stop--; } else {
          A.acc += (dt / 1000) * app.settings.d1 * A.speed;
          let n = 0;
          while (A.acc >= 1 && n < 40) { step1(); A.acc -= 1; n++; if (A.stop > 0) { A.acc = 0; break; } }
        }
      }
      A.frame++;
      draw();
      renderMinis(false);
    }
    requestAnimationFrame(loop);
  }

  function draw() {
    const st = A.st;
    const W = cv.width;
    const H = cv.height;
    const kk = k();
    drawStage(ctx, W, H, ground(), A.frame, A.specs[1].place);
    const scale = Math.max(1, Math.round((1000 * kk) / 56));
    // 影
    for (const f of st.fighters) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(toX(f.x), ground() + 4, 340 * kk * (1 - Math.min(0.5, f.y / 2000)), 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // ガードの印
    for (const f of st.fighters) {
      if (f.mode === 'guard' || f.mode === 'block') {
        ctx.save();
        ctx.strokeStyle = f.mode === 'block' ? '#cfe4ff' : 'rgba(143,200,255,0.55)';
        ctx.lineWidth = 3;
        const gx = toX(f.x + f.face * 330);
        const top = f.guardLow ? 600 : 1000;
        ctx.beginPath();
        ctx.moveTo(gx, toY(top));
        ctx.quadraticCurveTo(gx + f.face * 14, toY(top / 2), gx, toY(0));
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const f of st.fighters) {
      const P = poseOf(f, A.frame + f.side * 17, f.fam.id);
      drawFamiliar(ctx, f.fam.id, P, toX(f.x), toY(f.y), scale, f.face);
      drawMoveFx(ctx, f, toX(f.x), toY(f.y), kk, actPhase(f), f.act ? f.act.t : 0, A.frame);
      // 出だしの印（相手に見える段）
      const ms = moveState(f);
      if (ms <= 2 && f.mode === 'act') {
        ctx.save();
        ctx.fillStyle = ['#f5c542', '#ff5a4a', '#5a8cff'][ms];
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(toX(f.x), toY(f.y + 1150), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const p of st.projs) drawProj(ctx, p, toX(p.x), toY(p.y + (p.def.box[2] + p.def.box[3]) / 2), Math.max(0.8, kk * 7.5), A.frame);
    A.fx = A.fx.filter((f) => f.age < f.life);
    for (const f of A.fx) { drawFx(ctx, f, Math.max(0.8, kk * 7.5)); f.age++; }
    drawHud(st);
    drawBand();
  }


  function drawHud(st) {
    const W = cv.width;
    st.fighters.forEach((f, i) => {
      const pal = famPal(f.fam.id);
      const bw = W * 0.38;
      const x0 = i === 0 ? 16 : W - 16 - bw;
      ctx.fillStyle = 'rgba(10,8,20,0.7)';
      ctx.fillRect(x0 - 4, 10, bw + 8, 52);
      ctx.fillStyle = '#2a1520';
      ctx.fillRect(x0, 30, bw, 12);
      const hpw = (bw * f.hp) / f.maxHp;
      ctx.fillStyle = f.hp / f.maxHp < 0.3 ? '#ff5a4a' : '#ffcf5a';
      if (i === 0) ctx.fillRect(x0, 30, hpw, 12); else ctx.fillRect(x0 + bw - hpw, 30, hpw, 12);
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = pal.base;
      ctx.textAlign = i === 0 ? 'left' : 'right';
      ctx.fillText(`${f.fam.name}（${who(i)}）`, i === 0 ? x0 : x0 + bw, 25);
      ctx.fillStyle = '#ece6d6';
      ctx.font = '12px sans-serif';
      ctx.fillText(`${f.hp}`, i === 0 ? x0 + bw : x0, 25);
      // 気力の玉
      const n = f.maxEn / C.ORB;
      const have = orbs(f);
      const part = (f.en % C.ORB) / C.ORB;
      for (let j = 0; j < n; j++) {
        const cx = i === 0 ? x0 + 7 + j * 15 : x0 + bw - 7 - j * 15;
        ctx.beginPath();
        ctx.arc(cx, 52, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#141a2e';
        ctx.fill();
        if (j < have) {
          ctx.fillStyle = '#6cc4ff';
          ctx.beginPath(); ctx.arc(cx, 52, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e8f6ff';
          ctx.beginPath(); ctx.arc(cx - 1.5, 50.5, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (j === have && part > 0) {
          ctx.strokeStyle = '#6cc4ff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, 52, 4.5, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2); ctx.stroke();
        }
      }
    });
    // 時間
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,8,20,0.75)';
    ctx.fillRect(W / 2 - 34, 8, 68, 40);
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(secInt(C.FIGHT_TICKS - st.t), W / 2, 39);
    // 技の名前とつなぎ
    A.pop = A.pop.filter((p) => p.age < p.life);
    for (const p of A.pop) {
      const f = st.fighters[p.side];
      const a = 1 - p.age / p.life;
      ctx.globalAlpha = Math.min(1, a * 2);
      ctx.font = p.combo ? 'bold 22px sans-serif' : 'bold 16px sans-serif';
      ctx.fillStyle = p.combo ? '#ffe08a' : '#ffffff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      const x = p.combo ? (p.side === 0 ? 120 : W - 120) : toX(f.x);
      const y = p.combo ? 100 : toY(f.y + 1350) - p.age * 0.4;
      ctx.strokeText(p.text, x, y);
      ctx.fillText(p.text, x, y);
      ctx.globalAlpha = 1;
      p.age++;
    }
    if (st.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, cv.height / 2 - 34, W, 60);
      ctx.fillStyle = '#ffe08a';
      ctx.font = 'bold 34px sans-serif';
      const txt = st.winner < 0 ? '引き分け' : `${A.specs[st.winner].you || A.specs[st.winner].who ? who(st.winner) : st.fighters[st.winner].fam.name}の勝ち`;
      ctx.fillText(`${st.reason === 'ko' ? '' : '時間切れ　'}${txt}`, W / 2, cv.height / 2 + 8);
    }
    $('a-info').textContent = `${(st.t / C.TPS).toFixed(1)}秒`;
  }

  function drawBand() {
    const W = bc.width;
    const H = bc.height;
    bctx.fillStyle = '#0e0d16';
    bctx.fillRect(0, 0, W, H);
    const n = 280;
    const w = W / n;
    A.band.forEach((row, k) => {
      const y = 14 + k * 54;
      bctx.fillStyle = famPal(A.specs[k].fam).base;
      bctx.font = '11px sans-serif';
      bctx.fillText(FAMILIARS[A.specs[k].fam].name, 2, y - 3);
      const off = n - row.length;
      row.forEach((c, i) => { bctx.fillStyle = c; bctx.fillRect((off + i) * w, y, Math.ceil(w), 36); });
    });
    // 切った刻みの印
    bctx.fillStyle = '#ffffff';
    A.cuts.forEach((list, k) => {
      const y = 14 + k * 54;
      for (const t of list) {
        const ago = A.st.t - t;
        if (ago < 0 || ago >= n) continue;
        bctx.fillRect(W - (ago + 1) * w - 1, y - 4, 3, 44);
      }
    });
    bctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let s = 0; s < n; s += 60) { bctx.beginPath(); bctx.moveTo(W - s * w, 0); bctx.lineTo(W - s * w, H); bctx.stroke(); }
  }

  // 呼び名：自分は「あなた」、物語の相手は召喚術師の名前、ほかは使い魔の名前
  function who(k) { const s = A.specs[k]; return s.you ? 'あなた' : s.who || s.name || FAMILIARS[s.fam].name; }

  function showResult() {
    const st = A.st;
    if (!st) return;
    const [a, b] = st.fighters;
    const name = (k) => (A.specs[k].you || A.specs[k].who ? `${who(k)}の${FAMILIARS[A.specs[k].fam].name}` : `${FAMILIARS[A.specs[k].fam].name}（${who(k)}）`);
    const head = st.winner < 0 ? '引き分け' : `${name(st.winner)}の勝ち`;
    const extra = app.storyUI.result(st);
    if (app.fightVs) { app.fightVs = false; app.record(st, 'vs'); app.save(); }
    const next = !!app.storyUI.afterTalk;
    app.modal('試合の結果', `<div class="result"><canvas id="res-art" width="560" height="150"></canvas><div class="big">${head}</div><p>${st.reason === 'ko' ? (st.winner >= 0 ? `${who(1 - st.winner)}が倒れた` : '両方倒れた') : '時間切れ（残りの体力の割合で決める）'}・${(st.t / C.TPS).toFixed(1)}秒</p>${extra}
      <table><tr><th></th><th>${who(0)}</th><th>${who(1)}</th></tr>
      <tr><td>体力</td><td>${a.hp} / ${a.maxHp}</td><td>${b.hp} / ${b.maxHp}</td></tr>
      <tr><td>当てた回数</td><td>${a.stats.hits}</td><td>${b.stats.hits}</td></tr>
      <tr><td>最大のつなぎ</td><td>${a.stats.maxCombo}</td><td>${b.stats.maxCombo}</td></tr>
      <tr><td>切った回数</td><td>${a.stats.cuts}</td><td>${b.stats.cuts}</td></tr></table>
      <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" id="r-again">もう一度見る</button><button class="btn primary" id="r-desk">${next ? '次へ' : '術式の机へ'}</button></div></div>`);
    paintResult(st);
    app._dismiss = () => { app.storyUI.afterResult(); };
    // 物語の試合の「もう一度」は、物語の試合として始め直す（★と開く物を数える）
    const storyAgain = () => app.ctx && app.ctx.match && A.specs && A.specs[0].you;
    $('r-again').onclick = () => { app.closeModal(); if (storyAgain()) { app.storyUI.tryStart(); return; } A.start(A.specs[0].you ? app.youSpec(A.specs[0].fam) : A.specs[0], A.specs[1]); };
    $('r-desk').onclick = () => { app.closeModal(); if (!app.storyUI.afterResult()) app.show('desk'); };
  }

  // 結果の絵：その場に勝った方が立ち、負けた方は倒れている。引き分けは2体とも立つ
  function paintResult(st) {
    const cv = $('res-art');
    if (!cv) return;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    drawStage(c, cv.width, cv.height, 124, 0, A.specs[1].place);
    [0, 1].forEach((k) => {
      const id = A.specs[k].fam;
      const lost = st.winner >= 0 && st.winner !== k;
      const P = poseOf(lost ? { mode: 'down', stun: 40 } : { mode: 'idle' }, 0, id);
      drawFamiliar(c, id, P, k === 0 ? 190 : 370, 124, 1.6, k === 0 ? 1 : -1);
    });
    if (st.winner >= 0) {
      const x = st.winner === 0 ? 190 : 370;
      c.fillStyle = '#ffd25a';
      for (let i = 0; i < 12; i++) { const a2 = (i / 12) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a2) * 70), Math.round(70 + Math.sin(a2) * 55), 4, 4); }
    }
  }

  function syncPlay() {
    $('a-play').classList.toggle('paused', !A.playing);
    document.querySelectorAll('#a-speed button').forEach((b) => b.classList.toggle('on', Number(b.dataset.speed) === A.speed));
  }

  $('a-play').onclick = () => { A.playing = !A.playing; syncPlay(); };
  $('a-step').onclick = () => { A.playing = false; step1(); syncPlay(); renderMinis(true); };
  document.querySelectorAll('#a-speed button').forEach((b) => { b.onclick = () => { A.speed = Number(b.dataset.speed); syncPlay(); }; });
  $('a-end').onclick = () => {
    if (!A.st) return;
    let n = 0;
    A.silent = true;
    while (!A.st.over && n < 4000) { step1(); n++; }
    A.silent = false;
    A.fx = []; A.pop = [];
    const w = A.st.winner;
    if (w < 0 || (A.specs[0].you && w !== 0)) sfx.lose(); else sfx.win();
  };
  $('a-again').onclick = () => { if (app.ctx && app.ctx.match && A.specs && A.specs[0].you) { app.storyUI.tryStart(); return; } if (A.specs) A.start(A.specs[0].you ? app.youSpec(A.specs[0].fam) : A.specs[0], A.specs[1]); };
  $('a-desk').onclick = () => app.show('desk');

  A.key = (e) => {
    if (e.key === ' ') { A.playing = !A.playing; syncPlay(); return true; }
    if (e.key === '.') { A.playing = false; step1(); syncPlay(); renderMinis(true); return true; }
    if (e.key === 'f' || e.key === 'F') { A.speed = A.speed === 1 ? 2 : A.speed === 2 ? 4 : 1; syncPlay(); return true; }
    return false;
  };

  // 確かめ用：n 刻み進めて止める
  A.advance = (n) => { for (let i = 0; i < n && A.st && !A.st.over; i++) step1(); A.fx = A.fx.slice(-2); A.pop = A.pop.slice(-2); A.playing = false; syncPlay(); draw(); renderMinis(true); };

  A.redraw = () => { if (A.st) { draw(); renderMinis(true); } };
  return A;
}
