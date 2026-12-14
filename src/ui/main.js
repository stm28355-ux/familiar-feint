import { VERSION } from '../version.js';
import { FAMILIARS, FAMILIAR_ORDER, bonusOrbs } from '../core/data.js';
import { cloneBoard, emptyBoard } from '../core/program.js';
import { BOTS, botById, DUMMY } from '../core/bots.js';
import { createDesk } from './desk.js';
import { createArena } from './arena.js';
import { GLOSSARY } from './text.js';
import { setVolume, sfx } from './audio.js';
import { drawFamiliar, drawStage, poseOf } from './art.js';

const $ = (id) => document.getElementById(id);
const KEY = 'familiar-feint-v1';

// 試作の設定（D1〜D4 は②で決めたら消す）
const DEF = { d1: 45, d2: 10, d3: 56, d4: 1, vol: 0.6, mute: false, art: 'A' };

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
    if (s.settings) Object.assign(app.settings, s.settings);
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

// ── 設定（試作：D1〜D4 を選べる） ──
function settingsHtml() {
  const s = app.settings;
  const seg = (key, vals, lab = (v) => v) => `<div class="seg">${vals.map((v) => `<button data-set="${key}" data-val="${v}" class="${s[key] === v ? 'on' : ''}">${lab(v)}</button>`).join('')}</div>`;
  return `
    <p class="hint">試作の間だけ、D1〜D4 を選べる（②で決めたら消す）。太字の値が推し。</p>
    <div class="set-row"><div>D1 ×1 の見る速さ<small>1秒に何刻み進めるか</small></div>${seg('d1', [30, 45, 60], (v) => `${v === 45 ? '<b>45</b>' : v} 刻み`)}</div>
    <div class="set-row"><div>D2 使い魔の大きさ<small>場の幅が使い魔の何体分か（次の試合から）</small></div>${seg('d2', [8, 10, 12], (v) => `${v === 10 ? '<b>10</b>' : v} 体分`)}</div>
    <div class="set-row"><div>D3 盤のマスの大きさ</div>${seg('d3', [48, 56, 64], (v) => `${v === 56 ? '<b>56</b>' : v} px`)}</div>
    <div class="set-row"><div>D4 切った瞬間の見せ方</div>${seg('d4', [0, 1], (v) => (v ? '<b>光と音と一瞬止まる</b>' : '光と音'))}</div>
    <div class="set-row"><div>絵の方向<small>見本の2方向（②で選ぶ）</small></div>${seg('art', ['A', 'B'], (v) => (v === 'A' ? 'A ドット絵' : 'B 切り絵・影絵'))}</div>
    <div class="set-row"><div>音の大きさ</div><div class="row" style="margin:0"><input type="range" min="0" max="1" step="0.05" value="${s.vol}" id="set-vol" style="flex:1"><button class="btn" id="set-mute">${s.mute ? '音：切' : '音：入'}</button></div></div>`;
}

function bindSettings() {
  document.querySelectorAll('[data-set]').forEach((b) => {
    b.onclick = () => {
      const key = b.dataset.set;
      const v = b.dataset.val;
      app.settings[key] = key === 'art' ? v : Number(v);
      app.save();
      sfx.click();
      $('modal-body').innerHTML = settingsHtml();
      bindSettings();
      desk.render();
      arena.redraw();
    };
  });
  $('set-vol').oninput = (e) => { app.settings.vol = Number(e.target.value); setVolume(app.settings.vol, app.settings.mute); app.save(); };
  $('set-mute').onclick = () => { app.settings.mute = !app.settings.mute; setVolume(app.settings.vol, app.settings.mute); app.save(); $('modal-body').innerHTML = settingsHtml(); bindSettings(); };
}

$('btn-settings').onclick = () => { app.modal('設定', settingsHtml()); bindSettings(); };

// ── 絵の見本（2方向） ──
$('btn-art').onclick = () => {
  const fig = (st, title) => `<figure class="${app.settings.art === st ? 'on' : ''}"><canvas width="640" height="260" data-art="${st}"></canvas><figcaption><b>${title}</b><button class="btn" data-pick="${st}">${app.settings.art === st ? '使っている' : 'この絵にする'}</button></figcaption></figure>`;
  app.modal('絵の見本（2方向）', `<p>同じ形を、2つの描き方で並べた。②で選んだ方向で、10体・背景・紋・顔を全部描く。</p><div class="art-grid">${fig('A', 'A ドット絵（64×64 を2倍）')}${fig('B', 'B 切り絵・影絵（光る目）')}</div>`);
  let t = 0;
  const draw = () => {
    if ($('modal').hidden || !document.querySelector('[data-art]')) return;
    document.querySelectorAll('[data-art]').forEach((cv) => {
      const c = cv.getContext('2d');
      const st = cv.dataset.art;
      drawStage(c, st, cv.width, cv.height, cv.height - 40, t);
      const modes = ['idle', 'walk', 'guard', 'act'];
      FAMILIAR_ORDER.forEach((id, i) => {
        const f = { mode: modes[i], guardLow: false, stun: 0, act: { m: { s: 5, a: 3, r: 10, atk: true }, t: (t >> 1) % 18 } };
        const P = poseOf(f, t + i * 9);
        drawFamiliar(c, st, id, P, 90 + i * 150, cv.height - 40 - (id === 'sylph' ? 10 : 0), st === 'A' ? 2 : 2.1, 1);
      });
    });
    t++;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  document.querySelectorAll('[data-pick]').forEach((b) => {
    b.onclick = () => { app.settings.art = b.dataset.pick; app.save(); app.closeModal(); desk.render(); arena.redraw(); app.toast(`絵を ${b.dataset.pick} にした`); };
  });
};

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

// 確かめ用の入口：?scene=arena&me=fox-rush&opp=cat-rush&ticks=300&art=B&sel=3&modal=art
const q = new URLSearchParams(location.search);
if (q.get('art')) app.settings.art = q.get('art');
if (q.get('fam') && FAMILIARS[q.get('fam')]) { app.fam = q.get('fam'); desk.render(); }
if (q.get('sel')) { desk.st.sel = Number(q.get('sel')); desk.render(); }
if (q.get('scene') === 'arena') {
  const me = botById(q.get('me') || '');
  const a = me ? { fam: me.fam, board: cloneBoard(me.board), name: me.name } : { fam: app.fam, board: cloneBoard(app.boards[app.fam]), name: 'あなたの術式', you: true };
  app.startFight(a, q.get('opp') || 'cat-rush');
  if (q.get('ticks')) arena.advance(Number(q.get('ticks')));
}
if (q.get('modal') === 'art') $('btn-art').click();
if (q.get('modal') === 'glossary') $('btn-glossary').click();
if (q.get('modal') === 'settings') $('btn-settings').click();
