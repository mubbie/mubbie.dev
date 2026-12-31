// ─── The Seattle waterfront, drawn pixel by pixel: the light, the weather, the moon and me on the bike ───
//
// sky.js decides what to show and when; createBay() draws it. What stands still is painted once for
// each light, in layers (sky, clouds, land, water, trees, path), and every frame puts them together
// with whatever moves: clouds, ripples, the ferry, birds, treetops, the rider, rain, snow and fog.
//
// The light is one number, p, that goes round with the day: 0 sunrise, 1 midday, 2 sunset, 3 night,
// 4 sunrise again. Anything between two of them is a blend, so the day can run forward smoothly.
//
// A few things are rare: New Year's Eve at the Needle, friends along on race days, and an orca.
//
// The middle 260 columns hold the mountain, the Needle, the ferry and the rider, which is what a
// phone sees. Wider screens see more shore on both sides. Every random choice has its own fixed
// seed, so trees, windows and clouds stay the same ones as the light changes.

import { createAir } from './air.js';
import { createSea, TOWERS, EXTRA_BLDG } from './sea.js';
import { createLife } from './life.js';
import { showSize } from './moments.js';
import { ME, FRIENDS, INK, LAMP, PEARL, alpha, clamp, drawMoon, h, light, mix, MOODS, palette, pens, rgb, rider, seeded, smooth, wrap } from './pixels.js';

const make = (w, height = 128) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height });

// ── The light: every colour is a blend of the two moods p stands between ──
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

// The nearer roofs and the wheel stand in front of some of the windows.
const downtown = [...TOWERS, ...EXTRA_BLDG];
function towerAt(x, y) {
  if (y >= 82 || Math.hypot(x - 319, y - 77) < 9) return;
  if (x >= 323 && x < 332 && y >= 50 - Math.floor((x - 323) / 2) && y < 52) return TOWERS[1];
  if (x >= 347 && x < 352 && y >= 32 && y < 35) return TOWERS[3];
  if (Math.abs(x - 378) <= 1 + (y - 62) / 3 && y >= 62 && y < 73) return EXTRA_BLDG[2];
  return downtown.findLast(([left, top, w]) => x >= left && x < left + w && (y >= top || (y >= top - 2 && x > left && x < left + w - 3)));
}

// Neighbours often come home together. The floor nearest the touch goes first.
function knock(homes, tower, y) {
  const [x, top, w] = tower, last = homes.get(x);
  const on = !last?.on, rooms = last?.rooms ?? [];
  if (!last) {
    for (let j = top + 2; j < 82; j += 3) {
      for (let i = x + 2; i < x + w - 1; i += 3) {
        if (towerAt(i, j) === tower) rooms.push({ i, j, state: 0 });
      }
    }
  }
  for (const q of rooms) {
    const floor = Math.abs(y - q.j);
    q.wait = Math.min(20, floor * .55) + (floor <= 1.5 ? 0 : 2 + h(q.j * 11 + x) * 8) + h(q.i * 9 + q.j) * 3;
    q.back = 155 + h(q.j * 7 + x) * 62 + h(q.i + q.j) * 8;
  }
  const first = Math.min(...rooms.map((q) => q.wait));
  for (const q of rooms) q.wait -= first;
  homes.set(x, { rooms, on, t: 0, y: top, w, shine: last?.shine ?? 0 });
}

function lights(homes, dt, P) {
  let changed = false;
  for (const [x, home] of homes) {
    home.t += dt;
    let sum = 0;
    for (const q of home.rooms) {
      const next = P.night <= .5 || home.t >= q.back ? 0 : home.t < q.wait ? q.state : home.on ? 1 : -1;
      if (next !== q.state) changed = true;
      q.state = next;
      sum += next;
    }
    home.shine = sum / home.rooms.length;
    if (P.night <= .5 || home.t >= 225) homes.delete(x);
  }
  return changed;
}

// ── What stands still, drawn once for each light ──
// The water gets the sky's color and glow but not the sun or moon itself: their light path says it better
function paintSky(c, L, s, P, water = false) {
  const W = c.width, R = L + W, g = c.getContext('2d');
  // All of it, or a low sun from the last light stays under the horizon, where only layers can see it
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (!water) g.clearRect(0, 0, W, c.height);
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
    if (P.disc > 0.05 && !water) {
      g.globalAlpha = P.disc;
      disc(Math.round(sun.x), Math.round(sun.y), Math.round(sun.r), P.sun);
      g.globalAlpha = 1;
    }
  }
  if (m && !thin && P.disc > 0.02) {
    const x = m.x, y = Math.round(m.y), full = Math.sin(Math.PI * s.moon);
    glow(x, y, 48, light.night.glow, 0.46 * P.seen * (0.35 + 0.65 * full) * P.night);
    glow(x, y, 23, light.night.sun, 0.23 * P.seen * full);
    if (!water) {
      g.globalAlpha = P.disc * smooth(P.night * 1.6);
      drawMoon(dot, x, y, 11, s.moon, light.night.sun, sky);
      g.globalAlpha = 1;
    }
  }
}

