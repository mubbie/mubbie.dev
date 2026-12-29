import { html } from '../html.js';
import { find, intro } from '../parts.js';

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => html`<g transform="rotate(${360 * i / n})">
${draw(i)}
</g>
`);

export const art = {
  wheel: html`<circle r="233" stroke-width="28"/>
<circle r="215" stroke-width="3"/>
${repeat(32, (i) => html`<path d="M0 -215L${i % 2 ? 31 : -31} -9" stroke-width="2"/>
<path d="M0 -215L${i % 2 ? 1.8 : -1.8} -201" stroke-width="5"/>`)}
<path d="M0 -213V-182" stroke-width="6" transform="rotate(30)"/>
<circle r="33" fill="currentColor"/>
<circle r="21" stroke="var(--paper)" stroke-width="2"/>
<circle r="6" fill="var(--paper)"/>
${repeat(16, () => html`<circle cy="-28" r="2.3" fill="var(--paper)" stroke="none"/>`)}
<path stroke="var(--paper)" stroke-width="11" d="M-233 0A233 233 0 0 1 -217 -85"/>`,
  flower: html`${repeat(12, () => html`<path fill="currentColor" d="M0 -34C-24 -97 -97 -244 0 -244S25 -100 0 -34Z"/>`)}
<circle r="75" fill="var(--paper)" stroke-width="9"/>
${repeat(18, () => html`<circle cy="-53" r="5" fill="currentColor"/>`)}
<circle r="35" fill="currentColor"/>`,
  record: html`<circle r="244" fill="currentColor"/>
${Array.from({ length: 18 }, (_, i) => html`<circle r="${103 + i * 7.5}" stroke="var(--paper)" stroke-width="${i % 5 ? 1 : 3}"/>\n`)}
<circle r="86" fill="var(--paper)"/>
<path d="M-60 -20A64 64 0 0 1 60 -20Z" fill="currentColor"/>
<path d="M-40 30H40M-30 40H30" stroke-width="5"/>
<circle r="8" fill="currentColor"/>`,
  orbit: html`${repeat(3, () => html`<ellipse rx="86" ry="239" stroke-width="11"/>
<circle cy="-238" r="12" fill="currentColor"/>`)}
<circle r="55" fill="currentColor"/>`,
  orange: html`<circle r="235" stroke-width="23"/>
${repeat(9, () => html`<path fill="currentColor" d="M-6 -32L-62 -182Q-70 -210 -36 -213Q0 -218 36 -213Q70 -210 62 -182L6 -32Q0 -18 -6 -32"/>
<path fill="var(--paper)" d="M10 -102Q-15 -145 7 -144Q22 -138 10 -102Z"/>`)}`,
  aperture: html`<circle r="244" fill="currentColor"/>
${repeat(6, () => html`<path d="M-237 -77H45" stroke="var(--paper)" stroke-width="9"/>`)}
<path d="M-45 -77H45L90 0 45 77H-45L-90 0Z" fill="var(--paper)" stroke="none"/>`,
};

function emblem(me) {
  const [first] = new Intl.Segmenter(me.lang).segment(me.name);
  return html`<button type="button" class="emblem" aria-label="${me.words.turn}">
<svg viewBox="-250 -250 500 500" aria-hidden="true" fill="none" stroke="currentColor">
<g class="turn">
${art[me.emblem] ?? html`${repeat(36, (i) => html`<path d="M-8 -183L-17 -${i % 3 ? 232 : 248}H17L8 -183Z" fill="currentColor"/>`)}
<circle r="165" stroke-width="7"/>`}
</g>
${!me.emblem && html`<text x="0" y="64" text-anchor="middle" fill="currentColor" stroke="none" font-size="202">${first?.segment}</text>`}
</svg>
</button>`;
}

export default {
  id: 'poster', name: 'Poster', says: 'Your name in big type beside a turning emblem or your initial.',
  asks: ['line', 'emblem'],
  style: { palette: 'tomato', type: 'broadside', shape: 'block', space: 'regular', paper: 'plain' },
  live: ['poster'],
  page: (me) => html`
<main>
<header>
${me.line && html`<span>${me.line}</span>`}
${me.city && html`<span>${me.city}</span>`}
</header>
<div class="bill">
<div>
<h1 class="${me.name.length > 20 ? 'long' : 'name'}">${me.name}</h1>
${intro(me)}
</div>
${emblem(me)}
</div>
<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>
</main>`,
  css: `
main { max-inline-size: 86rem; margin-inline: auto; min-block-size: 100svh; padding: var(--gutter) max(var(--gutter), 4.5%); display: grid; grid-template-rows: auto 1fr auto; container-type: inline-size; }
header, footer, .find { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; align-items: center; justify-content: space-between; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); overflow-wrap: anywhere; }
header, footer { text-transform: uppercase; }
header { border-block-end: var(--rule) solid var(--accent); }
header:has(span) { padding-block-end: var(--row); }
header span + span, .find { margin-inline-start: auto; }
footer { border-block-start: var(--rule) solid var(--accent); }
footer:has(*) { padding-block-start: .5rem; }
footer p { max-inline-size: 38em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
.bill { display: grid; grid-template-columns: minmax(0, .89fr) minmax(0, 1.11fr); align-items: center; gap: 2rem; padding-block: var(--gap); }
h1 { font-size: clamp(2rem, max(var(--display-size), 13cqi), 10.5rem); }
h1.long { font-size: min(4.5rem, var(--display-size)); }
.bill p { margin-block-start: var(--gap); max-inline-size: 22em; }
.bill p + p { margin-block-start: var(--row); }
.emblem { inline-size: 100%; color: var(--accent); border-radius: 50%; }
svg { display: block; inline-size: 100%; }
text { font-family: var(--display); font-weight: var(--display-weight); letter-spacing: 0; }
.turn { transform-box: fill-box; transform-origin: center; transition: rotate 1.35s cubic-bezier(.22,.65,.18,1); }
@container (max-width: 43rem) {
  .bill { grid-template-columns: minmax(0, 1fr); padding-block: min(var(--gap), 2rem); }
  h1 { font-size: min(9rem, max(2.75rem, 23cqi)); }
  h1.long { font-size: clamp(1.7rem, 12cqi, 3.5rem); }
  .bill p { margin-block-start: 1rem; }
  .emblem { max-inline-size: 24rem; justify-self: center; }
  .find { margin-inline-start: 0; }
}
@media print {
  main { min-block-size: auto; }
  .bill { grid-template-columns: 1fr 1fr; }
  h1 { font-size: 4rem; }
  .find a { display: block; text-transform: none; }
}`,
};
