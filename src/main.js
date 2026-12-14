import {
  createGame, start, jump, releaseJump, setDuck, update, score, multiplier, togglePause, pause, level, viewWidthFor, VIEW_H, GROUND_Y, STEP,
} from './game.js';
import { render, lookFor, setSkin } from './render.js';
import { loadWallet, saveWallet, bankCoins, chooseSkin } from './skins.js';
import { renderSkins } from './skins-ui.js';
import { nightness } from './scenery.js';
import { createFx, fxForEvent, updateFx } from './fx.js';
import { loadHiScore, saveHiScore } from './storage.js';
import { play, isMuted, setMuted } from './sound.js';
import { POWER_LABEL } from './sprites.js';
import { cardById, addCard, loadAlbum, saveAlbum, RARITY } from './cards.js';
import { renderAlbum } from './album-ui.js';
import { cleanName, loadName, saveName, rankFor } from './leaderboard.js';
import { createBoard, localBoard, postRun, flushPending } from './board-backend.js';
import { profileStore, mergeProfiles, sameProfile } from './profile.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const screen = document.getElementById('screen');
const scoreEl = document.getElementById('score');
const hiEl = document.getElementById('hi');
const coinsEl = document.getElementById('coins');
const comboEl = document.getElementById('combo');
const toastEl = document.getElementById('toast');
const bannerEl = document.getElementById('banner');
let bannerTimer = 0;

// A big pop-up line for moments that matter, like a new level.
function banner(text) {
  bannerEl.textContent = text;
  bannerEl.hidden = false;
  bannerEl.style.animation = 'none';
  void bannerEl.offsetWidth;
  bannerEl.style.animation = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { bannerEl.hidden = true; }, 1700);
}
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
let wallet = loadWallet(storage);
setSkin(wallet.skin);
let playerName = loadName(storage);
// Start with this browser's board; switch to the shared one if the page is hosted.
let board = localBoard(storage);
const boardReady = createBoard(storage).then((b) => { board = b; return b; });
let lastRank = null; // rank of the run that just ended, once known
let saveNote = ''; // how saving the last run went, shown after a run

// Progress (coins, skins, stickers, best) is saved in this browser, and on
// the hosted link also under the player's own id so it follows them around.
const AT_KEY = 'berry-dash.at';
let profiles = null;
function localProfile() {
  let at = 0;
  try { at = Number(storage?.getItem(AT_KEY)) || 0; } catch { /* no storage */ }
  return { wallet, album, hi: hiScore, at };
}
function saveProgress() {
  const at = Date.now();
  try { storage?.setItem(AT_KEY, String(at)); } catch { /* no storage */ }
  profiles?.save({ ...localProfile(), at }).catch(() => {});
}
boardReady.then(async (b) => {
  flushPending(b, storage);
  profiles = profileStore(b);
  if (!profiles) return;
  try {
    const remote = await profiles.load();
    const here = localProfile();
    const merged = mergeProfiles(here, remote);
    wallet = merged.wallet; setSkin(wallet.skin); saveWallet(storage, wallet);
    album = merged.album; saveAlbum(storage, album);
    hiScore = Math.max(hiScore, merged.hi); saveHiScore(storage, hiScore);
    try { storage?.setItem(AT_KEY, String(merged.at)); } catch { /* no storage */ }
    if (!remote || !sameProfile(remote, merged)) await profiles.save(merged);
  } catch {
    // Keep playing with this browser's copy.
  }
});
// For local testing only: open the page with ?debug to reach the game state.
if (new URLSearchParams(location.search).has('debug')) window.berryDebug = state;

const fx = createFx();
let backing = 1;

const pad = (n) => String(n).padStart(5, '0');

// Fill the window: the logical height stays 100 px and the width follows the
// window's shape, so the canvas scales up evenly with crisp pixels.
function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = viewWidthFor(vw, vh);
  state.viewW = w;
  const scale = Math.min(vw / w, vh / VIEW_H);
  // Draw at screen resolution so motion can move in fractions of a pixel.
  backing = Math.max(1, Math.min(8, Math.round(scale * (window.devicePixelRatio || 1))));
  if (canvas.width !== w * backing) canvas.width = w * backing;
  if (canvas.height !== VIEW_H * backing) canvas.height = VIEW_H * backing;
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
  if (!playerName) { openName(); return; }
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

// Skin shop
const skinsDialog = document.getElementById('skins-dialog');
function fillSkins() {
  renderSkins(document.getElementById('skins-grid'), document.getElementById('wallet-count'), wallet, album, (id) => {
    const next = chooseSkin(wallet, id, album);
    if (next === wallet) return;
    if (next.coins < wallet.coins) play('power'); else play('coin');
    setWallet(next);
    fillSkins();
  });
}
function setWallet(next) {
  wallet = next;
  setSkin(wallet.skin);
  saveWallet(storage, wallet);
  saveProgress();
}
const openSkins = () => openPanel(skinsDialog, fillSkins);
document.getElementById('open-skins').addEventListener('click', openSkins);

// Player name
const nameDialog = document.getElementById('name-dialog');
const nameInput = document.getElementById('name-input');
const nameHint = document.getElementById('name-hint');
const playerEl = document.getElementById('player');
function showPlayer() {
  playerEl.hidden = !playerName;
  playerEl.textContent = playerName ? `Playing as ${playerName}` : '';
}
function openName() {
  openPanel(nameDialog, () => {
    nameInput.value = playerName;
    nameHint.classList.remove('error');
    nameHint.textContent = 'Up to 12 letters, numbers, spaces, - or _.';
  });
  nameInput.focus();
}
document.getElementById('name-form').addEventListener('submit', (e) => {
  const name = cleanName(nameInput.value);
  if (!name) {
    e.preventDefault();
    nameHint.classList.add('error');
    nameHint.textContent = 'Please type a name with at least one letter or number.';
    nameInput.focus();
    return;
  }
  playerName = name;
  saveName(storage, name);
  showPlayer();
});
// Without a name the dialog can't be dismissed, so nobody plays anonymously.
nameDialog.addEventListener('cancel', (e) => { if (!playerName) e.preventDefault(); });
document.getElementById('open-name').addEventListener('click', openName);
showPlayer();
if (!playerName) openName();

