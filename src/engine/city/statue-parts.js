import { PLAIN } from './landmark-builder.js';
import { strut } from './landmark-parts.js';

/* People of stone and bronze: smooth shapes instead of blocks. b is a builder (see landmark-builder.js) */

/**
 * A closed shape through ovals above each other. rows: [height, x, z, half its width, half its depth] from the bottom.
 * folds: how many, as in a robe; depth: share of the radius
 */
export const loft = (b, rows, colour, { sides = 18, folds = 0, depth = 0.04 } = {}) => {
  const point = ([y, x, z, wide, deep], i) => {
    const turn = (i / sides) * 2 * Math.PI,
      bend = 1 + (folds ? depth * Math.sin(turn * folds) : 0);
    return [x + Math.cos(turn) * wide * bend, y, z - Math.sin(turn) * deep * bend];
  };
  const normal = ([, , , wide, deep], i, lean) => {
    const turn = (i / sides) * 2 * Math.PI,
      [nx, nz] = [Math.cos(turn) / (wide + 1e-3), -Math.sin(turn) / (deep + 1e-3)],
      flat = Math.hypot(nx, nz),
      long = Math.hypot(1, lean);
    return [nx / flat / long, lean / long, nz / flat / long];
  };
  const lean = rows.map((_, k) => {
    const [low, up] = [rows[Math.max(0, k - 1)], rows[Math.min(rows.length - 1, k + 1)]];
    return (low[3] + low[4] - up[3] - up[4]) / 2 / (up[0] - low[0] || 1);
  });
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < sides; i++) {
      const [low, up] = [rows[k - 1], rows[k]];
      b.quad([point(low, i), point(low, i + 1), point(up, i + 1), point(up, i)], colour, {
        smooth: folds ? undefined : [normal(low, i, lean[k - 1]), normal(low, i + 1, lean[k - 1]), normal(up, i + 1, lean[k]), normal(up, i, lean[k])], // prettier-ignore
      });
    }
};
const ball = (b, [x, y, z], radius, colour) => loft(b, [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((h) => [y + h * radius, x, z, Math.sqrt(1 - h * h) * radius, Math.sqrt(1 - h * h) * radius]), colour, { sides: 10 }); // prettier-ignore
/** An arm or a leg: through places with a thickness, [x, y, z, radius] */
export const limb = (b, places, colour) => {
  places.forEach((place, i) => {
    if (i) strut(b, places[i - 1].slice(0, 3), place.slice(0, 3), places[i - 1][3], place[3], colour, 10);
    ball(b, place.slice(0, 3), place[3], colour);
  });
};
/** The same builder, without the blocks that walls of stone have */
const inOnePiece = (b) => ({
  quad: (corners, colour, look) => b.quad(corners, colour, { wall: PLAIN, ...look }),
  box: (size, at, colour) => b.box(size, at, colour, { wall: PLAIN }),
});
/** Sizes of a person of 1.75 metres, `by` times as large, with the feet at this place */
const personal = (whole, [x, y, z], by, b = inOnePiece(whole)) => ({
  loft: (rows, colour, look) => loft(b, rows.map(([h, px, pz, w, d]) => [y + h * by, x + px * by, z + pz * by, w * by, d * by]), colour, look), // prettier-ignore
  limb: (places, colour) => limb(b, places.map(([px, h, pz, r]) => [x + px * by, y + h * by, z + pz * by, r * by]), colour), // prettier-ignore
  box: (size, [px, h, pz], colour) => b.box(size.map((s) => s * by), [x + px * by, y + h * by, z + pz * by], colour), // prettier-ignore
});
const HEAD = [[1.5, 0, 0.01, 0.045, 0.055], [1.53, 0, 0.02, 0.062, 0.078], [1.58, 0, 0.015, 0.075, 0.094], [1.64, 0, 0.005, 0.08, 0.1], [1.69, 0, 0, 0.078, 0.097], [1.73, 0, -0.005, 0.06, 0.08], [1.755, 0, -0.01, 0.03, 0.045], [1.76, 0, -0.01, 0.002, 0.002]]; // prettier-ignore

/** Someone in a suit, facing +z: the right arm points ahead, a book in the left one */
export const speaker = (b, at, high, colour, { dark = colour.map((c) => c * 0.7) } = {}) => {
  const { loft: shape, limb: arm, box } = personal(b, at, high / 1.76);
  for (const side of [-1, 1]) {
    shape([[0.05, side * 0.1, 0, 0.075, 0.095], [0.12, side * 0.1, 0, 0.082, 0.1], [0.45, side * 0.1, 0, 0.085, 0.095], [0.8, side * 0.095, 0, 0.105, 0.12]], colour); // prettier-ignore
    arm([[side * 0.1, 0.035, -0.06, 0.045], [side * 0.11, 0.035, 0.1, 0.05], [side * 0.115, 0.03, 0.17, 0.035]], dark); // prettier-ignore
  }
  shape([[0.7, 0, 0, 0.225, 0.15], [0.9, 0, 0, 0.21, 0.145], [1.06, 0, 0.005, 0.2, 0.14], [1.24, 0, 0.01, 0.225, 0.145], [1.36, 0, 0, 0.235, 0.125], [1.43, 0, -0.005, 0.18, 0.1], [1.47, 0, -0.005, 0.085, 0.075]], colour, { sides: 24 }); // prettier-ignore
  arm([[0, 1.45, 0, 0.055], [0, 1.54, 0.005, 0.05]], colour); // prettier-ignore
  shape(HEAD, colour);
  shape([[1.6, 0, -0.025, 0.08, 0.09], [1.68, 0, -0.022, 0.083, 0.095], [1.74, 0, -0.02, 0.06, 0.075], [1.765, 0, -0.02, 0.005, 0.005]], dark); // prettier-ignore
  box([0.02, 0.05, 0.04], [0, 1.6, 0.105], colour);
  // glasses, collar, tie, the open edge of the jacket
  for (const side of [-1, 1]) box([0.052, 0.036, 0.01], [side * 0.034, 1.628, 0.103], dark);
  box([0.036, 0.3, 0.012], [0, 1.13, 0.152], dark);
  for (const side of [-1, 1]) box([0.05, 0.16, 0.012], [side * 0.06, 1.25, 0.148], dark);
  box([0.012, 0.36, 0.01], [0.012, 0.74, 0.15], dark);
  arm([[-0.225, 1.36, 0, 0.075], [-0.4, 1.3, 0.12, 0.062], [-0.47, 1.52, 0.3, 0.045], [-0.48, 1.57, 0.33, 0.042]], colour); // prettier-ignore
  arm([[-0.48, 1.58, 0.34, 0.018], [-0.5, 1.68, 0.42, 0.012]], colour); // prettier-ignore
  arm([[0.225, 1.36, 0, 0.075], [0.3, 1.1, 0.02, 0.062], [0.16, 1.1, 0.2, 0.046], [0.12, 1.11, 0.22, 0.042]], colour); // prettier-ignore
  box([0.2, 0.27, 0.05], [0.17, 1.06, 0.235], dark);
};
/** The standing Buddha in a robe with folds, one hand raised to bless */
export const buddhaStanding = (b, at, high, colour) => {
  const { loft: shape, limb: arm, box } = personal(b, at, high / 1.86);
  for (const side of [-1, 1]) arm([[side * 0.08, 0.03, 0, 0.05], [side * 0.09, 0.03, 0.14, 0.04]], colour); // prettier-ignore
  shape([[0.04, 0, 0, 0.21, 0.14], [0.2, 0, 0, 0.215, 0.15], [0.6, 0, 0.005, 0.2, 0.15], [0.95, 0, 0.005, 0.205, 0.15], [1.2, 0, 0.005, 0.225, 0.15], [1.34, 0, 0, 0.225, 0.13], [1.42, 0, 0, 0.17, 0.105], [1.46, 0, 0, 0.075, 0.07]], colour, { sides: 40, folds: 10, depth: 0.03 }); // prettier-ignore
  // the cloth that hangs from both arms
  for (const side of [-1, 1]) shape([[0.3, side * 0.25, 0.01, 0.045, 0.1], [0.7, side * 0.27, 0.01, 0.06, 0.12], [1.1, side * 0.27, 0.02, 0.06, 0.11], [1.2, side * 0.26, 0.02, 0.03, 0.06]], colour, { sides: 16, folds: 4, depth: 0.12 }); // prettier-ignore
  arm([[0, 1.43, 0, 0.055], [0, 1.54, 0.005, 0.05]], colour); // prettier-ignore
  shape(HEAD, colour);
  shape([[1.72, 0, -0.012, 0.052, 0.06], [1.78, 0, -0.012, 0.042, 0.046], [1.83, 0, -0.012, 0.022, 0.024], [1.86, 0, -0.012, 0.002, 0.002]], colour); // prettier-ignore
  for (const side of [-1, 1]) box([0.014, 0.1, 0.035], [side * 0.083, 1.53, 0], colour);
  box([0.02, 0.05, 0.035], [0, 1.6, 0.1], colour);
  arm([[-0.22, 1.34, 0, 0.072], [-0.29, 1.08, 0.05, 0.062], [-0.25, 1.26, 0.2, 0.045]], colour); // prettier-ignore
  arm([[-0.25, 1.3, 0.21, 0.04], [-0.25, 1.4, 0.22, 0.036], [-0.25, 1.46, 0.225, 0.02]], colour); // prettier-ignore
  arm([[0.22, 1.34, 0, 0.072], [0.29, 1.08, 0.05, 0.062], [0.17, 1.17, 0.18, 0.045], [0.15, 1.2, 0.19, 0.04]], colour); // prettier-ignore
};
/** Shiva dancing in a ring of flames, with the left leg across, facing +z. high: of the whole ring */
export const nataraja = (b, [x, y, z], high, colour) => {
  const radius = high * 0.46,
    centre = y + high * 0.54,
    ring = (i, r) => [x + Math.sin((i / 36) * 2 * Math.PI) * r, centre - Math.cos((i / 36) * 2 * Math.PI) * r, z];
  for (let i = 2; i < 34; i++) {
    strut(b, ring(i, radius), ring(i + 1, radius), high * 0.018, high * 0.018, colour, 6);
    if (i % 2) strut(b, ring(i, radius), ring(i, radius * 1.13), high * 0.024, 0.01, colour, 5);
  }
  b.round([[0.24, 0], [0.27, 0.04], [0.2, 0.07], [0.24, 0.11]].map(([r, h]) => [r * high, h * high]), [x, y - high * 0.03, z], colour, { sides: 20 }); // prettier-ignore
  const { loft: shape, limb: part } = personal(b, [x, y + high * 0.13, z], high * 0.42);
  // the dwarf below his foot
  part([[-0.3, 0.02, 0.05, 0.07], [0, 0.03, 0.05, 0.1], [0.26, 0.05, 0.05, 0.08]], colour); // prettier-ignore
  part([[0.02, 0.86, 0, 0.115], [-0.2, 0.52, 0.12, 0.09], [-0.02, 0.17, 0.03, 0.055], [-0.1, 0.13, 0.14, 0.035]], colour); // prettier-ignore
  part([[0.06, 0.88, 0, 0.115], [0.12, 0.8, 0.22, 0.09], [-0.34, 0.62, 0.24, 0.055], [-0.46, 0.56, 0.24, 0.035]], colour); // prettier-ignore
  shape([[0.8, 0.02, 0, 0.17, 0.13], [0.95, 0.01, 0, 0.145, 0.115], [1.08, 0, 0, 0.135, 0.105], [1.26, 0, 0, 0.19, 0.12], [1.38, 0, 0, 0.2, 0.1], [1.45, 0, 0, 0.08, 0.07], [1.52, 0, 0, 0.06, 0.06]], colour); // prettier-ignore
  shape(HEAD, colour);
  shape([[1.72, 0, 0, 0.085, 0.09], [1.86, 0, 0, 0.1, 0.095], [2, 0, 0, 0.05, 0.05], [2.06, 0, 0, 0.005, 0.005]], colour); // prettier-ignore
  for (const side of [-1, 1]) {
    part([[side * 0.2, 1.36, -0.02, 0.06], [side * 0.46, 1.24, -0.02, 0.05], [side * 0.66, 1.5, 0, 0.035]], colour); // prettier-ignore
    // his hair flies out to both sides
    for (let i = 0; i < 4; i++) part([[side * 0.07, 1.7, -0.05, 0.02], [side * (0.5 + (i % 2) * 0.1), 1.62 + i * 0.09, -0.06, 0.012]], colour); // prettier-ignore
  }
  part([[-0.2, 1.33, 0.03, 0.06], [-0.36, 1.1, 0.12, 0.05], [-0.27, 1.32, 0.24, 0.04]], colour); // prettier-ignore
  part([[0.2, 1.33, 0.03, 0.06], [0.22, 1.12, 0.22, 0.05], [-0.18, 1.12, 0.28, 0.035]], colour); // prettier-ignore
};
/** Someone who sits with crossed legs, the hands together, a shawl over the shoulders, facing +z */
export const seated = (b, at, high, colour) => {
  const { loft: shape, limb: part, box } = personal(b, at, high / 1.06);
  // the head of a standing person, let down
  const low = (rows) => rows.map(([h, ...rest]) => [h - 0.72, ...rest]);
  for (const side of [-1, 1]) {
    part([[side * 0.14, 0.13, -0.02, 0.13], [side * 0.46, 0.12, 0.2, 0.095], [-side * 0.05, 0.08, 0.36, 0.06], [-side * 0.14, 0.07, 0.36, 0.045]], colour); // prettier-ignore
    part([[side * 0.23, 0.62, 0, 0.085], [side * 0.34, 0.36, 0.06, 0.068], [side * 0.04, 0.26, 0.3, 0.05]], colour); // prettier-ignore
  }
  shape([[0, 0, 0, 0.32, 0.22], [0.14, 0, 0, 0.29, 0.2], [0.34, 0, 0, 0.22, 0.16], [0.54, 0, 0.02, 0.25, 0.16], [0.66, 0, 0.02, 0.22, 0.13], [0.74, 0, 0.02, 0.1, 0.08], [0.82, 0, 0.03, 0.06, 0.06]], colour, { sides: 24 }); // prettier-ignore
  shape(low(HEAD), colour);
  for (const side of [-1, 1]) box([0.03, 0.09, 0.05], [side * 0.086, 0.87, 0], colour);
  box([0.022, 0.06, 0.05], [0, 0.87, 0.1], colour);
};
