// ─── Seattle's weather as the picture uses it ───
//
// read() turns one weather reading into a climate: how much cloud, rain, snow, fog and wind, and what earlier
// hours left behind (wet ground, puddles, lying snow). live() says what that climate is doing at this moment:
// showers thicken and pass, gusts come and go, the sun finds a gap. Same climate and same t, same answer.
import { clamp, h, smooth } from './pixels.js';

const wave = (t, n) => { const i = Math.floor(t), a = h(i * 7 + n * 131), b = h(i * 7 + 7 + n * 131); return a + (b - a) * smooth(t - i); };
// Rainier is south-east of the viewer, so the right of the picture is south-west
const RIGHT = 225 * Math.PI / 180;

// reading: { cloud 0-100, mm of rain, miles of visibility, mph, gustMph, from (degrees), f (temperature),
//            earlier: [{ hours ago, mm, snow }] }. Whatever is missing is worked out from sky, the kind of weather
export function read(r, sky = 'clear') {
  const snowing = sky === 'snow', wetSky = sky === 'light' || sky === 'rain' || sky === 'thunder', mm = r.mm ?? 0;
  const cover = clamp(Math.max((r.cloud ?? 0) / 100 * .72, { light: .5, rain: .72, thunder: .9, snow: .62, cloudy: .45, fog: .42, partly: .2 }[sky] ?? 0));
  const rain = snowing || !(mm || wetSky) ? 0 : clamp(Math.max(.18 + .5 * Math.sqrt(mm / 2), { light: .25, rain: .6, thunder: .8 }[sky] ?? 0));
  const fog = clamp(sky === 'fog' ? 1 : ((3 - (r.miles ?? 10)) / 3) * .8 * (1 - rain * .5));
  let wet = rain, lying = snowing ? .55 + .45 * clamp(mm / 3) : 0;
  for (const e of r.earlier ?? []) { if (e.snow && r.f < 38) lying = Math.max(lying, clamp(e.mm / 3) * clamp(1 - e.hours / 14)); else wet = Math.max(wet, clamp(e.mm / 1.5) * clamp(1 - e.hours / ((r.f ?? 50) > 65 ? 2 : 5))); }
  return {
    cover, rain, fog, thunder: sky === 'thunder' ? 1 : 0, snow: snowing ? clamp(.35 + .65 * Math.sqrt(mm / 2)) : 0,
    wind: clamp((r.mph ?? 4) / 25, .05, 1), gusty: clamp(((r.gustMph ?? r.mph ?? 4) - (r.mph ?? 4)) / 22, .08, 1),
    dir: (() => { const d = Math.cos(((r.from ?? 45) + 180) * Math.PI / 180 - RIGHT); return Math.sign(d || 1) * Math.max(.3, Math.abs(d)); })(),
    wet, lying, frost: clamp((34 - (r.f ?? 50)) / 6) * (1 - rain), f: r.f ?? 50,
  };
}

// t is in ticks, 15 a second
export function live(c, t, sunLow = 0) {
  const m = t / 900, shower = wave(m * 1.4, 1), gust = Math.max(0, wave(t / 42, 2) * .65 + wave(t / 17, 3) * .5 - .42) / .73;
  const showery = c.rain * (1 - Math.abs(c.cover - .6)); // broken cloud gives showers, solid cloud steady rain
  const rain = c.rain * (1 - showery * .6 * (1 - smooth(shower * 1.5 - .2)));
  const gap = clamp((1 - c.cover) * 1.5) * smooth(wave(m * 1.1, 4) * 1.6 - .35) * clamp(c.cover * 4);
  return {
    rain, snow: c.snow * (.65 + .35 * wave(m * 2, 5)), fog: c.fog * (.78 + .22 * wave(m, 6)), thunder: c.thunder,
    cover: clamp(c.cover - gap * .22), wind: c.wind, gust: clamp(gust * (.35 + c.gusty)), dir: c.dir, wet: Math.max(c.wet, rain), lying: c.lying, frost: c.frost,
    sunbreak: gap, rainbow: clamp(c.rain * 3) * gap * clamp(sunLow * 1.4) * (1 - c.thunder), f: c.f,
  };
}

// Weather rolls in: k of the way from one climate to the next
export const between = (a, b, k) => Object.fromEntries(Object.entries(b).map(([n, v]) => [n, a[n] + (v - a[n]) * smooth(k)]));
