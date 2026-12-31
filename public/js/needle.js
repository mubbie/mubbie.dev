// ─── New Year's at the Needle: the lights, the drones and the fireworks off the tower ───
//
// It runs in the same order as the real night. Four ten-minute light shows from 22:00, drones from 23:53
// that count down to midnight, then fireworks from every level of the Space Needle until 00:10.
//
// Everything here comes from the clock alone, so two people watching see the same thing at the same
// moment, and a page opened halfway through joins in at the right place. sky.js loads it for that one night.

import { clamp, h, mix, pens, smooth } from './pixels.js';

const X = 299; // where the Needle stands

// ── The lights: slim beams off the deck and lower legs. Four distinct shows, slow swells only ──
const BEAMS = 10, REACH = 190, LOWER = 6, REACH_LO = 88;
const SHOWS = [-120, -90, -60, -30];

// How bright they are, 0 to 1, by minutes from midnight
export function lightsUp(m) {
  for (const from of SHOWS) if (m >= from && m < from + 10) return smooth((m - from) / 0.25) * smooth((from + 10 - m) / 0.25);
  // At midnight they come up with the last six seconds, to be there for the first row
  return m >= -0.1 && m < 10 ? 0.75 * smooth((m + 0.1) / 0.15) * smooth((10 - m) / 0.4) : 0;
}

// Each show has three acts (beginning, middle, end) with its own palette and beam motion
const TONES = [
  [['#6eb8ff', '#dff3ff'], ['#4c8eff', '#c4eaff'], ['#d85cd4', '#dceeff']], // 22:00 First Light
  [['#f24ec0', '#d0ecff'], ['#b066ff', '#ff98dc'], ['#ff4ab8', '#dff4ff']], // 22:30 Magenta Horizon
  [['#48e0c2', '#cff6ff'], ['#58d890', '#86ccff'], ['#b86cff', '#ff78cb']], // 23:00 Northern Lights
  [['#ffd478', '#fff3d4'], ['#ef58c4', '#ffe099'], ['#8cc4ff', '#ff80d8']], // 23:30 Countdown Overture
  [['#ffd98a', '#e0f2ff'], ['#f05cc8', '#cfeaff'], ['#76b8ff', '#ffe8a8']], // 00:00 Midnight
];

const wave = (u, p) => 0.5 + 0.5 * Math.sin(u / p);
const fan = (s, a = 0.05, p = 11) => (i, u) => [i * (s + a * Math.sin(u / p)), 0.85 + 0.15 * Math.cos(u / 9 + i * 0.4)];
const ripple = (s, p = 6.5) => (i, u) => [i * (s + 0.03 * Math.sin(u / 13)), 0.34 + 0.66 * (0.5 + 0.5 * Math.sin(u / p - i * 0.68))];
const lean = (a, s, p = 11) => (i, u) => [a * Math.sin(u / p) + i * s, 0.78 + 0.22 * (0.5 + 0.5 * Math.cos(u / p - i * 0.3))];
const cross = (a, s, p = 10) => (i, u, n) => [(n % 2 ? 1 : -1) * (a + Math.abs(i) * 0.1) * Math.cos(u / p) + i * s, 0.72 + 0.28 * Math.sin(u / 8 + n)];
const wings = (o, p = 10) => (i, u) => [Math.sign(i) * (o + 0.08 * Math.sin(u / p)) + i * 0.12, 0.75 + 0.25 * Math.cos(u / 9 - Math.abs(i) * 0.5)];
const curtain = (s, a, p = 8.5) => (i, u) => [i * s + a * Math.sin(u / p + i * 0.55), 0.5 + 0.5 * (0.5 + 0.5 * Math.cos(u / 7 + i * 0.7))];
const bloom = (u0) => (i, u) => { const k = smooth((u - u0) / 38); return [i * (0.05 + 0.2 * k + 0.03 * Math.sin(u / 10)), 0.55 + 0.45 * k]; };

