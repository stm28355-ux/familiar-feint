// 試合の心臓部。入力は2つの術式だけ。乱数なし、整数だけで計算する。
// 1刻み：①両方の術式を同じ様子から読む ②決めた行動を同時に始める ③動き・当たり・飛び道具・気力 ④時間と勝ち負け
import { C, FAMILIARS, BOARDS, CHIPS } from './data.js';
import { nextIndex, startIndex } from './program.js';

const JUMP = { kind: 'jump', name: '跳ぶ', cost: 1, atk: false, jump: true, s: C.PREJUMP, a: 1, r: 0 };

export function createFight(a, b, opt = {}) {
  const bodies = opt.stageBodies ?? 10;
  const W = bodies * C.BODY;
  const st = { t: 0, W, projs: [], events: [], over: false, winner: -1, reason: '', pid: 0 };
  const off = Math.floor(C.START_GAP / 2) + C.HALF_W;
  st.fighters = [mkFighter(0, a, W / 2 - off, 1), mkFighter(1, b, W / 2 + off, -1)];
  return st;
}

function mkFighter(side, spec, x, face) {
  const fam = FAMILIARS[spec.fam];
  if (!fam) throw new Error(`知らない使い魔: ${spec.fam}`);
  const bd = spec.board;
  const s = startIndex(bd);
  const orbs = fam.orbs + (spec.bonus ?? 0);
  return {
    side, fam, x, y: 0, vx: 0, vy: 0, face, air: false,
    hp: spec.hp ?? fam.hp, maxHp: spec.hp ?? fam.hp, en: orbs * C.ORB, maxEn: orbs * C.ORB, regen: Math.floor(C.ORB / fam.regen),
    mode: 'idle', act: null, stun: 0, walk: 0, guardLow: false, hoverT: 0, hoverUsed: false,
    lastRes: 0, combo: 0,
    prog: { bd, pc: s, start: s, reads: BOARDS[bd.size].reads, flip: false, count: 0, waitLeft: 0, read: [], waiting: false },
    stats: { maxCombo: 0, hits: 0, cuts: 0, dmg: 0 },
  };
}

// ── 様子を見る小さな関数（判断の紋と画面が使う） ──
export const orbs = (f) => Math.floor(f.en / C.ORB);
export const gapOf = (a, b) => Math.max(0, Math.abs(a.x - b.x) - 2 * C.HALF_W);
export const bandOf = (g) => (g <= C.NEAR ? 0 : g <= C.MID ? 1 : 2);
export function isCrouch(f) {
  if (f.air) return false;
  if (f.mode === 'crouch') return true;
  if ((f.mode === 'guard' || f.mode === 'block') && f.guardLow) return true;
  return !!(f.mode === 'act' && f.act.m.crouch);
}
const hurtH = (f) => (f.air ? C.AIR_H : isCrouch(f) ? C.CROUCH_H : C.STAND_H);
const nearWall = (f, W) => f.x - C.HALF_W <= C.WALL_ZONE || W - (f.x + C.HALF_W) <= C.WALL_ZONE;

// 技の段：0 出だし・1 本体・2 戻り
export function actPhase(f) {
  const a = f.act;
  if (!a) return -1;
  const m = a.m;
  if (a.landed) return 2;
  const s = a.s ?? m.s;
  if (a.t < s) return 0;
  if (a.t < s + m.a) return 1;
  return 2;
}

// 相手の動き：0 出だし・1 本体・2 戻り・3 攻撃していない
export function moveState(f) {
  if (f.mode === 'act' && f.act.m.atk) return actPhase(f);
  return 3;
}

function freeState(f) {
  if (f.mode === 'idle' || f.mode === 'walk' || f.mode === 'crouch' || f.mode === 'guard') return 'ground';
  if (f.mode === 'jump' || f.mode === 'hover') return 'air';
  return null;
}

