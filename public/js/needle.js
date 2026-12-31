// ─── New Year's at the Needle: the lights, the drones and the fireworks off the tower ───
//
// It runs in the same order as the real night. Four ten-minute light shows from 22:00, drones from 23:53
// that count down to midnight, then fireworks from every level of the Space Needle until 00:10.
//
// Everything here comes from the clock alone, so two people watching see the same thing at the same
// moment, and a page opened halfway through joins in at the right place. sky.js loads it for that one night.

import { clamp, h, mix, pens, smooth } from './pixels.js';

const X = 299; // where the Needle stands

// ── The lights: slow beams off the deck. They swing and change colour, and never flash ──
const BEAMS = 9, REACH = 190;
const TONES = [['#4f9bff', '#8fd8ff'], ['#ffd98a', '#fff3cf'], ['#a583ff', '#ff9fd0'], ['#4fe3c1', '#8fd8ff'], ['#4f9bff', '#69e070']];
const SHOWS = [-120, -90, -60, -30];

// How bright they are, 0 to 1, by minutes from midnight
export function lightsUp(m) {
  for (const from of SHOWS) if (m >= from && m < from + 10) return smooth((m - from) / 0.25) * smooth((from + 10 - m) / 0.25);
  return m >= 0 && m < 10 ? 0.75 * smooth(m / 0.15) * smooth((10 - m) / 0.4) : 0;
}

// Three ways to stand, and a slow walk from one to the next
const STANDS = [
  (i, s) => i * (0.27 + 0.07 * Math.sin(s / 7)),
  (i, s) => Math.sin(s / 8) + i * 0.09,
  (i, s) => (i % 2 ? 1 : -1) * (0.45 + Math.abs(i) * 0.17) * Math.cos(s / 9) + i * 0.08,
];
function between(list, s, each) {
  const at = s / each + 1000 * list.length, i = Math.floor(at), k = smooth((at - i - 0.7) / 0.3);
  return [list[i % list.length], list[(i + 1) % list.length], k];
}
function tones(s) {
  if (blueAndGreen(s / 60)) return TONES[4];
  const [a, b, k] = between(TONES, s, 75);
  return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
}
function beams(g, s, power) {
  const { box, glow } = pens(g), [a, b, k] = between(STANDS, s, 24), colors = tones(s);
  glow(X, 37, 30, colors[0], 0.45 * power);
  for (let n = 0; n < BEAMS; n++) {
    const i = n - (BEAMS - 1) / 2, turn = clamp(a(i, s) * (1 - k) + b(i, s) * k, -1.42, 1.42);
    const dx = Math.sin(turn), dy = -Math.cos(turn), flat = Math.abs(dx) > -dy, stride = 1 / Math.max(Math.abs(dx), -dy);
    for (let r = 3; r < REACH; r += stride) {
      const far = r / REACH, wide = 1 + Math.round(far * 9), x = X + i * 0.9 + dx * r, y = 36 + dy * r;
      if (y < 0) break;
      g.globalAlpha = power * 0.72 * (1 - far) ** 1.6;
      if (flat) box(x, y - wide / 2, 1, wide, colors[n % 2]);
      else box(x - wide / 2, y, wide, 1, colors[n % 2]);
    }
  }
  g.globalAlpha = 1;
}

