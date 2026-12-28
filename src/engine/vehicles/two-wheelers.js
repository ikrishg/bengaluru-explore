import * as THREE from 'three';
import { BLACK, GREY, PAINT, RED_LIGHT, STEEL, WHITE_LIGHT, ball, box } from './parts.js';
import { rider } from './people.js';
import { tube } from './skin.js';

const JEANS = [
    [0.045, 0.06, 0.1],
    [0.09, 0.08, 0.065],
    [0.03, 0.03, 0.035],
  ],
  PLATE = [0.8, 0.78, 0.7],
  paint = { colour: PAINT },
  black = { colour: BLACK },
  steel = { colour: STEEL },
  rubber = { colour: [0.03, 0.03, 0.032] };

/** A tyre with a rim, spokes and a disc: one can see through between them */
const openWheel = (x, radius, thick, { rim = [0.1, 0.1, 0.11], spokes = 5 } = {}) => [
  { geometry: new THREE.TorusGeometry(radius - thick, thick, 6, 18).translate(x, radius, 0), colour: BLACK },
  { geometry: new THREE.CylinderGeometry(radius - thick * 1.7, radius - thick * 1.7, thick * 1.2, 14, 1, true).rotateX(Math.PI / 2).translate(x, radius, 0), colour: rim }, // prettier-ignore
  ...Array.from({ length: spokes }, (_, i) => {
    const angle = (i / spokes) * 2 * Math.PI,
      [c, s] = [Math.cos(angle), Math.sin(angle)],
      long = radius - thick * 1.6;
    return tube([[x, radius, 0, 0.026, 0.03], [x + c * long, radius + s * long, 0, 0.012, 0.018]], { colour: rim }, { sides: 4 }); // prettier-ignore
  }).flat(),
  {
    geometry: new THREE.CylinderGeometry(radius * 0.4, radius * 0.4, 0.012, 12)
      .rotateX(Math.PI / 2)
      .translate(x, radius, -thick - 0.02),
    colour: STEEL,
  },
  {
    geometry: new THREE.CylinderGeometry(0.045, 0.045, thick * 2.6, 8).rotateX(Math.PI / 2).translate(x, radius, 0),
    colour: GREY,
  },
];
/** A thin bent sheet over a wheel, from one angle to another */
const mudguard = (x, axle, radius, from, to, wide, colour) =>
  tube(
    Array.from({ length: 6 }, (_, i) => {
      const angle = from + ((to - from) * i) / 5;
      return [x + Math.cos(angle) * radius, axle + Math.sin(angle) * radius, 0, 0.012, wide];
    }),
    colour,
    { sides: 4, square: 4 },
  );
const mirrors = (x, y, z) =>
  [z, -z].flatMap((side) => [
    ...tube([[x, y, side * 0.8, 0.007], [x - 0.02, y + 0.17, side, 0.006]], black, { sides: 4 }), // prettier-ignore
    ball(0.055, [x - 0.02, y + 0.2, side], BLACK, [0.35, 0.75, 1.2], 6),
  ]);
/** Simple ones for far away: a frame, two wheels, and who rides */
const far = ({ high, hasPassenger, helmet, second }) => [
  ...[-0.63, 0.65].flatMap((x) => tube([[x - 0.27, 0.27, 0, 0.02, 0.04], [x, 0.27, 0, 0.28, 0.05], [x + 0.27, 0.27, 0, 0.02, 0.04]], black, { sides: 6 })), // prettier-ignore
  ...tube([[-0.85, 0.75, 0, 0.1, 0.13], [0, 0.6, 0, 0.18, 0.15], [0.5, 0.85, 0, 0.12, 0.15]], paint, { sides: 5 }), // prettier-ignore
  ...[[-0.28, PAINT, helmet], ...(hasPassenger ? [[-0.68, second, [0.02, 0.017, 0.016]]] : [])].flatMap(([x, colour, top]) => [
    // prettier-ignore
    ...tube([[x + 0.2, high - 0.25, 0, 0.12, 0.2], [x, high, 0, 0.12, 0.18], [x + 0.1, high + 0.5, 0, 0.11, 0.24]], { colour }, { sides: 5 }), // prettier-ignore
    ball(0.14, [x + 0.12, high + 0.74, 0], top, [1, 1.05, 0.95], 5),
  ]),
];

