// ─── Favorite things as HTML: the shelves and the links at the top ───
//
// Used in the browser (favorites.js) and by the build (scripts/build.mjs), which puts the
// shelves in the page so the covers start loading with it.

import { esc, safeUrl } from './util.js';

const SHAPE = {
  book: 'tall', film: 'tall', tv: 'tall', doc: 'tall', game: 'tall',
  album: 'square', song: 'square', podcast: 'square', thing: 'square', app: 'icon',
  video: 'wide', article: 'wide', site: 'wide',
};
// The links at the top are short; the menu that pins on phones has room for full names
export const SHORT = { tv: 'TV', documentaries: 'Docs', games: 'Games', videos: 'Talks', websites: 'Sites' };
// My On Repeat on Spotify. Spotify keeps the songs up to date
export const PLAYLIST = '37i9dQZF1EpkYE3fczIg2Z';
const localImg = (src) => (/^\/img\/favorites\/[\w.-]+\.webp$/.test(src ?? '') ? src : '');
// The build adds each cover's color (scripts/build.mjs)
const tone = (color) => (/^#[0-9a-f]{6}$/.test(color ?? '') ? ` style="--tone:${color}"` : '');

// The build puts each shelf's first covers in the page, enough for a full first row at any
// width (12 and the card on phones, at most 8 across on wide screens). The rest come after.
export const BUILT_COVERS = 14;

// The first covers load at once, and the three a phone shows before the other pictures on the page
function cover(item, eager, first) {
  const url = safeUrl(item.url);
  const img = localImg(item.img);
  // A link to a whole list (the Times' 100 best books, say) gets a drawn card, not a cover
  const list = item.list;
  const art = list
    ? `<span class="art list" aria-hidden="true"><span class="n">${esc(list.n)}</span><span class="of">${esc(list.of)}</span><span class="from">${esc(list.from)} list<i class="arrow"></i></span></span>`
    : img
      ? `<span class="art"${tone(item.tone)}><img src="${img}" alt="" loading="${eager ? 'eager' : 'lazy'}"${first ? ' fetchpriority="high"' : ''} decoding="async"></span>`
      : `<span class="art none${item.title.length > 40 ? ' long' : ''}${/\S{10}/.test(item.title) ? ' wordy' : ''}" aria-hidden="true">${esc(item.title)}</span>`;
  const text = `<span class="t">${esc(item.title)}</span>${item.by ? `<span class="by">${esc(item.by)}</span>` : ''}${item.note ? `<span class="note">${esc(item.note)}</span>` : ''}`;
  return url ? `<a class="cover" href="${esc(url)}">${art}${text}</a>` : `<div class="cover">${art}${text}</div>`;
}

const shelfItems = (s) => (s.items ?? []).filter((it) => typeof it?.title === 'string' && it.title);
const shelfId = (s, group) => (group === 'list' ? `next-${s.key}` : s.key);

// A shelf's covers from one place on, for filling in a shelf the build cut short
export const coversFrom = (s, from) => shelfItems(s).slice(from).map((it) => cover(it, false, false)).join('');

// Every shelf with its id, so a page can find each one's section
export const allShelves = (data) => [
  ...(data.favorites ?? []).map((s) => [shelfId(s, 'fav'), s]),
  ...(data.list ?? []).map((s) => [shelfId(s, 'list'), s]),
];

// With a limit, the shelf shows that many covers and says so in data-shown; the page adds the rest
export function shelf(s, group, first, limit = Infinity) {
  const id = shelfId(s, group);
  const items = shelfItems(s);
  const shown = items.slice(0, limit);
  const shape = SHAPE[s.kind] ?? 'tall';
  const h = group === 'list' ? 'h3' : 'h2';
  return `<section class="shelf ${shape}${group === 'list' ? ' later' : ''} s-${esc(s.key)}" data-n="${items.length}"${shown.length < items.length ? ` data-shown="${shown.length}"` : ''} id="${esc(id)}" aria-labelledby="${esc(id)}-h">
<div class="head"><${h} id="${esc(id)}-h">${esc(s.label)}</${h}><button class="all" type="button" aria-expanded="false" aria-controls="${esc(id)}-row" hidden>All ${items.length}</button></div>
<div class="row" id="${esc(id)}-row">${shown.map((it, i) => cover(it, first && i < 4, first && i < 3)).join('')}<button class="rest" type="button" tabindex="-1" aria-hidden="true" hidden>All ${items.length}</button></div>
<button class="fewer" type="button" hidden>Fewer</button>
</section>`;
}

// On repeat is Spotify's player, next to a photo of me listening. Until it's tapped, the player
// is a drawing of Spotify's card, so none of Spotify's page loads for visitors who never play it.
export const SPOTIFY = 'https://open.spotify.com';
const ICON = {
  spotify: '<svg class="sp-logo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#fff"/><path d="M6 8.6q6.5-2 12.4 1.1M6.6 12.2q5.4-1.6 10.4.9M7.2 15.6q4.4-1.2 8.4.8" fill="none" stroke="#202870" stroke-width="1.9" stroke-linecap="round"/></svg>',
  cover: '<svg class="sp-cover" viewBox="0 0 128 128"><rect width="128" height="128" rx="4" fill="#202f72"/><circle cx="9.5" cy="9.5" r="4.5" fill="#fff"/><path d="M48.6 65.9A16 16 0 1 1 65.5 54.1L60.5 65.9A16 16 0 1 0 77.4 54.1" fill="none" stroke="#ed37a3" stroke-width="7"/><text x="5" y="105.5" fill="#fff" font-size="12.5" font-weight="600">On</text><text x="5" y="118" fill="#fff" font-size="12.5" font-weight="600">Repeat</text></svg>',
  controls: '<svg viewBox="0 0 176 30"><g fill="#fff"><path d="M0 8h2.5v14H0zM14 8v14L3.5 15z"/><path d="M46 8h-2.5v14H46zM32 8v14l10.5-7z"/><circle cx="108" cy="15" r="1.8"/><circle cx="115" cy="15" r="1.8"/><circle cx="122" cy="15" r="1.8"/><circle cx="161" cy="15" r="15"/></g><g fill="none" stroke="#fff" stroke-width="2"><circle cx="75" cy="15" r="10"/><path d="M75 10v10M70 15h10"/></g><path d="M156 8.5v13l10-6.5z" fill="#202870"/></svg>',
};

// What the back of the photo shows until a song has played (on-repeat.js)
export const FIRST = { title: 'On repeat', art: ICON.cover.replace('class="sp-cover"', 'role="img" aria-label="The cover of On Repeat"') };

export function onRepeat() {
  return `<section class="songs" id="songs" aria-labelledby="songs-h">
<div class="say"><h2 id="songs-h">On repeat</h2><p><a href="${SPOTIFY}/playlist/${PLAYLIST}">Songs I can’t get enough of right now</a></p></div>
<figure class="me"><img src="/img/music/listening.jpg" alt="Me in headphones, grinning at a song" width="600" height="600" loading="lazy" decoding="async"></figure>
<button class="sp" type="button" aria-label="Play On Repeat · Spotify"><span aria-hidden="true">${ICON.cover}${ICON.spotify}<span class="sp-name">On Repeat · Spotify</span><span class="sp-badge">Preview</span><span class="sp-controls">${ICON.controls}</span></span></button>
</section>`;
}

// Every shelf, with On repeat before the albums, then the list of things still to try
export function shelvesHTML(data, limit) {
  const favs = data.favorites ?? [];
  const list = data.list ?? [];
  return favs.map((s, i) => (s.key === 'albums' ? onRepeat() : '') + shelf(s, 'fav', i === 0, limit)).join('')
    + (list.length ? `<div class="listhead" id="list"><h2>On my <em>list</em></h2></div>${list.map((s) => shelf(s, 'list', false, limit)).join('')}` : '');
}

// The links at the top: [id, name, short name]
export function navItems(data) {
  const favs = data.favorites ?? [];
  const list = data.list ?? [];
  return favs.flatMap((s) => [...(s.key === 'albums' ? [['songs', 'On repeat', 'Songs']] : []), [s.key, s.label, SHORT[s.key] ?? s.label]])
    .concat(list.length ? [['list', 'On my list', 'List']] : []);
}

export const navHTML = (items) => items.map(([key, , short]) => `<a href="#${esc(key)}">${esc(short)}</a>`).join('');

