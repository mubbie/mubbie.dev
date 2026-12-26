import { emojiFor, fetchWeather, setWeatherNow } from './weather.js';
import { q } from './util.js';

const STALE_MS = 15 * 60 * 1000;

// Seattle's weather and the year, under the guestbook. The time comes from sky.js.
export function initFooter() {
  const year = q('#credit .year');
  if (year) year.textContent = new Date().getFullYear();
  const weather = q('#credit .weather');
  if (!weather) return;
  let code = null;
  let degrees = '';
  let asked = 0;
  async function refresh() {
    asked = Date.now();
    const w = await fetchWeather().catch(() => null);
    const f = Number(w?.f ?? NaN);
    const c = Number(w?.c ?? NaN);
    weather.hidden = !Number.isFinite(f) || !Number.isFinite(c);
    setWeatherNow(weather.hidden ? null : w);
    if (weather.hidden) {
      asked = 0; // No answer (a laptop often wakes before its Wi-Fi), so ask again next time you're back
      return;
    }
    degrees = `${f}°F / ${c}°C`;
    code = w.code;
    weather.textContent = `${w.emoji} ${degrees}`;
    weather.title = w.desc;
  }
  refresh();
  setInterval(refresh, STALE_MS);
  // A laptop that slept through it asks again when you're back
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > STALE_MS) refresh(); });
  // At dusk the sun in the emoji goes too
  document.addEventListener('light:changed', async () => {
    if (weather.hidden || code === null) return;
    const emoji = await emojiFor(code);
    if (!weather.hidden) weather.textContent = `${emoji} ${degrees}`;
  });
}