function judge(f, o, st, c) {
  const v = c.v | 0;
  switch (c.t) {
    case 'dist': return bandOf(gapOf(f, o)) === v;
    case 'omove': return moveState(o) === v;
    case 'oheight': return v === 0 ? o.air : isCrouch(o);
    case 'proj': {
      for (const p of st.projs) {
        if (p.owner === f.side || p.dead) continue;
        if (Math.sign(f.x - p.x) !== Math.sign(p.vx)) continue;
        const d = Math.abs(f.x - p.x) - C.HALF_W;
        if (v === 0 ? d <= C.PROJ_NEAR : d > C.PROJ_NEAR) return true;
      }
      return false;
    }
    case 'result': return v === 0 ? f.lastRes === 1 : f.lastRes === 2;
    case 'myen': return orbs(f) >= v;
    case 'count': {
      f.prog.count++;
      if (f.prog.count >= Math.max(1, v)) { f.prog.count = 0; return true; }
      return false;
    }
    case 'wall': return nearWall(v === 0 ? f : o, st.W);
    case 'oen': return orbs(o) <= v;
    case 'hp': return v === 0 ? f.hp * o.maxHp > o.hp * f.maxHp : f.hp * 10 <= f.maxHp * v;
    case 'time': return (C.FIGHT_TICKS - st.t) <= v * C.TPS;
    default: return false;
  }
}

// 切る紋：'now' すぐ切る / 'wait' 切れる所まで待つ / 'noop' 切る物がない
// 値 0「すぐ」：出だしならすぐ切る（振り）。値 1「本体の後」：本体が終わるまで待つ（当ててからつなぐ）
function cutCheck(f, v) {
  if (f.mode === 'act') {
    const m = f.act.m;
    if (!m.atk) return 'now';
    const ph = actPhase(f);
    if (ph === 0) return v === 1 ? 'wait' : 'now';
    if (m.cancel) return ph === 1 ? 'wait' : 'now';
    return 'wait';
  }
  if (f.mode === 'walk' || f.mode === 'crouch' || f.mode === 'guard' || f.mode === 'hover') return 'now';
  return 'noop';
}

// 行動の紋：'wait' / 'cont'（同じ行動を続ける）/ 始める行動
function tryAct(f, st, c, free, cutNow) {
  const fam = f.fam;
  const P = f.prog;
  const flip = P.flip ? -1 : 1;
  switch (c.t) {
    case 'walk': {
      if (free !== 'ground') return 'wait';
      const dir = (c.v === 1 ? -1 : 1) * flip;
      if (!cutNow && f.mode === 'walk' && f.walk === dir) return 'cont';
      return { k: 'walk', dir };
    }
    case 'crouch':
      if (free !== 'ground') return 'wait';
      if (!cutNow && f.mode === 'crouch') return 'cont';
      return { k: 'crouch' };
    case 'guard': {
      if (free !== 'ground') return 'wait';
      const low = c.v === 1;
      if (!cutNow && f.mode === 'guard' && f.guardLow === low) return 'cont';
      return { k: 'guard', low };
    }
    case 'jump': {
      if (free !== 'ground') return 'wait';
      if (f.en < C.ORB) return 'wait';
      const dir = (c.v === 0 ? 0 : c.v === 1 ? 1 : -1) * flip;
      return { k: 'move', m: JUMP, dir };
    }
    case 'strike': {
      const m = free === 'ground' ? fam.strike : free === 'air' ? fam.air : null;
      if (!m || f.en < m.cost * C.ORB) return 'wait';
      return { k: 'move', m, dir: 1 };
    }
    case 'sp': {
      const m = fam.sp[c.v | 0];
      if (!m || !free) return 'wait';
      if (m.where === 'ground' && free !== 'ground') return 'wait';
      if (m.where === 'air' && free !== 'air') return 'wait';
      if (m.kind === 'hover') {
        if (!cutNow && f.mode === 'hover') return 'cont';
        if (f.hoverUsed) return 'wait';
      }
      if (f.en < m.cost * C.ORB) return 'wait';
      if (m.kind === 'proj' && st.projs.some((p) => p.owner === f.side && !p.dead)) return 'wait';
      return { k: 'move', m, dir: m.flip ? flip : 1 };
    }
    default:
      return 'wait';
  }
}

