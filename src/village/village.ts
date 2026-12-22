import { Matrix4 } from 'three';
import { BUILDINGS, MOSQUE, PALMS, ROADS, SLAB, TREES, along, dice, from, inside, lengthOf, offRoad, type At, type Building } from './layout';
import { Mesher, tint, type P } from './mesher';
import { DOORWAYS, WINDOWS } from './textures';

const stand = (x: number, z: number, turn = 0) => new Matrix4().makeRotationY(turn).setPosition(x, 0, z);
const WHITE = tint('#f6f7f8');
const TIMBER = tint('#8a7358');
const GLASS = tint('#222c3a');
const LAMP = tint('#ffb44a');
const CEMENT = tint('#9d9990');

/** A pitched roof over `w` by `d`, ridge along x, in sheets; some of them patched, none lying quite flat. */
function roof(m: Mesher, w: number, d: number, eave: number, peak: number, color: string, patch: string | undefined, seed: number, x0 = 0) {
  const sheets = Math.max(2, Math.round(w / 1.6));
  // old rafters give a little in the middle
  const sag = (x: number) => -0.09 * Math.min(1, w / 9) * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - x0) / w + 0.5)));
  for (let s = 0; s < sheets; s++) {
    const [l, r] = [x0 - w / 2 + (s * w) / sheets, x0 - w / 2 + ((s + 1) * w) / sheets];
    for (const side of [1, -1]) {
      const tone = patch && dice(seed * 17 + s * 3 + side) > 0.52 ? patch : color;
      const c = tint(tone, 0.94 + dice(seed * 5 + s + side * 9) * 0.16);
      const lift = dice(seed * 11 + s * 5 + side) * 0.05;
      const out = d / 2 + (dice(seed * 13 + s * 7 + side) - 0.4) * 0.12;
      const [e0, e1, p0, p1] = [eave + lift + sag(l), eave + lift + sag(r), peak + sag(l), peak + sag(r)];
      if (side > 0) m.quad('tin', [l, e0, out], [r, e1, out], [r, p1, 0], [l, p0, 0], c);
      else m.quad('tin', [r, e1, -out], [l, e0, -out], [l, p0, 0], [r, p1, 0], c);
    }
    // the cap folded over the ridge
    const cap = tint(color, 0.8);
    for (const side of [1, -1]) {
      const [a, b] = side > 0 ? [l, r] : [r, l];
      m.quad('tin', [a, peak + sag(a) - 0.06, side * 0.24], [b, peak + sag(b) - 0.06, side * 0.24], [b, peak + sag(b) + 0.06, 0], [a, peak + sag(a) + 0.06, 0], cap);
    }
  }
  // underside, the boards along its edges, and the rafters' ends
  const under = tint('#4a3a30');
  for (const side of [1, -1]) m.quad('plain', [x0 + side * (w / 2 - 0.03), eave - 0.06, side * (d / 2 - 0.05)], [x0 - side * (w / 2 - 0.03), eave - 0.06, side * (d / 2 - 0.05)], [x0 - side * (w / 2 - 0.03), peak - 0.12, 0], [x0 + side * (w / 2 - 0.03), peak - 0.12, 0], under);
  for (const e of [x0 - w / 2 + 0.03, x0 + w / 2 - 0.03]) for (const side of [1, -1]) {
    const [a, b, c, e2]: P[] = [[e, eave - 0.2, (side * d) / 2], [e, peak - 0.2, 0], [e, peak + 0.02, 0], [e, eave + 0.02, (side * d) / 2]];
    m.both('plank', a!, b!, c!, e2!, TIMBER);
  }
  const count = Math.max(2, Math.round(w / 1.3));
  for (const side of [1, -1]) for (let k = 0; k <= count; k++) {
    const [x, y, z] = [x0 - w / 2 + 0.1 + ((w - 0.2) * k) / count, eave - 0.17, side * (d / 2 - 0.05)];
    const [l, r] = [x - side * 0.035, x + side * 0.035];
    m.quad('plain', [l, y, z], [r, y, z], [r, y + 0.12, z], [l, y + 0.12, z], TIMBER);
    m.both('plain', [x, y, z], [x, y, z - side * 0.55], [x, y + 0.12, z - side * 0.55], [x, y + 0.12, z], TIMBER);
  }
}

/** The big mesh dish that stands in front of so many homes: see-through, on ribs, tilted at the sky. */
function dish(m: Mesher, x: number, z: number, seed: number) {
  const [post, grey] = [tint('#6e4436'), tint('#8f8d8a')];
  m.round('plain', x, 0, z, 0.075, 2.35, post, 0.075, 6);
  const [a0, lean] = [dice(seed) * 6.3, 0.16 + dice(seed + 4) * 0.12];
  const at = (r: number, k: number, y: number): P => {
    const a = (k / 14) * Math.PI * 2;
    const [px, pz] = [Math.cos(a) * r, Math.sin(a) * r];
    return [x + px, 2.35 + y + (px * Math.cos(a0) + pz * Math.sin(a0)) * lean, z + pz];
  };
  const rings: [number, number][] = [[0.1, 0], [0.75, 0.13], [1.35, 0.42]];
  for (let k = 0; k < 14; k++) for (let i = 0; i < 2; i++) {
    const [[r0, y0], [r1, y1]] = [rings[i]!, rings[i + 1]!];
    const v = i / 2;
    m.picture('net', at(r0, k + 1, y0), at(r0, k, y0), at(r1, k, y1), at(r1, k + 1, y1), [0, v, 1, v + 0.5], grey);
    // the ribs under the mesh, on every other seam
    if (k % 2) continue;
    const [p, q] = [at(r0, k, y0 - 0.03), at(r1, k, y1 - 0.03)];
    m.both('plain', p, q, [q[0], q[1] + 0.045, q[2]], [p[0], p[1] + 0.045, p[2]], grey);
  }
  // three thin legs hold the eye over the middle
  const eye: P = [x, 3.2, z];
  for (const k of [1, 6, 10]) {
    const p = at(1.2, k, 0.34);
    m.both('plain', p, [p[0] + 0.03, p[1], p[2] + 0.03], [eye[0] + 0.03, eye[1], eye[2] + 0.03], eye, grey);
  }
  m.box('plain', x, 3.12, z, 0.14, 0.16, 0.14, tint('#e4e2dc'));
}

/** A shape cut out in side view along x, against the clock from its lower left, and given a width. */
function outline(m: Mesher, x: number, z: number, pts: [number, number][], half: number, c: ReturnType<typeof tint>, stuff = 'plain') {
  for (const side of [1, -1]) for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, d] = [pts[0]!, pts[i]!, pts[i + 1]!];
    const at = ([px, py]: [number, number]): P => [x + px, py, z + side * half];
    m.tri(stuff, side > 0 ? [at(a), at(b), at(d)] : [at(a), at(d), at(b)], c);
  }
  pts.forEach(([px, py], i) => {
    const [qx, qy] = pts[(i + 1) % pts.length]!;
    m.quad(stuff, [x + px, py, z + half], [x + px, py, z - half], [x + qx, qy, z - half], [x + qx, qy, z + half], c);
  });
}

