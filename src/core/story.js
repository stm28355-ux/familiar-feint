// 物語（C12・C13）：稽古6 → メイン6（間にサイド8）。画面なしで使える表と、進み具合から開く物を出す関数
import { parseGrid } from './program.js';
import { BOTS } from './bots.js';
import { STRONG } from './strong.js';
import { decodeProgram } from './program.js';

// 召喚術師（顔はコードで描く。hair 髪の色・style 髪形・skin 肌・eye 目・acc 飾り）
export const PEOPLE = {
  haruma: { name: '老術師ハルマ', role: '師匠', hair: '#e8e4dc', style: 2, skin: '#e9b98f', eye: '#3a2a1a', acc: 'beard', robe: '#5a4a8a' },
  rio: { name: 'リオ', role: '見習い仲間', hair: '#e0703a', style: 0, skin: '#f2c49b', eye: '#2a1a10', acc: '', robe: '#3a6a9a' },
  mina: { name: '鍛冶のミナ', role: 'からくり使い', hair: '#3a2a22', style: 1, skin: '#e0a87c', eye: '#5a3a1a', acc: 'goggles', robe: '#8a5a2a' },
  noa: { name: '森番ノア', role: '古木の友', hair: '#5a8a3a', style: 3, skin: '#d89a70', eye: '#1a3a1a', acc: 'leaf', robe: '#3a5a2a' },
  seira: { name: '雷の塔のセイラ', role: '空の術師', hair: '#f2d24a', style: 1, skin: '#f4caa4', eye: '#2a3a8a', acc: 'circlet', robe: '#2a2a6a' },
  luka: { name: '鏡術師ルカ', role: '双子の兄', hair: '#a8d8f2', style: 0, skin: '#f0d0b8', eye: '#3a5a8a', acc: 'mono', robe: '#4a6a8a' },
  vald: { name: '学院長ヴァルド', role: '竜を連れた長', hair: '#4a1a1a', style: 2, skin: '#d8a078', eye: '#c83a2a', acc: 'horns', robe: '#6a1a2a' },
  kuro: { name: '路地のクロ', role: '影猫の飼い主', hair: '#2a2236', style: 3, skin: '#e8b890', eye: '#d8b83a', acc: 'hood', robe: '#2a2240' },
  gan: { name: '石工のガン', role: '番人を彫った人', hair: '#7a7a7a', style: 2, skin: '#c88a60', eye: '#2a2a2a', acc: 'band', robe: '#5a5a62' },
  fuu: { name: '丘のフウ', role: '風読み', hair: '#8af2dc', style: 1, skin: '#f4d0b0', eye: '#2a6a5a', acc: '', robe: '#2a7a6a' },
  tobi: { name: '空見のトビ', role: '鳥使い', hair: '#c88a2a', style: 0, skin: '#e8b48a', eye: '#3a2a0a', acc: 'feather', robe: '#7a6a2a' },
  rika: { name: '鏡術師リカ', role: '双子の妹', hair: '#a8d8f2', style: 1, skin: '#f0d0b8', eye: '#3a5a8a', acc: 'mono', robe: '#6a4a8a' },
  yomogi: { name: '薬草のヨモギ', role: '森の薬師', hair: '#3a6a3a', style: 1, skin: '#e8b890', eye: '#2a3a1a', acc: 'leaf', robe: '#4a6a3a' },
  dai: { name: '猟師のダイ', role: '猪と駆ける人', hair: '#5a3a22', style: 3, skin: '#c8885a', eye: '#2a1a0a', acc: 'band', robe: '#6a4a2a' },
  kanna: { name: '歯車のカンナ', role: 'ミナの師', hair: '#b8b8c8', style: 2, skin: '#e0b090', eye: '#3a3a5a', acc: 'goggles', robe: '#7a6a4a' },
};

// 紋の開き方（C8・C9）。キーは試合の id（勝ったら開く。'start' は最初から）
export const UNLOCKS = {
  start: ['start', 'dist', 'walk', 'strike'],
  t1: ['omove', 'guard'],
  t2: ['oheight', 'proj', 'jump', 'crouch'],
  t3: ['result', 'sp'],
  t4: ['myen', 'count', 'cut', 'wait'],
  m1: ['wall'],
  m2: ['oen', 'flip'],
  m3: ['hp', 'time'],
  m4: ['warp'],
};

