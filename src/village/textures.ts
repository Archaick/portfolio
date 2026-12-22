import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, Texture } from 'three';
import { BUILDINGS, MOSQUE, ROADS, SLAB, YARD, type Box } from './layout';
import { starLines } from './star';

const PHOTOS = import.meta.glob<string>('../assets/street/*.webp', { eager: true, import: 'default' });

/*
 * The model's materials, painted here by code, so the village shows at once.
 * Each is near white: the part's own colour is multiplied over it. Some of
 * them then take their surface from photos of the village itself (public/map/real:
 * a zinc roof, a plank wall, a cement wall, a yard's earth, the leaves of the
 * mango tree over the lane; plain surfaces only), once those arrive.
 */
const REAL: Partial<Record<Stuff, string>> = { tin: 'tin', plank: 'plank', plaster: 'plaster', ground: 'dirt', leaves: 'mango' };
export type Stuff = 'plain' | 'tin' | 'plank' | 'plaster' | 'paving' | 'ground' | 'marble' | 'lattice' | 'road' | 'opening' | 'net' | Leafy;
/** Cut-out cards of leaves: see-through where nothing is painted. */
export type Leafy = 'leaves' | 'frond' | 'banana' | 'grass';
export const LEAFY: Leafy[] = ['leaves', 'frond', 'banana', 'grass'];
/** Metres covered by one tile of each. */
export const TILE: Record<Stuff, number> = { plain: 1, tin: 4, plank: 3, plaster: 3, paving: 1.5, ground: 1, marble: 5, lattice: 1, road: 9, opening: 1, net: 1, leaves: 1, frond: 1, banana: 1, grass: 1 };

/** Windows and doors, all on one picture: left, bottom, right, top of each. */
const cell = (x: number, y: number, h: number): [number, number, number, number] => [x / 4 + 0.004, 1 - (y + h) / 4 + 0.004, (x + 1) / 4 - 0.004, 1 - y / 4 - 0.004];
export const WINDOWS = { dark: cell(0, 0, 1), white: cell(1, 0, 1), shut: cell(2, 0, 1), curtain: cell(3, 0, 1), slats: cell(0, 1, 1), narrow: cell(1, 1, 1), shop: cell(2, 1, 1), glass: cell(3, 1, 1) } as const;
export const DOORWAYS = { panels: cell(0, 2, 2), planks: cell(1, 2, 2), open: cell(2, 2, 2), pair: cell(3, 2, 2) } as const;

type Draw = (c: CanvasRenderingContext2D, size: number, rand: () => number) => void;

