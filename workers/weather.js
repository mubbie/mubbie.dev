// ─── /api/weather: Seattle's current weather for the footer and the terminal ───
//
// wttr.in sends about 40 KB of forecast. The Worker keeps the six fields the site shows,
// and Cloudflare's cache holds wttr.in's answer for 15 minutes, so visitors never wait on it.

import { json } from './http.js';
import { fetchUpstream, UpstreamError } from './posts.js';

const WTTR = 'https://wttr.in/Seattle?format=j1';
const CACHE_SECONDS = 900;

const whole = (v) => (/^-?\d{1,3}$/.test(String(v ?? '')) ? Number(v) : null);
const word = (v, max) => (typeof v === 'string' && v.length <= max ? v.trim() : null);

// The fields the site shows, or null when wttr.in sends something else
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
  return Object.values(fields).every((v) => v !== null) ? fields : null;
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
