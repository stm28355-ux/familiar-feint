// 強い術式を探すボット（山登り）。釣り合いを測る物差し（C19）
import { runFight } from './fight.js';
import { CHIPS, bonusOrbs } from './data.js';
import { emptyBoard, cloneBoard } from './program.js';
import { simplify, reachable, sameJudges } from './tidy.js';

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const JUDGES = ['dist', 'dist', 'dist', 'omove', 'omove', 'oheight', 'proj', 'result', 'myen', 'count', 'wall', 'oen', 'hp', 'time'];
const ACTS = ['walk', 'walk', 'strike', 'strike', 'guard', 'jump', 'crouch', 'sp', 'sp', 'sp', 'cut', 'cut', 'wait', 'flip'];

function randVal(t, R) {
  const d = CHIPS[t];
  if (t === 'sp') return Math.floor(R() * 3);
  if (d.vals) return Math.floor(R() * (t === 'hp' ? 6 : d.vals.length));
  if (d.num) {
    const [lo, hi] = d.num;
    const top = t === 'wait' ? 20 : t === 'myen' || t === 'oen' ? 8 : hi;
    const step = d.step || 1;
    return lo + step * Math.floor(R() * ((top - lo) / step + 1));
  }
  return 0;
}

export function randChip(R, allow = null) {
  const judge = R() < 0.45;
  let pool = judge ? JUDGES : ACTS;
  if (allow) { pool = pool.filter((k) => allow.has(k)); if (!pool.length) pool = ACTS.filter((k) => allow.has(k)); }
  const t = pool[Math.floor(R() * pool.length)];
  return { t, v: randVal(t, R), a: Math.floor(R() * 4), b: Math.floor(R() * 4) };
}

// 読まれる紋とその隣を主に変える（読まれないマスをいじっても動きは変わらず、試合を回すだけ無駄になる）
function hotCells(bd) {
  const n = bd.size;
  const hot = new Set();
  for (const i of reachable(bd)) {
    hot.add(i);
    const x = i % n, y = Math.floor(i / n);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < n && yy < n) hot.add(yy * n + xx); }
  }
  return [...hot];
}

export function mutate(bd, R, allow = null) {
  const nb = cloneBoard(bd);
  const n = nb.cells.length;
  const hot = hotCells(bd);
  const k = 1 + Math.floor(R() * 3);
  for (let j = 0; j < k; j++) {
    const i = R() < 0.9 ? hot[Math.floor(R() * hot.length)] : Math.floor(R() * n);
    const c = nb.cells[i];
    const r = R();
    if (c && c.t === 'start') { c.a = Math.floor(R() * 4); continue; }
    if (!c || r < 0.35) nb.cells[i] = randChip(R, allow);
    else if (r < 0.55) c.v = randVal(c.t, R);
    else if (r < 0.8) { if (R() < 0.5) c.a = Math.floor(R() * 4); else c.b = Math.floor(R() * 4); }
    else nb.cells[i] = null;
  }
  return nb;
}

export function score(fam, bd, opps, opt = {}) {
  const me = { fam, board: bd, bonus: bonusOrbs(fam, bd.size, 'normal', opt.limit ?? 100) };
  let s = 0;
  let ko = 0;
  for (const o of opps) {
    const them = { fam: o.fam, board: o.board, hp: o.hp, bonus: bonusOrbs(o.fam, o.board.size, 'normal', opt.limit ?? 100) };
    const r = runFight(me, them, opt);
    if (r.winner === 0) { s += 1; if (r.reason === 'ko') ko++; } else if (r.winner < 0) s += 0.5;
    s += (r.hpPct[0] - r.hpPct[1]) / 1000;
  }
  // 倒して勝つ術式を好む（時間切れの守り合いを減らす）
  return s + ko * 0.15;
}

export function search(fam, size, opps, { iters = 300, seed = 1, init = null, opt = {}, allow = null } = {}) {
  const R = rng(seed);
  let best = init ? cloneBoard(init) : emptyBoard(size);
  if (!init) for (let i = 0; i < size * 2; i++) best = mutate(best, R, allow);
  best = prune(best);
  // 何も決めていない判断（○×が同じ行き先）が残る形は選ばない（見る人には余分にしか見えない）
  const junk = (bd) => sameJudges(bd).length > 0;
  let bs = junk(best) ? -Infinity : score(fam, best, opps, opt);
  const key = (bd) => JSON.stringify(bd.cells);
  let skipped = 0;
  for (let it = 0; it < iters; it++) {
    const cand = prune(mutate(best, R, allow));
    // 読む紋が変わらない手は試合を回さない（数に入れない。ただし続きすぎたら打ち切る）
    if (key(cand) === key(best)) { if (++skipped < iters * 4) it--; continue; }
    if (junk(cand)) continue;
    const cs = score(fam, cand, opps, opt);
    if (cs >= bs) { best = cand; bs = cs; }
  }
  return { board: best, score: bs };
}

// 読まれない紋と、何も決めていない判断を外す（盤の大きさと位置はそのまま）
export function prune(bd) {
  const nb = simplify(cloneBoard(bd));
  nb.name = bd.name || '';
  return nb;
}
