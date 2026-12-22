import { profile } from './content'

export default function Hero() {
  return (
    <header className="screen hero" id="top" data-view="hero">
      <div className="wrap">
        <h1>{profile.headline}</h1>
        <p>{profile.sub}</p>
        <div className="actions">
          <a className="btn btn-sun" href="#jisr">See my work</a>
          <a className="btn btn-line" href={`mailto:${profile.email}`}>Email me</a>
        </div>
      </div>
    </header>
  )
}
