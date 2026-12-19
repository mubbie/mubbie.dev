// Places to go: a compass from Seattle, the coast road trip, and a stamp for every place.
// Everything renders from /data/places.json. To add a place, add one object there:
//   {"id": "tokyo", "name": "Tokyo", "group": "long-haul", "code": "HND", "lat": 35.68, "lng": 139.69, "visits": []}
// To check one off, add a visit: "visits": [{"when": "2027-06", "note": "worth it"}]. Round-two places
// ("again": true) already hold their first trip, so they count as done at the second visit.
import { fetchJSON } from './dom.js';
import { initHeader } from './page-header.js';
import './stamps.js';
import './bahamas.js';

const Stamps = window.Stamps;

// Canonical dataset (mirrors places.json). Adding a place = adding one object to `places`.
// Only `id`, `name`, and `group` are required; everything else is optional.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const q = (sel, root = document) => root.querySelector(sel);
const qa = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TOWN_EMBLEMS = {
  leavenworth: `<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 44l10-20 8 11 10-16 16 25" stroke="var(--muted)" opacity="0.5"/>
    <path d="M13 44V28l15-11 15 11v16H13Z" fill="var(--bg)"/>
    <path d="M10 30l18-13 18 13" stroke="var(--hot)" stroke-width="2"/>
    <path d="M19 31h18M28 24v20M22 44v-7h12v7" opacity="0.8"/>
    <path d="M19 31l9 6 9-6" opacity="0.45"/>
  </svg>`,
  winthrop: `<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 44V21h6v-5h24v5h6v23H10Z"/>
    <path d="M10 28h36" stroke="var(--hot)"/>
    <path d="M22 44v-9h12v9M28 35v9"/>
    <path d="m28 19 1.2 2.7 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3Z" stroke="var(--hot)" fill="var(--hot)" opacity="0.85"/>
  </svg>`,
  poulsbo: `<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 34c6 7 34 7 40 0H8Z"/>
    <path d="M8 34c-2-4-1-8 2-10m38 10c2-4 1-8-2-10"/>
    <path d="M28 34V12"/>
    <path d="M16 16c8-3 16-3 24 0-3 6-3 10 0 14-8-2-16-2-24 0 3-4 3-8 0-14Z" stroke="var(--blue)"/>
    <path d="M7 45c5-3 9 3 14 0s9 3 14 0 9 3 14 0" stroke="var(--blue)" opacity="0.75"/>
  </svg>`,
  lynden: `<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M19 46l5-24h8l5 24H19Z"/>
    <path d="M25 46v-7a3 3 0 0 1 6 0v7"/>
    <circle cx="28" cy="20" r="2.2" fill="var(--accent)" stroke="var(--accent)"/>
    <g class="windmill-blades" stroke="var(--accent)" stroke-width="1.7">
      <path d="M28 20L14 6l4-2 10 16"/>
      <path d="M28 20l14-14 2 4-16 10"/>
      <path d="M28 20l14 14-4 2-10-16"/>
      <path d="M28 20L14 34l-2-4 16-10"/>
    </g>
  </svg>`,
  default: `<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 44V24l16-12 16 12v20H12Z"/>
    <path d="M23 44v-10h10v10" stroke="var(--accent)"/>
  </svg>`
};

const CAR_SVG = `<svg viewBox="0 0 40 22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 15h32v-4l-5-1-5-6H13l-4 6-5 1Z" fill="var(--bg)"/>
  <path d="M14 6h10l3 4H11Z" opacity="0.45"/>
  <circle cx="11" cy="16.5" r="3" fill="var(--bg)"/>
  <circle cx="29" cy="16.5" r="3" fill="var(--bg)"/>
</svg>`;

const BIKE_SVG = `<svg viewBox="0 0 32 22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="7" cy="16" r="4.5"/>
  <circle cx="25" cy="16" r="4.5"/>
  <path d="M7 16l6-8h7l5 8m-12-8 4 8h8"/>
  <circle cx="16.5" cy="4" r="2" fill="currentColor" stroke="none"/>
</svg>`;

const PCH_Y_BASE = [34, 48, 30, 44, 52, 35, 48, 37, 30];

const GROUP_INK = {
  'road-trip': 'hot',
  'close-by': 'accent',
  'around-the-us': 'blue',
  'warm-water': 'blue',
  europe: 'blue',
  'long-haul': 'accent',
  africa: 'hot'
};

const state = {
  data: null,
  groups: [],
  placeById: new Map(),
  compassNodes: [],
  filter: 'all',
  activeCompassId: null,
  activePchStop: 0,
  pchStops: [],
  driveTimer: null
};

// ── Math helpers (computed from Seattle lat/lng) ──
function hasCoords(obj) {
  return obj && typeof obj.lat === 'number' && Number.isFinite(obj.lat) && typeof obj.lng === 'number' && Number.isFinite(obj.lng);
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  const R = 3958.7613;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function initialBearing(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dl = toRad(lng2 - lng1);
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function bearingCardinal(deg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(((deg % 360) / 22.5)) % 16];
}

function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function inkForPlace(place) {
  if (GROUP_INK[place.group]) return GROUP_INK[place.group];
  const inks = ['accent', 'blue', 'hot'];
  return inks[hashId(place.id) % inks.length];
}

function polarToXY(angleDeg, radius) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [190 + Math.cos(rad) * radius, 190 + Math.sin(rad) * radius];
}

