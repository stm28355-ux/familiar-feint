import test from 'node:test';
import assert from 'node:assert/strict';
import { MATCHES, chipsBefore, progressOf, starsOf } from '../src/core/story.js';
import { STORY_ANSWERS } from '../src/core/story-answers.js';
import { decodeProgram } from '../src/core/program.js';
import { runFight } from '../src/core/fight.js';
import { bonusOrbs } from '../src/core/data.js';

const used = (bd) => new Set(bd.cells.filter(Boolean).map((c) => c.t));

test('物語の試合はどれも、その時開いている紋だけのお手本で勝てる', () => {
  for (const m of MATCHES) {
    const { chips } = chipsBefore(m.id);
    const ans = m.answer || (STORY_ANSWERS[m.id] && { fam: 'fox', board: decodeProgram(STORY_ANSWERS[m.id]).board });
    assert.ok(ans, `${m.id} にお手本がない`);
    for (const c of used(ans.board)) assert.ok(chips.has(c), `${m.id} のお手本に開いていない紋 ${c}`);
    if (m.kind !== 't') for (const c of used(m.opp.board)) assert.ok(chips.has(c), `${m.id} の相手に開いていない紋 ${c}`);
    const r = runFight({ fam: ans.fam, board: ans.board, bonus: bonusOrbs(ans.fam, ans.board.size, 'normal', m.mana) }, { fam: m.opp.fam, board: m.opp.board, hp: m.opp.hp, bonus: bonusOrbs(m.opp.fam, m.opp.board.size, 'normal', m.mana) });
    assert.equal(r.winner, 0, `${m.id} のお手本が勝てない（${r.reason}）`);
  }
});

test('進み具合：最初は灯り狐と 5×5、メインで魔力と盤が開き、サイドで使い魔が増える', () => {
  let p = progressOf({ stars: {} });
  assert.deepEqual(p.owned, ['fox']);
  assert.deepEqual(p.sizes, [5]);
  assert.equal(p.mana, 50);
  assert.ok(p.open.includes('t1') && !p.open.includes('t2'));
  const all = Object.fromEntries(MATCHES.map((m) => [m.id, 1]));
  p = progressOf({ stars: all });
  assert.equal(p.owned.length, 10);
  assert.deepEqual(p.sizes, [5, 7, 9]);
  assert.equal(p.mana, 100);
  assert.ok(p.cleared);
});

test('★：勝つ・体力半分・魔力 n 以下', () => {
  const m = MATCHES[0];
  assert.equal(starsOf(m, { winner: 1, hpPct: [100, 0] }, 45), 0);
  assert.equal(starsOf(m, { winner: 0, hpPct: [40, 0] }, 99), 1);
  assert.equal(starsOf(m, { winner: 0, hpPct: [60, 0] }, 45), 3);
});

test('遊ぶ人に見せる術式は、読まれない紋がなく、盤が広すぎず、その時点で使える大きさ・紋・魔力の中', async () => {
  const { auditAll } = await import('../src/core/audit.js');
  const { rows, bad } = auditAll();
  assert.equal(bad, 0, rows.filter((r) => r.startsWith('×')).join('\n'));
});
