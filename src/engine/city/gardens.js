import { seededRandom } from '../math.js';

/* Trees and visitors around the landmarks. Places are [x, z] in the metres of a landmark: landmarkSet turns them to where it stands */

const KINDS = ['round', 'umbrella', 'tall', 'palm', 'red', 'pink', 'bush'], // numbered as in tree.vert.glsl
  SQUARE = 1000;

/** Trees in a row. trees: { kind, high: metres }, every so many metres */
export const rowOfTrees = ([ax, az], [bx, bz], every, { kind = 'round', high = 8 } = {}) => {
  const count = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / every));
  return Array.from({ length: count + 1 }, (_, i) => {
    const share = i / count;
    return [ax + (bx - ax) * share, az + (bz - az) * share, kind, high * (0.88 + 0.24 * ((i * 0.618) % 1))];
  });
};
/** Trees here and there in a rectangle [west, north, east, south]. isFree: where they may stand */
export const scatterTrees = (
  [west, north, east, south],
  count,
  { kinds = ['round', 'umbrella', 'tall'], high = [7, 13], isFree = () => true, seed = 1 } = {},
) => {
  const random = seededRandom(seed),
    trees = [];
  for (let i = 0; i < count; i++) {
    const [x, z, which, share] = [west + random() * (east - west), north + random() * (south - north), random(), random()];
    if (isFree(x, z)) trees.push([x, z, kinds[Math.floor(which * kinds.length)], high[0] + share * (high[1] - high[0])]);
  }
  return trees;
};
/** People who stand and look, in twos and threes. y: how high the floor is */
export const crowd = ([west, north, east, south], count, { y = 0, seed = 2, isFree = () => true } = {}) => {
  const random = seededRandom(seed),
    people = [];
  while (people.length < count) {
    const [x, z] = [west + random() * (east - west), north + random() * (south - north)],
      group = 1 + Math.floor(random() * 3);
    if (!isFree(x, z) && random() < 0.99) continue;
    for (let i = 0; i < group; i++) people.push([x + i * 0.7, z + random() * 0.8, y, random() * 2 * Math.PI]);
  }
  return people.slice(0, count);
};

/** All of them by square of the map, in the numbers of readTrees in city-format.js */
export const plantTrees = (trees = []) => {
  const squares = new Map();
  for (const tree of trees) {
    const key = `${Math.floor(tree.x / SQUARE)},${Math.floor(tree.z / SQUARE)}`;
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(tree);
  }
  /** Puts those of a square before the trees of the map there: from afar only the first ones are drawn */
  return (i, j, { count, places, looks }) => {
    const own = squares.get(`${i},${j}`) ?? [];
    return {
      count: count + own.length,
      places: Float32Array.from([...own.flatMap(({ x, z }) => [x, z]), ...places]),
      looks: Uint8Array.from([
        ...own.flatMap(({ kind, high }, n) => [KINDS.indexOf(kind), Math.min(255, high * 10), (n * 73) & 255, 0]),
        ...looks,
      ]),
    };
  };
};
