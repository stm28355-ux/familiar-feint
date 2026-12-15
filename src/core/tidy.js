// 術式の片づけと点検：読まれない紋・広すぎる盤を見つけて、同じ動きのまま小さくする
import { CHIPS } from './data.js';
import { startIndex, nextIndex } from './program.js';

// スタートから矢印をたどって読まれうるマス
export function reachable(bd) {
  const seen = new Set();
  const s = startIndex(bd);
  if (s < 0) return seen;
  const todo = [s];
  while (todo.length) {
    const i = todo.pop();
    if (seen.has(i)) continue;
    seen.add(i);
    const c = bd.cells[i];
    const go = (j) => { if (j >= 0 && bd.cells[j] && !seen.has(j)) todo.push(j); };
    if (c.t === 'warp') { const j = c.v | 0; if (j !== i) go(j); continue; }
    go(nextIndex(bd, i, c.a));
    if (CHIPS[c.t].cat === 'judge') go(nextIndex(bd, i, c.b));
  }
  return seen;
}

// 読まれない紋の数・読まれる紋が収まる一番小さい盤
export function inspect(bd) {
  const R = reachable(bd);
  const n = bd.size;
  const dead = bd.cells.filter(Boolean).length - R.size;
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (const i of R) { const x = i % n, y = Math.floor(i / n); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const span = Math.max(x1 - x0, y1 - y0) + 1;
  const need = span <= 5 ? 5 : span <= 7 ? 7 : 9;
  return { dead, span, need, used: R.size, box: [x0, y0] };
}

// 読まれない紋を外し、読まれる紋を左上へ寄せて一番小さい盤に移す（読む順は変わらない）
export function tidy(bd) {
  const R = reachable(bd);
  const { need, box: [x0, y0] } = inspect(bd);
  const n = bd.size;
  const m = need;
  const at = (i) => (Math.floor(i / n) - y0) * m + (i % n) - x0;
  const cells = new Array(m * m).fill(null);
  for (const i of R) {
    const c = { ...bd.cells[i] };
    if (c.t === 'warp') c.v = at(c.v | 0);
    cells[at(i)] = c;
  }
  return { size: m, cells, name: bd.name || '' };
}
