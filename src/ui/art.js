// 使い魔と場の絵（全部コード）。見本は2方向：A ドット絵（64×64 を2倍）、B 切り絵・影絵（光る目）
// 形は1つ（右向き、足元が原点、高さ約56）で、描き方だけを変える

const PAL = {
  fox: { base: '#f2a03d', dark: '#b4621b', light: '#ffd79b', white: '#fff2dc', eye: '#2a1410', glow: '#ffd27a', fire: '#ffef9a' },
  cat: { base: '#6f58c9', dark: '#3d2f7a', light: '#a996f0', white: '#e6defa', eye: '#ffd35a', glow: '#e3d4ff', fire: '#c8b4ff' },
  golem: { base: '#8e99aa', dark: '#555e6e', light: '#c3cbd8', white: '#e3e8ef', eye: '#ff9a3c', glow: '#ffb36b', fire: '#ffcf8a' },
  sylph: { base: '#4fc7b4', dark: '#2a8577', light: '#a8f2e4', white: '#e8fffa', eye: '#ffffff', glow: '#c8fff4', fire: '#e0fff8' },
};

export function famPal(id) { return PAL[id] || PAL.fox; }

// ── 形 ──
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// paint(kind)：'base' 'dark' 'light' 'white' 'eye' を、描き方ごとの色にする
function shapeFox(c, P, paint) {
  const { lg, bob, lean, tail, crouch, ext } = P;
  c.save();
  c.translate(lean, bob + crouch);
  // しっぽ（灯り）
  paint('base'); c.save(); c.translate(-14, -24); c.rotate(-0.5 + tail);
  ell(c, -9, -10, 9, 15, -0.4); c.fill();
  paint('white'); ell(c, -13, -21, 5, 6, -0.4); c.fill();
  paint('eye-fire'); ell(c, -14, -26, 3.2, 3.8); c.fill();
  c.restore();
  // 足（後ろ）
  paint('dark');
  rrect(c, -11 + lg[0], -13, 4, 13, 1.5); c.fill();
  rrect(c, 7 + lg[1], -13, 4, 13, 1.5); c.fill();
  // 体
  paint('base'); ell(c, 0, -21, 16, 9.5); c.fill();
  paint('light'); ell(c, 4, -17, 10, 4.5); c.fill();
  // 足（前）
  paint('base');
  rrect(c, -6 - lg[0], -13, 4, 13, 1.5); c.fill();
  rrect(c, 12 - lg[1] + ext, -13 - ext * 0.3, 4, 13, 1.5); c.fill();
  // 頭
  paint('base'); ell(c, 14, -33, 9, 8); c.fill();
  poly(c, [19, -36, 29, -31, 19, -27]); c.fill();
  poly(c, [8, -38, 10, -51, 15, -39]); c.fill();
  poly(c, [15, -39, 19, -50, 21, -37]); c.fill();
  paint('white'); poly(c, [20, -33, 29, -31, 20, -28]); c.fill();
  paint('dark'); poly(c, [10, -40, 11, -47, 14, -40]); c.fill();
  paint('eye'); ell(c, 18, -35, 1.8, 2.2); c.fill();
  c.restore();
}

function shapeCat(c, P, paint) {
  const { lg, bob, lean, tail, crouch, ext } = P;
  c.save();
  c.translate(lean, bob + crouch);
  paint('dark'); c.save(); c.translate(-15, -22); c.rotate(-0.9 + tail);
  rrect(c, -2, -22, 4, 24, 2); c.fill();
  ell(c, 0, -22, 3.5, 3.5); c.fill(); c.restore();
  rrect(c, -12 + lg[0], -12, 3.5, 12, 1.5); c.fill();
  rrect(c, 8 + lg[1], -12, 3.5, 12, 1.5); c.fill();
  paint('base'); ell(c, -1, -19, 15, 7.5); c.fill();
  paint('light'); ell(c, 3, -16, 8, 3); c.fill();
  paint('base');
  rrect(c, -7 - lg[0], -12, 3.5, 12, 1.5); c.fill();
  rrect(c, 12 - lg[1] + ext, -12 - ext * 0.4, 3.5, 12, 1.5); c.fill();
  ell(c, 14, -28, 8, 7); c.fill();
  poly(c, [8, -32, 8, -44, 14, -34]); c.fill();
  poly(c, [15, -34, 20, -44, 21, -31]); c.fill();
  paint('light'); poly(c, [9.5, -35, 9.5, -40, 12, -35]); c.fill();
  paint('eye'); poly(c, [15, -31, 20, -30, 15, -28]); c.fill();
  c.restore();
}

