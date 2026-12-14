// ─── Favorite things: cover shelves drawn from /data/favorites.json ───

import { initTheme, toggleTheme } from './theme.js';
import { q, esc, safeUrl, ICONS, externalLinks } from './util.js';

const SHAPE = {
  book: 'tall', film: 'tall', tv: 'tall', doc: 'tall', game: 'tall',
  album: 'square', song: 'square', podcast: 'square', thing: 'square', app: 'icon',
  video: 'wide', article: 'wide',
};
// Long shelves show two rows until you ask for the rest (on wide screens; phones scroll).
// Only worth it when it hides a good few: a 13-item shelf just shows all 13.
const FOLD = 10;
const FOLD_OVER = 15;
const localImg = (src) => (/^\/img\/favorites\/[\w.-]+\.webp$/.test(src ?? '') ? src : '');

function cover(item, eager) {
  const url = safeUrl(item.url);
  const img = localImg(item.img);
  const art = img
    ? `<span class="art"><img src="${img}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async"></span>`
    : `<span class="art none" aria-hidden="true">${esc(item.title)}</span>`;
  const text = `<span class="t">${esc(item.title)}</span>${item.by ? `<span class="by">${esc(item.by)}</span>` : ''}${item.note ? `<span class="note">${esc(item.note)}</span>` : ''}`;
  return url ? `<a class="cover" href="${esc(url)}">${art}${text}</a>` : `<div class="cover">${art}${text}</div>`;
}

function shelf(s, group, first) {
  const id = group === 'list' ? `next-${s.key}` : s.key;
  const items = s.items.filter((it) => typeof it?.title === 'string' && it.title);
  const long = items.length > FOLD_OVER;
  return `<section class="shelf ${SHAPE[s.kind] ?? 'tall'}${group === 'list' ? ' later' : ''}${long ? ' folded' : ''}" id="${esc(id)}" aria-labelledby="${esc(id)}-h">
<h2 id="${esc(id)}-h">${esc(s.label)}<span class="count">${items.length}</span></h2>
<div class="row">${items.map((it, i) => cover(it, first && i < 6)).join('')}</div>
${long ? `<button class="showall" type="button" aria-expanded="false" aria-controls="${esc(id)}">Show all ${items.length}</button>` : ''}
</section>`;
}

function render(data) {
  const favs = data.favorites ?? [];
  const list = data.list ?? [];
  q('.jump').innerHTML = favs.map((s) => `<a href="#${esc(s.key)}">${esc(s.label.toLowerCase())}</a>`).join('')
    + (list.length ? '<a href="#list">on my list</a>' : '');
  q('#shelves').innerHTML = favs.map((s, i) => shelf(s, 'fav', i === 0)).join('')
    + (list.length ? `<div class="listhead" id="list"><h2>On my <em>list</em></h2><p>Next up, in no particular order.</p></div>${list.map((s) => shelf(s, 'list')).join('')}` : '');
  q('#shelves').removeAttribute('aria-busy');
  externalLinks(q('#shelves'));
  q('#shelves').addEventListener('click', (e) => {
    const button = e.target.closest('.showall');
    if (!button) return;
    const section = button.closest('.shelf');
    const open = section.classList.toggle('folded') === false;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Show fewer' : `Show all ${section.querySelectorAll('.cover').length}`;
    if (!open) section.scrollIntoView({ block: 'nearest' });
  });
  // Arriving from a link like /favorites#games: the shelf exists only now
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

function initHeader() {
  const button = q('header .mode');
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    button.innerHTML = dark ? ICONS.sun : ICONS.moon;
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  button.addEventListener('click', toggleTheme);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
  const time = q('header .clock time');
  const tick = () => {
    const now = new Date();
    time.textContent = now.toLocaleTimeString('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    time.dateTime = now.toISOString();
  };
  tick();
  setInterval(tick, 15000);
}

initTheme();
initHeader();
fetch('/data/favorites.json')
  .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
  .then(render)
  .catch(() => {
    q('#shelves').removeAttribute('aria-busy');
    q('#shelves').innerHTML = '<p class="oops">Could not load my favorite things right now. Try again in a bit.</p>';
  });
