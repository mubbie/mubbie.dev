import { html } from '../html.js';
import { clock, find, hello, list, named } from '../parts.js';

const cls = (name) => name && html` class="${name}"`;
// A very long word in a name would be chopped in half at full size, so it gets a smaller one
const step = (name) => { const longest = Math.max(...name.split(/\s+/).map((word) => [...word].length)); return longest > 20 ? 'longest' : longest > 11 ? 'long' : ''; };

// A photo as a print. What's in the picture is written on the back, and pressing the print turns it over
const print = (p, name) => html`<figure${cls(name)}>
${p.alt ? html`<details>
<summary><img src="${p.photo}" alt="${p.alt}"></summary>
<p class="back">${p.alt}</p>
</details>` : html`<img src="${p.photo}" alt="${p.name ?? ''}">`}
${p.caption && html`<figcaption>${p.caption}</figcaption>`}
</figure>`;
// The pen strokes from the signature pad, one path for each time the pen came down
const signed = (me) => html`<svg class="signed" viewBox="-2 -2 148 68" role="img" aria-label="${me.full}">
${me.signature.split(/(?=M)/).map((stroke) => html`<path d="${stroke}"/>\n`)}</svg>`;
const card = (title, inside, name = 'card') => html`<li class="${name}">
<h2>${title}</h2>
${inside}
</li>`;

// Photos and words take turns, so no stretch of the book is all one or the other
const mixed = (prints, words) => {
  const all = [...prints];
  words.forEach((w, i) => all.splice(Math.round(((i + 1) * (prints.length + 1)) / (words.length + 1)) + i, 0, w));
  return all;
};

