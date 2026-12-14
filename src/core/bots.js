// AI が組んだ術式（型ごと）。物語の相手・試し場の相手・釣り合いを測る物差しに使う。
// 書き方は program.js の parseGrid（記号[:値]向き、判断は ○ × の2つ）。
import { parseGrid } from './program.js';

const P = (fam, id, type, name, rows) => ({ fam, id, type, name, board: parseGrid(rows, name) });

export const BOTS = [
  // ── 灯り狐 ──
  P('fox', 'fox-zone', '飛び道具', '狐火の守り', [
    'S>    P:0>v   j:0>  .  .',
    '.     D:0>v   x:3>  .  .',
    '.     D:2>v   x:1>  .  .',
    '.     W:0>v   x:1>  .  .',
    '.     w:1>    .     .  .',
  ]),
  P('fox', 'fox-rush', '攻め', '尾払いの攻め', [
    'S>    D:0>v   s>    k:1>  x:2>',
    '.     P:0>v   j:1>  .     .',
    '.     w:0>    .     .     .',
  ]),
  P('fox', 'fox-confirm', '切る', '確かめてつなぐ', [
    'S>    D:0>v   s>     k:1>  R:0>v   x:2>',
    '.     P:0>v   j:0>   .     g:0>    .',
    '.     D:2>v   x:1>   .     .       .',
    '.     w:0>    .      .     .       .',
  ]),
  // ── 影猫 ──
  P('cat', 'cat-rush', '攻め', 'ひっかきの攻め', [
    'S>    P:0>v   x:3>   .     .',
    '.     D:0>v   x:1>   k:1>  s>',
    '.     D:1>v   x:2>   .     .',
    '.     w:0>    .      .     .',
  ]),
  P('cat', 'cat-feint', '投げ', '振りから飛びつき', [
    'S>    D:0>v   s>     k>    x:2>',
    '.     M:0>v   g:0>   .     .',
    '.     w:0>    .      .     .',
  ]),
  P('cat', 'cat-cross', '切る', 'すり抜けの返し', [
    'S>    M:0>v   x:3>   .     .',
    '.     D:0>v   s>     k:1>  x:1>',
    '.     w:0>    .      .     .',
  ]),
  // ── 石の番人 ──
  P('golem', 'golem-grab', '投げ', 'つかみの番人', [
    '.     .       x:3>    .     .',
    'S>    D:0>v   M:0^>   x:1>  .',
    '.     D:2v>   x:2>    .     .',
    '.     w:0>    .       .     .',
  ]),
  P('golem', 'golem-turtle', '守り', '構えの番人', [
    '.     .       x:3>    .     .',
    'S>    D:0>v   M:0^>   s>    k:1v',
    '.     P:0>v   g:1>    .     x:1>',
    '.     w:0>    .       .     .',
  ]),
  // ── 風の精 ──
  P('sylph', 'sylph-dive', '攻め', '急降下の風', [
    'S>    P:0>v   x:1>   .     .',
    '.     D:0>v   s>     k:1>  x:2>',
    '.     D:2>v   x:3>   .     .',
    '.     j:1>    x:2>   .     .',
  ]),
  P('sylph', 'sylph-hover', '待ち', '浮いて待つ風', [
    'S>    D:2>v   x:3>   .     .',
    '.     D:0>v   s>     k:1>  x:2>',
    '.     x:1>    x:2>   .     .',
  ]),
  // ── からくり騎士 ──
  P('knight', 'knight-lance', '攻め', '槍の間合い', [
    'S>    H:0>v   x:3>   .     .',
    '.     P:0>v   x:2>   .     .',
    '.     D:1>v   x:1>   .     .',
    '.     D:0>v   s>     k:1>  x:1>',
    '.     w:0>    .      .     .',
  ]),
  P('knight', 'knight-wall', '守り', '盾の行進', [
    'S>    H:0>v   x:3>   .     .',
    '.     D:0>v   M:3v>  s>    .',
    '.     x:2>    g:0>   .     .',
  ]),
  // ── 雷鳥 ──
  P('thunder', 'thunder-zone', '飛び道具', '雷の矢の雨', [
    'S>    D:0>v   x:3>   .     .',
    '.     P:0>v   j:0>   .     .',
    '.     E:4>v   x:2>   .     .',
    '.     x:1>    .      .     .',
  ]),
  P('thunder', 'thunder-sky', '待ち', '落雷の待ち', [
    'S>    D:0>v   x:3>   .     .',
    '.     M:3>v   x:2>   .     .',
    '.     P:0>v   g:0>   .     .',
    '.     x:1>    .      .     .',
  ]),
  // ── 鏡の妖精 ──
  P('mirror', 'mirror-return', '守り', '鏡の返し', [
    'S>    P:0>v   x:1>   .     .',
    '.     M:0>v   x:2>   .     .',
    '.     D:0>v   s>     k:1>  s>',
    '.     w:0>    .      .     .',
  ]),
  P('mirror', 'mirror-blink', '攻め', 'またたきの攻め', [
    'S>    P:0>v   x:3>   .     .',
    '.     D:0>v   s>     k:1>  s>',
    '.     D:2>v   x:3>   .     .',
    '.     w:0>    .      .     .',
  ]),
  // ── 古木の精 ──
  P('tree', 'tree-seed', '待ち', '種の庭', [
    'S>    D:0>v   M:0>v  x:2>  .',
    '.     .       x:3>   .     .',
    '.     D:1>v   x:1>   .     .',
    '.     g:1>    .      .     .',
  ]),
  P('tree', 'tree-vine', '投げ', 'つるの投げ', [
    'S>    D:1>v   x:3>   .     .',
    '.     D:0>v   x:3>   .     .',
    '.     P:0>v   x:2>   .     .',
    '.     w:0>    .      .     .',
  ]),
  // ── 大角の猪 ──
  P('boar', 'boar-charge', '攻め', '突進の押し', [
    'S>    D:1>v   x:1>   .     .',
    '.     D:0>v   W:1>v  x:3>  .',
    '.     w:0>    s>     .     .',
  ]),
  P('boar', 'boar-stomp', '攻め', '踏みつけの押し', [
    'S>    P:0>v   x:2>   .     .',
    '.     D:0>v   x:3>   .     .',
    '.     D:1>v   x:2>   .     .',
    '.     w:0>    .      .     .',
  ]),
  // ── 竜の子 ──
  P('dragon', 'dragon-all', '攻め', '竜の何でも', [
    'S>    H:0>v   x:2>   .     .',
    '.     D:0>v   N:2>v  x:3>  .',
    '.     D:1>v   x:1>   s>    .',
    '.     w:0>    .      .     .',
  ]),
  P('dragon', 'dragon-fire', '切る', '火の息で確かめ', [
    'S>    H:0>v   x:2>   k:1>  .',
    '.     D:0>v   s>     k:1>  x:1>',
    '.     D:1>v   x:1>   .     .',
    '.     w:0>    .      .     .',
  ]),
];

// 稽古人形：前へ歩いて打つだけ
export const DUMMY = P('fox', 'dummy', '稽古', '稽古人形', [
  'S>    D:0>v   s>',
  '.     w:0>    .',
]);

export function botsOf(fam) {
  return BOTS.filter((b) => b.fam === fam);
}

export function botById(id) {
  return BOTS.find((b) => b.id === id) || (id === 'dummy' ? DUMMY : null);
}
