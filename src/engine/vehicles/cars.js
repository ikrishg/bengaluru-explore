import { BLACK, PAINT, STEEL, ball, body, box, lamps, paintedWheels, wheelPaint, wheels, withArches } from './parts.js';
import { MATT, PAINTED, SHINY } from './sheets.js';
import { carBody } from './car-body.js';
import { tube } from './skin.js';
import { numberPlate } from './buses.js';

const PANE = '#161c20',
  SEAM = 0.014,
  HOUSING = '#2a3034';

/** Who sits behind a pane, and the seats. at: across or along; y: where the pane begins */
const people = (p, places, y) => {
  for (const at of places) {
    p.rect(at - 0.17, at + 0.17, y - 0.1, y + 0.2, '#0d1012', SHINY, 0.08);
    if (p.random() < 0.75) p.disc(at, y + 0.18, 0.085, '#12110f', SHINY);
  }
};
/** The lamps, where carBody() leaves room for them. [from, to] are heights */
const lampsAhead = (p, half, [from, to]) => {
  const high = to - from;
  for (const way of [1, -1]) {
    p.rect(way * half * 0.4, way * half, from - 0.03, to + 0.05, HOUSING, MATT);
    p.rect(way * half * 0.46, way * half, to - high * 0.2, to, '#eef3f5', MATT);
    for (const [share, size] of [
      [0.6, 0.36],
      [0.8, 0.42],
    ]) {
      // prettier-ignore
      p.disc(way * half * share, from + high * 0.42, high * size, '#8f999e', MATT);
      p.disc(way * half * share, from + high * 0.42, high * size * 0.66, '#f2f6f7', MATT);
    }
  }
};
const lampsBehind = (p, half, [from, to]) => {
  const high = to - from;
  for (const way of [1, -1]) {
    p.rect(way * half * 0.4, way * half, from - 0.03, to + 0.05, '#6d0d0b', MATT);
    p.rect(way * half * 0.46, way * half, from + high * 0.55, from + high * 0.85, '#c4231b', MATT);
    p.rect(way * half * 0.62, way * half, from + high * 0.12, from + high * 0.3, '#d9d2c8', MATT);
    p.rect(way * half * 0.46, way * half * 0.6, from + high * 0.12, from + high * 0.3, '#c96a14', MATT);
  }
};
const paintCar = ({
  back,
  front,
  width,
  axles,
  wheelY,
  arch,
  belt,
  height,
  posts,
  plate,
  plateColour,
  isTaxi,
  hasLadder,
  isClassic,
  hasCladding,
  rims,
  heights,
}) => ({
  wheel: wheelPaint(rims),
  side: (p) => {
    p.rect(back, front, belt + 0.05, height, PANE, SHINY); // seen only where the glass is
    people(p, [posts[0][0] + 0.55, front * 0.12], belt + 0.06);
    p.shade(back, front, 0.2, 0.34, 0.25, 0.75);
    if (hasCladding) {
      p.rect(back, front, 0.1, 0.36, '#17181a', MATT);
      for (const x of axles) p.disc(x, wheelY, arch + 0.07, '#17181a', MATT);
    } else for (const x of axles) p.disc(x, wheelY, arch + 0.018, '#0a0a0b', MATT);
    const doors = [posts[0][0] - 0.02, posts.find(([, , kind]) => kind == 'post')?.[0] + 0.04, front * 0.45];
    for (const x of doors) p.line(x, 0.32, belt - 0.02, SEAM);
    p.shade(doors[0], doors[2], 0.32, 0.333, 0.6, 0.6);
    for (const x of doors.slice(0, 2)) {
      p.rect(x + 0.08, x + 0.27, belt - 0.155, belt - 0.11, isClassic ? '#b8bcbd' : '#ffffff', isClassic ? MATT : PAINTED, 0.02);
      p.shade(x + 0.08, x + 0.27, belt - 0.17, belt - 0.15, 0.5, 0.1);
    }
    // the crease along the doors, and the shadow below it
    p.shade(back + 0.2, front - 0.3, belt - 0.27, belt - 0.21, 0.24, 0);
    p.shade(back + 0.3, front - 0.5, 0.4, 0.46, 0, 0.18);
    if (!isClassic) {
      p.rect(front - 0.5, front, heights.ahead[0] - 0.02, heights.ahead[1] + 0.05, HOUSING, MATT);
      p.rect(front - 0.5, front, heights.ahead[1] - 0.03, heights.ahead[1], '#dfe6e9', MATT);
      p.rect(front - 0.36, front - 0.28, heights.ahead[0], heights.ahead[1] - 0.04, '#c96a14', MATT, 0.02);
    }
    p.rect(back, back + 0.42, heights.behind[0] - 0.02, heights.behind[1] + 0.05, '#7d100d', MATT);
    if (isClassic) p.rect(back + 0.15, front - 0.2, belt - 0.3, belt - 0.27, '#a9adad', MATT);
    if (hasLadder) p.rect(back + 0.5, front - 0.9, belt - 0.42, belt - 0.34, '#e3b413', MATT);
  },
  front: (p) => {
    const half = width / 2;
    p.rect(-half, half, belt, height, PANE, SHINY);
    p.shade(-half, half, height - 0.22, height - 0.05, 0.6, 0);
    people(p, [0.36, -0.36], belt + 0.1);
    p.rect(-0.56, -0.2, belt + 0.02, belt + 0.12, '#07080a', SHINY, 0.05); // the wheel, on the right
    if (!isClassic) lampsAhead(p, half, heights.ahead);
    if (isClassic) {
      p.rect(-half + 0.34, half - 0.34, 0.56, 0.78, '#0d0e0f', MATT, 0.03);
      for (let y = 0.58; y < 0.77; y += 0.036) p.rect(-half + 0.36, half - 0.36, y, y + 0.014, '#b4b8b8', MATT);
      p.rect(-half + 0.02, half - 0.02, 0.36, 0.47, '#b9bdbd', MATT, 0.03);
      for (const z of [half - 0.22, 0.22 - half]) p.disc(z, 0.68, 0.125, '#c4c8c8', MATT);
      numberPlate(p, 0.3, plate, { colour: plateColour, width: 0.42 });
      return;
    }
    p.rect(-half + 0.34, half - 0.34, 0.56, 0.68, '#0c0d0e', SHINY, 0.05);
    p.rect(-half + 0.36, half - 0.36, 0.665, 0.68, '#aeb3b5', MATT);
    p.disc(0, 0.625, 0.05, '#c6cacc', MATT);
    p.rect(-half + 0.26, half - 0.26, 0.24, 0.42, '#101112', MATT, 0.07);
    for (let y = 0.27; y < 0.41; y += 0.035) p.rect(-half + 0.34, half - 0.34, y, y + 0.012, '#2a2d2f', MATT);
    for (const z of [half - 0.2, 0.2 - half]) {
      p.rect(z - 0.1, z + 0.1, 0.32, 0.42, '#101112', MATT, 0.04);
      p.disc(z, 0.37, 0.035, '#cdd3d5', MATT);
    }
    if (hasCladding) p.rect(-half + 0.3, half - 0.3, 0.2, 0.25, '#8d9294', MATT, 0.02);
    numberPlate(p, 0.48, plate, { colour: plateColour, width: 0.46 });
  },
  back: (p) => {
    const half = width / 2;
    p.rect(-half, half, belt + 0.04, height, PANE, SHINY);
    for (let y = belt + 0.12; y < height - 0.16; y += 0.05) p.rect(-half + 0.3, half - 0.3, y, y + 0.006, '#4a3524', SHINY);
    p.shade(-half, half, height - 0.2, height - 0.05, 0.5, 0);
    p.rect(-half + 0.14, half - 0.14, 0.2, 0.36, isClassic ? '#b4b8b8' : '#141516', MATT, 0.05);
    p.shade(-half + 0.1, half - 0.1, 0.46, 0.474, 0.55, 0.55);
    for (const z of [half - 0.18, 0.18 - half]) p.shade(z - 0.007, z + 0.007, 0.47, belt, 0.5, 0.5);
    lampsBehind(p, half, heights.behind);
    p.rect(-0.3, 0.3, 0.73, 0.76, '#a4a9ab', MATT, 0.01);
    for (const z of [half - 0.24, 0.24 - half]) p.rect(z - 0.09, z + 0.09, 0.38, 0.42, '#8a120f', MATT, 0.01);
    numberPlate(p, 0.63, plate, { colour: plateColour, width: 0.46 });
    if (isTaxi) p.text('TAXI', -half + 0.5, 0.85, 0.09, '#e9e6da', { long: 0.5 });
  },
});

