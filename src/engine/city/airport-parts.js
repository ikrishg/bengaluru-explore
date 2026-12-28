import * as THREE from 'three';
import { ROAD } from './landmark-builder.js';
import { corridor } from './landmark-parts.js';

/* Parts that airports are made of. b is a builder (see landmark-builder.js); places are in its metres, y up */

const DARK = [0.25, 0.258, 0.268],
  TYRE = [0.03, 0.03, 0.03],
  RUBBER = [0.3, 0.31, 0.33],
  SOFT = 0.8; // corners that turn less than this (cosine) look round

export const between = (from, to, share) => from + (to - from) * share;
const minus = (p, q) => p.map((value, i) => value - q[i]);
const unit = (n) => {
  const length = Math.hypot(...n) || 1;
  return n.map((value) => value / length);
};
const cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];

/**
 * A curved sheet through rows of points [x, y, z], every row with as many. looks up when the points run to the east and the rows to the north.
 * isRing: the last point of a row is joined to the first. uvs: (row, point) => [u, v]
 */
export const sheet = (b, rows, colour, { wall, isRing = false, uvs } = {}) => {
  const long = rows[0].length,
    count = isRing ? long : long - 1,
    at = (j, i) => rows[j][isRing ? (i + long) % long : i],
    before = (i) => (isRing ? i - 1 : Math.max(0, i - 1)),
    after = (i) => (isRing ? i + 1 : Math.min(long - 1, i + 1));
  const normals = rows.map((row, j) =>
    row.map((_, i) =>
      unit(
        cross(
          minus(at(j, after(i)), at(j, before(i))),
          minus(at(Math.min(rows.length - 1, j + 1), i), at(Math.max(0, j - 1), i)),
        ),
      ),
    ),
  );
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < count; i++) {
      const ring = [[j - 1, i], [j - 1, i + 1], [j, i + 1], [j, i]]; // prettier-ignore
      b.quad(
        ring.map(([row, k]) => at(row, k)),
        colour,
        {
          wall,
          smooth: ring.map(([row, k]) => normals[row][k % long]),
          uvs: uvs && ring.map(([row, k]) => uvs(row, k)),
        },
      );
    }
};

/** Points of an outline so that its walls look outwards */
export const outwards = (outline) => {
  const area = outline.reduce((sum, [x, z], i) => {
    const [toX, toZ] = outline[(i + 1) % outline.length];
    return sum + x * toZ - toX * z;
  }, 0);
  return area > 0 ? outline.toReversed() : outline;
};
/** Which way is out at every corner: [x, z] for the edge before it, for the edge after it, and where an edge moved out by 1 has its corner */
const cornersOf = (points) => {
  const out = points.map(([x, z], i) => {
    const [toX, toZ] = points[(i + 1) % points.length];
    return unit([z - toZ, toX - x]);
  });
  return points.map((_, i) => {
    const [p, q] = [out[(i + points.length - 1) % points.length], out[i]],
      share = Math.max(0.35, 1 + p[0] * q[0] + p[1] * q[1]);
    return { p, q, isSoft: p[0] * q[0] + p[1] * q[1] > SOFT, miter: [(p[0] + q[0]) / share, (p[1] + q[1]) / share] };
  });
};
/** An outline with its walls moved outwards, or inwards when by is below 0. For small distances */
export const grown = (outline, by) => {
  const points = outwards(outline);
  return cornersOf(points).map(({ miter }, i) => [points[i][0] + miter[0] * by, points[i][1] + miter[1] * by]);
};
/** What runs around an outline, like the edge of a roof. profile: [metres outwards, metres up], from the bottom to the top. isOpen: a side is left out */
export const rim = (b, outline, y, profile, colour, { wall, isOpen } = {}) => {
  const points = outwards(outline),
    corners = cornersOf(points);
  const at = (i, [far, up]) => [points[i][0] + corners[i].miter[0] * far, y + up, points[i][1] + corners[i].miter[1] * far];
  points.forEach((point, i) => {
    const next = (i + 1) % points.length;
    if (isOpen?.(point, points[next])) return;
    const [from, to] = [
      corners[i].isSoft ? unit(corners[i].miter) : corners[i].q,
      corners[next].isSoft ? unit(corners[next].miter) : corners[next].p,
    ];
    profile.slice(1).forEach((high, k) => {
      const low = profile[k],
        [out, up] = unit([high[1] - low[1], low[0] - high[0]]),
        smooth = [from, to, to, from].map(([x, z]) => [x * out, up, z * out]);
      b.quad([at(i, low), at(next, low), at(next, high), at(i, high)], colour, { wall, smooth });
    });
  });
};
/** A level surface with this outline. isCeiling: it is seen from below */
export const level = (b, outline, y, colour, { wall, isCeiling = false, uv } = {}) => {
  const corners = outline.map(([x, z]) => new THREE.Vector2(x, z));
  for (const triangle of THREE.ShapeUtils.triangulateShape(corners, [])) {
    const [p, q, r] = triangle.map((i) => [outline[i][0], y, outline[i][1]]),
      looksUp = (q[2] - p[2]) * (r[0] - p[0]) > (q[0] - p[0]) * (r[2] - p[2]);
    b.quad(looksUp == !isCeiling ? [p, q, r, p] : [p, r, q, p], colour, { wall, uvs: uv && Array(4).fill(uv) });
  }
};
/** A flat roof with a rounded edge: thick metres, and that far over the walls */
export const flatRoof = (b, outline, y, colour, { thick = 1.6, over = 2.4, wall, edge = DARK, ceiling } = {}) => {
  const wide = grown(outline, over);
  rim(b, wide, y, [[-0.4, 0], [0.5, thick * 0.4], [0.4, thick * 0.8], [0, thick]], edge); // prettier-ignore
  level(b, wide, y + thick, colour, { wall });
  if (over > 1) level(b, wide, y, ceiling ?? edge, { isCeiling: true });
};

