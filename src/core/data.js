// 戦いの決まりの数（単位：1体分 = 1000、時間は刻み = 1/60 秒、気力は 1玉 = 3600）
// 数はボットで測って直す。docs/plan.md と docs/decisions.md を正にする。

export const C = {
  TPS: 60,
  FIGHT_TICKS: 3600,
  BODY: 1000,
  HALF_W: 350,
  STAND_H: 1000,
  CROUCH_H: 600,
  AIR_H: 800,
  ORB: 3600,
  NEAR: 500,          // すき間がこれ以下なら「近い」（どの打撃も届く）
  MID: 3000,          // これ以下なら「中」、それより上は「遠い」
  WALL_ZONE: 1000,    // 壁から 1体分
  START_GAP: 2200,
  PROJ_NEAR: 2000,    // 飛んでくる物が「近い」
  JUMP_VY: 85,
  GRAVITY: 5,
  JUMP_VX: 30,
  JUMP_BACK_VX: 26,
  PREJUMP: 3,
  LAND: 4,
  DOWN: 50,
  CRUSH: 60,
  PUSH_HIT: 250,
  PUSH_BLOCK: 300,
  HOVER_TICKS: 60,
  HOVER_Y: 700,
  COMBO_HS: 3,        // つなぐたびにのけぞりが短くなる刻み
  COMBO_DMG: 15,      // つなぐたびに下がるダメージ（%）
  COMBO_MIN: 40,
  MANA_LIMIT: 100,
};

// 盤の大きさ → 魔力・1刻みに読む紋の数
export const BOARDS = {
  5: { cost: 15, reads: 3 },
  7: { cost: 30, reads: 2 },
  9: { cost: 45, reads: 1 },
};

const orb = (n) => Math.round(n * C.ORB);

// 技の箱：[前の端から, 前の端まで, 足元から, 足元まで]（向きに合わせて前へ）
// 技の段：s 出だし、a 本体、r 戻り（刻み）。cancel = 戻りを切れる
// lv：mid 中段 / low 下段 / over 上から
const strike = (o) => ({
  kind: 'strike', name: '打撃', cost: 1, atk: true, cancel: true, where: 'ground',
  hits: [{ f: o.s, len: 3, box: [150, o.reach, 350, 850], dmg: o.dmg, chip: orb(0.5), hs: 17, bs: 11, lv: 'mid' }],
  s: o.s, a: 3, r: o.r,
});

const airStrike = (o = {}) => ({
  kind: 'strike', name: '空中の打撃', cost: 1, atk: true, cancel: false, where: 'air', air: true,
  hits: [{ f: 4, len: 10, box: [0, o.reach ?? 800, -300, 400], dmg: o.dmg ?? 7, chip: orb(0.5), hs: 16, bs: 10, lv: 'over' }],
  s: 4, a: 10, r: 6, landCancel: true,
});

