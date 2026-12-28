/* Outlines for surfaces.js, and rows of parked vehicles for traffic.js. Metres; directions in radians, clockwise seen from above */

export const oval = (x, z, width, depth = width, corners = 28) =>
  Array.from({ length: corners }, (_, i) => {
    const angle = (i / corners) * 2 * Math.PI;
    return [x + (Math.cos(angle) * width) / 2, z + (Math.sin(angle) * depth) / 2];
  });
/** A rectangle turned around its middle */
export const block = (x, z, width, depth, angle = 0) => {
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => {
    const [px, pz] = [(a * width) / 2, (b * depth) / 2];
    return [x + px * cosine - pz * sine, z + px * sine + pz * cosine];
  });
};
/** Vehicles side by side: from x, z on, so many, metres from one to the next. angle: where they look, along: where the row goes */
export const row = (kind, x, z, count, gap, angle, along) =>
  Array.from({ length: count }, (_, i) => ({ kind, x: x + Math.cos(along) * gap * i, z: z + Math.sin(along) * gap * i, angle }));
/** Vehicles around a middle, one behind the other. from: the angle of the first one, gap: metres */
export const ring = (kind, x, z, radius, count, gap, from) =>
  Array.from({ length: count }, (_, i) => {
    const angle = from + (i * gap) / radius;
    return { kind, x: x + Math.cos(angle) * radius, z: z + Math.sin(angle) * radius, angle: angle + Math.PI / 2 };
  });
/**
 * A place to stand beside a road: the ground of asphalt, and vehicles with their noses to the road. x, z: a point in the middle of the
 * road, angle: where the road goes, away: metres from there to the middle of the place, to the right. gap: metres for each vehicle
 */
export const besideRoad = (kind, x, z, angle, away, count, gap, long = 5.4) => {
  const [mx, mz] = [x - Math.sin(angle) * away, z + Math.cos(angle) * away],
    start = -((count - 1) * gap) / 2;
  return {
    ground: { kind: 'asphalt', points: block(mx, mz, count * gap + 1, long, angle) },
    vehicles: row(kind, mx + Math.cos(angle) * start, mz + Math.sin(angle) * start, count, gap, angle - Math.PI / 2, angle),
  };
};
