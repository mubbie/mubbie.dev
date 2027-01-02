// ─── The ride's scenery: two August days between Seattle and Vancouver ───
//
// Everything sits on one long road. Distances along it are pixels on the road itself; what is further
// away goes by slower. Day one looks west and south, over the lakes, the Skagit and the islands. Day two
// looks east and north, to Mount Baker and the mountains above Vancouver. Where the view turns, trees go by.
// The pictures are painted in short tiles, at a few moments of light, just before they come into view.
import { alpha, clamp, cloudOn, h, INK, LAMP, mix, PEARL, pens, seeded, sheet, smooth, weights } from './pixels.js';

export const TOTAL = 184, BELL = 105, BORDER = 151;
// How far along the road each mile sits, in pixels. The best stretches get more of them
const ROAD = [[-90, -1950], [0, 0], [6, 130], [18, 420], [28, 570], [34, 710], [47, 1010], [52, 1120], [80, 1570], [99, 2040], [105, 2230], [112, 2370], [138, 2740], [147, 2920], [152, 3040], [160, 3240], [166, 3350], [177, 3640], [184, 3900], [274, 5850]];
const seg = (v, i, o) => { let k = 1; while (k < ROAD.length - 1 && v > ROAD[k][i]) k++; const a = ROAD[k - 1], b = ROAD[k]; return a[o] + ((b[o] - a[o]) * (v - a[i])) / (b[i] - a[i]); };
export const pos = (mile) => seg(mile, 0, 1), mileAt = (x) => seg(x, 1, 0);
export const MID = 0.55, BACK = 0.24, FAR = 0.05;
export const PLACES = [[0, 'Seattle'], [7, 'Lake Washington'], [25, 'Snohomish'], [36, 'Centennial Trail'], [53, 'Skagit Valley'], [82, 'Chuckanut Drive'], [99, 'Bellingham'], [109, 'Whatcom County'], [139, 'Drayton Harbor'], [148, 'Peace Arch'], [154.5, 'White Rock'], [164, 'Fraser River'], [178, 'Vancouver']];

// ── The light ──
const LIT = {
  sunrise: { m: [1.04, 0.78, 0.76], to: '#d98a8c', k: 0.17 },
  day: { m: [1, 1, 1], to: '#d7e8ea', k: 0.03 },
  sunset: { m: [0.9, 0.52, 0.55], to: '#8f3f68', k: 0.22 },
  night: { m: [0.15, 0.25, 0.44], to: '#1c2d5c', k: 0.2 },
};
const hex = (v) => '#' + v.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
const num = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function tinter(p, P) {
  const w = weights(p), depths = new Map(), haze = mix(P.land[0], P.sky[4], 0.35);
  let memo, at = null; // the colors at one distance. Asked for once a pixel, so nothing is made to look one up
  return (c, far = 0) => {
    if (far !== at) { at = far; memo = depths.get(far); if (!memo) depths.set(far, memo = new Map()); }
    let v = memo.get(c);
    if (!v) {
      const a = num(c), out = [0, 0, 0];
      for (const m in w) if (w[m]) { const L = LIT[m], t = num(L.to); for (let i = 0; i < 3; i++) out[i] += w[m] * (a[i] * L.m[i] * (1 - L.k) + t[i] * L.k); }
      memo.set(c, v = mix(hex(out), haze, far));
    }
    return v;
  };
}

