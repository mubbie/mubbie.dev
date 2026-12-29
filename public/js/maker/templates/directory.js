import { html, raw } from '../html.js';
import { clock, deck, find, hello, photo } from '../parts.js';

const yearNum = (s) => {
  const m = String(s ?? '').match(/\d{4}/g);
  return m ? Number(m[m.length - 1]) : 0;
};
const pad = (n, width = 2) => String(n).padStart(width, '0');

function gather(me) {
  const items = [];
  for (const r of me.work) items.push({ kind: 'work', label: me.words.work, name: r.name, note: [r.about, r.after].filter(Boolean).join(' '), year: r.year, sort: yearNum(r.year), href: r.href });
  for (const r of me.made) items.push({ kind: 'made', label: me.words.made, name: r.name, note: r.about, year: r.year, sort: yearNum(r.year), href: r.href });
  for (const r of me.writing) items.push({ kind: 'writing', label: me.words.writing, name: r.name, note: r.text[0] ?? '', year: (r.date || '').slice(0, 4), sort: yearNum(r.date), href: r.href });
  for (const r of me.jobs) items.push({ kind: 'jobs', label: me.words.jobs, name: [r.name, r.where].filter(Boolean).join(', '), note: r.better, year: r.years, sort: yearNum(r.years), href: '' });
  for (const l of me.links) items.push({ kind: 'links', label: me.words.find, name: l.name, note: l.kind === 'web' ? l.href.replace(/^https?:\/\//, '').replace(/\/$/, '') : '', year: '', sort: 0, href: l.href });
  return items.map((item, i) => ({ ...item, seq: i })).sort((a, b) => (b.sort - a.sort) || (a.seq - b.seq));
}

export default {
  id: 'index', name: 'Index', says: 'A numbered Swiss directory of everything you have done, by year or kind.',
  asks: ['work', 'made', 'writing', 'jobs', 'hellos', 'deck'],
  style: { palette: 'blueprint', type: 'ledger', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['index'],
  page: (me) => {
    const entries = gather(me);
    const kinds = [...new Map(entries.map((e) => [e.kind, e.label])).entries()];
    const width = Math.max(2, String(entries.length).length);
    const long = me.name.length > 22;
    const soloIntro = entries.length === 0 && (me.days || me.own);
    return html`
<main>
<header class="mast${!entries.length && !soloIntro ? ' bare' : ''}">
<div class="id">
${hello(me)}
<h1${long && raw(' class="long"')}>${me.name}</h1>
</div>
${(!soloIntro && (me.days || me.own || me.photo)) && html`<div class="col">
<div class="bio">
${me.days && html`<p class="days">${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
</div>
${photo(me, 'me')}
</div>`}
</header>
${soloIntro && html`<section class="archive" aria-label="${me.name}">
<ol class="dir">
${me.days && html`<li class="row">
<span class="num">01</span>
<div class="body"><p class="title">${me.days}</p></div>
</li>`}
${me.own && html`<li class="row">
<span class="num">${me.days ? '02' : '01'}</span>
<div class="body"><p class="note">${me.own}</p></div>
</li>`}
</ol>
</section>`}
${entries.length > 0 && html`<section class="archive" aria-label="${me.words.work}">
<div class="toolbar">
<span class="tally" data-tally>${pad(entries.length, width)}</span>
${kinds.length > 1 && html`<div class="controls" data-controls>
<div class="sort" role="group" aria-label="${me.words.byYear}">
<button type="button" data-sort="year" aria-pressed="true">${me.words.byYear}</button>
<button type="button" data-sort="kind" aria-pressed="false">${me.words.byKind}</button>
</div>
<div class="filters" role="group" aria-label="${me.words.all}">
<button type="button" data-filter="all" aria-pressed="true">${me.words.all}</button>
${kinds.map(([k, label]) => html`<button type="button" data-filter="${k}" aria-pressed="false">${label}</button>\n`)}
</div>
</div>`}
</div>
<ol class="dir" data-width="${width}">
${entries.map((e, i) => html`<li class="row" data-order="${i}" data-kind="${e.kind}" data-label="${e.label}">
<span class="group-bar" aria-hidden="true"></span>
<span class="num">${pad(i + 1, width)}</span>
<div class="body">
<p class="title">${e.href ? html`<a href="${e.href}">${e.name}</a>` : e.name}</p>
${e.note && html`<p class="note">${e.note}</p>`}
</div>
<span class="meta-inline">
<span class="kind">${e.label}</span>
${e.year && html`<span class="yr">${e.year}</span>`}
</span>
<span class="kind col-kind">${e.label}</span>
<span class="yr col-yr">${e.year || '·'}</span>
</li>
`)}
</ol>
</section>`}
${(me.deck.length > 0 || me.ask || me.links.length > 0 || me.city) && html`<footer class="foot">
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
main { inline-size: min(100% - 2 * var(--gutter), 70rem); margin-inline: auto; padding-block: clamp(2rem, 6vw, 4.5rem) clamp(3rem, 7vw, 5rem); }

.mast { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem 3rem; padding-block: 1.5rem var(--gap); border-block-start: calc(var(--rule) * 2) solid var(--ink); border-block-end: var(--rule) solid var(--ink); }
.mast.bare { padding-block: clamp(2.5rem, 8vw, 5rem); }
@media (min-width: 52rem) {
  .mast { grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr); align-items: start; }
}
.id { min-inline-size: 0; }
.id .hello { display: inline-flex; align-items: center; max-inline-size: 100%; overflow-wrap: anywhere; margin-block-end: 0.35rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1 { font-size: min(var(--display-size), 5rem); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 2.75rem); line-height: 1.08; }
.col { display: flex; flex-wrap: wrap; align-items: start; justify-content: space-between; gap: 1rem 1.5rem; min-inline-size: 0; }
.bio { flex: 1 1 14rem; min-inline-size: 0; display: grid; gap: 0.5rem; }
.days { max-inline-size: 34rem; }
.own { max-inline-size: 34rem; color: var(--soft); }
.me { flex: none; inline-size: clamp(4.5rem, 11vw, 6.25rem); aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

.archive { margin-block-start: calc(var(--gap) * 0.75); }
.toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1.5rem; margin-block-end: 1rem; }
.tally { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--accent); }
.controls { display: none; flex: 1 1 auto; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1.5rem; }
.controls[data-live] { display: flex; }

/* Sort switch: crisp Swiss underlined tabs; filter pills: clean framed tags */
.sort { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; }
.sort button { min-block-size: 2.75rem; padding-inline: 0.25rem; border-block-end: 2px solid transparent; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--soft); transition: color 140ms ease, border-color 140ms ease; }
.sort button[aria-pressed="true"] { color: var(--ink); border-block-end-color: var(--accent); }
@media (hover: hover) { .sort button:hover { color: var(--ink); } }

.filters { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.filters button { min-block-size: 2.75rem; padding-inline: 0.875rem; border: var(--rule) solid var(--line); border-radius: var(--corner); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease; }
.filters button[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: var(--paper); }
@media (hover: hover) { .filters button:not([aria-pressed="true"]):hover { border-color: var(--ink); } }

.dir { border-block-start: var(--rule) solid var(--line); }
.row { position: relative; display: grid; grid-template-columns: 2.75rem minmax(0, 1fr); column-gap: 0.75rem; row-gap: 0.25rem; align-items: baseline; padding-block: var(--row); border-block-end: var(--rule) solid var(--line); }
.row[hidden] { display: none; }
/* Hairline accent sweep across the bottom rule on hover or focus */
.row::after { content: ""; position: absolute; inset-inline: 0; inset-block-end: calc(-1 * var(--rule)); block-size: 2px; background: var(--accent); transform: scaleX(0); transform-origin: 0% 50%; transition: transform 140ms ease; pointer-events: none; }
[dir="rtl"] .row::after { transform-origin: 100% 50%; }
.row:focus-within::after { transform: scaleX(1); }
@media (hover: hover) { .row:hover::after { transform: scaleX(1); } }

.group-bar { display: none; grid-column: 1 / -1; margin-block-end: 0.625rem; padding-block: 0.5rem 0.25rem; border-block-end: var(--rule) solid var(--ink); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); text-transform: uppercase; color: var(--accent); }
.row[data-group-head] .group-bar { display: block; }
.row[data-group-head]:not(:first-child) { padding-block-start: 2rem; }

.num { grid-column: 1; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }
.body { grid-column: 2; min-inline-size: 0; }
.title { font-weight: 500; }
.title a { display: inline; overflow-wrap: anywhere; }
.note { margin-block-start: 0.25rem; color: var(--soft); max-inline-size: 44rem; }

.meta-inline { grid-column: 2; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.875rem; margin-block-start: 0.25rem; }
.col-kind, .col-yr { display: none; }
.kind { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--accent); }
.yr { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

@media (min-width: 48rem) {
  .row { grid-template-columns: 3.25rem minmax(0, 1fr) minmax(7rem, auto) minmax(5rem, 8.5rem); column-gap: 1.5rem; row-gap: 0; }
  .meta-inline { display: none; }
  .col-kind { display: block; grid-column: 3; text-align: start; }
  .col-yr { display: block; grid-column: 4; text-align: end; }
}

.foot { margin-block-start: var(--gap); display: grid; gap: 1.5rem; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem 2rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); margin-block-end: 0.25rem; }
.ask { max-inline-size: 40rem; font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }

@media print {
  .controls { display: none !important; }
  .row[hidden] { display: grid !important; }
  .row::after { display: none; }
}`,
};
