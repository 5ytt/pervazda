export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (t) => t * t * (3 - 2 * t);
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map();
export function hex(h) {
  let c = cache.get(h);
  if (!c) {
    const n = parseInt(h.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    cache.set(h, c);
  }
  return c;
}
export function mix(a, b, t) {
  const A = Array.isArray(a) ? a : hex(a);
  const B = Array.isArray(b) ? b : hex(b);
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
}
export function css(c, alpha = 1) {
  const C = Array.isArray(c) ? c : hex(c);
  return `rgba(${C[0] | 0},${C[1] | 0},${C[2] | 0},${alpha})`;
}

export const fmt = (n) => {
  n = Math.floor(n);
  if (n >= 10000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',') + 'B';
  return n.toLocaleString('tr-TR');
};
