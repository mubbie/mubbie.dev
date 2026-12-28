// ─── A stamp after dark ───
//
// Each place on /places keeps its own time, so its stamp goes to night when the sun is down there.
// The night colors come from the stamp's own two, moved in OKLCH so every place keeps its hue.
import SunCalc from './vendor/suncalc.js';

// Places without a point of their own, and the drive, which ends at home
const SEATTLE = { lat: 47.6062, lng: -122.3321 };
const ELSEWHERE = { europe: { lat: 48.8566, lng: 2.3522 }, 'theme-towns': SEATTLE, 'boston-seattle': SEATTLE };

// Whether a place's stamp is in its night colors now
export function isDark(place, now = new Date()) {
  const { lat, lng } = ELSEWHERE[place?.id] ?? place ?? {};
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  // Sunset is when the sun's top edge goes, a little under a degree below the horizon. getTimes has no
  // answer near the poles in summer and winter, so this asks where the sun is instead.
  return SunCalc.getPosition(now, lat, lng).altitude < -0.833 * Math.PI / 180;
}

// ── OKLCH ──
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function toLch(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((x) => x + x).join('');
  const [r, g, b] = [0, 2, 4].map((i) => linear(parseInt(h.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), Math.atan2(bb, a)];
}

function toRgb(L, C, H) {
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
}

// Eases the color off until a screen can show it
function toHex(L, C, H) {
  let rgb = toRgb(L, C, H);
  while (rgb.some((x) => x < -0.0005 || x > 1.0005) && C > 0.002) {
    C *= 0.93;
    rgb = toRgb(L, C, H);
  }
  return '#' + rgb.map((x) => Math.round(255 * gamma(Math.min(1, Math.max(0, x)))).toString(16).padStart(2, '0')).join('');
}

// A drawing's own colors, like a red bus, get darker
export function dimmed(art) {
  return art.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi, (hex) => {
    const [L, C, H] = toLch(hex);
    return toHex(L * (L > 0.8 ? 0.86 : 0.8), C * 0.85, H);
  });
}

export function nightColors(ink, paper) {
  const [, inkC, hue] = toLch(ink);
  const [, paperC, paperHue] = toLch(paper);
  return {
    sky: toHex(0.38, Math.min(inkC * 0.9, 0.1), hue),
    ink: toHex(0.16, 0.035, hue),
    paper: toHex(0.84, paperC * 0.9, paperHue)
  };
}
