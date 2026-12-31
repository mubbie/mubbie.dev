// ─── The Seattle waterfront at the bottom of the page: what it shows, and when ───
//
// It follows Seattle: the sun and the moon (via SunCalc), the time of year, and the weather the footer
// reports. A tap goes to whatever is under it. One on open sky runs the day forward to the next sunrise,
// midday, sunset or night, and after 20 seconds it runs on to Seattle time again.
// climate.js turns the weather into what the picture shows, and waterfront.js draws it.

import SunCalc from './vendor/suncalc.js';
import { q, motion, reducedMotion } from './util.js';
import { weatherNow } from './weather.js';
import { between, live, read } from './climate.js';
import { createBay } from './waterfront.js';
import { eve, newYear, showing } from './moments.js';
import { outingToday } from './races.js';

const PACIFIC = 'America/Los_Angeles';
const SEATTLE = [47.6062, -122.3321];
export const RESUME_MS = 20000;
const TICK_MS = 1000 / 15;
const MINUTE = 60000;
export const SKY_LABELS = { sunrise: 'sunrise', day: 'midday', sunset: 'sunset', night: 'night' };
const PHASES = Object.keys(SKY_LABELS);
const WEATHER_LABELS = { clear: '', partly: '', cloudy: ', cloudy', fog: ', foggy', light: ', light rain', rain: ', raining', snow: ', snowing', thunder: ', thunder and rain' };
// How long new weather takes to roll in, in ticks: about seven seconds
const ROLL = 100;
// How high the moon stands when someone taps to night while the real one is down
const MOON_SHOWN = 0.72;

const isDark = () => document.documentElement.dataset.theme === 'dark';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = (p) => ((p % 4) + 4) % 4;
const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const capital = (s) => s[0].toUpperCase() + s.slice(1);
export const following = (phase) => PHASES[(PHASES.indexOf(phase) + 1) % PHASES.length];

