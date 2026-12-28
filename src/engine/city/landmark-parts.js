import { ARCHES, GLOW, HALL, STONE, makeBuilder } from './landmark-builder.js';

/* Parts that many landmarks are made of. b is a builder (see landmark-builder.js); places are in its metres, y up */

export const GOLD = [0.78, 0.5, 0.11],
  MARBLE = [0.74, 0.72, 0.68],
  LAWN = [0.085, 0.17, 0.045];

/** Outlines to turn around: [radius, height], from the bottom to the top */
const DOMES = {
  half: [[1, 0], [0.99, 0.18], [0.92, 0.42], [0.78, 0.66], [0.56, 0.85], [0.28, 0.97], [0, 1]],
  onion: [[0.86, 0], [0.97, 0.08], [1.05, 0.2], [1.05, 0.32], [0.94, 0.47], [0.72, 0.62], [0.42, 0.77], [0.18, 0.88], [0.05, 0.97], [0.05, 1.06], [0.11, 1.11], [0.04, 1.17], [0, 1.3]],
  pointed: [[1, 0], [0.98, 0.22], [0.84, 0.5], [0.58, 0.75], [0.26, 0.92], [0.05, 1], [0.05, 1.1], [0.1, 1.14], [0, 1.28]],
  bell: [[1, 0], [0.99, 0.06], [0.9, 0.12], [0.86, 0.22], [0.78, 0.36], [0.6, 0.48], [0.38, 0.56], [0.24, 0.62], [0.18, 0.7], [0.12, 0.8], [0.05, 0.92], [0, 1]],
}; // prettier-ignore
const smoothed = (rows) =>
  rows.slice(1).flatMap(([r, h], i) => {
    const [before, from, after] = [rows[Math.max(0, i - 1)], rows[i], rows[Math.min(rows.length - 1, i + 2)]];
    const at = (k, t) => {
      const [p0, p1, p2, p3] = [before[k], from[k], [r, h][k], after[k]];
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3);
    };
    return [...(i ? [] : [from]), [Math.max(0, at(0, 0.5)), at(1, 0.5)], [r, h]];
  });
const ROUND_DOMES = Object.fromEntries(Object.entries(DOMES).map(([kind, rows]) => [kind, smoothed(rows)]));
export const dome = (b, radius, height, at, colour, { kind = 'half', sides = 24 } = {}) =>
  b.round(
    (radius > 3 ? ROUND_DOMES : DOMES)[kind].map(([r, h]) => [r * radius, h * height]),
    at,
    colour,
    { sides },
  );

/** A pavilion on thin columns with a dome, as on palaces and gates */
export const chhatri = (
  b,
  radius,
  height,
  [x, y, z],
  colour,
  { dome: domeColour = colour, columns = 8, kind = 'onion' } = {},
) => {
  b.round([[radius * 1.12, 0], [radius * 1.12, height * 0.06]], [x, y, z], colour, { sides: columns }); // prettier-ignore
  for (let i = 0; i < columns; i++) {
    const angle = ((i + 0.5) / columns) * 2 * Math.PI,
      [px, pz] = [x + Math.cos(angle) * radius * 0.92, z + Math.sin(angle) * radius * 0.92];
    b.round([[radius * 0.09, 0], [radius * 0.09, height * 0.5]], [px, y, pz], colour, { sides: 5 }); // prettier-ignore
  }
  b.round([[radius * 0.98, 0.5], [radius * 1.3, 0.5], [radius * 1.3, 0.56], [radius * 0.98, 0.62]].map(([r, h]) => [r, h * height]), [x, y, z], colour, { sides: columns }); // prettier-ignore
  dome(b, radius * 0.95, height * 0.36, [x, y + height * 0.62, z], domeColour, { kind, sides: 14 });
};
/** A round tower with balconies: storeys is how many */
export const minaret = (
  b,
  radius,
  height,
  [x, y, z],
  colour,
  { storeys = 3, top = colour, narrower = 0.75, cap = true, sides = 14 } = {},
) => {
  const profile = [];
  for (let i = 0; i < storeys; i++) {
    const [low, high] = [i / storeys, (i + 1) / storeys],
      at = (share) => radius * (1 - (1 - narrower) * share);
    profile.push([at(low), low * height], [at(high), high * height - radius * 0.5]);
    profile.push(
      [at(high) * 1.45, high * height - radius * 0.12],
      [at(high) * 1.45, high * height + radius * 0.12],
      [at(high), high * height + radius * 0.14],
    );
  }
  b.round(profile, [x, y, z], colour, { sides });
  if (cap) chhatri(b, radius * narrower * 0.95, radius * 3.4, [x, y + height, z], colour, { dome: top, columns: 6 });
};
/** Points of an ellipse, turned in the plane by the builder */
export const oval = (width, depth, corners = 40, x = 0, z = 0) =>
  Array.from({ length: corners }, (_, i) => {
    const angle = (i / corners) * 2 * Math.PI;
    return [x + (Math.cos(angle) * width) / 2, z + (Math.sin(angle) * depth) / 2];
  });
