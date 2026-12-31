// ─── `layers`: pull the Seattle waterfront apart into its six painted layers ───
//
// Uses the real renderer from waterfront.js with the light and weather of right now. Each layer
// renders onto its own 520×128 canvas and projects orthographically into an exploded axonometric
// stack, with vertical alignment lines, thin leader lines and Plex Mono notes.

import { createBay } from './waterfront.js';
import { eve, showing } from './moments.js';
import { RESUME_MS, SKY_LABELS, coverSky, dayRun, following, lightAt, runOn, showNight, skySnapshot, standing } from './sky.js';
import { fetchWeather, setWeatherNow, weatherNow } from './weather.js';
import { between, live } from './climate.js';
import { clamp, smooth } from './pixels.js';
import { reducedMotion, coarsePointer } from './util.js';

// How much of the shore the plates hold, in the picture's own pixels. A phone gets less of it, drawn bigger,
// the way it does on the home page
const WIDE = 520;
const LH = 128;
const TICK_MS = 1000 / 15;
// This close to stacked, the plates give way to the whole picture
const NEAR = 0.1;
// New weather rolls in over about seven seconds, as it does on the home page
const ROLL = 100;

// Base axonometric pose when pulled apart: gentle turn so the skyline stays readable
const BASE_YAW = -15 * Math.PI / 180;
const BASE_PITCH = 52 * Math.PI / 180;
const BASE_STEP = 86;

const WEATHER_WORD = {
  clear: 'clear',
  partly: 'partly cloudy',
  cloudy: 'cloudy',
  fog: 'foggy',
  light: 'light rain',
  rain: 'raining',
  snow: 'snowing',
  thunder: 'thunder',
};

// Paint order from back (0) to front (5). Each is named from its left or right edge, `at` this far down from its middle.
const LAYER_SPECS = [
  {
    id: 'sky',
    num: '01',
    name: 'Sky',
    side: 'right',
    at: -24,
    note: (s) => `SunCalc gives Seattle’s real sunrise, sunset and moon. One number from 0 to 4 blends the light across the day. Right now it’s ${s.p.toFixed(2)}.`,
  },
  {
    id: 'clouds',
    num: '02',
    name: 'Clouds',
    side: 'left',
    at: -24,
    note: () => '672px strips of cumulus, overcast and ragged low cloud, each drifting at its own speed and wrapping without a seam.',
  },
  {
    id: 'land',
    num: '03',
    name: 'Land and city',
    side: 'right',
    at: -2,
    note: () => 'Rainier melts through summer, the Great Wheel turns, and every window in the city lights up at its own moment of dusk.',
  },
  {
    id: 'water',
    num: '04',
    name: 'Water',
    side: 'left',
    at: 34,
    note: () => '32 rows of Elliott Bay, the sky and the city upside down. Wind takes it from glass to whitecaps. The ferry needs six minutes to cross.',
  },
  {
    id: 'trees',
    num: '05',
    name: 'Trees',
    side: 'right',
    at: 12,
    note: () => 'Firs cut into three bands. The bottom one stands still and the top two lean in the wind. Cherry, plum and maples follow the day of the year.',
  },
  {
    id: 'path',
    num: '06',
    name: 'Path and rider',
    side: 'left',
    at: 42,
    note: (s) => {
      const { sport, friends, race } = s.outing ?? {}, how = sport === 'run' ? 'running' : friends ? 'on bikes' : 'on drop bars';
      return `Me${friends ? ' and friends' : ''} ${how}${race ? ' on race day' : ''}, railing posts every 15px and two lamps. ${s.rain > 0.05 ? 'The rain falls on this one, and leaves puddles.' : s.snow > 0.05 ? 'The snow falls on this one, and keeps the tracks.' : 'Rain leaves puddles, snow keeps the tracks.'}`;
    },
  },
];

// Plain text for pipes (`layers | grep water`)
export function layersText() {
  const { sky } = skySnapshot();
  return [...LAYER_SPECS].reverse().map((l) => `${l.num}  ${l.name.toLowerCase().padEnd(16)} ${l.note(sky)}`).join('\n');
}

const makeCanvas = (w = WIDE, h = LH) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const sunLow = (p) => (p <= 1 ? 1 - p : p <= 2 ? p - 1 : p < 2.3 ? 1 : 0);
const easeOutCubic = (u) => 1 - (1 - clamp(u)) ** 3;
const easeInOutCubic = (u) => {
  const t = clamp(u);
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
};

let activeCleanup = null;

