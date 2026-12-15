// 使い魔と場の絵（全部コード）。ドット絵（②で A に決まった。12/15）
// 形は右向き、足元が原点、高さ約56

const PAL = {
  fox: { base: '#f2a03d', dark: '#b4621b', light: '#ffd79b', white: '#fff2dc', eye: '#2a1410', glow: '#ffd27a', fire: '#ffef9a' },
  cat: { base: '#6f58c9', dark: '#3d2f7a', light: '#a996f0', white: '#e6defa', eye: '#ffd35a', glow: '#e3d4ff', fire: '#c8b4ff' },
  golem: { base: '#8e99aa', dark: '#555e6e', light: '#c3cbd8', white: '#e3e8ef', eye: '#ff9a3c', glow: '#ffb36b', fire: '#ffcf8a' },
  sylph: { base: '#4fc7b4', dark: '#2a8577', light: '#a8f2e4', white: '#e8fffa', eye: '#ffffff', glow: '#c8fff4', fire: '#e0fff8' },
  knight: { base: '#b9975a', dark: '#6e5532', light: '#f0d79a', white: '#fff4d8', eye: '#7ef0ff', glow: '#ffe3a3', fire: '#9be8ff' },
  thunder: { base: '#f2c230', dark: '#a8761a', light: '#fff09a', white: '#fffbe0', eye: '#1c1630', glow: '#fff3a8', fire: '#ffffff' },
  mirror: { base: '#7ec8f2', dark: '#3d7fae', light: '#d4f1ff', white: '#ffffff', eye: '#2a3a6a', glow: '#e3f6ff', fire: '#ffffff' },
  tree: { base: '#7a5a3a', dark: '#4a3420', light: '#8fc45a', white: '#cfeaa0', eye: '#ffe36a', glow: '#d8f5a8', fire: '#b8f070' },
  boar: { base: '#9a5f3c', dark: '#5a3520', light: '#c8946a', white: '#f4ead8', eye: '#ff5a3a', glow: '#ffc59a', fire: '#fff2dc' },
  doll: { base: '#c8a27a', dark: '#7e5c3c', light: '#ead0a8', white: '#fff2dc', eye: '#3a2618', glow: '#ffe0b0', fire: '#ffd88a' },
  dragon: { base: '#d24a3c', dark: '#7e2420', light: '#ffb070', white: '#ffe0b8', eye: '#ffe04a', glow: '#ffb08a', fire: '#ffd25a' },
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

function shapeKnight(c, P, paint) {
  const { lg, bob, lean, crouch, ext } = P;
  c.save();
  c.translate(lean * 0.7, bob * 0.6 + crouch);
  // 槍（後ろに持つ）
  paint('dark'); c.save(); c.translate(6 + ext, -34); c.rotate(-0.08 + ext * 0.01);
  rrect(c, -14, -1.5, 46 + ext * 1.5, 3, 1); c.fill();
  paint('white'); poly(c, [32 + ext * 1.5, -4, 40 + ext * 1.5, 0, 32 + ext * 1.5, 4]); c.fill(); c.restore();
  // 脚
  paint('dark');
  rrect(c, -8 + lg[0], -17, 6, 17, 1.5); c.fill();
  rrect(c, 2 + lg[1], -17, 6, 17, 1.5); c.fill();
  // 胴（鎧）
  paint('base'); rrect(c, -10, -42, 20, 26, 4); c.fill();
  paint('light'); rrect(c, -7, -40, 8, 10, 2); c.fill();
  paint('dark'); rrect(c, -10, -22, 20, 3, 1); c.fill();
  // 歯車の胸
  paint('eye-fire'); ell(c, 3, -32, 2.6, 2.6); c.fill();
  // 兜
  paint('base'); rrect(c, -7, -55, 15, 14, 4); c.fill();
  paint('light'); poly(c, [-6, -55, -2, -62, 2, -55]); c.fill();
  paint('eye'); rrect(c, 1, -50, 7, 2.5, 1); c.fill();
  // 盾（前）
  paint('dark'); rrect(c, 8, -44, 11, 24, 4); c.fill();
  paint('base'); rrect(c, 9.5, -42, 8, 20, 3); c.fill();
  paint('light'); ell(c, 13.5, -32, 2.2, 2.2); c.fill();
  c.restore();
}

function shapeThunder(c, P, paint) {
  const { lg, bob, lean, crouch, ext, t } = P;
  const flap = Math.sin(t / 4) * 0.5;
  c.save();
  c.translate(lean, bob + crouch);
  // 尾羽
  paint('dark'); poly(c, [-10, -26, -26, -34, -24, -26, -28, -20, -10, -20]); c.fill();
  // 後ろの羽
  paint('dark'); c.save(); c.translate(-2, -34); c.rotate(-0.9 + flap);
  ell(c, -4, -12, 6, 16, 0.2); c.fill(); c.restore();
  // 脚
  paint('dark');
  rrect(c, -3 + lg[0] * 0.5, -14, 2.5, 14, 1); c.fill();
  rrect(c, 3 + lg[1] * 0.5, -14, 2.5, 14, 1); c.fill();
  // 体
  paint('base'); ell(c, 0, -26, 12, 11); c.fill();
  paint('light'); ell(c, 4, -22, 7, 6); c.fill();
  // 前の羽（稲妻の縁）
  paint('base'); c.save(); c.translate(-1, -30); c.rotate(-0.5 + flap - ext * 0.04);
  poly(c, [0, 0, -6, -20, -1, -16, -3, -28, 6, -6]); c.fill(); c.restore();
  // 頭と冠
  paint('base'); ell(c, 10, -38, 7, 7); c.fill();
  paint('light'); poly(c, [6, -43, 4, -52, 9, -45, 10, -53, 13, -44]); c.fill();
  paint('white'); poly(c, [15, -40, 23, -37, 15, -35]); c.fill();
  paint('eye'); ell(c, 12, -39, 1.6, 1.9); c.fill();
  c.restore();
}

function shapeMirror(c, P, paint) {
  const { bob, lean, crouch, ext, t } = P;
  const fl = Math.sin(t / 5) * 0.2;
  c.save();
  c.translate(lean, bob + crouch - 4);
  // 鏡の羽（4枚）
  paint('light'); c.save(); c.translate(-3, -36); c.rotate(-0.4 + fl);
  poly(c, [0, 0, -16, -14, -20, -4, -8, 4]); c.fill(); c.restore();
  c.save(); c.translate(-3, -32); c.rotate(0.5 - fl);
  poly(c, [0, 0, -14, 10, -18, 2, -8, -4]); c.fill(); c.restore();
  paint('white'); c.save(); c.translate(-3, -36); c.rotate(-0.4 + fl); poly(c, [-6, -3, -14, -10, -15, -6]); c.fill(); c.restore();
  // すそ
  paint('base'); c.beginPath(); c.moveTo(-6, -34); c.lineTo(-8, -6); c.lineTo(0, 0); c.lineTo(8, -6); c.lineTo(6, -34); c.closePath(); c.fill();
  paint('dark'); poly(c, [-8, -6, 0, 0, 8, -6, 0, -10]); c.fill();
  // 腕と小さな鏡
  paint('base'); c.save(); c.translate(4, -32); c.rotate(0.3 - ext * 0.05);
  rrect(c, 0, -1.5, 10 + ext, 3, 1.5); c.fill();
  paint('white'); ell(c, 13 + ext, 0, 3.5, 5); c.fill(); c.restore();
  // 頭
  paint('light'); ell(c, 1, -42, 6.5, 6.5); c.fill();
  paint('base'); poly(c, [-6, -44, -2, -52, 1, -47, 5, -53, 7, -44]); c.fill();
  paint('eye'); ell(c, 4, -42, 1.4, 2); c.fill();
  c.restore();
}

function shapeTree(c, P, paint) {
  const { lg, bob, lean, crouch, ext } = P;
  c.save();
  c.translate(lean * 0.5, bob * 0.5 + crouch);
  // 根の足
  paint('dark');
  poly(c, [-12 + lg[0], 0, -8, -16, -3, -16, -5 + lg[0], 0]); c.fill();
  poly(c, [4 + lg[1], 0, 3, -16, 8, -16, 12 + lg[1], 0]); c.fill();
  // 幹
  paint('base'); rrect(c, -11, -44, 22, 32, 5); c.fill();
  paint('dark'); rrect(c, -6, -38, 2, 18, 1); c.fill(); rrect(c, 2, -30, 2, 12, 1); c.fill();
  // 顔（うろ）
  paint('dark'); ell(c, 4, -36, 6, 4); c.fill();
  paint('eye'); ell(c, 2, -36.5, 1.4, 1.4); c.fill(); ell(c, 7, -36.5, 1.4, 1.4); c.fill();
  // 枝の腕
  paint('base'); c.save(); c.translate(8, -32); c.rotate(-0.3 + ext * 0.03);
  rrect(c, 0, -2, 14 + ext, 4, 2); c.fill();
  paint('light'); ell(c, 15 + ext, -2, 4, 3); c.fill(); c.restore();
  // 葉の冠
  paint('light'); ell(c, -2, -50, 15, 9); c.fill();
  ell(c, -10, -46, 7, 6); c.fill(); ell(c, 8, -47, 7, 6); c.fill();
  paint('white'); ell(c, -4, -54, 5, 3); c.fill();
  c.restore();
}

function shapeBoar(c, P, paint) {
  const { lg, bob, lean, tail, crouch, ext } = P;
  c.save();
  c.translate(lean, bob + crouch);
  // しっぽ
  paint('dark'); c.save(); c.translate(-20, -24); c.rotate(-0.6 + tail);
  rrect(c, -1, -8, 2.5, 9, 1); c.fill(); c.restore();
  // 後ろの脚
  rrect(c, -15 + lg[0], -12, 5, 12, 1.5); c.fill();
  rrect(c, 6 + lg[1], -12, 5, 12, 1.5); c.fill();
  // 体（たてがみ）
  paint('base'); ell(c, -2, -22, 19, 12); c.fill();
  paint('dark'); poly(c, [-18, -28, -12, -36, -6, -31, 0, -37, 6, -31, 10, -34, 12, -26]); c.fill();
  paint('light'); ell(c, 2, -16, 12, 4); c.fill();
  // 前の脚
  paint('base');
  rrect(c, -10 - lg[0], -12, 5, 12, 1.5); c.fill();
  rrect(c, 11 - lg[1] + ext * 0.5, -12, 5, 12, 1.5); c.fill();
  // 頭
  paint('base'); ell(c, 16 + ext * 0.4, -24, 9, 8); c.fill();
  paint('light'); rrect(c, 21 + ext * 0.4, -24, 6, 6, 2); c.fill();
  // 大きな角
  paint('white'); c.beginPath(); c.moveTo(18 + ext * 0.4, -28); c.quadraticCurveTo(26 + ext * 0.4, -44, 33 + ext * 0.4, -36); c.lineTo(28 + ext * 0.4, -34); c.quadraticCurveTo(24 + ext * 0.4, -38, 20 + ext * 0.4, -26); c.closePath(); c.fill();
  paint('white'); poly(c, [23 + ext * 0.4, -19, 30 + ext * 0.4, -23, 25 + ext * 0.4, -17]); c.fill();
  paint('eye'); ell(c, 17 + ext * 0.4, -27, 1.6, 1.6); c.fill();
  c.restore();
}

function shapeDragon(c, P, paint) {
  const { lg, bob, lean, tail, crouch, ext, t } = P;
  c.save();
  c.translate(lean, bob + crouch);
  // しっぽ
  paint('base'); c.save(); c.translate(-10, -16); c.rotate(0.2 + tail);
  poly(c, [0, -4, -18, 2, -26, 8, -16, 6, 0, 4]); c.fill();
  paint('light'); poly(c, [-26, 8, -30, 2, -22, 4]); c.fill(); c.restore();
  // 後ろの翼
  paint('dark'); c.save(); c.translate(-4, -34); c.rotate(-0.4 + Math.sin(t / 7) * 0.15);
  poly(c, [0, 0, -10, -18, -14, -8, -20, -6, -6, 4]); c.fill(); c.restore();
  // 脚
  paint('dark');
  rrect(c, -7 + lg[0], -14, 6, 14, 2); c.fill();
  rrect(c, 3 + lg[1], -14, 6, 14, 2); c.fill();
  // 体
  paint('base'); ell(c, 0, -26, 12, 13); c.fill();
  paint('light'); ell(c, 4, -22, 6, 9); c.fill();
  // 腕
  paint('base'); rrect(c, 7 + ext * 0.6, -30, 9, 4, 2); c.fill();
  // 前の翼
  paint('base'); c.save(); c.translate(-2, -34); c.rotate(-0.7 + Math.sin(t / 7) * 0.15);
  poly(c, [0, 0, -6, -20, -10, -12, -16, -12, -2, 4]); c.fill(); c.restore();
  // 頭
  paint('base'); ell(c, 10, -42, 8, 7); c.fill();
  rrect(c, 12, -42, 12, 7, 3); c.fill();
  paint('white'); poly(c, [6, -46, 2, -55, 9, -48]); c.fill(); poly(c, [11, -47, 10, -56, 15, -48]); c.fill();
  paint('eye'); ell(c, 14, -44, 1.6, 1.9); c.fill();
  paint('eye-fire'); if (ext > 5) { ell(c, 27, -39, 3, 2); c.fill(); }
  c.restore();
}

function shapeDoll(c, P, paint) {
  const { lg, bob, lean, crouch, ext } = P;
  c.save();
  c.translate(lean * 0.6, bob * 0.6 + crouch);
  // 台の棒と脚
  paint('dark');
  rrect(c, -7 + lg[0], -18, 5, 18, 2); c.fill();
  rrect(c, 2 + lg[1], -18, 5, 18, 2); c.fill();
  // 胴（木の板と縄）
  paint('base'); rrect(c, -10, -42, 20, 26, 5); c.fill();
  paint('light'); rrect(c, -7, -39, 6, 20, 2); c.fill();
  paint('dark'); rrect(c, -10, -31, 20, 2.5, 1); c.fill(); rrect(c, -10, -24, 20, 2.5, 1); c.fill();
  // 腕
  paint('base'); c.save(); c.translate(6, -38); c.rotate(0.4 - ext * 0.05); rrect(c, 0, -2.5, 13 + ext, 5, 2.5); c.fill(); c.restore();
  // 頭（丸い木と的の印）
  paint('light'); ell(c, 0, -50, 8, 8); c.fill();
  paint('eye'); ell(c, 3, -50, 3.2, 3.2); c.fill();
  paint('white'); ell(c, 3, -50, 1.4, 1.4); c.fill();
  c.restore();
}

const SHAPES = { fox: shapeFox, cat: shapeCat, golem: shapeGolem, sylph: shapeSylph, knight: shapeKnight, thunder: shapeThunder, mirror: shapeMirror, tree: shapeTree, boar: shapeBoar, dragon: shapeDragon, doll: shapeDoll };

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
    const up = ['golem', 'sylph', 'knight', 'mirror', 'tree', 'dragon', 'thunder'].includes(famId);
    // 四つ足（狐・猫・猪）はあおむけに倒れる（足が上）。少しの傾きだけだと跳びかかって見えた
    P.rot = up ? -Math.PI / 2 : Math.PI * 0.94; P.lift = up ? 0 : 28; P.lean = 0; P.crouch = 0; P.lg = [4, -4];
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
// 倒れて回っても頭やしっぽが切れないよう、枠は体より広く取る
const SPR = 112;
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
  c.translate(56, 104);
  if (P.rot) { c.translate(0, -2 - (P.lift || 0)); c.rotate(P.rot); c.translate(14, 0); }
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
  ctx.drawImage(cv, -56, -104);
  ctx.restore();
}

