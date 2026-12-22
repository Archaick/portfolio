import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three';
import { SLAB } from './layout';
import { TILE, type Stuff } from './textures';

export type P = [number, number, number];
export type UV = [number, number];
const colors = new Map<string, Color>();
export const tint = (hex: string, k = 1) => {
  let color = colors.get(hex);
  if (!color) colors.set(hex, (color = new Color(hex)));
  return k === 1 ? color : color.clone().multiplyScalar(k);
};

/** Grows as it fills; plain lists of this length take a phone far longer. */
class Part {
  count = 0;
  pos = new Float32Array(3072);
  way = new Int8Array(4096);
  tone = new Uint8Array(4096);
  uv = new Float32Array(2048);
  grow() {
    const more = <T extends Float32Array | Int8Array | Uint8Array>(from: T, to: T) => {
      to.set(from);
      return to;
    };
    this.pos = more(this.pos, new Float32Array(this.pos.length * 2));
    this.way = more(this.way, new Int8Array(this.way.length * 2));
    this.tone = more(this.tone, new Uint8Array(this.tone.length * 2));
    this.uv = more(this.uv, new Float32Array(this.uv.length * 2));
  }
}
/** Colours are kept as square roots in a byte each, which spares the dark ones; the shader squares them. */
const byte = (v: number) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
/** The model is cut into this many squares each way, so that what is out of view costs nothing. */
const CELLS = 3;

/** Collects flat faces by material, so the whole village is a handful of draws. */
export class Mesher {
  parts = new Map<string, Part>();
  place = new Matrix4();
  /** Whose faces these are, where the scene needs to know: a building's place in BUILDINGS + 1 for its lights, 0 for the mosque, -1 for the rest. */
  home = -1;
  /** The trees, in the order of the numbers their faces carry in place of a home's. */
  plants: { x: number; z: number; r: number; top: number }[] = [];
  private p = [new Vector3(), new Vector3(), new Vector3()] as const;
  private n = new Vector3();
  private e = new Vector3();

