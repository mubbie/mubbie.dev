// ─── The Seattle waterfront, drawn pixel by pixel: the light, the weather, the moon and me on the bike ───
//
// sky.js decides what to show and when; createBay() draws it. What stands still is painted once for
// each light, in layers (sky, clouds, land, water, trees, path), and every frame puts them together
// with whatever moves: clouds, ripples, the ferry, birds, treetops, the rider, rain, snow and fog.
//
// The light is one number, p, that goes round with the day: 0 sunrise, 1 midday, 2 sunset, 3 night,
// 4 sunrise again. Anything between two of them is a blend, so the day can run forward smoothly.
//
// A few things are rare: fireworks on New Year's Eve, friends along on race days, and an orca.
//
// The middle 260 columns hold the mountain, the Needle, the ferry and the rider, which is what a
// phone sees. Wider screens see more shore on both sides. Every random choice has its own fixed
// seed, so trees, windows and clouds stay the same ones as the light changes.

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const HASH = Array.from({ length: 3000 }, seeded(4242));
const h = (i) => HASH[((Math.floor(i) % 3000) + 3000) % 3000];
const parsed = new Map();
const rgb = (c) => {
  let v = parsed.get(c);
  if (!v) {
    if (parsed.size > 4000) parsed.clear();
    parsed.set(c, v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  }
  return v;
};
const mix = (a, b, k) => {
  k = clamp(k);
  if (k === 0) return a;
  const p = rgb(a), s = rgb(b);
  return '#' + p.map((v, i) => Math.round(v + (s[i] - v) * k).toString(16).padStart(2, '0')).join('');
};
const alpha = (c, a) => c + Math.round(clamp(a) * 255).toString(16).padStart(2, '0');
const MOODS = ['sunrise', 'day', 'sunset', 'night'];
const make = (w, height = 128) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height });
const light = {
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
function drawMoon(dot, cx, cy, R, phase, light, sky) {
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

function pens(g) {
  const box = (x, y, w, h, c) => {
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

// ── The light: every colour is a blend of the two moods p stands between ──
const wrap = (p) => ((p % 4) + 4) % 4;
function weights(p) {
  const i = Math.floor(wrap(p)), f = wrap(p) - i, w = { sunrise: 0, day: 0, sunset: 0, night: 0 };
  w[MOODS[i]] = 1 - f;
  w[MOODS[(i + 1) % 4]] += f;
  return w;
}
function sunAt(p) {
  p = wrap(p);
  const low = 63, noon = 37;
  if (p <= 1) return { x: 195 + 8 * p, y: low - (low - noon) * Math.sin((p * Math.PI) / 2), r: 13 - 2 * p };
  if (p <= 2) return { x: 203 + 7 * (p - 1), y: low - (low - noon) * Math.cos(((p - 1) * Math.PI) / 2), r: 10 + p * 1.5 - 0.5 };
  if (p <= 2.7) return { x: 210, y: low + 50 * (p - 2), r: 13 };
  if (p >= 3.3) return { x: 195, y: low + 50 * (4 - p), r: 13 };
  return null;
}
// high says how far up the real moon is: -2 on the horizon, 0 clear of the hills, 1 at its highest
function moonAt(p, high) {
  p = wrap(p);
  if (p < 2.3 || p > 3.7 || !(high > -2)) return null;
  const top = 54 - high * 18, k = p <= 3 ? 1 - Math.sin(((p - 2.3) / 0.7) * Math.PI / 2) : 1 - Math.cos(((p - 3) / 0.7) * Math.PI / 2);
  return { x: 201, y: top + Math.max(0, 96 - top) * k };
}

// Downtown: x, top, width and kind
// deno-fmt-ignore
const TOWERS = [[311, 61, 9, 1], [322, 52, 11, 2], [335, 46, 12, 1], [345, 35, 9, 3], [353, 39, 6, 3], [363, 49, 11, 2], [379, 59, 10, 1], [396, 64, 9, 2]];
const INK = '#0a1326', LAMP = '#ffdc88', PEARL = '#fff5d2';
function palette(s) {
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

// ── What stands still, drawn once for each light ──
function paintSky(c, L, s, P) {
  const W = c.width, R = L + W, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, -L, 0);
  const { box, dot, disc, glow } = pens(g), { sky } = P;
  for (let y = 0; y < 90; y++) {
    const t = Math.min(4.999, y / 15.6), i = Math.floor(t);
    box(L, y, W, 1, mix(sky[i], sky[i + 1], t - i));
  }
  const m = moonAt(s.p, s.moonUp), thin = s.moon <= 0.016 || s.moon >= 0.984;
  const starry = smooth(P.night * 1.4 - 0.4) * clamp(1 - s.cover * 1.7 - s.fog);
  if (starry > 0) {
    g.globalAlpha = starry;
    const stars = seeded(338);
    for (let i = 0; i < W / 3; i++) {
      const x = L + Math.floor(stars() * W), y = 12 + Math.floor(stars() * 50);
      if (m && Math.hypot(x - m.x, y - m.y) < 16) continue;
      if (i % 31 === 0) {
        box(x - 1, y, 3, 1, '#97c3ed');
        box(x, y - 1, 1, 3, '#97c3ed');
      }
      dot(x, y, i % 10 === 0 ? '#d9f2ff' : i % 3 ? '#6075a5' : '#9fb6d6');
    }
    g.globalAlpha = 1;
  }
  const sun = sunAt(s.p);
  if (sun) {
    const k = P.seen;
    glow(sun.x, Math.round(sun.y), 80, P.glow, (0.84 - 0.52 * P.day) * (0.25 + 0.75 * k) * (1 - P.night));
    glow(sun.x, Math.round(sun.y), 23, P.sun, 0.54 * k);
    if (P.disc > 0.05) {
      g.globalAlpha = P.disc;
      disc(Math.round(sun.x), Math.round(sun.y), Math.round(sun.r), P.sun);
      g.globalAlpha = 1;
    }
  }
  if (m && !thin && P.disc > 0.02) {
    const x = m.x, y = Math.round(m.y), full = Math.sin(Math.PI * s.moon);
    glow(x, y, 48, light.night.glow, 0.46 * P.seen * (0.35 + 0.65 * full) * P.night);
    glow(x, y, 23, light.night.sun, 0.23 * P.seen * full);
    g.globalAlpha = P.disc * smooth(P.night * 1.6);
    drawMoon(dot, x, y, 11, s.moon, light.night.sun, sky);
    g.globalAlpha = 1;
  }
}

// Clouds sit on two long strips that wrap round, so they can drift for ever
function cloudOn(g, box, P, cover, day, x, y, w, high, seed) {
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
function paintClouds(c, s, P, bank) {
  const W = c.width, g = c.getContext('2d'), { box } = pens(g);
  g.clearRect(0, 0, W, 128);
  const put = (x, y, w, high, seed, a) => {
    if (a <= 0.02) return;
    g.globalAlpha = clamp(a);
    for (const o of [0, -W, W]) if (x + o < W + 12 && x + o + w > -12) cloudOn(g, box, P, s.cover, P.day, x + o, y, w, high, seed);
  };
  const faint = 1 - P.night * 0.75;
  if (bank === 0) {
    [[21, 38, 61, 8], [75, 45, 67, 13], [130, 49, 26, 4], [172, 66, 27, 1], [224, 56, 20, 2], [290, 52, 44, 4], [367, 42, 91, 14], [437, 50, 73, 6]]
      .forEach((v, i) => put(...v, 1471 + i * 97, i === 3 ? (1 - P.day) * (1 - P.night) : i % 3 === 1 ? 1 : faint));
    for (let x = 540, i = 0; x + 70 < W; x += 106, i++) put(x, 48 - (i % 3) * 5, 80, 9, 700 + i * 31, i % 2 ? 1 : faint);
  } else {
    for (let x = 0, i = 0; x < W - 40; x += 83, i++) {
      put(x, 31 + Math.round(6 * Math.sin(x)), 75, 11, 750 + x, (s.cover - 0.08) * (i % 2 ? 5 : 2.6));
      put(x + 40, 53 + Math.round(4 * Math.sin(x)), 88, 6, 971 + x, (s.cover - 0.5) * 3.4);
    }
  }
  g.globalAlpha = 1;
}

const FLOOR = 88;
function paintLand(c, L, s, P) {
  const W = c.width, R = L + W, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, 128);
  g.setTransform(1, 0, 0, 1, -L, 0);
  const { box, dot, line, disc, glow } = pens(g), { sky } = P;
  const [base, mid, ice, cap] = P.peak, [far, hill, shore] = P.land, [wall, side, glass, edge] = P.glass;
  const night = P.night > 0.5, day = P.day > 0.5, snow = s.snow > 0.5, snowcap = P.snowcap, lamp = LAMP, tower = P.tower;
  function ridge(points, bottom, color, rough = 0) {
    const r = seeded(293 + bottom);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [a, b] = points[i];
      for (let j = x; j < a; j++) {
        const top = Math.round(y + ((b - y) * (j - x)) / (a - x) + rough * (r() - 0.5));
        if (top < bottom) box(j, top, 1, bottom - top, color);
      }
    }
  }
  ridge(
    [[L, 56], [51, 53], [95, 64], [139, 58], [164, 68], [188, 73], [218, 69], [276, 65], [330, 57], [380, 68], [424, 53], [457, 60], [R, 51]],
    89,
    far,
    2,
  );
  // Rainier. Layered snowfields on a wide volcanic shoulder, split by blue ribs.
  ridge(
    [[192, 79], [215, 68], [224, 65], [232, 59], [241, 56], [248, 49], [253, 47], [258, 42], [264, 41], [268, 43], [271, 43], [278, 50], [288, 56], [
      298,
      66,
    ], [323, 78]],
    88,
    base,
  );
  ridge(
    [[206, 74], [223, 65], [232, 59], [241, 56], [248, 49], [253, 47], [258, 42], [264, 41], [269, 44], [274, 46], [279, 53], [292, 62]],
    72,
    mid,
  );
  ridge([[219, 68], [232, 59], [241, 56], [248, 49], [253, 47], [258, 42], [264, 41], [268, 43], [271, 43], [278, 50], [286, 56]], 60, ice);
  ridge([[230, 60], [242, 55], [248, 49], [253, 47], [258, 42], [264, 41], [268, 43], [271, 43], [276, 49]], 54, cap);
  ridge([[226, 65], [239, 59], [245, 58], [253, 50], [257, 55], [261, 50], [265, 48], [267, 51], [269, 50], [280, 57], [289, 63]], 67, mid, 2);
  ridge(
    [[216, 72], [231, 67], [240, 61], [244, 62], [249, 57], [248, 64], [255, 59], [258, 58], [265, 52], [270, 55], [273, 54], [294, 67]],
    74,
    base,
    2,
  );
  for (
    const [x, y, a, b, c] of [
      [264, 43, 258, 52, ice],
      [265, 43, 260, 53, ice],
      [252, 49, 239, 60, cap],
      [254, 48, 238, 63, cap],
      [258, 46, 244, 61, ice],
      [257, 48, 246, 61, mid],
      [257, 50, 242, 66, mid],
      [254, 55, 237, 70, base],
      [244, 57, 227, 66, ice],
      [237, 63, 218, 71, mid],
      [259, 53, 244, 67, ice],
      [259, 54, 248, 67, ice],
      [266, 46, 263, 55, mid],
      [267, 46, 265, 55, mid],
      [265, 54, 258, 61, ice],
      [269, 48, 272, 59, ice],
      [270, 46, 284, 58, mid],
      [271, 49, 280, 56, mid],
      [274, 51, 288, 60, ice],
      [278, 57, 292, 65, mid],
      [251, 62, 245, 70, base],
      [263, 58, 255, 71, base],
      [271, 56, 277, 68, base],
      [280, 59, 302, 73, base],
    ]
  ) {
    line(x, y, a, b, c);
  }
  ridge(
    [
      [L, 67],
      [44, 59],
      [108, 75],
      [128, 69],
      [168, 78],
      [202, 80],
      [235, 73],
      [252, 65],
      [264, 68],
      [279, 61],
      [309, 74],
      [342, 70],
      [369, 73],
      [418, 65],
      [449, 70],
      [R, 59],
    ],
    89,
    hill,
    2,
  );
  ridge(
    [[L, 73], [78, 68], [118, 76], [160, 78], [193, 81], [211, 80], [228, 76], [250, 72], [270, 76], [291, 73], [321, 78], [384, 81], [425, 70], [
      470,
      75,
    ], [R, 72]],
    89,
    shore,
    3,
  );
  const haze = (s.cover > 0.6 ? 34 : 0) + 60 * s.fog;
  if (haze) { for (let y = 48; y < 89; y++) box(L, y, W, 1, alpha(sky[4], (haze * Math.sin(((y - 48) * Math.PI) / 41)) / 255)); }
  for (const x of [99, 120, 145, 159]) {
    const y = x === 145 ? 68 : 72;
    box(x, y, 2, 15, wall);
    line(x, y, x - 5, 86, wall);
    line(x, y, x + 6, 86, wall);
    line(x - 6, y, x + 13, y, wall);
    line(x - 3, y, x + 1, y - 6, side);
    line(x + 1, y - 6, x + 11, y, side);
    box(x + 10, y + 1, 1, 5, side);
    dot(x + 1, y - 6, wall);
  }
  function building(x, y, w, kind = 0) {
    const rnd = seeded(4857 + x * 7 + y), face = kind === 0 ? side : wall, stripe = kind === 2 ? glass : side;
    box(x, y, w, 88 - y, face);
    box(x, y, Math.floor(w * 0.4), 88 - y, stripe);
    box(x, y, 1, 88 - y, kind === 0 ? glass : edge);
    if (kind !== 0) box(x + 1, y - 2, w - 4, 2, face);
    if (snow) box(x + 1, y - (kind ? 3 : 1), w - 3, 1, snowcap);
    for (let j = y + 2; j < 87; j += 3) {
      for (let i = x + 2; i < x + w - 1; i += 3) {
        // Each window has its own moment to come on, so the city lights up a few at a time
        const n = rnd(),
          hue = h(i * 31 + j * 7),
          color = n < P.lit ? (hue < 0.58 ? lamp : hue < 0.86 ? '#ff9d59' : '#acf2fa') : n < 0.74 ? glass : side;
        if (n < 0.88) box(i, j, kind === 3 ? 1 : 2, 1, color);
      }
    }
  }
  const city = seeded(418);
  for (let x = 0; x < 520;) {
    const w = 4 + Math.floor(city() * 9), y = 85 - Math.floor(city() * 9) - Math.round(25 * Math.exp(-(((x - 348) / 45) ** 2)) * city());
    if (x < 160 || x > 273) building(x, y, w);
    x += w + 1;
  }
  for (const b of TOWERS) building(...b);
  for (let i = 0; i < 9; i++) box(323 + i, 50 - Math.floor(i / 2), 1, 2 + Math.floor(i / 2), i < 4 ? glass : wall);
  box(347, 32, 5, 3, wall);
  box(347, 33, 1, 48, side);
  box(353, 38, 1, 43, side);
  for (const x of [325, 330, 349, 351, 368]) {
    const y = x < 340 ? 45 : x > 360 ? 43 : 30;
    box(x, y, 1, 5, wall);
    dot(x, y, side);
  }
  building(334, 64, 9, 2);
  building(357, 57, 9, 1);
  building(374, 73, 7, 1);
  ridge([[374, 71], [377, 62], [378, 62], [381, 71]], 73, side);
  // Space Needle
  const nx = 299,
    deck = mix(edge, lamp, P.lamps);
  for (let a of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      line(nx + i + a * 5, 41, nx + i, 62, wall);
      line(nx + i, 62, nx + i + a * 7, 87, wall);
    }
    line(nx + a * 5 - 1, 41, nx - 1, 62, tower);
    line(nx - 1, 62, nx + a * 7 - 1, 87, tower);
  }
  box(nx, 20, 1, 67, wall);
  box(nx + 1, 42, 1, 42, side);
  box(nx, 20, 1, 8, mix(wall, '#96b7d7', P.night));
  box(nx - 1, 28, 3, 6, wall);
  if (night) box(nx - 1, 28, 1, 4, glass);
  box(nx - 2, 58, 6, 3, wall);
  box(nx - 3, 60, 8, 1, side);
  box(nx - 3, 31, 7, 3, wall);
  box(nx - 6, 33, 13, 9, wall);
  box(nx - 9, 34, 19, 5, wall);
  box(nx - 12, 36, 25, 1, wall);
  box(nx - 8, 35, 17, 1, snow ? snowcap : tower);
  box(nx - 6, 38, 13, 2, deck);
  for (let i = -4; i < 6; i += 3) dot(nx + i, 38, side);
  box(nx - 4, 41, 9, 1, mix(tower, '#9fdbff', P.night));
  glow(nx, 38, 12, lamp, 0.19 * P.lamps);
  dot(nx, 19, side);
  const docks = seeded(854);
  for (let x = 34; x < 478; x += 8) {
    const t = Math.floor(docks() * 5) + 3;
    if (x > 166 && x < 281) continue;
    box(x, 88 - t, 8, t, wall);
    box(x, 87 - t, 7, 1, snow ? snowcap : glass);
    for (let i = 1; i < 7; i += 3) box(x + i, 90 - t, 2, 1, h(x + i) < P.lamps ? lamp : side);
  }
  disc(319, 77, 8, wall);
  for (let i of [-4, 4]) line(319, 77, 319 + i, 87, day ? glass : P.wheel);
  box(L, 87, W, 1, wall);
  const shoreLights = seeded(765);
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(shoreLights() * 520);
    if (h(i + 40) < P.lamps * 1.02 - 0.02) dot(x, 86, i % 3 ? lamp : '#ffa05e');
  }
}
// The water: a still base, and streaks that slide row by row over it
function paintWater(base, streaks, P) {
  const W = base.width,
    b = pens(base.getContext('2d')),
    sg = streaks.getContext('2d'),
    k = pens(sg),
    [shine, bay, sea, deep] = P.water,
    wall = P.glass[0],
    r = seeded(564);
  sg.clearRect(0, 0, W, 32);
  for (let d = 0; d < 32; d++) {
    const c = d < 9 ? mix(shine, bay, d / 9) : d < 20 ? mix(bay, sea, (d - 9) / 11) : mix(sea, deep, (d - 20) / 10),
      hi = mix(c, shine, 0.35),
      lo = mix(c, wall, 0.32);
    b.box(0, d, W, 1, c);
    for (let i = 0; i < W / 13; i++) {
      const x = Math.floor(r() * W), w = 1 + r() * (2 + d * 0.32), col = i % 3 === 0 ? hi : lo;
      k.box(x, d, w, 1, col);
      if (x + w > W) k.box(x - W, d, w, 1, col);
    }
  }
}

const FIR = '#15213a';
// deno-fmt-ignore
const PINES = [[1, 84], [19, 67], [34, 89], [56, 55], [68, 71], [88, 47], [101, 57], [116, 34], [400, 39], [417, 55], [438, 43], [457, 66], [470, 83], [482, 60], [503, 72], [518, 91]];
// Where the trees stand: [x, height, colour]. A phone gets its own at the edges
function treeList(L, R, narrow) {
  const out = [];
  for (let x = 9 * Math.floor(L / 9) - 9; x < R + 10; x += 9) {
    if (x < 119 || x > 402) out.push([x, Math.floor(28 + 15 * (1 + Math.sin(x * 1.5))), FIR]);
  }
  for (let x = -25; x > L - 20; x -= 21) out.push([x, 49 + Math.floor(21 * Math.cos(x)), INK]);
  for (let x = 537; x < R + 20; x += 19) out.push([x, 57 + Math.floor(18 * Math.cos(x)), INK]);
  if (narrow) {
    for (const [x, t] of [[L + 15, 46], [R - 17, 50]]) out.push([x, t, FIR]);
    for (const [x, t] of [[L + 4, 86], [L + 21, 33], [R - 6, 90], [R - 24, 35]]) out.push([x, t, INK]);
  } else {
    for (const [x, t] of PINES) out.push([x, t, INK]);
  }
  return out.filter(([x, t]) => x + t * 0.3 > L && x - t * 0.3 < R);
}
function paintTree([x, height, color], snow, P) {
  const half = Math.ceil(height * 0.27) + 4,
    c = make(half * 2 + 2, height + 3),
    { box } = pens(c.getContext('2d')),
    r = seeded(9900 + Math.abs(x)),
    X = half,
    Y = 2;
  box(X, Y, 2, height, color);
  for (let j = 3; j < height - 5; j++) {
    const w = Math.floor(j * 0.22 * (0.52 + r() * 0.68)), a = Math.floor(w * r() * 0.56);
    box(X - w, Y + j, 2 * w + 2 - a, 1, color);
    if (j % 4 === 0) {
      box(X - w - 1, Y + j + 1, 3, 1, color);
      box(X + w - a, Y + j + 1, 3, 1, color);
      if (snow && (Math.abs(x) + j * 5) % 7 < 4) {
        const o = Math.abs(x * 13 + j * 19) % 3;
        box(X - w + o, Y + j - 1, 1 + Math.floor(w * 0.42), 1, (j + Math.abs(x)) % 3 ? P.glass[2] : P.snowcap);
        if (w > 4) box(X + w - a - 1, Y + j, 2, 1, P.peak[2]);
      }
    }
  }
  return { c, x: x - half, y: 117 - height, seed: h(Math.abs(x) * 7), tall: height };
}

function paintPath(c, L, s, P, lampsAt) {
  const W = c.width, R = L + W, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, 128);
  g.setTransform(1, 0, 0, 1, -L, 0);
  const { box, glow } = pens(g), snow = s.snow > 0.5, cap = P.snowcap;
  for (let x = 5 + Math.floor((L - 5) / 15) * 15; x < R; x += 15) box(x, 109, 2, 10, INK);
  box(L, 108, W, 2, INK);
  box(L, 118, W, 10, INK);
  box(L, 119, W, 1, snow ? cap : P.glass[1]);
  if (snow) {
    box(L, 107, W, 1, cap);
    box(L, 117, W, 2, cap);
  }
  for (const x of lampsAt) {
    box(x - 1, 77, 2, 41, INK);
    box(x - 2, 111, 4, 7, INK);
    box(x - 2, 71, 4, 2, INK);
    box(x - 4, 73, 8, 1, INK);
    box(x - 5, 74, 10, 2, INK);
    box(x - 4, 76, 8, 4, INK);
    box(x - 3, 76, 6, 3, mix('#b5d1da', PEARL, P.lamps * 1.3));
    box(x - 2, 80, 4, 1, INK);
    if (snow) box(x - 5, 73, 10, 1, cap);
    const on = P.lamps * (1 + 0.35 * s.rain + 0.5 * s.fog);
    glow(x, 77, Math.round(18 + 8 * s.fog + 4 * s.rain), '#ff9f38', 0.44 * on);
    glow(x, 77, 8, LAMP, 0.61 * P.lamps);
    if (P.lamps > 0.5) box(x - 2, 76, 4, 2, PEARL);
  }
}

