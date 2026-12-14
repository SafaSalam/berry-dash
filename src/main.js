import { createGame, start, jump, releaseJump, update, score, VIEW_W, VIEW_H } from './game.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const screen = document.getElementById('screen');
const scoreEl = document.getElementById('score');
const hiEl = document.getElementById('hi');
const messageEl = document.getElementById('message');
const titleEl = document.getElementById('title');
const promptEl = document.getElementById('prompt');

const state = createGame();
let hiScore = 0;

const pad = (n) => String(n).padStart(5, '0');

// Scale the 200x100 canvas by a whole number so pixels stay square and crisp.
function fit() {
  const avail = Math.min((window.innerWidth - 48) / VIEW_W, (window.innerHeight - 48) / VIEW_H);
  const scale = Math.max(1, Math.floor(avail));
  canvas.style.width = `${VIEW_W * scale}px`;
  canvas.style.height = `${VIEW_H * scale}px`;
  screen.style.setProperty('--hud-size', `${Math.max(10, scale * 5)}px`);
}
window.addEventListener('resize', fit);
fit();

function press() {
  if (state.mode === 'playing') jump(state);
  else { start(state); jump(state); }
}

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
window.addEventListener('keydown', (e) => {
  if (!JUMP_KEYS.has(e.code)) return;
  e.preventDefault();
  if (!e.repeat) press();
});
window.addEventListener('keyup', (e) => {
  if (JUMP_KEYS.has(e.code)) releaseJump(state);
});
screen.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
screen.addEventListener('pointerup', () => releaseJump(state));

function updateHud() {
  const s = score(state);
  if (s > hiScore) hiScore = s;
  scoreEl.textContent = pad(s);
  hiEl.textContent = `HI ${pad(hiScore)}`;
  if (state.mode === 'ready') {
    messageEl.hidden = false;
    titleEl.textContent = 'MOCHI RUN';
    promptEl.textContent = 'PRESS SPACE TO HOP';
  } else if (state.mode === 'over') {
    messageEl.hidden = false;
    titleEl.textContent = 'OOPS!';
    promptEl.textContent = `SCORE ${pad(s)}\nPRESS SPACE TO TRY AGAIN`;
  } else {
    messageEl.hidden = true;
  }
}

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  update(state, dt);
  state.events.length = 0;
  render(ctx, state);
  updateHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
