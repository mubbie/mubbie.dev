// ─── The photo keeps the season ───
//
// Snow, cherry petals, swallowtails and dandelion seeds, or maple leaves settle on the photo, by
// Seattle's date.
// They come on and thin out over weeks, with a bare photo in between, drift with the wind Seattle
// has right now. When it's really snowing there, in any month, there's a lot more snow. A cursor
// or a finger brushes them off, and more come down.
//
// It's all drawn on one canvas inside the figure, so it tilts with the print. The canvas takes
// no clicks and screen readers skip it. Nothing runs while the photo is off screen, the tab is
// hidden, motion is paused, or the visitor asked for less of it (then what settled just lies there).

import { motion, reducedMotion } from './util.js';
import { weatherNow } from './weather.js';
import { whileOpen } from './while-open.js';
import { butterfly, drawButterfly, leafSprites, petalSprites } from './season-art.js';

// When each season starts to show, is all there, starts to go, and is gone. Month and day, in Seattle
const CALENDAR = [
  ['winter', '12-01', '12-14', '02-08', '02-26'],
  ['spring', '03-12', '03-24', '04-14', '05-06'],
  ['summer', '05-26', '05-27', '09-05', '09-06'],
  ['fall', '09-22', '10-14', '11-08', '11-26'],
];
const LEAST = 0.3; // how much there is on a season's first and last day
const dayOf = (md) => Date.UTC(2027, md.slice(0, 2) - 1, md.slice(3)) / 864e5 - Date.UTC(2027, 0, 1) / 864e5;

// What's on the photo on a date ('2027-10-20'): { kind, amount } or null. Snow outside wins, and
// brings much more of it
export function seasonOn(iso, snowing = false) {
  if (snowing) return { kind: 'winter', amount: 1, much: 1 };
  const md = iso.slice(5) === '02-29' ? '02-28' : iso.slice(5);
  for (const [kind, ...edges] of CALENDAR) {
    const [from, full, wane, gone] = edges.map(dayOf);
    // Counted from the first day, so winter runs through New Year
    const since = (x) => (x - from + 365) % 365;
    const at = since(dayOf(md));
    if (at >= since(gone)) continue;
    const share = Math.min(1, at / since(full), (since(gone) - at) / (since(gone) - since(wane)));
    return { kind, amount: Math.round((LEAST + (1 - LEAST) * Math.max(0, share)) * 100) / 100 };
  }
  return null;
}

