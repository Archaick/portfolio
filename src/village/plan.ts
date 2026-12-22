/*
 * The neighbourhood from above, drawn by hand after the satellite view.
 *
 * Positions are in points of that view: x to the east, y to the south, 0.157 m
 * each (checked against the coordinates). layout.ts turns them into metres.
 * Homes 1 to 16 carry the numbers and looks of the mosque's own plan and
 * photos; which roof is which number follows their order along the lane and
 * the colour of their roofs.
 */
import type { Look } from './layout';

export const POINT = 0.157;
export type Side = 'n' | 'e' | 's' | 'w';
type Roof = keyof typeof ROOFS;

export const ROOFS = {
  brown: '#7b5a50', dark: '#544b48', rust: '#94604e', red: '#a5524a', pink: '#b0706a', orange: '#cf7f5c', slate: '#68706f', grey: '#9fabb3', silver: '#cdd3d6', blue: '#8e9dbb', tan: '#a8957f',
} as const;

export interface Traced {
  id: string;
  /** its middle, and its size east to west and north to south */
  at: [number, number];
  size: [number, number];
  /** the side its front looks to */
  to: Side;
  /** degrees turned against the clock */
  tilt?: number;
  roof: Roof;
  /** its ridge runs north to south (most run east to west) */
  across?: boolean;
  /** a number on the mosque's plan */
  n?: number;
  look?: Partial<Look>;
  is?: 'post' | 'cafe';
}

const t = (id: string, x: number, y: number, ew: number, ns: number, to: Side, roof: Roof, tilt = 0, more: Partial<Traced> = {}): Traced => ({ id, at: [x, y], size: [ew, ns], to, roof, tilt, ...more });
const across = { across: true };
const patched = (patch: Roof, more: Partial<Look> = {}) => ({ look: { patch: ROOFS[patch], ...more } });
/** The terrace of six behind black fences, on the right as you enter the lane. */
const terrace = [718, 754, 790, 826, 862, 898].map((x, i) =>
  t(`terrace-${i + 1}`, x, 932 - (x - 718) * 0.09, 36, 60, 'n', 'red', 5, { look: { wall: '#e6d08a', made: 'plaster', porch: '#8f989b', posts: '#e8eaea', door: '#4c2826', fence: true } }));