function shapeGolem(c, P, paint) {
  const { lg, bob, lean, crouch, ext } = P;
  c.save();
  c.translate(lean * 0.6, bob * 0.5 + crouch);
  paint('dark');
  rrect(c, -12 + lg[0] * 0.5, -16, 9, 16, 2); c.fill();
  rrect(c, 3 - lg[0] * 0.5, -16, 9, 16, 2); c.fill();
  // 後ろの腕
  rrect(c, -20, -44, 9, 24, 3); c.fill();
  paint('base'); rrect(c, -15, -48, 30, 33, 4); c.fill();
  paint('light'); rrect(c, -12, -46, 12, 10, 2); c.fill();
  paint('dark'); rrect(c, -15, -30, 30, 3, 1); c.fill();
  paint('eye-fire'); ell(c, 2, -37, 3.6, 3.6); c.fill();
  paint('base'); rrect(c, -7, -58, 16, 12, 3); c.fill();
  paint('eye'); rrect(c, 2, -54, 6, 2.5, 1); c.fill();
  // 前の腕
  paint('base'); rrect(c, 10 + ext, -45 + ext * 0.2, 10, 26, 3); c.fill();
  paint('light'); rrect(c, 10 + ext, -45 + ext * 0.2, 10, 6, 2); c.fill();
  c.restore();
}

function shapeSylph(c, P, paint) {
  const { bob, lean, tail, crouch, ext, t } = P;
  c.save();
  c.translate(lean, bob + crouch - 6);
  // すそ（風）
  paint('dark'); c.beginPath(); c.moveTo(-6, -28); c.quadraticCurveTo(-16 + tail * 8, -10, -4 + Math.sin(t / 6) * 4, 0); c.quadraticCurveTo(4, -12, 6, -28); c.closePath(); c.fill();
  paint('base'); c.beginPath(); c.moveTo(-7, -44); c.quadraticCurveTo(-12, -26, -2 + Math.sin(t / 7) * 3, -10); c.quadraticCurveTo(8, -26, 7, -44); c.closePath(); c.fill();
  // 羽のような流れ
  paint('light'); c.save(); c.translate(-4, -40); c.rotate(-0.6 + Math.sin(t / 9) * 0.15);
  ell(c, -9, 0, 11, 4); c.fill(); c.restore();
  // 腕
  paint('base'); c.save(); c.translate(4, -40); c.rotate(0.5 - ext * 0.05);
  rrect(c, 0, -2, 14 + ext, 4, 2); c.fill(); c.restore();
  // 頭と髪
  ell(c, 2, -50, 7, 7); c.fill();
  paint('light'); c.beginPath(); c.moveTo(-4, -54); c.quadraticCurveTo(-16, -56 + Math.sin(t / 8) * 3, -20, -46); c.quadraticCurveTo(-10, -50, -3, -47); c.closePath(); c.fill();
  paint('eye'); ell(c, 6, -51, 1.6, 2.2); c.fill();
  c.restore();
}

const SHAPES = { fox: shapeFox, cat: shapeCat, golem: shapeGolem, sylph: shapeSylph };

