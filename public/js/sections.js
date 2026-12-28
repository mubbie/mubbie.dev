// ─── Sections drawn from data: writing, lately, the bucket list, the tool dock ───
//
// Each section's heading and links are in the HTML; rows are added after the heading.
// A bad row is skipped, a failed fetch leaves a short note, and nothing here can stop
// another section from rendering.

import { q, qa, externalLinks, safeUrl, seattleDay } from './util.js';
import { fetchJSON } from './dom.js';
import { writingRows, latelyRows, bucketRows, dockItems, plannedBook } from './section-html.js';

function fail(id, message) {
  const section = document.getElementById(id);
  section?.querySelector('.loading')?.remove();
  if (!section || section.querySelector('.section-fallback')) return;
  const note = document.createElement('p');
  note.className = 'section-fallback';
  note.textContent = message;
  section.querySelector('h2')?.after(note);
}

// Insert rows right after the heading, in order, then send outside links to a new tab
function fill(id, html) {
  const section = document.getElementById(id);
  if (!section) return null;
  section.querySelector('.loading')?.remove();
  section.querySelector('h2').insertAdjacentHTML('afterend', html);
  externalLinks(section);
  return section;
}

// stale: the server sent an old list while it asks for a new one
export function renderWriting(posts, stale = false) {
  const html = writingRows(posts);
  const section = document.getElementById('notebook');
  const built = section && [...section.querySelectorAll('.writing-item')];
  // The build put a list in the page. Swap it only if the latest posts differ.
  if (built?.length) {
    const fresh = document.createElement('div');
    fresh.innerHTML = html;
    const key = (rows) => rows.map((a) => `${a.getAttribute('href')} ${a.textContent}`).join('\n');
    const rows = [...fresh.querySelectorAll('.writing-item')];
    if (key(rows) === key(built)) return;
    // An old list never takes away a newer post the build put in
    const newest = (list) => list.map((a) => a.querySelector('time')?.dateTime ?? '').sort().at(-1);
    if (stale && newest(rows) < newest(built)) return;
    built.forEach((a) => a.remove());
  }
  fill('notebook', html);
}

// The build put this month's book in the page; once a new month starts in Seattle, show that one
export function keepBookCurrent(section) {
  const row = section?.querySelector('[data-books]');
  if (!row) return;
  let books;
  try { books = JSON.parse(row.dataset.books); } catch { return; }
  const book = plannedBook(books, seattleDay(new Date().toISOString()).slice(0, 7));
  const value = row.querySelector('.currently-value');
  if (!book || value.textContent === book.title) return;
  value.textContent = book.title;
  const url = safeUrl(book.url);
  const link = value.closest('a');
  if (url) link?.setAttribute('href', url);
  else link?.removeAttribute('href');
}

export const renderLately = (items) => fill('lately', latelyRows(items));
export const renderBucket = (items) => fill('bucketlist', bucketRows(items));

export function renderDock(tools) {
  const dock = q('#tools .dock');
  if (!dock) throw new Error('no dock');
  dock.innerHTML = dockItems(tools);
  externalLinks(dock);
  setupDock(dock);
}

// Hover or focus shows what an app is for. A tap opens it
function setupDock(dock) {
  const links = qa('.dock-item', dock);
  const reason = q('#reason');
  let lastPointer = 'mouse';
  function show(i) {
    // The line under the dock stays empty until an app is hovered or focused
    links.forEach((link, j) => link.classList.toggle('active', j === i));
    if (!reason) return;
    if (i < 0) {
      reason.textContent = '';
      return;
    }
    reason.textContent = [links[i].getAttribute('aria-label'), links[i].dataset.note].filter(Boolean).join(' · ');
  }
  links.forEach((link, i) => {
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') show(i);
    });
    link.addEventListener('focus', () => show(i));
  });
  dock.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
  dock.addEventListener('keydown', () => { lastPointer = 'mouse'; });
  // WebKit fires compatibility mouse-leave events right after a tap; only a real mouse should clear the line
  dock.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && lastPointer === 'mouse') show(-1); });
  dock.addEventListener('focusout', (e) => {
    if (!dock.contains(e.relatedTarget)) show(-1);
  });
  show(-1);
}

// Sections the build already filled (data-built) only need their behaviour. Posts are
// asked for anyway, since a new one can appear between deploys.
export function initSections() {
  const built = (id) => document.getElementById(id)?.hasAttribute('data-built');
  const load = (url, render, id, message) => {
    if (built(id) && id !== 'notebook') {
      const section = document.getElementById(id);
      if (id === 'lately') keepBookCurrent(section);
      externalLinks(section);
      if (id === 'tools') setupDock(q('#tools .dock'));
      return Promise.resolve();
    }
    let stale = false;
    return fetchJSON(url, (res) => { stale = /^STALE/.test(res.headers.get('X-Cache') ?? ''); }).then((data) => render(data, stale)).catch((err) => {
      console.warn(`${id}:`, err);
      // A built list stays as it is when the refresh fails
      if (!built(id)) fail(id, message);
    });
  };
  if (built('notebook')) externalLinks(document.getElementById('notebook'));
  return [
    load('/api/posts?limit=5', renderWriting, 'notebook', 'Could not load posts right now.'),
    load('/data/currently.json', renderLately, 'lately', 'Could not load Lately right now.'),
    load('/data/bucketlist.json', renderBucket, 'bucketlist', 'Could not load the bucket list right now.'),
    load('/data/uses.json', renderDock, 'tools', 'Could not load my tools right now.'),
  ];
}

// Arriving from a link like /#bucketlist, the browser jumps before the sections above it fill
// in, and they push the target down. Land on it again once they have, unless the visitor has
// already scrolled.
export function landOnHash(loads) {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = id && document.getElementById(id);
  if (!target) return;
  // Any sign the visitor went somewhere else (a scroll, a click, a new #link) cancels it
  let moved = false;
  const stop = () => { moved = true; };
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown', 'hashchange']) addEventListener(type, stop, { once: true, passive: true });
  // Dragging the scrollbar sends none of those, so note where the page first comes to rest too
  const at = () => target.getBoundingClientRect().top + scrollY;
  let rest = null;
  let quiet = 0;
  const wait = () => {
    clearTimeout(quiet);
    quiet = setTimeout(() => { rest ??= { y: scrollY, at: at() }; }, 150);
  };
  wait();
  addEventListener('scroll', wait, { passive: true });
  Promise.allSettled(loads).then(() => requestAnimationFrame(() => {
    removeEventListener('scroll', wait);
    clearTimeout(quiet);
    if (moved) return;
    if (rest) {
      // Still there, or on the target, or carried along by the browser when something above grew
      const land = rest.at - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
      const pushed = at() - rest.at;
      if (![rest.y, rest.y + pushed, land, land + pushed].some((y) => Math.abs(scrollY - y) <= 2)) return;
    }
    target.scrollIntoView({ block: 'start' });
  }));
}