export function drawFamiliar(ctx, famId, P, x, y, scale, face) {
  drawPixel(ctx, famId, P, x, y, scale, face);
}

// ── 場の背景 ──
// ── 試合の場：召喚術師ごと。空・遠くの形・床・舞う粒の組み合わせ ──
export const PLACE_OF = { haruma: 'dojo', rio: 'arena', mina: 'workshop', noa: 'forest', seira: 'tower', luka: 'mirror', vald: 'throne', kuro: 'alley', gan: 'quarry', fuu: 'hill', tobi: 'cliff', rika: 'mirror', yomogi: 'forest', dai: 'hunt', kanna: 'workshop' };
const PLACES = {
  arena: { sky: ['#20184a', '#6a3c78', '#d9785a'], far: 'towers', farCol: '#2a1d4a', floor: ['#5a4232', '#6b4f3a'], edge: '#ffcf7a', motes: 'stars', stand: '#3c2758' },
  dojo: { sky: ['#3a2618', '#5a3a22', '#7a5230'], far: 'shoji', farCol: '#e8d8b0', floor: ['#8a6a44', '#9a784e'], edge: '#c89a5a', motes: 'dust', stand: '#4a3020' },
  workshop: { sky: ['#1c1a22', '#3a2e2a', '#7a4a2a'], far: 'gears', farCol: '#4a3a30', floor: ['#4a4448', '#56505a'], edge: '#ff9a3c', motes: 'sparks', stand: '#2e2628' },
  forest: { sky: ['#0e2a24', '#24503a', '#6a9a5a'], far: 'trees', farCol: '#143a2a', floor: ['#3a5a2a', '#446a30'], edge: '#a8d870', motes: 'leaves', stand: '#1e3a24' },
  tower: { sky: ['#0a0c24', '#2a2a5a', '#5a5a8a'], far: 'spire', farCol: '#3a3a72', floor: ['#4a4a5a', '#565668'], edge: '#fff3a8', motes: 'rain', stand: '#24244a' },
  mirror: { sky: ['#1a2a4a', '#4a6a9a', '#a8d0f0'], far: 'mirrors', farCol: '#d4f1ff', floor: ['#8aa8c8', '#9ab8d8'], edge: '#ffffff', motes: 'glitter', stand: '#3a5070' },
  throne: { sky: ['#1a0a14', '#4a1424', '#8a2a2a'], far: 'pillars', farCol: '#2a0e18', floor: ['#5a2a2a', '#6a3030'], edge: '#ffd25a', motes: 'embers', stand: '#3a1420' },
  alley: { sky: ['#0c0a1a', '#1e1a36', '#3a2e52'], far: 'houses', farCol: '#16122a', floor: ['#3a3646', '#44404e'], edge: '#9a7cf0', motes: 'stars', stand: '#221e34' },
  quarry: { sky: ['#4a6a8a', '#a8b8c8', '#e8d8b8'], far: 'rocks', farCol: '#8a8278', floor: ['#9a8a74', '#a89880'], edge: '#e8dcc0', motes: 'dust', stand: '#7a6e60' },
  hill: { sky: ['#4a8ac8', '#8ac8e8', '#d8f0f0'], far: 'hills', farCol: '#6aa87a', floor: ['#5a9a4a', '#66a854'], edge: '#c8fff4', motes: 'wind', stand: '#4a8a5a' },
  cliff: { sky: ['#e86a3a', '#f2a85a', '#ffe0a0'], far: 'clouds', farCol: '#ffd8b0', floor: ['#8a6a4a', '#9a7656'], edge: '#fff09a', motes: 'feathers', stand: '#6a4a3a' },
  hunt: { sky: ['#3a2a1a', '#8a5a2a', '#e0a050'], far: 'pines', farCol: '#3a2a1a', floor: ['#6a5030', '#765a36'], edge: '#ffc59a', motes: 'leaves', stand: '#4a3420' },
};

