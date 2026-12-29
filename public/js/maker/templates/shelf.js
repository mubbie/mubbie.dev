import { html } from '../html.js';
import { find, intro, named } from '../parts.js';

// Eight little publisher's marks, repeated on the next shelf.
const marks = [
  'M2 20L12 4L22 20ZM12 5V20M6 14H18',
  'M12 7C5 6 9 10 4 15C-3 25 26 25 20 15C15 10 18 8 12 7ZM12 7Q11 1 17 1M12 6Q4 6 4 1Q10 0 12 6Z',
  'M2 2H22V22H2ZM12 2V22M2 12H22M2 7H12M17 12V22',
  'M12 22V2M12 11Q2 11 2 3Q11 3 12 11M12 18Q22 18 22 10Q13 10 12 18',
  'M12 1V23M1 12H23M4 4L20 20M4 20L20 4M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16',
  'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20M12 6a6 6 0 1 1 0 12a6 6 0 1 1 0-12',
  'M2 20H22M2 16H22M2 12Q12 -5 22 12Z',
  'M12 2L22 12L12 22L2 12ZM12 8L16 12L12 16L8 12Z',
];
const number = (n) => String(n).padStart(2, '0');

const shelves = (me) => Array.from({ length: Math.ceil(me.loves.length / 8) }, (_, row) => {
  const start = row * 8, books = me.loves.slice(start, start + 8);
  const stack = books.some((b) => b.name.length > 28 || b.year.length > 6);
  return html`<section class="${stack ? 'stack' : 'row'}" aria-label="${me.words.loves} ${row + 1}">
<div class="books">
${books.map((book, i) => html`<button type="button" aria-controls="note-${start + i}" aria-expanded="${i === 0}">
<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
<path d="${marks[i]}"/>
</svg>
<span>${book.name}</span>
${book.year && html`<small>${book.year}</small>`}
</button>
`)}
</div>
<div aria-live="polite">
${books.map((book, i) => html`<article id="note-${start + i}">
<div>
<small>${number(start + i + 1)} / ${number(me.loves.length)}${book.year && html`<span> · ${book.year}</span>`}</small>
<h2>${named(book)}</h2>
</div>
${book.why && html`<p>${book.why}</p>`}
</article>
`)}
</div>
</section>
`;
});

const plate = html`<svg viewBox="0 0 144 82" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
<path d="M8 50Q36 41 72 63Q108 41 136 50V72Q107 65 72 79Q37 65 8 72ZM72 62V79"/>
<path d="M14 49V38Q53 36 72 62Q91 36 130 38V49M25 38V25Q55 26 72 60Q89 26 119 25V38"/>
<path d="${marks[3]}" transform="translate(47 -2) scale(2.1)" stroke-width="1"/>
</svg>`;