/** Asphalt or slabs under a roof, lit at night */
export const floorUnderRoof = (b, outline, y, { isPaved = false } = {}) =>
  level(b, outline, y, isPaved ? [0.44, 0.42, 0.39] : [0.13, 0.128, 0.126], { wall: ROAD, uv: [isPaved ? 250.5 : 50.5, 0] });
/** What is left of an outline on one side of a line from west to east */
export const cut = (outline, line, isSouth) =>
  outline.flatMap((p, i) => {
    const q = outline[(i + 1) % outline.length],
      [isIn, isNextIn] = [p, q].map(([, z]) => (isSouth ? z >= line : z <= line)),
      crossing = [between(p[0], q[0], (line - p[1]) / (q[1] - p[1])), line];
    return [...(isIn ? [p] : []), ...(isIn != isNextIn ? [crossing] : [])];
  });
export const isWithin = (outline, x, z) =>
  outline.reduce((isIn, [px, pz], i) => {
    const [qx, qz] = outline[(i + 1) % outline.length];
    return pz > z != qz > z && x < ((qx - px) * (z - pz)) / (qz - pz) + px ? !isIn : isIn;
  }, false);
/** Open floors for cars, dark between the slabs */
export const parkingDeck = (b, outline, height, floors, colour, roof) => {
  b.walls(grown(outline, -3), 0, height - 0.4, [0.05, 0.05, 0.05], {}, false);
  for (let i = 1; i <= floors; i++)
    rim(b, outline, (i * height) / floors - 1.2, [[0, 0], [0.2, 0], [0.2, 1.2], [0, 1.2], [-3, 1.2]], colour); // prettier-ignore
  level(b, grown(outline, -0.3), height + 0.02, roof);
};

/** From the end of the fixed way to the door of a plane, on its two wheels */
export const airBridge = (b, start, joint, door, colour, sill = 3.1, from = 4.4, hasTurret = true) => {
  const [dx, dz] = [joint[0] - start[0], joint[1] - start[1]],
    share = 0.78,
    [wx, wz] = [start[0] + dx * share, start[1] + dz * share],
    floor = between(from, sill, share);
  if (hasTurret) {
    b.round([[2.5, 0], [2.5, 3.4], [0.2, 3.9]], [start[0], from - 0.1, start[1]], colour, { sides: 12 }); // prettier-ignore
    b.round([[0.7, 0], [0.7, from]], [start[0], 0, start[1]], DARK, { sides: 8 }); // prettier-ignore
  }
  corridor(b, [...start, from], [...joint, sill], colour, { width: 2.9, tall: 2.7 });
  corridor(b, [...joint, sill - 0.05], [...door, sill - 0.05], RUBBER, { width: 3.6, tall: 3 });
  for (const side of [-1, 1]) {
    const [ox, oz] = [(-dz / Math.hypot(dx, dz)) * side * 1.7, (dx / Math.hypot(dx, dz)) * side * 1.7];
    b.box([0.4, floor + 0.4, 0.4], [wx + ox, 0.4, wz + oz], DARK);
    b.box([1, 1.1, 1], [wx + ox, 0, wz + oz], TYRE);
  }
};
/** The fixed way of a gate on its columns, and its bridges. See airport/map.js of a city */
export const makeGate = (b, { path, heads }, colour, { floor = 4.4, glass } = {}) => {
  path.slice(1).forEach((to, i) => {
    const from = path[i],
      long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    // a little into the wall, so there is no gap
    const start = i ? from : from.map((value, k) => value - ((to[k] - value) / long) * 3);
    corridor(b, [...start, floor], [...to, floor], colour, { width: 3.5, tall: 3.1, glass });
    for (let at = 9; at < long - 6; at += 15)
      b.box([0.6, floor, 0.6], [between(from[0], to[0], at / long), 0, between(from[1], to[1], at / long)], DARK);
  });
  heads.forEach(([joint, door, size], i) => airBridge(b, path.at(-1), joint, door, colour, size > 1 ? 4.9 : 3.1, floor, !i));
};
/** Lamps on high masts, between the planes */
export const makeMast = (b, x, z, height = 25) => {
  b.round([[0.34, 0], [0.16, height]], [x, 0, z], [0.5, 0.51, 0.52], { sides: 7 }); // prettier-ignore
  b.round([[1.3, -0.4], [1.5, 0.2], [0, 0.5]], [x, height, z], [0.45, 0.45, 0.43], { sides: 10 }); // prettier-ignore
};
