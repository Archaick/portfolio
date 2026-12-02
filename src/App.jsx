import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import Hero from './Hero'
import Impact from './Impact'
import { INTROS } from './intro'
import Journey from './Journey'
import {
  education, experience, languages, partnerships, profile, projects, skills, smallBuilds,
} from './content'

const JisrQuiz = lazy(() => import('./demos/JisrQuiz'))
const TadarusGlobe = lazy(() => import('./demos/TadarusGlobe'))
const CertVerify = lazy(() => import('./demos/CertVerify'))
const DEMOS = { quiz: JisrQuiz, globe: TadarusGlobe, cert: CertVerify }

function Demo({ p }) {
  const Live = DEMOS[p.demo]
  if (!Live) return <BrowserFrame host={p.host} name={p.name} />
  return (
    <div className="demo">
      <Suspense fallback={<div className="demo-loading">Loading {p.name}…</div>}>
        <Live />
      </Suspense>
    </div>
  )
}

const LOGOS = import.meta.glob('./assets/partners/*.webp', { eager: true, import: 'default' })
// Small square logos for the experience and education timelines (src/assets/orgs/<name>.webp).
const ORG_LOGOS = import.meta.glob('./assets/orgs/*.webp', { eager: true, import: 'default' })
function OrgLogo({ name, org }) {
  const src = ORG_LOGOS[`./assets/orgs/${name}.webp`]
  if (!src) return null
  return <img className="org-logo" src={src} alt={`${org} logo`} width="44" height="44" loading="lazy" />
}
const logoOf = (key) => LOGOS[`./assets/partners/${key}.webp`]

function Partner({ p }) {
  return (
    <div className="partner">
      <div className="logo">
        {p.logo ? <img src={logoOf(p.logo)} alt={`${p.name} logo`} loading="lazy" /> : <span lang="ar" dir="rtl">{p.ar}</span>}
      </div>
      <strong>{p.name}</strong>
      <small>{p.place}</small>
    </div>
  )
}

function BrowserFrame({ host, name }) {
  // Placeholder until real (demo-data) screenshots are added.
  return (
    <div className="frame" aria-hidden="true">
      <div className="frame-bar">
        <span /><span /><span />
        <em>{host}</em>
      </div>
      <div className="frame-body">
        <strong>{name}</strong>
        <small>Screenshot coming soon</small>
      </div>
    </div>
  )
}

function Project({ p, index }) {
  // on phones the story folds away behind "Details" so each project stays short
  const [open, setOpen] = useState(false)
  // the scroll-in state lives in React (not added from outside), so re-renders keep it
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setSeen(true); return undefined }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect() }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const cls = ['project', index % 2 && 'flip', open && 'open', 'reveal', seen && 'in'].filter(Boolean).join(' ')
  return (
    <article ref={ref} className={cls} id={p.id}>
      <div className="project-text">
        <p className="eyebrow">{p.flag}</p>
        <h3>{p.name}</h3>
        <p className="tagline">{p.tagline}</p>

        {p.stat && (
          <div className="stat">
            <span className="stat-value">{p.stat.value}</span>
            <span className="stat-label">{p.stat.label}</span>
          </div>
        )}

        <div className="details" id={`${p.id}-details`}>
          <div>
            <h4>The problem</h4>
            <p>{p.problem}</p>
            <h4>What I built</h4>
            <ul className="ticks">
              {p.built.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
        </div>

        <div className="project-actions">
          {p.url && (
            <a className="btn btn-light" href={p.url} target="_blank" rel="noreferrer">
              Visit live ↗
            </a>
          )}
          <button
            type="button"
            className="btn more"
            aria-expanded={open}
            aria-controls={`${p.id}-details`}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Less' : 'Details'} <span aria-hidden="true">{open ? '−' : '+'}</span>
          </button>
        </div>
      </div>
      <Demo p={p} />
    </article>
  )
}

// Each block below the hero rises gently into view the first time it is scrolled to.
const REVEAL = 'main h2, main .section-lede, .impact .glow, .partners li, .journey, .two-col > div, .contact .actions'

function useReveal() {
  useEffect(() => {
    const els = [...document.querySelectorAll(REVEAL)]
    if (!('IntersectionObserver' in window)) return undefined
    els.forEach((el) => {
      el.classList.add('reveal')
      // cards in a row follow one another
      const row = el.matches('.partners li, .impact .glow') ? [...el.parentNode.children].indexOf(el) : 0
      if (row) el.style.transitionDelay = `${row * 0.12}s`
    })
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add('in')
        io.unobserve(e.target)
      }),
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

// Scroll position as a 0..1 number in --sp, which turns the aurora slowly as you go down.
function useScrollVar() {
  useEffect(() => {
    let raf = 0
    const set = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - innerHeight
      document.documentElement.style.setProperty('--sp', max > 0 ? (scrollY / max).toFixed(3) : 0)
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(set) }
    set()
    addEventListener('scroll', on, { passive: true })
    return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])
}

