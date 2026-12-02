// Counts a visit: once per browser per day, with the visitor's approximate country and city.
// No IP address or anything personal is stored. Runs after the page is idle and loads
// Firebase only then, so it never slows the page. Skipped on localhost, for automated
// browsers, and in Saeed's own browser (marked when he opens the stats page).
export const OWNER_KEY = 'visits-owner'
const DAY_KEY = 'visits-day'

export function countVisit() {
  if (typeof window === 'undefined' || navigator.webdriver) return
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return
  const today = new Date().toISOString().slice(0, 10)
  try {
    if (localStorage.getItem(OWNER_KEY)) return
    if (localStorage.getItem(DAY_KEY) === today) return
    localStorage.setItem(DAY_KEY, today)
  } catch { /* storage blocked: still count, may count twice */ }

  const run = async () => {
    let place = {}
    try {
      const r = await fetch('https://get.geojs.io/v1/ip/geo.json')
      if (r.ok) place = await r.json()
    } catch { /* blocked: record the visit without a place */ }
    const [{ app }, { getFirestore, addDoc, collection, serverTimestamp }] = await Promise.all([
      import('./firebase'), import('firebase/firestore'),
    ])
    let ref = ''
    try { ref = document.referrer ? new URL(document.referrer).hostname : '' } catch { /* bad referrer */ }
    if (ref === location.hostname) ref = ''
    await addDoc(collection(getFirestore(app), 'visits'), {
      at: serverTimestamp(),
      country: String(place.country || 'Unknown').slice(0, 60),
      cc: String(place.country_code || '').slice(0, 2),
      city: String(place.city || '').slice(0, 60),
      device: matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop',
      ref: ref.slice(0, 100),
    })
  }
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500))
  later(() => { run().catch(() => {}) })
}
