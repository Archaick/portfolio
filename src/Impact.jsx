import { useEffect, useRef, useState } from 'react'
import { impact } from './content'
import WidgetFx from './WidgetFx'

// Four glowing glass widgets with the numbers that matter. Each number counts up once,
// gently, the first time the row scrolls into view.
function Count({ to, run }) {
  const [n, setN] = useState(run ? 0 : to)
  useEffect(() => {
    if (!run) return undefined
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (still) { setN(to); return undefined }
    let raf = 0
    const t0 = performance.now()
    const dur = 1400
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur)
      setN(Math.round(to * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, run])
  return n
}

export default function Impact() {
  const row = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = row.current
    if (!el || !('IntersectionObserver' in window)) { setSeen(true); return undefined }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect() }
    }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id="impact" className="impact" ref={row} aria-label="At a glance">
      {impact.map((x) => (
        <div key={x.unit} className={`glow fx-${x.fx}-host`}>
          <WidgetFx kind={x.fx} />
          <span className="num">
            {seen ? <Count to={x.value} run /> : 0}{x.suffix}
          </span>
          <span className="unit">{x.unit}</span>
          <span className="foot">{x.foot}</span>
        </div>
      ))}
    </section>
  )
}
