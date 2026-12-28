import { makeGlassHouse } from './glass-house.js';
import { HERITAGE } from './heritage.js';
import { makeKanteerava } from './kanteerava.js';
import { makeLibrary } from './library.js';
import { makeMajestic } from './majestic.js';
import { makeTradeCenter } from './trade-center.js';
import { makeUbCity } from './ub-city.js';
import { makeVidhanaSoudha } from './vidhana-soudha.js';
import { makeVikasaSoudha } from './vikasa-soudha.js';

export const LANDMARKS = {
  buildings: [
    makeGlassHouse,
    makeKanteerava,
    makeLibrary,
    makeMajestic,
    makeTradeCenter,
    makeUbCity,
    makeVidhanaSoudha,
    makeVikasaSoudha,
    ...HERITAGE.buildings,
  ],
  trees: HERITAGE.trees,
  people: HERITAGE.people,
};
