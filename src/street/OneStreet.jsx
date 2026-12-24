import { useEffect, useMemo, useRef, useState } from 'react'
import { WorldMap } from '../demos/CampaignSite'
import { CHAPTERS, STOPS } from './story'
import './OneStreet.css'

// /one-street: the campaign concept as a page of its own. One street stays in front of the
// visitor and scrolling walks along it, from an ordinary morning to years after an attack; then
// the same question is asked of the world. The words are written in the sky, so the street is
// never covered. Never people: what changes is the street itself.

const STILLS = import.meta.glob('./stills/*.webp', { eager: true, import: 'default' })
const still = (id) => STILLS[`./stills/${id}.webp`]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (v) => v * v * (3 - 2 * v)
const mix = (a, b, k) => a + (b - a) * k

// Between two stops of one scene the camera holds, walks, holds. Between two scenes it stays
// at the first until halfway, and is at the second from there on.
function cameraAt(p, scene) {
  const i = clamp(Math.floor(p), 0, STOPS.length - 1)
  let [a, b] = [STOPS[i], STOPS[Math.min(i + 1, STOPS.length - 1)]]
  if (a.scene !== scene) a = b.scene === scene ? b : (p < STOPS.findIndex((s) => s.scene === scene) ? STOPS.find((s) => s.scene === scene) : STOPS.findLast((s) => s.scene === scene))
  if (b.scene !== scene) b = a
  const k = ease(clamp((p - i - 0.2) / 0.6))
  return { at: a.at.map((v, n) => mix(v, b.at[n], k)), far: mix(a.far, b.far, k), side: mix(a.side ?? 0.42, b.side ?? 0.42, k) }
}

