import { useEffect, useMemo, useRef, useState } from 'react'
import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature, merge } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'
import { MEMBERS, PHASES, PLEDGE, SIGNED, UN_MEMBERS, WORLD_POP } from './campaignData'
import './CampaignSite.css'

// The interactive heart of an advocacy campaign's website, as a concept with demo data:
// where every country stands on a (fictional) pledge and how that changed month by month,
// a country check, sharing and a data download; and a street that shows what happens in a
// town at the moment of an attack, weeks after and years after. Unbranded on purpose.

// ---------- the map, drawn once ----------
const W = 960
const H = 470
const LEAVE_OUT = new Set(['Antarctica', 'Fr. S. Antarctic Lands'])
const COUNTRIES = (() => {
  const geoms = world.objects.countries.geometries
  const parts = ['376', '275'] // historic Palestine as one shape, as on the Tadarus globe
  const palestine = { type: 'Feature', properties: { name: 'Palestine' }, geometry: merge(world, geoms.filter((g) => parts.includes(g.id))) }
  return [
    ...feature(world, { type: 'GeometryCollection', geometries: geoms.filter((g) => !parts.includes(g.id)) }).features,
    palestine,
  ].filter((f) => !LEAVE_OUT.has(f.properties.name))
})()
const projection = geoEqualEarth().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'FeatureCollection', features: COUNTRIES })
const path = geoPath(projection)
const SHAPES = COUNTRIES.map((f) => ({ name: f.properties.name, d: path(f) })).filter((s) => s.d)
const NAMES = SHAPES.map((s) => s.name).sort((a, b) => a.localeCompare(b))
const DOTS = MEMBERS.map(([city, at]) => ({ city, xy: projection(at) }))
const SIGNED_ON = new Map(SIGNED.map(([name, month, pop]) => [name, { month, pop }]))

// every month from the first signatures to now
const MONTHS = (() => {
  const out = []
  for (let y = 2022, m = 11; y < 2026 || (y === 2026 && m <= 12); m === 12 ? (y++, m = 1) : m++) out.push(`${y}-${String(m).padStart(2, '0')}`)
  return out
})()
const NAMED = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthText = (ym) => `${NAMED[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`

function monthFromHash() {
  const m = /^#campaign\?m=(\d{4}-\d{2})$/.exec(location.hash)
  return m && MONTHS.includes(m[1]) ? m[1] : null
}