export const TRACED: Traced[] = [
  // ── along the mosque's lane, as numbered on its plan ──
  t('h1', 1111, 773, 40, 60, 'e', 'brown', 0, { n: 1, across: true, look: { windows: 'white', wall: '#b5dc7c', made: 'plaster', roof: '#8d4f3f', porch: '#5d4038', door: '#e9eef0', washing: true } }),
  t('h2', 1089, 637, 64, 56, 'e', 'rust', 3, { n: 2, look: { windows: 'dark', wall: '#46a893', made: 'plaster', roof: '#7c6258', patch: '#94604e', gableWall: '#8a7563', porch: '#7b3f32', posts: '#dfeeee', door: '#5c3527', shop: true, scooter: '#23272e', flowers: true } }),
  t('h3', 1088, 584, 58, 38, 'e', 'dark', 8, { n: 3, look: { windows: 'dark', wall: '#4fb277', made: 'plank', roof: '#9aa2a4', gableWall: '#b9c4c2', porch: '#b7bfc0', door: '#86d9a8', shop: true, flowers: true } }),
  t('h4', 1083, 530, 66, 56, 'e', 'grey', 13, { n: 4, look: { windows: 'narrow', wall: '#b89a80', made: 'plank', base: '#e8eaea', roof: '#8ba0ad', twin: true, gableWall: '#e6e2d8', door: '#3a2a26', scooter: '#2b3036' } }),
  t('h5', 1190, 553, 62, 50, 'w', 'brown', 12, { n: 5, look: { windows: 'slats', wall: '#7fa877', made: 'plank', base: '#d8d3c2', roof: '#8a4a3b', porch: '#94503f', posts: '#8a7a68', door: '#2f7a6c', dish: true, washing: true } }),
  t('h6', 1070, 466, 58, 56, 'e', 'silver', 13, { n: 6, look: { windows: 'dark', wall: '#77736c', made: 'plank', base: '#8e8d89', roof: '#b4bcc0', porch: '#aab3b7', posts: '#8a7a68', door: '#3b2c25', flowers: true } }),
  t('h7', 1199, 478, 64, 42, 'w', 'brown', 13, { n: 7, look: { windows: 'dark', wall: '#b3a692', made: 'plank', base: '#a89e90', roof: '#7a362e', gableWall: '#8b6a4c', porch: '#8f989b', posts: '#8a7a68', door: '#2c2320', scooter: '#b3202a' } }),
  t('h8', 1026, 410, 82, 54, 'e', 'red', 11, { n: 8, look: { windows: 'curtain', wall: '#9c9d9c', made: 'plaster', roof: '#8c4f45', gableWall: '#6d6257', porch: 'open', posts: '#8a7a68', door: '#5a3a2c', shop: true, washing: true } }),
  t('h9', 1272, 322, 64, 44, 'w', 'brown', 28, { n: 9, look: { wall: '#dcd6c8', made: 'plaster', roof: '#84564a', porch: '#9aa2a4', posts: '#e8eaea', door: '#5c3527' } }),
  t('h10', 1030, 350, 48, 40, 'e', 'dark', 13, { n: 10, look: { windows: 'dark', wall: '#a3bf4a', made: 'plank', roof: '#7d6459', gableWall: '#75665a', porch: '#80594b', posts: '#b9cf6c', door: '#2d6f9c' } }),
  t('h11', 1120, 268, 54, 56, 'w', 'dark', 26, { n: 11, look: { windows: 'white', wall: '#d8557f', made: 'plaster', roof: '#51413d', hip: true, porch: '#b5a79c', posts: '#eba9c0', door: '#7a2f45', dish: true, flowers: true } }),
  t('h12', 1006, 297, 70, 48, 'e', 'brown', 12, { n: 12, look: { windows: 'dark', wall: '#eceae4', made: 'plank', base: '#aeb0ac', roof: '#94695c', gableWall: '#6c655f', porch: '#a4523f', posts: '#8a7a68', door: '#4c2826', scooter: '#b3202a' } }),
  t('h13', 1112, 190, 70, 46, 'w', 'brown', 26, { n: 13, look: { windows: 'dark', wall: '#dfeee6', made: 'plaster', roof: '#7b4a3e', gableWall: '#eac27a', porch: '#84392f', posts: '#eef2f0', door: '#1f7f78', dish: true, flowers: true } }),
  t('h14', 994, 234, 56, 42, 'e', 'silver', 8, { n: 14, look: { windows: 'curtain', wall: '#8d8a84', made: 'plaster', roof: '#b0b6b8', patch: '#9c4f3c', porch: '#c3ccd1', posts: '#b98d5f', door: '#33261f', flowers: true } }),
  t('h15', 1098, 122, 50, 48, 'w', 'rust', 26, { n: 15, look: { windows: 'curtain', wall: '#a19a8c', made: 'plaster', roof: '#b4573a', gableWall: '#b1a595', porch: 'gable', posts: '#8a7a68', door: '#241d1a', dish: true, flowers: true } }),
  t('h16', 955, 124, 80, 42, 'e', 'rust', 7, { n: 16, look: { windows: 'slats', wall: '#a9a23c', made: 'plaster', roof: '#a4564a', patch: '#b9bfc1', door: '#1f6b62', washing: true } }),

  // ── the way in, after the video: post office, green shop on the corner, café with bamboo blinds ──
  t('post', 648, 742, 70, 60, 'w', 'red', 0, { is: 'post' }),
  t('shop', 601, 833, 44, 44, 'w', 'red', 0, { look: { wall: '#b7dcae', made: 'plaster', porch: '#7b3f45', posts: '#b7dcae', door: '#3a2a26', shop: true } }),
  t('green-house', 656, 832, 62, 44, 's', 'silver', 0, { look: { wall: '#c3e2bb', made: 'plaster', door: '#5c3527', flowers: true } }),
  t('corner-3', 716, 830, 50, 44, 's', 'dark', 2),
  t('cafe', 648, 932, 74, 76, 'w', 'slate', 0, { is: 'cafe' }),
  ...terrace,
  t('gang-1', 785, 770, 52, 84, 's', 'brown', 0, across),
  t('gang-2', 844, 768, 52, 80, 's', 'dark', 0, across),
  t('gang-3', 911, 762, 58, 84, 's', 'dark', 0, across),
  t('gang-4', 974, 768, 50, 76, 's', 'dark', 2, across),
  t('gang-5', 1060, 735, 52, 136, 's', 'pink', 2, { across: true, look: { wall: '#efe6d6', made: 'plaster', posts: '#f4efe4', porch: '#b0706a' } }),
  t('gang-6', 964, 882, 26, 40, 'n', 'silver', 0),
  t('gang-7', 1002, 896, 44, 72, 'n', 'dark', 0, across),
  t('gang-8', 1060, 893, 46, 74, 'n', 'brown', 0, across),
  t('gang-9', 1122, 880, 60, 66, 'n', 'dark', 4, { look: { hip: true } }),

  // ── between the lane and the alley to the north of it ──
  t('mid-1', 655, 658, 124, 68, 'w', 'slate', 2, { look: { wall: '#f0efe9', made: 'plaster' } }),
  t('mid-2', 745, 654, 46, 48, 'n', 'brown', 2, across),
  t('mid-3', 806, 650, 64, 60, 'n', 'brown', 0, across),
  t('mid-4', 890, 640, 52, 54, 'n', 'dark', 0, across),
  t('mid-5', 943, 624, 42, 42, 'n', 'grey', 2),
  t('mid-6', 994, 641, 46, 44, 'n', 'dark', 2),
  t('mid-7', 1037, 634, 30, 58, 'n', 'silver', 0, across),
  t('mid-8', 706, 748, 40, 54, 'w', 'grey', 0),
  t('mid-9', 960, 697, 38, 56, 'w', 'brown', 0, across),
  t('mid-10', 1112, 705, 38, 64, 'e', 'brown', 0, across),

  // ── north of the alley ──
  t('north-1', 656, 574, 46, 44, 's', 'dark', 2),
  t('north-2', 719, 572, 68, 46, 's', 'orange', 3),
  t('north-3', 778, 566, 40, 50, 's', 'rust', 3, across),
  t('north-4', 828, 566, 46, 44, 's', 'grey', 3, patched('brown')),
  t('north-5', 985, 566, 66, 62, 's', 'rust', 6, patched('tan')),
  t('north-6', 701, 530, 70, 34, 's', 'silver', 3, patched('tan')),
  t('north-7', 829, 503, 58, 62, 'e', 'orange', 2, { across: true, look: { roof: '#c0604f' } }),
  t('north-8', 696, 483, 126, 42, 'n', 'blue', 4),
  t('north-9', 604, 493, 50, 44, 'w', 'pink', 2),
  t('north-10', 928, 508, 48, 56, 'w', 'blue', 8),
  t('north-11', 819, 448, 82, 44, 'e', 'brown', 4),
  t('north-12', 713, 426, 54, 56, 'n', 'brown', 2),
  t('north-13', 652, 426, 54, 54, 'n', 'silver', 2),
  t('north-14', 599, 436, 40, 56, 'w', 'tan', 0, across),
  t('north-15', 935, 431, 62, 52, 'w', 'brown', 9),
  t('north-16', 809, 395, 56, 46, 'e', 'dark', 4),
  t('north-17', 661, 367, 138, 50, 'w', 'slate', 1),
  t('north-18', 797, 333, 70, 48, 'e', 'brown', 5),
  t('north-19', 906, 327, 76, 50, 'w', 'brown', 7),
  t('north-20', 938, 382, 58, 38, 'w', 'dark', 9, patched('silver')),
  t('north-21', 679, 312, 50, 46, 'n', 'rust', 2, across),
  t('north-22', 774, 277, 74, 44, 'e', 'brown', 4),
  t('north-23', 901, 264, 56, 48, 'w', 'brown', 6),
  t('north-24', 650, 232, 102, 40, 's', 'brown', 2),
  t('north-25', 578, 234, 34, 48, 'w', 'pink', 0, across),
  t('north-26', 744, 224, 76, 42, 'e', 'dark', 3, patched('silver')),
  t('north-27', 896, 200, 34, 42, 'w', 'dark', 4, across),
  t('north-28', 949, 184, 46, 42, 'e', 'silver', 8),
  t('north-29', 561, 166, 34, 46, 'w', 'brown', 0, across),
  t('north-30', 618, 158, 66, 42, 'w', 'dark', 2),
  t('north-31', 735, 170, 66, 42, 'e', 'silver', 3, patched('brown')),
  t('north-32', 744, 114, 66, 46, 'e', 'brown', 5),
  t('north-33', 694, 116, 26, 44, 'n', 'brown', 2, across),
  t('north-34', 602, 106, 68, 46, 'w', 'dark', 2),
  t('north-35', 654, 101, 30, 48, 'n', 'tan', 2, across),
  t('north-36', 842, 145, 70, 48, 'w', 'rust', 6),
  t('north-37', 842, 93, 60, 42, 'w', 'silver', 6),
  t('north-38', 616, 54, 80, 44, 'w', 'rust', 2),
  t('north-39', 716, 54, 70, 48, 'e', 'brown', 3),
  t('north-40', 834, 50, 34, 42, 'w', 'brown', 4, across),
  t('north-41', 970, 64, 62, 42, 'e', 'silver', 4),

  // ── east of the lane ──
  t('east-1', 1100, 62, 44, 48, 'w', 'dark', 22, across),
  t('east-2', 1182, 80, 80, 44, 's', 'rust', 24, patched('silver')),
  t('east-3', 1245, 54, 58, 34, 's', 'brown', 25),
  t('east-4', 1236, 120, 64, 42, 'n', 'brown', 25),
  t('east-5', 1272, 174, 84, 44, 'n', 'brown', 26, patched('silver')),
  t('east-6', 1163, 159, 38, 38, 's', 'rust', 24, across),
  t('east-7', 1172, 240, 36, 50, 's', 'rust', 24, { across: true, look: { patch: '#c9a090' } }),
  t('east-8', 1297, 227, 72, 46, 's', 'brown', 28),
  t('east-9', 1230, 271, 56, 44, 's', 'silver', 26),
  t('east-10', 1342, 78, 78, 38, 's', 'brown', 28),
  t('east-11', 1330, 293, 40, 44, 's', 'rust', 24, across),
  t('east-12', 1314, 356, 50, 36, 's', 'brown', 24),
  t('east-13', 1346, 412, 72, 52, 's', 'dark', 22),
  t('east-14', 1285, 432, 38, 62, 's', 'silver', 20, across),
  t('east-15', 1252, 534, 44, 46, 'n', 'orange', 10, patched('brown')),
  t('east-16', 1318, 527, 54, 52, 'n', 'silver', 18, across),
  t('east-17', 1374, 190, 52, 44, 'n', 'dark', 27),

  // ── south of the lane ──
  t('south-1', 628, 987, 48, 26, 'w', 'red', 0),
  t('south-2', 738, 1006, 100, 60, 'w', 'pink', 2),
  t('south-3', 828, 996, 58, 76, 'e', 'grey', 2, across),
  t('south-4', 1003, 948, 46, 22, 'e', 'silver', 0),
  t('south-5', 985, 975, 64, 26, 'w', 'dark', 0),
  t('south-6', 1086, 984, 72, 92, 's', 'pink', 1, across),
  t('south-7', 1215, 990, 138, 64, 'n', 'brown', 10),
  t('south-8', 1222, 902, 60, 50, 'n', 'dark', 16),
  t('south-9', 1284, 870, 42, 60, 's', 'silver', 14, across),
  t('south-10', 1336, 844, 52, 58, 's', 'grey', 12),
  t('south-11', 1383, 826, 46, 54, 's', 'brown', 10, patched('tan')),
  t('south-12', 1372, 922, 54, 56, 'n', 'silver', 14),
  t('south-13', 1320, 948, 46, 34, 'e', 'rust', 12, patched('tan')),
  t('south-14', 984, 1012, 50, 36, 'w', 'grey', 0),
  t('south-15', 1374, 712, 48, 44, 's', 'brown', 10),

  // ── across Jl. Sulawesi ──
  t('west-1', 425, 354, 96, 48, 'e', 'dark', 0),
  t('west-2', 451, 405, 92, 42, 'e', 'blue', 0),
  t('west-3', 382, 479, 44, 58, 'n', 'rust', 0, patched('tan')),
  t('west-4', 429, 476, 42, 56, 'n', 'dark', 0),
  t('west-5', 479, 468, 46, 46, 'e', 'tan', 0, patched('rust')),
  t('west-6', 402, 543, 84, 56, 'n', 'rust', 0, patched('silver')),
  t('west-7', 482, 530, 50, 44, 'e', 'brown', 0),
  t('west-8', 437, 598, 150, 42, 'e', 'grey', 3),
  t('west-9', 437, 655, 98, 44, 'e', 'red', 0),
  t('west-10', 382, 714, 42, 46, 'e', 'orange', 0),
  t('west-11', 474, 719, 62, 42, 'e', 'brown', 0, patched('silver')),
  t('west-12', 386, 778, 56, 48, 'n', 'dark', 0, across),
  t('west-13', 442, 777, 48, 48, 'n', 'brown', 0),
  t('west-14', 494, 776, 46, 48, 'e', 'rust', 0),
  t('west-15', 420, 838, 90, 44, 'n', 'silver', 0),
  t('west-16', 497, 840, 58, 42, 'e', 'tan', 0, patched('silver')),
  t('west-17', 466, 886, 102, 38, 'e', 'brown', 0),
  t('west-18', 426, 945, 104, 54, 'n', 'red', 1, { look: { roof: '#7d4743' } }),
  t('west-19', 506, 948, 46, 48, 'e', 'rust', 0, { look: { wall: '#e8bd35', gableWall: '#5fa9cf', made: 'plaster', porch: '#8f989b', posts: '#a4523f', door: '#5c2a26' } }),
  t('west-20', 428, 1008, 84, 46, 'n', 'rust', 0),
  t('west-21', 500, 1008, 46, 46, 'e', 'tan', 0),
  t('west-22', 396, 307, 44, 28, 'n', 'red', 0),
  t('west-23', 440, 176, 60, 38, 'e', 'blue', 2),
  t('west-24', 446, 122, 52, 42, 'e', 'brown', 0),
  t('west-25', 436, 66, 62, 46, 'e', 'dark', 0),
];