/** A scooter: a flat floor, and a shield in front of the legs */
export const makeScooter = ({ hasPassenger = false } = {}) => {
  const helmet = [0.05, 0.05, 0.055],
    second = [0.42, 0.07, 0.13];
  return {
    parts: [
      ...openWheel(-0.62, 0.235, 0.055, { spokes: 3 }),
      ...openWheel(0.66, 0.235, 0.05, { spokes: 5 }),
      // the body: from the tail lamp to under the seat, and down to the floor
      ...tube([[-0.99, 0.74, 0, 0.03, 0.06], [-0.9, 0.7, 0, 0.1, 0.13], [-0.66, 0.62, 0, 0.17, 0.17], [-0.38, 0.55, 0, 0.21, 0.175], [-0.18, 0.5, 0, 0.17, 0.15], [-0.1, 0.46, 0, 0.08, 0.13]], paint, { square: 2.6 }), // prettier-ignore
      ...tube([[-0.8, 0.44, 0, 0.07, 0.09], [-0.42, 0.33, 0, 0.09, 0.11], [-0.2, 0.33, 0, 0.05, 0.09]], rubber), // prettier-ignore
      ...tube([[-0.92, 0.83, 0, 0.02, 0.09], [-0.7, 0.84, 0, 0.05, 0.14], [-0.4, 0.8, 0, 0.055, 0.155], [-0.12, 0.77, 0, 0.045, 0.1], [-0.05, 0.75, 0, 0.012, 0.05]], black, { square: 2.6 }), // prettier-ignore
      ...tube([[-0.16, 0.31, 0, 0.035, 0.14], [0.36, 0.31, 0, 0.035, 0.17]], rubber, { square: 4 }), // prettier-ignore
      // the shield, and what covers the handlebar
      ...tube([[0.36, 0.3, 0, 0.05, 0.15], [0.47, 0.42, 0, 0.055, 0.21], [0.5, 0.62, 0, 0.055, 0.225], [0.46, 0.82, 0, 0.05, 0.2], [0.41, 0.98, 0, 0.045, 0.1]], paint, { square: 2.6 }), // prettier-ignore
      ...tube([[0.34, 1.05, 0, 0.03, 0.1], [0.42, 1.07, 0, 0.07, 0.17], [0.5, 1.05, 0, 0.07, 0.12], [0.55, 1.04, 0, 0.035, 0.07]], paint), // prettier-ignore
      ...tube([[0.37, 1.08, -0.35, 0.018], [0.41, 1.07, -0.12, 0.02], [0.41, 1.07, 0.12, 0.02], [0.37, 1.08, 0.35, 0.018]], black, { sides: 5 }), // prettier-ignore
      ...mudguard(0.66, 0.235, 0.265, 0.3, 2.5, 0.062, paint),
      ...tube([[0.62, 0.24, 0.07, 0.02], [0.47, 0.56, 0.05, 0.022]], steel, { sides: 5 }), // prettier-ignore
      ...mirrors(0.4, 1.09, 0.3),
      ...tube([[-0.32, 0.27, -0.15, 0.022], [-0.6, 0.3, -0.17, 0.03], [-0.92, 0.38, -0.17, 0.045]], steel, { sides: 6 }), // prettier-ignore
      { ...ball(0.062, [0.545, 1.05, 0], WHITE_LIGHT, [0.5, 0.8, 1.2], 7), glow: 1 },
      { ...ball(0.05, [-0.985, 0.74, 0], RED_LIGHT, [0.5, 0.7, 1.5], 6), glow: 0.5 },
      box([0.012, 0.1, 0.2], [-0.97, 0.53, 0], PLATE),
      ...rider({ x: -0.34, seat: 0.88, gripX: 0.37, gripY: 1.08, trousers: JEANS[0], helmet, feetX: 0.18, feetY: 0.34 }),
      ...(hasPassenger
        ? rider({ x: -0.72, seat: 0.9, gripX: -0.42, gripY: 1.06, shirt: second, trousers: second, feetX: -0.3, feetY: 0.32, wide: 0.19, hair: 'plait', lean: 0.06 }) // prettier-ignore
        : []),
    ],
    farParts: far({ high: 0.88, hasPassenger, helmet, second }),
  };
};

