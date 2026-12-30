// Places to go: a compass from Seattle, the coast road trip, and a stamp for every place.
// Everything renders from /data/places.json. To add a place, add one object there:
//   {"id": "tokyo", "name": "Tokyo", "group": "long-haul", "code": "HND", "lat": 35.68, "lng": 139.69, "visits": []}
// To check one off, add a visit: "visits": [{"when": "2027-06", "note": "worth it"}]. Round-two places
// ("again": true) already hold their first trip, so they count as done at the second visit.
// Somewhere you've been that was never on the list goes in the "been" group:
//   {"id": "austin", "name": "Austin", "group": "been", "lat": 30.27, "lng": -97.74, "visits": [{"when": "2024-03"}]}
// Been there shows every place with a visit, postmarked with its month (or VISITED without one).
// "bikeMiles": 184 on a place draws the bike ride there under its card (js/ride.js).
// A road trip lists its "stops" with the mile each one sits at, and "road" says how it's drawn:
// "map" for the coast map (js/road-map.js) or "signs" for the I-90 drive (js/road-signs.js).
import { fetchJSON } from './dom.js';
import { initHeader } from './page-header.js';
import { scrollLinks } from './util.js';
import { landStamps, postmark, stampHtml, turnStamp } from './stamps.js';
import { mountRecords } from './records.js';
import { mountRide } from './ride.js';
import { mountRoadMap } from './road-map.js';
import { mountRoadSigns } from './road-signs.js';

