/* The screen a visit starts with: where to begin, alone or with others */
import { CITY } from '../core/city.js';
import { RANDOM, savedChoice } from '../game/spawn.js';
import { lang, t } from '../i18n/index.js';
import { $, esc, remember } from './base.js';
import { netChoiceHtml } from './net-mode.js';

export const SPAWN_KEY = 'spawn';

/** note: what is going on, while the city there is loading */
export const showSpawn = (note = '') => {
  if (!CITY.spawns?.length) return;
  const chosen = savedChoice(CITY.spawns, remember(SPAWN_KEY));
  const button = (id, name, kind) =>
    `<button class="${kind}" data-spawn="${id}" aria-pressed="${id == chosen}"${note ? ' disabled' : ''}>${esc(name)}</button>`;
  $('spawn').innerHTML =
    `<div class="card" role="dialog" aria-labelledby="spawn-title"><h2 id="spawn-title">${t('Where do you want to start?')}</h2>` +
    netChoiceHtml() +
    button(RANDOM, t('Random'), 'btn') +
    `<div class="chips">${CITY.spawns.map(({ id, name }) => button(id, name[lang] ?? name.en, 'chip')).join('')}</div>` +
    `<p class="quiet" role="status">${esc(note)}</p></div>`;
  $('spawn').hidden = false;
};
export const hideSpawn = () => ($('spawn').hidden = true);
