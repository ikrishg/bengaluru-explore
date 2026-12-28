/* The game: start somewhere, walk, take a vehicle, get on a train at a station, and get off again */
import { CITY } from '../core/city.js';
import { nextRun, nextStop, stationNear } from '../game/board.js';
import { spawnOrder } from '../game/spawn.js';
import { otherPlayers } from '../game/net.js';
import { REACH } from '../game/steal.js';
import { stationName, t } from '../i18n/index.js';
import { planner, scene, state, stations, DAY } from '../state.js';
import { $, esc, isPhone, morph, pause, reducedMotion, remember } from './base.js';
import { setCamera } from './camera.js';
import { discoverAt, discoverStation } from './discover.js';
import { lineName } from './format.js';
import { endIntro } from './intro.js';
import { lookStation } from './look.js';
import { SPAWN_KEY, hideSpawn, showSpawn } from './spawn.js';
import { showView } from './view.js';
import { cityTime, syncClock } from './when.js';

const TICK = 100, // milliseconds
  PACE = 10, // how fast the clock goes on a train, as on a planned ride
  EARLY = 8, // seconds on the clock before the train leaves: its doors open
  DOORS = 2, // and after it has come in
  LOAD_FOR = 8000, // milliseconds at most for the streets of a place
  ON_A_STREET = 300; // metres: a spawn without a street this close is no good
// by the kind or the role of a vehicle
const VEHICLES = {
  car: 'the car',
  rickshaw: 'the auto',
  bus: 'the bus',
  coach: 'the bus',
  van: 'the van',
  two: 'the scooter',
  scooter: 'the scooter',
  motorbike: 'the motorbike',
};
let going = 0; // only the place asked for last counts

const cityReady = async () => {
  while (state.city == 'loading') await pause(100);
  return Boolean(scene);
};
// the streets there have to be loaded before somebody can stand in them
const loadAt = async ({ x, z }) => {
  const until = Date.now() + LOAD_FOR;
  while (scene.loadCityAround(x, z, 300) && Date.now() < until) {
    scene.buildCity();
    await pause(30);
  }
  scene.buildCity();
};
const goTo = async (way, place) => {
  const asked = ++going;
  await loadAt(place);
  if (asked == going) setCamera(way, place);
};

/** Back into the streets: at the wheel, on foot where the player was, or to the choice of a start */
export const enterGame = async () => {
  if (!(await cityReady())) return;
  const { vehicle, place } = state;
  if (!vehicle && !place) return showSpawn();
  showView('explore', true);
  if (vehicle) await goTo('drive', { x: vehicle.x, z: vehicle.z, guest: vehicle });
  else await goTo('walk', { ...place, isExact: true });
};

const leaveVehicle = () => {
  if (state.vehicle) scene.traffic.leave(state.vehicle);
  state.vehicle = null;
};

export const startAt = async (choice) => {
  remember(SPAWN_KEY, choice);
  showSpawn(t('Loading the 3D city…'));
  endIntro();
  if (!(await cityReady())) return hideSpawn();
  for (const spawn of spawnOrder(CITY.spawns, choice)) {
    await loadAt(spawn);
    const street = scene.traffic.streetNear(spawn.x, spawn.z);
    if (!street || street.away > ON_A_STREET) continue;
    leaveVehicle();
    showView('explore', true);
    if (setCamera('walk', spawn)) return hideSpawn();
  }
  showSpawn(t('No street found. Check your connection and try again.'));
};

const heldByOther = (vehicle) => {
  const at = vehicle.place ?? vehicle;
  return otherPlayers().some(({ mode, x, z }) => mode == 'drive' && Math.hypot(at.x - x, at.z - z) < REACH + 1);
};
const nearbyVehicle = (x, z) => {
  const vehicle = scene.traffic.vehicleNear(x, z, REACH);
  return vehicle && !heldByOther(vehicle) ? vehicle : null;
};
const take = () => {
  const { x, z } = scene.pose,
    vehicle = nearbyVehicle(x, z),
    guest = vehicle && scene.traffic.take(vehicle);
  if (!guest) return;
  state.vehicle = guest;
  setCamera('drive', { guest });
};
const getOut = () => {
  const { x, z, dirX, dirZ } = state.vehicle;
  leaveVehicle();
  setCamera('walk', { x, z, direction: Math.atan2(dirX, -dirZ), isBesideVehicle: true });
};

// the board of a station, on the way in from the street
const enter = () => {
  const { x, z } = scene.pose,
    station = !state.vehicle && stationNear(stations, x, z);
  if (!station) return;
  discoverStation(station);
  setCamera('map');
  Object.assign(state, { stationIndex: station.i, exitKey: null, train: null });
  showView('street', true);
  lookStation(station.i);
};