/** A round bar from one place to another, thinner or thicker at its end */
export const strut = (b, from, to, radius, end, colour, sides = 6) => {
  const ahead = to.map((value, i) => value - from[i]),
    length = Math.hypot(...ahead),
    d = ahead.map((value) => value / length),
    flat = Math.hypot(d[0], d[2]),
    right = flat > 0.01 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0],
    up = [d[1] * right[2] - d[2] * right[1], d[2] * right[0] - d[0] * right[2], d[0] * right[1] - d[1] * right[0]],
    out = (angle) => right.map((value, i) => value * Math.cos(angle) + up[i] * Math.sin(angle)),
    at = (place, normal, size) => place.map((value, i) => value + normal[i] * size);
  for (let i = 0; i < sides; i++) {
    const [n, m] = [i, i + 1].map((k) => out((k / sides) * 2 * Math.PI));
    b.quad([at(from, n, radius), at(from, m, radius), at(to, m, end), at(to, n, end)], colour, { smooth: [n, m, m, n] });
  }
};
/** A closed corridor on the way to a plane or between two halls. from and to: [x, z, height of the floor] */
export const corridor = (b, from, to, colour, { width = 3, tall = 2.9, wall = GLOW, glass = [0.1, 0.14, 0.17] } = {}) => {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]],
    length = Math.hypot(dx, dz),
    [ax, az] = [(-dz / length) * (width / 2), (dx / length) * (width / 2)],
    at = ([x, z, floor], side, up, wider = 1) => [x + ax * side * wider, floor + up, z + az * side * wider],
    bays = Math.max(1, Math.round(length / (wall == HALL ? 6 : 2.4)));
  for (const side of [-1, 1]) {
    const [p, q] = side > 0 ? [from, to] : [to, from],
      band = (low, high, tint, look) =>
        b.quad([at(p, side, low), at(q, side, low), at(q, side, high), at(p, side, high)], tint, look);
    band(0, tall * 0.34, colour);
    band(tall * 0.34, tall * 0.8, glass, { wall, across: bays });
    band(tall * 0.8, tall, colour);
  }
  for (const [up, isRoof] of [
    [0, false],
    [tall, true],
  ]) {
    // prettier-ignore
    const wide = isRoof ? 1.12 : 1;
    b.quad([at(from, -1, up, wide), at(to, -1, up, wide), at(to, 1, up, wide), at(from, 1, up, wide)], colour);
  }
  for (const [end, other] of [
    [from, to],
    [to, from],
  ])
    // prettier-ignore
    b.quad([at(end, -1, 0), at(end, 1, 0), at(end, 1, tall), at(end, -1, tall)], end == from || other ? [0.08, 0.08, 0.085] : colour);
};
const isWithin = (share, parts) => parts.some(([from, to]) => share >= from && share < to);
/**
 * A stadium around an oval field. field and outside: [width, depth]. seats: colours of the blocks one after the other. roof: { colour,
 * parts: shares of the way round that have one, [from, to], reach: how far in, from 0 to 1 }
 */
