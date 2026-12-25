// Boston to Seattle on /places: a green I-90 West sign over a road through the hills, and a wood
// panel wagon that drives it right to left. The sign lists the next two stops and Seattle, with
// the miles counting down, and turns into an END plaque in Seattle. The stops and their miles
// come from places.json. The trip starts folded to the road with the wagon parked in Boston,
// and "Drive it" opens the sign and drives.
import { textScale } from './util.js';

const SHIELD = (uid) => `<svg viewBox="0 0 42 44" aria-hidden="true"><defs><clipPath id="${uid}-sh"><path d="M3 6.5C9 2.5 15 4.5 21 1.5c6 3 12 1 18 5 1.6 15-5 27.5-18 35.5C8 34 1.4 21.5 3 6.5z"/></clipPath></defs><path d="M3 6.5C9 2.5 15 4.5 21 1.5c6 3 12 1 18 5 1.6 15-5 27.5-18 35.5C8 34 1.4 21.5 3 6.5z" fill="#fff" transform="translate(21 22) scale(1.09) translate(-21 -22)"/><g clip-path="url(#${uid}-sh)"><rect width="42" height="44" fill="#003f87"/><rect width="42" height="12" fill="#c8102e"/><rect y="12" width="42" height="1.4" fill="#fff"/></g><text x="21" y="10" text-anchor="middle" fill="white" font-family="IBM Plex Sans" font-weight="600" font-size="5">INTERSTATE</text><text x="21" y="32" text-anchor="middle" fill="#fff" font-family="IBM Plex Sans,sans-serif" font-weight="600" font-size="16" letter-spacing=".5">90</text></svg>`;