function paintFerry(c, s, P) {
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.setTransform(1, 0, 0, 1, 24, -84);
  const { box } = pens(g),
    day = P.day > 0.5,
    snow = s.snow > 0.5,
    win = mix(day ? P.glass[0] : LAMP, P.glass[0], P.lamps > 0.3 ? 0 : 1),
    cap = mix(P.snowcap, P.sky[3], P.night * 0.12),
    wall = P.glass[0];
  box(-15, 102, 31, 1, wall);
  box(-18, 98, 37, 2, INK);
  box(-16, 100, 33, 1, INK);
  box(-14, 94, 29, 4, cap);
  box(-15, 97, 31, 2, '#18605f');
  for (let i = -13; i <= 13; i += 3) box(i, 95, 2, 1, win);
  for (const a of [-10, 10]) {
    box(a - 3, 91, 7, 3, cap);
    box(a - 2, 92, 5, 1, P.lamps > 0.3 ? LAMP : P.glass[2]);
    box(a - 3, 90, 7, 1, snow ? cap : '#1e6665');
  }
  box(-2, 91, 5, 3, '#215955');
  box(0, 87, 1, 5, wall);
  box(-1, 88, 3, 1, wall);
}

// Fog in long soft runs that wrap round
function paintFog(c, P, seed, top, deep) {
  const W = c.width, g = c.getContext('2d'), { box } = pens(g), r = seeded(seed), pale = mix(P.sky[4], P.night > 0.5 ? '#a9bbdc' : '#ffffff', 0.35);
  g.clearRect(0, 0, W, 128);
  for (let y = 0; y < deep; y++) {
    const k = Math.sin((Math.PI * (y + 1)) / (deep + 1));
    box(0, top + y, W, 1, alpha(pale, 0.42 * k));
  }
  for (let i = 0; i < W / 7; i++) {
    const x = Math.floor(r() * W),
      y = top + Math.floor(r() * deep),
      w = 30 + Math.floor(r() * 90),
      tall = 1 + Math.floor(r() * 3),
      a = 0.1 + 0.16 * r();
    for (const o of [0, -W]) for (let j = 0; j < tall; j++) box(x + o + j * 5, y - j, w - j * 10, 1, alpha(pale, a));
  }
}