export const stadium = (
  b,
  { field, outside, height, seats, colour = MARBLE, roof, grass = LAWN, tiers = 2, wall = ARCHES, pitch },
) => {
  const count = 72,
    ring = (share, up) => {
      const [width, depth] = [0, 1].map((k) => field[k] + (outside[k] - field[k]) * share);
      return Array.from({ length: count + 1 }, (_, i) => {
        const angle = (i / count) * 2 * Math.PI;
        return [(Math.cos(angle) * width) / 2, up, (Math.sin(angle) * depth) / 2];
      });
    };
  // mown in stripes, a line around it, the pitch in the middle
  for (let i = 0; i < 14; i++) {
    const [from, to] = [i / 7 - 1, (i + 1) / 7 - 1].map((share) => (share * field[0]) / 2),
      half = (x) => Math.sqrt(Math.max(0, 1 - ((2 * x) / field[0]) ** 2)) * (field[1] / 2);
    for (let k = 0; k < 4; k++) {
      const [x, end] = [from + ((to - from) * k) / 4, from + ((to - from) * (k + 1)) / 4];
      b.quad([[x, 0.3, half(x)], [end, 0.3, half(end)], [end, 0.3, -half(end)], [x, 0.3, -half(x)]], grass.map((c) => c * (i % 2 ? 1.18 : 0.88))); // prettier-ignore
    }
  }
  const line = [0.94, 0.95].map((size) => oval(field[0] * size, field[1] * size, 48).map(([x, z]) => [x, 0.36, z]));
  for (let i = 0; i < 48; i++) b.quad([line[0][(i + 1) % 48], line[0][i], line[1][i], line[1][(i + 1) % 48]], [0.7, 0.7, 0.68]);
  if (pitch) b.box([3.2, 0.12, 21], [0, 0.32, 0], pitch);
  const strip = (inner, outer, colourAt, share = () => true) => {
    for (let i = 0; i < count; i++) if (share(i / count)) b.quad([inner[i + 1], inner[i], outer[i], outer[i + 1]], colourAt(i));
  };
  for (let tier = 0; tier < tiers; tier++) {
    // rows of seats in blocks, with stairs between them; people sit on some
    const [from, to] = [tier / tiers, (tier + 0.94) / tiers],
      [low, high] = [1.4 + (height - 3) * from * 1.02, 1 + (height - 2) * to],
      ROWS = 7,
      row = (k, up = 0) => ring(0.06 + (from + ((to - from) * k) / ROWS) * 0.86, low + ((high - low) * k) / ROWS + up);
    for (let k = 0; k < ROWS; k++) {
      const rise = (high - low) / ROWS,
        [front, back] = [row(k, rise * 0.5), row(k + 1, -rise * 0.5)],
        shade = k % 2 ? 0.86 : 1.06,
        at = (i) => (i % 6 == 0 ? [0.42, 0.41, 0.39] : seats[(Math.floor(i / 6) + tier) % seats.length]).map((c) => c * shade);
      strip(front, back, at);
      strip(row(k, -rise * 0.5), front, (i) => at(i).map((c) => c * 0.6));
    }
    strip(ring(0.06 + from * 0.86, low - 1.4), ring(0.06 + from * 0.86, low + 0.6), () => [0.5, 0.49, 0.46]);
  }
  const top = ring(1, height),
    inside = ring(0.9, height - 1.6);
  // outside: open floors one above the other behind leaning columns
  const floors = Math.max(1, Math.round(height / 6)),
    deep = ring(0.93, 0);
  for (let i = 0; i < count; i++) {
    b.quad([deep[i + 1], deep[i], [deep[i][0], height - 1, deep[i][2]], [deep[i + 1][0], height - 1, deep[i + 1][2]]], colour.map((c) => c * 0.5), { wall, across: 1, up: floors }); // prettier-ignore
    b.quad([inside[i + 1], inside[i], top[i], top[i + 1]], colour);
  }
  for (let floor = 1; floor <= floors; floor++) {
    const y = (floor * height) / floors,
      [near, far] = [ring(1.01, y), ring(0.92, y)],
      lip = ring(1.01, y - 1.5),
      under = ring(0.92, y - 1.5);
    strip(far, near, () => colour);
    strip(near, lip, () => colour);
    strip(lip, under, () => colour.map((c) => c * 0.6));
  }
  for (let i = 0; i < count; i += 2) {
    const [[x, , z], [px, , pz]] = [ring(1.035, 0)[i], ring(0.99, height)[i]];
    strut(b, [x, 0, z], [px, height, pz], 0.62, 0.4, colour, 4);
  }
  if (!roof) return;
  // cloth in folds between beams that reach in from columns
  const reach = 1 - (roof.reach ?? 0.7),
    rise = roof.rise ?? 9,
    parts = roof.parts ?? [[0, 1]],
    edge = ring(1.03, height + 5),
    middle = ring((1.03 + reach) / 2, height + 5 + rise * 0.66),
    inner = ring(reach, height + rise),
    fold = (row, i) => (i % 3 ? row[i] : [row[i][0], row[i][1] + 1.5, row[i][2]]);
  for (let i = 0; i < count; i++) {
    if (!isWithin(i / count, parts)) continue;
    for (const [near, far] of [[edge, middle], [middle, inner]]) // prettier-ignore
      b.quad([fold(near, i), fold(near, i + 1), fold(far, i + 1), fold(far, i)], roof.colour.map((c) => c * (i % 3 == 1 ? 0.95 : 1))); // prettier-ignore
    if (i % 3) continue;
    const [e, m, n] = [edge, middle, inner].map((row) => row[i]),
      steel = [0.5, 0.51, 0.52];
    strut(b, [e[0], height - 1, e[2]], [e[0], e[1] + 6, e[2]], 0.45, 0.35, steel, 5);
    strut(b, [e[0], e[1] + 0.9, e[2]], [m[0], m[1] + 0.9, m[2]], 0.3, 0.3, steel, 4);
    strut(b, [m[0], m[1] + 0.9, m[2]], [n[0], n[1] + 0.9, n[2]], 0.3, 0.2, steel, 4);
    strut(b, [e[0], e[1] + 6, e[2]], [m[0], m[1] + 1.4, m[2]], 0.12, 0.12, steel, 3);
    strut(b, [e[0], e[1] + 6, e[2]], [n[0], n[1] + 1.4, n[2]], 0.12, 0.12, steel, 3);
  }
};
/** Lamps on masts, around a field: at an oval of this size */
export const floodlights = (b, size, height, count = 4) => {
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5) / count) * 2 * Math.PI,
      [x, z] = [(Math.cos(angle) * size[0]) / 2, (Math.sin(angle) * size[1]) / 2];
    b.tier([1.6, 1.6], [0.8, 0.8], height, [x, 0, z], [0.55, 0.56, 0.57]);
    const turn = Math.atan2(-x, -z);
    for (let row = 0; row < 5; row++)
      for (const side of [-3, -1.8, -0.6, 0.6, 1.8, 3])
        b.round([[0.2, 0], [0.5, 0.35], [0.5, 0.75], [0, 0.8]], [x + Math.cos(turn) * side, height + row * 1.25, z - Math.sin(turn) * side], [0.85, 0.85, 0.8], { sides: 6 }); // prettier-ignore
    for (const side of [-2.4, 0, 2.4]) strut(b, [x + Math.cos(turn) * side, height - 1, z - Math.sin(turn) * side], [x + Math.cos(turn) * side, height + 6.2, z - Math.sin(turn) * side], 0.12, 0.12, [0.4, 0.41, 0.42], 4); // prettier-ignore
    strut(b, [x - Math.cos(turn) * 3.4, height - 0.4, z + Math.sin(turn) * 3.4], [x + Math.cos(turn) * 3.4, height - 0.4, z - Math.sin(turn) * 3.4], 0.2, 0.2, [0.4, 0.41, 0.42], 4); // prettier-ignore
  }
};
/** Outlines around 0, 0 */
export const rectangle = (width, depth) => [[-width / 2, -depth / 2], [width / 2, -depth / 2], [width / 2, depth / 2], [-width / 2, depth / 2]]; // prettier-ignore
/** An outline as it is on the map, seen from the middle of a landmark at { x, z, angle } */
export const fromMap = (points, { x, z, angle = 0 }) => {
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  return points.map(([px, pz]) => [(px - x) * cosine + (pz - z) * sine, (pz - z) * cosine - (px - x) * sine]);
};