/** A scooter in side view along x: wheels, the step between, seat, shield and bars. */
function scooter(m: Mesher, x: number, z: number, color: string) {
  const [dark, body, steel] = [tint('#17181b'), tint(color), tint('#9a9c9e')];
  for (const dx of [-0.6, 0.62]) for (const side of [1, -1]) {
    // each wheel two discs, a rim in each
    for (const [r, c, off] of [[0.29, dark, 0.05], [0.15, steel, 0.056]] as const) for (let k = 0; k < 10; k++) {
      const p = (j: number): P => [x + dx + Math.cos((j * side * Math.PI) / 5) * r, 0.29 + Math.sin((j * side * Math.PI) / 5) * r, z + side * off];
      m.tri('plain', [[x + dx, 0.29, z + side * off], p(k), p(k + 1)], c);
    }
  }
  const slab = (pts: [number, number][], half: number, c: typeof body) => outline(m, x, z, pts, half, c);
  slab([[-0.86, 0.6], [-0.7, 0.36], [-0.1, 0.34], [0.02, 0.62], [-0.12, 0.72], [-0.8, 0.76]], 0.13, body);
  slab([[-0.78, 0.76], [0.0, 0.68], [0.02, 0.78], [-0.3, 0.83], [-0.76, 0.87]], 0.12, dark);
  slab([[-0.1, 0.26], [0.34, 0.28], [0.34, 0.36], [-0.1, 0.36]], 0.13, dark);
  slab([[0.3, 0.3], [0.42, 0.34], [0.6, 0.98], [0.46, 1.0]], 0.16, body);
  slab([[0.42, 0.58], [0.9, 0.5], [0.84, 0.62], [0.5, 0.68]], 0.07, body);
  m.box('plain', x + 0.5, 1, z, 0.08, 0.06, 0.66, dark);
  m.box('plain', x + 0.58, 0.9, z, 0.08, 0.12, 0.16, tint('#dfe6ea'));
  for (const s of [1, -1]) m.box('plain', x + 0.5, 1.05, z + s * 0.3, 0.02, 0.2, 0.09, dark);
}

/** Washing on its line, hanging in folds. */
function washing(m: Mesher, x: number, z: number, seed: number) {
  for (const dx of [0, 4.2]) m.box('plain', x + dx, 0, z, 0.08, 1.9, 0.08, TIMBER);
  m.box('plain', x + 2.1, 1.82, z, 4.2, 0.02, 0.02, tint('#3a7f8c'));
  const cloths = ['#b5587c', '#46658f', '#d9d5c9', '#6b4a80', '#b9893f', '#3d7568', '#a9b6c2', '#2c2d33'];
  for (let i = 0; i < 7; i++) {
    const [l, w, h] = [x + 0.18 + i * 0.56, 0.4 + dice(seed * 5 + i) * 0.14, 0.55 + dice(seed + i) * 0.6];
    const c = Math.floor(dice(seed * 3 + i) * 8);
    for (let f = 0; f < 3; f++) {
      const [a, b] = [l + (f * w) / 3, l + ((f + 1) * w) / 3];
      const [za, zb] = [f % 2 ? 0.05 : -0.03, f % 2 ? -0.03 : 0.05];
      m.both('plain', [a, 1.83 - h, z + za], [b, 1.83 - h + dice(seed + i * 7 + f) * 0.04, z + zb], [b, 1.83, z], [a, 1.83, z], tint(cloths[c]!, 0.86 + (f % 2) * 0.2));
    }
  }
}

const FULL: [[number, number], [number, number], [number, number], [number, number]] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** An upright card of leaves; its light comes as on a round crown about `heart`. */
function leafy(m: Mesher, name: string, x: number, y: number, z: number, r: number, turn: number, tone: ReturnType<typeof tint>, heart: P, flip = false, lean = 0) {
  const [dx, dz] = [Math.cos(turn) * r, Math.sin(turn) * r];
  const [lx, lz] = [-Math.sin(turn) * lean * r, Math.cos(turn) * lean * r];
  // the photo's crown is wider than it is tall
  const h = name === 'leaves' ? r * 0.76 : r;
  const at: [P, P, P, P] = [[x - dx - lx, y - h, z - dz - lz], [x + dx - lx, y - h, z + dz - lz], [x + dx + lx, y + h, z + dz + lz], [x - dx + lx, y + h, z - dz + lz]];
  const ways = at.map((p): P => [p[0] - heart[0], p[1] - heart[1] + r * 0.5, p[2] - heart[2]]) as [P, P, P, P];
  m.card(name, at, flip ? [FULL[1], FULL[0], FULL[3], FULL[2]] : FULL, tone, ways);
}

/** How trees of the yards differ: mango, rambutan, jambu, durian. */
const GREENS = ['#c2cf98', '#d6d89a', '#aebf8c', '#cdc890', '#b9cba4'];
/** A broad tree: trunk and limbs, and boughs of leaves about a dark heart; `big` scales it. */
function tree(m: Mesher, p: At, i: number, big: number, boughs: number) {
  m.place = stand(p.x, p.z, i);
  const bark = tint('#6f6152');
  const tall = (2 + dice(i * 11) * 0.9) * big;
  m.round('bark', 0, 0, 0, 0.24 * big, tall + 0.6, bark, 0.15 * big, 6);
  const green = GREENS[Math.floor(dice(i * 13 + 1) * GREENS.length)]!;
  const wide = 0.88 + dice(i * 17) * 0.35;
  const heart: P = [0, tall + 1.5 * big, 0];
  for (let k = 0; k < boughs; k++) {
    // boughs spread evenly around, the last of them on top
    const up = k / boughs;
    const a = k * 2.399 + i;
    const out = Math.sqrt(1 - up * up) * 1.55 * big * wide * (0.8 + dice(i * 5 + k) * 0.4);
    const [x, y, z] = [Math.cos(a) * out, tall + (0.75 + up * 2.1 + dice(i * 3 + k) * 0.4) * big, Math.sin(a) * out];
    const r = (1.15 + dice(i * 7 + k * 3) * 0.45) * big;
    if (k % 3 === 0) m.both('bark', [0, tall * 0.8, 0], [0.12 * big, tall * 0.8, 0], [x, y, z], [x, y + 0.08, z], bark);
    for (let q = 0; q < 3; q++) {
      const s = i * 40 + k * 5 + q;
      const tone = tint(green, (0.52 + 0.4 * up + dice(s) * 0.22) * (q ? 1 : 0.9));
      leafy(m, 'leaves', x, y, z, r, a + q * 1.05 + dice(s + 2) * 0.5, tone, heart, dice(s + 7) > 0.5, (dice(s + 5) - 0.5) * 0.7);
    }
  }
}
/** A bush: the same leaves, close to the ground. */
function shrub(m: Mesher, x: number, z: number, r: number, green: string, seed: number) {
  const home = m.home;
  m.home = -1;
  for (let q = 0; q < 3; q++) leafy(m, 'leaves', x, r * 0.6, z, r, seed + q * 1.05, tint(green, 0.6 + dice(seed + q) * 0.3), [x, 0, z], q === 1, (dice(seed + q * 3) - 0.5) * 0.6);
  m.home = home;
}
/** A coconut palm: a ringed, leaning trunk and arching fronds, the oldest hanging brown. A young one has hardly a trunk. */
function palm(m: Mesher, p: At, i: number, tall: number, size: number, count: number) {
  m.place = stand(p.x, p.z, i * 1.3);
  const bend = (t: number) => 1.3 * t * t * (tall / 10);
  const rings = tall > 3 ? 7 : 1;
  const trunk = (r: number, j: number, t: number): P => [bend(t) + Math.cos((j / 7) * Math.PI * 2) * r, t * tall, Math.sin((j / 7) * Math.PI * 2) * r];
  for (let s = 0; s < rings; s++) for (let k = 0; k < 7; k++) {
    const [a, b] = [s / rings, (s + 1) / rings];
    const [ra, rb] = [0.21 - a * 0.07 + (s ? 0 : 0.07), 0.205 - b * 0.07];
    const c = tint('#96897a', 0.85 + dice(i + s * 5) * 0.2);
    const ways = [k + 1, k, k].map((j): P => [Math.cos((j / 7) * Math.PI * 2), 0, Math.sin((j / 7) * Math.PI * 2)]) as [P, P, P];
    m.tri('bark', [trunk(ra, k + 1, a), trunk(ra, k, a), trunk(rb, k, b)], c, undefined, ways);
    m.tri('bark', [trunk(ra, k + 1, a), trunk(rb, k, b), trunk(rb, k + 1, b)], c, undefined, [ways[0], ways[1], ways[0]]);
  }
  for (let fr = 0; fr < count; fr++) {
    // from the young ones upright in the middle to the old ones hanging
    const age = fr / (count - 1);
    const a = fr * 2.399 + dice(i * 9 + fr) * 0.3;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const rise = 2.7 - age * 2.6;
    const drop = 1.9 + age * 2.6 + dice(i * 7 + fr) * 0.6;
    const reach = (2.9 + Math.sin(Math.min(1, age * 1.3) * Math.PI) * 1.5) * size;
    const at = (t: number): P => [bend(1) + dx * reach * t, tall + (rise * t - drop * t * t) * size, dz * reach * t];
    const tone = age > 0.93 ? '#b3946a' : ['#a9c294', '#c0cf9c', '#98b58c'][fr % 3]!;
    for (let s = 0; s < 4; s++) {
      const [p0, p1] = [at(s / 4), at((s + 1) / 4)];
      const wide = 0.72 * size;
      for (const side of [-1, 1]) {
        // leaflets hang from the rib like a tent, steeper the older
        const e = (q: P): P => [q[0] - dz * wide * side, q[1] - wide * (0.35 + age * 0.7), q[2] + dx * wide * side];
        const way: P = [-dz * side * 0.5, 1, dx * side * 0.5];
        m.card('frond', [p0, p1, e(p1), e(p0)], [[s / 4, 0], [(s + 1) / 4, 0], [(s + 1) / 4, 1], [s / 4, 1]], tint(tone, (0.72 + dice(fr * 3 + side) * 0.24) * (1 - age * 0.25)), [way, way, way, way]);
      }
    }
  }
  if (tall > 3) for (let k = 0; k < 6; k++) m.round('bark', bend(1) + Math.cos(k * 1.05) * 0.32, tall - 0.55 - (k % 2) * 0.12, Math.sin(k * 1.05) * 0.32, 0.12, 0.3, tint(k % 3 ? '#77813c' : '#8a7a45'), 0.1, 5);
}