// 戦いの様子 → 姿の数
export function poseOf(f, t, famId) {
  const P = { lg: [0, 0], bob: 0, lean: 0, tail: Math.sin(t / 10) * 0.15, crouch: 0, ext: 0, t, rot: 0, flash: 0, alpha: 1 };
  const m = f.mode;
  if (m === 'walk') {
    const s = Math.sin(t / 3);
    P.lg = [s * 3, -s * 3];
    P.bob = Math.abs(s) * -1.5;
  } else if (m === 'idle' || m === 'land') {
    P.bob = Math.sin(t / 12) * 0.8;
  }
  if (m === 'crouch' || ((m === 'guard' || m === 'block') && f.guardLow)) { P.crouch = 7; P.bob = 0; }
  if (m === 'guard' || m === 'block') P.lean = -3;
  if (m === 'block') P.lean = -5;
  if (m === 'hit') { P.lean = -6; P.flash = f.stun > 10 ? 1 : 0; }
  if (m === 'crush') { P.lean = -4; P.crouch = 5; P.bob = Math.sin(t) * 1.5; }
  if (m === 'down') {
    const up = famId === 'golem' || famId === 'sylph';
    P.rot = up ? -Math.PI / 2 : 0.35; P.lean = 0; P.crouch = up ? 0 : 6; P.lg = [4, -4];
  }
  if (m === 'jump' || m === 'hover') { P.lg = [3, -3]; P.tail = -0.4; }
  if (m === 'act' && f.act) {
    const a = f.act;
    const s = a.s ?? a.m.s;
    const ph = a.landed ? 2 : a.t < s ? 0 : a.t < s + a.m.a ? 1 : 2;
    if (a.m.kind === 'jump') { P.crouch = 4; }
    else if (ph === 0) { P.lean = -3; P.ext = -2; }
    else if (ph === 1) { P.lean = 5; P.ext = 9; }
    else { P.lean = 1; P.ext = 3; }
    if (a.m.crouch) P.crouch = 8;
    if (a.m.kind === 'counter' && ph === 1) { P.lean = -2; P.ext = 4; }
    if (a.m.dash) P.alpha = 0.55;
  }
  return P;
}

// ── A：ドット絵 ──
const SPR = 64;
let sprCanvas = null;
function sprite() {
  if (!sprCanvas) {
    sprCanvas = document.createElement('canvas');
    sprCanvas.width = SPR;
    sprCanvas.height = SPR;
  }
  return sprCanvas;
}

function drawPixel(ctx, famId, P, x, y, scale, face) {
  const cv = sprite();
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.clearRect(0, 0, SPR, SPR);
  c.save();
  c.translate(32, 62);
  if (P.rot) { c.translate(0, -2); c.rotate(P.rot); c.translate(14, 0); }
  const pal = famPal(famId);
  const paint = (k) => {
    c.fillStyle = P.flash ? '#ffffff' : k === 'eye-fire' ? pal.fire : pal[k] || pal.base;
  };
  SHAPES[famId](c, P, paint);
  c.restore();
  // 角を立てて、外側に濃い縁
  const img = c.getImageData(0, 0, SPR, SPR);
  const d = img.data;
  const solid = new Uint8Array(SPR * SPR);
  for (let i = 0; i < SPR * SPR; i++) {
    const a = d[i * 4 + 3];
    if (a > 100) { d[i * 4 + 3] = 255; solid[i] = 1; } else d[i * 4 + 3] = 0;
  }
  for (let yy = 0; yy < SPR; yy++) {
    for (let xx = 0; xx < SPR; xx++) {
      const i = yy * SPR + xx;
      if (solid[i]) continue;
      if ((xx > 0 && solid[i - 1]) || (xx < SPR - 1 && solid[i + 1]) || (yy > 0 && solid[i - SPR]) || (yy < SPR - 1 && solid[i + SPR])) {
        d[i * 4] = 18; d[i * 4 + 1] = 12; d[i * 4 + 2] = 24; d[i * 4 + 3] = 255;
      }
    }
  }
  c.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = P.alpha;
  ctx.translate(x, y);
  ctx.scale(face * scale, scale);
  ctx.drawImage(cv, -32, -62);
  ctx.restore();
}

