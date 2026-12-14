// 術式（盤）の形と、書き表し（ボット用の短い書き方・対戦の文字列）
import { CHIPS, BOARDS } from './data.js';

// 向き：0 上・1 右・2 下・3 左
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function emptyBoard(size = 5) {
  const cells = new Array(size * size).fill(null);
  const mid = Math.floor(size / 2);
  cells[mid * size] = { t: 'start', v: 0, a: 1, b: 1 };
  return { size, cells, name: '' };
}

export function cloneBoard(bd) {
  return { size: bd.size, name: bd.name || '', cells: bd.cells.map((c) => (c ? { ...c } : null)) };
}

export function startIndex(bd) {
  return bd.cells.findIndex((c) => c && c.t === 'start');
}

// i から向き d の先のマス。盤の外は -1
export function stepIndex(bd, i, d) {
  const n = bd.size;
  const x = (i % n) + DIRS[d][0];
  const y = Math.floor(i / n) + DIRS[d][1];
  if (x < 0 || y < 0 || x >= n || y >= n) return -1;
  return y * n + x;
}

// 矢印の行き先。空き・盤の外ならスタートへ（-1 を返し、読む側がスタートに戻す）
export function nextIndex(bd, i, d) {
  const j = stepIndex(bd, i, d);
  if (j < 0 || !bd.cells[j]) return -1;
  return j;
}

export function isJudge(c) {
  return c && CHIPS[c.t] && CHIPS[c.t].cat === 'judge';
}

// ── ボット用の短い書き方 ──
// 1行に1列ぶんのマスを空白で区切る。'.' は空き。
// マス：記号[:値]向き。判断は向きを2つ（○ ×）。向き > v < ^
// 記号：S スタート / D 距離 M 相手の動き H 相手の高さ P 飛んでくる物 R 当たったか E 自分の気力
//       N 数える W 壁際 O 相手の気力 L 体力 T 残り時間 / w 歩く s 打撃 g ガード j 跳ぶ c しゃがむ
//       x 特殊技（値 1〜3） k 切る z 待つ / f 反転 p ワープ（値 = 行き先のマス番号）
const CODE = {
  S: 'start', D: 'dist', M: 'omove', H: 'oheight', P: 'proj', R: 'result', E: 'myen', N: 'count',
  W: 'wall', O: 'oen', L: 'hp', T: 'time', w: 'walk', s: 'strike', g: 'guard', j: 'jump', c: 'crouch',
  x: 'sp', k: 'cut', z: 'wait', f: 'flip', p: 'warp',
};
const ARROW = { '^': 0, '>': 1, v: 2, '<': 3 };

export function parseGrid(rows, name = '') {
  const lines = rows.map((r) => r.trim().split(/\s+/));
  const size = Math.max(lines.length, ...lines.map((l) => l.length));
  const sz = size <= 5 ? 5 : size <= 7 ? 7 : 9;
  const cells = new Array(sz * sz).fill(null);
  lines.forEach((line, y) => line.forEach((tok, x) => {
    if (tok === '.' || tok === '') return;
    const m = tok.match(/^([A-Za-z])(?::(\d+))?([>v<^]{1,2})?$/);
    if (!m) throw new Error(`読めないマス: ${tok}`);
    const t = CODE[m[1]];
    if (!t) throw new Error(`知らない紋: ${tok}`);
    const ds = (m[3] || '>').split('').map((ch) => ARROW[ch]);
    let v = m[2] !== undefined ? Number(m[2]) : 0;
    if (t === 'sp') v = (m[2] !== undefined ? Number(m[2]) : 1) - 1;
    cells[y * sz + x] = { t, v, a: ds[0], b: ds[1] ?? ds[0] };
  }));
  if (!cells.some((c) => c && c.t === 'start')) throw new Error('スタートがない');
  return { size: sz, cells, name };
}

// ── 対戦の文字列（C14） ──
// FF1-<使い魔>-<盤>-<名前>-<マス>
// マスは空きの連続を数で、紋は3文字（種類・値・向き）
const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_~';
const TYPES = Object.keys(CHIPS);
export const STRING_VERSION = 1;
const FAM_CODE = { fox: 'f', cat: 'c', golem: 'g', sylph: 's', knight: 'k', thunder: 'r', mirror: 'm', tree: 't', boar: 'b', dragon: 'd', doll: 'n' };
const FAM_FROM = Object.fromEntries(Object.entries(FAM_CODE).map(([k, v]) => [v, k]));

export function encodeProgram(famId, bd) {
  let body = '';
  let gap = 0;
  const flush = () => {
    while (gap > 0) {
      const n = Math.min(gap, 9);
      body += String(n);
      gap -= n;
    }
  };
  for (const c of bd.cells) {
    if (!c) { gap++; continue; }
    flush();
    const ti = TYPES.indexOf(c.t);
    let v = c.v | 0;
    if (c.t === 'warp') v = c.v;
    // ワープの行き先は2文字（9×9 の下の2行まで）
    body += ALPH[ti] + ALPH[v & 63] + ALPH[(c.a & 3) * 4 + (c.b & 3)] + (c.t === 'warp' ? ALPH[(v >> 6) & 63] : '');
  }
  // 終わりの空きは書かない
  const name = encodeURIComponent((bd.name || '').slice(0, 12)).replace(/-/g, '%2D');
  return `FF${STRING_VERSION}-${FAM_CODE[famId] || 'f'}-${bd.size}-${name}-${body}`;
}

export function decodeProgram(str) {
  const s = String(str).trim();
  const m = s.match(/^FF(\d+)-([a-z])-(5|7|9)-([^-]*)-([A-Za-z0-9_~]*)$/);
  if (!m) throw new Error('術式の文字列ではありません');
  const version = Number(m[1]);
  const famId = FAM_FROM[m[2]];
  if (!famId) throw new Error('知らない使い魔です');
  const size = Number(m[3]);
  const cells = new Array(size * size).fill(null);
  let i = 0;
  const body = m[5];
  for (let k = 0; k < body.length;) {
    const ch = body[k];
    if (/[1-9]/.test(ch)) { i += Number(ch); k++; continue; }
    const ti = ALPH.indexOf(ch);
    const v = ALPH.indexOf(body[k + 1]);
    const d = ALPH.indexOf(body[k + 2]);
    if (ti < 0 || ti >= TYPES.length || v < 0 || d < 0 || i >= cells.length) throw new Error('文字列が壊れています');
    if (TYPES[ti] === 'warp') {
      const hi = ALPH.indexOf(body[k + 3]);
      if (hi < 0) throw new Error('文字列が壊れています');
      cells[i++] = { t: 'warp', v: v + hi * 64, a: d >> 2, b: d & 3 };
      k += 4;
      continue;
    }
    cells[i++] = { t: TYPES[ti], v, a: d >> 2, b: d & 3 };
    k += 3;
  }
  if (cells.filter((c) => c && c.t === 'start').length !== 1) throw new Error('スタートが1つではありません');
  let name = '';
  try { name = decodeURIComponent(m[4]); } catch { name = ''; }
  // 相手の書いた名前は、画面の文として安全な字だけにして12字で切る
  name = name.replace(/[<>&"'`]/g, '').slice(0, 12);
  return { version, famId, board: { size, cells, name } };
}

export function boardCost(size) {
  return BOARDS[size].cost;
}