// ── Things along the way ──
function fir(b, x, base, tall, T, far, seed, dark = '#1d4a3c', lite = '#3b7a55') {
  if (b.off(x, 30)) return;
  const r = seeded(seed + 1), body = T(dark, far), hi = T(lite, far), top = base - tall;
  b.box(x, top, 1, tall, body);
  const step = tall > 26 ? 5 : tall > 13 ? 4 : 3, full = tall * 0.24 + 0.8;
  for (let j = 1; j < tall - Math.max(1, tall * 0.09); j++) {
    const k = j / tall, tier = (j % step) / step, w = Math.round(full * (0.02 + k * 1.05) * (0.62 + 0.38 * tier) + r() * 0.8);
    b.box(x - w, top + j, 2 * w + 1, 1, body);
    if (j % step === step - 1 || r() < 0.22) b.box(x - w, top + j, Math.max(1, Math.round(w * 0.55)), 1, hi);
  }
}
function leafy(b, x, base, R, T, far, seed, c = ['#2f6a3f', '#4c8f4b', '#86b45c']) {
  if (b.off(x, 40)) return;
  const r = seeded(seed + 1);
  b.box(x, base - R, 1 + (R > 6 ? 1 : 0), R, T('#4a3a34', far));
  const lumps = Array.from({ length: 5 }, () => [x + (r() - 0.5) * R * 1.5, base - R * 1.35 + (r() - 0.5) * R * 0.8, Math.max(1, Math.round(R * (0.45 + r() * 0.25)))]);
  for (const [a, y, q] of lumps) b.disc(Math.round(a), Math.round(y), q, T(c[0], far));
  for (const [a, y, q] of lumps) b.disc(Math.round(a - q * 0.25), Math.round(y - q * 0.3), Math.max(1, Math.round(q * 0.62)), T(c[1], far));
  for (const [a, y, q] of lumps) for (let i = 0; i < q; i++) b.dot(Math.round(a - q * 0.4 + (r() - 0.5) * q), Math.round(y - q * 0.55 + (r() - 0.5) * q * 0.6), T(c[2], far));
}
// A range lit from the left: snow holds in the high, shaded folds
function massif(b, L, R, pts, base, T, far, { snow = 0, line = 0, rock = ['#4e6a80', '#6b8799', '#8aa5b3'], ice = ['#a9c4d8', '#dbeaf0', '#ffffff'], seed = 1, rough = 1.6 }) {
  const r = seeded(seed), tops = [], x0 = Math.round(pts[0][0]);
  for (let i = 1; i < pts.length; i++) for (let [x, y] = pts[i - 1], j = Math.round(x); j < pts[i][0]; j++) tops[j - x0] = Math.round(y + ((pts[i][1] - y) * (j - x)) / (pts[i][0] - x) + (r() - 0.5) * rough);
  const height = (x) => tops[clamp(x - x0, 0, tops.length - 1)] ?? base;
  for (let x = Math.max(L, x0); x < Math.min(R, pts.at(-1)[0]); x++) {
    for (let y = height(x); y < base; y++) {
      const d = y - height(x), f = Math.round(x + d * 0.7), g = Math.round(x - d * 0.55);
      const slope = height(f + 2) - height(f - 2) + (height(g + 1) - height(g - 3)) * 0.8 + (h(f * 3 + 90) - 0.5) * 2.6;
      const lit = slope < -0.7 ? 2 : slope < 1.1 ? 1 : 0;
      const cold = snow && y < line + (h(Math.floor(x / 2) * 7 + seed) - 0.5) * snow + (lit === 0 ? 1.5 : 0) - (h(f * 11) > 0.72 ? 5 : 0);
      b.dot(x, y, T((cold ? ice : rock)[lit], far + (0.32 * (y - 40)) / 60));
    }
  }
}
function hills(b, L, R, y0, amp, base, c, T, far, seed, wild = 1, from = -1e4, to = 1e4) {
  const f = (x) => y0 - amp * (0.5 + 0.5 * Math.sin(x / 37 + seed) * Math.cos(x / 83 + seed * 2)) - wild * h(Math.floor(x / 2) * 5 + seed * 31) * 2.2 - (h(x * 3 + seed) > 0.8 ? wild * 1.4 : 0);
  for (let x = L; x < R; x++) { const y = Math.round(base - (base - f(x)) * smooth((x - from) / 60) * smooth((to - x) / 60)); if (y < base) b.box(x, y, 1, base - y, T(c[0], far)); if (h(x * 7 + seed) > 0.45) b.box(x, y, 1, 1 + (h(x + seed) > 0.5), T(c[1], far)); if (h(x * 13 + seed) > 0.7) b.box(x, y + 3 + h(x) * 4, 1, 2, T(c[1], far)); }
}
function block(b, x, base, w, tall, T, P, { wall = '#5d6f84', side = '#4a5a70', glass = '#9ec3d4', far = 0.1, lit = 1, gap = 3, cols = 3, warm = 0.75, roof } = {}) {
  if (b.off(x, 40)) return;
  const y = base - tall;
  b.box(x, y, w, tall, T(wall, far));
  b.box(x + Math.ceil(w * 0.62), y, w - Math.ceil(w * 0.62), tall, T(side, far));
  b.box(x, y, 1, tall, T(glass, far));
  if (roof) b.box(x, y, w, 1, T(roof, far));
  for (let j = y + 2; j < base - 1; j += gap) for (let i = x + 1; i < x + w - 1; i += cols) {
    const n = h(i * 17 + j * 29);
    b.box(i, j, Math.max(1, cols - 1), 1, n < P.lit * 1.25 * lit ? (h(i * 5 + j) < warm ? LAMP : '#acf2fa') : T(n > 0.55 ? glass : side, far));
  }
}
// Madronas lean out over the water along Chuckanut, with their red bark
function madrona(b, x, T, way = 1) {
  if (b.off(x, 40)) return;
  const bark = T('#b4553a'), lit = T('#e09a6c');
  for (const [x1, y1, x2, y2] of [[0, 107, 3, 96], [3, 96, 9, 87], [9, 87, 11, 78], [3, 97, -5, 86], [9, 88, 18, 82]]) { b.line(x + way * x1, y1, x + way * x2, y2, bark); b.line(x + way * x1 + 1, y1, x + way * x2 + 1, y2, lit); }
  for (const [o, y, w] of [[-6, 82, 6], [19, 80, 6], [3, 76, 7], [12, 73, 8]]) for (let j = -5; j < 5; j++) {
    const t = Math.round(w * Math.sqrt(1 - (j / 5.4) ** 2)), l = x + way * o - t + Math.round(h(o * 9 + j * 5 + 40) * 3);
    b.box(l, y + j, 2 * t, 1, T(j < -2 ? '#6f9a4c' : j < 2 ? '#416f43' : '#2b5138')); if (j < 2) b.box(l + 2 + h(o + j * 7 + 60) * t, y + j, 3, 1, T('#93b45f'));
  }
}
function barn(b, x, base, T, P, c = '#a63a32', big = 1) {
  if (b.off(x, 60)) return;
  const w = Math.round(17 * big), t = Math.round(8 * big), roof = T('#6e7d88', 0.05), hi = T('#9fb0b8', 0.05);
  b.box(x, base - t, w, t, T(c, 0.04)); b.box(x + Math.round(w * 0.6), base - t, w - Math.round(w * 0.6), t, T(mix(c, '#2a1420', 0.35), 0.04));
  const e = Math.round(w * 0.6);
  for (let i = 0; i <= 5; i++) { const o = i < 3 ? i : 2 + (i - 2) * 2; b.box(x + o, base - t - i - 1, e - 2 * o, 1, T(c, 0.04)); b.box(x + e - o - 1, base - t - i - 1, w - e + (i ? 1 : 2), 1, i > 3 ? hi : roof); b.dot(x + o - 1, base - t - i, hi); }
  b.box(x + e / 2 - 2, base - 5, 4, 5, T('#5b1f22', 0.04)); b.box(x + e / 2 - 2, base - 5, 4, 1, T('#f3ece0', 0.04)); b.box(x + e / 2 - 1, base - t - 2, 2, 2, P.lamps > 0.4 ? LAMP : T('#f3ece0', 0.04));
}
function house(b, x, base, w, t, c, roof, T, P, seed = 1) {
  if (b.off(x, 40)) return;
  b.box(x, base - t, w, t, T(c, 0.05)); b.box(x + w - 2, base - t, 2, t, T(mix(c, '#30303c', 0.4), 0.05));
  for (let i = 0; i < 3; i++) b.box(x - 1 + i, base - t - 1 - i, w + 2 - 2 * i, 1, T(roof, 0.05));
  for (let i = 1; i < w - 2; i += 3) b.box(x + i, base - t + 2, 1, 2, h(i + seed) < P.lamps ? LAMP : T('#6d8394', 0.05));
}

const mx = (mile) => Math.round(pos(mile) * MID), bx = (mile) => Math.round(pos(mile) * BACK);

