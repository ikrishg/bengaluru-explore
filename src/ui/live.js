import { CITY } from '../core/city.js';
import { planner, scene, state, stations, DAY } from '../state.js';
import { t } from '../i18n/index.js';
import { $, morph } from './base.js';
import { clock, dayName } from './format.js';
import { currentTrip, findTrip, tripEnds } from './trip.js';
import { cityTime, lightTick, syncClock } from './when.js';
import { showSummary, showView } from './view.js';
import { goBack } from './navigation.js';
import { drawFlatTrains } from './flat-map.js';

let ticks = 0,
  isDark = false;

const showClock = ({ day, t: time }) => {
  const count = planner.running(day, time).length,
    trains = count ? t(count == 1 ? '1 train' : '{n} trains', { n: count }) : stations.length ? t('no trains') : '',
    isOtherDay = (state.when || state.ride) && day != planner.now().day;
  morph(
    $('clock'),
    `<b class="digits">${clock(time)}</b><span class="quiet digits">${isOtherDay ? dayName(day) + ', ' : ''}${trains}</span>`,
  );
  $('back-to-now').hidden = !state.when || Boolean(state.ride);
};
const showDark = () => {
  const dark = scene.isNight;
  if (dark == isDark) return;
  isDark = dark;
  document.body.classList.toggle('dark', dark);
  document.querySelector('meta[name=theme-color]').content = dark ? '#12161d' : '#dfe6e4';
};
const refreshTrain = () => {
  const { following } = scene,
    isFollowing = following?.run == state.train.run;
  if (isFollowing) state.train.offset = following.offset; // moves on by a day at midnight
  const { hasEnded, nextTrain } = scene.trainInfo(state.train);
  if (hasEnded && !nextTrain) return goBack();
  if (hasEnded) {
    state.train = nextTrain; // at the end of the line it goes back as another train
    if (isFollowing) scene.follow(nextTrain, 'continue');
  }
  showView('train');
};
const refreshSummary = () => {
  const trip = currentTrip(),
    { when, editing, openStep, tripIndex } = state;
  if (trip && !when && !editing && openStep === null && !tripIndex) {
    const now = cityTime(),
      leave = (trip.day - now.day) * DAY + trip.dep - planner.leadSeconds(tripEnds()[0]);
    if (leave - now.t < -75) return findTrip(true);
  }
  showSummary();
};

/** Once a second */
export const tick = () => {
  ticks++;
  const onTrain = state.ride || state.aboard,
    now = onTrain && scene ? { day: scene.clock.day, t: scene.clock.t } : cityTime();
  showClock(now);
  if (scene) {
    lightTick();
    // timers rest in a background tab: catch up
    if (state.when && !onTrain && (scene.clock.day != now.day || Math.abs(scene.clock.t - now.t) > 4)) syncClock();
    showDark();
    if (state.view == 'train') refreshTrain();
  } else drawFlatTrains(now);
  if ((state.view == 'station' || state.view == 'street') && ticks % 10 == 0) showView(state.view);
  if (state.view == 'trip' && !state.activeField && state.result && ticks % 5 == 0) refreshSummary();
};

// where the view goes at the start: MG Road, in Bangalore
const START = CITY.start ?? { x: 1476, z: 22, d: 700, p: 0.3, a: 1.1 },
  SHORTEST_SWING = 1600, // milliseconds
  LONGEST_SWING = 3800;

/** The houses that startAtCity will show */
export const loadFirstHouses = () => scene.loadCityAround(START.x, START.z, 700);
/** Puts the view over the start, at once. Gives the function that swings it in from there, in so many milliseconds */
export const startAtCity = () => {
  scene.goTo({ ...START, d: 1500, p: 0.2, a: START.a - 0.8 }, 1);
  const { touched } = scene;
  return (ms) => {
    if (state.view != 'explore' || scene.pose || scene.touched != touched) return;
    scene.goTo(START, Math.max(SHORTEST_SWING, Math.min(ms, LONGEST_SWING)));
  };
};