function curvedArc(x1, y1, x2, y2, bend = 0.16) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${(mx - dy * bend).toFixed(1)} ${(my + dx * bend).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function formatGroupLabel(slug) {
  return String(slug || 'Other')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

function formatHeadingHTML(title, italicWord) {
  if (!italicWord) return esc(title);
  const idx = title.toLowerCase().lastIndexOf(italicWord.toLowerCase());
  if (idx === -1) return esc(title);
  const before = title.slice(0, idx);
  const match = title.slice(idx, idx + italicWord.length);
  const after = title.slice(idx + italicWord.length);
  return `${esc(before)}<em>${esc(match)}</em>${esc(after)}`;
}

function distanceText(place) {
  if (place.distanceLabel) return place.distanceLabel;
  if (!hasCoords(place)) return '';
  const mi = haversineMiles(state.data.home.lat, state.data.home.lng, place.lat, place.lng);
  return `${mi.toLocaleString()} mi from Seattle`;
}

function isPlaceDone(place) {
  const visits = Array.isArray(place.visits) ? place.visits : [];
  return place.again ? visits.length >= 2 : visits.length >= 1;
}

function latestDoneVisit(place) {
  if (!isPlaceDone(place)) return null;
  return place.visits[place.visits.length - 1];
}

// ── Normalize data so adding a single minimal object works effortlessly ──
function normalizeData() {
  const groupMap = new Map();
  for (const g of state.data.groups || []) {
    groupMap.set(g.id, { ...g, places: [] });
  }

  for (const raw of state.data.places || []) {
    const place = {
      ...raw,
      visits: Array.isArray(raw.visits) ? raw.visits : [],
      note: raw.note || ''
    };
    if (!groupMap.has(place.group)) {
      const label = formatGroupLabel(place.group);
      groupMap.set(place.group, {
        id: place.group,
        label,
        kicker: label.toUpperCase(),
        title: label,
        italic: label.split(' ').pop(),
        layout: 'ledger',
        places: []
      });
    }
    groupMap.get(place.group).places.push(place);
    state.placeById.set(place.id, place);

    if (Array.isArray(place.towns)) {
      for (const t of place.towns) {
        const town = {
          ...t,
          group: place.group,
          visits: Array.isArray(t.visits) ? t.visits : []
        };
        state.placeById.set(town.id, town);
      }
    }
  }

  state.groups = [...groupMap.values()].filter((g) => g.places.length > 0);
}

// ── Filter tabs (built dynamically from data) ──
function renderFilters() {
  const total = (state.data.places || []).length;
  const buttons = [
    `<button type="button" data-filter="all" aria-pressed="true">All ${total}</button>`,
    ...state.groups.map(
      (g) => `<button type="button" data-filter="${esc(g.id)}" aria-pressed="false">${esc(g.label)}</button>`
    )
  ];
  q('#filters').innerHTML = buttons.join('');

  q('#filters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (btn) setFilter(btn.dataset.filter);
  });
}

function setFilter(groupId) {
  state.filter = groupId;
  for (const btn of qa('#filters button')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.filter === groupId));
  }
  for (const band of qa('section[data-group]')) {
    band.hidden = groupId !== 'all' && band.dataset.group !== groupId;
  }
}

