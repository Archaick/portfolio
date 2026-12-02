import { useId } from 'react'

// Live liquid inside each glow widget, one idea per number:
//   swirl  — 140+ students: light churning in a blender vortex
//   merge  — 3 agreements: three drops that flow together into one and part again
//   routes — 3 countries: three points joined by arcs, light travelling between them
//   fill   — 7+ years: a liquid level that rises and ripples
// Pure SVG + CSS (a "gooey" blur-and-threshold filter makes the drops merge like liquid).
export default function WidgetFx({ kind }) {
  const id = useId().replace(/:/g, '')
  const goo = (
    <filter id={`goo${id}`} x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="b" />
      <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
    </filter>
  )

  if (kind === 'swirl') {
    return (
      <svg className="fx fx-swirl" viewBox="0 0 100 90" aria-hidden="true">
        <defs>{goo}</defs>
        <g filter={`url(#goo${id})`}>
          <g className="orbit o1"><circle cx="50" cy="9" r="5" /><circle cx="50" cy="81" r="4" /></g>
          <g className="orbit o2"><circle cx="14" cy="45" r="4.4" /><circle cx="86" cy="45" r="3.4" /></g>
          <g className="orbit o3"><circle cx="24" cy="20" r="3" /><circle cx="76" cy="70" r="3.2" /></g>
        </g>
        <g className="orbit o4"><path d="M50 6 A39 39 0 0 1 89 45" /><path d="M50 84 A39 39 0 0 1 11 45" /></g>
      </svg>
    )
  }

  if (kind === 'merge') {
    return (
      <svg className="fx fx-merge" viewBox="0 0 100 90" aria-hidden="true">
        <defs>{goo}</defs>
        <g filter={`url(#goo${id})`}>
          <circle className="drop d1" cx="50" cy="80" r="6.5" />
          <circle className="drop d2" cx="50" cy="80" r="6.5" />
          <circle className="drop d3" cx="50" cy="80" r="6.5" />
        </g>
      </svg>
    )
  }

  if (kind === 'routes') {
    // Jakarta, Makkah, Istanbul placed loosely, as on a map
    const A = [84, 74]
    const B = [16, 70]
    const C = [50, 12]
    const arc = (p, q, lift) => {
      const mx = (p[0] + q[0]) / 2
      const my = (p[1] + q[1]) / 2 - lift
      return `M${p[0]} ${p[1]} Q${mx} ${my} ${q[0]} ${q[1]}`
    }
    return (
      <svg className="fx fx-routes" viewBox="0 0 100 90" aria-hidden="true">
        {[arc(A, B, -14), arc(B, C, 16), arc(A, C, 16)].map((d, i) => (
          <g key={d}>
            <path className="track" d={d} />
            <path className={`pulse p${i}`} d={d} pathLength="100" />
          </g>
        ))}
        {[A, B, C].map(([x, y], i) => (
          <g key={x}>
            <circle className={`ping g${i}`} cx={x} cy={y} r="3" />
            <circle className="city" cx={x} cy={y} r="2.2" />
          </g>
        ))}
      </svg>
    )
  }

  // fill: two waves drifting at different speeds over a rising level
  const wave = 'M0 6 Q12.5 0 25 6 T50 6 T75 6 T100 6 T125 6 T150 6 T175 6 T200 6 V26 H0 Z' // ends exactly at the widget's bottom edge
  return (
    <svg className="fx fx-fill" viewBox="0 0 100 90" preserveAspectRatio="none" aria-hidden="true">
      <g className="level">
        <path className="wave w1" d={wave} />
        <path className="wave w2" d={wave} />
      </g>
    </svg>
  )
}
