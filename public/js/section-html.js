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
    .slice(0, 5)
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

// What a month's plan says I'm reading: its first book. After the plan runs out, the last one stays.
export function plannedBook(books, month) {
  return list(books).filter((b) => isText(b.title) && b.month <= month).at(-1) ?? null;
}

// "plan": true on a row takes its value from the reading plan (plan.json), and carries the
// months still to come so the page can move on without a new build. Its own value is the fallback.
function followPlan(x, books) {
  const month = seattleDay(new Date().toISOString()).slice(0, 7);
  const now = x.plan === true && plannedBook(books, month);
  if (!now) return { ...x, months: '' };
  const next = list(books).filter((b) => b.month >= now.month);
  return { ...x, value: now.title, url: now.url, months: ` data-books="${esc(JSON.stringify(next))}"` };
}

export function latelyRows(items, books = []) {
  const rows = list(items)
    .filter((x) => isText(x.label) && isText(x.value))
    .map((x) => followPlan(x, books))
    .map((x) => {
      const url = safeUrl(x.url);
      return `<div class="now currently-item"${x.months}><small class="currently-label">${esc(x.label)}</small><a class="currently-value"${url ? ` href="${esc(url)}"` : ''}>${esc(x.value)}</a></div>`;
    });
  if (!rows.length) throw new Error('nothing lately');
  return rows.join('');
}

function tick(x) {
  const text = x.done ? `<s>${esc(x.item)}</s>` : esc(x.item);
  const note = isText(x.note) ? `<small class="bucket-note">${esc(x.note)}</small>` : '';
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