// ── Compute Compass Dots algorithmically from lat/lng ──
function buildCompassNodes() {
  const home = state.data.home;
  const minLog = Math.log10(60);
  const maxLog = Math.log10(12500);

  const nodes = [];
  for (const raw of state.data.places || []) {
    const place = state.placeById.get(raw.id);
    if (!place || !hasCoords(place)) continue;

    const miles = haversineMiles(home.lat, home.lng, place.lat, place.lng);
    const trueBearing = initialBearing(home.lat, home.lng, place.lat, place.lng);
    const t = Math.max(0, Math.min(1, (Math.log10(Math.max(miles, 40) + 20) - minLog) / (maxLog - minLog)));
    const trueR = 46 + t * 108;
    const label = place.code || place.compassLabel || (place.shortName || place.name).slice(0, 5).toUpperCase();
    const distStr = place.distanceLabel || `${miles.toLocaleString()} mi from Seattle`;

    nodes.push({
      id: place.id,
      name: place.shortName || place.name,
      label,
      miles,
      trueBearing,
      angle: trueBearing,
      trueR,
      r: trueR,
      ink: inkForPlace(place),
      detail: `${place.shortName || place.name} · ${distStr}`,
      ariaDetail: `${place.shortName || place.name}, ${distStr}, ${Math.round(trueBearing)} degrees ${bearingCardinal(trueBearing)}`
    });
  }

  // Deterministic gentle repulsion so tightly clustered great-circle corridors (e.g., Europe + East Africa over NNE)
  // remain crisp and readable while staying faithful to their true direction and distance ring.
  const angleDiff = (a, b) => {
    let d = ((a - b + 540) % 360) - 180;
    return d;
  };

  for (let iter = 0; iter < 52; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const [ax, ay] = polarToXY(a.angle, a.r);
        const [bx, by] = polarToXY(b.angle, b.r);
        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy);
        const minSep = 18;
        if (dist < minSep) {
          const dAng = angleDiff(b.angle, a.angle);
          const sign = dAng === 0 ? (i < j ? 1 : -1) : Math.sign(dAng);
          const pushDeg = ((minSep - dist) / Math.max(a.r, 52)) * 28;
          a.angle = (a.angle - sign * pushDeg + 360) % 360;
          b.angle = (b.angle + sign * pushDeg + 360) % 360;

          // Keep dots within +-28 deg of their true bearing
          const clampA = Math.max(-28, Math.min(28, angleDiff(a.angle, a.trueBearing)));
          const clampB = Math.max(-28, Math.min(28, angleDiff(b.angle, b.trueBearing)));
          a.angle = (a.trueBearing + clampA + 360) % 360;
          b.angle = (b.trueBearing + clampB + 360) % 360;

          // Subtle radial stagger if still tight
          const dr = b.r - a.r;
          const rSign = dr === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dr);
          const rPush = (minSep - dist) * 0.18;
          a.r = Math.max(40, Math.min(156, a.r - rSign * rPush));
          b.r = Math.max(40, Math.min(156, b.r + rSign * rPush));
        }
      }
    }
  }

  // Compute clean radial label positions with a quick 2D de-overlap pass
  for (const node of nodes) {
    const [x, y] = polarToXY(node.angle, node.r);
    node.x = x;
    node.y = y;
    const rad = ((node.angle - 90) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const out = 11;
    node.lx = x + cos * out;
    node.ly = y + sin * out + 3;
    node.anchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
    if (node.anchor === 'middle') {
      node.ly = y + (sin >= 0 ? 13.5 : -8.5);
    }
  }

  for (let iter = 0; iter < 24; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        if (Math.abs(a.lx - b.lx) < 25 && Math.abs(a.ly - b.ly) < 10.5) {
          const push = (10.5 - Math.abs(a.ly - b.ly)) * 0.55;
          if (a.ly <= b.ly) {
            a.ly -= push;
            b.ly += push;
          } else {
            a.ly += push;
            b.ly -= push;
          }
        }
      }
    }
  }

  // Pick non-overlapping permanent labels greedily; hidden labels appear on hover/focus/active
  const placedBoxes = [];
  for (const node of nodes) {
    const w = node.label.length * 5.6 + 6;
    const h = 11;
    const left = node.anchor === 'start' ? node.lx : node.anchor === 'end' ? node.lx - w : node.lx - w / 2;
    const top = node.ly - h + 2;
    const collides = placedBoxes.some(
      (b) => !(left + w < b.left || left > b.left + b.w || top + h < b.top || top > b.top + b.h)
    );
    node.labelQuiet = collides;
    if (!collides) placedBoxes.push({ left, top, w, h });
  }

  state.compassNodes = nodes;
}

