import { html, raw } from '../html.js';
import { clock, intro, shot } from '../parts.js';

// Longest word in whole characters, so hero split-flap tiles fill the board width without breaking short names on phone
const flaps = (name) => Math.max(3, ...name.trim().split(/\s+/).map((w) => [...w].length));

// Every row across the board shares one exact column grid: gate, destination, year, indicator.
function row(item, i) {
  const label = item.name || item.alt || item.year || String(i + 1);
  const line = html`<span class="gate split" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
<span class="dest split">${label}</span>
${item.year && (item.name || item.alt) && html`<span class="year split">${item.year}</span>`}`;
  if (item.about || item.photo) return html`<details>
<summary>${line}</summary>
<div class="drawer">
${shot(item)}
${item.about && html`<p>${item.about}</p>`}
${item.href && html`<a href="${item.href}">${item.href.replace(/^https?:\/\//, '')}</a>`}
</div>
</details>`;
  return item.href ? html`<a class="row-link" href="${item.href}">${line}</a>` : html`<p class="row-plain">${line}</p>`;
}

const track = (title, items, name) => items.length > 0 && html`<section class="${name}">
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
  style: { palette: 'pollen', type: 'broadside', shape: 'cut', space: 'tight', paper: 'plain' },
  live: ['departures'],
  page: (me) => {
    const solo = !me.lately.length && !me.made.length && !me.ask && !me.links.length;
    return html`
<main>
<header>
<div class="brand">
<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
<path fill-rule="evenodd" d="M5 6Q5 1 16 1T27 6V21Q27 25 23 25L28 31H24L22 29H10L8 31H4L9 25Q5 25 5 21ZM11 4V6H21V4ZM8 8V16H24V8ZM12 25L11 27H21L20 25ZM9 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0M19.4 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0"/>
</svg>
<span class="board-title">${me.words.departures}</span>
</div>
${clock(me)}
</header>
<div class="board${solo ? ' solo' : ''}">
<div class="hero">
<h1 class="split${me.name.length > 14 ? ' long' : ''}" style="--flaps: ${flaps(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div class="notice">
${intro(me)}
</div>`}
</div>
${track(me.words.lately, me.lately.map((name) => ({ name })), 'lately')}
${track(me.words.made, me.made, 'made')}
${(me.ask || me.links.length > 0) && html`<div class="closing">
${me.ask && html`<p class="ask">${me.ask}</p>`}
${track(me.words.find, me.links, 'find')}
</div>`}
</div>
</main>`;
  },
  css: `
/* Full-window Solari board: matte housing, flat two-tone flaps, real hinge pins, pixel-aligned tracks */
body { min-block-size: 100svh; }
main {
  --case: light-dark(var(--ink), var(--paper));
  --type: light-dark(var(--paper), var(--ink));
  --signal: light-dark(var(--paper), var(--accent));
  --slot: color-mix(in srgb, var(--case) 76%, var(--type));
  --flap-top: color-mix(in srgb, var(--case) 89%, var(--type));
  --flap-bot: color-mix(in srgb, var(--case) 94%, var(--type));
  --pin: color-mix(in srgb, var(--case) 58%, var(--type));
  min-block-size: 100svh; display: grid; grid-template-rows: auto 1fr;
  background: var(--case); color: var(--type); overflow-wrap: anywhere; container-type: inline-size;
}
header {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem 1.5rem;
  background: var(--signal); color: var(--case);
  padding: clamp(.85rem, 2cqi, 1.35rem) clamp(1rem, 4cqi, 3.5rem);
  border-block-end: 4px solid var(--case);
}
.brand { display: flex; align-items: center; gap: .75rem; }
header svg { inline-size: 1.75rem; flex: none; }
.board-title { font: var(--display-weight) clamp(1.1rem, 2cqi, 1.45rem)/1.1 var(--display); letter-spacing: -.02em; }
.clock { font: var(--small-weight) clamp(.95rem, 1.4cqi, 1.1rem)/1.2 var(--small); font-variant-numeric: tabular-nums; }

.board {
  display: flex; flex-direction: column;
  inline-size: min(100%, 84rem); margin-inline: auto;
  padding: clamp(1.5rem, 4.5cqi, 4rem) clamp(1rem, 4cqi, 3.5rem) clamp(2.5rem, 6cqi, 5rem);
}
.board.solo { justify-content: center; }
.hero {
  display: grid; gap: clamp(1.5rem, 3.5cqi, 2.75rem);
  padding-block-end: clamp(2rem, 5cqi, 3.75rem);
  border-block-end: 3px solid var(--slot);
}
.board.solo .hero { border-block-end: 0; padding-block-end: 0; }
/* Hero flaps fill the full board width on both desktop and phone without awkward mid-word wraps */
h1 {
  font-size: clamp(2.25rem, min(72cqi / var(--flaps), 28svh), 13.5rem);
  line-height: 1.16; letter-spacing: 0; text-wrap: wrap;
}
h1.long { font-size: clamp(1.6rem, min(68cqi / var(--flaps), 12svh), 4.25rem); }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { font-size: clamp(3rem, 13cqi, 9.5rem); line-height: 1.25; }
.notice { display: grid; gap: .75rem; max-inline-size: 46rem; }
.notice p { font-size: clamp(1.2rem, 2.3cqi, 1.75rem); line-height: 1.3; }
.notice p + p { font-size: clamp(1.05rem, 1.6cqi, 1.25rem); color: color-mix(in srgb, var(--type) 86%, var(--case)); }

section { margin-block-start: clamp(2rem, 4.5cqi, 3.5rem); }
h2 {
  font: var(--display-weight) clamp(1rem, 1.5cqi, 1.15rem)/1.2 var(--display);
  letter-spacing: -.01em; color: var(--signal);
  padding-block-end: .65rem; border-block-end: 2px solid var(--slot);
}
ol { --cols: 3.6rem minmax(0, 1fr) fit-content(28%) 2.5rem; }
li { border-block-end: 1px solid var(--slot); break-inside: avoid; }
/* Higher specificity than BASE .find a so Find me rows align to the exact same 4-column grid */
.board .row-plain, .board .row-link, .board summary {
  display: grid; grid-template-columns: var(--cols); align-items: center; gap: .35rem clamp(.65rem, 1.8cqi, 1.4rem);
  min-block-size: 3.4rem; padding-block: max(var(--row), .65rem);
  font-size: clamp(1.05rem, 2.1cqi, 1.45rem); line-height: 1.25;
}
summary { list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
.board summary::after, .board .row-link::after { content: "+"; grid-column: 4; grid-row: 1; color: var(--signal); text-align: center; font-weight: 700; font-size: 1.15em; }
details[open] summary::after { content: "−"; }
.board .row-link::after { content: "↗"; }
.board a { text-decoration: none; color: inherit; }
.board .row-link { inline-size: 100%; }
@media (hover: hover) { .board .row-link:hover, .board summary:hover { background: var(--flap-top); } }
.board :focus-visible { outline: 2px solid var(--signal); outline-offset: -2px; }

.drawer { padding-block: .5rem 1.75rem; padding-inline-start: 4.9rem; max-inline-size: min(100%, 48rem); display: grid; gap: 1rem; }
.drawer img { inline-size: min(100%, 30rem); }
.drawer p { font-size: clamp(1.05rem, 1.5cqi, 1.2rem); line-height: 1.48; }
.drawer a { display: inline-flex; min-block-size: 2.75rem; align-items: center; color: var(--signal); text-decoration: underline; text-underline-offset: .25em; }

/* Flat two-tone mechanical flaps with hinge seam, side hinge pins, and flat stack thickness */
.split { font-family: var(--display); font-weight: var(--display-weight); letter-spacing: 0; }
.gate, .year { color: var(--signal); font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }
.gate { font-size: .88em; }
.year { font-size: .88em; justify-self: end; }
.dest { font-weight: 600; }
.word { display: inline-block; max-inline-size: 100%; }
.tile {
  display: inline-block; position: relative; vertical-align: middle;
  min-inline-size: 1.04em; max-inline-size: 100%; text-align: center;
  line-height: 1.22; padding-inline: .1em; margin: .04em .04em; border-radius: .08em;
  background: var(--flap-bot);
  box-shadow: inset 0 1px 0 var(--slot), 0 .06em 0 var(--case), 0 .085em 0 var(--slot);
}
.dest .tile { padding-inline: .28em; text-align: start; }
h1 .tile { min-inline-size: 1.02em; padding-inline: .06em; margin: .035em .04em; box-shadow: inset 0 2px 0 var(--slot), 0 .05em 0 var(--case), 0 .075em 0 var(--slot); }
.tile::after {
  content: ""; position: absolute; inset-inline: 0; inset-block: 0 50%;
  background: var(--flap-top); border-radius: .08em .08em 0 0; pointer-events: none; z-index: 0;
}
.tile::before {
  content: ""; position: absolute; inset-inline: 0; inset-block-start: 50%; block-size: 1px;
  background: var(--case); border-inline: 2px solid var(--pin); pointer-events: none; z-index: 2;
}
.tile > .glyph { position: relative; z-index: 1; }
h1 .tile::before { block-size: clamp(2px, .035em, 5px); inset-block-start: calc(50% - clamp(1px, .018em, 2.5px)); border-inline-width: clamp(3px, .06em, 8px); }
.dest .tile::before { opacity: .42; }

/* Closing announcement and boarding links */
.closing { margin-block-start: auto; padding-block-start: clamp(2.5rem, 6cqi, 5rem); }
.ask { font: var(--display-weight) clamp(1.35rem, 3cqi, 2.4rem)/1.18 var(--display); letter-spacing: -.02em; max-inline-size: 32ch; color: var(--signal); }
.closing section { margin-block-start: clamp(1.5rem, 3.5cqi, 2.5rem); }
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Upper leaf folds down on its hinge while the lower face lands cleanly beneath, never blanking out */
.flip .tile::after {
  content: attr(data-face); display: grid; place-items: center;
  inset-block: 0; clip-path: inset(0 0 50%);
  background: var(--flap-top); transform-origin: center center; z-index: 3;
  animation: lift .14s ease-in var(--wait) forwards;
}
.flip .leaf, .flip .leaf::after { position: absolute; inset: 0; border-radius: inherit; clip-path: inset(50% 0 0); background: var(--flap-bot); z-index: 3; }
.flip .leaf { animation: uncover .28s step-end var(--wait) forwards; }
.flip .leaf::after { content: attr(data-face); display: grid; place-items: center; animation: drop .14s ease-out calc(var(--wait) + .14s) both; }
@keyframes uncover { to { visibility: hidden; } }
@keyframes lift { to { transform: perspective(6em) rotateX(-90deg); } }
@keyframes drop { from { transform: perspective(6em) rotateX(90deg); } }

@container (max-width: 39rem) {
  ol { --cols: 2.9rem minmax(0, 1fr) 1.8rem; }
  .board .row-link::after, .board summary::after { grid-column: 3; }
  .year { grid-column: 2; justify-self: start; }
  .drawer { padding-inline-start: 0; }
}
@container (max-width: 17rem) {
  h1, h1.long { font-size: 1.7rem; }
  .gate { display: none; }
  ol { --cols: minmax(0, 1fr) 1.5rem; }
  .dest, .year { grid-column: 1; }
  .board .row-link::after, .board summary::after { grid-column: 2; }
}
@media print, (forced-colors: active) {
  body, main { min-block-size: auto; display: block; background: none; color: var(--ink); }
  header, h2, .gate, .year, .ask, .board a, .drawer a, .notice p, .notice p + p { color: var(--ink); background: none; }
  header, .hero, h2, li { border-color: color-mix(in srgb, var(--ink) 30%, transparent); }
  .tile, h1 .tile, .dest .tile, .word { display: inline; margin: 0; padding: 0; vertical-align: baseline; background: none; box-shadow: none; }
  .tile::before, .tile::after, .leaf { display: none; }
}
@media print {
  header, .board { padding-inline: 0; }
  h1 { font-size: 3.5rem; }
  .board summary::after, .board .row-link::after { display: none; }
  .drawer { padding-inline-start: 0; }
  .drawer img { max-inline-size: 10rem; }
  .board .find .row-link[href^="http"]::after { display: block; content: attr(href); grid-column: 2 / -1; grid-row: 2; color: var(--ink); font-size: .85em; text-align: start; }
}`,
};