const FLOOR = 88;
function paintLand(c, L, s, P, homes) {
  const W = c.width, R = L + W, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, 128);
  g.setTransform(1, 0, 0, 1, -L, 0);
  const { box, dot, line, disc, glow } = pens(g), { sky } = P;
  const dayOfYear = Math.round(s.day), melt = smooth((dayOfYear - 125) / 115) * smooth((328 - dayOfYear) / 65);
  const [base, mid] = P.peak, ice = mix(P.peak[2], mid, melt * .77), cap = mix(P.peak[3], mid, melt * .77);
  const [far, hill, shore] = P.land, [wall, side, glass, edge] = P.glass;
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
  // A broken summit and fingers of glacier stay white through the dry months.
  ridge([[254, 46], [258, 42], [264, 41], [268, 43], [271, 43], [273, 45]], 44, P.peak[3]);
  line(259, 43, 255, 47, P.peak[3]);
  line(263, 43, 259, 48, P.peak[2]);
  line(271, 43, 275, 47, P.peak[2]);
  for (const [x, y, a, b] of [[257, 44, 250, 51], [264, 43, 261, 48], [267, 43, 269, 50], [272, 45, 277, 50]]) line(x, y, a, b, P.peak[3]);
  for (const [x, y, a, b] of [[249, 55, 232, 67], [258, 53, 248, 64], [266, 51, 263, 58], [275, 55, 282, 60]]) {
    line(x, y, a, b, mix(ice, P.peak[3], .43 * (1 - melt)));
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
  const haze = 34 * smooth((s.cover - 0.48) / 0.24) + 60 * s.fog;
  if (haze > 1) { for (let y = 48; y < 89; y++) box(L, y, W, 1, alpha(sky[4], (haze * Math.sin(((y - 48) * Math.PI) / 41)) / 255)); }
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
    const rooms = kind ? homes.get(x)?.rooms : null;
    for (let j = y + 2; j < 87; j += 3) {
      for (let i = x + 2; i < x + w - 1; i += 3) {
        // Each window has its own moment to come on, so the city lights up a few at a time
        const n = rnd(),
          hue = h(i * 31 + j * 7),
          state = rooms?.find((q) => q.i === i && q.j === j)?.state,
          warm = hue < 0.58 ? lamp : hue < 0.86 ? '#ff9d59' : '#acf2fa',
          color = state > 0 ? (hue < .34 ? PEARL : warm) : state < 0 ? side : n < P.lit ? warm : n < .74 ? glass : side;
        // A second bank of windows lies just inside the tall tower's upright.
        if (n < .88 || (state > 0 && w < 10)) box(i === 347 && state > 0 ? i + 1 : i, j, kind === 3 ? 1 : 2, 1, color);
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
  for (const b of EXTRA_BLDG) building(...b);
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
  box(nx - 8, 35, 17, 1, tower);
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
    box(x, 87 - t, 7, 1, glass);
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
// The still water everything else is drawn over
function paintWater(base, P) {
  const { box } = pens(base.getContext('2d')), [shine, bay, sea, deep] = P.water;
  for (let d = 0; d < 32; d++) box(0, d, base.width, 1, d < 9 ? mix(shine, bay, d / 9) : d < 20 ? mix(bay, sea, (d - 9) / 11) : mix(sea, deep, (d - 20) / 10));
}

const FIR = '#15213a';
// deno-fmt-ignore
const PINES = [[1, 84], [19, 67], [34, 89], [56, 55], [68, 71], [83, 46], [425, 40], [457, 66], [470, 83], [482, 60], [503, 72], [518, 91]];
// Where the trees stand: [x, height, colour]. A phone gets its own at the edges
export function treeList(L, R, narrow) {
  const out = [];
  for (let x = 9 * Math.floor(L / 9) - 9; x < R + 10; x += 9) {
    if (x < 89 || x > 431) out.push([x, Math.floor(28 + 15 * (1 + Math.sin(x * 1.5))), FIR]);
  }
  for (let x = -25; x > L - 20; x -= 21) out.push([x, 49 + Math.floor(21 * Math.cos(x)), INK]);
  for (let x = 537; x < R + 20; x += 19) out.push([x, 57 + Math.floor(18 * Math.cos(x)), INK]);
  if (narrow) {
    out.push([R - 17, 50, FIR]);
    for (const [x, t] of [[L - 7, 86], [R - 6, 90], [R - 24, 35]]) out.push([x, t, INK]);
  } else {
    for (const [x, t] of PINES) out.push([x, t, INK]);
  }
  return out.filter(([x, t]) => x + t * 0.3 > L && x - t * 0.3 < R);
}
// A tree's shape never changes with the light; only its snow does. So the shape is painted once, and in
// snow a copy of it takes the snow again whenever the light moves. Snow goes where no later row of the tree
// reaches, so shape first and snow on top makes the same picture as painting both row by row
export function formTree([x, height, color]) {
  const half = Math.ceil(height * 0.27) + 4,
    c = make(half * 2 + 2, height + 3),
    { box } = pens(c.getContext('2d')),
    r = seeded(9900 + Math.abs(x)),
    X = half,
    Y = 2,
    snow = [];
  box(X, Y, 2, height, color);
  for (let j = 3; j < height - 5; j++) {
    const w = Math.floor(j * 0.22 * (0.52 + r() * 0.68)), a = Math.floor(w * r() * 0.56);
    box(X - w, Y + j, 2 * w + 2 - a, 1, color);
    if (j % 4 === 0) {
      box(X - w - 1, Y + j + 1, 3, 1, color);
      box(X + w - a, Y + j + 1, 3, 1, color);
      if ((Math.abs(x) + j * 5) % 7 < 4) {
        const o = Math.abs(x * 13 + j * 19) % 3;
        snow.push([X - w + o, Y + j - 1, 1 + Math.floor(w * 0.42), 1, (j + Math.abs(x)) % 3 ? 'glass' : 'cap']);
        if (w > 4) snow.push([X + w - a - 1, Y + j, 2, 1, 'peak']);
      }
    }
  }
  return { bare: c, snow, white: null, x: x - half, y: 117 - height, seed: h(Math.abs(x) * 7), tall: height };
}
// How much of the trees the snow has reached, 0 to 1. Each branch turns white in its own time
const snowed = (s) => Math.round(clamp((Math.max(s.lying ?? 0, s.snow) - 0.1) / 0.42) * 12) / 12;
export function snowOn(t, P, amount = 1) {
  const c = (t.white ||= make(t.bare.width, t.bare.height)), g = c.getContext('2d'), { box } = pens(g);
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(t.bare, 0, 0);
  for (const [x, y, w, high, k] of t.snow) if (h(x * 7 + y * 31 + t.x) < amount) box(x, y, w, high, k === 'glass' ? P.glass[2] : k === 'cap' ? P.snowcap : P.peak[2]);
  return c;
}

// Wood is [width, x, y, ...] from root towards tip. Columns are relative to
// the trunk, rows absolute. Sprays [x, y, drawing] overlap from back to front.
// Bloom and leaf give the days of first growth, full crown, first loss and bare.
// Turn gives the start and finish of the foliage colour change.
// deno-fmt-ignore
const cherry = {
  wood: [
    [4, 0, 117, -2, 106, 0, 96, -2, 90], [3, -1, 97, 6, 87, 13, 85, 19, 79],
    [3, -1, 91, -9, 86, -14, 78, -16, 70], [2, -12, 81, -22, 79, -26, 75],
    [2, -5, 88, -3, 79, -6, 71, -5, 63], [2, -4, 81, 2, 76, 4, 67],
    [2, 6, 87, 9, 79, 14, 75, 16, 67], [2, 18, 80, 24, 79, 28, 74],
    [1, -22, 79, -27, 80, -31, 79], [1, -20, 79, -21, 72, -25, 69],
    [1, -15, 73, -20, 68, -20, 64], [1, -16, 72, -13, 66, -13, 61],
    [1, -9, 86, -9, 77, -11, 73], [1, -6, 71, -9, 66, -9, 60, -6, 56],
    [1, -4, 77, -1, 72, -1, 68], [1, 4, 67, 2, 61, 3, 56],
    [1, 4, 68, 9, 64, 10, 59], [1, 9, 80, 7, 74, 9, 70],
    [1, 16, 67, 14, 63], [1, 14, 75, 21, 72, 23, 65],
    [1, 21, 72, 27, 70], [1, 23, 79, 26, 82, 30, 81], [1, 24, 79, 25, 77, 25, 74],
    [1, 25, 77, 31, 76, 32, 73], [1, 23, 68, 20, 65, 20, 62], [1, 15, 66, 18, 62, 18, 59],
    [1, 2, 62, -2, 59, -2, 56], [1, -9, 63, -14, 58, -17, 58], [1, -16, 70, -23, 66, -25, 61],
    [1, -26, 75, -30, 74, -33, 71], [1, -21, 72, -20, 68], [1, 9, 64, 14, 58], [1, -10, 73, -8, 77], [1, -1, 68, -1, 71], [1, -25, 69, -30, 72],
  ],
  sprays: [[-11, 73, 1], [-1, 68, 0], [9, 70, 2], [-25, 69, 2], [-7, 56, 0], [3, 56, 2], [10, 59, 2], [-13, 61, 1],
    [-24, 63, 0], [15, 62, 3], [23, 65, 2], [-5, 63, 2], [4, 67, 0], [-16, 70, 3], [16, 67, 1], [27, 70, 1],
    [-26, 75, 3], [-31, 79, 2], [30, 81, 2], [25, 74, 0], [-7, 76, 2], [11, 77, 3], [-1, 71, 2], [-30, 72, 2]],
  bloom: [63, 84, 89, 103], leaf: [98, 122, 297, 327], turn: [274, 302], hue: '#ce6440',
};
// deno-fmt-ignore
const plum = {
  wood: [
    [3, 0, 118, 1, 103, 5, 94, 4, 85, 6, 78], [2, 1, 102, -5, 96, -6, 90, -10, 84],
    [2, 3, 99, 10, 95, 14, 88], [1, 5, 91, -1, 84, 0, 76], [1, -1, 85, -5, 81, -6, 76],
    [1, 5, 82, 10, 79, 11, 74], [1, 12, 92, 11, 86, 15, 81], [1, 12, 92, 18, 90],
    [1, -5, 96, -12, 94, -15, 91], [1, -8, 87, -13, 85], [1, 5, 80, 4, 74, 6, 70],
  ],
  sprays: [[-6, 90, 2], [4, 85, 2], [14, 88, 2], [-6, 76, 1], [0, 76, 2], [11, 74, 2], [6, 70, 1],
    [-13, 85, 2], [-10, 84, 1], [6, 78, 0], [15, 81, 2], [-15, 91, 2], [18, 90, 2]],
  bloom: [40, 60, 68, 88], leaf: [83, 112, 293, 322], turn: [261, 294], hue: '#a84c39',
};
// deno-fmt-ignore
const maple = {
  wood: [
    [5, 0, 117, 1, 104, -1, 90, 1, 76], [4, 0, 96, -6, 85, -12, 80, -16, 70],
    [3, 0, 88, 7, 78, 15, 73, 19, 64], [3, 1, 78, 4, 66, 2, 55, 5, 47],
    [2, -14, 76, -22, 72, -25, 65], [2, -13, 78, -12, 69, -15, 60, -14, 51],
    [2, 1, 76, -5, 69, -7, 60, -5, 51, -6, 45], [2, 3, 68, 10, 61, 11, 52],
    [2, 8, 77, 10, 70, 9, 65], [2, 15, 74, 23, 73, 28, 68],
    [1, -20, 72, -25, 76, -29, 75], [1, -22, 72, -20, 66, -20, 62],
    [1, -14, 62, -20, 56, -21, 51], [1, -14, 52, -10, 45, -11, 41],
    [1, -12, 69, -8, 65], [1, -6, 56, -10, 51], [1, -6, 45, -3, 40, -3, 36],
    [1, 5, 47, 2, 43, 4, 39], [1, 4, 64, -1, 58, -2, 53], [1, 11, 52, 9, 44],
    [1, 11, 55, 16, 51, 17, 47], [1, 18, 66, 17, 58], [1, 19, 64, 24, 60, 25, 55],
    [1, 21, 73, 22, 68], [1, 23, 73, 26, 78, 29, 78], [1, -6, 85, -14, 85, -18, 82],
    [1, 6, 81, 13, 82, 16, 79],
    [1, -5, 50, -1, 46, -1, 43], [1, -11, 43, -16, 39, -19, 39], [1, -14, 51, -18, 46, -18, 43],
    [1, -23, 71, -29, 65, -29, 60], [1, -14, 62, -8, 57], [1, -3, 40, -7, 36, -7, 33],
    [1, 9, 45, 14, 41, 15, 38], [1, 13, 53, 14, 48], [1, 24, 60, 28, 58, 30, 54],
    [1, 22, 69, 27, 64, 30, 64], [1, 18, 64, 14, 61], [1, 3, 58, 7, 54], [1, -6, 56, -4, 58], [1, 4, 66, 5, 69], [1, 8, 75, 12, 70], [1, 17, 51, 21, 51],
  ],
  sprays: [[-8, 65, 0], [-2, 53, 1], [9, 65, 0], [4, 39, 0], [9, 44, 2], [-11, 41, 1], [-5, 35, 1], [14, 41, 3], [-16, 40, 2],
    [5, 47, 1], [17, 47, 1], [-10, 51, 0], [-21, 51, 1], [-14, 51, 1], [-20, 62, 0], [11, 52, 1],
    [17, 58, 0], [25, 55, 1], [-14, 60, 3], [-25, 65, 1], [2, 55, 2], [22, 68, 0], [28, 68, 2],
    [-29, 75, 2], [-22, 72, 1], [25, 76, 2], [16, 79, 3], [4, 66, 3], [-18, 82, 2], [-11, 70, 0], [12, 70, 1], [1, 46, 3], [-5, 57, 1], [-22, 57, 2], [21, 51, 3]],
  leaf: [93, 126, 300, 329], turn: [264, 297], hue: '#e7a033',
};
// deno-fmt-ignore
const vine = {
  wood: [
    [2, 0, 117, -1, 109, -6, 104, -8, 96, -12, 92], [2, 1, 117, 1, 108, 6, 99, 7, 88],
    [2, 0, 113, 7, 106, 14, 105, 19, 101], [1, -6, 104, -12, 103, -17, 98],
    [1, -9, 95, -8, 89, -11, 85], [1, -12, 92, -18, 90], [1, -2, 108, -2, 97, -5, 91, -3, 84],
    [1, 7, 91, 3, 87, 4, 81], [1, 6, 99, 12, 93, 13, 87], [1, 12, 93, 17, 92],
    [1, 14, 105, 15, 100, 13, 97], [1, 6, 99, 2, 96, 2, 93],
  ],
  sprays: [[-12, 92, 2], [-3, 84, 2], [4, 81, 3], [7, 88, 2], [-11, 85, 0], [-18, 90, 2],
    [13, 87, 2], [-17, 98, 3], [17, 92, 2], [-5, 91, 2], [13, 97, 0], [19, 101, 2], [2, 93, 3]],
  leaf: [86, 114, 292, 324], turn: [258, 292], hue: '#d54432',
};

// The upper, sun-facing breaks in the foliage pick up the sky. Mirror the
// lighting on the far shore. Each spray is painted at its native pixel size.
const sprays = [
  [
    '        3333', '   22  23333333', '  2222233322233', ' 1222222222222222',
    '1122211222211233', ' 11111112211122222', '00111112111111122', '  0011100111100', '   00   000',
  ], [
    '      3333', '    2233333', '   22222333 33', '   112222222332', ' 1122222112222',
    '1111122111122222', ' 11111122221122', '0012211111111', ' 0111111001111', '  001100  001', '     00',
  ], [
    '    22333', '  222233333', ' 111222212', '111221112222', ' 0111111112', '001110011', '  00',
  ], [
    '      22   33', '    22222333333', '  2222222222333', '  111221122222222',
    '11221111112222122', '111111111211111', '  11000111111000', '   00  000  00',
  ],
];

function paintGrove(c, path, L, s, P, lamps) {
  const walk = path.getContext('2d'), litter = pens(walk).box;
  const g = c.getContext('2d'), { box, line } = pens(g), day = Math.round(s.day);
  g.setTransform(1, 0, 0, 1, -L, 0);
  g.clearRect(L, 0, c.width, 128);
  const drifting = [], narrow = c.width < 330;
  const stand = narrow ? [[cherry, L + 5]] : [[plum, 27], [cherry, 94], [maple, 443], [vine, 407]];
  const season = ([a, b, c, d]) => smooth((day - a) / (b - a)) * smooth((d - day) / (d - c));
  const dusk = P.w.sunset + P.w.sunrise;
  const weather = (col) => mix(mix(col, P.glass[0], s.cover * .28 + s.rain * .15), P.sky[3], .18 * s.fog);
  const bark = weather(mix('#151929', INK, P.night)), edge = weather(mix(mix('#543e43', '#432e43', dusk), '#1c2942', P.night));
  for (const [type, root] of stand) {
    const dir = root < 260 ? 1 : -1, lamp = lamps[dir === 1 ? 0 : 1];
    const seed = narrow ? 94 : root;
    const X = (x) => root + Math.round(x * (narrow ? .51 : type === maple ? .93 : type === plum ? .87 : 1));
    const Y = (y) => 118 - Math.round((118 - y) * (type === maple ? .91 : type === vine ? .85 : type === plum ? .91 : 1));
    const flowering = type.bloom, bloom = flowering ? season(flowering) : 0, leaf = season(type.leaf);
    const turn = smooth((day - type.turn[0]) / (type.turn[1] - type.turn[0]));
    const green = mix(type === plum ? '#a3685f' : '#93b351', type === plum ? '#5a2c49' : '#2a6b50', smooth((day - 117) / 55));
    const flowers = type === plum ? '#cf7894' : '#ffd1dc';
    const warm = mix(P.sky[3], P.glow, .3);
    const toned = (own) => {
      const between = type === plum ? mix(green, type.hue, own) : own < .5 ? mix(green, mix('#b9a53c', type.hue, type === maple ? .5 : .15), own * 2) : mix(mix('#b9a53c', type.hue, type === maple ? .5 : .15), type.hue, own * 2 - 1);
      const body = mix(between, flowers, bloom / (bloom + leaf || 1));
      return [
      mix(INK, body, .23 + .04 * bloom),
      mix(INK, body, .47 + .11 * bloom),
      mix(INK, body, .78 + .06 * bloom),
      mix(body, '#fff6d8', .18 + .2 * bloom + .11 * turn),
    ]
      .map((v, i) => {
        const k = i / 3, evening = mix(v, mix('#41204f', '#ffa070', k), .5 - .12 * k), moon = mix(v, mix('#0c1630', '#40588c', k), .84 - .1 * k);
        return weather(mix(mix(v, evening, dusk), moon, P.night));
      });
    };
    const steps = Array.from({ length: 5 }, (_, i) => toned(i / 4)), tones = steps[Math.round(turn * 4)];
    const amber = mix(tones[3], LAMP, P.lamps * .46), amberLow = mix(tones[2], LAMP, P.lamps * .3);
    const rimLight = mix(bark, LAMP, P.lamps * .26);
    // Snow lies on the upper side of level and shallow boughs.
    for (const [w, ...points] of type.wood) {
      for (let i = 2; i < points.length; i += 2) {
        const a = X(points[i - 2]), b = Y(points[i - 1]), x = X(points[i]), y = Y(points[i + 1]), left = Math.floor(w / 2);
        for (let j = 0; j < w; j++) line(a + j - left, b, x + j - left, y, bark);
        const rim = dir > 0 ? w - 1 - left : -left;
        if (w > 1) line(a + rim, b, x + rim, y, edge);
        if (w === 1 && Math.hypot(x - lamp, y - 77) < 16) line(a, b, x, y, rimLight);
        if (h(a * 5 + b * 17) < snowed(s) && Math.abs(a - x) >= Math.abs(b - y)) line(a, b - 1, x, y - 1, P.snowcap);
      }
    }
    const fullness = Math.max(leaf, bloom);
    for (const [i, [u, v, k]] of type.sprays.entries()) {
      const x = X(u), y = Y(v), rows = sprays[k], width = Math.max(...rows.map((r) => r.length));
      const amount = clamp((fullness - .34 * h(i + seed)) / .66);
      if (!amount) continue;
      // Reveal a fixed drawing outwards from the twig. No re-sampling as the day changes.
      const scale = narrow ? .65 : type === vine || type === plum ? .86 : 1;
      const mine = steps[Math.round(4 * clamp(turn * 1.7 - h(i * 3 + seed) * .7))];
      const shaded = i < 3 || (y > 68 && h(i + 37) < .27);
      for (let j = 0; j < rows.length; j++) {
        const dy = Math.round((j - (rows.length - 1) / 2) * scale);
        for (let m = 0; m < rows[j].length; m++) {
          if (rows[j][m] === ' ') continue;
          const fx = m - width / 2, fy = j - (rows.length - 1) / 2;
          if (amount < 1 && 4 * fx * fx / (width * width) + 4 * fy * fy / (rows.length * rows.length) > amount * 1.6) continue;
          const dx = dir * Math.round(fx * scale), tone = Math.max(0, +rows[j][m] - (shaded ? 1 : 0));
          const lit = tone > 1 && Math.hypot(x + dx - lamp, y + dy - 77) < 21;
          box(x + dx, y + dy, 1, 1, lit ? (tone === 3 ? amber : amberLow) : mine[tone]);
        }
      }
    }
    const petals = flowering ? season([flowering[1] - 4, flowering[2] + 1, flowering[3] - 5, flowering[3] + 1]) : 0;
    const fall = season([type.turn[1] - 12, type.leaf[2] + 4, type.leaf[3] - 8, type.leaf[3] + 1]);
    const loss = Math.max(petals, fall) * (1 - s.snow);
    if (!loss) continue;
    const hue = petals ? flowers : type.hue;
    const fleck = weather(mix(mix(hue, warm, dusk * .32), INK, .82 * P.night));
    for (let i = 0; i < 7; i++) {
      const x = root + Math.round((h(i + seed) - .42) * (narrow ? 43 : 74));
      const y = i % 4 === 1 ? 107 : 121 + Math.floor(h(i + 523 + seed) * 5);
      walk.globalAlpha = loss;
      litter(x, y, i % 3 === 2 ? 3 : 2, 1, mix(INK, fleck, .31 + .46 * h(i + 671 + seed)));
    }
    walk.globalAlpha = 1;
    for (let i = 0; i < (petals || narrow ? 3 : 2); i++) {
      const [u, y] = type.sprays[Math.floor(h(i + seed + 62) * type.sprays.length)];
      drifting.push({ x: X(narrow ? Math.abs(u) : u), y: Y(y), seed: seed + i * 59, color: fleck, loss, petals });
    }
  }
  return drifting;
}

function drift(g, drops, t, wind) {
  for (const { x, y, seed, color, loss, petals } of drops) {
    const cycle = (t / (petals ? 265 : 194) + h(seed)) % 1;
    const f = cycle / .47;
    if (f >= 1) continue;
    const phase = f * 11 + seed;
    const dx = f * (8 + wind * 29) + (Math.sin(phase) - Math.sin(seed)) * 3;
    const dy = (122 - y) * f + Math.sin(phase * 1.4) * 1.2;
    g.globalAlpha = loss * smooth(f * 8) * smooth((1 - f) * 9);
    g.fillStyle = color;
    g.fillRect(Math.round(x + dx), Math.round(y + dy), petals || Math.cos(phase) > .55 ? 1 : 2, 1);
  }
  g.globalAlpha = 1;
}

function paintPath(c, L, s, P, lampsAt) {
  const W = c.width, R = L + W, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, 128);
  g.setTransform(1, 0, 0, 1, -L, 0);
  const { box } = pens(g);
  for (let x = 5 + Math.floor((L - 5) / 15) * 15; x < R; x += 15) box(x, 109, 2, 10, INK);
  box(L, 108, W, 2, INK);
  box(L, 118, W, 10, INK);
  box(L, 119, W, 1, P.glass[1]);
  for (const x of lampsAt) {
    box(x - 1, 77, 2, 41, INK);
    box(x - 2, 111, 4, 7, INK);
    box(x - 2, 71, 4, 2, INK);
    box(x - 4, 73, 8, 1, INK);
    box(x - 5, 74, 10, 2, INK);
    box(x - 4, 76, 8, 4, INK);
    box(x - 3, 76, 6, 3, mix('#b5d1da', PEARL, P.lamps * 1.3));
    box(x - 2, 80, 4, 1, INK);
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
    snow = s.snow > 0.5 || s.lying > 0.35,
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

// On foot: the Sunday run, and running races, when everyone has a number on the front
function runner(g, x, beat, s, P, kit, number) {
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
  if (number) {
    box(x, y - 18, 3, 3, '#ffffff');
    box(x + 1, y - 17, 1, 1, INK);
  }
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
const PEONY = ['#ff4896', '#fffaff'], RUBY = ['#ff174e', '#ff668e'];
const SHOW = [['#ffb957', '#fff3cf'], ['#39dfc4', '#edfff8'], PEONY, ['#60baff', '#eefaff'], ['#b88aff', '#fff1ff'], RUBY];
// The row's outer four and the one in the middle. Pink for the first minute, then each in turn
const ROWS = [[PEONY, RUBY], [['#8f6bff', '#fbf6ff'], PEONY], [['#22c7b8', '#f2fffb'], SHOW[0]], [['#ff8a3d', '#fff6e6'], RUBY]];
const KINDS = ['peony', 'willow', 'ring', 'crackle', 'palm'];

// A cue every two and a half seconds. A late arrival sees the same shells, even the smoke.
const CUE = 2.5;
export function shellsAt(s, needle, L = 113, R = 407) {
  // From the drones on the left to the edge on the right, the same both ways
  const room = Math.min(R - 1 - 299, 299 - Math.max(150, L + 42) - 37);
  const shells = [], last = Math.floor(s / CUE);
  for (let k = last - 3; k <= last; k++) {
    const at = k * CUE, m = at / 60, size = showSize(m), seed = k * 31;
    // Give the last row five seconds to fall away.
    if (!size || at > 595) continue;
    const big = size > 0.8, row = at >= 0 && (at % (big ? 15 : 30) === 0 || at === 595);
    if (at < 0 ? (at + 600) % 10 : !row && k % 2 && h(seed) > 0.4 + size * 0.6) continue;
    const only = needle?.colors(m), falling = at === 592.5, pair = falling || (at >= 0 && h(seed + 1) < size);
    const count = row ? 5 : at >= 0 && big ? 3 : pair ? 2 : 1;
    const spacing = 33 + h(seed + 2) * 5, side = h(seed + 3) < 0.5 ? -1 : 1;
    for (let i = 0; i < count; i++) {
      const id = seed + i * 5 + 4, small = row && at > 0 && at < 595 && i === 2 + 2 * side;
      const age = s - at - (small ? 0.66 : row ? 0.08 * Math.abs(i - 2) : i * 0.48 + h(id) * 0.5);
      if (age < 0 || age >= 8) continue;
      const kind = row ? 'peony' : falling ? 'willow' : KINDS[Math.floor(h(id + 1) * KINDS.length)];
      const y = row ? 17 + 1.9 * h(seed + 29) : 21 + h(id + 3) * 16;
      const r = row ? (small ? 10 : i === 2 ? 13 : 15 + h(id) * 2) : 17 + h(id) * 10;
      const out = side * [1, -1, 0.3][i], far = room - r * 1.1 - (kind === 'crackle' ? 5 : 1);
      const x = 299 + (row ? (i - 2) * Math.min(spacing, (room - 19) / 2) : clamp(out * (30 + h(id + 2) * 42), -far, far));
      const color = row ? ROWS[m < 1 ? 0 : (at < 90 ? at / 15 - 3 : Math.floor(at / 30)) % ROWS.length][i === 2 ? 1 : 0] : kind === 'willow' ? SHOW[0] : SHOW[Math.floor(h(id + 4) * SHOW.length)];
      const colors = only ? only[(k + i) % only.length] : color;
      const life = kind === 'willow' ? 4.6 : 3.2, a = age - 1;
      const light = smooth(a / 1.1) * smooth((life - a) / (life * 0.8));
      shells.push({ id, x, y, r, a, colors, kind, life, light });
    }
  }
  return shells;
}
// Each one lights the sky behind it. The light swells and dies away, never a flash
function skyLight(g, f, haze, wind) {
  const { glow, box } = pens(g), { x, y, r, a, colors, light, id } = f;
  if (a <= 0) return;
  glow(x, y, Math.min(Math.round(r * 1.8), Math.floor(x - 191)), colors[0], 0.55 * haze * light);
  // Broken banks of smoke rise and spread as the embers go out.
  const smoke = haze * smooth(a / 1.6) * smooth((7 - a) / 5);
  if (smoke < 0.04) return;
  for (let i = 0; i < 4; i++) {
    const n = id * 11 + i * 3, w = 6 + h(n) * 8 + a * 1.6;
    const px = x + (i - 1.5) * 7 + wind * a * (4 + h(n) * 4), py = y + 11 + h(n + 1) * 9 - a * 1.7;
    g.globalAlpha = smoke * (0.055 + 0.1 * light) * smooth((px - w - 191) / 12);
    box(px - w, py, 2 * w, 2 + h(n + 2) * 2, i % 2 ? colors[0] : '#c9c1e7');
    box(px - w * 0.6, py - 2, w, 2, colors[1]);
    box(px - w * 0.25, py - 3, w * 0.45, 1, colors[1]);
  }
  g.globalAlpha = 1;
}
function firework(g, f, haze) {
  const { a, kind, colors, life, id } = f;
  if (a >= life) return;
  let ink;
  const put = (x, y, c, a) => {
    a *= haze * smooth(y / 8);
    if (a < 0.04 || y > 84) return;
    if (c !== ink) g.fillStyle = ink = c;
    g.globalAlpha = a;
    g.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  if (a < 0.5) {
    const start = 299 + 10 * Math.sign(f.x - 299), deck = start === 299 ? 19 : 36;
    for (let i = 0; i < 12; i++) {
      const k = a + 1 - i * 0.04;
      if (k < 0 || k > 1) continue;
      put(start + (f.x - start) * k, deck + (f.y - deck) * k - 24 * k * (1 - k), i ? colors[0] : PEARL, 0.9 * (1 - i / 12));
    }
    if (a <= 0) { g.globalAlpha = 1; return; }
  }
  const willow = kind === 'willow', palm = kind === 'palm', ring = kind === 'ring';
  const rays = palm ? 8 : ring ? 36 : willow ? 21 : 28;
  const fall = willow ? 2.6 : palm ? 2 : 1.2, speed = willow ? 1.35 : 1.9;
  const lit = smooth(a / 0.62) * smooth((life - a) / (life * 0.62));
  for (let i = 0; i < rays + (kind === 'peony' ? 13 : 0); i++) {
    const inner = i >= rays, seed = id * 41 + i;
    const turn = h(id) + (i * (inner ? 2 : 1) + (ring ? 0 : h(seed) * 0.48)) * Math.PI * 2 / rays;
    const r = f.r * (ring ? 1 : inner ? 0.22 + h(seed + 89) * 0.33 : 0.83 + h(seed + 89) * 0.24);
    const dx = r * Math.sin(turn), dy = -r * Math.cos(turn) - (palm ? 7 : 0);
    const tails = ring ? 3 : willow || palm ? 11 : inner ? 3 : 9;
    for (let j = tails - 1; j >= 0; j--) {
      const t = a - j * (willow || palm ? 0.08 + 0.04 * a : a * (ring ? 0.3 : 0.8) / tails);
      if (t <= 0) continue;
      const reach = 1 - Math.exp(-t * speed), x = f.x + dx * reach, y = f.y + dy * reach + fall * t * t;
      const c = inner || (j && (willow || palm)) || j > 5 ? colors[0] : colors[1];
      put(x, y, c, lit * (1 - j / tails));
      if (palm && j < 6) put(x + 1, y, colors[0], lit * (1 - j / 6));
      if (!j && kind === 'crackle') {
        const split = smooth((a - 0.6 - h(seed) * 0.7) / 0.8);
        for (let n = 0; n < 3; n++) put(x + split * (h(seed + n) - 0.5) * 9, y + split * (h(seed - n) - 0.5) * 9, colors[0], lit * split);
      }
    }
  }
  g.globalAlpha = 1;
}
// Gold falling from the deck
function needleSparks(g, t, haze) {
  const { dot, glow } = pens(g);
  glow(299, 35, 17, '#fff2d7', 0.36 * haze);
  for (let i = 0; i < 46; i++) {
    const life = 16 + h(i) * 12, k = ((t + h(i + 90) * 40) % life) / life, side = i % 2 ? 1 : -1;
    g.globalAlpha = haze * (1 - k) * (0.65 + 0.35 * h(i + 50));
    dot(299 + side * (8 + h(i + 200) * 4 + k * (3 + 5 * h(i + 300))), 37 + 26 * k * k + 3 * k, k < 0.3 ? '#fff6da' : '#ffc766');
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
  const base = canvas.getContext('2d');
  let W = 0, L = 0, R = 0, narrow = false, key = '', P = null, trees = [], forms = null, layers = null, treeKey = '';
  let drops = [], paintedDay = 0;
  const homes = new Map();
  const air = createAir(), sea = createSea(), life = createLife(), scene = {}, call = (what, ...a) => { for (const q of what === 'water' || what === 'behind' ? [sea, air, life] : [air, sea, life]) q[what]?.(...a); };
  let ferryX = 0,
    ferryGo = 1,
    ride = 254,
    rolled = 0,
    rest = 0,
    shooting = null,
    unlit = null, // the leaves as they are with the lamps out, drawn the first time one is tapped
    whale = null,
    before = null;
  // How far things have been carried so far. Added up tick by tick, so a change of wind changes how fast they
  // go and never where they are. A still picture works it out from t alone
  const flow = {};
  function carry(s, t, dt) {
    const eff = clamp(s.wind + (s.gust ?? 0) * 0.34), fresh = before === null || s.still || (!dt && t !== before);
    const rate = { eff, way: s.dir, gale: eff * s.dir, push: s.wind * s.dir, rain: s.rain, slow: 1 / (30 - s.wind * 14), quick: 1 / (13 - s.wind * 4) };
    for (const k in rate) flow[k] = fresh ? rate[k] * t : flow[k] + rate[k] * dt;
    before = t;
  }
  function size(width) {
    W = width;
    L = 260 - W / 2;
    R = L + W;
    narrow = W < 330;
    key = '';
    treeKey = '';
    forms = null;
    canvas.width = W;
    canvas.height = 128;
    layers = {
      sky: make(W),
      land: make(W),
      base: make(W, 32),
      mirror: make(W),
      path: make(W),
      grove: make(W),
      ferry: make(48, 20),
    };
    ferryX = narrow ? Math.max(168, L + 58) : 168;
    ride = 254;
    rest = 0;
  }
  function relight(s, dt) {
    const q = (v, n = 32) => Math.round(v * n) / n;
    const next = [q(s.p, 48), q(s.cover), q(s.snow, 8), snowed(s), q(s.fog, 16), q(s.rain, 8), q(s.moon, 256), q(s.moonUp, 16)].join();
    const day = Math.round(s.day);
    const same = next === key && day === paintedDay;
    if (same && !homes.size) return;
    paintedDay = day;
    if (next !== key) {
      key = next;
      P = palette(s);
      // Rain cloud hides the sun outright: no sliver of it below the deck
      P.disc = smooth((0.74 - s.cover - s.rain - s.fog * 0.3) / 0.3);
      paintSky(layers.sky, L, s, P);
      paintWater(layers.base, P);
      paintFerry(layers.ferry, s, P);
      const white = snowed(s), tk = white ? key : 'bare' + W;
      if (tk !== treeKey) {
        treeKey = tk;
        forms ||= treeList(L, R, narrow).map(formTree);
        trees = forms.map((t) => ({ ...t, c: white ? snowOn(t, P, white) : t.bare }));
      }
    }
    const changed = lights(homes, dt, P);
    if (same && !changed) return;
    paintLand(layers.land, L, s, P, homes);
    if (changed) layers.windows = (layers.windows ?? 0) + 1;
    const m = layers.mirror.getContext('2d');
    m.clearRect(0, 0, W, 128);
    paintSky(layers.mirror, L, s, P, true);
    m.setTransform(1, 0, 0, 1, 0, 0);
    // Only a low sun shows in the water, in gold
    const sun = sunAt(s.p), low = P.w.sunrise + P.w.sunset;
    if (sun && low > 0.02) {
      m.setTransform(1, 0, 0, 1, -L, 0);
      m.globalAlpha = P.disc * low;
      pens(m).disc(Math.round(sun.x), Math.round(sun.y), Math.round(sun.r), mix(P.sun, '#ff9238', 0.62));
      m.globalAlpha = 1;
      m.setTransform(1, 0, 0, 1, 0, 0);
    }
    m.drawImage(layers.land, 0, 0);
    if (same) return;
    const lamps = narrow ? [L + 31, R - 33] : [138, 382];
    paintPath(layers.path, L, s, P, lamps);
    drops = paintGrove(layers.grove, layers.path, L, s, P, lamps);
    unlit = null;
  }
  // dt is how many ticks (15 a second) went by; 0 holds everything still
  return {
    size,
    busy: () => life.busy?.() || air.busy?.() || sea.busy?.(),
    // x and y in the picture's own pixels, from its top left. true if something there answered
    // and `only` keeps it to one layer, when they're apart
    tap(x, y, only) {
      x += L;
      const tower = (!only || only === 'land') && towerAt(Math.floor(x), Math.floor(y));
      const lamp = !only && y >= 71 && Math.abs(x - scene.lamps?.[1]) < (y < 73 ? 2 : 5);
      if (tower && !lamp) {
        if (!P || P.night <= .5) return false;
        knock(homes, tower, y);
        return true;
      }
      return [life, sea, air].some((q) => q.tap?.(x, y, scene, only));
    },
    orca: () => {
      // Wherever there's open water, away from the ferry and the rider
      const clear = (x) => Math.min(Math.abs(x + 14 - ferryX), Math.abs(x - 6 - ride), 60);
      whale = { t: 0, x: [230, 200, 260, 170, 290].reduce((a, b) => (clear(b) > clear(a) ? b : a)) };
    },
    star: () => {
      shooting = { t: 0, x: L + W * (0.12 + 0.3 * Math.random()), y: 18 + 8 * Math.random() };
    },
    // Optional `split` ({ sky, clouds, land, water, trees, path }) paints each layer onto its own canvas
    draw(s, t, dt, split) {
      relight(s, dt);
      Object.assign(scene, { L, R, W, narrow, s, P, t, dt, flow, homes, lamps: narrow ? [L + 31, R - 33] : [138, 382], FLOOR, ferry: { x: ferryX, go: ferryGo }, ride: rest > 0 ? null : Math.round(ride), sun: sunAt(s.p), moon: moonAt(s.p, s.moonUp), litter: drops.find((q) => q.loss > .1)?.color ?? null, layers });
      scene.trees = trees;
      carry(s, t, dt);
      call('step', dt, scene);
      let g = base, { box, dot, line, glow } = pens(g);
      const wind = s.wind, w = P;
      const to = (name, world = true) => {
        if (!split) return;
        g = split[name].getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, W, 128);
        if (world) g.setTransform(1, 0, 0, 1, -L, 0);
        ({ box, dot, line, glow } = pens(g));
      };
      const fadeTop = (ctx) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const F = 34;
        if (!s.dark) {
          ctx.globalCompositeOperation = 'source-atop';
          const tint = ['#f6cdec', '#a5dafc', '#cf9fee', '#7faef8'].reduce((c, m, i) => {
              const v = w.w[MOODS[i]];
              return rgb(m).map((n, j) => c[j] + n * v);
            }, [0, 0, 0]),
            hue = '#' + tint.map((n) => Math.round(n).toString(16).padStart(2, '0')).join(''),
            tone = mix(hue, w.sky[4], 0.45 * s.cover);
          for (let y = 0; y < F; y++) {
            ctx.fillStyle = alpha(tone, (1 - smooth((y - 4) / (F - 2))) * 0.96);
            ctx.fillRect(0, y, W, 1);
          }
        }
        ctx.globalCompositeOperation = 'destination-in';
        const fade = ctx.createLinearGradient(0, 0, 0, F);
        for (let i = 0; i <= 8; i++) fade.addColorStop(i / 8, `rgba(0,0,0,${smooth(i / 8).toFixed(3)})`);
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, W, 128);
        ctx.globalCompositeOperation = 'source-over';
      };
      ferryX += dt * 0.11 * ferryGo;
      if (ferryX > R + 34) ferryGo = -1;
      if (ferryX < L - 34) ferryGo = 1;
      const { friends: crew, race } = s.outing, foot = s.outing.sport === 'run', gap = foot ? 15 : 35, pace = foot ? 0.36 : 0.5;
      rolled += dt * pace;
      if (rest > 0) {
        rest -= dt;
        if (rest <= 0) ride = L - 20;
      } else {
        ride += dt * pace;
        if (ride > R + 24 + crew * gap) rest = 60;
      }
      scene.ride = rest > 0 ? null : Math.round(ride);
      scene.ferry.x = ferryX; scene.ferry.go = ferryGo;

      to('sky', false);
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
      const haze = clamp(1 - 0.45 * s.rain - 0.6 * s.fog);
      // needle.js has the lights and the drones. Neither shows against a brighter sky
      const needle = s.show !== null && w.night > 0.6 ? s.needle : null, year = needle && new Date(s.midnight).getUTCFullYear();
      // Lights this strong carry further through fog and rain than a firework's embers do
      const beam = 0.45 + 0.55 * haze, seconds = (s.show ?? 0) * 60;
      // Hold a full bloom, not the empty sky between cues.
      const still = seconds < 0 ? -600 : seconds >= 525 ? 525 : Math.floor(seconds / 30) * 30;
      const cue = s.still ? still + 2.1 : seconds;
      const shells = s.party && w.night > 0.6 ? shellsAt(cue, needle, L, R) : [];
      const veil = haze * smooth(((cue < 0 ? -420 : 600) - cue) / 4);
      needle?.behind(g, s.show, beam);
      if (split) fadeTop(g);
      to('clouds', true);
      call('sky', g, scene);
      for (const f of shells) skyLight(g, f, veil, wind * s.dir);
      // Only the sky melts into the page. On a white page it goes by way of its own blue, not grey
      fadeTop(g);
      to('land', false);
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
      const gold = s.party && w.night > 0.6 ? veil * smooth(cue / 2) * (smooth((86 - cue) / 28) + smooth((cue - 525) / 9)) : 0;
      const lit = shells.reduce((sum, f) => sum + f.light, 0);
      if (lit > 0.01) {
        const amber = veil * (1 - Math.exp(-lit * 0.42));
        glow(343, 72, 60, '#ff9546', amber * 0.26);
        g.globalAlpha = amber * 0.36;
        for (const [x, y, width] of TOWERS) {
          box(x, y, 1, 81 - y, '#ffa65e');
          box(x + 1, y - 2, width - 4, 1, LAMP);
        }
        g.globalAlpha = 1;
      }
      if (gold) needleSparks(g, cue * 15, gold);
      for (const f of shells) firework(g, f, veil);
      needle?.front(g, { show: s.show, year, size: s.party, L, haze: beam, still: s.still });

      call('behind', g, scene);
      needle?.lights(g, { show: s.show, year, L, haze: beam, still: s.still });
      // ── Water (drawn by sea.js, with New Year's reflections on top) ──
      to('water', true);
      call('water', g, scene);
      if (shells.length || gold || needle) {
        const shimmer = (x, wide, len, c, power, id, broken = false) => {
          if (power <= 0.03) return;
          g.fillStyle = c;
          for (let i = 0; i < len; i++) {
            const ripple = h(id * 41 + i);
            if (broken && ripple < 0.28) continue;
            const beat = Math.floor(t / 7 + ripple * 9), a = id * 97 + i * 13 + beat * 131, j = wide * (0.35 + i / len) * (1 + wind * 0.5);
            g.globalAlpha = clamp(power * (0.95 - h(a) * 0.4) * (1 - (0.5 * i) / len));
            g.fillRect(Math.round(x - j * h(a + 1)), 88 + i, 1 + Math.round(j * h(a + 2)), 1);
            if (h(a + 3) > 0.34) g.fillRect(Math.round(x + j * h(a + 4)), 88 + i, 1 + Math.round(h(a + 5) * j * 0.5), 1);
          }
          g.globalAlpha = 1;
        };
        for (const f of shells) shimmer(f.x, f.r, 26, f.colors[0], 0.85 * veil * f.light, f.id, true);
        needle?.onWater(s.show, year, L, beam, s.still).forEach((q, i) => shimmer(...q, 60 + i));
        if (gold) shimmer(299, 5, 17, LAMP, 0.36 * gold, 39);
      }

      // ── Ferry (swell, wake, and hull reflection drawn in sea.js) ──
      const fx = Math.round(ferryX), bob = Math.round(0.5 + (0.45 + 0.55 * clamp(wind + (s.gust ?? 0) * 0.32)) * Math.sin(t / 28 + fx * 0.03));
      g.drawImage(layers.ferry, fx - 24, 84 + bob - 1);
      if (w.lamps > 0.2) {
        dot(fx + 17 * ferryGo, 96 + bob, LAMP);
        dot(fx - 17 * ferryGo, 96 + bob, '#ff715a');
        glow(fx + 17 * ferryGo, 96 + bob, 5, LAMP, 0.48 * w.lamps);
      }
      if (whale) {
        whale.t += dt;
        if (whale.t > ORCA_TICKS) whale = null;
        else orca(g, whale, t, w, wind);
      }

      // ── Trees: the tops lean a pixel or two in the wind ──
      to('trees', true);
      for (const { c, x, y, seed, tall } of trees) {
        const gust = Math.sin(flow.slow + x * 0.045) * 0.6 + Math.sin(flow.quick + seed * 9) * 0.4,
          lean = (gust * (0.75 + wind * 2.4) + wind * 1.1) * (0.5 + tall / 130) + life.sway(x);
        const a = Math.round(c.height * 0.3), b = Math.round(c.height * 0.58), n = c.width;
        g.drawImage(c, 0, b, n, c.height - b, x, y + b, n, c.height - b);
        g.drawImage(c, 0, a, n, b - a, x + Math.round(lean * 0.45), y + a, n, b - a);
        g.drawImage(c, 0, 0, n, a, x + Math.round(lean), y, n, a);
      }
      life.grove(g, scene);
      scene.lamps.forEach((x, i) => {
        const out = 1 - scene.lampLight[i] / P.lamps;
        if (P.lamps < 0.1 || out < 0.02) return;
        if (!unlit) paintGrove((unlit = make(W)), make(W), L, s, { ...P, lamps: 0 }, scene.lamps);
        g.globalAlpha = out;
        g.drawImage(unlit, x - L - 26, 0, 52, 128, x - 26, 0, 52, 128);
        g.globalAlpha = 1;
      });
      to('path', true);
      g.drawImage(layers.path, L, 0);
      drift(g, drops, t, wind);
      call('ground', g, scene);
      if (rest <= 0) {
        for (let i = crew; i >= 0; i--) {
          const at = Math.round(ride - i * gap + (i ? 2.4 * Math.sin(t / 47 + i * 2.1) : 0)), kit = i ? FRIENDS[i - 1] : ME;
          if (at < L - 24 || at > R + 24) continue;
          life.rider(g, at, i, (to) => {
            if (foot) runner(to, at, scene.stride(t, i), s, w, kit, race);
            else rider(to, at, rolled + i * 11, s, w, 0.55 + 0.45 * Math.sin(t / 7 + i), kit, Boolean(crew));
          }, scene);
        }
      }

      call('front', g, scene);
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
