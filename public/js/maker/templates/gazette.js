import { html } from '../html.js';
import { clock, deck, find, list, photo } from '../parts.js';

// A little woodcut for the masthead. No issue number, price or date to make up.
const engraving = html`<svg viewBox="-108 -57 216 85" fill="none" stroke="currentColor" aria-hidden="true">
<path d="M-99 0H99M-91 5H91M-76 10H76M-48 15H48M-27 20H27" stroke-width="2"/>
<path d="M-30 0A30 30 0 0 1 30 0Z" fill="currentColor"/>
${Array.from({ length: 39 }, (_, i) => html`<path transform="rotate(${(i - 19) * 4.5})" d="M0 -33V-${i % 2 ? 42 : 53}" stroke-width="${i % 2 ? 1 : 2}"/>\n`)}
<path d="M-92 -20Q-81 -20 -77 -12Q-74 -21 -66 -22M64 -12Q69 -11 72 -7Q74 -14 81 -13M72 -27Q78 -26 81 -22Q85 -30 93 -30" stroke-width="2"/>
<path d="M-28 -3H28M-26 -7H26M-23 -11H23M-18 -15H18" stroke="var(--paper)" stroke-width="1.5"/>
</svg>`;

export default {
  id: 'gazette', name: 'Gazette', says: 'Your name tops the front page and your day makes the headline.',
  asks: ['lately', 'photo', 'deck'],
  style: { palette: 'carbon', type: 'dispatch', shape: 'cut', space: 'regular', paper: 'fleck' },
  page(me) {
    const lead = me.days || me.own;
    return html`
<main>
<header>
${engraving}
<h1 class="${me.name.length > 13 ? 'long' : 'short'}">${me.name}</h1>
<div class="dateline">
<p>${me.words.gazette}</p>
${clock(me)}
</div>
</header>
<div class="fold">
${(lead || me.photo || me.lately.length > 0) && html`<div class="cover">
${lead && html`<article>
<p class="headline${lead.length > 120 ? ' long' : ''}">${lead}</p>
${me.days && me.own && html`<p class="subhead">${me.own}</p>`}
</article>`}
${me.photo && html`<figure>
${photo(me)}
${me.alt && html`<figcaption>${me.alt}</figcaption>`}
</figure>`}
${me.lately.length > 0 && html`<section>
<h2>${me.words.lately}</h2>
${list(me.lately, 'lately')}
</section>`}
</div>`}
${deck(me)}
${(me.ask || me.links.length > 0) && html`<footer>
<h2>${me.words.classified}</h2>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</div>
</main>`;
  },
  css: `
main { max-inline-size: 76rem; margin-inline: auto; padding: min(var(--gap), 4%) var(--gutter); container-type: inline-size; overflow-wrap: anywhere; }
header { text-align: center; }
svg { display: block; inline-size: clamp(6rem, 14cqi, 10rem); margin-inline: auto; color: var(--accent); }
h1 { font-size: min(clamp(3.25rem, 16cqi, 10rem), 24cqi); line-height: 1.05; font-weight: 700; letter-spacing: min(var(--display-track), -.055em); }
h1.long { font-size: clamp(2.2rem, 7cqi, 5rem); }
.dateline, footer, .find { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1.5rem; }
.dateline, h2, figcaption, .find { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.dateline { margin-block-start: var(--row); padding-block: .45rem; justify-content: center; border-block-start: calc(.24rem + var(--rule)) double; border-block-end: var(--rule) solid; text-transform: uppercase; }
.dateline:has(.clock) { justify-content: space-between; }
.dateline p:first-child { letter-spacing: .16em; }
.fold { transform-origin: center top; animation: unfold .48s cubic-bezier(.18,.68,.28,1); }
@keyframes unfold { from { transform: perspective(90rem) rotateX(-23deg); opacity: .4; } }
.cover, .deck { display: flex; margin: 0; padding-block: calc(var(--gap) * .65); border-block-end: var(--rule) solid; }
.cover > *, .deck > div { flex: 1; min-inline-size: 0; padding-inline: 2.1%; }
.cover > :first-child, .deck > :first-child { padding-inline-start: 0; }
.cover > :last-child, .deck > :last-child { padding-inline-end: 0; }
.cover > * + *, .deck > div + div { border-inline-start: var(--rule) solid var(--line); }
.cover article { flex: 2.1; }
.headline { font: 600 clamp(2rem, 4.65cqi, 3.75rem)/1.04 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.headline.long { font-size: 1.65em; line-height: 1.18; }
article:only-child { text-align: center; padding-block: var(--gap); }
article:only-child .headline:not(.long) { font-size: clamp(2.1rem, 7cqi, 5.25rem); }
.subhead { margin-block-start: 1rem; font-style: italic; line-height: 1.25; }
.cover figure { flex: 1.3; }
.me { inline-size: 100%; max-block-size: 28rem; object-fit: contain; filter: grayscale(1) contrast(1.12); border-radius: var(--corner); }
figcaption { color: var(--soft); margin-block-start: .4rem; }
h2 { text-align: center; text-transform: uppercase; letter-spacing: .09em; color: var(--accent); }
section h2 { padding-block: .5rem; border-block: var(--rule) solid; }
li { padding-block: var(--row); font-weight: 600; line-height: 1.25; }
li + li { border-block-start: var(--rule) solid var(--line); }
.deck > div { font-size: .95em; line-height: 1.35; }
.deck dt { font-weight: 700; color: var(--ink); }
footer { padding-block: var(--row); border-block-end: calc(.24rem + var(--rule)) double; }
footer h2 { border: calc(.24rem + var(--rule)) double; padding: .5rem .75rem; }
.ask { flex: 1 1 18rem; line-height: 1.25; font-style: italic; }
.find { margin-inline-start: auto; gap: 0 1rem; }
.find a { max-inline-size: 100%; }
@container (max-width: 51rem) {
  .cover, .deck { flex-wrap: wrap; }
  .cover section { flex-basis: 100%; border: 0; padding: 0; }
  .cover section:not(:first-child) { margin-block-start: 1.25rem; }
  .cover figure { padding-inline-end: 0; }
  .find { margin-inline-start: 0; }
}
@container (max-width: 34rem) {
  .cover, .deck { display: block; }
  .cover > *, .deck > div { padding: 0; }
  .cover > * + *, .deck > div + div { border: 0; margin-block-start: 1rem; }
  .deck > div + div { padding-block-start: var(--row); border-block-start: var(--rule) solid var(--line); }
  .dateline:has(.clock) { justify-content: center; }
  .me { max-block-size: none; }
}
@media print {
  main { padding: 0; font-size: 1rem; }
  h1 { font-size: min(5rem, 24cqi); }
  .fold { animation: none; }
  .find a { display: block; }
}`,
};