const STANDS = [
  [bloom(0), ripple(0.24, 6), fan(0.25, 0.04, 12)],
  [lean(0.55, 0.11, 11), cross(0.42, 0.09, 10), wings(0.32, 9)],
  [curtain(0.19, 0.3, 8.5), ripple(0.22, 5.5), fan(0.17, 0.07, 10)],
  [lean(0.48, 0.13, 10), cross(0.36, 0.11, 9), fan(0.26, 0.03, 12)],
  [fan(0.25, 0.04, 10), cross(0.34, 0.12, 11), lean(0.42, 0.14, 12)],
];

function showAt(s) {
  for (let i = 0; i < SHOWS.length; i++) {
    const u = s - SHOWS[i] * 60;
    if (u >= 0 && u < 600) return [i, u];
  }
  return s >= -12 && s < 600 ? [4, s] : [0, ((s % 600) + 600) % 600];
}
function between(list, u) {
  const a = smooth((u - 171) / 18), b = smooth((u - 411) / 18);
  return b > 0 ? [list[1], list[2], b] : [list[0], list[1], a];
}
function tones(s) {
  const [id, u] = showAt(s), [a, b, k] = between(TONES[id], u);
  const to = ([x, y], [p, q], by) => (by > 0 ? [mix(x, p, by), mix(y, q, by)] : [x, y]);
  // Seattle's colours and the last gold ease in and out, on the beams and the steel together
  const seattle = to(to(a, b, k), ['#4f9bff', '#69e070'], smooth((s - 202) / 8) * smooth((308 - s) / 8));
  return to(seattle, ['#ffd98a', '#fff3cf'], smooth((s - 513) / 12));
}

// One slim ray with a crisp blue-white core and soft coloured sheath
function ray(g, box, x0, y0, turn, reach, col, core, alpha) {
  if (alpha < 0.03) return;
  const dx = Math.sin(turn), dy = -Math.cos(turn), flat = Math.abs(dx) > -dy, stride = 1 / Math.max(Math.abs(dx), -dy);
  for (let r = 2; r < reach; r += stride) {
    const x = x0 + dx * r, y = y0 + dy * r;
    if (y < 1) break;
    const far = r / reach, fade = alpha * (1 - far) ** 1.25;
    if (fade < 0.025) break;
    if (r > 10) {
      g.globalAlpha = fade * 0.4;
      if (flat) box(x, y - 1, 1, 3, col);
      else box(x - 1, y, 3, 1, col);
    }
    g.globalAlpha = fade;
    box(x, y, 1, 1, core);
  }
}

function beams(g, s, power) {
  const { box, glow } = pens(g), [id, u] = showAt(s), [a, b, k] = between(STANDS[id], u), colors = tones(s);
  const cores = [mix(colors[0], '#eef7ff', 0.62), mix(colors[1], '#f4faff', 0.68)];
  glow(X, 36, 26, colors[0], 0.38 * power);
  glow(X, 61, 14, colors[1], 0.26 * power);
  for (let n = 0; n < BEAMS; n++) {
    const i = n - (BEAMS - 1) / 2, [ta, da] = a(i, u, n), [tb, db] = b(i, u, n);
    const turn = clamp(ta * (1 - k) + tb * k, -1.36, 1.36), dim = da * (1 - k) + db * k;
    const c = n % 2;
    ray(g, box, X + i * 1.35, 35, turn, REACH, colors[c], cores[c], power * 0.95 * dim);
  }
  // Second smaller set low on the legs at skyline level (y ~ 62), framing the tower
  const sway = (id === 1 ? -0.14 : 0.1) * Math.sin(u / 10);
  for (let n = 0; n < LOWER; n++) {
    const side = n < LOWER / 2 ? -1 : 1, slot = n < LOWER / 2 ? LOWER / 2 - 1 - n : n - LOWER / 2;
    const base = side * (0.42 + slot * 0.24) + sway * (id === 2 ? side : 1);
    const dim = 0.65 + 0.35 * wave(u - slot * 2.5 - (side > 0 ? 3 : 0), 7.5);
    const c = (n + 1) % 2;
    ray(g, box, X + side * (2 + slot * 0.7), 62, clamp(base, -1.02, 1.02), REACH_LO, colors[c], cores[c], power * 0.8 * dim);
  }
  g.globalAlpha = 1;
}

