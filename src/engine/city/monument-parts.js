import { between, grown, level, rim } from './airport-parts.js';
import { GILDED, STONE } from './landmark-builder.js';
import { GOLD } from './landmark-parts.js';

/* What palaces, tombs and mosques are made of. b is a builder (see landmark-builder.js). Walls look along z, places are in metres, y up */

/** From the left foot of an arch over its top to the right one, around x = 0. kind: 'pointed', 'round', or 'cusped' with small bows */
export const archLine = (open, spring, rise, kind = 'pointed') => {
  const steps = kind == 'cusped' ? 28 : 12;
  const curve = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / steps),
      up = kind == 'round' ? Math.sin(angle) : 1 - Math.abs(Math.cos(angle)) ** 1.75,
      bow = kind == 'cusped' ? 1 - 0.13 * Math.abs(Math.sin((i / steps) * Math.PI * 7)) : 1;
    return [(Math.cos(angle) * open * bow) / 2, spring + up * rise * (kind == 'cusped' ? 0.87 + 0.13 * bow : 1)];
  });
  return [[-open / 2, 0], ...curve, [open / 2, 0]];
};

const darker = (colour, by) => colour.map((c) => c * by);
/** Fills a wall of this width and height around an arch, at z. side: 1 looks to +z */
const aroundArch = (b, line, wide, high, [x, y, z], colour, look, side = 1) => {
  const put = (corners) => {
    const placed = corners.map(([px, py]) => [x + px, y + py, z]);
    b.quad(side > 0 ? placed : [placed[1], placed[0], placed[3], placed[2]], colour, look);
  };
  const open = line.at(-1)[0];
  for (const end of [-1, 1]) {
    const [from, to] = end < 0 ? [-wide / 2, -open] : [open, wide / 2];
    if (to - from > 0.01) put([[from, 0], [to, 0], [to, high], [from, high]]); // prettier-ignore
  }
  for (let i = 1; i < line.length - 2; i++) {
    const [[ax, ay], [bx, by]] = [line[i], line[i + 1]];
    if (Math.abs(bx - ax) > 0.001) put([[ax, ay], [bx, by], [bx, high], [ax, high]]); // prettier-ignore
  }
};
/** The inside of an arch: how thick the wall is */
const throughArch = (b, line, deep, [x, y, z], colour) => {
  for (let i = 0; i < line.length - 1; i++) {
    const [[ax, ay], [bx, by]] = [line[i], line[i + 1]];
    b.quad([[x + ax, y + ay, z - deep], [x + ax, y + ay, z], [x + bx, y + by, z], [x + bx, y + by, z - deep]], colour); // prettier-ignore
  }
};
/** A flat band that follows an arch, a little in front of the wall */
const bandOf = (b, line, broad, [x, y, z], colour) => {
  const middle = line[Math.floor(line.length / 2)][1] * 0.55;
  const out = line.map(([px, py], i) => {
    if (i == 0 || i == line.length - 1) return [px + Math.sign(px) * broad, py];
    const [dx, dy] = [px, py - Math.min(py, middle)],
      long = Math.hypot(dx, dy) || 1;
    return [px + (dx / long) * broad, py + (dy / long) * broad];
  });
  for (let i = 0; i < line.length - 1; i++) {
    const at = ([px, py]) => [x + px, y + py, z];
    b.quad([at(line[i + 1]), at(line[i]), at(out[i]), at(out[i + 1])], colour);
  }
};
const fillArch = (b, line, [x, y, z], colour, look) => {
  const half = Math.floor(line.length / 2);
  for (let i = 0; i < half; i++) {
    const [p, q, r, s] = [line[i], line[line.length - 1 - i], line[line.length - 2 - i], line[i + 1]];
    b.quad([p, q, r, s].map(([px, py]) => [x + px, y + py, z]), colour, look); // prettier-ignore
  }
};