export default {
  id: 'shelf', name: 'Shelf', says: 'Each book on your shelf opens to a note about something you love.',
  asks: ['loves'],
  style: { palette: 'bindery', type: 'almanac', shape: 'soft', space: 'regular', paper: 'fleck' },
  live: ['shelf'],
  page: (me) => html`
<main>
<header class="${me.loves.length ? 'owner' : 'plate'}">
${!me.loves.length && plate}
<h1 class="${me.name.length > 20 ? 'long' : 'name'}">${me.name}</h1>
${(me.days || me.own) && html`<div>
${intro(me)}
</div>`}
</header>
${shelves(me)}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`,
  css: `
main { max-inline-size: 56rem; padding: var(--gap) var(--gutter); margin-inline: auto; container-type: inline-size; }
.owner, footer, .find { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--row) 2rem; }
header div { max-inline-size: 23rem; line-height: 1.4; }
header p + p { margin-block-start: .4em; }
h1 { font-size: min(5rem, 20vw, var(--display-size)); }
h1.long { font-size: min(3.25rem, var(--display-size)); }
h1::after { content: "."; color: var(--accent); }
.plate { display: grid; justify-items: center; text-align: center; max-inline-size: 33rem; margin: var(--gap) auto; padding: var(--gap) var(--gutter); gap: var(--gap); border: calc(.25rem + var(--rule)) double var(--accent); border-radius: var(--corner); }
.plate svg { inline-size: min(100%, 8rem); color: var(--accent); }
.stack { max-inline-size: 41rem; margin-inline: auto; }
section { container-type: inline-size; margin-block-start: calc(var(--gap) + 1.5rem); }
.books { display: none; align-items: end; justify-content: center; border-block-end: .45rem solid var(--ink); gap: .18rem; box-shadow: 0 .25rem var(--line); }
.ready .books { display: flex; }
button { --height: 16rem; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: .65rem; min-inline-size: 0; max-inline-size: 6.25rem; min-block-size: var(--height); padding: 1rem .25rem; overflow-wrap: anywhere; background: var(--ink); color: var(--paper); border-radius: var(--corner) var(--corner) 0 0; border-inline: .2rem double color-mix(in srgb, currentColor 35%, transparent); transition: translate .21s ease-out; }
button:nth-child(2n) { --height: 18rem; background: var(--accent); }
button:nth-child(3n) { --height: 17rem; background: var(--soft); }
button:nth-child(2), button:nth-child(7) { background: var(--paper); color: var(--ink); border: .22rem double var(--accent); }
button:nth-child(5n) { --height: 15rem; background: var(--ink); }
button:nth-child(6n) { --height: 19rem; background: var(--paper); color: var(--accent); border: .25rem double; }
button svg { inline-size: 1.55rem; flex: none; }
button span { writing-mode: vertical-rl; writing-mode: sideways-rl; font: var(--text-weight) 1.32rem/1.35 var(--text); }
button:nth-child(even) span { font-style: italic; }
button:nth-child(3n) span { font: var(--small-weight) 1rem/1.25 var(--small); text-transform: uppercase; }
small, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--accent); overflow-wrap: anywhere; }
button small { color: inherit; padding-block-start: .5rem; border-block-start: .2rem double; }
button[aria-expanded=true] { translate: 0 -1.25rem; }
article { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: var(--row) 2rem; margin-block: var(--gap); break-inside: avoid; }
article h2 { margin-block-start: .4rem; font: italic var(--display-weight) min(2.5rem, var(--display-size))/1.1 var(--display); letter-spacing: var(--display-track); }
article a { display: inline-block; min-inline-size: 2.75rem; min-block-size: 2.75rem; }
footer { border-block-start: var(--rule) solid var(--line); padding-block-start: var(--row); }
.find { gap: 0 1.25rem; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@media screen {
  .ready article:not(.open), .ready article small span { display: none; }
}
@container (max-width: 42rem) {
  section { margin-block-start: 2rem; }
  article { grid-template-columns: minmax(0, 1fr); margin-block: 1.5rem; }

  .books { flex-direction: column; align-items: start; }
  .books button { flex: none; flex-direction: row; justify-content: start; min-block-size: 3rem; inline-size: calc(87% + var(--height) - 16rem); max-inline-size: calc(100% - 1rem); padding: .55rem .7rem; border-radius: var(--corner); }
  .books button span { writing-mode: horizontal-tb; font-size: 1rem; }
  button svg { inline-size: 1.25rem; }
  button small { flex: none; max-inline-size: 36%; padding: 0; border: none; margin-inline-start: auto; }
  button[aria-expanded=true] { translate: 1rem; }
  button:dir(rtl)[aria-expanded=true] { translate: -1rem; }
}
@container (max-width: 18rem) {
  .books button { flex-wrap: wrap; }
  button svg { display: none; }
}
@media print {
  .ready .books { display: none; }
  main { padding: 0; font-size: 1rem; }
  section { margin-block-start: 2rem; }
  article { margin-block: 1rem; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); }
  article h2 { font-size: 1.5rem; }
  h1 { font-size: min(3rem, 20vw); }
  .find a { display: block; }
}`,
};
