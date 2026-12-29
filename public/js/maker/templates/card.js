import { html, raw } from '../html.js';
import { clock, find, intro } from '../parts.js';

const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : /\p{Lu}/u.test(c) ? 0.72 : 0.6);
const wide = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n, c) => n + em(c), 0))).toFixed(2);
const hashOf = (s) => [...s.toLowerCase()].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);

function initials(me) {
  const parts = me.full.trim().split(/\s+/).filter(Boolean);
  const seg = new Intl.Segmenter(me.lang);
  const first = (w) => [...seg.segment(w)][0]?.segment ?? '';
  const a = first(parts[0] || me.name), b = parts.length > 1 ? first(parts.at(-1)) : '';
  return `${a}${b}`;
}

// Flat geometric press mark: four distinct engraved frames chosen deterministically per person
function seal(me, big = false) {
  const mark = initials(me);
  const kind = hashOf(me.full || me.name) % 4;
  const frame = [
    '<polygon points="30,6 90,6 114,30 114,90 90,114 30,114 6,90 6,30" fill="none" stroke="currentColor" stroke-width="2.5"/><polygon points="34,14 86,14 106,34 106,86 86,106 34,106 14,86 14,34" fill="none" stroke="currentColor" stroke-width="1"/>',
    '<rect x="8" y="8" width="104" height="104" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="16" y="16" width="88" height="88" fill="none" stroke="currentColor" stroke-width="1"/><path d="M60,2 V12 M60,108 V118 M2,60 H12 M108,60 H118" stroke="currentColor" stroke-width="1.5"/>',
    '<circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="60" cy="60" r="45" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="60" cy="11" r="2.2" fill="currentColor"/><circle cx="60" cy="109" r="2.2" fill="currentColor"/>',
    '<polygon points="60,5 115,60 60,115 5,60" fill="none" stroke="currentColor" stroke-width="2.5"/><polygon points="60,16 104,60 60,104 16,60" fill="none" stroke="currentColor" stroke-width="1"/>',
  ][kind];
  return html`<span class="seal${big ? ' big' : ''}" aria-hidden="true">
<svg viewBox="0 0 120 120" aria-hidden="true">${raw(frame)}</svg>
<span class="monogram">${mark}</span>
</span>`;
}

// Quiet card-turn corner glyph (not a browser reload icon)
const turnIcon = raw('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14"/><path d="M14 7l5 5-5 5"/><path d="M5 7v10"/></svg>');

