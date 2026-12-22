import { EDGES, MOSQUE_AT, PALMS_AT, POINT, ROOFS, TRACED, TREES_AT, WAYS, type Side, type Traced } from './plan';

/*
 * The plan in metres, with the mosque at the middle: x runs south, z west
 * (the side we look from). It stays a drawing: numbers only, never a
 * family's name.
 */
export type Wall = 'plaster' | 'plank';
/** What a home looks like; where it stands is in plan.ts. */
export interface Look {
  wall: string;
  made: Wall;
  /** a cement base under the planks */
  base?: string;
  roof: string;
  /** rust or new sheets scattered over the roof */
  patch?: string;
  gableWall?: string;
  twin?: boolean;
  hip?: boolean;
  porch?: string;
  posts?: string;
  door: string;
  /** the kind of its windows; one of its own choosing when left out */
  windows?: 'dark' | 'white' | 'curtain' | 'slats' | 'narrow';
  dish?: boolean;
  shop?: boolean;
  washing?: boolean;
  scooter?: string;
  flowers?: boolean;
  fence?: boolean;
}
export interface Box {
  x: number;
  z: number;
  /** along its front, and away from it */
  w: number;
  d: number;
  /** which way the front looks, against the clock from west */
  turn: number;
}
export interface Building extends Box, Look {
  id: string;
  /** its number on the mosque's plan */
  n?: number;
  /** always the same "random" number for this one */
  seed: number;
  /** the ridge runs towards the front, so the gable looks at it */
  gable: boolean;
  is?: 'post' | 'cafe';
}
export type At = { x: number; z: number };

/** The same "random" number for the same thing every time. */
export const dice = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const place = ([px, py]: [number, number]): At => ({ x: (py - MOSQUE_AT.at[1]) * POINT, z: (MOSQUE_AT.at[0] - px) * POINT });
const FACING: Record<Side, number> = { w: 0, s: Math.PI / 2, e: Math.PI, n: -Math.PI / 2 };

const WALLS = ['#dfe9da', '#e8dcc0', '#b7cfd6', '#d9c3a5', '#efeee8', '#a9b98a', '#c8a98c', '#e5c98a', '#9fbfb2', '#b59c86', '#d7b2a6', '#cfd2cf'];
const DOORS = ['#4c2826', '#5c3527', '#2f5f78', '#1f6b62', '#33261f'];
const PORCHES = ['#8f989b', '#84564a', '#94503f', '#aab3b7'];
const pick = <T,>(from: T[], at: number) => from[Math.floor(at * from.length)]!;

/** Homes nobody photographed get walls of the kind seen along the lane. */
function build(b: Traced, i: number): Building {
  const seed = i + 1;
  const r = (k: number) => dice(seed * 7.3 + k);
  const sideways = b.to === 'w' || b.to === 'e';
  const [w, d] = sideways ? [b.size[1], b.size[0]] : b.size;
  const made: Wall = r(1) > 0.6 ? 'plank' : 'plaster';
  return {
    id: b.id, n: b.n, is: b.is, seed,
    ...place(b.at), w: w * POINT, d: d * POINT,
    turn: FACING[b.to] + ((b.tilt ?? 0) * Math.PI) / 180,
    gable: sideways !== !!b.across,
    roof: ROOFS[b.roof], made, wall: pick(WALLS, r(2)), door: pick(DOORS, r(3)),
    base: made === 'plank' && r(4) > 0.5 ? '#c9c7c0' : undefined,
    porch: r(5) > 0.45 ? pick(PORCHES, r(6)) : undefined,
    dish: r(7) > 0.82, flowers: r(8) > 0.84,
    ...b.look,
  };
}
export const BUILDINGS: Building[] = TRACED.map(build);
const INDEX = new Map(BUILDINGS.map((b, i) => [b.id, i]));
export const indexOf = (id: string | null) => (id === null ? -1 : (INDEX.get(id) ?? -1));
export const building = (id: string | null) => BUILDINGS[indexOf(id)];
/** What a family can live in: everything but the post office and the café. */
export const isHome = (b: Building) => !b.is;
/** The homes on the mosque's own plan, until the portal says otherwise. */
export const PLANNED = BUILDINGS.filter((b) => b.n !== undefined).map((b) => ({ id: b.id, n: b.n! })).sort((a, b) => a.n - b.n);
export const POST = building('post')!;

/** Drawn a tenth larger than life. Its yard reaches YARD metres towards the lane. */
export const MOSQUE: Box = { ...place(MOSQUE_AT.at), w: 15.4, d: 12.1, turn: (MOSQUE_AT.tilt * Math.PI) / 180 };
/** The mosque is no home, but it can be chosen too, and has a plate of its own after every building's. */
export const MOSQUE_ID = 'mosque';
export const pinOf = (id: string) => (id === MOSQUE_ID ? BUILDINGS.length : indexOf(id));
export const YARD = 5.5;

const [nw, se] = [place([EDGES.w, EDGES.n]), place([EDGES.e, EDGES.s])];
/** The edges of the model. */
export const SLAB = { x0: nw.x, x1: se.x, z0: se.z, z1: nw.z, thick: 5 };

/** A point given in a building's own directions: `side` along its front, `out` from its middle. */
export const from = (b: Box, side: number, out: number): At => ({
  x: b.x + side * Math.cos(b.turn) + out * Math.sin(b.turn),
  z: b.z - side * Math.sin(b.turn) + out * Math.cos(b.turn),
});
/** Whether a point stands inside a building, or within `room` of it. */
export const inside = (p: At, b: Box, room = 0) => {
  const [dx, dz] = [p.x - b.x, p.z - b.z];
  // most are nowhere near
  if (Math.abs(dx) + Math.abs(dz) > b.w + b.d + room * 2) return false;
  const [side, out] = [dx * Math.cos(b.turn) - dz * Math.sin(b.turn), dx * Math.sin(b.turn) + dz * Math.cos(b.turn)];
  return Math.abs(side) < b.w / 2 + room && Math.abs(out) < b.d / 2 + room;
};

