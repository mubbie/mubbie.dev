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
// The most one case holds before the rest go on another
const FULL = 40;

// Where each sticker goes: the place, its shape, its own ink if the stamp's won't do, then its middle and
// its width on the wide case and on the tall one, and how far it's turned. The last is on top.
// A new place doesn't need a line here. It finds a spot by itself (see `pack`).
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
// isn't room for that, they all get a little smaller.
function settle(set, side, H) {
  const [W] = SHAPES[side];
  const edge = W / 45;
  const [tag, reach] = TAG[side];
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

// The middle of the emptiest part of a case
function emptiest(set, side, H) {
  const [W] = SHAPES[side];
  let best = [-Infinity];
  for (let x = 70; x <= W - 70; x += 10) {
    for (let y = 70; y <= H - 70; y += 10) {
      const room = Math.min(...set.map(({ [side]: [sx, sy, sw] }) => Math.hypot(sx - x, sy - y) - sw * 0.4));
      if (room > best[0]) best = [room, x, y];
    }
  }
  return best.slice(1);
}

// One case and its stickers. The spots above are kept as they are. When more come, the case gets a little
// deeper, every sticker a little smaller, and they all shuffle up.
function pack(stickers) {
  const known = stickers.filter((s) => s.wide);
  const extra = stickers.filter((s) => !s.wide);
  const size = {};
  for (const side of ['wide', 'tall']) {
    const [W, H] = SHAPES[side];
    size[side] = [W, H];
    if (!extra.length) continue;
    const usual = side === 'wide' ? 122 : 86;
    let tall;
    if (known.length) {
      const n = stickers.length / SPOTS.length;
      tall = Math.round(H * Math.max(1, Math.min(side === 'wide' ? 1.22 : 1.4, n)));
      const scale = Math.min(1, Math.sqrt(tall / H / n));
      for (const s of known) s[side] = [s[side][0], s[side][1] * tall / H, s[side][2] * scale];
      const set = [...known];
      for (const s of extra) {
        s[side] = [...emptiest(set, side, tall), usual * scale];
        set.push(s);
      }
    } else {
      // A case of new ones only: rows, each starting half a step along from the last
      const across = side === 'wide' ? 7 : 3.5;
      const step = (W * 0.97) / across;
      const rows = [];
      for (let i = 0; i < extra.length;) {
        const n = Math.max(1, rows.length % 2 ? Math.floor(across - 0.5) : Math.ceil(across - 0.5));
        rows.push(extra.slice(i, i += n));
      }
      const deep = side === 'wide' ? 121 : 90;
      tall = Math.round(rows.length * deep + W * 0.07 + 14);
      rows.forEach((row, r) => row.forEach((s, i) => {
        const wide = usual * [1, 1.09, 0.94, 1.05, 0.97][(r * 3 + i) % 5];
        s[side] = [W / 2 + (i - (row.length - 1) / 2) * step, W * 0.035 + deep * (r + 0.5) + [3, -4, 1, -2][i % 4], wide];
      }));
    }
    settle(stickers, side, tall);
    size[side] = [W, tall];
  }
  return { size, stickers };
}

// Every place on its case, the first ones I've given a spot, then the rest in the order they're listed
export function arrange(places) {
  const byId = new Map(places.map((p) => [p.id, p]));
  const known = SPOTS.filter(([id]) => byId.has(id)).map(([id, cut, ink, x, y, w, tx, ty, tw, turn]) => (
    { place: byId.get(id), cut, ink, turn, wide: [x, y, w], tall: [tx, ty, tw] }
  ));
  const placed = new Set(known.map((s) => s.place.id));
  const extra = places.filter((p) => !placed.has(p.id)).map((place, i) => {
    // A name on two lines needs one of the shapes with room for it
    const cuts = namedOn(place.name).length > 1 ? ['print', 'arch', 'oval'] : ['arch', 'shield', 'print', 'disk', 'ticket', 'oval'];
    return { place, cut: cuts[i % cuts.length], ink: null, turn: [6, -7, 4, -5, 8, -9, 5][i % 7] };
  });
  if (known.length + extra.length <= FULL) return [pack([...known, ...extra])];
  const cases = known.length ? [pack(known)] : [];
  for (let i = 0; i < extra.length; i += FULL) cases.push(pack(extra.slice(i, i + FULL)));
  return cases;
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
