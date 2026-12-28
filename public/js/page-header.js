// Shared by the standalone pages with a theme switch. Seattle's time sits in the home page footer.
import { initTheme, toggleTheme } from './theme.js';
import { q, ICONS } from './util.js';
import { startVisit } from './visit.js';

export function initHeader() {
  startVisit();
  initTheme();
  const button = q('header .mode');
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    button.innerHTML = dark ? ICONS.sun : ICONS.moon;
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  button.addEventListener('click', toggleTheme);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
}
