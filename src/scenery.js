// Pure helpers for the scrolling background, kept separate so they can be tested.

// Positive modulo, so scrolled positions wrap cleanly.
export function wrap(n, m) {
  return ((n % m) + m) % m;
}

// Top edge of a rolling hill at screen column x. Heights snap to even rows
// so the silhouette looks stepped and pixel-made.
export function hillTop(x, scroll, base, amp, period) {
  const t = (x + scroll) / period;
  const wave = 0.5 + 0.25 * Math.sin(t) + 0.25 * Math.sin(t * 0.47 + 1.3);
  const top = Math.round(base - amp * wave);
  return top - (top % 2);
}

// Layers farther away scroll slower than the ground.
export const PARALLAX = { clouds: 0.12, hillFar: 0.25, hillNear: 0.5, ground: 1 };

// Day and night: the sky turns over once every DAY_CYCLE px of travel.
export const DAY_CYCLE = 8000;

const smooth = (t) => t * t * (3 - 2 * t);

// 0 in full day, 1 in deep night, easing through dusk and dawn.
export function nightness(distance) {
  const p = wrap(distance / DAY_CYCLE, 1);
  if (p < 0.45) return 0;
  if (p < 0.58) return smooth((p - 0.45) / 0.13);
  if (p < 0.88) return 1;
  return 1 - smooth((p - 0.88) / 0.12);
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

// Blend two #rrggbb colours. t is rounded to eighths so the sky changes in
// small visible steps, like an old palette swap.
export function mixColor(a, b, t) {
  const q = Math.round(Math.min(1, Math.max(0, t)) * 8) / 8;
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * q).toString(16).padStart(2, '0')).join('')}`;
}

// Star positions in the sky, the same every time (a small integer hash).
export function starField(count, width, height) {
  const stars = [];
  let h = 2166136261;
  const next = () => {
    h = Math.imul(h ^ (h >>> 13), 16777619) >>> 0;
    h = (h + 0x6d2b79f5) >>> 0;
    return (h % 10007) / 10007;
  };
  for (let i = 0; i < count; i++) {
    stars.push({ x: Math.floor(next() * width), y: Math.floor(next() * height), big: next() < 0.15, twinkle: next() * 6 });
  }
  return stars;
}
