import { html } from '../html.js';
import { clock, deck, find, hello, iam, intro, list, named, photo, section, shot } from '../parts.js';

export default {
  id: 'window', name: 'Window', says: 'A view that follows your local time and runs through a day when pressed.',
  asks: ['view', 'hellos', 'photo', 'made', 'lately', 'deck'],
  style: { palette: 'glacier', type: 'daily', shape: 'soft', space: 'open', paper: 'plain' },
  live: ['view'],
  page: (me) => html`
<main>
<header>
<div>
${hello(me)}
<h1 class="${me.name.length > 20 ? 'long' : 'name'}">${me.hellos.length ? iam(me) : me.name}</h1>
${intro(me)}
</div>
${photo(me)}
</header>
${section(me.words.made, me.made.length > 0 && html`<ul class="made">
${me.made.map((t) => html`<li>
${shot(t)}
<div>
${t.name && html`<h3>${named(t)}</h3>`}
${t.about && html`<p>${t.about}</p>`}
</div>
${t.year && html`<small>${t.year}</small>`}
</li>
`)}
</ul>`)}
${section(me.words.lately, list(me.lately, 'lately'))}
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</main>
<button type="button" class="outside" aria-label="${me.words.day}" hidden>
<canvas class="view" data-view="${me.view}" data-clock="${me.zone}" aria-hidden="true"></canvas>
</button>`,
  css: `
body { display: flex; flex-direction: column; min-block-size: 100svh; }
main { inline-size: min(100% - 2 * var(--gutter), 44rem); margin-inline: auto; margin-block: auto; padding-block: var(--gap) 2rem; container-type: inline-size; }
header { display: flex; flex-wrap: wrap-reverse; align-items: center; justify-content: space-between; gap: 1.5rem 2rem; }
header > div { flex: 1 1 19rem; min-inline-size: 0; }
.hello { display: block; min-inline-size: 2.75rem; max-inline-size: 100%; overflow-wrap: anywhere; font: var(--display-weight) min(4rem, var(--display-size))/var(--display-lead) var(--display); letter-spacing: var(--display-track); }
h1 { font-size: min(5rem, var(--display-size)); }
h1.long { font-size: min(3rem, var(--display-size)); }
header p { margin-block-start: 1rem; font-size: 1.1em; max-inline-size: 35ch; }
header p + p { margin-block-start: .4em; color: var(--soft); }
.me { margin-inline-end: .4rem; inline-size: min(37%, 11.5rem); aspect-ratio: 4 / 5; object-fit: cover; border: .45rem solid var(--paper); border-radius: var(--corner); outline: var(--rule) solid var(--line); box-shadow: 0 .75rem 1.75rem -.75rem color-mix(in srgb, var(--ink) 45%, transparent); rotate: 2.5deg; }
section, .deck, .ask, .find { margin-block-start: var(--gap); }
h2 { margin-block-end: .5rem; color: var(--accent); }
.made li { display: flex; gap: 1rem; align-items: center; padding-block: var(--row); border-block-end: var(--rule) solid var(--line); break-inside: avoid; }
.made img { inline-size: 22%; border-radius: var(--corner); }
.made div { flex: 1; }
.made a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
.made p, small { color: var(--soft); }
small, .clock, .deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
small { max-inline-size: 22%; }
.lately li { padding-block: .2rem; }
.deck { display: grid; gap: var(--row); margin-block-end: 0; }
.deck > div { display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; align-items: baseline; overflow-wrap: anywhere; }
.ask { font-size: 1.3em; }
.ask + .find { margin-block-start: 1rem; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
.clock { margin-block-start: 2rem; color: var(--soft); }
.outside { flex: none; inline-size: 100%; outline-offset: -.35rem; }
.outside:focus-visible { outline: .2rem solid var(--ink); box-shadow: inset 0 0 0 .5rem var(--paper); }
.outside:focus-visible canvas { scale: .97; }
.view { display: block; inline-size: 100%; image-rendering: pixelated; }
@container (max-width: 25rem) {
  .deck > div { display: block; }
  .made li { flex-wrap: wrap; gap: .45rem .75rem; }
  .made img { inline-size: 26%; }
  .made div { flex-basis: 60%; }
  .made small { max-inline-size: 100%; margin-inline-start: auto; }
}
@media print {
  .outside { display: none; }
  main { padding: 0; font-size: 1rem; }
  header { flex-wrap: nowrap; }
  .me { inline-size: 7rem; }
  section, .deck, .ask, .find, .clock { margin-block-start: 1rem; }
  .made li { padding-block: .5rem; }
  .made img { inline-size: 15%; }
  .deck { gap: .5rem; }
  .find a { display: block; }
}`,
};
