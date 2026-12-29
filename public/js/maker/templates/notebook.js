import { html } from '../html.js';
import { clock, deck, find, hello, list, photo, prose, section } from '../parts.js';

// "2 October 2026" in their language. A date typed any other way is shown the way they typed it
const dated = (me, date) => {
  const when = /^\d{4}-\d\d-\d\d$/.test(date) ? new Date(`${date}T12:00:00Z`) : NaN;
  if (isNaN(when)) return date && html`<p class="date">${date}</p>`;
  return html`<p class="date"><time datetime="${date}">${when.toLocaleDateString(me.lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time></p>`;
};
// Where a piece was first printed, said as its address so it also reads on paper
const address = (href) => decodeURI(href).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
// A very long word in a name would be chopped in half at full size, so it gets a smaller one
const step = (name) => { const longest = Math.max(...name.split(/\s+/).map((word) => [...word].length)); return longest > 20 ? 'longest' : longest > 11 ? 'long' : ''; };

const cls = (name) => name && html` class="${name}"`;

// One piece of writing. With its words pasted in it opens and closes where it is, the newest one open.
// With only a title it's a line that links out. The number counts from the oldest, so it stays put as more are added
const entry = (me, w, i) => html`<article id="piece-${me.writing.length - i}">
${dated(me, w.date)}
${w.text.length > 0 && w.name ? html`<details${i === 0 && html` open`}>
<summary><h3>${w.name}</h3></summary>
${prose(w.text)}
${w.href && html`<p class="from"><a href="${w.href}">${address(w.href)}</a></p>`}
</details>` : html`${w.name && html`<h3>${w.href ? html`<a href="${w.href}">${w.name}</a>` : w.name}</h3>`}
${prose(w.text)}`}
</article>
`;

export default {
  id: 'notebook', name: 'Notebook', says: 'Your writing with its dates, read where it is, and a ribbon to keep the place.',
  asks: ['writing', 'hellos', 'lately', 'deck', 'photo'],
  style: { palette: 'rosewood', type: 'almanac', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['notebook'],
  // Things made are left out here. In a notebook the writing is what was made
  page: (me) => html`
<main${cls(!me.writing.length && 'unwritten')}>
<header>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1${cls(step(me.name))}>${me.name}</h1>
${me.days && html`<p class="days">${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
</header>
${me.writing.length > 0 && html`<section class="writing">
<h2>${me.words.writing}</h2>
${me.writing.map((w, i) => entry(me, w, i))}</section>`}
${section(me.words.lately, list(me.lately), 'lately')}
${deck(me)}
${(me.photo || me.ask || me.links.length > 0 || me.city) && html`<footer>
${photo(me)}
<div>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</div>
</footer>`}
</main>`,
  css: `
/* The page is one column of words beside a ruled margin. --margin is how wide the margin is,
   --inset is the room between the rule and the words */
main { --margin: 0rem; --inset: min(1.25rem, 5vw); position: relative; box-sizing: content-box; max-inline-size: calc(34em + var(--margin) + var(--inset)); min-block-size: 100vh; min-block-size: 100dvh; margin-inline: auto; padding-inline: min(var(--gutter), 5vw); }
main > * { margin-inline-start: calc(var(--margin) + var(--inset)); }
/* The rule, from the top of the page to the bottom */
main::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: calc(min(var(--gutter), 5vw) + var(--margin)); border-inline-start: var(--rule) solid var(--line); }
/* The ribbon. It hangs from the top until the script lays it beside a piece of writing, by setting --place */
main::after { content: ""; position: absolute; inset-block-start: 0; inset-inline-start: calc(min(var(--gutter), 5vw) + var(--margin) + var(--rule) / 2 - 0.375rem); inline-size: 0.75rem; block-size: 3.5rem; background: var(--accent); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 0.4375rem), 0 100%); translate: 0 var(--place, 0); transition: translate 0.5s cubic-bezier(0.2, 0.9, 0.25, 1), block-size 0.5s; }
main[style*="--place"]::after { block-size: 2.25rem; }

header { padding-block: clamp(4rem, 12vw, 7.5rem) var(--gap); }
.hi { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }
.days { margin-block-start: 1.25rem; font-size: 1.25em; line-height: max(var(--text-lead), 1.35); }
.own { margin-block-start: 0.5rem; color: var(--soft); }
/* Before there's any writing, the one sentence is the writing */
.unwritten .days { font: var(--display-weight) 1.6em/1.2 var(--display); letter-spacing: var(--display-track); }
.unwritten .own { margin-block-start: 1rem; }

h2 { margin-block-end: var(--row); color: var(--accent); }
section, .deck, footer { margin-block-end: var(--gap); }
article { padding-block: var(--row); border-block-start: var(--rule) solid var(--line); }
.date { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h3 { font: var(--display-weight) 1.5em/1.15 var(--display); letter-spacing: var(--display-track); }
h3 a { text-decoration-thickness: 1px; }
/* The title is what you press. The cross beside it turns when the piece is open */
summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-block-size: 2.75rem; padding-block: 0.25rem; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary::after { content: ""; flex: none; inline-size: 0.8125rem; block-size: 0.8125rem; color: var(--soft); background: linear-gradient(currentColor 0 0) center / 100% 1.5px no-repeat, linear-gradient(currentColor 0 0) center / 1.5px 100% no-repeat; transition: rotate 0.3s; }
details[open] > summary::after { rotate: 135deg; }
/* Long reading wants room between the lines, whatever the letters */
article p:not(.date) { margin-block-start: 0.75em; line-height: max(var(--text-lead), 1.5); }
article h3 + p:not(.date), summary + p { margin-block-start: 0.375em; }
article .from { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.from a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
/* Where the browser can, a piece opens smoothly */
@supports (interpolate-size: allow-keywords) {
  main { interpolate-size: allow-keywords; }
  details::details-content { block-size: 0; overflow: clip; transition: block-size 0.35s, content-visibility 0.35s allow-discrete; }
  details[open]::details-content { block-size: auto; }
}

.lately li { padding-block: 0.1875rem; }
.deck { display: grid; gap: var(--row); }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
footer { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; padding-block: var(--gap); border-block-start: var(--rule) solid var(--line); margin-block-end: 0; }
footer > div { flex: 1 1 14rem; min-inline-size: 0; }
.me { inline-size: 5.5rem; aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); }
.ask { font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
.clock { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

/* With room to spare the dates move out into the margin, and stay in view while their piece is read */
@media (min-width: 52rem) {
  main { --margin: 11.5rem; --inset: 2rem; }
  article, .deck div { display: grid; grid-template-columns: calc(var(--margin) - 1.5rem) minmax(0, 1fr); column-gap: calc(var(--inset) + 1.5rem); margin-inline-start: calc(-1 * (var(--margin) + var(--inset))); }
  article > *, .deck dd { grid-column: 2; }
  .deck dt { grid-column: 1; padding-block-start: 0.25em; text-align: end; }
  article > .date { grid-column: 1; grid-row: 1 / span 9; align-self: start; position: sticky; inset-block-start: 1rem; padding-block-start: 0.875rem; text-align: end; }
}
@media print {
  main { min-block-size: 0; }
  main::after, summary::after { display: none; }
  details::details-content { content-visibility: visible; block-size: auto; }
  article { break-inside: avoid-page; }
  .from a::after { content: none; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`,
};