// The rider: Mubbie, on drop bars. turn is how far the wheels have rolled, in pixels
const SKIN = ['#3f2418', '#5b3523', '#7a4a31'];
const ME = {
  skin: SKIN,
  top: ['#ff8950', '#fa482d', '#cc3324'],
  frame: '#ffac42',
  hat: '#e9f4ec',
  sleeve: ['#088754', '#f1ffea', '#088754'],
  shorts: '#31466f',
};
// Friends who come along on race days
const FRIENDS = [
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
];
function rider(g, x, turn, s, P, glowK, kit = ME, number = false) {
  const { box, dot, line, glow } = pens(g), snowy = s.snow > 0.5, lit = 0.12 * P.day;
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
}
// Running races: the same people, on foot, with a number on the front
function runner(g, x, beat, s, P, kit) {
  const { box, dot, line } = pens(g), lit = 0.12 * P.day, ph = beat * Math.PI * 2;
  const [shade, skin, warm] = kit.skin.map((c, i) => mix(c, P.sky[4], [0.03, 0.05, 0.07][i] + lit * 0.4));
  const up = Math.round(0.6 + 0.8 * Math.cos(ph * 2)), y = 119 - up, hip = y - 12;
  box(x - 4, 119, 10, 1, s.snow > 0.5 ? mix(P.snowcap, INK, 0.45) : '#050e1b');
  function leg(p, c, shoe) {
    const a = 0.72 * Math.sin(p), bend = 0.25 + 1.15 * Math.max(0, Math.cos(p)) ** 1.5;
    const kx = x + 6 * Math.sin(a), ky = hip + 6 * Math.cos(a), fx = kx + 6 * Math.sin(a - bend), fy = Math.min(y - 1, ky + 6 * Math.cos(a - bend));
    const cloth = mix(kit.shorts, INK, c === skin ? 0 : 0.45);
    for (let i = -1; i < 2; i++) line(x + i, hip, x + i + (kx - x) * 0.75, hip + (ky - hip) * 0.75, cloth);
    line(x, hip + 3, kx, ky, c);
    line(x + (kx - x) * 0.75 + 1, hip + (ky - hip) * 0.75, kx + 1, ky, c);
    line(kx, ky, fx, fy, c);
    line(kx + 1, ky, fx + 1, fy, c);
    box(fx, fy, 3, 1, shoe);
  }
  function arm(p, c, cuff) {
    const a = 0.8 * Math.sin(p), ex = x + 1 + 4 * Math.sin(a), ey = y - 20 + 4 * Math.cos(a);
    line(x + 1, y - 20, ex, ey, cuff ?? c);
    line(ex, ey, ex + 4 * Math.cos(a * 0.6), ey - 1 - 2 * Math.sin(a + 0.4), c);
  }
  arm(ph + Math.PI, shade);
  leg(ph + Math.PI, shade, '#b9b29a');
  leg(ph, skin, PEARL);
  box(x - 2, y - 14, 4, 3, kit.shorts);
  // Leaning into it a little
  for (let i = 0; i < 7; i++) {
    const o = i < 3 ? 0 : i < 6 ? -1 : -2;
    box(x + o - 1 + (i === 0 ? 1 : 0), y - 21 + i, i === 0 ? 3 : 4, 1, kit.top[1]);
    box(x + o - 1 + (i === 0 ? 1 : 0), y - 21 + i, 1, 1, kit.top[0]);
  }
  box(x, y - 18, 3, 3, '#ffffff');
  box(x + 1, y - 17, 1, 1, INK);
  box(x, y - 22, 2, 1, shade);
  box(x, y - 26, 4, 4, skin);
  dot(x + 4, y - 24, skin);
  dot(x + 3, y - 25, warm);
  box(x - 1, y - 27, 5, 2, kit.hair ?? INK);
  dot(x - 1, y - 25, kit.hair ?? INK);
  if (!kit.hair) {
    box(x + 3, y - 26, 3, 1, INK);
    box(x, y - 27, 3, 1, kit.hat);
  }
  arm(ph, skin);
  box(x, y - 21, 2, 1, kit.sleeve[0]);
  box(x, y - 20, 2, 1, kit.sleeve[1]);
  box(x, y - 19, 2, 1, kit.sleeve[2]);
}

