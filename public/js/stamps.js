// ─── Postage stamps for /places ───
//
// One drawn per place (stamp-art.js), a plain one for any other, and postmarks for visits.
// Each keeps its own place's time, so its colors, lights and moon come from stamp-night.js after dark.

import { ART } from './stamp-art.js';
import { dimmed, isDark, nightColors } from './stamp-night.js';
import { esc } from './util.js';

export const PALETTES = {
  green: ['#115933', '#b8eac8'],
  blue: ['#194bb4', '#c3deff'],
  orange: ['#983806', '#ffd2ae'],
  teal: ['#143b74', '#aae5ef'],
  slate: ['#253040', '#e1e5ff'],
};
// What the drawings are filled with at that hour, from a palette's ink and paper
const DAY = { snow: '#fffdf3', moon: '#fff7cd', glow: '#fff7cd' };
const NIGHT = { snow: '#d9d8cf', moon: '#fff3c4', glow: '#ffd98a' };
const ANGLES = [-4, 3, -2, 4, -3, 2];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export const tints = ([ink, paper], night) => (night ? { ...nightColors(ink, paper), ...NIGHT } : { ink, paper, sky: paper, ...DAY });
export const custom = (colors) => Object.entries(colors).map(([name, value]) => [name === 'ink' ? '--ps-ink' : `--${name}`, value]);

export const drawn = new Map(ART.map(([id, palette, art], i) => [id, { palette, art, i }]));

// A place without a drawing gets its airport code, or its initials, over its name
function plain(id, place) {
  const name = String(place.name || id).trim();
  const initials = name.split(/\s+/).slice(0, 3).map((w) => Array.from(w)[0]).join('');
  const code = Array.from(String(place.code || initials).toUpperCase()).slice(0, 4).join('');
  const fit = name.length > 10 ? ' textLength="165" lengthAdjust="spacingAndGlyphs"' : '';
  return `<g text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="600"><text x="100" y="91" font-size="${code.length > 3 ? 58 : 72}">${esc(code)}</text><rect x="8" y="103" width="184" height="39"/><text x="100" y="131" font-size="25" fill="var(--paper)"${fit}>${esc(name)}</text></g>`;
}

// Drawn, not typed: no font here has a star, and looking through the whole system for one holds up the page
const STAR = 'M158 113.1L159.1 116.4L162.6 116.4L159.7 118.5L160.8 121.8L158 119.7L155.2 121.8L156.3 118.5L153.4 116.4L156.9 116.4Z';
function mark(visit) {
  const date = /^\d{4}-(0[1-9]|1[0-2])$/.test(visit?.when) ? `${MONTHS[visit.when.slice(5) - 1]} ${visit.when.slice(0, 4)}` : 'VISITED';
  const waves = [67, 81, 95, 109].map((y) => `<path transform="translate(0 ${y})" d="M-5 0q14-10 29 0t29 0t29 0t29 0"/>`).join('');
  return `<svg class="ps-mark" viewBox="0 0 220 170" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5">${waves}<circle cx="158" cy="88" r="55"/><circle cx="158" cy="88" r="47" stroke-width="2"/><path d="M118 71H198M118 103H198"/></g><g fill="currentColor" text-anchor="middle" font-family="monospace" font-weight="bold"><text x="158" y="94" font-size="${date.length > 7 ? 17 : 18}">${date}</text><text x="158" y="64" font-size="15">POST</text><path d="${STAR}"/></g></svg>`;
}

// A place's drawing at that hour, or nothing for one I haven't drawn
export function artAt(id, night) {
  const art = drawn.get(id)?.art ?? '';
  return (night ? dimmed(art) : art).replaceAll(`<g data-when="${night ? 'day' : 'night'}"`, '<g display="none"');
}

// What a stamp looks like at that hour: its colors as custom properties, and its picture
function look(id, place, night) {
  const hash = Array.from(id).reduce((h, c) => (31 * h + c.codePointAt(0)) >>> 0, 0);
  const own = drawn.get(id);
  const [ink, paper] = PALETTES[own?.palette ?? Object.keys(PALETTES)[hash % 5]];
  const art = artAt(id, night) || plain(id, place);
  return {
    angle: ANGLES[(own?.i ?? hash) % 6],
    colors: custom(tints([ink, paper], night)),
    picture: `<svg viewBox="0 0 200 150"><rect width="200" height="150" fill="var(--sky)"/><g fill="currentColor">${art}</g><rect x="1" y="1" width="198" height="148" stroke="currentColor" stroke-width="3" fill="none"/></svg>`,
  };
}

export function stampHtml(place, now = new Date()) {
  const night = isDark(place, now);
  const { angle, colors, picture } = look(place.id, place, night);
  const paper = `<span class="ps-paper">${picture}</span>`;
  const last = place.visits?.at(-1);
  const style = [...colors, ['--ps-angle', `${angle}deg`]].map((pair) => pair.join(':')).join(';');
  return `<span aria-hidden="true" class="ps-kit${night ? ' is-night' : ''}" style="${style}">${last && place.again ? `<span class="ps-old">${paper}${mark(last)}</span>` : ''}<span class="ps-front">${paper}${last && !place.again ? mark(last) : ''}</span></span>`;
}

// Turns a stamp over at its place's sunset or sunrise. Only the picture and its colors change, so it
// doesn't land or get postmarked again.
export function turnStamp(kit, place, now = new Date()) {
  const night = isDark(place, now);
  if (kit.classList.contains('is-night') === night) return;
  const { colors, picture } = look(place.id, place, night);
  kit.classList.toggle('is-night', night);
  for (const [name, value] of colors) kit.style.setProperty(name, value);
  for (const paper of kit.querySelectorAll('.ps-paper')) paper.innerHTML = picture;
}

export function postmark(slot, visit) {
  const front = slot.querySelector('.ps-front');
  if (!front) return;
  front.querySelector('.ps-mark')?.remove();
  front.insertAdjacentHTML('beforeend', mark(visit));
}

// Each stamp drops onto the page the first time it's on screen
export function landStamps() {
  const near = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('ps-in');
      near.unobserve(target);
    }
  });
  new MutationObserver((records) => {
    for (const node of records.flatMap((r) => [...r.addedNodes])) {
      if (node.nodeType !== 1) continue;
      if (node.matches('.ps-kit')) near.observe(node);
      node.querySelectorAll('.ps-kit').forEach((kit) => near.observe(kit));
    }
  }).observe(document.documentElement, { subtree: true, childList: true });
}