// Behind everything, one skyline at a time. Its middle is x = 0
const VIEWS = {
  olympics(b, L, R, T) {
    const pts = [[-620, 74]];
    for (let x = -612, i = 0; x < 620; x += 7 + Math.floor(h(i * 3 + 9) * 9), i++) pts.push([x, 76 - 13 * Math.exp(-(((x + 40) / 120) ** 2)) - h(i * 7 + 2) * 9 - (i % 2 ? 4 : 0)]);
    massif(b, L, R, pts, 90, T, 0.42, { snow: 5, line: 65, seed: 77 });
  },
  // Rainier from the north, across Lake Washington
  rainier(b, L, R, T) {
    const pts = [[-620, 80]];
    for (let x = -612, i = 0; x < 620; x += 9 + Math.floor(h(i * 5 + 1) * 11), i++) pts.push([x, 81 - h(i * 9 + 7) * 7]);
    massif(b, L, R, pts, 90, T, 0.45, { seed: 51 });
    const c = 26;
    massif(b, L, R, [[-96, 88], [-78, 80], [-62, 74], [-50, 66], [-41, 62], [-33, 54], [-26, 49], [-19, 41], [-13, 36], [-8, 34], [-3, 30], [4, 30], [8, 33], [13, 35], [19, 42], [27, 47], [33, 55], [42, 60], [52, 67], [66, 74], [82, 80], [100, 88]].map(([x, y]) => [x + c, y]), 90, T, 0.2,
      { snow: 10, line: 73, seed: 91, rough: 1.3, rock: ['#4a5f7d', '#637c97', '#8199ac'], ice: ['#a4bfd9', '#e2eef4', '#fffdf8'] });
  },
  // Baker, small and pale from the Skagit flats
  distant(b, L, R, T) {
    const pts = [[-620, 78]];
    for (let x = -612, i = 0; x < 620; x += 8 + Math.floor(h(i * 5 + 3) * 9), i++) pts.push([x, 80 - h(i * 9 + 4) * 8 - (i % 2 ? 3 : 0)]);
    massif(b, L, R, pts, 90, T, 0.52, { snow: 2, line: 70, seed: 47 });
    massif(b, L, R, BAKER.map(([x, y]) => [30 + x * 0.72, 88 - (88 - y) * 0.68]), 90, T, 0.36, { snow: 7, line: 74, seed: 19, rough: 1, rock: ['#4a5f7d', '#637c97', '#8199ac'], ice: ['#a4bfd9', '#e2eef4', '#fffdf8'] });
  },
  // Mount Baker from the west: the round summit, Sherman Peak beside it, the Black Buttes in front
  baker(b, L, R, T) {
    const pts = [[-620, 76]];
    for (let x = -612, i = 0; x < 620; x += 8 + Math.floor(h(i * 5 + 3) * 9), i++) pts.push([x, 78 - h(i * 9 + 4) * 9 - (i % 2 ? 3 : 0)]);
    massif(b, L, R, pts, 90, T, 0.42, { snow: 3, line: 69, seed: 41 });
    massif(b, L, R, BAKER.map(([x, y]) => [x + 30, y]), 90, T, 0.2, { snow: 9, line: 70, seed: 19, rough: 1.2, rock: ['#4a5f7d', '#637c97', '#8199ac'], ice: ['#a4bfd9', '#e2eef4', '#fffdf8'] });
  },
};
const BAKER = [[-78, 88], [-60, 80], [-47, 74], [-38, 66], [-29, 60], [-21, 50], [-14, 43], [-8, 37], [-3, 34], [3, 34], [8, 37], [12, 42], [15, 41], [19, 47], [25, 53], [31, 55], [35, 51], [38, 54], [43, 57], [47, 54], [52, 62], [62, 70], [76, 77], [92, 88]];
// Which skyline shows from which mile, where on the road it is centred, and how it sinks away
export function view(m) {
  const list = [['olympics', 0, 7, 0], ['rainier', 7, 20, 13], ['olympics', 20, 53, 40], ['distant', 53, 81.5, 68], ['olympics', 81.5, 105, 92]], fade = 1.5;
  if (m >= 105.001) return [['baker', 1, 120, 60 * smooth((m - 159) / 12)]];
  const out = [];
  for (const [name, a, c, at] of list) { const k = Math.min(a ? smooth((m - a + fade) / (2 * fade)) : 1, c < 105 ? 1 - (name === 'distant' ? smooth((m - c + 3) / 2.5) : smooth((m - c + 0.5) / 4)) : 1); if (k > 0.004) out.push([name, k, at, name === 'olympics' && at === 92 ? 16 : 0]); }
  return out;
}

