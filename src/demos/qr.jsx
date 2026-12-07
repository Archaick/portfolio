// A QR-like pattern for the demos: three finder squares and fixed pseudo-random modules.
const N = 21
const QR = (() => {
  let s = 42
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const finder = (x, y) =>
    [[0, 0], [14, 0], [0, 14]].some(([fx, fy]) => {
      const dx = x - fx
      const dy = y - fy
      if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null
      return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
    })
  const inFinderZone = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)
  let d = ''
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const on = inFinderZone(x, y) ? finder(x, y) : rnd() < 0.48
      if (on) d += `M${x} ${y}h1v1h-1z`
    }
  }
  return d
})()

export default function QrCode({ className, logo }) {
  return (
    <svg viewBox={`-1 -1 ${N + 2} ${N + 2}`} className={className} aria-hidden="true" shapeRendering="crispEdges">
      <rect x="-1" y="-1" width={N + 2} height={N + 2} fill="#fff" />
      <path d={QR} fill="#14213d" />
      {logo && (
        <>
          <rect x="7.5" y="7.5" width="6" height="6" rx="1" fill="#fff" />
          <image href={logo} x="8" y="8" width="5" height="5" />
        </>
      )}
    </svg>
  )
}
