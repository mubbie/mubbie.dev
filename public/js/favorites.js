// ─── Favorite things: cover shelves drawn from /data/favorites.json ───

import { initHeader } from './page-header.js';
import { q, esc, safeUrl, externalLinks, scrollLinks } from './util.js';

const SHAPE = {
  book: 'tall', film: 'tall', tv: 'tall', doc: 'tall', game: 'tall',
  album: 'square', song: 'square', podcast: 'square', thing: 'square', app: 'icon',
  video: 'wide', article: 'wide',
};
// The links at the top are short; the menu that pins on phones has room for full names
const SHORT = { tv: 'TV', documentaries: 'Docs', games: 'Games', videos: 'Talks' };
// On phones a shelf is a row you swipe, ending after this many covers in a card that opens the rest
const ROW = 12;
// My On Repeat on Spotify. Spotify keeps the songs up to date
const PLAYLIST = '37i9dQZF1EpkYE3fczIg2Z';
const phone = matchMedia('(max-width: 710px)');
const localImg = (src) => (/^\/img\/favorites\/[\w.-]+\.webp$/.test(src ?? '') ? src : '');

function cover(item, eager) {
  const url = safeUrl(item.url);
  const img = localImg(item.img);
  // A link to a whole list (the Times' 100 best books, say) gets a drawn card, not a cover
  const list = item.list;
  const art = list
    ? `<span class="art list" aria-hidden="true"><span class="n">${esc(list.n)}</span><span class="of">${esc(list.of)}</span><span class="from">${esc(list.from)} list<i class="arrow"></i></span></span>`
    : img
      ? `<span class="art"><img src="${img}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async"></span>`
      : `<span class="art none" aria-hidden="true">${esc(item.title)}</span>`;
  // A title card already shows the title, so the one below it is for screen readers only
  const text = `<span class="t${img || list ? '' : ' dup'}">${esc(item.title)}</span>${item.by ? `<span class="by">${esc(item.by)}</span>` : ''}${item.note ? `<span class="note">${esc(item.note)}</span>` : ''}`;
  return url ? `<a class="cover" href="${esc(url)}">${art}${text}</a>` : `<div class="cover">${art}${text}</div>`;
}

function shelf(s, group, first) {
  const id = group === 'list' ? `next-${s.key}` : s.key;
  const items = s.items.filter((it) => typeof it?.title === 'string' && it.title);
  const shape = SHAPE[s.kind] ?? 'tall';
  const h = group === 'list' ? 'h3' : 'h2';
  return `<section class="shelf ${shape}${group === 'list' ? ' later' : ''} s-${esc(s.key)}" data-n="${items.length}" id="${esc(id)}" aria-labelledby="${esc(id)}-h">
<div class="head"><${h} id="${esc(id)}-h">${esc(s.label)}</${h}><button class="all" type="button" aria-expanded="false" aria-controls="${esc(id)}-row" hidden>All ${items.length}</button></div>
<div class="row" id="${esc(id)}-row">${items.map((it, i) => cover(it, first && i < 4)).join('')}<button class="rest" type="button" tabindex="-1" aria-hidden="true" hidden>All ${items.length}</button></div>
<button class="fewer" type="button" hidden>Fewer</button>
</section>`;
}

// On repeat is Spotify's player, next to a photo of me listening. Until it's tapped, the player
// is a drawing of Spotify's card, so none of Spotify's page loads for visitors who never play it.
const SPOTIFY = 'https://open.spotify.com';
const ICON = {
  spotify: '<svg class="sp-logo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#fff"/><path d="M6 8.6q6.5-2 12.4 1.1M6.6 12.2q5.4-1.6 10.4.9M7.2 15.6q4.4-1.2 8.4.8" fill="none" stroke="#202870" stroke-width="1.9" stroke-linecap="round"/></svg>',
  cover: '<svg class="sp-cover" viewBox="0 0 128 128"><rect width="128" height="128" rx="4" fill="#202f72"/><circle cx="9.5" cy="9.5" r="4.5" fill="#fff"/><path d="M48.6 65.9A16 16 0 1 1 65.5 54.1L60.5 65.9A16 16 0 1 0 77.4 54.1" fill="none" stroke="#ed37a3" stroke-width="7"/><text x="5" y="105.5" fill="#fff" font-size="12.5" font-weight="600">On</text><text x="5" y="118" fill="#fff" font-size="12.5" font-weight="600">Repeat</text></svg>',
  controls: '<svg viewBox="0 0 176 30"><g fill="#fff"><path d="M0 8h2.5v14H0zM14 8v14L3.5 15z"/><path d="M46 8h-2.5v14H46zM32 8v14l10.5-7z"/><circle cx="108" cy="15" r="1.8"/><circle cx="115" cy="15" r="1.8"/><circle cx="122" cy="15" r="1.8"/><circle cx="161" cy="15" r="15"/></g><g fill="none" stroke="#fff" stroke-width="2"><circle cx="75" cy="15" r="10"/><path d="M75 10v10M70 15h10"/></g><path d="M156 8.5v13l10-6.5z" fill="#202870"/></svg>',
};

function onRepeat() {
  return `<section class="songs" id="songs" aria-labelledby="songs-h">
<div class="say"><h2 id="songs-h">On repeat</h2><p><a href="${SPOTIFY}/playlist/${PLAYLIST}">Songs I can’t get enough of right now</a></p></div>
<figure class="me"><img src="/img/music/listening.jpg" alt="Me in headphones, grinning at a song" width="600" height="600" loading="lazy" decoding="async"></figure>
<button class="sp" type="button" aria-label="Play On repeat, on Spotify"><span aria-hidden="true">${ICON.cover}${ICON.spotify}<span class="sp-name">On Repeat · Spotify</span><span class="sp-badge">Preview</span><span class="sp-controls">${ICON.controls}</span></span></button>
</section>`;
}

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
function initNav(items) {
  const jump = q('.jump');
  jump.innerHTML = items.map(([key, , short]) => `<a href="#${esc(key)}">${esc(short)}</a>`).join('');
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

function render(data) {
  const favs = data.favorites ?? [];
  const list = data.list ?? [];
  q('#shelves').innerHTML = favs.map((s, i) => (s.key === 'albums' ? onRepeat() : '') + shelf(s, 'fav', i === 0)).join('')
    + (list.length ? `<div class="listhead" id="list"><h2>On my <em>list</em></h2></div>${list.map((s) => shelf(s, 'list')).join('')}` : '');
  q('#shelves').removeAttribute('aria-busy');
  externalLinks(q('#shelves'));
  layout();
  phone.addEventListener('change', layout);
  addEventListener('resize', layout);
  q('#shelves').addEventListener('click', (e) => {
    const button = e.target.closest('.all, .rest, .fewer');
    if (button) toggle(button.closest('.shelf'), e.detail === 0);
  });
  const songs = q('#songs') ? [['songs', 'On repeat', 'Songs']] : [];
  if (songs.length) initDancing();
  initNav(favs.flatMap((s) => [...(s.key === 'albums' ? songs : []), [s.key, s.label, SHORT[s.key] ?? s.label]])
    .concat(list.length ? [['list', 'On my list', 'List']] : []));
  // Arriving from a link like /favorites#games: the shelf exists only now
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

initHeader();
fetch('/data/favorites.json')
  .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
  .then(render)
  .catch(() => {
    q('#shelves').removeAttribute('aria-busy');
    q('#shelves').innerHTML = '<p class="oops">Could not load my favorite things right now. Try again in a bit.</p>';
  });