// A clock, so 24-hour, like 07:05 or 22:31. Times people say stay as they say them (7pm)
export const seattleTime = (d = new Date()) =>
  d.toLocaleTimeString('en-GB', { timeZone: PACIFIC, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// Which light Seattle is in right now
export function lightAt(d = new Date()) {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: PACIFIC, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  // 20:00 UTC is midday in Seattle, so getTimes lands on the right local day
  const t = SunCalc.getTimes(new Date(`${date}T20:00:00Z`), ...SEATTLE);
  const valid = ['dawn', 'sunrise', 'sunset', 'dusk'].every((k) => !Number.isNaN(t[k]?.getTime()));
  if (!valid) return { phase: 'day', t, p: 1 };
  const half = 30 * MINUTE;
  let phase = 'night';
  if (d < t.dawn) phase = 'night';
  else if (d < +t.sunrise + half) phase = 'sunrise';
  else if (d < t.sunset - half) phase = 'day';
  else if (d < t.dusk) phase = 'sunset';
  return { phase, t, p: roundTheClock(+d, t) };
}

// The same light as one number that goes round with the day, for the picture: 0 sunrise, 1 midday,
// 2 sunset, 3 night. It drifts from one to the next around the real sunrise and sunset.
function roundTheClock(now, { dawn, sunrise, sunset, dusk }) {
  const stops = [
    [dawn - 15 * MINUTE, 3], [+sunrise + 8 * MINUTE, 4], [+sunrise + 75 * MINUTE, 5],
    [sunset - 75 * MINUTE, 5], [sunset - 4 * MINUTE, 6], [+dusk + 15 * MINUTE, 7],
  ];
  if (now <= stops[0][0]) return 3;
  for (let i = 1; i < stops.length; i++) {
    const [from, a] = stops[i - 1], [to, b] = stops[i];
    if (now < to) return wrap(a + (b - a) * smooth((now - from) / (to - from)));
  }
  return 3;
}

// When a time of day happens in Seattle today, for the line above the picture
const momentOf = (phase) => lightAt().t[{ sunrise: 'sunrise', day: 'solarNoon', sunset: 'sunset', night: 'nadir' }[phase]];

// ─── What the picture shows ───

const sky = { p: 1, moon: 0, moonUp: -2, dark: false, party: 0, show: null, midnight: null, needle: null, outing: { sport: 'ride', friends: 0, race: false }, still: false, day: 1 };
let bay = null;
let fitted = false;
let skyMode = 'auto';
let light = null;
let weather = null;
let sweep = null; // the day running forward to another time
let tick = 40;
let climate = read({}); // the weather it follows,
let before = null; // and what that took over from while it rolls in,
let since = 0; // starting at this tick
let untilStar = 1400;
let midnight = null; // New Year's, while there's a show on
// About 1 visit in 25 sees an orca, after 8 to 28 seconds of looking
let untilOrca = Math.random() < 0.04 ? 120 + 300 * Math.random() : Infinity;
let onScreen = false;
let covered = false;
let hovering = false;
let resetTimer = null;

const quiet = () => motion.held || reducedMotion.matches;
export const showNight = (p) => { const w = wrap(p); return w > 2.3 && w < 3.7; };
// Where the light and the moon stand at a time of day someone asked for. The real moon, if it's up there now
export const standing = (phase, realNight, moonUp) => ({ p: PHASES.indexOf(phase), moonUp: realNight ? moonUp : MOON_SHOWN });
// The day always runs forward, never back. The moon only changes height where it can be seen doing it
export function dayRun(from, to) {
  let end = to.p;
  while (end < from.p + 0.02) end += 4;
  const start = showNight(from.p) ? from.moonUp : to.moonUp;
  return { from: from.p, to: end, moon: [start, showNight(to.p) ? to.moonUp : start], t: 0, ms: 1100 + 450 * (end - from.p) };
}
// Runs it on by ms. true once it's there
export function runOn(run, sky, ms) {
  run.t += ms;
  const k = Math.min(1, run.t / run.ms), eased = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
  sky.p = wrap(run.from + (run.to - run.from) * eased);
  sky.moonUp = run.moon[0] + (run.moon[1] - run.moon[0]) * eased;
  return k === 1;
}

function realMoon(d = new Date()) {
  sky.moon = SunCalc.getMoonIllumination(d).phase;
  const degrees = SunCalc.getMoonPosition(d, ...SEATTLE).altitude * 180 / Math.PI;
  // It comes up from behind the hills over the first 12 degrees, then climbs slowly
  return degrees < 12 ? clamp(degrees / 6 - 2, -2, 0) : clamp((degrees - 12) / 48, 0, 1);
}

const climateNow = () => (before && tick - since < ROLL ? between(before, climate, (tick - since) / ROLL) : climate);
// 1 with the sun on the horizon, 0 at midday and after dark
const sunLow = (p) => (p <= 1 ? 1 - p : p <= 2 ? p - 1 : p < 2.3 ? 1 : 0);

// The lights and the drones come with the one night they're for. If they can't be had, it's fireworks alone
let coming = null;
const needle = () => { coming ??= import('./needle.js').then((m) => { sky.needle = m; paint(); document.dispatchEvent(new CustomEvent('needle:here')); }, () => { coming = null; }); };

// A picture that fails must not take the page with it
function paint(dt = 0) {
  if (!bay || !fitted) return;
  sky.still = quiet();
  Object.assign(sky, live(climateNow(), tick, sunLow(sky.p)));
  // Only over the night sky, so not while someone looks at another time of day
  Object.assign(sky, eve((skyMode === 'auto' ? light : skyMode) === 'night' ? midnight : null));
  try {
    bay.draw(sky, tick, dt);
  } catch (err) {
    console.warn('skyline:', err);
    bay = null;
  }
}

// It cuts straight there if nobody can see it run or they asked for less motion.
function turnTo(p, moonUp) {
  const run = dayRun(sky, { p, moonUp });
  if (quiet() || !onScreen || run.to - sky.p > 3.98) {
    sweep = null;
    Object.assign(sky, { p: wrap(p), moonUp });
    paint();
    return;
  }
  sweep = run;
  play();
}

function newWeather() {
  const now = weatherNow(), to = read(now?.reading ?? {}, now?.sky);
  if (Object.keys(to).every((k) => climate[k] === to[k])) return;
  before = moving ? climateNow() : null;
  climate = to;
  since = tick;
}

// ─── Moving ───
//
// About 15 frames a second, and every frame while the day runs forward or something tapped is moving. Nothing moves off screen, in a
// hidden tab, with reduced motion, or once the pause button by the invite is pressed.

let moving = false;
let frame = 0;
let timer = 0;
let last = 0;

function step(now) {
  const ms = last ? Math.min(200, now - last) : 16;
  last = now;
  if (sweep && runOn(sweep, sky, ms)) sweep = null;
  const dt = ms / TICK_MS;
  tick += dt;
  // Every two to four minutes, a shooting star if the night is clear
  untilStar -= dt;
  if (untilStar < 0) {
    untilStar = 1800 + 1800 * Math.random();
    if (showNight(sky.p)) bay?.star();
  }
  untilOrca -= dt;
  if (untilOrca < 0 && sky.show === null) {
    untilOrca = Infinity;
    bay?.orca();
  }
  paint(dt);
  if (!bay) return;
  if (sweep || bay.busy()) frame = requestAnimationFrame(step);
  else timer = setTimeout(() => { frame = requestAnimationFrame(step); }, TICK_MS - 9);
}

function play() {
  const go = Boolean(bay) && onScreen && !covered && !document.hidden && !quiet();
  if (go === moving) return;
  moving = go;
  if (go) {
    last = 0;
    frame = requestAnimationFrame(step);
    return;
  }
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  // Whatever was on its way arrives
  if (sweep) Object.assign(sky, { p: wrap(sweep.to), moonUp: sweep.moon[1] });
  sweep = before = null;
  paint();
}

// Each pixel of the drawing covers a whole number of screen pixels, so none come out thicker than others.
// Wider screens see more of the shore.
function fit() {
  const canvas = q('#skyline');
  const room = q('.panorama')?.clientWidth;
  if (!bay || !room) return;
  const ratio = devicePixelRatio || 1;
  const across = Math.round(room * ratio);
  const unit = Math.max(1, Math.min(Math.floor(across / (room < 450 ? 240 : 480)), Math.round(clamp(room / 500, 1.5, 3.2) * ratio)));
  const seen = Math.ceil(across / (2 * unit)) * 2;
  const width = seen < 330 ? seen : Math.max(480, seen);
  if (canvas.width !== width || !fitted) {
    bay.size(width);
    fitted = true;
  }
  Object.assign(canvas.style, {
    width: `${width * unit / ratio}px`,
    height: `${canvas.height * unit / ratio}px`,
    minWidth: '0',
    transform: 'none',
    left: `${Math.round((across - width * unit) / 2) / ratio}px`,
  });
}

// ─── Keeping up with Seattle ───

// 1 on New Year's Day. The trees go by it
function dayOfYear(d) {
  const [y, m, day] = d.toLocaleDateString('sv-SE', { timeZone: PACIFIC }).split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, day) - Date.UTC(y, 0, 0)) / 86400000);
}