/** Streets, lanes and footpaths, each a line of points; `half` is half its width in metres. They meet where they share a point. */
export const WAYS: { half: number; made: 'asphalt' | 'concrete' | 'earth'; line: [number, number][] }[] = [
  { half: 2.9, made: 'asphalt', line: [[506, 25], [512, 100], [518, 180], [521, 258], [528, 380], [537, 480], [543, 600], [544, 612], [546, 742], [552, 872], [561, 1042]] },
  { half: 2.4, made: 'asphalt', line: [[521, 258], [470, 238], [355, 226]] },
  // the lane between the green shop and the café, then left to the mosque
  { half: 1.8, made: 'concrete', line: [[552, 872], [700, 866], [850, 852], [950, 842], [1050, 826], [1150, 816]] },
  { half: 1.7, made: 'concrete', line: [[1150, 816], [1144, 750], [1138, 650], [1133, 580], [1135, 518], [1126, 470], [1104, 418], [1090, 380], [1080, 350], [1065, 300], [1052, 255], [1035, 190], [1023, 130], [1014, 25]] },
  { half: 1.3, made: 'concrete', line: [[1135, 518], [1200, 513], [1250, 500], [1310, 474], [1412, 428]] },
  { half: 1.4, made: 'earth', line: [[544, 612], [750, 606], [864, 598], [940, 594]] },
  { half: 1.1, made: 'earth', line: [[864, 598], [872, 540], [878, 470], [862, 420], [852, 340], [840, 290], [812, 235], [796, 160], [780, 25]] },
  { half: 1.2, made: 'earth', line: [[1035, 190], [1060, 179], [1112, 153], [1182, 113], [1205, 102], [1245, 83], [1290, 60], [1380, 25]] },
  { half: 1.2, made: 'earth', line: [[1150, 816], [1168, 850], [1174, 930], [1195, 953], [1222, 946], [1284, 917], [1336, 889], [1383, 873], [1412, 866]] },
];