landStamps();

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const q = (sel, root = document) => root.querySelector(sel);
const qa = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const state = {
  data: null,
  groups: [],
  placeById: new Map(),
  compassNodes: [],
  activeCompassId: null,
  folds: []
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

// In words, since only screen readers hear it
function bearingWords(deg) {
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  return dirs[Math.round((deg % 360) / 45) % 8];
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

// Fill in defaults, so a place needs only a few fields in the data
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
    .map((g) => `<a href="#sec-${esc(g.id)}">${esc(g.short || g.label)}</a>`)
    .join('');
  // A group opens all the way when you jump to it
  jump.addEventListener('click', (e) => {
    const target = document.getElementById(e.target.closest('a')?.hash.slice(1) || '');
    if (target) unfold(target);
  });
  scrollLinks(jump);

  // Mark the group you're in, the last one whose top has passed under the links.
  // The groups and links are drawn once, so they're looked up once, not on every scroll.
  const bands = qa('#places-sections > section[data-group]');
  const links = qa('a', jump);
  let current = null;
  let queued = false;
  const mark = () => {
    queued = false;
    if (!bands.length) return;
    const line = Math.min(140, innerHeight / 3);
    let id = bands[0].dataset.group;
    for (const el of bands) if (el.getBoundingClientRect().top <= line) id = el.dataset.group;
    if (id === current) return;
    current = id;
    for (const a of links) {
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
    const distStr = place.bikeMiles ? `${place.bikeMiles} mi by bike` : place.distanceLabel || `${miles.toLocaleString()} mi`;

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
      // A road trip says its driving distance, the same one the page shows
      ariaDetail: `${place.shortName || place.name}, ${place.bikeMiles ? `${place.bikeMiles} miles by bike,` : place.distanceLabel ? `${place.distanceLabel.replace(/ mi$/, ' miles')} by road,` : `${miles.toLocaleString()} miles`} ${bearingWords(trueBearing)} of Seattle`
    });
  }

  // Nudge bearings that bunch up (Europe and East Africa both sit north-northeast) apart
  // so their labels don't overlap, keeping each on its own distance ring.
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
    if (node.anchor === 'middle' && sin < 0 && y < 45) {
      // Beside a dot at the very top, clear of the N
      node.anchor = cos < 0 ? 'end' : 'start';
      node.lx = x + (cos < 0 ? -9 : 9);
      node.ly = y + 4;
    } else if (node.anchor === 'middle') {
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
      <circle cx="190" cy="190" r="5" fill="var(--accent)"/>
    </g>
  </svg>`;

  q('#compass-shell').innerHTML = svg;

  // A mouse points at a place by hovering and goes there with a click. A finger has no hover,
  // so its first tap picks the place and the second tap, or the chip, goes there.
  const nodeEls = qa('.compass-node');
  let mouse = null;
  const mouseMoved = (e) => !mouse || mouse.x !== e.clientX || mouse.y !== e.clientY;
  document.addEventListener('pointermove', (e) => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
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
    // Only a mouse that moves picks a dot. A dot that scrolls under a still one doesn't.
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && mouseMoved(e) && !q('.is-held')) focusCompass(id, { picked: true });
    });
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
  // A plane still on its way to the last pick stops there
  state.flight = (state.flight || 0) + 1;
  q('#compass-plane')?.style.setProperty('opacity', '0');
  if (fly && node.id !== state.activeCompassId) flyTo(node);
  const prev = state.activeCompassId;
  state.activeCompassId = node.id;

  // The needle turns the short way round, and a full extra turn when it picks for you
  const needle = q('#compass-needle');
  if (needle) {
    const from = state.needleDeg ?? node.angle;
    let delta = ((node.angle - (from % 360) + 900) % 360) - 180;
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
  // The stamp lands after the needle has set off for a pick, and just changes for everything else.
  // The first one lands when the compass scrolls into view, like the stamps in the list.
  state.dropStamp?.();
  const stamp = q('#tele-stamp');
  stamp.innerHTML = stampHtml(state.placeById.get(node.id));
  if (prev) stamp.firstElementChild?.classList.add('ps-in', fly || spin ? 'is-pick' : 'is-swap');

  q('#tele-route').textContent = node.code;
  q('#tele-route').hidden = !node.code;
  q('#tele-detail').innerHTML = `${esc(node.detail)} <span aria-hidden="true">↑</span>`;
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
  const opened = unfold(target);
  const go = () => target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  // Safari can drop a smooth scroll that starts while a group is still opening, so wait for it
  if (opened && !reducedMotion.matches) requestAnimationFrame(() => requestAnimationFrame(go));
  else go();
  // Keyboard and screen reader users land on the place too, not back at the compass
  const heading = target.querySelector('h2, h3, h4, .been-name');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  q('.is-spotlight')?.classList.remove('is-spotlight');
  clearTimeout(state.spotTimer);
  target.classList.add('is-spotlight');
  state.spotTimer = setTimeout(() => target.classList.remove('is-spotlight'), 3200);
}

function spinCompass() {
  const btn = q('#spin-btn');
  btn.classList.add('spinning');
  setTimeout(() => btn.classList.remove('spinning'), 420);
  const pool = state.compassNodes.filter((n) => n.id !== state.activeCompassId && !isPlaceDone(state.placeById.get(n.id)));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (!pick) return;
  focusCompass(pick.id, { fly: true, spin: true });
  q('#compass-status').textContent = `Picked ${pick.ariaDetail}`;
}

// Every stamp keeps its own place's time, so one left on screen turns over at sunset and sunrise there
function turnStamps() {
  const shown = qa('.stamp-slot[data-stamp]').map((slot) => [slot, slot.dataset.stamp]);
  if (state.activeCompassId) shown.push([q('#tele-stamp'), state.activeCompassId]);
  for (const [slot, id] of shown) {
    const kit = slot.querySelector('.ps-kit');
    const place = state.placeById.get(id);
    if (kit && place) turnStamp(kit, place);
  }
}

function mountStamp(slot) {
  const id = slot.dataset.stamp;
  const place = state.placeById.get(id);
  if (!place || slot.firstElementChild) return;
  slot.innerHTML = stampHtml('been' in slot.dataset ? { ...place, again: false, visits: [] } : place);
}

// Over a hundred stamps make thousands of SVG nodes, so each is drawn as it nears the screen.
// With reduced motion, or without IntersectionObserver, they're all drawn now.
function populateStampSlots() {
  const slots = qa('.stamp-slot[data-stamp]');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    slots.forEach(mountStamp);
    return;
  }
  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      near.unobserve(entry.target);
      mountStamp(entry.target);
    }
  }, { rootMargin: '600px 0px' });
  slots.forEach((slot) => near.observe(slot));
}

// ── Sections, all rendered from places.json ──
function renderLedgerRowHTML(place) {
  const dist = distanceText(place);
  const hasLeft = Boolean(place.code || dist);
  const nocodeClass = hasLeft ? '' : ' ledger-row-nocode';
  const againAttr = place.again ? ' data-again="true"' : '';
  const song = place.song;
  const recordSlot = song
    ? `<div class="record-slot" data-record="${esc(place.id)}" data-title="${esc(song.title)}" data-artist="${esc(song.artist)}" data-track="${esc(song.url?.split('/').pop() || '')}" data-note="${esc(place.note || '')}" data-code="${esc(place.code || '')}"></div>`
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

// Each road trip gets a picture of its own, with its stops and a stamp. "map" draws the coast
// (js/road-map.js) and "signs" the drive across the country (js/road-signs.js)
function renderRoadTripHTML(place) {
  const id = esc(place.id);
  return `
    <div class="road-trip" data-place="${id}" data-road="${id}">
      <div class="band-head">
        <div class="band-title-wrap">
          <div class="title-quip">
            <h2 id="head-${id}"><span class="place-strike">${esc(place.name).replace('San Diego', '<span class="nowrap">San Diego</span>')}</span></h2>
            ${place.note ? `<span class="row-quip">${esc(place.note)}</span>` : ''}
            <span class="done-note" data-done-for="${id}" hidden></span>
          </div>
          ${place.subtitle ? `<p class="band-sub">${esc(place.subtitle).replace('I-90', '<span class="nowrap">I-90</span>')}</p>` : ''}
        </div>
        <div class="pch-actions">
          <div class="stamp-slot" data-stamp="${id}"></div>
        </div>
      </div>
      <div class="${place.road === 'signs' ? 'hw-scene' : 'atlas'}"></div>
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
        <div class="towns-grid" id="list-${esc(tg.id)}">${signsHtml}</div>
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
      ${leadPlaces.length ? `<div class="pnw-lead" id="list-${esc(group.id)}">${leadHtml}</div>` : ''}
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
      <div class="ledger" id="list-${esc(group.id)}">${group.places.map(renderLedgerRowHTML).join('')}</div>
    </section>
  `;
}

// Every place with a trip behind it, round-one trips included, as a sheet of postmarked stamps
function beenPlaces() {
  return (state.data.places || []).filter((p) => Array.isArray(p.visits) && p.visits.length > 0);
}

function renderBeenSectionHTML(group) {
  const items = beenPlaces().map((p) => `
    <li class="been-item"${p.group === 'been' ? ` data-place="${esc(p.id)}"` : ''}>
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
      <ul class="been-grid" id="list-${esc(group.id)}">${items}</ul>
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

  for (const place of (state.data.places || []).filter(isRoadTrip)) {
    const trip = q(`[data-road="${CSS.escape(place.id)}"]`);
    if (place.road === 'signs') mountRoadSigns(trip, place);
    else mountRoadMap(q('.atlas', trip), place);
  }

  // Vancouver's card draws the ride there (js/ride.js)
  const ride = q('#ride');
  if (ride) mountRide(ride);
}

// ── Visited places get their stamp postmarked ──
function applyPlaceVisitedUI(id, visited, noteText = '') {
  const root = q(`[data-place="${CSS.escape(id)}"]`);
  if (root) root.classList.toggle('is-visited', visited);

  // What was planned makes way for what happened. A note about a song stays.
  const plan = root?.querySelector('.row-quip');
  if (plan && !state.placeById.get(id)?.song) plan.hidden = visited;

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
  const toGo = (state.data.places || []).filter((p) => p.group !== 'been' && !isPlaceDone(p)).length;
  q('#stats').innerHTML = `<span>${toGo} to go</span><span>${beenPlaces().length} been</span>`;
}

// The town signs, the compass lines and the postmarks all start when they scroll into view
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
        if (slot) postmark(slot, visit);
      }
    }
    for (const slot of qa('.stamp-slot[data-been]')) {
      const place = state.placeById.get(slot.dataset.stamp);
      if (place) postmark(slot, place.visits.at(-1));
    }
    return;
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      io.unobserve(entry.target);
    }
  }, { threshold: 0.45 });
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
        mountStamp(slot);
        postmark(slot, visit);
      }
      visitObserver.unobserve(slot);
    }
  }, { threshold: 0.35 });

  for (const slot of qa('.stamp-slot[data-stamp]')) {
    const place = state.placeById.get(slot.dataset.stamp);
    if (place && ('been' in slot.dataset || latestDoneVisit(place))) visitObserver.observe(slot);
  }
}

