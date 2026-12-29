// ─── `layers`: pull the Seattle waterfront apart into its six painted layers ───
//
// Uses the real renderer from waterfront.js with the light and weather of right now. Each layer
// renders onto its own 520×128 canvas and projects orthographically into an exploded axonometric
// stack, with vertical alignment lines, thin leader lines and Plex Mono notes.

import { createBay } from './waterfront.js';
import { skySnapshot, SKY_LABELS } from './sky.js';
import { live } from './climate.js';
import { clamp, smooth } from './pixels.js';
import { reducedMotion, coarsePointer } from './util.js';

const LW = 520;
const LH = 128;
const TICK_MS = 1000 / 15;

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

// Paint order from back (0) to front (5). Anchors sit on alternating outer edges in layer coordinates.
const LAYER_SPECS = [
  {
    id: 'sky',
    num: '01',
    name: 'Sky',
    side: 'right',
    anchor: [LW / 2, -24],
    note: () => 'SunCalc tracks Seattle’s real sun and moon phase. One number from 0 to 4 blends every color across the day.',
  },
  {
    id: 'clouds',
    num: '02',
    name: 'Clouds',
    side: 'left',
    anchor: [-LW / 2, -24],
    note: () => '672px strips of cumulus, overcast and mist drifting at layered wind speeds so they wrap without a seam.',
  },
  {
    id: 'land',
    num: '03',
    name: 'Land and city',
    side: 'right',
    anchor: [LW / 2, -2],
    note: () => 'Rainier melts through summer, the Great Wheel turns and each seeded window lights up at its own dusk threshold.',
  },
  {
    id: 'water',
    num: '04',
    name: 'Water',
    side: 'left',
    anchor: [-LW / 2, 34],
    note: () => '32 rows of Elliott Bay, flipping the sky and skyline row by row. Wind shifts it from glass to chop and whitecaps.',
  },
  {
    id: 'trees',
    num: '05',
    name: 'Trees',
    side: 'right',
    anchor: [LW / 2, 12],
    note: () => 'Firs cut into three horizontal bands that lean in the wind. Cherry, plum and maples follow the day of the year.',
  },
  {
    id: 'path',
    num: '06',
    name: 'Path and rider',
    side: 'left',
    anchor: [-LW / 2, 42],
    note: (s) => {
      const who = s.outing?.sport === 'run'
        ? (s.outing.friends ? 'Me and friends on a run' : 'Me on a Sunday run')
        : (s.outing?.friends ? 'Me and friends on bikes' : 'Me on drop bars');
      return `${who}, railing posts every 15px and two lamps. Rain adds puddles, snow keeps a tire track.`;
    },
  },
];

// Plain text for pipes (`layers | grep water`)
export function layersText() {
  const { sky } = skySnapshot();
  return [...LAYER_SPECS].reverse().map((l) => `${l.num}  ${l.name.toLowerCase().padEnd(16)} ${l.note(sky)}`).join('\n');
}