/** A random that always gives the same numbers, so every visit sees the same village. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const grey = (v: number, a = 1) => `rgb(${v} ${v} ${v} / ${a})`;

const DRAW: Partial<Record<Stuff, Draw>> = {
  tin(c, n, rand) {
    for (let x = 0; x < n; x++) {
      c.fillStyle = grey(205 + 42 * Math.sin((x / n) * Math.PI * 2 * 12));
      c.fillRect(x, 0, 1, n);
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgb(${rand() > 0.4 ? '120 62 40' : '255 250 240'} / ${0.05 + rand() * 0.16})`;
      c.fillRect(Math.floor(rand() * 12) * (n / 12), rand() * n, (n / 12) * (1 + Math.floor(rand() * 2)), n * (0.1 + rand() * 0.5));
    }
    // where one row of sheets overlaps the next
    c.fillStyle = 'rgb(40 25 20 / 0.45)';
    c.fillRect(0, n * 0.5, n, 3);
  },
  plank(c, n, rand) {
    for (let i = 0; i < 10; i++) {
      c.fillStyle = grey(188 + rand() * 60);
      c.fillRect(0, (i * n) / 10, n, n / 10);
      for (let k = 0; k < 9; k++) {
        c.fillStyle = `rgb(70 50 35 / ${rand() * 0.14})`;
        c.fillRect(rand() * n, ((i + rand()) * n) / 10, n * (0.2 + rand() * 0.5), 1.5);
      }
      c.fillStyle = 'rgb(30 22 16 / 0.55)';
      c.fillRect(0, (i * n) / 10, n, 3);
    }
  },
  plaster(c, n, rand) {
    c.fillStyle = grey(240);
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgb(${rand() > 0.5 ? '255 255 255' : '90 85 75'} / ${rand() * 0.07})`;
      c.beginPath();
      c.ellipse(rand() * n, rand() * n, 6 + rand() * 46, 4 + rand() * 24, rand() * 3, 0, 7);
      c.fill();
    }
  },
  paving(c, n) {
    c.fillStyle = grey(120);
    c.fillRect(0, 0, n, n);
    // hexagons, four across and four rows down, a touch taller than true so that the rows repeat
    const [wide, row] = [n / 4, n / 4];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      c.fillStyle = grey(185 + ((x % 4) * 37 + (y % 4) * 53) % 64);
      c.beginPath();
      for (let k = 0; k < 6; k++) c.lineTo((x + (y % 2 ? 0 : 0.5)) * wide + wide * 0.54 * Math.sin((k * Math.PI) / 3), y * row + row * 0.62 * Math.cos((k * Math.PI) / 3));
      c.fill();
    }
  },
  // the grain of the earth; where grass grows is in paintLand
  ground(c, n, rand) {
    c.fillStyle = grey(225);
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = grey(rand() > 0.5 ? 255 : 120, 0.1 + rand() * 0.3);
      c.beginPath();
      c.ellipse(rand() * n, rand() * n, 1 + rand() * 4, 1 + rand() * 3, rand() * 3, 0, 7);
      c.fill();
    }
  },
  // asphalt or concrete, worn: grit, patches and the dark of wet edges
  road(c, n, rand) {
    c.fillStyle = grey(222);
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 40; i++) {
      const [x, y, r] = [rand() * n, rand() * n, 20 + rand() * 90];
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        const v = rand() > 0.5 ? 150 : 255;
        g.addColorStop(0, grey(v, 0.18));
        g.addColorStop(1, grey(v, 0));
        c.fillStyle = g;
        c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = grey(rand() > 0.5 ? 255 : 110, 0.12 + rand() * 0.25);
      c.fillRect(rand() * n, rand() * n, 1 + rand() * 2, 1 + rand() * 2);
    }
  },
  marble(c, n, rand) {
    c.fillStyle = '#17130f';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 15; i++) {
      let [x, y] = [rand() * n, -10];
      c.strokeStyle = `rgb(${rand() > 0.35 ? '214 163 96' : '240 226 205'} / ${0.35 + rand() * 0.5})`;
      c.lineWidth = 0.8 + rand() * 2.6;
      c.beginPath();
      c.moveTo(x, y);
      while (y < n) {
        x += (rand() - 0.42) * 46;
        y += 10 + rand() * 34;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  },
  // a clump of small leaves, round, darker at its heart
  leaves(c, n, rand) {
    for (let i = 0; i < 520; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * n * 0.44;
      const [x, y] = [n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r * 0.92];
      const light = 1 - r / (n * 0.44);
      const sun = (n / 2 - y) / n;
      c.fillStyle = `rgb(${46 + rand() * 30 + sun * 40} ${78 + rand() * 40 + sun * 50 - light * 10} ${30 + rand() * 20} / 1)`;
      c.save();
      c.translate(x, y);
      c.rotate(rand() * Math.PI * 2);
      c.beginPath();
      c.ellipse(0, 0, n * (0.03 + rand() * 0.025), n * (0.012 + rand() * 0.01), 0, 0, 7);
      c.fill();
      c.restore();
    }
  },
  // half a coconut frond: the rib along the bottom, thin leaflets sweeping up and out, with air between them
  frond(c, n, rand) {
    c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      const x = n * (0.01 + t * 0.9);
      const len = n * (0.5 + 0.46 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI)) * (0.82 + rand() * 0.18);
      const light = rand();
      const color = `rgb(${92 + light * 70} ${112 + light * 62} ${62 + light * 30})`;
      const lean = n * (0.1 + rand() * 0.07);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x - n * 0.006, n - 4);
      c.quadraticCurveTo(x + lean * 0.35, n - len * 0.6, x + lean, n - len);
      c.quadraticCurveTo(x + lean * 0.35 + n * 0.012, n - len * 0.55, x + n * 0.007, n - 4);
      c.fill();
    }
    c.fillStyle = '#a9a266';
    c.fillRect(0, n - 7, n, 7);
  },
  // a banana leaf: long, its rib down the middle, torn into strips by the wind
  banana(c, n, rand) {
    c.fillStyle = '#5f9a3a';
    c.beginPath();
    c.moveTo(0, n / 2);
    c.quadraticCurveTo(n * 0.5, -n * 0.06, n, n / 2);
    c.quadraticCurveTo(n * 0.5, n * 1.06, 0, n / 2);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) {
      const x = n * (0.15 + rand() * 0.75);
      c.lineWidth = 2 + rand() * 3;
      c.beginPath();
      c.moveTo(x, rand() > 0.5 ? 0 : n);
      c.lineTo(x + n * 0.05, n / 2 + (rand() > 0.5 ? -1 : 1) * n * 0.08);
      c.stroke();
    }
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = `rgb(${40 + rand() * 30} ${80 + rand() * 40} 30 / 0.35)`;
      c.lineWidth = 1.5;
      const x = rand() * n;
      c.beginPath();
      c.moveTo(x, n / 2);
      c.lineTo(x + n * 0.06, rand() > 0.5 ? 0 : n);
      c.stroke();
    }
    c.fillStyle = 'rgb(200 210 140 / 0.8)';
    c.fillRect(0, n / 2 - 3, n, 6);
    c.globalCompositeOperation = 'source-over';
  },
  // a tuft of grass
  grass(c, n, rand) {
    for (let i = 0; i < 90; i++) {
      const x = n * (0.3 + rand() * 0.4);
      c.strokeStyle = `rgb(${80 + rand() * 50} ${110 + rand() * 50} ${40 + rand() * 25})`;
      c.lineWidth = 2 + rand() * 3;
      c.beginPath();
      c.moveTo(x, n);
      c.quadraticCurveTo(x + (rand() - 0.5) * n * 0.2, n * 0.5, x + (rand() - 0.5) * n * 0.7, n * (0.05 + rand() * 0.4));
      c.stroke();
    }
  },
  opening: paintOpenings,
  // the mesh of a big dish: ribs and rings, light grey
  net(c, n) {
    c.clearRect(0, 0, n, n);
    c.fillStyle = 'rgb(205 208 208 / 0.42)';
    c.fillRect(0, 0, n, n);
    c.strokeStyle = 'rgb(120 118 116 / 0.95)';
    c.lineWidth = n * 0.05;
    c.strokeRect(0, 0, n, n);
    c.lineWidth = n * 0.018;
    for (const y of [0.34, 0.67]) {
      c.beginPath();
      c.moveTo(0, n * y);
      c.lineTo(n, n * y);
      c.stroke();
    }
  },
  lattice(c, n) {
    c.fillStyle = '#8793a2';
    c.fillRect(0, 0, n, n);
    c.strokeStyle = '#fff';
    c.lineWidth = n / 20;
    c.save();
    c.scale(1, 1 / Math.sqrt(3));
    c.beginPath();
    for (const [a, b, d, e] of starLines(n)) {
      c.moveTo(a, b);
      c.lineTo(d, e);
    }
    c.stroke();
    c.restore();
  },
};

/**
 * The windows and doors of the lane: louvres above, wooden frames, curtains,
 * the glass between. How see-through a dot is says how much of it is glass:
 * there the sky shines back by day and the lamp comes through at night.
 */