// ① 術式を読む。自分の術式の中（数える・反転・読んでいる所）だけを変える
function think(f, o, st) {
  const P = f.prog;
  const bd = P.bd;
  const out = { cut: false, start: null };
  P.read = [];
  P.waiting = false;
  if (P.waitLeft > 0) { P.waitLeft--; P.waiting = true; return out; }
  let reads = 0;
  let starts = 0;
  let free = freeState(f);
  for (let guard = 0; guard < 400; guard++) {
    if (P.pc < 0 || !bd.cells[P.pc]) P.pc = P.start;
    const c = bd.cells[P.pc];
    if (c.t === 'start') {
      if (++starts > 1) break;
      P.flip = false;
      P.read.push(P.pc);
      P.pc = nextIndex(bd, P.pc, c.a);
      continue;
    }
    if (reads >= P.reads) break;
    reads++;
    P.read.push(P.pc);
    const cat = CHIPS[c.t].cat;
    if (cat === 'judge') {
      P.pc = nextIndex(bd, P.pc, judge(f, o, st, c) ? c.a : c.b);
      continue;
    }
    if (c.t === 'flip') { P.flip = !P.flip; P.pc = nextIndex(bd, P.pc, c.a); continue; }
    if (c.t === 'warp') {
      const j = c.v | 0;
      P.pc = j >= 0 && j < bd.cells.length && bd.cells[j] && j !== P.pc ? j : -1;
      continue;
    }
    if (c.t === 'wait') {
      P.waitLeft = Math.max(0, (c.v | 0) - 1);
      P.pc = nextIndex(bd, P.pc, c.a);
      break;
    }
    if (c.t === 'cut') {
      const r = out.cut ? 'noop' : cutCheck(f, c.v | 0);
      if (r === 'wait') { P.waiting = true; break; }
      if (r === 'now') { out.cut = true; free = f.air ? 'air' : 'ground'; }
      P.pc = nextIndex(bd, P.pc, c.a);
      continue;
    }
    const r = tryAct(f, st, c, free, out.cut);
    if (r === 'wait') { P.waiting = true; break; }
    if (r !== 'cont') out.start = r;
    P.pc = nextIndex(bd, P.pc, c.a);
    break;
  }
  return out;
}

function ev(st, e) { st.events.push(e); }

function endAct(f) {
  f.act = null;
  f.mode = f.air ? 'jump' : 'idle';
}

// ② 行動を始める
function apply(f, o, it, st) {
  if (it.cut) {
    if (f.mode === 'act') {
      const atk = f.act.m.atk;
      endAct(f);
      if (atk) { f.stats.cuts++; ev(st, { type: 'cut', side: f.side, x: f.x, y: f.y }); }
    } else if (f.mode === 'hover') {
      f.mode = 'jump';
    } else if (f.mode === 'walk' || f.mode === 'crouch' || f.mode === 'guard') {
      f.mode = 'idle';
    }
  }
  const s = it.start;
  if (!s) return;
  if (s.k === 'walk') { f.mode = 'walk'; f.walk = s.dir; return; }
  if (s.k === 'crouch') { f.mode = 'crouch'; return; }
  if (s.k === 'guard') { f.mode = 'guard'; f.guardLow = s.low; return; }
  const m = s.m;
  f.en -= m.cost * C.ORB;
  if (m.kind === 'hover') {
    f.mode = 'hover'; f.act = null; f.hoverT = C.HOVER_TICKS; f.hoverUsed = true; f.vx = 0;
    if (!f.air) { f.air = true; f.vy = 0; }
    ev(st, { type: 'start', side: f.side, move: m.id });
    return;
  }
  f.mode = 'act';
  f.act = { m, t: 0, dir: s.dir, done: [], landed: false, recLeft: 0 };
  if (m.atk) f.lastRes = 0;
  if (m.dive) {
    f.act.s = f.air ? m.s : m.dive.hop;
    if (!f.air) { f.air = true; f.vy = m.dive.hopVy; f.vx = 0; f.act.hop = true; }
  }
  ev(st, { type: 'start', side: f.side, move: m.id || m.kind });
}