const G = (rows, name) => parseGrid(rows, name);
const bot = (id) => BOTS.find((b) => b.id === id).board;

// 試合。kind：t 稽古・m メイン・s サイド。opp：相手（使い魔・術式）
// mana：渡せる魔力の上限（%）、star3：★3つ目の魔力（n 以下で勝つ）、gives：もらえる使い魔
// open：この試合が出る条件（済んだ試合の id）。answer：お手本（その時開いている紋だけ）
export const MATCHES = [
  // ── 稽古 ──
  {
    id: 't1', kind: 't', title: '稽古1 歩いて打つ', who: 'haruma', mana: 50, star3: 45, open: [],
    teach: ['dist', 'walk', 'strike'],
    opp: { fam: 'doll', hp: 50, board: G(['S>  .'], '立つだけ') },
    answer: { fam: 'fox', board: G(['S>  D:0>v  s>', '.   w:0>   .'], '歩いて打つ') },
    talk: ['術式は、スタートから矢印をたどって読まれる。', '「距離」で近か見て、近なら打撃、そうでなければ（中・遠）歩く。まずはそれだけでよい。'],
    after: ['よし。使い魔は書いたとおりにしか動かん。それが術式じゃ。'],
  },
  {
    id: 't2', kind: 't', title: '稽古2 出だしを見て守る', who: 'haruma', mana: 50, star3: 45, open: ['t1'],
    teach: ['omove', 'guard'],
    opp: { fam: 'doll', hp: 90, board: G(['S>  D:0>v  s>', '.   w:0>   .'], '打ってくる') },
    answer: { fam: 'fox', board: G(['S>  M:2>v  s>', '.   D:0>v  g:0>', '.   w:0>   .'], '守ってから打つ') },
    talk: ['今度の人形は、打撃が速い。打ち合うと負けるぞ。', '攻撃は出だし・本体・戻りの3段じゃ。「相手の動き」が戻りなら打て。それ以外で近ならガード、そうでなければ（中・遠）歩け。', 'ガードすると気力が少し減る。気力が足りないと「崩れ」て1秒動けん。打てる時は打つのじゃ。'],
    after: ['守ってから打つ。それだけで打ち合いに勝てる。'],
  },
  {
    id: 't3', kind: 't', title: '稽古3 跳んでかわす', who: 'haruma', mana: 50, star3: 45, open: ['t2'],
    teach: ['oheight', 'proj', 'jump', 'crouch'],
    opp: { fam: 'doll', hp: 50, board: G(['S>  D:0>v  M:2>v  s>', '.   x:1>   g:0>   .'], '玉を撃つ') },
    answer: { fam: 'fox', board: G(['S>  P:0>v  j:1>', '.   D:0>v  s>', '.   w:0>   .'], '跳んで近づく') },
    talk: ['離れて木の玉を撃つ人形じゃ。歩いて近づくと当たり続ける。', '「飛んでくる物」が近ければ前へ跳ぶ。跳び越えて近づけ。', '近づくと人形はガードを固める。打ち続ければ気力が切れて崩れるぞ。'],
    after: ['飛び道具は跳ぶかガード。覚えておけ。'],
  },
  {
    id: 't4', kind: 't', title: '稽古4 ガードを崩す', who: 'haruma', mana: 50, star3: 45, open: ['t3'],
    teach: ['result', 'sp'],
    opp: { fam: 'doll', hp: 70, board: G(['S>  M:2>v  s>', '.   g:0>   .'], '守って返す') },
    answer: { fam: 'fox', board: G(['S>  D:0>v  x:2>', '.   w:0>   .'], '足元を払う') },
    talk: ['立ってガードし、こちらの戻りに打ち返してくる人形じゃ。打撃は止められる。', '特殊技の紋は使い魔ごとに中身が違う。灯り狐の尾払いは下段、立ったガードでは止まらん。'],
    after: ['技にはそれぞれ高さがある。技の一覧の印を見るとよい。'],
  },
  {
    id: 't5', kind: 't', title: '稽古5 振りで釣る', who: 'haruma', mana: 50, star3: 45, open: ['t4'],
    teach: ['myen', 'count', 'cut', 'wait'],
    opp: { fam: 'doll', hp: 55, board: G(['S>  M:0>v  x:2>', '.   w:0>   .'], '受けて返す') },
    answer: { fam: 'fox', board: G(['S>  M:0>v  g:0>  .', '.   D:0>v  s>    k:0v', '.   w:0v   x:2v  z:24<', '.   .      z:15>  .'], '振ってから払う') },
    talk: ['この人形は、出だしを見ると「受けの構え」で返してくる。', '打撃をすぐ「切る」と、出す振りになる。構えの本体が終わるまで「待つ」で待ってから払え。払った後も少し待つと、起きた人形がまた振りに乗る。', '人形の構えは、出だし3・本体24・戻り18刻みじゃ。本体の間に打つと返されるぞ。'],
    after: ['振りは気力を使うだけで当たらん。だが相手を動かせる。これがこの術の芯じゃ。'],
  },
  {
    id: 't6', kind: 't', title: '稽古6 卒業', who: 'haruma', mana: 50, star3: 45, open: ['t5'],
    teach: [],
    opp: { fam: 'doll', hp: 70, board: G(['S>  D:2>v  x:1>', '.   M:0>v  x:2>', '.   D:0>v  x:3>', '.   w:0>   .'], '人形の総まとめ') },
    answer: { fam: 'fox', board: G(['S>  P:0>v  j:1>', '.   M:0>v  g:0>', '.   D:0>v  x:2>', '.   w:0>   .'], '跳んで守って払う') },
    talk: ['最後は、これまでの人形を全部合わせたものじゃ。', '勝てたら、外の術師と戦ってよい。'],
    after: ['よくやった。これで一人前の見習いじゃ。外の術師たちに挑んでこい。'],
  },
  // ── メイン ──
  {
    id: 'm1', kind: 'm', title: 'メイン1 見習い仲間', who: 'rio', mana: 50, star3: 45, open: ['t6'],
    opp: { fam: 'fox', hp: 70, board: G(['S>  P:0>v  j:0>', '.   D:0>v  x:2>', '.   D:2>v  x:1>', '.   w:0>   .'], '狐火と尾払い') },
    answer: { fam: 'fox', board: G(['S>  P:0>v  j:1>', '.   M:0>v  g:0>', '.   D:0>v  x:2>', '.   w:0>   .'], '跳んで守って払う') },
    talk: ['卒業おめでとう！ でも同じ灯り狐なら、ぼくのほうが上だよ。', 'ぼくは離れたら狐火、近づいたら尾払いだよ。'],
    after: ['くっ……術式の差か。ハルマ先生に「壁際」の紋を教わるといいよ。'],
  },
  {
    id: 'm2', kind: 'm', title: 'メイン2 からくり使い', who: 'mina', mana: 60, star3: 50, open: ['m1'],
    opp: { fam: 'knight', board: bot('knight-lance') },
    talk: ['騎士の槍は長いよ。間合いの外から突かれて、どうする？', '……でも、槍より遠くから撃たれたら、騎士は盾を構えて進むしかないんだけどね。'],
    after: ['参った！ 7×7 の盤を使ってみて。広いと考えを並べられる。'],
  },
  {
    id: 'm3', kind: 'm', title: 'メイン3 森番', who: 'noa', mana: 70, star3: 55, open: ['m2'],
    opp: { fam: 'tree', board: G(['S>    D:0>v   M:0>v  x:2>  .', 'x:1^  D:1<v   x:3>   .     .', 'j:1v  P:0<v   .      .     .', '.     w:0>    .      .     .'], '種の庭') },
    talk: ['森では、ゆっくり根を張るものが勝つ。種を踏まないようにね。'],
    after: ['速いね。体力と残り時間を見る紋を持っていきなよ。'],
  },
  {
    id: 'm4', kind: 'm', title: 'メイン4 雷の塔', who: 'seira', mana: 80, star3: 65, open: ['m3'],
    opp: { fam: 'thunder', board: G(['S>    D:0>v   x:3>   .     .', '.     P:0>v   g:0>   .     .', '.     E:3>v   x:2>   .     .', '.     x:1>    .      .     .'], '雷の塔') },
    talk: ['塔の上まで来られたら相手をしてあげる。雷は待ってくれないわ。'],
    after: ['……届いたのね。9×9 の盤とワープの紋、使いこなせるかしら。'],
  },
  {
    id: 'm5', kind: 'm', title: 'メイン5 鏡の双子', who: 'luka', mana: 90, star3: 70, open: ['m4'], gives: 'dragon',
    opp: { fam: 'mirror', board: G(['S>    P:0>v   x:1>   .     .', '.     D:0>v   M:0>v  x:2>  .', '.     w:0v    g:0>   .     .'], '鏡の返し') },
    talk: ['撃てば返す、打てば受ける。鏡の前では、出した手が全部こちらのものさ。'],
    after: ['見事だ。学院長が会いたがっている。この竜の卵を持っていってくれ。'],
  },
  {
    id: 'm6', kind: 'm', title: 'メイン6 学院長', who: 'vald', mana: 100, star3: 80, open: ['m5'],
    opp: { fam: 'dragon', hp: 115, board: G(['S>  H:0>v  j:1^  .  O:2v>', '.  P:0>v  j:1>  M:0v>  N:2^v', '.  D:0><  M:0>v  x:3v  w:0>', '.  .  x:3>  x:1v  .', '.  .  O:5v>  H:0<>  .'], '竜の術式') },
    talk: ['術式は、書いた者の考えそのものだ。君の考えを見せてもらおう。', '私の竜の術式は、君たちがここまで見せてきた手を読んでいる。同じ手のままでは通じんぞ。'],
    after: ['見事。君はもう、一人前の召喚術師だ。'],
  },
  // ── サイド（勝つと使い魔がもらえる） ──
  { id: 's1', kind: 's', title: 'サイド 路地の影', who: 'kuro', mana: 50, star3: 45, open: ['t6'], gives: 'cat',
    opp: { fam: 'cat', board: bot('cat-rush') },
    talk: ['この路地を通りたいなら、うちの猫に勝ってからだ。'], after: ['……そいつ、あんたについて行きたいってさ。'] },
  { id: 's2', kind: 's', title: 'サイド 丘の風', who: 'fuu', mana: 50, star3: 45, open: ['t6'], gives: 'sylph',
    opp: { fam: 'sylph', board: G(['S>    P:0>v   x:1>   .     .', '.     D:0>v   s>     k:1>  x:2>', '.     D:2>v   w:0>   .     .', '.     j:1>    x:2>   .     .'], '急降下の風') },
    talk: ['風は上から来るよ。見上げてごらん。'], after: ['風の精が、あなたを気に入ったみたい。'] },
  { id: 's3', kind: 's', title: 'サイド 石切り場', who: 'gan', mana: 60, star3: 55, open: ['m1'], gives: 'golem',
    opp: { fam: 'golem', board: bot('golem-grab') },
    talk: ['わしの番人は重いぞ。つかまれたら終わりだ。'], after: ['もう一体彫ってある。持っていけ。'] },
  { id: 's4', kind: 's', title: 'サイド 空見の崖', who: 'tobi', mana: 60, star3: 55, open: ['m1'], gives: 'thunder',
    opp: { fam: 'thunder', board: bot('thunder-sky') },
    talk: ['雷鳥は遠くから落とす。近づけるかな？'], after: ['この雛を育ててくれないか。'] },
  { id: 's5', kind: 's', title: 'サイド 鏡の間', who: 'rika', mana: 70, star3: 60, open: ['m2'], gives: 'mirror',
    opp: { fam: 'mirror', board: bot('mirror-blink') },
    talk: ['兄さんより先に、わたしの鏡を見せてあげる。'], after: ['この子はあなたの考えを映すわ。'] },
  { id: 's6', kind: 's', title: 'サイド 薬草の森', who: 'yomogi', mana: 70, star3: 60, open: ['m2'], gives: 'tree',
    opp: { fam: 'tree', board: bot('tree-vine') },
    talk: ['つるは長く伸びるの。離れていても気をつけて。'], after: ['この若木を連れていって。'] },
  { id: 's7', kind: 's', title: 'サイド 猟場', who: 'dai', mana: 80, star3: 65, open: ['m3'], gives: 'boar',
    opp: { fam: 'boar', board: bot('boar-charge') },
    talk: ['壁に追いつめられたら、こいつの角は痛いぞ。'], after: ['こいつの兄弟だ。押しの強さは折り紙つきだ。'] },
  { id: 's8', kind: 's', title: 'サイド 歯車の工房', who: 'kanna', mana: 80, star3: 65, open: ['m3'], gives: 'knight',
    opp: { fam: 'knight', board: bot('knight-wall') },
    talk: ['盾を構えて進む騎士を、どう崩す？'], after: ['ミナには内緒で、一体あげる。'] },
];