const PAINT = {
  back(b, L, R, day, T) {
    if (day === 1) {
      hills(b, L, R, 86, 6, 89, ['#4f7f78', '#6d9b84'], T, 0.34, 3, 1, -1e4, bx(89));
      const a = bx(94), isle = (c, w, t, far, s) => { for (let x = Math.max(L, c - w); x < Math.min(R, c + w); x++) { const k = 1 - ((x - c) / w) ** 2, y = Math.round(89 - t * k ** 0.8 * (0.8 + 0.2 * Math.sin(x / 7 + s)) - h(x + s) * 1.4); if (y < 89) { b.box(x, y, 1, 89 - y, T('#4b7285', far)); if (h(x * 3 + s) > 0.5) b.dot(x, y, T('#7fa6a4', far)); } } };
      isle(a - 96, 60, 9, 0.5, 1); isle(a + 20, 74, 14, 0.46, 5); isle(a + 130, 60, 10, 0.5, 9); isle(a - 40, 38, 11, 0.3, 14); isle(a + 78, 46, 8, 0.28, 21); isle(a + 190, 70, 13, 0.4, 25); isle(a + 270, 60, 9, 0.3, 31);
    } else {
      hills(b, L, R, 86, 7, 89, ['#3f7068', '#63937a'], T, 0.3, 8, 1, -1e4, bx(145));
      hills(b, L, R, 87, 3, 89, ['#4f7f78', '#6d9b84'], T, 0.42, 11, 1, bx(136), bx(176));
      const c = bx(184);
      massif(b, L, R, [[-210, 89], [-170, 78], [-146, 70], [-124, 66], [-106, 58], [-96, 60], [-78, 50], [-70, 53], [-56, 46], [-47, 49], [-38, 40], [-35, 34], [-32, 40], [-29, 41], [-25, 33], [-21, 41], [-8, 48], [10, 44], [26, 52], [40, 47], [58, 43], [74, 52], [96, 49], [120, 57], [150, 53], [190, 64], [240, 60], [300, 70], [620, 74]].map(([x, y]) => [x + c, y]), 90, T, 0.22, { seed: 63, rough: 2, rock: ['#33586a', '#4a7580', '#6a9490'] });
      hills(b, L, R, 82, 9, 89, ['#28594f', '#477d62'], T, 0.16, 6, 1, c - 170);
    }
  },

  mid(b, L, R, day, T, P) {
    const wet = P.water;
    for (let x = L; x < R; x++) {
      for (let y = 88; y < 115; y++) {
        if (wetAt(x, y, day)) { b.dot(x, y, y < 95 ? mix(wet[0], wet[1], (y - 88) / 7) : mix(wet[1], wet[2], (y - 95) / 16)); continue; }
        if (y === 88) continue;
        if (wetAt(x + 2, y, day) || wetAt(x - 2, y, day)) { b.dot(x, y, T('#d9cda6', 0.1)); continue; }
        const row = Math.floor((y - 89) ** 0.8), patch = Math.floor((x + row * 23) / (34 + row * 5)) + row * 3, k = ground(mileAt((x - (y - 88) * 2.4 + h(x * 3 + y) * 3) / MID), day);
        const set = GROUND[k], c = set[((patch % set.length) + set.length) % set.length];
        b.dot(x, y, T(h(x * 3 + y * 41) > 0.86 ? mix(c, '#f1e6a0', 0.25) : h(x + y * 19) > 0.82 ? mix(c, '#2c5140', 0.3) : c, 0.16 - (y - 89) * 0.008));
      }
      if (wetAt(x, 88, day)) b.dot(x, 88, mix(wet[0], P.land[1], 0.4));
    }
    const woods = (a, c, base, lo, hi, thick, seed, far = 0.13, tone, leaves = 0.18) => { const q = seeded(seed); for (let x = mx(a); x < mx(c); x += 2 + Math.floor(q() * thick)) { const kind = q(), up = q(), size = q(); if (kind > leaves) fir(b, x, base + Math.floor(up * 4), Math.floor(lo + size * (hi - lo)), T, far, 11000 + x, ...(tone || [])); else leafy(b, x, base + 2, 4 + Math.floor(size * 3), T, far, 13000 + x); } };
    (day === 1 ? dayOne : dayTwo)(b, L, R, T, P, woods);
  },

  // The verge and the road itself
  near(b, L, R, day, T, P) {
    const x0 = (m) => Math.round(pos(m));
    const kind = (m) => (day === 1 ? (m > 83 && m < 98.5 ? 'wall' : m >= 98.5 || m < 4 ? 'quay' : 'grass') : m < 108.5 || m > 179 ? 'quay' : m > 166.3 && m < 176.7 ? 'bridge' : 'grass');
    for (let x = L; x < R; x++) {
      const m = mileAt(x), k = kind(m);
      if (k === 'grass') {
        const top = 107 - Math.round(1.6 * Math.sin(x / 23) + 1.2 * Math.sin(x / 9.3)) - (h(x * 5) > 0.75 ? 1 : 0), dry = (n) => day === 1 && m + n > 50 && m + n < 82, dark = (n) => day === 1 && m + n > 35.5 && m + n < 47.5, stray = (y) => (h(x * 13 + y * 31) - 0.5) * 3;
        for (let y = top; y < 115; y++) { const c = y - top < 2 ? '#a9bd62' : ['#5f9a4c', '#6ea653', '#528b48'][Math.floor(h(x * 3 + y * 57) * 3)]; b.dot(x, y, T(dry(stray(y)) ? mix(c, '#d8b65e', 0.4) : dark(stray(y)) ? mix(c, '#27583f', 0.5) : c)); }
        if (dark(0) && h(x * 9 + 2) > 0.6) for (let i = 0; i < 5; i++) b.dot(x + (i % 2 ? i >> 1 : -(i >> 1)), top - 3 + (i >> 1), T('#3f7f4c'));   // ferns
        else if (h(x * 11 + 5) > 0.93) { b.box(x, top - 2, 1, 3, T('#7fae58')); b.dot(x, top - 3, T(['#ffffff', '#f2c94c', '#b88ad6'][Math.floor(h(x) * 3)])); }
      } else if (k === 'wall') {
        // Chuckanut's low sandstone wall
        b.box(x, 107, 1, 8, T(h(Math.floor(x / 6) * 7 + 1) > 0.5 ? '#b39a7c' : '#a58c71')); if (x % 6 === 0) b.box(x, 108, 1, 6, T('#7f6b58')); b.dot(x, 107, T('#dcc6a4')); b.dot(x, 111, T('#8a745e'));
      } else if (k === 'quay') {
        b.dot(x, 106, T('#e4e1d8')); b.dot(x, 107, T('#8d929a')); if (x % 12 === 0) b.box(x, 105, 2, 10, T('#5a6470')); if (x % 3 === 0) b.box(x, 108, 1, 6, T('#74808c')); b.box(x, 113, 1, 2, T('#a3a5a4'));
      } else {
        b.dot(x, 105, T('#eef1f0')); if (x % 16 === 0) b.box(x, 104, 2, 11, T('#c9d0d2')); if (x % 4 === 0) b.box(x, 106, 1, 7, T('#a9b4ba')); b.box(x, 112, 1, 3, T('#bcc4c7')); b.dot(x, 113, T('#8b979f'));
      }
      b.dot(x, 115, T('#d8d4c4')); b.box(x, 116, 1, 9, T('#59616d')); b.dot(x, 116, T('#737b86'));
      if (h(x * 7 + 3) > 0.75) b.dot(x, 117 + Math.floor(h(x) * 7), T('#6a727e'));
      b.dot(x, 118, T(((x % 40) + 40) % 40 < 38 ? '#eae6d6' : '#8b9098')); b.box(x, 125, 1, 3, T('#3f4752'));
    }
    // Trees by the road. Thick where the view turns, none in front of a place
    const stand = (a, c, gap, lo, hi, seed) => { const q = seeded(seed); for (let x = x0(a); x < x0(c); x += gap + Math.floor(q() * gap)) { const t = q(), n = q(); if (n < 0.78) fir(b, x, 112, Math.floor(lo + t * (hi - lo)), T, 0, 30000 + x, '#173f36', '#3a7a55'); else leafy(b, x, 112, 9 + Math.floor(t * 6), T, 0, 31000 + x); } };
    if (day === 1) {
      stand(-86, -11, 22, 28, 66, 5); stand(4.6, 8.4, 12, 46, 82, 3); stand(17.6, 24, 11, 40, 84, 9); stand(37, 46.5, 34, 74, 104, 17); stand(50.8, 54.6, 14, 34, 74, 23); stand(79.8, 83.4, 12, 44, 86, 41);
      for (const m of [17, 26, 34.2]) { leafy(b, x0(m), 111, 7, T, 0, 22000 + x0(m)); leafy(b, x0(m) + 11, 112, 5, T, 0, 22100 + x0(m)); }
    } else {
      stand(111, 112.2, 14, 40, 70, 3); stand(136.5, 139.6, 14, 36, 76, 13); stand(145.4, 147, 15, 34, 66, 29); stand(161, 166, 13, 38, 78, 37); stand(176.8, 178.6, 15, 36, 64, 43);
      for (const m of [113.4, 154.6]) { leafy(b, x0(m), 111, 7, T, 0, 22000 + x0(m)); leafy(b, x0(m) + 11, 112, 5, T, 0, 22100 + x0(m)); }
    }
    const fence = (a, c) => { for (let x = Math.max(L, x0(a)); x < Math.min(R, x0(c)); x++) { b.dot(x, 104, T('#d9cfb8')); b.dot(x, 107, T('#b7ab93')); if (x % 14 === 0) b.box(x, 102, 2, 9, T('#efe6d0')); } };
    if (day === 1) fence(47.6, 51.5); else fence(115, 121);
    // Power poles over the flats
    const [from, to] = day === 1 ? [57, 78] : [124, 136];
    for (let m = from; m <= to; m += day === 1 ? 7 : 6) { const step = day === 1 ? 7 : 6, x = x0(m), w = T('#5b4a42'), n = x0(m + step); b.box(x, 52, 2, 60, w); b.box(x - 5, 55, 12, 1, w); b.box(x - 5, 54, 1, 1, w); b.box(x + 6, 54, 1, 1, w); if (m + step <= to) for (const o of [-5, 6]) for (let i = 0; i < n - x; i++) b.dot(x + o + i, 54 + 7 * (1 - ((i / (n - x)) * 2 - 1) ** 2), alpha(w, 0.55)); }
    if (day === 1) for (let i = 0; i < 30; i++) { const x = x0(71.5) + i * 5 + Math.floor(h(i) * 3), t = 8 + Math.floor(h(i * 3) * 5); b.box(x, 111 - t, 1, t, T('#5d8f45')); b.box(x - 1, 109 - t, 3, 3, T('#f3c33c')); b.dot(x, 110 - t, T('#6b4426')); b.dot(x + 1, 113 - t, T('#6fa550')); }
    // Lamps by the water
    const at = day === 1 ? [-19, -11, -3.4, 99.6, 102.3, 108.2, 113, 121] : [80, 88, 97, 102.3, 108.2, 179.6, 182.3, 186.6, 191, 196];
    if (day === 1) { madrona(b, x0(85.3), T); madrona(b, x0(97.9), T, -1); }
    for (const m of at) { const x = x0(m), w = T('#2c3646'); if (b.off(x, 30)) continue; b.box(x, 74, 1, 40, w); b.box(x - 1, 108, 3, 6, w); b.box(x - 2, 72, 5, 1, w); b.box(x - 1, 73, 3, 3, mix(T('#dfe9ec'), PEARL, P.lamps)); if (P.lamps > 0.05) { b.glow(x, 75, 20, '#ff9f38', 0.42 * P.lamps); b.glow(x, 75, 8, LAMP, 0.6 * P.lamps); } }
  },
};