function land(f) {
  f.y = 0; f.vy = 0; f.vx = 0; f.air = false; f.hoverUsed = false;
  if (f.mode === 'jump' || f.mode === 'hover') { f.mode = 'land'; f.stun = C.LAND; f.act = null; return; }
  if (f.mode === 'act') {
    const a = f.act;
    if (a.m.untilLand) {
      a.landed = true;
      a.recLeft = a.m.dive && a.hitAny ? 6 : a.m.r;
      if (a.recLeft <= 0) endAct(f);
    } else {
      f.act = null; f.mode = 'land'; f.stun = C.LAND;
    }
  }
}

// ③-1 時間で進む物：止まる時間・技の動き・歩く・空中
function tickFighter(f, o, st) {
  if (f.mode === 'hit' || f.mode === 'block' || f.mode === 'crush' || f.mode === 'land' || (f.mode === 'down' && !f.air)) {
    f.stun--;
    if (f.stun <= 0) {
      f.mode = f.mode === 'block' ? 'guard' : 'idle';
      f.combo = 0;
    }
  }
  if (f.mode === 'act') {
    const a = f.act;
    const m = a.m;
    if (m.jump && a.t >= m.s) {
      f.air = true;
      f.vy = f.fam.jumpVy ?? C.JUMP_VY;
      f.vx = a.dir === 0 ? 0 : a.dir > 0 ? f.face * C.JUMP_VX : -f.face * C.JUMP_BACK_VX;
      f.act = null; f.mode = 'jump';
    } else if (!a.landed) {
      if (m.launch && a.t === 0) { f.air = true; f.vy = m.launch.vy; f.vx = m.launch.vx * f.face * a.dir; }
      if (m.dash && a.t >= m.dash.f0 && a.t < m.dash.f1) f.x += m.dash.vx * f.face * a.dir;
      if (m.guardAct && m.guardAct.vx && actPhase(f) === 1) f.x += m.guardAct.vx * f.face;
      if (m.dive && a.t === a.s) { a.diving = true; f.vx = m.dive.vx * f.face * a.dir; f.vy = m.dive.vy; }
      if (m.proj && a.t === m.proj.f) {
        const p = m.proj;
        const px = p.at === 'opp' ? o.x : f.x + f.face * p.x;
        st.projs.push({ id: ++st.pid, kind: m.id, owner: f.side, x: px, y: f.air && !p.at ? f.y : 0, vx: f.face * p.vx, face: f.face, dist: 0, life: p.life ?? 0, def: p, dead: false });
        ev(st, { type: 'proj', side: f.side, move: m.id });
      }
    }
  }
  if (f.mode === 'walk') f.x += f.walk * f.face * (f.walk > 0 ? f.fam.walk : f.fam.back);
  if (f.air) {
    const a = f.mode === 'act' ? f.act : null;
    if (f.mode === 'hover') {
      f.hoverT--;
      const dy = Math.trunc((C.HOVER_Y - f.y) / 6);
      f.vy = Math.max(-20, Math.min(30, dy));
      f.vx = 0;
      if (f.hoverT <= 0) f.mode = 'jump';
    } else if (a && a.m.dive && a.diving) {
      // 急降下は真っすぐ
    } else if (a && a.m.dive && !a.hop) {
      f.vy = 0; f.vx = 0;
    } else {
      f.vy -= f.fam.gravity ?? C.GRAVITY;
    }
    f.x += f.vx;
    f.y += f.vy;
    if (f.y <= 0) land(f);
  }
  clampX(f, st.W);
}

function clampX(f, W) {
  if (f.x < C.HALF_W) f.x = C.HALF_W;
  if (f.x > W - C.HALF_W) f.x = W - C.HALF_W;
}

function ghost(f) {
  if (f.mode !== 'act' || !f.act.m.ghost) return false;
  const [g0, g1] = f.act.m.ghost;
  return f.act.t >= g0 && f.act.t < g1;
}

