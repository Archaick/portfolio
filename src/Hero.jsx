import { profile } from './content'
import portrait from './assets/saeed.webp'
import Playground from './Playground'

// The opening: text on the left; on the right a ribbed glass panel with aurora flowing
// behind it, and a glowing glass widget with the headline number on top. No loader.
export default function Hero() {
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
          <p className="status reveal-up"><i aria-hidden="true" /> Open to new roles and projects</p>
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
              <span className="num">140+</span>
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
