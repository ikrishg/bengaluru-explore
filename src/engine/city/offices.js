import { seededRandom } from '../math.js';
import { between, grown, isWithin, level, outwards, rim } from './airport-parts.js';
import { CURTAIN, HALL, HOMES, LOUVRES, PIERS, SOLAR } from './landmark-builder.js';

/* Office blocks with real outlines, from cities/NAME/offices.json (tools/build_offices.py). Storeys, canopies, cores of stone, machines on the roof */

const STOREY = 3.9,
  LOBBY = 6.4;
/** glass and stone. bands: a parapet of stone at every so many storeys. fins: metres between upright ones. isStone: windows between piers */
const LOOKS = {
  blue: { glass: [0.035, 0.085, 0.17], stone: [0.4, 0.41, 0.42], bands: 3 },
  green: { glass: [0.035, 0.1, 0.095], stone: [0.36, 0.36, 0.35], bands: 4, core: true },
  ribbon: { glass: [0.05, 0.075, 0.09], stone: [0.43, 0.395, 0.34], bands: 1, deep: 1.7 },
  granite: { glass: [0.05, 0.07, 0.085], stone: [0.27, 0.262, 0.25], bands: 1, deep: 1.5, core: true },
  grid: { glass: [0.42, 0.37, 0.31], stone: [0.45, 0.4, 0.34], isStone: true },
  silver: { glass: [0.09, 0.115, 0.13], stone: [0.45, 0.46, 0.475], bands: 2, fins: 4.4 },
  flats: { glass: [0.47, 0.44, 0.39], stone: [0.47, 0.44, 0.39], isFlats: true },
};
export const PLAIN_LOOKS = ['blue', 'ribbon', 'granite', 'green', 'grid', 'ribbon', 'silver'];
const HEIGHTS = [28, 32, 36, 36, 40, 44],
  ROOFS = [[0.25, 0.245, 0.235], [0.33, 0.32, 0.3], [0.2, 0.2, 0.205], [0.29, 0.25, 0.21]], // prettier-ignore
  AROUND = 26; // metres: nothing small stands on the plot of an office

const sizeOf = (outline) => [0, 1].map((k) => Math.max(...outline.map((p) => p[k])) - Math.min(...outline.map((p) => p[k])));

/** What stands on a flat roof: a screen around the machines, tanks, panels. Only where the outline has room */
export const plant = (b, outline, y, colour, random) => {
  const [wide, deep] = sizeOf(outline),
    fits = (x, z, w, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([sx, sz]) => isWithin(outline, x + (sx * w) / 2, z + (sz * d) / 2)); // prettier-ignore
  let put = 0;
  for (let i = 0; i < 26 && put < 5; i++) {
    const [w, d] = [between(0.14, 0.4, random()) * wide, between(0.16, 0.4, random()) * deep],
      [x, z] = [(random() - 0.5) * (wide - w), (random() - 0.5) * (deep - d)];
    if (w < 4 || d < 4 || !fits(x, z, w + 4, d + 4)) continue;
    // each kind once, on its own height, so that none shine through each other
    const high = [4.6, 0.5, 3.4, 2.6, 1.4][put];
    b.box([w, high, d], [x, y, z], colour.map((c) => c * (0.8 + put * 0.06)), put == 1 ? {} : { wall: LOUVRES, bay: 2, storey: 3 }); // prettier-ignore
    if (put == 1) level(b, [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y + 0.6, [0.2, 0.22, 0.26], { wall: SOLAR }); // prettier-ignore
    put++;
  }
};
/** One block. from: where its walls begin, above other parts */
export const office = (b, outline, high, look, { seed = 1, from = 0, lobby = LOBBY, roof = ROOFS[seed % ROOFS.length] } = {}) => {
  const { glass, stone, bands, deep = 0.9, fins, core, isStone, isFlats } = LOOKS[look],
    random = seededRandom(seed),
    points = outwards(outline),
    foot = from + lobby;
  if (lobby) {
    b.walls(grown(points, -1.2), from, lobby, [0.16, 0.15, 0.13], { wall: HALL, bay: 5, storey: lobby }, false);
    rim(b, points, foot - 0.9, [[-1.3, 0], [2.2, 0.1], [2.2, 0.6], [0, 0.95]], stone); // prettier-ignore
  }
  const wall = isFlats ? HOMES : isStone ? PIERS : CURTAIN;
  b.walls(points, foot, high - foot, glass, { wall, bay: isStone || isFlats ? 3.4 : 1.7, storey: STOREY }, false);
  if (bands)
    for (let up = foot + STOREY * bands; up < high - 2; up += STOREY * bands)
      rim(b, points, up - deep * 0.6, [[0, 0], [0.38, 0], [0.38, deep], [0, deep]], stone); // prettier-ignore
  points.forEach(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length],
      long = Math.hypot(bx - ax, bz - az),
      [ux, uz] = [(bx - ax) / long, (bz - az) / long],
      // a slab before the wall: along it from s to e, so far out
      slab = (s, e, out, low, tall) =>
        b.walls([[s, -0.6], [e, -0.6], [e, out], [s, out]].map(([along, away]) => [ax + ux * along - uz * away, az + uz * along + ux * away]), low, tall, stone); // prettier-ignore
    if (fins && long > 9) for (let at = fins / 2; at < long; at += fins) slab(at - 0.18, at + 0.18, 0.8, foot, high - foot);
    if (core && long > 24) {
      const at = long * between(0.3, 0.7, random());
      slab(at - 3.6, at + 3.6, 1.3, from, high - from + 3);
    }
  });
  rim(b, points, high - 0.6, [[0, 0], [0.7, 0.15], [0.7, 2.2], [-0.4, 2.2], [-0.4, 0.6]], stone); // prettier-ignore
  level(b, points, high, roof);
  plant(b, points, high, stone, random);
};

