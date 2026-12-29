import { html } from '../html.js';
import { clock, intro, shot } from '../parts.js';

// The board is ordinary text. The moving part fits a hinge to each letter.
function row(item, i) {
  const line = html`<span class="number split" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
<span class="destination split">${item.name || item.alt || item.year || String(i + 1)}</span>
${item.year && (item.name || item.alt) && html`<span class="year split">${item.year}</span>`}`;
  if (item.about || item.photo) return html`<details>
<summary>${line}</summary>
<div class="drawer">
${shot(item)}
${item.about && html`<p>${item.about}</p>`}
${item.href && html`<a href="${item.href}">${item.href}</a>`}
</div>
</details>`;
  return item.href ? html`<a href="${item.href}">${line}</a>` : html`<p>${line}</p>`;
}

const platform = (title, items, name) => items.length > 0 && html`<section class="${name}">
<h2>${title}</h2>
<ol>
${items.map((item, i) => html`<li>
${row(item, i)}
</li>
`)}
</ol>
</section>`;

export default {
  id: 'departures', name: 'Departures', says: 'Your name and news flip into place on a station board.',
  asks: ['lately', 'made'],
  style: { palette: 'pollen', type: 'signal', shape: 'cut', space: 'tight', paper: 'plain' },
  live: ['departures'],
  page: (me) => html`
<main>
<header>
<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
<path fill-rule="evenodd" d="M5 6Q5 1 16 1T27 6V21Q27 25 23 25L28 31H24L22 29H10L8 31H4L9 25Q5 25 5 21ZM11 4V6H21V4ZM8 8V16H24V8ZM12 25L11 27H21L20 25ZM9 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0M19.4 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0"/>
</svg>
<span>${me.words.departures}</span>
${clock(me)}
</header>
<div class="board">
<h1 class="split${me.name.length > 12 ? ' long' : ''}">${me.name}</h1>
${intro(me)}
${platform(me.words.lately, me.lately.map((name) => ({ name })), 'lately')}
${platform(me.words.made, me.made, 'made')}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${platform(me.words.find, me.links, 'find')}
</div>
</main>`,
  css: `
body { min-block-size: 100svh; display: grid; align-items: center; }
main {
  --case: light-dark(var(--ink), var(--paper));
  --type: light-dark(var(--paper), var(--ink));
  --signal: light-dark(var(--paper), var(--accent));
  --edge: color-mix(in srgb, var(--case) 75%, var(--type));
  --panel: color-mix(in srgb, var(--case) 93%, var(--type));
  inline-size: min(100% - 2 * min(3%, var(--gutter)), 59rem);
  margin: var(--gap) auto; border: var(--rule) solid var(--ink); border-radius: var(--corner);
  background: var(--case); color: var(--type); overflow-wrap: anywhere; container-type: inline-size;
  box-shadow: 0 .38rem var(--edge), 0 1.25rem 2.5rem -.75rem color-mix(in srgb, var(--ink) 25%, transparent);
}
header { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem .8rem; background: var(--signal); color: var(--case); padding: 1rem min(4%, 2rem); }
header svg { inline-size: 1.9rem; }
header span, h2 { font: var(--small-weight) 1.125rem/1.2 var(--small); text-transform: uppercase; letter-spacing: .065em; }
.clock { margin-inline-start: auto; font-size: .9rem; }
.board { padding: min(4%, 2rem); }
h1 { text-transform: uppercase; font-size: clamp(2.25rem, 9cqi, 5.5rem); margin-block-end: var(--row); }
h1.long { font-size: clamp(1.25rem, 5cqi, 2.4rem); }
.board > p { max-inline-size: 68ch; margin-block-start: var(--row); line-height: max(1.35, var(--text-lead)); }
.board > .ask { margin-block-start: var(--gap); }
section { margin-block-start: var(--gap); }
h2 { color: var(--signal); border-block-end: var(--rule) solid var(--edge); padding-block-end: .55rem; font-size: var(--small-size); }
li { border-block-end: var(--rule) solid var(--edge); break-inside: avoid; }
li > p, .find li > a, summary { display: grid; grid-template-columns: 3em minmax(0, 1fr) fit-content(25%) 1.2em; align-items: center; gap: .25rem .6rem; min-block-size: 2.9rem; padding-block: var(--row); font-size: clamp(1rem, 2.3cqi, 1.3rem); line-height: 1.3; }
summary { list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary::after, .find li > a::after { content: "+"; grid-column: 4; grid-row: 1; color: var(--signal); text-align: center; }
details[open] summary::after { content: "−"; }
.find li > a::after { content: "↗"; }
.board a { text-decoration: none; color: inherit; }
.board a:hover, summary:hover { background: var(--panel); }
.board :focus-visible { outline-color: var(--type); }
.drawer { padding-block: .5rem 1.25rem; max-inline-size: min(100%, 50ch); }
.drawer img { inline-size: min(100%, 18rem); margin-block-end: .75rem; border-radius: var(--corner); }
.drawer a { display: inline-flex; min-block-size: 2.75rem; align-items: center; text-decoration: underline; }
.split { font-family: var(--display); font-weight: var(--display-weight); line-height: 1.46; letter-spacing: 0; }
.number, .year { color: var(--signal); font-size: .91em; }
.number { direction: ltr; }
.destination { font-weight: 500; }
.destination .tile { padding-inline: .22em; }
.destination .tile::before { opacity: .13; }
.number .tile::before, .year .tile::before { opacity: .32; }
.find li > a { min-inline-size: 100%; }
.word { display: inline-block; max-inline-size: 100%; }
.tile {
  display: inline-block; position: relative; vertical-align: middle; min-inline-size: 1.02em; max-inline-size: 100%;
  text-align: center; line-height: 1.32; margin: .045em; border-radius: .1em;
  background: var(--panel); box-shadow: inset 0 1px var(--edge), 0 .08em .04em var(--case);
}
.tile::before, .tile::after {
  content: ""; position: absolute; inset-inline: 0; pointer-events: none;
}
.tile::before { inset-block-start: 50%; border-block-start: 1px solid var(--case); box-shadow: 0 1px var(--edge); z-index: 1; }
.tile::after { inset-block: 0 50%; background: color-mix(in srgb, var(--type) 4%, transparent); border-radius: inherit; }
/* A blank upper leaf falls away. The lower half of the letter lands on the same hinge. */
.flip .tile::after { background: var(--panel); transform-origin: center bottom; animation: lift .12s ease-in var(--wait) both; }
.flip .leaf, .flip .leaf::after { position: absolute; inset: 0; border-radius: inherit; clip-path: inset(50% 0 0); background: var(--panel); }
.flip .leaf { animation: uncover .25s step-end var(--wait) both; }
.flip .leaf::after {
  content: attr(data-face); animation: drop .13s ease-out calc(var(--wait) + .12s) backwards;
}
@keyframes uncover { to { visibility: hidden; } }
@keyframes lift { to { transform: perspective(5em) rotateX(-90deg); } }
@keyframes drop { from { transform: perspective(5em) rotateX(90deg); } }
@container (max-width: 37rem) {
  li > p, .find li > a, summary { grid-template-columns: 2.35em minmax(0, 1fr) 1em; gap: .2rem .4rem; }
  .find li > a::after, summary::after { grid-column: 3; }
  .year { grid-column: 2; }
  .number .tile { min-inline-size: .9em; }
}
@container (max-width: 15rem) {
  h1 { font-size: 1.6rem; }
  .number { display: none; }
  .destination { grid-column: 1 / 3; }
  .year { grid-column: 1 / 3; }
}
@media print, (forced-colors: active) {
  body { display: block; }
  main { background: none; color: var(--ink); box-shadow: none; border: 0; margin: 0 auto; }
  header, h2, .number, .year { color: inherit; background: none; }
  .tile, .word { display: inline; margin: 0; vertical-align: baseline; background: none; box-shadow: none; }
  .tile::before, .tile::after, .leaf { display: none; }
  .destination .tile { padding: 0; }
}
@media print {
  summary::after { display: none; }
  .drawer img { max-inline-size: 9rem; }
  .drawer { padding-block: 0 .5rem; }
  .find li > a[href^="http"]::after { content: attr(href); grid-column: 2 / -1; grid-row: 2; color: inherit; text-align: start; }
}`,
};
