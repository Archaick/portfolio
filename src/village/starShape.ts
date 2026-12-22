/* The metal star's shape and colours, for the page and for anything drawn on a canvas. */
/** Light, middle and shade of each metal, then its rim. */
export const METAL = {
  1: ['#dfe5eb', '#a3adb9', '#75808e', '#48525f'],
  2: ['#fff0b0', '#f7be3c', '#c47f12', '#8a5206'],
  3: ['#ffffff', '#e9eef2', '#bcc9d3', '#e0a32c'],
} as const;
export const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => {
  const [x, y] = [parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16)];
  return Math.round(x + (y - x) * k).toString(16).padStart(2, '0');
}).join('')}`;
const point = (i: number): [number, number] => {
  const r = i % 2 ? 25 : 44;
  return [r * Math.sin((i * Math.PI) / 5), -r * Math.cos((i * Math.PI) / 5)];
};
export const POINTS = Array.from({ length: 10 }, (_, i) => point(i));
export const at = (pts: readonly (readonly number[])[]) => pts.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ');
/** Ten faces folded along the points, each as bright as it is turned to a light at the upper left. */
export const FACES = POINTS.map((a, i) => {
  const b = POINTS[(i + 1) % 10]!;
  const tip = ((i % 2 ? i + 1 : i) * Math.PI) / 5;
  const side = tip + (i % 2 ? -Math.PI / 2 : Math.PI / 2);
  return { pts: at([[0, 0], a, b]), lit: (Math.sin(side) * -0.5 + Math.cos(side) * 0.87 + 1) / 2 };
});