function renderCompass() {
  buildCompassNodes();

  const ticks = [];
  for (let deg = 0; deg < 360; deg += 15) {
    const major = deg % 45 === 0;
    const [x1, y1] = polarToXY(deg, major ? 160 : 163);
    const [x2, y2] = polarToXY(deg, 168);
    ticks.push(`<line class="compass-tick${major ? ' major' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`);
  }

  const arcs = state.compassNodes.map((node, i) => {
    const bend = i % 2 === 0 ? 0.16 : -0.16;
    const d = curvedArc(190, 190, node.x, node.y, bend);
    const delay = (0.04 + i * 0.032).toFixed(3);
    return `<path class="compass-arc arc-${node.ink}" data-arc-id="${esc(node.id)}" id="arc-${esc(node.id)}" d="${d}" style="--arc-len:260;--arc-delay:${delay}s"/>`;
  }).join('');

  const nodesHtml = state.compassNodes.map((node) => `
    <g class="compass-node ink-${node.ink}${node.labelQuiet ? ' label-quiet' : ''}" data-node-id="${esc(node.id)}" tabindex="0" role="button" aria-label="${esc(node.ariaDetail)}">
      <circle class="node-hit" cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="11"/>
      <circle class="node-dot" cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="3.4"/>
      <text class="node-label" x="${node.lx.toFixed(1)}" y="${node.ly.toFixed(1)}" text-anchor="${node.anchor}">${esc(node.label)}</text>
    </g>
  `).join('');

  const planeArc1 = state.compassNodes.find((n) => n.id === 'london') || state.compassNodes[0];
  const planeArc2 = state.compassNodes.find((n) => n.id === 'kenya') || state.compassNodes.find((n) => n.id === 'hawaii') || state.compassNodes[1];

  const planeMotion = reducedMotion.matches || !planeArc1
    ? ''
    : `<g class="cruising-plane" fill="var(--accent)" opacity="0" aria-hidden="true">
        <path d="M5 0 L-3 -3.2 L-1.4 0 L-3 3.2 Z"/>
        <animateMotion dur="6.8s" repeatCount="indefinite" rotate="auto" begin="0.8s">
          <mpath href="#arc-${esc(planeArc1.id)}"/>
        </animateMotion>
        <animate attributeName="opacity" values="0;0.95;0.95;0" keyTimes="0;0.08;0.88;1" dur="6.8s" begin="0.8s" repeatCount="indefinite"/>
      </g>
      ${planeArc2 ? `<g class="cruising-plane" fill="var(--hot)" opacity="0" aria-hidden="true">
        <path d="M4.5 0 L-2.8 -2.8 L-1.2 0 L-2.8 2.8 Z"/>
        <animateMotion dur="8.4s" repeatCount="indefinite" rotate="auto" begin="2.4s">
          <mpath href="#arc-${esc(planeArc2.id)}"/>
        </animateMotion>
        <animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.08;0.88;1" dur="8.4s" begin="2.4s" repeatCount="indefinite"/>
      </g>` : ''}`;

  const [r1x, r1y] = polarToXY(286, 58);
  const [r2x, r2y] = polarToXY(286, 108);
  const [r3x, r3y] = polarToXY(286, 152);

  const svg = `<svg class="compass-svg" viewBox="0 0 380 380" role="img" aria-label="Polar departure compass centered on Seattle showing ${state.compassNodes.length} destinations">
    <circle class="compass-ring" cx="190" cy="190" r="168"/>
    <circle class="compass-ring dashed" cx="190" cy="190" r="152"/>
    <circle class="compass-ring dashed" cx="190" cy="190" r="108"/>
    <circle class="compass-ring dashed" cx="190" cy="190" r="58"/>
    ${ticks.join('')}
    <text class="compass-cardinal" x="190" y="9">N</text>
    <text class="compass-cardinal" x="371" y="190">E</text>
    <text class="compass-cardinal" x="190" y="371">S</text>
    <text class="compass-cardinal" x="9" y="190">W</text>
    <text class="compass-ring-label" x="${r1x.toFixed(1)}" y="${r1y.toFixed(1)}">200 mi</text>
    <text class="compass-ring-label" x="${r2x.toFixed(1)}" y="${r2y.toFixed(1)}">2.5k mi</text>
    <text class="compass-ring-label" x="${r3x.toFixed(1)}" y="${r3y.toFixed(1)}">10k mi</text>

    <g class="compass-arcs">${arcs}</g>

    <g class="compass-needle" id="compass-needle">
      <line x1="190" y1="190" x2="190" y2="56" stroke="var(--hot)" stroke-width="1.35" stroke-dasharray="2 3" opacity="0.72"/>
      <polygon points="190,48 186.5,58 193.5,58" fill="var(--hot)"/>
    </g>

    ${planeMotion}

    <g class="compass-nodes">${nodesHtml}</g>

    <g class="compass-sea-btn" id="sea-hub" tabindex="0" role="button" aria-label="Seattle home base. Click to spin compass">
      <circle class="sea-pulse" cx="190" cy="190" r="10"/>
      <circle cx="190" cy="190" r="12" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/>
      <path d="M184 186l-1-5 4.5 2.5q2.5-.8 5 0L197 181l-1 5q2.5 6.5-6 6.5t-6-6.5Z" fill="var(--ink)"/>
      <circle cx="187.8" cy="186.6" r="0.9" fill="var(--bg)"/>
      <circle cx="192.2" cy="186.6" r="0.9" fill="var(--bg)"/>
      <path d="M189 188.7h2l-1 1.2Z" fill="var(--hot)"/>
    </g>
  </svg>`;

  q('#compass-shell').innerHTML = svg;

  for (const el of qa('.compass-node')) {
    const id = el.dataset.nodeId;
    el.addEventListener('mouseenter', () => focusCompass(id));
    el.addEventListener('focus', () => focusCompass(id));
    el.addEventListener('click', () => {
      focusCompass(id);
      scrollToPlace(id);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        focusCompass(id);
        scrollToPlace(id);
      }
    });
  }

  const seaHub = q('#sea-hub');
  seaHub.addEventListener('click', spinCompass);
  seaHub.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      spinCompass();
    }
  });

  if (state.compassNodes.length > 0) {
    const initial = state.compassNodes.find((n) => n.id === 'vancouver') || state.compassNodes[0];
    focusCompass(initial.id);
  }
}

function focusCompass(id) {
  const node = state.compassNodes.find((n) => n.id === id);
  if (!node) return;
  state.activeCompassId = node.id;
  const needle = q('#compass-needle');
  if (needle) needle.style.transform = `rotate(${node.angle.toFixed(1)}deg)`;

  for (const arc of qa('.compass-arc')) {
    arc.classList.toggle('is-active', arc.dataset.arcId === node.id);
  }
  for (const el of qa('.compass-node')) {
    el.classList.toggle('is-active', el.dataset.nodeId === node.id);
  }

  q('#tele-route').textContent = `${state.data.home.code} → ${node.label}`;
  q('#tele-detail').textContent = node.detail;
}

function scrollToPlace(id) {
  if (state.filter !== 'all') setFilter('all');
  const target = q(`[data-place="${CSS.escape(id)}"]`);
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  target.classList.add('is-spotlight');
  setTimeout(() => target.classList.remove('is-spotlight'), 1800);
}

function spinCompass() {
  const btn = q('#spin-btn');
  btn.classList.add('spinning');
  setTimeout(() => btn.classList.remove('spinning'), 420);

  const allPlaces = state.data.places || [];
  const pool = allPlaces.filter((p) => p.id !== state.activeCompassId);
  const pick = pool[Math.floor(Math.random() * pool.length)] || allPlaces[0];
  if (!pick) return;

  if (state.compassNodes.some((n) => n.id === pick.id)) {
    focusCompass(pick.id);
  } else {
    state.activeCompassId = pick.id;
    q('#tele-route').textContent = `${state.data.home.code} → ${pick.shortName || pick.name}`;
    q('#tele-detail').textContent = pick.note || formatGroupLabel(pick.group);
  }

  const resEl = q('#spin-result');
  resEl.innerHTML = `<button type="button" class="spin-jump" data-jump-id="${esc(pick.id)}">${esc(pick.shortName || pick.name)} ↓</button>`;
  q('.spin-jump', resEl).addEventListener('click', () => scrollToPlace(pick.id));
}