// Glow widgets lean toward the pointer: --tx/--ty give the axis, --tm how far.
function useTilt(selector) {
  useEffect(() => {
    if (!matchMedia('(hover: hover)').matches) return undefined
    const els = [...document.querySelectorAll(selector)]
    const offs = els.map((el) => {
      el.classList.add('tilt')
      const move = (e) => {
        const r = el.getBoundingClientRect()
        const x = ((e.clientX - r.left) / r.width) * 2 - 1
        const y = ((e.clientY - r.top) / r.height) * 2 - 1
        const m = Math.min(1, Math.hypot(x, y))
        el.style.setProperty('--tx', x.toFixed(3))
        el.style.setProperty('--ty', (-y).toFixed(3))
        el.style.setProperty('--tm', m.toFixed(3))
      }
      const leave = () => el.style.setProperty('--tm', 0)
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
    })
    return () => offs.forEach((f) => f())
  }, [selector])
}

// Local preview only: switch between the opening animations and replay them.
function IntroPicker() {
  if (!import.meta.env.DEV) return null
  const cur = new URLSearchParams(window.location.search).get('intro')
  return (
    <nav className="intro-picker" aria-label="Preview opening animation">
      <span>Intro</span>
      {INTROS.map((n) => <a key={n} href={`?intro=${n}`} className={cur === n ? 'on' : ''}>{n}</a>)}
      <a href="?" className={!cur ? 'on' : ''}>none</a>
    </nav>
  )
}

// The full-screen layer the opening animations reveal the hero through (styled in Intro.css;
// it only shows while <html> has the `intro` class).
function IntroVeil() {
  return (
    <div className="intro-veil" aria-hidden="true">
      <svg>
        <filter id="ink-rough" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="iv-cover" />
      <div className="iv-rim" />
      <div className="iv-band" />
      <div className="iv-stream" />
      <div className="iv-ring" />
    </div>
  )
}

export default function App() {
  useReveal()
  useScrollVar()
  useTilt('.impact .glow, .partners li')
  return (
    <>
      <div className="aurora" aria-hidden="true"><div className="aurora-spin"><i /><i /><i /><i /></div></div>
      <div className="grain" aria-hidden="true" />
      <IntroPicker />
      <IntroVeil />
      <Hero />
      <main>
        <Impact />
        <section id="work" className="section">
          <h2>Selected work</h2>
          <p className="section-lede">
            I design, build and run every one of these myself, from the database rules to the
            last right-to-left Arabic label.
          </p>
          {projects.map((p, i) => <Project key={p.id} p={p} index={i} />)}

          {smallBuilds.length > 0 && <div className="small-builds">
            {smallBuilds.map((b) => (
              <div key={b.name} className="card">
                <h3>{b.name}</h3>
                <p>{b.text}</p>
              </div>
            ))}
          </div>}
        </section>

        <section className="section">
          <h2>Bringing institutions together</h2>
          <p className="section-lede">
            Beyond the code, I bring institutions in Indonesia, Saudi Arabia and Türkiye together.
            Agreements I facilitated:
          </p>
          <ul className="partners">
            {partnerships.map((x) => (
              <li key={x.a.name + x.b.name}>
                <div className="pair">
                  <Partner p={x.a} />
                  <span className="link" aria-hidden="true"><i /></span>
                  <Partner p={x.b} />
                </div>
                <span className="kind">{x.kind}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="journey" className="section">
          <h2>On the ground</h2>
          <p className="section-lede">
            Away from the screen: visits to universities, meetings with partners and
            community work across Indonesia.
          </p>
          <Journey />
        </section>

        <section className="section two-col">
          <div>
            <h2>Experience</h2>
            <ul className="timeline">
              {experience.map((e) => (
                <li key={e.org} className={e.logo ? 'has-logo' : ''}>
                  {e.logo && <OrgLogo name={e.logo} org={e.org} />}
                  <span className="when">{[e.when, e.where].filter(Boolean).join(' · ')}</span>
                  <strong>{e.role}</strong>
                  <span>{e.org}</span>
                  {e.note && <small>{e.note}</small>}
                </li>
              ))}
            </ul>
            <h2 className="mt">Education</h2>
            <ul className="timeline">
              {education.map((e) => (
                <li key={e.name} className={e.logo ? 'has-logo' : ''}>
                  {e.logo && <OrgLogo name={e.logo} org={e.org} />}
                  {e.when && <span className="when">{e.when}</span>}
                  <strong>{e.name}</strong>
                  <span>{e.org}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Skills</h2>
            <ul className="chips big">
              {skills.map((s) => <li key={s}>{s}</li>)}
            </ul>
            <h2 className="mt">Languages</h2>
            <ul className="langs">
              {languages.map((l) => (
                <li key={l.name}><strong>{l.name}</strong><span>{l.level}</span></li>
              ))}
            </ul>
          </div>
        </section>

        <section id="contact" className="section contact">
          <div className="closing-orb" aria-hidden="true" />
          <h2>Let’s build something that teaches</h2>
          <p className="section-lede">
            Open to projects, partnerships and institutions working in education.
          </p>
          <div className="actions center">
            <a className="btn btn-light" href={`mailto:${profile.email}`}>{profile.email}</a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
          <p className="sign-off">© {new Date().getFullYear()} {profile.name} · Jakarta, Indonesia</p>
        </section>
      </main>
    </>
  )
}
