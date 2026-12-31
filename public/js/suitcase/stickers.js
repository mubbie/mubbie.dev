// ─── The stickers on the suitcase on /places ───
//
// One for every place with a visit. Each wears its stamp's drawing (stamp-art.js), cut to a shape and
// printed with its name, and goes to night when the sun is down there, like the stamps do.

import { isDark } from '../stamp-night.js';
import { PALETTES, artAt, custom, drawn, tints } from '../stamps.js';
import { esc } from '../util.js';

const INKS = {
  ...PALETTES,
  pine: ['#124c45', '#cfeabe'],
  rust: ['#922e22', '#ffdaa0'],
  lake: ['#124f64', '#a9e4da'],
  plum: ['#452e58', '#ffd5bf'],
};

// Each place's shape, its own ink if the stamp's won't do, and how far it's turned, in the order they're put on.
// A new place doesn't need a line here (see `arrange`). Where they all go is worked out in room.js.
const MADE = [
  ['san-francisco', 'print', null, -9],
  ['chicago', 'ticket', null, 7],
  ['ghana', 'arch', null, -6],
  ['puerto-rico', 'oval', 'lake', 9],
  ['new-orleans', 'print', 'rust', -5],
  ['boston', 'disk', null, 9],
  ['san-jose', 'shield', null, 7],
  ['nashville', 'arch', null, -9],
  ['washington-dc', 'print', null, 4],
  ['detroit', 'disk', 'plum', -8],
  ['snoqualmie', 'ticket', 'pine', 8],
  ['new-york', 'arch', null, 9],
  ['austin', 'hex', 'rust', -9],
  ['maine', 'disk', null, -8],
  ['houston', 'shield', null, 9],
  ['cincinnati', 'ticket', null, -6],
  ['portland', 'arch', null, 6],
  ['bainbridge-island', 'print', null, -9],
  ['lexington', 'oval', 'pine', 5],
  ['dayton', 'shield', null, -4],
  ['vermont', 'arch', 'rust', 9],
  ['grand-rapids', 'print', null, -6],
  ['tacoma', 'disk', 'lake', 8],
  ['connecticut', 'ticket', null, -9],
  ['palo-alto', 'hex', null, 7],
  ['vancouver-wa', 'print', null, -6],
  ['dearborn', 'oval', null, 9],
  ['mountain-view', 'print', 'lake', -5],
  ['indiana', 'shield', null, 9],
  ['cupertino', 'ticket', 'pine', -9],
  ['jersey-city', 'arch', 'plum', 4],
  ['new-hampshire', 'print', null, 8],
  ['vashon-island', 'hex', null, -9],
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

// Every place with a visit, as a sticker
export function arrange(places) {
  const byId = new Map(places.map((p) => [p.id, p]));
  const made = MADE.filter(([id]) => byId.has(id)).map(([id, cut, ink, turn]) => ({ place: byId.get(id), cut, ink, turn }));
  const has = new Set(made.map((s) => s.place.id));
  const others = places.filter((p) => !has.has(p.id)).map((place, i) => {
    // A name on two lines needs one of the shapes with room for it, and a long one the shape with the most
    const lines = namedOn(place.name);
    const two = lines.length > 1;
    const cuts = two && lines.some((line) => line.length > 10) ? ['print'] : two ? ['print', 'arch', 'oval'] : ['arch', 'shield', 'print', 'disk', 'ticket', 'oval'];
    return { place, cut: cuts[i % cuts.length], ink: null, turn: [6, -7, 4, -5, 8, -9, 5][i % 7] };
  });
  return [...made, ...others];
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
      <g transform="translate(1.6 3)" fill="none" stroke="#141a26" stroke-opacity=".3" stroke-width="15" stroke-linejoin="round">${shape}</g>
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
