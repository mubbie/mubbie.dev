import { html } from '../html.js';
import { find, intro, shot } from '../parts.js';

export default {
  id: 'wall', name: 'Wall', says: 'A wall of photographs you can take down for a closer look.',
  asks: ['photos'],
  style: { palette: 'carbon', type: 'folio', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['wall'],
  page: (me) => html`
<main>
<header class="${me.photos.length ? 'title' : 'plate'}">
<h1>${me.name}</h1>
${(me.days || me.own) && html`<div>
${intro(me)}
</div>`}
</header>
${me.photos.length > 0 && html`<div class="prints">
${me.photos.map((photo, i) => html`<figure>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.enlarge} ${i + 1}${(photo.alt || photo.caption) && ' · ' + (photo.alt || photo.caption)}">
${shot(photo)}
</button>
<figcaption>
<span aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
${photo.caption}
</figcaption>
</figure>
`)}
</div>
<dialog aria-label="${me.words.enlarge}">
<form method="dialog">
<button type="submit" aria-label="${me.words.close}" autofocus>
<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
<path d="M3 3L21 21M3 21L21 3"/>
</svg>
</button>
</form>
<figure></figure>
</dialog>`}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`,
  css: `
main { max-inline-size: 82rem; margin-inline: auto; padding: var(--gap) max(5%, var(--gutter)); container-type: inline-size; }
header, footer, .find { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--row) 2rem; }
header div { max-inline-size: 24rem; }
header p + p { color: var(--soft); margin-block-start: .2rem; }
h1 { font-size: min(6rem, var(--display-size)); }
.plate { position: relative; flex-direction: column; justify-content: center; text-align: center; min-block-size: 60svh; padding: var(--gap) var(--gutter); }
.plate::before, .plate::after { content: ""; position: absolute; inset-inline: 0; block-size: 1.75rem; border-inline: var(--rule) solid var(--accent); }
.plate::before { inset-block-start: 0; }
.plate::after { inset-block-end: 0; }
.plate h1::before, .plate h1::after { content: ""; position: absolute; inset-block: 0; inline-size: 1.75rem; border-block: var(--rule) solid var(--accent); }
.plate h1::before { inset-inline-start: 0; }
.plate h1::after { inset-inline-end: 0; }
.prints { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 2%; row-gap: var(--gap); align-items: center; margin-block-start: var(--gap); }
figure { break-inside: avoid; }
.prints figure:nth-child(4n + 1) { grid-column: 1 / 8; }
.prints figure:nth-child(4n + 2) { grid-column: 9 / 13; }
.prints figure:nth-child(4n + 3) { grid-column: 2 / 6; }
.prints figure:nth-child(4n + 4) { grid-column: 7 / 13; }
.prints figure:last-child:nth-child(odd) { grid-column: 3 / 11; }
.prints button, img { display: block; inline-size: 100%; border-radius: var(--corner); }
.prints button { min-block-size: 2.75rem; cursor: zoom-in; }
figcaption, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); overflow-wrap: anywhere; }
figcaption { display: flex; gap: var(--row); margin-block-start: .65rem; }
figcaption span { color: var(--soft); }
footer { margin-block-start: var(--gap); border-block-start: var(--rule) solid var(--line); padding-block-start: var(--row); }
.find { gap: 0 1.25rem; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
dialog { color: var(--ink); background: var(--paper); border: none; border-radius: var(--corner); inline-size: fit-content; max-inline-size: 94%; max-block-size: 94%; padding: 0 var(--gutter) var(--gutter); }
dialog::backdrop { background: color-mix(in srgb, var(--ink) 56%, transparent); }
dialog button { display: grid; place-items: center; inline-size: 2.75rem; block-size: 2.75rem; margin-inline-start: auto; }
dialog button:focus-visible { outline-offset: -.25rem; }
dialog svg { inline-size: 1.25rem; }
dialog img { inline-size: auto; max-block-size: 72svh; margin-inline: auto; }
dialog figcaption { max-inline-size: 55ch; }
@container (max-width: 39rem) {
  dialog { max-inline-size: 100%; padding-inline: 0; }
  dialog figcaption { padding-inline: var(--gutter); }
  .prints { display: flex; flex-direction: column; align-items: stretch; row-gap: 2rem; }
}
@media print {
  main { padding: 0; font-size: 1rem; }
  h1 { font-size: 3rem; }
  .prints { display: block; columns: 2; column-gap: 1.5rem; margin-block-start: 1.5rem; }
  .prints figure { margin-block-end: 1rem; }
  .prints img { max-block-size: 11rem; object-fit: contain; }
  dialog[open] { display: none; }
  .find a { display: block; }
}`,
};