/** key: line:direction:terminus, see the board in ui/stations.js */
export const board = (key) => {
  const [line, dir, to] = key.split(':'),
    { day, t: time } = cityTime(),
    train = nextRun(planner, state.stationIndex, { line, dir, to: +to }, day, time);
  if (!train || !scene) return;
  const leave = train.dep - EARLY,
    days = Math.floor(leave / DAY);
  state.aboard = { run: train.run, offset: train.offset + days * DAY, from: train.from, target: null };
  document.body.classList.add('aboard');
  showView('aboard', true);
  scene.setTags(null);
  scene.setMarked([]);
  scene.cutaway = false;
  scene.setTime(day + days, leave - days * DAY);
  scene.clock.speed = PACE;
  scene.follow(state.aboard);
  scene.isFilming = !reducedMotion;
  const { d, p, a } = scene.bestView(scene.following, {
    distances: isPhone() ? [140, 170] : [100, 120],
    tilts: [0.2, 0.3, 0.42, 0.56],
    seconds: [1, 5],
  });
  scene.goTo({ d, p, a }, reducedMotion ? 1 : undefined);
};

// seconds of the run. At midnight the clock starts over, and the followed train moves its offset by a day
const runTime = () => {
  const { run, offset } = state.aboard;
  return scene.clock.t + (scene.following?.run == run ? scene.following.offset : offset);
};
/** Off the train, wherever it is. Where the player goes is up to the caller */
export const leaveTrain = () => {
  if (!state.aboard) return;
  state.aboard = null;
  document.body.classList.remove('aboard');
  scene.unfollow();
  scene.isFilming = false;
  syncClock();
};
const alight = async (position) => {
  const station = stations[state.aboard.run.pattern.s[position]];
  leaveTrain();
  state.place = { x: station.x, z: station.z, direction: 0 };
  discoverStation(station);
  showView('explore', true);
  await goTo('walk', state.place);
};
/** At the next stop */
export const getOff = () => {
  const { aboard } = state;
  if (aboard && aboard.target === null) aboard.target = nextStop(aboard.run, runTime(), aboard.from);
};
const rideOn = () => {
  const { run, target } = state.aboard,
    end = target ?? run.pattern.s.length - 1;
  if (runTime() >= run.start + run.pattern.a[end] + DOORS) alight(end);
};

const button = (action, key, text) => `<button class="btn" data-play="${action}">${esc(text)}<kbd>${key}</kbd></button>`;
const trainPrompt = () => {
  const { run, from, target } = state.aboard,
    { s } = run.pattern,
    station = stationName(stations[s[target ?? nextStop(run, runTime(), from)]]);
  return (
    `<p class="card"><b>${esc(lineName(run.line))}</b> ${esc(t('To {place}', { place: stationName(stations[s.at(-1)]) }))}</p>` +
    (target === null
      ? button('off', 'E', t('Get off at {station}', { station }))
      : `<p class="card" role="status">${esc(t('Getting off at {station}', { station }))}</p>`)
  );
};
const promptsHtml = (pose) => {
  if (state.aboard) return trainPrompt();
  if (!pose) return '';
  if (pose.mode == 'drive') return button('out', 'E', t('Get out'));
  const vehicle = nearbyVehicle(pose.x, pose.z),
    station = stationNear(stations, pose.x, pose.z),
    kind = vehicle && (vehicle.type.kind ?? vehicle.type.role);
  return (
    (vehicle ? button('take', 'E', t('Take {vehicle}', { vehicle: t(VEHICLES[kind]) })) : '') +
    (station ? button('enter', 'F', t('Enter {station}', { station: stationName(station) })) : '')
  );
};

const step = () => {
  if (!scene) return;
  if (state.aboard) rideOn();
  const pose = scene.pose;
  if (pose) {
    state.place = { x: pose.x, z: pose.z, direction: pose.heading };
    discoverAt(pose.x, pose.z);
  }
  scene.traffic.yieldTo(pose?.mode == 'walk' ? pose : null);
  const html = promptsHtml(pose);
  $('prompts').hidden = !html;
  morph($('prompts'), html);
};

const ACTIONS = { take, out: getOut, enter, off: getOff };
export const play = (action) => {
  ACTIONS[action]();
  document.activeElement?.blur?.();
};

const onKeyDown = (event) => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input,select')) return;
  const wanted = { KeyE: '[data-play]:not([data-play=enter])', KeyF: '[data-play=enter]' }[event.code];
  if (wanted) $('prompts').querySelector(wanted)?.click();
};
export const makePlay = () => {
  addEventListener('keydown', onKeyDown);
  setInterval(step, TICK);
};