export default {
  id: 'card', name: 'Card', says: 'A heavy duplex calling card that turns over when pressed.',
  asks: ['links'],
  style: { palette: 'bindery', type: 'folio', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['card'],
  page: (me) => {
    const hasFoot = !!(me.ask || me.links.length > 0);
    return html`
<main>
<div class="stage">
<div class="card">
<article class="face front${!hasFoot ? ' solo' : ''}">
<header>
${seal(me)}
<div class="top-end">
${clock(me)}
<button class="flip" type="button" data-flip aria-label="${me.words.sideB}" aria-pressed="false" hidden>${turnIcon}</button>
</div>
</header>
<div class="center">
<h1${me.name.length > 16 && raw(' class="long"')} style="--wide: ${wide(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div class="lines">
${intro(me)}
</div>`}
</div>
${hasFoot && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
<div class="reach">
${find(me)}
${me.mail && html`<button class="copy" type="button" data-address="${me.mail}" data-done="${me.words.copied}" aria-live="polite" hidden>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
<path d="M9 9H21V21H9ZM15 6V3H3V15H6"/>
<path d="M3 12L9 18L21 5"/>
</svg>
<span>${me.words.copy}</span>
</button>`}
</div>
</footer>`}
</article>
<article class="face back">
<div class="back-top">
${me.city ? html`<span class="back-city">${me.city}</span>` : html`<span></span>`}
<button class="flip" type="button" data-flip aria-label="${me.words.sideA}" aria-pressed="true" hidden>${turnIcon}</button>
</div>
<div class="back-mark">
${seal(me, true)}
<p class="back-name">${me.full}</p>
${me.own && html`<p class="back-own">${me.own}</p>`}
</div>
${(me.mail || me.links.length > 0) && html`<div class="back-foot">
${me.mail && html`<a class="back-mail" href="mailto:${me.mail}">${me.mail}</a>`}
${me.mail && html`<button class="copy" type="button" data-address="${me.mail}" data-done="${me.words.copied}" aria-live="polite" hidden>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
<path d="M9 9H21V21H9ZM15 6V3H3V15H6"/>
<path d="M3 12L9 18L21 5"/>
</svg>
<span>${me.words.copy}</span>
</button>`}
</div>`}
</article>
</div>
</div>
</main>`;
  },
  css: `
/* Heavy 600gsm cotton duplex calling card: isometric flat painted edge thickness, foil crest, turns over on press */
main {
  min-block-size: 100svh; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center;
  padding: min(clamp(1rem, 3.5vw, 2.75rem), 4vw);
  background-color: color-mix(in srgb, var(--paper) 82%, var(--ink));
  background-image: inherit;
  container-type: inline-size;
}
.stage {
  inline-size: min(100%, 68rem); min-inline-size: 0;
  perspective: 110rem;
}
.card {
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; min-inline-size: 0;
  transform-style: preserve-3d;
  transition: transform .62s cubic-bezier(.22, .85, .26, 1);
}
.card[data-ready] { gap: 0; }
.card[data-ready].turned { transform: rotateY(180deg); }

.face {
  display: flex; flex-direction: column; justify-content: space-between;
  min-inline-size: 0; max-inline-size: 100%;
  min-block-size: min(78svh, 42rem);
  padding: min(clamp(1.25rem, 4.5cqi, 3.5rem), 6vw);
  border-radius: var(--corner);
  border: max(var(--rule), 1.5px) solid var(--accent);
  background: var(--paper); color: var(--ink);
  /* Thick gilded cotton bevel on both bottom and right edges + flat desk shadow, zero blur */
  box-shadow:
    inset 0 0 0 7px var(--paper),
    inset 0 0 0 8px color-mix(in srgb, var(--accent) 36%, var(--paper)),
    1px 1px 0 var(--paper),
    2px 2px 0 var(--accent),
    3px 3px 0 var(--accent),
    4px 4px 0 var(--accent),
    5px 5px 0 var(--accent),
    6px 6px 0 color-mix(in srgb, var(--ink) 55%, var(--paper)),
    18px 22px 0 color-mix(in srgb, var(--ink) 24%, var(--paper));
  container-type: inline-size;
  overflow-wrap: anywhere;
}
.card[data-ready] .face { grid-area: 1 / 1; backface-visibility: hidden; -webkit-backface-visibility: hidden; cursor: pointer; }
.card[data-ready] .back { transform: rotateY(180deg); }

/* Front face */
header { display: flex; align-items: start; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
.top-end { display: flex; align-items: center; gap: .65rem; margin-inline-start: auto; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); font-variant-numeric: tabular-nums; }
.flip {
  display: grid; place-items: center;
  min-inline-size: 2.75rem; min-block-size: 2.75rem;
  color: var(--accent); border-radius: var(--corner);
}
.flip svg { inline-size: 1.35rem; block-size: 1.35rem; }
:dir(rtl) .flip svg { scale: -1 1; }
@media (hover: hover) { .flip:hover { background: var(--accent); color: var(--paper); } }

.seal {
  position: relative; display: grid; place-items: center;
  inline-size: min(100%, clamp(3.5rem, 9cqi, 6.25rem)); aspect-ratio: 1;
  color: var(--accent); flex: none;
}
.seal svg { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; }
.monogram { font: var(--display-weight) clamp(1.2rem, 2.7cqi, 2rem)/1 var(--display); letter-spacing: .04em; }

.center { margin-block: clamp(1.75rem, 5cqi, 3rem) auto; display: grid; gap: clamp(1rem, 2.5cqi, 1.65rem); }
.front.solo .center { margin-block: auto; }
h1 {
  font-size: clamp(3.5rem, min(78cqi / var(--wide), 26svh), 10.5rem);
  line-height: .9; letter-spacing: -.042em;
}
h1.long { font-size: clamp(1.9rem, min(62cqi / var(--wide), 12svh), 4rem); line-height: 1.04; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.24; letter-spacing: 0; }
.lines { display: grid; gap: .6rem; max-inline-size: 40rem; }
.lines p { font-size: clamp(1.18rem, 2.3cqi, 1.65rem); line-height: 1.34; }
.lines p + p { font-size: clamp(1.05rem, 1.5cqi, 1.2rem); color: var(--soft); }

footer {
  margin-block-start: clamp(2rem, 5cqi, 3.25rem);
  padding-block-start: clamp(1rem, 2.5cqi, 1.5rem);
  border-block-start: var(--rule) solid var(--line);
  display: grid; gap: .85rem;
}
.ask { font-size: clamp(1.1rem, 1.9cqi, 1.35rem); line-height: 1.35; max-inline-size: 42ch; }
.reach { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1.5rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; color: var(--accent); }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }

.copy:not([hidden]) {
  display: inline-flex; align-items: center; min-block-size: 2.75rem; gap: .45rem;
  color: var(--accent); font-weight: 600;
}
.copy svg { inline-size: 1.15rem; flex: none; }
.copy:not(.copied) path + path, .copied path:first-child { display: none; }
.copied svg { animation: press .16s ease-out; }
@keyframes press { from { scale: 1.5; opacity: 0; } }

/* Back face: solid duplex colored reverse stock with foil ink (guaranteed contrast in all 12 palettes) */
.back {
  background: var(--accent); color: var(--paper); border-color: var(--paper);
  box-shadow:
    inset 0 0 0 7px var(--accent),
    inset 0 0 0 8px color-mix(in srgb, var(--paper) 42%, var(--accent)),
    1px 1px 0 var(--accent),
    2px 2px 0 var(--paper),
    3px 3px 0 var(--paper),
    4px 4px 0 var(--paper),
    5px 5px 0 var(--paper),
    6px 6px 0 color-mix(in srgb, var(--ink) 55%, var(--paper)),
    18px 22px 0 color-mix(in srgb, var(--ink) 24%, var(--paper));
}
.back a { color: var(--paper); text-decoration-color: var(--paper); }
.back .flip { color: var(--paper); }
.back .flip svg { scale: -1 1; }
:dir(rtl) .back .flip svg { scale: 1 1; }
@media (hover: hover) { .back .flip:hover { background: var(--paper); color: var(--accent); } }
.back .copy:not([hidden]) { color: var(--paper); }
.back :focus-visible { outline-color: var(--paper); }
.back-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); }
.back-mark { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; gap: 1.25rem; margin-block: auto; padding-block: 1.5rem; min-inline-size: 0; }
.seal.big { inline-size: min(70cqi, clamp(5rem, 23cqi, 13.5rem)); aspect-ratio: 1; color: var(--paper); }
.seal.big .monogram { font-size: clamp(1.75rem, 6.8cqi, 4.4rem); }
.back-name { font: var(--display-weight) clamp(1.25rem, 3.5cqi, 2.75rem)/1.05 var(--display); letter-spacing: -.02em; max-inline-size: 100%; }
.back-own { max-inline-size: 36ch; font-size: clamp(1.05rem, 1.7cqi, 1.3rem); line-height: 1.4; }
.back-foot {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1.5rem;
  padding-block-start: 1rem; border-block-start: var(--rule) solid color-mix(in srgb, var(--paper) 35%, var(--accent));
  font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small);
}
.back-mail { display: inline-flex; align-items: center; min-block-size: 2.75rem; }

@container (max-width: 34rem) {
  .face { min-block-size: min(82svh, 38rem); box-shadow: inset 0 0 0 5px var(--paper), inset 0 0 0 6px color-mix(in srgb, var(--accent) 36%, var(--paper)), 1px 1px 0 var(--paper), 2px 2px 0 var(--accent), 3px 3px 0 var(--accent), 4px 4px 0 var(--accent), 9px 11px 0 color-mix(in srgb, var(--ink) 22%, var(--paper)); }
  .back { box-shadow: inset 0 0 0 5px var(--accent), inset 0 0 0 6px color-mix(in srgb, var(--paper) 42%, var(--accent)), 1px 1px 0 var(--accent), 2px 2px 0 var(--paper), 3px 3px 0 var(--paper), 4px 4px 0 var(--paper), 9px 11px 0 color-mix(in srgb, var(--ink) 22%, var(--paper)); }
}
@container (max-width: 18rem) {
  h1, h1.long { font-size: 1.85rem; }
}
@media print {
  main { min-block-size: auto; background: none; padding: 0; }
  .card[data-ready] { gap: 1.5rem; transform: none !important; }
  .card[data-ready] .face { grid-area: auto; backface-visibility: visible; transform: none !important; }
  .face { min-block-size: auto; box-shadow: none; break-inside: avoid; }
  .back { background: var(--paper); color: var(--ink); border-color: var(--ink); }
  .back .seal, .back a { color: var(--ink); }
  .flip, .copy:not([hidden]) { display: none; }
  .find a { display: block; }
}`,
};
