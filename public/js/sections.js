// ─── Sections drawn from data: writing, lately, the bucket list, the tool dock ───
//
// Each section's heading and links are in the HTML; rows are added after the heading.
// A bad row is skipped, a failed fetch leaves a short note, and nothing here can stop
// another section from rendering.

import { q, qa, esc, safeUrl, postDate, externalLinks } from './util.js';
import { fetchJSON } from './dom.js';

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const list = (data) => (Array.isArray(data) ? data.filter((x) => x && typeof x === 'object') : []);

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

export function renderWriting(posts) {
  const rows = list(posts)
    .filter((p) => isText(p.title) && safeUrl(p.canonical_url))
    .slice(0, 5)
    .map((p) => {
      const date = postDate(p.post_date);
      // Substack gives a word count; read at 250 words a minute, as the terminal does
      const words = Number(p.wordcount);
      const read = words > 0 ? `<span class="read">${Math.max(1, Math.round(words / 250))} min read</span>` : '';
      const meta = [date ? `<time datetime="${esc(p.post_date.slice(0, 10))}">${esc(date)}</time>` : '', read].filter(Boolean).join(' · ');
      return `<a class="post writing-item" href="${esc(safeUrl(p.canonical_url))}"><h3>${esc(p.title.trim())}</h3><div class="meta">${meta}</div></a>`;
    });
  if (!rows.length) throw new Error('no posts');
  fill('writing', rows.join(''));
}

export function renderLately(items) {
  const rows = list(items)
    .filter((x) => isText(x.label) && isText(x.value))
    .map((x) => {
      const url = safeUrl(x.url);
      return `<div class="now currently-item"><small class="currently-label">${esc(x.label)}</small><a class="currently-value"${url ? ` href="${esc(url)}"` : ''}>${esc(x.value)}</a></div>`;
    });
  if (!rows.length) throw new Error('nothing lately');
  fill('currently', rows.join(''));
}

function tick(x) {
  const text = x.done ? `<s>${esc(x.item)}</s>` : esc(x.item);
  const note = isText(x.note) ? `<small class="bucket-note">${esc(x.note)}</small>` : '';
  return `<div class="tick bucket-item${x.done ? ' done' : ''}"><span>${x.done ? '✓' : '○'}</span><div><span class="bucket-text">${text}</span>${note}</div></div>`;
}

// Featured items (numbered in the data) show first; the rest fold away
export function renderBucket(items) {
  const all = list(items).filter((x) => isText(x.item));
  if (!all.length) throw new Error('empty bucket list');
  let featured = all.filter((x) => Number(x.featured) > 0).sort((a, b) => a.featured - b.featured);
  if (!featured.length) featured = all.slice(0, 5);
  const rest = all.filter((x) => !featured.includes(x));
  const more = rest.length ? `<details><summary>The rest of the list</summary>${rest.map(tick).join('')}</details>` : '';
  fill('bucketlist', featured.map(tick).join('') + more);
}

export function renderDock(tools) {
  const apps = list(tools).filter((t) => isText(t.name) && safeUrl(t.url));
  const dock = q('#tools .dock');
  if (!dock || !apps.length) throw new Error('no tools');
  dock.innerHTML = apps.map((t) => {
    const src = /^img\/tools\/[\w.-]+\.(png|webp|svg)$/.test(t.icon) ? `/${t.icon}` : '';
    return `<a class="dock-item" aria-label="${esc(t.name)}" data-note="${esc(t.note || '')}" href="${esc(safeUrl(t.url))}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async"><span class="dock-label">${esc(t.name)}</span></a>`;
  }).join('');
  externalLinks(dock);
  setupDock(dock, apps);
}

// Hover or focus shows what an app is for. A tap opens it
function setupDock(dock, apps) {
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
    const { name, note } = apps[i];
    reason.textContent = [name, note].filter(Boolean).join(' · ');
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

export function initSections() {
  const load = (url, render, id, message) =>
    fetchJSON(url).then(render).catch((err) => {
      console.warn(`${id}:`, err);
      fail(id, message);
    });
  return [
    load('/api/posts?limit=5', renderWriting, 'writing', 'Could not load posts right now.'),
    load('/data/currently.json', renderLately, 'currently', 'Could not load Lately right now.'),
    load('/data/bucketlist.json', renderBucket, 'bucketlist', 'Could not load the bucket list right now.'),
    load('/data/uses.json', renderDock, 'tools', 'Could not load my tools right now.'),
  ];
}

// Arriving from a link like /#bucketlist, the browser jumps before the sections above it fill
// in, and they push the target down. Land on it again once they have, unless the visitor has
// already scrolled.
export function landOnHash(loads) {
  const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;
  let moved = false;
  const stop = () => { moved = true; };
  for (const type of ['wheel', 'touchmove', 'keydown']) addEventListener(type, stop, { once: true, passive: true });
  Promise.allSettled(loads).then(() => requestAnimationFrame(() => {
    if (!moved) target.scrollIntoView({ block: 'start' });
  }));
}
