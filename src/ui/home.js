import { CITY } from '../core/city.js';
import { planner, state, stations } from '../state.js';
import { t, stationName } from '../i18n/index.js';
import { esc, isSmall } from './base.js';
import { icons } from './icons.js';
import { clock } from './format.js';
import { cityTime, setWhen, whenText } from './when.js';
import { findTrip, placeEnd } from './trip.js';

const { quickPicks: QUICK_PICKS, sample: SAMPLE } = CITY.metro,
  RUSH_HOUR = 17.5 * 3600,
  LATE = 20 * 3600;

const noTrainsNow = () => {
  const { day, t: time } = cityTime();
  return !planner.running(day, time).length;
};
export const showRushHour = () => {
  const { day, t: time } = cityTime();
  setWhen('at', time > RUSH_HOUR ? day + 1 : day, RUSH_HOUR);
};

/** A small screen shows one button in place of the form, so the map has room */
export const isCompactHome = () => {
  const { view, activeField, locatingField, from, to, whenOpen } = state;
  return view == 'home' && stations.length > 0 && isSmall() && !activeField && !locatingField && !from && !to && !whenOpen;
};

const noTrainsNote = () => {
  const { day, t: time } = cityTime(),
    [first] = planner.runsOf(planner.serviceOf(time > LATE ? day + 1 : day)),
    text = t('No trains at this hour. The first ones start around {time}.', { time: clock(first.start) });
  return `<p class="note">${text} <button data-action="rushHour" class="text-button">${t('Show 5:30 pm')}</button></p>`;
};
const notesHtml = () =>
  (state.message ? `<p class="note" role="status">${esc(state.message)}</p>` : '') + (noTrainsNow() ? noTrainsNote() : '');
const quickPicks = () =>
  QUICK_PICKS.map((id) => `<button class="chip" data-to="${id}">${esc(stationName(planner.byId[id]))}</button>`).join('');
const aboutLink = () => `<div class="footer-link"><button data-action="about">${t('About this app')}</button></div>`;

export const compactHomeHtml = () =>
  `<div class="start-row"><button data-action="ask">${icons.find}<span>${t('Where to?')}</span></button>` +
  `<button data-action="askWhen" aria-label="${whenText()}">${icons.time}<span>${whenText(true)}</span></button></div>` +
  notesHtml() +
  `<div class="quick-row"><button class="chip" data-action="sample">${icons.play}${t('See a sample trip')}</button>` +
  `${noTrainsNow() ? '' : quickPicks()}</div>`;

// a city without a metro has no trips to plan: there is the city itself
const exploreHtml = () => {
  const ways = [
    ['fly', icons.fly, t('Fly')],
    ['walk', icons.walk, t('Walk')],
    ['drive', icons.auto, t('Drive')],
  ];
  return (
    `<div data-peek>${state.message ? `<p class="note" role="status">${esc(state.message)}</p>` : ''}` +
    `<h2>${esc(t(CITY.title))}</h2><div class="chips">` +
    ways.map(([id, icon, name]) => `<button class="chip" data-camera="${id}">${icon}${name}</button>`).join('') +
    '</div></div>' +
    (CITY.sights.length
      ? `<button class="tile" data-sight="0"><span class="letter-box">${icons.play}</span><span><b>${t('Take the tour')}</b>` +
        `<small>${esc(
          CITY.sights
            .map(({ name }) => name.en)
            .slice(0, 3)
            .join(', '),
        )}</small></span>${icons.chev}</button>`
      : '') +
    aboutLink()
  );
};
export const homeHtml = () => {
  if (!stations.length) return exploreHtml();
  if (isCompactHome()) return aboutLink();
  return (
    notesHtml() +
    (noTrainsNow() ? '' : `<div class="chips">${quickPicks()}</div>`) +
    `<button class="tile" data-action="sample"><span class="letter-box">${icons.play}</span><span><b>${t('See a sample trip')}</b>` +
    `<small>${t(SAMPLE.text)}</small></span>${icons.chev}</button>` +
    aboutLink()
  );
};

export const sampleTrip = () => {
  const placeCalled = (name) => placeEnd(planner.search(name, 5).find((entry) => entry.kind == 'place'));
  if (noTrainsNow()) showRushHour();
  state.from = placeCalled(SAMPLE.from);
  state.to = placeCalled(SAMPLE.to);
  state.locatingField = null;
  findTrip();
};
