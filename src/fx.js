// Purely visual effects: particles and screen shake. They never affect the
// game, so they can use Math.random freely.

export function createFx() {
  return { particles: [], shake: 0 };
}

const MAX_PARTICLES = 160;

function burst(fx, n, make) {
  for (let i = 0; i < n && fx.particles.length < MAX_PARTICLES; i++) fx.particles.push(make(i));
}

// React to the game's one-shot events.
export function fxForEvent(fx, ev, state) {
  const p = state.player;
  const feetX = p.x + 8, feetY = p.y + 16;
  if (ev === 'land' || ev === 'jump') {
    burst(fx, ev === 'land' ? 6 : 4, (i) => ({
      x: feetX + (i % 2 ? 3 : -3), y: feetY - 1,
      vx: (i % 2 ? 1 : -1) * (12 + Math.random() * 18), vy: -8 - Math.random() * 10,
      life: 0.35, max: 0.35, color: '#f5c48f', size: 1, ground: true,
    }));
  } else if (ev === 'coin') {
    burst(fx, 5, () => ({
      x: p.x + 12, y: p.y + 4, vx: (Math.random() - 0.3) * 50, vy: -20 - Math.random() * 30,
      life: 0.4, max: 0.4, color: Math.random() < 0.5 ? '#ffd36e' : '#fff6c8', size: 1, ground: false,
    }));
  } else if (ev === 'hit' || ev === 'over' || ev === 'shield') {
    fx.shake = ev === 'shield' ? 0.15 : 0.3;
    burst(fx, 12, (i) => {
      const a = (i / 12) * Math.PI * 2;
      return {
        x: p.x + 8, y: p.y + 8, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
        life: 0.45, max: 0.45, color: ev === 'shield' ? '#7fc8f0' : '#ff6f9a', size: 2, ground: false,
      };
    });
  } else if (ev.startsWith('power') || ev.startsWith('card:') || ev === 'combo' || ev === 'level') {
    burst(fx, 10, (i) => {
      const a = (i / 10) * Math.PI * 2;
      return {
        x: p.x + 8, y: p.y + 6, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 10,
        life: 0.6, max: 0.6, color: ['#ffd36e', '#ff9fbf', '#c9b8ff'][i % 3], size: 1, ground: false,
      };
    });
  }
}

// Ground particles drift back with the ground; others just fly.
export function updateFx(fx, dt, speed) {
  fx.shake = Math.max(0, fx.shake - dt);
  for (const q of fx.particles) {
    q.life -= dt;
    q.x += (q.vx - (q.ground ? speed : speed * 0.3)) * dt;
    q.y += q.vy * dt;
    q.vy += (q.ground ? 60 : 120) * dt;
  }
  fx.particles = fx.particles.filter((q) => q.life > 0);
}

// Screen shake offset in logical pixels, fading as it ends.
export function shakeOffset(fx) {
  if (fx.shake <= 0) return { x: 0, y: 0 };
  const m = 3 * (fx.shake / 0.3);
  return { x: Math.round((Math.random() * 2 - 1) * m), y: Math.round((Math.random() * 2 - 1) * m) };
}
