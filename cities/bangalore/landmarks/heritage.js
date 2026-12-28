import { grown, rim } from '../../../src/engine/city/airport-parts.js';
import { ARCHES, CARVED, GILDED, GLOW, GOTHIC, NICHES } from '../../../src/engine/city/landmark-builder.js';
import { crowd, rowOfTrees, scatterTrees } from '../../../src/engine/city/gardens.js';
import { GOLD, floodlights, landmarkSet, stadium } from '../../../src/engine/city/landmark-parts.js';
import * as part from '../../../src/engine/city/monument-parts.js';
import { seededRandom } from '../../../src/engine/math.js';

/* Old and holy places of Bengaluru, and its cricket ground. Outlines from OpenStreetMap; looks after photos on Wikimedia Commons */

const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]], // prettier-ignore
  block = (width, depth, x = 0, z = 0) => corners.map(([sx, sz]) => [x + (sx * width) / 2, z + (sz * depth) / 2]);
const open = (x, z, angle, wide, deep, trees = []) => ({
  x,
  z,
  angle,
  room: [wide, deep],
  isClear: false,
  boxes: [],
  trees,
  make() {},
});

/** The Attara Kacheri, 1867: red, with open arches on both floors and a temple front in the middle. It looks at Vidhana Soudha */
const COURT = { x: -29.7, z: -242.2, angle: Math.atan2(0.722, -0.692) };
const highCourt = {
  ...COURT,
  ...{ room: [262, 112] },
  boxes: [
    [0, 31, 250, 18, 15],
    [0, -31, 214, 15, 15],
    [0, 0, 26, 74, 19],
  ],
  trees: [-1, 1].flatMap((side) => rowOfTrees([side * 26, 62], [side * 120, 62], 13, { kind: 'tall', high: 12 })),
  people: crowd([-40, 52, 40, 60], 24),
  make(b) {
    const red = [0.27, 0.074, 0.052],
      deep = [0.2, 0.056, 0.042],
      floor = [0.33, 0.27, 0.21];
    const wing = (width, depth, x, z) => {
      const outline = block(width, depth, x, z);
      b.walls(grown(outline, 0.6), 0, 1.2, floor);
      b.walls(outline, 1.2, 13.2, red, { wall: ARCHES, bay: 4.4, storey: 6.6 });
      for (const y of [7.4, 14]) rim(b, outline, y, [[0, 0], [0.7, 0.15], [0.7, 0.55], [0, 0.7]], red); // prettier-ignore
      b.walls(outline, 14.6, 1.3, deep, {}, floor);
      part.balustrade(b, outline[3], outline[2], 14.7, red, { every: 1.4, high: 1.4 });
    };
    wing(250, 15, 0, 30);
    wing(214, 15, 0, -31);
    for (const x of [-117, -60, 60, 117]) wing(17, 48, x, 0);
    // open galleries on both fronts, one above the other
    for (const [turn, long, away] of [
      [0, 250, 39.4],
      [Math.PI, 214, 40.4],
    ])
      // prettier-ignore
      for (const side of [-1, 1]) {
        b.moveTo(COURT.x, COURT.z, COURT.angle + turn);
        const from = 19,
          span = long / 2 - from - 18,
          middle = side * (from + span / 2);
        for (const y of [1.2, 7.9]) part.arcade(b, { long: span, high: 6.1, deep: 3.8, bays: Math.round(span / 4.4), at: [middle, y, away - 0.3], colour: red, trim: deep, kind: 'round', share: 0.68, spring: 0.52, rise: 0.27, roof: 0.6 }); // prettier-ignore
        part.balustrade(b, [middle - span / 2, away + 1.5], [middle + span / 2, away + 1.5], 7.9, red, { every: 1.1 });
        part.balustrade(b, [middle - span / 2, away + 1.6], [middle + span / 2, away + 1.6], 14.6, red, { every: 1.4, high: 1.3 });
        // the end blocks come forward, with a gable each
        const px = side * (long / 2 - 9);
        b.box([19, 15.6, 9], [px, 0.4, away - 0.4], red, { wall: ARCHES, bay: 3.8, storey: 7.4 });
        rim(b, block(19, 9, px, away - 0.4), 15.4, [[0, 0], [0.9, 0.2], [0.9, 0.7], [0, 0.9]], red); // prettier-ignore
        b.quad([[px - 9.9, 16.2, away + 4.4], [px + 9.9, 16.2, away + 4.4], [px, 20, away + 4.4], [px, 20, away + 4.4]], red); // prettier-ignore
        for (const end of [-1, 1]) b.quad([[px + end * 10.2, 16.2, away + 4.7], [px + end * 10.2, 16.2, away - 5], [px, 20.3, away - 5], [px, 20.3, away + 4.7]], floor); // prettier-ignore
      }
    b.moveTo(COURT.x, COURT.z, COURT.angle);
    // the middle: a taller block in steps, six columns over an arcade, a gable with the arms of the state
    b.box([36, 19, 74], [0, 0.4, 0], red, { wall: ARCHES, bay: 4.5, storey: 6.4 });
    rim(b, block(36, 74), 19.2, [[0, 0], [1, 0.3], [1, 0.9], [0, 1.1], [0, 2]], red); // prettier-ignore
    b.box([26, 4.4, 26], [0, 19.4, 22], red, { wall: NICHES, bay: 3.7, storey: 4.4 });
    b.quad([[-13.4, 23.8, 35.2], [13.4, 23.8, 35.2], [0, 28, 35.2], [0, 28, 35.2]], red); // prettier-ignore
    for (const end of [-1, 1]) b.quad([[end * 13.8, 23.8, 35.5], [end * 13.8, 23.8, 9], [0, 28.3, 9], [0, 28.3, 35.5]], floor); // prettier-ignore
    part.arcade(b, { long: 27, high: 6.4, deep: 9, bays: 5, at: [0, 1.2, 42], colour: red, trim: deep, kind: 'round', share: 0.6, spring: 0.5, rise: 0.27, roof: 0.6 }); // prettier-ignore
    b.box([26, 8.4, 0.4], [0, 8.4, 37.6], deep, { wall: ARCHES, bay: 4.4, storey: 8.4 });
    part.colonnade(b, [-12.4, 45.4], [12.4, 45.4], { y: 8.3, high: 8.4, radius: 0.62, every: 4.96, colour: [0.32, 0.105, 0.075], beam: 1.3, sides: 14 }); // prettier-ignore
    part.balustrade(b, [-12.4, 46], [12.4, 46], 8.3, red, { every: 0.8 });
    b.box([28.6, 0.8, 10.4], [0, 18, 41.4], red);
    b.quad([[-14.3, 18.8, 46.4], [14.3, 18.8, 46.4], [0, 24.2, 46.4], [0, 24.2, 46.4]], red); // prettier-ignore
    for (const end of [-1, 1]) {
      b.quad([[end * 14.8, 18.8, 46.8], [end * 14.8, 18.8, 34], [0, 24.6, 34], [0, 24.6, 46.8]], floor); // prettier-ignore
      b.quad([[end * 14.8, 18.7, 46.8], [0, 24.5, 46.8], [0, 23.7, 46.8], [end * 13, 18.7, 46.8]], deep); // prettier-ignore
    }
    b.round([[2, 0], [2, 0.3]], [0, 19.6, 46.6], floor, { sides: 4 }); // prettier-ignore
    part.flight(b, 27, 1.2, [0, 0, 46.8], floor, { going: 0.5 });
    b.round([[0.12, 0], [0.08, 11]], [0, 28, 22], [0.6, 0.6, 0.58], { sides: 5 }); // prettier-ignore
  },
};

