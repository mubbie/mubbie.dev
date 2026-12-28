// ─── Seattle weather for the footer and the terminal, from /api/weather (workers/weather.js) ───

const WEATHER_EMOJI = {
  113: '☀️',    // Sunny / Clear
  116: '⛅',    // Partly cloudy
  119: '☁️',    // Cloudy
  122: '☁️',    // Overcast
  143: '🌫️',   // Mist
  176: '🌦️',   // Patchy rain
  179: '🌨️',   // Patchy snow
  182: '🌧️',   // Patchy sleet
  185: '🌧️',   // Patchy freezing drizzle
  200: '⛈️',   // Thundery outbreaks
  227: '🌨️',   // Blowing snow
  230: '❄️',    // Blizzard
  248: '🌫️',   // Fog
  260: '🌫️',   // Freezing fog
  263: '🌦️',   // Patchy light drizzle
  266: '🌧️',   // Light drizzle
  281: '🌧️',   // Freezing drizzle
  284: '🌧️',   // Heavy freezing drizzle
  293: '🌦️',   // Patchy light rain
  296: '🌧️',   // Light rain
  299: '🌧️',   // Moderate rain at times
  302: '🌧️',   // Moderate rain
  305: '🌧️',   // Heavy rain at times
  308: '🌧️',   // Heavy rain
  311: '🌧️',   // Light freezing rain
  314: '🌧️',   // Moderate or heavy freezing rain
  317: '🌨️',   // Light sleet
  320: '🌨️',   // Moderate or heavy sleet
  323: '🌨️',   // Patchy light snow
  326: '🌨️',   // Light snow
  329: '❄️',    // Patchy moderate snow
  332: '❄️',    // Moderate snow
  335: '❄️',    // Patchy heavy snow
  338: '❄️',    // Heavy snow
  350: '🌧️',   // Ice pellets
  353: '🌦️',   // Light rain shower
  356: '🌧️',   // Moderate or heavy rain shower
  359: '🌧️',   // Torrential rain shower
  362: '🌨️',   // Light sleet showers
  365: '🌨️',   // Moderate or heavy sleet showers
  368: '🌨️',   // Light snow showers
  371: '❄️',    // Moderate or heavy snow showers
  374: '🌧️',   // Light showers of ice pellets
  377: '🌧️',   // Moderate or heavy showers of ice pellets
  386: '⛈️',   // Patchy light rain with thunder
  389: '⛈️',   // Moderate or heavy rain with thunder
  392: '🌨️',   // Patchy light snow with thunder
  395: '🌨️',   // Moderate or heavy snow with thunder
};

// No sun in the emoji after dark
const AFTER_DARK = { '☀️': '🌙', '⛅': '☁️', '🌦️': '🌧️' };
export async function emojiFor(code) {
  const emoji = WEATHER_EMOJI[code] || '🌡️';
  if (!AFTER_DARK[emoji]) return emoji;
  const night = await import('./sky.js').then(({ lightAt }) => lightAt().phase === 'night').catch(() => false);
  return night ? AFTER_DARK[emoji] : emoji;
}

// What the waterfront shows. A code nobody knows counts as clear.
const SNOW = [179, 227, 230, 317, 320, 323, 326, 329, 332, 335, 338, 362, 365, 368, 371, 392, 395];
const LIGHT_RAIN = [176, 182, 185, 263, 266, 281, 293, 296, 311, 353, 374];
const RAIN = [284, 299, 302, 305, 308, 314, 350, 356, 359, 377];
const THUNDER = [200, 386, 389];
const SKIES = { snow: SNOW, light: LIGHT_RAIN, rain: RAIN, thunder: THUNDER, fog: [143, 248, 260], cloudy: [119, 122], partly: [116] };
export const skyFor = (code) => Object.keys(SKIES).find((sky) => SKIES[sky].includes(code)) ?? 'clear';

// Which way the wind comes from, in degrees
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const degrees = (dir) => (POINTS.includes(dir) ? POINTS.indexOf(dir) * 22.5 : undefined);

// The weather the footer is showing, or null. The waterfront follows it.
let current = null;
export const weatherNow = () => current;
export function setWeatherNow(w) {
  current = w;
  document.dispatchEvent(new CustomEvent('weather:now'));
}

export function fetchWeather(timeoutMs = 5000) {
  return fetch('/api/weather', { signal: AbortSignal.timeout(timeoutMs) })
    .then((res) => {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(async (w) => ({
      emoji: await emojiFor(w.code),
      code: w.code,
      sky: skyFor(w.code),
      desc: w.desc,
      f: w.f,
      c: w.c,
      wind: `${w.windDir} ${w.windMph}mph`,
      windMph: Number(w.windMph) || 0,
      humidity: `${w.humidity}%`,
      // The finer points, for the waterfront (climate.js)
      reading: {
        cloud: w.cloud, mm: w.mm, miles: w.miles, mph: Number(w.windMph) || 0, gustMph: w.gustMph, from: degrees(w.windDir), f: w.f,
        earlier: w.earlier?.map(({ hours, mm, code }) => ({ hours, mm, snow: skyFor(code) === 'snow' })),
      },
    }));
}
