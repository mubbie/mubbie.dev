// ─── Favorite things: cover shelves drawn from /data/favorites.json ───

import { initHeader } from './page-header.js';
import { q, externalLinks, scrollLinks } from './util.js';
import { SPOTIFY, PLAYLIST, shelvesHTML, navItems, navHTML, allShelves, coversFrom } from './favorites-html.js';

// On phones a shelf is a row you swipe, ending after this many covers in a card that opens the rest
const ROW = 12;
const phone = matchMedia('(max-width: 44.375em)');

// One tap swaps the drawing for Spotify's player and asks it to play. If the browser blocks
// the sound, the player shows its own play button.
function loadPlayer(button) {
  const frame = document.createElement('iframe');
  frame.src = `${SPOTIFY}/embed/playlist/${PLAYLIST}`;
  frame.title = 'On repeat, on Spotify';
  frame.height = '152';
  frame.allow = 'autoplay; encrypted-media; clipboard-write; fullscreen';
  const ready = (e) => {
    if (e.source !== frame.contentWindow || e.origin !== SPOTIFY || e.data?.type !== 'ready') return;
    removeEventListener('message', ready);
    frame.contentWindow.postMessage({ command: 'load_complete_ack' }, SPOTIFY);
    frame.contentWindow.postMessage({ command: 'play' }, SPOTIFY);
  };
  addEventListener('message', ready);
  const keyboard = button.matches(':focus-visible');
  button.replaceWith(frame);
  if (keyboard) frame.focus();
}

// Spotify's player reports about once a second while a song plays: dance until it pauses or goes quiet
function initDancing() {
  const section = q('#songs');
  section.querySelector('.sp').addEventListener('click', (e) => loadPlayer(e.currentTarget), { once: true });
  let quiet;
  addEventListener('message', (e) => {
    const player = section.querySelector('iframe');
    if (!player || e.source !== player.contentWindow || e.origin !== SPOTIFY || e.data?.type !== 'playback_update') return;
    const playing = e.data.payload?.isPaused === false;
    section.classList.toggle('playing', playing);
    clearTimeout(quiet);
    if (playing) quiet = setTimeout(() => section.classList.remove('playing'), 4000);
  });
}

// How many covers a shelf shows before "All n": a row's worth on phones, one full grid row above
function foldAt(section) {
  if (section.classList.contains('icon')) return Infinity;
  if (phone.matches) return ROW;
  return Number(getComputedStyle(section.querySelector('.row')).getPropertyValue('--cols')) || 5;
}

// Fold every long shelf to the count for this width, unless it's been opened
function layout() {
  q('#shelves').classList.add('laid');
  for (const section of document.querySelectorAll('.shelf')) {
    const n = Number(section.dataset.n);
    const row = section.querySelector('.row');
    row.style.removeProperty('--cols');
    const at = foldAt(section);
    // a button to show one more cover is clutter, so a shelf just one over shows everything
    const long = n > at + 1;
    const open = long && section.classList.contains('open');
    section.classList.toggle('fold', long && !open);
    // Laid out as a grid, a shelf one cover past full rows takes a column more, so no cover sits alone
    if (!phone.matches && n > at && (open || !long) && n % at === 1) {
      let cols = at + 1;
      while (n % cols === 1) cols++;
      row.style.setProperty('--cols', String(cols));
    }
    section.querySelectorAll('.cover').forEach((c, i) => c.classList.toggle('past', i >= at));
    const all = section.querySelector('.all');
    all.hidden = !long;
    all.textContent = open ? 'Fewer' : `All ${n}`;
    all.setAttribute('aria-expanded', String(open));
    section.querySelector('.rest').hidden = !(long && !open && phone.matches);
    section.querySelector('.fewer').hidden = !open;
  }
}