// ── B：切り絵・影絵 ──
function drawShadow(ctx, famId, P, x, y, scale, face) {
  const pal = famPal(famId);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * scale, scale);
  ctx.globalAlpha = P.alpha;
  if (P.rot) { ctx.translate(0, -2); ctx.rotate(P.rot); ctx.translate(14, 0); }
  // 縁の光（後ろに少し大きく）
  const rim = (k) => {
    if (k === 'eye' || k === 'eye-fire') { ctx.fillStyle = 'rgba(0,0,0,0)'; return; }
    ctx.fillStyle = P.flash ? '#ffffff' : pal.base;
  };
  ctx.save();
  ctx.shadowColor = pal.base;
  ctx.shadowBlur = 10 * scale;
  ctx.translate(-0.6, -0.6);
  SHAPES[famId](ctx, P, rim);
  ctx.restore();
  const body = (k) => {
    if (k === 'eye') { ctx.fillStyle = P.flash ? '#fff' : pal.glow; ctx.shadowColor = pal.glow; ctx.shadowBlur = 8 * scale; return; }
    if (k === 'eye-fire') { ctx.fillStyle = pal.fire; ctx.shadowColor = pal.fire; ctx.shadowBlur = 12 * scale; return; }
    ctx.shadowBlur = 0;
    ctx.fillStyle = P.flash ? '#f4f4ff' : k === 'light' ? '#1d1a2a' : k === 'dark' ? '#07060b' : '#100e18';
  };
  SHAPES[famId](ctx, P, body);
  ctx.restore();
}

export function drawFamiliar(ctx, style, famId, P, x, y, scale, face) {
  if (style === 'B') drawShadow(ctx, famId, P, x, y, scale, face);
  else drawPixel(ctx, famId, P, x, y, scale, face);
}

// ── 場の背景 ──
export function drawStage(ctx, style, w, h, ground, t) {
  if (style === 'B') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b1440');
    g.addColorStop(0.6, '#3a2a63');
    g.addColorStop(1, '#5b3f6e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 月
    ctx.save();
    ctx.shadowColor = '#fff2c4';
    ctx.shadowBlur = 40;
    ctx.fillStyle = '#fff0c8';
    ctx.beginPath(); ctx.arc(w * 0.78, h * 0.26, h * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 重ねた紙の山
    const layer = (col, base, amp, k, off) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, base + Math.sin(x / k + off) * amp + Math.sin(x / (k * 0.37) + off * 2) * amp * 0.35);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    };
    layer('#2c2150', ground - h * 0.42, h * 0.08, 140, 1);
    layer('#211940', ground - h * 0.26, h * 0.06, 90, 3);
    layer('#150f2b', ground - h * 0.12, h * 0.04, 60, 5);
    // 舞台の床
    ctx.fillStyle = '#0b0818';
    ctx.fillRect(0, ground, w, h - ground);
    ctx.strokeStyle = 'rgba(255,214,140,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, ground + 1); ctx.lineTo(w, ground + 1); ctx.stroke();
    // 床の召喚陣
    ctx.save();
    ctx.translate(w / 2, ground + (h - ground) * 0.55);
    ctx.scale(1, 0.18);
    ctx.strokeStyle = 'rgba(255,214,140,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, w * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, w * 0.24, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    return;
  }
  // A：ドットの闘技場（夕暮れ）
  const px = 4;
  const g = ctx.createLinearGradient(0, 0, 0, ground);
  g.addColorStop(0, '#20184a');
  g.addColorStop(0.55, '#6a3c78');
  g.addColorStop(1, '#d9785a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // 星
  ctx.fillStyle = '#ffe9b8';
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 97) % 331) / 331 * w;
    const sy = ((i * 53) % 97) / 97 * ground * 0.45;
    if ((i + Math.floor(t / 20)) % 7) ctx.fillRect(Math.floor(sx / px) * px, Math.floor(sy / px) * px, px, px);
  }
  // 遠くの塔
  ctx.fillStyle = '#2a1d4a';
  for (let i = 0; i < 9; i++) {
    const bw = px * (6 + (i * 5) % 7);
    const bh = px * (10 + (i * 11) % 18);
    const bx = Math.floor((i / 9) * w / px) * px + px * 4;
    ctx.fillRect(bx, ground - bh, bw, bh);
    ctx.fillRect(bx + bw / 2 - px, ground - bh - px * 3, px * 2, px * 3);
  }
  // 客席の段
  ctx.fillStyle = '#3c2758';
  ctx.fillRect(0, ground - px * 6, w, px * 6);
  ctx.fillStyle = '#4e3370';
  for (let x = 0; x < w; x += px * 4) ctx.fillRect(x, ground - px * 6, px * 2, px);
  // 床のタイル
  for (let y = ground; y < h; y += px * 4) {
    for (let x = 0; x < w; x += px * 8) {
      const odd = ((y - ground) / (px * 4)) % 2;
      ctx.fillStyle = (x / (px * 8) + odd) % 2 ? '#5a4232' : '#6b4f3a';
      ctx.fillRect(x + (odd ? px * 4 : 0), y, px * 8, px * 4);
    }
  }
  ctx.fillStyle = '#ffcf7a';
  ctx.fillRect(0, ground, w, px);
}