/** A banana plant: a soft stem and long leaves, some broken and hanging. */
function banana(m: Mesher, x: number, z: number, seed: number) {
  m.place = stand(x, z, dice(seed) * 6);
  const tall = 2.2 + dice(seed + 1) * 1.2;
  m.box('plain', 0, 0, 0, 0.32, tall, 0.32, tint('#7d8a4a'));
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + dice(seed + k);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const len = 2.1 + dice(seed + k * 3) * 0.8;
    const broken = dice(seed * 7 + k) > 0.75;
    const lift = broken ? -1.6 : 0.5 + dice(seed + k * 5) * 0.8;
    const [w, y0] = [0.55, tall - 0.2];
    const tip: P = [dx * len, y0 + lift, dz * len];
    const mid: P = [dx * len * 0.5, y0 + lift * 0.6 + 0.25, dz * len * 0.5];
    const side = (p: P, s: number, k2: number): P => [p[0] - dz * w * s * k2, p[1], p[2] + dx * w * s * k2];
    const color = tint(broken ? '#b8a27a' : '#c9cf9a', 0.85 + dice(seed + k) * 0.25);
    const way: P = [dx * 0.4, 1, dz * 0.4];
    m.card('banana', [side([0, y0, 0], 1, 0.3), side([0, y0, 0], -1, 0.3), side(mid, -1, 1), side(mid, 1, 1)], [[0, 0], [0, 1], [0.5, 1], [0.5, 0]], color, [way, way, way, way]);
    m.card('banana', [side(mid, 1, 1), side(mid, -1, 1), side(tip, -1, 0.2), side(tip, 1, 0.2)], [[0.5, 0], [0.5, 1], [1, 1], [1, 0]], color, [way, way, way, way]);
  }
}

/** Light on the ground around a home. */
function pool(m: Mesher, x: number, z: number, a: number, b: number) {
  const c = tint('#c06a18');
  m.tri('pool', [[x - a, 0.1, z + b], [x + a, 0.1, z + b], [x + a, 0.1, z - b]], c, [[-1, 1], [1, 1], [1, -1]]);
  m.tri('pool', [[x - a, 0.1, z + b], [x + a, 0.1, z - b], [x - a, 0.1, z - b]], c, [[-1, 1], [1, -1], [-1, -1]]);
}

/** A fence of black iron bars, from x0 to x1. */
function rail(m: Mesher, x0: number, x1: number, z: number, y0 = 0) {
  const black = tint('#1d2025');
  for (const y of [y0 + 0.15, y0 + 1]) m.box('plain', (x0 + x1) / 2, y, z, x1 - x0, 0.08, 0.08, black);
  for (let x = x0; x <= x1 + 0.01; x += 0.3) m.box('plain', x, y0 + 0.1, z, 0.05, 1, 0.05, black);
}

/** A parked car, its nose towards +z. */
function car(m: Mesher, x: number, z: number, color: string, van = false) {
  const outer = m.place;
  m.place = outer.clone().multiply(stand(x, z, -Math.PI / 2));
  const [body, dark, glass] = [tint(color), tint('#17181b'), tint('#2a333b')];
  const roofAt = van ? 1.72 : 1.46;
  // below, the body; above it the cabin's glass, set in, under the roof
  outline(m, 0, 0, [[-1.95, 0.34], [1.9, 0.34], [2.02, 0.5], [1.98, 0.74], [1.05, 0.92], [-1.9, 0.98], [-2.04, 0.74]], 0.8, body);
  outline(m, 0, 0, van ? [[-1.88, 0.95], [1.3, 0.88], [0.55, roofAt], [-1.76, roofAt]] : [[-1.5, 0.94], [1.05, 0.9], [0.4, roofAt], [-1.0, roofAt]], 0.71, glass);
  outline(m, 0, 0, van ? [[-1.8, roofAt - 0.04], [0.6, roofAt - 0.04], [0.45, roofAt + 0.05], [-1.7, roofAt + 0.05]] : [[-1.04, roofAt - 0.04], [0.45, roofAt - 0.04], [0.3, roofAt + 0.04], [-0.94, roofAt + 0.04]], 0.69, body);
  // the posts between the windows
  for (const k of van ? [-0.9, 0.05] : [-0.3]) m.box('plain', k, 0.92, 0, 0.09, roofAt - 0.92, 1.44, body);
  for (const e of [-1.25, 1.25]) for (const side of [1, -1]) for (const [r, c, off] of [[0.33, dark, 0.81], [0.2, tint('#a7a9ab'), 0.82]] as const) for (let k = 0; k < 12; k++) {
    const p = (j: number): P => [e + Math.cos((j * side * Math.PI) / 6) * r, 0.33 + Math.sin((j * side * Math.PI) / 6) * r, side * off];
    m.tri('plain', [[e, 0.33, side * off], p(k), p(k + 1)], c);
  }
  for (const s of [-1, 1]) {
    m.box('plain', -2.0, 0.66, s * 0.62, 0.08, 0.16, 0.26, tint('#a32c26'));
    m.box('plain', 1.98, 0.58, s * 0.6, 0.08, 0.14, 0.3, tint('#e6eaec'));
  }
  m.place = outer;
}

