// Where the first screen's Earth and Sun stand, in pixels. Shared by the light drawn at once with
// the page (Dawn.jsx) and by the 3D Earth that takes its place, so that one fades into the other.
const HALF = Math.tan((16 * Math.PI) / 180) // half the camera's height of view
export const PAST = 0.015 // how far the risen Sun stands past the Earth's edge, in radians
export const TILT = 2.05 // where on the edge: up and to the left

export function fitHero(w, h) {
  const narrow = w < 900
  const head = document.querySelector('.hero h1')
  const words = head ? head.getBoundingClientRect().top + window.scrollY : h * 0.5
  const sunY = narrow ? 104 : Math.max(112, h * 0.165)
  // r: from the Earth's middle to its edge; the Sun, Saudi Arabia and Jakarta stay clear of the words
  const r = narrow ? Math.max(150, Math.min(w * 0.72, (words - 46 - sunY) / 0.6)) : Math.min(h * 0.74, w * 0.36)
  const lens = h / (2 * HALF)
  const dist = Math.hypot(1, lens / r)
  const cx = w * (narrow ? 0.5 : 0.7)
  const cy = sunY + 0.89 * r
  const out = lens * Math.tan(Math.asin(1 / dist) + PAST)
  return { narrow, r, dist, lens, cx, cy, sun: [cx + out * Math.cos(TILT), cy - out * Math.sin(TILT)] }
}