/** Bangalore Palace: grey granite like an English castle, towers with battlements, and creepers up to the windows */
// prettier-ignore
const PALACE = [
  [-2.7, 16.5], [1.5, 19.1], [7.7, 19.4], [13.3, 15.4], [14.9, 7.8], [11.5, 2.2], [14.3, -0.7], [19.5, 4.5], [24.6, -0.5], [21.1, -3.7],
  [25.2, -3.8], [25.3, -7.1], [39.6, -24.4], [17.3, -42.8], [13.4, -42.6], [-1.7, -25.8], [-6.8, -29.9], [-11.9, -24.5], [-18, -30],
  [-24.9, -22.7], [-18.6, -17.2], [-23.5, -12], [-22, -6.8], [-20, -4.2], [-12.7, -0.7], [-16.6, 3.4], [-11.9, 7.7], [-22.6, 18.7],
  [-29.5, 12], [-45.6, 28.7], [-39.6, 34.5], [-43.6, 38.9], [-35.8, 45.9], [-31.4, 40.9], [-27.9, 44.1], [-14.1, 30.2], [-10.6, 30.7],
  [-9.6, 28.5], [-10.7, 25.9], [-6.3, 20.8], [-3.5, 20.5],
];
// x, z, radius, height
const TURRETS = [
  [4.6, 9.8, 7.6, 14], [16, -45.4, 2.4, 18], [24, -5, 2.6, 19], [13, 1, 3, 26], [-19.8, -8.6, 4.6, 17], [39, -24.4, 2.4, 18],
  [-11.4, 4, 2.4, 19], [-10.4, 29, 2.4, 18], [-45, 29, 2.4, 17], [-36, 45, 2.4, 18], [-24, -24, 2.2, 17], [24.6, -1, 1.8, 16],
]; // prettier-ignore
const palace = {
  ...{ x: -96, z: -2534, angle: 0, room: [120, 120] },
  boxes: [
    [4, -10, 30, 70, 12],
    [-26, 24, 34, 34, 12],
    [-5, -10, 12, 12, 24],
  ],
  people: crowd([24, 14, 60, 60], 24),
  make(b) {
    const stone = [0.225, 0.195, 0.155],
      trim = [0.33, 0.295, 0.24],
      ivy = [0.035, 0.07, 0.02],
      random = seededRandom(1878),
      { x, z } = palace;
    b.walls(PALACE, 0, 11.4, stone, { wall: GOTHIC, bay: 3.9, storey: 5.7 }, [0.19, 0.175, 0.15]);
    for (const y of [5.4, 10.8]) rim(b, PALACE, y, [[0, 0], [0.45, 0.12], [0.45, 0.45], [0, 0.6]], trim); // prettier-ignore
    b.walls(PALACE, 11.4, 0.9, stone, {}, false);
    PALACE.forEach(([ax, az], i) => {
      const [bx, bz] = PALACE[(i + 1) % PALACE.length],
        long = Math.hypot(bx - ax, bz - az),
        count = Math.floor(long / 2.1),
        turn = Math.atan2(bz - az, bx - ax);
      for (let k = 0; k < count; k++) {
        const share = (k + 0.5) / count;
        b.moveTo(x + ax + (bx - ax) * share, z + az + (bz - az) * share, turn);
        b.box([1.15, 1, 0.5], [0, 12.2, 0], trim);
      }
      // creepers, higher on some walls than on others
      for (let k = 0; k < Math.floor(long / 1.3); k++) {
        const share = (k + 0.5) / Math.floor(long / 1.3),
          up = 1.6 + random() ** 1.6 * (i % 3 ? 7.5 : 3.4);
        b.moveTo(x + ax + (bx - ax) * share, z + az + (bz - az) * share, turn);
        b.round([[0.7, 0], [0.95, up * 0.3], [0.75, up * 0.7], [0.3, up], [0, up + 0.2]], [0, 0, 0], ivy.map((c) => c * (0.75 + random() * 0.6)), { sides: 5 }); // prettier-ignore
      }
    });
    b.moveTo(x, z);
    for (const [px, pz, radius, high] of TURRETS) {
      b.round([[radius * 1.08, 0], [radius * 1.08, 1.4], [radius, 1.8], [radius, high - 1.6], [radius * 1.17, high - 0.8], [radius * 1.17, high], [0, high]], [px, 0, pz], stone, { sides: 16, wall: GOTHIC, windows: Math.max(5, Math.round(radius * 2)) }); // prettier-ignore
      for (const y of [5.6, 11, high - 2.2]) b.round([[radius, 0], [radius * 1.07, 0.1], [radius * 1.07, 0.5], [radius, 0.6]], [px, y, pz], trim, { sides: 16 }); // prettier-ignore
      const count = Math.max(6, Math.round(radius * 3));
      for (let i = 0; i < count; i++) {
        const turn = (i / count) * 2 * Math.PI;
        b.moveTo(x + px + Math.cos(turn) * radius * 1.1, z + pz + Math.sin(turn) * radius * 1.1, turn + Math.PI / 2);
        b.box([((2 * Math.PI * radius) / count) * 0.62, 1.2, 0.45], [0, high, 0], trim);
      }
      b.moveTo(x, z);
    }
    // the high round tower beside the door, with a crown that overhangs
    b.round([[3, 25], [3, 30], [3.9, 31.4], [3.9, 32.4], [0, 32.4]], [13, 0, 1], stone, { sides: 16 }); // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * 2 * Math.PI;
      b.moveTo(x + 13 + Math.cos(turn) * 3.6, z + 1 + Math.sin(turn) * 3.6, turn + Math.PI / 2);
      b.box([1.2, 1.5, 0.5], [0, 32.4, 0], trim);
    }
    // the keep, with a veranda of iron around the bay window below
    b.moveTo(x, z, 0.73);
    b.box([12, 18, 12], [-5.5, 0, -10], stone, { wall: GOTHIC, bay: 4, storey: 6 });
    rim(b, block(12, 12, -5.5, -10), 17.6, [[0, 0], [0.6, 0.2], [0.6, 0.7], [0, 0.9]], trim); // prettier-ignore
    for (const [px, pz] of block(11, 11, -5.5, -10)) b.box([2, 1.6, 2], [px, 18, pz], trim);
    b.moveTo(x, z);
    b.round([[7.7, 6.4], [10.8, 5.4], [10.8, 5.6], [7.7, 6.8]], [4.6, 0, 9.8], [0.3, 0.29, 0.27], { sides: 24 }); // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const turn = 0.1 + i * 0.27;
      b.round([[0.12, 0], [0.12, 5.4]], [4.6 + Math.cos(turn) * 10.5, 0, 9.8 + Math.sin(turn) * 10.5], [0.5, 0.48, 0.44], { sides: 6 }); // prettier-ignore
    }
  },
};

