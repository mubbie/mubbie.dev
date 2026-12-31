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
// Height, distance from the shaft, first angle, spread and reach on either side
const LEVELS = [[19, 0, 1.2, 0.7, 22], [36, 11, 0.65, 1.14, 31], [54, 2, 0.74, 0.86, 23], [73, 3, 0.48, 0.88, 18]];
const GOLD = ['#ffbe51', '#fff6c9'], ROSE = ['#ff398b', '#ffb1cc'];
const SEA = [['#529fff', '#dbf5ff'], ['#55ed99', '#eaffe9']];
// Seattle's own colours for a while, for the champions
const blueAndGreen = (m) => m >= 3.5 && m < 5;
const finale = (m) => m >= 8.75 && m < 10;
// The colours a firework may have just now, or null for any
export const colors = (m) => (blueAndGreen(m) ? SEA : finale(m) ? [GOLD] : null);
const FANS = [GOLD, ROSE, ['#80eeff', '#ffffff'], ['#c694ff', '#ffeaff']];

function fans(g, s, size, haze) {
  const last = Math.floor(s / 1.5);
  for (let k = Math.max(0, last - 2); k <= last; k++) {
    const m = k / 40, big = finale(m) || m < 1.5, cascade = big && (k % 5 === 0 || k * 1.5 === 594);
    if (!big && h(k * 7 + 5) > size) continue;
    const choice = colors(m) ?? FANS, [c, tip] = m < 0.6 ? (k % 2 ? ROSE : ['#ffcdda', '#ffffff']) : choice[k % choice.length];
    for (const level of cascade ? [0, 1, 2, 3] : [Math.floor(h(k * 7 + 6) * LEVELS.length)]) {
      const [y0, off, angle, spread, reach] = LEVELS[level];
      // The volley climbs the legs before the saucer opens out.
      const age = s - k * 1.5 - (cascade ? (3 - level) * 0.36 : 0);
      const lit = haze * smooth(age / 0.6) * smooth((3 - age) / 1.8) * smooth((600 - s) / 4);
      if (lit < 0.03) continue;
      for (let i = 0; i < 5; i++) {
        const turn = angle + spread * i / 4, far = reach * (0.85 + 0.3 * h(k * 13 + i));
        const dx = Math.sin(turn) * far, dy = Math.cos(turn) * far;
        g.fillStyle = c;
        for (let j = 4; j >= 0; j--) {
          const a = age - j * (0.05 + 0.11 * age);
          if (a <= 0) continue;
          const r = 1 - Math.exp(-a * 1.4), x = off + dx * r, y = y0 - dy * r + 2.8 * a * a;
          if (y > 84) continue;
          g.globalAlpha = lit * (1 - j / 5) * smooth(y / 15);
          if (!j) g.fillStyle = tip;
          g.fillRect(X - Math.round(x), Math.round(y), 1, 1);
          g.fillRect(X + Math.round(x), Math.round(y), 1, 1);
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
// Bring the steel up through the countdown, before the first shell leaves the deck.
function steel(s) {
  const [a, b] = tones(s);
  if (s >= -12 && s < 48) {
    const pink = smooth((48 - s) / 14);
    return [mix(a, '#ff168e', pink), mix(b, '#ff8ecb', pink)];
  }
  if (s > 513) {
    const gold = smooth((s - 513) / 12);
    return [mix(a, GOLD[0], gold), mix(b, GOLD[1], gold)];
  }
  // Ease into and out of Seattle's colours without a cut.
  if ((s >= 202 && s < 210) || (s >= 300 && s < 308)) {
    const [blue, green] = tones(210), k = smooth(s < 210 ? (s - 202) / 8 : (308 - s) / 8);
    return [mix(a, blue, k), mix(b, green, k)];
  }
  return [a, b];
}
const strength = (m) => m < -0.2 ? lightsUp(m) : smooth((m + 0.2) / 0.2) * smooth((10 - m) * 15);

function washed(g, s, power) {
  const { box, dot, glow } = pens(g), [a, b] = steel(s);
  const shade = mix(a, '#260e46', 0.57), rim = mix(b, '#ffffff', 0.48);
  glow(X, 37, 21, a, 0.54 * power);
  glow(X, 66, 23, a, 0.3 * power);
  glow(X, 30, 11, rim, 0.76 * power);
  g.globalAlpha = power;
  // Three faces to each leg. Leave the sky between the struts.
  const leg = (y) => Math.round(y < 62 ? (62 - y) * 5 / 21 : (y - 62) * 7 / 25);
  for (let y = 41; y <= 87;) {
    const x = leg(y);
    let end = y + 1;
    while (end <= 87 && leg(end) === x) end++;
    for (const side of [-1, 1]) {
      box(X + x * side - 1, y, 1, end - y, side < 0 ? b : shade);
      box(X + x * side, y, 1, end - y, a);
      box(X + x * side + 1, y, 1, end - y, side > 0 ? b : shade);
    }
    y = end;
  }
  box(X, 42, 1, 45, a);
  box(X + 1, 42, 1, 42, shade);
  box(X - 2, 58, 6, 3, a);
  box(X - 3, 60, 8, 1, b);
  box(X, 19, 1, 10, rim);
  box(X - 1, 28, 3, 4, '#ffffff');
  box(X - 3, 31, 7, 2, '#ffffff');
  box(X - 6, 33, 13, 9, a);
  box(X - 9, 34, 19, 5, a);
  box(X - 8, 35, 17, 1, b);
  box(X - 12, 36, 25, 1, rim);
  box(X - 6, 38, 13, 2, shade);
  for (let i = -5; i <= 5; i += 2) dot(X + i, 38, rim);
  box(X - 4, 41, 9, 1, b);
  g.globalAlpha = 1;
}
// In front of it. size is how big the fireworks are just now
export function front(g, { show, year, size, L, haze, still }) {
  const power = strength(show) * haze;
  if (power > 0.01) washed(g, show * 60, power);
  drones(g, show * 60, year, L, haze, still);
  if (show >= 0 && size) fans(g, still ? Math.floor(show / 0.25) * 15 + 1.5 : show * 60, size, haze);
}
// What the water gives back: [x, how wide, how long, colour, how strong]
export function onWater(show, year, L, haze) {
  const all = [], power = strength(show) * haze, now = drawing(show * 60, year);
  if (power > 0.01) {
    const [a, b] = steel(show * 60);
    all.push([X, 10, 27, a, 0.91 * power], [X, 3, 22, b, 0.7 * power]);
  }
  if (now?.name) all.push([middle(L), 20, 14, spot(shape(now.name), DRONES / 2)[2], 0.22 * haze]);
  return all;
}
