import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import earthWhole from '../assets/earth/earth-night.webp'
import earthNear from '../assets/earth/earth-night-tour.webp'
import { airMaterial, bakeClouds, bakeGalaxy, earthMaterial, glareTexture, skyMaterial, starField } from './spaceShaders'

// One Earth behind the whole page: night, lit by its cities (NASA Black Marble 2016, public
// domain), with clouds, air and a Sun computed on top. Each section of the page has its own view
// of it, and scrolling from one section to the next is the camera's flight between the two.
// The page opens with the Sun breaking over the Earth's edge behind Saudi Arabia; its light travels
// on to Jakarta and the cities come on as it passes. Scrolling away leaves the opening at once.

const RIYADH = [24.71, 46.68]
const JAKARTA = [-6.2, 106.85]
const PEKANBARU = [0.51, 101.45]
const ISTANBUL = [41.01, 28.98]
const MAKKAH = [21.42, 39.83]
const PONOROGO = [-7.87, 111.46]
// the sharper picture covers lon 30..145, lat 32..-14
const PATCH = { lon0: 30, lon1: 145, lat0: 32, lat1: -14 }

// lat, lon: what the camera is over; dist: from the Earth's centre, in radii; x, y: how far the
// Earth stands from the middle, in screens (x to the right, y down; on a phone only `ny` counts);
// line: how much of the light from Saudi Arabia to Jakarta is drawn; ties: the agreements' lines;
// dawn: how far the Sun has risen; dim: how bright the scene is behind the words.
const VIEWS = {
  hero: { lat: -24, lon: 79, dist: 2.4, x: 0.2, y: 0.3, ny: 0.2, line: 1, ties: 0, dawn: 1, dim: 1, names: 1, west: 1 }, // fitted to the window below
  jisr: { lat: 0, lon: 104, dist: 2.15, x: 0.2, y: 0.74, ny: 0.62, line: 1, ties: 0, dawn: 0.2, dim: 1 },
  tadarus: { lat: 10, lon: 112, dist: 2.6, x: 0.1, y: 1.75, ny: 1.6, line: 1, ties: 0, dawn: 0, dim: 1 },
  hijaz: { lat: 0, lon: 66, dist: 2.3, x: 0, y: 0.7, ny: 0.62, line: 0, ties: 0, dawn: 0.36, dim: 1 },
  village: { lat: -2, lon: 100, dist: 2.4, x: 0.1, y: 1.0, ny: 0.8, line: 0, ties: 0, dawn: 0.36, dim: 1 },
  campaign: { lat: 24, lon: 24, dist: 3.1, x: 0.2, y: 0.06, ny: 0.66, line: 0, ties: 0, dawn: 0.37, dim: 1 },
  agreements: { lat: 14, lon: 72, dist: 3.25, x: 0.2, y: 0.03, ny: 0.6, line: 0, ties: 1, dawn: 0.36, dim: 1 },
  journey: { lat: 0, lon: 108, dist: 2.1, x: 0, y: 0.66, ny: 0.7, line: 0, ties: 0, dawn: 0.38, dim: 1 },
  experience: { lat: -4, lon: 118, dist: 2.5, x: 0.3, y: 0.86, ny: 0.8, line: 0, ties: 0, dawn: 0.39, dim: 0.95 },
  contact: { lat: 1, lon: 112, dist: 3.5, x: 0.2, y: 0.03, ny: 0.02, line: 0, ties: 0, dawn: 1, dim: 1 },
}
// names: the two ends of the line are named; west: the Sun is at the Earth's western edge
for (const view of Object.values(VIEWS)) { view.names ??= 0; view.west ??= 0 }
const KEYS = Object.keys(VIEWS.hero)
const OPENING = 5 // seconds

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (x) => x * x * (3 - 2 * x)
const during = (t, from, to) => smooth(clamp((t - from) / (to - from)))

/** The first screen's view, `t` seconds into the opening. */
function heroAt(t, out) {
  const end = VIEWS.hero
  const turn = 1 - during(t, 0, 4.6)
  const rise = 0.14 * (1 - during(t, 0, 2.6))
  return Object.assign(out, end, {
    lon: end.lon - 24 * turn,
    y: end.y + rise,
    ny: end.ny + rise,
    dawn: during(t, 0.2, 2.1),
    names: during(t, 2, 2.7),
    line: during(t, 2.5, 4.8),
    dim: during(t, -0.2, 0.5),
  })
}

