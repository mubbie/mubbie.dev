// Shared by the standalone pages with a clock and theme switch.
import { initTheme, toggleTheme } from './theme.js';
import { q, ICONS } from './util.js';

export function initHeader() {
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
  const time = q('header .clock time');
  const tick = () => {
    const now = new Date();
    time.textContent = now.toLocaleTimeString('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    time.dateTime = now.toISOString();
  };
  tick();
  setInterval(tick, 15000);
}
