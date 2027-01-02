// ─── What the pixel drawings share: colours, pens, clouds, the moon, the light, and me on the bike ───
//
// The Seattle waterfront (waterfront.js) and the ride to Vancouver (ride.js) are both drawn with these.

// ── Numbers and colours ──
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const HASH = Array.from({ length: 3000 }, seeded(4242));
export const h = (i) => {
  const k = Math.floor(i) % 3000;
  return HASH[k < 0 ? k + 3000 : k];
};
const parsed = new Map();
export const rgb = (c) => {
  let v = parsed.get(c);
  if (!v) {
    if (parsed.size > 4000) parsed.clear();
    parsed.set(c, v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  }
  return v;
};
export const mix = (a, b, k) => {
  k = clamp(k);
  if (k === 0) return a;
  const p = rgb(a), s = rgb(b);
  return '#' + p.map((v, i) => Math.round(v + (s[i] - v) * k).toString(16).padStart(2, '0')).join('');
};
export const alpha = (c, a) => c + Math.round(clamp(a) * 255).toString(16).padStart(2, '0');
export const INK = '#0a1326', LAMP = '#ffdc88', PEARL = '#fff5d2';

// ── Sheets: solid squares kept in memory, then put on the canvas all at once ──
// A drawing made of thousands of one-pixel squares costs a canvas call for each. A sheet keeps the
// solid ones (#rrggbb) in a buffer instead, and anything else (see-through colours, gradients) flushes
// it first and goes straight to the canvas, so everything lands in the same order with the same pixels.
// It only opens on a canvas with nothing that would change a solid square: full opacity, normal
// blending, no scaling and whole-pixel shifts. Nothing may change those while it's open.
const LITTLE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const solids = new Map();
const solid = (c) => {
  if (typeof c !== 'string') return 0;
  let v = solids.get(c);
  if (v === undefined) {
    v = 0;
    if (c.length === 7 && /^#[0-9a-f]{6}$/i.test(c)) {
      const [r, g, b] = rgb(c);
      v = (LITTLE ? 0xff000000 | (b << 16) | (g << 8) | r : (r << 24) | (g << 16) | (b << 8) | 0xff) >>> 0;
    }
    if (solids.size > 4000) solids.clear();
    solids.set(c, v);
  }
  return v;
};
// The buffer reaches the canvas as a bitmap, a snapshot that can't change afterwards. Safari draws one
// canvas onto another later than asked, so a canvas used again would show what it holds by then
const spare = new Map();
const scratch = (w, h) => {
  const id = `${w}x${h}`;
  let s = spare.get(id);
  if (!s) {
    const c = new OffscreenCanvas(w, h), g = c.getContext('2d');
    if (!g) return null;
    spare.set(id, s = { c, g, px: new Uint32Array(w * h), busy: false });
  }
  if (s.busy) { const px = new Uint32Array(w * h); return { ...s, px, own: true }; }
  s.busy = true;
  return s;
};
// Only Chromium (Chrome, Edge, Samsung Internet and the like) draws faster with a sheet. Safari, and so every
// iPhone browser, takes about a third of a millisecond to put any buffer on a canvas, which made the ride almost
// three times slower there; Firefox came out about even. Only Chromium has navigator.userAgentData
export const sheets = { on: typeof navigator !== 'undefined' && 'userAgentData' in navigator };
// Covers x0..x0+w, y0..y0+h on the canvas. A square that falls outside goes straight to the canvas,
// unless clip is set, which says the sheet covers the whole canvas, so the rest would be cut off anyway.
// It gives null, and the squares go straight to the canvas, when the browser lacks a part it needs or the
// canvas would change what a square looks like: see-through, blended, scaled, shadowed or filtered. A clip
// path can't be seen from here, so a canvas with one gets no sheet, and a canvas has one sheet at a time
export function sheet(g, x0, y0, w, h, clip = false) {
  if (!sheets.on || typeof OffscreenCanvas === 'undefined' || typeof ImageData === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap || !g.getTransform) return null;
  if (g.globalAlpha !== 1 || g.globalCompositeOperation !== 'source-over' || g.shadowBlur || g.shadowOffsetX || g.shadowOffsetY || (g.filter && g.filter !== 'none')) return null;
  const m = g.getTransform();
  if (m.a !== 1 || m.b !== 0 || m.c !== 0 || m.d !== 1 || m.e !== Math.round(m.e) || m.f !== Math.round(m.f)) return null;
  x0 = Math.round(x0); y0 = Math.round(y0);
  const s = scratch(w, h);
  if (!s) return null;
  const px = s.px, img = new ImageData(new Uint8ClampedArray(px.buffer), w, h);
  let l = w, t = h, r = 0, b = 0, last = null, open = true;
  let held = null, ink = 0; // the last colour looked up. Most squares are the same as the one before
  function flush() {
    if (r <= l) return;
    s.g.putImageData(img, 0, 0, l, t, r - l, b - t);
    const bm = s.c.transferToImageBitmap();
    try { g.drawImage(bm, l, t, r - l, b - t, x0 + l, y0 + t, r - l, b - t); } finally { bm.close(); }
    for (let j = t; j < b; j++) px.fill(0, j * w + l, j * w + r);
    l = w; t = h; r = 0; b = 0;
  }
  // The canvas keeps its old colour when given one it can't read, so it first takes the sheet's last one
  function direct(x, y, ww, hh, c) {
    flush();
    if (last !== null) g.fillStyle = last;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh));
    last = null;
  }
  function box(x, y, ww, hh, c) {
    if (c !== held) { held = c; ink = solid(c); }
    const v = open && ink;
    let X = Math.round(x) - x0, Y = Math.round(y) - y0, W = Math.round(ww), H = Math.round(hh);
    if (!v || !Number.isFinite(X + Y + W + H)) return direct(x, y, ww, hh, c);
    if (W < 0) { X += W; W = -W; }
    if (H < 0) { Y += H; H = -H; }
    last = c;
    if (!W || !H) return;
    let e = X + W, f = Y + H;
    if (X < 0 || Y < 0 || e > w || f > h) {
      if (!clip) return direct(x, y, ww, hh, c);
      X = Math.max(0, X); Y = Math.max(0, Y); e = Math.min(w, e); f = Math.min(h, f);
      if (e <= X || f <= Y) return;
    }
    // Filling a short run by hand is quicker than asking for it
    if (e - X < 24) for (let j = Y, o = Y * w; j < f; j++, o += w) for (let i = o + X; i < o + e; i++) px[i] = v;
    else for (let j = Y; j < f; j++) px.fill(v, j * w + X, j * w + e);
    if (X < l) l = X;
    if (Y < t) t = Y;
    if (e > r) r = e;
    if (f > b) b = f;
  }
  // Puts what's left on the canvas, and leaves its fill colour where the last square left it
  function done() {
    if (!open) return;
    flush();
    open = false;
    if (last !== null) g.fillStyle = last;
    if (!s.own) s.busy = false;
  }
  return { box, done };
}