/** Fits the first screen's Earth to the window: a wide horizon, with the Sun, Saudi Arabia and Jakarta clear of the words. */
function fitHero({ w, h, narrow }) {
  const head = document.querySelector('.hero h1')
  const words = head ? head.getBoundingClientRect().top + window.scrollY : h * 0.5
  const sunY = narrow ? 104 : Math.max(112, h * 0.165)
  // how large it is drawn, in pixels from its middle to its edge
  const r = narrow ? Math.max(150, Math.min(w * 0.72, (words - 46 - sunY) / 0.6)) : Math.min(h * 0.74, w * 0.36)
  const dist = Math.hypot(1, h / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * r))
  const y = (sunY + 0.89 * r) / h - 0.5
  Object.assign(VIEWS.hero, { dist: narrow ? dist / 1.3 : dist, y, ny: y })
}

/** A point on the globe for a latitude and longitude, matching the picture. */
function onGlobe(lat, lon, r = 1) {
  const phi = THREE.MathUtils.degToRad(lon + 180)
  const la = THREE.MathUtils.degToRad(lat)
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r)
}

/** The view for where the page is scrolled to: each section brings its own as it comes up. */
function viewAt(sections, out, hero) {
  const h = window.innerHeight
  Object.assign(out, hero)
  for (const el of sections.slice(1)) {
    const t = smooth(clamp((h - el.getBoundingClientRect().top) / h))
    if (t <= 0) break
    const to = VIEWS[el.dataset.view]
    for (const k of KEYS) out[k] += (to[k] - out[k]) * t
  }
  return out
}

