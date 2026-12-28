import {
  BLACK,
  GLASS,
  GREY,
  STEEL,
  ball,
  body,
  box,
  colourOf,
  limb,
  paintedWheels,
  wheelPaint,
  wheels,
  RED_LIGHT,
  WHITE_LIGHT,
} from './parts.js';
import { MATT, SHINY } from './sheets.js';
import { numberPlate } from './buses.js';
import { head, jointed, torso } from './people.js';
import { tube } from './skin.js';

const KHAKI = [0.4, 0.29, 0.16],
  SKIN = [0.17, 0.09, 0.055],
  SEAT = [0.05, 0.03, 0.03];

/** colours: of the body, of the hood above it, of a band around it, of the mask in front. words: on the hood behind */
export const makeRickshaw = ({
  colours: { body: below, hood, band = below, mask = below },
  words = '',
  plate = 'KA 04 AB 3190',
  plateColour = '#f2b807',
  shirt = KHAKI,
  hasDoors = false,
}) => {
  const [paintBelow, paintHood, paintBand, paintMask] = [below, hood, band, mask].map(colourOf),
    [back, front, width, height] = [-1.4, 1.34, 1.34, 1.86];
  return {
    size: 512,
    measures: { back, front, width, height },
    paint: {
      wheel: wheelPaint({ rim: 0.58, spokes: 0 }),
      side: (p) => {
        p.shade(back, front, 0.28, 0.6, 0, 0.4);
        p.line(-0.2, 0.6, 1.0);
        p.rect(back + 0.12, -0.24, 0.9, 0.96, band, MATT);
        p.shade(back, front, 1.62, 1.66, 0.25, 0.25);
        for (const x of [-1.05, -0.72]) p.line(x, 1.05, 1.8, 0.02);
      },
      back: (p) => {
        p.rect(-0.34, 0.34, 1.3, 1.58, '#20272b', SHINY, 0.05);
        p.rect(-0.34, 0.34, 1.43, 1.45, '#6a6e70', MATT);
        if (words) p.text(words, 0, 1.17, 0.12, '#f4efe2', { long: 1.1 });
        p.rect(-0.62, 0.62, 0.98, 1.05, '#121313', MATT);
        for (const z of [0.5, -0.5]) p.rect(z - 0.09, z + 0.09, 0.66, 0.86, '#a3140f', SHINY, 0.03);
        p.shade(-0.5, 0.5, 0.6, 0.62, 0.5, 0.5);
        p.shade(-0.67, 0.67, 0.3, 0.7, 0, 0.45);
        numberPlate(p, 0.72, plate, { colour: plateColour, width: 0.5 });
      },
      front: (p) => {
        p.rect(-0.2, 0.2, 0.72, 0.94, '#15181a', SHINY, 0.05);
        p.rect(-0.5, 0.5, 1.6, 1.74, '#101213', SHINY, 0.05);
        numberPlate(p, 0.6, plate, { colour: plateColour, width: 0.34 });
        p.shade(-0.6, 0.6, 0.3, 0.6, 0, 0.4);
      },
    },
    parts: [
      // the tub behind, the floor, and the nose
      body(
        [
          [-1.28, 0.36],
          [-0.12, 0.34],
          [-0.16, 0.98],
          [-1.36, 1.02],
          [-1.4, 0.6],
        ],
        width - 0.04,
        paintBelow,
        { round: 0.07 },
      ),
      box([1.35, 0.08, 1.16], [0.36, 0.36, 0], BLACK),
      ...tube([[0.9, 0.33, 0, 0.13, 0.4], [0.97, 0.44, 0, 0.26, 0.49], [1.03, 0.62, 0, 0.32, 0.54], [1.03, 0.82, 0, 0.31, 0.55], [1, 0.97, 0, 0.2, 0.54], [0.99, 1.05, 0, 0.08, 0.5]], { colour: paintMask, sheet: true }, { sides: 14, square: 2.7 }), // prettier-ignore
      ...tube([[0.78, 0.3, 0, 0.02, 0.09], [0.94, 0.49, 0, 0.02, 0.1], [1.2, 0.48, 0, 0.02, 0.1], [1.36, 0.32, 0, 0.02, 0.09]], { colour: paintMask }, { sides: 4, square: 4 }), // prettier-ignore
      body(
        [
          [1.06, 1.05],
          [0.78, 1.66],
          [0.74, 1.66],
          [1.01, 1.04],
        ],
        1.1,
        GLASS,
        { round: 0, sheet: false },
      ),
      ...[0.56, -0.56].map((z) => limb(0.022, 0.022, 0.72, [0.9, 1.36, z], BLACK, { tilt: -0.43, sides: 5 })),
      box([0.02, 0.34, 0.015], [0.94, 1.22, 0.1], BLACK), // the wiper
      // the hood, open at the sides
      body(
        [
          [0.92, 1.6],
          [0.88, 1.72],
          [0.74, 1.81],
          [0.3, 1.86],
          [-0.8, 1.87],
          [-1.04, 1.83],
          [-1.2, 1.74],
          [-1.29, 1.6],
          [-1.38, 1.04],
          [-1.28, 1.04],
          [-1.18, 1.58],
          [-0.92, 1.73],
          [0.72, 1.7],
        ],
        width,
        paintHood,
        { round: 0.09, steps: 3 },
      ),
      ...[0.645, -0.645]
        .flatMap((z) => [
          body(
            [
              [-1.33, 1.04],
              [-0.78, 1.04],
              [-0.66, 1.74],
              [-1.02, 1.74],
              [-1.22, 1.62],
            ],
            0.03,
            paintHood,
            { round: 0 },
          ).geometry.translate(0, 0, z),
        ])
        .map((geometry) => ({ geometry, colour: paintHood, glow: 0, sheet: true })),
      ...[0.62, -0.62].flatMap((z) => [
        limb(0.02, 0.02, 0.76, [-0.12, 1.36, z], BLACK, { sides: 5 }),
        box([0.6, 0.03, 0.03], [-0.45, 1.24, z], STEEL),
        box([0.05, 0.12, 0.08], [1.02, 1.26, z * 1.08], BLACK),
      ]),
      ...(hasDoors ? [box([0.9, 0.5, 0.03], [0.4, 0.68, 0.6], paintBand)] : []),
      // seats, who drives, and somebody behind
      ...tube([[-0.94, 0.78, 0, 0.06, 0.5], [-0.8, 0.79, 0, 0.09, 0.57], [-0.5, 0.79, 0, 0.09, 0.57], [-0.42, 0.77, 0, 0.05, 0.54]], { colour: SEAT }, { square: 4 }), // prettier-ignore
      ...tube([[-1.02, 0.84, 0, 0.05, 0.55], [-1.12, 1.34, 0, 0.05, 0.54]], { colour: SEAT }, { square: 4 }), // prettier-ignore
      ...tube([[-0.04, 0.8, 0, 0.05, 0.24], [0.06, 0.81, 0, 0.07, 0.29], [0.28, 0.81, 0, 0.06, 0.24]], { colour: BLACK }, { square: 3 }), // prettier-ignore
      ...torso([0.12, 0.86, 0], { colour: shirt }, { lean: 0.06, high: 0.56 }),
      ...head([0.2, 1.4, 0], { skin: SKIN }),
      ...[1, -1].flatMap((side) => [
        ...jointed([[0.18, 1.34, side * 0.18], [0.36, 1.12, side * 0.3], [0.64, 1.08, side * 0.27]], [0.06, 0.047, 0.032], { colour: shirt }, { bareFrom: 0.15, skin: SKIN }), // prettier-ignore
        ...jointed([[0.14, 0.9, side * 0.1], [0.54, 0.85, side * 0.16], [0.6, 0.44, side * 0.17]], [0.09, 0.07, 0.05], { colour: [0.12, 0.1, 0.08] }), // prettier-ignore
      ]),
      ...tube(
        [
          [0.62, 1.06, -0.34, 0.018],
          [0.72, 1.07, 0, 0.022],
          [0.62, 1.06, 0.34, 0.018],
        ],
        { colour: BLACK },
        { sides: 5 },
      ), // the handlebar // prettier-ignore
      ...torso([-0.78, 0.84, 0.24], { colour: [0.3, 0.05, 0.12] }, { high: 0.54, isSlim: true }),
      ...head([-0.77, 1.35, 0.24], { skin: SKIN, hair: 'bun' }),
      ...tube([[-0.74, 0.88, 0.24, 0.1, 0.16], [-0.38, 0.9, 0.24, 0.09, 0.15], [-0.3, 0.45, 0.24, 0.08, 0.14]], { colour: [0.3, 0.05, 0.12] }, { sides: 6 }), // prettier-ignore
      box([0.06, 0.07, 1.2], [-1.4, 0.42, 0], GREY),
      ...paintedWheels([-0.86], 0.57, 0.24, 0.13),
      ...paintedWheels([1.06], 0, 0.24, 0.12),
      ...[0.34, -0.34].flatMap((z) => [
        { ...ball(0.085, [1.3, 0.8, z], WHITE_LIGHT, [0.5, 1, 1], 8), glow: 1 },
        ball(0.1, [1.275, 0.8, z], STEEL, [0.5, 1, 1], 8),
        box([0.03, 0.14, 0.11], [-1.41, 0.76, z * 1.25], RED_LIGHT, { glow: 0.5 }),
      ]),
    ],
    farParts: [
      ...tube([[-1.38, 0.7, 0, 0.3, 0.6], [-0.1, 0.65, 0, 0.3, 0.62]], { colour: paintBelow }, { sides: 5, square: 4 }), // prettier-ignore
      ...tube([[1, 0.36, 0, 0.2, 0.45], [1.02, 0.8, 0, 0.3, 0.55], [0.99, 1.05, 0, 0.08, 0.5]], { colour: paintMask }, { sides: 6 }), // prettier-ignore
      ...tube([[-1.36, 1.05, 0, 0.05, 0.64], [-1.2, 1.7, 0, 0.1, 0.66], [-0.9, 1.83, 0, 0.05, 0.66], [0.7, 1.8, 0, 0.05, 0.66], [0.9, 1.6, 0, 0.03, 0.62]], { colour: paintHood }, { sides: 4, square: 5 }), // prettier-ignore
      ...tube([[-0.8, 0.9, 0, 0.2, 0.5], [-0.8, 1.5, 0, 0.12, 0.3]], { colour: SEAT }, { sides: 5 }), // prettier-ignore
      ...tube([[0.15, 0.9, 0, 0.15, 0.2], [0.18, 1.55, 0, 0.1, 0.12]], { colour: shirt }, { sides: 5 }), // prettier-ignore
      ...wheels([-0.86], 0.57, 0.24, { width: 0.13, isPlain: true }),
      ...wheels([1.06], 0, 0.24, { width: 0.12, isPlain: true }),
    ],
  };
};