/** A temple tower of the south: floors full of figures that get smaller, a roof like a barrel, pots of gold */
const gopuram = (b, [x, y, z], [wide, deep], floors, storey, colours, { door } = {}) => {
  const share = (i) => 1 - (i / floors) * 0.52;
  if (door) b.box([wide * 0.24, door, deep + 0.3], [x, y, z], [0.05, 0.04, 0.035]);
  for (let i = 0; i < floors; i++) {
    const [w, d, nw, nd] = [wide * share(i), deep * share(i), wide * share(i + 0.7), deep * share(i + 0.7)],
      colour = colours[i % colours.length],
      up = y + i * storey;
    b.tier([w, d], [nw, nd], storey * 0.78, [x, up, z], colour, { wall: CARVED });
    b.box([w * 0.97 + 0.5, storey * 0.1, d * 0.97 + 0.5], [x, up + storey * 0.76, z], colours[0]);
    b.box([w * 0.9, storey * 0.14, d * 0.9], [x, up + storey * 0.86, z], colours[colours.length - 1]);
    // a dark window in the middle of every floor, small shrines on the edges
    for (const side of [-1, 1]) {
      b.box([w * 0.15, storey * 0.5, 0.3], [x, up + storey * 0.1, z + (side * (d + nd)) / 4], [0.05, 0.045, 0.04]);
      for (const px of [-0.42, -0.24, 0.24, 0.42]) b.round([[0.055, 0], [0.06, 0.4], [0.075, 0.5], [0.045, 0.8], [0, 1]].map(([r, h]) => [r * w, h * storey * 0.36]), [x + px * w, up + storey * 0.8, z + side * d * 0.44], colours[(i + 1) % colours.length], { sides: 8 }); // prettier-ignore
    }
  }
  const [w, d, up] = [wide * 0.5, deep * 0.5, y + floors * storey];
  b.vault([w * 1.1, d * 1.05, d * 0.72], [x, up, z], colours[0], { wall: CARVED });
  for (let i = 0; i < 5; i++) b.round([[0.5, 0], [1, 0.8], [0.7, 1.6], [0.25, 2], [0.35, 2.5], [0, 4]].map(([r, h]) => [r * d * 0.075, h * d * 0.075]), [x + (i / 4 - 0.5) * w * 0.9, up + d * 0.68, z], GOLD, { sides: 8, wall: GILDED }); // prettier-ignore
};