// ── Fallback placeholder stamp (used ONLY when Stamps is absent) ──
function placeholderStampHTML(place) {
  const tintMap = { accent: 'var(--accent)', blue: 'var(--blue)', hot: 'var(--hot)' };
  const ink = inkForPlace(place);
  const tint = tintMap[ink] || 'var(--accent)';
  const tilt = ((hashId(place.id) % 7) - 3) * 0.9;
  const code = place.code || (place.shortName || place.name).slice(0, 3).toUpperCase();
  const label = place.shortName || place.name;
  const round1 = place.again ? `<span class="ph-round1" aria-hidden="true">round 1</span>` : '';

  return `
    <div class="ph-stack" style="--ph-tint:${tint};--ph-tilt:${tilt.toFixed(1)}deg">
      ${round1}
      <div class="ph-stamp">
        <div class="ph-stamp-inner">
          <span class="ph-code">${esc(code)}</span>
          <span class="ph-name">${esc(label)}</span>
        </div>
        <div class="ph-postmark" aria-hidden="true">
          <svg viewBox="0 0 140 100" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="44" cy="50" r="24" stroke-dasharray="3 2"/>
            <circle cx="44" cy="50" r="18" opacity="0.7"/>
            <text x="44" y="53" text-anchor="middle" fill="currentColor" stroke="none" font-family="IBM Plex Mono, monospace" font-size="9" font-weight="600">DONE</text>
            <path d="M72 34c10-6 20 6 30 0s20 6 30 0"/>
            <path d="M72 48c10-6 20 6 30 0s20 6 30 0"/>
            <path d="M72 62c10-6 20 6 30 0s20 6 30 0"/>
          </svg>
        </div>
      </div>
    </div>
  `;
}

function populateStampSlots() {
  const hasKit = Stamps && typeof Stamps.html === 'function';
  for (const slot of qa('.stamp-slot[data-stamp]')) {
    const id = slot.dataset.stamp;
    const place = state.placeById.get(id);
    if (!place) continue;
    if (hasKit) {
      slot.innerHTML = Stamps.html(id, place);
    } else {
      slot.innerHTML = placeholderStampHTML(place);
    }
  }
}

// ── Render Sections (100% driven by PLACES_DATA) ──
function renderLedgerRowHTML(place) {
  const dist = distanceText(place);
  const hasLeft = Boolean(place.code || dist);
  const nocodeClass = hasLeft ? '' : ' ledger-row-nocode';
  const againAttr = place.again ? ' data-again="true"' : '';
  const bahamasSlot = place.id === 'bahamas' ? '<div class="bahamas-slot"></div>' : '';

  return `
    <article class="ledger-row${nocodeClass}" data-place="${esc(place.id)}"${againAttr}>
      <div class="row-code-col"${hasLeft ? '' : ' aria-hidden="true"'}>
        ${place.code ? `<span class="row-airport">${esc(place.code)}</span>` : ''}
        ${dist ? `<span class="row-dist">${esc(dist)}</span>` : ''}
      </div>
      <div class="row-body">
        <div class="row-title-line">
          <h3><span class="place-strike">${esc(place.name)}</span></h3>
          ${place.note ? `<span class="row-quip">${esc(place.note)}</span>` : ''}
          <span class="done-note" data-done-for="${esc(place.id)}" hidden></span>
        </div>
      </div>
      <div class="stamp-slot" data-stamp="${esc(place.id)}"></div>
      ${bahamasSlot}
    </article>
  `;
}

function renderPchSectionHTML(group) {
  const pchPlace = group.places.find((p) => Array.isArray(p.stops) && p.stops.length > 0);
  const extraPlaces = group.places.filter((p) => p !== pchPlace);

  if (!pchPlace) {
    return renderLedgerSectionHTML(group);
  }

  const headingTitle = pchPlace.shortName || group.title || pchPlace.name;
  const extraHtml = extraPlaces.length
    ? `<div class="ledger" style="margin-top:28px">${extraPlaces.map(renderLedgerRowHTML).join('')}</div>`
    : '';

  return `
    <section class="band pch-band" id="sec-${esc(group.id)}" data-group="${esc(group.id)}" data-place="${esc(pchPlace.id)}" aria-labelledby="head-${esc(group.id)}">
      <div class="band-head">
        <div class="band-title-wrap">
          <p class="band-kicker">${esc(group.kicker || 'ROAD TRIP')}</p>
          <div class="title-quip">
            <h2 id="head-${esc(group.id)}"><span class="place-strike">${formatHeadingHTML(headingTitle, group.italic)}</span></h2>
            ${pchPlace.note ? `<span class="row-quip">${esc(pchPlace.note)}</span>` : ''}
            <span class="done-note" data-done-for="${esc(pchPlace.id)}" hidden></span>
          </div>
          ${pchPlace.subtitle ? `<p class="band-sub">${esc(pchPlace.subtitle)}</p>` : ''}
        </div>
        <div class="pch-actions">
          <button type="button" class="drive-btn" id="drive-btn">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>
            <span>Drive route</span>
          </button>
          <div class="stamp-slot" data-stamp="${esc(pchPlace.id)}"></div>
        </div>
      </div>
      <div class="coast-desktop" id="coast-desktop"></div>
      <div class="stop-readout" id="stop-readout" aria-live="polite"></div>
      <div class="coast-mobile" id="coast-mobile"></div>
      ${extraHtml}
    </section>
  `;
}