/** See carBody. belt: where the windows begin. rims: see wheelPaint */
const SHAPES = {
  hatchback: {
    ...{ back: -1.9, front: 1.9, width: 1.72, height: 1.52, low: 0.2, belt: 0.95, axles: [-1.2, 1.22], arch: 0.36, wheelY: 0.3 },
    deck: [[-1.9, 0.98], [-1.2, 1], [0, 0.96], [0.95, 0.93], [1.4, 0.86], [1.72, 0.76], [1.9, 0.66]], // prettier-ignore
    cabin: {
      foot: [-1.78, 1.12],
      top: [-1.44, 0.22],
      roof: [[-1.5, 1.43], [-0.9, 1.51], [-0.3, 1.52], [0.3, 1.46]], // prettier-ignore
      posts: [[-1.6, -1.36, 'body'], [-1.24, -1.12, 'glass'], [-0.38, -0.38, 'post'], [-0.28, -0.3, 'glass'], [0.72, 0.08, 'body'], [0.86, 0.14, 'body']], // prettier-ignore
    },
  },
  sedan: {
    ...{
      back: -2.15,
      front: 2.15,
      width: 1.75,
      height: 1.48,
      low: 0.19,
      belt: 0.93,
      axles: [-1.32, 1.36],
      arch: 0.36,
      wheelY: 0.31,
    },
    deck: [[-2.15, 0.9], [-1.98, 0.97], [-1.5, 0.99], [-0.6, 0.95], [0.9, 0.92], [1.5, 0.84], [1.95, 0.73], [2.15, 0.62]], // prettier-ignore
    cabin: {
      foot: [-1.72, 1.16],
      top: [-0.86, 0.2],
      roof: [[-0.95, 1.41], [-0.4, 1.47], [0.2, 1.43]], // prettier-ignore
      posts: [[-1.52, -0.8, 'body'], [-1.2, -0.68, 'glass'], [-0.36, -0.34, 'post'], [-0.26, -0.26, 'glass'], [0.76, 0.06, 'body'], [0.9, 0.12, 'body']], // prettier-ignore
    },
  },
  suv: {
    ...{ back: -2, front: 2, width: 1.8, height: 1.68, low: 0.24, belt: 1.06, axles: [-1.26, 1.28], arch: 0.4, wheelY: 0.34 },
    ...{ hasCladding: true, hasRails: true, square: 8, bow: 0.1, lampsAhead: [0.66, 0.86] },
    deck: [[-2, 1.06], [-1.2, 1.1], [0, 1.06], [0.95, 1.05], [1.5, 1], [1.84, 0.92], [2, 0.82]], // prettier-ignore
    cabin: {
      foot: [-1.9, 1.16],
      top: [-1.66, 0.42],
      narrow: 0.17,
      roof: [[-1.7, 1.6], [-1.1, 1.67], [-0.2, 1.68], [0.45, 1.61]], // prettier-ignore
      posts: [[-1.72, -1.56, 'body'], [-1.4, -1.3, 'glass'], [-0.42, -0.42, 'post'], [-0.32, -0.34, 'glass'], [0.8, 0.26, 'body'], [0.92, 0.33, 'body']], // prettier-ignore
    },
  },
  // three rows of seats: the taxi to every wedding and airport
  van: {
    ...{
      back: -2.28,
      front: 2.28,
      width: 1.82,
      height: 1.76,
      low: 0.22,
      belt: 1.02,
      axles: [-1.38, 1.42],
      arch: 0.38,
      wheelY: 0.33,
    },
    ...{ square: 8, lampsAhead: [0.68, 0.9] },
    deck: [[-2.28, 1.02], [-1.3, 1.05], [0, 1.02], [1.15, 0.99], [1.75, 0.92], [2.1, 0.82], [2.28, 0.72]], // prettier-ignore
    cabin: {
      foot: [-2.18, 1.5],
      top: [-1.92, 0.5],
      narrow: 0.18,
      roof: [[-1.95, 1.69], [-1.2, 1.76], [-0.3, 1.76], [0.55, 1.67]], // prettier-ignore
      posts: [[-2, -1.84, 'glass'], [-1.36, -1.34, 'post'], [-1.26, -1.26, 'glass'], [-0.28, -0.3, 'post'], [-0.18, -0.22, 'glass'], [1.02, 0.32, 'body'], [1.2, 0.41, 'body']], // prettier-ignore
    },
  },
  // upright, with round lamps: the black taxi of old Bombay, and the Ambassador of Delhi
  classic: {
    ...{
      back: -2.08,
      front: 2.08,
      width: 1.6,
      height: 1.52,
      low: 0.27,
      belt: 0.95,
      axles: [-1.25, 1.24],
      arch: 0.35,
      wheelY: 0.3,
    },
    ...{
      isClassic: true,
      square: 5,
      bow: 0.07,
      rims: { rim: 0.62, spokes: 0, colour: '#b9bdbe' },
      hasRoundLamps: true,
      lampsAhead: [0.66, 0.85],
      lampsBehind: [0.5, 0.85],
    },
    deck: [[-2.08, 0.84], [-1.8, 0.95], [-1.3, 0.99], [0, 0.97], [0.9, 0.97], [1.5, 0.95], [1.9, 0.88], [2.08, 0.8]], // prettier-ignore
    cabin: {
      foot: [-1.5, 0.98],
      top: [-0.98, 0.52],
      narrow: 0.16,
      curved: 0.1,
      roof: [[-1.05, 1.42], [-0.5, 1.51], [0, 1.52], [0.55, 1.44]], // prettier-ignore
      posts: [[-1.36, -0.9, 'body'], [-1.12, -0.8, 'glass'], [-0.28, -0.28, 'post'], [-0.2, -0.2, 'glass'], [0.7, 0.4, 'body'], [0.84, 0.45, 'body']], // prettier-ignore
    },
  },
};
/** A car. kind: one of SHAPES. roof: another colour for it, as on a taxi. isTaxi: with a sign on the roof. hasLadder: with a luggage rack */
export const makeCar = (
  kind,
  { roof = PAINT, plate = 'KA 05 MK 4178', plateColour = '#f2f1ea', isTaxi = false, hasLadder = false } = {},
) => {
  const shape = SHAPES[kind],
    { back, front, width, height, axles, wheelY, belt, cabin, isClassic, hasRails } = shape,
    half = width / 2,
    pane = (sheet) => ({ colour: [0.02, 0.025, 0.03], sheet }),
    paints = {
      ...Object.fromEntries(
        ['side', 'front', 'back'].map((sheet) => [
          sheet,
          {
            body: { colour: PAINT, sheet },
            lamp: { colour: PAINT, sheet, glow: 0.9 },
            tail: { colour: PAINT, sheet, glow: 0.6 },
          },
        ]),
      ),
      lid: { colour: PAINT },
      roof: { colour: roof },
      dark: { colour: BLACK },
      glass: pane('side'),
      screen: pane('front'),
      rear: pane('back'),
    },
    // where the lamps are, in metres
    heightsOf = (shares, y) => shares.map((share) => shape.low + (y - shape.low) * share),
    heights = {
      ahead: heightsOf(shape.lampsAhead ?? [0.72, 0.93], shape.deck.at(-1)[1]),
      behind: heightsOf(shape.lampsBehind ?? [0.62, shape.lampsAhead?.[1] ?? 0.93], shape.deck[0][1]),
    },
    inner = box([(front - back) * 0.84, 0.42, width - 0.4], [0, 0.44, 0], BLACK);
  return {
    size: 512,
    measures: { back, front, width, height },
    paint: paintCar({ ...shape, posts: cabin.posts, plate, plateColour, isTaxi, hasLadder, heights }),
    parts: [
      ...carBody(shape, paints),
      inner,
      ...paintedWheels(axles, half - 0.12, wheelY, 0.2),
      // mirrors, and wipers on the glass
      ...[1, -1].flatMap((side) => [
        ball(0.1, [cabin.foot[1] - 0.42, belt + 0.07, side * (half + 0.03)], isClassic ? STEEL : PAINT, [0.62, 0.68, 1.35], 7),
      ]),
      ...(isClassic
        ? [half - 0.22, 0.22 - half].map((z) => ({
            ...ball(0.105, [front - 0.05, 0.68, z], [0.8, 0.82, 0.8], [0.5, 1, 1], 9),
            glow: 0.9,
          }))
        : []),
      ...(isTaxi ? [body([[-0.09, height - 0.01], [0.09, height - 0.01], [0.05, height + 0.12], [-0.05, height + 0.12]], 0.46, [0.85, 0.8, 0.6], { round: 0.02, steps: 1, sheet: false, glow: 0.5 })] : []), // prettier-ignore
      ...(!isTaxi && !isClassic ? tube([[cabin.top[0] + 0.04, height - 0.07, 0, 0.012, 0.012], [cabin.top[0] + 0.02, height + 0.02, 0, 0.03, 0.01], [cabin.top[0] - 0.06, height + 0.035, 0, 0.008, 0.006]], { colour: roof }, { sides: 5 }) : []), // prettier-ignore
      ...(hasRails && !hasLadder
        ? [1, -1].flatMap((side) => tube([[-1.42, 1.57, side * 0.62, 0.012], [-1.2, 1.7, side * 0.62, 0.016], [0, 1.71, side * 0.62, 0.016], [0.24, 1.57, side * 0.62, 0.012]], { colour: [0.35, 0.36, 0.37] }, { sides: 5 })) // prettier-ignore
        : []),
      ...(hasLadder
        ? [0.5, -0.5]
            .flatMap((z) => [box([1.3, 0.03, 0.03], [-0.3, height + 0.09, z], STEEL)])
            .concat([-0.9, -0.5, -0.1, 0.3].map((x) => box([0.03, 0.03, 1.05], [x, height + 0.09, 0], STEEL)))
        : []),
    ],
    farParts: [...carBody(shape, paints, true), inner, ...wheels(axles, half - 0.12, wheelY, { width: 0.2, isPlain: true })],
  };
};