/**
 * A high front with a deep niche, as on the gates and tombs of the Mughals: a frame of trim around it, a door in its back wall.
 * thick: of the whole front, deep: of the niche. isOpen: one can look through it. door: [width, spring, rise] or false
 */
export const portal = (
  b,
  // prettier-ignore
  {
    wide, high, thick = 4, deep = 2.4, open, spring, rise, at, colour, trim, kind = 'pointed', wall, isOpen = false, frame = 0.45,
    door = [open * 0.42, spring * 0.42, rise * 0.4], back = STONE, inside = darker(colour, 0.8),
  },
) => {
  const [x, y, z] = at,
    front = z + thick / 2,
    line = archLine(open, spring, rise, kind),
    look = { wall };
  aroundArch(b, line, wide, high, [x, y, front], colour, look);
  throughArch(b, line, isOpen ? thick : deep, [x, y, front], inside);
  if (isOpen) aroundArch(b, line, wide, high, [x, y, front - thick], colour, look, -1);
  else {
    fillArch(b, line, [x, y, front - deep], inside, { wall: back, across: 3, up: 1 });
    if (door) {
      const small = archLine(door[0], door[1], door[2], kind);
      fillArch(b, small, [x, y, front - deep + 0.06], [0.035, 0.03, 0.028]);
      if (trim) bandOf(b, small, door[0] * 0.08, [x, y, front - deep + 0.09], trim);
    }
    b.quad([[x + wide / 2, y, z - thick / 2], [x - wide / 2, y, z - thick / 2], [x - wide / 2, y + high, z - thick / 2], [x + wide / 2, y + high, z - thick / 2]], colour); // prettier-ignore
  }
  for (const side of [-1, 1]) {
    const [p, q] = side > 0 ? [front, z - thick / 2] : [z - thick / 2, front],
      px = x + (side * wide) / 2;
    b.quad([[px, y, p], [px, y, q], [px, y + high, q], [px, y + high, p]], colour, look); // prettier-ignore
  }
  b.quad([[x - wide / 2, y + high, front], [x + wide / 2, y + high, front], [x + wide / 2, y + high, z - thick / 2], [x - wide / 2, y + high, z - thick / 2]], darker(colour, 0.95)); // prettier-ignore
  if (!trim || !frame) return;
  const inset = (wide - open) * 0.16;
  bandOf(b, line, frame, [x, y, front + 0.07], trim);
  for (const side of [-1, 1])
    b.box([frame, high - inset, 0.16], [x + side * (wide / 2 - inset - frame / 2), y, front + 0.04], trim);
  b.box([wide - inset * 2, frame, 0.16], [x, y + high - inset - frame, front + 0.04], trim);
};

/**
 * A row of real arches along x, open to +z. roof: the slab above it, how thick. isOpen: no wall behind it. columns: round ones instead of
 * piers, with this radius. hasEnds: walls at its left and right end
 */