// Leaderboard
const boardDialog = document.getElementById('board-dialog');
const boardList = document.getElementById('board-list');
const boardNote = document.getElementById('board-note');
function isMe(entry, b) {
  return b.kind === 'shared' ? entry.id === b.myId : entry.name.toLowerCase() === playerName.toLowerCase();
}
function fillBoard(entries, b) {
  boardNote.textContent = b.kind === 'shared'
    ? (b.canWrite === false
      ? 'Everyone with this link. You can view scores; ask the owner for Contributor access to post yours.'
      : 'Everyone playing from this link. Your best run counts.')
    : 'Best runs on this device.';
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No scores yet. Be the first!';
    boardList.replaceChildren(li);
    return;
  }
  boardList.replaceChildren(...entries.map((e) => {
    const li = document.createElement('li');
    if (isMe(e, b)) li.className = 'me';
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = e.name;
    const pts = document.createElement('span');
    pts.className = 'pts';
    pts.textContent = pad(e.score);
    li.append(who, pts);
    return li;
  }));
}
// While the board is open it updates live as friends post scores.
let stopWatch = null;
async function openBoard() {
  openPanel(boardDialog, () => { boardNote.textContent = 'Loading scores…'; boardList.replaceChildren(); });
  const timer = setTimeout(() => {
    if (!boardList.childElementCount) boardNote.textContent = "Couldn't load scores right now. Try again in a moment.";
  }, 10000);
  try {
    const b = await boardReady;
    stopWatch?.();
    stopWatch = b.watch((top) => { clearTimeout(timer); fillBoard(top, b); }, () => {
      clearTimeout(timer);
      boardNote.textContent = "Couldn't load scores right now. Try again in a moment.";
    });
  } catch {
    clearTimeout(timer);
    boardNote.textContent = "Couldn't load scores right now. Try again in a moment.";
  }
}
boardDialog.addEventListener('close', () => { stopWatch?.(); stopWatch = null; });
document.getElementById('open-board').addEventListener('click', openBoard);

async function submitRun() {
  const entry = { name: playerName, score: score(state), coins: state.coins, at: new Date().toISOString() };
  lastRank = null;
  saveNote = 'Saving score…';
  try {
    const b = await boardReady;
    const { top, saved } = await postRun(b, storage, entry);
    lastRank = rankFor(top.filter((e) => !isMe(e, b)), entry.score);
    if (b.kind === 'local') saveNote = 'Saved on this device';
    else saveNote = saved ? 'Saved to the shared board ✓' : 'View only: ask for Contributor access to post scores';
  } catch {
    saveNote = "Couldn't save yet. It will be sent next time";
  }
}
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => {
    if (d.id === 'name-dialog' && !playerName) return; // a name is needed first
    if (e.target === d || e.target.closest('[data-close]')) d.close();
  });
}

window.addEventListener('keydown', (e) => {
  if (anyPanelOpen()) return; // let panels use the keyboard normally
  if (e.code === 'KeyA' && !e.repeat && state.mode !== 'playing') {
    openAlbum();
  } else if (e.code === 'KeyL' && !e.repeat && state.mode !== 'playing') {
    openBoard();
  } else if (e.code === 'KeyK' && !e.repeat && state.mode !== 'playing') {
    openSkins();
  } else if (e.code === 'KeyN' && !e.repeat && state.mode !== 'playing') {
    openName();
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
  else if (state.mode === 'over') {
    const rank = lastRank && lastRank <= 10 ? ` · RANK #${lastRank}` : '';
    showMessage('OOPS!', `SCORE ${pad(s)}${rank}\n${saveNote}\nPRESS SPACE TO TRY AGAIN`);
  }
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
    fxForEvent(fx, ev, state);
    if (ev.startsWith('power:')) toast(`${POWER_LABEL[ev.slice(6)]}!`);
    if (ev === 'shield') toast('Shield saved you!');
    if (ev === 'level') banner(`LEVEL ${level(state)}`);
    if (ev.startsWith('card:')) gotCard(ev.slice(5));
    if (ev === 'over') {
      saveHiScore(storage, hiScore);
      if (state.coins > 0) setWallet(bankCoins(wallet, state.coins));
      else saveProgress();
      submitRun();
    }
  }
  state.events.length = 0;
}

// Keep the page around the canvas the same colours as the sky and sand.
let backdropStep = -1;
function matchBackdrop() {
  const lk = lookFor(nightness(state.distance));
  if (lk.step === backdropStep) return;
  backdropStep = lk.step;
  stageEl.style.setProperty('--sky', lk.bands[0]);
  stageEl.style.setProperty('--sand', lk.scene.ground);
  stageEl.classList.toggle('night', lk.night >= 0.5);
}

// Fixed time step: the game always advances in equal slices, so it plays the
// same at 60 Hz or 144 Hz, and every racer sees the same physics.
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    update(state, STEP);
    handleEvents();
    acc -= STEP;
  }
  updateFx(fx, dt, state.mode === 'playing' ? state.speed : 0);
  updateHud();
  render(ctx, state, fx, backing);
  matchBackdrop();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
