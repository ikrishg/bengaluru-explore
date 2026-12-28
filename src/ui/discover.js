/* What has been found of the city: kept in the browser, named by a toast, and listed in the Discover tab */
import { CITY } from '../core/city.js';
import { state, stations } from '../state.js';
import { findAt, placesOf, readFound } from '../game/discover.js';
import { lang, stationName, t } from '../i18n/index.js';
import { esc, remember } from './base.js';
import { showToast, showView } from './view.js';

const KINDS = { landmark: () => t('Landmarks'), station: () => t('Stations'), area: () => t('Neighbourhoods') };
let places = null; // once the stations are there
const found = readFound(remember('found'));

const allPlaces = () => (places ??= placesOf({ sights: CITY.sights, stations, areas: CITY.neighbourhoods }));
const nameOf = ({ station, name }) => (station ? stationName(station) : (name[lang] ?? name.en));

const add = (list) => {
  if (!list.length) return;
  for (const { key } of list) found.add(key);
  remember('found', JSON.stringify([...found]));
  showToast(t('Found {place}', { place: [...new Set(list.map(nameOf))].join(', ') }));
  if (state.view == 'discover' || state.view == 'explore') showView(state.view);
};
/** Finds what is in reach of the player */
export const discoverAt = (x, z) => add(findAt(allPlaces(), found, x, z));
/** Getting on or off at a station finds it, wherever the street is */
export const discoverStation = (station) =>
  add(allPlaces().filter(({ key }) => key == `station:${station.id}` && !found.has(key)));

export const foundText = () => {
  const all = allPlaces();
  return t('{n} of {total} found', { n: all.filter(({ key }) => found.has(key)).length, total: all.length });
};

const kindHtml = ([kind, title]) => {
  const list = allPlaces().filter((place) => place.kind == kind),
    seen = list.filter(({ key }) => found.has(key)),
    left = list.filter(({ key }) => !found.has(key));
  const chips = (some, isFound) =>
    some.map((place) => `<li class="${isFound ? 'is-found' : ''}">${isFound ? '✓ ' : ''}${esc(nameOf(place))}</li>`).join('');
  return (
    `<h3>${title()}</h3><p class="quiet digits">${t('{n} of {total} found', { n: seen.length, total: list.length })}</p>` +
    `<ul class="finds">${chips(seen, true)}${chips(left, false)}</ul>`
  );
};
export const discoverHtml = () =>
  `<div data-peek><h2>${t('Discover')}</h2><p class="digits">${foundText()}</p></div>` +
  Object.entries(KINDS).map(kindHtml).join('');
