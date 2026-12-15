// 術式の机のまわりの絵：木の机・盤の下の魔法陣・ろうそく・本とインク壺・術式を待つ使い魔
// 机の画面の真ん中（#center）の後ろに canvas を敷いて、机を開いている間だけ動かす
import { drawFamiliar, poseOf, famPal } from './art.js';

const B = 4; // 絵の1画素
const hs = (i) => ((i * 2654435761) >>> 0) % 1000 / 1000;

function paintStatic(c, W, H) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x / B) * B, Math.round(y / B) * B, Math.max(B, Math.round(w / B) * B), Math.max(B, Math.round(h / B) * B)); };
  // 木の板
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#231a1c');
  g.addColorStop(1, '#2e2120');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const plank = B * 22;
  for (let y = 0, k = 0; y < H; y += plank, k++) {
    R(0, y, W, B, '#171012');
    for (let i = 0; i < 26; i++) { const x = hs(k * 31 + i) * W; R(x, y + B * (3 + (i % 15)), B * (6 + (i % 5) * 3), B, i % 2 ? '#2a1e1f' : '#352626'); }
    const seam = hs(k * 7 + 3) * W;
    R(seam, y, B, plank, '#171012');
  }
  // 下の左：本の山
  const bx = B * 6, by = H - B * 6;
  const books = [['#5a2a4a', 34, 7], ['#2a4a6a', 30, 6], ['#6a5a2a', 36, 8], ['#3a5a3a', 28, 6]];
  let y = by;
  books.forEach(([col, w, h], i) => { y -= h * B; R(bx + (i % 2) * B * 2, y, w * B, h * B, col); R(bx + (i % 2) * B * 2, y, w * B, B, 'rgba(255,255,255,0.15)'); R(bx + (i % 2) * B * 2 + B * 3, y + B * 2, B * 2, (h - 3) * B, '#d8b860'); });
  // 下の右：インク壺と羽ペン、ちらばった紙
  const ix = W - B * 30, iy = H - B * 8;
  R(ix - B * 10, iy - B * 2, B * 26, B * 4, '#e8dcc0');
  R(ix - B * 8, iy - B * 4, B * 22, B * 2, '#d8ccb0');
  R(ix, iy - B * 10, B * 9, B * 8, '#1a1a2a'); R(ix + B, iy - B * 12, B * 7, B * 2, '#2a2a3a'); R(ix + B * 2, iy - B * 9, B * 2, B * 3, '#4a4a7a');
  for (let k = 0; k < 14; k++) R(ix + B * (5 + k), iy - B * (13 + k), B * 2, B, k > 8 ? '#f0e8f8' : '#d8d0e0');
  for (let k = 0; k < 6; k++) R(ix + B * (11 + k), iy - B * (19 + k), B * 3, B, '#f8f0ff');
  // 右上・左上：ちらばった紋の石
  for (let i = 0; i < 7; i++) {
    const x = (i % 2 ? W - B * 10 - hs(i) * B * 30 : B * 6 + hs(i + 9) * B * 30), yy = B * 10 + hs(i * 3 + 1) * H * 0.5;
    const col = ['#2b6fd1', '#4fa36a', '#c8a050'][i % 3];
    R(x, yy, B * 5, B * 4, col); R(x + B, yy, B * 3, B, 'rgba(255,255,255,0.35)');
  }
  // まわりを暗く
  const v = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(10,6,14,0)');
  v.addColorStop(1, 'rgba(10,6,14,0.7)');
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
}

