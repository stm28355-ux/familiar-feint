import test from 'node:test';
import assert from 'node:assert/strict';
import { createFight, stepFight, runFight } from '../src/core/fight.js';
import { parseGrid, encodeProgram, decodeProgram, emptyBoard } from '../src/core/program.js';
import { BOTS } from '../src/core/bots.js';
import { bonusOrbs, C } from '../src/core/data.js';

const idle = parseGrid(['S>']);
const spec = (fam, board, bonus = 0) => ({ fam, board, bonus });
const runUntil = (st, fn, max = 3600) => { for (let i = 0; i < max && !st.over; i++) { stepFight(st); if (fn(st)) return true; } return false; };

test('同じ2つの術式は必ず同じ試合になる', () => {
  for (let i = 0; i < BOTS.length; i++) {
    const a = BOTS[i];
    const b = BOTS[(i + 3) % BOTS.length];
    const s = (x) => spec(x.fam, x.board, bonusOrbs(x.fam, x.board.size));
    const r1 = runFight(s(a), s(b));
    const r2 = runFight(s(a), s(b));
    assert.deepEqual(r1, r2);
  }
});

test('何もしない2体は時間切れで引き分け', () => {
  const r = runFight(spec('fox', idle), spec('fox', idle));
  assert.equal(r.reason, 'time');
  assert.equal(r.winner, -1);
  assert.equal(r.ticks, C.FIGHT_TICKS);
});

test('打撃 → 切る（すぐ）は振りになり、当たらない。気力は払う', () => {
  const feint = parseGrid(['S>  D:0>v  s>  k:0>', '.   w:0>']);
  const st = createFight(spec('fox', feint), spec('golem', idle));
  runUntil(st, () => st.fighters[0].stats.cuts >= 3);
  assert.ok(st.fighters[0].stats.cuts >= 3);
  assert.equal(st.fighters[1].hp, st.fighters[1].maxHp);
  assert.ok(st.fighters[0].en < st.fighters[0].maxEn);
});

test('打撃 → 切る（本体の後）→ 尾払い はつながる', () => {
  const combo = parseGrid(['S>  D:0>v  s>  k:1>  x:2>', '.   w:0>']);
  const st = createFight(spec('fox', combo), spec('golem', idle));
  runUntil(st, () => st.fighters[0].stats.maxCombo >= 2, 600);
  assert.ok(st.fighters[0].stats.maxCombo >= 2, 'つなぎが2以上');
});

test('つなぎは無限に続かない', () => {
  const loop = parseGrid(['S>  D:0>v  s>  k:1>  s>', '.   w:0>']);
  const r = runFight(spec('cat', loop, 4), spec('golem', idle));
  assert.ok(r.stats[0].maxCombo <= 6, `つなぎ ${r.stats[0].maxCombo}`);
});

test('投げはガードを無視する', () => {
  const grab = parseGrid(['S>  D:0>v  x:1>', '.   w:0>']);
  const guard = parseGrid(['S>  g:0>']);
  const st = createFight(spec('golem', grab), spec('fox', guard));
  runUntil(st, () => st.events.some((e) => e.type === 'throw'), 900);
  assert.equal(st.fighters[1].hp, st.fighters[1].maxHp - st.fighters[0].fam.sp[0].hits[0].dmg);
});

test('打撃はガードで止まり、気力が削れる。尽きると崩れる', () => {
  const hit = parseGrid(['S>  D:0>v  s>', '.   w:0>']);
  const guard = parseGrid(['S>  g:0>']);
  const st = createFight(spec('cat', hit, 4), spec('golem', guard));
  let crushed = false;
  runUntil(st, () => { if (st.events.some((e) => e.type === 'crush')) crushed = true; return crushed; }, 3000);
  assert.ok(crushed, '崩れた');
});

test('出だしの長い投げは、打撃に止められる', () => {
  const grab = parseGrid(['S>  D:0>v  x:1>', '.   w:0>']);
  const jab = parseGrid(['S>  D:0>v  s>', '.   w:0>']);
  const st = createFight(spec('golem', grab), spec('cat', jab, 4));
  runUntil(st, () => st.events.some((e) => e.type === 'hit' || e.type === 'throw'), 900);
  const e = st.events.find((x) => x.type === 'hit' || x.type === 'throw');
  assert.equal(e.type, 'hit');
  assert.equal(e.side, 0);
});

test('大きい盤は1刻みに読む紋が少ない', () => {
  const rows = ['S>  D:1>v  s>', '.   D:0>v  s>', '.   w:0>'];
  const small = parseGrid(rows);
  const big = { ...parseGrid(rows) };
  const b9 = emptyBoard(9);
  b9.cells.fill(null);
  small.cells.forEach((c, i) => { if (c) b9.cells[Math.floor(i / 5) * 9 + (i % 5)] = c; });
  const st5 = createFight(spec('fox', small), spec('fox', idle));
  const st9 = createFight(spec('fox', b9), spec('fox', idle));
  stepFight(st5); stepFight(st9);
  assert.equal(st5.fighters[0].mode, 'walk');
  assert.notEqual(st9.fighters[0].mode, 'walk');
  assert.ok(big);
});

test('数える：3回目で○', () => {
  const cnt = parseGrid(['S>  N:3>v  j:0>', '.   .']);
  const st = createFight(spec('fox', cnt), spec('fox', idle));
  stepFight(st); stepFight(st);
  assert.equal(st.fighters[0].mode, 'idle');
  stepFight(st);
  assert.equal(st.fighters[0].mode, 'act');
});

test('対戦の文字列は行き来できる', () => {
  for (const b of BOTS) {
    b.board.name = 'テスト-1';
    const s = encodeProgram(b.fam, b.board);
    const d = decodeProgram(s);
    assert.equal(d.famId, b.fam);
    assert.equal(d.board.size, b.board.size);
    assert.deepEqual(d.board.cells, b.board.cells);
    assert.equal(d.board.name, 'テスト-1');
    assert.ok(s.length < 320, `長さ ${s.length}`);
  }
});

test('9×9 の下の行へのワープと、名前の危ない字', () => {
  const bd = emptyBoard(9);
  bd.cells[80] = { t: 'warp', v: 79, a: 1, b: 1 };
  bd.cells[79] = { t: 'strike', v: 0, a: 1, b: 1 };
  bd.name = '<img onerror=x>';
  const d = decodeProgram(encodeProgram('fox', bd));
  assert.equal(d.board.cells[80].v, 79);
  assert.ok(!/[<>]/.test(d.board.name));
  assert.ok(d.board.name.length <= 12);
});

test('跳ぶの紋で本当に跳ぶ（地面を離れる）', () => {
  const st = createFight({ fam: 'fox', board: parseGrid(['S>  j:0>'], 'x') }, { fam: 'fox', board: parseGrid(['S>  .'], 'y') });
  let maxY = 0;
  for (let t = 0; t < 40; t++) { stepFight(st); maxY = Math.max(maxY, st.fighters[0].y); }
  assert.ok(maxY > 300, `高さ ${maxY}`);
});
