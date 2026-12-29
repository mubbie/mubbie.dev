import { html } from '../html.js';
import { clock, deck, find, intro, named, photo } from '../parts.js';

const year = (s) => s.match(/\d{4}/g)?.at(-1) ?? '';
const pad = (n) => String(n).padStart(2, '0');

function gather(me) {
  const rows = [];
  const add = (kind, r, when, note) => rows.push({
    kind, label: me.words[kind], name: r.name || r.alt || me.words[kind], href: r.href,
    note, when, order: Number(year(when)), photo: r.photo, alt: r.alt,
  });
  for (const r of me.work) add('work', r, r.year, [r.about, r.did, r.after].filter(Boolean).join(' '));
  for (const r of me.made) add('made', r, r.year, r.about);
  for (const r of me.writing) add('writing', r, year(r.date), r.text.join('\n\n'));
  for (const r of me.jobs) add('jobs', { name: [r.name, r.where].filter(Boolean).join(', ') }, r.years, r.better);
  return rows.sort((a, b) => b.order - a.order);
}

export default {
  id: 'index', name: 'Index', says: 'A numbered list of your work and writing sorts by year or kind.',
  asks: ['work', 'made', 'writing', 'jobs', 'photo', 'deck'],
  style: { palette: 'blueprint', type: 'ledger', shape: 'cut', space: 'tight', paper: 'plain' },
  live: ['index'],
  page(me) {
    const rows = gather(me), kinds = [...new Set(rows.map((r) => r.kind))];
    const filters = ['all', ...kinds];
    return html`
<main>
<header>
<h1 class="${me.name.length > 20 ? 'long' : 'name'}">${me.name}</h1>
${photo(me)}
${rows.length > 0 && (me.days || me.own) && html`<div class="bio">
${intro(me)}
</div>`}
</header>
${!rows.length && [me.days, me.own].filter(Boolean).map((line, i) => html`<p class="row">
<span class="num">${pad(i + 1)}</span>
<span>${line}</span>
</p>
`)}
${kinds.length > 1 && html`<div class="tools" hidden>
<div class="filters">
${filters.map((k) => html`<button type="button" data-filter="${k}" aria-pressed="${k === 'all'}">${me.words[k]}</button>\n`)}
</div>
<select aria-label="${me.words.byKind}">
${filters.map((k) => html`<option value="${k}">${me.words[k]}</option>\n`)}
</select>
<div class="sort">
<button type="button" data-sort="year" aria-pressed="true">${me.words.byYear}</button>
<button type="button" data-sort="kind" aria-pressed="false">${me.words.byKind}</button>
</div>
</div>`}
${rows.length > 0 && html`<ol>
${rows.map((r, i) => html`<li class="row" data-order="${i}" data-kind="${r.kind}">
<span class="num" aria-hidden="true">${pad(i + 1)}</span>
<div class="entry">
${r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`}
<h2>${named(r)}</h2>
${r.note && html`<p>${r.note}</p>`}
</div>
<span class="kind">${r.label}</span>
<span class="year">${r.when}</span>
</li>
`)}
</ol>`}
${(me.deck.length > 0 || me.ask || me.links.length > 0 || me.city) && html`<footer>
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
main { max-inline-size: 72rem; margin-inline: auto; padding: var(--gap) var(--gutter); container-type: inline-size; overflow-wrap: anywhere; }
header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 1rem; padding-block: var(--gap); border-block-start: .25rem solid var(--accent); border-block-end: var(--rule) solid var(--ink); }
h1 { font-size: min(5rem, var(--display-size) * 1.3); }
h1.long { font-size: clamp(1.7rem, 5cqi, 3rem); line-height: 1.12; }
.me { inline-size: min(19cqi, 5.5rem); aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); }
.bio { grid-column: 1 / -1; max-inline-size: 38rem; }
.bio p + p { color: var(--soft); margin-block-start: .375rem; }
.tools, .num, .kind, .year, .clock, dt, .find { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); font-variant-numeric: tabular-nums; }
.tools:not([hidden]), .sort, .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.2rem; }
.filters { flex: 1 1 35rem; }
.tools { justify-content: space-between; padding-block: .45rem; border-block-end: var(--rule) solid var(--ink); }
.tools button { min-block-size: 2.75rem; min-inline-size: 2.75rem; overflow-wrap: anywhere; color: var(--soft); }
.filters button[aria-pressed=true] { color: var(--accent); }
.filters button[aria-pressed=true]::before { content: "● "; }
.sort button[aria-pressed=true] { color: var(--ink); text-decoration: underline var(--accent) .125rem; text-underline-offset: .4rem; }
select { display: none; }
.row:not([hidden]) { position: relative; display: grid; grid-template-columns: 2rem minmax(0, 1fr) fit-content(36%); align-items: baseline; gap: .3rem .5rem; padding-block: calc(var(--row) + .35rem); border-block-end: var(--rule) solid var(--line); break-inside: avoid; }
.num, .year, .clock, .entry p { color: var(--soft); }
.year { text-align: end; }
.kind { color: var(--accent); }
.entry { grid-column: 2 / -1; grid-row: 2; }
.entry img { float: inline-end; inline-size: min(22%, 4rem); margin-inline-start: .75rem; border-radius: var(--corner); }
h2 { font: 600 1em/1.35 var(--text); letter-spacing: var(--text-track); }
.entry p { white-space: pre-line; margin-block-start: .15rem; }
.entry a::after { content: ""; position: absolute; inset: 0; }
li::before { content: ""; position: absolute; inset-inline: 0; inset-block-end: calc(-1 * var(--rule)); block-size: .125rem; background: var(--accent); transform: scaleX(0); transform-origin: 0% 50%; transition: transform 160ms ease; }
li:dir(rtl)::before { transform-origin: 100% 50%; }
li:focus-within::before, li:hover::before { transform: scaleX(1); }
.tools button:hover { color: var(--accent); }
footer { margin-block-start: var(--gap); display: grid; gap: 1rem; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem; margin: 0; }
.ask { max-inline-size: 40rem; font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
@container (min-width: 46rem) {
  header { grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto; gap: 0 2rem; }
  .me { grid-column: 3; grid-row: 1; }
  .bio { grid-column: 2; grid-row: 1; }
  .row:not([hidden]) { grid-template-columns: 2.75rem minmax(0, 1fr) 19% 14%; gap: 1rem; }
  .entry { grid-column: 2; grid-row: 1; }
}
@container (max-width: 58rem) {
  .filters { display: none; }
  select { display: block; min-inline-size: 0; inline-size: 100%; min-block-size: 2.75rem; field-sizing: content; font: inherit; border: 0; color: var(--accent); background: var(--paper); }
  .sort { gap: 0 .75rem; }
  .tools:not([hidden]) { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
}
@container (max-width: 26rem) {
  .tools:not([hidden]) { display: flex; }
  .sort { inline-size: 100%; justify-content: space-between; }
}
@container (max-width: 16rem) {
  header { gap: .5rem; }
  h1, h1.long { font-size: 1.65rem; }
  .row:not([hidden]) { grid-template-columns: minmax(0, 1fr) fit-content(35%); }
  .num { display: none; }
  .entry { grid-column: 1 / -1; }
}
@media print {
  .tools:not([hidden]) { display: none; }
  .row[hidden] { display: grid; grid-template-columns: 2rem 1fr; padding-block: .75rem; }
  .num { display: none; }
  .row:not([hidden]), .row[hidden] { display: block; }
  .kind { margin-inline-end: 1rem; }
  .find a { display: block; }
}`,
};