// ── Pens, clouds and the moon ──
// With a sheet, squares go through it
export function pens(g, s) {
  const box = s ? s.box : (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const dot = (x, y, c) => box(x, y, 1, 1, c);
  const line = (x, y, a, b, c) => {
    const n = Math.max(Math.abs(a - x), Math.abs(b - y)) || 1;
    for (let i = 0; i <= n; i++) dot(x + (i * (a - x)) / n, y + (i * (b - y)) / n, c);
  };
  const disc = (x, y, r, c) => {
    for (let i = -r; i <= r; i++) {
      const w = Math.floor(Math.sqrt((r + 0.26) ** 2 - i * i));
      box(x - w, y + i, 2 * w + 1, 1, c);
    }
  };
  const glow = (x, y, r, c, k) => {
    if (k <= 0.004) return;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    for (const [at, v] of [[0, 1], [0.35, 0.5], [0.7, 0.12], [1, 0]]) grad.addColorStop(at, alpha(c, v * k));
    box(x - r, y - r, 2 * r, 2 * r, grad);
  };
  return { box, dot, line, disc, glow };
}
export function drawMoon(dot, cx, cy, R, phase, light, sky) {
  // Lit toward the sun below the horizon: lower right while it grows, lower left while it shrinks
  const tilt = phase < 0.5 ? 0.5 : -0.5,
    k = Math.cos(2 * Math.PI * phase),
    shade = mix(light, sky[2], 0.86),
    sea = mix(light, sky[4], 0.35);
  const seas = [[-4, -5, 3.4], [3, -3, 2.6], [-6, 1, 2.6], [1, 4, 2.2], [5, 3, 1.6]];
  for (let y = -R; y <= R; y++) {
    for (let x = -R; x <= R; x++) {
      if (x * x + y * y > R * R + 4) continue;
      const u = x * Math.cos(tilt) + y * Math.sin(tilt),
        v = -x * Math.sin(tilt) + y * Math.cos(tilt);
      const edge = Math.sqrt(Math.max(0, R * R + 4 - v * v));
      const lit = phase < 0.5 ? u > edge * k + 0.01 : u < -edge * k - 0.01;
      const dark = seas.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 <= r * r);
      dot(cx + x, cy + y, lit ? (dark ? sea : light) : shade);
    }
  }
}
// Clouds sit on two long strips that wrap round, so they can drift for ever
export function cloudOn(g, box, P, cover, day, x, y, w, high, seed) {
  const rand = seeded(seed), [low, body, rim] = P.cloud, n = Math.ceil(w / 5);
  const lumps = Array.from({ length: n }, (_, i) => {
    const a = Math.min(w - 1, 5 * i + Math.floor(4 * rand()));
    return [a, Math.floor((0.3 + 0.7 * rand()) * high * Math.sin((Math.PI * a) / w)), 5 + Math.floor(12 * rand())];
  });
  for (let j = 0; j < w; j++) {
    const t = Math.max(0, ...lumps.map(([at, v, r]) => Math.round(v * (1 - ((j - at) / r) ** 2))));
    if (t > 0) box(x + j, y - t, 1, t, body);
    if (t > 2 && day > 0.4) box(x + j, y - t, 1, 1, mix(body, rim, (day - 0.4) * 1.7));
    if (t > 5) box(x + j, y - t + 2, 1, t - 3, low);
  }
  box(x - 4, y, w + 9, 1, mix(rim, body, day));
  for (let i = 0; i < 5; i++) {
    const at = Math.floor(rand() * w);
    box(x + at - 9, y + 1 + Math.floor(rand() * 3), Math.floor(7 + rand() * 14), 1, i % 2 === 0 ? rim : body);
  }
}

