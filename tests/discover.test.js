import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findAt, placesOf, RADII, readFound } from '../src/game/discover.js';
import { NEIGHBOURHOODS } from '../cities/bangalore/discover.js';
import { SIGHTS } from '../cities/bangalore/sights.js';
import { onlyBangalore, planner } from './helpers.js';

const places = placesOf({ sights: SIGHTS, stations: planner.stations, areas: NEIGHBOURHOODS });
const keysAt = (x, z, found = new Set()) => findAt(places, found, x, z).map(({ key }) => key);

test('there is every landmark, station and neighbourhood to find, each once', onlyBangalore, () => {
  const count = (kind) => places.filter((place) => place.kind == kind).length;
  assert.deepEqual([count('landmark'), count('station'), count('area')], [SIGHTS.length, 88, NEIGHBOURHOODS.length]);
  assert.equal(new Set(places.map(({ key }) => key)).size, places.length);
});

test('a place is found within the radius of its kind, not beyond it', () => {
  for (const kind of ['landmark', 'station', 'area']) {
    const place = places.find((one) => one.kind == kind);
    assert.ok(keysAt(place.x + RADII[kind] - 1, place.z).includes(place.key), kind);
    assert.ok(!keysAt(place.x + RADII[kind] + 1, place.z).includes(place.key), kind);
  }
});

test('what was found is not found again', onlyBangalore, () => {
  const { x, z } = SIGHTS.find(({ name }) => name.en == 'Cubbon Park');
  assert.ok(keysAt(x, z).includes('landmark:Cubbon Park'));
  assert.ok(!keysAt(x, z, new Set(['landmark:Cubbon Park'])).includes('landmark:Cubbon Park'));
});

test('progress is read back, and a broken record is empty', () => {
  assert.deepEqual([...readFound('["area:MG Road"]')], ['area:MG Road']);
  for (const text of [null, '', '{}', 'nonsense']) assert.equal(readFound(text).size, 0);
});