export function updateSky() {
  const now = new Date();
  const clock = q('#credit time');
  if (clock) {
    clock.textContent = seattleTime(now);
    clock.dateTime = now.toISOString();
    // Thu, Dec 31. The narrowest phones leave out the weekday
    const say = (o) => now.toLocaleDateString('en-US', { timeZone: PACIFIC, ...o });
    const [weekday, day] = q('#credit .date').children;
    weekday.textContent = `${say({ weekday: 'short' })}, `;
    day.textContent = say({ month: 'short', day: 'numeric' });
  }
  sky.midnight = midnight = newYear(now);
  if (midnight) needle();
  sky.outing = outingToday();
  sky.day = dayOfYear(now);
  // The year is Seattle's, like the clock beside it, and turns while the page is open
  const year = q('#credit .year');
  if (year) year.textContent = now.toLocaleDateString('en-US', { timeZone: PACIFIC, year: 'numeric' });
  const canvas = q('#skyline');
  if (!canvas?.getContext) return;
  const real = lightAt(now);
  if (real.phase !== light) {
    light = real.phase;
    // The footer swaps its sun for a moon
    document.dispatchEvent(new CustomEvent('light:changed'));
  }
  const phase = skyMode === 'auto' ? real.phase : skyMode;
  const moonUp = realMoon(now);
  if (skyMode === 'auto' && !sweep) {
    // Minutes go by without a sweep; hours, after a laptop wakes up, with one
    if (wrap(real.p - sky.p) > 0.1 && moving) turnTo(real.p, moonUp);
    else Object.assign(sky, { p: real.p, moonUp });
  }
  sky.dark = isDark();
  weather = weatherNow()?.sky ?? 'clear';
  newWeather();
  paint();
  Object.assign(canvas.dataset, { phase, weather, mode: String(sky.dark) });

  const label = SKY_LABELS[phase];
  q('.viewSky')?.setAttribute('aria-label', `Seattle waterfront, ${label}${WEATHER_LABELS[weather]}${showing(sky.show) && `, ${showing(sky.show)}`}${sky.outing.race ? ', race day' : ''}. Show ${SKY_LABELS[following(phase)]} next`);
  const live = q('.panorama .live');
  if (live) {
    live.hidden = skyMode === 'auto';
    if (!live.hidden) live.textContent = `${capital(label)} ${seattleTime(momentOf(phase))} · Back to Seattle time ↺`;
  }
}

function waitToResume() {
  clearTimeout(resetTimer);
  // Not while a mouse is resting on the picture
  if (skyMode !== 'auto') resetTimer = setTimeout(() => (hovering ? waitToResume() : resumeSky()), RESUME_MS);
}

export function setSky(value) {
  skyMode = value;
  const moonUp = realMoon();
  if (value === 'auto') turnTo(lightAt().p, moonUp);
  else { const to = standing(value, light === 'night', moonUp); turnTo(to.p, to.moonUp); }
  updateSky();
  const status = q('#skyStatus');
  if (status) status.textContent = value === 'auto' ? 'Following Seattle time' : `Seattle at ${SKY_LABELS[value]}`;
  waitToResume();
}