// ── The light: every colour is a blend of the two moods p stands between ──
export const MOODS = ['sunrise', 'day', 'sunset', 'night'];
export const light = {
  sunrise: {
    sky: ['#5f619d', '#9887c6', '#df99bd', '#ffa48f', '#ffcd85', '#fff0af'],
    cloud: ['#ae76a2', '#ee8d9b', '#ffdfaa'],
    sun: '#fffbca',
    glow: '#ffdc83',
    peak: ['#886588', '#b67897', '#eb99a3', '#ffe3c2'],
    land: ['#c3869a', '#845e84', '#52436b'],
    glass: ['#37345a', '#66466c', '#bc7284', '#ffbc8e'],
    water: ['#f4aba1', '#956f94', '#514771', '#322f54'],
  },
  day: {
    sky: ['#287abe', '#389bdb', '#62bcf0', '#92d5f6', '#bfe5f5', '#fff2d5'],
    cloud: ['#99d1ef', '#d8f0ff', '#fffef1'],
    sun: '#fffbd6',
    glow: '#ffedb6',
    peak: ['#5076a2', '#719fca', '#a8d4ed', '#fffdfa'],
    land: ['#93b8c7', '#547f9c', '#305872'],
    glass: ['#1e385a', '#325a7b', '#5d94b0', '#a5deea'],
    water: ['#94d6db', '#4aabc7', '#247da5', '#20577d'],
  },
  sunset: {
    sky: ['#252553', '#493c87', '#9561ac', '#ee7191', '#ff9261', '#ffda72'],
    cloud: ['#674684', '#c0527d', '#ffad71'],
    sun: '#fff6ac',
    glow: '#ff9a47',
    peak: ['#533967', '#794874', '#b9537b', '#ffa276'],
    land: ['#a85278', '#6b3f6b', '#412e56'],
    glass: ['#211e40', '#412c56', '#814369', '#ff895a'],
    water: ['#fc7a62', '#a14e78', '#573361', '#2c244b'],
  },
  night: {
    sky: ['#090f26', '#101939', '#18295a', '#243c7b', '#345e98', '#69a7c9'],
    cloud: ['#1c2c5a', '#283d74', '#395487'],
    sun: '#e0f7ff',
    glow: '#5da7ff',
    peak: ['#253666', '#344f88', '#4b75ae', '#94c6ef'],
    land: ['#38578b', '#213963', '#182445'],
    glass: ['#101831', '#1d2c50', '#2c4a72', '#5697c7'],
    water: ['#3e79a2', '#244773', '#162c57', '#111c39'],
  },
};
const gray = {
  sunrise: ['#504968', '#706181', '#96809b', '#c59ba6', '#ecaf9c', '#ffdaa8'],
  day: ['#476782', '#5d819e', '#779cb3', '#93b4c2', '#b5cbd0', '#dae2da'],
  sunset: ['#24243f', '#3e365b', '#604869', '#975477', '#c66e70', '#f59874'],
  night: ['#0b1125', '#151f36', '#202e4e', '#304265', '#485c7e', '#847990'],
};
export const wrap = (p) => ((p % 4) + 4) % 4;
export function weights(p) {
  const i = Math.floor(wrap(p)), f = wrap(p) - i, w = { sunrise: 0, day: 0, sunset: 0, night: 0 };
  w[MOODS[i]] = 1 - f;
  w[MOODS[(i + 1) % 4]] += f;
  return w;
}
export function palette(s) {
  const w = weights(s.p), i = Math.floor(wrap(s.p)), f = wrap(s.p) - i, A = MOODS[i], B = MOODS[(i + 1) % 4];
  const by = (o) => mix(o[A], o[B], f), num = (o) => o[A] + (o[B] - o[A]) * f;
  const list = (src, key) => src[A][key].map((c, j) => mix(c, src[B][key][j], f));
  const cover = s.cover, night = w.night, day = w.day;
  const greys = gray[A].map((c, j) => mix(c, gray[B][j], f));
  // Grey weather softens the colour but never takes it all
  const sky = list(light, 'sky').map((c, j) => mix(mix(c, greys[j], cover * 0.86), mix('#eef6ff', '#95a4c1', night), 0.2 * s.snow + 0.16 * s.fog));
  const muted = (c, k) => mix(c, sky[4], Math.min(0.9, cover * k + s.fog * 0.4));
  const pearlSnow = mix('#f8fbff', '#c7dcf6', night);
  return {
    w,
    night,
    day,
    sky,
    num,
    peak: list(light, 'peak').map((c) => muted(c, 0.6)),
    land: list(light, 'land').map((c, j) => mix(c, sky[4], cover * [0.6, 0.4, 0.18][j] + s.fog * [0.3, 0.3, 0.3][j])),
    glass: list(light, 'glass').map((c) => mix(c, sky[3], cover * 0.12 + s.fog * 0.3)),
    water: list(light, 'water').map((c) => mix(c, sky[3], cover * (0.3 + 0.2 * day))),
    cloud: list(light, 'cloud').map((c, j) => mix(c, sky[j + 1], cover * 0.62)),
    sun: by({ sunrise: light.sunrise.sun, day: light.day.sun, sunset: light.sunset.sun, night: '#ffe9a8' }),
    glow: by({ sunrise: light.sunrise.glow, day: light.day.glow, sunset: light.sunset.glow, night: '#ff8a4a' }),
    snowcap: pearlSnow,
    tower: by({ sunrise: '#ffbc8e', day: '#d7ecf2', sunset: '#ff895a', night: '#86aeda' }),
    wheel: by({ sunrise: '#ffbb76', day: '#a6cad9', sunset: '#ffbb76', night: '#7ae4ff' }),
    lit: Math.max(num({ sunrise: 0.14, day: 0.014, sunset: 0.34, night: 0.52 }), cover * 0.12 * day),
    // Lamps come on as the day goes, or under a dark sky
    lamps: clamp(1.25 - day * 1.4 + (s.rain > 0.6 || s.fog > 0.6 ? 0.25 * day : 0)),
    seen: clamp(1.15 - cover * 1.25 - s.fog * 0.5),
    disc: smooth((0.74 - cover - s.fog * 0.3) / 0.3),
  };
}