/** A rickshaw that is pedalled, with a hood and two seats behind */
export const makeCycleRickshaw = ({ hood = '#a8322a', seat = '#d99a1f' } = {}) => ({
  parts: [
    ...wheels([-0.8], 0.5, 0.33, { width: 0.05 }),
    ...wheels([1.05], 0, 0.33, { width: 0.05 }),
    limb(0.02, 0.02, 1.1, [0.55, 0.62, 0], STEEL, { tilt: 1.35, sides: 5 }),
    limb(0.02, 0.02, 0.7, [1, 0.7, 0], STEEL, { tilt: -0.3, sides: 5 }),
    box([0.04, 0.04, 0.5], [0.9, 1.06, 0], STEEL),
    box([0.7, 0.1, 0.95], [-0.75, 0.72, 0], colourOf(seat)),
    box([0.08, 0.5, 0.95], [-1.1, 0.98, 0], colourOf(seat)),
    body(
      [
        [-0.35, 1.6],
        [-0.55, 1.78],
        [-1, 1.74],
        [-1.22, 1.4],
        [-1.2, 0.9],
        [-1.16, 0.9],
        [-1.14, 1.38],
        [-0.96, 1.68],
        [-0.56, 1.72],
      ],
      1,
      colourOf(hood),
      { round: 0, sheet: false },
    ),
    ...torso([0.24, 0.98, 0], { colour: [0.45, 0.42, 0.36] }, { lean: 0.14, high: 0.56 }),
    ...head([0.39, 1.51, 0], { skin: SKIN }),
    ...[0.1, -0.1].flatMap((z) => [
      limb(0.055, 0.075, 0.46, [0.42, 0.88, z], [0.12, 0.13, 0.16], { tilt: 1.0, sides: 6 }),
      limb(0.04, 0.05, 0.44, [0.56, 0.52, z], SKIN, { tilt: -0.25, sides: 6 }),
      limb(0.035, 0.045, 0.52, [0.62, 1.22, z * 2], [0.45, 0.42, 0.36], { tilt: 1.25, sides: 6 }),
    ]),
    ...torso([-0.84, 0.78, 0.2], { colour: [0.1, 0.25, 0.4] }, { high: 0.54 }),
    ...head([-0.83, 1.28, 0.2], { skin: SKIN }),
    ...tube([[-0.8, 0.84, 0.2, 0.09, 0.14], [-0.44, 0.86, 0.2, 0.08, 0.13], [-0.36, 0.45, 0.2, 0.07, 0.12]], { colour: [0.09, 0.08, 0.07] }, { sides: 6 }), // prettier-ignore
  ],
});