/** ISKCON on its hill: white terraces, four towers and a high one, glass vaults between them, stairs and a gate */
const iskcon = {
  ...{ x: -4532.8, z: -3771.2, angle: 0, room: [90, 130] },
  boxes: [
    [0, 0, 52, 72, 16],
    [0, 2, 30, 44, 36],
    [0, -56, 18, 12, 24],
  ],
  trees: [...rowOfTrees([-38, -58], [-38, 44], 9, { kind: 'palm', high: 9 }), ...rowOfTrees([38, -58], [38, 44], 9, { kind: 'palm', high: 9 })], // prettier-ignore
  people: crowd([-16, -64, 16, -46], 40),
  make(b) {
    const white = [0.58, 0.565, 0.53],
      cream = [0.47, 0.43, 0.36],
      glass = [0.055, 0.13, 0.17],
      rock = [0.2, 0.18, 0.15];
    b.walls(block(60, 82, 0, -1), 0, 3.4, rock);
    const terrace = (wide, deep, z, from, to, look) => {
      const outline = block(wide, deep, 0, z);
      b.walls(outline, from, to - from, white, look, cream);
      part.eaves(b, outline, to - 0.2, cream, { out: 1.1, drop: 0.3, every: 2.4 });
      outline.forEach((point, i) => part.balustrade(b, point, outline[(i + 1) % 4], to + 0.02, white, { every: 1.5, high: 1 }));
    };
    terrace(52, 72, 0, 3.4, 9.4, { wall: ARCHES, bay: 4.4, storey: 6 });
    terrace(45, 62, 1, 9.4, 16.4, { wall: ARCHES, bay: 3.8, storey: 7 });
    b.walls(block(35, 50, 0, 2), 16.4, 8.2, white, { wall: CARVED }, cream);
    b.vault([30, 19, 9.5], [0, 18.7, 2], glass, { wall: GLOW });
    b.vault([50.6, 19, 9.5], [0, 18.7, 2], glass, { wall: GLOW, isAlongZ: true });
    for (const side of [-1, 1]) {
      b.box([1, 6.4, 20], [side * 17.7, 17, 2], glass, { wall: GLOW, bay: 1.8, storey: 3.2 });
      b.box([20, 6.4, 1], [0, 17, 2 + side * 25.2], glass, { wall: GLOW, bay: 1.8, storey: 3.2 });
    }
    for (const x of [-14.2, 14.2]) for (const z of [-19.5, 23.5]) gopuram(b, [x, 24.6, z], [9.4, 9.4], 5, 3.5, [white, cream]);
    gopuram(b, [0, 26.5, 2], [15, 15], 7, 3.4, [white, cream]);
    // the pole of gold at the top of the stairs, the gate at their foot
    b.round([[0.9, 0], [0.9, 1.2], [0.42, 1.6], [0.36, 15], [1, 15.3], [1, 15.7], [0, 17]], [0, 9.4, -32.6], GOLD, { sides: 10, wall: GILDED }); // prettier-ignore
    b.moveTo(iskcon.x, iskcon.z, Math.PI);
    part.flight(b, 15, 9.4, [0, 0, 35.8], cream, { going: 0.44 });
    b.moveTo(iskcon.x, iskcon.z);
    b.box([20, 7, 10], [0, 0, -58], white, { wall: NICHES, bay: 3.3, storey: 7 });
    b.box([5, 5.6, 10.6], [0, 0, -58], [0.05, 0.045, 0.04]);
    gopuram(b, [0, 7, -58], [17, 9], 5, 3, [white, cream]);
    for (const side of [-1, 1]) part.arcade(b, { long: 14, high: 5, deep: 6, bays: 4, at: [side * 19, 0, -57], colour: white, trim: cream, isOpen: true }); // prettier-ignore
  },
};

