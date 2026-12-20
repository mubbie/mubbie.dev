// Places to go: a compass from Seattle, the coast road trip, and a stamp for every place.
// Everything renders from /data/places.json. To add a place, add one object there:
//   {"id": "tokyo", "name": "Tokyo", "group": "long-haul", "code": "HND", "lat": 35.68, "lng": 139.69, "visits": []}
// To check one off, add a visit: "visits": [{"when": "2027-06", "note": "worth it"}]. Round-two places
// ("again": true) already hold their first trip, so they count as done at the second visit.
// Somewhere you've been that was never on the list goes in the "been" group:
//   {"id": "austin", "name": "Austin", "group": "been", "lat": 30.27, "lng": -97.74, "visits": [{"when": "2024-03"}]}
// Been there shows every place with a visit, postmarked with its month (or VISITED without one).
// "bikeMiles": 184 on a place draws the bike ride there under its card (js/ride.js).
import { fetchJSON } from './dom.js';
import { initHeader } from './page-header.js';
import { scrollLinks } from './util.js';
import './stamps.js';
import './records.js';
import { mountRide } from './ride.js';

const Stamps = window.Stamps;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const q = (sel, root = document) => root.querySelector(sel);
const qa = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CAR_SVG = `<svg viewBox="0 0 36 20" aria-hidden="true">
  <rect x="7" y="0.4" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="7" y="16.2" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="23.6" y="0.4" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="23.6" y="16.2" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="1.2" y="2.4" width="33.6" height="15.2" rx="5.6" fill="currentColor" stroke="var(--bg)" stroke-width="1.2" paint-order="stroke"/>
  <path d="M28.6 5.4q1.6 4.6 0 9.2" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".9"/>
  <path d="M20.6 4.4h3.2c1.9 1.3 2.8 3.4 2.8 5.6s-.9 4.3-2.8 5.6h-3.2c.7-1.8 1.1-3.7 1.1-5.6s-.4-3.8-1.1-5.6Z" fill="#1f2a36"/>
  <rect x="11.6" y="5" width="8.6" height="10" rx="2" fill="#fff" fill-opacity=".2"/>
  <path d="M8.4 5.2h2.6c-.5 1.5-.8 3.1-.8 4.8s.3 3.3.8 4.8H8.4c-.6-1.5-.9-3.1-.9-4.8s.3-3.3.9-4.8Z" fill="#1f2a36" fill-opacity=".85"/>
  <rect x="32.7" y="4" width="1.7" height="3.2" rx=".85" fill="#ffe08a"/>
  <rect x="32.7" y="12.8" width="1.7" height="3.2" rx=".85" fill="#ffe08a"/>
  <rect x="1.5" y="4.4" width="1.2" height="2.8" rx=".6" fill="#7a1b0c"/>
  <rect x="1.5" y="12.8" width="1.2" height="2.8" rx=".6" fill="#7a1b0c"/>
</svg>`;