/** Where the way in begins: white walls, the orange canopy, the sign, the low wall with its black fence. */
function post(m: Mesher, b: Building) {
  m.place = stand(b.x, b.z, b.turn);
  const [w, d] = [b.w - 1.6, b.d - 4];
  const front = d / 2 - 1.4;
  const orange = tint('#e2682a');
  const inner = m.place;
  m.place = inner.clone().multiply(stand(0, -1.4));
  m.box('plaster', 0, 0, 0, w, 3.2, d, WHITE);
  roof(m, w + 1, d + 1.2, 3.1, 5.2, '#8d4840', '#7a3f3a', b.seed);
  for (const s of [1, -1]) m.tri('plaster', [[s * (w / 2 + 0.01), 3.2, (s * d) / 2], [s * (w / 2 + 0.01), 3.2, (-s * d) / 2], [s * (w / 2 + 0.01), 5, 0]], WHITE, [[0, 0], [2, 0], [1, 0.7]]);
  m.place = inner;
  // the entrance bay under its canopy
  m.box('plain', -w * 0.18, 2.75, front + 1.1, w * 0.66, 0.5, 2.2, orange);
  for (const k of [-0.5, -0.18, 0.14]) m.box('plain', w * k, 0, front + 2, 0.24, 2.75, 0.24, orange);
  for (const [x, ow] of [[-0.36, 2], [-0.02, 1.6]] as const) {
    m.quad('plain', [w * x - ow / 2, 0.2, front + 0.05], [w * x + ow / 2, 0.2, front + 0.05], [w * x + ow / 2, 2.4, front + 0.05], [w * x - ow / 2, 2.4, front + 0.05], GLASS);
    m.quad('light', [w * x - ow / 2, 0.2, front + 0.08], [w * x + ow / 2, 0.2, front + 0.08], [w * x + ow / 2, 2.4, front + 0.08], [w * x - ow / 2, 2.4, front + 0.08], LAMP, true);
  }
  // white panels on the right wing
  for (const k of [0.24, 0.36, 0.48]) m.box('plain', w * k, 0.1, front + 0.04, 0.07, 2.9, 0.05, tint('#c9a58f'));
  m.box('plain', -w * 0.1, 3.25, front + 1.9, 5.2, 1.6, 0.16, WHITE);
  m.quad('post', [-w * 0.1 - 2.6, 3.25, front + 2], [-w * 0.1 + 2.6, 3.25, front + 2], [-w * 0.1 + 2.6, 4.85, front + 2], [-w * 0.1 - 2.6, 4.85, front + 2], WHITE, true);
  const edge = b.d / 2 + 2.6;
  m.box('paving', 0, 0, edge - 2.4, b.w, 0.08, 4.8, tint('#c9c3b6'));
  for (const s of [-1, 1]) m.box('plaster', s * (b.w / 2 - 0.6), 0, edge, 1.2, 1.1, 0.22, tint('#d8cfc0'));
  for (const s of [-1, 1]) m.box('plain', s * (b.w / 2 - 0.6), 1.1, edge, 1.24, 0.12, 0.26, orange);
  for (const s of [-1, 1]) rail(m, s < 0 ? -b.w / 2 + 1.2 : 1.6, s < 0 ? -1.6 : b.w / 2 - 1.2, edge);
  car(m, 3.1, edge - 2.4, '#2c3138', true);
  pool(m, 0, edge, b.w * 0.8, 4);
}

/** The corner opposite the green shop: an upper floor hung with striped bamboo blinds over the parked cars. */
function cafe(m: Mesher, b: Building) {
  m.place = stand(b.x, b.z, b.turn);
  const [w, d, black] = [b.w - 0.8, b.d - 0.6, tint('#23201f')];
  const [gx, gz, up, top] = [w / 2, d / 2, 2.8, 5.3];
  m.box('plaster', 0, 0, -2, w, up, d - 4, tint('#e9e7e1'));
  m.box('plain', 0, 0, gz - 4, w - 1.2, up, 0.2, black);
  m.box('plain', 0, up, 0, w, top - up, d, black);
  roof(m, w + 0.8, d + 0.8, top, top + 1.7, '#7d878c', '#6c7478', b.seed);
  for (const s of [1, -1]) m.tri('plank', [[s * gx, top, s * gz], [s * gx, top, -s * gz], [s * gx, top + 1.5, 0]], black);
  const blinds = (put: (a: number, y: number, off: number) => P, half: number) => {
    const n = Math.round((half * 2) / 2.8);
    for (let i = 0; i < n; i++) {
      const strip = (t0: number, t1: number, off: number, color: string) => {
        const [a, b] = [t0, t1].map((t) => -half + (half * 2 * (i + t)) / n) as [number, number];
        m.quad('plank', put(a, up - 0.1, off), put(b, up - 0.1, off), put(b, top - 0.15, off), put(a, top - 0.15, off), tint(color));
      };
      strip(0.05, 0.95, 0.06, '#d99a4a');
      for (const t of [0.14, 0.2, 0.76, 0.82]) strip(t, t + 0.03, 0.1, '#b4532f');
    }
  };
  blinds((a, y, off) => [a, y, gz + off], gx);
  blinds((a, y, off) => [-gx - off, y, a], gz);
  for (const t of [-1, -0.34, 0.34, 1]) {
    m.box('plain', t * (gx - 0.2), 0, gz - 0.2, 0.16, up, 0.16, black);
    m.box('plain', t * (gx - 0.2), 0, gz - 0.2, 0.34, 0.45, 0.34, tint('#c22a22'));
  }
  // warm bulbs under the eaves
  for (let k = 0; k < 9; k++) m.box('light', -gx + 0.6 + ((w - 1.2) * k) / 8, up - 0.35, gz + 0.12, 0.16, 0.16, 0.16, LAMP);
  m.box('paving', 0, 0, gz + 1.4, w, 0.07, 3, tint('#b8ad98'));
  car(m, -2.2, gz + 0.6, '#cf2430');
  car(m, 1.4, gz + 0.9, '#c3c8cc', true);
  pool(m, 0, gz + 1.5, w * 0.8, 4);
}