/** A small lorry with an open or a closed back */
export const makeVan = ({ load = [0.62, 0.63, 0.62], plate = 'KA 51 C 7702', words = '' } = {}) => {
  const [back, front, width, height] = [-1.95, 1.95, 1.58, 1.95];
  return {
    size: 512,
    measures: { back, front, width, height },
    paint: {
      wheel: wheelPaint({ rim: 0.6, spokes: 0 }),
      side: (p) => {
        p.area(
          [
            [0.95, 1.06],
            [1.74, 1.06],
            [1.5, 1.62],
            [0.95, 1.62],
          ],
          PANE,
          SHINY,
        );
        p.line(0.88, 0.4, 1.7);
        p.disc(1.3, 0.27, 0.37, '#0b0c0d', MATT);
        p.rect(1, 1.18, 0.9, 0.94, '#1c1d1e');
        if (words) p.text(words, -0.65, 1.25, 0.2, '#274a86', { long: 2 });
        for (let x = back + 0.3; x < 0.6; x += 0.32) p.line(x, 0.75, 1.85, 0.018);
        p.shade(back, front, 0.2, 0.7, 0, 0.45);
      },
      front: (p) => {
        p.rect(-0.66, 0.66, 1.02, 1.62, PANE, SHINY, 0.08);
        p.rect(-0.45, 0.45, 0.6, 0.78, '#17191a', SHINY, 0.04);
        for (const z of [0.6, -0.6]) p.rect(z - 0.12, z + 0.12, 0.62, 0.82, '#d6dcdd', SHINY, 0.04);
        numberPlate(p, 0.44, plate, { width: 0.46 });
      },
      back: (p) => {
        p.line(0, 0.6, 1.85, 0.03);
        p.text('HORN OK PLEASE', 0, 0.66, 0.1, '#b3261c', { long: 1.3 });
        for (const z of [0.68, -0.68]) p.rect(z - 0.07, z + 0.07, 0.5, 0.68, '#99130f', SHINY);
        numberPlate(p, 0.45, plate, { width: 0.46 });
      },
    },
    parts: [
      body(
        withArches({ back: 0.72, front, low: 0.32, axles: [1.3], arch: 0.34, wheelY: 0.27 }, [
          [front + 0.02, 0.9],
          [front - 0.04, 1.04],
          [1.58, 1.66],
          [1.46, 1.75],
          [0.75, 1.78],
        ]),
        width - 0.06,
        PAINT,
        { round: 0.13, steps: 3 },
      ),
      body(
        [
          [back, 0.62],
          [0.66, 0.62],
          [0.66, 1.92],
          [back, 1.92],
        ],
        width,
        load,
        { round: 0.02, steps: 1 },
      ),
      box([3.4, 0.28, 1.1], [-0.1, 0.5, 0], BLACK),
      ...paintedWheels([-1.2, 1.3], 0.64, 0.27, 0.18),
      ...lamps({
        front: front + 0.005,
        back: back - 0.005,
        y: 0.72,
        z: 0.6,
        size: [0.13, 0.2],
        backY: 0.58,
        backSize: [0.16, 0.12],
      }),
      ...[1, -1].map((side) => box([0.06, 0.24, 0.14], [1.78, 1.25, side * 0.84], BLACK)),
    ],
  };
};
