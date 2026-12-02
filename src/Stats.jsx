import { useCallback, useEffect, useState } from 'react'
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  collection, getCountFromServer, getDocs, getFirestore, limit, orderBy, query, where, Timestamp,
} from 'firebase/firestore'
import { app } from './firebase'
import { OWNER_KEY } from './visits'
import './Stats.css'

// Saeed's private visitor page, at /#stats. Linked from nowhere. Sign in with Google; the
// database only lets saeedhareez@gmail.com read visits, so anyone else sees nothing.
const auth = getAuth(app)
const db = getFirestore(app)

function tally(rows, key) {
  const m = new Map()
  for (const r of rows) {
    const k = key(r)
    if (k) m.set(k, (m.get(k) || 0) + 1)
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
}

function ago(date) {
  if (!date) return 'just now'
  const s = (Date.now() - date.getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

const Shell = ({ children }) => (
  <div className="stats">
    <div className="aurora" aria-hidden="true"><div className="aurora-spin"><i /><i /><i /><i /></div></div>
    <div className="tile-field" aria-hidden="true" />
    {children}
  </div>
)

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
)

function Bars({ title, items, empty }) {
  const top = items[0]?.[1] || 1
  return (
    <section className="st-card">
      <h2>{title}</h2>
      {items.length === 0 ? <p className="st-empty">{empty}</p> : (
        <ol className="st-bars">
          {items.map(([k, n]) => (
            <li key={k}>
              <span className="st-bar" style={{ width: `${(n / top) * 100}%` }} />
              <span className="st-label">{k}</span>
              <span className="st-n">{n}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default function Stats() {
  const [user, setUser] = useState(undefined)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // development only: /?demo#stats shows the signed-in page with sample visits
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
      const places = [['Jakarta', 'Indonesia', 'ID'], ['Riyadh', 'Saudi Arabia', 'SA'], ['Nairobi', 'Kenya', 'KE'], ['Geneva', 'Switzerland', 'CH'], ['Jakarta', 'Indonesia', 'ID'], ['Bandung', 'Indonesia', 'ID'], ['Lyon', 'France', 'FR']]
      const refs = ['linkedin.com', '', 'github.com', '', 'google.com']
      const rows = Array.from({ length: 23 }, (_, i) => {
        const [city, country, cc] = places[i % places.length]
        const when = new Date(Date.now() - i * 3.3 * 3600e3)
        return { id: String(i), city, country, cc, device: i % 3 ? 'desktop' : 'phone', ref: refs[i % refs.length], at: { toDate: () => when } }
      })
      setUser({ email: 'demo' })
      setData({ total: 23, week: 23, rows })
      return undefined
    }
    return onAuthStateChanged(auth, setUser)
  }, [])

  const load = useCallback(() => {
    setBusy(true)
    setError('')
    const visits = collection(db, 'visits')
    const week = Timestamp.fromMillis(Date.now() - 7 * 864e5)
    Promise.all([
      getCountFromServer(visits),
      getCountFromServer(query(visits, where('at', '>=', week))),
      getDocs(query(visits, orderBy('at', 'desc'), limit(500))),
    ]).then(([all, recent, snap]) => {
      setData({ total: all.data().count, week: recent.data().count, rows: snap.docs.map((d) => ({ id: d.id, ...d.data() })) })
    }).catch((e) => {
      setError(e.code === 'permission-denied' ? 'This account can’t see the visits. Sign in as saeedhareez@gmail.com.' : e.message)
    }).finally(() => setBusy(false))
  }, [])

  useEffect(() => {
    if (!user || user.email === 'demo') return
    try { localStorage.setItem(OWNER_KEY, '1') } catch { /* fine */ }
    load()
  }, [user, load])

  if (user === undefined) return <Shell><p className="st-loading">Loading…</p></Shell>

  if (!user) {
    return (
      <Shell>
        <div className="st-gate st-card">
          <img src="/favicon.svg" alt="" width="56" height="56" />
          <p className="st-kicker">Private</p>
          <h1>Visitors</h1>
          <p className="st-muted">Who has been looking at saeed-hareez.web.app, and from where.</p>
          <button
            type="button"
            className="btn btn-light st-google"
            onClick={() => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => setError(e.message))}
          >
            <GoogleMark /> Sign in with Google
          </button>
          {error && <p className="st-error">{error}</p>}
          <a className="st-link" href="/">← Back to site</a>
        </div>
      </Shell>
    )
  }

  const rows = data?.rows ?? []
  const today = new Date().toDateString()
  const todayCount = rows.filter((r) => r.at?.toDate().toDateString() === today).length
  const phones = rows.filter((r) => r.device === 'phone').length
  const countries = new Set(rows.map((r) => r.country).filter((c) => c && c !== 'Unknown')).size

  return (
    <Shell>
      <div className="st-wrap">
        <header className="st-head">
          <div className="st-title">
            <img src="/favicon.svg" alt="" width="40" height="40" />
            <div>
              <h1>Visitors</h1>
              <p className="st-muted">saeed-hareez.web.app</p>
            </div>
          </div>
          <div className="st-actions">
            <button type="button" className="btn" onClick={load} disabled={busy}>{busy ? 'Refreshing…' : '↻ Refresh'}</button>
            <a className="btn" href="/">Back to site</a>
            <button type="button" className="btn st-ghost" onClick={() => signOut(auth)} title={user.email}>Sign out</button>
          </div>
        </header>

        {error && <p className="st-error">{error}</p>}

        <div className="st-tiles">
          {[
            ['Total visits', data?.total],
            ['Last 7 days', data?.week],
            ['Today', data ? todayCount : undefined],
            ['Countries', data ? countries : undefined],
          ].map(([label, n]) => (
            <div className="st-card st-tile" key={label}>
              <span className="st-big">{n ?? '–'}</span>
              <span className="st-kicker">{label}</span>
            </div>
          ))}
        </div>

        {data && data.total === 0 ? (
          <section className="st-card st-zero">
            <h2>No visits yet</h2>
            <p className="st-muted">Counting started on 3 Dec 2026. Each new visitor shows up here with their country and city. Share your link and check back.</p>
          </section>
        ) : (
          <>
            <div className="st-grid">
              <Bars title="Top countries" items={tally(rows, (r) => r.country)} empty="No countries yet." />
              <Bars title="Top cities" items={tally(rows, (r) => r.city && `${r.city}${r.cc ? `, ${r.cc}` : ''}`)} empty="No cities yet." />
              <Bars title="Came from" items={tally(rows, (r) => r.ref || 'Direct / link')} empty="Nothing yet." />
              <section className="st-card">
                <h2>Devices</h2>
                {rows.length === 0 ? <p className="st-empty">Nothing yet.</p> : (
                  <>
                    <div className="st-split">
                      <span style={{ width: `${(phones / rows.length) * 100}%` }} />
                    </div>
                    <p className="st-legend">
                      <span><i className="ph" /> Phone {Math.round((phones / rows.length) * 100)}%</span>
                      <span><i className="dk" /> Desktop {100 - Math.round((phones / rows.length) * 100)}%</span>
                    </p>
                  </>
                )}
              </section>
            </div>

            <section className="st-card">
              <h2>Latest visits</h2>
              {rows.length === 0 ? <p className="st-empty">Nothing yet.</p> : (
                <ul className="st-latest">
                  {rows.slice(0, 50).map((r) => (
                    <li key={r.id}>
                      <span className="st-cc">{r.cc || '··'}</span>
                      <span className="st-place">{r.city ? `${r.city}, ` : ''}{r.country}</span>
                      <span className="st-meta">{r.device}{r.ref ? ` · ${r.ref}` : ''}</span>
                      <span className="st-when" title={r.at?.toDate().toLocaleString()}>{ago(r.at?.toDate())}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
        <p className="st-foot">One visit = one browser on one day. Lists cover the latest {rows.length} visits. This browser is not counted.</p>
      </div>
    </Shell>
  )
}
