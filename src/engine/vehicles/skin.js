import * as THREE from 'three';
import { floats } from '../geometry.js';

/* Smooth curved shapes for vehicles and people. A paint is { colour, glow, sheet }, see parts.js */

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = (a) => {
    const length = Math.hypot(...a) || 1;
    return a.map((value) => value / length);
  };
export const mix = (a, b, share) => a + (b - a) * share;

/**
 * Parts from cells [a, b, c, d, paint], lit softly across all their edges: corners at the same place share their light. They must close
 * a shape, more or less: from that it knows which way is out
 */
export const skin = (cells) => {
  const triangles = [],
    byCorner = new Map(),
    keyOf = (point) => point.map((value) => Math.round(value * 2000)).join(),
    inside = [0, 1, 2].map((k) => cells.reduce((sum, [a, , c]) => sum + a[k] + c[k], 0) / cells.length / 2);
  let volume = 0;
  for (const [a, b, c, d, paint] of cells)
    for (const corners of [
      [a, b, c],
      [a, c, d],
    ]) {
      const normal = cross(minus(corners[1], corners[0]), minus(corners[2], corners[0]));
      if (Math.hypot(...normal) < 1e-9) continue;
      volume += dot(normal, minus(corners[0], inside));
      triangles.push({ corners, normal, paint });
    }
  const way = Math.sign(volume) || 1;
  for (const { corners, normal } of triangles)
    for (const corner of corners) {
      const key = keyOf(corner),
        sum = byCorner.get(key) ?? [0, 0, 0];
      normal.forEach((value, k) => (sum[k] += value * way));
      byCorner.set(key, sum);
    }
  const byPaint = new Map();
  for (const { corners, paint } of triangles) {
    if (!byPaint.has(paint)) byPaint.set(paint, { positions: [], normals: [] });
    const { positions, normals } = byPaint.get(paint);
    for (const corner of way > 0 ? corners : [...corners].reverse()) {
      positions.push(...corner);
      normals.push(...unit(byCorner.get(keyOf(corner))));
    }
  }
  return [...byPaint].map(([paint, { positions, normals }]) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', floats(positions, 3));
    geometry.setAttribute('normal', floats(normals, 3));
    return { geometry, ...paint };
  });
};
/** The cells between rows of points. paintOf(row, column): null leaves a hole */
export const cellsOf = (rows, paintOf, isRound = true) => {
  const cells = [];
  for (let i = 1; i < rows.length; i++) {
    const [low, up] = [rows[i - 1], rows[i]];
    for (let k = 0; k < low.length - (isRound ? 0 : 1); k++) {
      const next = (k + 1) % low.length,
        paint = paintOf(i - 1, k);
      if (paint) cells.push([low[k], low[next], up[next], up[k], paint]);
    }
  }
  return cells;
};
/**
 * A round body along a path of [x, y, z, how thick, how wide across]. paint: one, or one for each piece of the path. square: 2 is round,
 * more has corners. Both ends are closed
 */
export const tube = (path, paint, { sides = 8, square = 2 } = {}) => {
  const rows = path.map(([x, y, z, thick, wide = thick], i) => {
    const [from, to] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]],
      along = unit(minus(to, from)),
      flat = Math.abs(along[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1],
      up = unit(cross(along, flat)),
      across = cross(up, along);
    return Array.from({ length: sides }, (_, k) => {
      const angle = ((k + 0.5) / sides) * 2 * Math.PI,
        [c, s] = [Math.cos(angle), Math.sin(angle)].map((value) => Math.sign(value) * Math.abs(value) ** (2 / square));
      return [0, 1, 2].map((n) => [x, y, z][n] + up[n] * c * thick + across[n] * s * wide);
    });
  });
  const middle = ([x, y, z]) => Array(sides).fill([x, y, z]),
    paints = Array.isArray(paint) ? paint : path.map(() => paint);
  return skin([
    ...cellsOf([middle(path[0]), rows[0]], () => paints[0]),
    ...cellsOf(rows, (i) => paints[Math.min(i, paints.length - 1)]),
    ...cellsOf([rows.at(-1), middle(path.at(-1))], () => paints.at(-1)),
  ]);
};
/** A soft line through points [x, y], as a function of x */
export const curve = (points) => {
  const slope = points.map((_, i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points.at(-1)[0]) return points.at(-1)[1];
    const i = points.findIndex(([to]) => to >= x) - 1,
      long = points[i + 1][0] - points[i][0],
      t = (x - points[i][0]) / long;
    return (
      (2 * t ** 3 - 3 * t ** 2 + 1) * points[i][1] +
      (t ** 3 - 2 * t ** 2 + t) * long * slope[i] +
      (3 * t ** 2 - 2 * t ** 3) * points[i + 1][1] +
      (t ** 3 - t ** 2) * long * slope[i + 1]
    );
  };
};