export default function OneStreet() {
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const host = useRef(null)
  const veil = useRef(null)
  const stage = useRef(null)
  const walk = useRef(null)
  const says = useRef([])
  const [live, setLive] = useState(false) // the 3D street is showing
  const [flat, setFlat] = useState(false) // it cannot: pictures and words, one after the other
  const [scene, setScene] = useState('before')
  const [past, setPast] = useState(false) // the walk is over and the map has arrived

  useEffect(() => {
    if (flat) return undefined
    let street, frame, gone = false
    let now = 'before' // the scene in the picture
    let cut = null // a change of scene under way: { to, began, swapped }
    let boom = -Infinity
    let last = 0
    let at = null // the smoothed place in the walk
    let drawn = ''
    let when = 0 // of the last frame drawn
    let opened = 0 // when the street first showed
    const place = () => clamp(window.scrollY / (walk.current.offsetHeight / STOPS.length), 0, STOPS.length)

    const tick = (t) => {
      frame = requestAnimationFrame(tick)
      if (!veil.current) return // the page has just changed to pictures
      const goal = place()
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      at = at === null || calm ? goal : at + (goal - at) * (1 - Math.exp(-dt * 7))
      if (Math.abs(goal - at) < 0.0005) at = goal

      // the words of the nearest stop
      says.current.forEach((el, i) => {
        const near = i === 0 ? Math.max(0, at) : Math.abs(at - i)
        el.style.opacity = calm ? Number(near < 0.5) : clamp((0.44 - near) / 0.16)
      })
      setPast(goal > STOPS.length - 0.6)

      const want = STOPS[clamp(Math.round(at), 0, STOPS.length - 1)].scene
      if (want !== (cut?.to ?? now) && !(cut && !cut.swapped)) {
        cut = { to: want, began: t, swapped: false }
        setScene(want)
      }
      let cover = 0
      if (cut) {
        const flash = cut.to === 'moment' && now !== 'weeks'
        const [close, open] = calm ? [0, 1] : flash || cut.flash ? [60, 900] : [320, 700]
        const age = t - cut.began
        if (!cut.swapped && age >= close) {
          if (cut.to === 'moment') boom = flash && !calm ? t : t - 1e6
          veil.current.dataset.to = cut.to
          Object.assign(cut, { swapped: true, flash })
          now = cut.to
        } else if (!cut.swapped) veil.current.dataset.to = cut.to
        cover = cut.swapped ? 1 - (age - close) / open : age / close
        if (cut.swapped && age >= close + open) { cut = null; cover = 0 }
      }
      veil.current.style.opacity = clamp(cover)

      if (!street || at > STOPS.length - 0.02) return
      const since = (t - boom) / 1000
      const { at: aim, far, side } = cameraAt(at, now)
      const tall = host.current.clientHeight > host.current.clientWidth
      const key = [now, at.toFixed(4), host.current.clientWidth, host.current.clientHeight].join()
      opened ||= t
      // while the reader reads there is only wind in the leaves, at half the frames
      const busy = key !== drawn || since < 4 || t - opened < 4000
      if (key === drawn && (calm || (!busy && t - when < 30))) return
      drawn = key
      when = t
      // it opens on the loading picture's own view and comes slowly closer
      const back = calm ? 1 : 1 - (1 - clamp((t - opened) / 3600)) ** 3
      street.film({
        scene: now, at: aim, far: far * mix(1.16, 1, back), side, since: calm ? 1e4 : since, wind: calm ? 0 : t / 1000,
        spot: tall ? [0.5, 0.72] : [0.58, 0.72],
        shake: !calm && now === 'moment' && since < 1.4 ? Math.sin(since * 47) * 0.22 * (1 - since / 1.4) ** 2 : 0,
      })
    }
    frame = requestAnimationFrame(tick)

    import('../demos/street3d').then((m) => m.createStreet(host.current)).then(async (made) => {
      if (gone) { made.dispose(); return }
      made.ready('before')
      street = made
      drawn = ''
      setLive(true)
      // the other scenes one by one, while the visitor is still on the first
      for (const { id } of CHAPTERS.slice(1)) {
        await new Promise((r) => { setTimeout(r, 350) })
        if (gone) return
        made.ready(id)
      }
    }).catch(() => { if (!gone) setFlat(true) })
    return () => { gone = true; cancelAnimationFrame(frame); street?.dispose() }
  }, [flat, calm])

  const goTo = (i) => {
    const top = i < STOPS.length ? (i * walk.current.offsetHeight) / STOPS.length : document.getElementById('campaign').offsetTop
    window.scrollTo({ top, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <div className={`one ${flat ? 'flat' : ''} ${past ? 'past' : ''}`} data-scene={scene}>
      <header className="one-top">
        <a href="/">Saeed J. Hareez</a>
        <span>Concept, demo data</span>
      </header>

      <main>
        {!flat && (
          <div className="one-stage" ref={stage} aria-hidden="true">
            <picture>
              <source media="(orientation: portrait)" srcSet={still('before-tall')} />
              <img src={still('before')} alt="" />
            </picture>
            <div ref={host} className={live ? 'one-live on' : 'one-live'} />
            <div className="one-sky" />
            <div ref={veil} className="one-veil" />
          </div>
        )}

        <div className="one-walk" ref={walk}>
          {STOPS.map((s, i) => {
            const opens = i === 0 || STOPS[i - 1].scene !== s.scene
            const Title = i === 0 ? 'h1' : opens ? 'h2' : 'h3'
            return (
              <section key={s.title} className={opens ? 'one-stop opens' : 'one-stop'}>
                {flat && opens && <img src={still(s.scene)} alt="" loading="lazy" />}
                <div className="one-say" ref={(el) => { says.current[i] = el }}>
                  <Title>{s.title}</Title>
                  <p>{s.text}</p>
                </div>
              </section>
            )
          })}
        </div>

        <section className="one-world" id="campaign">
          <div className="one-world-in">
            <h2>Streets like this are everywhere</h2>
            <p>Countries can promise to keep heavy explosive weapons out of towns and cities. See which have signed, and check your own.</p>
            <div className="cs"><WorldMap /></div>
            <p className="one-note">
              This is a concept, not a client’s website. The street is illustrative, and the pledge, dates and
              figures on the map are made up to show how it works. On a real campaign site every point would
              link to a documented case and its source.
            </p>
            <a className="one-back" href="/#campaign">Back to my portfolio</a>
          </div>
        </section>
      </main>

      {!flat && (
        <nav className="one-when" aria-label="Jump to">
          {CHAPTERS.map((c) => (
            <button key={c.id} type="button" aria-current={!past && scene === c.id ? 'step' : undefined} onClick={() => goTo(STOPS.findIndex((s) => s.scene === c.id))}>{c.name}</button>
          ))}
          <button type="button" aria-current={past ? 'step' : undefined} onClick={() => goTo(STOPS.length)}>The world</button>
        </nav>
      )}
    </div>
  )
}
