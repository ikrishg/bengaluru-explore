import { PAINT, ball } from './parts.js';
import { mix, tube } from './skin.js';

/* People on foot, and those who sit on two-wheelers */

// what moves while they walk: see vehicle.vert.glsl
const LEFT_LEG = -1,
  RIGHT_LEG = -2,
  LEFT_ARM = -3,
  RIGHT_ARM = -4,
  HAIR = { colour: [0.018, 0.015, 0.014] },
  LEATHER = { colour: [0.028, 0.02, 0.015] },
  GOLD = { colour: [0.42, 0.25, 0.05] };
export const SKIN = [0.165, 0.098, 0.068];
const matt = (parts) => parts.map((part) => ({ ...part, isMatt: true }));

/** Neck, head and hair on a point between the shoulders. hair: 'short', 'bun', 'plait' or null under a helmet */
export const head = ([x, y, z], { skin = SKIN, hair = 'short' } = {}) => [
  ...tube([[x - 0.01, y - 0.04, z, 0.052], [x + 0.005, y + 0.08, z, 0.047]], { colour: skin }, { sides: 6 }), // prettier-ignore
  // chin, cheeks, temples, crown
  ...tube([[x + 0.034, y + 0.05, z, 0.035, 0.035], [x + 0.025, y + 0.085, z, 0.075, 0.058], [x + 0.012, y + 0.15, z, 0.095, 0.074], [x + 0.005, y + 0.21, z, 0.09, 0.07], [x, y + 0.262, z, 0.045, 0.036]], { colour: skin }), // prettier-ignore
  ...tube([[x + 0.112, y + 0.112, z, 0.018, 0.015], [x + 0.1, y + 0.16, z, 0.006, 0.008]], { colour: skin }, { sides: 4 }), // prettier-ignore
  ...(hair
    ? tube([[x - 0.055, y + 0.07, z, 0.035, 0.05], [x - 0.034, y + 0.14, z, 0.07, 0.079], [x - 0.012, y + 0.2, z, 0.096, 0.083], [x - 0.004, y + 0.25, z, 0.082, 0.07], [x - 0.004, y + 0.285, z, 0.035, 0.03]], HAIR) // prettier-ignore
    : []),
  ...(hair == 'bun' ? [ball(0.052, [x - 0.12, y + 0.14, z], HAIR.colour, [1, 1, 1.1], 6)] : []),
  ...(hair == 'plait' ? tube([[x - 0.09, y + 0.1, z, 0.03], [x - 0.115, y - 0.06, z, 0.026], [x - 0.13, y - 0.28, z, 0.012]], HAIR, { sides: 5 }) : []), // prettier-ignore
];
/** From the hips to the shoulders. lean: how far the shoulders are ahead of the hips */
export const torso = ([x, y, z], paint, { high = 0.6, lean = 0, isSlim = false } = {}) => {
  const slim = isSlim ? 0.9 : 1;
  return tube(
    [[0, 0.115, 0.165], [0.2, 0.108, 0.158], [0.42, 0.108, 0.158], [0.68, 0.12, 0.182], [0.86, 0.108, 0.196], [0.95, 0.085, 0.15], [1.02, 0.056, 0.066]] // prettier-ignore
      .map(([share, thick, wide]) => [x + lean * share, y + high * share, z, thick * slim, wide * slim]),
    paint,
  );
};
/** An arm or leg through three points [x, y, z], bare from a share of its lower half on */
export const jointed = ([a, b, c], [thickA, thickB, thickC], paint, { bareFrom = 1, skin = SKIN, glow = 0 } = {}) => {
  const at = (share) => [0, 1, 2].map((k) => mix(b[k], c[k], share)),
    clothes = { ...paint, glow },
    bare = { colour: skin, glow };
  // round where it begins
  const start = [[a[0] + (a[0] - b[0]) * 0.13, a[1] + (a[1] - b[1]) * 0.13, a[2] * 0.9, thickA * 0.55], [...a, thickA]]; // prettier-ignore
  if (bareFrom >= 1) return tube([...start, [...b, thickB], [...c, thickC]], clothes, { sides: 6 }); // prettier-ignore
  return tube(
    [...start, [...b, thickB], [...at(bareFrom), thickB * 1.05], [...at(bareFrom + 0.03), thickB * 0.78], [...c, thickC]], // prettier-ignore
    [clothes, clothes, clothes, bare, bare],
    { sides: 6 },
  );
};
const shoe = (x, z, glow) => tube([[x - 0.07, 0.045, z, 0.04, 0.036], [x + 0.03, 0.045, z, 0.045, 0.046], [x + 0.15, 0.03, z, 0.026, 0.036]], { ...LEATHER, glow }, { sides: 6 }); // prettier-ignore

/**
 * Somebody on foot, 1.7 metres high. clothes: 'shirt' and trousers, 'kurta' to the knees, or 'sari'. trousers: their colour. bag: the
 * colour of a rucksack. skin: another colour of it
 */
