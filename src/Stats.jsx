import { useCallback, useEffect, useMemo, useState } from 'react'
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { collection, deleteDoc, doc, getCountFromServer, getDocs, getFirestore, limit, orderBy, query } from 'firebase/firestore'
import { app } from './firebase'
import { OWNER_KEY, SECTIONS } from './visits'
import './Stats.base.css'
import './Stats.css'

// Saeed's private visitor page, at /#stats. Linked from nowhere. Sign in with Google; the
// database only lets saeedhareez@gmail.com read visits, and anyone else is signed straight out.
const auth = getAuth(app)
const db = getFirestore(app)
const DAY = 864e5
const RANGES = [['today', 'Today'], ['7', '7 days'], ['30', '30 days'], ['all', 'All time']]

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime() }
function since(range) {
  if (range === 'today') return startOfDay(Date.now())
  if (range === 'all') return 0
  return startOfDay(Date.now()) - (Number(range) - 1) * DAY
}

function duration(s) {
  if (s == null) return '–'
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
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

function tally(rows, key, max = 8) {
  const m = new Map()
  for (const r of rows) {
    const ks = [].concat(key(r) ?? [])
    for (const k of ks) if (k) m.set(k, (m.get(k) || 0) + 1)
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, max)
}

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0)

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

// A ranked list with a bar behind each row. `onPick` makes rows clickable (filters).
function Bars({ title, items, total, empty, unit = '', onPick, picked, percent }) {
  const top = percent ? 100 : items[0]?.[1] || 1
  return (
    <section className="st-card">
      <h2>{title}</h2>
      {items.length === 0 ? <p className="st-empty">{empty}</p> : (
        <ol className="st-bars">
          {items.map(([k, n]) => {
            const v = percent ? pct(n, total) : n
            const Row = onPick ? 'button' : 'div'
            return (
              <li key={k}>
                <Row
                  className={`st-row ${picked === k ? 'on' : ''}`}
                  {...(onPick ? { type: 'button', onClick: () => onPick(k), title: `Show only ${k}` } : {})}
                >
                  <span className="st-bar" style={{ width: `${Math.max(2, (v / top) * 100)}%` }} />
                  <span className="st-label">{k}</span>
                  <span className="st-n">{percent ? `${v}%` : n}{unit}</span>
                </Row>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

// Visits per day for the last 30 days; days inside the chosen range are lit.
function Daily({ rows, from }) {
  const [tip, setTip] = useState(null)
  const days = useMemo(() => {
    const today = startOfDay(Date.now())
    const list = Array.from({ length: 30 }, (_, i) => ({ t: today - (29 - i) * DAY, n: 0 }))
    for (const r of rows) {
      const t = r.at?.toDate().getTime()
      if (t == null) continue
      const i = 29 - Math.floor((today - startOfDay(t)) / DAY)
      if (i >= 0 && i < 30) list[i].n += 1
    }
    return list
  }, [rows])
  const max = Math.max(1, ...days.map((d) => d.n))
  const fmt = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  return (
    <section className="st-card st-daily">
      <div className="st-daily-head">
        <h2>Visits per day</h2>
        <span className="st-muted">last 30 days · busiest {max}</span>
      </div>
      <div className="st-chart" onMouseLeave={() => setTip(null)}>
        {days.map((d, i) => (
          <div
            key={d.t}
            className={`st-col ${d.t >= from ? 'in' : ''}`}
            onMouseEnter={() => setTip(i)}
            onFocus={() => setTip(i)}
            tabIndex={0}
            aria-label={`${fmt(d.t)}: ${d.n} ${d.n === 1 ? 'visit' : 'visits'}`}
          >
            <span style={{ height: `${d.n ? Math.max(4, (d.n / max) * 100) : 0}%` }} />
            {tip === i && <em className="st-tip">{fmt(d.t)} · <b>{d.n}</b> {d.n === 1 ? 'visit' : 'visits'}</em>}
          </div>
        ))}
      </div>
      <div className="st-axis"><span>{fmt(days[0].t)}</span><span>{fmt(days[15].t)}</span><span>Today</span></div>
    </section>
  )
}

export default function Stats() {
  const [user, setUser] = useState(undefined)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [range, setRange] = useState('7')
  const [country, setCountry] = useState(null)

  useEffect(() => {
    // development only: /?demo#stats shows the signed-in page with sample visits
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
      const places = [['Jakarta', 'Indonesia', 'ID'], ['Riyadh', 'Saudi Arabia', 'SA'], ['Nairobi', 'Kenya', 'KE'], ['Geneva', 'Switzerland', 'CH'], ['Jakarta', 'Indonesia', 'ID'], ['Bandung', 'Indonesia', 'ID'], ['Lyon', 'France', 'FR']]
      const refs = ['linkedin.com', '', 'github.com', '', 'google.com']
      const names = SECTIONS.map(([n]) => n)
      const clickSets = [[], ['LinkedIn'], ['Details: JISR', 'Email'], [], ['Live: JISR', 'GitHub'], ['Played with tiles']]
      const rows = Array.from({ length: 64 }, (_, i) => {
        const [city, country, cc] = places[(i * 3) % places.length]
        const when = new Date(Date.now() - i * 9.7 * 3600e3)
        const reach = 1 + ((i * 5) % names.length)
        return {
          id: String(i), city, country, cc, device: i % 3 ? 'desktop' : 'phone', ref: refs[i % refs.length],
          ...(i % 3 ? { os: 'Windows', browser: 'Chrome', model: '', screen: '1920×1080' } : { os: 'Android', browser: i % 2 ? 'LinkedIn app' : 'Chrome', model: 'SM-A546E', screen: '412×915' }),
          secs: (i * 37) % 260 + 4, depth: Math.round((reach / names.length) * 100),
          sections: names.slice(0, reach), clicks: clickSets[i % clickSets.length], at: { toDate: () => when },
        }
      })
      setUser({ email: 'demo' })
      setData({ total: rows.length, rows })
      return undefined
    }
    return onAuthStateChanged(auth, setUser)
  }, [])

  const load = useCallback(() => {
    setBusy(true)
    setError('')
    const visits = collection(db, 'visits')
    Promise.all([
      getCountFromServer(visits),
      getDocs(query(visits, orderBy('at', 'desc'), limit(2000))),
    ]).then(([all, snap]) => {
      setData({ total: all.data().count, rows: snap.docs.map((d) => ({ id: d.id, ...d.data() })) })
    }).catch((e) => {
      // anyone but Saeed is signed straight back out and sees nothing more
      if (e.code === 'permission-denied') { signOut(auth); setError('No access.') } else setError(e.message)
    }).finally(() => setBusy(false))
  }, [])

  useEffect(() => {
    if (!user || user.email === 'demo') return
    try { localStorage.setItem(OWNER_KEY, '1') } catch { /* fine */ }
    load()
  }, [user, load])

  // remove a visit for good (e.g. one of Saeed's own); asks first
  const remove = async (r) => {
    const label = `${r.city ? `${r.city}, ` : ''}${r.country} · ${r.at?.toDate().toLocaleString() ?? ''}`
    if (!window.confirm(`Delete this visit?\n\n${label}\n\nThis can't be undone.`)) return
    try {
      if (user.email !== 'demo') await deleteDoc(doc(db, 'visits', r.id))
      setData((d) => ({ ...d, total: d.total - 1, rows: d.rows.filter((x) => x.id !== r.id) }))
    } catch (e) {
      setError(`Couldn't delete: ${e.message}`)
    }
  }

  const from = since(range)
  const rows = useMemo(() => (data?.rows ?? []).filter((r) => {
    const t = r.at?.toDate().getTime() ?? Date.now()
    return t >= from && (!country || r.country === country)
  }), [data, from, country])

  if (user === undefined) return <Shell><p className="st-loading">Loading…</p></Shell>

  if (!user) {
    return (
      <Shell>
        <div className="st-gate st-card">
          <img src="/favicon.svg" alt="" width="56" height="56" />
          <button
            type="button"
            className="btn btn-light st-google"
            onClick={() => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => setError(e.message))}
          >
            <GoogleMark /> Sign in with Google
          </button>
          {error && <p className="st-error">{error}</p>}
        </div>
      </Shell>
    )
  }

  const n = rows.length
  const timed = rows.filter((r) => typeof r.secs === 'number')
  const avg = timed.length ? Math.round(timed.reduce((a, r) => a + r.secs, 0) / timed.length) : null
  const engaged = timed.filter((r) => r.secs >= 30).length
  const toEnd = rows.filter((r) => r.sections?.includes('Contact') || r.depth >= 90).length
  const clicked = rows.filter((r) => r.clicks?.length).length
  const reach = SECTIONS.map(([s]) => [s, rows.filter((r) => r.sections?.includes(s)).length])
  const phones = rows.filter((r) => r.device === 'phone').length
  const rangeName = RANGES.find(([k]) => k === range)[1].toLowerCase()

  return (
    <Shell>
      <div className="st-wrap">
        <header className="st-head">
          <div className="st-title">
            <img src="/favicon.svg" alt="" width="40" height="40" />
            <div>
              <h1>Visitors</h1>
              <p className="st-muted">{data ? `${data.total} visits since 3 Dec 2026` : 'Loading…'}</p>
            </div>
          </div>
          <div className="st-actions">
            <button type="button" className="st-icon" onClick={load} disabled={busy || user.email === 'demo'} title="Refresh" aria-label="Refresh">
              <span className={busy ? 'spin' : ''}>↻</span>
            </button>
            <a className="st-icon" href="/" title="Back to site" aria-label="Back to site">↗</a>
            <button type="button" className="st-icon" onClick={() => signOut(auth)} title="Sign out" aria-label="Sign out">⏻</button>
          </div>
        </header>

        <div className="st-filters">
          <div className="st-seg" role="tablist" aria-label="Time range">
            {RANGES.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={range === k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>
                {label}
              </button>
            ))}
          </div>
          {country && (
            <button type="button" className="st-chip" onClick={() => setCountry(null)}>
              {country} <span aria-hidden="true">✕</span>
            </button>
          )}
        </div>

        {error && <p className="st-error">{error}</p>}

        <div className="st-tiles">
          <div className="st-card st-tile">
            <span className="st-kicker">Visits</span>
            <span className="st-big">{data ? n : '–'}</span>
            <span className="st-sub">{rangeName}{country ? ` · ${country}` : ''}</span>
          </div>
          <div className="st-card st-tile">
            <span className="st-kicker">Avg. time on site</span>
            <span className="st-big">{data ? duration(avg) : '–'}</span>
            <span className="st-sub">{engaged} stayed 30s or more</span>
          </div>
          <div className="st-card st-tile">
            <span className="st-kicker">Read to the end</span>
            <span className="st-big">{data ? `${pct(toEnd, n)}%` : '–'}</span>
            <span className="st-sub">{toEnd} reached Contact</span>
          </div>
          <div className="st-card st-tile">
            <span className="st-kicker">Clicked something</span>
            <span className="st-big">{data ? `${pct(clicked, n)}%` : '–'}</span>
            <span className="st-sub">{clicked} of {n} visits</span>
          </div>
        </div>

        {data && <Daily rows={(data.rows || []).filter((r) => !country || r.country === country)} from={from} />}

        {data && n === 0 ? (
          <section className="st-card st-zero">
            <h2>Nothing here yet</h2>
            <p className="st-muted">
              {data.total === 0
                ? 'Each new visitor shows up here with their country, city, time on site and what they clicked.'
                : 'No visits in this range. Try a longer one.'}
            </p>
          </section>
        ) : data && (
          <>
            <div className="st-grid">
              <Bars title="How far they got" items={reach} total={n} percent empty="" />
              <Bars title="What they clicked" items={tally(rows, (r) => r.clicks)} empty="No clicks yet." />
              <Bars title="Countries" items={tally(rows, (r) => r.country)} empty="No countries yet." onPick={(k) => setCountry(country === k ? null : k)} picked={country} />
              <Bars title="Cities" items={tally(rows, (r) => r.city && `${r.city}${r.cc ? `, ${r.cc}` : ''}`)} empty="No cities yet." />
              <Bars title="Came from" items={tally(rows, (r) => r.ref || 'Direct or shared link')} empty="Nothing yet." />
              <Bars title={`Devices · ${pct(phones, n)}% phone`} items={tally(rows, (r) => (r.os ? `${r.browser} · ${r.os}` : r.device))} empty="Nothing yet." />
            </div>

            <section className="st-card">
              <div className="st-daily-head">
                <h2>Latest visits</h2>
                <span className="st-muted">{Math.min(50, n)} of {n}</span>
              </div>
              <ul className="st-latest">
                {rows.slice(0, 50).map((r) => (
                  <li key={r.id}>
                    <span className="st-cc">{r.cc || '··'}</span>
                    <div className="st-who">
                      <span className="st-place">{r.city ? `${r.city}, ` : ''}{r.country}</span>
                      <span className="st-meta">
                        {[
                          r.os ? `${r.browser} on ${r.model || r.os}` : r.device,
                          r.screen,
                          r.ref && `from ${r.ref}`,
                        ].filter(Boolean).join(' · ')}
                      </span>
                      {r.clicks?.length > 0 && (
                        <span className="st-clicks">{r.clicks.map((c) => <i key={c}>{c}</i>)}</span>
                      )}
                    </div>
                    <div className="st-how">
                      <span className="st-time">{duration(r.secs)}</span>
                      <span className="st-depth" title={`Scrolled ${r.depth ?? 0}%`}><span style={{ width: `${r.depth ?? 0}%` }} /></span>
                    </div>
                    <span className="st-when">
                      {ago(r.at?.toDate())}
                      <small>{r.at?.toDate().toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small>
                    </span>
                    <button type="button" className="st-del" onClick={() => remove(r)} title="Delete this visit" aria-label="Delete this visit">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        <p className="st-foot">One visit = one browser on one day · time counts only while the page is on screen · this browser is not counted</p>
      </div>
    </Shell>
  )
}
