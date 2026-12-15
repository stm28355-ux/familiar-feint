import { VERSION } from '../version.js';
import { FAMILIARS, FAMILIAR_ORDER, bonusOrbs } from '../core/data.js';
import { cloneBoard, emptyBoard } from '../core/program.js';
import { BOTS, botById, DUMMY } from '../core/bots.js';
import { createDesk } from './desk.js';
import { createArena } from './arena.js';
import { createStory } from './story-ui.js';
import { createExtra } from './extra.js';
import { createDeskBg } from './deskbg.js';
import { progressOf, MATCHES, MATCH, PEOPLE, matchOf } from '../core/story.js';
import { GLOSSARY } from './text.js';
import { drawStage, drawFamiliar, poseOf, PLACE_OF } from './art.js';
import { setVolume, sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const KEY = 'familiar-feint-v1';

// 試作の設定（D1〜D4 は②で決めたら消す）
// ②で決めた値（12/15）：D1 45刻み・D2 10体分・D3 64px・D4 光と音と一瞬止まる・絵は A
const FIXED = { d1: 45, d2: 10, d3: 64, d4: 1 };
const DEF = { ...FIXED, vol: 0.6, mute: false };

const app = {
  screen: 'map',
  fam: 'fox',
  boards: {},
  saved: {},
  settings: { ...DEF },
  lastOpp: 'dummy',
  story: { stars: {} },
  rec: { storyWins: 0, vsWins: 0, maxCombo: 0, fastest: 0, famWins: {} },
  ctx: null,
  started: false,
};

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (s.settings) Object.assign(app.settings, { vol: s.settings.vol ?? DEF.vol, mute: !!s.settings.mute });
    if (s.boards) app.boards = s.boards;
    if (s.saved) app.saved = s.saved;
    if (s.fam && FAMILIARS[s.fam]) app.fam = s.fam;
    if (s.lastOpp) app.lastOpp = s.lastOpp;
    if (s.story && s.story.stars) app.story = s.story;
    if (s.rec) Object.assign(app.rec, s.rec);
    app.started = !!s.started;
  } catch { /* 壊れていたら初めから */ }
  for (const id of FAMILIAR_ORDER) {
    // 最初の盤はスタートだけ（紋は物語で開く）
    if (!app.boards[id] || !app.boards[id].cells) app.boards[id] = emptyBoard(5);
  }
}

app.save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ settings: app.settings, boards: app.boards, saved: app.saved, fam: app.fam, lastOpp: app.lastOpp, story: app.story, rec: app.rec, started: app.started }));
  } catch { /* 入らなければ諦める */ }
};

app.toast = (msg) => {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(app._tt);
  app._tt = setTimeout(() => { t.hidden = true; }, 2600);
};

// 窓。onDismiss は ×・Esc・窓の外で閉じたときに走る（会話の続きを飛ばさないため）
app.modal = (title, html, onDismiss = null) => {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal').hidden = false;
  app._dismiss = onDismiss;
};
app.closeModal = () => { $('modal').hidden = true; app._dismiss = null; };
app.dismissModal = () => { const f = app._dismiss; app.closeModal(); if (f) f(); };
$('modal-close').onclick = () => app.dismissModal();
$('modal').onclick = (e) => { if (e.target.id === 'modal') app.dismissModal(); };

app.show = (name) => {
  app.screen = name;
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === name));
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.screen === name));
  if (name === 'desk') { desk.render(); deskBg.start(); }
  if (name === 'map') story.render();
  if (name === 'versus') extra.renderVs();
  if (name === 'book') extra.renderBook();
  if (name === 'records') extra.renderRec();

  if (name === 'arena') {
    // 机で盤を直したら、上の「試合」から直した術式で始め直す
    const sig = JSON.stringify([app.fam, app.boards[app.fam]]);
    const you = arena.specs && arena.specs[0].you;
    // 物語の試合の最中に机を直したら、物語の試合として始め直す（★を数える）
    if (app.ctx && app.ctx.match && (!arena.st || (you && arena.sig !== sig))) { app.storyUI.tryStart(); return; }
    if (!arena.st || (you && arena.sig !== sig && !app.ctx)) app.startFight(app.youSpec(app.fam), app.lastOpp);
    else arena.redraw();
  }
};

// 盤のマスの大きさ：64px（D3）。9×9 は画面の高さに収まるよう縮める
// 盤のマスの大きさ：設定の大きさまで。机の真ん中の、盤より下に残っている高さと幅に収める
app.cell = (size) => {
  const ce = document.getElementById('center'), bw = document.getElementById('board-wrap');
  if (ce && bw && ce.clientHeight) {
    const h = ce.clientHeight - bw.offsetTop - 28, w = ce.clientWidth - 28;
    return Math.max(26, Math.min(app.settings.d3, Math.floor(Math.min(h, w) / size)));
  }
  return Math.min(app.settings.d3, Math.floor((window.innerHeight - 190) / size));
};

