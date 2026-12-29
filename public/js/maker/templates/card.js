import { html } from '../html.js';
import { clock, find, intro } from '../parts.js';

function monogram(me) {
  const names = me.full.split(' ');
  const letters = new Intl.Segmenter(me.lang);
  const first = (name) => [...letters.segment(name)][0]?.segment;
  return html`<span class="seal" aria-hidden="true">${first(names[0])}${names.length > 1 && first(names.at(-1))}</span>`;
}

export default {
  id: 'card', name: 'Card', says: 'A visiting card with your initials and an email address people can copy.',
  asks: ['links'],
  style: { palette: 'pool', type: 'signal', shape: 'soft', space: 'regular', paper: 'plain' },
  live: ['card'],
  page: (me) => html`
<main>
<article>
<header>
${monogram(me)}
${clock(me)}
</header>
<h1>${me.name}</h1>
${intro(me)}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
${me.mail && html`<button type="button" data-address="${me.mail}" data-done="${me.words.copied}" aria-live="polite" hidden>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
<path d="M9 9H21V21H9ZM15 6V3H3V15H6"/>
<path d="M3 12L9 18L21 5"/>
</svg>
<span>${me.words.copy}</span>
</button>`}
</footer>`}
</article>
</main>`,
  css: `
main { display: grid; min-block-size: 100svh; place-items: center; padding: var(--gutter); container-type: inline-size; }
article { display: flex; flex-direction: column; inline-size: min(100%, 40rem); min-block-size: 23rem; padding: min(var(--gap), 7cqi); border-radius: var(--corner); border: var(--rule) solid var(--accent); box-shadow: 0 .3rem var(--line), 0 1.4rem 3rem -.8rem color-mix(in srgb, var(--ink) 18%, transparent); }
header, footer, .find { display: flex; align-items: center; flex-wrap: wrap; gap: 0 1.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--accent); }
header { justify-content: space-between; gap: var(--row); margin-block-end: auto; }
.seal { border: .25rem double var(--line); border-radius: 50%; min-inline-size: 4.5rem; min-block-size: 4.5rem; max-inline-size: 100%; padding: .25rem; display: grid; place-items: center; overflow-wrap: anywhere; font: var(--display-weight) 1.75rem/1 var(--display); letter-spacing: var(--display-track); color: var(--accent); box-shadow: inset 0 .12rem var(--line); }
h1 { font-size: min(var(--display-size), 4.75rem); margin-block-start: var(--gap); }
article > p { margin-block-start: .6em; }
footer { margin-block-start: var(--gap); border-block-start: var(--rule) solid var(--line); padding-block-start: var(--row); justify-content: space-between; }
footer p { flex-basis: 100%; margin-block-end: var(--row); color: var(--ink); }
.find, .find a { max-inline-size: 100%; }
.find a { min-inline-size: 2.75rem; }
button:not([hidden]) { display: flex; align-items: center; min-block-size: 2.75rem; gap: .45rem; overflow-wrap: anywhere; }
button svg { inline-size: 1.2rem; flex: none; }
button:not(.copied) path + path, .copied path:first-child { display: none; }
.copied svg { animation: press .16s ease-out; }
@keyframes press { from { scale: 1.6; opacity: 0; } }
@media print {
  main { min-block-size: auto; }
  article { box-shadow: none; }
  button:not([hidden]) { display: none; }
  .find a { display: block; }
}`,
};