function renderCloseSectionHTML(group) {
  const leadPlaces = group.places.filter((p) => !Array.isArray(p.towns));
  const townGroups = group.places.filter((p) => Array.isArray(p.towns));

  const leadHtml = leadPlaces.map((p) => {
    const dist = distanceText(p);
    const codeLine = [p.code ? esc(p.code) : '', dist ? `<span>${esc(dist)}</span>` : ''].filter(Boolean).join(' · ');
    const bikeTrack = p.bikeTrack ? `
      <button type="button" class="bike-track" id="bike-track" aria-label="Animate cycling from Seattle to ${esc(p.name)}">
        <span class="end-tag">${esc(state.data.home.code)}</span>
        <span class="bike-rail">
          <span class="bike-rail-line"></span>
          <span class="bike-rider" aria-hidden="true">${BIKE_SVG}</span>
        </span>
        <span class="end-tag">${esc(p.code || p.name)}</span>
        <span class="bike-caption">by bike</span>
      </button>` : '';

    return `
      <article class="pnw-card" data-place="${esc(p.id)}"${p.again ? ' data-again="true"' : ''}>
        <div class="pnw-top">
          <div class="pnw-info">
            ${codeLine ? `<div class="place-code">${codeLine}</div>` : ''}
            <div class="title-inline">
              <h3><span class="place-strike">${esc(p.name)}</span></h3>
              ${p.note ? `<span class="row-quip">${esc(p.note)}</span>` : ''}
              <span class="done-note" data-done-for="${esc(p.id)}" hidden></span>
            </div>
            ${p.bucketTieIn ? `<p class="pnw-tiein">${esc(p.bucketTieIn)}</p>` : ''}
          </div>
          <div class="stamp-slot" data-stamp="${esc(p.id)}"></div>
        </div>
        ${bikeTrack}
      </article>
    `;
  }).join('');

  const townsBlocksHtml = townGroups.map((tg) => {
    const signsHtml = tg.towns.map((t, i) => {
      const dist = distanceText(t);
      const emblem = TOWN_EMBLEMS[t.id] || TOWN_EMBLEMS.default;
      return `
        <article class="sign" data-place="${esc(t.id)}" style="--d:${i * 110}ms">
          <div class="sign-emblem" aria-hidden="true">${emblem}</div>
          <h4><span class="place-strike">${esc(t.name)}</span></h4>
          ${t.theme ? `<p class="sign-theme">${esc(t.theme)}</p>` : ''}
          ${dist ? `<span class="sign-dist">${esc(dist)}</span>` : ''}
          <span class="done-note" data-done-for="${esc(t.id)}" hidden></span>
          <div class="stamp-slot" data-stamp="${esc(t.id)}"></div>
        </article>
      `;
    }).join('');

    return `
      <div class="towns-block" id="towns-block" data-place="${esc(tg.id)}">
        <div class="towns-head">
          <div class="title-inline">
            <h3><span class="place-strike">${esc(tg.name)}</span></h3>
            ${tg.note ? `<span class="row-quip">${esc(tg.note)}</span>` : ''}
            <span class="done-note" data-done-for="${esc(tg.id)}" hidden></span>
          </div>
          <div class="stamp-slot" data-stamp="${esc(tg.id)}"></div>
        </div>
        <div class="signs-rail" aria-hidden="true"></div>
        <div class="towns-grid">${signsHtml}</div>
      </div>
    `;
  }).join('');

  return `
    <section class="band" id="sec-${esc(group.id)}" data-group="${esc(group.id)}" aria-labelledby="head-${esc(group.id)}">
      <div class="band-head">
        <div class="band-title-wrap">
          <p class="band-kicker">${group.places.length} place${group.places.length === 1 ? '' : 's'}</p>
          <h2 id="head-${esc(group.id)}">${formatHeadingHTML(group.title || group.label, group.italic)}</h2>
        </div>
      </div>
      ${leadPlaces.length ? `<div class="pnw-lead">${leadHtml}</div>` : ''}
      ${townsBlocksHtml}
    </section>
  `;
}

function renderLedgerSectionHTML(group) {
  const countSuffix = group.places.length > 1 ? ` · ${group.places.length}` : '';
  return `
    <section class="band" id="sec-${esc(group.id)}" data-group="${esc(group.id)}" aria-labelledby="head-${esc(group.id)}">
      <div class="band-head">
        <div class="band-title-wrap">
          <p class="band-kicker">${group.places.length} place${group.places.length === 1 ? '' : 's'}</p>
          <h2 id="head-${esc(group.id)}">${formatHeadingHTML(group.title || group.label, group.italic)}</h2>
        </div>
      </div>
      <div class="ledger">${group.places.map(renderLedgerRowHTML).join('')}</div>
    </section>
  `;
}

function renderAllSections() {
  const html = state.groups.map((g) => {
    if (g.layout === 'pch') return renderPchSectionHTML(g);
    if (g.layout === 'close') return renderCloseSectionHTML(g);
    return renderLedgerSectionHTML(g);
  }).join('');
  q('#places-sections').innerHTML = html;

  // Wire up PCH road trip widget if present
  const pchPlace = (state.data.places || []).find((p) => Array.isArray(p.stops) && p.stops.length > 0);
  if (pchPlace) initPchWidget(pchPlace);

  // Wire up Vancouver bike track click toggle
  const bikeBtn = q('#bike-track');
  if (bikeBtn) {
    bikeBtn.addEventListener('click', () => bikeBtn.classList.toggle('is-riding'));
  }
}

