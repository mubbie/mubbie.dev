import { html } from '../html.js';
import { photo } from '../parts.js';

// On paper a link can't be pressed, so each one is also written out. Only the printer shows the address
const address = (href) => decodeURI(href).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const spelled = (name, href) => (/^https?:/.test(href) && address(href) !== name ? html`<span class="called">${name}</span><span class="spelled">${address(href)}</span>` : name);
// Something made keeps its name on paper, with its address after it
const linked = (r) => (r.href ? html`<a href="${r.href}">${r.name}</a> <span class="spelled">${address(r.href)}</span>` : r.name);

// How much there is to print, counted roughly in lines of a sheet
const lines = (me) => {
  const wraps = (text, wide = 85) => Math.ceil([...text].length / wide);
  return 6 + wraps(me.days) + wraps(me.own) + wraps(me.ask) + [me.jobs, me.school, me.made, me.deck].filter((all) => all.length).length * 2.5
    + me.jobs.reduce((n, j) => n + 1.6 + wraps(j.better), 0) + me.school.length * 1.2 + me.made.reduce((n, t) => n + 1.3 + wraps(t.about), 0) + me.deck.reduce((n, d) => n + 0.3 + wraps(d.answer), 0);
};
// That count picks the size of the letters on paper: large when there's little to say and small
// when there's a lot, so that most people get exactly one sheet. A Letter sheet holds about 48 at the middle size
const fit = (me) => (lines(me) < 38 ? 'roomy' : lines(me) > 43 ? 'tight' : '');
const step = (name) => { const longest = Math.max(...name.split(/\s+/).map((word) => [...word].length)); return longest > 20 ? 'longest' : longest > 11 ? 'long' : ''; };
const cls = (name) => name && html` class="${name}"`;
const part = (title, inside) => html`<section>
<h2>${title}</h2>
${inside}
</section>`;

