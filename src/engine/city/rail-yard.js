import { level } from './airport-parts.js';
import { PLAIN } from './landmark-builder.js';
import { rectangle } from './landmark-parts.js';

/* A big station of the main railway: platforms with roofs, two tracks between each, long trains of blue and red coaches */

const PITCH = 21, // metres from platform to platform
  COACH = 23.4;
const BALLAST = [0.17, 0.15, 0.13],
  EDGE = [0.4, 0.39, 0.37],
  RAIL = [0.13, 0.105, 0.09],
  POST = [0.2, 0.21, 0.22];
const PAINT = [[0.035, 0.09, 0.24], [0.27, 0.035, 0.03], [0.035, 0.09, 0.24], [0.3, 0.31, 0.32]]; // prettier-ignore

/** long: of the platforms. The tracks go on for `beyond` metres at each end. trains: [track, middle, coaches] */
export const railYard = ({ x, z, angle, long, platforms, beyond = 70, trains = [], bridges = [] }) => {
  const wide = platforms * PITCH,
    all = long + beyond * 2,
    platformAt = (i) => (i - (platforms - 1) / 2) * PITCH,
    trackAt = (i) => platformAt(Math.floor(i / 2)) + (i % 2 ? 1 : -1) * 7.6;
  return {
    ...{ x, z, angle, room: [all, wide] },
    boxes: Array.from({ length: platforms }, (_, i) => [0, platformAt(i), long * 0.8, 9, 6]),
    make(b) {
      const plain = { wall: PLAIN };
      b.moveTo(x, z, angle);
      level(b, rectangle(all, wide + 6), 0.14, BALLAST, plain);
      for (let i = 0; i < platforms; i++) {
        const at = platformAt(i);
        b.box([long, 1, 9], [0, 0.1, at], EDGE, plain);
        for (const side of [-1, 1]) b.box([long, 0.03, 0.3], [0, 1.1, at + side * 4], [0.5, 0.36, 0.05], plain);
        // the roof: a low gable on posts
        const roof = long * 0.8;
        for (const side of [-1, 1]) {
          const [low, high] = [at + side * 6, at],
            corners = [[-roof / 2, 5.4, low], [roof / 2, 5.4, low], [roof / 2, 6.5, high], [-roof / 2, 6.5, high]]; // prettier-ignore
          b.quad(side > 0 ? corners : corners.reverse(), i % 3 ? [0.3, 0.31, 0.32] : [0.19, 0.24, 0.29], plain);
        }
        for (let along = -roof / 2 + 6; along < roof / 2; along += 18) b.box([0.35, 4.6, 0.35], [along, 1.1, at], POST, plain);
      }
      for (let i = 0; i < platforms * 2; i++)
        for (const side of [-1, 1]) b.box([all, 0.17, 0.16], [0, 0.2, trackAt(i) + side * 0.84], RAIL, plain);
      trains.forEach(([track, middle, coaches], i) => {
        const paint = PAINT[i % PAINT.length];
        for (let k = 0; k < coaches; k++) {
          const at = [middle + (k - (coaches - 1) / 2) * COACH, trackAt(track)];
          b.box([22.4, 0.7, 2.5], [at[0], 0.45, at[1]], [0.05, 0.05, 0.05], plain);
          b.box([22.9, 2.7, 3.2], [at[0], 1.15, at[1]], paint, plain);
          b.box([22.7, 0.4, 2.6], [at[0], 3.85, at[1]], [0.3, 0.3, 0.29], plain);
          // the windows, and a pale band under them
          b.box([19, 0.8, 3.26], [at[0], 2.3, at[1]], [0.025, 0.03, 0.035], plain);
          b.box([22.92, 0.16, 3.24], [at[0], 1.9, at[1]], [0.45, 0.43, 0.36], plain);
        }
      });
      // foot bridges over all of it
      for (const along of bridges) {
        b.box([7, 0.6, wide + 16], [along, 7.4, 0], EDGE, plain);
        for (const side of [-1, 1]) b.box([0.25, 2.4, wide + 16], [along + side * 3.3, 8, 0], [0.16, 0.24, 0.3], plain);
        b.box([7.8, 0.3, wide + 18], [along, 10.6, 0], [0.33, 0.33, 0.32], plain);
        for (let i = 0; i < platforms; i++) b.box([1, 6.3, 1], [along, 1.1, platformAt(i)], POST, plain);
      }
    },
  };
};
