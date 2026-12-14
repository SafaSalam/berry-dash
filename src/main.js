import {
  createGame, start, jump, releaseJump, setDuck, update, score, multiplier, togglePause, pause, viewWidthFor, VIEW_H, GROUND_Y,
} from './game.js';
import { render } from './render.js';
import { loadHiScore, saveHiScore } from './storage.js';
import { play, isMuted, setMuted } from './sound.js';
import { POWER_LABEL } from './sprites.js';
import { cardById, addCard, loadAlbum, saveAlbum, RARITY } from './cards.js';
import { renderAlbum } from './album-ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const screen = document.getElementById('screen');
const scoreEl = document.getElementById('score');
const hiEl = document.getElementById('hi');
const coinsEl = document.getElementById('coins');
const comboEl = document.getElementById('combo');
const toastEl = document.getElementById('toast');
let toastTimer = 0;

function toast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 1600);
}
let shownCombo = 1;
const messageEl = document.getElementById('message');
const titleEl = document.getElementById('title');
const promptEl = document.getElementById('prompt');
const muteBtn = document.getElementById('mute');
const muteWaves = document.getElementById('mute-waves');
const muteCross = document.getElementById('mute-cross');
const fullBtn = document.getElementById('fullscreen');
const stageEl = document.querySelector('.stage');

const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const state = createGame();
let hiScore = loadHiScore(storage);
let album = loadAlbum(storage);
// For local testing only: open the page with ?debug to reach the game state.
if (new URLSearchParams(location.search).has('debug')) window.berryDebug = state;

const pad = (n) => String(n).padStart(5, '0');

// Fill the window: the logical height stays 100 px and the width follows the
// window's shape, so the canvas scales up evenly with crisp pixels.
function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = viewWidthFor(vw, vh);
  if (canvas.width !== w) canvas.width = w;
  state.viewW = w;
  const scale = Math.min(vw / w, vh / VIEW_H);
  canvas.style.width = `${Math.round(w * scale)}px`;
  canvas.style.height = `${Math.round(VIEW_H * scale)}px`;
  const top = (vh - VIEW_H * scale) / 2;
  stageEl.style.setProperty('--ground', `${Math.round(top + GROUND_Y * scale)}px`);
  stageEl.style.setProperty('--hud-size', `${Math.max(12, Math.round(scale * 5))}px`);
}
window.addEventListener('resize', fit);
fit();

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    // Some embeds don't allow full screen; the game already fills the window.
  }
}
document.addEventListener('fullscreenchange', () => {
  const on = Boolean(document.fullscreenElement);
  fullBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Enter full screen');
  fit();
});
if (!document.fullscreenEnabled) fullBtn.hidden = true;

function press() {
  if (state.mode === 'playing') jump(state);
  else if (state.mode === 'paused') togglePause(state);
  else { start(state); jump(state); }
}

function toggleMute() {
  setMuted(!isMuted());
  const m = isMuted();
  muteBtn.setAttribute('aria-pressed', String(m));
  muteBtn.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound');
  muteWaves.toggleAttribute('hidden', m);
  muteCross.toggleAttribute('hidden', !m);
}

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const albumDialog = document.getElementById('album-dialog');
const anyPanelOpen = () => Boolean(document.querySelector('dialog[open]'));

function openPanel(dialog, fill) {
  pause(state);
  setDuck(state, false);
  fill();
  dialog.showModal();
}
const openAlbum = () => openPanel(albumDialog, () =>
  renderAlbum(document.getElementById('album-grid'), document.getElementById('album-count'), album));
document.getElementById('open-album').addEventListener('click', openAlbum);
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}

window.addEventListener('keydown', (e) => {
  if (anyPanelOpen()) return; // let panels use the keyboard normally
  if (e.code === 'KeyA' && !e.repeat && state.mode !== 'playing') {
    openAlbum();
  } else if (DUCK_KEYS.has(e.code)) {
    e.preventDefault();
    setDuck(state, true);
  } else if (JUMP_KEYS.has(e.code)) {
    e.preventDefault();
    if (!e.repeat) press();
  } else if (e.code === 'KeyP' && !e.repeat) {
    togglePause(state);
  } else if (e.code === 'KeyM' && !e.repeat) {
    toggleMute();
  } else if (e.code === 'KeyF' && !e.repeat) {
    toggleFullscreen();
  }
});
window.addEventListener('keyup', (e) => {
  if (DUCK_KEYS.has(e.code)) setDuck(state, false);
  if (anyPanelOpen()) return;
  if (!JUMP_KEYS.has(e.code)) return;
  e.preventDefault(); // stop Space from also clicking a focused button
  releaseJump(state);
});
// Taps anywhere on the page hop, so phones held upright work too.
// Tap to hop; drag down to duck (or drop faster in the air) until you let go.
let touchStartY = null;
stageEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, input, form, dialog, a')) return;
  e.preventDefault();
  touchStartY = e.clientY;
  press();
});
stageEl.addEventListener('pointermove', (e) => {
  if (touchStartY !== null && e.clientY - touchStartY > 30) setDuck(state, true);
});
function endTouch() {
  touchStartY = null;
  releaseJump(state);
  setDuck(state, false);
}
stageEl.addEventListener('pointerup', endTouch);
stageEl.addEventListener('pointercancel', endTouch);
muteBtn.addEventListener('click', toggleMute);
fullBtn.addEventListener('click', toggleFullscreen);

// Don't let Berry run into things while nobody is looking.
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(state); });
window.addEventListener('blur', () => pause(state));

function showMessage(title, prompt) {
  messageEl.hidden = false;
  titleEl.textContent = title;
  promptEl.textContent = prompt;
}

function updateHud() {
  document.body.classList.toggle('playing', state.mode === 'playing');
  const s = score(state);
  if (s > hiScore) hiScore = s;
  scoreEl.textContent = pad(s);
  hiEl.textContent = `HI ${pad(hiScore)}`;
  coinsEl.textContent = String(state.coins).padStart(3, '0');
  const m = multiplier(state);
  if (m !== shownCombo) {
    shownCombo = m;
    comboEl.hidden = m <= 1;
    comboEl.textContent = `x${m}`;
    // Restart the pop animation each time the multiplier goes up.
    comboEl.style.animation = 'none';
    void comboEl.offsetWidth;
    comboEl.style.animation = '';
  }
  if (state.mode === 'ready') showMessage('BERRY DASH', 'PRESS SPACE TO HOP');
  else if (state.mode === 'paused') showMessage('PAUSED', 'PRESS SPACE OR P TO KEEP GOING');
  else if (state.mode === 'over') showMessage('OOPS!', `SCORE ${pad(s)}\nPRESS SPACE TO TRY AGAIN`);
  else messageEl.hidden = true;
}

function gotCard(id) {
  const card = cardById(id);
  if (!card) return;
  const result = addCard(album, id);
  album = result.album;
  saveAlbum(storage, album);
  play(result.isNew ? 'power' : 'coin');
  const tag = card.rarity === 'common' ? '' : ` (${RARITY[card.rarity].label})`;
  toast(result.isNew ? `New sticker: ${card.name}${tag}!` : `${card.name} x${album[id]}`);
}

function handleEvents() {
  for (const ev of state.events) {
    play(ev);
    if (ev.startsWith('power:')) toast(`${POWER_LABEL[ev.slice(6)]}!`);
    if (ev === 'shield') toast('Shield saved you!');
    if (ev.startsWith('card:')) gotCard(ev.slice(5));
    if (ev === 'over') saveHiScore(storage, hiScore);
  }
  state.events.length = 0;
}

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  update(state, dt);
  updateHud();
  handleEvents();
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