// A tap picks a stamp up for a closer look, and the next tap anywhere puts it back
function initStampLift() {
  const LIFTS = '.stamp-slot .ps-kit, .tele-stamp .ps-kit';
  let held = null;
  let from = 0;
  const drop = () => {
    if (!held) return;
    const kit = held;
    held = null;
    kit.style.transform = '';
    kit.classList.remove('is-held');
    kit.classList.add('is-dropping');
    setTimeout(() => kit.classList.remove('is-dropping'), 420);
  };
  state.dropStamp = drop;

  // The place's name, which a held stamp keeps clear of
  const nameOf = (kit) => {
    if (kit.closest('.tele-stamp')) return q('#telemetry').getBoundingClientRect();
    const el = kit.closest('.been-item, [data-place]')?.querySelector('h2, h3, h4, .been-name');
    if (!el) return null;
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  };

  const lift = (kit) => {
    const slot = kit.parentElement.getBoundingClientRect();
    // The first trip's stamp sticks out behind a second one, up and to the left
    const behind = kit.querySelector('.ps-old') ? 1 : 0;
    const k = Math.min(2.6, (innerWidth - 48) / (kit.offsetWidth * (1 + 0.1 * behind)), (innerHeight - 120) / (kit.offsetHeight * (1 + 0.2 * behind)));
    const w = kit.offsetWidth * k;
    const h = kit.offsetHeight * k;
    const up = h * (0.52 + 0.2 * behind);
    const left = w * (0.5 + 0.1 * behind);
    const cx = slot.left + slot.width / 2;
    const cy = slot.top + slot.height / 2;
    // It grows where it is, and moves only as far as it must to stay on screen
    const x = Math.max(24 + left, Math.min(innerWidth - 24 - w / 2, cx));
    const bottom = innerHeight - 24 - h * 0.52;
    // The row of links stays in view, wherever it is on the way down the page
    const bar = Math.max(72, q('#jump').getBoundingClientRect().bottom + 12) + up;
    const top = bar <= bottom ? bar : 72 + up;
    let y = Math.max(top, Math.min(bottom, cy));
    // and to leave the name showing, over it or under it, whichever is nearer
    const name = nameOf(kit);
    if (name && x - left < name.right + 8 && x + w / 2 > name.left - 8 && y - up < name.bottom + 8 && y + h * 0.52 > name.top - 8) {
      const spots = [name.top - 8 - h * 0.52, name.bottom + 8 + up].filter((v) => v >= top && v <= bottom);
      spots.sort((a, b) => Math.abs(a - cy) - Math.abs(b - cy));
      if (spots.length) y = spots[0];
    }
    kit.style.transform = `translate(${(x - cx).toFixed(1)}px, ${(y - cy).toFixed(1)}px) rotate(1.5deg) scale(${k.toFixed(3)})`;
    kit.classList.add('is-held');
    held = kit;
    from = slot.top;
  };

  document.addEventListener('click', (e) => {
    const kit = e.target.closest(LIFTS);
    if (!kit) return;
    const same = kit === held;
    drop();
    if (!same) lift(kit);
  });
  // The tap that puts a stamp back does only that, and never presses what's under it
  const elsewhere = (e) => held && !e.target.closest(LIFTS);
  document.addEventListener('mousedown', (e) => { if (elsewhere(e)) e.preventDefault(); }, true);
  document.addEventListener('click', (e) => {
    if (!elsewhere(e)) return;
    drop();
    // A press from the keyboard was aimed at its button, so that one goes through
    if (!e.detail) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') drop(); });
  addEventListener('resize', drop);
  // Only a scroll that moves it: the browser also reports one when the page grows further up
  addEventListener('scroll', () => {
    if (held && Math.abs(held.parentElement.getBoundingClientRect().top - from) > 12) drop();
  }, { passive: true });
}

function initTools() {
  initStampLift();
  q('#spin-btn').addEventListener('click', spinCompass);
  // The link at the top goes down to the compass and spins it once it gets there.
  // A new tap cancels the last one, so only one spin happens.
  let cancelPick = null;
  q('#pick-link').addEventListener('click', (e) => {
    e.preventDefault();
    cancelPick?.();
    const stage = q('.compass-stage');
    let timer = 0;
    const finish = () => {
      removeEventListener('scrollend', arrive);
      removeEventListener('scroll', settle);
      clearTimeout(timer);
      cancelPick = null;
    };
    const arrive = () => {
      finish();
      spinCompass();
      q('#spin-btn').focus({ preventScroll: true });
    };
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(arrive, 150);
    };
    const r = stage.getBoundingClientRect();
    if (r.top >= q('#jump').offsetHeight && r.bottom <= innerHeight) return arrive();
    stage.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
    if (reducedMotion.matches) return arrive();
    // Not every browser says when a scroll ends, so a pause in it counts too. If the page
    // was already there, nothing scrolls at all.
    addEventListener('scrollend', arrive);
    addEventListener('scroll', settle, { passive: true });
    timer = setTimeout(arrive, 400);
    cancelPick = finish;
  });
  q('#telemetry').addEventListener('click', () => { if (state.activeCompassId) scrollToPlace(state.activeCompassId); });
}

// ── Long groups show their first few, and a button under them opens the rest ──
// A group of places shows three, the theme towns and Been there one row. Opening one lasts until
// you leave the page, and going to a place inside opens it first. Without JS nothing folds.
const columns = (grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length;

function addFold(box, keep) {
  if (!box) return;
  const foot = document.createElement('div');
  foot.className = 'fold-foot';
  foot.innerHTML = `<button type="button" class="fold-btn" aria-controls="${box.id}"></button>`;
  box.after(foot);
  // Find in page can look inside a folded group, which opens when there's a match
  box.addEventListener('beforematch', () => { fold.open = true; layoutFold(fold); });
  const fold = { box, keep, foot, items: [...box.children], btn: foot.firstElementChild, open: false };
  fold.btn.addEventListener('click', (e) => toggleFold(fold, e.detail === 0));
  state.folds.push(fold);
  layoutFold(fold);
}

function layoutFold(fold) {
  const keep = fold.keep();
  // One more fits where the button would go, so a group folds only when two or more would hide
  const long = fold.items.length > keep + 1;
  const open = long && fold.open;
  fold.box.classList.toggle('folded', long && !open);
  fold.items.forEach((el, i) => {
    el.classList.toggle('extra', i >= keep);
    if (!('onbeforematch' in el)) return;
    if (long && !open && i >= keep) el.setAttribute('hidden', 'until-found');
    else el.removeAttribute('hidden');
  });
  fold.foot.hidden = !long;
  fold.btn.textContent = open ? 'Fewer' : `${fold.items.length - keep} more`;
  fold.btn.setAttribute('aria-expanded', String(open));
}

function toggleFold(fold, fromKeyboard) {
  const was = fold.btn.getBoundingClientRect().top;
  fold.open = !fold.open;
  layoutFold(fold);
  // The button stays where it was pressed, with the group it closed just above it
  if (!fold.open) scrollBy({ top: fold.btn.getBoundingClientRect().top - was, behavior: 'instant' });
  // From the keyboard, carry on from the first place that just appeared
  const first = fold.items[fold.keep()]?.querySelector('h3, h4, .been-name');
  if (fold.open && fromKeyboard && first) {
    first.tabIndex = -1;
    first.focus();
  }
}

// Opens every fold inside this element, or the one that holds it, and says if any opened
function unfold(el) {
  let opened = false;
  for (const fold of state.folds) {
    if (fold.open || !(el.contains(fold.box) || fold.box.contains(el))) continue;
    fold.open = opened = true;
    layoutFold(fold);
  }
  return opened;
}

function initFolds() {
  const three = () => 3;
  for (const group of state.groups) {
    if (group.layout === 'ledger') addFold(q(`#list-${CSS.escape(group.id)}`), three);
    if (group.layout === 'close') addFold(q(`#list-${CSS.escape(group.id)}`), three);
    if (group.layout === 'been') {
      const grid = q(`#list-${CSS.escape(group.id)}`);
      addFold(grid, () => columns(grid));
    }
  }
  for (const grid of qa('.towns-grid')) addFold(grid, () => columns(grid));
  let queued = false;
  addEventListener('resize', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; state.folds.forEach(layoutFold); });
  });
  // A link from somewhere else to a place or a group opens it too
  // (the terminal's places spin links to one place by its id, like /places#kenya)
  // Any other anchor on the page (like #where-next) is scrolled to again once the
  // sections above it are drawn. A broken %-escape in the link is ignored.
  const fromHash = () => {
    let key = '';
    try { key = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!key) return;
    const target = document.getElementById(key);
    if (target && q('#places-sections').contains(target)) {
      unfold(target);
      target.scrollIntoView({ block: 'start' });
    } else if (state.placeById.has(key)) {
      focusCompass(key);
      scrollToPlace(key);
    } else if (target) {
      target.scrollIntoView({ block: 'start' });
    }
  };
  const safeFromHash = () => {
    try { fromHash(); } catch (err) { console.error('places link:', err); }
  };
  addEventListener('hashchange', safeFromHash);
  safeFromHash();
}

function boot() {
  normalizeData();
  // The loading line holds a screen of room, so it goes before anything is scrolled to
  q('#places-status').remove();
  q('#pick-link').hidden = q('.compass-stage').hidden = false;
  renderCompass();
  renderAllSections();
  mountRecords(q('#places-sections'));
  renderNav();
  populateStampSlots();
  setInterval(() => document.hidden || turnStamps(), 60_000);
  document.addEventListener('visibilitychange', () => document.hidden || turnStamps());
  initFolds();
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
  })
  .catch((err) => {
    console.error(err);
    const status = q('#places-status') || q('#places-sections').appendChild(Object.assign(document.createElement('p'), { id: 'places-status' }));
    status.className = 'failed';
    status.innerHTML = 'Could not load the places. <button type="button" class="fold-btn">Try again</button>';
    status.querySelector('button').addEventListener('click', () => location.reload());
    q('#jump').hidden = true;
    q('.compass-stage').hidden = true;
    q('#pick-link').hidden = true;
  })
  .finally(() => main.removeAttribute('aria-busy'));
