// ─── The rows of the home sections, as HTML ───
//
// Used in the browser (sections.js) and by the build (scripts/build.mjs), which puts them
// in the page so they show with the first paint. A bad row is skipped; an empty list throws.

import { esc, safeUrl, postDate, seattleDay } from './util.js';

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const list = (data) => (Array.isArray(data) ? data.filter((x) => x && typeof x === 'object') : []);

export function writingRows(posts) {
  const rows = list(posts)
    .filter((p) => isText(p.title) && safeUrl(p.canonical_url))
    .slice(0, 6) // as many as there are projects beside them
    .map((p) => {
      const date = postDate(p.post_date);
      // Substack gives a word count; read at 250 words a minute, as the terminal does
      const words = Number(p.wordcount);
      const read = words > 0 ? `<span class="read">${Math.max(1, Math.round(words / 250))} min read</span>` : '';
      const meta = [date ? `<time datetime="${esc(seattleDay(p.post_date))}">${esc(date)}</time>` : '', read].filter(Boolean).join(' · ');
      return `<a class="post writing-item" href="${esc(safeUrl(p.canonical_url))}"><h3>${esc(p.title.trim())}</h3><div class="meta">${meta}</div></a>`;
    });
  if (!rows.length) throw new Error('no posts');
  return rows.join('');
}

export function latelyRows(items) {
  const rows = list(items)
    .filter((x) => isText(x.label) && isText(x.value))
    .map((x) => {
      const url = safeUrl(x.url);
      // What it was before, newest first. Tapping the label steps back through it (lately.js)
      const was = list(x.was).filter((w) => isText(w.value) && isText(w.when))
        .map((w) => ({ value: w.value, url: safeUrl(w.url) ?? '', when: w.when }));
      const small = `<small class="currently-label">${esc(x.label)}</small>`;
      const label = was.length ? `<button class="back" type="button">${small}<em></em></button>` : small;
      return `<div class="now currently-item"${was.length ? ` data-was="${esc(JSON.stringify(was))}"` : ''}>${label}<a class="currently-value"${was.length ? ' aria-live="polite"' : ''}${url ? ` href="${esc(url)}"` : ''}>${esc(x.value)}</a></div>`;
    });
  if (!rows.length) throw new Error('nothing lately');
  return rows.join('');
}

function tick(x) {
  const text = x.done ? `<s>${esc(x.item)}</s>` : esc(x.item);
  const words = isText(x.note) ? `<small class="bucket-note">${esc(x.note)}</small>` : '';
  // A note with a photo behind it is a button (snap.js)
  const photo = words && /^\/img\/[\w/-]+\.webp$/.test(x.photo) ? x.photo : '';
  const note = photo ? `<button class="snap" type="button" aria-expanded="false" data-photo="${esc(photo)}" data-alt="${esc(x.alt)}">${words}</button>` : words;
  return `<div class="tick bucket-item${x.done ? ' done' : ''}"><span aria-hidden="true">${x.done ? '✓' : '○'}</span><div><i class="sr-only">${x.done ? 'Done:' : 'Not yet:'} </i><span class="bucket-text">${text}</span>${note}</div></div>`;
}

// Featured items (numbered in the data) show first; the rest fold away
export function bucketRows(items) {
  const all = list(items).filter((x) => isText(x.item));
  if (!all.length) throw new Error('empty bucket list');
  let featured = all.filter((x) => Number(x.featured) > 0).sort((a, b) => a.featured - b.featured);
  if (!featured.length) featured = all.slice(0, 5);
  const rest = all.filter((x) => !featured.includes(x));
  const more = rest.length ? `<details><summary>The rest of the list</summary>${rest.map(tick).join('')}</details>` : '';
  return featured.map(tick).join('') + more;
}

export function dockItems(tools) {
  const apps = list(tools).filter((t) => isText(t.name) && safeUrl(t.url));
  if (!apps.length) throw new Error('no tools');
  return apps.map((t) => {
    const src = /^img\/tools\/[\w.-]+\.(png|webp|svg)$/.test(t.icon) ? `/${t.icon}` : '';
    return `<a class="dock-item" aria-label="${esc(t.name)}" data-note="${esc(t.note || '')}" href="${esc(safeUrl(t.url))}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" width="128" height="128"><span class="dock-label">${esc(t.name)}</span></a>`;
  }).join('');
}