export const FAMILIARS = {
  fox: {
    id: 'fox', name: '灯り狐', mana: 30, hp: 100, orbs: 8, regen: 40, color: '#f2a03d', glow: '#ffd27a',
    walk: 26, back: 20, style: '中・遠。入門',
    strike: strike({ s: 5, r: 10, reach: 950, dmg: 6 }),
    air: airStrike(),
    sp: [
      { id: 'kitsunebi', kind: 'proj', name: '狐火', short: '飛び道具', cost: 2, atk: true, where: 'ground',
        s: 12, a: 2, r: 24,
        proj: { f: 12, x: 450, box: [-200, 200, 300, 700], vx: 45, range: 6500, dmg: 9, chip: orb(1), hs: 18, bs: 12, lv: 'mid' } },
      { id: 'obibarai', kind: 'strike', name: '尾払い', short: '足元を払う。戻りを切れる', cost: 2, atk: true, cancel: true, where: 'ground', crouch: true,
        s: 7, a: 4, r: 14,
        hits: [{ f: 7, len: 4, box: [150, 1300, 0, 300], dmg: 9, chip: orb(0.5), hs: 18, bs: 12, lv: 'low' }] },
      { id: 'chugaeri', kind: 'move', name: '宙返り', short: '後ろへ跳ぶ', cost: 2, atk: false, where: 'ground', flip: true,
        s: 0, a: 0, r: 6, untilLand: true, launch: { vx: -45, vy: 70 } },
    ],
  },
  cat: {
    id: 'cat', name: '影猫', mana: 45, hp: 90, orbs: 10, regen: 36, color: '#9a7cf0', glow: '#d6c8ff',
    walk: 34, back: 24, style: '近い・速い',
    strike: strike({ s: 4, r: 9, reach: 950, dmg: 6 }),
    air: airStrike({ dmg: 6 }),
    sp: [
      { id: 'hikkaki', kind: 'strike', name: 'ひっかき', short: '速い3段。戻りを切れる', cost: 2, atk: true, cancel: true, where: 'ground',
        s: 4, a: 12, r: 10,
        hits: [0, 5, 10].map((d) => ({ f: 4 + d, len: 2, box: [150, 950, 300, 900], dmg: 5, chip: orb(0.5), hs: 15, bs: 9, lv: 'mid' })) },
      { id: 'tobitsuki', kind: 'throw', name: '飛びつき', short: '跳んでつかむ投げ', cost: 3, atk: true, where: 'ground', flip: true,
        s: 6, a: 16, r: 12, untilLand: true, launch: { vx: 45, vy: 55 },
        hits: [{ f: 6, len: 16, box: [100, 750, -300, 500], dmg: 18, throw: true, kd: true }] },
      { id: 'surinuke', kind: 'move', name: 'すり抜け', short: '相手の後ろへ回る。打撃・投げ・飛び道具を抜ける', cost: 1, atk: false, where: 'ground', flip: true,
        s: 3, a: 16, r: 10, dash: { f0: 3, f1: 19, vx: 90 }, ghost: [3, 19], inv: { f0: 3, f1: 19, strike: true, throw: true, proj: true } },
    ],
  },
  golem: {
    id: 'golem', name: '石の番人', mana: 55, hp: 140, orbs: 7, regen: 42, color: '#9aa6b8', glow: '#ffb36b',
    walk: 22, back: 16, style: '近い・重い',
    strike: { ...strike({ s: 6, r: 13, reach: 1000, dmg: 9 }) },
    air: airStrike({ dmg: 9 }),
    sp: [
      { id: 'tsukami', kind: 'throw', name: 'つかみ投げ', short: 'ダメージ大の投げ', cost: 2, atk: true, where: 'ground',
        s: 8, a: 3, r: 20,
        hits: [{ f: 8, len: 3, box: [150, 1000, 0, 1000], dmg: 21, throw: true, kd: true }] },
      { id: 'jinarashi', kind: 'proj', name: '地ならし', short: '地を這う下段の波', cost: 3, atk: true, where: 'ground',
        s: 18, a: 3, r: 16,
        proj: { f: 18, x: 450, box: [-250, 250, 0, 300], vx: 45, range: 6000, dmg: 12, chip: orb(1.5), hs: 20, bs: 14, lv: 'low' } },
      { id: 'kamae', kind: 'counter', name: '構え', short: '打撃を受けて返す', cost: 2, atk: true, where: 'ground',
        s: 3, a: 30, r: 16, counter: { dmg: 16 } },
    ],
  },
  sylph: {
    id: 'sylph', name: '風の精', mana: 40, hp: 95, orbs: 10, regen: 36, color: '#5fd6c4', glow: '#c8fff4',
    walk: 26, back: 22, style: '空中', jumpVy: 92, gravity: 4,
    strike: strike({ s: 5, r: 10, reach: 950, dmg: 6 }),
    air: airStrike({ dmg: 7, reach: 850 }),
    sp: [
      { id: 'uku', kind: 'hover', name: '浮く', short: '空中に止まる', cost: 2, atk: false, where: 'both' },
      { id: 'kyukouka', kind: 'dive', name: '急降下', short: '斜め下へ。上から', cost: 2, atk: true, where: 'both', flip: true,
        s: 4, a: 999, r: 14, untilLand: true, dive: { vx: 60, vy: -60, hop: 10, hopVy: 60 },
        hits: [{ f: 4, len: 999, box: [0, 650, -200, 300], dmg: 12, chip: orb(1), hs: 18, bs: 12, lv: 'over' }] },
      { id: 'tsumuji', kind: 'proj', name: 'つむじ風', short: '押し返す飛び道具', cost: 3, atk: true, where: 'both',
        s: 14, a: 2, r: 16,
        proj: { f: 14, x: 400, box: [-250, 250, 200, 900], vx: 35, range: 5000, dmg: 5, chip: orb(1), hs: 20, bs: 14, lv: 'mid', push: 1800, pushBlock: 1200 } },
    ],
  },
};