export const MATCH = Object.fromEntries(MATCHES.map((m) => [m.id, m]));

// 進み具合 → 開いている物
export function progressOf(save) {
  const won = new Set(Object.keys(save.stars || {}).filter((k) => (save.stars[k] || 0) > 0));
  const chips = new Set(UNLOCKS.start);
  for (const [k, list] of Object.entries(UNLOCKS)) if (won.has(k)) list.forEach((c) => chips.add(c));
  const owned = ['fox', ...MATCHES.filter((m) => m.gives && won.has(m.id)).map((m) => m.gives)];
  const sizes = [5];
  if (won.has('m2')) sizes.push(7);
  if (won.has('m4')) sizes.push(9);
  let mana = 50;
  for (const k of ['m1', 'm2', 'm3', 'm4', 'm5']) if (won.has(k)) mana += 10;
  const open = MATCHES.filter((m) => m.open.every((o) => won.has(o))).map((m) => m.id);
  const cleared = won.has('m6');
  const trainDone = won.has('t6');
  return { won, chips, owned, sizes, mana, open, cleared, trainDone };
}

// その試合までに開いている紋（相手もこれだけを使う）
export function chipsBefore(id) {
  const order = MATCHES.map((m) => m.id);
  const idx = order.indexOf(id);
  const need = new Set();
  const m = MATCH[id];
  const walk = (x) => { for (const o of MATCH[x].open) if (!need.has(o)) { need.add(o); walk(o); } };
  walk(id);
  const chips = new Set(UNLOCKS.start);
  for (const k of need) (UNLOCKS[k] || []).forEach((c) => chips.add(c));
  if (m.kind === 't') (m.teach || []).forEach((c) => chips.add(c));
  return { chips, idx };
}

