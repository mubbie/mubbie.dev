// ─── The postcard on /places ───
//
// Write a place on it and its stamp goes on, postmarked today, with a line back about whether it's on the
// list. Return opens an email with it filled in. A click on the card turns it over to the picture.

import { HILLS } from './suitcase/stickers.js';
import { isDark } from './stamp-night.js';
import { PALETTES, artAt, custom, drawn, tints } from './stamps.js';
import { esc, q } from './util.js';

const TO = 'mailto:hi@mubbie.dev?subject=';
const mailTo = (name) => TO + encodeURIComponent(`You should go to ${name}`);

// "The Bahamas", "bahamas" and "Bahamas " are the same place
const plain = (s) => s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').trim().replace(/^the /, '').replace(/[^\p{L}\p{N}]/gu, '');

// What I'd say back
function answer(key, place, onTheWay) {
  if (key === 'seattle') return 'I live here.';
  if (place?.again) return 'I’ve been. It’s on my list again.';
  if (place?.visits?.length) return 'I’ve been. Should I go back?';
  return place || onTheWay ? 'Already on my list.' : '';
}

export function mountPostcard(flip, places) {
  const card = q('.pc-card', flip);
  const front = q('.postcard', flip);
  const picture = q('.pc-pic', flip);
  const form = q('.pc-write', flip);
  const field = q('input', form);
  const stamp = q('.pc-stamp', flip);
  const post = q('.pc-post', flip);
  const note = q('.pc-note', flip);
  const to = q('.pc-to', flip);
  const byName = new Map(places.map((p) => [plain(p.name), p]));
  const stops = new Set(places.flatMap((p) => [...(p.towns ?? []), ...(p.stops ?? [])]).map((s) => plain(s.name)));

  const blank = { stamp: stamp.innerHTML, note: note.innerHTML };
  function write(name) {
    const mail = mailTo(name);
    to.href = mail;
    stamp.classList.toggle('posted', Boolean(name));
    post.classList.toggle('inked', Boolean(name));
    if (!name) {
      stamp.removeAttribute('style');
      stamp.innerHTML = blank.stamp;
      note.innerHTML = blank.note;
      return;
    }
    const key = plain(name);
    const place = byName.get(key);
    const own = place && drawn.get(place.id);
    const night = Boolean(own) && isDark(place);
    // The same name always gets the same colors
    const inks = Object.values(PALETTES);
    const colors = own ? PALETTES[own.palette] : inks[Array.from(name).reduce((n, c) => n + c.codePointAt(0), 0) % inks.length];
    stamp.style.cssText = custom(tints(colors, night)).map((pair) => pair.join(':')).join(';');
    const letters = name.split(/\s+/).slice(0, 3).map((word) => Array.from(word)[0]).join('').toUpperCase();
    const long = name.length > 11 ? ' textLength="176" lengthAdjust="spacingAndGlyphs"' : '';
    const art = own ? artAt(place.id, night)
      : `${HILLS}<g text-anchor="middle" font-weight="600"><text x="100" y="88" font-size="66">${esc(letters)}</text><rect y="114" width="200" height="36"/><text x="100" y="139" font-size="22" fill="var(--paper)"${long}>${esc(name)}</text></g>`;
    stamp.innerHTML = `<svg viewBox="0 0 200 150"><rect width="200" height="150" fill="var(--sky)"/><g fill="currentColor">${art}</g><rect x="2" y="2" width="196" height="146" stroke="currentColor" stroke-width="4" fill="none"/></svg>`;
    const back = answer(key, place, stops.has(key));
    note.innerHTML = back || `<a href="${esc(mail)}">Send it</a> and I’ll add it.`;
  }

  // The day it's written, as the post office in Seattle would stamp it
  const parts = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Los_Angeles' }).formatToParts();
  const part = (type) => parts.find((p) => p.type === type).value;
  q('.pc-day', post).textContent = `${part('day')} ${part('month').toUpperCase()}`;
  q('.pc-year', post).textContent = part('year');

  let timer;
  const typed = () => {
    clearTimeout(timer);
    const name = field.value.trim();
    form.classList.toggle('filled', Boolean(field.value));
    if (name) timer = setTimeout(write, 380, name);
    else write('');
  };
  field.addEventListener('input', (e) => { if (!e.isComposing) typed(); });
  field.addEventListener('compositionend', typed);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(timer);
    write(field.value.trim());
    to.click();
  });
  if (field.value) typed(); // what a browser kept from before a reload

  card.addEventListener('click', (e) => {
    if (e.target.closest('form, a') || getSelection()?.toString()) return;
    const over = card.classList.toggle('over');
    front.inert = over;
    picture.inert = !over;
    (over ? picture : q('.pc-turn', front)).focus({ preventScroll: true });
  });
}
