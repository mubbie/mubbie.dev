// ─── /api/weather: Seattle's current weather for the footer and the terminal ───
//
// wttr.in sends about 40 KB of forecast. The Worker keeps the fields the site shows and the few the
// waterfront draws with, and Cloudflare's cache holds wttr.in's answer for 15 minutes, so visitors
// never wait on it.

import { json } from './http.js';
import { fetchUpstream, UpstreamError } from './posts.js';

const WTTR = 'https://wttr.in/Seattle?format=j1';
const CACHE_SECONDS = 900;

const whole = (/** @type {unknown} */ v) => (/^-?\d{1,3}$/.test(String(v ?? '')) ? Number(v) : null);
const amount = (/** @type {unknown} */ v) => (/^\d{1,3}(\.\d{1,2})?$/.test(String(v ?? '')) ? Number(v) : null);
const word = (/** @type {unknown} */ v, /** @type {number} */ max) => (typeof v === 'string' && v.length <= max ? v.trim() : null);

// The fields the site shows, or null when wttr.in sends something else
/** @param {any} data */
export function weatherFields(data) {
  const w = data?.current_condition?.[0];
  const fields = {
    code: whole(w?.weatherCode),
    desc: word(w?.weatherDesc?.[0]?.value, 60),
    f: whole(w?.temp_F),
    c: whole(w?.temp_C),
    windDir: word(w?.winddir16Point, 4),
    windMph: whole(w?.windspeedMiles),
    humidity: whole(w?.humidity),
  };
  return Object.values(fields).every((v) => v !== null) ? { ...fields, ...finerPoints(data, w) } : null;
}

// How much cloud, rain and wind, how far you can see, and what fell earlier today. The picture manages
// without any of them, so one that's missing or odd is left out.
/** @param {any} data @param {any} w */
function finerPoints(data, w) {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: 'numeric' })
    .formatToParts(new Date()).map(({ type, value }) => [type, value]));
  const now = Number(part.hour) + Number(part.minute) / 60;
  const today = Array.isArray(data.weather) ? data.weather.find((/** @type {any} */ d) => d?.date === `${part.year}-${part.month}-${part.day}`)?.hourly : null;
  // Every three hours, as "0", "300" up to "2100"
  const spells = (Array.isArray(today) ? today : []).map((h) => ({ at: Number(h?.time) / 100, mm: amount(h?.precipMM), code: whole(h?.weatherCode), gust: whole(h?.WindGustMiles) }));
  const points = {
    cloud: whole(w.cloudcover),
    mm: amount(w.precipMM),
    miles: whole(w.visibilityMiles),
    gustMph: spells.findLast((s) => s.at <= now)?.gust ?? null,
    earlier: spells.filter((s) => s.at + 3 <= now && (s.mm ?? 0) > 0 && s.code !== null).map(({ at, mm, code }) => ({ hours: Math.round((now - at - 3) * 10) / 10, mm, code })),
  };
  return Object.fromEntries(Object.entries(points).filter(([, v]) => v !== null && !(Array.isArray(v) && !v.length)));
}

export async function handleWeather() {
  try {
    const fields = weatherFields(await fetchUpstream(WTTR, 'mubbie.dev weather', CACHE_SECONDS));
    if (!fields) throw new UpstreamError('bad-shape');
    return json(fields, 200, { 'Cache-Control': 'public, max-age=600' });
  } catch (err) {
    console.error('weather upstream failed:', err);
    return json({ error: 'upstream-unavailable' }, 502);
  }
}
