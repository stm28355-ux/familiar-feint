// 物語の地図の絵：夜の魔導学院のまわり（全部コードで描くドット絵）。試合の点は HTML で上に置く
// 位置は地図の幅・高さに対する割合（%）。道は試合の open（その前に勝つ試合）でつなぐ

export const NODE_POS = {
  t1: [7, 88], t2: [16, 81], t3: [25, 88], t4: [34, 81], t5: [43, 88], t6: [52, 81],
  m1: [64, 83], m2: [58, 62], m3: [38, 54], m4: [18, 42], m5: [36, 33], m6: [60, 31],
  s1: [77, 90], s2: [90, 77], s3: [78, 63], s4: [91, 47], s5: [71, 44], s6: [21, 64], s7: [7, 50], s8: [50, 45],
};

const hs = (i) => ((i * 2654435761) >>> 0) % 1000 / 1000;

// W・H は絵の画素（低い解像度で描いて CSS で拡大する）、t は刻み、links は [[x,y],[x,y],開いているか]
export function drawWorld(c, W, H, t, links = []) {
  const u = W / 320;
  const P = (v) => Math.max(1, Math.round(v * u));
  const X = (p) => Math.round((p / 100) * W);
  const Y = (p) => Math.round((p / 100) * H);
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const tri = (x1, y1, x2, y2, x3, y3, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.fill(); };
  const win = '#ffd26a';
  const blink = (k, n = 3) => (k + (t >> 6)) % n !== 0;

  // 空と星と月
  const g = c.createLinearGradient(0, 0, 0, H * 0.32);
  g.addColorStop(0, '#0b0a1f');
  g.addColorStop(0.7, '#241b4a');
  g.addColorStop(1, '#48306a');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = hs(i * 3 + 1) * W, y = hs(i * 7 + 2) * H * 0.26;
    const tw = (Math.sin(t / 40 + i) + 1) / 2;
    const big = i % 9 === 0;
    rect(x, y, P(big ? 2 : 1), P(big ? 2 : 1), tw > 0.55 ? '#fff6d8' : '#7a74a8');
  }
  c.fillStyle = 'rgba(255,240,200,0.10)';
  c.beginPath(); c.arc(X(86), Y(9), P(20), 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f6ecc8';
  c.beginPath(); c.arc(X(86), Y(9), P(10), 0, Math.PI * 2); c.fill();
  rect(X(84), Y(6), P(3), P(3), '#d8c89a'); rect(X(88), Y(11), P(2), P(2), '#d8c89a');
  // 流れ星（ときどき）
  const sh = t % 400;
  if (sh < 30) { const k = sh / 30; for (let j = 0; j < 6; j++) rect(X(10) + (k * 60 - j * 2) * u * 2, Y(4) + (k * 20 - j * 0.7) * u * 2, P(1.5), P(1.5), j ? '#bfb8e8' : '#ffffff'); }

  // 遠くの山
  const ridge = (base, amp, col, seed) => {
    c.fillStyle = col;
    for (let x = 0; x < W; x += P(2)) {
      const h = amp * (0.55 + 0.45 * Math.sin(x / (W * 0.08) + seed) * Math.cos(x / (W * 0.21) + seed * 2));
      c.fillRect(x, Math.round(base - h), P(2), Math.ceil(H - base + h));
    }
  };
  ridge(H * 0.24, H * 0.07, '#2c2350', 1);
  ridge(H * 0.29, H * 0.05, '#251e42', 4);

  // 地面（上ほど遠く暗い）
  const gg = c.createLinearGradient(0, H * 0.28, 0, H);
  gg.addColorStop(0, '#1a2c3a');
  gg.addColorStop(0.4, '#1e3a36');
  gg.addColorStop(1, '#22402e');
  c.fillStyle = gg;
  c.fillRect(0, Math.round(H * 0.3), W, H);
  for (let i = 0; i < 160; i++) rect(hs(i * 5 + 3) * W, H * 0.32 + hs(i * 11 + 4) * H * 0.68, P(2), P(1), i % 3 ? '#26483e' : '#2e5444');
  // 川（左上から右下へ）
  c.fillStyle = '#24406a';
  for (let k = 0; k <= 60; k++) {
    const x = X(-2 + k * 1.3), y = Y(31 + k * 0.42 + Math.sin(k / 6) * 3);
    if (Math.abs(x - X(38)) < P(12) && Math.abs(y - Y(54)) < P(8)) continue;
    c.fillStyle = '#24406a';
    c.fillRect(x, y, P(5), P(3));
    if ((k + (t >> 4)) % 7 === 0) rect(x + P(1), y + P(1), P(2), P(1), '#7ab0e8');
  }

  // 学院の城（メイン6）
  {
    const cx = X(60), base = Y(27);
    const stone = '#3d3160', dark = '#211a36';
    rect(cx - P(30), base - P(18), P(60), P(18), stone);
    for (let k = -2; k <= 2; k++) {
      const tx = cx + k * P(13) - P(4), th = P(k === 0 ? 40 : 30 - Math.abs(k) * 4);
      rect(tx, base - th, P(9), th, k === 0 ? '#4a3d74' : stone);
      tri(tx - P(2), base - th, tx + P(4.5), base - th - P(10), tx + P(11), base - th, '#6a2a52');
      if (blink(k)) rect(tx + P(3.5), base - th + P(6), P(2), P(3), win);
    }
    for (let k = -14; k < 14; k += 3) rect(cx + P(k), base - P(20), P(2), P(2), stone);
    rect(cx - P(5), base - P(11), P(10), P(11), dark);
    c.fillStyle = dark; c.beginPath(); c.arc(cx, base - P(11), P(5), Math.PI, 0); c.fill();
    const fl = Math.round(Math.sin(t / 10) * u);
    rect(cx, base - P(56), P(1), P(8), '#c8c0e0');
    rect(cx + P(1), base - P(56) + fl, P(7), P(3), '#c83a3a');
    rect(cx + P(5), base - P(53) - fl, P(3), P(2), '#a02a2a');
  }

  // 雷の塔（メイン4）
  {
    const tx = X(18), tb = Y(37);
    rect(tx - P(6), tb - P(44), P(12), P(44), '#34345e');
    rect(tx - P(8), tb - P(48), P(16), P(5), '#46467e');
    rect(tx - P(1), tb - P(57), P(2), P(9), '#c8c8f0');
    for (let k = 0; k < 4; k++) rect(tx - P(1), tb - P(38) + k * P(9), P(2), P(3), blink(k, 2) ? win : '#6a6aa8');
    if ((t >> 3) % 23 === 0) {
      c.strokeStyle = '#fff6a0'; c.lineWidth = P(1.5);
      c.beginPath(); c.moveTo(tx, tb - P(57)); c.lineTo(tx - P(5), tb - P(66)); c.lineTo(tx + P(2), tb - P(72)); c.lineTo(tx - P(4), tb - P(84)); c.stroke();
      c.fillStyle = 'rgba(255,246,160,0.12)'; c.fillRect(0, 0, W, H);
    }
  }

  // 鏡の館（メイン5）
  {
    const mx = X(36), my = Y(28);
    rect(mx - P(13), my - P(10), P(26), P(10), '#3a5680');
    tri(mx - P(15), my - P(10), mx, my - P(24), mx + P(15), my - P(10), '#4a6a9a');
    const shine = (Math.sin(t / 30) + 1) / 2;
    c.fillStyle = `rgba(212,241,255,${0.35 + shine * 0.5})`;
    c.beginPath(); c.moveTo(mx - P(5), my - P(12)); c.lineTo(mx, my - P(20)); c.lineTo(mx + P(5), my - P(12)); c.fill();
    for (let k = -1; k <= 1; k += 2) rect(mx + k * P(8) - P(2), my - P(8), P(4), P(5), blink(k + 2, 2) ? '#d4f1ff' : '#7aa0c8');
  }

  // 森（左側。メイン3・サイド6）と、城のまわりの木
  const tree = (fx, fy, i) => {
    rect(fx - P(1), fy - P(3), P(2), P(5), '#3a2a1a');
    if (i % 3 === 0) { for (let k = 0; k < 3; k++) rect(fx - P(5 - k * 1.5), fy - P(7) - k * P(4), P(10 - k * 3), P(4), k % 2 ? '#1f5a3a' : '#17482e'); }
    else { c.fillStyle = i % 2 ? '#1e5236' : '#286a42'; c.beginPath(); c.arc(fx, fy - P(7), P(5 + (i % 3)), 0, Math.PI * 2); c.fill(); rect(fx - P(2), fy - P(10), P(2), P(2), '#3a8a52'); }
  };
  const avoid = Object.values(NODE_POS);
  const trees = [];
  for (let i = 0; i < 70; i++) {
    const fx = X(2 + hs(i * 13 + 5) * 44), fy = Y(40 + hs(i * 17 + 6) * 36);
    if (avoid.some(([x, y]) => Math.abs(fx - X(x)) < P(15) && Math.abs(fy - Y(y)) < P(16))) continue;
    if (fx > X(13) && fx < X(23) && fy < Y(44)) continue;
    trees.push([fx, fy, i]);
  }
  for (let i = 0; i < 26; i++) {
    const fx = X(56 + hs(i * 29 + 9) * 42), fy = Y(33 + hs(i * 31 + 2) * 10);
    if (avoid.some(([x, y]) => Math.abs(fx - X(x)) < P(14) && Math.abs(fy - Y(y)) < P(14))) continue;
    if (fx > X(84)) continue;
    trees.push([fx, fy, i + 100]);
  }
  trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, i]) => tree(x, y, i));

  // 猟場のテント（サイド7）と焚き火
  {
    const x = X(7), y = Y(43);
    tri(x - P(9), y, x, y - P(12), x + P(9), y, '#8a5a2a');
    tri(x - P(3), y, x, y - P(6), x + P(3), y, '#3a2410');
    const f = (t >> 3) % 3;
    rect(x + P(12), y - P(2), P(4), P(2), '#5a3a1a');
    rect(x + P(13), y - P(4 + f), P(2), P(2 + f), '#ffb040');
    rect(x + P(13.5), y - P(5 + f), P(1), P(1), '#fff0a0');
  }

  // 工房（メイン2・サイド8）：屋根と煙突と煙、回る歯車
  const shop = (x, y, gear) => {
    rect(x, y - P(10), P(18), P(10), '#5a4a44');
    tri(x - P(2), y - P(10), x + P(9), y - P(17), x + P(20), y - P(10), '#7a3a2a');
    rect(x + P(13), y - P(20), P(3), P(7), '#4a3a34');
    rect(x + P(3), y - P(7), P(4), P(4), blink(x) ? win : '#3a2a24');
    for (let k = 0; k < 4; k++) { const a = ((t / 2 + k * 25) % 100) / 100; c.fillStyle = `rgba(200,190,210,${0.55 - a * 0.55})`; c.beginPath(); c.arc(x + P(14.5) + a * P(7), y - P(22) - a * P(16), P(1.5 + a * 3), 0, Math.PI * 2); c.fill(); }
    if (gear) {
      const gx = x + P(24), gy = y - P(6), r = P(5);
      c.fillStyle = '#c8a050';
      for (let k = 0; k < 8; k++) { const a = t / 25 + k / 8 * Math.PI * 2; c.fillRect(Math.round(gx + Math.cos(a) * r) - P(1), Math.round(gy + Math.sin(a) * r) - P(1), P(2.5), P(2.5)); }
      c.beginPath(); c.arc(gx, gy, r * 0.75, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5a4a44'; c.beginPath(); c.arc(gx, gy, r * 0.3, 0, Math.PI * 2); c.fill();
    }
  };
  shop(X(62), Y(60), false);
  shop(X(54), Y(42), true);

  // 鏡の泉（サイド5）
  {
    const px = X(71), py = Y(51);
    c.fillStyle = '#3a5680'; c.beginPath(); c.ellipse(px, py, P(16), P(5), 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8ac0e8'; c.beginPath(); c.ellipse(px, py, P(13), P(3.5), 0, 0, Math.PI * 2); c.fill();
    for (let k = 0; k < 3; k++) { const a = ((t / 3 + k * 33) % 100) / 100; rect(px - P(10) + a * P(20), py - P(1), P(2), P(1), '#e8f8ff'); }
  }

  // 石切り場（サイド3）
  for (let k = 0; k < 6; k++) {
    const x = X(82) + k * P(5) - P(6), h = P(6) + (k % 3) * P(4);
    rect(x, Y(61) - h, P(6), h, k % 2 ? '#8a8278' : '#a09888');
    rect(x, Y(61) - h, P(6), P(1), '#c8bca8');
  }
  rect(X(81), Y(61), P(3), P(2), '#6a5a48');

  // 右の崖（サイド4）と、まわりを飛ぶ鳥
  {
    c.fillStyle = '#4a3a3a';
    c.beginPath(); c.moveTo(X(84), Y(62)); c.lineTo(X(85), Y(44)); c.lineTo(X(90), Y(34)); c.lineTo(X(100), Y(31)); c.lineTo(W, Y(62)); c.fill();
    for (let k = 0; k < 6; k++) rect(X(86 + k * 2), Y(38 + k * 3.5), P(6), P(1), '#5e4a46');
    for (let k = 0; k < 3; k++) { const a = t / 50 + k * 2.1; const bx = X(93) + Math.cos(a) * P(14), by = Y(30) + Math.sin(a * 2) * P(4); rect(bx - P(2), by, P(2), P(1), '#e8e0c8'); rect(bx, by - P(1), P(1), P(1), '#e8e0c8'); rect(bx + P(1), by, P(2), P(1), '#e8e0c8'); }
  }

  // 丘と風車（サイド2）
  {
    c.fillStyle = '#2e6a4c'; c.beginPath(); c.ellipse(X(94), Y(76), P(34), P(14), 0, Math.PI, 0); c.fill();
    const wx = X(96), wy = Y(62);
    rect(wx - P(2), wy, P(4), P(10), '#c8b89a');
    tri(wx - P(3), wy, wx, wy - P(3), wx + P(3), wy, '#8a5a3a');
    for (let k = 0; k < 4; k++) { const a = t / 30 + k * Math.PI / 2; for (let j = 1; j <= 3; j++) rect(wx + Math.cos(a) * P(j * 2.5) - P(1), wy + Math.sin(a) * P(j * 2.5) - P(1), P(2), P(2), '#e8e0c8'); }
  }

  // 闘技場（メイン1）
  {
    const ax = X(64), ay = Y(88);
    c.fillStyle = '#4a3428'; c.beginPath(); c.ellipse(ax, ay, P(24), P(8), 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6b4f3a'; c.beginPath(); c.ellipse(ax, ay, P(19), P(5.5), 0, 0, Math.PI * 2); c.fill();
    for (let k = -2; k <= 2; k++) { const fx = ax + k * P(10), fy = ay - P(7) + Math.abs(k) * P(1.5); rect(fx, fy - P(6), P(1), P(6), '#8a7a6a'); rect(fx - P(1), fy - P(8 + ((t >> 3) + k) % 2), P(3), P(2), '#ffb040'); }
  }

  // 路地の家（サイド1）
  for (let k = 0; k < 4; k++) {
    const hx = X(80) + k * P(10), hy = Y(99);
    rect(hx, hy - P(11), P(9), P(11), '#2a2240');
    tri(hx - P(1), hy - P(11), hx + P(4.5), hy - P(16), hx + P(10), hy - P(11), '#3a2e52');
    if (blink(k, 2)) rect(hx + P(3.5), hy - P(8), P(2), P(2), win);
  }

  // 道場（稽古）
  {
    const dx = X(1), dy = Y(99);
    rect(dx, dy - P(13), P(30), P(13), '#5a3a22');
    rect(dx + P(3), dy - P(10), P(24), P(7), '#e8d8b0');
    for (let k = 0; k < 4; k++) rect(dx + P(3) + k * P(6), dy - P(10), P(1), P(7), '#7a5230');
    tri(dx - P(3), dy - P(13), dx + P(15), dy - P(21), dx + P(33), dy - P(13), '#3a2618');
  }

  // 道（試合どうし）。開いた道は明るく、まだの道は暗い
  for (const [a, b, open] of links) {
    if (!a || !b) continue;
    const x1 = X(a[0]), y1 = Y(a[1]), x2 = X(b[0]), y2 = Y(b[1]);
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / P(4)));
    for (let k = 1; k < n; k++) {
      const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n;
      rect(x - P(1), y - P(1), P(2.5), P(2.5), open ? '#0c0a16' : 'rgba(12,10,22,0.5)');
      rect(x - P(1), y - P(1.5), P(2), P(2), open ? '#f0d08a' : '#4a4460');
    }
  }

  // 蛍
  for (let i = 0; i < 16; i++) {
    const a = t / 90 + i * 1.7;
    const x = X(4 + hs(i * 19 + 7) * 92) + Math.sin(a) * P(6), y = Y(40 + hs(i * 23 + 8) * 56) + Math.cos(a * 1.3) * P(4);
    if ((Math.sin(t / 20 + i * 2) + 1) / 2 > 0.45) { rect(x, y, P(1.5), P(1.5), '#d8ff9a'); c.fillStyle = 'rgba(216,255,154,0.18)'; c.fillRect(x - P(1.5), y - P(1.5), P(4.5), P(4.5)); }
  }
}
