// ボットの総当たり。使い魔ごとの勝ち・試合の長さ・時間切れを出す。
// node tools/measure.mjs [--bodies 10] [--detail]
import { runFight } from '../src/core/fight.js';
import { BOTS } from '../src/core/bots.js';
import { bonusOrbs, FAMILIARS } from '../src/core/data.js';

const args = process.argv.slice(2);
const bodies = Number(args[args.indexOf('--bodies') + 1]) || 10;
const detail = args.includes('--detail');

const spec = (b) => ({ fam: b.fam, board: b.board, bonus: bonusOrbs(b.fam, b.board.size) });
const rows = [];
const fam = {};
const bot = {};
let n = 0;
let time = 0;
let ticks = 0;
let draws = 0;
const t0 = Date.now();
for (const a of BOTS) {
  for (const b of BOTS) {
    if (a === b) continue;
    const r = runFight(spec(a), spec(b), { stageBodies: bodies });
    n++;
    ticks += r.ticks;
    if (r.reason === 'time') time++;
    if (r.winner < 0) draws++;
    const add = (o, k, w) => { o[k] ??= { w: 0, n: 0 }; o[k].n++; o[k].w += w; };
    const wa = r.winner === 0 ? 1 : r.winner === 1 ? 0 : 0.5;
    add(bot, a.id, wa);
    add(bot, b.id, 1 - wa);
    if (a.fam !== b.fam) { add(fam, a.fam, wa); add(fam, b.fam, 1 - wa); }
    rows.push(`${a.id.padEnd(14)} vs ${b.id.padEnd(14)} ${r.winner === 0 ? 'A' : r.winner === 1 ? 'B' : '='} ${r.reason.padEnd(4)} ${(r.ticks / 60).toFixed(1).padStart(5)}s  hp ${r.hpPct.join('/')}  combo ${r.stats.map((s) => s.maxCombo).join('/')} cuts ${r.stats.map((s) => s.cuts).join('/')}`);
  }
}
if (detail) console.log(rows.join('\n'));
console.log(`試合 ${n}（${Date.now() - t0}ms）  平均 ${(ticks / n / 60).toFixed(1)}秒  時間切れ ${Math.round((100 * time) / n)}%  引き分け ${draws}`);
console.log('使い魔（同じ使い魔どうしを除く）');
for (const [k, v] of Object.entries(fam)) console.log(`  ${FAMILIARS[k].name.padEnd(6)} ${Math.round((100 * v.w) / v.n)}%  (${v.n})`);
console.log('型');
for (const [k, v] of Object.entries(bot)) console.log(`  ${k.padEnd(14)} ${Math.round((100 * v.w) / v.n)}%`);
