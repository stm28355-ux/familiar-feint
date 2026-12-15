// 紋の絵（SVG）と盤の描き方。形で種類、色で働き、印で中身を見せる
import { CHIPS, FAMILIARS } from '../core/data.js';
import { DIRS, nextIndex } from '../core/program.js';
import { chipTag } from './text.js';

export const COLORS = {
  judge: '#2b5f8f', judgeEdge: '#8fd0ff',
  move: '#2f7a55', moveEdge: '#9cf0bf',
  attack: '#9a3b2a', attackEdge: '#ffb09a',
  guard: '#2f4f9a', guardEdge: '#a8c4ff',
  cut: '#a8811c', cutEdge: '#ffe08a',
  wait: '#4a4f5e', waitEdge: '#c9cfdc',
  flow: '#6a3f9a', flowEdge: '#e0b8ff',
  start: '#c89b2c', startEdge: '#fff0b0',
  yes: '#46d17a', no: '#ff5a5a',
};

function actColor(t, famId) {
  if (t === 'walk' || t === 'jump' || t === 'crouch') return [COLORS.move, COLORS.moveEdge];
  if (t === 'strike') return [COLORS.attack, COLORS.attackEdge];
  if (t === 'guard') return [COLORS.guard, COLORS.guardEdge];
  if (t === 'cut') return [COLORS.cut, COLORS.cutEdge];
  if (t === 'wait') return [COLORS.wait, COLORS.waitEdge];
  if (t === 'sp') {
    const f = FAMILIARS[famId];
    return [shade(f?.color || '#888', -0.45), f?.color || '#ccc'];
  }
  return ['#555', '#aaa'];
}

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const f = (x) => Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k);
  r = f(r); g = f(g); b = f(b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// 中身の印（100×100 の中、真ん中 50,46 あたり）
function glyph(c) {
  const s = 'fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
  const f = 'fill="#fff"';
  switch (c.t) {
    case 'start': return `<path d="M40 30 L66 48 L40 66 Z" ${f}/>`;
    case 'dist': return `<path d="M28 46 H72 M36 36 L26 46 L36 56 M64 36 L74 46 L64 56" ${s}/>`;
    case 'omove': return `<path d="M30 60 Q48 20 70 40" ${s}/><path d="M62 30 L72 40 L60 46" ${s}/>`;
    case 'oheight': return `<path d="M50 66 V28 M38 40 L50 28 L62 40" ${s}/><path d="M30 70 H70" ${s}/>`;
    case 'proj': return `<circle cx="60" cy="46" r="11" ${f}/><path d="M24 38 H40 M20 46 H40 M24 54 H40" ${s} stroke-width="5"/>`;
    case 'result': return `<path d="M50 24 L56 40 L74 40 L60 50 L66 68 L50 57 L34 68 L40 50 L26 40 L44 40 Z" ${f}/>`;
    case 'myen': return `<circle cx="50" cy="46" r="16" ${f}/><circle cx="45" cy="41" r="5" fill="#8fd0ff"/>`;
    case 'oen': return `<circle cx="50" cy="46" r="15" fill="none" stroke="#fff" stroke-width="6"/>`;
    case 'count': return `<path d="M34 30 V62 M46 30 V62 M58 30 V62 M28 54 L66 38" ${s} stroke-width="6"/>`;
    case 'wall': return `<path d="M70 26 V68" ${s} stroke-width="9"/><path d="M28 46 H56 M48 38 L56 46 L48 54" ${s}/>`;
    case 'hp': return `<path d="M50 68 L28 46 A12 12 0 0 1 50 30 A12 12 0 0 1 72 46 Z" ${f}/>`;
    case 'time': return `<path d="M34 26 H66 L50 46 L66 66 H34 L50 46 Z" ${s} stroke-width="6"/>`;
    case 'walk': return (c.v | 0) === 0
      ? `<path d="M26 46 H70 M56 32 L70 46 L56 60" ${s}/>`
      : `<path d="M74 46 H30 M44 32 L30 46 L44 60" ${s}/>`;
    case 'strike': return `<circle cx="44" cy="46" r="13" ${f}/><path d="M60 36 L74 30 M62 46 H78 M60 56 L74 62" ${s} stroke-width="5"/>`;
    case 'guard': return `<path d="M50 24 L70 32 V48 Q70 64 50 72 Q30 64 30 48 V32 Z" ${f}/>`;
    case 'jump': {
      const v = c.v | 0;
      if (v === 0) return `<path d="M50 70 V30 M36 44 L50 30 L64 44" ${s}/>`;
      if (v === 1) return `<path d="M28 66 Q40 24 70 34 M58 26 L70 34 L60 46" ${s}/>`;
      return `<path d="M72 66 Q60 24 30 34 M42 26 L30 34 L40 46" ${s}/>`;
    }
    case 'crouch': return `<path d="M50 26 V62 M36 50 L50 64 L64 50" ${s}/><path d="M30 72 H70" ${s}/>`;
    case 'sp': return `<path d="M50 22 L57 40 L76 40 L61 51 L67 70 L50 59 L33 70 L39 51 L24 40 L43 40 Z" ${f} opacity="0.9"/>`;
    case 'cut': return `<path d="M28 68 L72 24" ${s} stroke-width="8"/><circle cx="72" cy="24" r="6" ${f}/><path d="M60 64 L70 56 M66 72 L76 66" ${s} stroke-width="4"/>`;
    case 'wait': return `<circle cx="50" cy="46" r="20" ${s} stroke-width="6"/><path d="M50 34 V47 L59 53" ${s} stroke-width="6"/>`;
    case 'flip': return `<path d="M28 38 H68 M58 28 L70 38 L58 48 M72 58 H32 M42 48 L30 58 L42 68" ${s} stroke-width="6"/>`;
    case 'warp': return `<path d="M50 46 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -18 -2 a16 16 0 1 1 30 6" ${s} stroke-width="5"/>`;
    default: return '';
  }
}

function frame(c, famId) {
  const cat = CHIPS[c.t]?.cat;
  if (cat === 'start') return `<circle cx="50" cy="50" r="40" fill="${COLORS.start}" stroke="${COLORS.startEdge}" stroke-width="5"/>`;
  if (cat === 'judge') return `<path d="M50 6 L94 50 L50 94 L6 50 Z" fill="${COLORS.judge}" stroke="${COLORS.judgeEdge}" stroke-width="5" stroke-linejoin="round"/>`;
  if (cat === 'flow') return `<path d="M28 10 H72 L94 50 L72 90 H28 L6 50 Z" fill="${COLORS.flow}" stroke="${COLORS.flowEdge}" stroke-width="5" stroke-linejoin="round"/>`;
  const [bg, edge] = actColor(c.t, famId);
  return `<rect x="8" y="8" width="84" height="84" rx="20" fill="${bg}" stroke="${edge}" stroke-width="5"/>`;
}

// 1つの紋（x,y,大きさ）。tag は右下の1〜2文字
export function chipSVG(c, famId, x = 0, y = 0, size = 100) {
  const k = size / 100;
  const tag = chipTag(c);
  const tagEl = tag
    ? `<text x="${CHIPS[c.t].cat === 'judge' ? 50 : 74}" y="${CHIPS[c.t].cat === 'judge' ? 84 : 86}" text-anchor="middle" font-size="${tag.length > 1 ? 20 : 24}" font-weight="700" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke">${tag}</text>`
    : '';
  return `<g transform="translate(${x} ${y}) scale(${k})">${frame(c, famId)}<g transform="translate(0 ${CHIPS[c.t].cat === 'judge' ? 0 : 2})">${glyph(c)}</g>${tagEl}</g>`;
}

export function chipIcon(c, famId, size = 40) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${chipSVG(c, famId)}</svg>`;
}

// 盤全体の SVG。opt：cell（マスの大きさ）、sel（選んだマス）、read（読んだマス）、pc（今のマス）、handles
let svgSeq = 0;
export function boardSVG(bd, famId, opt = {}) {
  const uid = `b${++svgSeq}`;
  const n = bd.size;
  const cs = opt.cell || 56;
  const W = n * cs;
  const pad = Math.round(cs * 0.14);
  const chip = cs - pad * 2;
  const out = [];
  out.push(`<svg class="board-svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" data-cell="${cs}">`);
  out.push(`<defs><marker id="${uid}-y" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${COLORS.yes}"/></marker><marker id="${uid}-n" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${COLORS.no}"/></marker><marker id="${uid}-w" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#f2e6c8"/></marker><filter id="${uid}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${cs / 10}"/></filter></defs>`);
  // マスの地
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) * cs;
    const y = Math.floor(i / n) * cs;
    out.push(`<rect class="cell-bg" x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="${cs * 0.12}"/>`);
  }
  const read = new Set(opt.read || []);
  // 光る（読んだ紋）
  for (const i of read) {
    const x = (i % n) * cs;
    const y = Math.floor(i / n) * cs;
    out.push(`<rect x="${x + 2}" y="${y + 2}" width="${cs - 4}" height="${cs - 4}" rx="${cs * 0.2}" fill="#ffd76a" opacity="0.75" filter="url(#${uid}-glow)"/>`);
  }
  // 矢印
  const arrows = [];
  bd.cells.forEach((c, i) => {
    if (!c) return;
    const isJ = CHIPS[c.t].cat === 'judge';
    if (c.t === 'warp') {
      const j = c.v | 0;
      if (bd.cells[j] && j !== i) {
        const [x1, y1] = center(i, n, cs);
        const [x2, y2] = center(j, n, cs);
        arrows.push(`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#e0b8ff" stroke-width="${cs * 0.05}" stroke-dasharray="${cs * 0.1} ${cs * 0.08}" fill="none" opacity="0.8"/>`);
      } else {
        arrows.push(loopMark(i, 1, n, cs, '#e0b8ff'));
      }
      return;
    }
    const dirs = isJ ? [[c.a, 'y'], [c.b, 'n']] : [[c.a, 'w']];
    const same = isJ && c.a === c.b;
    dirs.forEach(([d, kind], k) => {
      const off = same ? (k === 0 ? -1 : 1) * cs * 0.12 : 0;
      arrows.push(arrowPath(i, d, n, cs, kind, off, uid));
      if (nextIndex(bd, i, d) < 0) arrows.push(loopMark(i, d, n, cs, kind === 'y' ? COLORS.yes : kind === 'n' ? COLORS.no : '#f2e6c8', off));
    });
  });
  out.push(`<g class="arrows">${arrows.join('')}</g>`);
  // 紋
  bd.cells.forEach((c, i) => {
    if (!c) return;
    const x = (i % n) * cs + pad;
    const y = Math.floor(i / n) * cs + pad;
    out.push(chipSVG(c, famId, x, y, chip));
  });
  if (opt.pc >= 0 && bd.cells[opt.pc]) {
    const x = (opt.pc % n) * cs;
    const y = Math.floor(opt.pc / n) * cs;
    out.push(`<rect x="${x + 2}" y="${y + 2}" width="${cs - 4}" height="${cs - 4}" rx="${cs * 0.2}" fill="none" stroke="#fff3b0" stroke-width="${Math.max(2, cs * 0.06)}"/>`);
  }
  // 選んだ紋（いくつでも）。動かしている間は元の場所を薄く
  for (const i of opt.multi || (opt.sel >= 0 ? [opt.sel] : [])) {
    const x = (i % n) * cs;
    const y = Math.floor(i / n) * cs;
    out.push(`<rect x="${x + 1.5}" y="${y + 1.5}" width="${cs - 3}" height="${cs - 3}" rx="${cs * 0.16}" fill="${opt.ghosts ? 'rgba(16,19,28,0.55)' : 'none'}" stroke="#ffe08a" stroke-width="3" stroke-dasharray="6 4"/>`);
  }
  if (opt.sel >= 0 && opt.handles && !opt.ghosts) out.push(handles(opt.sel, n, cs, opt.handleKind));
  // ドラッグで動かす先（置けないときは赤）
  for (const g of opt.ghosts || []) {
    if (g.i < 0) continue;
    const x = (g.i % n) * cs;
    const y = Math.floor(g.i / n) * cs;
    out.push(`<rect x="${x + 2}" y="${y + 2}" width="${cs - 4}" height="${cs - 4}" rx="${cs * 0.16}" fill="${opt.ghostBad ? 'rgba(255,90,74,0.25)' : 'rgba(255,224,138,0.18)'}" stroke="${opt.ghostBad ? '#ff5a4a' : '#ffe08a'}" stroke-width="2"/>`);
    out.push(`<g opacity="0.75">${chipSVG(g.c, famId, x + pad, y + pad, chip)}</g>`);
  }
  // 囲んで選ぶ枠
  if (opt.band) {
    const [a, b, c2, d] = opt.band;
    out.push(`<rect x="${Math.min(a, c2)}" y="${Math.min(b, d)}" width="${Math.abs(c2 - a)}" height="${Math.abs(d - b)}" fill="rgba(255,224,138,0.12)" stroke="#ffe08a" stroke-width="1.5" stroke-dasharray="5 4"/>`);
  }
  if (opt.hover >= 0 && opt.ghost) {
    const x = (opt.hover % n) * cs + pad;
    const y = Math.floor(opt.hover / n) * cs + pad;
    out.push(`<g opacity="0.45">${chipSVG(opt.ghost, famId, x, y, chip)}</g>`);
  }
  out.push('</svg>');
  return out.join('');
}

