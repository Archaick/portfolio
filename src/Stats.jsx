import { useEffect, useState } from 'react'
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  collection, getCountFromServer, getDocs, getFirestore, limit, orderBy, query, where, Timestamp,
} from 'firebase/firestore'
import { app } from './firebase'
import { OWNER_KEY } from './visits'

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
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
}

export default function Stats() {
  const [user, setUser] = useState(undefined)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  useEffect(() => {
    if (!user) return
    try { localStorage.setItem(OWNER_KEY, '1') } catch { /* fine */ }
    const visits = collection(db, 'visits')
    const week = Timestamp.fromMillis(Date.now() - 7 * 864e5)
    Promise.all([
      getCountFromServer(visits),
      getCountFromServer(query(visits, where('at', '>=', week))),
      getDocs(query(visits, orderBy('at', 'desc'), limit(500))),
    ]).then(([all, recent, snap]) => {
      setData({ total: all.data().count, week: recent.data().count, rows: snap.docs.map((d) => d.data()) })
    }).catch((e) => setError(e.code === 'permission-denied' ? 'This account cannot see the visits.' : e.message))
  }, [user])

  const box = { maxWidth: 720, margin: '0 auto', padding: '48px 20px', color: '#eceaff', font: '15px/1.6 system-ui, sans-serif' }
  if (user === undefined) return <div style={box}>Loading…</div>
  if (!user) {
    return (
      <div style={box}>
        <h1>Visitors</h1>
        <button className="btn btn-light" onClick={() => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => setError(e.message))}>
          Sign in with Google
        </button>
        {error && <p>{error}</p>}
      </div>
    )
  }

  const rows = data?.rows ?? []
  const list = (title, items) => (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ fontSize: 17 }}>{title}</h2>
      <ol style={{ paddingLeft: 20 }}>{items.map(([k, n]) => <li key={k}>{k} — {n}</li>)}</ol>
    </section>
  )
  return (
    <div style={box}>
      <h1>Visitors</h1>
      <p style={{ opacity: 0.7 }}>
        Signed in as {user.email} · <button className="btn" onClick={() => signOut(auth)}>Sign out</button> · <a href="/" style={{ color: '#c8bfff' }}>Back to site</a>
      </p>
      {error && <p>{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          <p style={{ fontSize: 20 }}>
            <strong>{data.total}</strong> visits in total · <strong>{data.week}</strong> in the last 7 days
          </p>
          <p style={{ opacity: 0.6, fontSize: 13 }}>One visit = one browser on one day. Lists below cover the latest {rows.length}.</p>
          {list('Top countries', tally(rows, (r) => r.country))}
          {list('Top cities', tally(rows, (r) => r.city && `${r.city}, ${r.cc}`))}
          {list('Came from', tally(rows, (r) => r.ref))}
          <section style={{ marginTop: 28 }}>
            <h2 style={{ fontSize: 17 }}>Latest visits</h2>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {rows.slice(0, 50).map((r, i) => (
                <li key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.08)', padding: '6px 0' }}>
                  {r.at?.toDate().toLocaleString()} · {r.city ? `${r.city}, ` : ''}{r.country} · {r.device}{r.ref ? ` · from ${r.ref}` : ''}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
