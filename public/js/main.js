// ─── Entry point ───
//
// Every part starts on its own: if one throws, the rest of the page still works.

import { initTheme, toggleTheme } from './theme.js';
import { q, ICONS, externalLinks } from './util.js';
import { initGreeting } from './greeting.js';
import { initScenes, tickScenes, changePose } from './scenes.js';
import { initSections } from './sections.js';
import { initRaces, onRaceKey } from './races.js';
import { initPoster } from './poster.js';
import { initHangout, tickHangout } from './hangout.js';
import { initSky } from './sky.js';
import { initDrawer, openTerminal, onDrawerKey } from './drawer.js';
import { isMatrixActive, stopMatrix } from './matrix.js';

function safely(name, fn) {
  try {
    const result = fn();
    if (result?.catch) result.catch((err) => console.error(`${name} failed:`, err));
  } catch (err) {
    console.error(`${name} failed:`, err);
  }
}

// The header button shows the theme you'd switch to
function initThemeButton() {
  const button = q('header .mode');
  if (!button) return;
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    button.innerHTML = dark ? ICONS.sun : ICONS.moon;
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  button.addEventListener('click', toggleTheme);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
}

const SECTION_KEYS = ['projects', 'writing', 'currently', 'races', 'bucketlist', 'connect'];

function onKey(e) {
  if (e.defaultPrevented || e.isComposing) return;
  if (document.querySelector('dialog[open], .editor-overlay')) return;
  if (e.key === 'Escape' && isMatrixActive()) {
    e.preventDefault();
    stopMatrix();
    return;
  }
  if (onDrawerKey(e)) return;
  if (e.target.closest?.('input, select, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/') {
    e.preventDefault();
    openTerminal();
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (e.target.closest?.('.character')) {
      e.preventDefault();
      changePose(e.key === 'ArrowLeft' ? -1 : 1);
    } else {
      onRaceKey(e);
    }
    return;
  }
  if (/^[1-6]$/.test(e.key)) {
    const section = document.getElementById(SECTION_KEYS[Number(e.key) - 1]);
    if (!section) return;
    section.scrollIntoView();
    section.focus({ preventScroll: true });
  }
}

safely('theme', initTheme);
safely('theme button', initThemeButton);
safely('links', () => externalLinks());
safely('greeting', initGreeting);
safely('scenes', initScenes);
safely('sections', initSections);
safely('races', initRaces);
safely('poster', initPoster);
safely('hangout', initHangout);
safely('sky', initSky);
safely('drawer', initDrawer);
document.addEventListener('keydown', onKey);

// A click shouldn't leave a focus ring behind: Chrome shows one on the clicked button as soon
// as any key is pressed, even Shift for a screenshot. Real keyboard use brings it back.
const MODIFIERS = new Set(['Shift', 'Meta', 'Control', 'Alt', 'CapsLock', 'Fn']);
document.addEventListener('pointerdown', () => { document.documentElement.dataset.pointer = ''; }, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' || (!MODIFIERS.has(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey)) {
    delete document.documentElement.dataset.pointer;
  }
}, true);
document.getElementById('copyright-year')?.replaceChildren(String(new Date().getFullYear()));

// One clock for everything that rotates on its own, paused while the tab is hidden
let clock = 0;
const runClock = () => {
  clearInterval(clock);
  clock = document.hidden ? 0 : setInterval(() => {
    tickScenes();
    tickHangout();
  }, 250);
};
document.addEventListener('visibilitychange', runClock);
runClock();