export function WorldMap() {
  const [at, setAt] = useState(() => MONTHS.indexOf(monthFromHash() ?? MONTHS.at(-1)))
  const [playing, setPlaying] = useState(false)
  const [layers, setLayers] = useState({ signed: true, not: true, members: true })
  const [selected, setSelected] = useState(null)
  const [hover, setHover] = useState(null)
  const [query, setQuery] = useState('')
  const [note, setNote] = useState('')
  const reduceMotion = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, [])
  const month = MONTHS[at]

  // a shared link opens the map at its month
  useEffect(() => {
    if (monthFromHash()) document.getElementById('campaign')?.scrollIntoView({ block: 'start' })
  }, [])

  useEffect(() => {
    if (!playing) return undefined
    const id = setInterval(() => {
      setAt((i) => {
        if (i >= MONTHS.length - 1) { setPlaying(false); return i }
        return i + 1
      })
    }, 130)
    return () => clearInterval(id)
  }, [playing])

  const play = () => {
    if (playing) { setPlaying(false); return }
    if (reduceMotion) { setAt(MONTHS.length - 1); return }
    if (at >= MONTHS.length - 1) setAt(0)
    setPlaying(true)
  }

  const signedNow = SIGNED.filter(([, m]) => m <= month)
  const states = signedNow.length
  const people = signedNow.reduce((n, [, , pop]) => n + pop, 0)
  const isSigned = (name) => (SIGNED_ON.get(name)?.month ?? '9999') <= month

  const say = (msg) => {
    setNote(msg)
    setTimeout(() => setNote(''), 2200)
  }
  const check = (e) => {
    e.preventDefault()
    const q = query.trim().toLowerCase()
    const hit = NAMES.find((n) => n.toLowerCase() === q) || NAMES.find((n) => n.toLowerCase().startsWith(q))
    if (hit) { setSelected(hit); setQuery(hit) } else say('No country by that name')
  }
  const share = async () => {
    const link = `${location.origin}${location.pathname}#campaign?m=${month}`
    try { await navigator.clipboard.writeText(link); say('Link copied: it opens the map at ' + monthText(month)) } catch { say(link) }
  }
  const download = () => {
    const rows = [['country', 'status', 'signed'], ...NAMES.map((n) => [n, isSigned(n) ? 'signed' : 'not yet signed', isSigned(n) ? SIGNED_ON.get(n).month : ''])]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `pledge-status-${month}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    say('Data downloaded as CSV')
  }

  const shown = selected || hover
  const info = shown && (isSigned(shown)
    ? { kind: 'signed', text: `Signed the ${PLEDGE} in ${monthText(SIGNED_ON.get(shown).month)}. The next step: what it has done to put it into practice.` }
    : { kind: 'not', text: `Has not signed the ${PLEDGE} yet. Citizens can write to their representatives from the Take Action page.` })

  return (
    <div className="cs-map">
      <div className="cs-figures" aria-live="polite">
        <div><b>{Math.round((states / UN_MEMBERS) * 100)}%</b><span>of UN member states have signed ({states})</span></div>
        <div><b>{Math.round((people / WORLD_POP) * 100)}%</b><span>of the world’s people live in them</span></div>
      </div>

      <form className="cs-check" onSubmit={check}>
        <label htmlFor="cs-country">Where does your country stand?</label>
        <div>
          <input id="cs-country" list="cs-names" value={query} onChange={(e) => {
            setQuery(e.target.value)
            if (NAMES.includes(e.target.value)) setSelected(e.target.value)
          }} placeholder="Type a country" autoComplete="off" />
          <datalist id="cs-names">{NAMES.map((n) => <option key={n} value={n} />)}</datalist>
          <button type="submit">Check</button>
        </div>
      </form>

      <div className="cs-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`World map: ${states} countries had signed by ${monthText(month)}.`} onPointerLeave={() => setHover(null)}>
          {SHAPES.map((s) => {
            const on = isSigned(s.name)
            const cls = ['cs-c', on ? layers.signed && 'signed' : layers.not && 'not', s.name === selected && 'picked', s.name === hover && 'hover'].filter(Boolean).join(' ')
            return (
              <path key={s.name} d={s.d} className={cls}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(s.name)}
                onClick={() => { setSelected(s.name); setQuery(s.name) }} />
            )
          })}
          {layers.members && DOTS.map((p) => (
            <g key={p.city} transform={`translate(${p.xy})`} className="cs-dot"><circle r="7" /><circle r="3" /><title>{p.city}: member groups</title></g>
          ))}
        </svg>
        <span className="cs-demo">Demo data, fictional pledge</span>
      </div>

      <div className={`cs-info ${info ? info.kind : ''}`} aria-live="polite">
        {info ? <><strong>{shown}</strong><span>{info.text}</span></> : <span>Tap a country, or type one above.</span>}
      </div>

      <div className="cs-time">
        <button type="button" className="cs-play" onClick={play} aria-label={playing ? 'Pause' : 'Play the signatures month by month'}>{playing ? '❚❚' : '▶'}</button>
        <input type="range" min="0" max={MONTHS.length - 1} value={at} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)) }} aria-label="Month" aria-valuetext={monthText(month)} />
        <b>{monthText(month)}</b>
      </div>

      <div className="cs-tools">
        <fieldset>
          <legend>Layers</legend>
          {[['signed', 'Signed'], ['not', 'Not yet signed'], ['members', 'Member groups']].map(([k, label]) => (
            <label key={k} className={k}>
              <input type="checkbox" checked={layers[k]} onChange={() => setLayers((l) => ({ ...l, [k]: !l[k] }))} />
              <i /> {label}
            </label>
          ))}
        </fieldset>
        <div className="cs-actions">
          <button type="button" onClick={share}>Share map</button>
          <button type="button" onClick={download}>Download data (CSV)</button>
        </div>
      </div>
      <p className="cs-note" role="status">{note}</p>
    </div>
  )
}

// ---------- the street ----------
// The same five homes twice: this plain drawing, and over it the photographed 3D street
// (street3d.js) once it has loaded, where the browser can draw it. Never people: what
// changes is the street itself.
const GROUND = 252
const HOMES = [
  { x: 28, w: 128, h: 84, wall: '#e9dcc4', roof: '#9aa3a8', patch: '#a0623e', plank: false, porch: true, washing: true },
  { x: 176, w: 118, h: 78, wall: '#c98f5f', roof: '#7d878c', patch: '#8d5a3a', plank: true, dish: true, scooter: '#c8333a' },
  { x: 314, w: 140, h: 90, wall: '#f1ede4', roof: '#8d4840', patch: '#7a3f3a', plank: false, porch: true },
  { x: 474, w: 132, h: 86, wall: '#dfe9e4', roof: '#6f7f86', patch: '#8f6a48', plank: false, sign: 'Clinic' },
  { x: 626, w: 150, h: 92, wall: '#efe3b8', roof: '#a14b3c', patch: '#7f3a30', plank: false, sign: 'School', porch: true },
]

function Home({ x, w, h, wall, roof, patch, plank, porch, dish, washing, scooter, sign, state }) {
  const top = GROUND - h
  const peak = top - Math.round(w * 0.34)
  const sheets = Math.round(w / 14)
  const gone = state === 'hit' ? [2, 3, 5, 6] : []
  const fresh = state === 'rebuilt'
  const shut = state === 'empty' || state === 'closed'
  const win = (wx) => (
    <g key={wx}>
      <rect x={x + wx} y={top + 24} width="24" height="26" rx="2" className="st-glass" />
      {state === 'hit' && <path d={`M${x + wx + 4} ${top + 28} l9 9 l-4 6 l10 7 M${x + wx + 20} ${top + 26} l-6 12`} className="st-crack" />}
      {shut && <path d={`M${x + wx - 2} ${top + 30} h28 M${x + wx - 2} ${top + 42} h28`} className="st-board" />}
    </g>
  )
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={wall} />
      {plank && Array.from({ length: Math.floor(h / 9) }, (_, i) => <line key={i} x1={x} x2={x + w} y1={top + 9 * (i + 1)} y2={top + 9 * (i + 1)} className="st-plank" />)}
      <rect x={x} y={GROUND - 10} width={w} height="10" className="st-base" />
      {/* roof: tin sheets from the eave to the ridge, some patched; on a hit house some are gone */}
      <polygon points={`${x - 10},${top + 2} ${x + w / 2},${peak} ${x + w + 10},${top + 2}`} className="st-under" />
      {Array.from({ length: sheets }, (_, i) => {
        if (gone.includes(i)) return null
        const a = x - 10 + ((w + 20) * i) / sheets
        const b = x - 10 + ((w + 20) * (i + 1)) / sheets
        const ridge = (u) => peak + Math.abs(u - (x + w / 2)) * ((top + 2 - peak) / ((w + 20) / 2))
        const tone = fresh ? '#cfd6da' : (i * 7 + w) % 5 === 0 ? patch : roof
        return <polygon key={i} points={`${a},${top + 2} ${a},${ridge(a)} ${b},${ridge(b)} ${b},${top + 2}`} fill={tone} className="st-sheet" />
      })}
      {state === 'tarp' && <path d={`M${x - 6} ${top + 2} L${x + w / 2} ${peak + 4} L${x + w + 6} ${top + 2} Q${x + w / 2} ${top + 12} ${x - 6} ${top + 2}Z`} className="st-tarp" />}
      {dish && <ellipse cx={x + w - 24} cy={peak + 30} rx="11" ry="5" className="st-dish" />}
      {win(14)}{win(w - 38)}
      <rect x={x + w / 2 - 12} y={GROUND - 46} width="24" height="46" className="st-door" />
      {shut && <path d={`M${x + w / 2 - 14} ${GROUND - 40} l28 22 M${x + w / 2 + 14} ${GROUND - 40} l-28 22`} className="st-board" />}
      {porch && <path d={`M${x + 4} ${GROUND - 54} h${w - 8} M${x + 8} ${GROUND - 54} v54 M${x + w - 8} ${GROUND - 54} v54`} className="st-porch" />}
      {sign && <g><rect x={x + w / 2 - 30} y={top + 4} width="60" height="16" rx="3" className="st-sign" /><text x={x + w / 2} y={top + 16} className="st-sign-text">{sign}</text></g>}
      {state === 'closed' && <g><rect x={x + w / 2 - 26} y={GROUND - 66} width="52" height="14" rx="2" className="st-closed" /><text x={x + w / 2} y={GROUND - 56} className="st-closed-text">CLOSED</text></g>}
      {washing && <g><path d={`M${x + w + 4} ${GROUND - 46} q20 8 40 0`} className="st-line" />{['#e5699a', '#3f6fb5', '#f2efe6', '#e2a13a'].map((c, i) => <rect key={c} x={x + w + 8 + i * 9} y={GROUND - 44 + (i % 2)} width="7" height="11" fill={c} />)}</g>}
      {scooter && <g transform={`translate(${x + w + 6} ${GROUND - 4})`}><circle r="5" cx="2" className="st-wheel" /><circle r="5" cx="22" className="st-wheel" /><path d="M2 -6 h16 l5 -9 h-6" fill="none" stroke={scooter} strokeWidth="4" strokeLinecap="round" /></g>}
    </g>
  )
}

const LOOKS = {
  moment: ['ok', 'hit', 'hit', 'hit', 'ok'],
  weeks: ['ok', 'empty', 'tarp', 'closed', 'ok'],
  years: ['ok', 'ok', 'rebuilt', 'ok', 'empty'],
}

function Street() {
  const [phase, setPhase] = useState(0)
  const [point, setPoint] = useState(0)
  const p = PHASES[phase]
  const look = LOOKS[p.id]
  const tabs = useRef([])
  const host = useRef(null)
  const street = useRef(null)
  const [pins, setPins] = useState(null) // set once the 3D street is showing
  useEffect(() => {
    let gone = false
    let ro
    import('./street3d').then((m) => m.createStreet(host.current)).then((made) => {
      if (gone) { made.dispose(); return }
      street.current = made
      made.show(PHASES[0].id)
      const place = () => {
        made.resize()
        setPins(Object.fromEntries(PHASES.map((ph) => [ph.id, made.pins(ph.id)])))
      }
      place()
      ro = new ResizeObserver(place)
      ro.observe(host.current)
    }).catch(() => {}) // the drawing stays
    return () => { gone = true; ro?.disconnect(); street.current?.dispose(); street.current = null }
  }, [])
  useEffect(() => { street.current?.show(p.id) }, [p.id])
  const spot = (i) => pins?.[p.id][i] ?? p.points[i]
  const pick = (i) => { setPhase(i); setPoint(0) }
  const keys = (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    const i = (phase + d + PHASES.length) % PHASES.length
    pick(i)
    tabs.current[i]?.focus()
  }
  return (
    <div className="cs-street">
      <div role="tablist" aria-label="When" className="cs-phases" onKeyDown={keys}>
        {PHASES.map((ph, i) => (
          <button key={ph.id} ref={(el) => { tabs.current[i] = el }} type="button" role="tab" aria-selected={i === phase} tabIndex={i === phase ? 0 : -1} onClick={() => pick(i)}>{ph.tab}</button>
        ))}
      </div>
      <div className={`st-scene ${p.id}`} role="tabpanel" aria-label={p.tab}>
        <svg viewBox="0 0 800 330" aria-hidden="true">
          <defs>
            <linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="st-sky-a" /><stop offset="1" className="st-sky-b" /></linearGradient>
          </defs>
          <rect width="800" height="330" fill="url(#st-sky)" />
          <path d="M0 200 Q120 150 240 185 T520 175 T800 160 V260 H0Z" className="st-hills" />
          <rect y={GROUND} width="800" height="78" className="st-verge" />
          <rect y={GROUND + 22} width="800" height="40" className="st-road" />
          <path d={`M0 ${GROUND + 42} H800`} className="st-lane" />
          {/* a power pole along the street */}
          <path d={`M792 ${GROUND} V150 M782 160 h20`} className="st-pole" />
          <path d={p.id === 'moment' ? 'M0 158 Q300 175 560 168 M640 172 Q700 200 712 236' : 'M0 158 Q400 178 782 160'} className="st-wire" />
          {HOMES.map((h, i) => <Home key={i} {...h} state={look[i]} />)}
          {p.id === 'moment' && (
            <g className="st-blast">
              <circle cx="416" cy="180" r="120" className="st-ring" />
              {[[380, 150, 46], [440, 135, 38], [470, 175, 34], [340, 175, 30], [410, 110, 30]].map(([cx, cy, r]) => <circle key={cx + cy} cx={cx} cy={cy} r={r} className="st-dust" />)}
              {[[300, 288], [356, 296], [452, 284], [520, 300], [600, 290]].map(([dx, dy]) => <rect key={dx} x={dx} y={dy} width="10" height="5" className="st-debris" transform={`rotate(${dx % 40} ${dx} ${dy})`} />)}
            </g>
          )}
          {p.id === 'weeks' && (
            <g>
              {/* a dry water tank and the cans waiting at it */}
              <rect x="690" y="196" width="42" height="40" rx="5" className="st-tank" />
              <path d={`M711 236 v10 h8`} className="st-pipe" />
              {[0, 1, 2, 3].map((i) => <rect key={i} x={640 + i * 14} y={GROUND + 8} width="10" height="13" rx="2" className="st-can" />)}
              {/* what a family could carry */}
              <g transform={`translate(110 ${GROUND + 6})`}><rect width="30" height="16" rx="3" className="st-bag" /><rect x="34" y="4" width="20" height="12" rx="3" className="st-bag b" /><circle cx="6" cy="20" r="4" className="st-wheel" /><circle cx="24" cy="20" r="4" className="st-wheel" /></g>
            </g>
          )}
          {p.id === 'years' && (
            <g>
              {/* a fenced patch of ground still to be cleared */}
              <path d={`M330 ${GROUND + 2} h120 M330 ${GROUND - 8} h120`} className="st-tape" />
              {[330, 370, 410, 450].map((fx) => <line key={fx} x1={fx} x2={fx} y1={GROUND - 14} y2={GROUND + 6} className="st-post" />)}
              <g transform={`translate(390 ${GROUND - 34})`}><path d="M0 -14 L14 10 H-14Z" className="st-warn" /><text y="7" className="st-warn-text">!</text></g>
            </g>
          )}
        </svg>
        <div ref={host} className={`st-real ${pins ? 'on' : ''}`} aria-hidden="true" />
        {p.points.map((pt, i) => (
          <button key={pt.title} type="button" className={`st-pin ${i === point ? 'on' : ''}`} style={{ left: `${spot(i).x}%`, top: `${spot(i).y}%` }}
            onClick={() => setPoint(i)} aria-pressed={i === point} aria-label={`${i + 1}. ${pt.title}`}>{i + 1}</button>
        ))}
      </div>
      <div className="cs-info explain" aria-live="polite">
        <strong>{point + 1}. {p.points[point].title}</strong>
        <span>{p.points[point].text}</span>
      </div>
      <p className="cs-foot">Illustrative. On a live site each point links to a documented case and its source, and the same steps read as a plain list without the drawing.</p>
    </div>
  )
}

export default function CampaignSite() {
  const [tab, setTab] = useState('map')
  return (
    <div className="cs">
      <div className="cs-bar">
        <span className="cs-brand"><i aria-hidden="true" /> Safer Cities <small>Concept</small></span>
        <div className="cs-tabs" role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === 'map'} onClick={() => setTab('map')}>Where countries stand</button>
          <button type="button" aria-pressed={tab === 'street'} onClick={() => setTab('street')}>What happens in a town</button>
        </div>
      </div>
      {tab === 'map' ? <WorldMap /> : <Street />}
    </div>
  )
}