// ── The drones: one light each. They take off, draw a few things, count down and write the year ──
const COLORS = { W: '#ffffff', B: '#8dbdff', D: '#4b82ff', G: '#69e070', O: '#ff9a4d', R: '#ff6272', P: '#ffa6c4', Y: '#ffd76a', N: '#b98a5e' };
const DRONES = 330;
const ART = {
  globe: `
......DDDDDDDDD
.....DDGGGDDDDDD
...DDGGGGGGDDDDDDD
...DGGGGGGDDDDGGDD
..DGGGGGGDDDDDGGGGD
.DDDGGGGGDDDDGGGGGGD
.DDDDGGGGGDDDGGGGGGD
.DDDDGGGGGDDDDGGGGGG
.DDDDDGGGDDDDDDGGGGG
DDDDDDDDDDDDDDDDGGGGD
.DDDDDDDDDDDDDDDGGGG
.DDDDDDDGGGGDDDDGGGD
.DDDDDDDGGGGDDDDDDGD
.DDDDDDDDGGGGDDDDDDD
..DDDDDDDGGGGDDDDDD
...DDDDDDGGGDDDDDD
...DDDDDDGGGDDDDDD
.....DDDDDGDDDDD
......DDDDDDDDD`,
  plane: `
OOOO........BBBB
OOOOO........BBBB
OOOOOO.......BBBBB
OOOOOO........BBBBB
.OOOOOO........BBBBB
.OOOOOOYWWWWWWWWWWWWWWWWWWWWWWW
.OOYPPWWWWWWWWWWWWWWWWWWWWWWWWWWW
.WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
...WWWWWWWWWWWBBBBBBWWWWWWWWWWWWWW
.....WWWWWWWWBBBBBBWWWWWWWWWWWWW
............BBBBBB
...........BBBBBB
...........BBBBB
..........BBBBB
.........BBBBB
........BBBBB`,
  ferry: `
..............GGGGG
..............GGGGG
..............GGGGG
.........WWWWWWWWWWWWWWW
.........WWWWWWWWWWWWWWW
...WWWWWWWWWWWWWWWWWWWWWWWWWWWW
...WWYYWYYWYYWYYWYYWYYWYYWYYWWW
...WWYYWYYWYYWYYWYYWYYWYYWYYWWW
...WWWWWWWWWWWWWWWWWWWWWWWWWWWW
GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG
GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG
WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
.WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
..WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW`,
  salmon: `
................OO
...............OOOO
..............OOOOOORRRR
............RRRRRRRRRRRRRRR
RR........RRRRRRRRRRRRRRRRRRR
RRR.....RRRRRRRRRRRRRRRRRRRWWR
.RRRR..RRRRRRRRRRRRRRRRRRRRWWRR
..RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR
..RRRRPRRRRRRRRRRRRRRRRRRRRRRRR
.RRRR..PPPPPRRRRRRRRRRRRRRRPPPP
RRR.....RPPPPPPPPPPPPPPPPPPPP
RR.........PPPPPPPPPPPPPPPP
..............PPPPPPPPPP`,
  orca: `
..................B
..................BB
..................BBB
..................BBBB
.................BBBBBB
B...BB.......BBBBBBBBBBBBBBBB
BB.BB.....BBBBBBBBBBBBBBBWWWBBB
.BBB....BBBBBBBBBBBBBBBBBWWWWBBB
.BBB..BBBBBBBBBBBBBBBBBBBBBBBBBBBB
..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB
...BBBBBBBBBBWWWBBBBBBBBWWWWWWWWWW
.....BBBBWWWWWWWWWBBBBWWWWWWWWWW
.........WWWWWWWWWBBBBBWWWWW
...................BBBB
....................BBBB
......................BB`,
  bike: `
...................WWWWW
.........WWWW.......O
...........O........O
...........OOOOOOOOOOO
...W.W.W..O.O.......OO.W.W
..W.....WO..O.....OOW.O...W
.W......OW..O....O.W..O....W
W......O..W.O...O.W...O.....W
......O......OOO.......O
W....OOOOOOOOO....W....O....W

W.........W.......W.........W
.W.......W.........W.......W
..W.....W...........W.....W
...W.W.W.............W.W.W`,
  tree: `
........G
........G
.......GGG
......GGGGG
......GGGGG
.....GGGGGGG
....GGGGGGGGG
......GGGGG
.....GGGGGGG
....GGGGGGGGG
....GGGGGGGGG
...GGGGGGGGGGG
..GGGGGGGGGGGGG
....GGGGGGGGG
...GGGGGGGGGGG
..GGGGGGGGGGGGG
.GGGGGGGGGGGGGGG
GGGGGGGGGGGGGGGGG
.......NNN
.......NNN
.......NNN`,
  needle: `
............W
............W
............W
...........WWW
.........WWWWWWW
.....YYYYYYYYYYYYYYY
...YYYYYYYYYYYYYYYYYYY
......BBBBBBBBBBBBB
..........WWWWW
..........W.W.W
..........W.W.W
..........W.W.W
..........W.W.W
..........W.W.W
.........W..W..W
.........W..W..W
........W...W...W
........W...W...W
.......W....W....W
......WWWWWWWWWWWWW`,
  heart: `
..RRRRRRR...RRRRRRR
.RRRRRRRRR.RRRRRRRRR
RRRRRRRRRR.RRRRRRRRRR
RRRPPPRRRRRRRRRRRRRRR
RRRPPPRRRRRRRRRRRRRRR
RRRRRRRRRRRRRRRRRRRRR
RRRRRRRRRRRRRRRRRRRRR
RRRRRRRRRRRRRRRRRRRRR
.RRRRRRRRRRRRRRRRRRR
..RRRRRRRRRRRRRRRRR
...RRRRRRRRRRRRRRR
....RRRRRRRRRRRRR
.....RRRRRRRRRRR
......RRRRRRRRR
.......RRRRRRR
........RRRRR
.........RRR
..........R`,
};
// Five rows of three, as in the bits of 0 to 7
const DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'];