// ── Me on the bike, and friends ──
// The rider: Mubbie, on drop bars. turn is how far the wheels have rolled, in pixels
const SKIN = ['#3f2418', '#5b3523', '#7a4a31'];
export const ME = {
  skin: SKIN,
  top: ['#ff8950', '#fa482d', '#cc3324'],
  frame: '#ffac42',
  hat: '#e9f4ec',
  sleeve: ['#088754', '#f1ffea', '#088754'],
  shorts: '#31466f',
};
// Friends who come along on Sundays and race days
export const FRIENDS = [
  {
    skin: ['#8a5a3c', '#b67c54', '#d69c70'],
    top: ['#ffe07a', '#f0b429', '#c78a1a'],
    frame: '#e8f1f4',
    hat: '#ffd45e',
    sleeve: ['#f0b429', '#f0b429', '#f0b429'],
    hair: '#1b1210',
    shorts: '#3d4a63',
  },
  {
    skin: ['#4a2b1c', '#6d4129', '#8c5738'],
    top: ['#7fe3d4', '#22a79a', '#177a72'],
    frame: '#f2668b',
    hat: '#7fe3d4',
    sleeve: ['#22a79a', '#22a79a', '#22a79a'],
    hair: '#120c0b',
    shorts: '#7a3b5c',
  },
  {
    skin: ['#b98263', '#e0ab88', '#f3c9a8'],
    top: ['#c9b0ff', '#8d68dd', '#6847b0'],
    frame: '#5cc2ee',
    hat: '#d9c8ff',
    sleeve: ['#8d68dd', '#8d68dd', '#8d68dd'],
    hair: '#5a3420',
    shorts: '#2f5f7d',
  },
  {
    skin: ['#5a3a28', '#8a5f45', '#b07f60'],
    top: ['#a9dbff', '#3f8fe0', '#2a68ad'],
    frame: '#ffd45e',
    hat: '#d7ecff',
    sleeve: ['#3f8fe0', '#3f8fe0', '#3f8fe0'],
    hair: '#17100d',
    shorts: '#26364f',
  },
];
export function rider(g, x, turn, s, P, glowK, kit = ME, number = false) {
  const buf = sheet(g, x - 16, 86, 36, 36), { box, dot, line, glow } = pens(g, buf), snowy = s.snow > 0.5, lit = 0.12 * P.day;
  const [shade, skin, warm] = kit.skin.map((c, i) => mix(c, P.sky[4], [0.03, 0.05, 0.07][i] + lit * 0.4));
  box(x - 15, 119, 32, 1, snowy ? mix(P.snowcap, INK, 0.45) : '#050e1b');
  const spin = turn / 6;
  for (const n of [x - 9, x + 9]) {
    for (let j = 0; j < 3; j++) {
      const a = spin + (j * Math.PI * 2) / 3;
      line(n, 112, n + 4 * Math.sin(a), 112 - 4 * Math.cos(a), mix('#4b6478', P.glass[1], 0.4));
    }
    for (let j = 0; j < 48; j++) {
      const a = (j * Math.PI) / 24;
      dot(n + 5 * Math.sin(a), 112 + 5 * Math.cos(a), '#7992a4');
    }
    for (let j = 0; j < 48; j++) {
      const a = (j * Math.PI) / 24;
      dot(n + 6 * Math.sin(a), 112 + 6 * Math.cos(a), INK);
    }
    dot(n, 112, PEARL);
  }
  const crank = turn / 9 + 0.6, foot = (k) => [x + 3 * Math.sin(crank + k), 111 - 3 * Math.cos(crank + k)];
  function leg(k, c, shoe) {
    const [fx, fy] = foot(k),
      hx = x - 3,
      hy = 103,
      d = Math.min(12.4, Math.hypot(fx - hx, fy - hy)),
      a = Math.atan2(fy - hy, fx - hx),
      b = Math.acos(clamp((d * d + 36 - 42) / (12 * d), -1, 1));
    const kx = hx + 6 * Math.cos(a - b), ky = hy + 6 * Math.sin(a - b);
    for (let i = 0; i < 2; i++) {
      line(hx, hy + i, kx, ky + i, c);
      line(kx + i - 0.5, ky + 1, fx + i - 0.5, fy, c);
    }
    box(fx - 1, fy + 1, 4, 1, shoe);
  }
  leg(Math.PI, '#050b18', '#b9b29a');
  const frame = kit.frame;
  line(x - 9, 112, x - 3, 104, frame);
  line(x - 9, 112, x, 112, frame);
  line(x - 3, 104, x + 6, 104, frame);
  line(x + 6, 104, x + 9, 112, frame);
  line(x, 112, x + 6, 104, frame);
  line(x - 4, 102, x, 112, INK);
  box(x + 5, 102, 5, 1, INK);
  box(x + 9, 103, 1, 2, INK);
  box(x - 7, 102, 5, 1, INK);
  box(x - 5, 100, 5, 4, INK);
  leg(0, INK, PEARL);
  for (let i = 0; i < 5; i++) line(x - 5 + i, 101, x + 1 + i, 96, kit.top[i < 2 ? 0 : 1]);
  box(x - 2, 101, 3, 1, kit.top[2]);
  if (number) {
    // The number, pinned on the back
    box(x - 4, 98, 4, 3, '#ffffff');
    dot(x - 4, 98, kit.top[0]);
    box(x - 3, 99, 2, 1, INK);
  }
  // Face, neck and arms
  box(x + 3, 94, 4, 4, skin);
  box(x + 6, 95, 2, 2, skin);
  box(x + 3, 97, 3, 1, shade);
  dot(x + 6, 94, warm);
  dot(x + 7, 95, warm);
  const shell = kit.hair ? kit.top[1] : INK;
  box(x + 2, 92, 6, 3, shell);
  box(x + 3, 91, 4, 1, shell);
  box(x + 5, 94, 4, 1, shell);
  box(x + 3, 92, 4, 1, kit.hat);
  line(x + 3, 98, x + 6, 102, shade);
  line(x + 4, 99, x + 7, 102, warm);
  line(x + 4, 98, x + 7, 101, skin);
  box(x + 2, 97, 3, 1, kit.sleeve[0]);
  box(x + 2, 98, 3, 1, kit.sleeve[1]);
  box(x + 3, 99, 3, 1, kit.sleeve[2]);
  // Lights once it's dark: a steady white one ahead, a red one that breathes behind
  box(x - 7, 103, 2, 1, mix('#7d2420', '#ff4936', glowK));
  dot(x + 10, 103, PEARL);
  if (P.lamps > 0.2) {
    glow(x - 7, 103, 5, '#ff4936', 0.5 * P.lamps * glowK);
    glow(x + 12, 104, 7, PEARL, 0.42 * P.lamps);
  }
  buf?.done();
}

// Where a tap lands in a picture, or null when it's only a press of its button. The keyboard gives no
// place, and a phone's screen reader taps the exact middle, of the button or of the picture in it, so those
// always play and pause.
export function aim(event, canvas, W, H) {
  const box = event.currentTarget.getBoundingClientRect(), at = canvas.getBoundingClientRect();
  const middle = (r) => Math.hypot(event.clientX - r.left - r.width / 2, event.clientY - r.top - r.height / 2) < 1.5;
  if (!event.detail || middle(box) || middle(at)) return null;
  const x = (event.clientX - at.left) / at.width * W, y = (event.clientY - at.top) / at.height * H;
  return x >= 0 && x <= W && y >= 0 && y <= H ? [x, y] : null;
}
