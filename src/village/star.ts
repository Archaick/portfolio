/** The mosque's lattice: twelve-pointed stars on a honeycomb, as lines; also the page's ornament (scripts/ornament.mjs). Repeats every `size` across and size * √3 down. */
export function starLines(size: number): [number, number, number, number][] {
  // dodecagons whose edges touch; from each edge's middle two lines leave at an angle and stop at the second one they meet
  const lines: [number, number, number, number][] = [];
  const R = size / 2; // centre to edge
  const s = R * Math.tan(Math.PI / 12); // half an edge
  const lean = (63 * Math.PI) / 180;
  const centres = [[0, 0], [size, 0], [size / 2, (size * Math.sqrt(3)) / 2], [0, size * Math.sqrt(3)], [size, size * Math.sqrt(3)]] as const;
  const reach = 2;
  for (const [cx, cy] of centres) {
    for (let e = 0; e < 12; e++) {
      const a = (e * Math.PI) / 6;
      for (const side of [-1, 1]) {
        // stop where it crosses its mirror image about the line halfway to the neighbour `reach` edges on
        const half = (reach * Math.PI) / 12;
        const t = (R * Math.tan(half)) / (Math.cos(lean) + Math.sin(lean) * Math.tan(half));
        const [u, v] = [side * t * Math.cos(lean), R - t * Math.sin(lean)];
        lines.push([cx + R * Math.cos(a), cy + R * Math.sin(a), cx + v * Math.cos(a) - u * Math.sin(a), cy + v * Math.sin(a) + u * Math.cos(a)]);
        // and the small triangles left between three stars
        const back = s / (Math.cos(lean) + Math.sin(lean) / Math.tan(Math.PI / 6));
        const [p, q] = [side * back * Math.cos(lean), R + back * Math.sin(lean)];
        lines.push([cx + R * Math.cos(a), cy + R * Math.sin(a), cx + q * Math.cos(a) - p * Math.sin(a), cy + q * Math.sin(a) + p * Math.cos(a)]);
      }
    }
  }
  return lines;
}