/** The Bull Temple of Kempe Gowda in Basavanagudi, 1537, beside the rocks of the Bugle park */
const bullTemple = {
  ...{ x: -2707.2, z: 3744.3, angle: -0.884, room: [86, 70] },
  boxes: [
    [-6, 0, 40, 22, 9],
    [21, 0, 10, 14, 18],
  ],
  trees: [...rowOfTrees([-36, 26], [36, 26], 10, { high: 11 }), ...rowOfTrees([-36, -26], [36, -26], 10, { high: 11 })],
  people: crowd([28, -10, 40, 10], 20),
  make(b) {
    const stone = [0.25, 0.225, 0.185],
      lime = [0.45, 0.38, 0.26],
      paints = [[0.46, 0.38, 0.23], [0.42, 0.19, 0.12], [0.2, 0.3, 0.27], [0.44, 0.27, 0.1]], // prettier-ignore
      granite = [0.05, 0.046, 0.043];
    b.walls(block(60, 30), 0, 0.7, stone, {}, [0.3, 0.27, 0.22]);
    b.box([36, 6.4, 20], [-8, 0.7, 0], stone, { wall: NICHES, bay: 3, storey: 6.4 });
    part.eaves(b, block(36, 20, -8, 0), 7.3, lime, { out: 1.7, drop: 0.5, every: 1.8 });
    b.walls(block(36, 20, -8, 0), 7.4, 1.4, lime, { wall: NICHES, bay: 1.5, storey: 1.4 }, stone);
    // a hall of carved pillars before it
    for (const x of [12.4, 17, 25.4]) for (const z of [-7.4, -3, 3, 7.4]) b.round([[0.6, 0], [0.6, 1.2], [0.36, 1.4], [0.36, 2.6], [0.52, 2.8], [0.36, 3.1], [0.36, 4.4], [0.9, 5.2], [0.9, 5.6]], [x, 0.7, z], stone, { sides: 8 }); // prettier-ignore
    b.box([18, 0.8, 18], [19, 6.3, 0], stone);
    part.eaves(b, block(18, 18, 19, 0), 7.1, lime, { out: 1.4, drop: 0.4, every: 1.6 });
    // the tower over the door, painted; a smaller one over the shrine
    b.moveTo(bullTemple.x, bullTemple.z, bullTemple.angle - Math.PI / 2);
    gopuram(b, [0, 7.2, 21], [12, 7.6], 4, 2.7, paints);
    gopuram(b, [0, 8.6, -17], [8, 8], 3, 2.4, [lime, paints[1]]);
    b.moveTo(bullTemple.x, bullTemple.z, bullTemple.angle);
    // bulls that rest on the corners of the roof, and the great one in the open for all to see
    const bull = (x, y, z, by) => {
      const at = (rows, [dx, dy, dz], sides = 12) => b.round(rows.map(([r, h]) => [r * by, h * by]), [x + dx * by, y + dy * by, z + dz * by], granite, { sides }); // prettier-ignore
      for (const [dx, size] of [[-1, 1], [-0.4, 1.08], [0.2, 1.05], [0.7, 0.92]]) at([[0.9 * size, 0], [1.02 * size, 0.4], [0.92 * size, 0.95], [0.55 * size, 1.4], [0, 1.55 * size]], [dx, 0, 0]); // prettier-ignore
      at(
        [
          [0.5, 0],
          [0.42, 0.5],
          [0, 0.8],
        ],
        [0.5, 1.3, 0],
      ); // the hump
      at(
        [
          [0.62, 0],
          [0.55, 0.6],
          [0.42, 1.1],
          [0.2, 1.4],
          [0, 1.45],
        ],
        [1.35, 0.7, 0],
      );
      at(
        [
          [0.3, 0],
          [0.36, 0.3],
          [0.25, 0.62],
          [0, 0.7],
        ],
        [1.85, 1.1, 0],
      );
      for (const side of [-1, 1]) {
        at(
          [
            [0.1, 0],
            [0.07, 0.3],
            [0, 0.55],
          ],
          [1.3, 2.05, side * 0.24],
          6,
        );
        at(
          [
            [0.3, 0],
            [0.34, 0.2],
            [0.15, 0.42],
            [0, 0.45],
          ],
          [1.4, 0, side * 0.62],
          8,
        );
      }
    };
    for (const z of [-8, 8]) for (const x of [-24, 8]) bull(x, 8.8, z, 0.7);
    b.box([8, 1, 4.4], [34, 0, 0], stone);
    bull(33.6, 1, 0, 1.5);
  },
};

