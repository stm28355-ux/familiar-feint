// 物語のメインとサイドのお手本を作って src/core/story-answers.js に書く
// 灯り狐・その時に使える盤と紋・魔力の上限の中で、読める形（稽古の答えと灯り狐の見本）を先に試し、
// 倒して勝てなければそこから探す。片づけて（読まれない紋・何も決めていない判断なし・一番小さい盤）、
// 「残した体力＋削った体力」が多い（倒して勝つ物が先）・盤が小さい・紋が少ない順に選ぶ。
// node tools/answers.mjs
import fs from 'node:fs';
import { MATCHES, chipsBefore } from '../src/core/story.js';
import { sizesAt } from '../src/core/audit.js';
import { BOTS } from '../src/core/bots.js';
import { runFight } from '../src/core/fight.js';
import { bonusOrbs, manaOf } from '../src/core/data.js';
import { encodeProgram, cloneBoard } from '../src/core/program.js';
import { search } from '../src/core/search.js';
import { tidy, inspect } from '../src/core/tidy.js';

const used = (bd) => [...new Set(bd.cells.filter(Boolean).map((c) => c.t))];
const out = {};
for (const m of MATCHES) {
  if (m.kind === 't' || m.answer) continue;
  const { chips } = chipsBefore(m.id);
  const sizes = sizesAt(m.id);
  const ok = (bd) => sizes.includes(bd.size) && used(bd).every((c) => chips.has(c)) && manaOf('fox', bd.size) <= m.mana;
  const sp = (fam, board, hp) => ({ fam, board, hp, bonus: bonusOrbs(fam, board.size, 'normal', m.mana) });
  const opp = { fam: m.opp.fam, board: m.opp.board, hp: m.opp.hp };
  // 勝てば 残した体力＋削った体力（倒せば 100 を超える）。負け・引き分けは -1
  const tryBd = (bd) => { const r = runFight(sp('fox', bd), sp(opp.fam, opp.board, opp.hp)); return r.winner === 0 ? r.hpPct[0] + 100 - r.hpPct[1] : -1; };
  const named = [...MATCHES.filter((x) => x.answer).map((x) => [x.title, x.answer.board]), ...BOTS.filter((b) => b.fam === 'fox').map((b) => [b.name, b.board])].filter(([, bd]) => ok(bd));
  let pool = named.map(([name, bd]) => ({ name, bd: tidy(bd), hp: tryBd(tidy(bd)) })).filter((x) => x.hp >= 0);
  // 読める形で、倒して体力が 40% 以上残る物がなければ、そこから探して良い方を使う
  if (!pool.length || Math.max(...pool.map((x) => x.hp)) < 140) {
    for (const [name, bd] of named) {
      if (bd.size !== 5) continue;
      for (let seed = 1; seed <= 6; seed++) {
        const r = search('fox', 5, [opp], { iters: 150, seed, init: bd, allow: chips, opt: { limit: m.mana } });
        const t = tidy(r.board);
        if (ok(t)) { const hp = tryBd(t); if (hp >= 0) pool.push({ name: `${name}を直した形`, bd: t, hp, found: true }); }
      }
    }
  }
  pool.sort((a, b) => b.hp - a.hp || a.bd.size - b.bd.size || inspect(a.bd).used - inspect(b.bd).used);
  const best = pool[0];
  if (!best) { console.log(`${m.id} 見つからない`); process.exitCode = 1; continue; }
  const bd = cloneBoard(best.bd);
  bd.name = 'お手本';
  out[m.id] = encodeProgram('fox', bd);
  console.log(`${m.id.padEnd(3)} ${best.found ? '探した' : '読める形'}：${best.name}（${bd.size}×${bd.size}・紋 ${inspect(bd).used}・残した＋削った体力 ${best.hp}）`);
}
const head = `// 物語のメインとサイドのお手本（灯り狐・その時に開いている盤と紋・魔力の上限の中）。tools/answers.mjs が書く
// 物語の「お手本」に使う。決まりや相手を変えたら書き直す（テスト test/story.test.js が見張る）
`;
fs.writeFileSync(new URL('../src/core/story-answers.js', import.meta.url), `${head}export const STORY_ANSWERS = ${JSON.stringify(out, null, 2)};\n`);