const toPairs = (numbers) => Array.from({ length: numbers.length / 2 }, (_, i) => [numbers[i * 2], numbers[i * 2 + 1]]);
/**
 * For landmarkSet in landmark-parts.js. styles: { name: { look, high, make: (b, outline, high, place) => … } } for single ones; place
 * turns the builder to somewhere in the block: (x, z, angle)
 */
export const officeBlocks = (list, styles = {}) =>
  list.map(([name, metres, x, z, angle, numbers]) => {
    const outline = toPairs(numbers),
      seed = Math.abs(x * 31 + z * 17) + 3,
      random = seededRandom(seed),
      { look = PLAIN_LOOKS[Math.floor(random() * PLAIN_LOOKS.length)], make } = styles[name] ?? {},
      high = metres || HEIGHTS[Math.floor(random() * HEIGHTS.length)],
      [wide, deep] = sizeOf(outline),
      [cosine, sine] = [Math.cos(angle), Math.sin(angle)],
      plot = grown(outline, 7);
    return {
      ...{ x, z, angle, room: [wide + AROUND, deep + AROUND] },
      boxes: [[0, 0, wide * 0.84, deep * 0.8, high]],
      trees: plot.flatMap(([px, pz], i) => {
        const [qx, qz] = plot[(i + 1) % plot.length],
          long = Math.hypot(qx - px, qz - pz);
        if (long < 22) return [];
        const count = Math.floor(long / 11);
        return Array.from({ length: count }, (_, k) => [between(px, qx, (k + 0.5) / count), between(pz, qz, (k + 0.5) / count), ['round', 'palm', 'round', 'umbrella'][(i + k) % 4], 6 + ((i * 3 + k * 5) % 5)]); // prettier-ignore
      }),
      make(b) {
        const place = (px = 0, pz = 0, turn = 0) =>
          b.moveTo(x + px * cosine - pz * sine, z + px * sine + pz * cosine, angle + turn);
        if (make) make(b, outline, high, place);
        else office(b, outline, high, look, { seed });
      },
    };
  });
/** The ground of every block: a paved plot around it */
export const officePlots = (list, wide = 11) =>
  list.map(([, , x, z, angle, numbers]) => {
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
    return {
      kind: 'paving',
      points: grown(toPairs(numbers), wide).map(([px, pz]) => [x + px * cosine - pz * sine, z + px * sine + pz * cosine]),
    };
  });
