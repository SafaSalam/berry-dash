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
