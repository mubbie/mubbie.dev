// ─── Favorite things: cover shelves drawn from /data/favorites.json ───

import { initHeader } from './page-header.js';
import { q, esc, safeUrl, externalLinks } from './util.js';

const SHAPE = {
  book: 'tall', film: 'tall', tv: 'tall', doc: 'tall', game: 'tall',
  album: 'square', song: 'square', podcast: 'square', thing: 'square', app: 'icon',
  video: 'wide', article: 'wide',
};
// The links at the top are short; the menu that pins on phones has room for full names
const SHORT = { tv: 'tv', documentaries: 'docs', games: 'games', videos: 'talks' };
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
    ? `<span class="art list" aria-hidden="true"><span class="n">${esc(list.n)}</span><span class="of">${esc(list.of)}</span><span class="from">${esc(list.from)} list ↗</span></span>`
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

// On repeat: Spotify's own player, loaded as you get near it, next to Officecat and me.
// The drawing is there twice, cut in two, so we can each dance our own moves.
function onRepeat() {
  const drawing = '<img src="/img/scenes/dancing-480.webp" width="480" height="480" alt="" loading="lazy" decoding="async">';
  return `<section class="songs" id="songs" aria-labelledby="songs-h">
<div class="say"><h2 id="songs-h">On repeat</h2><p><a href="https://open.spotify.com/playlist/${PLAYLIST}">Songs I can’t get enough of right now</a></p></div>
<div class="dancers" role="img" aria-label="Mubbie and Officecat dancing"><span>${drawing}</span><span>${drawing}</span></div>
<iframe src="https://open.spotify.com/embed/playlist/${PLAYLIST}" title="On repeat, on Spotify" height="152" loading="lazy" allow="autoplay; encrypted-media; clipboard-write; fullscreen"></iframe>
</section>`;
}

// Spotify's player reports about once a second while a song plays: dance until it pauses or goes quiet
function initDancing() {
  const section = q('#songs');
  const player = section.querySelector('iframe');
  let quiet;
  addEventListener('message', (e) => {
    if (e.source !== player.contentWindow || e.origin !== 'https://open.spotify.com' || e.data?.type !== 'playback_update') return;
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
    const at = foldAt(section);
    const long = n > at;
    const open = long && section.classList.contains('open');
    section.classList.toggle('fold', long && !open);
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

// Every shelf linked at the top. On phones, once those links scroll away, a bar pins to the top
// with the shelf you're on and a menu of all of them.
function initNav(items) {
  q('.jump').innerHTML = items.map(([key, , short]) => `<a href="#${esc(key)}">${esc(short)}</a>`).join('');
  const bar = document.createElement('nav');
  bar.className = 'pinbar';
  bar.setAttribute('aria-label', 'Shelf menu');
  bar.innerHTML = `<button class="pinbtn" type="button" aria-expanded="false" aria-controls="pinmenu"><span class="cur">${esc(items[0][1])}</span><span class="chev">All shelves</span></button>
<div class="pinmenu" id="pinmenu" hidden>${items.map(([key, label]) => `<a href="#${esc(key)}">${esc(label)}</a>`).join('')}</div>`;
  q('main').before(bar);
  const button = bar.querySelector('.pinbtn');
  const menu = bar.querySelector('.pinmenu');
  const setOpen = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    bar.classList.toggle('open', open);
  };
  button.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => e.target.closest('a') && setOpen(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setOpen(false); button.focus(); }
  });
  document.addEventListener('click', (e) => !bar.contains(e.target) && setOpen(false));
  bar.addEventListener('focusout', (e) => !bar.contains(e.relatedTarget) && setOpen(false));

  new IntersectionObserver(([e]) => {
    const on = !e.isIntersecting && e.boundingClientRect.top < 0;
    bar.classList.toggle('on', on);
    bar.inert = !on;
    if (!on) setOpen(false);
  }).observe(q('.jump'));

  // Mark the shelf you're on, in the links and the bar: the last one whose top has passed under the bar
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
    for (const a of document.querySelectorAll('.jump a, .pinmenu a')) {
      if (a.hash.slice(1) === key) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    bar.querySelector('.cur').textContent = items.find(([k]) => k === key)?.[1] ?? '';
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  mark();
}

function render(data) {
  const favs = data.favorites ?? [];
  const list = data.list ?? [];
  q('#shelves').innerHTML = favs.map((s, i) => (s.key === 'albums' ? onRepeat() : '') + shelf(s, 'fav', i === 0)).join('')
    + (list.length ? `<div class="listhead" id="list"><h2>On my <em>list</em></h2><p>Next up, in no particular order.</p></div>${list.map((s) => shelf(s, 'list')).join('')}` : '');
  q('#shelves').removeAttribute('aria-busy');
  externalLinks(q('#shelves'));
  layout();
  phone.addEventListener('change', layout);
  addEventListener('resize', layout);
  q('#shelves').addEventListener('click', (e) => {
    const button = e.target.closest('.all, .rest, .fewer');
    if (button) toggle(button.closest('.shelf'), e.detail === 0);
  });
  const songs = q('#songs') ? [['songs', 'On repeat', 'songs']] : [];
  if (songs.length) initDancing();
  initNav(favs.flatMap((s) => [...(s.key === 'albums' ? songs : []), [s.key, s.label, SHORT[s.key] ?? s.label.toLowerCase()]])
    .concat(list.length ? [['list', 'On my list', 'list']] : []));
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