export const arcade = (
  b,
  {
    long,
    high,
    deep,
    bays,
    at,
    colour,
    trim,
    kind = 'pointed',
    share = 0.74,
    spring = 0.5,
    rise = 0.3,
    isOpen,
    roof = 0.5,
    columns,
    hasEnds = true,
  },
) => {
  const [x, y, z] = at,
    wide = long / bays,
    front = z + deep / 2,
    line = archLine(wide * (columns ? 0.96 : share), high * spring, high * rise, kind),
    thick = columns ? columns * 1.7 : Math.min(1, deep * 0.4),
    fronts = isOpen ? [front, z - deep / 2 + thick] : [front];
  for (let i = 0; i < bays; i++) {
    const px = x + (i + 0.5) * wide - long / 2;
    for (const pz of fronts) {
      if (columns) {
        // only from where the arch begins to bend
        const upper = line.slice(1, -1).map(([ax, ay]) => [ax, ay - high * spring]);
        aroundArch(b, [upper[0], ...upper, upper.at(-1)], wide, high * (1 - spring), [px, y + high * spring, pz], colour);
        aroundArch(b, [upper[0], ...upper, upper.at(-1)], wide, high * (1 - spring), [px, y + high * spring, pz - thick], colour, {}, -1); // prettier-ignore
        throughArch(b, upper, thick, [px, y + high * spring, pz], darker(colour, 0.85));
      } else {
        aroundArch(b, line, wide, high, [px, y, pz], colour);
        throughArch(b, line, thick, [px, y, pz], darker(colour, 0.8));
        if (isOpen) aroundArch(b, line, wide, high, [px, y, pz - thick], colour, {}, -1);
      }
      if (trim) bandOf(b, line, wide * 0.035, [px, y, pz + 0.04], trim);
    }
  }
  if (columns)
    for (let i = 0; i <= bays; i++)
      for (const pz of fronts) column(b, [x + i * wide - long / 2, y, pz - thick / 2], high * spring, columns, colour);
  if (!isOpen) b.box([long, high, 0.4], [x, y, z - deep / 2 + 0.2], darker(colour, 0.42));
  if (hasEnds) for (const side of [-1, 1]) b.box([0.5, high, deep], [x + (side * (long - 0.5)) / 2, y, z], colour);
  if (roof) b.box([long + 0.6, roof, deep + 0.8], [x, y + high, z], trim ?? colour, {}, darker(colour, 0.85));
};

/** A column with a foot and a head */
export const column = (b, at, high, radius, colour, sides = 12) =>
  b.round([[radius * 1.5, 0], [radius * 1.5, radius * 0.5], [radius * 1.08, radius * 0.9], [radius, radius * 1.2], [radius * 0.86, high - radius * 1.7], [radius * 1.1, high - radius * 1.4], [radius * 1.45, high - radius * 0.5], [radius * 1.45, high]], at, colour, { sides }); // prettier-ignore

/** Eaves that slope down on brackets around an outline: the chhajja */
export const eaves = (b, outline, y, colour, { out = 1.6, drop = 0.6, every = 0 } = {}) => {
  rim(b, outline, y, [[0, -0.25], [out, -drop - 0.12], [out, -drop], [0, 0.25]], colour); // prettier-ignore
  if (!every) return;
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length],
      long = Math.hypot(bx - ax, bz - az),
      count = Math.floor(long / every),
      [nx, nz] = outwardsOf(outline, i);
    for (let k = 0; k < count; k++) {
      const share = (k + 0.5) / count,
        [px, pz] = [between(ax, bx, share), between(az, bz, share)],
        [tx, tz] = [((bx - ax) / long) * 0.13, ((bz - az) / long) * 0.13],
        [ex, ez] = [px + nx * out * 0.75, pz + nz * out * 0.75];
      for (const side of [-1, 1]) {
        const [sx, sz] = [tx * side, tz * side];
        b.quad([[px + sx, y - 1.5, pz + sz], [ex + sx, y - drop - 0.05, ez + sz], [ex + sx, y - drop + 0.1, ez + sz], [px + sx, y - 0.1, pz + sz]], colour); // prettier-ignore
      }
      b.quad([[px - tx, y - 1.5, pz - tz], [px + tx, y - 1.5, pz + tz], [ex + tx, y - drop - 0.05, ez + tz], [ex - tx, y - drop - 0.05, ez - tz]], colour); // prettier-ignore
    }
  });
};
const areaOf = (outline) =>
  outline.reduce((sum, [x, z], i) => {
    const [nx, nz] = outline[(i + 1) % outline.length];
    return sum + x * nz - nx * z;
  }, 0);
const outwardsOf = (outline, i) => {
  const [ax, az] = outline[i],
    [bx, bz] = outline[(i + 1) % outline.length],
    long = Math.hypot(bx - ax, bz - az) || 1,
    turn = areaOf(outline) > 0 ? 1 : -1;
  return [((bz - az) / long) * turn, (-(bx - ax) / long) * turn];
};