export function resumeSky() {
  if (document.activeElement === q('.panorama .live')) q('.viewSky')?.focus({ preventScroll: true });
  setSky('auto');
}

// Did a tap land on something that answers it, like the rider, a tree or the ferry? A keyboard's click has no
// place, and a screen reader's lands dead center: those always mean the time of day. So does any tap while
// the picture is held still, when nothing could answer.
function answered(e) {
  if (!e.detail || !bay || !moving) return false;
  const button = q('.viewSky').getBoundingClientRect();
  if (Math.hypot(e.clientX - button.left - button.width / 2, e.clientY - button.top - button.height / 2) < 1) return false;
  const canvas = q('#skyline'), r = canvas.getBoundingClientRect(), scale = canvas.width / r.width;
  return bay.tap((e.clientX - r.left) * scale, (e.clientY - r.top) * scale);
}

// Any other tap shows the next time of day. Coming back round to the real one follows Seattle again
function exploreSky(e) {
  // Safari doesn't focus a button you click, and Escape needs it
  q('.viewSky').focus({ preventScroll: true });
  if (answered(e)) return waitToResume();
  const real = lightAt().phase;
  const next = following(skyMode === 'auto' ? real : skyMode);
  setSky(next === real ? 'auto' : next);
}

// While something covers the whole page, there's no one to draw for
export function coverSky(on) {
  covered = on;
  play();
}

// What the waterfront is showing right now, for `layers` in the terminal
export function skySnapshot() {
  if (bay) {
    return {
      sky: { ...sky, dark: isDark() },
      tick,
      phase: skyMode === 'auto' ? (light ?? lightAt().phase) : skyMode,
      weather: weather ?? weatherNow()?.sky ?? 'clear',
      climate: climateNow(),
    };
  }
  const now = new Date(), real = lightAt(now), w = weatherNow();
  const c = read(w?.reading ?? {}, w?.sky);
  const s = { ...sky, p: real.p, moonUp: realMoon(now), dark: isDark(), day: dayOfYear(now), outing: outingToday(), still: quiet() };
  s.midnight = newYear(now);
  if (s.midnight) needle();
  Object.assign(s, eve(real.phase === 'night' ? s.midnight : null));
  Object.assign(s, live(c, tick, sunLow(s.p)));
  return { sky: s, tick, phase: real.phase, weather: w?.sky ?? 'clear', climate: c };
}

// The terminal's `sky` command: returns the line to print, or { error }
export function skyCommand(arg) {
  const word = String(arg ?? '').trim().toLowerCase();
  const value = { dusk: 'sunset', dawn: 'sunrise', midday: 'day', noon: 'day', live: 'auto', '': 'auto' }[word] ?? word;
  if (value !== 'auto' && !Object.hasOwn(SKY_LABELS, value)) {
    return { error: 'try sky sunrise, sky day, sky sunset, sky night or sky live.' };
  }
  if (!q('.viewSky')) return { error: 'the waterfront is on the home page.' };
  document.dispatchEvent(new CustomEvent('terminal:close'));
  setSky(value);
  q('.viewSky')?.focus({ preventScroll: true });
  q('#connect')?.scrollIntoView({ block: 'end' });
  return { text: `Seattle at ${SKY_LABELS[value === 'auto' ? lightAt().phase : value]}` };
}

export function initSky() {
  const canvas = q('#skyline');
  const view = q('.viewSky');
  const live = q('.panorama .live');
  if (canvas?.getContext?.('2d')) bay = createBay(canvas);
  view?.addEventListener('click', exploreSky);
  view?.addEventListener('pointerenter', (e) => { hovering = e.pointerType === 'mouse'; });
  view?.addEventListener('pointerleave', () => { hovering = false; });
  live?.addEventListener('click', resumeSky);
  for (const el of [view, live]) {
    el?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && skyMode !== 'auto') resumeSky(); });
  }
  fit();
  updateSky();
  // Every half minute, on the minute, so the year turns and the fireworks go off with the clock
  const keepUp = () => setTimeout(() => { updateSky(); keepUp(); }, 30000 - Date.now() % 30000);
  keepUp();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateSky(); play(); });
  document.addEventListener('weather:now', updateSky);
  document.addEventListener('races:loaded', updateSky);
  document.addEventListener('motion:held', play);
  reducedMotion.addEventListener?.('change', play);
  if (canvas && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; play(); }).observe(canvas);
  }
  const panorama = q('.panorama');
  if (panorama && 'ResizeObserver' in window) new ResizeObserver(() => { fit(); paint(); }).observe(panorama);
  // Redraw for the other theme
  new MutationObserver(updateSky).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