// ── New Year's Eve: fireworks off the Space Needle ──
const SHOW = [['#ffd98a', '#fff3cf'], ['#7ff0bd', '#f4fff6'], ['#ff9fb4', '#ffe3e2'], ['#8fd8ff', '#eefaff'], ['#c9a6ff', '#f3eaff'], [
  '#ffb06a',
  '#fff0d0',
]];
function shellAt(id) {
  const willow = h(id + 3) > 0.7;
  return {
    id,
    age: 0,
    willow,
    x: 299 + (h(id) - 0.5) * 104,
    y: 27 + h(id + 1) * 17,
    size: (willow ? 23 : 17) + h(id + 2) * 9,
    life: willow ? 70 : 52,
    colors: willow ? SHOW[0] : SHOW[Math.floor(h(id + 4) * SHOW.length)],
  };
}
// Each one lights the sky behind it. The light swells and dies away, never a flash
function skyLight(g, f, haze) {
  const a = f.age - 9;
  if (a > 0) pens(g).glow(f.x, f.y, Math.round(f.size * 1.9), f.colors[0], 0.42 * haze * smooth(a / 8) * smooth((f.life - a) / (f.life * 0.6)));
}
function firework(g, f, haze) {
  const { dot } = pens(g), up = f.age / 9;
  const put = (x, y, c, a) => {
    a *= haze * smooth(y / 15);
    if (a < 0.04 || y > 84) return;
    g.globalAlpha = clamp(a);
    dot(x, y, c);
  };
  if (up < 1) {
    for (let i = 0; i < 6; i++) {
      const k = clamp(up - i * 0.07), e = 1 - (1 - k) ** 2;
      put(299 + (f.x - 299) * e, 36 + (f.y - 36) * e, '#ffe7b0', 0.75 * (1 - i / 6));
    }
    g.globalAlpha = 1;
    return;
  }
  const a = f.age - 9, left = smooth((f.life - a) / (f.life * 0.6));
  const rays = f.willow ? 24 : 26;
  const at = (turn, far, b) => {
    const r = far * (1 - Math.exp(-b / 6.5));
    return [f.x + Math.sin(turn) * r, f.y - Math.cos(turn) * r * 0.94 + (f.willow ? 0.0068 : 0.004) * b * b];
  };
  for (const inner of f.willow ? [0] : [0, 1]) {
    for (let i = 0; i < rays / (inner + 1); i++) {
      const turn = (i / rays) * (inner + 1) * Math.PI * 2 + h(f.id + i) * 0.12, far = f.size * (inner ? 0.5 : 0.92 + 0.14 * h(f.id * 3 + i));
      // Each ray is a line from where it was to where it is, brightest at the tip
      const [x, y] = at(turn, far, a),
        [px, py] = at(turn, far, Math.max(0, a - (f.willow ? 20 : 11))),
        n = Math.max(1, Math.round(Math.max(Math.abs(x - px), Math.abs(y - py))));
      const wink = a > f.life * 0.5 ? 0.45 + 0.55 * h(i * 7 + Math.floor(a / 2.5) * 31) : 1;
      for (let j = n; j >= 0; j--) {
        const k = j / n;
        put(x + (px - x) * k, y + (py - y) * k, k < 0.2 ? f.colors[1] : inner ? f.colors[1] : f.colors[0], (1 - k) ** 1.2 * left * wink);
      }
    }
  }
  g.globalAlpha = 1;
}
// Gold falling from the deck
function needleSparks(g, t, haze) {
  const { dot, glow } = pens(g);
  glow(299, 40, 24, '#ffcf7a', 0.4 * haze);
  for (let i = 0; i < 46; i++) {
    const life = 16 + h(i) * 12, k = ((t + h(i + 90) * 40) % life) / life, side = i % 2 ? 1 : -1;
    g.globalAlpha = haze * (1 - k) * (0.5 + 0.5 * h(i + Math.floor(t / 2)));
    dot(299 + side * (2 + h(i + 200) * 7 + k * (3 + 5 * h(i + 300))), 37 + 26 * k * k + 3 * k, k < 0.3 ? '#fff6da' : '#ffc766');
  }
  g.globalAlpha = 1;
}

