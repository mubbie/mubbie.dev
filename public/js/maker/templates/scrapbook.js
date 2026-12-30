import { html } from '../html.js';
import { clock, find, hello, list, named, wide } from '../parts.js';

const cls = (name) => name && html` class="${name}"`;

// A photo, held by its corners. What's in the picture is written on the back, and pressing the photo turns it over
const print = (p, name) => html`<figure${cls(name)}>
${p.alt ? html`<details>
<summary><img src="${p.photo}" alt="${p.alt}"></summary>
<p class="back">${p.alt}</p>
</details>` : html`<div><img src="${p.photo}" alt="${p.name ?? ''}"></div>`}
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
  id: 'scrapbook', name: 'Scrapbook', says: 'An album with your handwriting beside the photos and a few words on their backs.',
  asks: ['photos', 'photo', 'deck', 'loves', 'stops', 'lately', 'signature', 'hellos'],
  style: { palette: 'marmalade', type: 'margins', shape: 'cut', space: 'regular', paper: 'plain' },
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
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
<div class="label">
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
main { max-inline-size: 90rem; margin-inline: auto; padding: clamp(1.25rem, 4vw, 4rem); container-type: inline-size; }

/* You write straight onto an album's page, so the words here have no box around them */
header { display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; }
header:has(.me) { grid-template-columns: minmax(0, 1fr) minmax(0, 36cqi); column-gap: 4cqi; --room: 54cqi; }
h1 { font-size: clamp(2.25rem, var(--room, 84cqi) / (var(--wide) * var(--display-set)), 26rem); line-height: .85; letter-spacing: calc(var(--display-track) / 2); rotate: -3deg; transform-origin: 0 100%; margin-block: .08em .22em; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.4; --display-set: 1.1; }
/* With no photos yet, the page itself is the first thing mounted in the book, held by the same corners */
main:not(:has(figure, .spread)) header { position: relative; align-content: center; min-block-size: min(62svh, 62cqi); padding: clamp(1.75rem, 5cqi, 4.5rem); background: color-mix(in srgb, var(--paper) 72%, #fff); box-shadow: 0 .1rem .5rem rgb(0 0 0 / .22); rotate: -1deg; --room: 74cqi; }
.label > p { font-size: clamp(1.2rem, 1.9cqi, 1.6rem); line-height: 1.35; max-inline-size: 26em; }
.hi, figcaption, .ask, .slip dd { font-family: var(--display); font-weight: var(--display-weight); }
.hi { font-size: 2.1rem; }
.label .own { margin-block-start: .5rem; }
.signed { display: block; inline-size: min(14rem, 100%); margin-block-start: 1.25rem; fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.me { grid-column: 2; grid-row: 1 / span 3; rotate: 2.5deg; }

/* The spread. Everything sits in rows and fills them, which is the order underneath.
   The looseness is each one leaning and sitting a little high or low, set just below */
.spread { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: clamp(2.25rem, 5cqi, 4.5rem) clamp(1.5rem, 4cqi, 4rem); margin-block-start: clamp(3rem, 8cqi, 7rem); }
.spread > li { rotate: var(--lean, 0deg); translate: 0 var(--drop, 0rem); transition: rotate .3s; }
.spread > :nth-child(5n + 1) { --lean: -2.2deg; --drop: .75rem; }
.spread > :nth-child(5n + 2) { --lean: 1.4deg; --drop: -1rem; }
.spread > :nth-child(5n + 3) { --lean: -.7deg; --drop: 1.25rem; }
.spread > :nth-child(5n + 4) { --lean: 2deg; --drop: -.5rem; }
.spread > :nth-child(5n + 5) { --lean: -1.5deg; --drop: .5rem; }
.print { flex: 1 1 20rem; max-inline-size: 30rem; }
.print:nth-child(3n + 1) { flex-basis: 30rem; max-inline-size: 46rem; }

/* A photo is held by four paper corners. They're drawn over it, so its edges tuck in */
figure { position: relative; }
summary, figure > div { display: block; position: relative; list-style: none; cursor: pointer; }
figure > div { cursor: auto; }
summary::-webkit-details-marker { display: none; }
figure img { inline-size: 100%; box-shadow: 0 .1rem .5rem rgb(0 0 0 / .22); }
summary::after, figure > div::after, main:not(:has(figure, .spread)) header::after { content: ""; position: absolute; inset: -.4rem; pointer-events: none; --in: var(--ink) 50%, transparent 50.5%; background: linear-gradient(135deg, var(--in)) 0 0, linear-gradient(225deg, var(--in)) 100% 0, linear-gradient(45deg, var(--in)) 0 100%, linear-gradient(315deg, var(--in)) 100% 100%; background-size: 2.1rem 2.1rem; background-repeat: no-repeat; }
figcaption { margin-block-start: 1rem; font-size: clamp(1.6rem, 2.3cqi, 2.1rem); line-height: 1.1; }
summary:focus-visible { outline: .2rem solid var(--accent); outline-offset: .75rem; }
/* The back of the photo covers its front. Presses go through to the photo, which is what turns it */
.back { position: absolute; inset: 0; z-index: 1; display: grid; place-content: safe center; overflow: auto; padding: 1.5rem; background: color-mix(in srgb, var(--paper) 90%, var(--ink)); font: var(--display-weight) 1.7em/1.15 var(--display); text-align: center; pointer-events: none; }
details { position: relative; }
/* Turning over: the photo swings edge on, and comes back round as its other side */
details[open] { animation: turn .6s; }
details[open] .back { animation: other-side .6s; }
/* Turning back is the same swing the other way. The script asks for it, since a details shuts in an instant */
.turning details[open] { animation-name: turn-back; }
.turning details[open] .back { animation-name: this-side; }
@keyframes turn { 0% { transform: perspective(60rem) rotateY(0); animation-timing-function: ease-in; } 50% { transform: perspective(60rem) rotateY(90deg); } 50.01% { transform: perspective(60rem) rotateY(-90deg); animation-timing-function: ease-out; } 100% { transform: perspective(60rem) rotateY(0); } }
@keyframes turn-back { 0% { transform: perspective(60rem) rotateY(0); animation-timing-function: ease-in; } 50% { transform: perspective(60rem) rotateY(-90deg); } 50.01% { transform: perspective(60rem) rotateY(90deg); animation-timing-function: ease-out; } 100% { transform: perspective(60rem) rotateY(0); } }
@keyframes other-side { 0%, 50% { opacity: 0; } 50.01%, 100% { opacity: 1; } }
@keyframes this-side { 0%, 50% { opacity: 1; } 50.01%, 100% { opacity: 0; } }

/* A slip is a torn-off strip of your color. A card is a dark one, for the lists */
.slip { flex: 0 1 19rem; padding: 1.1rem 1.4rem 1.3rem; background: var(--accent); color: var(--paper); clip-path: polygon(0 0, 100% 0, 100% 100%, 96% 95%, 91% 100%, 86% 96%, 80% 100%, 74% 95%, 67% 100%, 60% 96%, 54% 100%, 47% 95%, 41% 99%, 34% 95%, 28% 100%, 21% 96%, 15% 100%, 9% 95%, 4% 99%, 0 96%); }
.slip dl, .slip dd { margin: 0; }
.slip dd { font-size: clamp(2rem, 3cqi, 2.6rem); line-height: 1; margin-block: .2rem .3rem; }
.spread > .card { flex: 1 1 22rem; max-inline-size: 34rem; padding: clamp(1.5rem, 3cqi, 2.5rem); background: var(--ink); color: var(--paper); --lean: 0deg; --drop: 0rem; }
h2 { margin-block-end: 1rem; font: var(--display-weight) 2.4rem/1 var(--display); letter-spacing: 0; }
.card li + li { margin-block-start: 1rem; }
.card h3 { font-weight: 600; font-size: 1.1em; }
.card a { display: inline-flex; align-items: center; min-block-size: 2.75rem; text-decoration-color: currentColor; }
.card a:hover { color: inherit; }
.stops li:has(.year) { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 1.25rem; }
.stops li > * { grid-column: 2; }
.year { unicode-bidi: normal; }
.stops .year { grid-column: 1; grid-row: 1 / span 3; }

footer { margin-block-start: clamp(4rem, 11cqi, 9rem); }
.ask { font-size: clamp(2.75rem, 7.4cqi, 7rem); line-height: .92; max-inline-size: 13em; rotate: -1.5deg; text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; margin-block-start: 2rem; font-size: 1.2em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
.clock { margin-block-start: 1rem; }

/* On a phone there's one to a row, so photos take turns sitting left and right */
@container (max-width: 38rem) {
  header:has(.me) { grid-template-columns: minmax(0, 1fr); --room: 84cqi; }
  .me { grid-column: 1; grid-row: auto; margin-block-start: 2.5rem; }
  .spread { row-gap: 3.5rem; }
  .spread > li { --drop: 0rem !important; }
  .spread > .print { flex: 0 1 92%; }
  .spread > .print:nth-child(odd) { margin-inline-end: auto; }
  .spread > .print:nth-child(even) { margin-inline-start: auto; }
}
@media (forced-colors: active) { .slip, .card { border: 1px solid; } }
@media print {
  main { padding: 0; font-size: 1rem; }
  h1 { font-size: 6rem; }
  .spread { gap: 1.5rem; margin-block-start: 2rem; }
  .spread > li { break-inside: avoid; }
  .print, .print:nth-child(3n + 1) { flex: 0 1 14rem; }
  .slip, .spread > .card { background: none; color: var(--ink); clip-path: none; padding: 0; }
  .slip dd, h2, figcaption { font-size: 1.4rem; }
  .ask { font-size: 2.5rem; }
  /* On paper the back of each photo is written under it */
  figure details::details-content { content-visibility: visible; }
  .back { position: static; display: block; padding: .5rem 0 0; background: none; text-align: start; font-size: 1.1rem; }
  /* One link to a line, so each address has room to be written out after its name */
  .find, .find a { display: block; min-block-size: 0; }
}`,
};
