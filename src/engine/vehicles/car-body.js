import { cellsOf, curve, mix, skin } from './skin.js';

/* The body of a car, as one smooth skin: walls around the lower part with a lid of bonnet and boot, and the cabin with its glass */

const FACE = [0, 0.32, 0.6, 0.78]; // across the front and the back: shares of half the width

/** Both halves of an outline, from the half with z > 0: back in the middle, along the side, front in the middle */
const mirrored = (half) => [
  ...half,
  ...half
    .slice(1, -1)
    .reverse()
    .map((point) => ({ ...point, z: -point.z })),
];
/** A lid over a ring that mirrored() made. shares: 0 at the edge, 1 in the middle. heightAt(point, share) */
const lid = (ring, count, shares, heightAt, paint) => {
  const half = ring.slice(0, count),
    other = (k) => (k == 0 || k == count - 1 ? half[k] : ring[ring.length - k]),
    rows = half.map((point, k) => {
      const across = [
        ...shares.map((share) => 1 - share / 2),
        ...shares
          .slice(0, -1)
          .reverse()
          .map((share) => share / 2),
      ];
      return across.map((share) => {
        const [z, x] = [mix(point.z, other(k).z, share), point.x],
          fromEdge = 1 - Math.abs(2 * share - 1);
        return [x, fromEdge ? heightAt(point, fromEdge) : point.y, z];
      });
    });
  return cellsOf(rows, paint, false);
};

/**
 * shape: { back, front, width, low, deck: the line of bonnet, belt and boot [[x, y]], square: how square seen from above, bow: how round
 * the front is, axles, arch, wheelY, hasRoundLamps: they
 * are painted, cabin: { foot: [back, front], top: [back, front], roof: [[x, y]], narrow, posts: [[x at the foot, x at
 * the top, 'glass' | 'post' | 'body' up to the next]] }, lampsAhead, lampsBehind: [from, to] shares of the height }
 * paints: { side, front, back: each { body, lamp, tail }, lid, roof, dark, glass, screen, rear }. isFar: with fewer corners
 */
