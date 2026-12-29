import { html } from '../html.js';
import { clock, find, hello, photo } from '../parts.js';

const cls = (name) => name && html` class="${name}"`;
// How wide the longest word of a name is, in ems. A name with nothing after it is set as big as the page allows
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? .98 : /[ijltfrI1.,'’-]/.test(c) ? .4 : /\p{Lu}/u.test(c) ? .72 : .6);
const wide = (name) => Math.max(...name.split(/\s+/).map((word) => [...word].reduce((sum, c) => sum + em(c), 0))).toFixed(2);
// The longer an answer, the smaller it's set, so the biggest one never fills more than a screen
const length = (text) => ([...text].length > 170 ? 'longest' : [...text].length > 85 ? 'long' : '');
// One question and what they said to it. <bdi> lets a question in another language than the page keep its own direction
// A row that can change places with the line lifted out says which of those lines it holds
const asked = (question, answer, name, holds = -1) => answer && html`<div${cls(name)}${holds > -1 && html` data-holds="${holds}"`}>
<dt><bdi>${question}</bdi></dt>
<dd>${answer}</dd>
</div>
`;
// One answer from the deck, lifted out and set large the way a magazine does it.
// With more than one to show it's a button, and each press brings the next
const pulled = (lift) => {
  const inside = html`<span class="about">${lift[0].label}</span> <span class="said">${lift[0].answer}</span>`;
  return lift.length > 1 ? html`<button class="pull" type="button" data-pulls="${JSON.stringify(lift.map((d) => [d.answer, d.label]))}">${inside}</button>` : html`<p class="pull">${inside}</p>`;
};

export default {
  id: 'interview', name: 'Interview', says: 'Your answers run as an interview, with the questions left in.',
  asks: ['deck', 'made', 'lately', 'photo', 'hellos'],
  style: { palette: 'pool', type: 'folio', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['interview'],
  page: (me) => {
    const deck = me.deck.filter((d) => d.answer && d.label);
    // Only a short answer is lifted out. A long one at that size would fill the screen
    const lift = deck.filter((d) => [...d.answer].length <= 60);
    // The first thing they say opens the piece, as large as the page can set it
    const [first, second] = me.days ? [[me.words.qdays, me.days], [me.words.qown, me.own]] : [[me.words.qown, me.own], []];
    return html`
<main>
<header>
<div>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
</div>
${clock(me)}
</header>
${first[1] && html`<dl class="opening ${length(first[1])}">
${asked(...first)}</dl>`}
${(me.photo || second[1] || me.made.length > 0 || me.lately.length > 0) && html`<div class="spread">
${me.photo && html`<figure>
${photo(me)}
</figure>`}
<dl>
${asked(...second)}${asked(me.words.made, me.made.length > 0 && html`<ul>
${me.made.map((t) => html`<li>${t.href ? html`<a href="${t.href}">${t.name || t.alt || me.words.made}</a>` : t.name || t.alt || me.words.made}${t.about && html` <span>${t.about}</span>`}</li>\n`)}</ul>`)}${asked(me.words.lately, me.lately.length > 0 && html`<ul>
${me.lately.map((l) => html`<li>${l}</li>\n`)}</ul>`)}</dl>
</div>`}
${lift.length > 0 && pulled(lift)}
${(deck.length > (lift.length ? 1 : 0) || me.ask || me.links.length > 0) && html`<div class="spread">
<dl>
${deck.filter((d) => d !== lift[0]).map((d) => asked(d.label, d.answer, '', lift.indexOf(d)))}${asked(me.words.qask, me.ask, 'last')}</dl>
${find(me)}
</div>`}
</main>`;
  },
  css: `
/* A magazine spread. The words keep to a column on the far side of the page, a picture takes the near
   side, and the two largest answers run across both. --edge is the room at the sides */
main { --edge: clamp(1.25rem, 5vw, 5rem); --gutter: clamp(2rem, 6cqi, 6rem); max-inline-size: 100rem; margin-inline: auto; padding: clamp(1.25rem, 3.5vw, 3rem) var(--edge) clamp(3rem, 8vw, 7rem); container-type: inline-size; }
header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .5rem 2rem; }
h1 { font-size: clamp(2rem, 4.2cqi, 3.75rem); line-height: 1; }
.hi, .clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
/* A name with nothing after it yet is the whole page */
header:only-child { display: block; }
header:only-child h1 { font-size: clamp(3rem, min(92cqi / (var(--wide) * var(--display-set, 1)), 44cqi), 32rem); line-height: .9; }

dl, dd, figure { margin: 0; }
/* Two voices at one size. The questions are in the plain letters and the accent color, the answers in the display letters and ink */
dt, dd, .about { font: var(--display-weight) clamp(1.5rem, 2.7cqi, 2.4rem)/1.14 var(--display); letter-spacing: calc(var(--display-track) / 2); }
dt, .about { color: var(--accent); font: var(--text-weight) clamp(1.26rem, 2.27cqi, 2rem)/1.2 var(--text); letter-spacing: var(--text-track); }
dt { margin-block-end: .3em; }
/* The opening answer, enormous, in their own quotation marks. The first mark hangs outside the edge of the words */
.opening { margin-block-start: clamp(2.5rem, 9cqi, 8rem); }
.opening dd, .said { font: var(--display-weight) clamp(3rem, 9.8cqi, 12.5rem)/.98 var(--display); letter-spacing: var(--display-track); text-wrap: balance; quotes: auto; text-indent: -.42em; padding-inline-start: .42em; margin-inline-start: -.42em; }
.opening dd::before, .said::before { content: open-quote; }
.opening dd::after, .said::after { content: close-quote; }
.opening.long dd { font-size: clamp(2.1rem, 6cqi, 8rem); line-height: 1.02; }
.opening.longest dd { font-size: clamp(1.6rem, 3.6cqi, 5rem); line-height: 1.1; }
:is(.opening dd, .said, h1):is(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { line-height: 1.35; letter-spacing: 0; }

/* The rest of the talk, each question over its answer */
.spread { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: var(--gutter); align-items: start; margin-block-start: clamp(3rem, 9cqi, 8rem); }
.spread > * { grid-column: 2; }
.spread > figure { grid-column: 1; grid-row: 1 / span 2; position: sticky; inset-block-start: 1.5rem; }
/* The picture runs off the near edge of the page */
.me { inline-size: calc(100% + var(--edge)); max-inline-size: none; margin-inline-start: calc(-1 * var(--edge)); }
.spread div + div { margin-block-start: clamp(2rem, 4cqi, 3.5rem); }
dd li + li { margin-block-start: .6rem; }
dd li span { display: block; margin-block-start: .15rem; color: var(--soft); font: var(--text-weight) var(--text-size)/var(--text-lead) var(--text); letter-spacing: var(--text-track); }
dd a { text-decoration-thickness: .06em; }
.last dd { font-size: clamp(2rem, 5cqi, 4.75rem); line-height: 1.02; letter-spacing: var(--display-track); text-wrap: balance; }
/* Where to find them comes straight after the last answer, in the same voice */
.find { display: flex; flex-wrap: wrap; gap: 0 2rem; margin-block-start: clamp(1rem, 2cqi, 1.75rem); font: var(--display-weight) clamp(1.3rem, 2.2cqi, 1.9rem)/1.2 var(--display); letter-spacing: calc(var(--display-track) / 2); }

/* The line lifted out, across the whole spread */
.pull { display: block; inline-size: 100%; margin-block-start: clamp(3rem, 9cqi, 8rem); color: var(--accent); text-align: start; }
.about, .said { display: block; }
.about { margin-block-end: .3em; color: var(--ink); }
.said { font-size: clamp(2.4rem, 8cqi, 10.5rem); overflow-wrap: anywhere; }
.pull span { transition: opacity .2s, translate .2s; }
/* The script fades one line out before it swaps in the next */
.pull.leaving span { opacity: 0; translate: 0 .5rem; }

/* On a narrow page everything takes the full width, and the picture runs off both edges */
@container (max-width: 44rem) {
  .spread { display: block; }
  .spread > figure { position: static; margin-block-end: 2.5rem; }
  .me { inline-size: calc(100% + 2 * var(--edge)); }
}
@media print {
  main { padding: 0; }
  /* Nothing hangs past the edge of a sheet of paper */
  .opening dd, .said { margin-inline-start: 0; }
  .spread > figure { position: static; }
  .spread div { break-inside: avoid; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; font-size: 1rem; }
  .find a { display: block; min-block-size: 0; }
}`,
};
