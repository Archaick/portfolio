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
// Three pictures of the 3D street (street3d.js), so it is there at once and costs the page
// nothing; the page /one-street walks through the street itself. Never people: what changes
// is the street.
const PICTURES = import.meta.glob('../assets/street/*-*.webp', { eager: true, import: 'default' })
const picture = (id, shape) => PICTURES[`../assets/street/${id}-${shape}.webp`]

function Street() {
  const [phase, setPhase] = useState(0)
  const [point, setPoint] = useState(0)
  const p = PHASES[phase]
  const tabs = useRef([])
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
      <div className="st-scene" role="tabpanel" aria-label={p.tab}>
        {PHASES.map((ph) => (
          <picture key={ph.id} className={ph.id === p.id ? 'on' : undefined}>
            <source media="(max-width: 560px)" srcSet={picture(ph.id, 'tall')} />
            <img src={picture(ph.id, 'wide')} alt="" />
          </picture>
        ))}
        {p.points.map((pt, i) => (
          <button key={pt.title} type="button" className={`st-pin ${i === point ? 'on' : ''}`}
            style={{ '--wx': `${pt.wide[0]}%`, '--wy': `${pt.wide[1]}%`, '--tx': `${pt.tall[0]}%`, '--ty': `${pt.tall[1]}%` }}
            onClick={() => setPoint(i)} aria-pressed={i === point} aria-label={`${i + 1}. ${pt.title}`}>{i + 1}</button>
        ))}
      </div>
      <div className="cs-info explain" aria-live="polite">
        <strong>{point + 1}. {p.points[point].title}</strong>
        <span>{p.points[point].text}</span>
      </div>
      <p className="cs-foot">Illustrative. On a live site each point links to a documented case and its source, and the same steps read as a plain list without the picture.</p>
    </div>
  )
}

export default function CampaignSite() {
  const [tab, setTab] = useState(() => (monthFromHash() ? 'map' : 'street')) // a shared link opens its map
  return (
    <div className="cs">
      <div className="cs-bar">
        <span className="cs-brand"><i aria-hidden="true" /> Safer Cities <small>Concept</small></span>
        <div className="cs-tabs" role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === 'street'} onClick={() => setTab('street')}>What happens in a town</button>
          <button type="button" aria-pressed={tab === 'map'} onClick={() => setTab('map')}>Where countries stand</button>
        </div>
      </div>
      {tab === 'map' ? <WorldMap /> : <Street />}
    </div>
  )
}