/** The M. Chinnaswamy Stadium */
const chinnaswamy = {
  ...{ x: 725, z: -348, angle: 0, room: [224, 220], isClear: true },
  boxes: [
    [0, -86, 130, 26, 20],
    [0, 86, 130, 26, 20],
    [-90, 0, 26, 130, 20],
    [90, 0, 26, 130, 20],
  ],
  trees: rowOfTrees([-108, 118], [108, 118], 11, { high: 10 }),
  make(b) {
    stadium(b, {
      field: [146, 142],
      outside: [208, 204],
      height: 20,
      pitch: [0.38, 0.31, 0.2],
      seats: [[0.34, 0.05, 0.04], [0.05, 0.16, 0.36], [0.34, 0.05, 0.04], [0.42, 0.2, 0.04]], // prettier-ignore
      roof: { colour: [0.8, 0.81, 0.81], parts: [[0.0, 0.16], [0.42, 0.72]], reach: 0.66, rise: 7 }, // prettier-ignore
    });
    floodlights(b, [226, 222], 48, 5);
  },
};

export const HERITAGE = landmarkSet([
  open(-118, -2520, 0.73, 250, 208), // the grounds of the palace, without the sheds of the fair
  open(-4532, -3862, 0, 100, 60, rowOfTrees([-40, 8], [40, 8], 10, { kind: 'umbrella', high: 9 })),
  open(-2690, 3720, -0.884, 150, 110, scatterTrees([-72, -52, 72, 52], 34, { kinds: ['round', 'umbrella', 'tall'], high: [8, 14], isFree: (x, z) => Math.abs(x - 6) > 46 || Math.abs(z - 20) > 34 })), // prettier-ignore
  open(-86, -186, COURT.angle, 220, 40),
  highCourt,
  palace,
  iskcon,
  bullTemple,
  chinnaswamy,
]);
