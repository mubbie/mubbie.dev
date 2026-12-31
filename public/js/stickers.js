// ─── The stickers on the suitcase on /places ───
//
// One for every place with a visit. Each wears its stamp's drawing (stamp-art.js), cut to a shape and
// printed with its name, and goes to night when the sun is down there, like the stamps do.

import { isDark } from './stamp-night.js';
import { PALETTES, artAt, custom, drawn, tints } from './stamps.js';
import { esc } from './util.js';

const INKS = {
  ...PALETTES,
  pine: ['#124c45', '#cfeabe'],
  rust: ['#922e22', '#ffdaa0'],
  lake: ['#124f64', '#a9e4da'],
  plum: ['#452e58', '#ffd5bf'],
};

// The case is drawn wide, and tall on a phone. These are its two shapes, in the units the spots below use.
export const SHAPES = { wide: [960, 667], tall: [360, 940] };
// The luggage tag hangs over the top of the case: its middle, and how far down it reaches
const TAG = { wide: [576, 50], tall: [226, 46] };
// Where each sticker goes: the place, its shape, its own ink if the stamp's won't do, then its middle and
// its width on the wide case and on the tall one, and how far it's turned. The last is on top.
// A new place doesn't need a line here. It finds a spot by itself (see `arrange`).
const SPOTS = [
  ['san-francisco', 'print', null, 110, 99, 142, 70, 76, 101, -9],
  ['chicago', 'ticket', null, 270, 98, 121, 178, 80, 89, 7],
  ['ghana', 'arch', null, 409, 84, 115, 288, 73, 88, -6],
  ['puerto-rico', 'oval', 'lake', 558, 106, 144, 52, 162, 81, 11],
  ['new-orleans', 'print', 'rust', 725, 95, 134, 145, 165, 91, -5],
  ['boston', 'disk', null, 863, 98, 111, 230, 163, 74, 9],
  ['san-jose', 'shield', null, 81, 221, 108, 304, 157, 73, 7],
  ['nashville', 'arch', null, 207, 209, 119, 65, 248, 91, -12],
  ['washington-dc', 'print', null, 354, 219, 142, 177, 257, 106, 4],
  ['detroit', 'disk', 'plum', 489, 214, 116, 290, 243, 88, -8],
  ['snoqualmie', 'ticket', 'pine', 616, 229, 128, 65, 343, 98, 8],
  ['new-york', 'arch', null, 754, 212, 121, 183, 347, 91, 13],
  ['austin', 'hex', 'rust', 879, 229, 118, 294, 337, 84, -11],
  ['maine', 'disk', null, 86, 345, 120, 51, 432, 75, -8],
  ['houston', 'shield', null, 213, 335, 109, 132, 438, 76, 10],
  ['cincinnati', 'ticket', null, 351, 350, 128, 221, 436, 84, -6],
  ['portland', 'arch', null, 486, 341, 125, 308, 424, 74, 6],
  ['bainbridge-island', 'print', null, 626, 347, 135, 70, 520, 102, -9],
  ['lexington', 'oval', 'pine', 761, 336, 118, 187, 519, 93, 5],
  ['dayton', 'shield', null, 882, 350, 104, 291, 512, 84, -4],
  ['vermont', 'arch', 'rust', 83, 459, 111, 62, 611, 86, 12],
  ['grand-rapids', 'print', null, 223, 466, 140, 174, 610, 99, -6],
  ['tacoma', 'disk', 'lake', 355, 470, 115, 285, 599, 92, 8],
  ['connecticut', 'ticket', null, 491, 461, 129, 56, 696, 85, -10],
  ['palo-alto', 'hex', null, 622, 469, 112, 143, 691, 74, 7],
  ['vancouver-wa', 'print', null, 756, 461, 132, 226, 698, 87, -6],
  ['dearborn', 'oval', null, 884, 460, 112, 309, 686, 76, 11],
  ['mountain-view', 'print', 'lake', 106, 578, 134, 66, 785, 97, -5],
  ['indiana', 'shield', null, 254, 578, 115, 178, 783, 90, 9],
  ['cupertino', 'ticket', 'pine', 405, 584, 130, 289, 778, 92, -10],
  ['jersey-city', 'arch', 'plum', 550, 577, 123, 68, 873, 90, 4],
  ['new-hampshire', 'print', null, 705, 586, 132, 178, 869, 99, 8],
  ['vashon-island', 'hex', null, 857, 579, 129, 286, 866, 94, -9],
];