function pushApart(st) {
  const [A, B] = st.fighters;
  if (ghost(A) || ghost(B)) return;
  const dx = B.x - A.x;
  const need = 2 * C.HALF_W;
  if (Math.abs(dx) >= need) return;
  if (!(A.y < B.y + hurtH(B) && B.y < A.y + hurtH(A))) return;
  const dir = dx > 0 ? 1 : dx < 0 ? -1 : (A.face > 0 ? 1 : -1);
  const over = need - Math.abs(dx);
  const ha = Math.floor(over / 2);
  const hb = over - ha;
  A.x -= dir * ha;
  B.x += dir * hb;
  // 壁で止まった分は相手を押す
  const W = st.W;
  if (A.x < C.HALF_W) { B.x += C.HALF_W - A.x; A.x = C.HALF_W; }
  if (A.x > W - C.HALF_W) { B.x -= A.x - (W - C.HALF_W); A.x = W - C.HALF_W; }
  if (B.x < C.HALF_W) { A.x += C.HALF_W - B.x; B.x = C.HALF_W; }
  if (B.x > W - C.HALF_W) { A.x -= B.x - (W - C.HALF_W); B.x = W - C.HALF_W; }
}

function boxWorld(f, box, x0 = f.x, y0 = f.y, face = f.face) {
  const [b0, b1, b2, b3] = box;
  const xa = face > 0 ? x0 + b0 : x0 - b1;
  const xb = face > 0 ? x0 + b1 : x0 - b0;
  return [xa, xb, y0 + b2, y0 + b3];
}

function hitsBody(r, d) {
  const h = hurtH(d);
  return r[0] < d.x + C.HALF_W && r[1] > d.x - C.HALF_W && r[2] < d.y + h && r[3] > d.y;
}

function invuln(d, kind) {
  if (d.mode === 'down') return true;
  if (d.mode !== 'act' || !d.act.m.inv) return false;
  const v = d.act.m.inv;
  if (d.act.t < v.f0 || d.act.t >= v.f1) return false;
  return !!v[kind];
}

function collectHits(f, o, list) {
  if (f.mode !== 'act') return;
  const a = f.act;
  const m = a.m;
  if (!m.hits || a.landed) return;
  m.hits.forEach((h, i) => {
    if (a.done[i]) return;
    const active = m.dive ? !!a.diving : a.t >= h.f && a.t < h.f + h.len;
    if (!active) return;
    if (!hitsBody(boxWorld(f, h.box), o)) return;
    list.push({ att: f, def: o, h, i });
  });
}

function guardAct(d) {
  return d.mode === 'act' && d.act.m.guardAct && actPhase(d) === 1 ? d.act.m.guardAct : null;
}

function canGuard(d, srcX, lv) {
  const g = guardAct(d);
  if (g) {
    const s = Math.sign(srcX - d.x);
    if (s !== 0 && s !== d.face) return false;
    return g.all || lv !== 'low';
  }
  if (d.mode !== 'guard' && d.mode !== 'block') return false;
  if (d.air) return false;
  const s = Math.sign(srcX - d.x);
  if (s !== 0 && s !== d.face) return false;
  if (lv === 'low') return d.guardLow;
  if (lv === 'over') return !d.guardLow;
  return true;
}

function push(def, att, srcX, amt, W) {
  const dir = Math.sign(def.x - srcX) || -def.face;
  const want = def.x + dir * amt;
  const lim = Math.max(C.HALF_W, Math.min(W - C.HALF_W, want));
  def.x = lim;
  const rest = Math.abs(want - lim);
  if (rest > 0 && att) { att.x -= dir * rest; clampX(att, W); }
}