const makeCanvas = (w = LW, h = LH) => Object.assign(document.createElement('canvas'), { width: w, height: h });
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
  const snap = skySnapshot();
  const s = { ...snap.sky };
  const climate = snap.climate;
  let tick = snap.tick;

  // Offscreen bay and the six real layer canvases
  const host = makeCanvas(LW, LH);
  const bay = createBay(host);
  bay.size(LW);
  const split = Object.fromEntries(LAYER_SPECS.map((l) => [l.id, makeCanvas(LW, LH)]));

  const phaseWord = SKY_LABELS[snap.phase] ?? snap.phase ?? 'midday';
  const weatherWord = WEATHER_WORD[snap.weather] ?? 'clear';
  const moodLine = `${phaseWord}, ${weatherWord}`;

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
  meta.textContent = moodLine;
  heading.append(title, meta);

  const actions = document.createElement('div');
  actions.className = 'layers-actions';
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'layers-btn';
  toggleBtn.textContent = 'Stack';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'layers-close';
  closeBtn.setAttribute('aria-label', 'Close layers');
  closeBtn.textContent = '×';
  actions.append(toggleBtn, closeBtn);
  top.append(heading, actions);

  const summary = document.createElement('p');
  summary.id = 'layers-summary';
  summary.className = 'sr-only';
  summary.textContent = `Six painted layers of the Seattle waterfront at ${moodLine}, ordered from front to back. Choose a layer to inspect it on its own, or stack them back into one picture.`;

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
    note.textContent = spec.note(s);

    btn.append(head, note);
    li.append(btn);
    list.append(li);
    buttons[i] = { li, btn, spec };
  }

  body.append(stage, list);
  dialog.append(top, summary, status, body);
  document.body.append(dialog);
  dialog.showModal();

  // ── Theme colors read from live CSS tokens ──
  let palette = {};
  function readColors() {
    const cs = getComputedStyle(dialog);
    palette = {
      bg: cs.getPropertyValue('--bg').trim() || '#fff',
      ink: cs.getPropertyValue('--ink').trim() || '#1a1a1a',
      muted: cs.getPropertyValue('--muted').trim() || '#5c5c5c',
      line: cs.getPropertyValue('--line').trim() || '#e2e2e5',
      accent: cs.getPropertyValue('--accent').trim() || '#137a38',
      dark: document.documentElement.dataset.theme === 'dark',
    };
    s.dark = palette.dark;
  }
  readColors();

  // Detect compact layout from actual root rem size so 200% text scaling also switches cleanly
  const isCompact = () => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return window.innerWidth < 60 * rem || window.innerHeight < 38 * rem;
  };
  let compact = isCompact();

  // ── Interactive & animation state ──
  const still = () => reducedMotion.matches;
  let explode = still() ? 1 : 0;
  let anim = still() ? null : { from: 0, to: 1, t: -220, dur: 920, ease: easeOutCubic };
  let closing = false;
  let wantExploded = true;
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
  }

  function selectLayer(i, shouldAnnounce = true) {
    selected = selected === i ? -1 : i;
    if (selected >= 0 && !wantExploded) setExploded(true, false);
    syncSelectionUI();
    if (!shouldAnnounce) return;
    if (selected >= 0) {
      const sp = LAYER_SPECS[selected];
      announce(`Showing layer ${sp.num}, ${sp.name}. ${sp.note(s)}`);
    } else {
      announce('Showing all six layers.');
    }
  }

  function setExploded(next, shouldAnnounce = true) {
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
    }
    if (shouldAnnounce) announce(next ? 'Pulled apart into six layers.' : 'Stacked into one picture.');
  }

  // ── Canvas sizing & layout geometry ──
  const ctx = canvas.getContext('2d');
  let cssW = 0, cssH = 0, dpr = 1;
  let geom = null;

  function measureStage() {
    compact = isCompact();
    dialog.classList.toggle('layers-compact', compact);
    const rect = stage.getBoundingClientRect();
    cssW = Math.max(260, Math.round(rect.width));
    cssH = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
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
    const stackW = LW * Math.abs(Math.cos(maxYaw)) + LH * Math.abs(Math.sin(maxYaw));
    const celH = (LW * Math.abs(Math.sin(maxYaw)) + LH * Math.abs(Math.cos(maxYaw))) * Math.cos(maxPitch);
    const stackH = celH + 5 * BASE_STEP;

    // Reserve clean side columns for leader lines + Plex Mono labels on desktop, or small 01..06 ticks on phones
    const sideReserve = compact ? 82 : Math.min(540, Math.max(400, cssW * 0.4));
    const padY = compact ? 28 : 54;
    const availW = Math.max(180, cssW - sideReserve);
    const availH = Math.max(180, cssH - padY * 2);

    const explodedScale = Math.min(availW / stackW, availH / stackH, compact ? 0.95 : 1.12);
    // Snap flat scale to whole device pixels when >= 1x; let phones fill their width cleanly
    const rawFlat = Math.min((cssW - (compact ? 24 : 96)) / LW, (cssH - 64) / LH, compact ? 1.15 : 2);
    const flatScale = rawFlat >= 1 ? Math.floor(rawFlat * dpr) / dpr : rawFlat;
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
      ox: cx - a * (LW / 2) - c * (LH / 2),
      oy: cy + scale * (2.5 - i) * step - b * (LW / 2) - d * (LH / 2),
    });

    return { e, yaw, pitch, step, scale, cx, cy, a, b, c, d, stackW, project, layerTransform };
  }

  function hitLayer(x, y) {
    if (!geom || explode < 0.15) return -1;
    const { a, b, c, d } = geom;
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-6) return -1;
    for (let i = LAYER_SPECS.length - 1; i >= 0; i--) {
      const { ox, oy } = geom.layerTransform(i);
      const px = (d * (x - ox) - c * (y - oy)) / det;
      const py = (-b * (x - ox) + a * (y - oy)) / det;
      if (px >= -6 && px <= LW + 6 && py >= -6 && py <= LH + 6) return i;
    }
    return -1;
  }

  // Paint the live 6 waterfront slices onto their offscreen canvases
  let lastPaintTick = -1;
  function updateSlices(dt) {
    s.still = still();
    Object.assign(s, live(climate, tick, sunLow(s.p)));
    bay.draw(s, tick, dt, split);
    lastPaintTick = tick;
  }

  // Position desktop HTML labels cleanly outside the diagram so leader lines connect without overlap
  function layoutDesktopLabels(g) {
    const labelAlpha = smooth((g.e - 0.42) / 0.46);
    if (compact) {
      list.style.opacity = '';
      list.classList.remove('is-hidden');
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
    list.classList.toggle('is-hidden', labelAlpha <= 0.35);

    const halfStack = (g.stackW * g.scale) / 2;
    const leadGap = clamp(cssW * 0.028, 22, 48);
    const margin = clamp(cssW * 0.022, 16, 44);
    const colW = clamp(cssW / 2 - halfStack - leadGap - margin, 195, 255);
    const leftOuterX = Math.max(margin, g.cx - halfStack - leadGap - colW);
    const rightOuterX = Math.min(cssW - margin - colW, g.cx + halfStack + leadGap);
    const leftTipX = leftOuterX + colW + 4;
    const rightTipX = rightOuterX - 4;

    // Group labels by side and separate vertically so they never touch even when turned
    const targets = new Array(LAYER_SPECS.length);
    for (const side of ['left', 'right']) {
      const indices = LAYER_SPECS
        .map((sp, i) => ({ sp, i, pt: g.project(sp.anchor[0], sp.anchor[1], i) }))
        .filter((x) => x.sp.side === side)
        .sort((a, b) => a.pt.y - b.pt.y);

      const minGap = 104;
      const ys = indices.map((x) => x.pt.y);
      for (let k = 1; k < ys.length; k++) {
        if (ys[k] - ys[k - 1] < minGap) ys[k] = ys[k - 1] + minGap;
      }
      const bottomLimit = cssH - 88;
      if (ys.at(-1) > bottomLimit) {
        const shift = ys.at(-1) - bottomLimit;
        for (let k = 0; k < ys.length; k++) ys[k] -= shift;
      }
      const topLimit = 36;
      if (ys[0] < topLimit) {
        const shift = topLimit - ys[0];
        for (let k = 0; k < ys.length; k++) ys[k] += shift;
      }

      // Anchor each label so the leader line points directly at the headline row, with the note hanging beneath
      const headOffset = 14;
      indices.forEach((item, k) => {
        const ly = Math.round(ys[k]);
        const { li } = buttons[item.i];
        li.style.width = `${Math.round(colW)}px`;
        li.style.left = `${Math.round(side === 'left' ? leftOuterX : rightOuterX)}px`;
        li.style.top = `${ly - headOffset}px`;
        li.style.transform = '';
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
    const desktopInfo = layoutDesktopLabels(g);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // 1. Vertical dashed registration lines linking the 4 corners from bottom (Sky) to top (Path)
    if (g.e > 0.04) {
      const corners = [[-LW / 2, -LH / 2], [LW / 2, -LH / 2], [LW / 2, LH / 2], [-LW / 2, LH / 2]];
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
      layerAlpha[i] = still() ? targetA : layerAlpha[i] + (targetA - layerAlpha[i]) * 0.22;
      const isFocused = active === i;

      const { a, b, c, d, ox, oy } = g.layerTransform(i);

      // Subtle flat cel sheet & crisp hairline border so transparent layers read as distinct plates
      if (frameAlpha > 0.01) {
        const tl = g.project(-LW / 2, -LH / 2, i);
        const tr = g.project(LW / 2, -LH / 2, i);
        const br = g.project(LW / 2, LH / 2, i);
        const bl = g.project(-LW / 2, LH / 2, i);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();

        // Bare whisper of flat tint on the cel (never a gradient or blur)
        ctx.fillStyle = palette.ink;
        ctx.globalAlpha = (palette.dark ? 0.055 : 0.022) * frameAlpha * layerAlpha[i];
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
      ctx.setTransform(dpr * a, dpr * b, dpr * c, dpr * d, dpr * ox, dpr * oy);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = layerAlpha[i];
      ctx.drawImage(split[LAYER_SPECS[i].id], 0, 0);
      ctx.restore();
    }

    // 3. Thin leader lines & terminal dots
    if (desktopInfo && desktopInfo.labelAlpha > 0.02) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const px = Math.round(clamp(rem * 0.68, 11, 16));
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 ${px}px "IBM Plex Mono", monospace`;
      ctx.textBaseline = 'middle';
      for (let i = 0; i < LAYER_SPECS.length; i++) {
        const sp = LAYER_SPECS[i];
        const pt = g.project(sp.anchor[0], sp.anchor[1], i);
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
  let lastNow = 0;
  let simAcc = 0;

  function renderFrame(dtSim) {
    if (dtSim > 0 || lastPaintTick < 0) updateSlices(dtSim);
    renderDiagram();
  }

  function loop(now) {
    if (!dialog.open) return;
    const ms = lastNow ? Math.min(100, now - lastNow) : 16;
    lastNow = now;

    if (anim) {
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
    dragYaw += (targetYaw - dragYaw) * Math.min(1, ms / 70);
    dragPitch += (targetPitch - dragPitch) * Math.min(1, ms / 70);

    // Advance the real waterfront at its native 15 fps while visible and motion is allowed
    let dtSim = 0;
    if (!still() && !document.hidden) {
      simAcc += ms;
      if (simAcc >= TICK_MS) {
        dtSim = Math.min(3, simAcc / TICK_MS);
        tick += dtSim;
        simAcc %= TICK_MS;
      }
    }

    renderFrame(dtSim);
    raf = requestAnimationFrame(loop);
  }

  // ── Pointer drag-to-turn and tap-to-inspect on the canvas ──
  let drag = null;

  // Track drag from anywhere on the canvas; expose current angles on dataset for verification
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || closing) return;
    if (e.pointerType === 'mouse') e.preventDefault();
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

    if (e.pointerType === 'mouse' && !compact && explode > 0.65) {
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
    const wasTap = !drag.moved;
    drag = null;
    body.classList.remove('is-dragging');
    if (wasTap) {
      const rect = canvas.getBoundingClientRect();
      const hit = hitLayer(e.clientX - rect.left, e.clientY - rect.top);
      if (hit >= 0) selectLayer(hit);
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
      if (e.pointerType !== 'mouse' || compact || explode < 0.65) return;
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

  // ── Closing (collapses cleanly back together first when motion is enabled) ──
  function finishClose() {
    if (!dialog.isConnected) return;
    cancelAnimationFrame(raf);
    ro.disconnect();
    themeObs.disconnect();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    reducedMotion.removeEventListener?.('change', onMotionChange);
    dialog.close();
    dialog.remove();
    activeCleanup = null;
    if (from?.isConnected) {
      if (coarsePointer.matches && from.matches('.terminal-hidden-input')) {
        document.querySelector('#shade .termTop button')?.focus({ preventScroll: true });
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
      const sp = LAYER_SPECS[next];
      announce(`Showing layer ${sp.num}, ${sp.name}. ${sp.note(s)}`);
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
    if ((e.key === ' ' || e.key === 's' || e.key === 'S') && !e.target.closest('button')) {
      e.preventDefault();
      setExploded(!wantExploded);
    }
  });

  // ── Respond to resize, theme and motion changes ──
  const onResize = () => {
    measureStage();
    renderDiagram();
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(stage);
  window.addEventListener('resize', onResize);

  const themeObs = new MutationObserver(() => {
    readColors();
    renderFrame(0);
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const onVisibility = () => { if (!document.hidden) lastNow = 0; };
  document.addEventListener('visibilitychange', onVisibility);

  const onMotionChange = () => {
    if (still()) {
      cancelAnimationFrame(raf);
      explode = wantExploded ? 1 : 0;
      anim = null;
      renderFrame(0);
    } else {
      lastNow = 0;
      raf = requestAnimationFrame(loop);
    }
  };
  reducedMotion.addEventListener?.('change', onMotionChange);

  // Initial measure & paint
  measureStage();
  renderFrame(0);
  announce(`Seattle waterfront pulled apart into six layers, ${moodLine}.`);
  dialog.focus({ preventScroll: true });
  if (!still()) raf = requestAnimationFrame(loop);

  activeCleanup = finishClose;
}