/** Drawn facing +z with its body set back for the porch, then turned to its street. */
function home(m: Mesher, h: Building) {
  m.place = stand(h.x, h.z, h.turn).multiply(stand(0, -0.7));
  const [w, d, tall] = [h.w - 1, Math.max(2.4, h.d - 2), h.twin ? 3.5 : 2.9 + (h.n ? 0 : dice(h.seed) * 0.5)];
  // how far the roof reaches from front to back
  const deep = d + 1.4;
  const [gx, gz] = [w / 2, d / 2];
  const wall = tint(h.wall);
  const base = h.base ? 0.95 : 0;
  m.box('plaster', 0, 0, 0.2, w + 0.5, 0.16, d + 1, CEMENT);
  if (h.base) m.box('plaster', 0, 0, 0, w + 0.06, base, d + 0.06, tint(h.base));
  m.box(h.made, 0, base, 0, w, tall - base, d, wall);

  const gableWall = tint(h.gableWall ?? h.wall);
  const peak = tall + deep * 0.21;
  if (h.hip) {
    const [X, Z, e] = [h.w / 2 + 0.2, deep / 2 + 0.2, tall - 0.05];
    const [a, b, c, f, l, r]: P[] = [[-X, e, Z], [X, e, Z], [X, e, -Z], [-X, e, -Z], [-X * 0.4, peak + 0.2, 0], [X * 0.4, peak + 0.2, 0]];
    m.quad('tin', a!, b!, r!, l!, tint(h.roof));
    m.quad('tin', c!, f!, l!, r!, tint(h.roof, 0.9));
    m.tri('tin', [b!, c!, r!], tint(h.roof, 1.1), [[0, 0], [2, 0], [1, 1.2]]);
    m.tri('tin', [f!, a!, l!], tint(h.roof, 0.95), [[0, 0], [2, 0], [1, 1.2]]);
  } else if (h.gable || h.twin) {
    // ridges that run towards the lane: turn the roof, not the house
    const humps = h.twin ? [-w / 4, w / 4] : [0];
    const span = h.twin ? h.w / 2 + 0.1 : h.w + 0.2;
    const top = tall + span * (h.twin ? 0.42 : 0.26);
    for (const hx of humps) {
      const outer = m.place;
      m.place = outer.clone().multiply(stand(hx, 0, Math.PI / 2));
      roof(m, deep + 0.5, span, tall - 0.12, top, h.roof, h.patch, h.seed);
      m.place = outer;
      const half = span / 2 - 0.4;
      m.tri('plank', [[hx - half, tall, gz + 0.01], [hx + half, tall, gz + 0.01], [hx, top - 0.18, gz + 0.01]], gableWall, [[0, 0], [2, 0], [1, 0.7]]);
      m.tri('plank', [[hx + half, tall, -gz - 0.01], [hx - half, tall, -gz - 0.01], [hx, top - 0.18, -gz - 0.01]], gableWall, [[0, 0], [2, 0], [1, 0.7]]);
    }
  } else {
    roof(m, h.w + 0.2, deep + 0.1, tall - 0.12, peak, h.roof, h.patch, h.seed);
    for (const s of [1, -1]) m.tri('plank', [[s * (gx + 0.01), tall, s * gz], [s * (gx + 0.01), tall, -s * gz], [s * (gx + 0.01), peak - 0.25, 0]], gableWall, [[0, 0], [2, 0], [1, 0.7]]);
  }

  // the porch on its posts
  const out = gz + 2.1;
  const posts = tint(h.posts ?? '#8a7a68');
  const thick = h.posts && h.posts !== '#8a7a68' ? 0.34 : 0.17;
  if (h.porch === 'gable' || h.porch === 'open') {
    const outer = m.place;
    const [span, far] = h.porch === 'gable' ? [4.4, 3.4] : [h.w, 3];
    m.place = outer.clone().multiply(stand(h.porch === 'gable' ? 1.4 : 0, gz + far / 2 - 0.5, Math.PI / 2));
    roof(m, far, span, 2.5, 2.5 + span * 0.27, h.roof, h.patch, h.seed + 40);
    m.place = outer.clone().multiply(stand(h.porch === 'gable' ? 1.4 : 0, gz + far - 0.7));
    if (h.porch === 'gable') m.tri('plank', [[-span / 2 + 0.2, 2.5, 0], [span / 2 - 0.2, 2.5, 0], [0, 2.35 + span * 0.27, 0]], gableWall, [[0, 0], [2, 0], [1, 0.7]]);
    for (const s of [-1, 1]) m.box('plain', s * (span / 2 - 0.35), 0, -0.1, thick, 2.5, thick, posts);
    m.place = outer;
  } else if (h.porch) {
    const [l, r] = h.seed % 3 === 0 ? [-gx - 0.3, gx * 0.45] : [-gx - 0.3, gx + 0.3];
    const sheets = Math.round((r - l) / 1.1);
    for (let s = 0; s < sheets; s++) {
      const [a, b] = [l + ((r - l) * s) / sheets, l + ((r - l) * (s + 1)) / sheets];
      m.quad('tin', [a, 2.15, out], [b, 2.15, out], [b, tall - 0.25, gz], [a, tall - 0.25, gz], tint(h.porch, 0.9 + dice(h.seed * 3 + s) * 0.22));
    }
    m.quad('plain', [r, 2.1, out], [l, 2.1, out], [l, tall - 0.3, gz], [r, tall - 0.3, gz], tint('#4a3a30'));
    const count = r - l > 6 ? 4 : 3;
    for (let k = 0; k < count; k++) m.box('plain', l + 0.25 + ((r - l - 0.5) * k) / (count - 1), 0, out - 0.2, thick, 2.15, thick, posts);
    m.box('plaster', (l + r) / 2, 0, gz + 1, r - l, 0.18, 2, CEMENT);
  }

  // windows and doors, each a picture of its own kind, with a sill or a step you can see from the side
  type Face = 'front' | 'back' | 'left' | 'right';
  const face = (stuff: string, x: number, y: number, ow: number, oh: number, side: Face, off: number, uv: [number, number, number, number], c: typeof LAMP) => {
    const [a, b, lo, hi] = [x - ow / 2, x + ow / 2, y, y + oh];
    if (side === 'front') m.picture(stuff, [a, lo, gz + off], [b, lo, gz + off], [b, hi, gz + off], [a, hi, gz + off], uv, c);
    if (side === 'back') m.picture(stuff, [b, lo, -gz - off], [a, lo, -gz - off], [a, hi, -gz - off], [b, hi, -gz - off], uv, c);
    if (side === 'left') m.picture(stuff, [-gx - off, lo, a], [-gx - off, lo, b], [-gx - off, hi, b], [-gx - off, hi, a], uv, c);
    if (side === 'right') m.picture(stuff, [gx + off, lo, b], [gx + off, lo, a], [gx + off, hi, a], [gx + off, hi, b], uv, c);
  };
  const kinds = [WINDOWS.dark, WINDOWS.white, WINDOWS.curtain, WINDOWS.slats];
  const own = h.windows ? WINDOWS[h.windows] : kinds[Math.floor(dice(h.seed * 9 + 2) * 4)]!;
  const pane = (x: number, y: number, ow: number, oh: number, side: Face, uv = own) => {
    face('opening', x, y, ow, oh, side, 0.05, uv, WHITE);
    const sill = tint(h.windows === 'white' ? '#d8d5cc' : '#6b5848');
    for (const yy of [y - 0.05, y + oh - 0.02]) {
      if (side === 'front' || side === 'back') m.box('plain', x, yy, (side === 'front' ? 1 : -1) * (gz + 0.06), ow + 0.16, 0.07, 0.14, sill);
      else m.box('plain', (side === 'right' ? 1 : -1) * (gx + 0.06), yy, x, 0.14, 0.07, ow + 0.16, sill);
    }
  };
  const doors = [DOORWAYS.panels, DOORWAYS.planks, DOORWAYS.pair, DOORWAYS.open];
  const doorAt = -w * 0.04;
  face('opening', doorAt, 0.16, 1.05, 2.3, 'front', 0.05, doors[Math.floor(dice(h.seed * 4 + 8) * 4)]!, tint(h.door));
  m.box('plaster', doorAt, 0, gz + 0.3, 1.3, 0.2, 0.6, CEMENT);
  const high = 1.45;
  const wide = Math.min(1.55, w * 0.27);
  pane(-w * 0.31, 0.92, h.windows === 'narrow' ? 0.6 : wide, h.windows === 'narrow' ? 1.8 : high, 'front');
  if (h.shop) pane(w * 0.28, 0.75, Math.min(2.4, w * 0.4), 1.6, 'front', WINDOWS.shop);
  else pane(w * 0.28, 0.92, h.windows === 'narrow' ? 0.6 : wide, h.windows === 'narrow' ? 1.8 : high, 'front');
  const plain = dice(h.seed * 6 + 1) > 0.5 ? WINDOWS.shut : own;
  pane(-w * 0.26, 1.05, Math.min(1.15, w * 0.3), 1.15, 'back', plain);
  pane(w * 0.24, 1.05, Math.min(1.15, w * 0.3), 1.15, 'back', WINDOWS.shut);
  pane(d * 0.12, 1.05, 1.2, 1.2, 'left', plain);
  pane(-d * 0.12, 1.05, 1.2, 1.2, 'right', plain);
  if (d > 7) for (const side of ['left', 'right'] as const) pane(-d * 0.3 * (side === 'left' ? 1 : -1), 1.05, 1.1, 1.2, side, dice(h.seed + 31) > 0.5 ? WINDOWS.shut : own);

  // what the photos show in front of each
  // packets hung in strips at the shop's front
  if (h.shop) for (let k = 0; k < 24; k++) m.box('plain', w * 0.28 - 1.1 + (k % 8) * 0.31, 1.15 + Math.floor(k / 8) * 0.3, gz + 0.5 + (k % 2) * 0.05, 0.2, 0.25, 0.04, tint(['#b8433a', '#d2a637', '#3c6a9c', '#d9d5c8', '#4c8a55', '#8b4a7a', '#b7642f'][Math.floor(dice(h.seed + k * 3) * 7)]!));
  if (h.fence) {
    m.box('plaster', 0, 0, out + 0.35, h.w, 0.45, 0.16, tint('#b8b09c'));
    rail(m, -h.w / 2, h.w / 2, out + 0.35, 0.45);
  }
  // nothing stands in the road
  const free = (side: number, out: number, room: number) => {
    const p = from(h, side, out - 0.7);
    return offRoad(p) > room && !BUILDINGS.some((b) => b !== h && inside(p, b, room - 0.4));
  };
  const dishSide = [-1, 1].find((s) => free(s * (gx + 1), gz + 1.1, 1.5));
  if (h.scooter && free(gx - 0.6, gz + 1.2, 0.4)) scooter(m, gx - 0.6, gz + 1.2, h.scooter);
  if (h.dish && dishSide) dish(m, dishSide * (gx + 1), gz + 1.1, h.seed);
  if (h.washing && free(0.9, gz + 2.6, 0.4)) washing(m, -1.2, gz + 2.6, h.seed);
  if (h.flowers) for (let k = 0; k < 5; k++) {
    const [x, z, r] = [gx + 0.6 + dice(h.seed + k) * 0.7, gz - 1 + k * 0.75, 0.42 + dice(k + h.seed * 2) * 0.24];
    shrub(m, x, z, r, '#d3dba4', h.seed * 10 + k);
    // bougainvillea in flower
    if (k % 2) for (let f = 0; f < 12; f++) m.box('plain', x + (dice(h.seed + k * 9 + f) - 0.5) * r * 1.5, r * (0.6 + dice(f + k) * 0.95), z + (dice(h.seed * 3 + f + k) - 0.5) * r * 1.5, 0.08, 0.07, 0.08, tint('#c23a6c', 0.8 + dice(f) * 0.4));
  }
  // what gathers by a house: a drum for the rain, pots, a stack of planks
  const drum = dice(h.seed * 21) > 0.45;
  const corner = dice(h.seed * 23) > 0.5 ? 1 : -1;
  if (drum && free(corner * (gx + 0.45), gz * 0.4, 0.3)) m.round('plain', corner * (gx + 0.45), 0, gz * 0.4, 0.29, 0.88, tint(['#2f5f8f', '#33506b', '#7d8a8f', '#8a4a35'][h.seed % 4]!), 0.29, 10);
  if (h.porch) for (let k = 0; k < 3; k++) {
    const x = -gx + 0.35 + k * 0.5;
    if (dice(h.seed * 5 + k) < 0.45 || Math.abs(x - doorAt) < 0.9) continue;
    m.round('plain', x, 0.18, gz + 1.75, 0.12, 0.24, tint(k % 2 ? '#4a4b4d' : '#8d5a42'), 0.16, 7);
    shrub(m, x, gz + 1.75, 0.3, '#cfd9a0', h.seed * 31 + k);
  }
  if (dice(h.seed * 27) > 0.62 && free(-corner * (gx + 0.35), -gz * 0.3, 0.2)) for (let k = 0; k < 4; k++) m.box('plank', -corner * (gx + 0.3), k * 0.09, -gz * 0.3 + (k % 2) * 0.12, 0.42, 0.08, 2.1, tint('#a08a70', 0.8 + dice(k + h.seed) * 0.3));

  pool(m, 0, gz + 1.5, w * 0.75, 3.2);
  pool(m, 0, -gz - 0.8, w * 0.7, 2.4);
}