export function createDeskBg(app) {
  const D = { raf: 0, t: 0, stat: null, key: '' };
  const center = () => document.getElementById('center');
  D.ensure = () => {
    const ce = center();
    if (!ce) return null;
    let cv = document.getElementById('desk-bg');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'desk-bg'; ce.prepend(cv); }
    const r = ce.getBoundingClientRect();
    const W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const key = `${W}x${H}`;
    if (D.key !== key) {
      D.stat = document.createElement('canvas');
      D.stat.width = W; D.stat.height = H;
      paintStatic(D.stat.getContext('2d'), W, H);
      D.key = key;
    }
    return cv;
  };
  D.frame = () => {
    D.raf = 0;
    if (app.screen !== 'desk') return;
    const cv = D.ensure();
    if (!cv) return;
    D.t++;
    if (D.t % 2 === 0) {
      const c = cv.getContext('2d');
      const W = cv.width, H = cv.height, t = D.t / 2;
      c.drawImage(D.stat, 0, 0);
      const ce = center().getBoundingClientRect();
      const bw = document.getElementById('board-wrap');
      // 盤の下の魔法陣（使い魔の色）
      if (bw) {
        const r = bw.getBoundingClientRect();
        const cx = r.left - ce.left + r.width / 2, cy = r.top - ce.top + r.height / 2;
        const rad = Math.max(r.width, r.height) * 0.72;
        const col = famPal(app.fam).glow || '#e8c36a';
        c.save();
        c.globalAlpha = 0.22;
        c.strokeStyle = col; c.lineWidth = B;
        c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(cx, cy, rad - B * 5, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 0.5;
        c.fillStyle = col;
        for (let k = 0; k < 24; k++) { const a = t / 120 + k / 24 * Math.PI * 2; c.fillRect(Math.round(cx + Math.cos(a) * (rad - B * 2.5) - B), Math.round(cy + Math.sin(a) * (rad - B * 2.5) - B), B * 2, B * 2); }
        c.globalAlpha = 0.12;
        for (let k = 0; k < 6; k++) { const a = -t / 200 + k / 6 * Math.PI * 2, b = a + Math.PI * 2 / 6 * 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * (rad - B * 5), cy + Math.sin(a) * (rad - B * 5)); c.lineTo(cx + Math.cos(b) * (rad - B * 5), cy + Math.sin(b) * (rad - B * 5)); c.stroke(); }
        c.restore();
      }
      // ろうそく（左下と右上）
      const candle = (x, y, h) => {
        const f = Math.sin(t / 3 + x) * 0.5 + Math.sin(t / 1.7 + y) * 0.5;
        const gl = c.createRadialGradient(x, y - h - B * 3, 2, x, y - h - B * 3, B * 30);
        gl.addColorStop(0, 'rgba(255,200,110,0.28)'); gl.addColorStop(1, 'rgba(255,200,110,0)');
        c.fillStyle = gl; c.fillRect(x - B * 30, y - h - B * 33, B * 60, B * 60);
        c.fillStyle = '#e8dcc8'; c.fillRect(x - B * 2, y - h, B * 4, h);
        c.fillStyle = '#c8b8a0'; c.fillRect(x + B, y - h, B, h);
        c.fillStyle = '#5a4a3a'; c.fillRect(x - B * 4, y, B * 8, B * 2);
        c.fillStyle = '#ffb040'; c.fillRect(x - B, y - h - B * (4 + Math.round(f)), B * 2, B * (3 + Math.round(f)));
        c.fillStyle = '#fff3c0'; c.fillRect(x - B / 2, y - h - B * 2, B, B * 2);
      };
      candle(B * 52, H - B * 8, B * 16);
      candle(B * 60, H - B * 7, B * 10);
      candle(W - B * 14, B * 40, B * 14);
      // 術式を待つ使い魔（下の真ん中。ときどき跳ねる）
      const fid = app.fam;
      const hop = (t % 240) < 16 ? Math.sin((t % 240) / 16 * Math.PI) * B * 4 : 0;
      const fx = W / 2, fy = H - B * 6 - hop;
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(fx, H - B * 5, B * 14, B * 3, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5a2a4a'; c.fillRect(fx - B * 16, H - B * 7, B * 32, B * 4); c.fillStyle = '#7a3a62'; c.fillRect(fx - B * 16, H - B * 7, B * 32, B);
      drawFamiliar(c, fid, poseOf({ mode: 'idle' }, t, fid), fx, fy, fid === 'golem' || fid === 'knight' || fid === 'tree' ? 1.3 : 1.5, 1);
    }
    D.raf = requestAnimationFrame(D.frame);
  };
  D.start = () => { if (!D.raf) D.raf = requestAnimationFrame(D.frame); };
  return D;
}