// 物語の進み具合
app.prog = () => progressOf(app.story);
// 今使える紋：開いた紋＋稽古の最中ならその稽古で教わる紋
app.chipsNow = () => {
  const s = new Set(app.prog().chips);
  const m = app.ctx && app.ctx.match && matchOf(app.ctx.match);
  if (m && m.teach) m.teach.forEach((c) => s.add(c));
  return s;
};
app.ownedList = () => FAMILIAR_ORDER.filter((id) => app.prog().owned.includes(id));
// 渡せる魔力の上限：物語の試合はその試合の値、試し場は今の進み具合
app.limit = () => (app.ctx && app.ctx.match ? matchOf(app.ctx.match).mana : app.prog().mana);
// 試し場の相手：稽古人形・勝った試合の相手（クリアの後は AI の術式も全部）
app.trialOpps = () => {
  const p = app.prog();
  const out = [{ id: 'dummy', label: '稽古人形（歩いて打つ）' }];
  for (const m of MATCHES) if (p.won.has(m.id)) out.push({ id: 'm:' + m.id, label: `${PEOPLE[m.who].name}：${FAMILIARS[m.opp.fam].name}（${m.opp.board.name}）` });
  if (p.cleared) for (const b of BOTS) out.push({ id: b.id, label: `AI：${FAMILIARS[b.fam].name}（${b.name}・${b.type}・${b.board.size}×${b.board.size}）` });
  return out;
};
// 記録（増えると嬉しい数だけ）
app.record = (st, kind) => {
  const me = st.fighters[0];
  app.rec.maxCombo = Math.max(app.rec.maxCombo, me.stats.maxCombo);
  if (st.winner !== 0) return;
  if (kind === 'story') app.rec.storyWins++; else if (kind === 'vs') app.rec.vsWins++;
  app.rec.famWins[me.fam.id] = (app.rec.famWins[me.fam.id] || 0) + 1;
  const sec = Math.round((st.t / 60) * 10) / 10;
  if (st.reason === 'ko' && (!app.rec.fastest || sec < app.rec.fastest)) app.rec.fastest = sec;
};

app.youSpec = (fam) => {
  const bd = cloneBoard(app.boards[fam]);
  return { fam, board: bd, name: bd.name || 'あなたの術式', you: true, bonus: bonusOrbs(fam, bd.size, 'normal', app.limit()) };
};

app.startFight = (a, oppId) => {
  let b;
  if (String(oppId).startsWith('m:')) {
    const m = MATCH[oppId.slice(2)];
    b = { fam: m.opp.fam, board: cloneBoard(m.opp.board), name: `${PEOPLE[m.who].name}の${m.opp.board.name}`, hp: m.opp.hp, place: PLACE_OF[m.who], who: PEOPLE[m.who].name.replace(/^.*の/, '') };
  } else {
    const bot = botById(oppId) || DUMMY;
    b = { fam: bot.fam, board: cloneBoard(bot.board), name: bot.name };
  }
  if (a.bonus === undefined) a.bonus = bonusOrbs(a.fam, a.board.size, 'normal', app.limit());
  b.bonus = bonusOrbs(b.fam, b.board.size, 'normal', String(oppId).startsWith('m:') ? MATCH[oppId.slice(2)].mana : 100);
  const pq = new URLSearchParams(location.search).get('place');
  if (pq) b.place = pq;
  app.fightStory = null;
  app.launch(a, b);
};

app.launch = (a, b) => {
  app.save();
  arena.sig = a.you ? JSON.stringify([a.fam, app.boards[a.fam]]) : '';
  arena.start(a, b);
  app.show('arena');
};

document.querySelectorAll('#nav button').forEach((b) => { b.onclick = () => app.show(b.dataset.screen); });

// ── 用語集 ──
$('btn-glossary').onclick = () => {
  app.modal('用語集', `<dl class="gl">${GLOSSARY.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`);
};

// ── 設定 ──
function settingsHtml() {
  const s = app.settings;
  return `
    <div class="set-row"><div>音の大きさ</div><div class="row" style="margin:0"><input type="range" min="0" max="1" step="0.05" value="${s.vol}" id="set-vol" style="flex:1"><button class="btn" id="set-mute">${s.mute ? '音：切' : '音：入'}</button></div></div>`;
}

