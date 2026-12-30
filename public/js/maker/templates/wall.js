import { html } from '../html.js';
import { find, intro, shot, wide } from '../parts.js';

export default {
  id: 'wall', name: 'Wall', says: 'Your photos hang big and open to fill the window.',
  asks: ['photos'],
  style: { palette: 'carbon', type: 'folio', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['wall'],
  page: (me) => html`
<main>
<header>
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div>
${intro(me)}
</div>`}
</header>
${me.photos.length > 0 && html`<div class="prints" data-bleed>
${me.photos.map((photo, i) => html`<figure>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.enlarge} ${i + 1}${(photo.alt || photo.caption) && ' · ' + (photo.alt || photo.caption)}">
${shot(photo)}
</button>
${photo.caption && html`<figcaption>${photo.caption}</figcaption>`}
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
main { min-block-size: 100svh; display: flex; flex-direction: column; container-type: inline-size; --edge: clamp(1rem, 2.6cqi, 2.75rem); }
/* The name is as wide as the wall lets it be, like the title painted at the start of a show */
/* With nothing hung yet, the name stands in the middle of the wall with its line over it */
main:not(:has(.prints)) { justify-content: center; }
main:not(:has(.prints)) header { flex: none; }
main:not(:has(.prints)) footer { padding-block-start: var(--edge); }
header { flex: none; display: flex; flex-direction: column; justify-content: space-between; gap: clamp(2rem, 6cqi, 5rem); padding: var(--edge); }
h1 { order: 1; margin-block-start: auto; font-size: clamp(3rem, min(92cqi / (var(--wide) * var(--display-set)), 66svh), 40rem); line-height: .82; letter-spacing: -.06em; margin-inline-start: -.045em; }
/* Kept lower once there are photos, so the first of them shows without scrolling */
main:has(.prints) h1 { font-size: clamp(3rem, min(92cqi / (var(--wide) * var(--display-set)), 46svh), 40rem); }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.3; letter-spacing: 0; }
header div { max-inline-size: 27em; font-size: clamp(1.25rem, 2cqi, 1.75rem); line-height: 1.28; }
header p + p { color: var(--soft); }
/* Each row is as tall as the others and no photo is cropped. wall.js works out the widths that fill it */
.prints { display: flex; flex-wrap: wrap; justify-content: center; gap: 3rem .5rem; padding-inline: .5rem; }
figure { break-inside: avoid; }
.prints figure { flex: var(--shape, 0) 1 calc(var(--shape, 1) * var(--tall)); --tall: clamp(17rem, 40cqi, 40rem); max-inline-size: calc(var(--shape, 3) * 56rem); }
.prints button, .prints img { display: block; inline-size: 100%; border-radius: var(--corner); }
.prints button { min-block-size: 2.75rem; cursor: zoom-in; }
.prints figcaption { margin: .75rem calc(var(--edge) - .5rem) 0; max-inline-size: 34em; }
footer { display: grid; gap: 1.5rem; padding: clamp(5rem, 14cqi, 12rem) var(--edge) var(--edge); }
footer p { max-inline-size: 15em; font: var(--display-weight) clamp(2.25rem, 7cqi, 6.5rem)/.98 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; font-size: 1.15em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
/* Opened, a photo has the window to itself */
dialog { inline-size: 100%; block-size: 100%; max-inline-size: 100%; max-block-size: 100%; padding: 0; border: 0; color: var(--ink); background: var(--paper); }
dialog[open] { display: grid; }
dialog form { position: fixed; inset-block-start: .75rem; inset-inline-end: .75rem; z-index: 1; }
dialog button { display: grid; place-items: center; inline-size: 3rem; block-size: 3rem; background: var(--paper); border-radius: 50%; }
dialog button:focus-visible { outline-offset: -.25rem; }
dialog svg { inline-size: 1.4rem; }
dialog figure { display: grid; grid-template-rows: minmax(0, 1fr) auto; block-size: 100svh; }
dialog img { inline-size: 100%; block-size: 100%; object-fit: contain; }
dialog figcaption { padding: 1rem 1.25rem 1.25rem; text-align: center; }
@container (max-width: 39rem) {
  .prints { gap: 2.5rem; padding: 0; }
  .prints figure { flex: 1 0 100%; max-inline-size: 100%; }
}
@media print {
  main { min-block-size: 0; font-size: 1rem; }
  header, footer { padding: 0; }
  h1 { font-size: 5rem; }
  .prints { display: block; columns: 2; column-gap: 1.5rem; margin-block-start: 1.5rem; padding: 0; }
  .prints figure { margin-block-end: 1rem; }
  .prints img { max-block-size: 11rem; object-fit: contain; }
  footer { margin-block-start: 2rem; }
  footer p { font-size: 1.75rem; }
  dialog[open] { display: none; }
  .find a { display: block; }
}`,
};