// ── 飛び道具と光 ──
export function drawProj(ctx, style, p, x, y, k, t) {
  const id = p.def === undefined ? '' : p.moveId;
  const dir = p.vx > 0 ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (p.kind === 'kitsunebi') {
    const r = 14 * k;
    ctx.shadowColor = '#ffcf5a'; ctx.shadowBlur = 18 * k;
    ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff1a8'; ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.1, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,150,40,0.6)';
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(-i * r * 0.8, Math.sin((t + i * 5) / 3) * 3 * k, r * (1 - i * 0.22), 0, Math.PI * 2); ctx.fill(); }
  } else if (p.kind === 'jinarashi') {
    ctx.fillStyle = style === 'B' ? '#0c0a14' : '#7d6a58';
    ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const h = (10 + ((i * 7 + t) % 9)) * k;
      ctx.beginPath(); ctx.moveTo(-i * 12 * k - 8 * k, 0); ctx.lineTo(-i * 12 * k, -h); ctx.lineTo(-i * 12 * k + 8 * k, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (p.kind === 'tsumuji') {
    ctx.strokeStyle = '#c8fff4'; ctx.shadowColor = '#7fffe0'; ctx.shadowBlur = 10 * k; ctx.lineWidth = 3 * k;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(0, -i * 9 * k, (8 + i * 4) * k, 3 * k, 0, (t / 3 + i) % 6, ((t / 3 + i) % 6) + 4.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawFx(ctx, fx, k) {
  const a = 1 - fx.age / fx.life;
  ctx.save();
  ctx.translate(fx.x, fx.y);
  ctx.globalAlpha = Math.max(0, a);
  if (fx.type === 'hit' || fx.type === 'throw' || fx.type === 'counter') {
    const r = (12 + fx.age * 2.2) * k;
    ctx.fillStyle = fx.type === 'throw' ? '#ffcf7a' : '#ffffff';
    ctx.strokeStyle = fx.type === 'counter' ? '#ffb36b' : '#ff6a4a';
    ctx.lineWidth = 3 * k;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (fx.type === 'guard') {
    ctx.strokeStyle = '#8fc8ff'; ctx.lineWidth = 4 * k;
    ctx.beginPath(); ctx.arc(0, 0, (22 + fx.age) * k, -1.1, 1.1); ctx.stroke();
  } else if (fx.type === 'crush') {
    ctx.fillStyle = '#8fc8ff';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const d = fx.age * 2.5 * k;
      ctx.fillRect(Math.cos(ang) * d - 3 * k, Math.sin(ang) * d - 3 * k, 6 * k, 6 * k);
    }
  } else if (fx.type === 'cut') {
    ctx.strokeStyle = '#ffe08a'; ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 16 * k; ctx.lineWidth = 4 * k;
    ctx.beginPath(); ctx.arc(0, 0, (18 + fx.age * 2.5) * k, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 5 * k;
    ctx.beginPath(); ctx.moveTo(-20 * k, 20 * k); ctx.lineTo(20 * k, -20 * k); ctx.stroke();
  } else if (fx.type === 'clash' || fx.type === 'tech') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * k;
    ctx.beginPath(); ctx.arc(0, 0, (10 + fx.age * 3) * k, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