/** The mosque, its middle and how far it is turned. The satellite view is older than the building and shows its empty plot. */
export const MOSQUE_AT = { at: [1179, 394] as [number, number], tilt: 17 };
/** The stretch the model covers: east to west and north to south. */
export const EDGES = { w: 355, e: 1412, n: 25, s: 1042 };

export const TREES_AT: [number, number][] = [
  [604, 546], [612, 300], [586, 286], [372, 404], [880, 400], [855, 232], [838, 262], [716, 262], [1012, 486], [1030, 508], [1238, 420], [1262, 372], [1250, 600], [1290, 620], [1338, 600], [1228, 660], [1280, 690], [1330, 660], [1212, 740], [1262, 750], [1310, 760], [1194, 830], [1240, 835], [1188, 870], [1350, 490], [1390, 500], [1395, 620], [1390, 560], [890, 985], [930, 960], [905, 1015], [1160, 925], [1380, 250], [1372, 350], [470, 305], [388, 655], [372, 600], [920, 540], [760, 735], [1180, 700],
];
export const PALMS_AT: [number, number][] = [[1050, 130], [1208, 205], [905, 48], [1392, 130], [676, 24], [1220, 575], [1342, 735], [730, 690], [585, 1010], [1015, 178], [380, 160], [1160, 600]];
