import { html } from '../html.js';
import { clock, find, hello, photo, prose } from '../parts.js';

// "2 October 2026" in their language. A date typed any other way is shown the way they typed it
const dated = (me, date) => {
  const when = /^\d{4}-\d\d-\d\d$/.test(date) ? new Date(`${date}T12:00:00Z`) : NaN;
  if (isNaN(when)) return date && html`<p class="note">${date}</p>`;
  return html`<p class="note"><time datetime="${date}">${when.toLocaleDateString(me.lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time></p>`;
};
// Where a piece was first printed, said as its address so it also reads on paper
const address = (href) => { let said = href; try { said = decodeURI(href); } catch { /* shown as it came */ } return said.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); };
// How wide the longest word of a name is, in ems, so a very long one can be set small enough to stay in one piece
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? .98 : /[ijltfrI1.,'’-]/.test(c) ? .4 : /\p{Lu}/u.test(c) ? .72 : .6);
const wide = (name) => Math.max(...name.split(/\s+/).map((word) => [...word].reduce((sum, c) => sum + em(c), 0))).toFixed(2);
const cls = (name) => name && html` class="${name}"`;

// One piece of writing. With its words pasted in it opens and closes where it is, the newest one open.
// With only a title it's a line that links out. The number counts from the oldest, so it stays put as more are added
const entry = (me, w, i) => html`<article id="piece-${me.writing.length - i}">
${dated(me, w.date)}
${w.text.length > 0 && w.name ? html`<details${i === 0 && html` open`}>
<summary><h2>${w.name}</h2></summary>
${prose(w.text)}
${w.href && html`<p class="from"><a href="${w.href}">${address(w.href)}</a></p>`}
</details>` : html`<div>
${w.name && html`<h2>${w.href ? html`<a href="${w.href}">${w.name}</a>` : w.name}</h2>`}
${prose(w.text)}
</div>`}
</article>
`;

export default {
  id: 'notebook', name: 'Notebook', says: 'Your writing opens on the page, dated, with a ribbon to keep your place.',
  asks: ['writing', 'hellos', 'lately', 'deck', 'photo'],
  style: { palette: 'rosewood', type: 'almanac', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['notebook'],
  // Things made are left out here. In a notebook the writing is what was made
  page: (me) => html`
<main>
<header style="--wide: ${wide(me.name)}">
${me.hellos.length > 0 && html`<p class="note">${hello(me)}</p>`}
<div>
<h1>${me.name}</h1>
${me.days && html`<p class="opening">${me.days}</p>`}
${me.own && html`<p${cls(!me.days && 'opening')}>${me.own}</p>`}
</div>
</header>
${me.writing.length > 0 && html`<section aria-label="${me.words.writing}">
${me.writing.map((w, i) => entry(me, w, i))}</section>`}
${me.lately.length > 0 && html`<section class="aside">
<h2 class="note">${me.words.lately}</h2>
<ul>
${me.lately.map((l) => html`<li>${l}</li>\n`)}</ul>
</section>`}
${me.deck.length > 0 && html`<dl>
${me.deck.map((d) => html`<div class="aside">\n<dt class="note">${d.label}</dt>\n<dd>${d.answer}</dd>\n</div>\n`)}</dl>`}
${(me.photo || me.ask || me.links.length > 0 || me.city) && html`<footer>
${photo(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`,
  css: `
/* A page for reading. The words keep to one column, with a margin beside it for dates and other small notes.
   --margin is how wide the margin is, and --between is the room between it and the words, where the ribbon lies */
main { --margin: 0rem; --between: 0rem; --read: max(var(--text-size), 1.25rem); position: relative; box-sizing: content-box; max-inline-size: calc(var(--margin) + var(--between) + 34 * var(--read)); min-block-size: 100vh; min-block-size: 100dvh; margin-inline: auto; padding-inline: 2.75rem min(var(--gutter), 5vw); font-size: var(--read); line-height: max(var(--text-lead), 1.55); font-variant-numeric: oldstyle-nums; }
/* The ribbon. It hangs from the top of the page until the script lays it down to a piece of writing, by setting --place */
main::after { content: ""; position: absolute; inset-block-start: 0; inset-inline-start: calc(max(2.75rem, var(--margin) + var(--between) / 2 + min(var(--gutter), 5vw)) - 1.9rem); inline-size: 1.05rem; block-size: calc(var(--place, 5.5rem) + 3.1rem); background: var(--accent); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - .55rem), 0 100%); transition: block-size .7s cubic-bezier(.2, .9, .25, 1); }

/* Every part of the page is laid out the same way: small notes in the margin, words in the column */
header, article, .aside, footer { display: grid; grid-template-columns: var(--margin) minmax(0, 1fr); column-gap: var(--between); }
header > *, article > *, .aside > *, footer > * { grid-column: 2; min-inline-size: 0; }
.note, .clock, .from { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); font-variant-numeric: normal; }

header { --most: clamp(3.5rem, 1.6rem + 8vw, 7.75rem); --name: max(1.75rem, min(var(--most), min(100vw - 4.25rem, 34 * var(--read)) / (var(--wide) * var(--display-set, 1)))); padding-block: clamp(4.5rem, 13vw, 8.5rem) clamp(2.5rem, 7vw, 4.5rem); }
h1 { margin-inline-start: -.04em; font-size: var(--name); line-height: .96; overflow-wrap: break-word; hyphens: auto; }
/* A notebook with nothing written in it yet is still a first page: the name and the sentence sit low on it */
header:only-child { --most: clamp(4.5rem, 1.5rem + 14vw, 12rem); box-sizing: border-box; min-block-size: 100vh; min-block-size: 100dvh; align-content: end; padding-block-end: clamp(4rem, 16vh, 9rem); }
header p:not(.note) { margin-block-start: .9rem; }
/* Their first sentence opens the notebook the way a chapter opens, with its first letter three lines tall */
.opening { margin-block-start: 1.75rem; font-size: 1.5em; line-height: 1.34; text-wrap: pretty; }
/* A short sentence is given the height of its letter, so the next one starts under it and not beside it */
.opening:not(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { min-block-size: 4.02em; }
.opening:not(:lang(ar), :lang(fa), :lang(ur), :lang(he))::first-letter { -webkit-initial-letter: 3; initial-letter: 3; margin-inline-end: .1em; color: var(--accent); font-family: var(--display); font-weight: var(--display-weight); }
/* Where the browser can't size a first letter by lines, it's floated at about the same height */
@supports not ((initial-letter: 3) or (-webkit-initial-letter: 3)) { .opening:not(:lang(ar), :lang(fa), :lang(ur), :lang(he))::first-letter { float: inline-start; padding-inline-end: .1em; font-size: 4.3em; line-height: .78; } }

article { padding-block: 1.1rem; }
/* The title is what you press, and it's larger while its piece is open. The cross beside it turns into a bar */
h2:not(.note) { font: var(--display-weight) clamp(1.6rem, 1.2rem + 1.4vw, 2.1rem)/1.12 var(--display); letter-spacing: var(--display-track); transition: font-size .3s; }
[open] h2 { font-size: clamp(2.1rem, 1.3rem + 3.4vw, 3.6rem); line-height: 1.04; }
h2 a { text-decoration-thickness: .06em; }
summary { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; min-block-size: 2.75rem; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary::after { content: ""; flex: none; inline-size: 1rem; block-size: 1rem; color: var(--accent); background: linear-gradient(currentColor 0 0) center / 100% .125rem no-repeat, linear-gradient(currentColor 0 0) center / .125rem 100% no-repeat; transition: rotate .3s; }
[open] > summary { margin-block: 1rem 1.5rem; }
[open] > summary::after { rotate: 180deg; background-size: 100% .125rem, .125rem 0; }
/* Set the way a book is: the first paragraph starts at the edge, and each one after it starts a little way in */
article p:not(.note, .from) { text-wrap: pretty; hyphens: auto; }
article p:not(.note, .from) + p:not(.from) { text-indent: 1.6em; }
article div p { margin-block-start: .5rem; text-indent: 0; }
.from { margin-block-start: 1rem; }
.from a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
/* Where the browser can, a piece opens smoothly */
@supports (interpolate-size: allow-keywords) {
  main { interpolate-size: allow-keywords; }
  details::details-content { block-size: 0; overflow: clip; transition: block-size .4s, content-visibility .4s allow-discrete; }
  details[open]::details-content { block-size: auto; }
}

/* After the writing: what they're into, their answers, a picture, and the last word */
section + section, dl { margin-block: clamp(2.5rem, 7vw, 4.5rem) 0; }
dd { margin: 0; }
.aside + .aside { margin-block-start: 1.5rem; }
.aside :is(li, dd) { font: var(--display-weight) 1.35em/1.25 var(--display); letter-spacing: calc(var(--display-track) / 2); }
.aside li + li { margin-block-start: .35rem; }
footer { padding-block: clamp(2.5rem, 7vw, 4.5rem) clamp(3rem, 9vw, 6rem); }
.me { inline-size: 100%; margin-block-end: clamp(2rem, 5vw, 3rem); }
.ask { font: var(--display-weight) clamp(1.75rem, 1.2rem + 2.4vw, 2.75rem)/1.1 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; margin-block-start: .75rem; }
.clock { margin-block-start: .5rem; }

/* On a narrow page the notes sit over what they belong to. With room they move out into the margin,
   and a date stays in view while its piece is read */
@media (max-width: 53.99rem) { .note { margin-block-end: .25rem; } }
@media (min-width: 54rem) {
  main { --margin: 11rem; --between: 4.5rem; padding-inline-start: min(var(--gutter), 5vw); }
  .note { grid-column: 1; grid-row: 1 / span 9; align-self: start; padding-block-start: .5em; text-align: end; }
  article > .note { position: sticky; inset-block-start: 1rem; padding-block-start: .85rem; }
  article:has([open]) > .note { padding-block-start: 2.6rem; }
  header > .note { padding-block-start: calc(var(--name) * .6); }
  /* The picture takes the margin as well as the column */
  .me { grid-column: 1 / -1; }
}
@media print {
  main { min-block-size: 0; }
  main::after, summary::after { display: none; }
  /* The script opens every piece for the printer, and they must be open at once, not on their way */
  details::details-content { transition: none; }
  article { break-inside: avoid-page; }
  .from a::after { content: none; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`,
};
