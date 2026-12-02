import { useEffect, useRef, useState } from 'react'
import { tiles } from './content'
import './Playground.css'
import { tileDelay } from './intro'

// A glass box in the hero where Saeed's skills fall in as physical tiles, tumble and pile up,
// then a glowing orb drops in and knocks them about. Visitors can grab, throw and stack any
// piece. The headline widget is a solid shelf the tiles bounce off. Physics (matter-js) loads
// after the page is up, runs only while the box is on screen, and rests when the pile settles.
// With reduced motion the tiles are simply laid out, already settled.
export default function Playground({ children }) {
  const box = useRef(null)
  const shelf = useRef(null)
  const els = useRef([])
  const orb = useRef(null)
  const [round, setRound] = useState(0) // bump to drop everything again
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const root = box.current
    if (!root) return undefined
    let alive = true
    let cleanup = () => {}

    import('matter-js').then((M) => {
      if (!alive) return
      const { Engine, Bodies, Body, Composite, Constraint, Sleeping, Events } = M
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const W = root.clientWidth
      const H = root.clientHeight
      const engine = Engine.create({ enableSleeping: true })
      engine.gravity.y = 1.1
      const world = engine.world
      const wall = 200
      const solid = { isStatic: true, friction: 0.6, restitution: 0.2 }
      Composite.add(world, [
        Bodies.rectangle(W / 2, H + wall / 2, W * 3, wall, solid), // floor
        Bodies.rectangle(-wall / 2, H / 2 - H, wall, H * 4, solid), // left
        Bodies.rectangle(W + wall / 2, H / 2 - H, wall, H * 4, solid), // right
      ])
      // the headline widget is a shelf
      const s = shelf.current
      if (s) {
        // layout position, so the hero's entrance animation (a transform) can't skew it
        const w = s.offsetWidth
        const h = s.offsetHeight
        Composite.add(world, Bodies.rectangle(
          s.offsetLeft + w / 2, s.offsetTop + h / 2, w - 6, h - 6,
          { ...solid, chamfer: { radius: Math.min(w, h) * 0.28 } },
        ))
      }

      // one body per tile, measured from its element, dropped from above in a loose stream
      const pieces = els.current.filter(Boolean).map((el, i) => {
        const w = el.offsetWidth
        const h = el.offsetHeight
        const x = W * 0.25 + ((i * 97) % Math.max(60, W * 0.65))
        const y = -60 - i * 70
        const body = Bodies.rectangle(x, y, w, h, {
          chamfer: { radius: h / 2.2 }, restitution: 0.25, friction: 0.35, frictionAir: 0.012, density: 0.0016,
          angle: ((i % 5) - 2) * 0.22,
        })
        Composite.add(world, body)
        return { el, body, w, h }
      })
      let ball = null
      if (orb.current) {
        const d = orb.current.offsetWidth
        ball = Bodies.circle(W * 0.8, -60 - pieces.length * 70 - 260, d / 2, {
          restitution: 0.55, friction: 0.05, frictionAir: 0.004, density: 0.006,
        })
        Composite.add(world, ball)
        pieces.push({ el: orb.current, body: ball, w: d, h: d })
      }

      const draw = () => {
        for (const p of pieces) {
          const { x, y } = p.body.position
          p.el.style.transform = `translate(${x - p.w / 2}px, ${y - p.h / 2}px) rotate(${p.body.angle}rad)`
        }
      }

      if (still) {
        for (let i = 0; i < 900; i++) Engine.update(engine, 1000 / 60)
        draw()
        setReady(true)
        cleanup = () => Engine.clear(engine)
        return
      }

      // the orb arrives with a sideways push, so it bowls into the pile
      Events.on(engine, 'afterUpdate', () => {
        if (ball && !ball.pushed && ball.position.y > H * 0.2) {
          ball.pushed = true
          Body.setVelocity(ball, { x: -9, y: ball.velocity.y })
        }
      })

      // grab and throw: a soft spring from the pointer to the point that was grabbed
      let grab = null
      const local = (e) => {
        const r = root.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top }
      }
      const onDown = (e) => {
        const p = pieces.find((q) => q.el === e.currentTarget)
        if (!p) return
        e.preventDefault()
        const pt = local(e)
        Sleeping.set(p.body, false)
        const spring = Constraint.create({
          pointA: pt, bodyB: p.body,
          pointB: { x: pt.x - p.body.position.x, y: pt.y - p.body.position.y },
          stiffness: 0.12, damping: 0.08, length: 0,
        })
        Composite.add(world, spring)
        grab = { spring, id: e.pointerId, el: e.currentTarget }
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* not a live pointer */ }
        e.currentTarget.classList.add('held')
        wake()
      }
      const onMove = (e) => {
        if (!grab || e.pointerId !== grab.id) return
        grab.spring.pointA = local(e)
      }
      const onUp = (e) => {
        if (!grab || e.pointerId !== grab.id) return
        Composite.remove(world, grab.spring)
        grab.el.classList.remove('held')
        grab = null
      }
      for (const p of pieces) {
        p.el.addEventListener('pointerdown', onDown)
        p.el.addEventListener('pointermove', onMove)
        p.el.addEventListener('pointerup', onUp)
        p.el.addEventListener('pointercancel', onUp)
      }

      // run only while visible, and stop when everything is asleep
      let raf = 0
      let last = 0
      let visible = false
      let started = tileDelay() === 0
      const loop = (t) => {
        raf = 0
        const dt = Math.min(1000 / 30, last ? t - last : 1000 / 60)
        last = t
        Engine.update(engine, dt)
        draw()
        const resting = pieces.every((p) => p.body.isSleeping) && !grab
        if (visible && !resting) raf = requestAnimationFrame(loop)
        else last = 0
      }
      const wake = () => { if (started && visible && !raf) raf = requestAnimationFrame(loop) }
      if (!started) setTimeout(() => { started = true; wake() }, tileDelay())
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible) wake()
      })
      io.observe(root)
      draw()
      setReady(true)
      // development only: step the world by hand (e.g. from a hidden test browser)
      if (import.meta.env.DEV) {
        window.__pgStep = (ms = 1000) => {
          for (let t = 0; t < ms; t += 1000 / 60) Engine.update(engine, 1000 / 60)
          draw()
          return pieces.filter((p) => p.body.isSleeping).length + '/' + pieces.length + ' asleep'
        }
        window.__pgGrab = (i, dx, dy) => {
          const b = pieces[i].body
          Sleeping.set(b, false)
          Body.setVelocity(b, { x: dx, y: dy })
        }
      }

      cleanup = () => {
        io.disconnect()
        cancelAnimationFrame(raf)
        for (const p of pieces) {
          p.el.removeEventListener('pointerdown', onDown)
          p.el.removeEventListener('pointermove', onMove)
          p.el.removeEventListener('pointerup', onUp)
          p.el.removeEventListener('pointercancel', onUp)
        }
        Engine.clear(engine)
      }
    })

    return () => { alive = false; cleanup() }
  }, [round])

  // rebuild when the box changes size a lot (rotate a phone, resize the window)
  useEffect(() => {
    const root = box.current
    if (!root || !('ResizeObserver' in window)) return undefined
    let w = root.clientWidth
    let t = 0
    const ro = new ResizeObserver(() => {
      if (Math.abs(root.clientWidth - w) < 40) return
      w = root.clientWidth
      clearTimeout(t)
      t = setTimeout(() => setRound((n) => n + 1), 250)
    })
    ro.observe(root)
    return () => { ro.disconnect(); clearTimeout(t) }
  }, [])

  return (
    <div className={`playground ${ready ? 'is-ready' : ''}`} ref={box}>
      <div className="pg-shelf" ref={shelf}>{children}</div>
      {tiles.map((t, i) => (
        <span
          key={`${round}-${t}`}
          className="pg-tile"
          ref={(el) => { els.current[i] = el }}
        >
          {t}
        </span>
      ))}
      <span key={`orb-${round}`} className="pg-orb" ref={orb} aria-hidden="true" />
      <span className="pg-pour" aria-hidden="true" />
      <span className="pg-splash" aria-hidden="true" />
      <button type="button" className="pg-again" onClick={() => setRound((n) => n + 1)}>
        ↻ Drop again
      </button>
      <p className="pg-hint" aria-hidden="true">Grab a tile · throw it</p>
    </div>
  )
}