/** A motorbike with its tank, engine and open wheels */
export const makeMotorbike = ({ hasPassenger = false, helmet = [0.35, 0.03, 0.03] } = {}) => {
  const second = [0.08, 0.2, 0.22];
  return {
    parts: [
      ...openWheel(-0.66, 0.3, 0.05, { spokes: 5 }),
      ...openWheel(0.68, 0.3, 0.045, { spokes: 5 }),
      ...tube([[-0.1, 0.78, 0, 0.035, 0.05], [0, 0.83, 0, 0.085, 0.09], [0.16, 0.87, 0, 0.12, 0.13], [0.3, 0.86, 0, 0.115, 0.125], [0.4, 0.82, 0, 0.05, 0.06]], paint, { square: 2.4 }), // prettier-ignore
      ...tube([[-0.92, 0.9, 0, 0.012, 0.05], [-0.78, 0.87, 0, 0.035, 0.1], [-0.45, 0.83, 0, 0.045, 0.13], [-0.12, 0.8, 0, 0.045, 0.08], [-0.03, 0.82, 0, 0.02, 0.04]], black, { square: 2.6 }), // prettier-ignore
      ...tube([[-0.95, 0.84, 0, 0.02, 0.045], [-0.75, 0.77, 0, 0.055, 0.09], [-0.4, 0.69, 0, 0.09, 0.1], [-0.18, 0.66, 0, 0.05, 0.08]], paint), // prettier-ignore
      // frame, engine with fins, exhaust
      ...tube([[0.46, 0.84, 0, 0.025], [0.36, 0.5, 0, 0.022], [0.2, 0.3, 0, 0.022], [-0.2, 0.3, 0, 0.022], [-0.24, 0.66, 0, 0.022]], black, { sides: 5 }), // prettier-ignore
      ...tube([[0, 0.3, 0, 0.09, 0.09], [0.02, 0.4, 0, 0.17, 0.13], [0.06, 0.5, 0, 0.11, 0.1]], { colour: GREY }, { square: 3 }), // prettier-ignore
      ...[0.53, 0.58, 0.63].map((y) => box([0.2, 0.022, 0.18], [0.1, y, 0], [0.13, 0.13, 0.14])),
      ...tube([[0.2, 0.56, -0.05, 0.02], [0.27, 0.38, -0.08, 0.021], [0.12, 0.25, -0.12, 0.022], [-0.4, 0.27, -0.14, 0.03], [-0.86, 0.36, -0.15, 0.042]], steel, { sides: 6 }), // prettier-ignore
      ...[0.075, -0.075].flatMap((z) => [
        ...tube([[0.68, 0.3, z, 0.026], [0.57, 0.62, z, 0.024], [0.43, 1, z, 0.018]], steel, { sides: 5 }), // prettier-ignore
        ...tube([[-0.66, 0.3, z * 1.2, 0.02], [-0.18, 0.36, z * 1.2, 0.022]], black, { sides: 4 }), // prettier-ignore
        ...tube([[-0.62, 0.34, z * 1.6, 0.03], [-0.5, 0.7, z * 1.6, 0.026]], { colour: [0.3, 0.05, 0.04] }, { sides: 6 }), // prettier-ignore
      ]),
      ...mudguard(0.68, 0.3, 0.335, 0.5, 2.5, 0.055, paint),
      ...mudguard(-0.66, 0.3, 0.35, 0.9, 2.7, 0.06, black),
      ...tube([[0.3, 1.04, -0.37, 0.018], [0.4, 1.05, -0.14, 0.014], [0.4, 1.05, 0.14, 0.014], [0.3, 1.04, 0.37, 0.018]], black, { sides: 5 }), // prettier-ignore
      ...tube([[0.47, 0.93, 0, 0.05, 0.05], [0.55, 0.93, 0, 0.1, 0.1], [0.6, 0.93, 0, 0.095, 0.095]], black), // prettier-ignore
      { ...ball(0.088, [0.595, 0.93, 0], WHITE_LIGHT, [0.35, 1, 1], 8), glow: 1 },
      ...mirrors(0.36, 1.06, 0.32),
      { ...ball(0.045, [-0.955, 0.84, 0], RED_LIGHT, [0.5, 0.8, 1.4], 6), glow: 0.5 },
      box([0.012, 0.1, 0.2], [-0.99, 0.62, 0], PLATE),
      ...rider({ x: -0.26, seat: 0.9, gripX: 0.31, gripY: 1.05, trousers: JEANS[1], helmet, feetX: 0.02, feetY: 0.32 }),
      ...(hasPassenger
        ? rider({ x: -0.66, seat: 0.94, gripX: -0.36, gripY: 1.1, shirt: second, trousers: JEANS[2], feetX: -0.32, feetY: 0.36, wide: 0.19, lean: 0.06 }) // prettier-ignore
        : []),
    ],
    farParts: far({ high: 0.9, hasPassenger, helmet, second }),
  };
};