// Water shows between these miles, on day one and day two
const WATER = { 1: [[-90, 4.6], [8.4, 18.6], [82.6, 98.2], [102.6, 140]], 2: [[139.4, 161.4], [166.4, 176.8], [180, 280]] };
// The Peace Arch's lawn, which covers some of the bay
const lawn = (x) => { const a = mx(BORDER); return Math.round(9 * smooth((x - a + 74) / 34) * smooth((a + 62 - x) / 34)); };
// Shores run out toward the road, so land gets wider the nearer it is
export const wetAt = (x, y, day) => { const o = (y - 88) * 2.1 + Math.floor(h(y * 7) * 3); const l = mileAt((x - o) / MID), r = mileAt((x + o) / MID); return WATER[day].some(([a, c]) => l > a && r < c) && !(day === 2 && y >= 104 - lawn(x) && lawn(x)); };
const GROUND = { green: ['#4f8752', '#5b9357', '#457a4d'], farm: ['#8fae5a', '#d9c06c', '#6d9d50', '#c7b765', '#7fa553'], gold: ['#e3bd58', '#edca68', '#d8ae4c'], floor: ['#86a85a', '#9bb761', '#6f9a55'] };
const ground = (m, day) => (day === 1 ? (m > 57 && m < 79.5 ? 'gold' : m > 52 && m < 80.5 ? 'farm' : m > 35 && m < 48 ? 'floor' : 'green') : m > 107 && m < 138 ? 'farm' : 'green');

function dayOne(b, L, R, T, P, woods) {
  const lamp = P.lamps > 0.35, H2 = (c, f = 0.05) => T(c, f);
  if (L < mx(30)) {
    // Seattle over Lake Union, looking west
    const z = mx(0), land = T('#3f6b58', 0.12), q = seeded(515);
    for (let x = Math.max(L, z - 700); x < Math.min(R, mx(5)); x++) b.box(x, 91 - 3 - Math.round(2 * Math.sin(x / 19) + h(x) * 1.4), 1, 5, land);
    for (let x = z - 108; x < z + 66; x += 4 + Math.floor(q() * 4)) block(b, x, 89, 5 + Math.floor(q() * 4), 4 + Math.floor(q() * 6 + 14 * Math.exp(-(((x - z - 28) / 28) ** 2))), T, P, { far: 0.24, wall: '#6f8499', side: '#586c84' });
    [[-2, 20, 9], [6, 30, 8], [13, 25, 10], [24, 41, 9, 1], [34, 33, 7], [40, 37, 10], [51, 28, 9], [61, 20, 9], [-30, 9, 9], [-18, 12, 8]].forEach(([o, t, w, dark], i) => block(b, z + o, 90, w, t, T, P, dark ? { wall: '#2c3a50', side: '#1f2a3e', glass: '#4d6a86', far: 0.1 } : { far: 0.12, wall: i % 2 ? '#6b8ba3' : '#7d8897', side: i % 2 ? '#4e6f8a' : '#5f6a7c' }));
    b.box(z + 28, 45, 1, 4, T('#2c3a50', 0.1));
    const n = z - 44, steel = H2('#eef3f0'), dim = H2('#6f838f');   // the Space Needle
    for (const a of [-1, 1]) { b.line(n + a * 4, 90, n + a, 68, a < 0 ? steel : dim); b.line(n + a, 68, n + a * 3, 51, a < 0 ? steel : dim); }
    b.box(n, 52, 1, 38, dim); b.box(n - 3, 76, 7, 1, dim); b.box(n - 4, 50, 9, 1, dim); b.box(n - 9, 47, 19, 2, steel); b.box(n - 7, 49, 15, 1, lamp ? LAMP : T('#5b7180')); b.box(n - 6, 46, 13, 1, dim); b.box(n - 4, 44, 9, 2, steel); b.box(n - 1, 41, 3, 3, dim); b.box(n, 33, 1, 8, steel);
    // Houseboats along the far shore
    for (let i = 0; i < 9; i++) house(b, z - 104 + i * 9, 92, 7, 3, ['#a8564a', '#4f7f8a', '#d9b36a', '#7a8f6a'][i % 4], '#4a5360', T, P, i);
    for (let x = Math.max(L, mx(8)); x < Math.min(R, mx(19)); x++) { const t = 2 + Math.round(h(x * 3) * 2.4); b.box(x, 89 - t, 1, t, T('#40685c', 0.22)); }
    woods(-85, -10.5, 91, 9, 17, 5, 61); woods(4.4, 9, 92, 14, 28, 4, 88); woods(17.6, 25, 92, 14, 28, 4, 89);
  }
  if (R > mx(22) && L < mx(56)) {
    // Snohomish, a brick main street and a steeple across the river flats
    const s = mx(30);
    [['#a4523f', 9, 9], ['#d8c9a4', 8, 8], ['#8c4238', 10, 10], ['#6f8a8a', 8, 8], ['#b9674a', 9, 9], ['#e4dcc6', 7, 7], ['#94503f', 8, 9]].reduce((x, [c, w, t], i) => { block(b, x, 96, w, t + 3, T, P, { wall: c, side: mix(c, '#2a2430', 0.35), glass: '#cfe0df', far: 0.05, gap: 4, warm: 1, roof: '#f0e6d2' }); return x + w + (i % 2); }, s - 32);
    if (!b.off(s + 38, 30)) { b.box(s + 32, 80, 6, 16, H2('#f0ebe0')); b.box(s + 36, 80, 2, 16, H2('#b8b4b0')); for (let i = 0; i < 9; i++) { const t = Math.ceil((i + 1) / 3); b.box(s + 35 - t, 71 + i, 2 * t, 1, H2('#5a6670')); }; b.box(s + 34, 84, 2, 3, lamp ? LAMP : T('#7d95a2')); }
    for (let i = 0; i < 4; i++) house(b, s + 44 + i * 9, 95 + (i % 2) * 2, 7, 4, ['#efe9dc', '#8ea39a', '#d9b98a', '#a9b6b8'][i], '#4a5360', T, P, i + 3);
    leafy(b, s - 40, 97, 6, T, 0.06, 71); leafy(b, s + 41, 98, 5, T, 0.06, 72);
    // The Centennial Trail, three walls of firs with the light coming through
    woods(33.6, 49.6, 90, 26, 48, 4, 131, 0.42, ['#4f8a72', '#a9c987'], 0); woods(34.4, 48.6, 94, 34, 62, 9, 132, 0.2, ['#2f6d58', '#7fae6a'], 0.06); woods(35.4, 47.4, 99, 40, 74, 22, 133, 0.05, ['#1f5447', '#4f8f63'], 0);
    barn(b, mx(49.9) + 6, 98, T, P, '#b03c30', 1.25);   // the red barn at the end of the trail
  }
  if (R > mx(50) && L < mx(86)) {
    // The Skagit in August, long after the tulips: gold grain, potatoes, barns
    woods(52, 54.6, 92, 12, 22, 4, 17); leafy(b, mx(59) - 6, 93, 6, T, 0.12, 71); house(b, mx(59), 92, 12, 6, '#f1ead9', '#56636f', T, P, 4); leafy(b, mx(59) + 16, 93, 5, T, 0.12, 72);
    for (let i = 0; i < 34; i++) if (h(i * 7) > 0.35) leafy(b, mx(55) + i * 7, 90, 2 + (i % 3 ? 1 : 2), T, 0.3, 300 + i);
    const a = mx(67.5); barn(b, a, 95, T, P, '#b23e32', 1.35);
    if (!b.off(a + 28, 20)) { b.box(a + 25, 78, 6, 17, H2('#e6ecec')); b.box(a + 29, 78, 2, 17, H2('#96a3ab')); b.box(a + 26, 76, 4, 2, H2('#46566a')); b.box(a + 27, 75, 2, 1, H2('#46566a')); }
    barn(b, mx(75.5), 93, T, P, '#ded6c4', 0.9);
    for (const [m, y] of [[62, 98], [63.6, 100], [71.4, 99], [73, 97], [78, 100]]) { const x = mx(m); b.disc(x, y, 2, T('#c08f3e')); b.dot(x - 1, y - 1, T('#f6e0a0')); b.box(x - 2, y + 3, 5, 1, T('#96723a')); }
    woods(79, 82.4, 92, 14, 28, 4, 44);
  }
  if (R > mx(92)) {
    // Bellingham: houses up the hill, brick by the water, the old city hall
    const c = mx(105), o = mx(101.5), w0 = mx(98.4);
    for (let x = Math.max(L, w0 - 6); x < Math.min(R, c + 460); x++) { const t = Math.round((9 + 2 * Math.sin(x / 13)) * smooth((x - w0 + 6) / 40) * (1 - 0.72 * smooth((x - o - 52) / 50))); b.box(x, 95 - t, 1, t + (x < mx(103) ? 2 : -6), T(h(x * 3) > 0.5 ? '#3f7350' : '#376848', 0.1)); }
    for (let i = 0; i < 15; i++) house(b, w0 + 8 + i * 8 + Math.floor(h(i) * 4), 88 + (i % 3) * 3, 6, 3 + (i % 2), ['#d9d2c3', '#a9b6b8', '#b98d74', '#8ea39a'][i % 4], '#4a5360', T, P, i);
    for (const [a, w, t, k] of [[-46, 14, 11, '#9a4a3c'], [-31, 12, 14, '#c2a27c'], [18, 15, 12, '#8d4a41']]) block(b, o + a, 98, w, t, T, P, { wall: k, side: mix(k, '#2a2430', 0.35), glass: '#c9d8d8', far: 0.05, gap: 4, warm: 1, lit: 1.3, roof: '#efe2ca' });
    if (!b.off(o, 30)) {
      const brick = T('#a8483a', 0.04), shade = T('#7c3230', 0.04), stone = T('#e0cba8', 0.04), slate = T('#4b5a68', 0.04), win = P.lamps > 0.3 ? LAMP : T('#8fa9b5');
      b.box(o - 13, 80, 27, 18, brick); b.box(o + 6, 80, 8, 18, shade); b.box(o - 13, 80, 27, 1, stone); b.box(o - 13, 89, 27, 1, stone);
      for (const a of [-13, 8]) { b.box(o + a, 74, 6, 6, a < 0 ? brick : shade); b.box(o + a, 74, 6, 1, stone); b.box(o + a + 2, 76, 2, 3, win); for (let i = 0; i < 3; i++) b.box(o + a + i, 73 - i, 6 - 2 * i, 1, slate); }
      for (let i = -11; i < 13; i += 4) { b.box(o + i, 83, 2, 4, win); b.box(o + i, 92, 2, 4, h(i + 50) < 0.6 ? win : T('#5d6b78')); }
      b.box(o - 4, 64, 8, 16, brick); b.box(o + 1, 64, 3, 16, shade); b.box(o - 5, 71, 10, 1, stone); b.box(o - 5, 63, 10, 1, stone); b.box(o - 2, 66, 4, 3, PEARL); b.box(o - 1, 65, 2, 5, PEARL); b.box(o - 1, 66, 1, 2, '#33302f'); b.dot(o, 67, '#33302f'); for (let i = 0; i < 8; i++) b.box(o - 4 + Math.floor(i / 2), 62 - i, 8 - 2 * Math.floor(i / 2), 1, slate); b.box(o, 50, 1, 5, slate);
    }
    for (let x = Math.max(L, w0); x < Math.min(R, mx(102.6) + 4); x++) { b.box(x, 98, 1, 17, T('#6b6f74', 0.02)); b.dot(x, 98, T('#a7a59d', 0.02)); }
    // The harbour: boats on their moorings and a long pier with lamps
    for (let i = 0; i < 5; i++) mast(b, c - 37 + i * 8, 95 + (i % 2) * 2, 12 + (i * 5) % 7, T);
    const p = c + 42, deck = T('#3c4654', 0.02), rail = T('#7d8794', 0.04);
    for (let x = p; x < p + 420; x++) { if (b.off(x, 1)) continue; b.box(x, 97, 1, 2, deck); b.dot(x, 96, rail); b.dot(x, 92, rail); if (x % 7 === 0) { b.box(x, 92, 1, 5, rail); b.box(x, 99, 2, 9, deck); } if (x % 7 === 4) b.dot(x, 102, deck); }
    for (let x = p + 6; x < p + 420; x += 27) { if (b.off(x, 24)) continue; b.box(x, 81, 1, 16, deck); b.box(x - 1, 80, 3, 2, lamp ? PEARL : T('#dfe9ec')); if (P.lamps > 0.05) { b.glow(x, 81, 13, '#ff9d44', 0.6 * P.lamps); b.glow(x, 81, 5, PEARL, 0.6 * P.lamps); } }
  }
}
function mast(b, x, y, t, T) { if (b.off(x, 14)) return; b.box(x - 3, y, 8, 2, T('#eef0ec')); b.box(x - 2, y + 2, 6, 1, T('#7d8b98')); b.box(x, y - t, 1, t, T('#dfe5e6')); b.line(x, y - t, x + 4, y - 1, T('#8697a3', 0.3)); }
// Lights that lie on the water after dark, in middle-layer pixels
export const LIGHTS = () => { const c = mx(105); return [[c + 48, 12], [c + 75, 12], [c + 102, 12], [c + 129, 12], [c + 156, 12], [mx(102.3) + 14, 8]]; };

