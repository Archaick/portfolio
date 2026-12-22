import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BUILDINGS, PLANNED, indexOf } from '../village/layout'
import { FACES, METAL, POINTS, at, mix } from '../village/starShape'
import still from '../assets/village.webp'
import './VillageMap.css'

// The real village's model, running on its own: no database behind it, and the points are examples.
const HOURS = [['Pagi', 440], ['Siang', 720], ['Senja', 1078], ['Malam', 1200]]
const SUN = { noon: 741, lean: -0.4 }
const STARS = [[30, 'Platinum'], [10, 'Emas'], [1, 'Perak']]
const levelOf = (points) => STARS.filter(([from]) => points >= from).length
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const EXAMPLE = { h1: 3, h4: 9, h7: 12, h9: 1, h11: 31, h14: 5 }

function Star({ level }) {
  const [light, middle, shade, rim] = METAL[level]
  return (
    <svg viewBox="-50 -48 100 96" aria-hidden="true">
      <polygon points={at(POINTS)} fill={rim} stroke={rim} strokeWidth={level === 3 ? 13 : 9} strokeLinejoin="round" />
      {FACES.map((f) => {
        const c = f.lit > 0.5 ? mix(middle, light, f.lit * 2 - 1) : mix(shade, middle, f.lit * 2)
        return <polygon key={f.pts} points={f.pts} fill={c} stroke={c} strokeWidth="0.6" />
      })}
    </svg>
  )
}

export default function VillageMap() {
  const [hour, setHour] = useState(2)
  const [home, setHome] = useState(null)
  const [points, setPoints] = useState(EXAMPLE)
  const [live, setLive] = useState(null) // null while it loads, false when only the picture will show
  const box = useRef(null)
  const canvas = useRef(null)
  const scene = useRef(null)
  const pins = useRef({})
  const spots = useRef(null)
  const place = useCallback((at) => {
    spots.current = at
    for (const { id } of PLANNED) {
      const el = pins.current[id]
      const p = at[indexOf(id)]
      if (!el) continue
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`
      el.style.zIndex = Math.max(1, Math.round(p.y))
    }
  }, [])
  // the numbers arrive after the first drawing, and nothing is drawn again until someone touches the map
  useLayoutEffect(() => { if (live && spots.current) place(spots.current) }, [live, place])
  const latest = useRef({ hour, home })
  useEffect(() => { latest.current = { hour, home } })
  useEffect(() => { scene.current?.hour({ minutes: HOURS[hour][1], ...SUN }, !calm()) }, [hour])
  useEffect(() => { scene.current?.look(home, !calm()) }, [home])

  useEffect(() => {
    // weak phones and people saving data keep the picture
    if (navigator.connection?.saveData || (navigator.deviceMemory ?? 8) <= 2) { setLive(false); return undefined }
    let gone = false
    let sizes
    const drop = () => { sizes?.disconnect(); scene.current?.dispose(); scene.current = null }
    const start = async () => {
      try {
        const { createScene } = await import('../village/scene')
        if (gone) return
        const made = createScene(canvas.current, {
          pixelRatio: Math.min(window.devicePixelRatio, 1.75),
          onPins: place,
          onLost: () => { setLive(false); drop() },
        })
        scene.current = made
        await made.ready()
        if (gone) return
        made.hour({ minutes: HOURS[latest.current.hour][1], ...SUN }, false)
        made.look(latest.current.home, false)
        const el = box.current
        const fit = () => made.resize(el.clientWidth, el.clientHeight)
        fit()
        sizes = new ResizeObserver(fit)
        sizes.observe(el)
        setLive(true)
      } catch (err) {
        console.warn('The village stays a picture:', err)
        if (!gone) setLive(false)
      }
    }
    const wait = window.requestIdleCallback ?? ((run) => setTimeout(run, 300))
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      wait(() => { if (!gone) start() }, { timeout: 1000 })
    }, { rootMargin: '300px 0px' })
    io.observe(box.current)
    return () => { gone = true; io.disconnect(); drop() }
  }, [place])

  // sideways turns the village, up and down still scrolls the page, a tap goes to a home
  const finger = useRef(null)
  const down = (e) => { finger.current = { x: e.clientX, far: 0 } }
  const move = (e) => {
    const f = finger.current
    if (!f) return
    f.far += Math.abs(e.clientX - f.x)
    if (f.far > 8) {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
      scene.current?.turn((f.x - e.clientX) * 0.006)
    }
    f.x = e.clientX
  }
  const up = (e) => {
    const f = finger.current
    finger.current = null
    if (!f || f.far > 8 || e.type !== 'pointerup' || e.target !== canvas.current) return
    const r = box.current.getBoundingClientRect()
    const found = scene.current?.pick(e.clientX - r.left, e.clientY - r.top)
    if (PLANNED.some((p) => p.id === found)) setHome(found)
  }

  const n = home && BUILDINGS[indexOf(home)].n
  const mine = points[home] ?? 0
  const level = levelOf(mine)
  const next = [...STARS].reverse().find(([from]) => from > mine)

  return (
    <div className="vm">
      <div className="vm-map" ref={box} data-live={live || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={still} alt="Model 3D sebuah kampung di Sumatra Barat dilihat dari atas" draggable="false" />
        <canvas ref={canvas} aria-hidden="true" />
        {live && (
          <div className="vm-pins">
            {PLANNED.map((p) => {
              const l = levelOf(points[p.id] ?? 0)
              return (
                <button
                  key={p.id}
                  ref={(el) => { pins.current[p.id] = el }}
                  type="button"
                  className={l ? 'star' : ''}
                  aria-pressed={home === p.id}
                  aria-label={`Rumah ${p.n}${l ? `, bintang ${STARS[3 - l][1]}` : ''}`}
                  onClick={() => setHome(p.id)}
                >
                  {l > 0 && <Star key={l} level={l} />}
                  <b>{p.n}</b>
                </button>
              )
            })}
          </div>
        )}
      </div>
      <div className="vm-bar">
        <div className="vm-home" aria-live="polite">
          {home ? (
            <>
              <strong>Rumah {n}</strong>
              <span>{mine} poin{level > 0 && `, bintang ${STARS[3 - level][1].toLowerCase()}`}</span>
              <small>{next ? `${next[0] - mine} poin lagi untuk ${next[1].toLowerCase()}` : 'Bintang tertinggi'}</small>
            </>
          ) : (
            <>
              <strong>{live === false ? 'Kampung dari atas' : 'Ketuk sebuah rumah'}</strong>
              <span>{live === null ? 'Kampung sedang disiapkan' : live ? 'Geser untuk memutar kampung' : 'Perangkat ini menampilkan gambarnya saja'}</span>
            </>
          )}
        </div>
        {home && (
          <div className="vm-do">
            <button type="button" className="vm-add" onClick={() => setPoints({ ...points, [home]: mine + 1 })}>Catat kegiatan</button>
            <button type="button" onClick={() => setHome(null)}>Lihat semua</button>
          </div>
        )}
        {live !== false && (
          <div className="vm-hours" role="group" aria-label="Waktu di kampung">
            {HOURS.map(([name], i) => <button key={name} type="button" aria-pressed={hour === i} onClick={() => setHour(i)}>{name}</button>)}
          </div>
        )}
      </div>
    </div>
  )
}
