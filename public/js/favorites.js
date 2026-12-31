// ─── Favorite things: cover shelves drawn from /data/favorites.json ───

import { initHeader } from './page-header.js';
import { q, externalLinks, scrollLinks } from './util.js';
import { SPOTIFY, PLAYLIST, FIRST, shelvesHTML, navItems, navHTML, allShelves, coversFrom } from './favorites-html.js';

// On phones a shelf is a row you swipe, ending after this many covers in a card that opens the rest
const ROW = 12;
const phone = matchMedia('(max-width: 44.375em)');

// A song's name and cover, straight from Spotify. Only asked for once one is playing
const songs = new Map();
function look(id) {
  if (!songs.has(id)) {
    const asked = fetch(`${SPOTIFY}/oembed?url=${encodeURIComponent(`${SPOTIFY}/track/${id}`)}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
      .then((d) => (d.title ? { title: d.title, cover: d.thumbnail_url } : Promise.reject(new Error('no title'))));
    asked.catch(() => songs.delete(id)); // the next update asks again
    songs.set(id, asked);
  }
  return songs.get(id);
}

// On repeat. One tap swaps the drawing for Spotify's player and asks it to play. If the browser
// blocks the sound, the player shows its own play button. The player reports about once a second
// while a song plays, and the photo sways to that until it pauses or goes quiet. The button on
// the back of the photo plays and pauses it too. Safari only allows sound right after a tap, so
// the player is brought in as the photo turns over, to be there by the time the button is pressed.
function initSongs() {
  const section = q('#songs');
  let frame, ready = false, begun = false, want = false, last, quiet;
  const say = (command) => frame.contentWindow.postMessage({ command }, SPOTIFY);
  function press(play) {
    want = play;
    if (!frame) { if (play) load(); }
    else if (ready) say(play ? (begun ? 'resume' : 'play') : 'pause');
  }
  function load() {
    const button = section.querySelector('.sp');
    frame = document.createElement('iframe');
    frame.src = `${SPOTIFY}/embed/playlist/${PLAYLIST}`;
    frame.title = 'On repeat, on Spotify';
    frame.height = '152';
    frame.allow = 'autoplay; encrypted-media; clipboard-write; fullscreen';
    const keyboard = button.matches(':focus-visible');
    button.replaceWith(frame);
    if (keyboard) frame.focus();
  }
  function tell(update) {
    last = update;
    section.classList.toggle('playing', last.playing);
    section.dispatchEvent(new CustomEvent('songs:update', { detail: last }));
  }
  addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== SPOTIFY) return;
    if (e.data?.type === 'ready' && !ready) {
      ready = true;
      say('load_complete_ack');
      if (want) say('play');
    }
    if (e.data?.type !== 'playback_update') return;
    const { isPaused, position = 0, duration = 0, playingURI = '' } = e.data.payload ?? {};
    const playing = isPaused === false;
    begun ||= playing;
    clearTimeout(quiet);
    tell({ playing, position, duration, song: /^spotify:track:(\w+)$/.exec(playingURI)?.[1] ?? '' });
    if (playing) quiet = setTimeout(() => tell({ ...last, playing: false }), 4000);
  });
  section.querySelector('.sp').addEventListener('click', () => press(true));
  // What moves the photo waits until it's nearly in view
  new IntersectionObserver(([entry], seen) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    import('./on-repeat.js').then(({ mount }) => {
      mount(section, { look, first: FIRST, press, turned: () => { if (!frame) { want = false; load(); } } });
      if (last) tell(last);
    }).catch(() => { /* the photo stays as it is, and the player works without it */ });
  }, { rootMargin: '600px 0px' }).observe(section);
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

// A row's later covers load as soon as someone touches it, scrolls it or tabs into it
function swiped(e) {
  e.target.closest?.('.shelf')?.classList.add('swiped');
}

function toggle(section, fromKeyboard) {
  const opening = !section.classList.contains('open');
  section.querySelector('.oops')?.remove();
  // The rest of the covers may still be on their way. If they don't come, fold it back and say so
  if (opening && section.dataset.shown) {
    fill(section).catch(() => {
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
  for (const type of ['touchstart', 'pointerdown', 'scroll', 'focusin']) q('#shelves').addEventListener(type, swiped, { passive: true, capture: true });
  addEventListener('resize', layout);
  q('#shelves').addEventListener('click', (e) => {
    const button = e.target.closest('.all, .rest, .fewer');
    if (button) toggle(button.closest('.shelf'), e.detail === 0);
  });
  if (q('#songs')) initSongs();
  initNav();
  // Arriving from a link like /favorites#games: the shelf exists only now
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

let asked = null;
const loadData = () => asked ??= fetch('/data/favorites.json')
  .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
  // One request however many ask. A failed one is asked again the next time a shelf opens
  .catch((err) => { asked = null; throw err; });

// The built page has each shelf's first covers. The rest of a shelf goes in when it's opened,
// after anything already showing, so nothing moves and the other shelves cost nothing
async function fill(section) {
  const data = await loadData(), from = Number(section.dataset.shown);
  if (!from) return;
  const rest = document.createElement('template');
  rest.innerHTML = coversFrom(new Map(allShelves(data)).get(section.id), from);
  externalLinks(rest.content);
  section.querySelector('.rest').before(rest.content);
  delete section.dataset.shown;
  layout();
}

initHeader();
if (q('#shelves').hasAttribute('data-built')) {
  render();
  // The list is on its way by the time a shelf's button is pressed
  const near = (e) => { if (e.target.closest?.('.all, .rest')) loadData().catch(() => { /* asked again on the press */ }); };
  for (const type of ['pointerover', 'touchstart', 'focusin']) q('#shelves').addEventListener(type, near, { passive: true });
} else loadData()
  .then(render)
  .catch(() => {
    q('#shelves').removeAttribute('aria-busy');
    q('#shelves').innerHTML = '<p class="oops">Could not load my favorite things right now. Try again in a bit.</p>';
  });
