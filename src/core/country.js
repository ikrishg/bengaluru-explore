import { CITY } from './city.js';
import { isSouthAsia } from './south-asia.js';

/* What depends on the country of the city. Without anything in city.json it is India */

const { country = 'IN', timeZone = 'Asia/Kolkata', drivesOnRight = false } = CITY,
  QUARTER = 900; // seconds: clocks change at a full quarter of an hour, never in between

/** Multiplies metres to the left of a street: vehicles, bus stops and signals are on the other side where people drive on the right */
export const LEFT = drivesOnRight ? -1 : 1;
/** Auto rickshaws, sarees and kurtas */
export const IS_SOUTH_ASIA = isSouthAsia(country);
/** The sign before a price. Without one in city.json, a city abroad shows no prices: nobody has looked them up yet */
export const CURRENCY = CITY.currency ?? (country == 'IN' ? '₹' : '');

const parts = new Intl.DateTimeFormat('en-US', {
  timeZone,
  hourCycle: 'h23',
  ...{ year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' },
});
let known = { quarter: -1, ahead: 0 };
/** Seconds that the clocks of the city are ahead of universal time now */
export const secondsAhead = () => {
  const seconds = Math.floor(Date.now() / 1000),
    quarter = Math.floor(seconds / QUARTER);
  if (quarter != known.quarter) {
    const at = Object.fromEntries(parts.formatToParts(seconds * 1000).map(({ type, value }) => [type, +value]));
    known = { quarter, ahead: Date.UTC(at.year, at.month - 1, at.day, at.hour, at.minute, at.second) / 1000 - seconds };
  }
  return known.ahead;
};