export default {
  id: 'resume', name: 'Résumé', says: 'A résumé that reads quickly on a screen and prints as a clean sheet.',
  asks: ['jobs', 'school', 'made', 'deck', 'line', 'photo'],
  style: { palette: 'carbon', type: 'daily', shape: 'cut', space: 'tight', paper: 'plain' },
  live: ['resume'],
  // No hello and no clock. A résumé is read by strangers in a hurry, and on paper a clock would be wrong
  page: (me) => html`
<main${cls(fit(me))}>
<header>
${photo(me)}
<div class="who">
<h1${cls(step(me.full))}>${me.full}</h1>
${me.line && html`<p class="line">${me.line}</p>`}
</div>
${(me.city || me.links.length > 0) && html`<ul class="reach">
${me.city && html`<li>${me.city}</li>`}
${me.links.map((l) => html`<li><a href="${l.href}"${l.kind === 'web' && html` rel="me"`}>${spelled(l.name, l.href)}</a></li>\n`)}</ul>`}
<button class="print" type="button" data-print hidden>${me.words.print}</button>
</header>
${me.days && html`<p class="days">${me.days}</p>`}
${me.jobs.length > 0 && part(me.words.jobs, html`<ol>
${me.jobs.map((j) => html`<li>
${j.years && html`<p class="when">${j.years}</p>`}
<div>
<h3>${j.name}</h3>
${j.where && html`<p class="where">${j.where}</p>`}
${j.better && html`<p>${j.better}</p>`}
</div>
</li>
`)}</ol>`)}
${me.school.length > 0 && part(me.words.school, html`<ul>
${me.school.map((s) => html`<li>${s}</li>\n`)}</ul>`)}
${me.made.length > 0 && part(me.words.made, html`<ul>
${me.made.map((t) => html`<li>
${t.year && html`<p class="when">${t.year}</p>`}
<div>
<h3>${linked(t)}</h3>
${t.about && html`<p>${t.about}</p>`}
</div>
</li>
`)}</ul>`)}
${(me.deck.length > 0 || me.own || me.ask) && html`<footer>
${me.deck.length > 0 && html`<dl>
${me.deck.map((d) => html`<div>
<dt>${d.label}</dt>
<dd>${d.answer}</dd>
</div>
`)}</dl>`}
${me.own && html`<p class="own">${me.own}</p>`}
${me.ask && html`<p class="ask">${me.ask}</p>`}
</footer>`}
</main>`,
  css: `
/* One sheet. --side is the column that holds the years, and everything else lines up beside it.
   The sheet keeps the shape of a page so nothing jumps when it turns to paper */
main { --side: 9.5rem; box-sizing: content-box; max-inline-size: 42rem; aspect-ratio: 210 / 297; margin: clamp(0rem, 4vw, 3rem) auto; padding: clamp(1.75rem, 6vw, 4rem) clamp(var(--gutter), 6vw, 4rem); line-height: max(var(--text-lead), 1.4); transition: scale 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.3s, box-shadow 0.3s, color 0.3s; }

header { display: grid; grid-template: "me who print" auto "reach reach reach" auto / auto minmax(0, 1fr) auto; align-items: center; row-gap: var(--row); padding-block-end: var(--row); border-block-end: max(var(--rule), 2px) solid var(--ink); }
.who { grid-area: who; }
/* A name on a résumé is a heading, not a poster, so it stops growing sooner than on other pages */
h1 { font-size: min(var(--display-size), clamp(2rem, 1.25rem + 3.5vw, 3.5rem), 15vw); }
h1.long { font-size: clamp(1.5rem, 1rem + 2.5vw, 2.5rem); }
h1.longest { font-size: clamp(1.25rem, 0.9rem + 1.5vw, 1.75rem); }
.line { margin-block-start: 0.375rem; color: var(--soft); font-size: 1.15em; }
.me { grid-area: me; margin-inline-end: min(1.25rem, 5vw); inline-size: min(clamp(4rem, 14vw, 5.5rem), 20vw); aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--corner); }
.reach, .print, h2, .when, dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.reach { grid-area: reach; display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; }
.reach li { display: flex; align-items: center; min-block-size: 2.75rem; }
.reach a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
.spelled { display: none; }
.print { grid-area: print; align-self: start; margin-inline-start: 1.25rem; min-block-size: 2.75rem; padding-inline: 1rem; border: var(--rule) solid var(--line); border-radius: var(--corner); text-align: center; }

.days { margin-block: var(--gap); font-size: 1.2em; }
section, footer { margin-block-start: var(--gap); }
h2 { padding-block: 0.5rem; color: var(--accent); }
section li, footer dl div { padding-block: var(--row); border-block-start: var(--rule) solid var(--line); }
section li:has(.when), section li:has(div) { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); column-gap: 1rem; }
section li > div { grid-column: 2; }
.when, dt { padding-block-start: 0.2em; color: var(--soft); }
h3 { display: inline; margin-inline-end: 0.75rem; font-weight: 600; }
h3 a { font-weight: inherit; }
.where { display: inline-block; color: var(--soft); }
section li p:not(.when, .where) { margin-block-start: 0.125rem; }

footer dl { margin: 0; }
footer dl div { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); column-gap: 1rem; }
dd { margin: 0; }
.own, .ask { margin-block-start: var(--row); margin-inline-start: calc(var(--side) + 1rem); }
.own { color: var(--soft); }

/* On a narrow screen the years go above what they belong to, and the button moves under the links */
@media (max-width: 36rem) {
  main { --side: 0rem; }
  header { grid-template: "me who" auto "reach reach" auto "print print" auto / auto minmax(0, 1fr); }
  .print { justify-self: start; margin-inline-start: 0; }
  section li:has(.when), section li:has(div), footer dl div { display: block; }
  .own, .ask { margin-inline-start: 0; }
}

/* For a moment before it prints, the page turns into the sheet it's about to be: white, whatever the colors */
main.sheet { color-scheme: light; scale: 0.94; background-color: #fff; color: var(--ink); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ink) 12%, transparent), 0 1.5rem 3.5rem -1rem color-mix(in srgb, var(--ink) 30%, transparent); }
main.sheet .print { visibility: hidden; }

@page { margin: 16mm 18mm; }
@media print {
  /* Sizes for paper are in points. Change these three to make the whole sheet larger or smaller */
  main { --side: 30mm; max-inline-size: none; aspect-ratio: auto; margin: 0; padding: 0; font-size: 10pt; line-height: 1.35; }
  main.roomy { font-size: 11pt; }
  main.tight { font-size: 9pt; }
  header { row-gap: 0.5em; padding-block-end: 0.5em; }
  h1 { font-size: 2.4em; }
  .line { margin-block-start: 0.1em; font-size: 1.1em; }
  .me { inline-size: 18mm; }
  .reach, h2, .when, dt { font-size: 0.82em; }
  .reach { gap: 0 1.5em; }
  .reach li, .reach a { min-block-size: 0; }
  .print, .called { display: none; }
  .spelled { display: inline; }
  h3 .spelled { margin-inline-start: 0.5em; color: var(--soft); font-weight: 400; }
  a { text-decoration: none; }
  .days { margin-block: 1em 0; font-size: 1.15em; }
  section, footer { margin-block-start: 1.1em; }
  h2 { padding-block: 0.3em; break-after: avoid; }
  section li, footer dl div { padding-block: 0.4em; break-inside: avoid; }
  .own, .ask { margin-block-start: 0.5em; }
}`,
};
