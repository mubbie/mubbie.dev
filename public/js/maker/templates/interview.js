import { html } from '../html.js';
import { clock, find, hello, named, photo } from '../parts.js';

const cls = (name) => name && html` class="${name}"`;
// A very long word in a name would be chopped in half at full size, so it gets a smaller one
const step = (name) => { const longest = Math.max(...name.split(/\s+/).map((word) => [...word].length)); return longest > 20 ? 'longest' : longest > 11 ? 'long' : ''; };
// One question and what they said to it. <bdi> lets a question in another language than the page keep its own direction
const asked = (question, answer, name) => answer && html`<div${cls(name)}>
<dt><bdi>${question}</bdi></dt>
<dd>${answer}</dd>
</div>
`;
// One answer from the deck, set large the way a magazine lifts a line out of an interview.
// With more than one to show it's a button, and each press brings the next
const pulled = (deck) => {
  const inside = html`<span class="said">${deck[0].answer}</span> <span class="about">${deck[0].label}</span>`;
  return deck.length > 1 ? html`<button class="pull" type="button" data-pulls="${JSON.stringify(deck.map((d) => [d.answer, d.label]))}">${inside}</button>` : html`<p class="pull">${inside}</p>`;
};

export default {
  id: 'interview', name: 'Interview', says: 'Your answers as an interview, with the questions left in.',
  asks: ['deck', 'made', 'lately', 'photo', 'hellos', 'city'],
  style: { palette: 'blueprint', type: 'folio', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['interview'],
  page: (me) => {
    const deck = me.deck.filter((d) => d.answer && d.label);
    // Only a short answer is lifted out. A long one at that size would fill the screen
    const lift = deck.filter((d) => [...d.answer].length <= 60);
    return html`
<main>
<header>
${photo(me)}
<div>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1${cls(step(me.name))}>${me.name}</h1>
</div>
</header>
${(me.days || me.own) && html`<dl>
${asked(me.words.qdays, me.days, 'first')}${asked(me.words.qown, me.own)}</dl>`}
${lift.length > 0 && pulled(lift)}
${(me.made.length > 0 || me.lately.length > 0 || deck.length > 0 || me.ask) && html`<dl>
${asked(me.words.made, me.made.length > 0 && html`<ul>
${me.made.map((t) => html`<li><b>${named(t)}</b>${t.about && html` <span>${t.about}</span>`}</li>\n`)}</ul>`)}${asked(me.words.lately, me.lately.length > 0 && html`<ul>
${me.lately.map((l) => html`<li>${l}</li>\n`)}</ul>`)}${deck.map((d) => asked(d.label, d.answer))}${asked(me.words.qask, me.ask, 'last')}</dl>`}
${(me.links.length > 0 || me.city) && html`<footer>
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
/* Questions run down a narrow column on the left and the answers down a wide one beside it.
   --side is how wide the questions' column is */
main { --side: 13rem; inline-size: min(100% - 2 * var(--gutter), 58rem); margin-inline: auto; padding-block: clamp(2.5rem, 8vw, 6rem); }
header { display: flex; flex-wrap: wrap; align-items: end; gap: 1.25rem 2rem; padding-block-end: var(--gap); border-block-end: max(var(--rule), 2px) solid var(--ink); }
/* With a name and nothing else yet, there's nothing for the rule to sit above */
header:only-child { border: 0; }
header > div { flex: 1 1 14rem; min-inline-size: 0; }
.me { inline-size: clamp(6rem, 22vw, 9.5rem); aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--corner); }
.hi, dt, .about, .clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }

dl { margin: 0; }
dl > div { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); column-gap: 2rem; padding-block: calc(var(--row) * 1.5); border-block-end: var(--rule) solid var(--line); }
dt { padding-block-start: 0.35em; color: var(--accent); }
dd { margin: 0; font-size: 1.15em; line-height: max(var(--text-lead), 1.4); }
/* The first answer is the opening of the piece, so it's the largest thing they say */
.first dd { font: var(--display-weight) clamp(1.5rem, 1.1rem + 1.9vw, 2.375rem)/1.15 var(--display); letter-spacing: calc(var(--display-track) / 2); }
.first dt { padding-block-start: 0.7em; }
.last dd { font-size: 1.35em; }
dd li + li { margin-block-start: 0.375rem; }
dd li span { color: var(--soft); }
dd li b { margin-inline-end: 0.375rem; font-weight: 600; }
dd li a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }

/* The line lifted out. It keeps the column the answers are in */
.pull { display: block; inline-size: 100%; padding-block: var(--gap); padding-inline-start: calc(var(--side) + 2rem); border-block-end: var(--rule) solid var(--line); color: var(--accent); text-align: start; }
.said { display: block; font: var(--display-weight) clamp(2rem, 1.2rem + 4vw, 4rem)/1.05 var(--display); letter-spacing: var(--display-track); text-wrap: balance; overflow-wrap: anywhere; }
.about { display: block; margin-block-start: 0.875rem; color: var(--soft); }
.pull span { transition: opacity 0.2s, translate 0.2s; }
/* The script fades one line out before it swaps in the next */
.pull.leaving span { opacity: 0; translate: 0 0.5rem; }

footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 2rem; padding-block-start: var(--row); padding-inline-start: calc(var(--side) + 2rem); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
.clock { color: var(--soft); }

/* On a narrow screen each question sits on top of its answer */
@media (max-width: 44rem) {
  dl > div { display: block; }
  dt, .first dt { padding-block: 0 0.375rem; }
  .pull, footer { padding-inline-start: 0; }
}
@media print {
  dl > div { break-inside: avoid; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`,
};
