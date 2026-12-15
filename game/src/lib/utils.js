export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt))
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a)
export const choice = (arr) => arr[(Math.random() * arr.length) | 0]
export const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz)
export const pad2 = (n) => String(n).padStart(2, '0')
export const normalize = (x, z) => {
  const l = Math.hypot(x, z) || 1
  return { x: x / l, z: z / l }
}
export const round1 = (n) => Math.round(n * 10) / 10
// `?touch=1` forces the on-screen controls on a desktop browser.
export const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  (navigator.maxTouchPoints > 0 ||
    'ontouchstart' in window ||
    window.matchMedia?.('(pointer: coarse)').matches ||
    new URLSearchParams(window.location.search).has('touch'))
