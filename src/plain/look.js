/** What a city outside South Asia starts with: pale plaster, brick, grey and red roofs that slope, and green between the houses. See engine/city/look.js */
export const LOOK = {
  walls: [
    [0.3, [0.93, 0.92, 0.89]],
    [0.46, [0.88, 0.84, 0.76]],
    [0.6, [0.66, 0.41, 0.31]],
    [0.7, [0.8, 0.8, 0.79]],
    [0.8, [0.9, 0.82, 0.62]],
    [0.87, [0.74, 0.79, 0.83]],
    [0.94, [0.55, 0.35, 0.28]],
    [1, [0.62, 0.61, 0.59]],
  ],
  roofs: [
    [0.4, [0.5, 0.5, 0.51]],
    [0.62, [0.62, 0.61, 0.6]],
    [0.8, [0.4, 0.4, 0.42]],
    [0.94, [0.6, 0.36, 0.28]],
    [1, [0.8, 0.8, 0.79]],
  ],
  sheds: [
    [0.55, [0.72, 0.74, 0.75]],
    [0.85, [0.55, 0.57, 0.59]],
    [1, [0.5, 0.42, 0.38]],
  ],
  tiled: [0.12, 0.9],
  large: [[0.3, 6], [0.56, 7], [0.82, 8], [1, 4]], // prettier-ignore
  middle: [[0.4, 4], [0.66, 6], [0.88, 7], [1, 5]], // prettier-ignore
  high: [[0.2, 5], [0.4, 4], [0.72, 7], [0.94, 8], [1, 6]], // prettier-ignore
  ground: [0.86, 0.9, 0.9],
  grass: [0.88, 1.04, 0.84],
  urban: 0.3,
  grassy: 0.22,
  leaves: [0.9, 1.02, 0.86],
  water: [0.95, 1, 1.05],
  weeds: 0,
  painted: [0.86, 0.88, 0.92],
  haze: { colour: '#c6d0d8', share: 0.3, thick: 1 },
};