export const carBody = (shape, paints, isFar = false) => {
  const { back, front, width, low, deck, square = 7, bow = 0.12, axles, arch, wheelY, cabin } = shape,
    [half, middle, long] = [width / 2, (front + back) / 2, (front - back) / 2],
    deckAt = curve(deck);
  // from above: the sides, with a corner at every few centimetres of the wheel arches
  const stops = isFar
      ? [-0.93, -0.72, -0.5, 0, 0.5, 0.72, 0.93].map((share) => middle + share * long)
      : [
          ...axles.flatMap((x) => [-1, -0.92, -0.7, -0.38, 0, 0.38, 0.7, 0.92, 1].map((share) => x + share * arch)),
          middle - 0.3,
          middle + 0.3,
          middle,
          back + 0.07 * long,
          front - 0.07 * long,
          back + 0.025 * long,
          front - 0.025 * long,
        ],
    sideAt = (x) => half * (1 - Math.abs((x - middle) / long) ** square) ** (1 / square),
    faceAt = (share, way) =>
      middle + way * (long * (1 - share ** square) ** (1 / square) - bow * share * share * (way > 0 ? 1 : 0.6)),
    faces = isFar ? [0, 0.7] : FACE,
    plan = mirrored([
      ...faces.map((share) => ({ x: faceAt(share, -1), z: share * half, isFace: true })),
      ...stops
        .filter((x) => x > faceAt(faces.at(-1), -1) && x < faceAt(faces.at(-1), 1))
        .sort((a, b) => a - b)
        .map((x) => ({ x, z: sideAt(x) })),
      ...[...faces].reverse().map((share) => ({ x: faceAt(share, 1), z: share * half, isFace: true })),
    ]),
    count = plan.length / 2 + 1;
  const lowAt = (x) => {
    for (const axle of axles) {
      const away = Math.abs(x - axle);
      if (away < arch * 0.9999) return Math.max(low, wheelY + Math.sqrt(arch * arch - away * away));
    }
    return low;
  };
  const [aheadFrom, aheadTo] = shape.lampsAhead ?? [0.72, 0.93],
    [behindFrom, behindTo] = shape.lampsBehind ?? [0.62, aheadTo],
    // height as a share, and how far inwards
    levels = isFar
      ? [
          [0, 0.04],
          [0.4, 0],
          [0.85, 0.01],
          [1, 0.09],
        ]
      : [
          [0, 0.07],
          [0.1, 0.02],
          [0.34, 0],
          [Math.min(aheadFrom, behindFrom), 0],
          [Math.max(aheadFrom, behindFrom), 0.006],
          [aheadTo, 0.03],
          [1, 0.1],
        ],
    walls = levels.map(([share, inwards]) =>
      plan.map(({ x, z }) => {
        const [foot, top] = [isFar ? low : lowAt(x), deckAt(x)];
        return [middle + (x - middle) * (1 - inwards / long), Math.max(foot, mix(low, top, share)), z * (1 - inwards / half)];
      }),
    );
  const isLamp = (row, k) => {
    if (isFar) return false;
    const [a, b] = [plan[k], plan[(k + 1) % plan.length]],
      [x, z] = [(a.x + b.x) / 2, Math.abs(a.z + b.z) / 2],
      share = (levels[row][0] + levels[row + 1][0]) / 2,
      isAhead = x > middle;
    if (Math.abs(x - middle) < long * 0.8 || z < half * 0.44) return false;
    if (isAhead && shape.hasRoundLamps) return false;
    const [from, to] = isAhead ? [aheadFrom, aheadTo] : [behindFrom, behindTo];
    return share > from && share < to ? (isAhead ? 'lamp' : 'tail') : false;
  };
  // which picture a piece shows
  const sideOf = (k) => {
    const [a, b] = [plan[k], plan[(k + 1) % plan.length]];
    if (Math.abs(a.z + b.z) / 2 < half * FACE.at(-1) && Math.abs((a.x + b.x) / 2 - middle) > long * 0.7)
      return a.x > middle ? 'front' : 'back';
    return 'side';
  };
  const top = plan.map(({ x, z }, k) => ({ x: walls.at(-1)[k][0], y: walls.at(-1)[k][1], z: walls.at(-1)[k][2], of: x, zOf: z }));
  const cells = [
    ...cellsOf(walls, (row, k) => (row == walls.length - 2 ? paints.lid : paints[sideOf(k)][isLamp(row, k) || 'body'])),
    ...lid(
      top,
      count,
      isFar ? [0, 1] : [0, 0.3, 1],
      ({ y }, share) => y + 0.035 * Math.sqrt(share),
      () => paints.lid,
    ),
  ];

  // the cabin: from an outline at the belt to a smaller one at the roof
  const { foot, top: up, roof, narrow = 0.2, posts, curved = 0.16 } = cabin,
    roofAt = curve(roof),
    [wide, wideUp] = [half - 0.085, half - 0.085 - narrow],
    pane = isFar ? [0, 0.93] : [0, 0.5, 0.93],
    ends = (at, way) =>
      pane.map((share) => ({
        foot: foot[at] - way * curved * share ** 2,
        top: up[at] - way * curved * 0.7 * share ** 2,
        share,
        kind: share == 0.93 ? 'body' : 'pane',
      })),
    outline = [
      ...ends(0, -1),
      ...posts.map(([x, xUp, kind]) => ({ foot: x, top: xUp, share: 1, kind })),
      ...ends(1, 1)
        .reverse()
        .map((one, i, { length }) => ({ ...one, kind: i < length - 1 ? 'pane' : 'body' })),
    ],
    ring = (lift, bulge, lower) =>
      mirrored(
        outline.map(({ foot: a, top: b, share, kind }) => {
          const x = mix(a, b, lift);
          return { x, y: mix(deckAt(a) - 0.03, roofAt(b) - lower, lift), z: share * (mix(wide, wideUp, lift) + bulge), kind };
        }),
      ),
    rings = isFar
      ? [ring(0, 0, 0.05), ring(1, 0, 0.05)]
      : [ring(0, 0, 0.07), ring(0.13, 0.006, 0.07), ring(0.5, 0.022, 0.07), ring(0.88, 0.012, 0.07), ring(1, 0, 0.07)],
    crown = ring(1, isFar ? 0 : -0.06, isFar ? 0.05 : 0.02).map((point) => ({
      ...point,
      x: isFar ? point.x : mix(point.x, (up[0] + up[1]) / 2, 0.05),
    })),
    asPoints = (list) => list.map(({ x, y, z }) => [x, y, z]),
    columns = outline.length,
    kindOf = (k) => (k < columns - 1 ? outline[k].kind : outline[2 * columns - 3 - k].kind),
    glassRows = isFar ? [0, 0] : [1, 2];
  const cabinPaint = (row, k) => {
    const kind = kindOf(k);
    if (row < glassRows[0]) return kind == 'pane' || kind == 'glass' ? paints.dark : paints.roof;
    if (row > glassRows[1] || kind == 'body') return paints.roof;
    if (kind == 'post') return paints.dark;
    if (kind == 'glass') return paints.glass;
    const isAhead = (k < columns - 1 ? k : 2 * columns - 3 - k) > columns / 2;
    return isAhead ? paints.screen : paints.rear;
  };
  const cabinCells = [
    ...cellsOf([...rings, ...(isFar ? [] : [crown])].map(asPoints), cabinPaint),
    ...lid(
      crown,
      columns,
      isFar ? [0, 1] : [0, 0.35, 1],
      ({ y }, share) => y + 0.03 * Math.sqrt(share),
      () => paints.roof,
    ),
  ];
  return [...skin(cells), ...skin(cabinCells)];
};
