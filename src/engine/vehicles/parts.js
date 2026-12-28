import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { floats } from '../geometry.js';

// Vehicles look along x and stand on y = 0. Left is -z: that is the side of the kerb and of the doors where people drive on the left

export const PAINT = [-1, 0, 0], // each vehicle has its own
  GLASS = [0.02, 0.025, 0.03],
  BLACK = [0.015, 0.015, 0.016],
  GREY = [0.32, 0.33, 0.34],
  STEEL = [0.5, 0.51, 0.52],
  WHITE_LIGHT = [1, 0.95, 0.8],
  RED_LIGHT = [0.8, 0.03, 0.02],
  AMBER_LIGHT = [0.9, 0.35, 0.02];
const HUB = [0.17, 0.175, 0.18];
export const colourOf = (hex) => new THREE.Color(hex).toArray();

/** A box around x, y, z. top: how much shorter it is at the top. sheet: it shows what is painted there, see sheets.js */
export const box = ([width, height, depth], [x, y, z], colour, { top = 1, glow = 0, sheet = false } = {}) => {
  const geometry = new THREE.BoxGeometry(width, height, depth),
    { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0) continue;
    position.setX(i, position.getX(i) * top);
    position.setZ(i, position.getZ(i) * (top < 1 ? 0.86 : 1));
  }
  return { geometry: geometry.translate(x, y, z), colour, glow, sheet };
};
/** The outline of the side with wheel arches cut into its lower edge. upper: the other corners, from the front to the back */
export const withArches = ({ back, front, low, axles, arch, wheelY }, upper) => {
  const points = [[back, low]],
    half = Math.acos(Math.min(1, Math.max(-1, (low - wheelY) / arch)));
  for (const x of axles)
    for (let i = 0; i <= 8; i++) {
      const angle = Math.PI / 2 + half - (i / 8) * 2 * half;
      points.push([x + Math.cos(angle) * arch, wheelY + Math.sin(angle) * arch]);
    }
  return [...points, [front, low], ...upper];
};
/**
 * A shape seen from the side, [x, y] all around, as wide as width, with round edges. lean: how much narrower it gets for each metre
 * above the height from
 */
export const body = (points, width, colour, { round = 0.05, steps = 2, from = 99, lean = 0, sheet = true, glow = 0 } = {}) => {
  const outline = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))),
    depth = width - 2 * round,
    geometry = new THREE.ExtrudeGeometry(outline, {
      depth,
      bevelEnabled: round > 0,
      bevelThickness: round,
      bevelSize: round,
      bevelOffset: -round,
      bevelSegments: steps,
      curveSegments: 1,
    }).translate(0, 0, -depth / 2),
    { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const above = position.getY(i) - from;
    if (above > 0) position.setZ(i, position.getZ(i) * (1 - above * lean));
  }
  return { geometry: toCreasedNormals(geometry, 0.75), colour, glow, sheet };
};
/** Wheels with a hub, on both sides. places: where along x */
export const wheels = (places, side, radius, { width = 0.2, hub = HUB, isPlain = false } = {}) =>
  places.flatMap((x) =>
    (side ? [side, -side] : [0]).flatMap((z) => {
      const wheel = (r, wide, colour) => ({
        geometry: new THREE.CylinderGeometry(r, r, wide, isPlain ? 7 : r > 0.35 ? 16 : 12)
          .rotateX(Math.PI / 2)
          .translate(x, radius, z),
        colour,
      });
      return isPlain ? [wheel(radius, width, BLACK)] : [wheel(radius, width, BLACK), wheel(radius * 0.56, width + 0.02, hub)];
    }),
  );
/** Wheels with the tyre and rim that are painted in the picture of the vehicle: paint.wheel, see below */
export const paintedWheels = (places, side, radius, width = 0.2) =>
  places.flatMap((x) =>
    (side ? [side, -side] : [0]).flatMap((z) => [
      {
        geometry: new THREE.CylinderGeometry(radius, radius, width, 18, 1, true).rotateX(Math.PI / 2).translate(x, radius, z),
        colour: BLACK,
      },
      ...[1, -1]
        .filter((way) => way * z >= 0)
        .map((way) => ({
          geometry: new THREE.CircleGeometry(radius, 18)
            .rotateY(way > 0 ? 0 : Math.PI)
            .translate(x, radius, z + (way * width) / 2),
          colour: BLACK,
          sheet: { wheel: [x, radius, radius] },
        })),
    ]),
  );