// 当たった・ガードされたを決める（近い技と飛び道具で同じ）
function connect(st, att, def, h, srcX, decay = 100, melee = true) {
  if (!h.throw && canGuard(def, srcX, h.lv)) {
    const g = guardAct(def);
    const chip = Math.floor(((h.chip ?? 0) * (g ? g.chip ?? 100 : 100)) / 100);
    if (g) {
      // 技の中のガード：技は止まらない
      def.en = Math.max(0, def.en - chip);
      ev(st, { type: 'guard', side: def.side, x: def.x, y: def.y, srcX });
      push(def, melee ? att : null, srcX, Math.floor(((h.pushBlock ?? C.PUSH_BLOCK) * (g.push ?? 100)) / 100), st.W);
      att.lastRes = att.lastRes === 1 ? 1 : 2;
      return 'guard';
    }
    if (def.en < chip) {
      def.en = 0; def.mode = 'crush'; def.stun = C.CRUSH; def.act = null;
      ev(st, { type: 'crush', side: def.side, x: def.x, y: def.y });
    } else {
      def.en -= chip; def.mode = 'block'; def.stun = h.bs;
      ev(st, { type: 'guard', side: def.side, x: def.x, y: def.y, srcX });
    }
    push(def, melee ? att : null, srcX, h.pushBlock ?? C.PUSH_BLOCK, st.W);
    att.lastRes = att.lastRes === 1 ? 1 : 2;
    return 'guard';
  }
  const pct = Math.max(C.COMBO_MIN, 100 - C.COMBO_DMG * def.combo);
  const base = h.dmg + (h.wall && nearWall(def, st.W) ? h.wall : 0);
  const dmg = Math.max(1, Math.floor((base * pct * decay) / 10000));
  def.hp = Math.max(0, def.hp - dmg);
  def.combo++;
  att.stats.maxCombo = Math.max(att.stats.maxCombo, def.combo);
  att.stats.dmg += dmg;
  att.stats.hits++;
  def.act = null;
  if (h.kd || h.throw || def.air) {
    def.mode = 'down'; def.stun = C.DOWN;
    if (def.air) { def.vy = Math.max(def.vy, 10); def.vx = -def.face * 12; }
  } else {
    def.mode = 'hit';
    def.stun = Math.max(6, h.hs - C.COMBO_HS * (def.combo - 1));
  }
  def.hoverT = 0;
  if (!h.throw) push(def, melee ? att : null, srcX, h.push ?? C.PUSH_HIT, st.W);
  att.lastRes = 1;
  ev(st, { type: h.throw ? 'throw' : 'hit', side: def.side, x: def.x, y: def.y, dmg, combo: def.combo, kd: def.mode === 'down' });
  return 'hit';
}

function resolveHits(st, list) {
  const struck = new Set();
  const strikes = list.filter((e) => !e.h.throw);
  const throws = list.filter((e) => e.h.throw);
  for (const e of strikes) {
    const { att, def, h, i } = e;
    if (invuln(def, 'strike')) continue;
    e.att.act && (e.att.act.done[i] = true);
    const d = def;
    if (d.mode === 'act' && d.act.m.kind === 'counter' && actPhase(d) === 1 && !struck.has(d.side)) {
      const s = Math.sign(att.x - d.x);
      if (s === 0 || s === d.face) {
        // 当て身：受けて返す
        d.act.t = d.act.m.s + d.act.m.a;
        connect(st, d, att, { dmg: d.act.m.counter.dmg, kd: true, hs: 0 }, d.x);
        struck.add(att.side);
        ev(st, { type: 'counter', side: d.side, x: d.x, y: d.y });
        continue;
      }
    }
    if (att.act && att.act.m.dive) att.act.hitAny = true;
    connect(st, att, def, h, att.x);
    struck.add(def.side);
  }
  const live = throws.filter((e) => !struck.has(e.att.side) && !invuln(e.def, 'throw'));
  if (live.length === 2) {
    // 投げ同士ははじかれる
    for (const e of live) { e.att.act.done[e.i] = true; endAct(e.att); }
    const [A, B] = st.fighters;
    push(A, null, B.x, 500, st.W);
    push(B, null, A.x, 500, st.W);
    ev(st, { type: 'tech', side: -1, x: (A.x + B.x) >> 1, y: 0 });
    return;
  }
  for (const e of live) {
    const { att, def, h, i } = e;
    if (def.air || def.mode === 'hit' || def.mode === 'block' || def.mode === 'down') continue;
    att.act.done[i] = true;
    connect(st, att, def, h, att.x);
    if (att.air) { att.vx = 0; }
  }
}

