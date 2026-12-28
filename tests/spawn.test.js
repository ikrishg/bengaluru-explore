import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RANDOM, savedChoice, spawnOrder } from '../src/game/spawn.js';
import { SPAWNS } from '../cities/bangalore/spawns.js';
import { makeRandom } from './helpers.js';

const ids = (list) => list.map(({ id }) => id);

test('the spawns have their own ids and a place in the city', () => {
  assert.equal(SPAWNS.length, 11);
  assert.equal(new Set(ids(SPAWNS)).size, SPAWNS.length);
  for (const { name, x, z } of SPAWNS) assert.ok(name.en && name.kn && name.hi && Number.isFinite(x) && Number.isFinite(z));
});

test('a picked spawn is tried first, then every other one once', () => {
  const order = ids(spawnOrder(SPAWNS, 'majestic'));
  assert.equal(order[0], 'majestic');
  assert.deepEqual([...order].sort(), ids(SPAWNS).sort());
});

test('random can start anywhere in the list', () => {
  const random = makeRandom(7),
    firsts = new Set(Array.from({ length: 400 }, () => spawnOrder(SPAWNS, RANDOM, () => random(1000) / 1000)[0].id));
  assert.equal(firsts.size, SPAWNS.length);
});

test('the last choice is kept, and anything else is random', () => {
  assert.equal(savedChoice(SPAWNS, 'lalbagh'), 'lalbagh');
  for (const stored of [null, RANDOM, 'mars']) assert.equal(savedChoice(SPAWNS, stored), RANDOM);
});