// ── An orca, once in a long while. It comes up to breathe twice, then it's gone ──
const ORCA_TICKS = 190;
// Its outline from tail to nose: how high the back stands, and how far the fin stands above it
const BACK = [0, 0.6, 1.2, 1.9, 2.6, 3.3, 4, 4.7, 5.3, 5.8, 6.2, 6.6, 6.9, 7, 7.1, 7.1, 7, 6.9, 6.7, 6.4, 6.1, 5.8, 5.4, 5, 4.5, 4, 3.3, 2.4, 1.3];
const FIN = { 11: 10, 12: 9, 13: 7, 14: 5, 15: 3, 16: 1 };
function orca(g, whale, t, P, wind) {
  const { box, dot } = pens(g), sea = 105, skin = mix('#070d18', P.water[3], 0.12 + 0.1 * P.night), rim = mix(P.water[0], '#ffffff', 0.35);
  for (const [from, blowAt] of [[0, 14], [96, 12]]) {
    const a = whale.t - from, k = a / 84;
    if (k < 0) continue;
    const x = whale.x + (whale.t * 0.3), cx = x;
    if (k < 1) {
      // Nose up, over, and down again
      const rise = Math.sin(Math.PI * k), pitch = 0.4 * Math.cos(Math.PI * k), deep = 11 - 11.5 * rise;
      for (let i = 0; i < BACK.length; i++) {
        const off = i - 14, y = Math.round(sea + deep - BACK[i] - off * pitch), sx = Math.round(cx) + off, tall = sea - y;
        if (FIN[i]) {
          const top = Math.round(sea + deep - BACK[i] - off * pitch - FIN[i] * clamp(0.35 + rise)), end = Math.min(sea, y);
          if (top < end) box(sx, top, 1, end - top, skin);
          if (i === 11 && top < end) box(sx, top, 1, Math.min(4, end - top), mix(skin, rim, 0.4));
        }
        if (tall < 1) continue;
        box(sx, y, 1, tall, skin);
        if (!FIN[i] && i > 2) dot(sx, y, mix(skin, rim, 0.45));
        const mark = (from, high, c) => {
          const m = Math.min(high, tall - from);
          if (m > 0) box(sx, y + from, 1, m, c);
        };
        if (i > 6 && i < 11) mark(1, 2, '#7f93a6'); // the grey saddle behind the fin
        if (i > 19 && i < 24) mark(1, i === 20 || i === 23 ? 1 : 2, '#f8fcff'); // the eye patch
        if (i > 21) mark(5, 6, '#eaf4f8'); // the chin
      }
      // Water parts around it
      const wet = Math.max(0, rise);
      g.globalAlpha = 0.75 * wet;
      for (let i = 0; i < 12; i++) {
        const j = h(i * 3 + Math.floor(t / 5));
        box(cx - 17 + i * 3 + j * 2, sea + (i % 3 === 1 ? 1 : 0), 2 + j * 2, 1, rim);
      }
      g.globalAlpha = 1;
    }
    // Its breath: a small puff that thins out on the wind
    const m = (a - blowAt) / 40;
    if (m > 0 && m < 1) {
      const bx = whale.x + (from + blowAt) * 0.3 + 9;
      for (let i = 0; i < 40; i++) {
        const up = 1 - Math.exp(-3.4 * clamp(m - h(i) * 0.12)), wide = (h(i + 40) - 0.5) * (2 + 10 * up);
        g.globalAlpha = 0.72 * (1 - m) * smooth(m * 7) * (0.5 + 0.5 * h(i + 80));
        dot(bx + wide * (0.3 + up) + m * wind * 9, sea - 7 - up * (4 + 11 * h(i + 120)), mix('#ffffff', P.sky[4], 0.12));
      }
      g.globalAlpha = 1;
    }
    // Rings where it went under
    const o = (a - 74) / 40;
    if (o > 0 && o < 1) {
      g.globalAlpha = 0.6 * (1 - o);
      const r = 5 + 12 * o;
      box(cx - r, sea, r * 0.7, 1, rim);
      box(cx + r * 0.3, sea, r * 0.7, 1, rim);
      box(cx - r * 0.5, sea + 1, r, 1, rim);
      g.globalAlpha = 1;
    }
  }
}