export default {
  id: 'scrapbook', name: 'Scrapbook', says: 'Photos and scraps laid out by hand, with something written on the back.',
  asks: ['photos', 'photo', 'deck', 'loves', 'stops', 'lately', 'signature', 'hellos'],
  style: { palette: 'marmalade', type: 'margins', shape: 'soft', space: 'regular', paper: 'fleck' },
  live: ['scrapbook'],
  // Things made are left out. Their photos can go in with the others
  page: (me) => {
    const slips = me.deck.map((d) => html`<li class="slip">
<dl>
<dt>${d.label}</dt>
<dd>${d.answer}</dd>
</dl>
</li>`);
    const cards = [
      me.loves.length > 0 && card(me.words.loves, html`<ul>
${me.loves.map((l) => html`<li>
<h3>${named(l)}</h3>
${l.why && html`<p>${l.why}</p>`}
${l.year && html`<p class="year">${l.year}</p>`}
</li>
`)}</ul>`),
      me.stops.length > 0 && card(me.words.stops, html`<ol>
${me.stops.map((s) => html`<li>
${s.year && html`<p class="year">${s.year}</p>`}
<h3>${s.name}</h3>
${s.what && html`<p>${s.what}</p>`}
</li>
`)}</ol>`, 'card stops'),
      me.lately.length > 0 && card(me.words.lately, list(me.lately)),
    ].filter(Boolean);
    // A slip, then a card, then a slip, for as long as there are both
    const words = Array.from({ length: Math.max(slips.length, cards.length) }, (_, i) => [slips[i], cards[i]]).flat().filter(Boolean);
    const bits = mixed(me.photos.filter((p) => p.photo).map((p) => html`<li class="print">
${print(p)}
</li>`), words);
    return html`
<main>
<header>
<div class="label">
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1${cls(step(me.name))}>${me.name}</h1>
${me.days && html`<p>${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
${me.signature && signed(me)}
</div>
${me.photo && print({ photo: me.photo, alt: me.alt, name: me.full }, 'me')}
</header>
${bits.length > 0 && html`<ul class="spread">
${bits.map((b) => html`${b}\n`)}</ul>`}
${(me.ask || me.links.length > 0 || me.city) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
/* A shadow has to be dark even when the paper is, so it's the one color here that isn't mixed from yours.
   --scrap is what a scrap is made of: your paper, a shade lighter than the page when the page is dark */
main { --scrap: light-dark(var(--paper), color-mix(in srgb, var(--paper) 94%, var(--ink))); --shade: light-dark(color-mix(in srgb, var(--ink) 26%, transparent), rgb(0 0 0 / 0.55)); --lift: 0 0.0625rem 0.125rem var(--shade), 0 0.75rem 1.5rem -0.875rem var(--shade); inline-size: min(100% - 2 * var(--gutter), 70rem); margin-inline: auto; padding-block: clamp(2rem, 7vw, 5rem); }

/* Everything on the page is a scrap: a label, a print, a slip or a card. They share an edge and a shadow */
.label, figure, .slip, .card, footer { border-radius: calc(var(--corner) / 3); box-shadow: var(--lift); }
.label, figure, .card, footer { background-color: var(--scrap); outline: 1px solid color-mix(in srgb, var(--line) 60%, transparent); }

header { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2rem; }
.label { flex: 0 1 26rem; min-inline-size: 0; padding: clamp(1.5rem, 5vw, 2.5rem); rotate: -1.2deg; border-block-start: 0.5rem solid var(--accent); }
.hi { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1 { font-size: min(var(--display-size), 20vw); }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }
.label p { margin-block-start: 0.75rem; }
.label .hi { margin: 0; }
.label .own { margin-block-start: 0.375rem; color: var(--soft); }
.signed { display: block; inline-size: min(11rem, 100%); margin-block-start: 1rem; fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.me { flex: 0 1 17rem; rotate: 2deg; }

/* The spread. Scraps sit in rows and fill them, which is the order underneath.
   The looseness is each one leaning and sitting a little high or low, set just below */
.spread { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1.75rem 2rem; margin-block-start: 2.5rem; }
.spread > li { rotate: var(--lean, 0deg); translate: 0 var(--drop, 0rem); transition: rotate 0.3s, scale 0.3s; }
.spread > :nth-child(5n + 1) { --lean: -1.4deg; --drop: 0.5rem; }
.spread > :nth-child(5n + 2) { --lean: 0.9deg; --drop: -0.625rem; }
.spread > :nth-child(5n + 3) { --lean: -0.5deg; --drop: 0.75rem; }
.spread > :nth-child(5n + 4) { --lean: 1.6deg; --drop: -0.25rem; }
.spread > :nth-child(5n + 5) { --lean: -0.9deg; --drop: 0.25rem; }
.print { flex: 1 1 15rem; max-inline-size: 24rem; }
.print:nth-child(3n) { flex-basis: 19rem; max-inline-size: 30rem; }
.slip { flex: 0 1 13rem; }
/* Cards hold lists, and a long list leaning would lean a long way, so they lie straight */
.spread > .card { flex: 1 1 18rem; max-inline-size: 26rem; --lean: 0deg; }

/* A print: the photo, a border of paper, and room underneath to write on */
figure { position: relative; padding: 0.625rem; }
figure img { inline-size: 100%; }
figcaption { padding: 0.625rem 0.125rem 0; font: var(--display-weight) 1.2em/1.2 var(--display); letter-spacing: calc(var(--display-track) / 2); }
summary { display: block; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary:focus-visible { outline: none; }
figure:has(summary:focus-visible) { outline: 2px solid var(--accent); outline-offset: 0.25rem; }
/* The back of the print covers the whole of it. Presses go through to the photo underneath, which is what turns it */
.back { position: absolute; inset: 0; display: grid; place-content: center; padding: 1.25rem; border-radius: inherit; background-color: color-mix(in srgb, var(--paper) 92%, var(--ink)); font: var(--display-weight) 1.35em/1.2 var(--display); letter-spacing: calc(var(--display-track) / 2); text-align: center; pointer-events: none; }
/* Turning over: the print swings edge on, and comes back round as its other side */
figure:has(details[open]) { animation: turn 0.6s; }
figure:has(details[open]) .back { animation: other-side 0.6s; }
/* Turning back is the same swing the other way. The script asks for it, since a details shuts in an instant */
figure.turning:has(details[open]) { animation-name: turn-back; }
figure.turning:has(details[open]) .back { animation-name: this-side; }
@keyframes turn { 0% { transform: perspective(60rem) rotateY(0); animation-timing-function: ease-in; } 50% { transform: perspective(60rem) rotateY(90deg); } 50.01% { transform: perspective(60rem) rotateY(-90deg); animation-timing-function: ease-out; } 100% { transform: perspective(60rem) rotateY(0); } }
@keyframes turn-back { 0% { transform: perspective(60rem) rotateY(0); animation-timing-function: ease-in; } 50% { transform: perspective(60rem) rotateY(-90deg); } 50.01% { transform: perspective(60rem) rotateY(90deg); animation-timing-function: ease-out; } 100% { transform: perspective(60rem) rotateY(0); } }
@keyframes other-side { 0%, 50% { opacity: 0; } 50.01%, 100% { opacity: 1; } }
@keyframes this-side { 0%, 50% { opacity: 1; } 50.01%, 100% { opacity: 0; } }
@media (hover: hover) { .spread > .print:hover { rotate: 0deg; scale: 1.02; } }

/* A slip is a strip of your color with paper-colored words */
.slip { padding: 0.875rem 1rem; background-color: var(--accent); color: var(--paper); }
.slip dl, .slip dd { margin: 0; }
.slip dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.slip dd { margin-block-start: 0.25rem; font: var(--display-weight) 1.45em/1.15 var(--display); letter-spacing: calc(var(--display-track) / 2); }

.card { padding: 1.25rem 1.375rem; }
h2 { margin-block-end: 0.5rem; color: var(--accent); }
.card li { padding-block: calc(var(--row) / 2); border-block-start: var(--rule) dashed var(--line); }
.card h3 { font-weight: 600; }
.card h3 a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
.card li p { color: var(--soft); }
.year { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
/* How I got here reads like a ticket: the year on a stub, torn along the dashes */
.stops li:has(.year) { display: grid; grid-template-columns: 3.75rem minmax(0, 1fr); column-gap: 1rem; }
.stops li > * { grid-column: 2; }
.stops .year { grid-column: 1; grid-row: 1 / span 3; padding-block-start: 0.2em; border-inline-end: var(--rule) dashed var(--line); color: var(--accent); }

/* On a phone there's one scrap to a row, so prints take turns sitting left and right */
@media (max-width: 36rem) {
  .spread > .print { flex: 0 1 88%; }
  .spread > .print:nth-child(odd) { margin-inline-end: auto; }
  .spread > .print:nth-child(even) { margin-inline-start: auto; }
}

footer { inline-size: min(100%, 30rem); margin: 3.5rem auto 0; padding: 1.5rem; rotate: 0.6deg; }
.ask { font: var(--display-weight) 1.5em/1.2 var(--display); letter-spacing: calc(var(--display-track) / 2); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-block-start: 0.5rem; }
.clock { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

@media print {
  .label, figure, .slip, .card, footer { box-shadow: none; outline: 1px solid var(--line); break-inside: avoid; }
  .slip { background: none; color: var(--ink); }
  /* On paper the back of each print is written under it */
  figure details::details-content { content-visibility: visible; }
  .back { position: static; display: block; padding: 0.5rem 0 0; background: none; text-align: start; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`,
};
