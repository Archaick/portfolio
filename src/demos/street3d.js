import * as THREE from 'three'
import dirtUrl from '../assets/street/dirt.webp'
import mangoUrl from '../assets/street/mango.webp'
import plankUrl from '../assets/street/plank.webp'
import plasterUrl from '../assets/street/plaster.webp'
import tinUrl from '../assets/street/tin.webp'

// The campaign's street in 3D: five homes, before an attack and at three moments after it, in
// photographed surfaces (zinc, planks, plaster, earth, leaves). In the portfolio's demo it is a still
// picture, drawn when a moment is chosen; the page /one-street walks through it with `film`.
// Never people: what changes is the street itself. Metres; the viewer stands across the road.

const HOMES = [
  { x: -17.4, w: 7, wall: '#efe0c2', roof: '#b4bbbe', porch: true, washing: true },
  { x: -8.7, w: 6.4, wall: '#b98359', roof: '#98a2a6', plank: true, scooter: '#b3282f' },
  { x: 0, w: 7.4, wall: '#f4efe4', roof: '#a8604f', porch: true },
  { x: 8.9, w: 7, wall: '#d5e5de', roof: '#8d9ba1', sign: 'Clinic' },
  { x: 18.2, w: 8, wall: '#eedd9e', roof: '#a9553f', sign: 'School', porch: true },
]
const LOOKS = {
  before: ['ok', 'ok', 'ok', 'ok', 'ok'],
  moment: ['ok', 'hit', 'hit', 'hit', 'ok'],
  weeks: ['ok', 'empty', 'tarp', 'closed', 'ok'],
  years: ['ok', 'ok', 'rebuilt', 'ok', 'empty'],
}
// what each numbered point is about, in the same order as PHASES' points
const ANCHORS = {
  moment: [[4.4, 6.6, -3], [-8.7, 4.4, 1.5], [13.4, 4.6, 3.6]],
  weeks: [[14.2, 2.6, 4.4], [-4.6, 2.3, 5.4], [8.9, 3.6, 3.4]],
  years: [[4.4, 1.9, 4.6], [0, 4.3, 1.5], [18.2, 3.7, 3.4]],
}
const LIGHT = {
  before: { sky: ['#6fa3cf', '#f6e3c4'], fog: '#eadcc4', sun: '#ffe2b4', power: 3.6, fill: 1.45, far: 170 },
  moment: { sky: ['#8c8174', '#d9c3a3'], fog: '#cbb69a', sun: '#ffd9a6', power: 1.7, fill: 1.0, far: 74 },
  weeks: { sky: ['#8f9ba7', '#d3d9dd'], fog: '#c6ced3', sun: '#eef2f6', power: 1.0, fill: 1.5, far: 120 },
  years: { sky: ['#3f86c8', '#cfe6f6'], fog: '#cfe2ef', sun: '#fff0d6', power: 4, fill: 1.5, far: 190 },
}
const DEEP = 6
const WALL = 2.9
const RISE = 1.75
const OUT = 0.65