// ── PCH Road Trip Widget (curve + car + stop name readout + Drive route) ──
function pchYForIndex(i, total) {
  if (total === PCH_Y_BASE.length) return PCH_Y_BASE[i];
  return 36 + Math.sin((i / Math.max(1, total - 1)) * Math.PI * 3) * 10;
}

function initPchWidget(pchPlace) {
  const stops = pchPlace.stops;
  state.pchStops = stops;
  const count = stops.length;
  const width = count * 100;
  const h = 150;

  const buildPath = (yOffset = 0, startLead = 0) =>
    stops.map((_, i) => {
      const x = i * 100 + 50;
      const y = (pchYForIndex(i, count) / 100) * h + yOffset;
      if (i === 0) return `M${x - startLead} ${y}`;
      const prevY = (pchYForIndex(i - 1, count) / 100) * h + yOffset;
      const cx = i * 100;
      return `C${cx} ${prevY} ${cx} ${y} ${x} ${y}`;
    }).join(' ');

  const roadPath = buildPath(0, 0);
  const wave1 = buildPath(22, 20);
  const wave2 = buildPath(35, 10);

  const stopButtons = stops.map((name, i) => {
    const short = name === 'San Luis Obispo' ? 'SLO' : name;
    return `
      <button type="button" class="coast-stop" data-pch-idx="${i}" style="--y:${pchYForIndex(i, count)}%" aria-pressed="${i === 0 ? 'true' : 'false'}">
        <span class="stop-label">${esc(short)}</span>
      </button>
    `;
  }).join('');

  q('#coast-desktop').innerHTML = `
    <div class="coast-stage" id="coast-stage">
      <svg class="coast-svg" viewBox="0 0 ${width} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <path class="coast-wave" d="${wave1}" vector-effect="non-scaling-stroke"/>
        <path class="coast-wave" d="${wave2}" vector-effect="non-scaling-stroke"/>
        <path class="coast-road-bg" d="${roadPath}" vector-effect="non-scaling-stroke"/>
        <path class="coast-road-draw" id="pch-road-path" d="${roadPath}" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="car-marker" id="car-marker" aria-hidden="true">${CAR_SVG}</div>
      <div class="coast-stops" style="--stop-count:${count}" role="group" aria-label="Pacific Coast Highway stops">${stopButtons}</div>
    </div>
  `;

  const roadPathEl = q('#pch-road-path');
  if (roadPathEl && typeof roadPathEl.getTotalLength === 'function') {
    roadPathEl.style.setProperty('--road-len', String(Math.ceil(roadPathEl.getTotalLength())));
  }

  const mobileStops = stops.map((name, i) => `
    <button type="button" class="mobile-stop" data-pch-idx="${i}" aria-pressed="${i === 0 ? 'true' : 'false'}">
      <span class="m-stop-name">${esc(name)}</span>
      <span class="m-stop-num">${String(i + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}</span>
    </button>
  `).join('');

  q('#coast-mobile').innerHTML = `
    <div class="mobile-spine" aria-hidden="true">
      <svg viewBox="0 0 14 400" preserveAspectRatio="none">
        <path d="M7 0 C9 50 5 100 7 150 C9 200 5 250 7 300 C9 350 6 375 7 400" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
    ${mobileStops}
  `;

  const sec = q('.pch-band');
  sec.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pch-idx]');
    if (!btn) return;
    stopDriving();
    selectPchStop(Number(btn.dataset.pchIdx));
  });

  sec.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stopDriving();
      selectPchStop(state.activePchStop + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stopDriving();
      selectPchStop(state.activePchStop - 1);
    }
  });

  q('#drive-btn').addEventListener('click', () => {
    if (state.driveTimer) stopDriving();
    else startDriving();
  });

  selectPchStop(0);
}

