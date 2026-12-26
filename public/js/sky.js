// ─── The Seattle waterfront at the bottom of the page, drawn pixel by pixel ───
//
// It follows the real light in Seattle (sunrise, midday, sunset, night via SunCalc), the rain and
// snow the footer reports, and the phase of the moon on a clear night. waterfront.js draws it.
// A tap shows the next time of day; it drifts back to Seattle time after 20 seconds.

import SunCalc from './vendor/suncalc.js';
import { q, motion, reducedMotion } from './util.js';
import { weatherNow } from './weather.js';
import { scene } from './waterfront.js';

const PACIFIC = 'America/Los_Angeles';
const SEATTLE = [47.6062, -122.3321];
const RESUME_MS = 20000;
const FRAME_MS = 1000 / 15;
export const SKY_LABELS = { sunrise: 'sunrise', day: 'midday', sunset: 'sunset', night: 'night' };
const PHASES = Object.keys(SKY_LABELS);
const WEATHER_LABELS = { clear: '', light: ', light rain', rain: ', raining', snow: ', snowing' };

let skyMode = 'auto';
let lastPhase = null;
let drawn = '';
let paint = null;
let tick = 40;
let resetTimer = null;
let light = null;

const isDark = () => document.documentElement.dataset.theme === 'dark';

// A clock, so 24-hour, like 07:05 or 22:31. Times people say stay as they say them (7pm)
export const seattleTime = (d = new Date()) =>
  d.toLocaleTimeString('en-GB', { timeZone: PACIFIC, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// Which light Seattle is in right now
export function lightAt(d = new Date()) {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: PACIFIC, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  // 20:00 UTC is midday in Seattle, so getTimes lands on the right local day
  const t = SunCalc.getTimes(new Date(`${date}T20:00:00Z`), ...SEATTLE);
  const valid = ['dawn', 'sunrise', 'sunset', 'dusk'].every((k) => !Number.isNaN(t[k]?.getTime()));
  if (!valid) return { phase: 'day', t };
  const half = 1800000;
  let phase = 'night';
  if (d < t.dawn) phase = 'night';
  else if (d < +t.sunrise + half) phase = 'sunrise';
  else if (d < t.sunset - half) phase = 'day';
  else if (d < t.dusk) phase = 'sunset';
  return { phase, t };
}

const following = (phase) => PHASES[(PHASES.indexOf(phase) + 1) % PHASES.length];
const capital = (s) => s[0].toUpperCase() + s.slice(1);

// Draws the waterfront again when the light, the weather, the theme or the moon has changed
function draw(canvas, phase) {
  const dark = isDark();
  const weather = weatherNow()?.sky ?? 'clear';
  const moon = SunCalc.getMoonIllumination(new Date()).phase;
  const key = [phase, weather, dark, moon.toFixed(2)].join();
  if (key !== drawn) {
    paint = null;
    try {
      const picture = scene(canvas, { phase, weather, moon, dark });
      picture(tick);
      paint = picture;
      Object.assign(canvas.dataset, { phase, weather, mode: String(dark) });
    } catch (err) {
      console.warn('skyline:', err);
    }
    drawn = key;
    lastPhase = phase;
    falling = weather !== 'clear' && paint !== null;
    moveSky();
  }
  return weather;
}

// Rain and snow fall only while someone can see them. With reduced motion, or once the pause
// button by the invite is pressed, they hang still.
let falling = false;
let onScreen = false;
let moving = false;
let frame = 0;
let timer = 0;
// About 15 times a second, with a rest in between so a phone's screen can too
function fall() {
  paint(++tick);
  timer = setTimeout(() => { frame = requestAnimationFrame(fall); }, FRAME_MS - 12);
}
function moveSky() {
  const go = falling && onScreen && !motion.held && !document.hidden && !reducedMotion.matches;
  if (go === moving) return;
  moving = go;
  if (go) frame = requestAnimationFrame(fall);
  else {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }
}

export function updateSky() {
  const now = new Date();
  const clock = q('#credit time');
  if (clock) {
    clock.textContent = seattleTime(now);
    clock.dateTime = now.toISOString();
  }
  const canvas = q('#skyline');
  if (!canvas?.getContext) return;
  const real = lightAt(now).phase;
  if (real !== light) {
    light = real;
    // The footer swaps its sun for a moon
    document.dispatchEvent(new CustomEvent('light:changed'));
  }
  const phase = skyMode === 'auto' ? real : skyMode;
  const weather = draw(canvas, phase);
  const label = SKY_LABELS[phase];
  const view = q('.viewSky');
  view?.setAttribute('aria-label', `Seattle waterfront, ${label}${WEATHER_LABELS[weather]}. Show ${SKY_LABELS[following(phase)]} next`);
  if (view) view.title = `See Seattle at ${SKY_LABELS[following(phase)]}`;
  const live = q('#connect .live');
  if (live) {
    live.hidden = skyMode === 'auto';
    live.textContent = `${capital(label)} · Back to Seattle time ↺`;
  }
}

export function setSky(value) {
  clearTimeout(resetTimer);
  skyMode = value;
  updateSky();
  const status = q('#skyStatus');
  if (status) status.textContent = skyMode === 'auto' ? 'Following Seattle time' : `Seattle at ${SKY_LABELS[value]}`;
  if (value !== 'auto') resetTimer = setTimeout(resumeSky, RESUME_MS);
}

export function resumeSky() {
  if (document.activeElement === q('#connect .live')) q('.viewSky')?.focus({ preventScroll: true });
  setSky('auto');
}

function exploreSky() {
  const next = following(lastPhase ?? lightAt().phase);
  setSky(next === lightAt().phase ? 'auto' : next);
}

// The terminal's `sky` command: returns the line to print, or { error }
export function skyCommand(arg) {
  const word = String(arg ?? '').trim().toLowerCase();
  const value = { dusk: 'sunset', dawn: 'sunrise', midday: 'day', noon: 'day', live: 'auto', '': 'auto' }[word] ?? word;
  if (value !== 'auto' && !Object.hasOwn(SKY_LABELS, value)) {
    return { error: 'try sky sunrise, sky day, sky sunset, sky night or sky live.' };
  }
  document.dispatchEvent(new CustomEvent('terminal:close'));
  setSky(value);
  q('.viewSky')?.focus({ preventScroll: true });
  q('#connect')?.scrollIntoView({ block: 'end' });
  return { text: `Seattle at ${SKY_LABELS[value === 'auto' ? lightAt().phase : value]}` };
}

export function initSky() {
  q('.viewSky')?.addEventListener('click', exploreSky);
  q('#connect .live')?.addEventListener('click', resumeSky);
  updateSky();
  setInterval(updateSky, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateSky(); moveSky(); });
  document.addEventListener('weather:now', updateSky);
  document.addEventListener('motion:held', moveSky);
  reducedMotion.addEventListener?.('change', moveSky);
  const canvas = q('#skyline');
  if (canvas && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; moveSky(); }).observe(canvas);
  }
  // Redraw for the other theme
  new MutationObserver(updateSky).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
