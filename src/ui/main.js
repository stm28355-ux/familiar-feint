import { VERSION } from '../version.js';
import { FAMILIARS, FAMILIAR_ORDER, bonusOrbs } from '../core/data.js';
import { cloneBoard, emptyBoard } from '../core/program.js';
import { BOTS, botById, DUMMY } from '../core/bots.js';
import { createDesk } from './desk.js';
import { createArena } from './arena.js';
import { GLOSSARY } from './text.js';
import { setVolume, sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const KEY = 'familiar-feint-v1';

// 試作の設定（D1〜D4 は②で決めたら消す）
// ②で決めた値（12/15）：D1 45刻み・D2 10体分・D3 64px・D4 光と音と一瞬止まる・絵は A
const FIXED = { d1: 45, d2: 10, d3: 64, d4: 1 };
const DEF = { ...FIXED, vol: 0.6, mute: false };

const app = {
  screen: 'desk',
  fam: 'fox',
  boards: {},
  saved: {},
  settings: { ...DEF },
  lastOpp: 'fox-rush',
};

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (s.settings) Object.assign(app.settings, { vol: s.settings.vol ?? DEF.vol, mute: !!s.settings.mute });
    if (s.boards) app.boards = s.boards;
    if (s.saved) app.saved = s.saved;
    if (s.fam && FAMILIARS[s.fam]) app.fam = s.fam;
    if (s.lastOpp) app.lastOpp = s.lastOpp;
  } catch { /* 壊れていたら初めから */ }
  for (const id of FAMILIAR_ORDER) {
    if (!app.boards[id] || !app.boards[id].cells) {
      const first = BOTS.find((b) => b.fam === id && b.board.size === 5);
      app.boards[id] = first ? cloneBoard(first.board) : emptyBoard(5);
      app.boards[id].name = '';
    }
  }
}

app.save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ settings: app.settings, boards: app.boards, saved: app.saved, fam: app.fam, lastOpp: app.lastOpp }));
  } catch { /* 入らなければ諦める */ }
};

app.toast = (msg) => {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(app._tt);
  app._tt = setTimeout(() => { t.hidden = true; }, 2600);
};

app.modal = (title, html) => {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal').hidden = false;
};
app.closeModal = () => { $('modal').hidden = true; };
$('modal-close').onclick = () => app.closeModal();
$('modal').onclick = (e) => { if (e.target.id === 'modal') app.closeModal(); };

app.show = (name) => {
  app.screen = name;
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === name));
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.screen === name));
  if (name === 'desk') desk.render();

  if (name === 'arena') {
    // 机で盤を直したら、上の「試合」から直した術式で始め直す
    const sig = JSON.stringify([app.fam, app.boards[app.fam]]);
    const you = arena.specs && arena.specs[0].you;
    if (!arena.st || (you && arena.sig !== sig)) app.startFight(app.youSpec(app.fam), app.lastOpp);
    else arena.redraw();
  }
};

// 盤のマスの大きさ：64px（D3）。9×9 は画面の高さに収まるよう縮める
app.cell = (size) => Math.min(app.settings.d3, Math.floor((window.innerHeight - 190) / size));

// 持っている使い魔（物語で増える。今は全部）
app.ownedList = () => FAMILIAR_ORDER.filter((id) => !app.owned || app.owned.includes(id));

app.youSpec = (fam) => {
  const bd = cloneBoard(app.boards[fam]);
  return { fam, board: bd, name: bd.name || 'あなたの術式', you: true, bonus: bonusOrbs(fam, bd.size) };
};

app.startFight = (a, oppId) => {
  const bot = botById(oppId) || DUMMY;
  const b = { fam: bot.fam, board: cloneBoard(bot.board), name: bot.name };
  a.bonus = bonusOrbs(a.fam, a.board.size);
  b.bonus = bonusOrbs(b.fam, b.board.size);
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
    if (e.key === 'Escape') { app.closeModal(); e.preventDefault(); }
    return;
  }
  const h = app.screen === 'desk' ? desk.key(e) : arena.key(e);
  if (h) e.preventDefault();
});

load();
setVolume(app.settings.vol, app.settings.mute);
$('ver').textContent = `${VERSION} 試作`;
const desk = createDesk(app);
const arena = createArena(app);
app.desk = desk;
app.arena = arena;
window.__ff = app;
desk.render();

// 確かめ用の入口：?scene=arena&me=fox-rush&opp=cat-rush&ticks=300&sel=3&modal=glossary
const q = new URLSearchParams(location.search);
if (q.get('fam') && FAMILIARS[q.get('fam')]) { app.fam = q.get('fam'); desk.render(); }
if (q.get('sel')) { desk.st.sel = Number(q.get('sel')); desk.render(); }
if (q.get('scene') === 'arena') {
  const me = botById(q.get('me') || '');
  const a = me ? { fam: me.fam, board: cloneBoard(me.board), name: me.name } : { fam: app.fam, board: cloneBoard(app.boards[app.fam]), name: 'あなたの術式', you: true };
  app.startFight(a, q.get('opp') || 'cat-rush');
  if (q.get('ticks')) arena.advance(Number(q.get('ticks')));
}
if (q.get('modal') === 'glossary') $('btn-glossary').click();
if (q.get('modal') === 'settings') $('btn-settings').click();