export const makePerson = ({
  clothes = 'shirt',
  trousers = [0.05, 0.06, 0.09],
  bag,
  skin = SKIN,
  hair = clothes == 'sari' ? 'bun' : 'short',
} = {}) => {
  const paint = { colour: PAINT },
    below = { colour: clothes == 'kurta' ? [0.5, 0.48, 0.43] : trousers },
    arms = { bareFrom: clothes == 'kurta' ? 0.9 : clothes == 'sari' ? 0 : 0.05, skin };
  return {
    parts: matt([
      ...(clothes == 'sari'
        ? tube([[0, 0.05, 0, 0.17, 0.2], [0, 0.1, 0, 0.165, 0.195], [0.01, 0.5, 0, 0.14, 0.17], [0, 0.86, 0, 0.125, 0.18], [0, 0.95, 0, 0.1, 0.15]], [GOLD, paint, paint, paint]) // prettier-ignore
        : [
            ...[
              [0.085, LEFT_LEG],
              [-0.085, RIGHT_LEG],
            ].flatMap(([z, glow]) => [
              // prettier-ignore
              ...jointed([[0, 0.92, z], [0.015, 0.49, z], [-0.01, 0.07, z]], [0.088, 0.064, 0.05], below, { glow }), // prettier-ignore
              ...shoe(0, z, glow),
            ]),
          ]),
      ...(clothes == 'kurta' ? tube([[0, 0.5, 0, 0.15, 0.2], [0, 0.7, 0, 0.13, 0.185], [0, 0.95, 0, 0.114, 0.168]], paint) : []), // prettier-ignore
      ...torso([0, 0.88, 0], paint, { isSlim: clothes == 'sari' }),
      // the end of the sari over the left shoulder
      ...(clothes == 'sari'
        ? tube([[0.1, 1.02, 0.1, 0.02, 0.09], [0.115, 1.22, 0.0, 0.022, 0.09], [0.04, 1.42, -0.1, 0.04, 0.07], [-0.1, 1.3, -0.13, 0.02, 0.08], [-0.13, 0.8, -0.13, 0.015, 0.09]], [paint, paint, paint, GOLD], { sides: 6 }) // prettier-ignore
        : []),
      ...[
        [0.215, LEFT_ARM],
        [-0.215, RIGHT_ARM],
      ].flatMap(([z, glow]) => [
        // prettier-ignore
        ...jointed([[0, 1.375, z * 0.84], [-0.02, 1.12, z * 1.1], [0.05, 0.88, z * 1.12]], [0.058, 0.046, 0.028], paint, { ...arms, glow }), // prettier-ignore
        { ...ball(0.04, [0.065, 0.83, z * 1.12], skin, [0.8, 1.35, 0.6], 5), glow },
      ]),
      ...head([0, 1.45, 0], { skin, hair }),
      ...(bag ? tube([[-0.19, 0.98, 0, 0.07, 0.13], [-0.2, 1.2, 0, 0.085, 0.15], [-0.17, 1.42, 0, 0.05, 0.11]], { colour: bag }, { square: 3.5 }) : []), // prettier-ignore
    ]),
    farParts: matt([
      ...tube([[0, 0.04, 0, 0.1, clothes == 'sari' ? 0.19 : 0.15], [0, 0.86, 0, 0.12, 0.17]], clothes == 'shirt' ? below : paint, { sides: 5 }), // prettier-ignore
      ...tube([[0, 0.84, 0, 0.12, 0.2], [0, 1.4, 0, 0.11, 0.24]], paint, { sides: 5 }), // prettier-ignore
      ball(0.12, [0, 1.62, 0], HAIR.colour, [1, 1.15, 0.9], 5),
    ]),
  };
};

/** Somebody who sits at x, seat high, with hands at gripX and gripY. sideways: as with a sari behind */
export const rider = ({
  x,
  seat,
  gripX,
  gripY,
  shirt = PAINT,
  trousers,
  helmet,
  feetX,
  feetY,
  skin = SKIN,
  wide = 0.3,
  hair = 'short',
  lean = 0.1,
}) => {
  const shoulder = seat + 0.53,
    at = x + lean;
  return matt([
    ...torso([x, seat - 0.05, 0], { colour: shirt }, { lean, high: 0.6 }),
    ...head([at + 0.02, seat + 0.54, 0], { skin, hair: helmet ? null : hair }),
    ...(helmet
      ? [
          ...tube([[at - 0.06, seat + 0.58, 0, 0.07, 0.09], [at - 0.03, seat + 0.66, 0, 0.13, 0.125], [at + 0.005, seat + 0.76, 0, 0.145, 0.132], [at + 0.01, seat + 0.85, 0, 0.1, 0.092], [at + 0.01, seat + 0.885, 0, 0.03, 0.03]], { colour: helmet }), // prettier-ignore
          ball(0.118, [at + 0.052, seat + 0.725, 0], [0.012, 0.014, 0.018], [0.92, 0.6, 0.94], 7),
        ]
      : []),
    ...[1, -1].flatMap((side) => {
      const elbow = [mix(at, gripX, 0.42), mix(shoulder, gripY, 0.62) - 0.05, side * (wide + 0.02)],
        knee = [Math.max(x + 0.42, feetX), seat - 0.03, side * 0.17];
      return [
        ...jointed([[at, shoulder - 0.045, side * 0.18], elbow, [gripX - 0.02, gripY + 0.02, side * wide]], [0.062, 0.047, 0.03], { colour: shirt }, { bareFrom: 0.1, skin }), // prettier-ignore
        ball(0.042, [gripX, gripY + 0.01, side * wide], skin, [1.1, 0.9, 1], 5),
        ...jointed([[x + 0.02, seat + 0.02, side * 0.1], knee, [feetX, feetY + 0.06, side * 0.17]], [0.095, 0.072, 0.05], { colour: trousers }), // prettier-ignore
        ...tube([[feetX - 0.08, feetY + 0.035, side * 0.17, 0.038], [feetX + 0.15, feetY + 0.03, side * 0.17, 0.028, 0.038]], LEATHER, { sides: 5 }), // prettier-ignore
      ];
    }),
  ]);
};