// ── Everything together ──
export function createBay(canvas) {
  const g = canvas.getContext('2d');
  let W = 0, L = 0, R = 0, narrow = false, key = '', P = null, trees = [], layers = null, treeKey = '';
  let cloudX = [0, 0],
    fogX = [0, 0],
    ferryX = 0,
    ferryGo = 1,
    ride = 254,
    rolled = 0,
    rest = 0,
    birdX = 0,
    streakX = 0,
    shooting = null,
    storm = null,
    shells = [],
    untilShell = 0,
    whale = null;
  function size(width) {
    W = width;
    L = 260 - W / 2;
    R = L + W;
    narrow = W < 330;
    key = '';
    treeKey = '';
    canvas.width = W;
    canvas.height = 128;
    const loop = Math.max(W + 40, 560);
    layers = {
      sky: make(W),
      clouds: [make(loop), make(loop - (loop % 83))],
      land: make(W),
      base: make(W, 32),
      streaks: make(W, 32),
      mirror: make(W),
      path: make(W),
      ferry: make(48, 20),
      fog: [make(loop), make(loop)],
    };
    ferryX = narrow ? Math.max(168, L + 58) : 168;
    ride = 254;
    rest = 0;
  }
  function relight(s) {
    const q = (v, n = 32) => Math.round(v * n) / n;
    const next = [q(s.p, 48), q(s.cover), q(s.snow, 8), q(s.fog, 16), q(s.rain, 8), q(s.moon, 256), q(s.moonUp, 16)].join();
    if (next === key) return;
    key = next;
    P = palette(s);
    paintSky(layers.sky, L, s, P);
    layers.clouds.forEach((c, i) => paintClouds(c, s, P, i));
    paintLand(layers.land, L, s, P);
    paintWater(layers.base, layers.streaks, P);
    const m = layers.mirror.getContext('2d');
    m.clearRect(0, 0, W, 128);
    m.drawImage(layers.sky, 0, 0);
    m.drawImage(layers.land, 0, 0);
    paintPath(layers.path, L, s, P, narrow ? [L + 31, R - 33] : [138, 382]);
    paintFerry(layers.ferry, s, P);
    if (s.fog > 0.02) {
      paintFog(layers.fog[0], P, 91, 60, 30);
      paintFog(layers.fog[1], P, 17, 84, 24);
    }
    const snowy = s.snow > 0.5, tk = snowy ? key : 'bare' + W;
    if (tk !== treeKey) {
      treeKey = tk;
      trees = treeList(L, R, narrow).map((t) => paintTree(t, snowy, P));
    }
  }
  // dt is how many ticks (15 a second) went by; 0 holds everything still
  return {
    size,
    orca: () => {
      // Wherever there's open water, away from the ferry and the rider
      const clear = (x) => Math.min(Math.abs(x + 14 - ferryX), Math.abs(x - 6 - ride), 60);
      whale = { t: 0, x: [230, 200, 260, 170, 290].reduce((a, b) => (clear(b) > clear(a) ? b : a)) };
    },
    star: () => {
      shooting = { t: 0, x: L + W * (0.12 + 0.3 * Math.random()), y: 18 + 8 * Math.random() };
    },
    draw(s, t, dt) {
      relight(s);
      const { box, dot, line, glow } = pens(g), wind = s.wind, w = P;
      cloudX[0] += dt * (0.035 + wind * 0.42);
      cloudX[1] += dt * (0.055 + wind * 0.6);
      fogX[0] += dt * (0.09 + wind * 0.2);
      fogX[1] -= dt * (0.06 + wind * 0.2);
      streakX += dt * (0.035 + wind * 0.22);
      birdX += dt * (0.16 + wind * 0.06);
      ferryX += dt * 0.11 * ferryGo;
      if (ferryX > R + 34) ferryGo = -1;
      if (ferryX < L - 34) ferryGo = 1;
      const crew = s.race ? 3 : 0, foot = s.race === 'run', gap = foot ? 15 : 35, pace = foot ? 0.36 : 0.5;
      rolled += dt * pace;
      if (rest > 0) {
        rest -= dt;
        if (rest <= 0) ride = L - 20;
      } else {
        ride += dt * pace;
        if (ride > R + 24 + crew * gap) rest = 60;
      }

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, W, 128);
      g.drawImage(layers.sky, 0, 0);
      g.setTransform(1, 0, 0, 1, -L, 0);
      // A few stars breathe
      const starry = smooth(w.night * 1.4 - 0.4) * clamp(1 - s.cover * 1.7 - s.fog);
      if (starry > 0.1) {
        for (let i = 0; i < W / 22; i++) {
          const a = Math.sin(t / (14 + (i % 7) * 3) + i * 2.4);
          if (a > 0.25) {
            g.globalAlpha = starry * (a - 0.25);
            dot(L + h(i + 900) * W, 13 + h(i + 1300) * 44, '#e6f6ff');
          }
        }
      }
      g.globalAlpha = 1;
      if (shooting && starry > 0.1) {
        shooting.t += dt;
        const k = shooting.t / 13;
        if (k >= 1.5) shooting = null;
        else {for (let i = 0; i < 16; i++) {
            const at = shooting.t * 4 - i * 1.6;
            if (at < 0 || at > 52) continue;
            g.globalAlpha = starry * (1 - i / 16) * clamp(1.5 - k);
            dot(shooting.x + at, shooting.y + at * 0.32, i < 2 ? '#ffffff' : '#a9d5ff');
          }}
        g.globalAlpha = 1;
      }
      // Far off thunder: a glow that swells and dies away inside the cloud, never a flash
      if (s.thunder > 0.5) {
        storm ??= { wait: 40, t: 0, x: 0 };
        if (storm.wait > 0) {
          storm.wait -= dt;
          if (storm.wait <= 0) {
            storm.t = 0;
            storm.x = L + W * (0.1 + 0.8 * Math.random());
          }
        } else {
          storm.t += dt;
          if (storm.t > 42) storm.wait = 90 + 120 * Math.random();
        }
      } else storm = null;
      const bolt = storm && storm.wait <= 0 ? Math.sin((Math.PI * storm.t) / 42) ** 2 : 0;
      if (bolt > 0) {
        const c = mix(w.sky[5], '#e6e9ff', 0.75);
        glow(storm.x, 44, 74, c, 0.75 * bolt);
        glow(storm.x + 9, 42, 34, '#f6f3ff', 0.5 * bolt);
      }
      layers.clouds.forEach((c, i) => {
        const n = c.width, o = Math.round(cloudX[i]) % n;
        for (let x = o - n; x < W; x += n) g.drawImage(c, L + x, 0);
      });
      if (bolt > 0) glow(storm.x, 46, 58, '#dfe4ff', 0.16 * bolt);
      // New Year's Eve: the next firework goes up, and those already up light the sky
      if (s.party) {
        if (s.still && !shells.length) shells = [[0, 16], [2, 24], [4, 11]].map(([i, age]) => ({ ...shellAt(i), age: age + 9 }));
        untilShell -= dt;
        if (untilShell <= 0 && dt) {
          shells.push(shellAt(Math.floor(Math.random() * 900)));
          untilShell = (6 + 6 * Math.random()) / s.party;
        }
      }
      if (s.still && !s.party) shells = [];
      shells = shells.filter((f) => (f.age += dt) < 9 + f.life);
      const haze = 1 - 0.45 * s.rain - 0.6 * s.fog;
      for (const f of shells) skyLight(g, f, haze);
      // Only the sky melts into the page. On a white page it goes by way of its own blue, not grey
      g.setTransform(1, 0, 0, 1, 0, 0);
      const F = 34;
      if (!s.dark) {
        g.globalCompositeOperation = 'source-atop';
        const tint = ['#f6cdec', '#a5dafc', '#cf9fee', '#7faef8'].reduce((c, m, i) => {
            const v = w.w[MOODS[i]];
            return rgb(m).map((n, j) => c[j] + n * v);
          }, [0, 0, 0]),
          hue = '#' + tint.map((n) => Math.round(n).toString(16).padStart(2, '0')).join(''),
          tone = mix(hue, w.sky[4], 0.45 * s.cover);
        for (let y = 0; y < F; y++) {
          g.fillStyle = alpha(tone, (1 - smooth((y - 4) / (F - 2))) * 0.96);
          g.fillRect(0, y, W, 1);
        }
      }
      g.globalCompositeOperation = 'destination-in';
      const fade = g.createLinearGradient(0, 0, 0, F);
      for (let i = 0; i <= 8; i++) fade.addColorStop(i / 8, `rgba(0,0,0,${smooth(i / 8).toFixed(3)})`);
      g.fillStyle = fade;
      g.fillRect(0, 0, W, 128);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(layers.land, 0, 0);
      g.setTransform(1, 0, 0, 1, -L, 0);

      // The wheel turns, and red lights breathe on the masts
      const rim = 48, turn = t / 260;
      for (let i = 0; i < 8; i++) {
        const a = turn + (i * Math.PI) / 4;
        line(319, 77, 319 + 7 * Math.sin(a), 77 + 7 * Math.cos(a), mix(w.glass[2], w.wheel, 0.25 * w.lamps));
      }
      for (let i = 0; i < rim; i++) {
        const a = (i * Math.PI) / 24;
        dot(319 + 8 * Math.sin(a), 77 + 8 * Math.cos(a), w.wheel);
      }
      for (let i = 0; i < 8; i++) {
        const a = turn + (i * Math.PI) / 4;
        dot(319 + 8 * Math.sin(a), 77 + 8 * Math.cos(a), PEARL);
      }
      dot(319, 77, PEARL);
      if (w.lamps > 0.2) {
        [[299, 19], [349, 30], [351, 30], [325, 45], [330, 45], [368, 43], [100, 66], [146, 62], [160, 66]].forEach(([x, y], i) => {
          const a = 0.5 + 0.5 * Math.sin(t / 11 + (i > 5 ? 2 : i * 0.7));
          dot(x, y, mix(w.glass[1], '#ff6a50', w.lamps * (0.25 + 0.75 * a)));
          if (a > 0.6) glow(x, y, 4, '#ff6a50', w.lamps * (a - 0.6));
        });
      }

      // Fireworks off the Space Needle
      const gold = s.still && s.party ? 1 : smooth((s.party - 0.45) / 0.4); // the Needle itself pours gold at midnight
      if (gold) needleSparks(g, t, haze * gold);
      for (const f of shells) firework(g, f, haze);

      // Birds, by day and in kind weather
      const birds = clamp(1.4 - w.night * 3) * clamp(1.3 - s.rain * 2 - s.snow * 2 - s.fog * 2 - s.thunder);
      if (birds > 0.1) {
        g.globalAlpha = clamp(birds);
        const span = W + 90;
        for (const [ox, oy, k] of [[0, 57, 0], [9, 54, 1.7], [16, 58, 3.1]]) {
          const x = L + ((((153 - L + ox + birdX) % span) + span) % span) - 40,
            y = oy + Math.round(2 * Math.sin(birdX / 26 + k)),
            beat = Math.sin(t / 40 + k) > 0.45 ? Math.sin(t / 2.2 + k) : 0.5,
            up = beat > 0.3 ? -2 : beat > -0.3 ? 0 : 2;
          line(x - 3, y + up, x, y, w.glass[0]);
          line(x, y, x + 3, y + up, w.glass[0]);
        }
        g.globalAlpha = 1;
      }

      // ── Water ──
      for (let d = 0; d < 32; d++) {
        const y = FLOOR + d;
        g.drawImage(layers.base, 0, d, W, 1, L, y, W, 1);
        g.globalAlpha = 0.44 - d * 0.009;
        const dx = Math.round(Math.sin(t / (10 - wind * 4) + d * 1.9) * (0.7 + d * 0.13 + wind * 2) + (h(d * 3) - 0.5) * (2 + d * 0.3)),
          from = 86 - d * 2;
        if (from > 0) g.drawImage(layers.mirror, 0, from, W, 1, L + dx, y, W, 1);
        g.globalAlpha = 1;
        const o = ((Math.round(streakX * (d % 2 ? 1 : -0.55) * (0.6 + d * 0.05) + Math.sin(t / 17 + d) * (0.8 + wind)) % W) + W) % W;
        g.drawImage(layers.streaks, 0, d, W, 1, L + o, y, W, 1);
        g.drawImage(layers.streaks, 0, d, W, 1, L + o - W, y, W, 1);
      }
      if (bolt > 0) {
        g.globalAlpha = 0.16 * bolt;
        box(storm.x - 40, 88, 80, 20, '#dfe6ff');
        g.globalAlpha = 1;
      }
      const shimmer = (x, wide, len, c, power, id) => {
        if (power <= 0.03) return;
        for (let i = 0; i < len; i++) {
          const beat = Math.floor(t / 7 + h(id * 41 + i) * 9), a = id * 97 + i * 13 + beat * 131, j = wide * (0.35 + i / len) * (1 + wind * 0.5);
          g.globalAlpha = clamp(power * (0.95 - h(a) * 0.4) * (1 - (0.5 * i) / len));
          box(x - j * h(a + 1), 88 + i, 1 + j * h(a + 2), 1, c);
          if (h(a + 3) > 0.34) box(x + j * h(a + 4), 88 + i, 1 + h(a + 5) * j * 0.5, 1, c);
        }
        g.globalAlpha = 1;
      };
      const wetter = 1 + 0.35 * s.rain; // the wet city shines further out
      if (w.lamps > 0.1) {
        [[155, 4, 11, LAMP], [298, 4, 15, PEARL], [319, 6, 19, w.wheel], [328, 2, 13, LAMP], [343, 5, 26, '#ff9656'], [354, 3, 17, LAMP], [
          367,
          5,
          23,
          '#88d5ff',
        ], [388, 3, 12, LAMP]].forEach((v, i) => shimmer(v[0], v[1], v[2] * wetter, v[3], 0.86 * w.lamps * (1 - 0.55 * s.fog), i + 1));
      }
      const sun = sunAt(s.p), moon = moonAt(s.p, s.moonUp), full = Math.sin(Math.PI * s.moon);
      if (sun) {
        const k = w.seen * (0.3 + 0.7 * w.disc) * clamp((80 - sun.y) / 14) * (1 - 0.36 * w.day);
        shimmer(sun.x, 18, 26, mix('#ffa048', '#c1f7ff', w.day), k, 21);
        shimmer(sun.x + 2, 8, 21, w.sun, k, 22);
      }
      if (moon && w.night > 0.3) {
        const k = 0.68 * w.disc * full * smooth(w.night) * clamp((86 - moon.y) / 20);
        shimmer(moon.x, 18, 26, '#60bafe', k, 23);
        shimmer(moon.x + 2, 8, 21, light.night.sun, k, 24);
      }
      shells.forEach((f, i) => {
        const k = f.age - 9;
        if (k > 0) shimmer(f.x, 26, 28, f.colors[0], 0.8 * haze * smooth(k / 7) * smooth((f.life - k) / 22), 40 + (f.id % 20));
      });
      if (gold) shimmer(299, 7, 24, LAMP, 0.7 * haze * gold, 39);
      if (wind > 0.35) {
        for (let i = 0; i < W * 0.09 * (wind - 0.2); i++) {
          const beat = Math.floor(t / 9 + h(i + 60) * 9),
            x = L + h(i * 7 + beat * 29) * W,
            y = 91 + h(i * 5 + beat * 17) * 16,
            a = (t / 9 + h(i + 60) * 9) % 1;
          g.globalAlpha = 0.6 * Math.sin(Math.PI * a);
          box(x + a * 3, y, 2 + h(i) * 4, 1, mix(w.water[0], '#ffffff', 0.55 - 0.25 * w.night));
        }
      }
      g.globalAlpha = 1;

      const fog = (c, i, a) => {
        const n = c.width, o = ((Math.round(fogX[i]) % n) + n) % n;
        g.globalAlpha = a;
        for (let x = o - n; x < W; x += n) g.drawImage(c, L + x, 0);
        g.globalAlpha = 1;
      };
      if (s.fog > 0.02) fog(layers.fog[0], 0, s.fog);

      // ── Ferry and its wake ──
      const bob = Math.round(0.5 + 0.5 * Math.sin(t / 34) * (0.9 + wind)), fx = Math.round(ferryX), back = -ferryGo;
      for (let i = 0; i < 26; i++) {
        const x = fx + back * (17 + i * 1.6);
        g.globalAlpha = (1 - i / 26) * 0.75;
        if (h(i + Math.floor(t / 5 + i / 3)) > 0.22) box(x, 101 + (i % 5 === 2 ? 1 : 0), 3, 1, w.peak[2]);
        if (i % 3 === 0) box(x, 103, 4, 1, w.glass[2]);
      }
      g.globalAlpha = 0.5;
      box(fx - 15, 102, 31, 2, w.glass[0]);
      g.globalAlpha = 1;
      g.drawImage(layers.ferry, fx - 24, 84 + bob - 1);
      if (w.lamps > 0.2) {
        dot(fx + 17 * ferryGo, 96 + bob, LAMP);
        dot(fx - 17 * ferryGo, 96 + bob, '#ff715a');
        glow(fx + 17 * ferryGo, 96 + bob, 5, LAMP, 0.48 * w.lamps);
        for (let i = -12; i < 13; i += 4) {
          const q = h(i + 40 + Math.floor(t / 8));
          g.globalAlpha = 0.45 * w.lamps * q;
          box(fx + i + q * 2, 103 + (q * 3), 2, 1, LAMP);
        }
        g.globalAlpha = 1;
      }
      if (whale) {
        whale.t += dt;
        if (whale.t > ORCA_TICKS) whale = null;
        else orca(g, whale, t, w, wind);
      }
      if (s.fog > 0.02) fog(layers.fog[1], 1, s.fog * 0.75);

      // ── Trees: the tops lean a pixel or two in the wind ──
      for (const { c, x, y, seed, tall } of trees) {
        const gust = Math.sin(t / (30 - wind * 14) + x * 0.045) * 0.6 + Math.sin(t / (13 - wind * 4) + seed * 9) * 0.4,
          lean = (gust * (0.75 + wind * 2.4) + wind * 1.1) * (0.5 + tall / 130);
        const a = Math.round(c.height * 0.3), b = Math.round(c.height * 0.58), n = c.width;
        g.drawImage(c, 0, b, n, c.height - b, x, y + b, n, c.height - b);
        g.drawImage(c, 0, a, n, b - a, x + Math.round(lean * 0.45), y + a, n, b - a);
        g.drawImage(c, 0, 0, n, a, x + Math.round(lean), y, n, a);
      }
      g.drawImage(layers.path, L, 0);
      // The wet path catches the light
      if (s.rain > 0.1) {
        for (let i = 0; i < W / 9; i++) {
          const x = L + h(i + 70) * W, y = 121 + h(i + 170) * 6;
          g.globalAlpha = 0.5 * s.rain * (0.6 + 0.4 * Math.sin(t / 13 + i));
          box(x, y, 4 + h(i) * 14, 1, mix(INK, w.sky[3], 0.42));
        }
        for (const x of narrow ? [L + 31, R - 33] : [138, 382]) {
          for (let i = 0; i < 7; i++) {
            const j = h(i * 5 + Math.floor(t / 6));
            g.globalAlpha = s.rain * w.lamps * (0.75 - i * 0.08);
            box(x - 5 + j * 4, 120 + i, 5 + j * 5, 1, i < 3 ? '#d08a48' : '#7c4f36');
          }
        }
        g.globalAlpha = 1;
      }
      if (rest <= 0) {
        const x = Math.round(ride);
        if (s.rain > 0.1) {
          g.globalAlpha = 0.5 * s.rain;
          box(x - 6, 122, 9, 1, '#8a3428');
          box(x - 3, 124, 7, 1, '#6d4a26');
          g.globalAlpha = 1;
        }
        for (let i = crew; i >= 0; i--) {
          const at = Math.round(ride - i * gap + (i ? 2.4 * Math.sin(t / 47 + i * 2.1) : 0)), kit = i ? FRIENDS[i - 1] : ME;
          if (at < L - 24 || at > R + 24) continue;
          if (foot) runner(g, at, t / 15 + i * 0.37, s, w, kit);
          else rider(g, at, rolled + i * 11, s, w, 0.55 + 0.45 * Math.sin(t / 7 + i), kit, Boolean(crew));
        }
      }

      // ── What falls ──
      const bright = w.day + w.w.sunrise * 0.8, slant = 0.16 + wind * 0.75;
      if (s.rain > 0.03) {
        const n = W * 0.54 * s.rain, span = W + 150;
        for (let i = 0; i < n; i++) {
          const front = i % 5 === 0,
            v = front ? 6.5 : 4 + h(i) * 1.2,
            len = front ? 7 : 4,
            y = ((h(i + 1000) * 140 + t * v) % 140) - 6,
            x = L - 20 + ((h(i + 2000) * span + t * v * slant) % span);
          const a = (front ? 0.62 + 0.18 * bright : 0.36 + 0.14 * bright) * clamp(y / 26);
          g.fillStyle = `rgba(${bright > 0.5 ? '240,248,255' : '170,202,232'},${a.toFixed(2)})`;
          for (let j = 0; j < len && y + j < 118; j++) g.fillRect(Math.round(x + j * slant), Math.round(y + j), 1, 1);
        }
        g.fillStyle = bright > 0.5 ? 'rgba(240,248,252,.55)' : 'rgba(158,186,220,.5)';
        for (let i = 0; i < W * 0.08 * s.rain; i++) {
          const at = t / 3 + h(i + 5) * 7,
            k = (i * 37 + Math.floor(at) * 53) % 2000,
            wide = 1 + Math.floor((at % 1) * 3),
            x = Math.round(L + h(k) * W),
            y = 90 + Math.floor(h(k + 211) * 17);
          g.fillRect(x - wide, y, 1, 1);
          g.fillRect(x + wide, y, 1, 1);
          if (wide < 3) g.fillRect(x - wide + 1, y, wide * 2 - 1, 1);
          if (i % 3 === 0) {
            const px = Math.round(L + h(k + 97) * W);
            g.fillRect(px, 117, 1, 1);
            g.fillRect(px + 2, 116, 1, 1);
          }
        }
      }
      if (s.snow > 0.03) {
        const n = W * 0.5 * s.snow, span = W + 60;
        for (let i = 0; i < n; i++) {
          const front = i % 4 === 0, v = front ? 0.75 : 0.32 + h(i) * 0.2, y = (h(i + 1000) * 128 + t * v) % 128;
          if (y > 118) continue;
          const x = L - 20 +
              ((((h(i + 2000) * span + Math.sin(t / 22 + i) * (front ? 4 : 2) + t * (0.12 + wind * 1.5) * (front ? 1.3 : 1)) % span) + span) % span),
            a = clamp(y / 26);
          g.fillStyle = front ? `rgba(255,255,255,${a})` : bright > 0.5 ? `rgba(255,255,255,${0.85 * a})` : `rgba(214,226,246,${0.62 * a})`;
          g.fillRect(Math.round(x), Math.round(y), front ? 2 : 1, front ? 2 : 1);
        }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