// ── The drones: 330 one-pixel lights on a two-pixel grid, choreographed as a swarm ──
const COLORS = {
  W: '#f5f9ff', C: '#82e6ff', B: '#5ca4ff', D: '#2c5ad4', K: '#588af2', H: '#7cb2ff', S: '#b2cef0',
  G: '#5ce076', E: '#249956', T: '#3ad9c4', O: '#ff8a47', L: '#ff5d4d',
  R: '#ff6272', M: '#ff4fa8', P: '#ffa2c4', Y: '#ffd978', A: '#fff1c2', N: '#c48f5a',
};
const DRONES = 330;

// 24x12 world map for the rotating globe (Americas, Eurasia, Africa, Australia, polar ice)
const WORLD = [
  'WWWWWWWWWWWWWWWWWWWWWWWW',
  '..GG....GGG..GGGGGGG....',
  '.GGGG....GG..GGGGGGGGG..',
  '..GGGG......GGGGGGGGGGG.',
  '...GGG......GGGGG.GGGG..',
  '....GG.......GGGG..GG...',
  '.....GGG.....GGGG.......',
  '.....GGGG.....GGG....GG.',
  '......GGG.....GG....GGG.',
  '......GG.......G........',
  '.......G................',
  'WWWWWWWWWWWWWWWWWWWWWWWW',
];
function globeColor(gx, gy, spin) {
  const R = 9.3, z = Math.sqrt(Math.max(0.01, R * R - gx * gx - gy * gy));
  const lon = Math.atan2(gx, z) + spin, lat = Math.asin(clamp(gy / R, -1, 1));
  const u = ((((lon / (Math.PI * 2)) + 0.5) % 1) + 1) % 1, v = clamp((lat / Math.PI) + 0.5, 0, 0.999);
  const c = WORLD[Math.floor(v * 12)][Math.floor(u * 24)];
  if (c === 'W') return COLORS.W;
  const lit = gx * -0.35 + gy * -0.25 + z * 0.85 > 4.2;
  return c === 'G' ? (lit ? COLORS.G : COLORS.E) : (lit ? COLORS.B : COLORS.D);
}
function globePoints() {
  const all = [], R = 9.3;
  for (let gy = -9; gy <= 9; gy++) {
    for (let gx = -9; gx <= 9; gx++) {
      if (gx * gx + gy * gy <= R * R) all.push([gx * 2, gy * 2, globeColor(gx, gy, 1.85), gx, gy]);
    }
  }
  return all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// Digits in ART expand to that many empty dots, keeping source compact and readable
const ART = {
  plane: `
1WWW
2WWWW8BBB
2WWWWW8BBBB
3WWWWW8BBBBB
3WWWWWW8BBBB
4WWWWWWWWWWWWWWWWWWWWWWWW
4WWWWWWYWWYWWYWWYWWYWWYWWCCW
4WWWWWWWWWWWWWWWWWWWWWWWWWWWW
5SSSSSSSSSSBBBBBBBSSSSSSSSSS
7SSSSSSSBBBBBBBSSSSSS
13BBBBBB
12BBBBBB
11BBBBB
10SSSS`,
  ferry: `
17W
16EEE
6EEEEE5EEE5EEEEE
6WYYYW5WWW5WYYYW
5WWWWWWWWWWWWWWWWWWWWWWWWW
3WWWWWWWWWWWWWWWWWWWWWWWWWWWWW
3WWYWWYWWYWWYWWYWWYWWYWWYWWYWW
2WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
1GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG
1EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW
1SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS
2CCCBBBBCCCCBBBBCCCCBBBBCCCCBBBB`,
  salmon: `
16OOO
15OOOO
14OOOOO
RR8OO3OOOOOOOOO
RRR6O2OOOLLLLLLLLLLLOO
1RRR3OOOLLLLLLLLLLLLLLLOOO
2RRRR2OOLLLLLLLLLLLLLLRLLLOO
3RRRRROOLLLLLLLLLLLLLLRLL1WOO
3RRRRROOOOPPPPPPPPPPPPRPPPOOOO
2RRRR2OOPPPPPPPPPPPPPPPPPRPP1OO
1RRR3OPPSSSSSSSSSSSSSSSSSSPP
RRR6SS4SSSS5SSSS
RR13SS6SS`,
  orca: `
19HK
18HKK
18HKKK
17HKKKK
17HKKKKK
16HKKKKKK
H15HKKKKKKK
KKH10SSHKKKKKKKKKKK
KKKH7SSSSHKKKKKKKKKKKKKKK
1KKKK4SSSSKKKKKKKKKKKWWWKKKKK
2KKKKKKKKKKKKKKKKKKKKWWWWKKKKKK
1HKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK
KKH1KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK
H4KKKKKKKKKKKKKKKKKKWWWWWWWWWWW
6KKKKKKWWWWWWKKKKWWWWWWWWWW
8KKKKWWWWWWWWKKKWWWWWWW
13WWWWWWW2KKKKK
22KKKK
23KK`,
  bike: `
20WWWW
9WWWW8O2W
11O8O3W
11OOOOOOOOOO2W
3SSSSS2O1O6O1SSSSS
2S2C2SO2O5OOS2C2S
1S3C2OS2O4O1S3C3S
S2CCYCC2S1O3O1S2CCYCC2S
S4C2O2SO2O2S4C4S
S4C1OOOOOYYO3S4C4S
1S3C3S2YY5S3C3S
2S2C2S11S2C2S
3SSSSS13SSSSS`,
  tree: `
9W
9G
8GGG
7GGEGG
6CGGGGGC
7GGGGG
6GGEGEGG
5CGGGGGGGC
4GGGGEEEGGGG
6GGGGGGG
5GGGEGEGGG
4CGGGGGGGGGC
3GGGGEEEEEGGGG
5GGGGGGGGG
4GGGGEGEGGGG
3CGGGGGGGGGGGC
2GGGGEEEEEEEGGGG
1GGGGGGGGGGGGGGGGG
8NNN
8NNN`,
  needle: `
11R
11W
11W
10WWW
8WWWCWWW
5AAYYYYYYYYYAA
3AAYYYYYYYYYYYYYAA
6CCCCCCCCCCC
9WWWWW
9W1S1W
9W1S1W
9W1S1W
9W1S1W
9WWWWW
8W2S2W
8W2S2W
7W3S3W
6W4S4W
5W5S5W
4WWWWWWWWWWWWWWW`,
  twelve: `
4WWW8GGGGGGGG
3WWHH7GGGGGGGGGG
2WWHHH6GGGWW3GGGG
1WWHHHH6GGW6GGG
4HHH15GGG
4HHH14GGGG
4HHH13GGGG
4HHH12GGGG
4HHH11GGGG
4HHH10GGGG
4HHH9GGGG
4HHH8GGGG
4HHH7GGGG
1HHHHHHHHH3GGGGGGGGGGGG
1HHHHHHHHH3GGGGGGGGGGGG`,
  heart: `
3RRRRR5RRRRR
2RRPPPRR3RRRRRRR
1RRPPWWPRR1RRRRRRRRR
1RPPWRRRRRRRRRRRRRRR
RRPPRRRRRRRRRRRRRRRRM
RRRRRRRRRRRRRRRRRRRRM
RRRRRRRRRRRRRRRRRRRRM
RRRRRRRRRRRRRRRRRRRRM
1RRRRRRRRRRRRRRRRRRM
2RRRRRRRRRRRRRRRRM
3RRRRRRRRRRRRRRM
4RRRRRRRRRRRRM
5RRRRRRRRRRM
6RRRRRRRRM
7RRRRRRM
8RRRRM
9RRM
10R`,
};

// Crisp 7x11 rounded numerals for years and countdown, encoded as 11 7-bit rows
const DIGITS = [
  [62, 127, 99, 99, 99, 99, 99, 99, 99, 127, 62],
  [12, 28, 60, 12, 12, 12, 12, 12, 12, 127, 127],
  [62, 127, 99, 3, 6, 12, 24, 48, 96, 127, 127],
  [62, 127, 99, 3, 30, 30, 3, 3, 99, 127, 62],
  [6, 14, 30, 54, 102, 127, 127, 6, 6, 6, 6],
  [127, 127, 96, 96, 126, 127, 3, 3, 99, 127, 62],
  [30, 63, 96, 96, 126, 127, 99, 99, 99, 127, 62],
  [127, 127, 3, 6, 6, 12, 12, 24, 24, 24, 24],
  [62, 127, 99, 99, 62, 62, 99, 99, 99, 127, 62],
  [62, 127, 99, 99, 127, 63, 3, 3, 99, 126, 60],
];

// A shape as points around its middle, column by column so neighbours fly together
function points(raw) {
  const rows = raw.map((r) => r.replace(/\d+/g, (n) => '.'.repeat(Number(n))));
  const wide = Math.max(...rows.map((r) => r.length)), all = [];
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (COLORS[c]) all.push([2 * x - wide + 1, 2 * y - rows.length + 1, COLORS[c]]); }));
  return all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// Year numerals use 7x11 directly; countdown numerals scale smoothly up to 10x16 so each second stands bold