function updateProjs(st) {
  const P = st.projs;
  for (const p of P) {
    p.x += p.vx;
    p.dist += Math.abs(p.vx);
    if (p.def.life) { p.life--; if (p.life <= 0) p.dead = true; }
    else if (p.dist > p.def.range) p.dead = true;
    if (p.x < -1000 || p.x > st.W + 1000) p.dead = true;
  }
  const box = (p) => boxWorld(null, p.def.box, p.x, p.y, p.vx > 0 ? 1 : p.vx < 0 ? -1 : p.face);
  for (let i = 0; i < P.length; i++) {
    for (let j = i + 1; j < P.length; j++) {
      const a = P[i];
      const b = P[j];
      if (a.dead || b.dead || a.owner === b.owner || a.def.noClash || b.def.noClash) continue;
      const ra = box(a);
      const rb = box(b);
      if (ra[0] < rb[1] && ra[1] > rb[0] && ra[2] < rb[3] && ra[3] > rb[2]) {
        a.dead = b.dead = true;
        ev(st, { type: 'clash', side: -1, x: (a.x + b.x) >> 1, y: (a.y + b.y) >> 1 });
      }
    }
  }
  for (const p of P) {
    if (p.dead) continue;
    const d = st.fighters[1 - p.owner];
    const att = st.fighters[p.owner];
    if (invuln(d, 'proj')) continue;
    if (!hitsBody(box(p), d)) continue;
    if (d.mode === 'act' && d.act.m.reflect && actPhase(d) === 1 && p.vx !== 0 && Math.sign(p.x - d.x) === d.face) {
      // 鏡返し：持ち主を替えて向きを返す
      p.owner = d.side; p.vx = -p.vx; p.dist = 0; p.face = -p.face;
      ev(st, { type: 'counter', side: d.side, x: d.x, y: d.y });
      continue;
    }
    const decay = 100 - Math.floor((50 * Math.min(p.dist, p.def.range)) / p.def.range);
    connect(st, att, d, p.def, p.x, decay, false);
    p.dead = true;
  }
  st.projs = P.filter((p) => !p.dead);
}

function endFrame(f) {
  if (f.mode !== 'act') return;
  const a = f.act;
  const m = a.m;
  if (a.landed) {
    a.recLeft--;
    if (a.recLeft <= 0) endAct(f);
    return;
  }
  a.t++;
  if (m.untilLand) {
    if (!f.air && a.t > 2) { a.landed = true; a.recLeft = m.r; }
    return;
  }
  if (a.t >= (a.s ?? m.s) + m.a + m.r) endAct(f);
}

function faceAndRegen(f, o) {
  const free = f.mode === 'idle' || f.mode === 'walk' || f.mode === 'crouch' || f.mode === 'guard' || f.mode === 'land';
  if (free && !f.air) {
    const s = Math.sign(o.x - f.x);
    if (s !== 0) f.face = s;
  }
  if (f.mode !== 'guard' && f.mode !== 'block' && f.en < f.maxEn) f.en = Math.min(f.maxEn, f.en + f.regen);
}

export function stepFight(st) {
  if (st.over) return st;
  st.events = [];
  const [A, B] = st.fighters;
  const ia = think(A, B, st);
  const ib = think(B, A, st);
  apply(A, B, ia, st);
  apply(B, A, ib, st);
  tickFighter(A, B, st);
  tickFighter(B, A, st);
  pushApart(st);
  const list = [];
  collectHits(A, B, list);
  collectHits(B, A, list);
  resolveHits(st, list);
  updateProjs(st);
  endFrame(A);
  endFrame(B);
  faceAndRegen(A, B);
  faceAndRegen(B, A);
  st.t++;
  if (A.hp <= 0 || B.hp <= 0) {
    st.over = true;
    st.reason = 'ko';
    st.winner = A.hp <= 0 && B.hp <= 0 ? -1 : A.hp <= 0 ? 1 : 0;
    ev(st, { type: 'ko', side: st.winner });
  } else if (st.t >= C.FIGHT_TICKS) {
    st.over = true;
    st.reason = 'time';
    const ra = A.hp * B.maxHp;
    const rb = B.hp * A.maxHp;
    st.winner = ra > rb ? 0 : rb > ra ? 1 : -1;
    ev(st, { type: 'time', side: st.winner });
  }
  return st;
}

export function runFight(a, b, opt = {}) {
  const st = createFight(a, b, opt);
  while (!st.over) stepFight(st);
  return {
    winner: st.winner,
    reason: st.reason,
    ticks: st.t,
    hp: st.fighters.map((f) => f.hp),
    hpPct: st.fighters.map((f) => Math.round((100 * f.hp) / f.maxHp)),
    stats: st.fighters.map((f) => ({ ...f.stats })),
  };
}
