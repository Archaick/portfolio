import { useEffect, useRef } from 'react'
import { profile } from './content'
import portrait from './assets/saeed.webp'
import Playground from './Playground'

// The opening: text on the left; on the right a ribbed glass panel with aurora flowing
// behind it, and a glowing glass widget with the headline number on top. No loader.
export default function Hero() {
  // during the "fill" intro the headline number counts up as the widget fills with light
  const num = useRef(null)
  useEffect(() => {
    const el = num.current
    if (!el || !document.documentElement.classList.contains('intro-fill')) return undefined
    let raf = 0
    const t0 = performance.now() + 350
    const tick = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1100))
      el.textContent = `${Math.round(140 * (1 - (1 - k) ** 3))}+`
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); el.textContent = '140+' }
  }, [])

  return (
    <header className="hero">
      <div className="hero-grid">
        <div className="hero-text">
          <p className="hero-meta reveal-up">
            <img className="portrait" src={portrait} alt={profile.name} width="160" height="160" />
            <span>
              <strong>{profile.name}</strong>
              <em>Founder-developer · Jakarta</em>
            </span>
          </p>
          <h1 className="mega reveal-up">
            <span>{profile.headline[0]}</span>
            <span className="dim">{profile.headline[1]}</span>
          </h1>
          <p className="sub reveal-up">{profile.sub}</p>
          <div className="actions reveal-up">
            <a className="btn btn-light" href={`mailto:${profile.email}`}>Email me</a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>

        <div className="hero-visual">
          <Playground>
            <div className="glow" aria-label="JISR: 140+ active students">
              <span className="badge">JISR</span>
              <span className="num" ref={num}>140+</span>
              <span className="pour-level" aria-hidden="true" />
              <span className="unit">Active students</span>
              <span className="foot">First cohort · Indonesia</span>
            </div>
          </Playground>
        </div>
      </div>

      <a className="scroll-hint" href="#impact">Scroll ↓</a>
    </header>
  )
}
