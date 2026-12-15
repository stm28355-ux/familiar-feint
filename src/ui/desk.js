// 術式の机：紋の棚・盤・選んだ紋・使い魔の技
import { CHIPS, FAMILIARS, FAMILIAR_ORDER, BOARDS, C, manaOf, bonusOrbs } from '../core/data.js';
import { emptyBoard, cloneBoard, startIndex, encodeProgram, decodeProgram } from '../core/program.js';
import { BOTS, botsOf } from '../core/bots.js';
import { chipIcon, boardSVG, COLORS } from './chips.js';
import { chipLabel, GLOSSARY } from './text.js';
import { sfx } from './audio.js';
import { drawFamiliar, poseOf, famPal } from './art.js';

const $ = (id) => document.getElementById(id);

// 棚と図鑑で紋を見せるときの値（ありえない 0 を見せない）
export function defaultVal(k) {
  const d = CHIPS[k];
  if (d.num) return k === 'myen' ? 2 : k === 'oen' ? 1 : k === 'count' ? 3 : k === 'time' ? 10 : k === 'wait' ? 10 : d.num[0];
  return 0;
}

export const DESC = {
  dist: '相手とのすき間で分ける',
  omove: '相手の技が今どの段か',
  oheight: '相手が空中か、しゃがんでいるか',
  proj: 'こちらへ来る飛び道具があるか',
  result: '自分の最後の攻撃が当たったか、ガードされたか',
  myen: '自分の気力の玉の数',
  count: '読むたびに数え、n 回目で ○（0に戻る）',
  wall: '壁から1体分の所にいるか',
  oen: '相手の気力の玉の数',
  hp: '体力の割合で分ける',
  time: '試合の残り時間',
  walk: '歩き続ける。気力 0',
  strike: '近くを打つ。空中では空中の打撃。気力 1',
  guard: '打撃と飛び道具を止める。気力 0（ガードの間は戻らない）',
  jump: '跳ぶ。気力 1',
  crouch: 'しゃがむ。気力 0',
  sp: '使い魔の特殊技',
  cut: '今の技を途中でやめる。すぐ＝出だしなら振り、本体の後＝当ててからつなぐ',
  wait: 'n 刻み、今の行動を続けたまま読まない',
  flip: '通るたびに、歩く・跳ぶ・前後に動く技の向きを逆に',
  warp: '選んだマスへ読む場所を飛ばす',
  start: '術式を読み始める所。1つだけ',
};

const ARW = ['<path d="M10 16 V4 M5 9 L10 4 L15 9"/>', '<path d="M4 10 H16 M11 5 L16 10 L11 15"/>', '<path d="M10 4 V16 M5 11 L10 16 L15 11"/>', '<path d="M16 10 H4 M9 5 L4 10 L9 15"/>'];