const state = {
  data: null,
  groups: [],
  placeById: new Map(),
  compassNodes: [],
  activeCompassId: null,
  roads: []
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

function distanceText(place) {
  if (place.distanceLabel) return place.distanceLabel;
  if (!hasCoords(place)) return '';
  const mi = haversineMiles(state.data.home.lat, state.data.home.lng, place.lat, place.lng);
  return `${mi.toLocaleString()} mi`;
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
        title: label,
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

// Every group in one row of links under the intro, like the shelves on /favorites. The row sticks
// to the top as you scroll and marks the group you're in. On phones it slides sideways, so it
// keeps that link on screen.
function renderNav() {
  const groups = state.groups;
  const jump = q('#jump');
  jump.innerHTML = groups
    .map((g) => `<a href="#sec-${esc(g.id)}">${esc(g.short || g.label.toLowerCase())}</a>`)
    .join('');
  scrollLinks(jump);

  // Mark the group you're in, the last one whose top has passed under the links
  let current = null;
  let queued = false;
  const mark = () => {
    queued = false;
    const bands = qa('#places-sections > section[data-group]');
    if (!bands.length) return;
    const line = Math.min(140, innerHeight / 3);
    let id = bands[0].dataset.group;
    for (const el of bands) if (el.getBoundingClientRect().top <= line) id = el.dataset.group;
    if (id === current) return;
    current = id;
    for (const a of qa('a', jump)) {
      if (a.hash === `#sec-${id}`) {
        a.setAttribute('aria-current', 'true');
        // Slide the row, never the page, so the link stays in view
        if (jump.scrollWidth > jump.clientWidth) {
          const pad = parseFloat(getComputedStyle(jump).paddingLeft) || 0;
          jump.scrollTo({ left: a.offsetLeft - pad, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
        }
      } else a.removeAttribute('aria-current');
    }
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  mark();
}

// ── Compute Compass Dots algorithmically from lat/lng ──
// How far out a place sits on the compass. Distance grows on a log scale, so Vancouver and
// Nairobi both fit. The rings use the same scale, so 1,000 mi on a ring means 1,000 mi.
function distanceRadius(miles) {
  const minLog = Math.log10(60);
  const maxLog = Math.log10(12500);
  const t = Math.max(0, Math.min(1, (Math.log10(Math.max(miles, 40) + 20) - minLog) / (maxLog - minLog)));
  return 46 + t * 108;
}
const RINGS = [[200, '200 mi'], [1000, '1,000 mi'], [5000, '5,000 mi']];

function buildCompassNodes() {
  const home = state.data.home;

  const nodes = [];
  for (const raw of state.data.places || []) {
    const place = state.placeById.get(raw.id);
    if (!place || !hasCoords(place) || place.group === 'been') continue;

    const miles = haversineMiles(home.lat, home.lng, place.lat, place.lng);
    const trueBearing = initialBearing(home.lat, home.lng, place.lat, place.lng);
    const trueR = distanceRadius(miles);
    const label = place.code || place.compassLabel || (place.shortName || place.name).slice(0, 5).toUpperCase();
    const distStr = place.distanceLabel || `${miles.toLocaleString()} mi`;

    nodes.push({
      id: place.id,
      name: place.shortName || place.name,
      label,
      miles,
      trueBearing,
      angle: trueBearing,
      trueR,
      r: trueR,
      code: place.code || '',
      detail: `${place.shortName || place.name} · ${distStr}`,
      ariaDetail: `${place.shortName || place.name}, ${miles.toLocaleString()} miles ${bearingCardinal(trueBearing)} of Seattle`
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
        const minSep = 22; // every dot's 11-unit tap circle stays clear of its neighbors'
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

  // Clockwise from north, so arrow keys walk around the dial
  nodes.sort((a, b) => a.angle - b.angle);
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
    const delay = (0.04 + i * 0.012).toFixed(3);
    return `<path class="compass-arc" data-arc-id="${esc(node.id)}" id="arc-${esc(node.id)}" d="${d}" style="--arc-len:260;--arc-delay:${delay}s"/>`;
  }).join('');

  // One Tab stop for the whole dial. Arrow keys move between places
  const nodesHtml = state.compassNodes.map((node) => `
    <g class="compass-node" data-node-id="${esc(node.id)}" tabindex="-1" role="button" aria-label="${esc(node.ariaDetail)}">
      <circle class="node-hit" cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="11"/>
      <circle class="node-dot" cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="3.4"/>
    </g>
  `).join('');

  const planeMotion = `<g id="compass-plane" class="compass-plane" style="opacity:0" aria-hidden="true"><path d="M6 0 L-4 -4.2 L-1.8 0 L-4 4.2 Z"/></g>`;

  // The ring labels go down the one spoke with no dots on it, south-southwest
  const rings = RINGS.map(([miles, text]) => {
    const r = distanceRadius(miles);
    const [x, y] = polarToXY(207, r);
    return `<circle class="compass-ring dashed" cx="190" cy="190" r="${r.toFixed(1)}"/>`
      + `<text class="compass-ring-label" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${text}</text>`;
  }).join('');

  const svg = `<svg class="compass-svg" viewBox="0 0 380 380" role="group" aria-label="Places to go by direction from Seattle">
    <g aria-hidden="true">
    <circle class="compass-ring" cx="190" cy="190" r="168"/>
    ${rings}
    ${ticks.join('')}
    <text class="compass-cardinal" x="190" y="9">N</text>
    <text class="compass-cardinal" x="371" y="190">E</text>
    <text class="compass-cardinal" x="190" y="371">S</text>
    <text class="compass-cardinal" x="9" y="190">W</text>

    <g class="compass-arcs">${arcs}</g>

    <g class="compass-needle" id="compass-needle">
      <line x1="190" y1="190" x2="190" y2="56" stroke="var(--hot)" stroke-width="1.35" stroke-dasharray="2 3" opacity="0.72"/>
      <polygon points="190,48 186.5,58 193.5,58" fill="var(--hot)"/>
    </g>

    ${planeMotion}
    </g>

    <g class="compass-nodes">${nodesHtml}</g>

    <text class="node-label" id="compass-active-label" aria-hidden="true"></text>

    <g class="compass-sea-btn" id="sea-hub" aria-hidden="true">
      <circle cx="190" cy="190" r="20" fill="transparent"/>
      <circle cx="190" cy="190" r="12" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/>
      <path d="M184 186l-1-5 4.5 2.5q2.5-.8 5 0L197 181l-1 5q2.5 6.5-6 6.5t-6-6.5Z" fill="var(--ink)"/>
      <circle cx="187.8" cy="186.6" r="0.9" fill="var(--bg)"/>
      <circle cx="192.2" cy="186.6" r="0.9" fill="var(--bg)"/>
      <path d="M189 188.7h2l-1 1.2Z" fill="var(--hot)"/>
    </g>
  </svg>`;

  q('#compass-shell').innerHTML = svg;

  // A mouse points at a place by hovering and goes there with a click. A finger has no hover,
  // so its first tap picks the place and the second tap, or the chip, goes there.
  const nodeEls = qa('.compass-node');
  let touchPick = false;
  let pickedBefore = null; // what was picked when the finger came down, before focus moved
  const tap = (id) => {
    if (touchPick && id !== pickedBefore) {
      pickedBefore = id;
      focusCompass(id, { fly: true, picked: true });
      return;
    }
    focusCompass(id, { fly: true, picked: true });
    scrollToPlace(id);
  };
  nodeEls.forEach((el, i) => {
    const id = el.dataset.nodeId;
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') focusCompass(id, { picked: true }); });
    el.addEventListener('focus', () => focusCompass(id, { picked: true }));
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      tap(id);
    });
    el.addEventListener('keydown', (e) => {
      const n = nodeEls.length;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let to = null;
      if (step) to = (i + step + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to !== null) {
        e.preventDefault();
        nodeEls[to].focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        focusCompass(id);
        scrollToPlace(id);
      }
    });
  });

  // The Seattle hub is a mouse shortcut for the Pick button, which keyboards and screen readers already have
  q('#sea-hub').addEventListener('click', (e) => {
    e.stopPropagation();
    spinCompass();
  });

  // A tap that lands near a dot but misses it still counts, for the dot closest to it
  const svgEl = q('.compass-svg');
  svgEl.addEventListener('pointerdown', (e) => {
    touchPick = e.pointerType !== 'mouse';
    pickedBefore = state.activeCompassId;
  });
  svgEl.addEventListener('click', (e) => {
    const m = svgEl.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let best = null;
    let bestD = 20;
    for (const node of state.compassNodes) {
      const d = Math.hypot(node.x - pt.x, node.y - pt.y);
      if (d < bestD) { best = node; bestD = d; }
    }
    if (best) tap(best.id);
  });

  if (state.compassNodes.length > 0) {
    const initial = state.compassNodes.find((n) => n.id === 'vancouver') || state.compassNodes[0];
    focusCompass(initial.id);
  }
}

function focusCompass(id, { fly = false, spin = false, picked = false } = {}) {
  const node = state.compassNodes.find((n) => n.id === id);
  if (!node) return;
  // Once you've picked something, the chip is outlined to say it goes there
  if (picked || spin) q('#telemetry').classList.add('is-picked');
  if (node.id === state.activeCompassId && !spin) return;
  if (fly && node.id !== state.activeCompassId) flyTo(node);
  const prev = state.activeCompassId;
  state.activeCompassId = node.id;

  // The needle turns the short way round, and a full extra turn when it picks for you
  const needle = q('#compass-needle');
  if (needle) {
    const from = state.needleDeg ?? node.angle;
    let delta = ((node.angle - from + 540) % 360) - 180;
    if (spin) delta += 360;
    state.needleDeg = from + delta;
    needle.style.transform = `rotate(${state.needleDeg.toFixed(1)}deg)`;
  }

  if (prev) {
    q(`#arc-${CSS.escape(prev)}`)?.classList.remove('is-active');
    q(`.compass-node[data-node-id="${CSS.escape(prev)}"]`)?.classList.remove('is-active');
  }
  q(`#arc-${CSS.escape(node.id)}`)?.classList.add('is-active');
  const el = q(`.compass-node[data-node-id="${CSS.escape(node.id)}"]`);
  if (el) {
    el.classList.add('is-active');
    // Tab comes back to the place last picked
    if (prev) q(`.compass-node[data-node-id="${CSS.escape(prev)}"]`)?.setAttribute('tabindex', '-1');
    el.setAttribute('tabindex', '0');
  }

  // The code goes on top of every dot, so a neighbor never covers it
  const label = q('#compass-active-label');
  if (label) {
    label.textContent = node.label;
    label.setAttribute('x', node.lx.toFixed(1));
    label.setAttribute('y', node.ly.toFixed(1));
    label.setAttribute('text-anchor', node.anchor);
    label.classList.toggle('is-visited', !!el?.classList.contains('is-visited'));
  }

  q('#tele-route').textContent = node.code;
  q('#tele-route').hidden = !node.code;
  q('#tele-detail').textContent = `${node.detail} ↑`;
  q('#telemetry').setAttribute('aria-label', `Go to ${node.name}`);
}

// A plane flies out along the arc once, so a pick feels like a departure
function flyTo(node) {
  if (reducedMotion.matches) return;
  const plane = q('#compass-plane');
  const arc = q(`#arc-${CSS.escape(node.id)}`);
  if (!plane || !arc) return;
  const len = arc.getTotalLength();
  const start = performance.now();
  const run = (state.flight = (state.flight || 0) + 1);
  const tick = (now) => {
    if (state.flight !== run) return;
    const t = Math.min(1, (now - start) / 1100);
    const e = 1 - (1 - t) ** 3;
    const p = arc.getPointAtLength(len * e);
    const ahead = arc.getPointAtLength(Math.min(len, len * e + 1));
    const angle = Math.atan2(ahead.y - p.y, ahead.x - p.x) * 180 / Math.PI;
    plane.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    plane.style.opacity = t < 0.85 ? '1' : String((1 - t) / 0.15);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function scrollToPlace(id) {
  const target = q(`[data-place="${CSS.escape(id)}"]`);
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  // Keyboard and screen reader users land on the place too, not back at the compass
  const heading = target.querySelector('h2, h3');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  target.classList.add('is-spotlight');
  setTimeout(() => target.classList.remove('is-spotlight'), 1800);
}

function spinCompass() {
  const btn = q('#spin-btn');
  btn.classList.add('spinning');
  setTimeout(() => btn.classList.remove('spinning'), 420);
  const pool = state.compassNodes.filter((n) => n.id !== state.activeCompassId);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (!pick) return;
  focusCompass(pick.id, { fly: true, spin: true });
  q('#compass-status').textContent = `Picked ${pick.ariaDetail}`;
}

function populateStampSlots() {
  for (const slot of qa('.stamp-slot[data-stamp]')) {
    const id = slot.dataset.stamp;
    const place = state.placeById.get(id);
    if (!place) continue;
    slot.innerHTML = 'been' in slot.dataset ? Stamps.html(id, { ...place, again: false, visits: [] }) : Stamps.html(id, place);
  }
}

// ── Sections, all rendered from places.json ──
function renderLedgerRowHTML(place) {
  const dist = distanceText(place);
  const hasLeft = Boolean(place.code || dist);
  const nocodeClass = hasLeft ? '' : ' ledger-row-nocode';
  const againAttr = place.again ? ' data-again="true"' : '';
  const song = place.song;
  const recordSlot = song
    ? `<div class="record-slot" data-record="${esc(place.id)}" data-title="${esc(song.title)}" data-artist="${esc(song.artist)}" data-track="${esc(song.url.split('/').pop())}" data-note="${esc(place.note || '')}" data-code="${esc(place.code || '')}"></div>`
    : '';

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
      ${recordSlot}
    </article>
  `;
}

// Each road trip gets a road of its own, with its stops and a stamp. The car is the button.
function renderRoadTripHTML(place) {
  const id = esc(place.id);
  return `
    <div class="road-trip" data-place="${id}" data-road="${id}">
      <div class="band-head">
        <div class="band-title-wrap">
          <div class="title-quip">
            <h2 id="head-${id}"><span class="place-strike">${esc(place.shortName || place.name)}</span></h2>
            ${place.note ? `<span class="row-quip">${esc(place.note)}</span>` : ''}
            <span class="done-note" data-done-for="${id}" hidden></span>
          </div>
          ${place.subtitle ? `<p class="band-sub">${esc(place.subtitle)}</p>` : ''}
        </div>
        <div class="pch-actions">
          <div class="stamp-slot" data-stamp="${id}"></div>
        </div>
      </div>
      <div class="road"></div>
    </div>
  `;
}

const isRoadTrip = (p) => Array.isArray(p.stops) && p.stops.length > 1;

function renderPchSectionHTML(group) {
  const trips = group.places.filter(isRoadTrip);
  if (!trips.length) return renderLedgerSectionHTML(group);
  const others = group.places.filter((p) => !isRoadTrip(p));
  const extraHtml = others.length ? `<div class="ledger" style="margin-top:28px">${others.map(renderLedgerRowHTML).join('')}</div>` : '';
  return `
    <section class="band pch-band" id="sec-${esc(group.id)}" data-group="${esc(group.id)}" aria-label="${esc(group.title)}">
      ${trips.map(renderRoadTripHTML).join('')}
      ${extraHtml}
    </section>
  `;
}

function renderCloseSectionHTML(group) {
  const leadPlaces = group.places.filter((p) => !Array.isArray(p.towns));
  const townGroups = group.places.filter((p) => Array.isArray(p.towns));

  const leadHtml = leadPlaces.map((p) => {
    // A place you'd ride to shows the ride's miles, not the straight line
    const dist = p.bikeMiles ? `${p.bikeMiles} mi by bike` : distanceText(p);
    const codeLine = [p.code ? esc(p.code) : '', dist ? `<span>${esc(dist)}</span>` : ''].filter(Boolean).join(' · ');
    const ride = p.bikeMiles ? '<div class="ride-host" id="ride"></div>' : '';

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
          </div>
          <div class="stamp-slot" data-stamp="${esc(p.id)}"></div>
        </div>
        ${ride}
      </article>
    `;
  }).join('');

  const townsBlocksHtml = townGroups.map((tg) => {
    const signsHtml = tg.towns.map((t, i) => {
      const dist = distanceText(t);
      return `
        <article class="sign" data-place="${esc(t.id)}" style="--d:${i * 110}ms">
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
        <div class="towns-grid">${signsHtml}</div>
      </div>
    `;
  }).join('');

  return `
    <section class="band" id="sec-${esc(group.id)}" data-group="${esc(group.id)}" aria-labelledby="head-${esc(group.id)}">
      <div class="band-head">
        <div class="band-title-wrap">
          <h2 id="head-${esc(group.id)}">${esc(group.title || group.label)}</h2>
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
          <h2 id="head-${esc(group.id)}">${esc(group.title || group.label)}</h2>
        </div>
      </div>
      <div class="ledger">${group.places.map(renderLedgerRowHTML).join('')}</div>
    </section>
  `;
}

// Every place with a trip behind it, round-one trips included, as a sheet of postmarked stamps
function beenPlaces() {
  return (state.data.places || []).filter((p) => Array.isArray(p.visits) && p.visits.length > 0);
}

function renderBeenSectionHTML(group) {
  const items = beenPlaces().map((p) => `
    <li class="been-item">
      <div class="stamp-slot" data-stamp="${esc(p.id)}" data-been></div>
      <span class="been-name">${esc(p.name)}</span>
    </li>`).join('');
  return `
    <section class="band" id="sec-${esc(group.id)}" data-group="${esc(group.id)}" aria-labelledby="head-${esc(group.id)}">
      <div class="band-head">
        <div class="band-title-wrap">
          <h2 id="head-${esc(group.id)}">${esc(group.title || group.label)}</h2>
        </div>
      </div>
      <ul class="been-grid">${items}</ul>
    </section>
  `;
}

function renderAllSections() {
  const html = state.groups.map((g) => {
    if (g.layout === 'been') return renderBeenSectionHTML(g);
    if (g.layout === 'pch') return renderPchSectionHTML(g);
    if (g.layout === 'close') return renderCloseSectionHTML(g);
    return renderLedgerSectionHTML(g);
  }).join('');
  q('#places-sections').innerHTML = html;

  // Wire up every road trip
  state.roads = (state.data.places || []).filter(isRoadTrip).map(initRoad).filter(Boolean);

  // Vancouver's card draws the ride there (js/ride.js)
  const ride = q('#ride');
  if (ride) mountRide(ride);
}

// ── The road trip: one road through every stop, and a car that drives it ──
// The same road runs across the page on wide screens and down the list on phones.
// JS measures where each stop's dot sits, draws a smooth road through them, and moves the car along it.
const STOP_WIGGLE = [34, 52, 30, 46, 56, 34, 50, 38, 30];
const SVG_NS = 'http://www.w3.org/2000/svg';

function roadPathThrough(pts) {
  if (!pts.length) return '';
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

// A stop is a name, or { name, short } when the name is too long for the desktop road
const stopName = (stop) => (typeof stop === 'string' ? stop : stop.name);

function initRoad(place) {
  const el = q(`[data-road="${CSS.escape(place.id)}"]`);
  if (!el) return null;
  const stops = place.stops;
  const road = { el, stops, lens: [], total: 0, pos: 0, at: 0, run: 0, driving: false, driven: false };
  const find = (sel) => el.querySelector(sel);
  const findAll = (sel) => [...el.querySelectorAll(sel)];
  road.find = find;
  road.findAll = findAll;

  const stopsHtml = stops.map((stop, i) => `
    <li style="--y:${STOP_WIGGLE[i % STOP_WIGGLE.length]}px;--x:${[0, 8, 3, 10, 5, 12, 4, 9, 2][i % 9]}px">
      <button type="button" class="road-stop" data-stop="${i}" aria-pressed="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
        <span class="road-dot" aria-hidden="true"></span>
        <span class="road-name">${esc(stopName(stop))}</span>${stop.short ? `<span class="road-short" aria-hidden="true">${esc(stop.short)}</span>` : ''}
      </button>
    </li>`).join('');

  const box = find('.road');
  box.innerHTML = `
    <svg class="road-svg" aria-hidden="true">
      <path class="road-base"/>
      <path class="road-done"/>
    </svg>
    <button type="button" class="road-car" aria-describedby="head-${esc(place.id)}">${CAR_SVG}</button>
    <ol class="road-stops" aria-label="Stops from ${esc(stopName(stops[0]))} to ${esc(stopName(stops.at(-1)))}" style="--n:${stops.length}">${stopsHtml}</ol>
  `;

  box.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-stop]');
    if (btn) driveTo(road, Number(btn.dataset.stop));
  });
  box.addEventListener('keydown', (e) => {
    const btn = e.target.closest('[data-stop]');
    // One Tab stop for the whole road. The arrows, Home and End move between stops
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!btn || !(e.key in keys || e.key === 'Home' || e.key === 'End')) return;
    e.preventDefault();
    const last = stops.length - 1;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? last : Math.max(0, Math.min(last, Number(btn.dataset.stop) + keys[e.key]));
    findAll('.road-stop')[next].focus();
    driveTo(road, next);
  });
  find('.road-car').addEventListener('click', () => {
    road.parked = false;
    if (road.driving) stopDriving(road);
    else driveAll(road);
  });

  // With reduced motion there's no drive to watch, so the road starts out finished
  if (reducedMotion.matches) {
    road.at = stops.length - 1;
    road.driven = true;
    markStop(road, road.at);
  }
  measureRoad(road);
  new ResizeObserver(() => measureRoad(road)).observe(box);
  setDriveLabel(road);
  return road;
}

function measureRoad(road) {
  const box = road.find('.road').getBoundingClientRect();
  if (!box.width) return;
  const pts = road.findAll('.road-dot').map((dot) => {
    const r = dot.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  });
  const svg = road.find('.road-svg');
  svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
  const d = roadPathThrough(pts);
  road.find('.road-base').setAttribute('d', d);
  const done = road.find('.road-done');
  done.setAttribute('d', d);

  // Length along the road at each stop, so the car can stop exactly on the dots
  const probe = document.createElementNS(SVG_NS, 'path');
  svg.appendChild(probe);
  road.lens = pts.map((_, i) => {
    if (i === 0) return 0;
    probe.setAttribute('d', roadPathThrough(pts.slice(0, i + 1)));
    return probe.getTotalLength();
  });
  probe.remove();
  road.total = done.getTotalLength();
  done.style.strokeDasharray = `${road.total} ${road.total}`;
  placeCar(road, lengthAt(road, road.at));
}

function lengthAt(road, at) {
  const { lens } = road;
  const i = Math.floor(at);
  if (i >= lens.length - 1) return lens[lens.length - 1];
  return lens[i] + (lens[i + 1] - lens[i]) * (at - i);
}

function placeCar(road, len) {
  const path = road.find('.road-done');
  road.pos = len;
  const p = path.getPointAtLength(len);
  const a = path.getPointAtLength(Math.max(0, len - 2));
  const b = path.getPointAtLength(Math.min(road.total, len + 2));
  const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + (road.dir < 0 ? 180 : 0);
  road.find('.road-car').style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`;
  path.style.strokeDashoffset = String(road.total - len);
  road.findAll('.road-stop').forEach((btn, i) => btn.classList.toggle('is-passed', road.lens[i] <= len + 0.5));
}

function markStop(road, idx) {
  if (idx >= 0) road.at = idx;
  road.findAll('.road-stop').forEach((btn, i) => {
    btn.setAttribute('aria-pressed', String(i === idx));
    if (idx >= 0) btn.tabIndex = i === idx ? 0 : -1;
  });
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Animate the car from one stop index to another; resolves false if something else took over
function animateLeg(road, fromAt, toAt, ms, run) {
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = (now) => {
      if (road.run !== run) return resolve(false);
      const t = Math.min(1, (now - start) / ms);
      const at = fromAt + (toAt - fromAt) * easeInOut(t);
      road.at = at;
      placeCar(road, lengthAt(road, at));
      if (t < 1) requestAnimationFrame(tick);
      else resolve(true);
    };
    requestAnimationFrame(tick);
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const atFromLen = (road, len) => {
  const { lens } = road;
  for (let i = 0; i < lens.length - 1; i++) if (len <= lens[i + 1]) return i + (len - lens[i]) / Math.max(1e-6, lens[i + 1] - lens[i]);
  return lens.length - 1;
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function driveAll(road) {
  const run = ++road.run;
  road.driving = true;
  road.driven = true;
  road.dir = 1;
  setDriveLabel(road);
  if (road.at >= road.stops.length - 1) {
    markStop(road, 0);
    placeCar(road, 0);
    await wait(260);
    if (road.run !== run) return;
  }
  if (reducedMotion.matches) {
    markStop(road, road.stops.length - 1);
    placeCar(road, road.total);
    road.driving = false;
    setDriveLabel(road);
    return;
  }
  // A steady speed, about six seconds for nine stops and a little longer for a longer road
  // It eases out of the start and into the finish, and slows a touch through each stop.
  const speed = road.total / (road.stops.length * 470);
  // The easing is measured in stops, not pixels, so a phone's taller road drives the same way
  const leg = road.total / (road.stops.length - 1);
  const from = road.pos;
  let last = performance.now();
  await new Promise((resolve) => {
    const tick = (now) => {
      if (road.run !== run) return resolve();
      const dt = Math.min(48, now - last);
      last = now;
      const near = Math.min(...road.lens.slice(1, -1).map((l) => Math.abs(l - road.pos)));
      const f = (0.5 + 0.5 * smooth(0, leg * 0.3, near)) * Math.max(0.3, smooth(0, leg * 0.4, road.pos - from)) * Math.max(0.3, smooth(0, leg * 0.5, road.total - road.pos));
      const len = Math.min(road.total, road.pos + speed * f * dt);
      const at = atFromLen(road, len);
      // Light the stop it just passed, only when that changes
      if (Math.floor(at + 1e-6) !== Math.floor(road.at + 1e-6)) markStop(road, Math.floor(at + 1e-6));
      road.at = at;
      placeCar(road, len);
      if (len < road.total) requestAnimationFrame(tick); else resolve();
    };
    requestAnimationFrame(tick);
  });
  if (road.run !== run) return;
  markStop(road, road.stops.length - 1);
  road.driving = false;
  setDriveLabel(road);
}

async function driveTo(road, idx) {
  const run = ++road.run;
  road.parked = false;
  road.driving = false;
  road.driven = true;
  setDriveLabel(road);
  const from = road.at;
  markStop(road, idx);
  if (reducedMotion.matches) {
    placeCar(road, lengthAt(road, idx));
    setDriveLabel(road);
    return;
  }
  road.dir = idx < from ? -1 : 1;
  const ms = Math.min(1200, 320 + Math.abs(idx - from) * 160);
  await animateLeg(road, from, idx, ms, run);
  if (road.run === run) setDriveLabel(road);
}

function stopDriving(road) {
  road.run++;
  road.driving = false;
  // Paused between stops: the car waits on the road and no stop is lit
  markStop(road, Number.isInteger(road.at) ? road.at : -1);
  setDriveLabel(road);
}

function setDriveLabel(road) {
  const car = road.find('.road-car');
  const atEnd = road.at >= road.stops.length - 1;
  car.setAttribute('aria-label', road.driving ? 'Pause the drive' : atEnd ? 'Drive it again' : road.at > 0 ? 'Keep driving' : 'Drive it');
  car.classList.toggle('is-driving', road.driving);
}

// ── Visited places get their stamp postmarked ──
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
  if (id === state.activeCompassId) q('#compass-active-label')?.classList.toggle('is-visited', visited);
}

function syncVisitedFromData() {
  for (const [id, place] of state.placeById.entries()) {
    const visit = latestDoneVisit(place);
    applyPlaceVisitedUI(id, Boolean(visit), visit?.note || '');
  }
  updateStats();
}

function updateStats() {
  const allPlaces = (state.data.places || []).filter((p) => p.group !== 'been');
  const total = allPlaces.length;
  const roundTwos = allPlaces.filter((p) => p.again && !isPlaceDone(p)).length;

  const parts = [`<span>${total} places</span>`];
  if (roundTwos > 0) {
    parts.push(`<span>${roundTwos} going back</span>`);
  }
  parts.push(`<span>${beenPlaces().length} been</span>`);
  q('#stats').innerHTML = parts.join('');
}

// Road trips, the town signs, the compass lines and the postmarks all start when they scroll into view
function initObservers() {
  const towns = q('#towns-block');
  const stage = q('.compass-stage');

  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    if (towns) towns.classList.add('in-view');
    stage.classList.add('in-view');
    for (const [id, place] of state.placeById.entries()) {
      const visit = latestDoneVisit(place);
      if (visit) {
        const slot = q(`.stamp-slot[data-stamp="${CSS.escape(id)}"]:not([data-been])`);
        if (slot) Stamps.postmark(slot, visit);
      }
    }
    for (const slot of qa('.stamp-slot[data-been]')) {
      const place = state.placeById.get(slot.dataset.stamp);
      if (place) Stamps.postmark(slot, place.visits.at(-1));
    }
    return;
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.classList.add('in-view');
      // The first time a road trip comes into view, its car drives it once on its own
      const road = state.roads.find((r) => r.find('.road') === el);
      if (road && !road.driven) setTimeout(() => { if (!road.driven) driveAll(road); }, 350);
      io.unobserve(el);
    }
  }, { threshold: 0.45 });

  for (const road of state.roads) io.observe(road.find('.road'));

  // A car stops while its road is off screen and carries on when it comes back
  const away = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const road = state.roads.find((r) => r.find('.road') === entry.target);
      if (!road) continue;
      if (!entry.isIntersecting && road.driving) { stopDriving(road); road.parked = true; }
      else if (entry.isIntersecting && road.parked) { road.parked = false; driveAll(road); }
    }
  });
  for (const road of state.roads) away.observe(road.find('.road'));
  if (towns) io.observe(towns);
  // The compass lines draw out from Seattle when you get there, not while you're up top
  io.observe(stage);

  // Postmark scroll-in thunk for any place with 1+ completed visits in places.json
  const visitObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const slot = entry.target;
      const id = slot.dataset.stamp;
      const place = state.placeById.get(id);
      const visit = place && ('been' in slot.dataset ? place.visits.at(-1) : latestDoneVisit(place));
      if (visit) {
        Stamps.postmark(slot, visit);
      }
      visitObserver.unobserve(slot);
    }
  }, { threshold: 0.35 });

  for (const slot of qa('.stamp-slot[data-stamp]')) {
    const place = state.placeById.get(slot.dataset.stamp);
    if (place && ('been' in slot.dataset || latestDoneVisit(place))) visitObserver.observe(slot);
  }
}

function initTools() {
  q('#spin-btn').addEventListener('click', spinCompass);
  // The link at the top goes down to the compass and spins it once it gets there
  q('#pick-link').addEventListener('click', (e) => {
    e.preventDefault();
    const stage = q('.compass-stage');
    let done = false;
    const arrive = () => {
      if (done) return;
      done = true;
      spinCompass();
      q('#spin-btn').focus({ preventScroll: true });
    };
    const r = stage.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) return arrive();
    stage.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
    if (reducedMotion.matches) return arrive();
    // scrollend never fires if the page was already there, so a timer backs it up
    addEventListener('scrollend', arrive, { once: true });
    setTimeout(arrive, 900);
  });
  q('#telemetry').addEventListener('click', () => { if (state.activeCompassId) scrollToPlace(state.activeCompassId); });
}

function boot() {
  normalizeData();
  renderCompass();
  renderAllSections();
  renderNav();
  populateStampSlots();
  syncVisitedFromData();
  initTools();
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
    q('#jump').hidden = true;
    q('.compass-stage').hidden = true;
    q('#pick-link').hidden = true;
  })
  .finally(() => main.removeAttribute('aria-busy'));