const CUTS = {
  print: 'M10 4H190Q200 4 200 14V158Q200 168 190 168H10Q0 168 0 158V14Q0 4 10 4Z',
  ticket: 'M15 4H185Q185 19 200 19V153Q185 153 185 168H15Q15 153 0 153V19Q15 19 15 4Z',
  shield: 'M7 12Q100 -8 193 12V70Q193 138 100 173Q7 138 7 70Z',
  arch: 'M6 165V89A94 87 0 0 1 194 89V165Q100 179 6 165Z',
  oval: 'M8 115A98 83 0 1 1 192 115L196 152Q100 193 4 152Z',
  hex: 'M35 3H165L200 41V131L165 169H35L0 131V41Z',
  disk: 'M22 112A83 83 0 1 1 178 112H198V152H151Q100 192 49 152H2V112Z',
};
// How wide a name can run across each shape
const NAME_WIDTH = { oval: 160, hex: 137, shield: 166, arch: 171, ticket: 166 };

// A long name goes on two lines, split where they come out most alike
function namedOn(name) {
  if (name.length <= 10 || !name.includes(' ')) return [name];
  const words = name.split(' ');
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const widest = (lines) => Math.max(...lines.map((l) => l.length));
  return splits.reduce((a, b) => (widest(b) < widest(a) ? b : a));
}

// The land on a stamp or a sticker for somewhere I haven't drawn
export const HILLS = '<circle cx="150" cy="36" r="19" fill="var(--moon)"/><path opacity=".3" d="M0 104L46 70 100 102 146 74 200 100V150H0Z"/><path opacity=".5" d="M0 118Q45 96 108 116T200 106V150H0Z"/>';

// ── Finding room ──
// Each sticker nudges its neighbors until no two sit on each other, starting from where it's put. If there
// isn't room for that, they all get a little smaller. `tag` is where the luggage tag hangs on this side.
function settle(set, side, H, tag) {
  const [W] = SHAPES[side];
  const edge = W / 45;
  const reach = TAG[side][1];
  for (let round = 1; round < 600; round++) {
    for (const { [side]: at } of set) {
      const half = at[2] / 2;
      at[0] = Math.max(half + edge, Math.min(W - half - edge, at[0]));
      const top = Math.abs(at[0] - tag) < half + 20 ? reach : edge;
      at[1] = Math.max(half * 0.88 + top, Math.min(H - half * 0.88 - edge, at[1]));
    }
    let most = 0;
    for (let i = 0; i < set.length; i++) {
      const a = set[i][side];
      for (let j = i + 1; j < set.length; j++) {
        const b = set[j][side];
        const apart = (a[2] + b[2]) / 2;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const overX = apart - Math.abs(dx);
        const overY = apart * 0.92 - Math.abs(dy);
        if (overX <= 0 || overY <= 0) continue;
        most = Math.max(most, Math.min(overX, overY));
        const along = overX < overY ? 0 : 1;
        const push = (along ? overY * (dy < 0 ? -1 : 1) : overX * (dx < 0 ? -1 : 1)) * 0.3;
        a[along] -= push;
        b[along] += push;
      }
    }
    if (most < W / 200) break;
    if (round % 50 === 0) for (const { [side]: at } of set) at[2] *= 0.98;
  }
}

// ── One suitcase, two sides ──
// The front is the 33 I placed by hand, then one more row under them. The back is laid out the same way,
// seen from behind: every row runs the other way, so the gap for the luggage tag is where the tag hangs once
// the case is turned over. The front fills up first, then the back, then both get deeper together. A new
// place takes the next spot, so the ones before it never move.
const FRONT = 40;
function rows(side) {
  const at = side === 'wide' ? 3 : 6;
  const found = [];
  SPOTS.forEach((spot, i) => {
    if (!i || spot[at] < SPOTS[i - 1][at]) found.push([]);
    found.at(-1).push(spot);
  });
  return found;
}
const behind = (side) => rows(side).flatMap((row) => row.reverse()).map((spot) => {
  const at = side === 'wide' ? 3 : 6;
  return { spot: [SHAPES[side][0] - spot[at], spot[at + 1], spot[at + 2]], cut: spot[1], turn: Math.max(-7, Math.min(7, -spot[9])) };
});
const BEHIND = { wide: behind('wide'), tall: behind('tall') };

