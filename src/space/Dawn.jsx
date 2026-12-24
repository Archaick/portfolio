import { useLayoutEffect, useState } from 'react'
import { fitHero } from './fit'

// The Sun over the Earth's edge, drawn by the browser alone so that it is there as soon as the
// headline is. The 3D Earth fades in over it, standing in the same place.
const GLARE = Array.from({ length: 22 }, (_, i) => {
  const r = (i / 21) ** 2
  const l = (1.5 / (1 + (r / 0.03) ** 2) + 0.2 / (1 + (r / 0.13) ** 2) + 0.03 / (1 + (r / 0.1) ** 2)) * (1 - r) ** 2
  // the Sun itself is white, whatever its glare
  const c = [1.25, 0.86, 0.5].map((k) => (r < 0.03 ? 255 : Math.round(255 * (1 - Math.exp(-l * k * 1.7)))))
  return `rgb(${c}) ${(r * 100).toFixed(2)}%`
}).join(',')

export default function Dawn() {
  const [at, setAt] = useState(null)
  useLayoutEffect(() => {
    if (window.scrollY > window.innerHeight * 0.3) return undefined
    const fit = () => setAt(fitHero(document.documentElement.clientWidth, document.querySelector('.space-dawn').clientHeight))
    fit()
    document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  const disc = (x, y, r) => ({ left: x - r, top: y - r, width: 2 * r, height: 2 * r })
  return (
    <div className="space-dawn" aria-hidden="true">
      {at && (
        <>
          <i className="dawn-glare" style={{ ...disc(...at.sun, at.lens * 0.6), background: `radial-gradient(closest-side, ${GLARE})` }} />
          <i
            className="dawn-rim"
            style={{
              ...disc(at.cx, at.cy, at.r + 3),
              background: `radial-gradient(circle at ${at.sun[0] - at.cx + at.r + 3}px ${at.sun[1] - at.cy + at.r + 3}px, #fff 0, #ffe2b0 ${at.r * 0.2}px, #c98a55 ${at.r * 0.5}px, #4a4a58 ${at.r}px, #1a2130 ${at.r * 1.9}px)`,
            }}
          />
          <i className="dawn-earth" style={disc(at.cx, at.cy, at.r)} />
        </>
      )}
    </div>
  )
}
