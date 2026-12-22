import { fetchWeather } from './weather.js';
import { q } from './util.js';

// Seattle's weather and the year, under the guestbook. The time comes from sky.js.
export function initFooter() {
  const year = q('#credit .year');
  if (year) year.textContent = new Date().getFullYear();
  const weather = q('#credit .weather');
  if (!weather) return;
  async function refresh() {
    const w = await fetchWeather().catch(() => null);
    const f = Number(w?.f ?? NaN);
    const c = Number(w?.c ?? NaN);
    weather.hidden = !Number.isFinite(f) || !Number.isFinite(c);
    if (weather.hidden) return;
    weather.textContent = `${w.emoji} ${f}°F / ${c}°C`;
    weather.title = w.desc;
  }
  refresh();
  setInterval(refresh, 15 * 60 * 1000);
}