// ── streets and lanes ──
export const ROADS = WAYS.map((w) => ({ half: w.half, made: w.made, line: w.line.map(place) }));
const far = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z);
/** The nearest point to `p` on the stretch from a to b. */
const onto = (p: At, a: At, b: At): At => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return { x: a.x + dx * t, z: a.z + dz * t };
};
/** How far `p` is from the edge of the nearest road; less than nothing is on it. */
export const offRoad = (p: At) => Math.min(...ROADS.flatMap((r) => r.line.slice(1).map((b, i) => far(p, onto(p, r.line[i]!, b)) - r.half)));

const solid: Box[] = [MOSQUE, ...BUILDINGS];
export const TREES = TREES_AT.map(place).filter((p) => offRoad(p) > 0.6 && !solid.some((b) => inside(p, b, 0.8)));
export const PALMS = PALMS_AT.map(place).filter((p) => offRoad(p) > 0.4 && !solid.some((b) => inside(p, b, 0.5)));

// ── the way on foot ──
const same = (a: At, b: At) => far(a, b) < 0.01;
/** How many metres between a and b lie under the roofs of others. */
const under = (a: At, b: At, own?: Box) => {
  const steps = Math.ceil(far(a, b) * 2);
  let hit = 0;
  for (let i = 0; i <= steps; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / (steps || 1), z: a.z + ((b.z - a.z) * i) / (steps || 1) };
    if (solid.some((s) => s !== own && inside(p, s))) hit += 0.5;
  }
  return hit;
};
/** Where a front yard meets a road: near, and not through a neighbour. */
const joins = (p: At, own?: Box) => {
  const near = ROADS.flatMap((r, road) => r.line.slice(1).map((b, i) => {
    const at = onto(p, r.line[i]!, b);
    return { road, i, at, cost: far(p, at) };
  })).sort((a, b) => a.cost - b.cost);
  let best = { ...near[0]!, cost: Infinity };
  for (const j of near) {
    if (j.cost >= best.cost) break;
    const cost = j.cost + under(p, j.at, own) * 12;
    if (cost < best.cost) best = { ...j, cost };
  }
  return best;
};

/** The shortest way along the roads between two doors. */
function way(a: At, b: At, ownA?: Box, ownB?: Box): At[] {
  const [start, end] = [joins(a, ownA), joins(b, ownB)];
  const nodes: At[] = [];
  const links: [number, number][][] = [];
  const node = (p: At) => {
    let i = nodes.findIndex((q) => same(p, q));
    if (i < 0) {
      i = nodes.push(p) - 1;
      links.push([]);
    }
    return i;
  };
  ROADS.forEach((r, road) => r.line.slice(1).forEach((to, i) => {
    const stops = [r.line[i]!, to, ...[start, end].filter((j) => j.road === road && j.i === i).map((j) => j.at)].sort((p, q) => far(p, r.line[i]!) - far(q, r.line[i]!));
    stops.slice(1).forEach((q, k) => {
      const [m, n] = [node(stops[k]!), node(q)];
      if (m === n) return;
      links[m]!.push([n, far(nodes[m]!, nodes[n]!)]);
      links[n]!.push([m, far(nodes[m]!, nodes[n]!)]);
    });
  }));
  const [s, e] = [node(start.at), node(end.at)];
  const cost = nodes.map((_, i) => (i === s ? 0 : Infinity));
  const back = nodes.map(() => -1);
  const open = new Set(nodes.keys());
  while (open.size) {
    const here = [...open].reduce((m, i) => (cost[i]! < cost[m]! ? i : m));
    open.delete(here);
    if (here === e || cost[here] === Infinity) break;
    for (const [to, len] of links[here]!) {
      if (cost[here]! + len < cost[to]!) {
        cost[to] = cost[here]! + len;
        back[to] = here;
      }
    }
  }
  const along: At[] = [];
  for (let i = e; i >= 0; i = back[i]!) along.unshift(nodes[i]!);
  return [a, ...along, b].filter((p, i, all) => !i || !same(p, all[i - 1]!));
}

const GATE = from(MOSQUE, 0, MOSQUE.d / 2);
/** Where the light's path enters a home. */
export const doorOf = (b: Building): At => from(b, 0, b.d / 2);
const ways = new Map<string, At[]>();
/** The way of the light from the mosque's arch to a door. */
export const pathTo = (b: Building): At[] => {
  if (!ways.has(b.id)) ways.set(b.id, way(GATE, doorOf(b), MOSQUE, b));
  return ways.get(b.id)!;
};
/** The way in for someone new: from the post office to the mosque. */
export const wayIn = (): At[] => [...pathTo(POST)].reverse();
export const lengthOf = (path: At[]) => path.slice(1).reduce((sum, b, i) => sum + far(path[i]!, b), 0);
/** Metres on foot, to the nearest five. */
export const walk = (b: Building) => Math.max(5, Math.round(lengthOf(pathTo(b)) / 5) * 5);
/** The point `t` (0 to 1) of the way along a path. */
export const along = (path: At[], t: number): At => {
  let left = Math.max(0, Math.min(1, t)) * lengthOf(path);
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    const len = far(a, b);
    if (left <= len && len) return { x: a.x + ((b.x - a.x) * left) / len, z: a.z + ((b.z - a.z) * left) / len };
    left -= len;
  }
  return path.at(-1)!;
};
