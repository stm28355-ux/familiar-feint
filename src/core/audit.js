// 遊ぶ人の目に触れる術式の総点検：読まれない紋・広すぎる盤・その時点で使えない大きさや紋・魔力の上限
// 道具 tools/audit.mjs とテスト test/story.test.js が使う
import { MATCHES, MATCH, chipsBefore, rematchOf, REMATCH_IDS } from './story.js';
import { STORY_ANSWERS } from './story-answers.js';
import { BOTS, DUMMY } from './bots.js';
import { STRONG } from './strong.js';
import { decodeProgram } from './program.js';
import { manaOf } from './data.js';
import { inspect } from './tidy.js';

export function sizesAt(id) {
  const need = new Set();
  const walk = (x) => { for (const o of MATCH[x].open) if (!need.has(o)) { need.add(o); walk(o); } };
  walk(id);
  return [5, ...(need.has('m2') ? [7] : []), ...(need.has('m4') ? [9] : [])];
}

export function auditAll() {
let bad = 0;
const rows = [];
const used = (bd) => [...new Set(bd.cells.filter(Boolean).map((c) => c.t))];
function check(label, fam, bd, ctx = {}) {
  const r = inspect(bd);
  const notes = [];
  if (r.dead) notes.push(`読まれない紋 ${r.dead}`);
  if (r.same) notes.push(`○×が同じ行き先の判断 ${r.same}`);
  if (r.need < bd.size) notes.push(`${bd.size}×${bd.size} → ${r.need}×${r.need} に収まる`);
  if (ctx.sizes && !ctx.sizes.includes(bd.size)) notes.push(`まだ使えない盤 ${bd.size}×${bd.size}`);
  if (ctx.chips) { const x = used(bd).filter((c) => !ctx.chips.has(c)); if (x.length) notes.push(`まだ開いていない紋 ${x.join(',')}`); }
  if (ctx.mana && manaOf(fam, bd.size) > ctx.mana) notes.push(`魔力 ${manaOf(fam, bd.size)} が上限 ${ctx.mana} を超える`);
  if (notes.length) { bad++; rows.push(`× ${label}（${fam}・${bd.size}×${bd.size}・紋 ${r.used}）：${notes.join('・')}`); }
  else rows.push(`  ${label}（${fam}・${bd.size}×${bd.size}・紋 ${r.used}）`);
}

for (const m of MATCHES) {
  const { chips } = chipsBefore(m.id);
  const sizes = sizesAt(m.id);
  const ans = m.answer ? { fam: m.answer.fam, board: m.answer.board } : STORY_ANSWERS[m.id] ? (() => { const d = decodeProgram(STORY_ANSWERS[m.id]); return { fam: d.famId, board: d.board }; })() : null;
  if (ans) check(`${m.id} お手本`, ans.fam, ans.board, { sizes, chips, mana: m.mana });
  check(`${m.id} 相手`, m.opp.fam, m.opp.board, m.kind === 't' ? {} : { chips });
}
for (const id of REMATCH_IDS) { const r = rematchOf(id); check(`本気 ${id}`, r.opp.fam, r.opp.board, { mana: 100 }); }
for (const b of [...BOTS, DUMMY]) check(`見本 ${b.id}`, b.fam, b.board, { mana: 100 });
for (const [fam, s] of Object.entries(STRONG)) { const d = decodeProgram(s); check(`強い ${fam}`, d.famId, d.board, { mana: 100 }); }

return { rows, bad };
}