// Past 33 a side goes on in rows under the ones placed by hand, in their rhythm: this many across, row and
// row about, this far apart, starting this far down. The case gets deeper to hold them, up to a point.
// After that everything gets a little closer and a little smaller instead.
const MORE = { wide: { across: [7, 7], usual: 122 }, tall: { across: [4, 3], usual: 86 } };
for (const side of ['wide', 'tall']) {
  const ys = rows(side).map((row) => row.reduce((sum, spot) => sum + spot[side === 'wide' ? 4 : 7], 0) / row.length);
  Object.assign(MORE[side], { from: ys.at(-1), apart: (ys.at(-1) - ys[0]) / (ys.length - 1) });
}
const DEEPEST = { wide: 1.3, tall: 1.4 };
// Which row and which place in it the nth extra sticker takes
function rowOf(n, [even, odd]) {
  for (let row = 0; ; row++) {
    const across = row % 2 ? odd : even;
    if (n < across) return [row, n, across];
    n -= across;
  }
}

// One side and its stickers. `most` is how many the fuller side holds: both sides are one case, so one size.
function pack(stickers, most, back) {
  const size = {};
  for (const side of ['wide', 'tall']) {
    const [W, H] = SHAPES[side];
    const { across, usual, from, apart } = MORE[side];
    const extra = most - SPOTS.length;
    const need = H + (extra > 0 ? (rowOf(extra - 1, across)[0] + 1) * apart : 0);
    const tall = Math.round(Math.min(need, H * DEEPEST[side]));
    const squeeze = tall / need;
    const edge = W / 45;
    stickers.forEach((s, i) => {
      if (!s[side]) {
        const [row, n, wide] = rowOf(i - SPOTS.length, across);
        const x = edge + (W - 2 * edge) * (n + 0.5) / wide;
        const w = Math.min(usual, (W - 2 * edge) / wide * 0.93) * [1, 1.07, 0.94, 1.04, 0.97][(row * 3 + n) % 5];
        s[side] = [back ? W - x : x, from + apart * (row + 1) + [3, -4, 1, -2][n % 4], w];
      }
      const [x, y, w] = s[side];
      s[side] = [x, y * squeeze, w * squeeze];
    });
    if (back || extra > 0) settle(stickers, side, tall, back ? W - TAG[side][0] : TAG[side][0]);
    size[side] = [W, tall];
  }
  return { size, stickers };
}

// Every place on the case: its sides, front first
export function arrange(places) {
  const byId = new Map(places.map((p) => [p.id, p]));
  const front = SPOTS.filter(([id]) => byId.has(id)).map(([id, cut, ink, x, y, w, tx, ty, tw, turn]) => (
    { place: byId.get(id), cut, ink, turn, wide: [x, y, w], tall: [tx, ty, tw] }
  ));
  const placed = new Set(front.map((s) => s.place.id));
  const back = [];
  places.filter((p) => !placed.has(p.id)).forEach((place, i) => {
    const here = front.length < FRONT || front.length < back.length ? front : back;
    const n = here.length;
    const spot = here === back ? BEHIND.wide[n] : SPOTS[n] && { cut: SPOTS[n][1], turn: SPOTS[n][9], spot: SPOTS[n].slice(3, 6) };
    // A name on two lines needs one of the shapes with room for it, and a long one the shape with the most
    const lines = namedOn(place.name);
    const two = lines.length > 1;
    const cuts = two && lines.some((line) => line.length > 10) ? ['print'] : two ? ['print', 'arch', 'oval'] : ['arch', 'shield', 'print', 'disk', 'ticket', 'oval'];
    const sticker = { place, cut: spot && cuts.includes(spot.cut) ? spot.cut : cuts[i % cuts.length], ink: null, turn: spot?.turn ?? [6, -7, 4, -5, 8, -9, 5][i % 7] };
    if (spot) {
      sticker.wide = [...spot.spot];
      sticker.tall = here === back ? [...BEHIND.tall[n].spot] : SPOTS[n].slice(6, 9);
    }
    here.push(sticker);
  });
  const most = Math.max(front.length, back.length);
  return [pack(front, most, false), ...(back.length ? [pack(back, most, true)] : [])];
}

