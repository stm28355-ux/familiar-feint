// 音（全部その場で作る）。音量と切る設定つき
let ac = null;
let master = null;
let vol = 0.6;
let muted = false;

function ctx() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A();
    master = ac.createGain();
    master.gain.value = muted ? 0 : vol * 0.5;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

export function setVolume(v, m) {
  vol = v;
  muted = m;
  if (master) master.gain.value = muted ? 0 : vol * 0.5;
}

function tone(type, f0, f1, dur, gain = 0.3, delay = 0) {
  const a = ctx();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.3, freq = 1200, q = 1, delay = 0) {
  const a = ctx();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const n = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const d = buf.getChannelData(0);
  let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = ((s / 0x7fffffff) * 2 - 1) * (1 - i / n); }
  const src = a.createBufferSource();
  src.buffer = buf;
  const bp = a.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(bp).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  hit() { noise(0.08, 0.5, 1800, 0.8); tone('square', 180, 70, 0.1, 0.25); },
  heavy() { noise(0.14, 0.6, 900, 0.7); tone('square', 120, 40, 0.18, 0.35); },
  guard() { tone('triangle', 900, 700, 0.06, 0.2); noise(0.04, 0.2, 3000, 2); },
  crush() { tone('sawtooth', 500, 90, 0.3, 0.25); noise(0.2, 0.4, 1500, 0.6); },
  cut() { tone('sine', 1320, 1760, 0.12, 0.25); tone('sine', 1980, 2640, 0.1, 0.15, 0.03); },
  throw() { noise(0.18, 0.4, 600, 0.6); tone('square', 160, 50, 0.25, 0.3, 0.08); },
  proj() { noise(0.2, 0.15, 2400, 1.5); tone('triangle', 400, 900, 0.15, 0.1); },
  // 技ごとの音（始まりの音）
  fire() { noise(0.45, 0.35, 700, 0.5); tone('sawtooth', 90, 140, 0.4, 0.08); },
  zap() { noise(0.12, 0.3, 5000, 2); tone('square', 1400, 300, 0.12, 0.12); },
  thunder() { noise(0.5, 0.5, 300, 0.4, 0.05); tone('square', 2200, 200, 0.08, 0.15); },
  seed() { tone('sine', 300, 520, 0.08, 0.15); tone('sine', 520, 700, 0.06, 0.1, 0.07); },
  mirror() { [1568, 2093, 2637].forEach((f, i) => tone('sine', f, f, 0.12, 0.1, i * 0.04)); },
  blink() { tone('sine', 1800, 600, 0.12, 0.12); },
  wind() { noise(0.35, 0.18, 1600, 3); },
  stomp() { tone('square', 90, 40, 0.2, 0.35); noise(0.25, 0.4, 300, 0.5); },
  charge() { noise(0.3, 0.3, 500, 0.7); tone('sawtooth', 70, 110, 0.3, 0.12); },
  spear() { tone('triangle', 1600, 2400, 0.06, 0.12); noise(0.06, 0.2, 4000, 2); },
  roots() { tone('triangle', 160, 120, 0.2, 0.2); noise(0.2, 0.2, 400, 0.5); },
  stance() { tone('sine', 520, 780, 0.15, 0.12); },
  whoosh() { noise(0.12, 0.2, 2200, 1.2); },
  clash() { tone('triangle', 1200, 300, 0.15, 0.2); },
  down() { tone('square', 110, 45, 0.25, 0.3); noise(0.12, 0.3, 400, 0.6, 0.02); },
  counter() { tone('sine', 660, 1320, 0.1, 0.3); noise(0.1, 0.4, 2000, 0.8, 0.05); },
  place() { tone('triangle', 520, 640, 0.05, 0.15); },
  remove() { tone('triangle', 420, 260, 0.06, 0.12); },
  click() { tone('sine', 800, 800, 0.03, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.22, 0.22, i * 0.11)); },
  lose() { [392, 330, 262].forEach((f, i) => tone('triangle', f, f, 0.25, 0.18, i * 0.14)); },
  start() { tone('sine', 440, 880, 0.18, 0.2); },
};