export async function createStreet(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.toneMappingExposure = 1.25
  const camera = new THREE.PerspectiveCamera(27, 2, 0.5, 400)
  const bin = new Set()
  const own = (o) => { bin.add(o); return o }

  const loader = new THREE.TextureLoader()
  const photo = async (url, mirror = true) => {
    const t = own(await loader.loadAsync(url))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    if (mirror) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
    return t
  }
  const [dirt, mango, plank, plaster, tin] = await Promise.all([photo(dirtUrl), photo(mangoUrl, false), photo(plankUrl), photo(plasterUrl), photo(tinUrl)])

  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const canvasTexture = (w, h, draw) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const t = own(new THREE.CanvasTexture(c))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  const smoke = canvasTexture(256, 256, (g) => {
    for (let i = 0; i < 170; i++) {
      const a = rnd() * 6.3
      const d = Math.sqrt(rnd()) * 74
      const r = 14 + rnd() * 36
      const [x, y] = [128 + Math.cos(a) * d, 128 + Math.sin(a) * d]
      const v = Math.round(150 + (128 - y) * 0.55 + rnd() * 50)
      const f = g.createRadialGradient(x, y, 0, x, y, r)
      f.addColorStop(0, `rgba(${v},${v - 8},${v - 20},.17)`)
      f.addColorStop(1, `rgba(${v},${v - 8},${v - 20},0)`)
      g.fillStyle = f
      g.fillRect(0, 0, 256, 256)
    }
  })
  const words = (text, back, front) => canvasTexture(512, 128, (g) => {
    g.fillStyle = back
    g.fillRect(0, 0, 512, 128)
    g.strokeStyle = front
    g.lineWidth = 8
    g.strokeRect(10, 10, 492, 108)
    g.fillStyle = front
    g.font = "600 74px 'Readex Pro', sans-serif"
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 256, 70)
  })
  const signs = { Clinic: words('Clinic', '#f7f8f6', '#1f6076'), School: words('School', '#f7f8f6', '#31507a'), closed: words('CLOSED', '#b32a2c', '#ffffff') }

  // photographs laid by the metre, so a plank is a plank wide whatever it covers
  const lay = (geo, size) => {
    const { position: p, normal: n, uv } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))]
      if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size)
      else if (ax > az) uv.setXY(i, p.getZ(i) / size, p.getY(i) / size)
      else uv.setXY(i, p.getX(i) / size, p.getY(i) / size)
    }
    return geo
  }
  const mats = new Map()
  const mat = (color, more = {}) => {
    const key = color + JSON.stringify({ ...more, map: more.map?.uuid, bumpMap: more.bumpMap?.uuid })
    if (!mats.has(key)) mats.set(key, own(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...more })))
    return mats.get(key)
  }
  const wood = (c = '#7a5a40') => mat(c, { map: plank })

  function build(phase) {
    seed = 97
    const look = LIGHT[phase]
    const fair = phase === 'years' || phase === 'before'
    const [scraps, puffs, sway] = [[], [], []]
    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog(look.fog, 26, look.far)
    const put = (geo, material, x = 0, y = 0, z = 0, into = scene) => {
      const m = new THREE.Mesh(own(geo), material)
      m.position.set(x, y, z)
      m.castShadow = m.receiveShadow = true
      into.add(m)
      return m
    }
    const box = (w, h, d, material, x, y, z, into, size = 2.4) => put(lay(new THREE.BoxGeometry(w, h, d), size), material, x, y, z, into)
    const stick = (a, b, r, material, into) => {
      const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)]
      const m = put(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 8), material, 0, 0, 0, into)
      m.position.copy(p).lerp(q, 0.5)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize())
      return m
    }

    // ---- the sky, painted once, and its light ----
    const sky = canvasTexture(2048, 512, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h)
      f.addColorStop(0, look.sky[0])
      f.addColorStop(1, look.sky[1])
      g.fillStyle = f
      g.fillRect(0, 0, w, h)
      const clouds = fair ? 34 : phase === 'weeks' ? 90 : 60
      for (let i = 0; i < clouds; i++) {
        const cx = rnd() * w
        const cy = h * (0.18 + rnd() * 0.72)
        const wide = 60 + rnd() * 190
        for (let k = 0; k < 46; k++) {
          const x = cx + (rnd() + rnd() - 1) * wide
          const y = cy + (rnd() + rnd() - 1) * wide * 0.17
          const r = 8 + rnd() * wide * 0.2
          const t = fair ? '255,255,255' : rnd() > 0.5 ? (phase === 'weeks' ? '232,236,239' : '232,214,186') : (phase === 'weeks' ? '128,139,150' : '142,126,108')
          const c = g.createRadialGradient(x, y, 0, x, y, r)
          c.addColorStop(0, `rgba(${t},.09)`)
          c.addColorStop(1, `rgba(${t},0)`)
          g.fillStyle = c
          g.fillRect(x - r, y - r, r * 2, r * 2)
        }
      }
    })
    const back = new THREE.Mesh(own(new THREE.PlaneGeometry(420, 90)), own(new THREE.MeshBasicMaterial({ map: sky, fog: false, toneMapped: false })))
    back.position.set(60, 38, -120)
    scene.add(back)
    scene.add(new THREE.HemisphereLight(look.sky[1], '#8f7a5e', look.fill))
    const sun = new THREE.DirectionalLight(look.sun, look.power)
    sun.position.set(-17, 24, 26)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 22, bottom: -20, near: 1, far: 90 })
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.04
    sun.shadow.radius = fair ? 2 : 7
    scene.add(sun)

    // ---- the ground: earth, grass at its edges, the road ----
    const land = lay(new THREE.PlaneGeometry(240, 130, 160, 90).rotateX(-Math.PI / 2), 3.4)
    const hue = new Float32Array(land.attributes.position.count * 3)
    const [soil, grass] = [new THREE.Color(phase === 'weeks' ? '#8f7b61' : '#b08e68'), new THREE.Color(fair ? '#6f8a45' : '#7d8157')]
    const mix = new THREE.Color()
    for (let i = 0; i < land.attributes.position.count; i++) {
      const [x, z] = [land.attributes.position.getX(i), land.attributes.position.getZ(i)]
      const n = Math.sin(x * 0.55 + Math.sin(z * 0.8)) * Math.cos(z * 0.62 + x * 0.21) * 0.5 + 0.5
      mix.copy(soil).lerp(grass, Math.min(1, n * 0.75 + (z < -2 ? 0.35 : 0) + (z < -8 ? 0.4 : 0))).toArray(hue, i * 3)
    }
    land.setAttribute('color', new THREE.BufferAttribute(hue, 3))
    put(land, mat('#ffffff', { map: dirt, bumpMap: dirt, bumpScale: 1.5, vertexColors: true, roughness: 1 }), 0, 0, -30)
    box(240, 0.1, 6.4, mat(phase === 'moment' ? '#77706a' : '#5c5e62', { map: dirt, bumpMap: dirt, bumpScale: 0.8 }), 0, 0, 10.6, scene, 1.7)
    for (let x = -40; x < 42; x += 5) box(2.2, 0.012, 0.13, mat('#d9d3c2', { map: plaster }), x, 0.058, 10.6)
    box(240, 0.16, 0.22, mat('#a9a59b', { map: plaster }), 0, 0.03, 7.2)

    // ---- trees: crowns of photographed leaves ----
    const leaf = own(new THREE.MeshStandardMaterial({ map: mango, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, color: fair ? '#e6f0d0' : phase === 'weeks' ? '#b9bfae' : '#b5a88e' }))
    const card = own(new THREE.PlaneGeometry(1, 1))
    const shade = own(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mango, alphaTest: 0.45, side: THREE.DoubleSide }))
    const tree = (x, z, size, cards = 9) => {
      stick([x, 0, z], [x + size * 0.05, size * 0.62, z], size * 0.035, mat('#5d4a39', { map: plank }))
      for (let i = 0; i < cards; i++) {
        const m = new THREE.Mesh(card, leaf)
        m.customDepthMaterial = shade
        m.scale.setScalar(size * (0.62 + rnd() * 0.3))
        m.position.set(x + (rnd() - 0.5) * size * 0.62, size * (0.62 + rnd() * 0.34), z + (rnd() - 0.5) * size * 0.5)
        m.rotation.set((rnd() - 0.5) * 0.4, (rnd() - 0.5) * 1.5, (rnd() - 0.5) * 0.7)
        if (rnd() > 0.5) m.scale.x *= -1
        m.castShadow = m.receiveShadow = true
        scene.add(m)
        sway.push({ m, axis: 'z', by: 0.022, turn: m.rotation.z, at: x })
      }
    }
    for (let i = 0; i < 48; i++) tree(-50 + i * 3.3 + rnd() * 2, -22 - rnd() * 22, 7 + rnd() * 5, 5)
    ;[[-12.9, -5, 7], [-4.6, -7, 7.6], [13.4, -6.5, 7.8], [25.4, -4, 7.2], [-24.2, -3, 8], [4.6, -8, 6.6]].forEach(([x, z, s]) => tree(x, z, s, 12))
    // shrubs against the walls
    ;[-21.3, -13.2, 4.1, 13, 22.8].forEach((x) => {
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(card, leaf)
        m.customDepthMaterial = shade
        m.scale.setScalar(1.1 + rnd() * 0.5)
        m.position.set(x + (rnd() - 0.5) * 0.7, 0.5, 2.2 + rnd() * 0.8)
        m.rotation.y = (rnd() - 0.5) * 1.2
        m.castShadow = true
        scene.add(m)
      }
    })

    // ---- the homes ----
    const home = (h, state) => {
      const g = new THREE.Group()
      g.position.x = h.x
      scene.add(g)
      const { w } = h
      const front = DEEP / 2
      const hit = state === 'hit'
      const shut = state === 'empty' || state === 'closed'
      const wall = mat(h.wall, h.plank ? { map: plank, bumpMap: plank, bumpScale: 2 } : { map: plaster, bumpMap: plaster, bumpScale: 0.6 })
      const dark = mat('#17140f', { roughness: 1 })
      box(w, WALL, DEEP, [wall, wall, dark, dark, wall, wall], 0, WALL / 2, 0, g)
      box(w + 0.16, 0.42, DEEP + 0.16, mat('#8f8a80', { map: plaster }), 0, 0.21, 0, g)
      // gable ends
      const gable = new THREE.Shape([new THREE.Vector2(-DEEP / 2, 0), new THREE.Vector2(DEEP / 2, 0), new THREE.Vector2(0, RISE)])
      for (const side of [-1, 1]) {
        const m = put(lay(new THREE.ExtrudeGeometry(gable, { depth: 0.12, bevelEnabled: false }), 2.4), wall, side * (w / 2 - 0.06) - 0.06, WALL, 0, g)
        m.rotation.y = Math.PI / 2
      }
      // the roof: sheets of zinc over beams, front and back
      const run = DEEP / 2 + OUT
      const slope = Math.atan2(RISE, DEEP / 2)
      const long = run / Math.cos(slope)
      const count = Math.round((w + 0.9) / 0.95)
      const each = (w + 0.9) / count
      const lost = hit ? [1, 2, 4, 5] : []
      const fresh = state === 'rebuilt'
      for (const side of [1, -1]) {
        const plane = new THREE.Group()
        plane.position.set(0, WALL + RISE + 0.06, 0)
        plane.rotation.x = side * slope
        g.add(plane)
        for (let i = 0; i < count; i++) {
          if (side === 1 && lost.includes(i)) continue
          const x = -(w + 0.9) / 2 + (i + 0.5) * each
          const old = !fresh && rnd() < 0.24
          const tone = new THREE.Color(fresh ? '#e6ebee' : old ? '#a5694a' : h.roof).multiplyScalar(0.9 + rnd() * 0.16)
          const m = box(each * 1.03, 0.03, long, mat(`#${tone.getHexString()}`, { map: tin, bumpMap: tin, bumpScale: 3, metalness: fresh ? 0.45 : 0.15, roughness: fresh ? 0.38 : 0.66 }), x, i % 2 ? 0.02 : 0, (side * long) / 2, plane, 1.9)
          if (hit && side === 1 && (lost.includes(i - 1) || lost.includes(i + 1))) m.rotation.set(-0.12 - rnd() * 0.12, (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.2)
        }
        for (let i = 0; i <= 5; i++) box(0.09, 0.14, long * 0.98, wood(), -w / 2 + (i * w) / 5, -0.13, (side * long) / 2, plane)
        for (let i = 1; i < 4; i++) box(w + 0.5, 0.06, 0.09, wood(), 0, -0.04, (side * long * i) / 3.4, plane)
      }
      box(w + 0.95, 0.06, 0.42, mat(fresh ? '#dfe5e8' : h.roof, { map: tin }), 0, WALL + RISE + 0.1, 0, g)
      if (state === 'tarp') {
        const cloth = new THREE.PlaneGeometry(w * 0.86, long * 0.98, 40, 24)
        const p = cloth.attributes.position
        for (let i = 0; i < p.count; i++) p.setZ(i, 0.1 + 0.05 * Math.sin(p.getX(i) * 4 + p.getY(i) * 2) + 0.05 * Math.sin(p.getY(i) * 7 + p.getX(i)) + rnd() * 0.02)
        cloth.computeVertexNormals()
        const sheet = put(cloth, mat('#1f5fc0', { roughness: 0.42, side: THREE.DoubleSide }), 0, WALL + RISE + 0.1, 0, g)
        sheet.geometry.rotateX(-Math.PI / 2).translate(0, 0, long / 2)
        sheet.rotation.x = slope
      }

      // windows and door
      const white = mat('#eeeae0', { map: plaster })
      const board = (bw, x, y, turn) => { const m = box(bw, 0.2, 0.05, wood('#a98760'), x, y, front + 0.13, g); m.rotation.z = turn }
      for (const wx of [-w * 0.31, w * 0.31]) {
        box(1.5, 1.35, 0.1, white, wx, 1.72, front + 0.02, g)
        box(1.28, 1.13, 0.06, hit ? dark : mat('#26333d', { roughness: 0.12, metalness: 0.5 }), wx, 1.72, front + 0.06, g)
        if (hit) {
          // what is left of the glass
          for (let i = 0; i < 7; i++) {
            const [cx, cy] = [(i % 2 ? 1 : -1) * 0.63, -0.54 + i * 0.16]
            const s = new THREE.Shape([new THREE.Vector2(cx, cy - 0.16), new THREE.Vector2(cx, cy + 0.18), new THREE.Vector2(cx * (0.25 + rnd() * 0.45), cy + (rnd() - 0.5) * 0.3)])
            put(new THREE.ShapeGeometry(s), mat('#b9c9cf', { roughness: 0.15, metalness: 0.3, side: THREE.DoubleSide }), wx, 1.72, front + 0.1, g)
          }
        } else {
          box(0.05, 1.13, 0.05, white, wx, 1.72, front + 0.1, g)
          box(1.28, 0.05, 0.05, white, wx, 1.95, front + 0.1, g)
        }
        box(1.66, 0.09, 0.26, white, wx, 1.02, front + 0.1, g)
        if (shut) { board(1.7, wx, 1.45, 0.06); board(1.7, wx, 1.78, -0.05); board(1.7, wx, 2.1, 0.03) }
      }
      box(1.16, 2.2, 0.1, white, 0, 1.1, front + 0.02, g)
      const door = box(0.98, 2.06, 0.07, hit ? dark : mat('#7a5335', { map: plank }), 0, 1.03, front + 0.06, g)
      if (hit) { const ajar = box(0.95, 2.02, 0.06, mat('#7a5335', { map: plank }), -0.72, 1.02, front + 0.42, g); ajar.rotation.set(0, -1.05, 0.06) } else door.receiveShadow = true
      if (shut) { board(1.6, 0, 1.0, 0.5); board(1.6, 0, 1.0, -0.5) }

      if (h.porch) {
        const reach = 1.9
        const lean = box(w * 0.94, 0.04, reach + 0.25, mat(fresh ? '#dfe5e8' : h.roof, { map: tin, bumpMap: tin, bumpScale: 3, roughness: 0.6 }), 0, 2.72, front + reach / 2 + 0.05, g, 1.9)
        lean.rotation.x = 0.17
        for (const px of [-1, -0.36, 0.36, 1]) box(0.11, 2.5, 0.11, wood('#8a6a4c'), px * w * 0.43, 1.25, front + reach - 0.05, g)
        box(w * 0.94, 0.2, reach, mat('#a39c8f', { map: plaster }), 0, 0.1, front + reach / 2, g)
      }
      const plate = (tex, sw, y, z) => put(new THREE.PlaneGeometry(sw, sw / 4), own(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })), 0, y, z, g)
      if (h.sign) plate(signs[h.sign], 2.5, h.porch ? 3.06 : 2.78, front + (h.porch ? 1.78 : OUT + 0.08))
      if (state === 'closed') plate(signs.closed, 1.5, 1.62, front + 0.2).rotation.z = -0.05

      if (h.washing && !hit) {
        const [a, b] = [w / 2 + 0.2, w / 2 + 1.5]
        for (const px of [a, b]) stick([px, 0, 4.6], [px, 1.9, 4.6], 0.04, wood(), g)
        stick([a, 1.82, 4.6], [b, 1.82, 4.6], 0.012, mat('#ddd8cc'), g)
        ;['#b9476c', '#33659c', '#ece6d8', '#cf8d2c'].forEach((c, i) => {
          const cloth = new THREE.PlaneGeometry(0.27, 0.62, 5, 6)
          const p = cloth.attributes.position
          for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 18 + i) * 0.04 * (0.4 - p.getY(k)))
          cloth.computeVertexNormals()
          cloth.translate(0, -0.31, 0) // it hangs from the line
          sway.push({ m: put(cloth, mat(c, { side: THREE.DoubleSide }), a + 0.2 + i * 0.3, 1.81, 4.6, g), axis: 'x', by: 0.16, turn: 0, at: i * 0.7 })
        })
      }
      if (h.scooter && state === 'ok') {
        const s = new THREE.Group()
        s.position.set(w / 2 - 1.1, 0, 4.7)
        s.rotation.y = 0.35
        g.add(s)
        const [paintwork, rubber] = [mat(h.scooter, { roughness: 0.3, metalness: 0.2 }), mat('#17181a')]
        for (const x of [-0.62, 0.62]) put(new THREE.TorusGeometry(0.24, 0.075, 10, 24), rubber, x, 0.31, 0, s)
        const body = put(new THREE.CapsuleGeometry(0.15, 0.62, 6, 12), paintwork, -0.32, 0.6, 0, s)
        body.rotation.z = 1.45
        box(0.5, 0.07, 0.26, paintwork, 0.18, 0.34, 0, s)
        const shield = box(0.07, 0.72, 0.34, paintwork, 0.5, 0.68, 0, s)
        shield.rotation.z = 0.28
        put(new THREE.CapsuleGeometry(0.1, 0.55, 6, 12), rubber, -0.3, 0.79, 0, s).rotation.z = 1.57
        stick([0.42, 1.02, -0.3], [0.42, 1.02, 0.3], 0.02, rubber, s)
      }
    }
    HOMES.forEach((h, i) => home(h, LOOKS[phase][i]))

    // ---- power poles and their wires ----
    const poles = [-31, -13, 4.6, 13.4, 31]
    const line = mat('#1b1b1d')
    const hang = (a, b, sag) => {
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2]
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...mid), new THREE.Vector3(...b))
      put(new THREE.TubeGeometry(curve, 30, 0.022, 5), line)
    }
    poles.forEach((x, i) => {
      const down = phase === 'moment' && i === 3
      const top = down ? [x + 2.5, 5.7, 6.2] : [x, 6.8, 6.2]
      stick([x, 0, 6.2], top, 0.11, mat('#8b8378', { map: plaster }))
      stick([top[0] - 0.05, top[1] - 0.5, 5.5], [top[0] - 0.05, top[1] - 0.5, 6.9], 0.05, wood())
      if (i && !(phase === 'moment' && i > 2)) for (const z of [5.6, 6.8]) hang([poles[i - 1], 6.35, z], [x, 6.35, z], 1.1)
    })
    if (phase === 'moment') {
      hang([4.6, 6.35, 5.6], [8.8, 0.08, 7.6], 1.6)
      hang([4.6, 6.35, 6.8], [7.4, 0.08, 9.2], 1.9)
      hang([15.8, 5.2, 5.6], [18.6, 0.08, 8.2], 1.2)
    }

    // ---- what this moment leaves on the street ----
    if (phase === 'moment') {
      const scrap = [['#b7a58d', plaster], ['#a08a70', plaster], ['#8d6a4c', plank], ['#8b979c', tin], ['#a35f4a', tin]]
      for (let i = 0; i < 190; i++) {
        const [c, map] = scrap[Math.floor(rnd() * scrap.length)]
        const near = rnd()
        const x = -11 + rnd() * 23
        const s = 0.08 + rnd() ** 3 * 0.55
        const flat = map === tin || map === plank
        const m = box(s * (flat ? 2.4 : 1.2), flat ? 0.04 : s * 0.7, s, mat(c, { map }), x, 0.06 + s * 0.2, 3.5 + near * near * 8.5)
        m.rotation.set((rnd() - 0.5) * 0.9, rnd() * 3, (rnd() - 0.5) * 0.7)
        scraps.push(m)
      }
      ;[[-5.4, 4.9, 0.5], [3.9, 5.4, -0.6], [6.4, 8.6, 1.2]].forEach(([x, z, turn]) => {
        const m = box(0.95, 0.04, 2.5, mat('#98a2a6', { map: tin, bumpMap: tin, bumpScale: 3 }), x, 0.22, z, scene, 1.9)
        m.rotation.set(0.1, turn, 0.12)
      })
      const puff = (x, y, z, size, tone, opacity) => {
        const m = own(new THREE.SpriteMaterial({ map: smoke, color: tone, transparent: true, opacity, depthWrite: false, rotation: rnd() * 6 }))
        const s = new THREE.Sprite(m)
        s.position.set(x, y, z)
        s.scale.setScalar(size)
        scene.add(s)
        puffs.push(s)
      }
      // the column behind the homes, darker at its heart, then dust rolling between them
      for (let i = 0; i < 80; i++) {
        const t = i / 80
        const wide = 2.2 + t * 6
        puff(4.4 + t * t * 7 + (rnd() - 0.5) * wide, 1 + t * 15, -5.5 + (rnd() - 0.5) * 3, 4.5 + t * 6, rnd() > 0.55 ? '#cdb799' : '#77695a', 0.62)
      }
      for (let i = 0; i < 44; i++) puff(-9 + rnd() * 24, 0.5 + rnd() * 1.6, -5 + rnd() * 10.5, 4 + rnd() * 4, '#d8c4a5', 0.2)
    }
    if (phase === 'weeks') {
      // a water tank on its stand, and the cans waiting at it
      for (const dx of [-0.55, 0.55]) for (const dz of [-0.5, 0.5]) box(0.1, 1, 0.1, wood(), 14.2 + dx, 0.5, 4.4 + dz)
      box(1.5, 0.09, 1.4, wood('#8a6a4c'), 14.2, 1.03, 4.4)
      put(new THREE.CylinderGeometry(0.66, 0.66, 1.25, 32), mat('#2c4e78', { roughness: 0.45 }), 14.2, 1.7, 4.4)
      for (const y of [1.35, 1.7, 2.05]) put(new THREE.TorusGeometry(0.66, 0.025, 8, 36), mat('#2c4e78', { roughness: 0.45 }), 14.2, y, 4.4).rotation.x = Math.PI / 2
      put(new THREE.SphereGeometry(0.66, 32, 12, 0, 7, 0, 1.57), mat('#274568', { roughness: 0.45 }), 14.2, 2.32, 4.4).scale.y = 0.3
      stick([14.2, 1.2, 5.05], [14.2, 1.2, 5.35], 0.035, mat('#8f9498', { metalness: 0.7, roughness: 0.4 }))
      ;['#d6a024', '#d6a024', '#e6e2d6', '#3a72ad', '#d6a024', '#d6a024', '#e6e2d6'].forEach((c, i) => {
        const x = 13.6 - i * 0.52
        const m = box(0.3, 0.42, 0.2, mat(c, { roughness: 0.5 }), x, 0.22, 5.7 + (i % 2) * 0.12)
        m.rotation.y = (rnd() - 0.5) * 0.7
        put(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 10), mat(c), x + 0.06, 0.47, m.position.z)
      })
      // a handcart with what a family could carry
      const cart = new THREE.Group()
      cart.position.set(-4.6, 0, 5.4)
      cart.rotation.y = -0.25
      scene.add(cart)
      box(1.9, 0.08, 1, wood('#8a6a4c'), 0, 0.62, 0, cart)
      for (const z of [-0.56, 0.56]) { put(new THREE.TorusGeometry(0.36, 0.045, 10, 30), mat('#1b1b1c'), 0, 0.4, z, cart); for (let k = 0; k < 4; k++) put(new THREE.BoxGeometry(0.7, 0.025, 0.025), mat('#8d8f90'), 0, 0.4, z, cart).rotation.z = (k * Math.PI) / 4 }
      for (const z of [-0.36, 0.36]) stick([-0.9, 0.62, z], [-1.9, 0.5, z], 0.03, wood(), cart)
      ;[['#7f3a45', -0.5, 0.95, 0.42], ['#3f5a7c', 0.15, 0.94, 0.4], ['#b48a45', 0.65, 0.92, 0.33], ['#6b6f52', -0.12, 1.38, 0.36]].forEach(([c, x, y, r]) => {
        const b = new THREE.SphereGeometry(r, 28, 20)
        const p = b.attributes.position
        for (let k = 0; k < p.count; k++) {
          const f = 1 + 0.07 * Math.sin(p.getX(k) * 13 + p.getY(k) * 9) * Math.cos(p.getZ(k) * 11)
          p.setXYZ(k, p.getX(k) * f * 1.15, p.getY(k) * f * 0.82, p.getZ(k) * f)
        }
        b.computeVertexNormals()
        put(b, mat(c, { map: plaster }), x, y, 0, cart)
      })
      box(0.72, 0.42, 0.5, mat('#4d3a2c', { roughness: 0.55 }), 0.5, 1.36, 0, cart).rotation.z = 0.12
    }
    if (phase === 'years') {
      // a patch of ground still to be cleared, taped off
      const posts = [[2.6, 5.3], [6.4, 5.3], [6.4, 3.2], [2.6, 3.2]]
      posts.forEach(([x, z], i) => {
        stick([x, 0, z], [x, 1.1, z], 0.045, wood('#a58a66'))
        const [nx, nz] = posts[(i + 1) % 4]
        const span = Math.hypot(nx - x, nz - z)
        for (const y of [0.6, 0.98]) for (let k = 0; k < span / 0.3; k++) {
          const f = (k + 0.5) / (span / 0.3)
          const m = put(new THREE.BoxGeometry(0.3, 0.07, 0.01), mat(k % 2 ? '#f3efe6' : '#c9302c', { roughness: 0.5 }), x + (nx - x) * f, y - 0.09 * Math.sin(Math.PI * f), z + (nz - z) * f)
          m.rotation.y = Math.atan2(-(nz - z), nx - x)
        }
      })
      const warn = canvasTexture(256, 256, (g) => {
        g.beginPath(); g.moveTo(128, 16); g.lineTo(246, 232); g.lineTo(10, 232); g.closePath()
        g.fillStyle = '#c9302c'; g.fill()
        g.beginPath(); g.moveTo(128, 62); g.lineTo(208, 212); g.lineTo(48, 212); g.closePath()
        g.fillStyle = '#fbf7ec'; g.fill()
        g.fillStyle = '#1b1b1b'; g.font = "700 116px 'Readex Pro', sans-serif"; g.textAlign = 'center'; g.fillText('!', 128, 200)
      })
      stick([4.4, 0, 5.36], [4.4, 1.2, 5.36], 0.04, wood('#a58a66'))
      put(new THREE.PlaneGeometry(1, 1), own(new THREE.MeshStandardMaterial({ map: warn, alphaTest: 0.5 })), 4.4, 1.42, 5.42)
      for (let i = 0; i < 26; i++) {
        const m = new THREE.Mesh(card, leaf)
        m.scale.setScalar(0.35 + rnd() * 0.4)
        m.position.set(2.8 + rnd() * 3.4, 0.16, 3.4 + rnd() * 1.7)
        m.rotation.y = rnd() * 3
        scene.add(m)
      }
    }
    // where each piece of the blast comes to rest, for blast() to bring it there
    scene.userData = {
      sway,
      scraps: scraps.map((m, i) => ({ m, to: m.position.clone(), turn: m.rotation.clone(), takes: 0.7 + ((i * 37) % 100) / 90, high: 1.5 + ((i * 53) % 100) / 22 })),
      puffs: puffs.map((m, i) => ({ m, to: m.position.clone(), size: m.scale.x, opacity: m.material.opacity, turn: m.material.rotation, wait: i < 80 ? (i / 80) * 1.3 : 0.15, spin: i % 2 ? 0.05 : -0.05 })),
    }
    return scene
  }

  // The blast as it happens, t seconds in: dust and smoke open out from behind the homes,
  // pieces of roof and wall land on the street, and the smoke keeps turning.
  const START = new THREE.Vector3(4.4, 0.8, -5.5)
  const blast = (scene, t) => {
    for (const { m, to, turn, takes, high } of scene.userData.scraps) {
      const k = Math.min(1, t / takes)
      m.position.set(START.x + (to.x - START.x) * (0.25 + 0.75 * k), 3 + (to.y - 3) * k * k + high * 4 * k * (1 - k), to.z * k)
      m.rotation.set(turn.x + (1 - k) * 9, turn.y + (1 - k) * 5, turn.z)
    }
    for (const { m, to, size, opacity, turn, wait, spin } of scene.userData.puffs) {
      const k = 1 - (1 - Math.min(1, Math.max(0, (t - wait) / 2.2))) ** 3
      m.position.lerpVectors(START, to, k)
      m.position.y += Math.sin(t * 0.25 + to.x) * 0.25 * k
      m.scale.setScalar(size * (0.2 + 0.8 * k) * (1 + 0.04 * Math.sin(t * 0.4 + to.y)))
      m.material.opacity = opacity * Math.min(1, k * 3)
      m.material.rotation = turn + spin * t
    }
  }

  const scenes = {}
  const at = new THREE.Vector3()
  const size = new THREE.Vector2()
  let shown = ''
  let phase = 'moment'
  const draw = () => {
    const [w, h] = [host.clientWidth, host.clientHeight]
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.set(-11, 3.9, 27)
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.aspect < 1.8 ? 27 : 31)) / camera.aspect))
    camera.lookAt(1.6, 3.5, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scenes[phase] ??= build(phase)
    renderer.render(scenes[phase], camera)
  }
  host.appendChild(renderer.domElement)
  return {
    show(next) { phase = next; draw() },
    resize: draw,
    /** make a scene ahead of time, so that arriving in it is smooth */
    ready(of) { scenes[of] ??= build(of); renderer.compile(scenes[of], camera) },
    /** one frame of the walk: scene, where to look, from how far, where in the picture that
        point sits (0 to 1), and for the blast how many seconds ago it was */
    film({ scene: of, at: aim, far, spot, side = 0.42, since = Infinity, shake = 0, wind = 0 }) {
      const [w, h] = [host.clientWidth, host.clientHeight]
      if (!w || !h) return
      const ratio = Math.min(1.5, window.devicePixelRatio || 1)
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
      renderer.getSize(size)
      if (size.x !== w || size.y !== h) renderer.setSize(w, h, false)
      const scene = (scenes[of] ??= build(of))
      if (of === 'moment') blast(scene, Math.min(since, 1e4))
      for (const { m, axis, by, turn, at: from } of scene.userData.sway) m.rotation[axis] = turn + by * (Math.sin(wind * 1.3 + from) + 0.5 * Math.sin(wind * 2.9 + from * 2.3))
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = shown !== of || (of === 'moment' && since < 2.5)
      shown = of
      // a tall screen sees a narrower piece of the street, not a smaller one
      const half = w > h ? 27 : 15
      camera.aspect = w / h
      camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(half)) / camera.aspect))
      camera.position.set(aim[0] - far * side, Math.max(1.9, aim[1] + far * 0.03), aim[2] + far * Math.sqrt(1 - side * side))
      camera.lookAt(aim[0] + shake, aim[1] + shake * 0.6, aim[2])
      camera.setViewOffset(w, h, (0.5 - spot[0]) * w, (0.5 - spot[1]) * h, w, h)
      camera.updateMatrixWorld()
      // the painted sky reaches the top of a tall screen too
      scene.background ??= new THREE.Color(LIGHT[of].sky[0])
      renderer.render(scene, camera)
    },
    /** where the numbered points belong, in % of the picture */
    pins: (of) => ANCHORS[of].map((p) => { at.set(...p).project(camera); return { x: (at.x * 0.5 + 0.5) * 100, y: (-at.y * 0.5 + 0.5) * 100 } }),
    dispose() {
      bin.forEach((o) => o.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