export const FAMILIAR_ORDER = ['fox', 'cat', 'golem', 'sylph'];

// 紋の種類。cat：judge 判断 / act 行動 / flow 流れ / start
// vals：選べる値（判断の紋は値の意味を書く）
export const CHIPS = {
  start: { cat: 'start', name: 'スタート' },
  dist: { cat: 'judge', name: '距離', vals: ['近い', '中', '遠い'] },
  omove: { cat: 'judge', name: '相手の動き', vals: ['出だし', '本体', '戻り', '攻撃していない'] },
  oheight: { cat: 'judge', name: '相手の高さ', vals: ['空中', 'しゃがみ'] },
  proj: { cat: 'judge', name: '飛んでくる物', vals: ['近い', '遠い'] },
  result: { cat: 'judge', name: '当たったか', vals: ['当たった', 'ガードされた'] },
  myen: { cat: 'judge', name: '自分の気力', num: [1, 12], unit: '玉以上' },
  count: { cat: 'judge', name: '数える', num: [2, 9], unit: '回目' },
  wall: { cat: 'judge', name: '壁際', vals: ['自分', '相手'] },
  oen: { cat: 'judge', name: '相手の気力', num: [0, 11], unit: '玉以下' },
  hp: { cat: 'judge', name: '体力', vals: ['勝っている', '1割以下', '2割以下', '3割以下', '4割以下', '5割以下', '6割以下', '7割以下', '8割以下', '9割以下'] },
  time: { cat: 'judge', name: '残り時間', num: [5, 55], step: 5, unit: '秒以下' },
  walk: { cat: 'act', name: '歩く', vals: ['前', '後ろ'] },
  strike: { cat: 'act', name: '打撃' },
  guard: { cat: 'act', name: 'ガード', vals: ['立って', 'しゃがんで'] },
  jump: { cat: 'act', name: '跳ぶ', vals: ['上', '前', '後ろ'] },
  crouch: { cat: 'act', name: 'しゃがむ' },
  sp: { cat: 'act', name: '特殊技', vals: ['1', '2', '3'] },
  cut: { cat: 'act', name: '切る', vals: ['すぐ', '本体の後'] },
  wait: { cat: 'act', name: '待つ', num: [1, 60], unit: '刻み' },
  flip: { cat: 'flow', name: '反転' },
  warp: { cat: 'flow', name: 'ワープ' },
};

export const JUDGES = Object.keys(CHIPS).filter((k) => CHIPS[k].cat === 'judge');

export function manaOf(famId, size) {
  return FAMILIARS[famId].mana + BOARDS[size].cost;
}

// 余った魔力 10 ごとに気力の玉が1つ（最大4）。アンリミテッドは4
export function bonusOrbs(famId, size, rule = 'normal', limit = C.MANA_LIMIT) {
  if (rule === 'unlimited') return 4;
  const left = limit - manaOf(famId, size);
  if (left < 0) return 0;
  return Math.min(4, Math.floor(left / 10));
}
