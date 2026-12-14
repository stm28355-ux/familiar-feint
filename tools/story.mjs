// 物語の試合を確かめる：相手はその時開いている紋だけ・お手本が勝つ・稽古は前のお手本では勝てない
// node tools/story.mjs [--search]
import { MATCHES, MATCH, chipsBefore, progressOf } from '../src/core/story.js';
import { runFight } from '../src/core/fight.js';
import { BOTS } from '../src/core/bots.js';
import { FAMILIARS, bonusOrbs, manaOf } from '../src/core/data.js';
import { search } from '../src/core/search.js';
import { encodeProgram, decodeProgram } from '../src/core/program.js';
import { STORY_ANSWERS } from '../src/core/story-answers.js';
const answers = {};

const useSearch = process.argv.includes('--search');
const used = (bd) => new Set(bd.cells.filter(Boolean).map((c) => c.t));
const spec = (fam, board, limit = 100, hp) => ({ fam, board, hp, bonus: bonusOrbs(fam, board.size, 'normal', limit) });
const fight = (a, b, limit) => runFight(spec(a.fam, a.board, limit), spec(b.fam, b.board, limit, b.hp));
let bad = 0;
let prevAnswer = null;
const save = { stars: {} };
for (const m of MATCHES) {
  const { chips } = chipsBefore(m.id);
  const extra = [...used(m.opp.board)].filter((c) => !chips.has(c));
  const prog = progressOf(save);
  const notes = [];
  if (extra.length && m.kind !== 't') { notes.push(`相手が開いていない紋：${extra.join(',')}`); bad++; }
  let win = null;
  if (m.answer) {
    const ex = [...used(m.answer.board)].filter((c) => !chips.has(c));
    if (ex.length) { notes.push(`お手本が開いていない紋：${ex.join(',')}`); bad++; }
    const r = fight(m.answer, m.opp, m.mana);
    win = r.winner === 0 ? `お手本 勝ち ${(r.ticks / 60).toFixed(1)}秒 体力${r.hpPct[0]}%` : `お手本 負け/引き分け（${r.reason}）`;
    if (r.winner !== 0) bad++;
    if (m.kind === 't' && prevAnswer) {
      const r2 = fight(prevAnswer, m.opp, m.mana);
      if (r2.winner === 0) notes.push(`前のお手本でも勝てる（体力${r2.hpPct[0]}%）`);
    }
    prevAnswer = m.answer;
  } else {
    // 持っている使い魔のお手本（開いた紋・魔力の上限の中）で勝てるか
    const cands = BOTS.filter((b) => prog.owned.includes(b.fam) && [...used(b.board)].every((c) => chips.has(c)) && manaOf(b.fam, b.board.size) <= m.mana && prog.sizes.includes(b.board.size));
    const wins = cands.filter((b) => fight(b, m.opp, m.mana).winner === 0).map((b) => b.id);
    win = `持っているお手本 ${wins.length}/${cands.length} 勝ち（${wins.join(' ')}）`;
    if (useSearch) {
      // 灯り狐・5×5・開いている紋だけで、短い時間に勝てる術式を探す（物語のお手本）
      let found = null;
      for (let seed = 1; seed <= 6 && !found; seed++) {
        const init = BOTS.find((b) => b.fam === 'fox' && b.board.size === 5 && [...used(b.board)].every((c) => chips.has(c)))?.board;
        const r = search('fox', 5, [{ fam: m.opp.fam, board: m.opp.board, hp: m.opp.hp }], { iters: 300, seed, init: seed % 2 ? init : null, allow: chips, opt: { limit: m.mana } });
        const chk = fight({ fam: 'fox', board: r.board }, m.opp, m.mana);
        if (chk.winner === 0) found = { r, chk, seed };
      }
      if (found) { win += `／探すボット 勝ち（seed ${found.seed}、${(found.chk.ticks / 60).toFixed(1)}秒）`; answers[m.id] = encodeProgram('fox', found.r.board); }
      else { win += '／探すボット 負け'; bad++; }
    } else {
      const sa = STORY_ANSWERS[m.id] && decodeProgram(STORY_ANSWERS[m.id]);
      const ok = sa && fight({ fam: sa.famId, board: sa.board }, m.opp, m.mana).winner === 0;
      win += ok ? '／置いた答え 勝ち' : '／置いた答え 負け';
      if (!ok) bad++;
    }
  }
  console.log(`${m.id.padEnd(3)} ${m.title.padEnd(14)} ${win}${notes.length ? '  ★' + notes.join('・') : ''}`);
  save.stars[m.id] = 1;
}
console.log(bad ? `問題 ${bad}` : '問題なし');
if (useSearch) console.log(JSON.stringify(answers, null, 1));
process.exitCode = bad ? 1 : 0;
