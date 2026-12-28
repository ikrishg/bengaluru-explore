/* Play alone or with others: the buttons with data-net, wherever they are shown, and what they set */
import { netMode, setNetMode } from '../game/net.js';
import { t } from '../i18n/index.js';
import { showToast } from './view.js';

export const netChoiceHtml = () => {
  const button = (mode, name) => `<button data-net="${mode}" aria-pressed="${netMode() == mode}">${name}</button>`;
  return `<div class="choice" role="group">${button('alone', t('Play alone'))}${button('others', t('Play with others'))}</div>`;
};
const showChoice = () => {
  for (const button of document.querySelectorAll('[data-net]'))
    button.setAttribute('aria-pressed', button.dataset.net == netMode());
};
const onStatus = (status) => {
  if (status != 'full') return;
  showChoice();
  showToast(t('The room is full: you are playing alone'));
};
export const pickNetMode = (mode) => {
  setNetMode(mode, { onStatus });
  showChoice();
};
