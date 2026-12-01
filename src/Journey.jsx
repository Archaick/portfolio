import { useCallback, useEffect, useRef, useState } from 'react'
import { journey } from './content'
import './Journey.css'

const PHOTOS = import.meta.glob('./assets/journey/*.webp', { eager: true, import: 'default' })
const photoOf = (key) => PHOTOS[`./assets/journey/${key}.webp`]

// shortest signed distance from the front around the ring, so the last photo sits left of the first
function ring(i, active, n) {
  let off = i - active
  if (off > n / 2) off -= n
  if (off < -n / 2) off += n
  return off
}

// A coverflow of field photos floating in space: the photo in front is lit and sharp, the
// others turn away and fade. Drag, swipe, arrow keys, the buttons or a dot all move it.
export default function Journey() {
  const n = journey.length
  const [active, setActive] = useState(0)
  const [drag, setDrag] = useState(0) // live drag offset in px
  const start = useRef(null)
  const stage = useRef(null)
  const prevActive = useRef(0) // the front photo before this move, to spot wrap-around jumps
  useEffect(() => { prevActive.current = active }, [active])

  const go = useCallback((i) => setActive((i + n) % n), [n])

  // keyboard: only while the carousel has focus, so the page still scrolls normally
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1) }
  }

  const onDown = (e) => {
    start.current = { x: e.clientX, id: e.pointerId }
    stage.current?.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e) => {
    if (!start.current) return
    setDrag(e.clientX - start.current.x)
  }
  const onUp = () => {
    if (!start.current) return
    const w = stage.current?.offsetWidth || 600
    const steps = Math.round(-drag / (w * 0.32))
    if (steps) go(active + steps)
    else if (Math.abs(drag) > 40) go(active + (drag < 0 ? 1 : -1))
    start.current = null
    setDrag(0)
  }

  // tapping a side photo brings it to the front
  const pick = (i) => { if (Math.abs(drag) < 6) setActive(i) }

  // no autoplay: the page may be shown on projectors (see HANDOVER), and it lets people read
  // preload the neighbours once the carousel is near, so swiping never shows a blank card
  useEffect(() => {
    const el = stage.current
    if (!el || !('IntersectionObserver' in window)) return undefined
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      journey.forEach((p) => { const im = new Image(); im.src = photoOf(p.img) })
      io.disconnect()
    }, { rootMargin: '400px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const cur = journey[active]
  const dragShare = drag / ((stage.current?.offsetWidth || 600) * 0.32)

  return (
    <div className="journey">
      <div
        ref={stage}
        className={`jr-stage ${drag ? 'dragging' : ''}`}
        role="group"
        aria-roledescription="carousel"
        aria-label="Field work and travel photos"
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {journey.map((p, i) => {
          const off = ring(i, active, n)
          const o = off + dragShare
          const a = Math.abs(o)
          // a card wrapping from one end to the other jumps there instead of flying across
          const jump = Math.abs(ring(i, prevActive.current, n) - off) > 1
          return (
            <figure
              key={p.img}
              className={`jr-card ${off === 0 ? 'is-front' : ''} ${jump ? 'jump' : ''}`}
              style={{
                '--o': o,
                '--a': a,
                zIndex: 100 - Math.round(a * 10),
                opacity: a > 2.4 ? 0 : 1,
              }}
              aria-hidden={off !== 0}
              onClick={() => pick(i)}
            >
              <img src={photoOf(p.img)} alt={p.alt} loading="lazy" draggable="false" />
            </figure>
          )
        })}
      </div>

      <div className="jr-caption" aria-live="polite">
        <p className="jr-count">{String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</p>
        <h3 key={cur.img}>{cur.title}</h3>
        {cur.titleAr && <p className="jr-ar" lang="ar" dir="rtl">{cur.titleAr}</p>}
        {(cur.place || cur.when) && <p className="jr-place">{[cur.place, cur.when].filter(Boolean).join(' · ')}</p>}
      </div>

      <div className="jr-controls">
        <button type="button" className="jr-btn" onClick={() => go(active - 1)} aria-label="Previous photo">←</button>
        <div className="jr-dots" role="tablist" aria-label="Choose a photo">
          {journey.map((p, i) => (
            <button
              key={p.img}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={p.title}
              className={i === active ? 'on' : ''}
              onClick={() => setActive(i)}
            />
          ))}
        </div>
        <button type="button" className="jr-btn" onClick={() => go(active + 1)} aria-label="Next photo">→</button>
      </div>
    </div>
  )
}