// Seattle's wind as a push across the photo, -1 to 1: a west wind blows to the right
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export function pushOf(weather) {
  const from = POINTS.indexOf(String(weather?.wind ?? '').split(' ')[0]);
  if (from < 0) return 0;
  return -Math.sin((from / 16) * 2 * Math.PI) * Math.min(1, (weather.windMph || 0) / 25);
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Room for the canvas to the right of the print. It stops at the edge of the screen, tilt and all,
// since going past it would make the whole page wider
const around = (fig) => (fig.offsetWidth >= 200 ? 104 : innerWidth < 900 ? 46 : 88);
function roomRight(fig) {
  const r = fig.getBoundingClientRect();
  const corner = (fig.offsetHeight / 2 + around(fig)) * 0.08;
  return Math.floor(clamp(document.documentElement.clientWidth - (r.left + r.right) / 2 - corner - fig.offsetWidth / 2 - 1, -8, around(fig)));
}

const LOST = 1.35; // seconds a brushed piece stays in the air, at most

export function dress(fig, { kind, amount = 1, much = 0, seed = 1, wind = () => 0, still = () => false }) {
  let s = (seed % 2147483646) + 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + rnd() * (b - a);
  const by = (usual, most) => usual + (most - usual) * much; // much: 0 is a usual day, 1 is a lot
  for (let i = 0; i < 5; i++) rnd(); // seeds a day apart start out alike

  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return null;
  const W = fig.offsetWidth;
  const H = fig.offsetHeight;
  const S = W / 272; // everything was drawn on a print 272 wide
  const small = W < 200;
  const ratio = devicePixelRatio || 1;
  const dpr = ratio < 2 ? ratio * 1.5 : Math.min(3, ratio);
  const P = around(fig); // room around the print
  const right = roomRight(fig);
  const across = W + P + right;
  canvas.className = 'season';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(across * dpr);
  canvas.height = Math.round((H + 2 * P) * dpr);
  Object.assign(canvas.style, { left: `${-P}px`, top: `${-P}px`, width: `${across}px`, height: `${H + 2 * P}px` });
  fig.append(canvas);

  const layer = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * dpr), height: Math.ceil(h * dpr) });
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    return [c, x];
  };

  // The tape sticks up past the print's top edge, at an angle. All of it is read from the page's
  // own styles, so the two always agree
  const angle = (style) => { const m = new DOMMatrix(style.transform === 'none' ? undefined : style.transform); return Math.atan2(m.b, m.a); };
  const tape = getComputedStyle(fig, '::before');
  const [tapeW, tapeH, tapeTop, tapeTilt] = [parseFloat(tape.width) || 0, parseFloat(tape.height) || 0, parseFloat(tape.top) || 0, angle(tape)];
  const tapeHalf = (tapeW / 2) * Math.cos(tapeTilt);
  // How high things rest at x along the top: 0 is the print's edge, less is higher
  const ledge = (x) => {
    const c = x - W / 2;
    if (Math.abs(c) > tapeHalf + 0.5) return 0;
    return Math.min(0, tapeTop + tapeH / 2 - tapeH / 2 / Math.cos(tapeTilt) + c * Math.tan(tapeTilt));
  };

  // Fades out towards the canvas's edges, and in front of the face
  // (on a phone the name is right beside it, so hardly past its left side)
  const phone = P < 80;
  const edge = (x, y) => clamp(Math.min(x + (phone ? 14 : P), W + right - x, y + P, H + P - y) / (phone ? 18 : 54));
  const face = (x, y) => {
    const d = Math.hypot((x - 133 * S) / (84 * S), (y - 158 * S) / (104 * S));
    return d >= 1.12 ? 1 : d <= 0.8 ? 0.12 : 0.12 + (0.88 * (d - 0.8)) / 0.32;
  };

  let tilt = angle(getComputedStyle(fig));
  let dark = false;
  let t = 0;
  let asked = -9;
  let push = 0;
  let air = [];
  // The theme, the print's tilt (it straightens under a cursor) and the wind, looked up once a second
  function look() {
    asked = t;
    dark = document.documentElement.dataset.theme === 'dark';
    tilt = angle(getComputedStyle(fig));
    push = clamp(wind(), -1, 1);
  }

  // ── Winter: a drift along the top edge, and a little frost in the corners ──
  const N = Math.round(W);
  const depth = new Float32Array(N);
  const goal = new Float32Array(N);
  const wintry = kind === 'winter';
  const [snowLayer, snowX] = wintry ? layer(W + 8, 100) : [];
  const [frostLayer, frostX] = wintry ? layer(W, H) : [];
  const [heapLayer, heapX] = wintry ? layer(W, H) : [];
  const [shadeLayer, shadeX] = wintry ? layer(W, H) : [];
  let grains = [];
  const pad = parseFloat(getComputedStyle(fig).paddingLeft) || 0;
  const box = { x: pad, y: pad, w: W - 2 * pad, h: (W - 2 * pad) * 1.25 }; // the picture inside the print
  let snowStale = true;
  let frostStale = true;
  let regrown = false;
  let painted = 0;
  function winter() {
    const waves = [[0.021, between(0, 6), 0.5], [0.047, between(0, 6), 0.28], [0.11, between(0, 6), 0.14], [0.23, between(0, 6), 0.05]];
    for (let i = 0; i < N; i++) {
      const u = i / S;
      const fromEnd = Math.min(u, 272 - u);
      const c = Math.abs(i - W / 2);
      const step = Math.abs(c - tapeHalf) / S; // thinner where the tape makes a step
      let h = by(15, 23) + by(6, 8.5) * waves.reduce((sum, [f, p, k]) => sum + Math.sin(u * f + p) * k, 0);
      h *= Math.min(1, Math.sqrt(fromEnd / by(24, 32))) * (0.35 + 0.65 * amount); // a dusting still shows on a white page
      if (step < 20) h *= 0.5 + 0.5 * (step / 20) ** 0.6;
      if (c < tapeHalf + 1) h *= 0.62 * Math.min(1, Math.sqrt(Math.max(0, tapeHalf - c) / S / 12));
      goal[i] = depth[i] = Math.max(0, h * S * (small ? 1.15 : 1));
    }
    // Snow blown in around the picture's own edges, deepest in the corners
    const wave = (u, p) => 0.62 + 0.38 * Math.sin(u * 0.045 + p) * Math.sin(u * 0.019 + p * 2) + 0.18 * Math.sin(u * 0.13 + p);
    const phase = [0, 1, 2, 3].map(() => between(0, 6));
    const deep = by(1, 1.7) * (0.45 + 0.55 * amount);
    const n = Math.round((small ? 620 : 1900) * by(1, 1.7) * amount);
    // First the lumps, sitting half on the white border, then the fine grains blown further in
    const uneven = (u, p) => 0.5 + 0.42 * Math.sin(u * 0.052 + p) + 0.3 * Math.sin(u * 0.021 + p * 3) + 0.16 * Math.sin(u * 0.17 + p * 5);
    // put() takes how far along the edge and how far in; ends() thins a bank out, 1 is all of it
    const lumps = (length, put, { width, corner, floor = 0, p, spill = 1.2, ends = () => 1 }) => {
      const long = length / S;
      for (let u = 0; u < long; u += 1.3) {
        const heaped = corner[0] * Math.exp(-((u / 30) ** 1.3)) + corner[1] * Math.exp(-(((long - u) / 30) ** 1.3));
        const d = deep * (width * Math.max(floor, uneven(u, p)) + heaped) * clamp(ends(u)) ** 0.7;
        if (d < 0.9) continue;
        for (let k = 0; k < 2; k++) {
          const z = Math.max(0.7, d * between(0.36, 0.66));
          const [x, y] = put(u + between(-1, 1), (d - z) * between(0.35, 1) - spill * Math.min(1, d / 4));
          grains.push({ x, y, r: z * S, a: 1, on: true, off: 0, lump: true });
        }
      }
    };
    const [right, foot] = [box.x + box.w, box.y + box.h];
    lumps(box.h, (u, d) => [box.x + d * S, box.y + u * S], { width: 2.9, corner: [5, 7], p: phase[0] });
    lumps(box.h, (u, d) => [right - d * S, box.y + u * S], { width: 2.6, corner: [6, 0], p: phase[1], ends: (u) => (box.h / S - 46 - u) / 60 });
    lumps(box.w, (u, d) => [box.x + u * S, box.y + d * S], { width: 3, corner: [4, 5], floor: 0.35, p: phase[2], ends: (u) => (Math.abs(u * S + box.x - W / 2) - tapeHalf - 5) / S / 16 });
    lumps(box.w, (u, d) => [box.x + u * S, foot - d * S], { width: 5, corner: [9, 0], floor: 0.5, p: phase[3], spill: 0.4, ends: (u) => (106 - u) / 62 });
    const least = grains.length;
    for (let i = 0; i < n * 14 && grains.length < least + n; i++) {
      // Two tries in three hug an edge, where most of it is
      let x = between(box.x, box.x + box.w);
      let y = between(box.y, box.y + box.h);
      const hug = rnd() ** 2 * 34 * S;
      const side = Math.floor(rnd() * 6);
      if (side === 0) x = box.x + hug;
      else if (side === 1) x = box.x + box.w - hug;
      else if (side === 2) y = box.y + hug;
      else if (side === 3) y = box.y + box.h - hug;
      const [l, r, u, d] = [(x - box.x) / S, (box.x + box.w - x) / S, (y - box.y) / S, (box.y + box.h - y) / S];
      const bank = (dist, width, along, p) => Math.exp(-((dist / (width * deep * wave(along, p))) ** 1.4));
      const corner = (a, c, size) => Math.exp(-((Math.hypot(a, c) / (size * deep)) ** 1.6));
      let there = Math.min(1, bank(l, 9, u, phase[0]) + bank(r, 8, u, phase[1]) + bank(u, 9, l, phase[2]) + bank(d, 13, l, phase[3])
        + corner(l, u, 30) + corner(r, u, 34) + corner(l, d, 36) + corner(r, d, 18) * 0.6);
      // Lighter behind the signature, so it still reads
      if (l > 88 && d < 34) there *= 0.3;
      const taped = Math.abs(x - W / 2) < tapeHalf + 4 && y < ledge(x) + tapeH + 5 * S;
      if (taped || rnd() > there) continue;
      const z = Math.sqrt(S);
      grains.push({ x, y, r: Math.max(0.35, (between(0.3, 0.75) + there ** 2 * between(0, 0.6)) * z), a: Math.min(0.95, between(0.2, 0.5) + there ** 2 * 0.5), on: true, off: 0 });
    }
  }
  function paintFrost() {
    const spot = (x, q) => { x.globalAlpha = q.a; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.fill(); };
    heapX.clearRect(0, 0, W, H);
    frostX.clearRect(0, 0, W, H);
    heapX.fillStyle = frostX.fillStyle = '#fff';
    for (const q of grains) if (q.on) spot(q.lump ? heapX : frostX, q);
    // Lit from above, like the drift on top: blue along the lower edge of every lump, white over it
    const put = (y, colour, blur) => {
      frostX.save();
      frostX.shadowColor = colour;
      frostX.shadowBlur = blur * dpr * S;
      frostX.shadowOffsetX = 0.3 * dpr * S;
      frostX.shadowOffsetY = y * dpr * S;
      frostX.globalAlpha = 1;
      frostX.drawImage(heapLayer, 0, 0, W, H);
      frostX.restore();
    };
    put(2, 'rgba(32,52,88,.42)', 4);
    put(1, '#a9c0da', 1.2);
    frostX.drawImage(lumps3d(), 0, 0, W, H);
    frostStale = false;
    painted = t;
  }
  // The lumps with their own soft shading: the shape again, a little higher, over a pale blue one
  function lumps3d() {
    shadeX.save();
    shadeX.globalCompositeOperation = 'copy';
    shadeX.drawImage(heapLayer, 0, 0, W, H);
    shadeX.globalCompositeOperation = 'source-atop';
    shadeX.fillStyle = '#d3e1f0';
    shadeX.fillRect(0, 0, W, H);
    shadeX.shadowColor = '#fff';
    shadeX.shadowBlur = 2.2 * dpr * S;
    // Only the shadow lands here: the shape itself is drawn far off to the side
    shadeX.shadowOffsetX = 4000 * dpr;
    shadeX.shadowOffsetY = -1.7 * dpr * S;
    shadeX.drawImage(heapLayer, -4000, 0, W, H);
    shadeX.drawImage(heapLayer, -4000, 0, W, H);
    shadeX.restore();
    return shadeLayer;
  }
  const UP = 76; // the drift's layer starts this far above the print
  function paintSnow() {
    const x = snowX;
    x.setTransform(dpr, 0, 0, dpr, 4 * dpr, UP * dpr);
    x.clearRect(-4, -UP, W + 8, 100);
    // In runs, so a brushed gap is a real gap
    for (let i = 0; i < N; i++) {
      if (depth[i] < 0.7) continue;
      let j = i;
      while (j < N && depth[j] >= 0.7 && (j === i || Math.abs(ledge(j) - ledge(j - 1)) < 1.5)) j++;
      const under = (k) => ledge(k) + Math.min((1.8 + 1.3 * Math.sin((k / S) * 0.09) * Math.sin((k / S) * 0.037 + 1)) * S, depth[k] * 0.25);
      const outline = () => {
        x.beginPath();
        x.moveTo(i, under(i));
        for (let k = i; k < j; k++) x.lineTo(k, ledge(k) - depth[k]);
        for (let k = j - 1; k >= i; k--) x.lineTo(k, under(k));
        x.closePath();
      };
      x.save();
      x.shadowColor = 'rgba(40,62,96,.3)';
      x.shadowBlur = 3 * dpr * S;
      x.shadowOffsetY = 1.4 * dpr * S;
      outline();
      x.fillStyle = '#fff';
      x.fill();
      x.restore();
      x.save();
      outline();
      x.clip();
      // Lit from above: white on top, blue on the slopes that face right and along the bottom
      for (let k = i; k < j; k++) {
        const top = ledge(k) - depth[k];
        const slope = k > i + 2 && k < j - 3 ? depth[k + 2] - ledge(k + 2) - depth[k - 2] + ledge(k - 2) : 0;
        const shade = clamp(0.08 - slope * 0.1, 0, 0.4);
        const fill = x.createLinearGradient(0, top, 0, under(k));
        fill.addColorStop(0, '#fbfdff');
        fill.addColorStop(0.36, '#fff');
        fill.addColorStop(0.68, `rgb(${Math.round(240 - shade * 60)},${Math.round(246 - shade * 36)},252)`);
        fill.addColorStop(1, '#c4d6eb');
        x.fillStyle = fill;
        x.fillRect(k, top - 1, 1.4, under(k) - top + 2);
      }
      x.restore();
      i = j - 1;
    }
    snowStale = false;
  }

  // ── Spring and fall: pieces with a place to rest ──
  // Blurring a shadow is slow on some computers, so each petal and leaf has its two drawn once: one for
  // when it's lying down, and a softer one for the air
  const [LYING, FLYING] = kind === 'spring' ? ['rgba(96,40,62,.26)', 'rgba(96,40,62,.14)'] : ['rgba(48,28,12,.34)', 'rgba(48,28,12,.16)'];
  function shaded({ picture, size }) {
    const shade = (colour, blur) => {
      const z = size + 2 * blur * S;
      const [c, x] = layer(2 * z, 2 * z);
      x.shadowColor = colour;
      x.shadowBlur = blur * dpr * S;
      // Only the shadow lands here: the piece itself is drawn far off to the side
      x.shadowOffsetX = 1000 * dpr;
      x.drawImage(picture, z - size - 1000, z - size, 2 * size, 2 * size);
      return { picture: c, size: z };
    };
    return { picture, size, lying: shade(LYING, 2.4), flying: shade(FLYING, 5) };
  }
  let homes = [];
  const [lyingLayer, lyingX] = kind === 'spring' || kind === 'fall' ? layer(across, H + 2 * P) : [];
  let lyingStale = true;
  let art = [];
  const rest = (x, y, o) => homes.push({ x: x * S, y: y * S, a: between(0, 6.28), sq: between(0.62, 1), size: 1, art: art[Math.floor(rnd() * art.length)], on: true, off: -99, ...o });
  function spring() {
    art = petalSprites(layer, S * (small ? 1.5 : 1.12)).map(shaded);
    // Heaped along the top, more towards the left, a few on the tape
    const heap = Math.round(small ? by(20, 34) : by(44, 84));
    for (let i = 0; i < heap; i++) {
      const left = rnd() < 0.62;
      const x = left ? 4 + 92 * rnd() ** 1.35 : 268 - 78 * rnd() ** 1.2;
      const high = by(7, 12) * (left ? 1 - x / 130 : (x - 176) / 110) + 2;
      rest(x, ledge(x * S) / S + 1.5 - rnd() ** 1.5 * high, { sq: between(0.58, 0.95), size: between(0.78, 1.12) });
    }
    for (let i = 0; i < (small ? 2 : by(4, 8)); i++) { const x = between(86, 184); rest(x, ledge(x * S) / S - between(-1, 3), { sq: between(0.5, 0.8) }); }
    // Blown into the corners and along the sides of the picture, and heaped at its foot
    scatter(Math.round(small ? by(15, 28) : by(36, 74)), 0.74, 1.12);
  }
  // Around the picture's edges: thick in the corners, thin along the sides, and clear of the signature
  function scatter(n, from, to) {
    const foot = box.y / S + box.h / S;
    for (let i = 0; i < n; i++) {
      const at = rnd();
      const far = rnd() ** 1.7;
      const inn = rnd() ** 1.6;
      let x;
      let y;
      if (at < 0.46) [x, y] = [10 + 92 * far, foot + 24 - 40 * inn * (1 - far * 0.6)]; // the foot, on the left
      else if (at < 0.64) [x, y] = [12 + 40 * inn * (1 - far * 0.5), 14 + 90 * far]; // top left
      else if (at < 0.82) [x, y] = [260 - 40 * inn * (1 - far * 0.5), 14 + 96 * far]; // top right
      else if (at < 0.91) [x, y] = [13 + 7 * inn, between(100, foot - 40)];
      else [x, y] = [260 - 7 * inn, between(100, foot - 60)];
      rest(x, y, { size: between(from, to) });
    }
  }
  function fall() {
    art = leafSprites(layer, S * (small ? 1.2 : 1)).map(shaded);
    // Placed by hand, the ones that matter most first
    const spots = [[30, -5, -0.62, 0, 0.86], [58, -4, 1.9, 2, 0.8], [238, -5, 0.5, 1, 0.84], [24, 340, 0.9, 4, 0.95], [259, 2, 2.6, 4, 0.8], [78, -1, -2.5, 3, 0.66], [47, 353, -0.5, 3, 0.92]];
    for (const [x, y, a, i, sq] of spots) rest(x + between(-3, 3), y, { a: a + between(-0.3, 0.3), sq, art: art[i] });
    for (let i = 0; i < (small ? by(4, 9) : by(9, 20)); i++) {
      const left = rnd() < 0.6;
      const x = left ? between(6, 96) : between(192, 268);
      rest(x, ledge(x * S) / S - between(-1, by(6, 12)), { sq: between(0.6, 0.95), size: between(0.62, 1) });
    }
    if (!small) rest(between(110, 160), ledge(136 * S) / S - 3, { sq: 0.66, size: 0.7 });
    scatter(Math.round(small ? by(7, 14) : by(12, 28)), 0.6, 1.02);
  }
  // Early and late in a season there are fewer places in use, and at least two
  const thin = () => { homes = homes.filter((_, i) => i < 2 || (kind === 'fall' ? i < Math.ceil(homes.length * amount) : rnd() < amount)); };

  // ── Summer: a western tiger swallowtail, Seattle's big yellow butterfly ──
  let flies = [];
  let perches = [];
  let seeds = [];
  function summer() {
    perches = [[218, -5, 0.35], [34, -7, -0.5], [24, 340, 0.7], [66, 352, -0.4], [262, 92, 1.1], [134, -16, 0.1], [12, 176, -1]].map(([x, y, a]) => ({ x: x * S, y: y * S, a }));
    const n = small ? by(2, 3) : by(3, 5);
    const first = [0, 2, 1, 4, 5];
    for (let i = 0; i < n; i++) {
      const at = first[i];
      const size = [1, 0.8, 0.66, 0.74, 0.6][i];
      flies.push({ ...perches[at], at, wings: butterfly(layer, (small ? 0.32 : 0.48) * size, dpr), mode: 'rest', until: between(3, 8) + i * 6, p: between(0, 6), vx: 0, vy: 0 });
    }
    seeds = ['#fff', '#8fa0ad'].map(seedSprite);
  }
  // A dandelion seed: a stalk, and a head of fine hairs
  function seedSprite(c) {
    const z = 9 * S * (small ? 1.2 : 1);
    const [picture, x] = layer(2 * z, 2 * z);
    x.translate(z, z);
    x.scale(z / 9, z / 9);
    x.strokeStyle = x.fillStyle = c;
    x.lineCap = 'round';
    x.lineWidth = 0.5;
    for (let i = -5; i <= 5; i++) {
      const w = i * 0.27;
      x.globalAlpha = 0.85;
      x.beginPath();
      x.moveTo(0, 0.5);
      x.quadraticCurveTo(Math.sin(w) * 2.6, 0.5 - Math.cos(w) * 3, Math.sin(w) * 6, -Math.cos(w) * 5.4);
      x.stroke();
    }
    x.globalAlpha = 1;
    x.beginPath();
    x.moveTo(0, 0.5);
    x.lineTo(0, 6);
    x.stroke();
    x.beginPath();
    x.ellipse(0, 6.8, 0.7, 1.5, 0, 0, 7);
    x.fill();
    return { picture, size: z };
  }
  function takeOff(fly, vx, vy) {
    const l = Math.hypot(vx, vy) || 1;
    fly.mode = 'off';
    fly.vx = (vx / l) * 118;
    fly.vy = Math.min(-40, (vy / l) * 118);
  }
  function flutter(f, dt) {
    const lean = (k) => clamp(f.vx / 80, -k, k);
    if (f.mode === 'rest') { if (t > f.until) takeOff(f, between(-60, 60), -90); return; }
    if (f.mode === 'away') {
      if (t < f.until) return;
      const free = perches.map((_, i) => i).filter((i) => !flies.some((o) => o.at === i));
      f.at = free[Math.floor(rnd() * free.length)];
      const to = perches[f.at];
      const side = to.x < W / 2 ? -1 : 1;
      f.x = side < 0 ? 4 - P : W + P - 4;
      f.y = to.y > H / 2 ? between(H * 0.86, H + P * 0.4) : between(-P * 0.7, 0);
      f.vx = -side * 40;
      f.vy = 0;
      f.mode = 'home';
    }
    const bob = Math.sin(t * 5 + f.p) * 52 + Math.sin(t * 2.3 + f.p * 2) * 26;
    // It goes round the face, not over it
    f.vx += Math.sign(f.x - 133 * S || 1) * (1 - face(f.x, f.y)) * 190 * dt;
    if (f.mode === 'home') {
      const to = perches[f.at];
      const [dx, dy] = [to.x - f.x, to.y - f.y];
      const d = Math.hypot(dx, dy) || 1;
      const v = Math.min(74, 16 + d * 1.1);
      const near = Math.min(1, d / 46);
      f.vx += ((dx / d) * v - f.vx) * dt * 3.4;
      f.vy += ((dy / d) * v - f.vy) * dt * 3.4;
      f.x += f.vx * dt;
      f.y += (f.vy + bob * 0.62 * near) * dt;
      f.a += (lean(0.6) * near + to.a * (1 - near) - f.a) * dt * 4;
      if (d < 2.2) Object.assign(f, to, { mode: 'rest', until: t + between(14, 30) });
      return;
    }
    f.vx += (Math.sin(t * 1.9 + f.p) * 60 + push * 40) * dt;
    f.vy += (-46 - f.vy) * dt * 0.8;
    f.x += f.vx * dt;
    f.y += (f.vy + bob) * dt;
    f.a += (lean(0.8) - f.a) * dt * 5;
    if (f.x < -P || f.x > W + P || f.y < -P || f.y > H + P) Object.assign(f, { mode: 'away', until: t + between(5, 9) });
  }

  // ── The air ──
  // How many are falling at once (around a small print, by the room there is), and how long one takes to come down
  const IN_AIR = {
    winter: { most: small ? P * by(2.6, 5) : by(190, 400), secs: 23, make: flake },
    spring: { most: small ? P * by(0.13, 0.24) : by(16, 34), secs: 24, make: petal },
    fall: { most: small ? P * by(0.07, 0.12) : by(8, 17), secs: 18, make: loose },
    summer: { most: small ? P * by(0.09, 0.17) : by(9, 20), secs: 46, make: seedling },
  }[kind];
  let due = 0;
  // They start further upwind the harder it blows, so that side of the photo isn't left bare
  const FAR = 220;
  const upwind = () => clamp(push * 34 * IN_AIR.secs, -FAR, FAR);
  const start = () => { const u = upwind(); return between(-P - 30 - Math.max(0, u), W + P + 30 - Math.min(0, u)); };
  // Far ones are small, slow and faint; a few near ones are big and quick
  function flake() {
    const near = rnd() ** 1.6;
    return { snow: true, x: start(), r: (0.55 + near * 1.95) * (small ? 0.85 : 1), dim: 0.62 + 0.38 * Math.min(1, near * 2.2), vy: 15 + near * 24 + between(-2, 2), vx: between(-3, 3), p: between(0, 6) };
  }
  function petal() {
    const near = rnd();
    return { art: art[Math.floor(rnd() * art.length)], size: 0.55 + 0.6 * near, x: start(), vx: 0, vy: 16 + near * 16, a: between(0, 6.28), va: between(-0.9, 0.9), p: between(0, 6.28) };
  }
  function loose() {
    const near = rnd();
    return { art: art[Math.floor(rnd() * art.length)], size: 0.55 + 0.45 * near, x: start(), vx: 0, vy: 24 + near * 14, a: between(0, 6.28), va: between(-0.9, 0.9), p: between(0, 6.28) };
  }
  function seedling() {
    return { seed: true, size: between(0.6, 1.1), x: start(), vx: between(-3, 5), vy: between(9, 15), a: between(-0.4, 0.4), va: 0, p: between(0, 6.28) };
  }
  function moreToCome(dt) {
    due += (dt * IN_AIR.most * (0.5 + 0.5 * amount) * (1 + Math.abs(upwind()) / (W + 2 * P))) / IN_AIR.secs;
    for (; due > 1; due--) air.push({ passing: true, y: -P, life: 1, ...IN_AIR.make() });
    for (const f of flies) flutter(f, dt);
    if (wintry) {
      // Brushed snow comes back a grain at a time, painted twice a second
      for (let k = 0; k < 10; k++) { const q = grains[Math.floor(rnd() * grains.length)]; if (q && !q.on && t - q.off > 6) q.on = regrown = true; }
      if (regrown && t - painted > 0.5) { regrown = false; frostStale = true; }
      return;
    }
    const petals = kind === 'spring';
    const free = homes.filter((h) => !h.on && !h.due && t - h.off > 2);
    if (free.length && rnd() < dt * (petals ? 4 : 2)) {
      const h = free[Math.floor(rnd() * free.length)];
      h.due = true;
      air.push({ art: h.art, size: h.size, sq: h.sq, home: h, x: h.x + between(-34, 34) * S - push * 70, y: -P, vx: 0, vy: petals ? between(20, 30) : between(27, 38), a: between(0, 6.28), va: between(-0.8, 0.8), p: between(0, 6.28), life: 1 });
    }
  }
  // true once the piece is done
  function move(q, dt) {
    if (q.flung) {
      const drag = Math.exp(-dt * (q.snow ? 2.6 : 2));
      q.vx = q.vx * drag + push * 40 * dt;
      q.vy = q.vy * drag + (q.snow ? 150 : kind === 'spring' ? 58 : 86) * dt;
      q.x += (q.vx + (q.snow ? 0 : Math.sin(t * 2.4 + q.p) * 14)) * dt;
      q.y += q.vy * dt;
      q.a += (q.va ?? 0) * dt * 2.4;
      q.life -= dt * (q.snow ? 1.05 : 0.34);
    } else if (q.home) {
      // Steers for its place, slows for the last bit and turns to lie the way it will
      const h = q.home;
      const left = h.y - q.y;
      q.y += q.vy * (0.38 + 0.62 * clamp(left / (20 * S))) * dt;
      q.x += (h.x - q.x) * Math.min(1, (dt * q.vy) / Math.max(12, left)) + Math.sin(t * 1.7 + q.p) * clamp(left / 40) * 16 * dt;
      if (left > 26) q.a += q.va * dt;
      else q.a += (((((h.a - q.a) % 6.283) + 9.425) % 6.283) - 3.1416) * Math.min(1, dt * 5);
      if (q.y >= h.y) { Object.assign(h, { on: true, due: false, a: q.a }); lyingStale = true; return true; }
    } else {
      q.y += q.vy * dt;
      q.x += (q.vx + push * (q.snow ? 44 : 30) + Math.sin(t * 0.9 + q.p) * (q.snow ? 5 : 17)) * dt;
      if (q.va) q.a += q.va * dt;
      const k = Math.round(q.x);
      if (q.snow && k > 0 && k < N - 1 && q.y > ledge(k) - depth[k] && q.y < ledge(k) + 8) {
        for (let i = Math.max(0, k - 7); i <= Math.min(N - 1, k + 7); i++) if (depth[i] < goal[i]) { depth[i] = Math.min(goal[i], depth[i] + 0.62 * Math.exp(-((i - k) ** 2) / 14)); snowStale = true; }
        return true;
      }
    }
    if (q.life > 0 && q.y < H + P && q.x > -P - FAR - 40 && q.x < W + P + FAR + 40) return false;
    if (q.home) q.home.due = false;
    return true;
  }
  function step(dt) {
    t += dt;
    moreToCome(dt);
    air = air.filter((q) => !move(q, dt));
    if (kind !== 'winter') return;
    for (let k = 1; k < N - 1; k++) {
      if (depth[k] >= goal[k] - 0.01) continue;
      depth[k] = Math.min(goal[k], depth[k] + dt * 0.08 * S * (depth[k - 1] + depth[k + 1] > depth[k] * 2 ? 2 : 0.5));
      snowStale = true;
    }
  }

  // ── The picture ──
  function piece(q, alpha, lying, x = g) {
    const flat = lying || q.home ? q.sq : 0.55 + 0.45 * Math.abs(Math.cos(t * 1.6 + q.p));
    const put = ({ picture, size }, dx, dy) => {
      const z = size * (q.size ?? 1);
      x.save();
      x.globalAlpha = alpha;
      x.translate(q.x + dx * S, q.y + dy * S);
      x.rotate(q.a);
      x.scale(1, flat);
      x.drawImage(picture, -z, -z, 2 * z, 2 * z);
      x.restore();
    };
    // The shadow falls straight down whichever way the piece is turned
    if (lying) put(q.art.lying, 0.5, 1.6);
    else put(q.art.flying, 0.5, 5);
    put(q.art, 0, 0);
  }
  function paintLying() {
    lyingX.setTransform(dpr, 0, 0, dpr, 0, 0);
    lyingX.clearRect(0, 0, across, H + 2 * P);
    lyingX.translate(P, P);
    for (const h of homes) if (h.on) piece(h, 1, true, lyingX);
    lyingStale = false;
  }
  function draw() {
    if (t - asked > 1) look();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, across, H + 2 * P);
    g.translate(P, P);
    if (kind === 'winter') {
      if (frostStale) paintFrost();
      if (snowStale) paintSnow();
      g.drawImage(frostLayer, 0, 0, frostLayer.width / dpr, frostLayer.height / dpr);
      g.drawImage(snowLayer, -4, -UP, snowLayer.width / dpr, snowLayer.height / dpr);
    }
    if (homes.length) {
      if (lyingStale) paintLying();
      g.drawImage(lyingLayer, -P, -P, lyingLayer.width / dpr, lyingLayer.height / dpr);
    }
    for (const q of air) {
      const a = clamp(q.life * 1.6) * edge(q.x, q.y);
      if (q.seed) {
        const z = seeds[0].size * q.size;
        const over = q.x > 0 && q.x < W && q.y < H && q.y > 0;
        g.save();
        g.globalAlpha = a * face(q.x, q.y) * (dark || over ? 0.85 : 0.8);
        g.translate(q.x, q.y);
        g.rotate(q.a + Math.sin(t * 0.8 + q.p) * 0.3);
        g.drawImage(seeds[dark || over ? 0 : 1].picture, -z, -z, 2 * z, 2 * z);
        g.restore();
        continue;
      }
      if (!q.snow) { piece(q, a * (q.home ? Math.max(0.25, face(q.x, q.y)) : face(q.x, q.y)), false); continue; }
      // White over the photo and at night. On a white page a flake is only a pale blue-gray
      const over = q.x > 0 && q.x < W && q.y < H && q.y > ledge(q.x);
      const white = dark || over;
      g.globalAlpha = a * (q.dim ?? 1) * (white ? 0.9 * (over ? face(q.x, q.y) : 1) : 0.6);
      g.fillStyle = white ? '#fff' : '#c3d2e4';
      g.beginPath();
      g.arc(q.x, q.y, q.r, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    for (const f of flies) if (f.mode !== 'away') drawButterfly(g, f.wings, f, t, S, f.mode === 'rest' ? 1 : edge(f.x, f.y) * face(f.x, f.y));
  }

  // ── The brush ──
  let was = null;
  // The pointer in the print's own space, tilt and all; null when it's nowhere near
  function where(e) {
    const r = fig.getBoundingClientRect();
    if (e.clientX < r.left - 70 || e.clientX > r.right + 70 || e.clientY < r.top - 70 || e.clientY > r.bottom + 70) return null;
    const [dx, dy] = [e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2];
    const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
    return { x: dx * cos + dy * sin + W / 2, y: dy * cos - dx * sin + H / 2, at: e.timeStamp };
  }
  const reach = small ? 15 : 21;
  function brush(e) {
    if (motion.held) return;
    const now = where(e);
    const from = was;
    was = now;
    if (!now) return;
    for (const f of flies) if (!still() && (f.mode === 'rest' || f.mode === 'home') && Math.hypot(f.x - now.x, f.y - now.y) < (small ? 38 : 52)) takeOff(f, f.x - now.x + between(-14, 14), f.y - now.y - 26);
    // A slow computer reports the pointer only a few times a second, and that is still one movement
    if (!from || now.at - from.at > 400) return;
    const secs = Math.max(0.008, (now.at - from.at) / 1000);
    const vx = clamp((now.x - from.x) / secs, -900, 900);
    const vy = clamp((now.y - from.y) / secs, -900, 900);
    const steps = Math.max(1, Math.ceil(Math.hypot(now.x - from.x, now.y - from.y) / 6));
    for (let i = 1; i <= steps; i++) {
      const x = from.x + ((now.x - from.x) * i) / steps;
      const y = from.y + ((now.y - from.y) * i) / steps;
      if (kind === 'winter') sweep(x, y, vx, vy);
      else for (const h of homes) if (h.on && Math.hypot(h.x - x, h.y - y) < reach + h.art.size * 0.3) flick(h, vx, vy, secs / steps);
    }
    if (still()) { air = []; draw(); }
  }
  const spray = (o) => { if (air.length < IN_AIR.most + 260) air.push({ snow: true, flung: true, p: 0, ...o }); };
  function sweep(x, y, vx, vy) {
    let n = 0;
    // Wiped off what's already painted, which is much quicker than painting the rest again
    frostX.save();
    frostX.globalCompositeOperation = 'destination-out';
    frostX.globalAlpha = 1;
    frostX.beginPath();
    frostX.arc(x, y, reach, 0, 7);
    frostX.fill();
    frostX.restore();
    for (const q of grains) {
      if (!q.on || Math.hypot(q.x - x, q.y - y) > reach) continue;
      q.on = false;
      q.off = t;
      if (n++ % 9 === 0) spray({ x: q.x, y: q.y, r: q.r * 1.1, vx: vx * between(0.1, 0.34) + between(-26, 26), vy: vy * between(0.1, 0.3) + between(-46, 6), life: between(0.6, 1.1) });
    }
    for (let k = Math.max(0, Math.floor(x - reach)); k < Math.min(N, x + reach); k++) {
      const top = ledge(k) - depth[k];
      const half = Math.sqrt(Math.max(0, reach ** 2 - (k - x) ** 2));
      if (depth[k] < 0.4 || y + half < top || y - half > ledge(k) + 4) continue;
      const cut = clamp(y + half - top, 0, depth[k]);
      depth[k] -= cut;
      snowStale = true;
      if (rnd() < cut * 0.1) spray({ x: k, y: ledge(k) - cut * rnd(), r: between(0.8, 2.5) * (small ? 0.7 : 1), vx: vx * between(0.12, 0.4) + between(-30, 30), vy: Math.min(0, vy * 0.2) + between(-78, -8), life: between(0.7, 1.25) });
    }
  }
  function flick(h, vx, vy, secs) {
    lyingStale = true;
    // A slow touch only nudges it
    if (Math.hypot(vx, vy) < 140 && !still()) {
      h.x += vx * secs * 0.5;
      h.a += vx * 0.0006;
      if (Math.abs(h.x - (h.x0 ??= h.x)) < 10 * S) return;
    }
    h.x = h.x0 ?? h.x;
    h.on = false;
    h.off = t;
    air.push({ art: h.art, size: h.size, flung: true, x: h.x, y: h.y, a: h.a, va: between(-1.6, 1.6), p: Math.acos(clamp((h.sq - 0.55) / 0.45)) - t * 1.6, vx: vx * between(0.1, 0.26) + between(-18, 18), vy: vy * between(0.14, 0.3) + between(-34, 4), life: between(1, LOST) });
  }
  const lift = () => { was = null; };

  // ── Running ──
  let frame = 0;
  let last = 0;
  let onScreen = true;
  const running = () => onScreen && !document.hidden && !still() && !motion.held;
  function tick(now) {
    frame = running() ? requestAnimationFrame(tick) : 0;
    // Thirty a second is plenty for things that drift; what was just brushed, or a wingbeat, gets every frame
    const quick = air.some((q) => q.flung) || flies.some((f) => f.mode !== 'rest' && f.mode !== 'away');
    if (!quick && now - last < 30) return;
    step(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
  }
  const play = () => {
    if (!frame && running()) { last = performance.now(); frame = requestAnimationFrame(tick); }
    if (still()) { air = []; draw(); }
  };

  look();
  ({ winter, spring, summer, fall })[kind]();
  if (homes.length) thin();
  // Start with them already falling, all the way down
  if (!still()) {
    const waiting = flies;
    flies = [];
    for (let i = 0; i < IN_AIR.secs * 14; i++) step(0.07);
    flies = waiting;
    for (const f of flies) f.until += t;
  }
  draw();
  const seen = new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; play(); });
  seen.observe(fig);
  const listeners = [
    [window, 'pointermove', brush], [window, 'pointerdown', brush], [window, 'pointerup', lift], [window, 'pointercancel', lift],
    [document, 'visibilitychange', play], [document, 'motion:held', play], [reducedMotion, 'change', play],
  ];
  for (const [el, type, fn] of listeners) el.addEventListener(type, fn, { passive: true });
  play();

  return {
    stop() {
      onScreen = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      for (const [el, type, fn] of listeners) el.removeEventListener(type, fn);
      canvas.remove();
    },
  };
}

const seattleDate = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });

export function initPhotoSeason(fig) {
  if (!fig) return;
  let on = null;
  let wearing = '';
  // Dressed again only when something changed: the day, the weather, the size of the print or the zoom
  function sync() {
    const today = seattleDate();
    const now = seasonOn(today, weatherNow()?.sky === 'snow');
    const wants = now && fig.offsetWidth > 60 ? [today, now.kind, now.amount, now.much, fig.offsetWidth, roomRight(fig), devicePixelRatio].join() : '';
    if (wants === wearing) return;
    wearing = wants;
    on?.stop();
    on = wants ? dress(fig, { ...now, seed: Number(today.replaceAll('-', '')), wind: () => pushOf(weatherNow()), still: () => reducedMotion.matches }) : null;
    if (wants) fig.dataset.season = now.kind;
    else delete fig.dataset.season;
  }
  sync();
  let wait;
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(sync, 150); }).observe(fig);
  document.addEventListener('weather:now', sync);
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(sync, 150); });
  whileOpen(sync);
}