// Where on a sticker there's room to stand without covering its name: the middle of its picture, as a share
// of the sticker's width and height
export function standOn({ place, cut }) {
  const top = cut === 'ticket' || cut === 'shield';
  const band = cut === 'disk' ? 112 : namedOn(place.name).length > 1 ? 110 : cut === 'oval' ? 120 : 126;
  return [0.5, ((top ? (cut === 'shield' ? 96 : 104) : (band + 10) / 2) + 8) / 188];
}

// The colors a sticker is printed in and its picture, at that hour
export function stickerLook({ place, ink }, now = new Date()) {
  const night = isDark(place, now);
  const colors = tints(INKS[ink ?? drawn.get(place.id)?.palette ?? 'green'], night);
  return { night, style: custom(colors).map((pair) => pair.join(':')).join(';'), picture: artAt(place.id, night) || HILLS };
}

export function stickerSvg({ place, cut, ink }, now) {
  const { style, picture } = stickerLook({ place, ink }, now);
  const { id, name } = place;
  const top = cut === 'ticket' || cut === 'shield'; // the name goes over the picture, not under it
  const light = cut === 'print' || cut === 'oval' || cut === 'hex';
  const lines = namedOn(name);
  const two = lines.length > 1;
  const at = (one, disk, double, oval, rest) => (top ? one : cut === 'disk' ? disk : two ? double : cut === 'oval' ? oval : rest);
  const band = at(41, 112, 110, 120, 126);
  const middle = at(24, 132, 138, 140, 146);
  const size = two ? 26 : top ? 30 : 32;
  const width = id === 'ghana' ? 116 : NAME_WIDTH[cut] ?? 176; // a star goes either side of Ghana
  const scale = cut === 'print' ? 0.84 : two ? 0.86 : cut === 'disk' || cut === 'ticket' ? 0.9 : 1;
  const shape = `<path d="${CUTS[cut]}"/>`;
  const label = lines.map((line, i) => `<text x="100" y="${middle + size * (two ? i - 0.16 : 0.34)}" font-size="${size}" data-fit="${width}">${esc(light ? line : line.toUpperCase())}</text>`).join('');
  return `<svg class="lifted" viewBox="-8 -8 216 188"><g fill="#11161f" stroke="#11161f" stroke-width="14" stroke-linejoin="round">${shape}</g></svg>
    <svg class="vinyl" viewBox="-8 -8 216 188" style="${style}">
      <defs><clipPath id="cut-${esc(id)}">${shape}</clipPath></defs>
      <g transform="translate(1.6 3)" fill="#141a26" stroke="#141a26" stroke-width="15" stroke-linejoin="round" opacity=".3">${shape}</g>
      <g fill="#fffef7" stroke="#fffef7" stroke-width="14" stroke-linejoin="round">${shape}</g>
      <g clip-path="url(#cut-${esc(id)})">
        <rect width="200" height="175" fill="${cut === 'print' ? '#fff8df' : 'var(--sky)'}"/>
        <g fill="currentColor" transform="translate(${100 * (1 - scale)} ${top ? band : cut === 'print' ? 8 : 2}) scale(${scale})">
          ${cut === 'print' ? '<rect width="200" height="150" fill="var(--sky)"/>' : ''}<g class="scene">${picture}</g>
        </g>
        ${cut === 'ticket' ? '<path fill="currentColor" d="M0 41H10V170H0ZM190 41H200V170H190Z"/>' : ''}
        <rect y="${top ? 0 : band}" width="200" height="${top ? band : 65}" fill="${light ? '#fff8df' : 'currentColor'}"/>
        ${cut === 'print' ? '<rect x="16" y="8" width="168" height="102" fill="none" stroke="currentColor" stroke-width="2"/>' : `<path d="M0 ${top ? band - 4 : band + 3}H200" stroke="${light ? 'currentColor' : 'var(--paper)'}" stroke-width="2"/>`}
        ${id === 'ghana' ? '<path fill="#f3bf46" d="M19 146l9-7 9 7-9 7zm144 0 9-7 9 7-9 7z"/>' : ''}
        <g class="${light ? 'printed' : 'painted'}" text-anchor="middle">${label}</g>
      </g>
      <g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round">${shape}</g>
    </svg>`;
}