// A shape as points around its middle, column by column, so neighbours stay neighbours on the way to the next one
function points(rows) {
  const wide = Math.max(...rows.map((r) => r.length)), all = [];
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (COLORS[c]) all.push([2 * x - wide + 1, 2 * y - rows.length + 1, COLORS[c]]); }));
  return all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
// Numbers. A year's four digits are a little smaller than the countdown's
function numbers(text, colors) {
  const year = text.length > 2, each = year ? 3 : 4, rows = Array.from({ length: 5 * each }, () => '');
  [...text].forEach((d, n) => {
    for (let y = 0; y < 5 * each; y++) {
      const bits = Number(DIGITS[d][Math.floor(y / each)]);
      rows[y] += (n ? '..' : '') + [4, 2, 1].map((b) => (bits & b ? colors[n % colors.length] : '.').repeat(year ? 2 : 4)).join('');
    }
  });
  return rows;
}
const cache = new Map();
const made = (key, make) => { if (!cache.has(key)) cache.set(key, points(make())); return cache.get(key); };
const DRAWN = ['globe', 'plane', 'ferry', 'salmon', 'orca', 'bike', 'tree', 'needle', 'twelve', 'heart'];
const OPEN = -420, EACH = 36, OLD = OPEN + EACH * DRAWN.length, COUNT = -10, HOME = 95, DOWN = 103;

// What they draw at a second, and since when. '' is on the ground
export function drawing(s, year) {
  if (s < OPEN || s >= DOWN) return null;
  if (s < OLD) { const i = Math.floor((s - OPEN) / EACH); return { name: DRAWN[i], since: OPEN + i * EACH, over: 5 }; }
  if (s < COUNT) return { name: String(year - 1), since: OLD, over: 5 };
  if (s < 0) { const left = Math.ceil(-s); return { name: String(left), since: -left, over: 0.5 }; }
  return s < HOME ? { name: String(year), since: 0, over: 1.4 } : { name: '', since: HOME, over: 7 };
}
function shape(name) {
  if (name === '') return null;
  if (name === 'twelve') return made(name, () => numbers('12', ['B', 'G']));
  if (ART[name]) return made(name, () => ART[name].trim().split('\n'));
  return made(name, () => numbers(name, name.length > 2 ? ['W', 'Y'] : ['Y']));
}
const spot = (pts, i) => (pts ? pts[Math.floor((i * pts.length) / DRONES)] : [(i % 47) * 1.5 - 35, 46, '#ffffff']);
export const middle = (L) => Math.max(150, L + 42);
function drones(g, s, year, L, haze, still) {
  const now = drawing(s, year);
  if (!now) return;
  const { dot, glow } = pens(g), to = shape(now.name), from = shape(drawing(now.since - 0.01, year)?.name ?? '');
  const cx = middle(L), cy = 36 + Math.sin(s / 5) * 0.8, slow = now.over > 2;
  if (to) glow(cx, cy, 44, spot(to, DRONES / 2)[2], 0.1 * haze);
  for (let i = 0; i < DRONES; i++) {
    const late = slow ? h(i + 40) * 0.35 : 0, k = still ? 1 : smooth(((s - now.since) / now.over - late) / (1 - late));
    const a = spot(from, i), b = spot(to, i), bow = slow ? Math.sin(k * Math.PI) * (h(i + 700) - 0.5) * 12 : 0;
    const up = from ? (to ? 1 : 1 - k) : k; // off on the ground
    if (up < 0.05) continue;
    g.globalAlpha = haze * up * (k < 1 ? 0.8 : 0.9 + 0.1 * Math.sin(s * 1.3 + i));
    dot(cx + a[0] + (b[0] - a[0]) * k, cy + a[1] + (b[1] - a[1]) * k + bow, k < 0.5 ? a[2] : b[2]);
  }
  g.globalAlpha = 1;
}