export function openLayers() {
  if (activeCleanup) return;
  const from = document.activeElement;
  let snap = skySnapshot();
  const s = { ...snap.sky };
  let tick = snap.tick;

  // Offscreen bay and the six real layer canvases
  let W = WIDE;
  const host = makeCanvas();
  const bay = createBay(host);
  bay.size(W);
  const split = Object.fromEntries(LAYER_SPECS.map((l) => [l.id, makeCanvas()]));
  const edge = (sp) => [sp.side === 'left' ? -W / 2 : W / 2, sp.at];

  // The time of day they asked for by tapping the sky, until it goes back to Seattle's
  let asked = null, run = null, back = 0;
  const phaseNow = () => asked ?? snap.phase;

  const moodOf = () => `${phaseNow() === 'day' ? 'daytime' : SKY_LABELS[phaseNow()] ?? 'daytime'}, ${WEATHER_WORD[/^(clear|partly|cloudy)$/.test(snap.weather) && s.rain > 0.05 ? 'light' : snap.weather] ?? 'clear'}${showing(s.show) && `, ${showing(s.show)}`}`;

  // ── Build modal sheet ──
  const dialog = document.createElement('dialog');
  dialog.className = 'layers-overlay';
  dialog.tabIndex = -1;
  dialog.setAttribute('aria-labelledby', 'layers-title');
  dialog.setAttribute('aria-describedby', 'layers-summary');

  const top = document.createElement('div');
  top.className = 'layers-bar';

  const heading = document.createElement('div');
  heading.className = 'layers-head';
  const title = document.createElement('h2');
  title.id = 'layers-title';
  title.className = 'layers-title';
  title.textContent = 'Seattle waterfront';
  const meta = document.createElement('span');
  meta.className = 'layers-meta';
  heading.append(title, meta);

  const actions = document.createElement('div');
  actions.className = 'layers-actions';
  // The same as a tap on the sky, for a keyboard or a screen reader. It's out of sight until it's reached
  const dayBtn = document.createElement('button');
  dayBtn.type = 'button';
  dayBtn.className = 'layers-btn layers-day';
  dayBtn.textContent = 'Another time of day';
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'layers-btn';
  toggleBtn.textContent = 'Stack';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'layers-close';
  closeBtn.setAttribute('aria-label', 'Close layers');
  closeBtn.textContent = '×';
  actions.append(dayBtn, toggleBtn, closeBtn);
  top.append(heading, actions);

  const summary = document.createElement('p');
  summary.id = 'layers-summary';
  summary.className = 'sr-only';

  const status = document.createElement('div');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const body = document.createElement('div');
  body.className = 'layers-body';

  const stage = document.createElement('div');
  stage.className = 'layers-stage';
  const canvas = document.createElement('canvas');
  canvas.className = 'layers-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);

  // Real semantic ordered list (front 06 down to back 01). Positioned beside leader lines on desktop,
  // flows as a clean spec sheet below the diagram on phones and at 200% text.
  const list = document.createElement('ol');
  list.className = 'layers-list';
  list.setAttribute('aria-label', 'Waterfront layers from front to back');

  const buttons = new Array(LAYER_SPECS.length);
  for (let i = LAYER_SPECS.length - 1; i >= 0; i--) {
    const spec = LAYER_SPECS[i];
    const li = document.createElement('li');
    li.className = `layers-item layers-side-${spec.side}`;
    li.dataset.layer = String(i);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'layers-label';
    btn.setAttribute('aria-pressed', 'false');
    btn.dataset.index = String(i);

    const head = document.createElement('span');
    head.className = 'layers-label-head';
    const num = document.createElement('span');
    num.className = 'layers-num';
    num.textContent = spec.num;
    const name = document.createElement('span');
    name.className = 'layers-name';
    name.textContent = spec.name;
    head.append(num, name);

    const note = document.createElement('span');
    note.className = 'layers-note';
    // The name says which layer it is, and the note comes after it
    head.id = `layers-name-${i}`;
    note.id = `layers-note-${i}`;
    btn.setAttribute('aria-labelledby', head.id);
    btn.setAttribute('aria-describedby', note.id);
    btn.append(head, note);
    li.append(btn);
    list.append(li);
    buttons[i] = { li, btn, note, spec };
  }

  // The words follow the sky, so they're written again whenever it changes
  function writeWords() {
    const mood = moodOf();
    meta.textContent = mood;
    summary.textContent = `Six painted layers of the Seattle waterfront ${mood.startsWith('daytime') ? 'in the' : 'at'} ${mood}, ordered from front to back. Choose a layer to pick it out from the others, or stack them back into one picture. T moves the day on.`;
    for (const { note, spec } of buttons) note.textContent = spec.note({ ...s, ...snap.climate });
  }
  writeWords();

  body.append(stage, list);
  dialog.append(top, summary, status, body);
  document.body.append(dialog);
  dialog.showModal();

  // ── Theme colors read from live CSS tokens ──
  const forced = matchMedia('(forced-colors: active)');
  const read = (cs, name, system) => (forced.matches ? system : cs.getPropertyValue(name).trim());
  let palette = {};
  function readColors() {
    const cs = getComputedStyle(dialog);
    palette = {
      ink: read(cs, '--l-ink', 'CanvasText'),
      muted: read(cs, '--l-muted', 'CanvasText'),
      accent: read(cs, '--accent', 'Highlight'),
      strong: forced.matches,
      dark: document.documentElement.dataset.theme === 'dark',
    };
    s.dark = palette.dark;
  }
  readColors();

  // Detect compact layout from actual root rem size so 200% text scaling also switches cleanly
  let rem = 16;
  const isCompact = () => window.innerWidth < 60 * rem || window.innerHeight < 38 * rem;
  let compact = false;

  // ── Interactive & animation state ──
  const still = () => reducedMotion.matches;
  let explode = still() ? 1 : 0;
  let anim = still() ? null : { from: 0, to: 1, t: -220, dur: 920, ease: easeOutCubic };
  let closing = false;
  let wantExploded = true;
  let cssW = 0, cssH = 0, dpr = 1, unit = 0;
  // So many dots that opening it is a lot of work for anyone's computer
  const big = () => !unit && cssW * cssH * dpr * dpr > 6e6;
  let res = 1; // the canvas's own sharpness, which is the screen's unless the computer can't keep up
  let changed = true; // something other than the weather moved, so the plates need drawing again
  let selected = -1; // pinned via click or keyboard
  let hovered = -1; // pointer hover on desktop
  let dragYaw = 0, targetYaw = 0;
  let dragPitch = 0, targetPitch = 0;
  const layerAlpha = LAYER_SPECS.map(() => 1);

  const announce = (msg) => {
    status.textContent = '';
    requestAnimationFrame(() => { if (dialog.open) status.textContent = msg; });
  };

  function syncSelectionUI() {
    const active = selected >= 0 ? selected : hovered;
    for (let i = 0; i < LAYER_SPECS.length; i++) {
      const { li, btn } = buttons[i];
      const isSelected = selected === i;
      const isActive = active === i;
      const isDim = active >= 0 && active !== i;
      btn.setAttribute('aria-pressed', String(isSelected));
      li.classList.toggle('is-active', isActive);
      li.classList.toggle('is-selected', isSelected);
      li.classList.toggle('is-dim', isDim);
    }
    // With motion there's a frame along in a moment. Without, this is the only one
    changed = true;
    if (still() && cssW) renderDiagram();
  }

  function selectLayer(i, shouldAnnounce = true) {
    if (closing) return;
    selected = selected === i ? -1 : i;
    if (selected >= 0 && !wantExploded) setExploded(true, false);
    syncSelectionUI();
    if (!shouldAnnounce) return;
    if (selected >= 0) {
      const sp = LAYER_SPECS[selected];
      announce(`Showing layer ${sp.num}, ${sp.name}. ${sp.note({ ...s, ...snap.climate })}`);
    } else {
      announce('Showing all six layers.');
    }
  }

  function setExploded(next, shouldAnnounce = true) {
    if (closing) return;
    wantExploded = next;
    toggleBtn.textContent = next ? 'Stack' : 'Pull apart';
    if (!next) {
      selected = -1;
      hovered = -1;
      targetYaw = 0;
      targetPitch = 0;
      syncSelectionUI();
    }
    if (still()) {
      explode = next ? 1 : 0;
      anim = null;
      dragYaw = targetYaw = 0;
      dragPitch = targetPitch = 0;
      renderFrame(0);
    } else {
      anim = { from: explode, to: next ? 1 : 0, t: 0, dur: next ? 820 : 640, ease: easeInOutCubic };
      renderFrame(0, true);
    }
    if (shouldAnnounce) announce(next ? 'Pulled apart into six layers.' : 'Stacked into one picture.');
  }

  // ── Canvas sizing & layout geometry ──
  const ctx = canvas.getContext('2d');
  let geom = null;

  function measureStage() {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const room = () => {
      dialog.classList.toggle('layers-compact', compact);
      const rect = stage.getBoundingClientRect();
      cssW = Math.max(260, Math.round(rect.width));
      cssH = Math.max(220, Math.round(rect.height));
    };
    compact = isCompact();
    room();
    // Three notes a side, at whatever size someone reads. If they can't all stand clear, they go below instead
    if (!compact) {
      heights = null;
      layoutDesktopLabels(computeGeometry());
      const col = (side) => LAYER_SPECS.reduce((n, sp, i) => n + (sp.side === side ? heights[i] + GAP : 0), 0);
      if (Math.max(col('left'), col('right')) > cssH - 24) { compact = true; room(); }
    }
    changed = true;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    // Edge to edge on a phone held upright, each pixel of the drawing a whole number of the screen's
    const across = cssW * dpr, phone = compact && cssW < 480 && innerHeight > innerWidth;
    unit = phone ? Math.max(1, Math.min(Math.floor(across / 240), Math.round(1.5 * dpr))) : 0;
    const across4 = phone ? Math.min(328, Math.ceil(across / (2 * unit)) * 2) : WIDE;
    if (across4 !== W) {
      W = across4;
      bay.size(W);
      for (const c of Object.values(split)) c.width = W;
      painted = false;
    }
    sharpen(big() && anim ? 1 : dpr);
  }
  function sharpen(to) {
    res = to;
    canvas.width = Math.round(cssW * res);
    canvas.height = Math.round(cssH * res);
    changed = true;
  }

  function computeGeometry() {
    const e = explode;
    const yaw = (BASE_YAW + dragYaw) * e;
    const pitch = (BASE_PITCH + dragPitch) * e;
    const step = BASE_STEP * e;
    const cosA = Math.cos(yaw), sinA = Math.sin(yaw);
    const cosB = Math.cos(pitch);

    // Bounding size of the full exploded stack at current angles
    const maxYaw = BASE_YAW + dragYaw;
    const maxPitch = BASE_PITCH + dragPitch;
    const stackW = W * Math.abs(Math.cos(maxYaw)) + LH * Math.abs(Math.sin(maxYaw));
    const celH = (W * Math.abs(Math.sin(maxYaw)) + LH * Math.abs(Math.cos(maxYaw))) * Math.cos(maxPitch);
    const stackH = celH + 5 * BASE_STEP;

    // Reserve clean side columns for leader lines + Plex Mono labels on desktop, or small 01..06 ticks on phones
    const sideReserve = compact ? 104 : Math.min(540, Math.max(400, cssW * 0.4));
    const padY = compact ? 18 : 54;
    const availW = Math.max(180, cssW - sideReserve);
    const availH = Math.max(180, cssH - padY * 2);

    const explodedScale = Math.min(availW / stackW, availH / stackH, compact ? 1.25 : 2);
    // Snap flat scale to whole device pixels when >= 1x; let phones fill their width cleanly
    const rawFlat = Math.min((cssW - (compact ? 24 : 96)) / W, (cssH - 64) / LH, 4);
    const flatScale = unit ? unit / dpr : rawFlat >= 1 ? Math.floor(rawFlat * dpr) / dpr : rawFlat;
    const scale = flatScale + (explodedScale - flatScale) * e;

    const cx = cssW / 2;
    const cy = cssH / 2;

    const a = scale * cosA;
    const b = scale * sinA * cosB;
    const c = -scale * sinA;
    const d = scale * cosA * cosB;

    const project = (u, v, i) => ({
      x: cx + scale * (u * cosA - v * sinA),
      y: cy + scale * ((u * sinA + v * cosA) * cosB + (2.5 - i) * step),
    });

    const layerTransform = (i) => ({
      a, b, c, d,
      ox: cx - a * (W / 2) - c * (LH / 2),
      oy: cy + scale * (2.5 - i) * step - b * (W / 2) - d * (LH / 2),
    });

    return { e, yaw, pitch, step, scale, open: explodedScale, cx, cy, a, b, c, d, stackW, project, layerTransform };
  }

  // Where a point on the screen falls on plate i, in the drawing's own pixels
  function onPlate(x, y, i) {
    const { a, b, c, d } = geom, det = a * d - b * c, { ox, oy } = geom.layerTransform(i);
    return Math.abs(det) < 1e-6 ? [-99, -99] : [(d * (x - ox) - c * (y - oy)) / det, (-b * (x - ox) + a * (y - oy)) / det];
  }
  function hitLayer(x, y) {
    if (!geom || explode < 0.15) return -1;
    for (let i = LAYER_SPECS.length - 1; i >= 0; i--) {
      const [px, py] = onPlate(x, y, i);
      if (px >= -6 && px <= W + 6 && py >= -6 && py <= LH + 6) return i;
    }
    return -1;
  }

  // Paint the live 6 waterfront slices onto their offscreen canvases, and the whole picture for when they're stacked.
  // The top of the sky fades into the page once in the picture, and once on each plate, so only the picture
  // itself can match the one on the home page
  let painted = false, whole = false;
  let roll = null; // the weather it's changing from, and since when
  const climateNow = () => (roll && tick - roll.since < ROLL ? between(roll.from, snap.climate, (tick - roll.since) / ROLL) : snap.climate);
  function updateSlices(dt) {
    s.still = still();
    // Only over tonight's own sky
    Object.assign(s, eve(phaseNow() === 'night' && !asked ? s.midnight : null));
    Object.assign(s, live(climateNow(), tick, sunLow(s.p)));
    if (explode > 0 || anim) bay.draw(s, tick, dt, split);
    whole = explode < NEAR;
    if (whole) bay.draw(s, tick, explode > 0 || anim ? 0 : dt);
    painted = true;
  }

  // A tap on the open sky runs the day on, as it does on the home page. After a while it runs on to Seattle's again
  function runDay(phase) {
    asked = phase === snap.phase ? null : phase;
    const to = asked ? standing(asked, lightAt().phase === 'night', snap.sky.moonUp) : snap.sky;
    Object.assign(s, eve(asked ? null : s.midnight));
    run = still() ? null : dayRun(s, to);
    if (!run) Object.assign(s, { p: to.p, moonUp: to.moonUp });
    writeWords();
    announce(`Seattle at ${SKY_LABELS[phaseNow()]}.`);
    if (still()) renderFrame(0, true);
    waitToGoBack();
  }
  function waitToGoBack() {
    clearTimeout(back);
    if (asked) back = setTimeout(() => (drag ? waitToGoBack() : runDay(snap.phase)), RESUME_MS);
  }

  // Everything that answers a tap on the home page answers one here, on whichever plate it's drawn
  function play(x, y) {
    if (!geom || still() || (anim && explode < 1)) return false;
    if (whole) {
      const [px, py] = onPlate(x, y, 2.5);
      if (px < 0 || px > W || py < 0 || py > LH) return false;
      if (!bay.tap(px, py)) runDay(following(phaseNow())); else waitToGoBack();
      return true;
    }
    // The sky's plate is mostly open sky, so a tap there does what it does in the whole picture. Its label picks it out
    const i = hitLayer(x, y);
    if (i < 0) return false;
    const at = onPlate(x, y, i);
    if (bay.tap(...at, LAYER_SPECS[i].id)) waitToGoBack();
    else if (i === 0 && at[1] < 90) runDay(following(phaseNow()));
    else return false;
    return true;
  }

  // Seattle moves on while this is open. The clock, the rain and the fireworks come along
  function followSky() {
    const was = climateNow(), to = skySnapshot();
    if (Object.keys(to.climate).some((k) => to.climate[k] !== snap.climate[k])) roll = still() ? null : { from: was, since: tick };
    snap = to;
    const { p, moon, moonUp, midnight, needle, outing, day } = snap.sky;
    if (asked === snap.phase) asked = null;
    Object.assign(s, { moon, outing, day, midnight, needle }, !asked && !run && { p, moonUp });
    writeWords();
    measureStage();
    renderFrame(0, true);
  }

  let heights = null; // how tall each note is, at this width and this size of text
  let placed = '';
  const GAP = 14;
  // Position desktop HTML labels cleanly outside the diagram so leader lines connect without overlap
  function layoutDesktopLabels(g) {
    const labelAlpha = smooth((g.e - 0.42) / 0.46);
    if (compact) {
      if (placed === 'compact') return null;
      placed = 'compact';
      list.style.opacity = '';
      list.inert = false;
      for (let i = 0; i < LAYER_SPECS.length; i++) {
        buttons[i].li.style.transform = '';
        buttons[i].li.style.left = '';
        buttons[i].li.style.right = '';
        buttons[i].li.style.top = '';
        buttons[i].li.style.width = '';
      }
      return null;
    }

    // Keep the list container pointer-events: none so dragging/clicking the canvas always works
    list.style.opacity = String(labelAlpha);
    list.inert = labelAlpha <= 0.35;

    // Where the columns stand once it's open, so they hold still while it opens
    const halfStack = (g.stackW * g.open) / 2;
    const leadGap = clamp(cssW * 0.028, 22, 48);
    const margin = clamp(cssW * 0.022, 16, 44);
    const colW = clamp(cssW / 2 - halfStack - leadGap - margin, 12 * rem, (cssW >= 1700 ? 20 : 16) * rem);
    const leftOuterX = Math.max(margin, g.cx - halfStack - leadGap - colW);
    const rightOuterX = Math.min(cssW - margin - colW, g.cx + halfStack + leadGap);
    const leftTipX = leftOuterX + colW + 4;
    const rightTipX = rightOuterX - 4;

    if (!heights) {
      for (const { li } of buttons) li.style.width = `${Math.round(colW)}px`;
      heights = buttons.map(({ li }) => li.offsetHeight);
    }

    // Group labels by side and separate vertically so they never touch even when turned
    const targets = new Array(LAYER_SPECS.length);
    const headOffset = Math.round(rem * 0.875);
    const now = [g.scale, g.yaw, g.pitch, g.step, cssW, cssH, colW].join();
    const same = now === placed;
    placed = now;
    for (const side of ['left', 'right']) {
      const indices = LAYER_SPECS
        .map((sp, i) => ({ sp, i, pt: g.project(...edge(sp), i) }))
        .filter((x) => x.sp.side === side)
        .sort((a, b) => a.pt.y - b.pt.y);

      // From the top down, then back up from the bottom, each keeps clear of the one before
      const ys = indices.map((x) => x.pt.y), tall = indices.map((x) => heights[x.i] + GAP);
      ys[0] = Math.max(ys[0], 26);
      for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + tall[k - 1]);
      let floor = cssH - 8;
      for (let k = ys.length - 1; k >= 0; k--) { ys[k] = Math.min(ys[k], floor - tall[k] + headOffset); floor = ys[k] - headOffset; }

      // Anchor each label so the leader line points directly at the headline row, with the note hanging beneath
      indices.forEach((item, k) => {
        const ly = Math.round(ys[k]);
        const { li } = buttons[item.i];
        if (!same) {
          li.style.width = `${Math.round(colW)}px`;
          li.style.left = `${Math.round(side === 'left' ? leftOuterX : rightOuterX)}px`;
          li.style.top = `${ly - headOffset}px`;
        }
        targets[item.i] = {
          ax: item.pt.x,
          ay: item.pt.y,
          tx: side === 'left' ? leftTipX : rightTipX,
          ty: ly,
          side,
        };
      });
    }
    return { targets, labelAlpha };
  }

  function renderDiagram() {
    geom = computeGeometry();
    const g = geom;
    const active = selected >= 0 ? selected : hovered;
    const one = 1 - smooth(g.e / NEAR); // 1 when it's one picture again
    const desktopInfo = layoutDesktopLabels(g);

    ctx.setTransform(res, 0, 0, res, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // 1. Vertical dashed registration lines linking the 4 corners from bottom (Sky) to top (Path)
    if (g.e > 0.04) {
      const corners = [[-W / 2, -LH / 2], [W / 2, -LH / 2], [W / 2, LH / 2], [-W / 2, LH / 2]];
      ctx.save();
      ctx.strokeStyle = palette.muted;
      ctx.globalAlpha = (palette.dark ? 0.24 : 0.2) * smooth((g.e - 0.04) / 0.45);
      ctx.lineWidth = 1;
      ctx.setLineDash([2.5, 4.5]);
      for (const [u, v] of corners) {
        const p0 = g.project(u, v, 0);
        const p5 = g.project(u, v, LAYER_SPECS.length - 1);
        ctx.beginPath();
        ctx.moveTo(Math.round(p0.x) + 0.5, p0.y);
        ctx.lineTo(Math.round(p5.x) + 0.5, p5.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Draw each layer back-to-front (0 Sky -> 5 Path and rider)
    const frameAlpha = smooth((g.e - 0.06) / 0.35);
    for (let i = 0; i < LAYER_SPECS.length; i++) {
      const targetA = active >= 0 ? (active === i ? 1 : 0.2) : 1;
      layerAlpha[i] = still() || Math.abs(targetA - layerAlpha[i]) < 0.004 ? targetA : layerAlpha[i] + (targetA - layerAlpha[i]) * 0.22;
      if (layerAlpha[i] !== targetA) changed = true;
      const isFocused = active === i;

      const { a, b, c, d, ox, oy } = g.layerTransform(i);

      // Subtle flat cel sheet & crisp hairline border so transparent layers read as distinct plates
      if (frameAlpha > 0.01) {
        const tl = g.project(-W / 2, -LH / 2, i);
        const tr = g.project(W / 2, -LH / 2, i);
        const br = g.project(W / 2, LH / 2, i);
        const bl = g.project(-W / 2, LH / 2, i);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();

        // A flat tint on the sheet. On the dark page it's lighter, so the firs and the railing still show
        ctx.fillStyle = palette.ink;
        ctx.globalAlpha = (palette.dark ? 0.12 : 0.022) * frameAlpha * layerAlpha[i];
        ctx.fill();

        ctx.strokeStyle = isFocused ? palette.accent : palette.muted;
        ctx.globalAlpha = (isFocused ? 0.92 : (palette.dark ? 0.28 : 0.22)) * frameAlpha * (isFocused ? 1 : layerAlpha[i]);
        ctx.lineWidth = isFocused ? 1.5 : 0.9;
        ctx.stroke();

        // Crisp registration ticks at the four cel corners
        ctx.fillStyle = isFocused ? palette.accent : palette.muted;
        ctx.globalAlpha = (isFocused ? 0.95 : (palette.dark ? 0.48 : 0.42)) * frameAlpha * (isFocused ? 1 : layerAlpha[i]);
        for (const pt of [tl, tr, br, bl]) {
          ctx.fillRect(pt.x - 1, pt.y - 1, 2, 2);
        }
        ctx.restore();
      }

      // The real pixel art layer
      ctx.save();
      ctx.setTransform(res * a, res * b, res * c, res * d, res * ox, res * oy);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = layerAlpha[i] * (1 - one);
      if (one < 1) ctx.drawImage(split[LAYER_SPECS[i].id], 0, 0);
      ctx.restore();
    }

    if (one > 0) {
      const { a, b, c, d, ox, oy } = g.layerTransform(2.5);
      ctx.save();
      ctx.setTransform(res * a, res * b, res * c, res * d, res * ox, res * oy);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = one;
      ctx.drawImage(host, 0, 0);
      ctx.restore();
    }

    // 3. Thin leader lines & terminal dots
    if (desktopInfo && desktopInfo.labelAlpha > 0.02) {
      ctx.save();
      ctx.setTransform(res, 0, 0, res, 0, 0);
      for (let i = 0; i < LAYER_SPECS.length; i++) {
        const t = desktopInfo.targets[i];
        if (!t) continue;
        const isFocused = active === i;
        const dim = active >= 0 && !isFocused;
        const alpha = desktopInfo.labelAlpha * (isFocused ? 1 : dim ? 0.22 : 0.65);

        ctx.strokeStyle = isFocused ? palette.accent : palette.muted;
        ctx.fillStyle = isFocused ? palette.accent : palette.muted;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = isFocused ? 1.25 : 0.9;

        // Straight horizontal when aligned, gentle 45° elbow if displaced while dragging
        const dir = t.side === 'left' ? -1 : 1;
        const dy = t.ty - t.ay;
        ctx.beginPath();
        ctx.moveTo(t.ax, t.ay);
        if (Math.abs(dy) < 2) {
          ctx.lineTo(t.tx, t.ay);
        } else {
          const bend = Math.min(Math.abs(dy), Math.max(8, Math.abs(t.tx - t.ax) * 0.4));
          const elbow1 = t.ax + dir * 14;
          ctx.lineTo(elbow1, t.ay);
          ctx.lineTo(elbow1 + dir * bend, t.ty);
          ctx.lineTo(t.tx, t.ty);
        }
        ctx.stroke();

        // Crisp terminal dot on the cel edge
        ctx.beginPath();
        ctx.arc(t.ax, t.ay, isFocused ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (compact && g.e > 0.45) {
      // On phones & narrow screens: clean short edge ticks + 01..06 index badges right in the side margins
      const tagAlpha = smooth((g.e - 0.45) / 0.4);
      const px = Math.round(clamp(rem * 0.68, 11, 16));
      ctx.save();
      ctx.setTransform(res, 0, 0, res, 0, 0);
      ctx.font = `500 ${px}px "IBM Plex Mono", monospace`;
      ctx.textBaseline = 'middle';
      for (let i = 0; i < LAYER_SPECS.length; i++) {
        const sp = LAYER_SPECS[i];
        const pt = g.project(...edge(sp), i);
        const dir = sp.side === 'left' ? -1 : 1;
        const isFocused = active === i;
        const dim = active >= 0 && !isFocused;
        const edgePad = Math.round(px * 2.2);
        const tickEnd = sp.side === 'left' ? Math.max(edgePad, pt.x - 14) : Math.min(cssW - edgePad, pt.x + 14);

        ctx.strokeStyle = isFocused ? palette.accent : palette.muted;
        ctx.fillStyle = isFocused ? palette.accent : palette.muted;
        ctx.globalAlpha = tagAlpha * (isFocused ? 1 : dim ? 0.25 : 0.72);
        ctx.lineWidth = isFocused ? 1.25 : 0.9;

        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(tickEnd, pt.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isFocused ? 2.4 : 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = sp.side === 'left' ? 'right' : 'left';
        ctx.fillText(sp.num, tickEnd + dir * 4, pt.y + 0.5);
      }
      ctx.restore();
    }
  }

  // ── Main animation loop ──
  let raf = 0;
  let nap = 0;
  let lastNow = 0;
  let simAcc = 0;
  let steady = false, late = 0, slow = false; // frames one after another, how many came late, and whether that's usual here
  let untilStar = 300 + 1500 * Math.random(), untilOrca = Math.random() < 0.04 ? 120 + 300 * Math.random() : Infinity;

  function renderFrame(dtSim, again = false) {
    const fresh = dtSim > 0 || again || !painted || whole !== (explode < NEAR);
    if (fresh) updateSlices(dtSim);
    if (!fresh && !changed) return;
    changed = false;
    renderDiagram();
  }

  function loop(now) {
    if (!dialog.open || document.hidden) return;
    const ms = lastNow ? Math.min(100, now - lastNow) : 16;
    lastNow = now;
    if (steady && dpr > 1) late = ms > 26 ? late + 1 : Math.max(0, late - 1);
    slow ||= late > 4;

    if (anim) {
      changed = true;
      anim.t += ms;
      if (anim.t >= 0) {
        const u = clamp(anim.t / anim.dur);
        explode = anim.from + (anim.to - anim.from) * anim.ease(u);
        if (u >= 1) {
          explode = anim.to;
          const finished = anim.onDone;
          anim = null;
          if (finished) {
            finished();
            return;
          }
        }
      }
    }

    // Smoothly damp drag angles
    const turn = targetYaw - dragYaw, tip = targetPitch - dragPitch;
    if (turn || tip) {
      const k = Math.abs(turn) + Math.abs(tip) < 0.0004 ? 1 : Math.min(1, ms / 70);
      dragYaw = k === 1 ? targetYaw : dragYaw + turn * k;
      dragPitch = k === 1 ? targetPitch : dragPitch + tip * k;
      changed = true;
    }

    // Advance the real waterfront at its native 15 fps while visible and motion is allowed
    // and every frame while the day runs on or something tapped is moving
    let dtSim = 0;
    if (run) {
      if (runOn(run, s, ms)) run = null;
      buttons[0].note.textContent = LAYER_SPECS[0].note(s);
    }
    if (!still() && !document.hidden) {
      simAcc += ms;
      if (simAcc >= TICK_MS || run || bay.busy()) {
        dtSim = Math.min(3, simAcc / TICK_MS);
        tick += dtSim;
        simAcc = 0;
      }
      // A shooting star on a clear night, and about once in 25 times an orca, as on the home page
      untilStar -= dtSim;
      if (untilStar < 0) { untilStar = 1800 + 1800 * Math.random(); if (showNight(s.p)) bay.star(); }
      untilOrca -= dtSim;
      if (untilOrca < 0 && s.show === null) { untilOrca = Infinity; bay.orca(); }
    }

    // On a computer that's falling behind, it's drawn softer while it moves and sharp once it's at rest
    const want = (slow && (changed || anim || drag || run)) || (big() && anim) ? 1 : dpr;
    if (want !== res) sharpen(want);

    renderFrame(dtSim);
    wake();
  }

  // Every frame while it turns or opens. The rest of the time only the weather moves, 15 times a second
  function wake() {
    steady = !!(changed || anim || drag || run || bay.busy());
    if (steady) raf = requestAnimationFrame(loop);
    else nap = setTimeout(() => { raf = requestAnimationFrame(loop); }, TICK_MS - 9);
  }
  function rest() {
    cancelAnimationFrame(raf);
    clearTimeout(nap);
  }
  function start() {
    rest();
    lastNow = 0;
    steady = false;
    if (!still() && !document.hidden) raf = requestAnimationFrame(loop);
  }

  // ── Pointer drag-to-turn and tap-to-inspect on the canvas ──
  let drag = null;
  let played = false;
  const inside = (e, rect) => { const [x, y] = onPlate(e.clientX - rect.left, e.clientY - rect.top, 2.5); return x >= 0 && x <= W && y >= 0 && y <= LH; };
  // The pointer may already be resting where the diagram opens. Nothing's picked out until it moves
  let rested = null, awake = false;
  const moved = (e) => {
    rested ??= [e.clientX, e.clientY];
    awake ||= Math.hypot(e.clientX - rested[0], e.clientY - rested[1]) > 3;
    return awake;
  };

  // Track drag from anywhere on the canvas; expose current angles on dataset for verification
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || closing) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    start();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startYaw: targetYaw, startPitch: targetPitch, moved: false };
    body.classList.add('is-dragging');
    canvas.setPointerCapture?.(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) {
        drag.moved = true;
        if (hovered !== -1) {
          hovered = -1;
          syncSelectionUI();
        }
      }
      if (drag.moved && explode > 0.25) {
        targetYaw = clamp(drag.startYaw + dx * 0.0032, -14 * Math.PI / 180, 24 * Math.PI / 180);
        targetPitch = clamp(drag.startPitch + dy * 0.0026, -12 * Math.PI / 180, 10 * Math.PI / 180);
        if (still()) {
          dragYaw = targetYaw;
          dragPitch = targetPitch;
          renderDiagram();
        }
      }
      return;
    }

    if (e.pointerType === 'mouse' && moved(e) && !compact && explode > 0.65) {
      const hit = hitLayer(x, y);
      if (hit !== hovered) {
        hovered = hit;
        syncSelectionUI();
        if (still()) renderDiagram();
      }
    }
  });

  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasTap = !drag.moved && e.type === 'pointerup';
    drag = null;
    body.classList.remove('is-dragging');
    if (wasTap) {
      const rect = canvas.getBoundingClientRect();
      played = play(e.clientX - rect.left, e.clientY - rect.top);
      if (played) { start(); return; }
      // Stacked, with less motion, any tap on it is for the time of day
      if (whole) { if (still() && inside(e, rect)) runDay(following(phaseNow())); return; }
      const hit = hitLayer(e.clientX - rect.left, e.clientY - rect.top);
      if (hit === 0 && still() && onPlate(e.clientX - rect.left, e.clientY - rect.top, 0)[1] < 90) runDay(following(phaseNow()));
      else if (hit >= 0) selectLayer(hit);
      else if (selected >= 0) selectLayer(selected);
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => {
    if (hovered !== -1) {
      hovered = -1;
      syncSelectionUI();
      if (still()) renderDiagram();
    }
  });
  canvas.addEventListener('dblclick', () => {
    if (played) return;
    targetYaw = 0;
    targetPitch = 0;
    if (still()) {
      dragYaw = dragPitch = 0;
      renderDiagram();
    }
  });

  // ── Label list interactions ──
  for (let i = 0; i < LAYER_SPECS.length; i++) {
    const { btn } = buttons[i];
    btn.addEventListener('click', () => selectLayer(i));
    btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !awake || compact || explode < 0.65) return;
      hovered = i;
      syncSelectionUI();
      if (still()) renderDiagram();
    });
    btn.addEventListener('pointerleave', () => {
      if (hovered === i) {
        hovered = -1;
        syncSelectionUI();
        if (still()) renderDiagram();
      }
    });
    btn.addEventListener('focus', () => {
      if (!compact) {
        hovered = i;
        syncSelectionUI();
        if (still()) renderDiagram();
      }
    });
    btn.addEventListener('blur', () => {
      if (hovered === i) {
        hovered = -1;
        syncSelectionUI();
        if (still()) renderDiagram();
      }
    });
  }

  toggleBtn.addEventListener('click', () => setExploded(!wantExploded));
  dayBtn.addEventListener('click', () => runDay(following(phaseNow())));

  // ── Closing (collapses cleanly back together first when motion is enabled) ──
  function finishClose() {
    if (!dialog.isConnected) return;
    rest();
    clearInterval(minute);
    clearTimeout(back);
    for (const [on, name] of SKY_NEWS) on.removeEventListener(name, followSky);
    window.removeEventListener('popstate', finishClose);
    forced.removeEventListener('change', onTheme);
    ro.disconnect();
    themeObs.disconnect();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    reducedMotion.removeEventListener?.('change', onMotionChange);
    if (dialog.open) dialog.close();
    dialog.remove();
    activeCleanup = null;
    coverSky(false);
    if (from?.isConnected) {
      if (coarsePointer.matches && from.matches('.terminal-hidden-input')) {
        // Not the input, which would bring the keyboard up over what they came back to
        (document.querySelector('#shade .termTop button') ?? document.querySelector('.terminal-history'))?.focus({ preventScroll: true });
      } else {
        from.focus({ preventScroll: true });
      }
    }
  }

  function requestClose() {
    if (closing) {
      finishClose();
      return;
    }
    if (still() || explode < 0.05) {
      finishClose();
      return;
    }
    closing = true;
    selected = -1;
    hovered = -1;
    targetYaw = 0;
    targetPitch = 0;
    syncSelectionUI();
    anim = { from: explode, to: 0, t: 0, dur: Math.max(160, Math.round(400 * explode)), ease: easeInOutCubic, onDone: finishClose };
  }

  closeBtn.addEventListener('click', requestClose);
  // However it closes, it can be opened again
  dialog.addEventListener('close', finishClose);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    requestClose();
  });

  // ── Keyboard controls inside the modal ──
  dialog.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '6') {
      e.preventDefault();
      selectLayer(Number(e.key) - 1);
      return;
    }
    if (e.key === '0') {
      e.preventDefault();
      if (selected >= 0) selectLayer(selected);
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const stepDir = e.key === 'ArrowUp' ? 1 : -1;
      const next = selected < 0 ? (stepDir > 0 ? 0 : LAYER_SPECS.length - 1) : (selected + stepDir + LAYER_SPECS.length) % LAYER_SPECS.length;
      selected = next;
      if (!wantExploded) setExploded(true, false);
      syncSelectionUI();
      buttons[next].btn.focus({ preventScroll: true });
      if (compact) { const { btn } = buttons[next]; btn.scrollIntoView({ block: btn.offsetHeight > list.parentElement.clientHeight ? 'start' : 'nearest' }); }
      const sp = LAYER_SPECS[next];
      announce(`Showing layer ${sp.num}, ${sp.name}. ${sp.note({ ...s, ...snap.climate })}`);
      if (still()) renderDiagram();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      targetYaw = clamp(targetYaw + (e.key === 'ArrowLeft' ? -6 : 6) * Math.PI / 180, -14 * Math.PI / 180, 24 * Math.PI / 180);
      if (still()) { dragYaw = targetYaw; renderDiagram(); }
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      targetYaw = 0;
      targetPitch = 0;
      if (still()) { dragYaw = dragPitch = 0; renderDiagram(); }
      return;
    }
    if (e.key === 't' || e.key === 'T') {
      e.preventDefault();
      runDay(following(phaseNow()));
      return;
    }
    if (e.key === 's' || e.key === 'S' || (e.key === ' ' && !e.target.closest('button'))) {
      e.preventDefault();
      setExploded(!wantExploded);
    }
  });

  // ── Respond to resize, theme and motion changes ──
  // A new size can empty the plates, and with less motion no frame comes along to paint them again
  const onResize = () => {
    measureStage();
    changed = true;
    renderFrame(0);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(stage);
  window.addEventListener('resize', onResize);

  const onTheme = () => {
    readColors();
    renderFrame(0, true);
  };
  const themeObs = new MutationObserver(onTheme);
  forced.addEventListener('change', onTheme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const onVisibility = () => { if (document.hidden) rest(); else { followSky(); start(); } };
  document.addEventListener('visibilitychange', onVisibility);

  const onMotionChange = () => {
    // Asked for less motion halfway out of the door
    if (still() && closing) return finishClose();
    if (still()) {
      rest();
      explode = wantExploded ? 1 : 0;
      dragYaw = targetYaw;
      dragPitch = targetPitch;
      anim = null;
      if (run) { runOn(run, s, run.ms); run = null; writeWords(); }
      renderFrame(0, true);
    } else start();
  };
  reducedMotion.addEventListener?.('change', onMotionChange);

  const SKY_NEWS = [[document, 'weather:now'], [document, 'light:changed'], [document, 'races:loaded'], [document, 'needle:here']];
  for (const [on, name] of SKY_NEWS) on.addEventListener(name, followSky);
  const minute = setInterval(followSky, 30000);
  window.addEventListener('popstate', finishClose);

  // Initial measure & paint
  measureStage();
  renderFrame(0, true);
  coverSky(true);
  // Only the home page asks for the weather by itself
  if (!weatherNow()) fetchWeather().then(setWeatherNow, () => { /* clear skies, then */ });
  announce(`Seattle waterfront pulled apart into six layers, ${moodOf()}.`);
  dialog.focus({ preventScroll: true });
  start();

  activeCleanup = finishClose;
}