export function drawStage(ctx, w, h, ground, t, place = 'arena') {
  const S = PLACES[place] || PLACES.arena;
  const px = 4;
  const R = (v) => Math.floor(v / px) * px;
  const g = ctx.createLinearGradient(0, 0, 0, ground);
  g.addColorStop(0, S.sky[0]);
  g.addColorStop(0.55, S.sky[1]);
  g.addColorStop(1, S.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const hs = (i) => ((i * 2654435761) >>> 0) % 1000 / 1000;
  // 遠くの形
  ctx.fillStyle = S.farCol;
  const far = S.far;
  if (far === 'towers' || far === 'houses') {
    for (let i = 0; i < 9; i++) {
      const bw = px * (6 + (i * 5) % 7) * (far === 'houses' ? 1.6 : 1);
      const bh = px * (10 + (i * 11) % 18) * (far === 'houses' ? 0.8 : 1);
      const bx = R((i / 9) * w) + px * 4;
      ctx.fillRect(bx, ground - bh, bw, bh);
      if (far === 'towers') ctx.fillRect(bx + bw / 2 - px, ground - bh - px * 3, px * 2, px * 3);
      else { poly(ctx, [bx - px, ground - bh, bx + bw / 2, ground - bh - px * 5, bx + bw + px, ground - bh]); ctx.fill(); ctx.fillStyle = '#ffd86a'; if ((i + (t >> 6)) % 3) ctx.fillRect(bx + px * 2, ground - bh + px * 3, px * 2, px * 2); ctx.fillStyle = S.farCol; }
    }
  } else if (far === 'shoji') {
    for (let x = 0; x < w; x += px * 30) {
      ctx.fillStyle = S.farCol; ctx.fillRect(x + px * 2, ground * 0.25, px * 26, ground * 0.65);
      ctx.fillStyle = '#7a5230';
      for (let k = 0; k <= 26; k += 6.5) ctx.fillRect(x + px * 2 + R(k * px), ground * 0.25, px, ground * 0.65);
      for (let k = 0; k <= 4; k++) ctx.fillRect(x + px * 2, R(ground * 0.25 + k * ground * 0.1625), px * 26, px);
    }
    ctx.fillStyle = '#3a2618'; ctx.fillRect(0, R(ground * 0.2), w, px * 3);
  } else if (far === 'gears') {
    for (let i = 0; i < 6; i++) {
      const cx = (i + 0.5) / 6 * w, cy = ground * (0.35 + hs(i) * 0.4), r = px * (8 + (i % 3) * 5);
      const rot = (t / 60) * (i % 2 ? 1 : -1);
      for (let k = 0; k < 10; k++) { const a = rot + k / 10 * Math.PI * 2; ctx.fillRect(R(cx + Math.cos(a) * r) - px, R(cy + Math.sin(a) * r) - px, px * 3, px * 3); }
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = S.sky[1]; ctx.beginPath(); ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = S.farCol;
    }
  } else if (far === 'trees' || far === 'pines') {
    for (let i = 0; i < 14; i++) {
      const bx = R((i / 14) * w + hs(i) * 40), th = px * (18 + (i * 7) % 16);
      ctx.fillRect(bx + px * 3, ground - th * 0.4, px * 2, th * 0.4);
      if (far === 'pines') { for (let k = 0; k < 4; k++) { const ww = px * (10 - k * 2); ctx.fillRect(bx + px * 4 - ww / 2, ground - th * 0.4 - k * px * 4 - px * 4, ww, px * 4); } }
      else { ctx.beginPath(); ctx.arc(bx + px * 4, ground - th * 0.6, px * (7 + (i % 3) * 2), 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (far === 'spire') {
    const cx = w * 0.5;
    ctx.fillRect(R(cx - px * 8), R(ground * 0.15), px * 16, ground);
    poly(ctx, [cx - px * 10, ground * 0.15, cx, ground * 0.02, cx + px * 10, ground * 0.15]); ctx.fill();
    if ((t >> 4) % 9 === 0) { ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = px; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx - px * 6, ground * 0.05); ctx.lineTo(cx + px * 3, ground * 0.1); ctx.stroke(); }
    ctx.fillStyle = '#fff3a8'; ctx.fillRect(R(cx - px), R(ground * 0.3), px * 2, px * 3);
    ctx.fillStyle = S.farCol;
    for (let i = 0; i < 8; i++) { const bx = R((i / 8) * w); if (Math.abs(bx - cx) > px * 20) ctx.fillRect(bx, ground - px * (6 + (i % 3) * 4), px * 14, px * 20); }
  } else if (far === 'mirrors') {
    for (let i = 0; i < 7; i++) {
      const bx = R((i + 0.2) / 7 * w), bw = px * 12, bh = R(ground * 0.6);
      ctx.fillStyle = '#5a7aa0'; ctx.fillRect(bx - px, ground - bh - px, bw + px * 2, bh + px);
      ctx.fillStyle = S.farCol; ctx.fillRect(bx, ground - bh, bw, bh);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + px * 2, ground - bh + px * 2 + ((t / 4 + i * 9) % (bh / px)) * px * 0.5, px * 2, px * 6);
    }
  } else if (far === 'pillars') {
    for (let i = 0; i < 6; i++) {
      const bx = R((i + 0.5) / 6 * w) - px * 5;
      ctx.fillRect(bx, R(ground * 0.12), px * 10, ground);
      ctx.fillRect(bx - px * 2, R(ground * 0.12), px * 14, px * 3);
      ctx.fillStyle = '#a82a2a'; ctx.fillRect(bx + px * 3, R(ground * 0.2), px * 4, R(ground * 0.45)); ctx.fillStyle = '#ffd25a'; ctx.fillRect(bx + px * 4, R(ground * 0.3), px * 2, px * 2); ctx.fillStyle = S.farCol;
    }
  } else if (far === 'rocks') {
    for (let i = 0; i < 7; i++) { const bx = R((i / 7) * w), bh = px * (14 + (i * 7) % 20); poly(ctx, [bx - px * 4, ground, bx + px * 6, ground - bh, bx + px * 18, ground - bh + px * 4, bx + px * 26, ground]); ctx.fill(); }
  } else if (far === 'hills') {
    ctx.beginPath(); ctx.moveTo(0, ground);
    for (let x = 0; x <= w; x += px * 2) ctx.lineTo(x, R(ground - px * 12 - Math.sin(x / 120) * px * 8 - Math.sin(x / 47) * px * 3));
    ctx.lineTo(w, ground); ctx.fill();
  } else if (far === 'clouds') {
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 6; i++) { const cx = R(((i / 6) * w + t * 0.2) % (w + 100) - 50), cy = R(ground * (0.25 + (i % 3) * 0.15)); for (let k = 0; k < 4; k++) ctx.fillRect(cx + k * px * 5, cy - (k % 2) * px * 3, px * 10, px * 4); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#6a4a3a'; poly(ctx, [0, ground, 0, ground - px * 14, w * 0.12, ground - px * 10, w * 0.18, ground]); ctx.fill();
  }
  // 舞う粒
  const mo = S.motes;
  for (let i = 0; i < 36; i++) {
    let sx = hs(i) * w, sy = hs(i + 99) * ground * 0.8;
    let col = '#ffe9b8';
    if (mo === 'stars') { sy *= 0.5; if (!((i + (t >> 5)) % 7)) continue; }
    else if (mo === 'dust') { col = 'rgba(255,240,200,0.45)'; sx = (sx + t * 0.15) % w; }
    else if (mo === 'sparks') { if (i > 14) break; col = '#ffb36b'; sy = (ground - ((t * 1.2 + i * 37) % ground)); }
    else if (mo === 'leaves') { if (i > 16) break; col = i % 2 ? '#a8d870' : '#e0a050'; sy = (sy + t * 0.6) % ground; sx = (sx + Math.sin((t + i * 20) / 30) * 20 + w) % w; }
    else if (mo === 'rain') { col = 'rgba(180,200,255,0.5)'; sy = (sy + t * 6) % ground; ctx.fillStyle = col; ctx.fillRect(R(sx), R(sy), 2, px * 3); continue; }
    else if (mo === 'glitter') { if ((i + (t >> 3)) % 5) continue; col = '#ffffff'; }
    else if (mo === 'embers') { if (i > 18) break; col = i % 2 ? '#ffd25a' : '#ff6a3a'; sy = ground - ((t * 0.8 + i * 41) % ground); }
    else if (mo === 'wind') { if (i > 10) break; col = 'rgba(255,255,255,0.6)'; sx = (sx + t * 3) % w; ctx.fillStyle = col; ctx.fillRect(R(sx), R(sy), px * 6, px / 2); continue; }
    else if (mo === 'feathers') { if (i > 10) break; col = '#fff6e0'; sy = (sy + t * 0.4) % ground; }
    ctx.fillStyle = col;
    ctx.fillRect(R(sx), R(sy), px, px);
  }
  // 客席の段
  ctx.fillStyle = S.stand;
  ctx.fillRect(0, ground - px * 6, w, px * 6);
  // 床
  for (let y = ground; y < h; y += px * 4) {
    for (let x = 0; x < w; x += px * 8) {
      const odd = ((y - ground) / (px * 4)) % 2;
      ctx.fillStyle = (x / (px * 8) + odd) % 2 ? S.floor[0] : S.floor[1];
      ctx.fillRect(x + (odd ? px * 4 : 0), y, px * 8, px * 4);
    }
  }
  ctx.fillStyle = S.edge;
  ctx.fillRect(0, ground, w, px);
}

// ── 飛び道具と光 ──
export function drawProj(ctx, p, x, y, k, t) {
  const id = p.def === undefined ? '' : p.moveId;
  const dir = p.vx > 0 ? 1 : p.vx < 0 ? -1 : p.face || 1;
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
    ctx.fillStyle = '#7d6a58';
    ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const h = (10 + ((i * 7 + t) % 9)) * k;
      ctx.beginPath(); ctx.moveTo(-i * 12 * k - 8 * k, 0); ctx.lineTo(-i * 12 * k, -h); ctx.lineTo(-i * 12 * k + 8 * k, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (p.kind === 'kidama') {
    ctx.fillStyle = '#a8784a'; ctx.beginPath(); ctx.arc(0, 0, 11 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8b080'; ctx.beginPath(); ctx.arc(2 * k, -2 * k, 5 * k, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'raiya') {
    ctx.shadowColor = '#fff3a8'; ctx.shadowBlur = 14 * k;
    ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 3 * k;
    ctx.beginPath(); ctx.moveTo(-26 * k, 0); ctx.lineTo(-14 * k, -4 * k); ctx.lineTo(-6 * k, 3 * k); ctx.lineTo(10 * k, -1 * k); ctx.stroke();
    ctx.fillStyle = '#ffffff'; poly(ctx, [10 * k, -4 * k, 18 * k, 0, 10 * k, 4 * k]); ctx.fill();
  } else if (p.kind === 'rakurai') {
    const hh = 127 * k;
    ctx.shadowColor = '#fff3a8'; ctx.shadowBlur = 20 * k;
    ctx.strokeStyle = (t >> 1) % 2 ? '#ffffff' : '#ffe45a'; ctx.lineWidth = 5 * k;
    ctx.beginPath(); ctx.moveTo(0, -hh);
    for (let i = 1; i <= 6; i++) ctx.lineTo(((i % 2) * 2 - 1) * 9 * k, -hh + (2 * hh * i) / 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,150,0.35)'; ctx.beginPath(); ctx.ellipse(0, hh, 26 * k, 5 * k, 0, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'tanemaki') {
    const b = 16 * k;
    ctx.fillStyle = '#5a3a20'; ctx.beginPath(); ctx.ellipse(0, b, 9 * k, 3 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8fc45a';
    const sway = Math.sin(t / 8) * 1.5 * k;
    poly(ctx, [0, b, -1 * k + sway, b - 10 * k, 1.5 * k + sway, b - 10 * k]); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4 * k + sway, b - 10 * k, 4 * k, 2 * k, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 * k + sway, b - 11 * k, 4 * k, 2 * k, 0.5, 0, Math.PI * 2); ctx.fill();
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

// ── 召喚術師の顔（ドット絵、32×32 を描いて拡大） ──
let faceCv = null;
export function drawFace(ctx, p, x, y, size) {
  if (!faceCv) { faceCv = document.createElement('canvas'); faceCv.width = 32; faceCv.height = 32; }
  const c = faceCv.getContext('2d');
  c.clearRect(0, 0, 32, 32);
  const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(a, b, w, h); };
  // 服
  R(p.robe, 6, 25, 20, 7); R('rgba(255,255,255,0.18)', 14, 25, 4, 7);
  // 首と顔
  R(p.skin, 13, 22, 6, 4);
  R(p.skin, 9, 9, 14, 14); R(p.skin, 10, 23, 12, 1);
  // 髪（形を4つ）
  const h = p.hair;
  if (p.style === 0) { R(h, 8, 5, 16, 6); R(h, 8, 10, 3, 6); R(h, 21, 10, 3, 4); R(h, 12, 4, 6, 2); }
  else if (p.style === 1) { R(h, 8, 5, 16, 5); R(h, 7, 9, 3, 15); R(h, 22, 9, 3, 15); R(h, 10, 9, 5, 2); }
  else if (p.style === 2) { R(h, 9, 6, 14, 4); R(h, 8, 9, 2, 5); R(h, 22, 9, 2, 5); }
  else { R(h, 8, 4, 16, 6); R(h, 7, 8, 4, 8); R(h, 21, 8, 4, 8); R(h, 18, 3, 5, 2); }
  // 目と口
  R('#ffffff', 11, 14, 4, 3); R('#ffffff', 17, 14, 4, 3);
  R(p.eye, 13, 14, 2, 3); R(p.eye, 19, 14, 2, 3);
  R('rgba(0,0,0,0.35)', 11, 12, 4, 1); R('rgba(0,0,0,0.35)', 17, 12, 4, 1);
  R('#a05a4a', 14, 20, 4, 1);
  // 飾り
  const a = p.acc;
  if (a === 'beard') { R(h, 10, 19, 12, 4); R(h, 12, 23, 8, 3); R(p.skin, 14, 20, 4, 1); R('#a05a4a', 14, 20, 4, 1); }
  if (a === 'goggles') { R('#3a3a3a', 9, 7, 14, 2); R('#7ad8ff', 11, 6, 4, 3); R('#7ad8ff', 17, 6, 4, 3); }
  if (a === 'leaf') { R('#6ac84a', 20, 3, 4, 3); R('#3a8a2a', 21, 5, 2, 2); }
  if (a === 'circlet') { R('#ffd84a', 9, 9, 14, 1); R('#7ad8ff', 15, 8, 2, 2); }
  if (a === 'mono') { R('#e8e8f8', 16, 13, 6, 5); R(p.eye, 19, 14, 2, 3); }
  if (a === 'horns') { R('#2a1a1a', 7, 2, 3, 6); R('#2a1a1a', 22, 2, 3, 6); }
  if (a === 'hood') { R(p.robe, 7, 3, 18, 5); R(p.robe, 6, 6, 3, 18); R(p.robe, 23, 6, 3, 18); }
  if (a === 'band') { R('#c83a2a', 8, 8, 16, 2); }
  if (a === 'feather') { R('#ffffff', 23, 2, 2, 7); R('#c83a2a', 23, 2, 2, 2); }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(faceCv, x, y, size, size);
  ctx.restore();
}

// ── 技の見せ方：技の段ごとに、使い魔の前に出す絵（ドットの粒で描く） ──
// f: 戦う者、x,y: 足元の画面の位置、u: 1単位の画素、ph: 技の段（0 出だし・1 本体・2 戻り）、t: 技の刻み
export function drawMoveFx(ctx, f, x, y, u, ph, t, frame) {
  const m = f.act ? f.act.m : null;
  const P = famPal(f.fam.id);
  const px = Math.max(2, Math.round(u * 40));
  const dot = (ux, uy, col, s = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round((x + f.face * ux * u) / px) * px, Math.round((y - uy * u) / px) * px, px * s, px * s); };
  const hash = (i) => ((i * 2654435761) >>> 0) % 1000 / 1000;
  ctx.save();
  if (f.mode === 'hover') {
    for (let i = 0; i < 6; i++) {
      const a = (frame / 6 + i) % 6 / 6;
      dot((hash(i) - 0.5) * 400, -60 - a * 260, i % 2 ? P.glow : P.light);
    }
  }
  if (!m) { ctx.restore(); return; }
  const id = m.id || '';
  if (id === 'nebari' && ph === 1) {
    // 根張り：足元の根と緑の壁
    for (let i = 0; i < 8; i++) dot(-260 + i * 75, -20 - (i % 3) * 20, i % 2 ? '#5a3a20' : '#7a5a3a');
    ctx.globalAlpha = 0.5;
    for (let j = 0; j < 9; j++) dot(330, 100 + j * 100, (j + (frame >> 3)) % 2 ? '#8fc45a' : '#d8f5a8');
  }
  const hb = m.hits && m.hits[0] ? m.hits[0].box : null;
  if (ph === 0 && m.atk && t > 1) {
    // 出だし：使い魔の色の粒が集まる
    for (let i = 0; i < 4; i++) {
      const r = 300 * (1 - (t % 8) / 8);
      const a = (i / 4) * Math.PI * 2 + t / 5;
      dot(Math.cos(a) * r, 550 + Math.sin(a) * r, P.glow);
    }
  }
  if (id === 'hinoiki' && ph === 1) {
    // 火の息：口から前へ広がる炎
    const reach = 150 + Math.min(1, (t - m.s) / 8) * 1550;
    for (let i = 0; i < 46; i++) {
      const d = hash(i + t * 13) * reach;
      const spread = 80 + d * 0.22;
      const yy = 620 + (hash(i * 7 + t) - 0.5) * spread * 2;
      const col = d < reach * 0.35 ? '#fff4b0' : d < reach * 0.7 ? P.fire : '#ff6a2a';
      dot(150 + d, yy, col, d > reach * 0.8 ? 1 : 2);
    }
  } else if (id === 'hinoiki' && ph === 0) {
    for (let i = 0; i < 3; i++) dot(220 + i * 40, 680 + ((t + i * 3) % 6) * 18, '#ffd25a');
  } else if (id === 'yaritsuki' && ph === 1) {
    ctx.globalAlpha = 0.9;
    for (let ux = 300; ux < 1750; ux += 60) dot(ux, 600, ux > 1500 ? '#ffffff' : P.fire);
    dot(1760, 640, '#ffffff'); dot(1760, 560, '#ffffff');
  } else if ((id === 'haraiage' || id === 'tsubasauchi') && ph === 1) {
    for (let i = 0; i < 10; i++) { const a = -0.3 + (i / 10) * 1.9; dot(Math.cos(a) * 650, 450 + Math.sin(a) * 650, i > 6 ? '#ffffff' : P.glow); }
  } else if ((id === 'obibarai' || id === 'ashibarai') && ph === 1) {
    for (let i = 0; i < 10; i++) dot(150 + i * 90, 60 + Math.sin(i / 3) * 40, i % 2 ? P.glow : P.light);
  } else if (id === 'hikkaki' && ph === 1) {
    const k3 = Math.floor((t - m.s) / 5);
    for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) dot(450 + i * 80 + k3 * 40, 850 - i * 90 - s * 60 + k3 * 30, '#e6defa');
  } else if (id === 'tosshin' && ph === 1) {
    for (let i = 0; i < 8; i++) dot(-250 - hash(i + t) * 500, 40 + hash(i * 3 + t) * 200, '#c8b090');
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) dot(-400 - i * 120, 300 + i * 120, '#ffffff');
  } else if (id === 'fumitsuke' && ph >= 1 && !f.air) {
    for (let i = 0; i < 12; i++) dot(-500 + i * 90 + 400, 10 + (i % 2) * 30, '#c8b090');
  } else if (id === 'kyukouka' && ph === 1) {
    ctx.globalAlpha = 0.8;
    for (let i = 1; i < 6; i++) dot(-i * 110, 300 + i * 110, P.glow);
  } else if (id === 'kagamigaeshi' && ph === 1) {
    // 鏡返し：前に鏡の板
    for (let j = 0; j < 10; j++) dot(380, 80 + j * 95, (j + (t >> 1)) % 3 ? '#d4f1ff' : '#ffffff');
    ctx.globalAlpha = 0.35;
    for (let j = 0; j < 10; j++) dot(420, 80 + j * 95, '#7ec8f2');
  } else if ((id === 'kamae' || id === 'atemi' || id === 'dollkamae') && ph === 1) {
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + frame / 10; dot(Math.cos(a) * 420, 520 + Math.sin(a) * 520, P.glow); }
  } else if ((id === 'matataki' || id === 'surinuke') && ph <= 1) {
    for (let i = 0; i < 8; i++) dot((hash(i + t) - 0.5) * 600, hash(i * 5 + t) * 1000, i % 2 ? '#ffffff' : P.glow);
  } else if (id === 'tatesusumi' && ph === 1) {
    ctx.globalAlpha = 0.85;
    for (let j = 0; j < 7; j++) dot(360, 300 + j * 95, j % 2 ? '#ffe3a3' : '#fff4d8');
  } else if (id === 'tsurumuchi' && ph === 1 && hb) {
    for (let ux = 200; ux < hb[1]; ux += 70) dot(ux, 550 + Math.sin(ux / 120 + t) * 50, ux % 140 ? '#8fc45a' : '#5a8a3a');
  } else if (id === 'habataki' && ph <= 1) {
    for (let i = 0; i < 4; i++) dot(300 + hash(i + t) * 300, 400 + hash(i * 9 + t) * 500, '#fff09a');
  } else if (m.kind === 'strike' && ph === 1 && hb && !m.air) {
    // ふつうの打撃：小さな振りの弧
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 6; i++) { const a = -0.9 + (i / 6) * 1.6; dot(250 + Math.cos(a) * (hb[1] - 300) * 0.8, 600 + Math.sin(a) * 260, '#ffffff'); }
  }
  ctx.restore();
}