// ── Off the tower: comets fanning out from the top, the deck and the legs ──
const LEVELS = [[19, 1.2, 0], [37, 1.75, 0], [37, 1.75, 0], [56, 1.35, 3], [70, 1.1, 5]]; // how high, how wide it opens, how far from the middle
const EVERY = 1.6, BURN = 3.6;
const GOLD = ['#ffd98a', '#fff3cf'];
// Seattle's own colours for a while, for the champions
const blueAndGreen = (m) => m >= 3.5 && m < 5;
const finale = (m) => m >= 8.75 && m < 10;
// The colours a firework may have just now, or null for any
export const colors = (m) => (blueAndGreen(m) ? [['#5b95ff', '#d5e5ff'], ['#69e070', '#eaffe9']] : finale(m) ? [GOLD] : null);
const FANS = [GOLD, ['#7ff0bd', '#f4fff6'], ['#ff9fb4', '#ffe3e2'], ['#8fd8ff', '#eefaff'], ['#c9a6ff', '#f3eaff']];

function fans(g, s, size, haze) {
  const { dot } = pens(g), last = Math.floor(s / EVERY);
  for (let k = Math.max(0, last - Math.ceil(BURN / EVERY)); k <= last; k++) {
    const m = (k * EVERY) / 60, big = finale(m) || m < 1.5;
    if (h(k * 7 + 5) > (big ? 1 : size)) continue;
    // At midnight and at the end every level goes at once
    const levels = big && k % 3 === 0 ? [0, 1, 3, 4] : [Math.floor(h(k * 7 + 6) * LEVELS.length)];
    const choice = colors(m) ?? FANS, [c, tip] = choice[Math.floor(h(k * 7 + 8) * choice.length)];
    for (const at of levels) {
      const [y0, open, off] = LEVELS[at], rays = 11, age = s - k * EVERY;
      for (let i = 0; i < rays; i++) {
        const turn = ((i / (rays - 1)) * 2 - 1) * open, far = (at > 2 ? 19 : 25) + 7 * h(k * 13 + i), side = Math.sign(turn) * off;
        for (let j = 9; j >= 0; j--) {
          const a = age - j * 0.045 * (1 + age);
          if (a <= 0) continue;
          const r = far * (1 - Math.exp(-a / 0.6)), x = X + side + Math.sin(turn) * r, y = y0 - Math.cos(turn) * r + 2.6 * a * a;
          const lit = haze * smooth(y / 15) * (1 - j / 10) * smooth(a / 0.25) * smooth((BURN - age) / 2);
          if (lit < 0.04 || y > 84) continue;
          g.globalAlpha = clamp(lit);
          dot(x, y, j < 2 ? tip : c);
        }
      }
    }
  }
  g.globalAlpha = 1;
}

// ── What waterfront.js draws. show is minutes from midnight ──
// Behind the city
export function behind(g, show, haze) {
  const power = lightsUp(show) * haze;
  if (power > 0.01) beams(g, show * 60, power);
}
// The tower takes the colour of its own lights
function washed(g, s, power) {
  const { glow } = pens(g), [a, b] = tones(s);
  glow(X, 38, 13, a, 0.5 * power);
  glow(X, 58, 15, b, 0.3 * power);
}
// In front of it. size is how big the fireworks are just now
export function front(g, { show, year, size, L, haze, still }) {
  const power = lightsUp(show) * haze;
  if (power > 0.01) washed(g, show * 60, power);
  drones(g, show * 60, year, L, haze, still);
  if (show >= 0 && size) fans(g, show * 60 + (still ? 4 : 0), size, haze);
}
// What the water gives back: [x, how wide, how long, colour, how strong]
export function onWater(show, year, L, haze) {
  const all = [], power = lightsUp(show) * haze, now = drawing(show * 60, year);
  if (power > 0.05) all.push([X, 12, 24, tones(show * 60)[0], 0.5 * power]);
  if (now?.name) all.push([middle(L), 20, 14, spot(shape(now.name), DRONES / 2)[2], 0.22 * haze]);
  return all;
}
