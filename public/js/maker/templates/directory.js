import { html } from '../html.js';
import { clock, deck, find, intro, named, photo } from '../parts.js';

const year = (s) => s.match(/\d{4}/g)?.at(-1) ?? '';
// How wide the longest word of a name is, in ems, so the name can be set as wide as the page
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? .98 : /[ijltfrI1.,'’-]/.test(c) ? .4 : /\p{Lu}/u.test(c) ? .72 : .6);
const wide = (name) => Math.max(...name.split(/\s+/).map((word) => [...word].reduce((sum, c) => sum + em(c), 0))).toFixed(2);

// Everything they've done goes into one list, the newest first
function gather(me) {
  const rows = [];
  const add = (kind, r, when, note) => rows.push({
    kind, label: me.words[kind], name: r.name || r.alt || me.words[kind], href: r.href,
    note, when, year: year(when), photo: r.photo, alt: r.alt,
  });
  for (const r of me.work) add('work', r, r.year, [r.about, r.did, r.after].filter(Boolean).join(' '));
  for (const r of me.made) add('made', r, r.year, r.about);
  for (const r of me.writing) add('writing', r, year(r.date), r.text[0]);
  for (const r of me.jobs) add('jobs', { name: [r.name, r.where].filter(Boolean).join(', ') }, r.years, r.better);
  return rows.sort((a, b) => b.year - a.year);
}

export default {
  id: 'index', name: 'Index', says: 'Your work and writing run like a timetable, sorted by year or kind.',
  asks: ['work', 'made', 'writing', 'jobs', 'photo', 'deck'],
  style: { palette: 'blueprint', type: 'broadside', shape: 'cut', space: 'tight', paper: 'plain' },
  live: ['index'],
  page(me) {
    const rows = gather(me), kinds = [...new Set(rows.map((r) => r.kind))];
    const filters = ['all', ...kinds];
    return html`
<main>
<header>
${clock(me)}
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div class="bio">
${intro(me)}
</div>`}
${photo(me)}
</header>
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
${rows.map((r, i) => html`<li${r.year === rows[i - 1]?.year && html` class="same"`} data-order="${i}" data-kind="${r.kind}" data-year="${r.year}" style="view-transition-name: row-${i}">
<span class="year">${r.year}</span>
<h2>${named(r)}</h2>
${r.note && html`<p class="note">${r.note}</p>`}
<p class="kind">${r.label}${r.when !== r.year && html` <span>${r.when}</span>`}</p>
${r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`}
</li>
`)}
</ol>`}
${(me.deck.length > 0 || me.ask || me.links.length > 0) && html`<footer>
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
/* A timetable: one enormous name, then small exact rows that all keep to the same columns.
   --cols is those columns: the year, the name, what it was, and what kind of thing it is */
main { --fine: max(var(--small-size), 1.0625rem); max-inline-size: 100rem; margin-inline: auto; padding: clamp(.75rem, 2vw, 1.5rem) var(--gutter) clamp(3rem, 8vw, 6rem); container-type: inline-size; overflow-wrap: anywhere; font: var(--small-weight) var(--fine)/1.3 var(--small); letter-spacing: var(--small-track); font-variant-numeric: tabular-nums; }
header, li, .deck div { --cols: 3.6rem minmax(0, 1fr); display: grid; grid-template-columns: var(--cols); column-gap: clamp(.75rem, 2cqi, 2rem); }

header { padding-block-end: clamp(1.25rem, 3cqi, 2.5rem); border-block-end: .3rem solid var(--ink); }
header > * { grid-column: 1 / -1; }
/* With nothing to list yet, there's nothing for a rule to hold up */
header:only-child { border: 0; }
.clock { text-align: end; color: var(--soft); }
/* The name is as wide as the page, held back so the list still starts on the first screen */
h1 { margin-block: .08em .18em; margin-inline-start: max(-.05em, -.5rem); font-size: clamp(3rem, min(97cqi / (var(--wide) * var(--display-set, 1)), 44vh), 40rem); line-height: .8; }
h1:is(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { font-size: clamp(3rem, min(62cqi / var(--wide), 30vh), 40rem); line-height: 1.25; letter-spacing: 0; }
.bio { font: var(--text-weight) clamp(1.35rem, 1rem + 1.5cqi, 2.1rem)/1.12 var(--text); letter-spacing: var(--text-track); text-wrap: balance; }
.bio p + p { margin-block-start: .5em; color: var(--soft); }
.me { margin-block-start: 1.25rem; }

/* What to show and in what order. The one in use is printed in reverse, like the tab of a file */
.tools:not([hidden]), .sort, .filters { display: flex; flex-wrap: wrap; align-items: center; }
.filters { flex: 1; }
.tools button { min-block-size: 2.75rem; min-inline-size: 2.75rem; padding-inline: .7rem; color: var(--soft); }
.tools button:hover { color: var(--ink); }
.tools button[aria-pressed=true] { background: var(--ink); color: var(--paper); }
select { display: none; }

/* A year is printed once, the way a timetable prints the hour, and a rule is drawn only where the year changes */
li { position: relative; align-items: baseline; padding-block: .32rem; }
li[hidden] { display: none; }
li:not([hidden], .same) { margin-block-start: .5rem; padding-block-start: .45rem; border-block-start: max(var(--rule), 2px) solid var(--ink); }
/* Straight under the header's heavy rule, the first row needs none of its own */
header + ol > li:first-child { margin-block-start: 0; border: 0; }
li > * { grid-column: 2; }
.year { grid-column: 1; grid-row: 1 / span 3; font: var(--display-weight) 1.5rem/1 var(--display); letter-spacing: -.04em; }
.same .year { opacity: 0; }
h2 { font: var(--display-weight) 1em/1.3 var(--display); letter-spacing: var(--small-track); }
h2 a { text-decoration-thickness: .09em; text-underline-offset: .16em; }
/* The whole row is the link */
h2 a::after { content: ""; position: absolute; inset: 0; }
.note, .kind { color: var(--soft); }
/* An index points at things, so a long note is cut off after four lines */
.note { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; }
.kind span { display: block; }
li img { inline-size: 6rem; margin-block: .4rem; }

footer { margin-block-start: clamp(2.5rem, 7cqi, 6rem); padding-block-start: .6rem; border-block-start: .3rem solid var(--ink); }
/* With no rows between them, the header's rule is enough */
header + footer { margin-block-start: 0; padding-block-start: clamp(1.25rem, 3cqi, 2.5rem); border: 0; }
/* Their answers keep to the same columns as the rows above */
.deck { margin: 0 0 clamp(2rem, 5cqi, 4rem); }
.deck div { padding-block: .32rem; }
.deck :is(dt, dd) { grid-column: 2; margin: 0; }
dt { color: var(--soft); }
dd { font-family: var(--display); font-weight: var(--display-weight); }
.ask { max-inline-size: 18em; font: var(--display-weight) clamp(1.9rem, 1rem + 4.2cqi, 5rem)/.95 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-block-start: 1rem; }

/* With room, a row is one line across: year, name, what it was, kind, and its picture at the end */
@container (min-width: 52rem) {
  header, li, .deck div { --cols: 6.5rem minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, .62fr); }
  main:has(li img) :is(header, li, .deck div) { --cols: 6.5rem minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, .62fr) 4.5rem; }
  .bio { grid-column: 1 / 3; }
  .me { grid-column: 3 / -1; grid-row: 3; margin: 0; justify-self: end; inline-size: auto; max-block-size: 17rem; }
  .bio:has(+ .me) { align-self: end; }
  li > * { grid-row: 1; }
  .year { font-size: 1.9rem; }
  .note { grid-column: 3; }
  .kind { grid-column: 4; }
  li img { grid-column: 5; align-self: start; inline-size: 100%; margin: 0; }
  .deck dd { grid-column: 2 / 4; }
  .deck dt { grid-column: 4 / -1; grid-row: 1; }
}
@container (max-width: 51.99rem) {
  .filters { display: none; }
  select { display: block; flex: 1; min-inline-size: 0; min-block-size: 2.75rem; field-sizing: content; font: inherit; border: 0; color: var(--ink); background: var(--paper); }
}
/* The rows slide to their new places when the list is sorted */
::view-transition-group(*) { animation-duration: .32s; animation-timing-function: cubic-bezier(.3, .8, .2, 1); }
@media print {
  /* This sheet is white on blue, and white on white can't be read, so the paper is printed too */
  body { background: var(--paper); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .tools:not([hidden]) { display: none; }
  li[hidden] { display: grid; }
  .note { display: block; }
  li { break-inside: avoid; }
  ol > li:first-child { margin-block-start: 0; border: 0; }
  .find a { display: block; }
}`,
};
