/*
 * The hour over the model. Ujung Gading lies on the equator, so the sun's path
 * is simple: it climbs straight up from the east (behind the mosque) and goes
 * down in the west (towards us), leaning south in December, north in June.
 */
export interface Sky {
  /** where the light comes from, as the model's x, y, z */
  sun: [number, number, number];
  /** 0 by day, 1 at night */
  dark: number;
  /** strongest as the sun touches the horizon */
  glow: number;
  top: string;
  low: string;
  ink: 'light' | 'dark';
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;

/** `minutes` after midnight at the mosque; `noon` and `lean` (the sun's declination, radians) come from the day. */
export function skyAt(minutes: number, noon: number, lean: number): Sky {
  const turn = ((minutes - noon) / 1440) * Math.PI * 2;
  const up = Math.cos(turn) * Math.cos(lean);
  const day = smooth(0.02, 0.3, up);
  const night = 1 - smooth(-0.26, 0, up);
  const of = (d: string, g: string, n: string) => (day > 0 ? mix(g, d, day) : mix(g, n, night));
  return {
    sun: [-Math.sin(lean), up, Math.sin(turn) * Math.cos(lean)],
    dark: 1 - smooth(-0.12, 0.22, up),
    glow: (1 - day) * (1 - night),
    top: of('#8fc0e2', '#3a3f78', '#0a1838'),
    low: of('#dcebf3', '#b35c48', '#1b3566'),
    ink: day > 0.55 ? 'dark' : 'light',
  };
}

/** The sun's lean on a date (radians), good to about half a degree. */
export const leanOn = (date: Date) => {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  return -0.4091 * Math.cos(((2 * Math.PI) / 365) * ((date.getTime() - start) / 86400_000 + 10));
};