export function createDesk(app) {
  const st = { cat: 'judge', tool: null, sel: -1, multi: [], kind: 'y', hover: -1, undo: [], warpPick: false, drag: null };
  const D = { st };

  function board() { return app.boards[app.fam]; }
  function pushUndo() { st.undo.push({ fam: app.fam, bd: cloneBoard(board()) }); if (st.undo.length > 80) st.undo.shift(); }
  function setBoard(bd) { app.boards[app.fam] = bd; app.save(); }

  // ── 棚 ──
  function renderShelf() {
    document.querySelectorAll('#shelf-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.cat === st.cat));
    // 物語で開いた紋だけ並べる
    const open = app.chipsNow();
    const all = Object.keys(CHIPS).filter((k) => (CHIPS[k].cat === st.cat) || (st.cat === 'flow' && k === 'start'));
    const list = all.filter((k) => open.has(k));
    st.lockedN = all.length - list.length;
    // 1種類に1つ。値（近・中・遠、技の 1〜3 など）は置いた後に選ぶ
    const items = list.map((k) => ({ t: k, v: defVal(k) }));
    $('shelf-list').innerHTML = items.map((c, i) => {
      const on = st.tool && st.tool.t === c.t;
      const vals = c.t === 'sp' ? FAMILIARS[app.fam].sp.map((m, k) => k + 1) : CHIPS[c.t].vals && CHIPS[c.t].vals.length <= 4 ? CHIPS[c.t].vals : null;
      const sub = vals ? `<small>${vals.join('・')}</small>` : CHIPS[c.t].num ? `<small>数を選ぶ</small>` : '';
      return `<button class="chip-btn${on ? ' on' : ''}" data-i="${i}" title="${DESC[c.t] || ''}">${chipIcon(c, app.fam, 38)}<span>${c.t === 'sp' ? '特殊技' : CHIPS[c.t].name}</span>${sub}</button>`;
    }).join('');
    $('shelf-list').querySelectorAll('.chip-btn').forEach((b) => {
      b.onpointerdown = (e) => {
        if (e.button !== 0) return;
        const c = items[Number(b.dataset.i)];
        st.drag = { kind: 'shelf', c: { ...c }, x0: e.clientX, y0: e.clientY, on: false };
      };
    });
  }

  const defVal = defaultVal;

  // ── 使い魔・盤の大きさ・魔力 ──
  function renderTop() {
    $('fam-pick').innerHTML = app.ownedList().map((id) => {
      const f = FAMILIARS[id];
      return `<button class="fam-btn${id === app.fam ? ' on' : ''}" data-fam="${id}" style="--fc:${f.color}" title="${f.name}（${f.style}）"><canvas width="80" height="80" data-fam="${id}"></canvas><span><b>${f.name}</b><small>${f.style}</small></span></button>`;
    }).join('');
    $('fam-pick').querySelectorAll('canvas').forEach((cv) => {
      const c = cv.getContext('2d');
      const id = cv.dataset.fam;
      c.clearRect(0, 0, 80, 80);
      drawFamiliar(c, id, poseOf({ mode: 'idle' }, 0), 40, 74, id === 'golem' ? 1.15 : 1.3, 1);
    });
    $('fam-pick').querySelectorAll('.fam-btn').forEach((b) => {
      b.onclick = () => { app.fam = b.dataset.fam; select([]); st.tool = null; app.save(); sfx.click(); render(); };
    });
    const sizes = app.prog().sizes;
    document.querySelectorAll('#size-pick button').forEach((b) => {
      b.classList.toggle('on', Number(b.dataset.size) === board().size);
      b.disabled = !sizes.includes(Number(b.dataset.size));
      b.title = b.disabled ? (Number(b.dataset.size) === 7 ? 'メイン2 に勝つと開く' : 'メイン4 に勝つと開く') : '';
      b.onclick = () => resize(Number(b.dataset.size));
    });
    const f = FAMILIARS[app.fam];
    const size = board().size;
    const bc = BOARDS[size].cost;
    const total = manaOf(app.fam, size);
    const lim = app.limit();
    const left = lim - total;
    const plus = bonusOrbs(app.fam, size, 'normal', lim);
    $('mana').innerHTML = `<div class="mana-bar" title="魔力：使い魔 ${f.mana} ＋ 盤 ${bc}。上限 ${lim}"><i style="width:${f.mana}%;background:${f.color}"></i><i style="width:${bc}%;background:#8a84a8"></i><i style="width:${Math.max(0, left)}%;background:repeating-linear-gradient(45deg,#1f5a3a 0 6px,#26704a 6px 12px)"></i></div>
      <span class="mana-txt${left < 0 ? ' over' : ''}">魔力 <b>${total}</b> / ${lim}</span><small class="mana-why" title="使い魔 ${f.mana}＋盤 ${bc}。紋はいくつ置いても同じ">（使い魔 ${f.mana}＋盤 ${bc}）</small><span class="mana-txt">気力 ${'<i class="orb"></i>'.repeat(f.orbs)}${'<i class="orb plus"></i>'.repeat(plus)}</span>
      <span class="mana-txt" title="1刻みに読む紋の数">読む ${BOARDS[size].reads}</span>`;
  }

  function resize(n) {
    const bd = board();
    if (bd.size === n) return;
    pushUndo();
    const nb = emptyBoard(n);
    nb.cells.fill(null);
    nb.name = bd.name;
    let lost = 0;
    bd.cells.forEach((c, i) => {
      const x = i % bd.size;
      const y = Math.floor(i / bd.size);
      if (!c) return;
      if (x < n && y < n) nb.cells[y * n + x] = { ...c };
      else if (c.t !== 'start') lost++;
    });
    if (startIndex(nb) < 0) {
      const s = emptyBoard(n);
      const si = startIndex(s);
      nb.cells[si] = s.cells[si];
    }
    // ワープの行き先は同じ (x, y) のマスへ。盤の外になったら左上
    nb.cells.forEach((c) => {
      if (!c || c.t !== 'warp') return;
      const x = c.v % bd.size, y = Math.floor(c.v / bd.size);
      c.v = x < n && y < n ? y * n + x : 0;
    });
    setBoard(nb);
    select([]);
    sfx.click();
    render();
    if (lost) app.toast(`盤の外になった紋 ${lost} 個を外した（Ctrl+Z で戻せる）`);
  }

  // ── 盤 ──
  // 置く：棚の紋を押してマスを押す、または棚からドラッグ。置いたら手は空になり、置いた紋が選ばれる
  // 動かす：紋をドラッグ。Shift・Ctrl を押しながら押すか、空きマスからドラッグで囲むと、いくつも選んでまとめて動かせる
  function select(list) {
    st.multi = [...new Set(list)].filter((i) => board().cells[i]);
    st.sel = st.multi.length === 1 ? st.multi[0] : -1;
    if (st.sel >= 0) st.kind = CHIPS[board().cells[st.sel].t].cat === 'judge' ? 'y' : 'w';
  }
  function renderBoard() {
    const bd = board();
    const sel = st.sel >= 0 && bd.cells[st.sel] ? st.sel : -1;
    const c = sel >= 0 ? bd.cells[sel] : null;
    const kind = c && CHIPS[c.t].cat === 'judge' ? st.kind : 'w';
    const dg = st.drag && st.drag.on ? st.drag : null;
    $('board-wrap').innerHTML = boardSVG(bd, app.fam, {
      cell: app.cell(bd.size), sel, multi: st.multi.filter((i) => bd.cells[i]), handles: !!c && c.t !== 'warp' && st.multi.length === 1, handleKind: kind,
      hover: st.tool && !dg ? st.hover : -1, ghost: st.tool && !dg && st.hover >= 0 && !bd.cells[st.hover] ? st.tool : null,
      ghosts: dg && dg.ghosts ? dg.ghosts : null, ghostBad: dg && dg.bad, band: dg && dg.kind === 'band' ? dg.band : null,
    });
  }
  function svgEl() { return $('board-wrap').querySelector('svg'); }
  function cellAt(e) {
    const bd = board();
    const svg = svgEl();
    if (!svg) return -1;
    const r = svg.getBoundingClientRect();
    const cs = r.width / bd.size;
    const x = Math.floor((e.clientX - r.left) / cs);
    const y = Math.floor((e.clientY - r.top) / cs);
    if (x < 0 || y < 0 || x >= bd.size || y >= bd.size) return -1;
    return y * bd.size + x;
  }
  function svgXY(e) {
    const svg = svgEl();
    const r = svg.getBoundingClientRect();
    const k = Number(svg.getAttribute('width')) / r.width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  }

  // 置く（同じ判断・行動どうしの置き替えは矢印の向きを引き継ぐ）
  function place(t, i) {
    const bd = board();
    const cur = bd.cells[i];
    if (cur && cur.t === 'start' && t.t !== 'start') { app.toast('スタートの上には置けない'); return; }
    pushUndo();
    if (t.t === 'start') {
      const s0 = startIndex(bd);
      if (s0 >= 0 && s0 !== i) bd.cells[s0] = null;
    }
    const isJ = CHIPS[t.t].cat === 'judge';
    const sameKind = cur && cur.t !== 'start' && (CHIPS[cur.t].cat === 'judge') === isJ;
    let a, b;
    if (sameKind) { a = cur.a; b = cur.b; } else {
      // 初めの向き：空いている隣（右→下→左→上）。○ と × は別の向き
      const n = bd.size, r = Math.floor(i / n), q = i % n;
      const free = (d) => { const rr = r + [-1, 0, 1, 0][d], qq = q + [0, 1, 0, -1][d]; return rr >= 0 && rr < n && qq >= 0 && qq < n && !bd.cells[rr * n + qq]; };
      a = [1, 2, 3, 0].find(free) ?? 1;
      b = [2, 1, 3, 0].find((d) => d !== a && free(d)) ?? [2, 1, 3, 0].find((d) => d !== a);
      if (!isJ) b = a;
    }
    if (isJ && a === b) b = [2, 1, 3, 0].find((d) => d !== a);
    bd.cells[i] = { t: t.t, v: t.v, a, b };
    st.tool = null;
    st.hover = -1;
    select([i]);
    st.kind = 'y';
    setBoard(bd);
    sfx.place();
    render();
  }

  // まとめて動かす。ワープの行き先も一緒に動かす
  function shifted(i, dx, dy) {
    const n = board().size;
    const x = (i % n) + dx, y = Math.floor(i / n) + dy;
    return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
  }
  function canMove(set, dx, dy) {
    const bd = board();
    const S = new Set(set);
    return set.every((j) => { const k = shifted(j, dx, dy); return k >= 0 && (!bd.cells[k] || S.has(k)); });
  }
  function moveSet(set, dx, dy) {
    if ((!dx && !dy) || !canMove(set, dx, dy)) return false;
    const bd = board();
    pushUndo();
    const map = new Map(set.map((j) => [j, shifted(j, dx, dy)]));
    const moved = set.map((j) => bd.cells[j]);
    for (const j of set) bd.cells[j] = null;
    set.forEach((j, k) => { bd.cells[map.get(j)] = moved[k]; });
    bd.cells.forEach((c) => { if (c && c.t === 'warp' && map.has(c.v | 0)) c.v = map.get(c.v | 0); });
    select(set.map((j) => map.get(j)));
    setBoard(bd);
    sfx.place();
    return true;
  }

  function onBoardDown(e) {
    if (e.button !== 0) return;
    const h = e.target.closest('.handle');
    if (h && st.sel >= 0) { setDir(Number(h.dataset.dir)); return; }
    const i = cellAt(e);
    if (i < 0) return;
    const bd = board();
    if (st.warpPick && st.sel >= 0) {
      pushUndo();
      bd.cells[st.sel].v = i;
      st.warpPick = false;
      setBoard(bd);
      sfx.place();
      render();
      return;
    }
    if (st.tool) { place(st.tool, i); return; }
    if (bd.cells[i]) {
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        select(st.multi.includes(i) ? st.multi.filter((j) => j !== i) : [...st.multi, i]);
        sfx.click();
        render();
        return;
      }
      if (!st.multi.includes(i)) { select([i]); render(); }
      st.drag = { kind: 'move', from: i, set: [...st.multi], x0: e.clientX, y0: e.clientY, on: false };
    } else {
      st.drag = { kind: 'band', from: i, xy0: svgXY(e), x0: e.clientX, y0: e.clientY, on: false };
    }
  }

  function onMove(e) {
    const dg = st.drag;
    if (!dg) {
      if (st.tool && app.screen === 'desk') { const i = cellAt(e); if (i !== st.hover) { st.hover = i; renderBoard(); } }
      return;
    }
    if (!dg.on && Math.hypot(e.clientX - dg.x0, e.clientY - dg.y0) < 6) return;
    dg.on = true;
    const bd = board();
    const n = bd.size;
    if (dg.kind === 'shelf') {
      const i = cellAt(e);
      dg.ghosts = i >= 0 ? [{ i, c: { ...dg.c, a: 1, b: 2 } }] : [];
      dg.bad = i >= 0 && bd.cells[i] && bd.cells[i].t === 'start';
    } else if (dg.kind === 'move') {
      const i = cellAt(e);
      if (i < 0) { dg.ghosts = []; dg.bad = true; } else {
        dg.dx = (i % n) - (dg.from % n);
        dg.dy = Math.floor(i / n) - Math.floor(dg.from / n);
        dg.ghosts = dg.set.map((j) => ({ i: shifted(j, dg.dx, dg.dy), c: bd.cells[j] }));
        dg.bad = !canMove(dg.set, dg.dx, dg.dy);
      }
    } else if (dg.kind === 'band') {
      const [x, y] = svgXY(e);
      dg.band = [dg.xy0[0], dg.xy0[1], x, y];
    }
    renderBoard();
  }

  function onUp(e) {
    const dg = st.drag;
    if (!dg) return;
    st.drag = null;
    const bd = board();
    if (dg.kind === 'shelf') {
      if (!dg.on) { st.tool = st.tool && st.tool.t === dg.c.t ? null : dg.c; sfx.click(); renderShelf(); renderBoard(); return; }
      const i = cellAt(e);
      if (i >= 0) place(dg.c, i); else renderBoard();
      return;
    }
    if (dg.kind === 'move') {
      if (dg.on && !dg.bad) moveSet(dg.set, dg.dx || 0, dg.dy || 0);
      render();
      return;
    }
    if (dg.kind === 'band') {
      if (!dg.on) { select([]); render(); return; }
      const cs = Number(svgEl().getAttribute('width')) / bd.size;
      const [a, b, c, d] = dg.band;
      const x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, d), y1 = Math.max(b, d);
      const hit = [];
      bd.cells.forEach((cc, i) => {
        if (!cc) return;
        const cx = (i % bd.size + 0.5) * cs, cy = (Math.floor(i / bd.size) + 0.5) * cs;
        if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) hit.push(i);
      });
      select(e.shiftKey || e.ctrlKey ? [...st.multi, ...hit] : hit);
      render();
    }
  }

  function bindBoard() {
    const wrap = $('board-wrap');
    wrap.onpointerdown = onBoardDown;
    wrap.onpointerleave = () => { if (st.hover >= 0 && !st.drag) { st.hover = -1; renderBoard(); } };
    wrap.oncontextmenu = (e) => {
      e.preventDefault();
      const i = cellAt(e);
      if (i >= 0) removeAt(i);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function setDir(d) {
    const bd = board();
    const c = bd.cells[st.sel];
    if (!c) return;
    pushUndo();
    const isJ = CHIPS[c.t].cat === 'judge';
    if (isJ && st.kind === 'n') { c.b = d; st.kind = 'y'; } else if (isJ) { c.a = d; st.kind = 'n'; } else { c.a = d; c.b = d; }
    setBoard(bd);
    sfx.click();
    render();
  }

  function removeAt(i) { removeSet([i]); }
  function removeSet(list) {
    const bd = board();
    const del = list.filter((i) => bd.cells[i] && bd.cells[i].t !== 'start');
    if (!del.length) return;
    pushUndo();
    for (const i of del) bd.cells[i] = null;
    select(st.multi.filter((i) => !del.includes(i)));
    setBoard(bd);
    sfx.remove();
    render();
  }

  // ── 選んだ紋 ──
  function renderSel() {
    const bd = board();
    const i = st.sel;
    const c = i >= 0 ? bd.cells[i] : null;
    const el = $('sel-panel');
    if (st.multi.length > 1) {
      el.innerHTML = `<h3>${st.multi.length} 個の紋を選んでいる</h3><p class="hint">選んだ紋のどれかをドラッグすると、まとめて動く。矢印キーで1マスずつ動かせる。Delete で外す。</p><div class="row"><button class="btn" id="sel-del">まとめて外す</button><button class="btn" id="sel-none">選ぶのをやめる</button></div>`;
      $('sel-del').onclick = () => removeSet(st.multi);
      $('sel-none').onclick = () => { select([]); render(); };
      return;
    }
    if (!c) {
      el.innerHTML = `<h3>紋</h3><p class="hint">棚の紋を押してからマスを押すか、棚からマスへドラッグして置く。置いた紋をドラッグすると動く。<br>空きマスからドラッグして囲むか、Shift を押しながら押すと、いくつも選んでまとめて動かせる。<br>判断の紋は、向きの印を押すと ○（緑）→ ×（赤）の順に決まる。<br>Delete で外す、Ctrl+Z で戻す、Esc で選ぶのをやめる。</p>`;
      return;
    }
    const d = CHIPS[c.t];
    const isJ = d.cat === 'judge';
    let vals = '';
    if (c.t === 'sp') {
      vals = `<div class="vals">${FAMILIARS[app.fam].sp.map((m, k) => `<button data-v="${k}" class="${(c.v | 0) === k ? 'on' : ''}">${k + 1} ${m.name}</button>`).join('')}</div>`;
    } else if (d.vals) {
      vals = `<div class="vals">${d.vals.map((v, k) => `<button data-v="${k}" class="${(c.v | 0) === k ? 'on' : ''}">${v}</button>`).join('')}</div>`;
    } else if (d.num) {
      const step = d.step || 1;
      vals = `<div class="vals"><button data-dv="${-step}">−</button><button class="on" disabled>${c.v}${d.unit}</button><button data-dv="${step}">＋</button></div>`;
      if (c.t === 'wait') {
        // 技の長さに合わせて待てるように、長さを並べて押せるようにする
        const lens = moveRows(FAMILIARS[app.fam]).map(([, , m, name]) => [name, lenOf(m)]).filter(([, L]) => L && !L.land && L.total <= d.num[1]);
        vals += `<div class="hint" style="margin:6px 0 2px">技の長さに合わせる（出だし＋本体＋戻り）</div><div class="vals">${lens.map(([name, L]) => `<button data-set-wait="${L.total}" class="${c.v === L.total ? 'on' : ''}">${name} ${L.total}</button>`).join('')}</div>`;
      }
    } else if (c.t === 'warp') {
      vals = `<div class="row"><button class="btn" id="warp-pick">${st.warpPick ? '盤のマスを押す…' : '行き先を選ぶ'}</button><span class="hint">行き先 ${(c.v % bd.size) + 1} 列 ${Math.floor(c.v / bd.size) + 1} 行</span></div>`;
    }
    const dirBtns = (key, cls, lab) => `<div class="dirs"><span class="lab ${cls}">${lab}</span>${[0, 1, 2, 3].map((k) => `<button data-${key}="${k}" class="${c[key] === k ? 'on' : ''}"><svg viewBox="0 0 20 20">${ARW[k]}</svg></button>`).join('')}</div>`;
    const dirs = c.t === 'warp' ? '' : isJ ? dirBtns('a', 'y', '○') + dirBtns('b', 'n', '×') : dirBtns('a', 'w', '→');
    el.innerHTML = `<div class="sel-head">${chipIcon(c, app.fam, 48)}<div><div class="nm">${chipLabel(c, app.fam)}</div><div class="dsc">${c.t === 'sp' ? FAMILIARS[app.fam].sp[c.v | 0].short : DESC[c.t] || ''}</div></div></div>${vals}${dirs}${c.t !== 'start' ? '<div class="row"><button class="btn" id="sel-del">外す</button></div>' : ''}`;
    el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { pushUndo(); c.v = Number(b.dataset.v); setBoard(bd); sfx.click(); render(); }; });
    el.querySelectorAll('[data-set-wait]').forEach((b) => { b.onclick = () => { pushUndo(); c.v = Number(b.dataset.setWait); setBoard(bd); sfx.click(); render(); }; });
    el.querySelectorAll('[data-dv]').forEach((b) => {
      b.onclick = () => {
        pushUndo();
        const [lo, hi] = d.num;
        c.v = Math.max(lo, Math.min(hi, c.v + Number(b.dataset.dv)));
        setBoard(bd); sfx.click(); render();
      };
    });
    el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { pushUndo(); c.a = Number(b.dataset.a); if (!isJ) c.b = c.a; setBoard(bd); sfx.click(); render(); }; });
    el.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { pushUndo(); c.b = Number(b.dataset.b); setBoard(bd); sfx.click(); render(); }; });
    const wp = $('warp-pick');
    if (wp) wp.onclick = () => { st.warpPick = !st.warpPick; render(); };
    const del = $('sel-del');
    if (del) del.onclick = () => removeAt(i);
  }

  // ── 使い魔の技 ──
  function moveRows(f) {
    return [
      ['strike', 0, f.strike, '打撃'],
      ['strike', 0, f.air, '空中の打撃'],
      ...f.sp.map((m, k) => ['sp', k, m, m.name]),
    ];
  }
  // 技の長さ（刻み）。着くまで続く技は「着」で表す
  function lenOf(m) {
    if (m.kind === 'hover') return null;
    const land = !!m.untilLand || m.a >= 999;
    const a = land ? 0 : m.a;
    return { s: m.s ?? 0, a, r: m.r ?? 0, land, total: (m.s ?? 0) + a + (m.r ?? 0) };
  }
  function renderMoves() {
    const f = FAMILIARS[app.fam];
    const rows = moveRows(f);
    const maxT = Math.max(40, ...rows.map(([, , m]) => (lenOf(m)?.total || 0) + 4));
    $('moves').innerHTML = `<h3>${f.name}の技 <span class="hint" style="margin:0">体力 ${f.hp}・気力 ${f.orbs}玉（${(f.regen / 60).toFixed(1)}秒で1つ戻る）</span></h3>` + rows.map(([t, v, m, name]) => {
      const tags = [];
      const lv = m.hits?.[0]?.lv || m.proj?.lv;
      if (m.kind === 'proj') tags.push('<span class="tag prj">飛び道具</span>');
      if (m.kind === 'throw') tags.push('<span class="tag thr">投げ</span>');
      if (m.kind === 'counter') tags.push('<span class="tag">当て身</span>');
      if (lv === 'low') tags.push('<span class="tag low">下段</span>');
      if (lv === 'over') tags.push('<span class="tag over">上から</span>');
      if (m.cancel) tags.push('<span class="tag can">戻りを切れる</span>');
      if (m.where === 'air') tags.push('<span class="tag">空中</span>');
      if (m.where === 'both') tags.push('<span class="tag">空中でも</span>');
      const dmg = m.hits?.length ? m.hits.reduce((s, h) => s + h.dmg, 0) : m.proj?.dmg || m.counter?.dmg || 0;
      const L = lenOf(m);
      const w = (n) => `${Math.max(0, (n / maxT) * 100)}%`;
      const seg = (cls, n, lab) => (n > 0 || lab ? `<i class="${cls}" style="width:${w(Math.max(n, lab ? 9 : 0))}">${lab || n}</i>` : '');
      const band = !L ? `<div class="flen"><span class="hint" style="margin:0">続ける行動（1回跳ぶごとに 60刻みまで）</span></div>` : `<div class="flen"><div class="fband">${seg('s', L.s)}${L.land ? seg('a', 0, '着くまで') : seg('a', L.a)}${seg('r', L.r)}</div><b class="ftot">${L.land ? `${L.s ? `${L.s}＋` : ''}着くまで＋${L.r}` : `計 ${L.total}`}</b></div>`;
      return `<div class="move-row">${chipIcon({ t, v }, app.fam, 22)}<div><div class="nm"><b>${name}</b><span class="cost">${'<i class="orb"></i>'.repeat(m.cost)}</span>${dmg ? `<span class="tag">${dmg}</span>` : ''}${tags.join('')}</div>${band}</div></div>`;
    }).join('') + '<p class="hint">帯：<b style="color:#f5c542">出だし</b>・<b style="color:#ff5a4a">本体</b>・<b style="color:#5a8cff">戻り</b>（数は刻み。1秒＝60刻み）</p>';
  }

  // ── 試す・保存・文字列 ──
  function renderSide() {
    const tb = $('try-block');
    if (app.ctx && app.ctx.match) {
      tb.innerHTML = app.storyUI.matchPanel();
      app.storyUI.bindPanel();
    } else {
      // 試し場：勝った相手（クリアの後は全部）と戦って試す
      const opps = app.trialOpps();
      const cur = $('opp') ? $('opp').value : '';
      tb.innerHTML = `<div class="row"><b>試し場</b><select id="opp">${opps.map((o) => `<option value="${o.id}">${o.label}</option>`).join('')}</select></div>
        <div class="row"><button id="btn-try" class="btn primary"><svg viewBox="0 0 20 20"><path d="M5 3 L16 10 L5 17 Z"/></svg>試合</button>${app.prog().cleared ? '<button id="btn-watch" class="btn" title="AI の術式どうしを見る">AI どうしを見る</button>' : ''}<button class="btn" id="btn-map">物語の地図へ</button></div>`;
      $('opp').value = opps.some((o) => o.id === cur) ? cur : opps.some((o) => o.id === app.lastOpp) ? app.lastOpp : opps[0].id;
      bindTry();
    }
    const saved = app.saved[app.fam] || [];
    $('saved').innerHTML = saved.length ? saved.map((s, k) => `<div class="it"><span>${String(s.name).replace(/[<>&"'`]/g, '')}</span><button class="btn" data-load="${k}">開く</button><button class="btn" data-del="${k}">消す</button></div>`).join('') : '<span class="hint">保存した術式はまだない</span>';
    $('saved').querySelectorAll('[data-load]').forEach((b) => {
      b.onclick = () => {
        try {
          const d = decodeProgram(saved[Number(b.dataset.load)].str);
          pushUndo(); setBoard(d.board); select([]); $('prog-name').value = d.board.name; render();
        } catch (e) { app.toast(e.message); }
      };
    });
    $('saved').querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => { saved.splice(Number(b.dataset.del), 1); app.save(); renderSide(); };
    });
    $('prog-name').value = board().name || '';
  }

  function bindOnce() {
    document.querySelectorAll('#shelf-tabs button').forEach((b) => { b.onclick = () => { st.cat = b.dataset.cat; renderShelf(); }; });
    $('prog-name').oninput = (e) => { board().name = e.target.value.slice(0, 12); app.save(); };
    $('btn-save').onclick = () => {
      const bd = board();
      // 名前の欄の今の文字を使う（貼り付けや入力の途中でも取りこぼさない）
      const typed = $('prog-name').value.trim();
      const name = (typed || bd.name || `${FAMILIARS[app.fam].name}の術式`).slice(0, 12);
      bd.name = name;
      (app.saved[app.fam] ||= []).unshift({ name, str: encodeProgram(app.fam, bd) });
      app.save(); app.toast(`「${name}」を保存した`); renderSide();
    };
    $('btn-copy').onclick = () => {
      const s = encodeProgram(app.fam, board());
      navigator.clipboard?.writeText(s).catch(() => {});
      app.modal('術式の文字列', `<p>この文字列を相手に渡すと、同じ術式で戦える（${s.length}文字）。</p><textarea class="str" readonly>${s}</textarea>`);
      $('modal-body').querySelector('textarea.str')?.select(); // 窓の中の欄を選ぶ（対戦の画面にも同じ形の欄がある）
    };
    $('btn-paste').onclick = () => {
      app.modal('術式の文字列を貼る', `<p>貼ると、その使い魔の術式として開く。</p><textarea class="str" id="paste-in" placeholder="FF1-…"></textarea><div class="row"><button class="btn primary" id="paste-go">開く</button></div>`);
      $('paste-go').onclick = () => {
        try {
          const d = decodeProgram($('paste-in').value);
          app.fam = d.famId;
          pushUndo(); setBoard(d.board); select([]);
          app.closeModal();
          app.toast(`${FAMILIARS[d.famId].name}の「${d.board.name || '術式'}」を開いた（魔力 ${manaOf(d.famId, d.board.size)}）`);
          render();
        } catch (e) { app.toast(e.message); }
      };
    };
    $('btn-sample').onclick = () => {
      // 今使えないお手本（まだ開いていない盤・紋、魔力の上限を超える）は、理由を出して開けない
      const p = app.prog();
      const now = app.chipsNow();
      const why = (b) => {
        const out = [];
        if (!p.sizes.includes(b.board.size)) out.push(`${b.board.size}×${b.board.size} はまだ使えない`);
        const locked = [...new Set(b.board.cells.filter(Boolean).map((c) => c.t))].filter((t) => !now.has(t));
        if (locked.length) out.push(`まだ開いていない紋：${locked.map((t) => CHIPS[t].name).join('・')}`);
        const m = manaOf(b.fam, b.board.size);
        if (m > app.limit()) out.push(`魔力 ${m} が上限 ${app.limit()} を超える`);
        return out;
      };
      const all = botsOf(app.fam).map((b) => ({ b, no: why(b) }));
      const list = all.filter((x) => !x.no.length);
      const hid = all.length - list.length;
      const story = app.ctx && app.ctx.match ? '<p class="hint">この試合に勝てる形は、右上の札の「お手本」。ここは AI が組んだ、ふだんの見本。</p>' : '';
      app.modal('AI の見本（AI が組んだ術式）', `<p>開くと、今の盤と入れ替わる（Ctrl+Z で戻せる）。</p>${story}${list.map(({ b }) => `<div class="row sample"><button class="btn" data-bot="${b.id}">開く</button><b>${b.name}</b><span class="tag">${b.type}</span><span class="hint">${b.board.size}×${b.board.size}・魔力 ${manaOf(b.fam, b.board.size)}</span></div>`).join('') || '<p class="hint">今使える見本はまだない。</p>'}${hid ? `<p class="hint">ほかに ${hid} 個は、盤や紋が開くと使える。</p>` : ''}`);
      document.querySelectorAll('[data-bot]').forEach((b) => {
        b.onclick = () => {
          const bot = BOTS.find((x) => x.id === b.dataset.bot);
          pushUndo(); setBoard(cloneBoard(bot.board)); select([]); app.closeModal(); render();
        };
      });
    };
    $('btn-clear').onclick = () => {
      pushUndo();
      const nb = emptyBoard(board().size);
      nb.name = board().name;
      setBoard(nb); select([]); render();
    };
  }

  function bindTry() {
    $('btn-map').onclick = () => app.show('map');
    $('btn-try').onclick = () => {
      const id = $('opp').value;
      app.lastOpp = id;
      app.startFight(app.youSpec(app.fam), id);
    };
    if (!$('btn-watch')) return;
    $('btn-watch').onclick = () => {
      const all = BOTS;
      app.modal('AI どうしを見る', `<div class="row"><select id="w-a">${all.map((b) => `<option value="${b.id}">${FAMILIARS[b.fam].name}：${b.name}</option>`).join('')}</select><b>×</b><select id="w-b">${all.map((b) => `<option value="${b.id}">${FAMILIARS[b.fam].name}：${b.name}</option>`).join('')}</select></div><div class="row"><button class="btn primary" id="w-go">見る</button></div>`);
      $('w-a').value = 'fox-zone';
      $('w-b').value = 'cat-rush';
      $('w-go').onclick = () => {
        const a = BOTS.find((x) => x.id === $('w-a').value);
        app.closeModal();
        app.startFight({ fam: a.fam, board: cloneBoard(a.board), name: a.name }, $('w-b').value);
      };
    };
  }

  D.key = (e) => {
    if (e.key === 'Escape') { if (st.tool || st.multi.length || st.warpPick) { st.tool = null; select([]); st.warpPick = false; render(); return true; } }
    if ((e.key === 'Delete' || e.key === 'Backspace') && st.multi.length) { removeSet(st.multi); return true; }
    const arrow = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (arrow && st.multi.length) { if (moveSet(st.multi, arrow[0], arrow[1])) render(); return true; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      const u = st.undo.pop();
      if (u) { app.fam = u.fam; app.boards[u.fam] = u.bd; app.save(); select([]); render(); }
      return true;
    }
    return false;
  };

  function render() {
    renderShelf();
    renderTop();
    renderBoard();
    renderSel();
    renderMoves();
    renderSide();
  }

  D.render = render;
  D.select = select;
  D.pushUndo = pushUndo;
  bindOnce();
  bindBoard();
  return D;
}

export { GLOSSARY };
