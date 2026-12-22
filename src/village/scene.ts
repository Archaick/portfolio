import {
  AgXToneMapping, BufferGeometry, Color, CustomBlending, DataTexture, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, HemisphereLight, Material, Mesh, MeshDepthMaterial,
  OneFactor, PCFSoftShadowMap, PerspectiveCamera, PointLight, RGBADepthPacking, Scene, ShaderMaterial, SrcAlphaFactor, Vector3, WebGLRenderer, ZeroFactor,
} from 'three';
import { BUILDINGS, MOSQUE, MOSQUE_ID, SLAB, along as pointAlong, from as pointFrom, indexOf, lengthOf, pathTo, wayIn, type At } from './layout';
import { GLOW, GLOW_AT, matter, shared, type Kind } from './matter';
import { skyAt, smooth } from './sky';
import { GROUND, skylight } from './skylight';
import { LEAFY, paint, paintChance, paintLand, paintLogo, paintPost, paintSign, type Leafy, type Stuff } from './textures';
import { village } from './village';

/** A building's id, or null for the whole model. */
export type Focus = string | null;
export interface Hour { minutes: number; noon: number; lean: number }
/** Where each building's plate belongs on the canvas, in pixels, in the order of BUILDINGS, then the mosque's. */
export type Pins = { x: number; y: number }[];

export interface MapScene {
  /** Resolves once the graphics card has everything it needs, so that the first picture does not hold up the page. */
  ready(): Promise<unknown>;
  resize(width: number, height: number): void;
  hour(to: Hour, animate: boolean): void;
  look(focus: Focus, animate: boolean): void;
  /** Something is on at the mosque: its lights and its lamp come on, whatever the hour. */
  busy(on: boolean, animate: boolean): void;
  /** Walks a newcomer from the post office to the mosque, in `ms`. */
  walkIn(ms: number, onArrive: () => void): void;
  turn(by: number): void;
  zoom(by: number): void;
  /** The building under a point of the canvas. */
  pick(x: number, y: number): Focus;
  dispose(): void;
}

const FOV = 26;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

interface View { x: number; y: number; z: number; turn: number; tilt: number; far: number }

