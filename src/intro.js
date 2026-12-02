// Opening animation for the hero. Three candidates are being compared:
//   fill — the aurora blooms in, the headline sharpens out of the glow, the 140+ widget fills
//          with light and counts up, then the tiles drop
//   pour — a stream of light pours into the glass box and splashes; the tiles fall from it
//   ink  — the headline bleeds in like ink spreading in water
// Chosen with ?intro=fill|pour|ink (local preview has a picker). It plays once, a click or
// Esc skips it, and it never plays with reduced motion.
export const INTROS = ['fill', 'pour', 'ink']
const LENGTH = { fill: 1900, pour: 2000, ink: 1800 }

export function introName() {
  if (typeof window === 'undefined') return null
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null
  const q = new URLSearchParams(window.location.search).get('intro')
  return INTROS.includes(q) ? q : null
}

// Puts `intro intro-<name>` on <html> for the length of the animation.
export function startIntro() {
  const name = introName()
  if (!name) return null
  const html = document.documentElement
  html.classList.add('intro', `intro-${name}`)
  const end = () => {
    html.classList.remove('intro', `intro-${name}`)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('pointerdown', end)
  }
  const onKey = (e) => { if (e.key === 'Escape') end() }
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', end, { once: true })
  setTimeout(end, LENGTH[name])
  return name
}

// How long the physics should wait before dropping the tiles, so they arrive at the right beat.
export function tileDelay() {
  const c = document.documentElement.classList
  if (c.contains('intro-pour')) return 900
  if (c.contains('intro-fill')) return 1100
  return 0
}
