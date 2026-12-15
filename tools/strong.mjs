// 本気の術式（クリアの後の再戦の相手）を作り直して src/core/strong.js に書く
// 使い魔ごとに 5×5 と 7×7 で探し、片づけ（読まれない紋を外し、収まる一番小さい盤へ）てから、
// ほかの使い魔の上位と手書きの見本に一番多く勝つものを選ぶ。
// node tools/strong.mjs [--iters 250] [--seeds 3]
import fs from 'node:fs';
import { search } from '../src/core/search.js';
import { BOTS, botsOf } from '../src/core/bots.js';
import { runFight } from '../src/core/fight.js';
import { FAMILIAR_ORDER, FAMILIARS, bonusOrbs } from '../src/core/data.js';
import { encodeProgram } from '../src/core/program.js';
import { tidy, inspect } from '../src/core/tidy.js';

const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const iters = arg('--iters', 250);
const seeds = arg('--seeds', 3);
const t0 = Date.now();

const cands = {};
for (const fam of FAMILIAR_ORDER) {
  const opps = BOTS.filter((b) => b.fam !== fam);
  cands[fam] = [];
  for (const size of [5, 7]) {
    for (let s = 1; s <= seeds; s++) {
      const init = s === 1 ? botsOf(fam).find((b) => b.board.size === size)?.board : null;
      const r = search(fam, size, opps, { iters, seed: s * 7919 + size * 31 + fam.length, init });
      cands[fam].push(tidy(r.board));
    }
  }
  console.log(`${FAMILIARS[fam].name} 探した（${((Date.now() - t0) / 1000).toFixed(0)}秒）`);
}

const spec = (fam, board) => ({ fam, board, bonus: bonusOrbs(fam, board.size) });
const winRate = (fam, bd, pool) => {
  let w = 0, n = 0;
  for (const o of pool) {
    const r1 = runFight(spec(fam, bd), spec(o.fam, o.board));
    const r2 = runFight(spec(o.fam, o.board), spec(fam, bd));
    w += (r1.winner === 0 ? 1 : r1.winner < 0 ? 0.5 : 0) + (r2.winner === 1 ? 1 : r2.winner < 0 ? 0.5 : 0);
    n += 2;
  }
  return w / n;
};
const out = {};
for (const fam of FAMILIAR_ORDER) {
  const pool = [...BOTS.filter((b) => b.fam !== fam), ...FAMILIAR_ORDER.filter((f) => f !== fam).flatMap((f) => cands[f].map((board) => ({ fam: f, board })))];
  const scored = cands[fam].map((bd) => ({ bd, w: winRate(fam, bd, pool) })).sort((a, b) => b.w - a.w);
  const best = scored[0].bd;
  best.name = ''; // 再戦では「本気の術式」と出る
  out[fam] = encodeProgram(fam, best);
  const r = inspect(best);
  console.log(`${FAMILIARS[fam].name.padEnd(6)} ${best.size}×${best.size} 紋 ${r.used} 勝ち ${Math.round(scored[0].w * 100)}%（候補 ${scored.map((x) => `${x.bd.size}:${Math.round(x.w * 100)}`).join(' ')}）`);
}

const head = `// 本気の術式（クリアの後の再戦の相手）。tools/strong.mjs が書く（探すボットの 5×5・7×7 の上位を片づけ、ほかの上位と見本に一番多く勝つもの）\n`;
fs.writeFileSync(new URL('../src/core/strong.js', import.meta.url), `${head}export const STRONG = ${JSON.stringify(out, null, 2)};\n`);
console.log(`書いた（${((Date.now() - t0) / 1000).toFixed(0)}秒）`);