function selectPchStop(index) {
  const stops = state.pchStops;
  if (!stops.length) return;
  const idx = ((index % stops.length) + stops.length) % stops.length;
  state.activePchStop = idx;

  for (const btn of qa('[data-pch-idx]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.pchIdx) === idx));
  }

  const car = q('#car-marker');
  if (car) {
    car.style.left = `${((idx + 0.5) / stops.length) * 100}%`;
    car.style.top = `${pchYForIndex(idx, stops.length)}%`;
  }

  const stopNum = String(idx + 1).padStart(2, '0');
  const totalNum = String(stops.length).padStart(2, '0');
  q('#stop-readout').innerHTML = `
    <div class="stop-info">
      <span class="stop-meta">STOP ${stopNum} / ${totalNum}</span>
      <h3>${esc(stops[idx])}</h3>
    </div>
    <div class="stop-pager">
      <button type="button" id="pch-prev" aria-label="Previous stop">←</button>
      <button type="button" id="pch-next" aria-label="Next stop">→</button>
    </div>
  `;

  q('#pch-prev').addEventListener('click', () => { stopDriving(); selectPchStop(state.activePchStop - 1); });
  q('#pch-next').addEventListener('click', () => { stopDriving(); selectPchStop(state.activePchStop + 1); });
}

function startDriving() {
  const btn = q('#drive-btn');
  btn.classList.add('is-driving');
  btn.querySelector('span').textContent = 'Driving...';
  const next = state.activePchStop >= state.pchStops.length - 1 ? 0 : state.activePchStop + 1;
  selectPchStop(next);
  state.driveTimer = setInterval(() => {
    if (state.activePchStop >= state.pchStops.length - 1) {
      stopDriving();
      return;
    }
    selectPchStop(state.activePchStop + 1);
  }, 620);
}

function stopDriving() {
  if (state.driveTimer) {
    clearInterval(state.driveTimer);
    state.driveTimer = null;
  }
  const btn = q('#drive-btn');
  if (btn) {
    btn.classList.remove('is-driving');
    btn.querySelector('span').textContent = 'Drive route';
  }
}

// ── Visited state & Mockup-only "Preview stamped" control ──
function applyPlaceVisitedUI(id, visited, noteText = '') {
  const root = q(`[data-place="${CSS.escape(id)}"]`);
  if (root) root.classList.toggle('is-visited', visited);

  const doneEl = q(`[data-done-for="${CSS.escape(id)}"]`);
  if (doneEl) {
    if (visited && noteText) {
      doneEl.textContent = noteText;
      doneEl.hidden = false;
    } else {
      doneEl.textContent = '';
      doneEl.hidden = true;
    }
  }

  const compassNode = q(`.compass-node[data-node-id="${CSS.escape(id)}"]`);
  if (compassNode) compassNode.classList.toggle('is-visited', visited);
}

function syncVisitedFromData() {
  for (const [id, place] of state.placeById.entries()) {
    const visit = latestDoneVisit(place);
    applyPlaceVisitedUI(id, Boolean(visit), visit?.note || '');
  }
  updateStats();
}

function updateStats() {
  const allPlaces = state.data.places || [];
  const total = allPlaces.length;
  const roundTwos = allPlaces.filter((p) => p.again && !isPlaceDone(p)).length;
  const realDone = allPlaces.filter((p) => isPlaceDone(p)).length;

  const parts = [`<span>${total} places</span>`];
  if (roundTwos > 0) {
    parts.push(`<span>${roundTwos} round ${roundTwos === 1 ? 'two' : 'twos'}</span>`);
  }
  parts.push(`<span${realDone > 0 ? ' class="stat-live"' : ''}>${realDone} visited${realDone === 0 ? ' yet' : ''}</span>`);
  q('#stats').innerHTML = parts.join('');
}

// ── Scroll observers (PCH draw-on, Vancouver bike ride, swinging theme signs, visited postmark thunk) ──
function initObservers() {
  const coast = q('#coast-desktop');
  const bike = q('#bike-track');
  const towns = q('#towns-block');

  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    if (coast) coast.classList.add('in-view');
    if (towns) towns.classList.add('in-view');
    for (const [id, place] of state.placeById.entries()) {
      const visit = latestDoneVisit(place);
      if (visit && Stamps && typeof Stamps.postmark === 'function') {
        const slot = q(`.stamp-slot[data-stamp="${CSS.escape(id)}"]`);
        if (slot) Stamps.postmark(slot, visit);
      }
    }
    return;
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.classList.add('in-view');
      if (el === bike) {
        bike.classList.add('is-riding');
        setTimeout(() => bike.classList.remove('is-riding'), 2100);
      }
      io.unobserve(el);
    }
  }, { threshold: 0.2 });

  if (coast) io.observe(coast);
  if (bike) io.observe(bike);
  if (towns) io.observe(towns);

  // Postmark scroll-in thunk for any place with 1+ completed visits in places.json
  const visitObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const slot = entry.target;
      const id = slot.dataset.stamp;
      const place = state.placeById.get(id);
      const visit = place && latestDoneVisit(place);
      if (visit && Stamps && typeof Stamps.postmark === 'function') {
        Stamps.postmark(slot, visit);
      }
      visitObserver.unobserve(slot);
    }
  }, { threshold: 0.35 });

  for (const slot of qa('.stamp-slot[data-stamp]')) {
    const place = state.placeById.get(slot.dataset.stamp);
    if (place && latestDoneVisit(place)) visitObserver.observe(slot);
  }
}

function bindRowHoverSync() {
  const nodeIds = new Set(state.compassNodes.map((n) => n.id));
  q('main').addEventListener('pointerenter', (e) => {
    const card = e.target.closest('[data-place]');
    if (!card) return;
    const id = card.dataset.place;
    if (nodeIds.has(id)) focusCompass(id);
  }, true);
}

function initTools() {
  q('#spin-btn').addEventListener('click', spinCompass);

  const copyBtn = q('#copy-email');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard?.writeText('hi@mubbie.dev');
    } catch (_) {}
    q('#copy-quip').textContent = 'copied';
    setTimeout(() => { q('#copy-quip').textContent = ''; }, 2400);
  });
}

function boot() {
  normalizeData();
  renderFilters();
  renderCompass();
  renderAllSections();
  populateStampSlots();
  syncVisitedFromData();
  initTools();
  bindRowHoverSync();
  initObservers();
}

initHeader();
const main = q('main');
fetchJSON('/data/places.json')
  .then((data) => {
    state.data = data;
    boot();
    q('#places-status').remove();
  })
  .catch((err) => {
    console.error(err);
    q('#places-status').textContent = 'Could not load the places right now. Try again in a bit.';
    q('.places-bar').hidden = true;
    q('.mast .compass-stage').hidden = true;
  })
  .finally(() => main.removeAttribute('aria-busy'));