function toggle(section, fromKeyboard) {
  const opening = !section.classList.contains('open');
  section.querySelector('.oops')?.remove();
  // The rest of the covers may still be on their way. If they don't come, fold it back and say so
  if (opening && section.dataset.shown) {
    fill().catch(() => {
      if (!section.classList.contains('open') || section.querySelector('.oops')) return;
      section.classList.remove('open');
      layout();
      section.querySelector('.row').insertAdjacentHTML('afterend', '<p class="oops" role="status">Could not load the rest right now. Try again in a bit.</p>');
    });
  }
  const at = foldAt(section);
  section.classList.toggle('open', opening);
  layout();
  // Keyboard: carry on from the first cover that just appeared, rather than skipping past them
  if (opening && fromKeyboard) section.querySelectorAll('.cover')[at]?.focus();
  if (!opening) {
    section.scrollIntoView({ block: 'start' });
    section.querySelector('.all').focus({ preventScroll: true });
  }
}

// Every shelf linked at the top, in one row that sticks as you scroll and marks the shelf you're on.
// On phones the row slides sideways, so it keeps that link on screen.
function initNav() {
  const jump = q('.jump');
  scrollLinks(jump);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Mark the shelf you're on, the last one whose top has passed under the links
  const marks = [...document.querySelectorAll('.shelf:not(.later), .songs, .listhead')];
  let current = null;
  let queued = false;
  const mark = () => {
    queued = false;
    const line = Math.min(140, innerHeight / 3);
    let key = marks[0].id;
    for (const el of marks) if (el.getBoundingClientRect().top <= line) key = el.id;
    if (key === current) return;
    current = key;
    for (const a of jump.querySelectorAll('a')) {
      if (a.hash.slice(1) === key) {
        a.setAttribute('aria-current', 'true');
        // Slide the row, never the page, so the link stays in view
        if (jump.scrollWidth > jump.clientWidth) {
          const pad = parseFloat(getComputedStyle(jump).paddingLeft) || 0;
          jump.scrollTo({ left: a.offsetLeft - pad, behavior: calm.matches ? 'auto' : 'smooth' });
        }
      } else a.removeAttribute('aria-current');
    }
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  mark();
}

// The shelves' behaviour. The build has usually put them in the page already (data-built);
// otherwise they're drawn from the data first.
function render(data) {
  if (data) {
    q('#shelves').innerHTML = shelvesHTML(data);
    q('.jump').innerHTML = navHTML(navItems(data));
  }
  q('#shelves').removeAttribute('aria-busy');
  externalLinks(q('#shelves'));
  layout();
  phone.addEventListener('change', layout);
  addEventListener('resize', layout);
  q('#shelves').addEventListener('click', (e) => {
    const button = e.target.closest('.all, .rest, .fewer');
    if (button) toggle(button.closest('.shelf'), e.detail === 0);
  });
  if (q('#songs')) initDancing();
  initNav();
  // Arriving from a link like /favorites#games: the shelf exists only now
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

const loadData = () => fetch('/data/favorites.json')
  .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))));

// The built page has each shelf's first covers. The rest go in once the page has loaded,
// after anything already showing, so nothing moves and an open shelf stays open.
function fillShelves(data) {
  for (const [id, s] of allShelves(data)) {
    const section = document.getElementById(id);
    const from = Number(section?.dataset.shown);
    if (!from) continue;
    const rest = document.createElement('template');
    rest.innerHTML = coversFrom(s, from);
    externalLinks(rest.content);
    section.querySelector('.rest').before(rest.content);
    delete section.dataset.shown;
  }
  layout();
}

// One request however many ask. A failed one is asked again the next time a shelf opens
let filling = null;
function fill() {
  filling ??= loadData().then(fillShelves).catch((err) => { filling = null; throw err; });
  return filling;
}

initHeader();
if (q('#shelves').hasAttribute('data-built')) {
  render();
  if (q('#shelves [data-shown]')) {
    const later = () => fill().catch(() => {});
    if (document.readyState === 'complete') later();
    else addEventListener('load', later, { once: true });
  }
} else loadData()
  .then(render)
  .catch(() => {
    q('#shelves').removeAttribute('aria-busy');
    q('#shelves').innerHTML = '<p class="oops">Could not load my favorite things right now. Try again in a bit.</p>';
  });