  private part(name: string) {
    let p = this.parts.get(name);
    if (!p) this.parts.set(name, (p = new Part()));
    return p;
  }
  /** `ways`: which way each corner looks, for what is round and only drawn flat. */
  tri(name: string, pts: [P, P, P], color: Color, uv: UV[] = [[0, 0], [1, 0], [0.5, 1]], ways?: [P, P, P]) {
    const part = this.part(name);
    const [a, b, c] = this.p;
    for (let i = 0; i < 3; i++) this.p[i]!.fromArray(pts[i]!).applyMatrix4(this.place);
    if (part.count + 3 > part.way.length / 4) part.grow();
    const n = this.n.subVectors(b, a).cross(this.e.subVectors(c, a)).normalize();
    const [red, green, blue] = [byte(color.r), byte(color.g), byte(color.b)];
    for (let i = 0; i < 3; i++) {
      const [v, at] = [this.p[i]!, part.count++];
      if (ways) n.fromArray(ways[i]!).transformDirection(this.place);
      v.toArray(part.pos, at * 3);
      part.way[at * 4] = Math.round(n.x * 127);
      part.way[at * 4 + 1] = Math.round(n.y * 127);
      part.way[at * 4 + 2] = Math.round(n.z * 127);
      part.tone[at * 4] = red;
      part.tone[at * 4 + 1] = green;
      part.tone[at * 4 + 2] = blue;
      part.tone[at * 4 + 3] = this.home + 1;
      part.uv[at * 2] = uv[i]![0];
      part.uv[at * 2 + 1] = uv[i]![1];
    }
  }
  /** Corners anticlockwise from the lower left as seen from the front; the material is laid in metres, or once (`fit`). */
  quad(name: Stuff | string, a: P, b: P, c: P, d: P, color: Color, fit = false) {
    const len = (p: P, q: P) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const tile = TILE[name as Stuff] ?? 1;
    // the star pattern repeats after a taller stretch than it does across
    const tall = name === 'lattice' ? tile * Math.sqrt(3) : tile;
    this.picture(name, a, b, c, d, fit ? [0, 0, 1, 1] : [0, 0, len(a, b) / tile, len(a, d) / tall], color);
  }
  /** The same with a stretch of the picture given: left, bottom, right, top. */
  picture(name: string, a: P, b: P, c: P, d: P, [l, lo, r, hi]: [number, number, number, number], color: Color) {
    this.tri(name, [a, b, c], color, [[l, lo], [r, lo], [r, hi]]);
    this.tri(name, [a, c, d], color, [[l, lo], [r, hi], [l, hi]]);
  }
  /** A card of leaves with its own corners of the picture, drawn once and seen from both sides; `ways` as for tri. */
  card(name: string, at: [P, P, P, P], uv: [UV, UV, UV, UV], color: Color, ways: [P, P, P, P]) {
    this.tri(name, [at[0], at[1], at[2]], color, [uv[0], uv[1], uv[2]], [ways[0], ways[1], ways[2]]);
    this.tri(name, [at[0], at[2], at[3]], color, [uv[0], uv[2], uv[3]], [ways[0], ways[2], ways[3]]);
  }
  both(name: Stuff | string, a: P, b: P, c: P, d: P, color: Color) {
    this.quad(name, a, b, c, d, color);
    this.quad(name, b, a, d, c, color);
  }
  /** Sides and top, standing at height y. */
  box(name: Stuff | string, x: number, y: number, z: number, w: number, h: number, d: number, color: Color) {
    const [l, r, t, n, f] = [x - w / 2, x + w / 2, y + h, z - d / 2, z + d / 2];
    this.quad(name, [l, y, f], [r, y, f], [r, t, f], [l, t, f], color);
    this.quad(name, [r, y, n], [l, y, n], [l, t, n], [r, t, n], color);
    this.quad(name, [l, y, n], [l, y, f], [l, t, f], [l, t, n], color);
    this.quad(name, [r, y, f], [r, y, n], [r, t, n], [r, t, f], color);
    this.quad(name, [l, t, f], [r, t, f], [r, t, n], [l, t, n], color);
  }
  /** An upright round thing, open below: a drum, a pot, a wheel's post. */
  round(name: Stuff | string, x: number, y: number, z: number, r: number, h: number, color: Color, top = r, sides = 8) {
    const at = (k: number, rr: number, yy: number): P => [x + Math.cos((k / sides) * Math.PI * 2) * rr, yy, z - Math.sin((k / sides) * Math.PI * 2) * rr];
    const way = (k: number): P => [Math.cos((k / sides) * Math.PI * 2), 0, -Math.sin((k / sides) * Math.PI * 2)];
    for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [at(k, r, y), at(k + 1, r, y), at(k + 1, top, y + h), at(k, top, y + h)];
      const [p, q] = [way(k), way(k + 1)];
      this.tri(name, [a, b, c], color, [[k / sides, 0], [(k + 1) / sides, 0], [(k + 1) / sides, h]], [p, q, q]);
      this.tri(name, [a, c, d], color, [[k / sides, 0], [(k + 1) / sides, h], [k / sides, h]], [p, q, p]);
      this.tri(name, [[x, y + h, z], d, c], color);
    }
  }
  /** One geometry for each square of the model that has any of it. */
  done(name: string) {
    const { pos, way, tone, uv, count } = this.part(name);
    const cells: number[][] = Array.from({ length: CELLS * CELLS }, () => []);
    const cell = (v: number, lo: number, hi: number) => Math.min(CELLS - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * CELLS)));
    // little is saved by cutting up what is little
    const whole = count < 1500;
    for (let i = 0; i < count; i += 3) cells[whole ? 0 : cell(pos[i * 3]!, SLAB.x0, SLAB.x1) + CELLS * cell(pos[i * 3 + 2]!, SLAB.z0, SLAB.z1)]!.push(i, i + 1, i + 2);
    return cells.filter((list) => list.length).map((list) => {
      const take = <T extends Float32Array | Int8Array | Uint8Array>(out: T, from: T, size: number) => {
        list.forEach((i, k) => {
          for (let j = 0; j < size; j++) out[k * size + j] = from[i * size + j]!;
        });
        return out;
      };
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(take(new Float32Array(list.length * 3), pos, 3), 3));
      g.setAttribute('normal', new BufferAttribute(take(new Int8Array(list.length * 4), way, 4), 4, true));
      g.setAttribute('tone', new BufferAttribute(take(new Uint8Array(list.length * 4), tone, 4), 4, true));
      g.setAttribute('uv', new BufferAttribute(take(new Float32Array(list.length * 2), uv, 2), 2));
      return g;
    });
  }
}