/** After the photo: lattice between marble frames, the blue arch standing on black marble, the name, the pillar. */
function mosque(m: Mesher) {
  m.place = stand(MOSQUE.x, MOSQUE.z, MOSQUE.turn).multiply(new Matrix4().makeScale(1.1, 1.1, 1.1));
  m.home = 0;
  const [w, d] = [MOSQUE.w / 1.1, MOSQUE.d / 1.1];
  const f = d / 2; // the front, towards the lane
  const wall = tint('#8f959c');
  const blue = tint('#1f4fae');
  const [l, r] = [-w / 2, w / 2];
  // the hall, with the porch open in front of it
  m.box('plain', 0, 0, -1.4, w, 4.5, d - 2.8, wall);
  m.box('plain', 0, 4.5, -0.2, w - 0.1, 0.3, d - 0.6, tint('#8a3a33'));
  m.box('plain', 0, 4.8, -0.2, w, 0.25, d - 0.5, tint('#c9ced3'));
  for (const s of [-1, 1]) m.box('plain', s * (w / 2 - 0.15), 0, f - 1.6, 0.3, 4.6, 2.8, wall);
  m.box('paving', 0, 0, f - 1.4, w - 0.4, 0.14, 2.8, tint('#b36a58'));
  for (const s of [-1, 1]) {
    const x = s * 4.6;
    m.picture('opening', [x - 1.9, 0.2, f - 2.72], [x + 1.9, 0.2, f - 2.72], [x + 1.9, 2.9, f - 2.72], [x - 1.9, 2.9, f - 2.72], WINDOWS.glass, WHITE);
    m.quad('plain', [x - 1.9, 2.95, f - 2.72], [x + 1.9, 2.95, f - 2.72], [x + 1.9, 3.3, f - 2.72], [x - 1.9, 3.3, f - 2.72], blue);
  }
  // parapets over the bays: lattice, the right one with the name
  const top = 5.9;
  m.box('lattice', (l + 0.5 - 2.5) / 2, 3.7, f - 0.2, -2.5 - l - 0.5, top - 3.7, 0.4, WHITE);
  m.box('plain', (2.5 + r - 0.5) / 2, 3.5, f - 0.2, r - 3, top - 3.3, 0.4, WHITE);
  m.quad('sign', [2.55, 3.55, f + 0.03], [r - 0.5, 3.55, f + 0.03], [r - 0.5, top + 0.15, f + 0.03], [2.55, top + 0.15, f + 0.03], WHITE, true);
  for (const x of [l + 0.3, r - 0.3]) m.box('plain', x, 0, f - 0.15, 0.6, top + 0.35, 0.7, WHITE);
  for (const s of [-1, 1]) m.quad('lattice', ...(s > 0 ? [[r + 0.02, 3.8, f - 0.6], [r + 0.02, 3.8, -f + 0.2], [r + 0.02, 4.7, -f + 0.2], [r + 0.02, 4.7, f - 0.6]] : [[l - 0.02, 3.8, -f + 0.2], [l - 0.02, 3.8, f - 0.6], [l - 0.02, 4.7, f - 0.6], [l - 0.02, 4.7, -f + 0.2]]) as [P, P, P, P], WHITE);

  // the portal
  const P0 = f + 0.45;
  for (const s of [-1, 1]) m.box('plain', s * 2.35, 0, f, 0.45, 6.9, 0.95, WHITE);
  m.box('plain', 0, 6.45, f, 5.15, 0.5, 0.95, WHITE);
  m.quad('lattice', [-2.15, 0.1, P0 - 0.3], [2.15, 0.1, P0 - 0.3], [2.15, 6.45, P0 - 0.3], [-2.15, 6.45, P0 - 0.3], WHITE);
  m.box('marble', 0, 0.2, P0 - 0.25, 3.3, 5.5, 0.12, WHITE);
  const outline = (half: number, spring: number, tip: number) => {
    const pts: [number, number][] = [[-half, 0.2], [-half, spring]];
    for (let s = 1; s <= 10; s++) {
      const a = (s / 10) * (Math.PI / 3);
      // two arcs that meet in a point
      const k = (1 - Math.cos(a)) / (1 - Math.cos(Math.PI / 3));
      pts.push([-half * (1 - k), spring + ((tip - spring) * Math.sin(a)) / Math.sin(Math.PI / 3)]);
    }
    return [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
  };
  const [outer, inner] = [outline(1.25, 3.5, 5.35), outline(0.9, 3.4, 4.85)];
  const front = P0 + 0.28;
  for (let s = 0; s < outer.length - 1; s++) {
    const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [outer[s]!, outer[s + 1]!, inner[s + 1]!, inner[s]!];
    m.quad('plain', [dx, dy, front], [cx, cy, front], [bx, by, front], [ax, ay, front], blue);
    m.quad('plain', [ax, ay, front], [bx, by, front], [bx, by, P0 - 0.2], [ax, ay, P0 - 0.2], tint('#1f4fae', 0.8));
    m.quad('plain', [dx, dy, P0 - 0.2], [cx, cy, P0 - 0.2], [cx, cy, front], [dx, dy, front], tint('#1f4fae', 0.65));
    // lattice in the arch, lit from behind at night
    const uv = ([x, y]: [number, number]): [number, number] => [x, y / Math.sqrt(3)];
    const mid: [number, number] = [0, 2];
    m.tri('lattice', [[0, 2, P0 - 0.08], [cx, cy, P0 - 0.08], [dx, dy, P0 - 0.08]], WHITE, [uv(mid), uv([cx, cy]), uv([dx, dy])]);
    m.tri('light', [[0, 2, P0 - 0.05], [cx, cy, P0 - 0.05], [dx, dy, P0 - 0.05]], tint('#8a5a1e'));
  }
  m.tri('lattice', [[0, 2, P0 - 0.08], [-0.9, 0.2, P0 - 0.08], [0.9, 0.2, P0 - 0.08]], WHITE, [[0, 1.155], [-0.9, 0.115], [0.9, 0.115]]);

  m.tri('light', [[0, 2, P0 - 0.05], [-0.9, 0.2, P0 - 0.05], [0.9, 0.2, P0 - 0.05]], tint('#8a5a1e'));

  // the pillar with the logo
  const [px, pz] = [r - 1.35, f - 1.6];
  m.box('plain', px, 4.8, pz, 2, 6, 1.1, WHITE);
  m.box('plain', px + 1.1, 4.8, pz, 0.35, 6.4, 1.1, tint('#39389a'));
  m.quad('logo', [px - 0.92, 8.35, pz + 0.57], [px + 0.92, 8.35, pz + 0.57], [px + 0.92, 10.51, pz + 0.57], [px - 0.92, 10.51, pz + 0.57], WHITE, true);

  // the yard, its wall and sliding gate, and the two scooters that are always there
  const yard = f + 5;
  m.box('paving', 0, 0, f + 2.5, w, 0.1, 5, tint('#b8705d'));
  const grey = tint('#5d636b');
  m.box('plain', l, 0, f + 2.5, 0.3, 1.35, 5, grey);
  m.box('plain', r, 0, f + 2.5, 0.3, 1.35, 5, grey);
  m.box('plain', r - 1.9, 0, yard, 3.8, 1.35, 0.3, grey);
  const black = tint('#1d2025');
  const gate = (x0: number, x1: number, z: number) => {
    for (const y of [0.15, 1.3]) m.box('plain', (x0 + x1) / 2, y, z, x1 - x0, 0.08, 0.08, black);
    for (let x = x0; x <= x1 + 0.01; x += 0.22) m.box('plain', x, 0.15, z, 0.035, 1.2, 0.035, black);
  };
  gate(l, -2, yard);
  gate(-4.6, 0.4, yard + 0.25);
  scooter(m, -4.6, f + 1.2, '#8c2a4a');
  scooter(m, 4.4, f + 1.4, '#c0202b');
  const c = tint('#d99036');
  m.tri('pool', [[-8, 0.16, yard + 3], [8, 0.16, yard + 3], [8, 0.16, f - 2]], c, [[-1, 1], [1, 1], [1, -1]]);
  m.tri('pool', [[-8, 0.16, yard + 3], [8, 0.16, f - 2], [-8, 0.16, f - 2]], c, [[-1, 1], [1, -1], [-1, -1]]);
}

/** The block of earth it all stands on, cut clean like a model. */
function slab(m: Mesher) {
  m.place = new Matrix4();
  m.home = -1;
  const { x0, x1, z0, z1, thick } = SLAB;
  m.quad('ground', [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], WHITE);
  // soil in layers down the cut sides
  const layers: [number, string][] = [[0.3, '#5c5238'], [1.1, '#77604a'], [2.2, '#6a5240'], [thick, '#574436']];
  let y = 0;
  for (const [to, hex] of layers) {
    const c = tint(hex);
    m.quad('plaster', [x0, -to, z1], [x1, -to, z1], [x1, -y, z1], [x0, -y, z1], c);
    m.quad('plaster', [x1, -to, z0], [x0, -to, z0], [x0, -y, z0], [x1, -y, z0], c);
    m.quad('plaster', [x0, -to, z0], [x0, -to, z1], [x0, -y, z1], [x0, -y, z0], c);
    m.quad('plaster', [x1, -to, z1], [x1, -to, z0], [x1, -y, z0], [x1, -y, z1], c);
    y = to;
  }
  ROADS.forEach(road);
  // the empty plot beside the mosque, staked out
  m.place = stand(MOSQUE.x, MOSQUE.z, MOSQUE.turn);
  for (let z = 5; z > -6; z -= 1.4) m.box('plain', -MOSQUE.w / 2 - 1.4, 0, z, 0.1, 0.8 + dice(z) * 0.3, 0.1, TIMBER);

  m.place = new Matrix4();
  // poles and their wires along the street and the lane
  wires(m, ROADS[0]!.line, -ROADS[0]!.half - 0.9);
  wires(m, ROADS[2]!.line, -ROADS[2]!.half - 0.4);
  // they stop before the mosque, so that none hangs across its name
  wires(m, ROADS[3]!.line.slice(0, 5), ROADS[3]!.half + 0.35);

  function road({ line, half, made }: (typeof ROADS)[number]) {
    const [color, y] = { asphalt: ['#63666b', 0.07], concrete: ['#b3afa5', 0.06], earth: ['#a5947a', 0.04] }[made] as [string, number];
    const strip = (a: At, b: At, wide: number, high: number, c: ReturnType<typeof tint>) => {
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const [nx, nz] = [(-(b.z - a.z) / len) * wide, ((b.x - a.x) / len) * wide];
      m.quad(high > 0.03 ? 'road' : 'plaster', [a.x + nx, high, a.z + nz], [b.x + nx, high, b.z + nz], [b.x - nx, high, b.z - nz], [a.x - nx, high, a.z - nz], c);
    };
    const round = (p: At, wide: number, high: number, c: ReturnType<typeof tint>) => {
      for (let k = 0; k < 12; k++) {
        const at = (j: number): P => [p.x + Math.cos((j * Math.PI) / 6) * wide, high, p.z - Math.sin((j * Math.PI) / 6) * wide];
        m.tri('plaster', [[p.x, high, p.z], at(k), at(k + 1)], c);
      }
    };
    line.slice(1).forEach((b, i) => {
      const a = line[i]!;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const n = made === 'concrete' ? Math.max(1, Math.round(len / 4)) : 1;
      for (let k = 0; k < n; k++) {
        const at = (t: number): At => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
        // the joints between slabs of concrete stay open
        const gap = n > 1 ? 0.05 / len : 0;
        strip(at(k / n + gap), at((k + 1) / n - gap), half, y, tint(color, made === 'concrete' ? 0.93 + dice(i * 9 + k) * 0.12 : 1));
      }
      // gravel beside the asphalt; beside the concrete, the open drain between two concrete lips
      if (made === 'asphalt') strip(a, b, half + 1.1, 0.02, tint('#a89f8c'));
      if (made === 'concrete') {
        strip(a, b, half + 0.42, 0.03, tint('#6d6c62'));
        strip(a, b, half + 0.58, 0.02, tint('#a29e93'));
      }
      if (i) round(a, half, y - 0.01, tint(color));
      if (i && made === 'asphalt') round(a, half + 1.1, 0.015, tint('#a89f8c'));
      if (i && made === 'concrete') {
        round(a, half + 0.42, 0.025, tint('#6d6c62'));
        round(a, half + 0.58, 0.015, tint('#a29e93'));
      }
    });
  }
}

function wires(m: Mesher, line: At[], aside: number) {
  const total = lengthOf(line);
  const count = Math.round(total / 26);
  const tops: At[] = [];
  for (let i = 0; i <= count; i++) {
    const t = 0.03 + (i / count) * 0.94;
    const [p, q] = [along(line, t), along(line, t + 0.01)];
    const len = Math.hypot(q.x - p.x, q.z - p.z);
    const at = { x: p.x - ((q.z - p.z) / len) * aside, z: p.z + ((q.x - p.x) / len) * aside };
    if (offRoad(at) < 0.2 || [MOSQUE, ...BUILDINGS].some((b) => inside(at, b, 0.2))) continue;
    tops.push(at);
    m.box('bark', at.x, 0, at.z, 0.24, 7.6, 0.24, tint('#a9aaa6'));
    m.box('bark', at.x, 7, at.z, 0.9, 0.1, 0.9, tint('#5f6264'));
  }
  const c = tint('#26282b');
  tops.slice(1).forEach((b, i) => {
    const a = tops[i]!;
    for (const off of [-0.35, 0.35]) for (let k = 0; k < 6; k++) {
      const at = (t: number): P => [a.x + (b.x - a.x) * t + off, 7.2 - 4 * t * (1 - t) * 0.8, a.z + (b.z - a.z) * t + off];
      const [p, q] = [at(k / 6), at((k + 1) / 6)];
      m.both('bark', p, q, [q[0], q[1] + 0.06, q[2]], [p[0], p[1] + 0.06, p[2]], c);
    }
  });
}

function greenery(m: Mesher) {
  m.home = -1;
  /** Notes a tree, whose faces then carry its number, so that it can fade as a whole. */
  const grow = (p: At, r: number, top: number, draw: () => void) => {
    m.home = m.plants.push({ ...p, r, top }) - 1;
    draw();
    m.home = -1;
  };
  PALMS.forEach((p, i) => {
    const tall = 8.5 + dice(i) * 3;
    grow(p, 3, tall + 2, () => palm(m, p, i, tall, 1, 26));
  });
  TREES.forEach((p, i) => {
    const big = 1 + dice(i * 3) * 0.35;
    grow(p, 2.6 * big, 6 * big, () => tree(m, p, i, big, 11));
  });
  // the yards are greener than the plan's trees alone: mango, rambutan, jambu, smaller, wherever there is room
  const yard: At[] = [];
  for (let i = 0; i < 900 && yard.length < 70; i++) {
    const p = { x: SLAB.x0 + 3 + dice(i * 5 + 11) * (SLAB.x1 - SLAB.x0 - 6), z: SLAB.z0 + 3 + dice(i * 5 + 12) * (SLAB.z1 - SLAB.z0 - 6) };
    if (offRoad(p) < 1.8 || inside(p, MOSQUE, 6) || BUILDINGS.some((b) => inside(p, b, b.is ? 5 : 1.4))) continue;
    if ([...TREES, ...PALMS, ...yard].some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 4.5)) continue;
    yard.push(p);
  }
  yard.forEach((p, i) => {
    const big = 0.55 + dice(i * 7 + 3) * 0.3;
    grow(p, 2.6 * big, 6 * big, () => (i % 9 === 4 ? palm(m, p, 90 + i, 0.5, 0.62, 13) : tree(m, p, 500 + i, big, 7)));
  });
  // low growth wherever nothing is built
  for (let i = 0; i < 1100; i++) {
    const p = { x: SLAB.x0 + 2 + dice(i * 3) * (SLAB.x1 - SLAB.x0 - 4), z: SLAB.z0 + 2 + dice(i * 3 + 1) * (SLAB.z1 - SLAB.z0 - 4) };
    if (offRoad(p) < 1.2 || inside(p, MOSQUE, 7) || BUILDINGS.some((b) => inside(p, b, b.is ? 5 : 1.6))) continue;
    m.place = stand(p.x, p.z);
    if (dice(i + 9) > 0.35) {
      const r = 0.24 + dice(i) * 0.22;
      for (const q of [0, 1]) leafy(m, 'grass', 0, r * 0.9, 0, r, i + q * 1.6, tint(dice(i + 5) > 0.5 ? '#cfc99a' : '#dccf9a', 0.8 + dice(i + 4) * 0.25), [0, -2, 0], q > 0);
    } else shrub(m, 0, 0, 0.45 + dice(i + 2) * 0.45, GREENS[i % 5]!, i);
  }
  // a banana plant behind many homes, where there is room
  BUILDINGS.forEach((b, i) => {
    if (b.is || dice(b.seed + 77) < 0.35) return;
    const side = dice(b.seed + 78) > 0.5 ? 1 : -1;
    const p = from(b, side * (b.w / 2 - 0.5), -b.d / 2 - 1.8);
    if (offRoad(p) < 1.2 || inside(p, MOSQUE, 3) || BUILDINGS.some((o) => inside(p, o, 0.9))) return;
    banana(m, p.x, p.z, i * 13 + 5);
  });
}

export function village() {
  const m = new Mesher();
  slab(m);
  greenery(m);
  BUILDINGS.forEach((b, i) => {
    m.home = i + 1;
    (b.is === 'post' ? post : b.is === 'cafe' ? cafe : home)(m, b);
    m.home = -1;
  });
  mosque(m);
  return m;
}
