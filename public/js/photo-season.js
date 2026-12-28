// ─── The photo keeps the season ───
//
// Snow, cherry petals, a swallowtail or maple leaves settle on the photo, by Seattle's date.
// They come on and thin out over weeks, with a bare photo in between, drift with the wind Seattle
// has right now, and snow falls in any month it's really snowing there. A cursor or a finger
// brushes them off, and more come down.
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

// What's on the photo on a date ('2027-10-20'): { kind, amount } or null. Snow outside wins
export function seasonOn(iso, snowing = false) {
  if (snowing) return { kind: 'winter', amount: 1 };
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
const around = (fig) => (fig.offsetWidth < 200 ? 46 : 104);
function roomRight(fig) {
  const r = fig.getBoundingClientRect();
  const corner = (fig.offsetHeight / 2 + around(fig)) * 0.08;
  return Math.floor(clamp(document.documentElement.clientWidth - (r.left + r.right) / 2 - corner - fig.offsetWidth / 2 - 1, -8, around(fig)));
}

const LOST = 1.35; // seconds a brushed piece stays in the air, at most

export function dress(fig, { kind, amount = 1, seed = 1, wind = () => 0, still = () => false }) {
  let s = (seed % 2147483646) + 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + rnd() * (b - a);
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
  const edge = (x, y) => clamp(Math.min(x + (small ? 14 : P), W + right - x, y + P, H + P - y) / (small ? 18 : 44));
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
  const [snowLayer, snowX] = layer(W + 8, 60);
  const [frostLayer, frostX] = layer(W, H);
  let grains = [];
  let snowStale = true;
  let frostStale = true;
  function winter() {
    const waves = [[0.021, between(0, 6), 0.5], [0.047, between(0, 6), 0.28], [0.11, between(0, 6), 0.14], [0.23, between(0, 6), 0.05]];
    for (let i = 0; i < N; i++) {
      const u = i / S;
      const fromEnd = Math.min(u, 272 - u);
      const c = Math.abs(i - W / 2);
      const step = Math.abs(c - tapeHalf) / S; // thinner where the tape makes a step
      let h = 9.4 + 4.4 * waves.reduce((sum, [f, p, k]) => sum + Math.sin(u * f + p) * k, 0);
      h *= Math.min(1, Math.sqrt(fromEnd / 22)) * (0.35 + 0.65 * amount); // a dusting still shows on a white page
      if (step < 20) h *= 0.5 + 0.5 * (step / 20) ** 0.6;
      if (c < tapeHalf) h *= 0.66;
      goal[i] = depth[i] = Math.max(0, h * S * (small ? 1.15 : 1));
    }
    const pad = parseFloat(getComputedStyle(fig).paddingLeft) || 0;
    const box = { x: pad, y: pad, w: W - 2 * pad, h: (W - 2 * pad) * 1.25 };
    const n = Math.round((small ? 260 : 900) * amount);
    for (let i = 0; i < n * 8 && grains.length < n; i++) {
      const x = between(box.x, box.x + box.w);
      const y = between(box.y, box.y + box.h * 0.4);
      const [l, r, u] = [(x - box.x) / S, (box.x + box.w - x) / S, (y - box.y) / S];
      const near = Math.min(Math.hypot(l, u), Math.hypot(r, u));
      const chance = Math.exp(-((near / 25) ** 1.5)) + Math.exp(-Math.min(l, r, u) / 2.6) * Math.exp(-near / 60) * 0.5;
      const taped = Math.abs(x - W / 2) < tapeHalf + 4 && y < ledge(x) + tapeH + 5 * S;
      if (taped || rnd() > chance) continue;
      grains.push({ x, y, r: Math.max(0.35, between(0.25, 0.8) * Math.sqrt(S)), a: between(0.15, 0.55), on: true, off: 0 });
    }
  }
  function paintFrost() {
    frostX.clearRect(0, 0, W, H);
    frostX.fillStyle = '#fff';
    for (const q of grains) {
      if (!q.on) continue;
      frostX.globalAlpha = q.a;
      frostX.beginPath();
      frostX.arc(q.x, q.y, q.r, 0, 7);
      frostX.fill();
    }
    frostStale = false;
  }
  const UP = 40; // the drift's layer starts this far above the print
  function paintSnow() {
    const x = snowX;
    x.setTransform(dpr, 0, 0, dpr, 4 * dpr, UP * dpr);
    x.clearRect(-4, -UP, W + 8, 60);
    // In runs, so a brushed gap is a real gap
    for (let i = 0; i < N; i++) {
      if (depth[i] < 0.7) continue;
      let j = i;
      while (j < N && depth[j] >= 0.7) j++;
      const under = (k) => ledge(k) + Math.min(1.3 * S, depth[k] * 0.25);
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
      i = j;
    }
    snowStale = false;
  }

  // ── Spring and fall: pieces with a place to rest ──
  let homes = [];
  let art = [];
  const rest = (x, y, o) => homes.push({ x: x * S, y: y * S, a: between(0, 6.28), sq: between(0.62, 1), size: 1, art: art[Math.floor(rnd() * art.length)], on: true, off: -99, ...o });
  function spring() {
    art = petalSprites(layer, S * (small ? 1.5 : 1.12));
    // Drifts along the top, more towards the left, a couple on the tape, a few in the corners
    for (let i = 0; i < (small ? 11 : 20); i++) {
      const left = rnd() < 0.68;
      const x = left ? between(6, 92) * between(0.5, 1) + 3 : between(196, 262);
      rest(x, ledge(x * S) / S - between(-1, 5.5) - (x < 62 && rnd() < 0.5 ? between(2, 6) : 0), { sq: between(0.62, 0.95), size: between(0.78, 1.12) });
    }
    for (let i = 0; i < (small ? 1 : 2); i++) { const x = between(86, 184); rest(x, ledge(x * S) / S - between(0, 3), { sq: between(0.5, 0.8) }); }
    for (const [x, y] of [[23, 36], [20, 63], [28, 338], [50, 350], [252, 44]]) if (!small || rnd() < 0.62) rest(x + between(-4, 4), y + between(-4, 4), { size: between(0.8, 1.1) });
  }
  function fall() {
    art = leafSprites(layer, S * (small ? 1.2 : 1));
    // Placed by hand, the ones that matter most first
    const spots = [[30, -5, -0.62, 0, 0.86], [58, -4, 1.9, 2, 0.8], [238, -5, 0.5, 1, 0.84], [24, 340, 0.9, 4, 0.95], [259, 2, 2.6, 4, 0.8], [78, -1, -2.5, 3, 0.66], [47, 353, -0.5, 3, 0.92]];
    for (const [x, y, a, i, sq] of small ? spots.slice(0, 4) : spots) rest(x + between(-3, 3), y, { a: a + between(-0.3, 0.3), sq, art: art[i] });
  }
  // Early and late in a season there are fewer places in use, and at least two
  const thin = () => { homes = homes.filter((_, i) => i < 2 || (kind === 'fall' ? i < Math.ceil(homes.length * amount) : rnd() < amount)); };

  // ── Summer: a western tiger swallowtail, Seattle's big yellow butterfly ──
  let fly = null;
  let wings = null;
  let perches = [];
  function summer() {
    wings = butterfly(layer, small ? 0.32 : 0.48, dpr);
    perches = [[218, -5, 0.35], [34, -7, -0.5], [24, 340, 0.7], [66, 352, -0.4]].map(([x, y, a]) => ({ x: x * S, y: y * S, a }));
    const at = Math.floor(rnd() * 2);
    fly = { ...perches[at], at, mode: 'rest', until: between(8, 16), p: between(0, 6), vx: 0, vy: 0 };
  }
  function takeOff(vx, vy) {
    const l = Math.hypot(vx, vy) || 1;
    fly.mode = 'off';
    fly.vx = (vx / l) * 118;
    fly.vy = Math.min(-40, (vy / l) * 118);
  }
  const lean = (k) => clamp(fly.vx / 80, -k, k);
  function flutter(dt) {
    const f = fly;
    if (f.mode === 'rest') { if (t > f.until) takeOff(between(-60, 60), -90); return; }
    if (f.mode === 'away') {
      if (t < f.until) return;
      f.at = (f.at + 1 + Math.floor(rnd() * (perches.length - 1))) % perches.length;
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
  const passing = () => air.reduce((n, q) => n + (q.passing ? 1 : 0), 0);
  function moreToCome(dt) {
    if (kind === 'summer') { flutter(dt); return; }
    if (kind === 'winter') {
      const most = (small ? 14 : 38) * (0.5 + 0.5 * amount);
      if (passing() < most && rnd() < dt * most * 0.21) air.push({ snow: true, passing: true, x: between(-P, W + P) - push * 60, y: -P, r: between(0.7, 1.9) * (small ? 0.85 : 1), vy: between(13, 27), vx: between(-3, 3), p: between(0, 6), life: 1 });
      // Brushed frost comes back a grain at a time
      for (let k = 0; k < 3; k++) { const q = grains[Math.floor(rnd() * grains.length)]; if (q && !q.on && t - q.off > 6) { q.on = true; frostStale = true; } }
      return;
    }
    const petals = kind === 'spring';
    const free = homes.filter((h) => !h.on && !h.due && t - h.off > 2);
    if (free.length && rnd() < dt * (petals ? 1.6 : 0.8)) {
      const h = free[Math.floor(rnd() * free.length)];
      h.due = true;
      air.push({ art: h.art, size: h.size, sq: h.sq, home: h, x: h.x + between(-34, 34) * S - push * 70, y: -P, vx: 0, vy: petals ? between(20, 30) : between(27, 38), a: between(0, 6.28), va: between(-0.8, 0.8), p: between(0, 6.28), life: 1 });
    } else if (!small && passing() < (petals ? 3 : 1) * (0.4 + amount) && rnd() < dt * (petals ? 0.5 : 0.16)) {
      // One that misses the photo. On phones there's only the name beside it, so none do
      air.push({ art: art[Math.floor(rnd() * art.length)], size: between(0.8, 1), passing: true, x: (rnd() < 0.5 ? between(-P, -8) : between(W + 8, W + P)) - push * 50, y: -P, vx: 0, vy: petals ? between(18, 28) : between(26, 34), a: between(0, 6.28), va: between(-0.8, 0.8), p: between(0, 6.28), life: 1 });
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
      if (q.y >= h.y) { Object.assign(h, { on: true, due: false, a: q.a }); return true; }
    } else {
      q.y += q.vy * dt;
      q.x += (q.vx + push * (q.snow ? 44 : 30) + Math.sin(t * 0.9 + q.p) * (q.snow ? 5 : 17)) * dt;
      q.a += (q.va ?? 0) * dt;
      const k = Math.round(q.x);
      if (q.snow && k > 0 && k < N - 1 && q.y > ledge(k) - depth[k] && q.y < ledge(k) + 8) {
        for (let i = Math.max(0, k - 7); i <= Math.min(N - 1, k + 7); i++) if (depth[i] < goal[i]) depth[i] = Math.min(goal[i], depth[i] + 0.62 * Math.exp(-((i - k) ** 2) / 14));
        snowStale = true;
        return true;
      }
    }
    if (q.life > 0 && q.y < H + P && q.x > -P - 80 && q.x < W + P + 80) return false;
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
  function piece(q, alpha, lying) {
    const z = q.art.size * (q.size ?? 1);
    g.save();
    g.globalAlpha = alpha;
    // Straight down whichever way the piece is turned, softer while it's in the air
    g.shadowColor = kind === 'spring' ? `rgba(96,40,62,${lying ? 0.26 : 0.14})` : `rgba(48,28,12,${lying ? 0.34 : 0.16})`;
    g.shadowBlur = (lying ? 2.4 : 5) * dpr * S;
    g.shadowOffsetX = 0.5 * dpr * S;
    g.shadowOffsetY = (lying ? 1.6 : 5) * dpr * S;
    g.translate(q.x, q.y);
    g.rotate(q.a);
    g.scale(1, lying || q.home ? q.sq : 0.55 + 0.45 * Math.abs(Math.cos(t * 1.6 + q.p)));
    g.drawImage(q.art.picture, -z, -z, 2 * z, 2 * z);
    g.restore();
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
    for (const h of homes) if (h.on) piece(h, 1, true);
    for (const q of air) {
      const a = clamp(q.life * 1.6) * edge(q.x, q.y);
      if (!q.snow) { piece(q, a * (q.home ? Math.max(0.25, face(q.x, q.y)) : face(q.x, q.y)), false); continue; }
      // White over the photo and at night. On a white page a flake is only a pale blue-gray
      const over = q.x > 0 && q.x < W && q.y < H && q.y > ledge(q.x);
      const white = dark || over;
      g.globalAlpha = a * (white ? 0.9 * (over ? face(q.x, q.y) : 1) : 0.6);
      g.fillStyle = white ? '#fff' : '#c3d2e4';
      g.beginPath();
      g.arc(q.x, q.y, q.r, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    if (fly && fly.mode !== 'away') drawButterfly(g, wings, fly, t, S, fly.mode === 'rest' ? 1 : edge(fly.x, fly.y) * face(fly.x, fly.y));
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
    if (fly && fly.mode !== 'away' && fly.mode !== 'off' && Math.hypot(fly.x - now.x, fly.y - now.y) < (small ? 38 : 52)) {
      if (still()) return;
      takeOff(fly.x - now.x + between(-14, 14), fly.y - now.y - 26);
    }
    if (!from || now.at - from.at > 140) return;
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
  const spray = (o) => { if (air.length < 260) air.push({ snow: true, flung: true, p: 0, ...o }); };
  function sweep(x, y, vx, vy) {
    let n = 0;
    for (const q of grains) {
      if (!q.on || Math.hypot(q.x - x, q.y - y) > reach) continue;
      q.on = false;
      q.off = t;
      frostStale = true;
      if (n++ % 5 === 0) spray({ x: q.x, y: q.y, r: q.r * 1.1, vx: vx * between(0.1, 0.34) + between(-26, 26), vy: vy * between(0.1, 0.3) + between(-46, 6), life: between(0.6, 1.1) });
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
    const quick = air.some((q) => q.flung) || (fly && fly.mode !== 'rest' && fly.mode !== 'away');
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
  // Start with some already on the way down
  if (!still() && kind !== 'summer') for (let i = 0; i < 200; i++) step(0.04);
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
    const wants = now && fig.offsetWidth > 60 ? [today, now.kind, now.amount, fig.offsetWidth, roomRight(fig), devicePixelRatio].join() : '';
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