/** Battlements like leaves, on every edge of an outline. isLine: it does not close */
export const merlons = (b, outline, y, colour, { high = 1.5, every = 1.7, isLine = false } = {}) => {
  const count = outline.length - (isLine ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const [[ax, az], [bx, bz]] = [outline[i], outline[(i + 1) % outline.length]],
      long = Math.hypot(bx - ax, bz - az),
      number = Math.max(1, Math.round(long / every)),
      at = (share, up) => [between(ax, bx, share), y + up * high, between(az, bz, share)];
    b.quad([at(0, 0), at(1, 0), at(1, 0.3), at(0, 0.3)], colour);
    for (let k = 0; k < number; k++) {
      const [l, r, m] = [0.12, 0.88, 0.5].map((part) => (k + part) / number);
      b.quad([at(l, 0.3), at(r, 0.3), at(r, 0.72), at(l, 0.72)], colour);
      b.quad([at(l, 0.72), at(r, 0.72), at(m, 1), at(l, 0.72)], colour);
    }
  }
};

const BULB = [[0.8, 0], [0.86, 0.035], [0.95, 0.1], [1.02, 0.18], [1.05, 0.26], [1.04, 0.34], [0.99, 0.43], [0.9, 0.52], [0.77, 0.61], [0.61, 0.7], [0.44, 0.78], [0.28, 0.85], [0.15, 0.92], [0.06, 1]], // prettier-ignore
  LOW = [[1, 0], [0.995, 0.12], [0.97, 0.26], [0.92, 0.41], [0.84, 0.56], [0.72, 0.7], [0.57, 0.82], [0.38, 0.92], [0.18, 0.98], [0.05, 1]]; // prettier-ignore
/** A dome with leaves around its top and a gilded finial. isLow: half round instead of like an onion. look: { wall, windows } */
export const bulb = (
  b,
  radius,
  high,
  at,
  colour,
  { isLow = false, sides = 30, look = {}, finial = radius * 0.42, crown = colour } = {},
) => {
  const [x, y, z] = at,
    profile = (isLow ? LOW : BULB).map(([r, h]) => [r * radius, h * high]);
  b.round(profile, at, colour, { sides, ...look });
  b.round([[radius * 0.3, high * 0.87], [radius * 0.34, high * 0.9], [radius * 0.17, high * 0.97], [radius * 0.07, high * 1.02]], at, crown, { sides: 12 }); // prettier-ignore
  if (finial)
    b.round([[0.1, 0], [0.09, 0.2], [0.26, 0.32], [0.09, 0.45], [0.19, 0.55], [0.07, 0.66], [0.03, 1], [0, 1.02]].map(([r, h]) => [r * finial, h * finial]), [x, y + high, z], GOLD, { sides: 8, wall: GILDED }); // prettier-ignore
};

/** Steps down towards +z, from this height to the ground */
export const flight = (b, wide, high, [x, y, z], colour, { going = 0.4, rise = 0.25, splay = 0 } = {}) => {
  const count = Math.max(2, Math.round(high / rise));
  for (let i = 0; i < count; i++) {
    const up = high * (1 - (i + 1) / (count + 1)),
      long = wide + i * splay * 2;
    b.box([long, up, going], [x, y, z + (i + 0.5) * going], i % 2 ? darker(colour, 0.93) : colour);
  }
};
/** A low wall of small posts */
export const balustrade = (b, [ax, az], [bx, bz], y, colour, { high = 1.1, every = 0.9 } = {}) => {
  const long = Math.hypot(bx - ax, bz - az),
    count = Math.max(1, Math.round(long / every)),
    line = [[ax, az], [bx, bz]]; // prettier-ignore
  for (const [low, up] of [
    [0, 0.14],
    [high - 0.18, high],
  ])
    b.quad([[ax, y + low, az], [bx, y + low, bz], [bx, y + up, bz], [ax, y + up, az]], colour); // prettier-ignore
  for (let i = 0; i <= count; i++) {
    const [px, pz] = [0, 1].map((k) => between(line[0][k], line[1][k], i / count));
    b.round([[0.13, 0], [0.13, high - 0.16]], [px, y, pz], colour, { sides: 4 }); // prettier-ignore
  }
};
/** A pond with a stone edge */
export const pond = (b, outline, y, edge, { deep = 0.35, wide = 0.8, colour = [0.03, 0.075, 0.075], wall } = {}) => {
  rim(b, grown(outline, wide), 0, [[0, 0], [0, y + deep], [-wide, y + deep], [-wide, y]], edge); // prettier-ignore
  level(b, outline, y, colour, { wall });
  return outline;
};

