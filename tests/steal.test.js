import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextRun, nextStop, stationNear } from '../src/game/board.js';
import { nearestVehicle, parkAt, REACH, takeFrom } from '../src/game/steal.js';
import { onlyBangalore, planner, serviceDays } from './helpers.js';

const vehicle = (role, x, z, long = 4) => ({ role, x, z, dirX: 1, dirZ: 0, long });

test('the nearest vehicle within reach can be taken, a person cannot', () => {
  const car = vehicle('car', 3, 2),
    auto = vehicle('rickshaw', 0, 3);
  assert.equal(nearestVehicle([car, auto, vehicle('person', 0, 0)], 0, 0), car);
  assert.equal(nearestVehicle([vehicle('car', 0, REACH + 0.1)], 0, 0), null);
});

test('reach counts from the whole length of a long vehicle', () => {
  const bus = vehicle('bus', 0, 0, 12);
  assert.equal(nearestVehicle([bus], 9, 0), bus);
  assert.equal(nearestVehicle([bus], 11, 0), null);
});

test('a taken vehicle leaves the traffic, and stays where it is left', () => {
  const type = { role: 'car' },
    moving = [{ type, paint: 'red', place: { x: 5, z: 6, dirX: 0, dirZ: 1 } }],
    standing = [{ type, paint: 'white', x: 1, z: 2, dirX: 1, dirZ: 0 }];
  const [onRoad] = moving,
    guest = takeFrom(onRoad, moving, standing);
  assert.deepEqual(guest, { role: 'car', type, paint: 'red', x: 5, z: 6, dirX: 0, dirZ: 1 });
  assert.equal(moving.length, 0);
  assert.equal(takeFrom(onRoad, moving, standing), null);

  assert.equal(takeFrom(standing[0], moving, standing).x, 1);
  assert.equal(standing.length, 0);

  Object.assign(guest, { x: 50, z: 60 });
  parkAt(guest, standing);
  assert.deepEqual([standing[0].x, standing[0].z, standing[0].isStanding, standing[0].isLeft], [50, 60, true, true]);
});

test('the next train toward a terminus leaves the station, and stops further on', onlyBangalore, () => {
  const day = serviceDays.weekday ?? Object.values(serviceDays)[0],
    station = planner.byId.MAGR.i,
    time = 9 * 3600;
  for (const { line, dir, to } of planner.directions(station, day, time)) {
    const { run, offset, from, dep } = nextRun(planner, station, { line, dir, to: to.i }, day, time);
    assert.ok(dep >= time);
    assert.equal(run.pattern.s[from], station);
    assert.equal(run.pattern.s.at(-1), to.i);
    assert.equal(run.start + run.pattern.d[from] - offset, dep);
    assert.equal(nextStop(run, dep + offset + 1, from), from + 1);
    assert.equal(nextStop(run, run.end + 100, from), run.pattern.s.length - 1);
  }
});

test('a station is entered from close by only', onlyBangalore, () => {
  const { x, z } = planner.byId.MAGR;
  assert.equal(stationNear(planner.stations, x + 40, z), planner.byId.MAGR);
  assert.equal(stationNear(planner.stations, x + 46, z), null);
});
