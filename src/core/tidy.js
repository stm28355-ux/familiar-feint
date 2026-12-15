// 術式の片づけと点検：読まれない紋・広すぎる盤を見つけて、同じ動きのまま小さくする
import { CHIPS } from './data.js';
import { startIndex, nextIndex, stepIndex, DIRS } from './program.js';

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

// ○と×がどちらも同じ所へ行く判断（何も決めていない）の位置
export function sameJudges(bd) {
  const counts = bd.cells.filter((c) => c && c.t === 'count').length;
  const out = [];
  const R = reachable(bd);
  for (const i of R) {
    const c = bd.cells[i];
    if (!c || CHIPS[c.t].cat !== 'judge') continue;
    // 数えるは数を持つので、ほかの数えると数を分け合うときは残す
    if (c.t === 'count' && counts > 1) continue;
    if (nextIndex(bd, i, c.a) === nextIndex(bd, i, c.b)) out.push(i);
  }
  return out;
}

// 何も決めていない判断を外し、そこへ来ていた矢印を行き先へつなぎ直す（つなげない所は残す）
export function simplify(bd) {
  let cur = { ...bd, cells: bd.cells.map((c) => (c ? { ...c } : null)) };
  for (let guard = 0; guard < 40; guard++) {
    let done = false;
    for (const i of sameJudges(cur)) {
      const c = cur.cells[i];
      const d = nextIndex(cur, i, c.a);
      // ここへ来る矢印（スタート・行動・判断の○×・ワープ）
      const fixes = [];
      let ok = true;
      cur.cells.forEach((k, j) => {
        if (!k || j === i) return;
        if (k.t === 'warp') {
          if ((k.v | 0) !== i) return;
          if (d < 0) ok = false; // ワープの行き先をスタートにはできないので残す
          else fixes.push(() => { k.v = d; });
          return;
        }
        const keys = CHIPS[k.t] && CHIPS[k.t].cat === 'judge' ? ['a', 'b'] : ['a'];
        for (const key of keys) {
          if (stepIndex(cur, j, k[key]) !== i) continue;
          if (d < 0) continue; // 行き先がスタートなら、外すだけで同じ（空きマスの先はスタート）
          const dd = DIRS.findIndex((_, q) => stepIndex(cur, j, q) === d);
          if (dd < 0) { ok = false; return; }
          fixes.push(() => { k[key] = dd; });
        }
      });
      if (!ok) continue;
      fixes.forEach((f) => f());
      cur.cells[i] = null;
      done = true;
      break;
    }
    if (!done) break;
  }
  const R = reachable(cur);
  cur.cells = cur.cells.map((c, i) => (R.has(i) ? c : null));
  return cur;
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
  return { dead, span, need, used: R.size, box: [x0, y0], same: sameJudges(bd).length };
}

// 読まれない紋を外し、読まれる紋を左上へ寄せて一番小さい盤に移す（読む順は変わらない）
export function tidy(bd0) {
  const bd = simplify(bd0);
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
