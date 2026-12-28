import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CITY } from '../src/core/city.js';
import { CURRENCY, LEFT, secondsAhead } from '../src/core/country.js';

test('the clock is that of the city', () => {
  const { timeZone = 'Asia/Kolkata' } = CITY,
    shown = new Date().toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }),
    ours = new Date(Date.now() + secondsAhead() * 1000).toISOString().slice(11, 16);
  assert.equal(ours, shown);
});

test('without a country it is India', { skip: Boolean(CITY.country) && 'has a country' }, () => {
  assert.deepEqual([CURRENCY, LEFT, secondsAhead()], ['₹', 1, 19800]);
});