function bindSettings() {
  $('set-vol').oninput = (e) => { app.settings.vol = Number(e.target.value); setVolume(app.settings.vol, app.settings.mute); app.save(); };
  $('set-mute').onclick = () => { app.settings.mute = !app.settings.mute; setVolume(app.settings.vol, app.settings.mute); app.save(); $('modal-body').innerHTML = settingsHtml(); bindSettings(); };
}

$('btn-settings').onclick = () => { app.modal('設定', settingsHtml()); bindSettings(); };

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (!$('modal').hidden) {
    if (e.key === 'Escape') { app.dismissModal(); e.preventDefault(); }
    return;
  }
  const h = app.screen === 'desk' ? desk.key(e) : arena.key(e);
  if (h) e.preventDefault();
});

load();
setVolume(app.settings.vol, app.settings.mute);
$('ver').textContent = `${VERSION} 試作`;
const desk = createDesk(app);
const deskBg = createDeskBg(app);
window.addEventListener('resize', () => { if (app.screen === 'desk') desk.render(); });
const arena = createArena(app);
const story = createStory(app);
const extra = createExtra(app);
app.desk = desk;
app.storyUI = story;
app.arena = arena;
window.__ff = app;
desk.render();

// ── タイトル ──
function title() {
  app.modal('', `<div class="title"><canvas id="title-cv" width="560" height="200"></canvas><h1>Familiar Feint</h1><p>使い魔に術式を書いて渡し、戦わせる。試合が始まったら、手は出せない。</p><div class="row" style="justify-content:center"><button class="btn primary" id="t-go">はじめる</button></div></div>`, () => go());
  const c = $('title-cv').getContext('2d');
  drawStage(c, 560, 200, 176, 0, 'throne');
  // 奥の列（まだ持っていない使い魔）と手前の列（最初の5体）。向かい合わせ
  c.fillStyle = '#3a1420'; c.fillRect(300, 128, 260, 48); c.fillStyle = '#6a3030'; c.fillRect(300, 128, 260, 4); c.fillStyle = '#ffd25a'; c.fillRect(300, 128, 260, 2);
  ['knight', 'thunder', 'mirror', 'tree', 'boar'].forEach((id, i) => drawFamiliar(c, id, poseOf({ mode: 'idle' }, 0, id), 330 + i * 52, 128, 0.95, -1));
  c.fillStyle = 'rgba(26,10,20,0.35)'; c.fillRect(0, 0, 560, 200);
  ['fox', 'cat', 'golem', 'sylph', 'dragon'].forEach((id, i) => drawFamiliar(c, id, poseOf({ mode: 'idle' }, 0, id), 50 + i * 62, 176, 1.25, 1));
  // ×・Esc で閉じても「はじめる」と同じ（最初の案内を飛ばさない）
  function go() {
    app.started = true; app.save(); app.closeModal();
    story.talk('haruma', ['よく来た。ここは召喚術の学院じゃ。', '召喚術師は、試合の前に使い魔へ「術式」を書いて渡す。試合が始まったら、もう手は出せん。', 'まずは稽古じゃ。地図で光っている「稽古1」を押して、右の札の「挑む」を押しなさい。'], () => app.show('map'));
  }
  $('t-go').onclick = go;
}

// 確かめ用の入口：?scene=arena&me=fox-rush&opp=cat-rush&ticks=300&sel=3&modal=glossary
const q = new URLSearchParams(location.search);
if (q.get('fam') && FAMILIARS[q.get('fam')]) { app.fam = q.get('fam'); desk.render(); }
if (q.get('sel')) { desk.select(q.get('sel').split(',').map(Number)); desk.render(); }
if (q.get('scene') === 'arena') {
  const me = botById(q.get('me') || '');
  const a = me ? { fam: me.fam, board: cloneBoard(me.board), name: me.name } : { fam: app.fam, board: cloneBoard(app.boards[app.fam]), name: 'あなたの術式', you: true };
  app.startFight(a, q.get('opp') || 'cat-rush');
  if (q.get('ticks')) arena.advance(Number(q.get('ticks')));
}
if (q.get('modal') === 'glossary') $('btn-glossary').click();
if (q.get('modal') === 'settings') $('btn-settings').click();
// ?stars=all（全部勝った所）・?stars=t6（そこまで）・?match=m1（その試合の机）
if (q.get('stars')) {
  const upto = q.get('stars');
  for (const m of MATCHES) { app.story.stars[m.id] = 1; if (m.id === upto) break; }
  app.started = true;
}
if (q.get('vsb')) extra.vs.b = q.get('vsb');
if (q.get('match')) { app.ctx = { match: q.get('match') }; app.started = true; app.show('desk'); }
else if (!q.get('scene')) app.show(q.get('screen') || 'map');
if (!app.started && !q.toString()) title();
