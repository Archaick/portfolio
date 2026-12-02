// Opening animation for the hero. Three candidates are being compared:
//   fill — a wave of liquid light rises up the whole screen, revealing the hero behind it
//   pour — a stream of light falls onto the page and its splash spreads over the whole hero
//   ink  — an ink drop blooms and spreads across the screen, uncovering the hero
// Each is one full-screen layer (IntroVeil) over the hero; the tiles drop once it clears.
// Chosen with ?intro=fill|pour|ink (local preview has a picker). It plays once, a click or
// Esc skips it, and it never plays with reduced motion.
export const INTROS = ['fill', 'pour', 'ink']
const LENGTH = { fill: 1700, pour: 1900, ink: 1800 }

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
  if (c.contains('intro-pour')) return 1000
  if (c.contains('intro-fill')) return 1000
  if (c.contains('intro-ink')) return 900
  return 0
}
