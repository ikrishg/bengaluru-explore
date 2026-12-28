import { IS_SOUTH_ASIA } from '../core/country.js';
import { landmarkSet } from '../engine/city/landmark-parts.js';
import { makePlaces } from '../engine/city/rooms.js';
import { highTowers } from '../engine/city/towers.js';
import { makeCar } from '../engine/vehicles/cars.js';
import { everyday, makeCityBus } from '../engine/vehicles/liveries.js';
import { makeRickshaw } from '../engine/vehicles/rickshaws.js';

const AUTO = {
  role: 'rickshaw',
  share: 100,
  make: () =>
    makeRickshaw({
      colours: { body: '#1b1c1b', hood: '#e2b01a', band: '#e2b01a', mask: '#1b1c1b' },
      words: 'AUTO',
      plate: 'CITY 3',
    }),
  paints: ['#ffffff'],
};
/** Vehicles in colours seen in many cities. boards: where the buses go */
const plainVehicles = (boards) => ({
  mix: IS_SOUTH_ASIA ? { two: 42, car: 34, rickshaw: 12, bus: 6, van: 6 } : { two: 8, car: 70, taxi: 8, bus: 6, van: 8 },
  types: [
    {
      role: 'bus',
      share: 60,
      make: makeCityBus({ boards, name: 'CITY BUS', number: 'CITY 1', bands: [[0.3, 1, '#2f5f9e']] }),
      paints: ['#eceae2'],
    },
    {
      role: 'bus',
      share: 40,
      make: makeCityBus({ boards, kind: 'plain', name: 'CITY BUS', number: 'CITY 2', bands: [[0.3, 1, '#a8322a']] }),
      paints: ['#ece4d0'],
    },
    ...(IS_SOUTH_ASIA ? [AUTO] : []),
    {
      role: 'taxi',
      share: 100,
      make: () => makeCar('sedan', { plate: 'CITY 4', plateColour: '#f2b807' }),
      paints: ['#f2f2ee'],
    },
    ...everyday({ plates: ['CITY 5', 'CITY 6', 'CITY 7'], van: 'GOODS' }),
  ],
});

/** What the 3D view needs of a city that tools/make_city.py has just made. landmarks: your own, as in cities/bangalore/landmarks */
export const plainScene = ({ towers = [], landmarks = [], boards = ['CITY CENTRE'], vehicles, ...own }) => {
  const { buildings, trees, people, ...places } = landmarkSet([...landmarks, ...highTowers(towers)]);
  return {
    vehicles: vehicles ?? plainVehicles(boards),
    landmarks: { buildings, trees, people },
    places: makePlaces(places),
    ...own,
  };
};