function dayTwo(b, L, R, T, P, woods) {
  if (L < mx(142)) {
    // Out of Bellingham and into Whatcom County's berry fields, with Baker over them
    const c = mx(105);
    for (let x = L; x < Math.min(R, mx(109)); x++) b.box(x, 98, 1, 17, T('#6b6f74', 0.02));
    for (let i = 0; i < 34; i++) house(b, c - 250 + i * 8 + Math.floor(h(i + 9) * 4), 89 + (i % 3) * 3, 6, 3 + (i % 2), ['#d9d2c3', '#a9b6b8', '#b98d74', '#8ea39a'][i % 4], '#4a5360', T, P, i);
    [[14, 12, '#b9b0a0'], [12, 15, '#a05a45'], [15, 11, '#8d4a41'], [14, 14, '#c2a27c'], [13, 10, '#8f9ba3'], [14, 13, '#9a4a3c'], [12, 9, '#c2a27c'], [16, 12, '#7d8a8c'], [13, 14, '#a8584a'], [15, 9, '#b9b0a0'], [12, 11, '#8d4a41']].reduce((x, [w, t, k], i) => { block(b, x, 99, w, t, T, P, { wall: k, side: mix(k, '#2a2430', 0.35), glass: '#c9d8d8', far: 0.05, gap: 4, warm: 1, roof: '#efe2ca' }); return x + w + (i % 3 ? 1 : 7); }, c - 158);
    leafy(b, c + 8, 99, 6, T, 0.05, 41); leafy(b, c + 24, 99, 5, T, 0.05, 42); house(b, c + 13, 99, 9, 5, '#efe9dc', '#5b6671', T, P, 3);
    woods(109.6, 111.6, 92, 9, 16, 5, 27); barn(b, mx(117), 95, T, P, '#a83c34', 1.15); house(b, mx(120.4), 94, 11, 6, '#efe9dc', '#5b6671', T, P, 9); leafy(b, mx(122.4), 96, 6, T, 0.05, 88);
    for (let i = 0; i < 26; i++) if (h(i * 5) > 0.3) leafy(b, mx(112) + i * 8, 90, 2 + (i % 3 ? 1 : 2), T, 0.3, 330 + i);
    barn(b, mx(132), 94, T, P, '#e2dccd', 1); woods(136.4, 140, 92, 12, 24, 4, 55);
  }
  if (R > mx(136) && L < mx(170)) {
    // The Peace Arch on its lawn above the bay
    const a = mx(151), wet = P.water;
    for (let x = Math.max(L, a - 74); x < Math.min(R, a + 62); x++) { const t = lawn(x); b.box(x, 104 - t, 1, t + 11, T(h(x * 7) > 0.6 ? '#6fae5a' : '#62a354', 0.03)); }
    if (!b.off(a, 60)) {
      const white = T('#fbf8f0', 0.02), gray = T('#c3c9cc', 0.02), dark = T('#7f8b96', 0.02);
      for (let i = 0; i < 12; i++) b.box(a - 5 - i * 0.9, 95 + i, 11 + i * 1.8, 1, T('#e4d6ae', 0.03));
      b.box(a - 13, 66, 27, 29, white); b.box(a + 8, 66, 6, 29, gray); b.box(a - 6, 76, 12, 19, dark); b.box(a - 7, 75, 14, 1, gray);
      b.box(a - 4, 77, 8, 18, mix(wet[0], P.sky[4], 0.5)); b.box(a - 4, 88, 8, 4, wet[1]); b.box(a - 4, 92, 8, 3, T('#62a354'));
      b.box(a - 15, 64, 31, 2, white); b.box(a - 14, 66, 29, 1, dark); b.box(a - 12, 60, 25, 4, white); b.box(a + 8, 60, 5, 4, gray); b.box(a - 13, 59, 27, 1, gray); b.box(a - 14, 93, 9, 2, gray); b.box(a + 6, 93, 9, 2, dark); b.box(a - 11, 69, 1, 23, gray); b.box(a + 11, 69, 1, 23, dark);
      for (const k of [-9, 9]) b.box(a + k, 42, 1, 17, T('#d9dee0'));
      // The gardens
      for (const side of [-1, 1]) for (let i = 0; i < 26; i++) { const x = a + side * (17 + i); b.box(x, 100, 1, 3, T('#3b7a43')); b.dot(x, 99 + (h(i * 7) > 0.5), T(['#e14b4b', '#ffffff', '#f0a63c', '#e14b4b'][i % 4])); b.dot(x, 101, T(['#ffd45e', '#e14b4b', '#ffffff'][i % 3])); }
    }
    woods(145.6, 146.9, 94, 10, 18, 5, 21);
    // White Rock's pier, and the boulder that gives the town its name
    const p = mx(155.4), q = mx(160), timber = T('#6b5648', 0.06), plank = T('#b59b80', 0.06);
    for (let x = p; x < q; x++) { if (b.off(x, 1)) continue; b.dot(x, 95, plank); b.dot(x, 96, timber); b.dot(x, 92, T('#efe9dc', 0.06)); if (x % 5 === 0) { b.box(x, 92, 1, 4, T('#efe9dc', 0.06)); b.box(x, 97, 1, 6, timber); } }
    house(b, p - 1, 95, 8, 5, '#f3efe4', '#a8483a', T, P, 6);
    if (!b.off(q + 14, 20)) { [[3, 5], [1, 9], [0, 12], [-1, 15], [-2, 17], [-2, 18], [-3, 19], [-3, 19]].forEach(([o, w], i) => { b.box(q + 8 + o, 97 + i, w, 1, T('#fdfdfa', 0.02)); b.box(q + 8 + o + Math.round(w * 0.66), 97 + i, w - Math.round(w * 0.66), 1, T('#c3ccd0', 0.03)); }); b.box(q + 9, 101, 5, 1, T('#d5dbdc', 0.03)); b.box(q + 15, 99, 1, 4, T('#d5dbdc', 0.03)); b.box(q + 4, 105, 21, 1, T('#7d8a62', 0.03)); }
    [['#d9b98a', 7, 7], ['#efe9dc', 8, 9], ['#6f9aa3', 7, 6], ['#c96f52', 8, 8], ['#efe9dc', 7, 10], ['#8ea39a', 8, 7]].reduce((x, [k, w, t]) => { block(b, x, 95, w, t, T, P, { wall: k, side: mix(k, '#2a2430', 0.3), glass: '#e3eef0', far: 0.1, gap: 3, warm: 1 }); return x + w + 1; }, q + 24);
    woods(162.4, 166.6, 92, 14, 28, 4, 66);
  }
  if (R > mx(160) && L < mx(181)) {
    // The Fraser: SkyBridge with its long fans of cable
    const f = mx(170.8), con = T('#d5dadb', 0.1), cs = T('#8d9aa5', 0.12);
    for (let x = Math.max(L, mx(165.6)); x < Math.min(R, mx(176.4)); x++) { b.box(x, 78, 1, 2, con); b.dot(x, 80, cs); }
    for (const k of [-24, 24]) { for (const o of [-1, 1]) b.line(f + k + o * 3, 100, f + k + o, 48, con); b.box(f + k, 46, 1, 32, con); b.box(f + k, 50, 1, 14, T('#a85a4a', 0.12)); b.box(f + k - 3, 74, 7, 1, cs); for (let i = 1; i <= 7; i++) for (const o of [-1, 1]) b.line(f + k, 46 + i * 2, f + k + o * i * 3.2, 78, T('#eef2f2', 0.25)); }
    woods(176.8, 179.6, 92, 10, 20, 4, 31);
  }
  if (R > mx(172)) {
    // Vancouver over False Creek, looking north: the Lions Gate far left, downtown, BC Place, Science World
    const v = mx(184), glassy = [['#7fa9bb', '#5d8aa1'], ['#9fb9c4', '#7d9caa'], ['#6f97a6', '#4f7888'], ['#b6c3c6', '#8d9ea5'], ['#86b3ae', '#5f8f8d']], q = seeded(202);
    const l = v - 122, green = T('#93d0b6', 0.04), gd = T('#5f9f8a', 0.06);
    if (!b.off(l, 60)) {
      b.box(l - 30, 79, 70, 1, green); b.box(l - 30, 80, 70, 1, gd);
      for (const k of [-16, 18]) { b.box(l + k, 60, 1, 29, green); b.box(l + k + 3, 60, 1, 29, gd); for (const y of [61, 68, 75]) b.box(l + k, y, 4, 1, green); }
      for (let i = 0; i <= 31; i++) { const y = 61 + 15 * (1 - ((i - 15.5) / 15.5) ** 2); b.dot(l - 13 + i, y, green); if (i % 3 === 0) b.line(l - 13 + i, y, l - 13 + i, 79, alpha(gd, 0.6)); }
      for (let i = 0; i < 18; i++) { b.dot(l - 17 - i, 61 + i, green); b.dot(l + 22 + i, 61 + i, green); }
    }
    for (let x = Math.max(L, mx(179.4)); x < R; x++) { const t = 3 + Math.round(h(x) * 2); b.box(x, 91 - t, 1, t + 1, T('#39654f', 0.1)); }
    { const q2 = seeded(77); for (let x = l + 20; x < v - 66; x += 3) fir(b, x, 91, 7 + Math.floor(q2() * 9), T, 0.1, 12000 + x); }   // Stanley Park
    for (let x = v - 70; x < v + 210; x += 4 + Math.floor(q() * 4)) { const g = glassy[Math.floor(q() * 5)]; block(b, x, 91, 5 + Math.floor(q() * 3), 7 + Math.floor(q() * 8 + 15 * Math.exp(-(((x - v + 12) / 46) ** 2))), T, P, { wall: g[0], side: g[1], glass: '#cfe6ea', far: 0.22, gap: 2 }); }
    [[-68, 17, 6], [-60, 24, 7], [-51, 20, 6], [-43, 29, 7], [-34, 25, 6], [-26, 34, 7], [-17, 30, 6], [-9, 43, 8, 1], [1, 35, 7], [10, 31, 6], [18, 38, 7], [27, 26, 6], [35, 20, 6], [101, 20, 7], [110, 28, 6], [118, 22, 7], [186, 16, 7], [196, 21, 6]].forEach(([o, t, w, tall], i) => { const g = glassy[i % 5]; block(b, v + o, 91, w, t, T, P, { wall: g[0], side: g[1], glass: '#e0f2f3', far: 0.07, gap: 2 }); if ((tall || i % 4 === 0) && !b.off(v + o, 20)) b.box(v + o + 2, 91 - t - 3, w - 4, 3, T(g[1], 0.07)); });
    const s = v + 70;   // BC Place, with its ring of masts
    if (!b.off(s, 50)) {
      const cream = T('#f8f5e6', 0.03), cool = T('#bccbd2', 0.03), dim = T('#5d7684', 0.05);
      b.box(s - 25, 79, 51, 12, dim); for (let i = -23; i < 26; i += 4) b.box(s + i, 80, 2, 10, T('#89a3af', 0.05));
      for (let j = 0; j < 7; j++) { const w = Math.round(28 * Math.sin(((j + 2) / 9) * Math.PI / 2)); b.box(s - w, 72 + j, 2 * w + 1, 1, j < 5 ? cream : cool); }
      for (let i = -6; i <= 6; i++) { const x = s + i * 4.4, top = 60 + Math.abs(i) * 0.9; b.line(x, 77, x + i * 0.75, top, cream); b.line(x + i * 0.75, top + 1, s + i * 2.4, 73, alpha(cool, 0.8)); }
    }
    const d = v + 158;   // Science World's dome
    if (!b.off(d, 30)) { b.box(d - 14, 84, 29, 7, T('#e6ebea', 0.04)); b.box(d - 14, 88, 29, 1, T('#5b9fc0', 0.04)); for (let j = -9; j <= 6; j++) { const w = Math.floor(Math.sqrt(90 - j * j)); for (let i = -w; i <= w; i++) b.dot(d + i, 76 + j, T((i + j * 2) % 4 === 0 || (i - j * 2) % 4 === 0 ? '#8fa6b2' : i < -2 ? '#f4f8f8' : '#c5d3d9', 0.03)); } }
    for (let x = Math.max(L, v - 72); x < R; x++) { b.dot(x, 91, T('#d9dcd6', 0.05)); if (h(x * 3) > 0.45) b.box(x, 88 + h(x) * 2, 2, 2, T('#4d8a5a', 0.06)); }
  }
}
export function bike(b, x, frame) {
  for (const n of [x - 9, x + 9]) for (let j = 0; j < 40; j++) { const a = (j * Math.PI) / 20; b.dot(n + 5 * Math.sin(a), 109 + 5 * Math.cos(a), '#7992a4'); b.dot(n + 6 * Math.sin(a), 109 + 6 * Math.cos(a), INK); }
  for (const [a, c, d, e] of [[-9, 109, -3, 101], [-9, 109, 0, 109], [-3, 101, 6, 101], [6, 101, 9, 109], [0, 109, 6, 101], [-4, 99, 0, 109]]) b.line(x + a, c, x + d, e, frame);
  b.box(x - 7, 98, 6, 1, INK); b.box(x + 5, 99, 5, 1, INK); b.box(x + 9, 100, 1, 2, INK);
}