/**
 * Puts the landmarks of a city together. Each: { x, z, angle, room: [width, depth] around it where no plain houses are, isClear: no trees
 * either, boxes: [[x, z, width, depth, height]] for its shadow, in its own metres, make: (b) => …,
 * trees: [[x, z, kind, height]], people: [[x, z, y, angle]], see gardens.js }
 */
export const landmarkSet = (list) => {
  const rooms = [],
    clearings = [],
    boxes = [],
    trees = [],
    people = [];
  for (const { x, z, angle = 0, room, isClear, boxes: own = [], trees: planted = [], people: visitors = [] } of list) {
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)],
      placed = (px, pz) => ({ x: x + px * cosine - pz * sine, z: z + px * sine + pz * cosine });
    for (const [px, pz, kind, high] of planted) trees.push({ ...placed(px, pz), kind, high });
    for (const [px, pz, y, turn] of visitors) people.push({ kind: 'person', ...placed(px, pz), y, angle: turn });
    if (room) rooms.push({ x, z, width: room[0], depth: room[1], angle });
    if (isClear) clearings.push([x, z, Math.hypot(...room) / 2]);
    for (const [bx, bz, width, depth, height] of own)
      boxes.push([x + bx * cosine - bz * sine, z + bx * sine + bz * cosine, width, depth, angle, height]);
  }
  const buildings = list.map(({ x, z, angle = 0, make }) => () => {
    const b = makeBuilder(STONE);
    b.moveTo(x, z, angle);
    make(b);
    return b.finish();
  });
  return { buildings, rooms, clearings, boxes, trees, people };
};