function paintOpenings(c: CanvasRenderingContext2D, n: number, rand: () => number) {
  const q = n / 4;
  const glass: [number, number, number, number][] = [];
  const louvre = (x: number, y: number, w: number, h: number, wood: string) => {
    c.fillStyle = '#1b1a19';
    c.fillRect(x, y, w, h);
    const rows = 4;
    for (let i = 0; i < rows; i++) {
      c.fillStyle = wood;
      c.fillRect(x, y + (i * h) / rows, w, (h / rows) * 0.55);
    }
  };
  const pane = (x: number, y: number, w: number, h: number, cloth?: string) => {
    const g = c.createLinearGradient(x, y, x + w * 0.4, y + h);
    g.addColorStop(0, '#5a6672');
    g.addColorStop(0.45, '#2b3138');
    g.addColorStop(1, '#15181c');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    glass.push([x, y, w, h]);
    if (!cloth) return;
    // curtains drawn to the sides, in folds
    for (const side of [0, 1]) for (let i = 0; i < 6; i++) {
      const k = i / 6;
      c.fillStyle = cloth;
      c.globalAlpha = 0.55 + 0.4 * Math.abs(Math.sin(i * 2.1));
      const fold = w * 0.07;
      c.fillRect(side ? x + w - (k * w * 0.36 + fold) : x + k * w * 0.36, y, fold + 1, h);
      c.globalAlpha = 1;
    }
  };
  const window2 = (cx: number, cy: number, wood: string, dark: string, cloth: string | undefined, bars: 'none' | 'grid' | 'slats') => {
    const [x, y, m] = [cx * q, cy * q, q * 0.05];
    c.fillStyle = wood;
    c.fillRect(x, y, q, q);
    louvre(x + m, y + m, q - 2 * m, q * 0.17, wood);
    const [top, w] = [y + q * 0.27, (q - 3 * m) / 2];
    for (const i of [0, 1]) {
      const px = x + m + i * (w + m);
      pane(px, top, w, y + q - m - top, bars === 'slats' ? undefined : cloth);
      c.fillStyle = wood;
      if (bars === 'grid') {
        for (const k of [1, 2]) c.fillRect(px, top + (k * (y + q - m - top)) / 3 - 2, w, 4);
        c.fillRect(px + w / 2 - 2, top, 4, y + q - m - top);
      }
      if (bars === 'slats') for (let k = 1; k < 8; k++) {
        c.fillStyle = 'rgb(190 205 212 / 0.55)';
        c.fillRect(px, top + (k * (y + q - m - top)) / 8, w, 3);
      }
    }
    // the frame's own shadow on the glass
    c.fillStyle = dark;
    c.fillRect(x + m, top, q - 2 * m, 4);
  };
  window2(0, 0, '#4a3329', 'rgb(0 0 0 / 0.5)', '#a5402f', 'none');
  window2(1, 0, '#e4e2dc', 'rgb(0 0 0 / 0.35)', '#c9b98f', 'grid');
  window2(3, 0, '#6d5641', 'rgb(0 0 0 / 0.5)', '#b98f3c', 'none');
  window2(0, 1, '#8d8371', 'rgb(0 0 0 / 0.5)', undefined, 'slats');
  // wooden shutters, closed
  {
    const [x, y, m] = [2 * q, 0, q * 0.05];
    c.fillStyle = '#6b5a49';
    c.fillRect(x, y, q, q);
    louvre(x + m, y + m, q - 2 * m, q * 0.17, '#6b5a49');
    for (const i of [0, 1]) for (let k = 0; k < 4; k++) {
      const v = 150 + rand() * 40;
      c.fillStyle = `rgb(${v} ${v * 0.93} ${v * 0.82})`;
      c.fillRect(x + m + i * ((q - 2 * m) / 2) + (k * (q - 2 * m)) / 8 + 1, y + q * 0.27, (q - 2 * m) / 8 - 2, q * 0.68);
    }
    c.fillStyle = '#1b1613';
    c.fillRect(x + q / 2 - 2, y + q * 0.27, 4, q * 0.68);
    c.fillStyle = 'rgb(70 55 44 / 0.8)';
    for (const k of [0.36, 0.84]) c.fillRect(x + m, y + q * k, q - 2 * m, q * 0.035);
  }
  // one tall pane, as in the newest house
  c.fillStyle = '#3a2a22';
  c.fillRect(q, q, q, q);
  pane(q * 1.08, q * 1.05, q * 0.84, q * 0.9);
  // a shop's open front: shelves of packets, deep in shade above
  {
    const [x, y] = [2 * q, q];
    c.fillStyle = '#1c1815';
    c.fillRect(x, y, q, q);
    const packets = ['#b8433a', '#d2a637', '#3c6a9c', '#d9d5c8', '#4c8a55', '#b7642f', '#8b4a7a'];
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 17; i++) {
        if (rand() < 0.12) continue;
        c.fillStyle = packets[Math.floor(rand() * 7)]!;
        c.globalAlpha = 0.4 + row * 0.13;
        const h = q * (0.07 + rand() * 0.06);
        c.fillRect(x + (i + 0.4) * (q / 18), y + (row + 1) * (q / 5.3) - h, q / 21, h);
      }
      c.globalAlpha = 1;
      c.fillStyle = '#5d4a38';
      c.fillRect(x, y + (row + 1) * (q / 5.3), q, 4);
    }
    glass.push([x, y, q, q]);
  }
  // the mosque's glass: blue head, white frames
  {
    const [x, y] = [3 * q, q];
    c.fillStyle = '#e9ebec';
    c.fillRect(x, y, q, q);
    for (const i of [0, 1]) pane(x + q * (0.03 + i * 0.485), y + q * 0.03, q * 0.455, q * 0.94);
  }
  // doors: near white, so each takes its own home's paint
  const wood = (x: number, y: number, w: number, h: number) => {
    for (let i = 0; i < 60; i++) {
      c.fillStyle = grey(rand() > 0.5 ? 255 : 120, 0.1 + rand() * 0.1);
      c.fillRect(x + rand() * w, y + rand() * h * 0.7, 1.5, h * (0.1 + rand() * 0.3));
    }
  };
  for (const [i, kind] of (['panels', 'planks', 'open', 'pair'] as const).entries()) {
    const [x, y, w, h, m] = [i * q, 2 * q, q, 2 * q, q * 0.07];
    c.fillStyle = grey(150);
    c.fillRect(x, y, w, h);
    louvre(x + m, y + m, w - 2 * m, h * 0.09, grey(175));
    const [dx, dy, dw, dh] = [x + m, y + h * 0.15, w - 2 * m, h * 0.85];
    if (kind === 'open') {
      const g = c.createLinearGradient(0, dy, 0, dy + dh);
      g.addColorStop(0, '#0d0b0a');
      g.addColorStop(1, '#2b2420');
      c.fillStyle = g;
      c.fillRect(dx, dy, dw, dh);
      glass.push([dx, dy, dw, dh]);
      c.fillStyle = grey(200);
      c.fillRect(dx, dy, dw * 0.13, dh);
      continue;
    }
    c.fillStyle = grey(222);
    c.fillRect(dx, dy, dw, dh);
    wood(dx, dy, dw, dh);
    if (kind === 'planks') for (let k = 1; k < 5; k++) {
      c.fillStyle = grey(70, 0.8);
      c.fillRect(dx + (k * dw) / 5, dy, 2.5, dh);
    }
    const leaf = (lx: number, lw: number) => {
      for (const [a, b] of [[0.05, 0.3], [0.36, 0.6], [0.66, 0.95]] as const) {
        c.strokeStyle = grey(110);
        c.lineWidth = 4;
        c.strokeRect(lx + lw * 0.14, dy + dh * a, lw * 0.72, dh * (b - a));
        c.strokeStyle = grey(250, 0.7);
        c.lineWidth = 1.5;
        c.strokeRect(lx + lw * 0.14 + 4, dy + dh * a + 4, lw * 0.72, dh * (b - a));
      }
    };
    if (kind === 'panels') leaf(dx, dw);
    if (kind === 'pair') for (const k of [0, 1]) leaf(dx + (k * dw) / 2, dw / 2);
    c.fillStyle = grey(50);
    c.fillRect(dx + dw * (kind === 'pair' ? 0.47 : 0.88), dy + dh * 0.5, 6, 16);
  }
  const image = c.getImageData(0, 0, n, n);
  for (const [x, y, w, h] of glass) for (let j = Math.ceil(y); j < y + h; j++) for (let i = Math.ceil(x); i < x + w; i++) image.data[(j * n + i) * 4 + 3] = 128;
  c.putImageData(image, 0, 0);
}

