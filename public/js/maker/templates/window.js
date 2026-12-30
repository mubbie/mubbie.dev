import { html, raw } from '../html.js';
import { clock, deck, find, hello, list, named, photo, section, shot, wide } from '../parts.js';

export default {
  id: 'window', name: 'Window', says: 'Your name stands in the view outside, under the sky you have right now.',
  asks: ['view', 'hellos', 'photo', 'made', 'lately', 'deck'],
  style: { palette: 'glacier', type: 'daily', shape: 'cut', space: 'open', paper: 'plain' },
  live: ['view'],
  page: (me) => html`
<header class="outside" data-view="${me.view}" data-clock="${me.zone}">
<canvas class="sky" aria-hidden="true"></canvas>
<button type="button" class="day" aria-label="${me.words.day}" hidden></button>
<div class="above">
<div>
${hello(me)}
${me.days && html`<p>${me.days}</p>`}
</div>
${clock(me)}
</div>
<h1${me.name.length > 20 && raw(' class="long"')} style="--wide: ${wide(me.name)}">${me.name}</h1>
<canvas class="land" aria-hidden="true"></canvas>
</header>
${(me.own || me.photo || me.made.length > 0 || me.lately.length > 0 || me.deck.length > 0 || me.ask || me.links.length > 0) && html`<main>
${(me.own || me.photo) && html`<div class="who">
${me.own && html`<p>${me.own}</p>`}
${photo(me)}
</div>`}
${section(me.words.made, me.made.length > 0 && html`<ul class="made">
${me.made.map((t) => html`<li>
${shot(t)}
${t.name && html`<h3>${named(t)}</h3>`}
${t.about && html`<p>${t.about}</p>`}
${t.year && html`<small>${t.year}</small>`}
</li>
`)}
</ul>`)}
${section(me.words.lately, list(me.lately, 'lately'))}
${deck(me)}
${(me.ask || me.links.length > 0) && html`<div class="ask">
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</div>`}
</main>`}`,
  css: `
/* Everything outside: the sky at the back, then your words, then the land in front */
.outside { position: relative; isolation: isolate; display: flex; flex-direction: column; justify-content: space-between; min-block-size: 100svh; overflow: clip; container-type: inline-size; color: var(--on-top, var(--ink)); --foot: 6.5rem; }
.outside canvas { position: absolute; inset-inline: 0; inset-block-end: 0; inline-size: 100%; image-rendering: pixelated; pointer-events: none; }
.sky { z-index: -2; }
.day { position: absolute; inset: 0; z-index: -1; }
.day:focus-visible { outline: .25rem solid var(--on-top); outline-offset: -.75rem; z-index: 1; }
.above { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: start; gap: .5rem 3rem; padding: clamp(1.25rem, 3cqi, 2.75rem) clamp(1.25rem, 3.5cqi, 3.5rem); font-size: clamp(1.25rem, 2.1cqi, 1.875rem); line-height: 1.3; }
.above > div { max-inline-size: 25em; }
.above .hello { color: inherit; font-weight: var(--display-weight); }
.clock { padding-block-start: .4em; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
/* As wide as the window lets it be, with its feet behind the hills */
h1 { color: var(--on-sky, var(--ink)); margin-inline: 3cqi; font-size: clamp(2.75rem, min(92cqi / (var(--wide) * var(--display-set)), 62svh), 34rem); line-height: .8; letter-spacing: -.055em; text-wrap: wrap; }
h1.long { line-height: .92; letter-spacing: -.04em; margin-block-start: 2rem; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.25; letter-spacing: 0; }
.ready h1 { margin-block-end: max(var(--foot), var(--lift, 0rem)); }
.outside[data-view="mountains"], .outside[data-view="city"] { --foot: 13rem; }
.outside[data-view="sea"] { --foot: 5.5rem; }

main { padding: clamp(3.5rem, 9vw, 8rem) clamp(1.25rem, 3.5vw, 3.5rem); display: grid; gap: clamp(4rem, 10vw, 9rem); max-inline-size: 100rem; margin-inline: auto; container-type: inline-size; }
.who { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: 2.5rem clamp(2rem, 6cqi, 6rem); align-items: end; }
.who p { font: var(--display-weight) clamp(2rem, 4.6cqi, 4.25rem)/1.06 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.me { inline-size: 100%; }
h2 { margin-block-end: 1.5rem; font: var(--display-weight) clamp(1.5rem, 2.4cqi, 2.25rem)/1.15 var(--display); letter-spacing: var(--display-track); }
.made { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); gap: 3rem clamp(1.5rem, 3cqi, 3rem); align-items: end; }
.made li { break-inside: avoid; }
.made img { inline-size: 100%; margin-block-end: 1rem; }
h3 { font-weight: 600; font-size: 1.2em; }
.made a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
.made p, small { color: var(--soft); }
small { unicode-bidi: normal; font: var(--small-weight) var(--small-size)/1.6 var(--small); }
.lately { font: var(--display-weight) clamp(1.75rem, 3.6cqi, 3.25rem)/1.18 var(--display); letter-spacing: var(--display-track); }
.deck { margin: 0; display: grid; gap: 1.25rem; font-size: 1.15em; }
.deck > div { display: flex; flex-wrap: wrap; gap: 0 .6em; }
.deck dd { font-weight: 600; }
.ask p { max-inline-size: 18em; font: var(--display-weight) clamp(2rem, 6.2cqi, 5.5rem)/1.02 var(--display); letter-spacing: var(--display-track); text-wrap: balance; margin-block-end: 2rem; }
.find { display: flex; flex-wrap: wrap; gap: 0 2rem; font-size: 1.2em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@container (max-width: 38rem) {
  .outside { --foot: 4.75rem; }
  .ready h1 { margin-block-end: max(5.25rem, var(--lift, 0rem)); }
}
@media print {
  .outside { min-block-size: 0; display: block; color: var(--ink); }
  .day { display: none; }
  .ready h1 { margin-block: 1rem 0; font-size: 4rem; line-height: 1; }
  .above, main { padding-inline: 0; }
  main { gap: 2rem; padding-block: 2rem; font-size: 1rem; }
  .who p, .ask p, .lately { font-size: 1.5rem; }
  .find a { display: block; }
}`,
};