/** Paints a wheel. rim: how large, as a share. spokes: 0 for a steel disc with holes */
export const wheelPaint =
  ({ rim = 0.7, spokes = 5, colour = '#a9adb0' } = {}) =>
  (p) => {
    const at = (angle, away) => [Math.cos(angle) * away, 1 + Math.sin(angle) * away];
    p.rect(-1, 1, 0, 2, '#0c0c0d', 128);
    p.disc(0, 1, 0.9, '#141415', 128);
    p.disc(0, 1, rim + 0.03, '#050505', 128);
    p.disc(0, 1, rim, colour, 128);
    p.disc(0, 1, rim * 0.88, spokes ? '#101112' : '#74787b', 128);
    for (let i = 0; i < spokes; i++) {
      const turn = (i / spokes) * 2 * Math.PI + Math.PI / 2;
      p.area(
        [at(turn - 0.5, rim * 0.2), at(turn - 0.2, rim * 0.9), at(turn + 0.2, rim * 0.9), at(turn + 0.5, rim * 0.2)],
        colour,
        128,
      );
      p.area(
        [at(turn - 0.12, rim * 0.34), at(turn - 0.07, rim * 0.84), at(turn + 0.07, rim * 0.84), at(turn + 0.12, rim * 0.34)],
        '#6b6f73',
        128,
      );
    }
    if (!spokes) for (let i = 0; i < 8; i++) p.disc(...at((i / 8) * 2 * Math.PI, rim * 0.68), rim * 0.12, '#0b0b0c', 128);
    p.disc(0, 1, rim * 0.27, colour, 128);
    p.disc(0, 1, rim * 0.17, spokes ? '#3a3d40' : '#a31b16', 128);
  };
/** A round piece that gets narrower: radius below and above. flat: how flat from front to back. tilt: forwards, in radians */
export const limb = (below, above, height, [x, y, z], colour, { flat = 1, glow = 0, tilt = 0, aside = 0, sides = 8 } = {}) => ({
  geometry: new THREE.CylinderGeometry(above, below, height, sides)
    .scale(flat, 1, 1)
    .rotateZ(-tilt)
    .rotateX(aside)
    .translate(x, y, z),
  colour,
  glow,
});
export const ball = (radius, [x, y, z], colour, [wide, high, deep] = [1, 1, 1], detail = 9) => ({
  geometry: new THREE.SphereGeometry(radius, detail, detail - 3).scale(wide, high, deep).translate(x, y, z),
  colour,
});
/** Lamps in front and behind, at both sides */
export const lamps = ({ front, back, y, z, size = [0.16, 0.3], backY = y, backSize = size }) =>
  [z, -z].flatMap((side) => [
    box([0.05, ...size], [front, y, side], WHITE_LIGHT, { glow: 1 }),
    box([0.05, ...backSize], [back, backY, side], RED_LIGHT, { glow: 0.5 }),
  ]);

/**
 * One geometry from the parts. place: where its pictures are, see sheets.js. aColour: a red below 0 means the paint of the vehicle, the
 * fourth number how much it glows. aSheet: where in the picture, and in which one; the first is below 0 where there is none,
 * and -3 for cloth and skin, which do not shine
 */
export const join = (parts, place) => {
  const [positions, normals, colours, sheets] = [[], [], [], []];
  for (const { geometry, colour, glow = 0, sheet, isMatt } of parts) {
    const { position, normal } = (geometry.index ? geometry.toNonIndexed() : geometry).attributes;
    for (let i = 0; i < position.count; i += 3) {
      const face = [0, 1, 2].map((k) => normal.getX(i + k) + normal.getX(i)).reduce((a, b) => a + b),
        across = [0, 1, 2].reduce((sum, k) => sum + normal.getZ(i + k), 0),
        up = [0, 1, 2].reduce((sum, k) => sum + normal.getY(i + k), 0);
      for (let k = i; k < i + 3; k++) {
        const at = [position.getX(k), position.getY(k), position.getZ(k)];
        positions.push(...at);
        normals.push(normal.getX(k), normal.getY(k), normal.getZ(k));
        colours.push(...colour, glow);
        sheets.push(...(sheet && place ? place.find(sheet, at, [face / 2, up, across]) : [isMatt ? -3 : -1, 0, 0]));
      }
    }
  }
  const joined = new THREE.BufferGeometry();
  joined.setAttribute('position', floats(positions, 3));
  joined.setAttribute('normal', floats(normals, 3));
  joined.setAttribute('aColour', floats(colours, 4));
  joined.setAttribute('aSheet', floats(sheets, 3));
  return joined;
};