/** Round, with ribs: a fluted tower or a ribbed dome. colours: of the ribs one after the other. depth: share of the radius between them */
export const ribbed = (b, profile, [x, y, z], colours, { ribs = 24, depth = 0.08, wall } = {}) => {
  const count = ribs * 2,
    at = ([radius, height], i) => {
      const angle = (i / count) * 2 * Math.PI,
        r = radius * (i % 2 ? 1 - depth : 1);
      return [x + Math.cos(angle) * r, y + height, z - Math.sin(angle) * r];
    };
  for (let i = 0; i < count; i++)
    for (let k = 1; k < profile.length; k++)
      b.quad([at(profile[k - 1], i), at(profile[k - 1], i + 1), at(profile[k], i + 1), at(profile[k], i)], colours[Math.floor(((i + 1) % count) / 2) % colours.length], { wall }); // prettier-ignore
};
/** The outline of a ribbed dome */
export const domeLine = (radius, high, isLow = false) => (isLow ? LOW : BULB).map(([r, h]) => [r * radius, h * high]);

/** Columns in a row with a beam on them. from, to: [x, z] */
export const colonnade = (b, from, to, { y, high, radius, every, colour, beam = radius * 2.4, sides = 10 }) => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]),
    count = Math.max(1, Math.round(long / every)),
    [ox, oz] = [((from[1] - to[1]) / long) * radius * 1.5, ((to[0] - from[0]) / long) * radius * 1.5];
  for (let i = 0; i <= count; i++) column(b, [between(from[0], to[0], i / count), y, between(from[1], to[1], i / count)], high, radius, colour, sides); // prettier-ignore
  b.walls([[from[0] + ox, from[1] + oz], [to[0] + ox, to[1] + oz], [to[0] - ox, to[1] - oz], [from[0] - ox, from[1] - oz]], y + high, beam, colour); // prettier-ignore
};

/** An open hall of the Mughals: arches on columns on all sides, wide eaves, pavilions on the corners */
export const hall = (
  b,
  {
    x,
    z,
    angle = 0,
    size,
    high,
    bays,
    colour,
    trim,
    roof = colour,
    plinth = 1,
    kind = 'cusped',
    columns = 0.3,
    chhatri,
    inner = 3.6,
  },
) => {
  b.moveTo(x, z, angle);
  b.box([size[0] + 3, plinth, size[1] + 3], [0, 0, 0], colour);
  for (let side = 0; side < 4; side++) {
    b.moveTo(x, z, angle + (side * Math.PI) / 2);
    const [long, away] = side % 2 ? [size[1], size[0]] : size,
      at = [0, plinth, away / 2 - inner / 2];
    arcade(b, { long, high, deep: inner, bays: bays[side % 2], at, colour, trim, kind, columns, roof: 0, hasEnds: false, spring: 0.55, rise: 0.27 }); // prettier-ignore
  }
  b.moveTo(x, z, angle);
  const outline = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [(sx * size[0]) / 2, (sz * size[1]) / 2]); // prettier-ignore
  eaves(b, outline, plinth + high, roof, { out: 1.9, drop: 0.7 });
  b.walls(outline, plinth + high, 1.5, roof);
  if (chhatri) for (const [cx, cz] of outline) chhatri(cx * (1 - 3.4 / size[0]), plinth + high + 1.5, cz * (1 - 3.4 / size[1]));
};
