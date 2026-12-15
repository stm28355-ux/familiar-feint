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
  NEAR: 500,          // すき間がこれ以下なら「近」（どの打撃も届く）
  MID: 1300,          // これ以下なら「中」（槍突き・火の息などの中の間合いの技が届く）、それより上は「遠」
  WALL_ZONE: 1000,    // 壁から 1体分
  START_GAP: 2200,
  PROJ_NEAR: 1400,    // 飛んでくる物が「近い」（前へ跳べば越えられる長さ）
  JUMP_VY: 95,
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
        proj: { f: 12, x: 450, box: [-200, 200, 300, 700], vx: 45, range: 6500, dmg: 8, chip: orb(1), hs: 18, bs: 12, lv: 'mid' } },
      { id: 'obibarai', kind: 'strike', name: '尾払い', short: '足元を払う。戻りを切れる', cost: 2, atk: true, cancel: true, where: 'ground', crouch: true,
        s: 7, a: 4, r: 14,
        hits: [{ f: 7, len: 4, box: [150, 1300, 0, 300], dmg: 9, chip: orb(0.5), hs: 18, bs: 12, lv: 'low' }] },
      { id: 'chugaeri', kind: 'move', name: '宙返り', short: '後ろへ跳ぶ', cost: 2, atk: false, where: 'ground', flip: true,
        s: 0, a: 0, r: 6, untilLand: true, launch: { vx: -45, vy: 70 } },
    ],
  },
  cat: {
    id: 'cat', name: '影猫', mana: 45, hp: 90, orbs: 10, regen: 36, color: '#9a7cf0', glow: '#d6c8ff',
    walk: 34, back: 24, style: '近・速い',
    strike: strike({ s: 4, r: 9, reach: 950, dmg: 6 }),
    air: airStrike({ dmg: 6 }),
    sp: [
      { id: 'hikkaki', kind: 'strike', name: 'ひっかき', short: '速い3段。戻りを切れる', cost: 2, atk: true, cancel: true, where: 'ground',
        s: 4, a: 12, r: 10,
        hits: [0, 5, 10].map((d) => ({ f: 4 + d, len: 2, box: [150, 950, 300, 900], dmg: 6, chip: orb(0.5), hs: 15, bs: 9, lv: 'mid' })) },
      { id: 'tobitsuki', kind: 'throw', name: '飛びつき', short: '跳んでつかむ投げ', cost: 3, atk: true, where: 'ground', flip: true,
        s: 6, a: 16, r: 12, untilLand: true, launch: { vx: 45, vy: 55 },
        hits: [{ f: 6, len: 16, box: [100, 750, -300, 500], dmg: 18, throw: true, kd: true }] },
      { id: 'surinuke', kind: 'move', name: 'すり抜け', short: '相手の後ろへ回る。打撃・投げ・飛び道具を抜ける', cost: 1, atk: false, where: 'ground', flip: true,
        s: 3, a: 16, r: 10, dash: { f0: 3, f1: 19, vx: 90 }, ghost: [3, 19], inv: { f0: 3, f1: 19, strike: true, throw: true, proj: true } },
    ],
  },
  golem: {
    id: 'golem', name: '石の番人', mana: 55, hp: 132, orbs: 7, regen: 42, color: '#9aa6b8', glow: '#ffb36b',
    walk: 22, back: 16, style: '近・重い',
    strike: { ...strike({ s: 6, r: 13, reach: 1000, dmg: 9 }) },
    air: airStrike({ dmg: 9 }),
    sp: [
      { id: 'tsukami', kind: 'throw', name: 'つかみ投げ', short: 'ダメージ大の投げ', cost: 2, atk: true, where: 'ground',
        s: 8, a: 3, r: 20,
        hits: [{ f: 8, len: 3, box: [150, 1000, 0, 1000], dmg: 18, throw: true, kd: true }] },
      { id: 'jinarashi', kind: 'proj', name: '地ならし', short: '地を這う下段の波', cost: 3, atk: true, where: 'ground',
        s: 18, a: 3, r: 16,
        proj: { f: 18, x: 450, box: [-250, 250, 0, 300], vx: 45, range: 6000, dmg: 12, chip: orb(1.5), hs: 20, bs: 14, lv: 'low' } },
      { id: 'kamae', kind: 'counter', name: '構え', short: '打撃を受けて返す', cost: 2, atk: true, where: 'ground',
        s: 3, a: 30, r: 16, counter: { dmg: 16 } },
    ],
  },
  sylph: {
    id: 'sylph', name: '風の精', mana: 40, hp: 90, orbs: 10, regen: 36, color: '#5fd6c4', glow: '#c8fff4',
    walk: 26, back: 22, style: '空中', jumpVy: 100, gravity: 4,
    strike: strike({ s: 5, r: 10, reach: 950, dmg: 6 }),
    air: airStrike({ dmg: 7, reach: 850 }),
    sp: [
      { id: 'uku', kind: 'hover', name: '浮く', short: '空中に止まる', cost: 2, atk: false, where: 'both' },
      { id: 'kyukouka', kind: 'dive', name: '急降下', short: '斜め下へ。上から', cost: 2, atk: true, where: 'both', flip: true,
        s: 4, a: 999, r: 14, untilLand: true, dive: { vx: 60, vy: -60, hop: 10, hopVy: 60 },
        hits: [{ f: 4, len: 999, box: [0, 700, -200, 300], dmg: 12, chip: orb(1), hs: 18, bs: 12, lv: 'over' }] },
      { id: 'tsumuji', kind: 'proj', name: 'つむじ風', short: '押し返す飛び道具', cost: 3, atk: true, where: 'both',
        s: 14, a: 2, r: 16,
        proj: { f: 14, x: 400, box: [-250, 250, 200, 900], vx: 35, range: 5000, dmg: 5, chip: orb(1), hs: 20, bs: 14, lv: 'mid', push: 1800, pushBlock: 1200 } },
    ],
  },
  knight: {
    id: 'knight', name: 'からくり騎士', mana: 50, hp: 125, orbs: 8, regen: 40, color: '#c9a86a', glow: '#ffe3a3',
    walk: 22, back: 18, style: '中・長い間合い',
    strike: strike({ s: 6, r: 12, reach: 1100, dmg: 7 }),
    air: airStrike({ dmg: 7, reach: 900 }),
    sp: [
      { id: 'yaritsuki', kind: 'strike', name: '槍突き', short: '長い突き。削りが大きい。戻りを切れない', cost: 2, atk: true, cancel: false, where: 'ground',
        s: 9, a: 4, r: 20,
        hits: [{ f: 9, len: 4, box: [150, 1750, 350, 850], dmg: 12, chip: orb(1.5), hs: 20, bs: 14, lv: 'mid' }] },
      { id: 'tatesusumi', kind: 'move', name: '盾進み', short: 'ガードしたまま前へ（下段は受けない）', cost: 1, atk: false, where: 'ground',
        s: 3, a: 30, r: 8, guardAct: { vx: 16, chip: 100 } },
      { id: 'haraiage', kind: 'strike', name: '払い上げ', short: '上へ払う。跳んだ相手を落とす', cost: 2, atk: true, cancel: false, where: 'ground',
        s: 6, a: 5, r: 18,
        hits: [{ f: 6, len: 5, box: [0, 900, 500, 1800], dmg: 10, chip: orb(0.5), hs: 18, bs: 12, lv: 'mid' }] },
    ],
  },
  thunder: {
    id: 'thunder', name: '雷鳥', mana: 50, hp: 75, orbs: 11, regen: 36, color: '#ffd84a', glow: '#fff3a8',
    walk: 26, back: 24, style: '遠', jumpVy: 90,
    strike: strike({ s: 5, r: 11, reach: 900, dmg: 5 }),
    air: airStrike({ dmg: 6 }),
    sp: [
      { id: 'raiya', kind: 'proj', name: '雷の矢', short: '速い飛び道具', cost: 2, atk: true, where: 'ground',
        s: 12, a: 2, r: 22,
        proj: { f: 12, x: 450, box: [-200, 200, 450, 750], vx: 70, range: 5500, dmg: 6, chip: orb(0.7), hs: 16, bs: 10, lv: 'mid' } },
      { id: 'rakurai', kind: 'proj', name: '落雷', short: '相手の頭上に落ちる。出だしが長い。立ってガード', cost: 3, atk: true, where: 'ground',
        s: 28, a: 2, r: 16,
        proj: { f: 28, at: 'opp', x: 0, box: [-320, 320, 0, 1900], vx: 0, life: 8, range: 1, dmg: 12, chip: orb(1.5), hs: 22, bs: 14, lv: 'over', noClash: true } },
      { id: 'habataki', kind: 'move', name: '羽ばたき', short: '大きく後ろへ下がる', cost: 1, atk: false, where: 'ground',
        s: 0, a: 0, r: 6, untilLand: true, launch: { vx: -62, vy: 48 } },
    ],
  },
  mirror: {
    id: 'mirror', name: '鏡の妖精', mana: 45, hp: 100, orbs: 8, regen: 40, color: '#8fd3ff', glow: '#e3f6ff',
    walk: 26, back: 22, style: '返し',
    strike: strike({ s: 5, r: 10, reach: 950, dmg: 7 }),
    air: airStrike({ dmg: 6 }),
    sp: [
      { id: 'kagamigaeshi', kind: 'move', name: '鏡返し', short: '飛び道具を相手へ返す', cost: 2, atk: false, where: 'ground',
        s: 2, a: 34, r: 10, reflect: true },
      { id: 'atemi', kind: 'counter', name: '当て身', short: '打撃を受けて返す', cost: 2, atk: true, where: 'ground',
        s: 3, a: 28, r: 12, counter: { dmg: 19 } },
      { id: 'matataki', kind: 'move', name: 'またたき', short: '短く消えて前へ。打撃・投げ・飛び道具を抜ける', cost: 1, atk: false, where: 'ground',
        s: 3, a: 9, r: 8, dash: { f0: 3, f1: 12, vx: 110 }, ghost: [3, 12], inv: { f0: 3, f1: 12, strike: true, throw: true, proj: true } },
    ],
  },
  tree: {
    id: 'tree', name: '古木の精', mana: 50, hp: 130, orbs: 8, regen: 40, color: '#7fb35a', glow: '#d8f5a8',
    walk: 20, back: 16, style: '置く・守り',
    strike: strike({ s: 6, r: 12, reach: 1000, dmg: 7 }),
    air: airStrike({ dmg: 7 }),
    sp: [
      { id: 'tanemaki', kind: 'proj', name: '種まき', short: '前に置く罠。踏むと弾ける（下段）', cost: 2, atk: true, where: 'ground',
        s: 10, a: 2, r: 14,
        proj: { f: 10, x: 1300, box: [-260, 260, 0, 250], vx: 0, life: 480, range: 1, dmg: 14, chip: orb(0.5), hs: 22, bs: 12, lv: 'low', noClash: true } },
      { id: 'nebari', kind: 'move', name: '根張り', short: '上下とも受けるガード。削られにくい。動けない', cost: 1, atk: false, where: 'ground',
        s: 4, a: 40, r: 10, guardAct: { all: true, chip: 25, push: 30 } },
      { id: 'tsurumuchi', kind: 'throw', name: 'つる鞭', short: '中くらいの距離の投げ', cost: 3, atk: true, where: 'ground',
        s: 10, a: 4, r: 22,
        hits: [{ f: 10, len: 4, box: [150, 1600, 0, 1000], dmg: 15, throw: true, kd: true }] },
    ],
  },
  boar: {
    id: 'boar', name: '大角の猪', mana: 50, hp: 130, orbs: 8, regen: 40, color: '#b0704a', glow: '#ffc59a',
    walk: 28, back: 18, style: '押し込み',
    strike: strike({ s: 5, r: 12, reach: 1000, dmg: 7 }),
    air: airStrike({ dmg: 8 }),
    sp: [
      { id: 'tosshin', kind: 'strike', name: '突進', short: '前へ突っ込む。壁に押しつけると追加', cost: 2, atk: true, cancel: false, where: 'ground',
        s: 8, a: 14, r: 16, dash: { f0: 8, f1: 22, vx: 75 },
        hits: [{ f: 8, len: 14, box: [100, 700, 200, 900], dmg: 11, wall: 6, chip: orb(1), hs: 20, bs: 14, lv: 'mid', push: 500 }] },
      { id: 'fumitsuke', kind: 'strike', name: '踏みつけ', short: '跳んで踏む。上から。削りが大きい', cost: 3, atk: true, where: 'ground',
        s: 0, a: 0, r: 10, untilLand: true, launch: { vx: 38, vy: 72 },
        hits: [{ f: 12, len: 999, box: [-100, 600, -300, 300], dmg: 11, chip: orb(1.5), hs: 20, bs: 14, lv: 'over' }] },
      { id: 'sukuinage', kind: 'throw', name: 'すくい投げ', short: '角ですくう投げ', cost: 2, atk: true, where: 'ground',
        s: 7, a: 3, r: 20,
        hits: [{ f: 7, len: 3, box: [150, 950, 0, 1000], dmg: 18, throw: true, kd: true }] },
    ],
  },
  dragon: {
    id: 'dragon', name: '竜の子', mana: 55, hp: 120, orbs: 10, regen: 36, color: '#e0584a', glow: '#ffb08a',
    walk: 27, back: 20, style: '何でも・高い',
    strike: strike({ s: 5, r: 11, reach: 1000, dmg: 7 }),
    air: airStrike({ dmg: 7 }),
    sp: [
      { id: 'hinoiki', kind: 'strike', name: '火の息', short: '近〜中の広い炎（4段）', cost: 3, atk: true, cancel: false, where: 'ground',
        s: 8, a: 16, r: 16,
        hits: [0, 5, 10, 15].map((d) => ({ f: 8 + d, len: 2, box: [150, 1700, 200, 900], dmg: 6, chip: orb(0.7), hs: 16, bs: 10, lv: 'mid' })) },
      { id: 'tsubasauchi', kind: 'strike', name: '翼打ち', short: '上を打つ。戻りを切れる', cost: 2, atk: true, cancel: true, where: 'ground',
        s: 5, a: 5, r: 14,
        hits: [{ f: 5, len: 5, box: [0, 850, 450, 1700], dmg: 8, chip: orb(0.5), hs: 18, bs: 12, lv: 'mid' }] },
      { id: 'onagenage', kind: 'throw', name: '尾の投げ', short: 'しっぽで巻いて投げる', cost: 2, atk: true, where: 'ground',
        s: 7, a: 3, r: 20,
        hits: [{ f: 7, len: 3, box: [150, 950, 0, 1000], dmg: 19, throw: true, kd: true }] },
    ],
  },
  // 稽古人形（物語の稽古の相手。持てない）
  doll: {
    id: 'doll', name: '稽古人形', mana: 30, hp: 70, orbs: 8, regen: 44, color: '#c8a27a', glow: '#ffe0b0',
    walk: 22, back: 18, style: '稽古', npc: true,
    strike: strike({ s: 4, r: 16, reach: 950, dmg: 6 }),
    air: airStrike({ dmg: 6 }),
    sp: [
      { id: 'kidama', kind: 'proj', name: '木の玉', short: 'ゆっくり飛ぶ玉', cost: 2, atk: true, where: 'ground',
        s: 14, a: 2, r: 22,
        proj: { f: 14, x: 450, box: [-200, 200, 300, 700], vx: 35, range: 6500, dmg: 8, chip: orb(1), hs: 18, bs: 12, lv: 'mid' } },
      { id: 'dollkamae', kind: 'counter', name: '受けの構え', short: '打撃を受けて返す', cost: 2, atk: true, where: 'ground',
        s: 3, a: 24, r: 18, counter: { dmg: 14 } },
      { id: 'ashibarai', kind: 'strike', name: '足払い', short: '足元を払う', cost: 2, atk: true, cancel: false, where: 'ground', crouch: true,
        s: 8, a: 4, r: 16,
        hits: [{ f: 8, len: 4, box: [150, 1100, 0, 300], dmg: 8, chip: orb(0.5), hs: 18, bs: 12, lv: 'low' }] },
    ],
  },
};

export const FAMILIAR_ORDER = ['fox', 'cat', 'golem', 'sylph', 'knight', 'thunder', 'mirror', 'tree', 'boar', 'dragon'];

// 紋の種類。cat：judge 判断 / act 行動 / flow 流れ / start
// vals：選べる値（判断の紋は値の意味を書く）
export const CHIPS = {
  start: { cat: 'start', name: 'スタート' },
  dist: { cat: 'judge', name: '距離', vals: ['近', '中', '遠'] },
  omove: { cat: 'judge', name: '相手の動き', vals: ['出だし', '本体', '戻り', '攻撃していない'] },
  oheight: { cat: 'judge', name: '相手の高さ', vals: ['空中', 'しゃがみ'] },
  proj: { cat: 'judge', name: '飛んでくる物', vals: ['近', '遠'] },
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
