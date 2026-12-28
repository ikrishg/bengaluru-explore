import { HERITAGE } from './heritage.js';

/* Where the well-known buildings stand. Metres, z is south; directions in radians */

export const VIDHANA_SOUDHA = { x: -238, z: -443, angle: -Math.atan2(161, 154) };

// the plain boxes of the city make room here: west, east, north and south edge
export const ROOMS = [
  ...HERITAGE.rooms,
  [278, 320, 408, 446], // UB City
  [326, 403, 383, 473],
  [284, 358, 276, 342],
  [-4020, -3940, -4082, -4015], // World Trade Center
  [-455, -318, -358, -228], // Vikasa Soudha
  [-274, -231, 126, 172], // the library
  [-48, 160, 545, 790], // Kanteerava, the open one
  [-236, -118, 714, 806], // and the hall
  [-724, -630, 2826, 2900], // the Glass House
  [-2386, -2090, -390, 118], // Majestic, the bus stand
  [-2090, -2010, -190, 118],
  [-2010, -1988, -80, 20],
];
// no trees there: x, z, radius
export const CLEARINGS = HERITAGE.clearings;
// their shadows are those of boxes: x, z, width, depth, direction, height
const BOXES = [
  [301.5, 427.5, 38, 34, 0.42, 96],
  [301.5, 427.5, 16, 14, 0.42, 116],
  [374, 456, 62, 32, 0.42, 68],
  [385, 400, 62, 24, 0.42, 48],
  [321.6, 308, 50, 50, 0, 10],
  [-3983, -4049, 84, 36, 0.42, 118],
  [-386.3, -292.7, 118, 82, 0.724, 24],
  [-250, 148, 26, 34, 0.27, 11],
  [55, 668, 226, 140, -1.757, 9],
  [-176.9, 760, 108, 78, 0.17, 18],
  [-677, 2864, 76, 17, 0.25, 10],
  [-687, 2861, 17, 66, 0.25, 10],
  [-2292, -365, 53, 26, 0, 11],
  [-2306, 96, 89, 17, 0, 9],
  [-2070, -110, 15, 71, 0, 8],
  [-1999, -32, 16, 79, 0, 11],
];
// Vidhana Soudha around its two courts, from its middle: x, z, width, depth, height
const WINGS = [
  [0, -50, 206, 24, 21],
  [0, 48, 206, 24, 21],
  [-98, -1, 26, 124, 23],
  [98, -1, 26, 124, 23],
  [0, 3, 56, 126, 26],
  [0, 34, 21, 21, 54],
].map(([x, z, width, depth, height]) => {
  const { x: middleX, z: middleZ, angle } = VIDHANA_SOUDHA,
    [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  return [middleX + x * cosine - z * sine, middleZ + x * sine + z * cosine, width, depth, angle, height];
});

export const SHADOW_BOXES = [...BOXES, ...HERITAGE.boxes, ...WINGS];
