// 使い魔ごとに強い術式を探し、上位どうしの勝ちを出す（C19）
// node tools/search.mjs [--iters 300] [--size 5] [--rounds 2] [--seeds 3]
import { search } from '../src/core/search.js';
import { BOTS, botsOf } from '../src/core/bots.js';
import { runFight } from '../src/core/fight.js';
import { FAMILIAR_ORDER, FAMILIARS, bonusOrbs } from '../src/core/data.js';
import { encodeProgram } from '../src/core/program.js';

const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const iters = arg('--iters', 300);
const size = arg('--size', 5);
const rounds = arg('--rounds', 2);
const seeds = arg('--seeds', 3);
const t0 = Date.now();

let tops = {};
for (let r = 0; r < rounds; r++) {
  const next = {};
  for (const fam of FAMILIAR_ORDER) {
    const opps = [...BOTS.filter((b) => b.fam !== fam), ...Object.entries(tops).filter(([f]) => f !== fam).flatMap(([f, l]) => l.map((b) => ({ fam: f, board: b })))];
    const list = [];
    for (let s = 1; s <= seeds; s++) {
      const init = s === 1 ? botsOf(fam).find((b) => b.board.size === size)?.board : (tops[fam]?.[s - 1] || null);
      list.push(search(fam, size, opps, { iters, seed: s * 7919 + r * 31 + fam.length, init }));
    }
    list.sort((a, b) => b.score - a.score);
    next[fam] = list.map((x) => x.board);
    console.log(`round ${r + 1} ${FAMILIARS[fam].name} 点 ${list.map((x) => x.score.toFixed(2)).join(' / ')}（相手 ${opps.length}）`);
  }
  tops = next;
}

// 上位どうし（使い魔ごとの1位）
console.log('\n上位どうしの勝ち（行が左）');
const best = Object.fromEntries(FAMILIAR_ORDER.map((f) => [f, tops[f][0]]));
const spec = (f) => ({ fam: f, board: best[f], bonus: bonusOrbs(f, best[f].size) });
let lens = 0;
let n = 0;
let time = 0;
for (const a of FAMILIAR_ORDER) {
  const row = [];
  for (const b of FAMILIAR_ORDER) {
    if (a === b) { row.push('  -- '); continue; }
    let w = 0;
    let m = 0;
    for (const ba of tops[a].slice(0, 2)) for (const bb of tops[b].slice(0, 2)) {
      const sa = { fam: a, board: ba, bonus: bonusOrbs(a, ba.size) };
      const sb = { fam: b, board: bb, bonus: bonusOrbs(b, bb.size) };
      const r1 = runFight(sa, sb);
      const r2 = runFight(sb, sa);
      w += (r1.winner === 0 ? 1 : r1.winner < 0 ? 0.5 : 0) + (r2.winner === 1 ? 1 : r2.winner < 0 ? 0.5 : 0);
      m += 2;
      lens += r1.ticks + r2.ticks; n += 2;
      time += (r1.reason === 'time') + (r2.reason === 'time');
    }
    row.push(`${String(Math.round((w / m) * 100)).padStart(4)}%`);
  }
  console.log(`${FAMILIARS[a].name.padEnd(6)} ${row.join('')}`);
}
console.log(`平均 ${(lens / n / 60).toFixed(1)}秒 時間切れ ${Math.round((100 * time) / n)}%  (${Date.now() - t0}ms)`);
for (const f of FAMILIAR_ORDER) console.log(`${f}: ${encodeProgram(f, best[f])}`);
