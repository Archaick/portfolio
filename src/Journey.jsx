import { useRef, useState } from 'react'
import { journey } from './content'

const PHOTOS = import.meta.glob('./assets/journey/*.webp', { eager: true, import: 'default' })
const n = journey.length
const wrap = (i) => ((i % n) + n) % n

// The photo in front is lit; its neighbours turn away into the dark. Swipe, drag, the arrow keys,
// the buttons, a dot or a tap on a neighbour move it. `pos` only counts up or down and the photos
// repeat along it, so going round never sends a card flying back across the others.
export default function Journey() {
  const [pos, setPos] = useState(0)
  const [drag, setDrag] = useState(null) // how far a finger has pulled, in photos; null when let go
  const from = useRef(null)
  const pull = drag ?? 0
  const middle = pos - Math.round(pull)
  const active = wrap(pos)
  const cur = journey[active]

  const down = (e) => {
    if (e.button !== 0) return
    from.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const reach = (e) => (e.clientX - from.current) / (e.currentTarget.offsetHeight * 0.95)
  const move = (e) => { if (from.current !== null) setDrag(Math.max(-2, Math.min(2, reach(e)))) }
  const up = (e) => {
    if (from.current === null) return
    const by = reach(e)
    if (Math.abs(e.clientX - from.current) < 6) {
      const slot = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]')
      if (slot) setPos(Number(slot.dataset.slot))
    } else if (Math.abs(by) > 0.12) {
      setPos(pos - (Math.round(by) || Math.sign(by)))
    }
    from.current = null
    setDrag(null)
  }
  const cancel = () => { from.current = null; setDrag(null) }
  const key = (e) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (by) { e.preventDefault(); setPos(pos + by) }
  }
  const choose = (i) => {
    const by = wrap(i - active)
    setPos(pos + (by > n / 2 ? by - n : by))
  }

  return (
    <div className="carousel" role="group" aria-roledescription="carousel" aria-label="Photos from visits and community work">
      <div
        className={`stage ${drag === null ? '' : 'dragging'}`}
        tabIndex={0}
        role="group"
        aria-label="Use the left and right arrow keys to change the photo"
        onKeyDown={key}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
      >
        {[-2, -1, 0, 1, 2].map((d) => {
          const slot = middle + d
          const x = journey[wrap(slot)]
          const o = slot - pos + pull
          return (
            <figure
              key={slot}
              data-slot={slot}
              aria-hidden={slot !== pos}
              style={{ '--o': o, '--a': Math.abs(o), zIndex: 10 - Math.round(Math.abs(o) * 4), opacity: Math.max(0, Math.min(1, (1.9 - Math.abs(o)) * 2)) }}
            >
              <img src={PHOTOS[`./assets/journey/${x.img}.webp`]} alt={x.alt} loading="lazy" draggable="false" />
            </figure>
          )
        })}
      </div>
      <div className="carousel-foot">
        <button type="button" onClick={() => setPos(pos - 1)} aria-label="Previous photo">←</button>
        <div aria-live="polite">
          <strong>{cur.title}</strong>
          <span>{[cur.place, cur.when].filter(Boolean).join(', ')}</span>
        </div>
        <button type="button" onClick={() => setPos(pos + 1)} aria-label="Next photo">→</button>
      </div>
      <div className="dots">
        {journey.map((x, i) => (
          <button key={x.img} type="button" aria-label={x.title} aria-current={i === active} onClick={() => choose(i)} />
        ))}
      </div>
    </div>
  )
}