/** Where grass has taken (red), where feet and wheels keep the earth bare and pale (green), and where rubble lies (blue): the whole model once, from above. */
export function paintLand() {
  const n = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const c = canvas.getContext('2d')!;
  const rand = seeded(4211);
  const [sx, sz] = [n / (SLAB.x1 - SLAB.x0), n / (SLAB.z1 - SLAB.z0)];
  c.fillStyle = 'rgb(150 60 40)';
  c.fillRect(0, 0, n, n);
  const spot = (x: number, z: number, r: number, rgb: string, a: number) => {
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, `rgb(${rgb} / ${a})`);
    g.addColorStop(1, `rgb(${rgb} / 0)`);
    c.fillStyle = g;
    c.fillRect(x - r, z - r, r * 2, r * 2);
  };
  for (let i = 0; i < 150; i++) spot(rand() * n, rand() * n, 14 + rand() * 46, rand() > 0.42 ? '235 20 20' : '40 120 70', 0.35 + rand() * 0.4);
  // trodden bare around every home, most in front of its door
  const bare = (b: Box, rgb: string, grow: number, ahead: number) => {
    c.save();
    c.translate((b.x - SLAB.x0) * sx, (b.z - SLAB.z0) * sz);
    c.scale(sx, sz);
    c.rotate(-b.turn);
    for (let k = 6; k > 0; k--) {
      const g = (grow * k) / 6;
      c.fillStyle = `rgb(${rgb} / 0.34)`;
      c.fillRect(-b.w / 2 - g, -b.d / 2 - g * 0.7, b.w + 2 * g, b.d + g * 0.7 + g * ahead);
    }
    c.restore();
  };
  for (const b of BUILDINGS) bare(b, b.seed % 3 ? '30 150 70' : '45 90 170', 1.6 + (b.seed % 4) * 0.4, 1.7);
  bare({ ...MOSQUE, d: MOSQUE.d + YARD }, '20 170 60', 2.6, 1.6);
  c.lineJoin = c.lineCap = 'round';
  for (const road of ROADS) for (let k = 5; k > 0; k--) {
    c.strokeStyle = 'rgb(35 165 130 / 0.3)';
    c.lineWidth = (road.half * 2 + k * 0.7) * sx;
    c.beginPath();
    for (const p of road.line) c.lineTo((p.x - SLAB.x0) * sx, (p.z - SLAB.z0) * sz);
    c.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** Plain chance, 256 by 256, which the shaders blend into every stain and patch: far quicker than reckoning it at each dot. */
export function paintChance() {
  const rand = seeded(90210);
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 256;
  const texture = new DataTexture(data, 256, 256);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function paint(stuff: Stuff, anisotropy: number, redraw: () => void = () => {}): Texture | null {
  const draw = DRAW[stuff];
  if (!draw) return null;
  const size = stuff === 'opening' ? 1024 : stuff === 'grass' ? 256 : stuff === 'net' ? 64 : 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: stuff === 'opening' })!;
  draw(c, size, seeded(stuff.length * 7919));
  const texture: Texture = finish(new CanvasTexture(canvas), anisotropy);
  const real = REAL[stuff];
  if (real && typeof Image === 'function') {
    const photo = new Image();
    photo.onload = () => {
      if (stuff === 'leaves') {
        // as it is: a canvas would lose the colour that runs on past the leaves' edges
        texture.image = photo;
      } else {
        c.drawImage(photo, 0, 0, size, size);
        // a photo's edges do not meet, so each tile is laid as the mirror of its neighbour
        texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
      }
      texture.needsUpdate = true;
      redraw();
    };
    photo.src = PHOTOS[`../assets/street/${real}.webp`]!;
  }
  return texture;
}
function finish(texture: CanvasTexture, anisotropy: number) {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/** The lattice over the entrance, without its letters on this site. */
export function paintSign(anisotropy: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1024, 512];
  const texture = finish(new CanvasTexture(canvas), anisotropy);
  const draw = () => {
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#b4bdc8';
    c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = '#fff';
    c.lineWidth = 7;
    for (let x = 0; x < 1024; x += 128) for (let y = 0; y < 512; y += 128 * Math.sqrt(3)) {
      c.save();
      c.translate(x, y);
      c.beginPath();
      for (const [a, b, d, e] of starLines(128)) {
        c.moveTo(a, b);
        c.lineTo(d, e);
      }
      c.stroke();
      c.restore();
    }
    texture.needsUpdate = true;
  };
  draw();
  return texture;
}

/** The post office's board: only its words, not the company's mark. */
export function paintPost(anisotropy: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [520, 160];
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 520, 160);
  c.fillStyle = '#27346f';
  c.fillRect(0, 0, 520, 14);
  c.fillStyle = '#e2682a';
  c.fillRect(0, 138, 520, 22);
  c.textAlign = 'center';
  c.font = '700 74px "Readex Pro", sans-serif';
  c.fillStyle = '#27346f';
  c.fillText('KANTOR POS', 260, 102);
  return finish(new CanvasTexture(canvas), anisotropy);
}

/** The pillar's panel, left blank on this site. */
export function paintLogo(anisotropy: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [460, 540];
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 460, 540);
  const texture = finish(new CanvasTexture(canvas), anisotropy);
  return texture;
}
