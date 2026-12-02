// Counts a visit: once per browser per day, with the visitor's approximate country and city,
// how long they actually looked at the page, which sections they reached and which links or
// buttons they pressed. No IP address or anything personal is stored.
//
// It talks to Firestore's REST endpoint directly (a few small requests, no SDK), so ordinary
// visitors never download Firebase. firestore.rules decide what may be written: a visit can be
// created once and afterwards only these counters may grow.
// Skipped on localhost, for automated browsers, and in Saeed's own browser (marked when he
// opens the stats page).
export const OWNER_KEY = 'visits-owner'
const STATE_KEY = 'visits-state'
const BASE = 'https://firestore.googleapis.com/v1/projects/saeed-hareez/databases/(default)/documents'
const KEY = 'AIzaSyDqOtqKfPtvEdimn9mLIP8HonnM-2V1JLg'
const MAX_SECS = 4 * 3600

// The parts of the page whose arrival we note, in page order.
export const SECTIONS = [
  ['Hero', '.hero'], ['Impact', '#impact'], ['Projects', '#work'], ['Partnerships', '#work + section'],
  ['On the ground', '#journey'], ['Experience', '.two-col'], ['Contact', '#contact'],
]

// Which browser and system, and the phone model where the browser tells us (Chrome on
// Android does; iPhones never do). Enough to tell your own visits apart, nothing personal.
async function deviceInfo() {
  const ua = navigator.userAgent
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X/.test(ua) ? 'Mac'
      : /Linux/.test(ua) ? 'Linux' : 'Other'
  const browser = /LinkedInApp/.test(ua) ? 'LinkedIn app' : /FBAN|FBAV/.test(ua) ? 'Facebook app'
    : /Instagram/.test(ua) ? 'Instagram app' : /WhatsApp/.test(ua) ? 'WhatsApp'
      : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
        : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Other'
  let model = ''
  try { model = (await navigator.userAgentData?.getHighEntropyValues(['model']))?.model || '' } catch { /* not offered */ }
  if (!model) model = (ua.match(/Android [\d.]+; ([^;)]+)\)/)?.[1] || '').trim()
  if (model === 'K') model = '' // the reduced user agent hides the model
  return { os, browser, model: model.slice(0, 40), screen: `${screen.width}×${screen.height}` }
}

const str = (s) => ({ stringValue: s })
const int = (n) => ({ integerValue: String(n) })
const arr = (a) => ({ arrayValue: a.length ? { values: a.map(str) } : {} })

// What a pressed link or button means, or null for things not worth noting.
function labelFor(el) {
  if (el.matches('.pg-tile, .pg-orb')) return 'Played with tiles'
  const a = el.closest('a, button')
  if (!a) return null
  const href = a.getAttribute('href') || ''
  const project = a.closest('.project')?.querySelector('h3')?.textContent
  if (href.startsWith('mailto:')) return 'Email'
  if (href.includes('linkedin.com')) return 'LinkedIn'
  if (href.includes('github.com')) return 'GitHub'
  if (project && a.matches('a')) return `Live: ${project}`
  if (project && a.matches('.more') && a.getAttribute('aria-expanded') === 'false') return `Details: ${project}`
  if (a.matches('.pg-again')) return 'Drop again'
  return null
}

export function countVisit() {
  if (typeof window === 'undefined') return
  const testing = import.meta.env.DEV && new URLSearchParams(location.search).has('track')
  if (['localhost', '127.0.0.1'].includes(location.hostname) && !testing) return
  const today = new Date().toISOString().slice(0, 10)
  let s = null
  if (navigator.webdriver && !testing) return
  try {
    if (localStorage.getItem(OWNER_KEY) && !testing) return
    s = JSON.parse(localStorage.getItem(STATE_KEY) || 'null')
  } catch { /* storage blocked */ }
  // a second page load on the same day carries on the same visit
  const fresh = !s || s.day !== today
  if (fresh) {
    const id = (crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now()).replace(/-/g, '').slice(0, 24)
    s = { day: today, id, secs: 0, depth: 0, sections: [], clicks: [] }
  }
  const save = () => { try { localStorage.setItem(STATE_KEY, JSON.stringify(s)) } catch { /* fine */ } }
  save()

  let created = !fresh
  let sent = ''
  const fields = () => ({ secs: int(s.secs), depth: int(s.depth), sections: arr(s.sections), clicks: arr(s.clicks) })

  // push the counters if they changed (keepalive lets it finish while the tab closes)
  const flush = () => {
    if (!created) return
    const body = JSON.stringify({ fields: fields() })
    if (body === sent) return
    sent = body
    const mask = ['secs', 'depth', 'sections', 'clicks'].map((f) => `updateMask.fieldPaths=${f}`).join('&')
    fetch(`${BASE}/visits/${s.id}?${mask}&currentDocument.exists=true&key=${KEY}`, {
      method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json' }, body,
    }).catch(() => {})
  }

  // time actually spent looking at the page
  setInterval(() => {
    if (document.visibilityState === 'visible' && s.secs < MAX_SECS) { s.secs += 1; save() }
  }, 1000)
  setInterval(flush, 15000)
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush() })
  addEventListener('pagehide', flush)

  // how far down they got, and which sections they reached
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight
    const d = h > 0 ? Math.min(100, Math.round((scrollY / h) * 100)) : 100
    if (d > s.depth) { s.depth = d; save() }
  }
  addEventListener('scroll', onScroll, { passive: true })
  const watch = () => {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const name = e.target.dataset.visitSection
        if (!s.sections.includes(name)) {
          s.sections = SECTIONS.map(([n]) => n).filter((n) => n === name || s.sections.includes(n))
          save()
        }
        io.unobserve(e.target)
      }
    }, { threshold: 0.25 })
    for (const [name, sel] of SECTIONS) {
      const el = document.querySelector(sel)
      if (el) { el.dataset.visitSection = name; io.observe(el) }
    }
  }

  // what they pressed (each thing once)
  addEventListener('pointerdown', (e) => {
    const label = e.target instanceof Element && labelFor(e.target)
    if (label && !s.clicks.includes(label) && s.clicks.length < 20) {
      s.clicks.push(label.slice(0, 40))
      save()
      flush()
    }
  }, { capture: true, passive: true })

  const run = async () => {
    watch()
    onScroll()
    if (created) return
    let place = {}
    try {
      const r = await fetch('https://get.geojs.io/v1/ip/geo.json')
      if (r.ok) place = await r.json()
    } catch { /* blocked: record the visit without a place */ }
    let ref = ''
    try { ref = document.referrer ? new URL(document.referrer).hostname : '' } catch { /* bad referrer */ }
    if (ref === location.hostname) ref = ''
    const dev = await deviceInfo()
    const doc = {
      name: `projects/saeed-hareez/databases/(default)/documents/visits/${s.id}`,
      fields: {
        country: str(String(place.country || 'Unknown').slice(0, 60)),
        cc: str(String(place.country_code || '').slice(0, 2)),
        city: str(String(place.city || '').slice(0, 60)),
        device: str(matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop'),
        ref: str(ref.slice(0, 100)),
        os: str(dev.os), browser: str(dev.browser), model: str(dev.model), screen: str(dev.screen),
        ...fields(),
      },
    }
    const r = await fetch(`${BASE}:commit?key=${KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: [{
          update: doc, currentDocument: { exists: false },
          updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
        }],
      }),
    })
    if (r.ok) { created = true; sent = JSON.stringify({ fields: fields() }) }
  }
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500))
  later(() => { run().catch(() => {}) })
}