function numbers(text) {
  const big = text.length <= 2, dw = big ? 10 : 7, dh = big ? 16 : 11, gap = big ? 3 : 2;
  const total = text.length * dw + (text.length - 1) * gap, all = [];
  const bit = (d, x, y) => (x >= 0 && x < 7 && y >= 0 && y < 11 && (DIGITS[d][y] & (64 >> x)) ? 1 : 0);
  [...text].forEach((ch, n) => {
    const d = Number(ch), ox = n * (dw + gap);
    for (let y = 0; y < dh; y++) {
      const col = y < dh * 0.28 ? COLORS.A : y < dh * 0.68 ? COLORS.Y : '#ffb347';
      for (let x = 0; x < dw; x++) {
        let on;
        if (!big) on = bit(d, x, y);
        else {
          const u = ((x + 0.5) * 7) / dw - 0.5, v = ((y + 0.5) * 11) / dh - 0.5;
          const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
          const s = (bit(d, x0, y0) * (1 - fx) + bit(d, x0 + 1, y0) * fx) * (1 - fy)
            + (bit(d, x0, y0 + 1) * (1 - fx) + bit(d, x0 + 1, y0 + 1) * fx) * fy;
          on = s >= 0.46;
        }
        if (on) all.push([2 * (ox + x) - total + 1, 2 * y - dh + 1, col]);
      }
    }
  });
  return all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

const cache = new Map();
const made = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const DRAWN = ['globe', 'plane', 'ferry', 'salmon', 'orca', 'bike', 'tree', 'needle', 'twelve', 'heart'];
const OPEN = -420, EACH = 36, OLD = OPEN + EACH * DRAWN.length, COUNT = -10, HOME = 95, DOWN = 103;

// What they draw at a second, and since when. '' is on the ground
export function drawing(s, year) {
  if (s < OPEN || s >= DOWN) return null;
  if (s < OLD) { const i = Math.floor((s - OPEN) / EACH); return { name: DRAWN[i], since: OPEN + i * EACH, over: i === 0 ? 7.5 : 4.8 }; }
  if (s < COUNT) return { name: String(year - 1), since: OLD, over: 4.8 };
  if (s < 0) { const left = Math.ceil(-s); return { name: String(left), since: -left, over: 0.24 }; }
  return s < HOME ? { name: String(year), since: 0, over: 1 } : { name: '', since: HOME, over: 8 };
}
function shape(name) {
  if (name === '') return null;
  if (name === 'globe') return made(name, globePoints);
  if (ART[name]) return made(name, () => points(ART[name].trim().split('\n')));
  return made(name, () => numbers(name));
}

// Launch pad: 30 columns by 11 rows ordered column-by-column so take-off lifts as a crisp grid
const PAD = Array.from({ length: DRONES }, (_, i) => {
  const col = Math.floor(i / 11), row = i % 11;
  return [(col - 14.5) * 2.2, 32 + row * 1.8, '#c4e4ff', col, row];
});
const spot = (pts, i) => (pts ? pts[Math.floor((i * pts.length) / DRONES)] : PAD[i]);
export const middle = (L) => Math.max(150, L + 42);

// Small living motions while a shape holds (skipped under reduced motion)
function alive(name, pt, t) {
  let [x, y, c] = pt;
  if (name === 'globe') return [x, y, globeColor(pt[3], pt[4], 1.85 + t * 0.22)];
  if (name === 'plane') return [x + Math.sin(t * 0.45) * 4.2, y + Math.sin(t * 0.8) * 1.3, c];
  if (name === 'ferry') {
    const bob = Math.sin(t * 1.1) * 0.65;
    if (y >= 11) {
      const drift = ((t * 5.5 + (x + 36) * 0.15) % 8), wx = x - drift;
      const foam = 0.5 + 0.5 * Math.sin(t * 2.8 - wx * 0.3);
      return [wx, y + bob + Math.sin(t * 2 + wx * 0.25) * 0.5, foam > 0.68 ? COLORS.W : foam > 0.32 ? COLORS.C : COLORS.B];
    }
    return [x, y + bob, c];
  }
  if (name === 'salmon') {
    const tail = clamp((16 - x) / 48, 0, 1);
    return [x, y + Math.sin(t * 2.2 - x * 0.13) * tail * 2.3, c];
  }
  if (name === 'orca') {
    const tail = clamp((-4 - x) / 30, 0, 1);
    return [x, y + Math.sin(t * 1.7) * (tail * tail * 4.2 - 0.55 * (1 - tail)), c];
  }
  if (name === 'bike') {
    if (c === COLORS.C) {
      const hx = x < 0 ? -15 : 17, hy = 2, dx = x - hx, dy = y - hy;
      const a = t * 1.65, ca = Math.cos(a), sa = Math.sin(a);
      return [hx + dx * ca - dy * sa, hy + dx * sa + dy * ca, COLORS.W];
    }
    return [x, y, c];
  }
  if (name === 'heart') {
    const u = (t % 3.4) / 3.4, a = (u - 0.16) / 0.055, b = (u - 0.31) / 0.065;
    const beat = Math.exp(-a * a) * 0.07 + Math.exp(-b * b) * 0.045;
    return [x * (1 + beat), y * (1 + beat), c];
  }
  if (name === 'tree') {
    const top = clamp((14 - y) / 34, 0, 1);
    return [x + Math.sin(t * 0.85) * top * top * 1.8, y, c];
  }
  return [x, y, c];
}

// A still picture changes twice a minute, so it keeps the old year up instead of stopping on a number
const held = (s, still) => (still && s >= COUNT && s < 0 ? COUNT - 1 : s);
// The light they give off between them, [colour, how strong]. It comes up as they lift and goes as they land
function shine(s, year, still) {
  s = held(s, still);
  const now = drawing(s, year);
  if (!now) return null;
  const tint = (d) => (d?.name ? spot(shape(d.name), DRONES / 2)[2] : ''), age = s - now.since;
  const c = tint(now), was = tint(drawing(now.since - 0.01, year));
  if (still) return c ? [c, 1] : null;
  if (!c || !was) return [c || was, smooth(c ? age / 3 : 1 - age / 3)];
  return [mix(was, c, smooth(age / now.over)), 1];
}

function drones(g, s, year, L, haze, still) {
  s = held(s, still);
  const now = drawing(s, year);
  if (!now) return;
  const { dot } = pens(g), to = shape(now.name), prev = drawing(now.since - 0.01, year), from = shape(prev?.name ?? '');
  const cx = middle(L), cy = 36 + (still ? 0 : Math.sin(s / 5) * 0.7), slow = now.over > 2;
  const age = Math.max(0, s - now.since), launch = !from && Boolean(to), land = Boolean(from) && !to;
  const flip = Math.floor((now.since + 600) / EACH) % 2 ? -1 : 1;
  const moved = !still && from && to && now.over > 2 ? (p) => alive(prev.name, p, now.since - prev.since - prev.over) : null;
  let lastTo = null;
  for (let i = 0; i < DRONES; i++) {
    // It leaves from where the last shape had got to, not from where that one began
    const rest = spot(from, i), a = moved ? moved(rest) : rest, b = spot(to, i);
    // Coherent spatial stagger: a wave peels across neighbours instead of random scatter
    let late = 0;
    if (slow) {
      if (launch || land) {
        const p = launch ? a : b;
        late = (p[4] / 10) * 0.14;
      } else {
        const sweep = clamp((a[0] * flip + 38) / 76, 0, 1);
        late = sweep * 0.28 + 0.04 * (0.5 + 0.5 * Math.sin(a[1] * 0.18));
      }
    }
    const k = still ? 1 : smooth((age / now.over - late) / (1 - late));
    const up = launch ? smooth(k * 3.2) : land ? smooth((1 - k) * 3.2) : 1;
    if (up < 0.05) continue;
    // Skip duplicate settled drones on the exact same grid point so brightness stays even
    if (k === 1 && to && b === lastTo) continue;
    lastTo = b;
    let x, y, c;
    if (k === 1 && to) {
      [x, y, c] = still ? (now.name === 'bike' && b[2] === COLORS.C ? [b[0], b[1], COLORS.W] : b) : alive(now.name, b, age - now.over);
    } else if (launch) {
      // Lift straight up as an intact rectangular grid first, then curve into the globe
      const lift = smooth(k / 0.52), form = smooth((k - 0.44) / 0.56);
      const gx = a[0], gy = a[1] - 28 * lift;
      x = gx + (b[0] - gx) * form;
      y = gy + (b[1] - gy) * form;
      c = form < 0.15 ? a[2] : form > 0.75 ? b[2] : mix(a[2], b[2], (form - 0.15) / 0.6);
    } else if (land) {
      const form = smooth(k / 0.5), drop = smooth((k - 0.44) / 0.56);
      const gx = b[0], gy = b[1] - 28 * (1 - drop);
      x = a[0] + (gx - a[0]) * form;
      y = a[1] + (gy - a[1]) * form;
      c = form < 0.2 ? a[2] : form > 0.8 ? b[2] : mix(a[2], b[2], (form - 0.2) / 0.6);
    } else {
      const arc = slow ? Math.sin(k * Math.PI) : 0;
      const bowX = arc * Math.sin(a[1] * 0.09 + flip) * 4.5;
      const bowY = -arc * (3.5 + 2.5 * Math.cos(a[0] * 0.07));
      const [bx, by, bc] = !still && to ? alive(now.name, b, 0) : b;
      x = a[0] + (bx - a[0]) * k + bowX;
      y = a[1] + (by - a[1]) * k + bowY;
      c = !slow ? (k < 0.5 ? a[2] : bc) : k < 0.25 ? a[2] : k > 0.75 ? bc : mix(a[2], bc, (k - 0.25) / 0.5);
    }
    g.globalAlpha = (0.5 + 0.5 * haze) * up * (k < 1 ? 0.84 : still ? 0.96 : 0.96 + 0.04 * Math.sin(s * 1.4 + (x + y) * 0.15));
    dot(cx + x, cy + y, c);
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
  const drone = shine(show * 60, year, still);
  if (drone) pens(g).glow(middle(L), 36, 44, drone[0], 0.11 * haze * drone[1]);
  if (show >= 0 && size) fans(g, still ? Math.floor(show / 0.25) * 15 + 1.5 : show * 60, size, haze);
}
// The drones' own lights go over the fog, which would hide them
export const lights = (g, { show, year, L, haze, still }) => drones(g, show * 60, year, L, haze, still);
// What the water gives back: [x, how wide, how long, colour, how strong]
export function onWater(show, year, L, haze, still) {
  const all = [], power = strength(show) * haze, drone = shine(show * 60, year, still);
  if (power > 0.01) {
    const [a, b] = steel(show * 60);
    all.push([X, 10, 27, a, 0.91 * power], [X, 3, 22, b, 0.7 * power]);
  }
  if (drone && drone[1] > 0) all.push([middle(L), 20, 14, drone[0], 0.22 * haze * drone[1]]);
  return all;
}