// ★3つ：勝つ／体力を半分以上残して勝つ／渡す魔力を star3 以下にして勝つ
export function starsOf(match, res, manaUsed) {
  if (res.winner !== 0) return 0;
  let n = 1;
  if (res.hpPct[0] >= 50) n++;
  if (manaUsed <= match.star3) n++;
  return n;
}

// クリアの後の本気の再戦：メインとサイドの全員。魔力 100、相手は本気の術式
export const REMATCH_IDS = MATCHES.filter((m) => m.kind !== 't').map((m) => m.id);
export function rematchOf(id) {
  const m = MATCH[id];
  const strong = STRONG[m.opp.fam];
  const opp = strong ? decodeProgram(strong) : null;
  return {
    ...m, id: 'r-' + id, base: id, kind: 'r', title: '本気：' + m.title.replace(/^(メイン|サイド)\d? ?/, ''), mana: 100, star3: 80, gives: null,
    opp: opp ? { fam: opp.famId, board: { ...opp.board, name: '本気の' + (opp.board.name || '術式') } } : { ...m.opp, board: { ...m.opp.board, name: '本気の' + m.opp.board.name } },
    talk: ['今度は手加減なしだ。全部の紋と、一番いい術式で行く。'],
    after: ['……参った。君の術式は本物だ。'],
  };
}
export function matchOf(id) { return id.startsWith('r-') ? rematchOf(id.slice(2)) : MATCH[id]; }
