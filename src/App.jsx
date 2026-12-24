import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import Hero from './Hero'
import Dawn from './space/Dawn'
import earthWhole from './assets/earth/earth-night.webp'
import earthNear from './assets/earth/earth-night-tour.webp'
import clouds from './assets/earth/clouds.webp'
import galaxy from './assets/earth/milky-way.webp'
import Journey from './Journey'
import portrait from './assets/saeed.webp'
import {
  education, experience, languages, partnerships, profile, projects, skills,
} from './content'

// The Earth behind the page (3D, loaded after the words). For visitors who ask for less motion, or
// whose device cannot draw it, a still picture of it stands in its place.
function NoSpace({ onFail }) {
  useEffect(() => onFail(), [onFail])
  return null
}
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fetched = () => import('./space/Space').catch(() => ({ default: NoSpace }))
// the 3D Earth and its pictures are asked for at once and together, not one after the other
const early = calm() ? null : fetched()
if (early) [earthWhole, earthNear, clouds, galaxy].forEach((src) => { new Image().src = src })
const Space = lazy(() => early ?? fetched())
function Backdrop() {
  const [still, setStill] = useState(calm)
  const [dawn, setDawn] = useState(true)
  const fail = useCallback(() => setStill(true), [])
  const ready = useCallback(() => setTimeout(() => setDawn(false), 1500), []) // once it has faded in
  if (still) return <div className="space-still" aria-hidden="true" />
  return (
    <>
      {dawn && <Dawn />}
      <Suspense fallback={null}><Space onReady={ready} onFail={fail} /></Suspense>
    </>
  )
}

// a demo that cannot be fetched says so in its own place; the page goes on without it
const Missing = () => <div className="demo-loading">This sample didn’t load. Refresh the page to try again.</div>
const demo = (load) => lazy(() => load().catch(() => ({ default: Missing })))
const DEMOS = {
  quiz: demo(() => import('./demos/JisrQuiz')),
  globe: demo(() => import('./demos/TadarusGlobe')),
  portal: demo(() => import('./demos/HijazPortal')),
  village: demo(() => import('./demos/VillageMap')),
  campaign: demo(() => import('./demos/CampaignSite')),
}

// A demo is loaded when it is about to be seen, in a space already kept for it.
function Demo({ p }) {
  const Live = DEMOS[p.demo]
  const box = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) { setNear(true); return undefined }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNear(true); io.disconnect() }
    }, { rootMargin: '900px 0px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])
  const wait = <div className={`demo-loading ${p.demo}`}>Loading {p.name}</div>
  return (
    <div className="demo" ref={box}>
      {near ? <Suspense fallback={wait}><Live /></Suspense> : wait}
    </div>
  )
}

const LOGOS = import.meta.glob('./assets/partners/*.webp', { eager: true, import: 'default' })
const ORG_LOGOS = import.meta.glob('./assets/orgs/*.webp', { eager: true, import: 'default' })

function OrgLogo({ name }) {
  const src = ORG_LOGOS[`./assets/orgs/${name}.webp`]
  return src ? <img className="org-logo" src={src} alt="" width="44" height="44" loading="lazy" /> : <span />
}

function Partner({ p }) {
  return (
    <div className="partner">
      <div className="logo">
        {p.logo ? <img src={LOGOS[`./assets/partners/${p.logo}.webp`]} alt="" loading="lazy" /> : <span lang="ar" dir="rtl">{p.ar}</span>}
      </div>
      <div>
        <strong>{p.name}</strong>
        <span>{p.place}</span>
      </div>
    </div>
  )
}

function Project({ p }) {
  const [open, setOpen] = useState(false)
  return (
    <article className={`screen project ${p.id}`} id={p.id} data-view={p.id}>
      <div className="wrap project-grid">
        <div className="project-text">
          <h2>{p.name}</h2>
          <p className="tagline">{p.tagline}</p>
          {/* the details take the place of the summary, so the project still fits one screen */}
          {!open && <p className="soft">{p.problem}</p>}
          {!open && <p className="soft role">{p.role}</p>}
          <div className="actions">
            {p.url && <a className="btn btn-sun" href={p.url} target="_blank" rel="noreferrer">Visit {p.host}</a>}
            {p.page && <a className="btn btn-sun" href={p.page.href}>{p.page.label}</a>}
            <button type="button" className="btn btn-line more" aria-expanded={open} aria-controls={`${p.id}-details`} onClick={() => setOpen((o) => !o)}>
              {open ? 'Hide details' : 'What I built'}
            </button>
          </div>
          <ul className="built" id={`${p.id}-details`} hidden={!open}>{p.built.map((b) => <li key={b}>{b}</li>)}</ul>
        </div>
        <Demo p={p} />
      </div>
    </article>
  )
}

function Record({ title, rows }) {
  return (
    <>
      <h2>{title}</h2>
      <ul className="record">
        {rows.map((e) => (
          <li key={e.name || e.org}>
            <OrgLogo name={e.logo} />
            <div>
              <strong>{e.role || e.name}</strong>
              <span>{e.where ? `${e.org}, ${e.where}` : e.org}</span>
            </div>
            <time>{e.when}</time>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function App() {
  return (
    <>
      <Backdrop />
      <div className="top">
        <a className="who" href="#top">
          <img src={portrait} alt="" width="36" height="36" />
          {profile.name}
        </a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#agreements">Partnerships</a>
          <a href="#experience">Experience</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
      <Hero />
      <main>
        <div id="work">{projects.map((p) => <Project key={p.id} p={p} />)}</div>

        <section id="agreements" className="screen" data-view="agreements">
          <div className="wrap">
            <div className="agreements">
              <h2>Bringing institutions together</h2>
              <p className="soft">Beyond the code, I connect universities and foundations. I facilitated these three agreements.</p>
              <ul>
                {partnerships.map((x) => (
                  <li key={x.a.name + x.b.name}>
                    <Partner p={x.a} />
                    <Partner p={x.b} />
                    <span className="kind">{x.kind}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="journey" className="screen" data-view="journey">
          <div className="wrap">
            <h2>On the ground</h2>
            <p className="soft">Away from the screen: university visits, partner meetings and community work across Indonesia.</p>
            <Journey />
          </div>
        </section>

        <section id="experience" className="screen" data-view="experience">
          <div className="wrap career">
            <div><Record title="Experience" rows={experience} /></div>
            <div><Record title="Education" rows={education} /></div>
            <div className="know">
              <h2>Skills and languages</h2>
              <p>{skills.join(', ')}.</p>
              <p>{languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(', ')}.</p>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="screen contact" data-view="contact">
        <div className="wrap">
          <h2>{profile.closing}</h2>
          <p>{profile.closingSub}</p>
          <div className="actions">
            <a className="btn btn-sun" href={`mailto:${profile.email}`}>{profile.email}</a>
            <a className="btn btn-line" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn btn-line" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <p className="wrap small">© {new Date().getFullYear()} {profile.name}, Jakarta. This site counts visits by country and city; no personal data is stored. City lights: NASA Black Marble.</p>
      </footer>
    </>
  )
}