// ── Tiles: 256 pixels wide, painted when they're about to be needed ──
const TILE = 256;
export { fir, leafy, massif, hills, block, barn, house };
export function world(palettes, keys, painters = PAINT) {
  const cache = new Map();
  function tile(name, day, key, n) {
    const id = `${name}/${day}/${key}/${n}`;
    let c = cache.get(id);
    if (c) { cache.delete(id); cache.set(id, c); return c; }
    c = Object.assign(document.createElement('canvas'), { width: TILE, height: 128 });
    const g = c.getContext('2d'), L = n * TILE, R = L + TILE, P = palettes(keys[key]);
    g.translate(-L, 0);
    const s = sheet(g, L, 0, TILE, 128, true), p = pens(g, s);
    const b = { ...p, off: (x, w) => x + w < L || x - w > R, box: (x, y, w, t, col) => { if (x + w >= L && x <= R) p.box(x, y, w, t, col); }, dot: (x, y, col) => { if (x >= L - 1 && x <= R) p.box(x, y, 1, 1, col); } };
    const T = tinter(keys[key], P);
    try {
      if (name === 'cloud') {
        const w = TILE * 4;
        [[20, 40, 60, 9], [96, 27, 74, 7], [190, 46, 52, 7], [262, 33, 88, 12], [380, 42, 66, 8], [470, 25, 60, 6], [545, 44, 84, 11], [650, 34, 46, 6], [730, 45, 70, 9], [830, 28, 64, 7], [915, 40, 80, 11]].forEach(([x, y, a, t], i) => { for (const o of [0, -w, w]) if (!b.off(x + o + a / 2, a / 2 + 16)) cloudOn(g, p.box, P, 0, P.day, x + o, y, a, t, 640 + i * 53); });
      } else if (VIEWS[name]) VIEWS[name](b, L, R, T);
      else painters[name](b, L, R, day, T, P);
    } finally { s?.done(); }
    cache.set(id, c);
    if (cache.size > 120) cache.delete(cache.keys().next().value);
    return c;
  }
  // Which tiles a strip needs when its zero sits at x on a canvas W wide
  const span = (x, W) => { const out = []; for (let n = Math.floor(-x / TILE); n * TILE + x < W; n++) out.push(n); return out; };
  return {
    lay(g, W, name, day, key, x, y = 0) { for (const n of span(x, W)) g.drawImage(tile(name, day, key, name === 'cloud' ? ((n % 4) + 4) % 4 : n), n * TILE + x, y); },
    // Paints one missing tile and says whether there was one
    ready(W, name, day, key, x) { for (const n of span(x, W)) { const k = name === 'cloud' ? ((n % 4) + 4) % 4 : n; if (!cache.has(`${name}/${day}/${key}/${k}`)) { tile(name, day, key, k); return false; } } return true; },
  };
}