/** Throws when the browser has no WebGL. */
export function createScene(canvas: HTMLCanvasElement, opts: { pixelRatio: number; keep?: boolean; onPins?: (pins: Pins) => void; onLost?: () => void }): MapScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: opts.keep });
  renderer.setPixelRatio(opts.pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  // light as a camera sees it, not as a screen adds it up
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  // a little haze, so what is far is paler, as in the open air
  const haze = new Fog('#d6ebff', 200, 900);
  scene.fog = haze;
  const trash: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(it: T) => {
    trash.push(it);
    return it;
  };

  // ---- the village ----
  const all = shared();
  const { power, lit, dark, sun, glint, sky: mirror } = all;
  const faded = new Uint8Array(256 * 4);
  const gone = own(new DataTexture(faded, 256, 1));
  gone.needsUpdate = true;
  all.gone.value = gone;
  all.ground.value.copy(GROUND);
  all.land.value = own(paintLand());
  all.chance.value = own(paintChance());
  const sharp = renderer.capabilities.getMaxAnisotropy();
  let dirty = () => {};
  const KINDS: Record<string, Kind> = { bark: 'bark', tin: 'roof', ground: 'ground', road: 'road', opening: 'opening', net: 'net', leaves: 'photo-leaf', frond: 'leaf', banana: 'leaf', grass: 'leaf' };
  const model = village();
  const LIGHTS = ['light', 'pool'];
  const [solids, crowns]: [Mesh[], Mesh[]] = [[], []];
  for (const name of model.parts.keys()) {
    let material: Material;
    let depth: MeshDepthMaterial | undefined;
    if (LIGHTS.includes(name)) {
      material = own(new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        // adds its light, but leaves the canvas see-through beyond the model's edge
        blending: CustomBlending,
        blendSrc: SrcAlphaFactor,
        blendDst: OneFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
        uniforms: { power, lit, dark },
        vertexShader: `${GLOW}\nvarying vec3 vColor; varying vec2 vUv;\nvoid main() { ${GLOW_AT} vColor = tone.rgb * tone.rgb; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying float vPower; varying vec3 vColor; varying vec2 vUv; uniform float dark;
          void main() {
            float shape = ${name === 'pool' ? 'pow(max(0.0, 1.0 - length(vUv)), 1.4) * dark * 0.8' : 'mix(0.35, 1.0, dark)'};
            gl_FragColor = vec4(vColor * vPower * shape, 1.0);
            #include <colorspace_fragment>
          }`,
      }));
    } else {
      const map = name === 'sign' ? paintSign(sharp) : name === 'logo' ? paintLogo(sharp) : name === 'post' ? paintPost(sharp) : paint(name as Stuff, sharp, () => dirty());
      if (map) own(map);
      material = own(matter(KINDS[name] ?? 'solid', map, all));
      // the leaves' shadows have the leaves' shape
      if (LEAFY.includes(name as Leafy)) depth = own(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.42, side: DoubleSide }));
    }
    const glow = LIGHTS.includes(name);
    for (const geometry of model.done(name)) {
      const mesh = new Mesh(own(geometry), material);
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = !glow && !['ground', 'grass', 'road', 'net'].includes(name);
      mesh.receiveShadow = !glow;
      if (depth) mesh.customDepthMaterial = depth;
      if (glow) mesh.renderOrder = 2;
      if (name === 'leaves' || name === 'frond' || name === 'banana') crowns.push(mesh);
      else if (!glow && name !== 'net' && name !== 'grass') solids.push(mesh);
      scene.add(mesh);
    }
  }
  const seen = own(skylight(renderer, solids, crowns, window.innerWidth < 900 ? 512 : 1024));
  all.seen.value = seen.texture;

  // ---- the line of light from the mosque to a home ----
  const along = { value: 0 };
  const path = new Mesh(new BufferGeometry(), own(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { along, dark },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float along;
      void main() {
        float edge = 1.0 - abs(vUv.y);
        float tip = 1.0 - smoothstep(along - 0.03, along, vUv.x);
        gl_FragColor = vec4(mix(vec3(1.0, 0.55, 0.1), vec3(1.0, 0.86, 0.5), edge), smoothstep(0.0, 0.5, edge) * tip * 0.95);
        #include <colorspace_fragment>
      }`,
  })));
  path.visible = false;
  path.renderOrder = 1;
  scene.add(path);
  const drawPath = (pts: At[]) => {
    const lens = pts.slice(1).map((b, i) => Math.hypot(b.x - pts[i]!.x, b.z - pts[i]!.z));
    const total = lens.reduce((a, b) => a + b, 0);
    const [pos, uv]: [number[], number[]] = [[], []];
    const half = 0.5;
    let gone = 0;
    lens.forEach((len, i) => {
      if (!len) return;
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const [dx, dz] = [(b.x - a.x) / len, (b.z - a.z) / len];
      // each stretch runs on by half a width, which fills the corner
      const [x0, z0, x1, z1] = [a.x - dx * half * 0.5, a.z - dz * half * 0.5, b.x + dx * half * 0.5, b.z + dz * half * 0.5];
      const corner = (x: number, z: number, side: number): number[] => [x - dz * half * side, 0.22, z + dx * half * side];
      pos.push(...corner(x0, z0, -1), ...corner(x1, z1, -1), ...corner(x1, z1, 1), ...corner(x0, z0, -1), ...corner(x1, z1, 1), ...corner(x0, z0, 1));
      const [u, v] = [gone / total, (gone + len) / total];
      uv.push(u, -1, v, -1, v, 1, u, -1, v, 1, u, 1);
      gone += len;
    });
    path.geometry.dispose();
    path.geometry = new BufferGeometry();
    path.geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    path.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  };

  // ---- light by the hour ----
  const hemi = new HemisphereLight();
  const key = new DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.setScalar(Math.min(4096, renderer.capabilities.maxTextureSize, opts.pixelRatio > 1.5 && window.innerWidth < 900 ? 2048 : 4096));
  Object.assign(key.shadow.camera, { left: -112, right: 112, top: 112, bottom: -112, near: 10, far: 420 });
  key.shadow.normalBias = 0.12;
  key.shadow.radius = 2;
  const middle = new Vector3((SLAB.x0 + SLAB.x1) / 2, 0, (SLAB.z0 + SLAB.z1) / 2);
  key.target.position.copy(middle);
  const lamp = new PointLight('#ffbe6a', 0, 26, 1.5);
  const gate = pointFrom(MOSQUE, 0, MOSQUE.d / 2 + 4);
  lamp.position.set(gate.x, 4.6, gate.z);
  scene.add(hemi, key, key.target, lamp);
  const of = (hex: string) => new Color(hex);
  const SKY = { day: of('#d6ebff'), dusk: of('#8f86c4'), night: of('#5f86d0') };
  const SOIL = { day: of('#c9b08a'), dusk: of('#7a5a58'), night: of('#16244a') };
  const SUN = { high: of('#fff3dc'), low: of('#ffab66'), moon: of('#9db9ff') };
  let now: Hour = { minutes: 720, noon: 735, lean: -0.4 };
  let busy = 0;
  const setHour = (h: Hour) => {
    now = h;
    const sky = skyAt(h.minutes, h.noon, h.lean);
    const up = sky.sun[1];
    const day = smooth(0.02, 0.3, up);
    const night = 1 - smooth(-0.26, 0, up);
    const blend = (c: { day: Color; dusk: Color; night: Color }, out: Color) => out.copy(c.dusk).lerp(c.day, day).lerp(c.night, night);
    blend(SKY, hemi.color);
    blend(SOIL, hemi.groundColor);
    haze.color.copy(hemi.color);
    mirror.value.copy(hemi.color).multiplyScalar(0.75 + day * 0.35 - night * 0.62);
    // the sky fills the shadows; what cannot see it stays dark
    hemi.intensity = 2.1 - day * 0.1 - night * 0.6;
    // one lamp does for both: it is out at the horizon, where sun and moon change places
    const dir = new Vector3(...sky.sun);
    if (up > 0) {
      dir.y = Math.max(dir.y, 0.16);
      key.color.copy(SUN.low).lerp(SUN.high, smooth(0.1, 0.6, up));
      key.intensity = 5.6 * smooth(0, 0.14, up);
    } else {
      dir.set(-0.45, 0.8, 0.5);
      key.color.copy(SUN.moon);
      key.intensity = 1.35 * smooth(0, 0.2, -up);
    }
    key.position.copy(middle).addScaledVector(dir.normalize(), 210);
    dark.value = sky.dark;
    sun.value.copy(dir);
    glint.value = up > 0 ? 1.1 * smooth(0.05, 0.4, up) : 0.06;
    power.value = Math.max(0.12, sky.dark, busy * 0.9);
    // by day a lamp has the sun to beat
    lamp.intensity = 70 * sky.dark + busy * (60 + 260 * (1 - sky.dark));
    renderer.shadowMap.needsUpdate = true;
  };

  // ---- the view ----
  const camera = new PerspectiveCamera(FOV, 1, 5, 1400);
  let size = { w: 1, h: 1 };
  const view: View = { x: 0, y: 0, z: 0, turn: 0, tilt: 0.6, far: 200 };
  const aim = (v: View) => {
    camera.position.set(v.x + Math.sin(v.turn) * Math.cos(v.tilt) * v.far, v.y + Math.sin(v.tilt) * v.far, v.z + Math.cos(v.turn) * Math.cos(v.tilt) * v.far);
    camera.lookAt(v.x, v.y, v.z);
    camera.updateMatrixWorld();
  };
  /** The whole model, as large as the canvas takes it. */
  const whole = (): View => {
    const tall = size.w / size.h < 1.15;
    const v: View = { x: middle.x, y: 0, z: middle.z, turn: tall ? 0.16 : 0.4, tilt: tall ? 0.92 : 0.72, far: 300 };
    const corners = [SLAB.x0, SLAB.x1].flatMap((x) => [SLAB.z0, SLAB.z1].flatMap((z) => [-SLAB.thick, 5].map((y) => new Vector3(x, y, z))));
    for (let i = 0; i < 6; i++) {
      aim(v);
      const seen = corners.map((c) => c.clone().project(camera));
      const [l, r, b, t] = [Math.min(...seen.map((s) => s.x)), Math.max(...seen.map((s) => s.x)), Math.min(...seen.map((s) => s.y)), Math.max(...seen.map((s) => s.y))];
      // centre what is seen, then come nearer or step back
      const wide = Math.tan((FOV / 2) * (Math.PI / 180)) * v.far;
      const dx = ((l + r) / 2) * wide * camera.aspect;
      const dy = ((b + t) / 2) * wide;
      v.x += Math.cos(v.turn) * dx - (Math.sin(v.turn) * dy) / Math.sin(v.tilt);
      v.z += -Math.sin(v.turn) * dx - (Math.cos(v.turn) * dy) / Math.sin(v.tilt);
      v.far *= Math.max(r - l, t - b) / 2 / 0.96;
    }
    return v;
  };
  const close = (id: string): View => {
    const b = BUILDINGS[indexOf(id)]!;
    const front = pointFrom(b, 0, b.d / 2 - 1);
    const size = Math.max(b.w, b.d * 0.8, 8);
    return { x: front.x, y: 1.4, z: front.z, turn: b.turn + 0.42, tilt: 0.5, far: (camera.aspect < 1.15 ? 32 : 23) + size * 1.5 };
  };
  const atMosque = (): View => ({ x: gate.x, y: 3, z: gate.z, turn: MOSQUE.turn + 0.22, tilt: 0.42, far: camera.aspect < 1.15 ? 62 : 46 });
  const viewOf = (to: Focus) => (to === null ? whole() : to === MOSQUE_ID ? atMosque() : close(to));
  let focus: Focus = null;
  /** 1 while a building is looked at: what grows in front of it fades */
  let clear = 0;
  /** the visitor has moved the view themself, so a resize leaves it alone */
  let moved = false;

  // ---- drawing, only when something changes ----
  const point = new Vector3();
  const pins: Pins = [...BUILDINGS, MOSQUE].map(() => ({ x: 0, y: 0 }));
  /** Trees between the eye and the building being looked at fade, each as a whole. */
  let cleared = false;
  const stepAside = () => {
    const eye = camera.position;
    const [dx, dy, dz] = [view.x - eye.x, view.y + 1 - eye.y, view.z - eye.z];
    const flat = dx * dx + dz * dz;
    model.plants.forEach((p, i) => {
      const t = Math.max(0, Math.min(1, ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / flat));
      const aside = Math.hypot(eye.x + dx * t - p.x, eye.z + dz * t - p.z);
      const hides = (1 - smooth(p.r + 1.5, p.r + 5, aside)) * (1 - smooth(0.9, 0.97, t)) * (1 - smooth(p.top, p.top + 2, eye.y + dy * t));
      faded[i * 4] = Math.round(255 * clear * hides);
    });
    cleared = clear > 0;
    gone.needsUpdate = true;
  };
  const draw = () => {
    aim(view);
    if (clear || cleared) stepAside();
    haze.near = view.far * 1.1;
    haze.far = view.far * 5;
    renderer.render(scene, camera);
    if (!opts.onPins) return;
    [...BUILDINGS, MOSQUE].forEach((b, i) => {
      point.set(b.x, b === MOSQUE ? 10.5 : 5.3, b.z).project(camera);
      pins[i]!.x = ((point.x + 1) / 2) * size.w;
      pins[i]!.y = ((1 - point.y) / 2) * size.h;
    });
    opts.onPins(pins);
  };
  type Job = { start: number; ms: number; step: (t: number) => void };
  const jobs = new Map<string, Job>();
  let frame = 0;
  let slow = 0;
  let last = 0;
  const tick = (time: number) => {
    frame = 0;
    for (const [name, job] of jobs) {
      job.start ||= time;
      const t = Math.min(1, (time - job.start) / job.ms);
      job.step(t);
      if (t === 1) jobs.delete(name);
    }
    draw();
    // a phone that cannot keep up gets fewer pixels rather than fewer frames
    if (last && time - last > 45 && time - last < 400 && ++slow === 10 && renderer.getPixelRatio() > 1) renderer.setPixelRatio(1);
    last = jobs.size ? time : 0;
    if (jobs.size) frame = requestAnimationFrame(tick);
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const run = (name: string, ms: number, animate: boolean, step: (t: number) => void) => {
    jobs.delete(name);
    if (animate) jobs.set(name, { start: 0, ms, step });
    else step(1);
    request();
  };
  dirty = request;

  /** The same direction as `to`, reached from `from` the short way round. */
  const nearest = (from: number, to: number) => from + (((to - from + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  const between = (from: View, to: View, k: number) => {
    const turn = nearest(from.turn, to.turn);
    for (const a of ['x', 'y', 'z', 'tilt', 'far'] as const) view[a] = from[a] + (to[a] - from[a]) * k;
    view.turn = from.turn + (turn - from.turn) * k;
  };
  const go = (to: View, animate: boolean) => {
    const from = { ...view };
    run('view', 1300, animate, (t) => between(from, to, ease(t)));
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
    opts.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  let compiling: Promise<unknown> | null = null;
  const end = () => {
    path.geometry.dispose();
    trash.forEach((it) => it.dispose());
    key.shadow.map?.dispose();
    renderer.dispose();
  };
  return {
    ready: () => {
      // materials made ready before there is a shadow map cannot use it later: one of nothing first
      const meshes = scene.children.filter((it) => it instanceof Mesh && it !== path);
      for (const it of meshes) it.visible = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      for (const it of meshes) it.visible = true;
      renderer.shadowMap.needsUpdate = true;
      compiling = renderer.compileAsync(scene, camera).finally(() => {
        compiling = null;
      });
      return compiling;
    },
    resize(width, height) {
      if (!width || !height) return;
      size = { w: width, h: height };
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (!moved) {
        jobs.delete('view');
        Object.assign(view, viewOf(focus));
      }
      // at once: waiting a frame would show an empty canvas
      draw();
    },
    hour(to, animate) {
      const from = now;
      run('hour', 1700, animate, (t) => setHour({ ...to, minutes: from.minutes + (to.minutes - from.minutes) * ease(t) }));
    },
    look(to, animate) {
      focus = to;
      const gap = clear;
      run('clear', 1300, animate, (t) => {
        clear = gap + ((to === null ? 0 : 1) - gap) * ease(t);
      });
      moved = false;
      go(viewOf(to), animate);
      path.visible = to !== null && to !== MOSQUE_ID;
      const chosen = lit.value;
      const next = indexOf(to) + 1 || -1;
      if (next !== chosen.x) chosen.set(next, next === chosen.z ? chosen.w : 0, chosen.x, chosen.y);
      const [was, before] = [chosen.y, chosen.w];
      // its lights come on as the line of light arrives
      run('lit', 1700, animate, (t) => {
        chosen.y = was + (1 - was) * smooth(0.6, 1, t);
        chosen.w = before * (1 - smooth(0, 0.35, t));
      });
      const b = BUILDINGS[indexOf(to)];
      if (!b) return;
      // light goes out from the mosque to a home, and in from the post office to the mosque
      drawPath(b.is === 'post' ? wayIn() : pathTo(b));
      run('path', 1500, animate, (t) => {
        along.value = ease(t) * 1.04;
      });
    },
    busy(on, animate) {
      const from = busy;
      run('busy', 1400, animate, (t) => {
        busy = from + ((on ? 1 : 0) - from) * ease(t);
        setHour(now);
      });
    },
    walkIn(ms, onArrive) {
      const pts = wayIn();
      const total = lengthOf(pts);
      const from = { ...view };
      // a resize on the way must not jump back to where the walk began
      moved = true;
      drawPath(pts);
      path.visible = true;
      jobs.delete('path');
      run('view', ms, true, (t) => {
        const k = Math.max(0, Math.min(1, (t - 0.06) / 0.86));
        const [at, behind, ahead] = [pointAlong(pts, k), pointAlong(pts, k - 12 / total), pointAlong(pts, k + 16 / total)];
        const here: View = { x: at.x, y: 1.5, z: at.z, turn: Math.atan2(behind.x - ahead.x, behind.z - ahead.z), tilt: 0.62, far: camera.aspect < 1.15 ? 60 : 48 };
        along.value = k * 1.04;
        // ease into the walk at its start, and up to the gate at its end
        if (t > 0.86) {
          between(here, atMosque(), ease((t - 0.86) / 0.14));
        } else if (t < 0.12) {
          between(from, here, ease(t / 0.12));
        } else {
          Object.assign(view, here);
        }
        if (t === 1) onArrive();
      });
    },
    turn(by) {
      moved = true;
      jobs.delete('view');
      view.turn += by;
      request();
    },
    zoom(by) {
      moved = true;
      const all = whole();
      const far = Math.max(24, Math.min(all.far * 1.15, view.far * by));
      const to = { ...view, far };
      // from the whole model, coming closer means coming to the mosque
      if (focus === null) {
        const near = Math.max(0, Math.min(1, (all.far - far) / (all.far - 90)));
        to.x = all.x + (gate.x - all.x) * near;
        to.y = 3 * near;
        to.z = all.z + (gate.z - all.z) * near;
      }
      const from = { ...view };
      run('view', 260, true, (t) => {
        for (const a of ['x', 'y', 'z', 'far'] as const) view[a] = from[a] + (to[a] - from[a]) * t;
      });
    },
    pick(x, y) {
      // the nearest building whose box the line of sight passes through, each box in its own directions
      const dir = new Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      const eye = camera.position;
      let best = Infinity;
      let found: Focus = null;
      for (const b of [...BUILDINGS, { ...MOSQUE, id: MOSQUE_ID }]) {
        const high = b.id === MOSQUE_ID ? 7.5 : 4.4;
        const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
        const [ex, ez] = [eye.x - b.x, eye.z - b.z];
        let [near, far] = [0, Infinity];
        for (const [o, v, lo, hi] of [[ex * c - ez * s, dir.x * c - dir.z * s, -b.w / 2, b.w / 2], [eye.y, dir.y, 0, high], [ex * s + ez * c, dir.x * s + dir.z * c, -b.d / 2, b.d / 2]] as const) {
          const [p, q] = [(lo - o) / v, (hi - o) / v];
          near = Math.max(near, Math.min(p, q));
          far = Math.min(far, Math.max(p, q));
        }
        if (near < far && near < best) [best, found] = [near, b.id];
      }
      return found;
    },
    dispose() {
      cancelAnimationFrame(frame);
      jobs.clear();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      // not while the card is still at work on it
      if (compiling) void compiling.then(end, end);
      else end();
    },
  };
}