function center(i, n, cs) {
  return [(i % n) * cs + cs / 2, Math.floor(i / n) * cs + cs / 2];
}

function arrowPath(i, d, n, cs, kind, off = 0, uid = 'b0') {
  const [cx, cy] = center(i, n, cs);
  const [dx, dy] = DIRS[d];
  const px = -dy * off;
  const py = dx * off;
  const r0 = cs * 0.36;
  const r1 = cs * 0.66;
  const col = kind === 'y' ? COLORS.yes : kind === 'n' ? COLORS.no : '#f2e6c8';
  const mk = `${uid}-${kind}`;
  return `<path d="M${cx + dx * r0 + px} ${cy + dy * r0 + py} L${cx + dx * r1 + px} ${cy + dy * r1 + py}" stroke="${col}" stroke-width="${Math.max(2, cs * 0.07)}" marker-end="url(#${mk})" stroke-linecap="round"/>`;
}

// ↺ スタートへ戻る印
function loopMark(i, d, n, cs, col, off = 0) {
  const [cx, cy] = center(i, n, cs);
  const [dx, dy] = DIRS[d];
  const px = -dy * off;
  const py = dx * off;
  const x = cx + dx * cs * 0.5 + px;
  const y = cy + dy * cs * 0.5 + py;
  const r = cs * 0.1;
  return `<g transform="translate(${x} ${y})"><circle r="${r * 1.5}" fill="#151824" opacity="0.9"/><path d="M${r} 0 A${r} ${r} 0 1 1 0 ${-r}" fill="none" stroke="${col}" stroke-width="${Math.max(1.5, cs * 0.035)}"/><path d="M${-r * 0.4} ${-r * 1.5} L0 ${-r} L${-r * 0.4} ${-r * 0.4}" fill="none" stroke="${col}" stroke-width="${Math.max(1.5, cs * 0.035)}"/></g>`;
}

// 選んだ紋のまわりの向きの印（押すとその向き）
function handles(i, n, cs, kind) {
  const [cx, cy] = center(i, n, cs);
  const col = kind === 'n' ? COLORS.no : kind === 'y' ? COLORS.yes : '#f2e6c8';
  return DIRS.map(([dx, dy], d) => {
    const x = cx + dx * cs * 0.5;
    const y = cy + dy * cs * 0.5;
    const rot = [-90, 0, 90, 180][d];
    return `<g class="handle" data-dir="${d}" transform="translate(${x} ${y}) rotate(${rot})"><circle r="${cs * 0.17}" fill="#10131c" stroke="${col}" stroke-width="2"/><path d="M${-cs * 0.07} ${-cs * 0.08} L${cs * 0.08} 0 L${-cs * 0.07} ${cs * 0.08} Z" fill="${col}"/></g>`;
  }).join('');
}
