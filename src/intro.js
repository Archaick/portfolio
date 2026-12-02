// Opening animation for the hero ("pour"): a stream of light falls onto the page and its
// splash spreads until the whole hero is uncovered. One full-screen layer (IntroVeil in
// App.jsx, styled in Intro.css) does all of it.
//
// It never holds anyone up: it plays once per visit (not on every reload or page return),
// any click, tap, scroll or key skips it, and it never plays with reduced motion.
// ?intro in the address forces it to play again (handy for checking it).
const LENGTH = 3000 // keep in step with Intro.css
const SEEN = 'intro-seen'
let done = true
const waiting = []

function shouldPlay() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  if (new URLSearchParams(window.location.search).has('intro')) return true
  try { return !sessionStorage.getItem(SEEN) } catch { return true }
}

// Puts `intro` on <html> for the length of the animation.
export function startIntro() {
  if (!shouldPlay()) return false
  try { sessionStorage.setItem(SEEN, '1') } catch { /* private mode: just play */ }
  done = false
  const html = document.documentElement
  html.classList.add('intro')
  const skips = ['pointerdown', 'keydown', 'wheel', 'touchmove']
  let timer = 0
  const end = () => {
    if (done) return
    done = true
    clearTimeout(timer)
    html.classList.remove('intro')
    skips.forEach((e) => window.removeEventListener(e, end))
    waiting.splice(0).forEach((fn) => fn())
  }
  skips.forEach((e) => window.addEventListener(e, end, { passive: true }))
  timer = setTimeout(end, LENGTH)
  return true
}

// Runs fn once the intro has cleared (straight away if there is none). The hero's skill
// tiles wait on this, so the two animations never run at the same time.
export function afterIntro(fn) {
  if (done) fn()
  else waiting.push(fn)
}