function glowTexture(stops) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  stops.forEach(([at, colour]) => r.addColorStop(at, colour))
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export default function Space({ onFail }) {
  const host = useRef(null)
  const labels = useRef({})
  const failed = useRef(onFail)
  failed.current = onFail

  useEffect(() => {
    const el = host.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
    } catch {
      failed.current?.()
      return undefined // no WebGL: the still picture behind stays
    }
    const wide = el.clientWidth >= 900
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100)

    let loaded = 0
    let gone = false
    let id = 0
    const loader = new THREE.TextureLoader()
    const picture = (src) => {
      const tex = loader.load(src, () => {
        loaded += 1
        // the shaders are prepared in the background, so the page never freezes for them
        if (loaded === 2 && !gone) renderer.compileAsync(scene, camera).then(begin, begin)
      })
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      return tex
    }

    const light = { uSun: { value: new THREE.Vector3(1, 0, 0) }, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uAmt: { value: 0 }, uFront: { value: 2 } }
    const clouds = bakeClouds(renderer, wide ? 2048 : 1024)
    const behind = onGlobe(2, 270).normalize()
    const across = new THREE.Vector3(0, 1, 0).cross(behind).normalize().applyAxisAngle(behind, 0.6)
    const pole = new THREE.Vector3().crossVectors(behind, across).normalize()
    const galaxy = bakeGalaxy(renderer, wide ? 2048 : 1024, pole, behind)
    const space = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), skyMaterial(galaxy.texture))
    space.renderOrder = -2
    scene.add(space, starField(wide ? 18000 : 9000, pole, renderer.getPixelRatio()))

    const rad = THREE.MathUtils.degToRad
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), earthMaterial(picture(earthWhole), clouds.texture, light)))
    scene.add(new THREE.Mesh(
      new THREE.SphereGeometry(1.0006, 256, 128, rad(PATCH.lon0 + 180), rad(PATCH.lon1 - PATCH.lon0), rad(90 - PATCH.lat0), rad(PATCH.lat0 - PATCH.lat1)),
      earthMaterial(picture(earthNear), clouds.texture, light, [(PATCH.lon0 + 180) / 360, (PATCH.lat1 + 90) / 180, (PATCH.lon1 - PATCH.lon0) / 360, (PATCH.lat0 - PATCH.lat1) / 180]),
    ))
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.07, 128, 96), airMaterial(light)))

    // lines of light, raised a little above the Earth
    const from = onGlobe(...RIYADH)
    const to = onGlobe(...JAKARTA)
    const rise = (a, b, high) => new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, k) => {
      const f = k / 63
      const angle = a.angleTo(b)
      const v0 = a.clone().multiplyScalar(Math.sin((1 - f) * angle)).addScaledVector(b, Math.sin(f * angle)).normalize()
      return v0.multiplyScalar(1.002 + high * Math.sin(Math.PI * f))
    }))
    const curve = rise(from, to, 0.1)
    const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }
    const arcGeo = new THREE.TubeGeometry(curve, 240, 0.0016, 6, false)
    const arcCount = arcGeo.index.count
    const arc = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial({ color: 0xffcf86, opacity: 0.85, ...additive }))
    const glow = glowTexture([[0, 'rgba(255,248,226,1)'], [0.18, 'rgba(255,226,160,.8)'], [0.45, 'rgba(255,190,100,.2)'], [1, 'rgba(255,190,100,0)']])
    const lamp = (size) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, ...additive }))
      s.scale.setScalar(size)
      return s
    }
    // the three agreements: Riau and Jakarta with Istanbul, Ponorogo with Makkah
    const ties = [[PEKANBARU, ISTANBUL, 0.16], [JAKARTA, ISTANBUL, 0.24], [PONOROGO, MAKKAH, 0.14]].map(([a, b, high]) => {
      const geo = new THREE.TubeGeometry(rise(onGlobe(...a), onGlobe(...b), high), 200, 0.0021, 6, false)
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffcf86, opacity: 0.9, ...additive }))
      scene.add(m)
      return m
    })
    const knots = [PEKANBARU, JAKARTA, PONOROGO, ISTANBUL, MAKKAH].map((at) => {
      const s = lamp(0.055)
      s.position.copy(onGlobe(...at, 1.003))
      scene.add(s)
      return s
    })
    const spark = lamp(0.06)
    const start = lamp(0.05)
    const end = lamp(0.06)
    start.position.copy(onGlobe(...RIYADH, 1.003))
    end.position.copy(onGlobe(...JAKARTA, 1.003))
    scene.add(arc, spark, start, end)

    // the Sun, far behind the Earth: it hides behind it until the journey's end
    const AWAY = 50
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture([[0, '#fff'], [0.4, '#fff'], [0.6, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]), ...additive }))
    disc.scale.setScalar(AWAY * 0.035)
    const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glareTexture(), ...additive }))
    glare.renderOrder = 1
    scene.add(disc, glare)

    const size = { w: 1, h: 1, narrow: false }
    const resize = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const narrow = w < 900
      Object.assign(size, { w, h, narrow })
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      fitHero(size)
    }
    resize()
    document.fonts?.ready.then(() => { if (!gone) resize() }) // the headline takes its final height

    const v = new THREE.Vector3()
    const fwd = new THREE.Vector3()
    const right = new THREE.Vector3()
    const up = new THREE.Vector3()
    const place = (label, [lat, lon], show, left = 0, down = 16 * left) => {
      if (!label) return
      v.copy(onGlobe(lat, lon, 1.003))
      const facing = v.clone().normalize().dot(camera.position.clone().normalize())
      v.project(camera)
      label.style.transform = `translate(${((v.x * 0.5 + 0.5) * size.w).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * size.h + down).toFixed(1)}px) translateX(${-100 * left}%)`
      label.style.opacity = (show * smooth(clamp((facing - 0.3) / 0.15))).toFixed(2)
    }

    const flown = { ...VIEWS.hero }
    const goal = { ...VIEWS.hero }
    const hero = { ...VIEWS.hero }
    // the opening is for those who arrive at the top; a link further down goes straight there
    let opened = window.scrollY < window.innerHeight * 0.3 ? 0 : OPENING
    const paint = (clock) => {
      const c = flown
      // a slow drift, so the Earth is never a photograph
      const drift = Math.sin(clock * 0.12) * (1.1 + c.west)
      camera.position.copy(onGlobe(c.lat, c.lon + drift, c.dist * (size.narrow ? 1.3 : 1)))
      camera.lookAt(0, 0, 0)
      camera.setViewOffset(size.w, size.h, size.narrow ? 0 : -size.w * c.x, -size.h * (size.narrow ? c.ny : c.y), size.w, size.h)
      camera.updateMatrixWorld()

      const dawn = c.dawn
      const beyond = -0.03 + 0.045 * smooth(dawn) // radians past the Earth's edge: hidden, then clear
      const a = Math.asin(1 / camera.position.length()) + beyond
      fwd.copy(camera.position).negate().normalize()
      right.setFromMatrixColumn(camera.matrixWorld, 0)
      up.setFromMatrixColumn(camera.matrixWorld, 1)
      const tilt = (size.narrow ? 1.12 : 0.85) + c.west * (size.narrow ? 0.93 : 1.2) // where on the edge: up and to the left on the first screen, to the right after it
      v.copy(right).multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)).multiplyScalar(Math.sin(a)).addScaledVector(fwd, Math.cos(a)).normalize()
      disc.position.copy(camera.position).addScaledVector(v, AWAY)
      glare.position.copy(disc.position)
      const shine = clamp((dawn - 0.4) / 0.6)
      disc.material.opacity = shine
      // it flares as it breaks over the edge, then breathes a little
      const flare = c.west * (0.45 * Math.exp(-(((opened - 1.9) / 0.5) ** 2)) + 0.05 * Math.sin(clock * 0.9))
      glare.scale.setScalar(AWAY * (0.7 + 0.5 * shine) * (1 + flare))
      glare.material.opacity = shine
      light.uSun.value.copy(disc.position).normalize()
      light.uAmt.value = 0.5 + 0.5 * dawn
      // how far east the cities have come on, across the picture of the Earth
      light.uFront.value = opened < OPENING ? 0.48 + 0.6 * during(opened, 1.7, 4.9) + (1 - c.west) : 2 // all of them, away from the first screen
      light.uMoon.value.copy(right).multiplyScalar(-0.75).addScaledVector(up, 0.6).addScaledVector(fwd, -0.55).normalize()

      const drawn = clamp(c.line * 1.1)
      arc.visible = drawn > 0.005
      arc.geometry.setDrawRange(0, Math.floor((arcCount * drawn) / 3) * 3)
      // it leads the line as it is drawn; on the first screen it then travels again every few seconds
      const again = opened > OPENING + 1.5 && c.names > 0.5 ? ((opened - OPENING - 1.5) % 6) / 2.6 : 2
      const at = drawn < 0.995 ? drawn : smooth(Math.min(1, again))
      spark.visible = drawn > 0.005 && at < 0.995
      if (spark.visible) spark.position.copy(curve.getPointAt(Math.min(0.999, at)))
      const home = clamp(1 - c.ties * 2) * (c.west * c.names + (1 - c.west) * clamp(1 - c.dawn * 2))
      start.material.opacity = home * (0.8 + 0.2 * Math.sin(clock * 1.4))
      const arrived = smooth(clamp((c.line - 0.85) / 0.15))
      end.material.opacity = arrived
      ties.forEach((m, i) => {
        const f = clamp(c.ties * 1.6 - 0.6 * (i / 2))
        m.visible = f > 0.005
        m.geometry.setDrawRange(0, Math.floor((m.geometry.index.count * f) / 3) * 3)
      })
      knots.forEach((k) => { k.material.opacity = c.ties })
      const el2 = labels.current
      place(el2.saudi, RIYADH, c.names * home, 0, 12)
      place(el2.jakarta, JAKARTA, Math.max(arrived, c.ties), size.narrow ? c.names : 0) // on a phone it is written to the left, inside the screen
      place(el2.istanbul, ISTANBUL, size.narrow ? 0 : c.ties)
      place(el2.makkah, MAKKAH, size.narrow ? 0 : c.ties)
      renderer.render(scene, camera)
      renderer.domElement.style.opacity = c.dim.toFixed(3)
    }

    const sections = [...document.querySelectorAll('[data-view]')]
    viewAt(sections, flown, heroAt(opened, hero))
    let last = 0
    let slow = 0
    const loop = (ms) => {
      id = requestAnimationFrame(loop)
      const gap = last ? ms - last : 16
      const dt = Math.min(1500, gap)
      last = ms
      opened += Math.min(gap, 100) / 1000
      viewAt(sections, goal, heroAt(opened, hero))
      const ease = 1 - Math.exp(-dt / 260)
      let moving = 0
      for (const k of KEYS) {
        const d = goal[k] - flown[k]
        flown[k] += d * ease
        moving = Math.max(moving, Math.abs(d))
      }
      // while the Earth is out of sight and nothing moves, there is nothing to draw
      if (moving < 0.002 && flown.y > 1.5) { slow = 0; return }
      paint(ms / 1000)
      // a device that cannot keep up gets a coarser picture (long gaps are a page in the background)
      slow = gap > 34 && gap < 250 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 40 && renderer.getPixelRatio() > 0.75) {
        slow = 0
        renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() * 0.75))
        renderer.setSize(size.w, size.h, false)
      }
    }
    let begun = false
    const run = () => {
      if (!begun || gone) return
      if (!id && !document.hidden) { last = 0; id = requestAnimationFrame(loop) }
    }
    const stop = () => { cancelAnimationFrame(id); id = 0 }
    function begin() {
      if (gone) return
      begun = true
      paint(0)
      run()
    }
    const ro = new ResizeObserver(() => { resize(); if (begun) paint(performance.now() / 1000) })
    ro.observe(el)
    const onVis = () => (document.hidden ? stop() : run())
    document.addEventListener('visibilitychange', onVis)

    return () => {
      gone = true
      stop()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.map?.dispose()
        o.material?.uniforms?.map?.value?.dispose()
        o.material?.dispose()
      })
      clouds.dispose()
      galaxy.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div className="space" aria-hidden="true">
      <div ref={host} className="space-canvas" />
      {[['saudi', 'Saudi Arabia'], ['jakarta', 'Jakarta'], ['istanbul', 'Istanbul'], ['makkah', 'Makkah']].map(([k, name]) => (
        <span key={k} ref={(el) => { labels.current[k] = el }} className="place">{name}</span>
      ))}
    </div>
  )
}
