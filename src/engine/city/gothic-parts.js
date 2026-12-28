import { between, grown, level, rim } from './airport-parts.js';
import { CLAY, GOTHIC, NICHES, STONE } from './landmark-builder.js';
import { archLine, domeLine, ribbed } from './monument-parts.js';

/* What the stations, courts and town halls of the 19th century are made of. b is a builder; a style is { stone, trim, roof }: colours */

const LEDGE = [[0, 0], [0.35, 0.12], [0.35, 0.45], [0, 0.55]]; // prettier-ignore
/** Storeys on an outline, each with its row of pointed windows and a ledge, and a parapet. foot: a storey of large arches below */
export const storeys = (b, outline, heights, { stone, trim }, { bay = 4, wall = GOTHIC, parapet = 1.1 } = {}) => {
  let y = 0;
  for (const high of heights) {
    b.walls(outline, y, high, stone, { wall, bay, storey: high }, false);
    y += high;
    rim(b, outline, y - 0.3, LEDGE, trim);
  }
  rim(b, outline, y, [[0, 0], [0.8, 0.2], [0.8, 0.5], [0.1, 0.7], [0.1, parapet + 0.7], [-0.4, parapet + 0.7], [-0.4, 0.3]], trim); // prettier-ignore
  level(b, grown(outline, -0.3), y + 0.3, stone);
  return y + 0.4;
};
/** A roof of tiles with four slopes, a ridge, and dormers on its long sides. at: middle of its foot */
export const tiled = (b, [wide, deep], high, [x, y, z], { roof, trim, stone }, { dormers = 0, over = 0.6 } = {}) => {
  const isLong = wide > deep,
    slope = Math.min(wide, deep) * 0.5,
    ridge = isLong ? [wide - slope * 1.3, 0.3] : [0.3, deep - slope * 1.3];
  b.tier([wide + over * 2, deep + over * 2], ridge, high, [x, y, z], roof, { wall: CLAY }, trim);
  b.box([ridge[0] + 0.3, 0.35, ridge[1] + 0.3], [x, y + high - 0.1, z], trim);
  for (let i = 0; i < dormers; i++)
    for (const side of [-1, 1]) {
      const along = ((i + 0.5) / dormers - 0.5) * (isLong ? ridge[0] : ridge[1]),
        [px, pz] = isLong ? [x + along, z + side * deep * 0.3] : [x + side * wide * 0.3, z + along];
      b.box([1.7, high * 0.42, 1.7], [px, y + high * 0.22, pz], stone, { wall: NICHES, bay: 1.7, storey: high * 0.42 });
      b.tier([2.1, 2.1], [0.1, 0.1], 1.7, [px, y + high * 0.64, pz], roof, { wall: CLAY });
    }
};
/** The end of a roof: a wall that rises to a point, with a round window. It looks to +z */
export const gable = (b, wide, high, deep, [x, y, z], { stone, trim }) => {
  const front = z + deep / 2,
    [l, r, m] = [x - wide / 2, x + wide / 2, x];
  for (const pz of [front, z - deep / 2]) b.quad([[l, y, pz], [r, y, pz], [m, y + high, pz], [m, y + high, pz]], stone, { wall: STONE }); // prettier-ignore
  for (const side of [-1, 1]) {
    const e = x + (side * wide) / 2;
    b.quad(
      [
        [e, y, front + 0.2],
        [e, y, z - deep / 2],
        [m, y + high, z - deep / 2],
        [m, y + high, front + 0.2],
      ],
      trim,
    );
    b.quad(
      [
        [e, y, front + 0.2],
        [m, y + high, front + 0.2],
        [m, y + high - 0.8, front + 0.2],
        [e - side * 0.8, y, front + 0.2],
      ],
      trim,
    );
  }
  const ring = (radius, k) => [
      x + Math.cos((k / 14) * 2 * Math.PI) * radius,
      y + high * 0.36 + Math.sin((k / 14) * 2 * Math.PI) * radius,
    ],
    size = Math.min(wide, high) * 0.13;
  for (let k = 0; k < 14; k++) {
    const at = (radius, i, out) => [...ring(radius, i), front + out];
    b.quad([[x, y + high * 0.36, front + 0.06], at(size, k, 0.06), at(size, k + 1, 0.06), at(size, k + 1, 0.06)], [0.04, 0.045, 0.05]); // prettier-ignore
    b.quad([at(size, k, 0.12), at(size * 1.4, k, 0.12), at(size * 1.4, k + 1, 0.12), at(size, k + 1, 0.12)], trim);
  }
  b.round([[0.3, 0], [0.2, 0.7], [0.4, 1.1], [0.08, 1.7], [0, 2.4]], [x, y + high - 0.2, z], trim, { sides: 6 }); // prettier-ignore
};
/** A turret with eight sides, a gallery and a steep cap of stone or tiles. cap: its height */
export const pinnacle = (
  b,
  [x, y, z],
  radius,
  high,
  { stone, trim },
  { cap = radius * 5, roof = stone, wall = NICHES, dome } = {},
) => {
  b.round([[radius * 1.12, 0], [radius * 1.12, high * 0.04], [radius, high * 0.05], [radius, high * 0.55], [radius * 1.1, high * 0.56], [radius * 1.1, high * 0.58], [radius, high * 0.59], [radius, high * 0.8], [radius * 1.25, high * 0.83], [radius * 1.25, high * 0.86]], [x, y, z], stone, { sides: 8, wall }); // prettier-ignore
  b.round([[radius * 0.72, high * 0.84], [radius * 0.72, high]], [x, y, z], [0.06, 0.055, 0.05], { sides: 8 }); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const turn = ((i + 0.5) / 8) * 2 * Math.PI;
    b.round([[radius * 0.12, high * 0.86], [radius * 0.12, high]], [x + Math.cos(turn) * radius, y, z + Math.sin(turn) * radius], trim, { sides: 5 }); // prettier-ignore
  }
  b.round([[radius, 0], [radius * 1.3, 0.12], [radius * 1.3, 0.45], [radius, 0.6]], [x, y + high, z], trim, { sides: 8 }); // prettier-ignore
  if (dome) ribbed(b, domeLine(radius * 1.02, cap, true), [x, y + high + 0.5, z], [roof], { ribs: 8, depth: 0.06 });
  else {
    b.round([[radius * 1.04, 0], [radius * 0.52, cap * 0.5], [radius * 0.08, cap]], [x, y + high + 0.5, z], roof, { sides: 8 }); // prettier-ignore
    for (let i = 0; i < 8; i += 2) {
      // small points around the foot of the cap
      const turn = ((i + 0.5) / 8) * 2 * Math.PI;
      b.round([[radius * 0.16, 0], [radius * 0.12, radius * 0.9], [0, radius * 1.7]], [x + Math.cos(turn) * radius * 1.12, y + high + 0.4, z + Math.sin(turn) * radius * 1.12], trim, { sides: 5 }); // prettier-ignore
    }
  }
  b.round([[0.12, 0], [0.3, 0.4], [0.1, 0.8], [0.04, 2.4], [0, 2.5]], [x, y + high + cap + 0.3, z], trim, { sides: 6 }); // prettier-ignore
};
/** A veranda: pointed arches in front of a dark wall, along x, open to +z; floors one above the other */
export const veranda = (b, long, deep, heights, bays, [x, y, z], { stone, trim }) => {
  const wide = long / bays,
    front = z + deep / 2;
  let up = y;
  for (const high of heights) {
    const line = archLine(wide * 0.72, high * 0.46, high * 0.32);
    b.box(
      [long, high, 0.3],
      [x, up, z - deep / 2],
      stone.map((c) => c * 0.3),
    );
    for (let i = 0; i < bays; i++) {
      const px = x + (i + 0.5) * wide - long / 2,
        put = (from, to, low, top, colour = stone) => b.quad([[px + from, up + low, front], [px + to, up + low, front], [px + to, up + top, front], [px + from, up + top, front]], colour); // prettier-ignore
      put(-wide / 2, line[0][0], 0, high);
      put(line.at(-1)[0], wide / 2, 0, high);
      put(line[0][0], line.at(-1)[0], 0, high * 0.17, trim);
      for (let k = 1; k < line.length - 2; k++) {
        const [[ax, ay], [bx, by]] = [line[k], line[k + 1]];
        b.quad(
          [
            [px + ax, up + ay, front],
            [px + bx, up + by, front],
            [px + bx, up + high, front],
            [px + ax, up + high, front],
          ],
          stone,
        );
        b.quad([[px + ax, up + ay, front - 0.9], [px + ax, up + ay, front], [px + bx, up + by, front], [px + bx, up + by, front - 0.9]], trim); // prettier-ignore
        const [ox, oy] = [1.12, 0.35];
        b.quad([[px + ax, up + ay, front + 0.08], [px + ax * ox, up + ay + oy, front + 0.08], [px + bx * ox, up + by + oy, front + 0.08], [px + bx, up + by, front + 0.08]], trim); // prettier-ignore
      }
      b.round([[0.34, 0], [0.34, 0.3], [0.2, 0.45], [0.2, high * 0.44], [0.36, high * 0.48]], [px - wide / 2, up, front + 0.12], trim, { sides: 6 }); // prettier-ignore
    }
    up += high;
    b.box([long + 0.4, 0.4, deep + 0.7], [x, up - 0.3, z], trim);
  }
  return up;
};
/** A clock on a wall that looks to +z */
export const clock = (b, radius, [x, y, z], turn = 0) => {
  const at = (r, k, out) => [x + Math.cos((k / 24) * 2 * Math.PI) * r, y + Math.sin((k / 24) * 2 * Math.PI) * r, z + out];
  for (let k = 0; k < 24; k++) {
    b.quad([[x, y, z + 0.1], at(radius, k, 0.1), at(radius, k + 1, 0.1), at(radius, k + 1, 0.1)], [0.72, 0.7, 0.62]);
    b.quad(
      [at(radius, k, 0.16), at(radius * 1.14, k, 0.16), at(radius * 1.14, k + 1, 0.16), at(radius, k + 1, 0.16)],
      [0.05, 0.05, 0.05],
    );
  }
  for (const [long, angle] of [
    [0.55, 1.1 + turn],
    [0.8, -0.6 + turn],
  ]) {
    const [dx, dy] = [Math.sin(angle) * radius * long, Math.cos(angle) * radius * long],
      [ox, oy] = [Math.cos(angle) * radius * 0.05, -Math.sin(angle) * radius * 0.05];
    b.quad([[x - ox, y - oy, z + 0.2], [x + ox, y + oy, z + 0.2], [x + dx + ox, y + dy + oy, z + 0.2], [x + dx - ox, y + dy - oy, z + 0.2]], [0.03, 0.03, 0.03]); // prettier-ignore
  }
};
/** The same thing at places along a line */
export const along = (from, to, count, put) => {
  for (let i = 0; i < count; i++) put(...[0, 1].map((k) => between(from[k], to[k], count > 1 ? i / (count - 1) : 0.5)), i);
};