const wheel = (cx) => {
  const slots=[0,72,144,216,288].map(deg=>{
    const rad=deg*Math.PI/180
    const x1=(cx+Math.cos(rad)*1.95).toFixed(2)
    const y1=(31.3+Math.sin(rad)*1.95).toFixed(2)
    return `<circle cx="${x1}" cy="${y1}" r=".42" fill="#5e6573"/>`
  }).join('')
  return `<g class="w" style="transform-origin:${cx}px 31.3px">
    <circle cx="${cx}" cy="31.3" r="5.0" fill="#191b20"/>
    <circle cx="${cx}" cy="31.3" r="4.2" fill="none" stroke="#2f333c" stroke-width=".62"/>
    <circle cx="${cx}" cy="31.3" r="3.52" fill="none" stroke="#eeeae0" stroke-width=".62"/>
    <circle cx="${cx}" cy="31.3" r="2.8" fill="#ced3dc"/>
    <circle cx="${cx}" cy="31.3" r="2.45" fill="none" stroke="#9aa1ad" stroke-width=".35"/>
    ${slots}
    <circle cx="${cx}" cy="31.3" r="1.25" fill="#e8ecf2" stroke="#767d8a" stroke-width=".38"/>
    <path d="M${(cx-.7).toFixed(2)} 30.8a.85.85 0 0 1 1.35-.05" fill="none" stroke="#fff" stroke-width=".45" stroke-linecap="round"/>
  </g>`
}
const wagon = (uid) => `<svg viewBox="0 0 96 40" aria-hidden="true">
  <defs>
    <linearGradient id="${uid}-beam" x1="1" y1=".35" x2="0" y2=".65">
      <stop offset="0%" stop-color="#fff2c2" stop-opacity=".82"/>
      <stop offset="32%" stop-color="#ffe69e" stop-opacity=".28"/>
      <stop offset="100%" stop-color="#ffe69e" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${uid}-tail" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ff3b30" stop-opacity=".88"/>
      <stop offset="100%" stop-color="#ff3b30" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${uid}-body-hi" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff" stop-opacity=".28"/>
      <stop offset="28%" stop-color="#fff" stop-opacity=".06"/>
      <stop offset="72%" stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity=".28"/>
    </linearGradient>
    <linearGradient id="${uid}-wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#c98c4a"/>
      <stop offset="32%" stop-color="#a8682b"/>
      <stop offset="68%" stop-color="#b97736"/>
      <stop offset="100%" stop-color="#8b511e"/>
    </linearGradient>
    <linearGradient id="${uid}-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--car-glass-hi)"/>
      <stop offset="100%" stop-color="var(--car-glass-lo)"/>
    </linearGradient>
    <linearGradient id="${uid}-bag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#4e8a9e"/>
      <stop offset="55%" stop-color="#35687a"/>
      <stop offset="100%" stop-color="#234856"/>
    </linearGradient>
    <linearGradient id="${uid}-chrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f3f5f8"/>
      <stop offset="52%" stop-color="#b4bcc6"/>
      <stop offset="100%" stop-color="#7c8490"/>
    </linearGradient>
    <clipPath id="${uid}-win">
      <path d="M29.4 17.6L35.2 12.1H48.2V17.6ZM50.3 12.1H65.4V17.6H50.3ZM67.5 12.1H80.3L85.4 17.6H67.5Z"/>
    </clipPath>
    <clipPath id="${uid}-woodclip">
      <path d="M10.4 21.1L87 20.6c.5 0 .8.4.8.9l-.2 5.9c0 .5-.4.8-.9.8h-8.1a6.7 6.7 0 0 0-12.2 0H28.6a6.7 6.7 0 0 0-12.2 0h-5.6c-.5 0-.8-.4-.8-.9v-5.7c0-.3.1-.5.4-.5Z"/>
    </clipPath>
  </defs>
  <ellipse cx="48" cy="36.5" rx="41" ry="2.5" fill="#000" opacity=".28"/>
  <ellipse cx="22.5" cy="36.4" rx="7.2" ry="1.3" fill="#000" opacity=".36"/>
  <ellipse cx="72.5" cy="36.4" rx="7.2" ry="1.3" fill="#000" opacity=".36"/>
  <path class="car-beam" d="M7.2 22.4L-19 24.4L-19 35.6L7.2 25.3Z" fill="url(#${uid}-beam)"/>
  <ellipse class="car-tail-glow" cx="90.6" cy="23.5" rx="5.2" ry="3.8" fill="url(#${uid}-tail)"/>

  <g class="car-body-wrap">
    <path d="M40.8 10.9V8.9M59.2 10.9V8.9M77.4 10.9V8.9" stroke="#9aa2ad" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M38.8 8.9H79.4" stroke="url(#${uid}-chrome)" stroke-width="1.35" stroke-linecap="round"/>
    <path d="M45.8 3.6c1.2-.5 2.7-.6 4.4-.6h18.6c2.2 0 3.6 1.1 4 3.1l.4 2.2c.1.7-.4 1.2-1.1 1.2H43.8c-.8 0-1.3-.6-1.1-1.3l.6-2.1c.4-1.3 1.2-2 2.5-2.5Z" fill="url(#${uid}-bag)"/>
    <path d="M46.5 4.2h22.2c1 0 1.8.4 2.2 1.1" fill="none" stroke="#fff" stroke-width=".6" opacity=".32" stroke-linecap="round"/>
    <path d="M43.6 7.1H72.6" stroke="#183440" stroke-width=".65" opacity=".45"/>
    <rect x="49.4" y="3.05" width="2.2" height="6.45" rx=".6" fill="#5e3a1f"/>
    <rect x="64.8" y="3.05" width="2.2" height="6.45" rx=".6" fill="#5e3a1f"/>
    <rect x="49.7" y="5.7" width="1.6" height="1.2" rx=".25" fill="#e5c47c"/>
    <rect x="65.1" y="5.7" width="1.6" height="1.2" rx=".25" fill="#e5c47c"/>
    <path d="M7.6 30.2c-.8 0-1.3-.6-1.3-1.4v-5.6c0-2.1 1.3-3.6 3.5-3.9l17.6-1.4 6.9-6.9c.7-.7 1.6-1 2.6-1h44.4c1.2 0 2.2.5 2.9 1.4l4.4 6.6c.7 1 1 2.1 1 3.4v7.4c0 .8-.6 1.4-1.4 1.4H78.5a6.2 6.2 0 0 0-12 0H28.5a6.2 6.2 0 0 0-12 0Z" fill="var(--hot)"/>
    <path class="car-dark-shade" d="M7.6 30.2c-.8 0-1.3-.6-1.3-1.4v-5.6c0-2.1 1.3-3.6 3.5-3.9l17.6-1.4 6.9-6.9c.7-.7 1.6-1 2.6-1h44.4c1.2 0 2.2.5 2.9 1.4l4.4 6.6c.7 1 1 2.1 1 3.4v7.4c0 .8-.6 1.4-1.4 1.4H78.5a6.2 6.2 0 0 0-12 0H28.5a6.2 6.2 0 0 0-12 0Z" fill="#2a0d00"/>
    <path d="M7.6 30.2c-.8 0-1.3-.6-1.3-1.4v-5.6c0-2.1 1.3-3.6 3.5-3.9l17.6-1.4 6.9-6.9c.7-.7 1.6-1 2.6-1h44.4c1.2 0 2.2.5 2.9 1.4l4.4 6.6c.7 1 1 2.1 1 3.4v7.4c0 .8-.6 1.4-1.4 1.4H78.5a6.2 6.2 0 0 0-12 0H28.5a6.2 6.2 0 0 0-12 0Z" fill="url(#${uid}-body-hi)"/>
    <path d="M36.4 10.6H80.8M10.2 19.7L27.2 18.4" stroke="#fff" stroke-width=".65" stroke-linecap="round" opacity=".36"/>
    <path d="M29.4 17.6L35.2 12.1H48.2V17.6ZM50.3 12.1H65.4V17.6H50.3ZM67.5 12.1H80.3L85.4 17.6H67.5Z" fill="url(#${uid}-glass)"/>
    <g clip-path="url(#${uid}-win)">
      <path d="M33.2 17.6l1.7-2.6" stroke="var(--car-int)" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>
      <rect x="42.4" y="13.4" width="3.8" height="4.8" rx="1.4" fill="var(--car-int)" opacity=".38"/>
      <rect x="59.4" y="13.8" width="3.8" height="4.4" rx="1.4" fill="var(--car-int)" opacity=".34"/>
      <rect x="70.8" y="14.9" width="7.2" height="3.2" rx=".9" fill="var(--car-int)" opacity=".24"/>
      <rect x="28" y="12" width="60" height="1.1" fill="#000" opacity=".14"/>
      <path d="M35.5 11.5L31.2 18.2h2.8l4.3-6.7ZM56.2 11.5L51.9 18.2h2.4l4.3-6.7ZM74.4 11.5L70.1 18.2h3l4.3-6.7Z" fill="#fff" opacity=".28"/>
    </g>
    <path d="M28.6 18.0H86.2" stroke="url(#${uid}-chrome)" stroke-width=".75" stroke-linecap="round"/>
    <path d="M10.4 21.1L87 20.6c.5 0 .8.4.8.9l-.2 5.9c0 .5-.4.8-.9.8h-8.1a6.7 6.7 0 0 0-12.2 0H28.6a6.7 6.7 0 0 0-12.2 0h-5.6c-.5 0-.8-.4-.8-.9v-5.7c0-.3.1-.5.4-.5Z" fill="url(#${uid}-wood)"/>
    <g clip-path="url(#${uid}-woodclip)" opacity=".28">
      <path d="M9 22.3H89M9 24.0H89M9 25.8H89M9 27.3H89" stroke="#5d310d" stroke-width=".55"/>
      <path d="M9 23.1H89M9 24.9H89" stroke="#f6d8a6" stroke-width=".4" opacity=".6"/>
    </g>
    <path d="M10.4 21.1L87 20.6c.5 0 .8.4.8.9l-.2 5.9c0 .5-.4.8-.9.8h-8.1a6.7 6.7 0 0 0-12.2 0H28.6a6.7 6.7 0 0 0-12.2 0h-5.6c-.5 0-.8-.4-.8-.9v-5.7c0-.3.1-.5.4-.5Z" fill="none" stroke="#edd19f" stroke-width="1.0" stroke-linejoin="round"/>
    <path d="M31.2 18.2v10.0M49.2 12.0v16.2M66.4 12.0v16.0" stroke="#241307" stroke-width=".65" opacity=".32"/>
    <rect x="43.5" y="19.3" width="3.8" height="1.15" rx=".55" fill="url(#${uid}-chrome)"/>
    <rect x="60.4" y="19.3" width="3.8" height="1.15" rx=".55" fill="url(#${uid}-chrome)"/>
    <path d="M29.6 17.6l-1.4-1.3" stroke="#7d8490" stroke-width=".9" stroke-linecap="round"/>
    <rect x="26.4" y="15.3" width="2.8" height="1.7" rx=".7" fill="url(#${uid}-chrome)"/>
    <rect x="6.4" y="21.9" width="3.5" height="3.0" rx=".9" fill="#fff2be" stroke="#c8ced6" stroke-width=".4"/>
    <rect x="6.5" y="22.1" width="1.15" height="2.6" rx=".45" fill="#fffdf4"/>
    <path d="M6.5 25.9H8.6M6.5 26.9H8.6" stroke="#2b2019" stroke-width=".55" stroke-linecap="round" opacity=".55"/>
    <rect x="10.8" y="24.0" width="2.2" height="1.15" rx=".4" fill="#f5a623"/>
    <rect x="86.5" y="21.5" width="3.1" height="3.8" rx=".8" fill="#c82829"/>
    <rect x="87.2" y="22.2" width="1.9" height="1.0" rx=".3" fill="#ff7d78" opacity=".7"/>
    <rect x="87.2" y="24.2" width="1.8" height=".75" rx=".25" fill="#f5f5f5" opacity=".85"/>
    <path d="M29.2 29.8H65.8" stroke="url(#${uid}-chrome)" stroke-width=".85" stroke-linecap="round" opacity=".75"/>
    <rect x="4.3" y="28.4" width="6.2" height="2.2" rx="1.0" fill="url(#${uid}-chrome)"/>
    <rect x="4.3" y="28.8" width="1.3" height="1.4" rx=".45" fill="#2c3037"/>
    <rect x="85.8" y="28.4" width="6.0" height="2.2" rx="1.0" fill="url(#${uid}-chrome)"/>
    <rect x="90.5" y="28.8" width="1.3" height="1.4" rx=".45" fill="#2c3037"/>
    <path d="M16.5 31.2a6 6 0 0 1 12 0Z" fill="#121418"/>
    <path d="M66.5 31.2a6 6 0 0 1 12 0Z" fill="#121418"/>
  </g>

  ${wheel(22.5)}
  ${wheel(72.5)}
</svg>`;

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const phone = window.matchMedia('(max-width: 44.375em)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let scenes = 0;

// A row of pines along the hills, taller toward the edges
const pines = (W, n) => Array.from({ length: n }, (_, i) => {
  const u = i / (n - 1);
  const h = (8 + 20 * Math.sin(i * 73.37) ** 2) * (1.25 - 0.8 * Math.sin(Math.PI * u));
  return `<path transform="translate(${(u * W).toFixed(1)} 0) scale(${(h / 30).toFixed(3)})" d="M0 -30L-5 -17H-3L-8 -8H-5L-11 1H11L5 -8H8L3 -17H5Z"/>`;
}).join('');

const hills = (W, small) => `<svg class="hills" viewBox="0 -140 ${W} 140" aria-hidden="true">
  <circle cx="${W * 0.14}" cy="${small ? -45 : -101}" r="${small ? 14 : 25}" fill="var(--sun)"/>
  <g transform="scale(${W / 960} ${small ? 0.42 : 1})">
    <path fill="var(--far)" d="M0 -46L47 -76 65 -69 111 -102 145 -82 188 -124 251 -78 286 -91 460 -20 696 -75 729 -65 802 -110 855 -73 889 -87 960 -49V0H0Z"/>
    <path fill="var(--bg)" opacity=".7" d="M159 -96L188 -124 222 -99 197 -108 193 -101 182 -111ZM772 -91L802 -110 830 -90 805 -99 799 -95 794 -99Z"/>
    <path fill="var(--near)" d="M0 -71Q62 -68 149 -32L246 -68 393 -17 584 -26 735 -57 810 -34Q901 -82 960 -71V0H0Z"/>
    <path fill="var(--pine)" opacity=".5" d="M0 -38Q70 -42 195 -15T451 -15T751 -18L960 -41V0H0Z"/>
  </g>
  <g fill="var(--pine)">${pines(W, small ? 45 : 116)}</g>
</svg>`;

export function mountRoadSigns(trip, place) {
  const stops = place.stops.map((s) => [s.name, s.mile]);
  const last = stops.length - 1;
  const total = stops[last][1];
  const uid = `i90-${++scenes}`;
  const el = trip.querySelector('.hw-scene');
  el.innerHTML = `<div class="hw-stand"><div class="hw" role="img" tabindex="-1"><div class="hw-in"><div class="hw-top"><span class="hw-sh"><i class="hw-end" hidden>END</i>${SHIELD(uid)}</span><b>WEST</b></div><div class="hw-rows"></div></div></div></div>
    <div class="hw-hills"></div>
    <div class="hw-road"><svg aria-hidden="true"></svg><div class="hw-stops" role="group" aria-label="Stops from ${stops[0][0]} to ${stops[last][0]}"></div><div class="hw-car">${wagon(uid)}</div></div>
    <div class="hw-foot"><span>Seattle</span><b></b><span>Boston</span></div>`;
  const road = el.querySelector('.hw-road');
  const svg = road.querySelector('svg');
  const car = road.querySelector('.hw-car');
  const rows = el.querySelector('.hw-rows');
  const foot = el.querySelector('.hw-foot b');
  const sign = el.querySelector('.hw');
  const end = el.querySelector('.hw-end');
  const wheels = [...car.querySelectorAll('.w')];
  const hits = stops.map(([name, mile], k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hw-hit';
    b.title = name;
    b.tabIndex = k ? -1 : 0;
    b.setAttribute('aria-label', `${name}, mile ${fmt(mile)}`);
    b.addEventListener('click', () => { stopDrive(); go(mile); });
    road.querySelector('.hw-stops').append(b);
    return b;
  });
  road.addEventListener('keydown', (e) => {
    const keys = { ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1, ArrowDown: 1 };
    const n = hits.indexOf(e.target);
    if (n < 0 || !(e.key in keys || e.key === 'Home' || e.key === 'End')) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? last : Math.max(0, Math.min(last, n + keys[e.key]));
    hits[next].focus();
    stopDrive();
    go(stops[next][1]);
  });

  let W = 0;
  let x = () => 0;
  let current = 0;
  let shown = -1;
  let frame = 0;
  let finish = null;
  let drive = 0;
  const stopDrive = () => { drive++; };

  // Boston on the right, Seattle on the left. On a phone the stops spread out more evenly,
  // so the ones out east don't bunch up
  function layout() {
    // In the design's own pixels; positions go out in rem, so the road grows with the reader's text size
    W = road.clientWidth / textScale();
    if (!W) return;
    const small = phone.matches;
    const pad = small ? 41 : 53;
    x = (m) => {
      const k = Math.min(last - 1, stops.findLastIndex((s) => s[1] <= m));
      const u = (m - stops[k][1]) / (stops[k + 1][1] - stops[k][1]);
      return W - pad - (W - 2 * pad) * (small ? 0.62 * m / total + 0.38 * (k + u) / last : m / total);
    };
    el.querySelector('.hw-hills').innerHTML = hills(W, small);
    svg.setAttribute('viewBox', `0 0 ${W} 56`);
    svg.innerHTML = `<rect width="${W}" height="36" rx="2" fill="var(--asphalt)"/><path d="M0 3H${W}M0 32H${W}" stroke="#e9e5cd" stroke-width="1.3" opacity=".8"/><path d="M0 18H${W}" stroke="#fff8e2" stroke-width="2" stroke-dasharray="15 14"/>`;
    // Each stop's button reaches halfway to its neighbors
    hits.forEach((b, k) => {
      const a = x(stops[k][1]);
      const r = k ? (a + x(stops[k - 1][1])) / 2 : W;
      const l = k === last ? 0 : (a + x(stops[k + 1][1])) / 2;
      b.style.left = `${(l + r) / 32}rem`;
      b.style.width = `${(r - l) / 16}rem`;
    });
    paint(current);
  }

  function paint(m) {
    current = m;
    const i = stops.findLastIndex((s) => s[1] <= m);
    const half = car.offsetWidth / 2 / textScale();
    car.style.left = `${Math.max(half, Math.min(W - half, x(m))) / 16}rem`;
    for (const w of wheels) w.style.transform = `rotate(${(-m * 9) % 360}deg)`;
    const ahead = stops.slice(i + 1, i + 3);
    const list = m >= total ? [] : ahead.includes(stops[last]) ? ahead : [...ahead, stops[last]];
    end.hidden = m < total;
    rows.innerHTML = list.length
      ? list.map((s) => `<div class="hw-row"><span>${s[0]}</span><span>${fmt(s[1] - m)}</span></div>`).join('')
      : `<div class="hw-row"><span>${stops[last][0]}</span></div><div class="hw-row small"><span>${fmt(total)} mi from ${stops[0][0]}</span></div>`;
    sign.setAttribute('aria-label', m >= total ? `End of I-90 in ${stops[last][0]}` : `I-90 west. ${list.map((s) => `${s[0]} ${fmt(s[1] - m)} miles`).join(', ')}`);
    foot.innerHTML = `${stops[i][0]}<small>mile ${fmt(m)}</small>`;
    if (shown === i) return;
    // The rows flip over when a stop goes by
    if (shown !== -1 && !reducedMotion.matches) {
      rows.classList.remove('flip');
      void rows.offsetWidth;
      rows.classList.add('flip');
    }
    shown = i;
    hits.forEach((b, k) => {
      b.setAttribute('aria-pressed', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
    });
  }

  // It slows down through each stop, so the sign has time to change
  function go(to, ms) {
    cancelAnimationFrame(frame);
    finish?.();
    return new Promise((resolve) => {
      finish = resolve;
      const from = current;
      const t0 = performance.now();
      const duration = ms ?? Math.min(2300, 350 + Math.abs(to - from) * 0.7);
      const tick = (now) => {
        const t = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - t0) / duration));
        const m = from + (to - from) * t;
        const low = stops.findLastIndex((s) => s[1] <= m);
        const a = stops[low][1];
        const d = ((stops[low + 1]?.[1] ?? total) - a) || 1;
        const u = (m - a) / d;
        paint(t === 1 ? to : a + d * (u - 0.68 * Math.sin(2 * Math.PI * u) / (2 * Math.PI)));
        if (t < 1) frame = requestAnimationFrame(tick);
        else resolve();
      };
      frame = requestAnimationFrame(tick);
    });
  }

  // Drive it goes one leg at a time and stops a second in each town, so the sign can be read
  const LEG_MS = 800;
  const MS_PER_MILE = 1.1;
  const STOP_MS = 1000;
  async function driveAll() {
    const id = ++drive;
    if (reducedMotion.matches) return go(total);
    const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
    for (let k = stops.findLastIndex((s) => s[1] <= current) + 1; k <= last; k++) {
      await go(stops[k][1], LEG_MS + (stops[k][1] - current) * MS_PER_MILE);
      if (id !== drive) return undefined;
      if (k < last) await wait(STOP_MS);
      if (id !== drive) return undefined;
    }
    return undefined;
  }

  layout();
  new ResizeObserver(layout).observe(road);

  // Folded, it's just the road and the wagon in Boston. "Drive it" opens the sign and goes
  trip.classList.add('trip-folded');
  const more = document.createElement('div');
  more.className = 'fold-foot drive-more';
  more.innerHTML = '<button type="button" class="fold-btn">Drive it</button>';
  road.after(more);
  more.querySelector('button').addEventListener('click', () => {
    trip.classList.remove('trip-folded');
    more.remove();
    sign.focus({ preventScroll: true });
    driveAll();
  });
}
