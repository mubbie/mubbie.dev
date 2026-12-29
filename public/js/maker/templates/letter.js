import { html } from '../html.js';
import { clock, find, prose } from '../parts.js';

// A lighthouse in two inks, with a postmark over the perforations.
const stamp = html`<svg class="stamp" aria-hidden="true" viewBox="0 0 205 152">
<g transform="translate(98 9) rotate(8 48 63)">
<rect width="95" height="125" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-dasharray="5 3"/>
<g fill="none" stroke="var(--paper)">
<rect x="4" y="4" width="87" height="117" stroke-width="1.3"/>
<path d="M8 29H87M8 101H87M10 111H38M57 111H85M44 111l4-4 4 4-4 4Z"/>
<circle cx="63" cy="54" r="15" fill="var(--paper)"/>
${Array.from({ length: 11 }, (_, i) => html`<path d="M8 ${67 + i * 3}q9 -3 19 0t19 0t20 0t21 0"/>\n`)}
<path d="M7 78L25 69 30 63 49 66 58 71 69 74 87 84V91H7Z" fill="currentColor"/>
<path d="M32 64L35 40H42L46 66Z M34 40V34L38 31L43 34V40Z" fill="var(--paper)"/>
<path d="M32 55L44 53M34 48L43 46M37 37H40" stroke="currentColor" stroke-width="3"/>
<path d="M12 47l5 2 5-4M18 39l4 2 4-3M76 37l3 2 5-3"/>
<path d="M31 9H64V24H31ZM31 9L48 19 64 9M31 24L42 16M64 24L54 16"/>
</g>
</g>
<g fill="none" stroke="var(--ink)" opacity=".78" transform="rotate(-9 85 80)">
${Array.from({ length: 5 }, (_, i) => html`<path d="M6 ${77 + i * 6}q15 -7 29 0t29 0t29 0t30 0" stroke-width="1.5"/>\n`)}
<circle cx="64" cy="87" r="42" stroke-width="2"/>
<circle cx="64" cy="87" r="37"/>
<path d="M34 86a30 30 0 0 1 60 0M41 106q23 23 46 0" stroke-dasharray="2 3" stroke-width="4"/>
</g>
</svg>`;

const sign = (me) => html`<button class="signature" type="button" aria-label="${me.words.replay}">
<svg viewBox="-2 -2 148 68" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
${me.signature.split(/(?=M)/).map((stroke) => html`<path d="${stroke}" pathLength="1"/>\n`)}
</svg>
</button>`;

export default {
  id: 'letter', name: 'Letter', says: 'Your letter ends with a signature in type or your own handwriting.',
  asks: ['to', 'letter', 'bye', 'signature', 'ps'],
  style: { palette: 'postmark', type: 'dispatch', shape: 'cut', space: 'regular', paper: 'fleck' },
  live: ['letter'],
  page(me) {
    // Keep a closing invitation just once if it's already in the letter.
    const extra = (line) => line && !me.letter.includes(line);
    const body = [...[me.days, me.own].filter(extra), ...me.letter];
    if (extra(me.ask)) body.push(me.ask);
    const credit = me.to && me.signature && !me.full.includes(me.name) ? me.name : me.full;
    const signed = me.to && me.signature || me.full !== me.name;
    return html`
<main>
<header>
${clock(me)}
${stamp}
</header>
${me.to && html`<h1 class="${me.to.length > 35 ? 'long' : 'to'}">${me.words.dear.replace('{to}', () => me.to)}</h1>`}
${prose(body)}
<div class="closing">
${me.bye && html`<p>${me.bye}</p>`}
${me.signature && sign(me)}
${!me.to ? html`<h1>${me.name}</h1>` : !me.signature && html`<p class="signed">${me.name}</p>`}
</div>
${me.ps && html`<p class="ps"><i>${me.words.ps}</i> ${me.ps}</p>`}
${(me.links.length > 0 || signed) && html`<footer>
${signed && html`<span>${credit}</span>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
main { max-inline-size: 35rem; margin-inline: auto; padding: var(--gap) var(--gutter); }
header, footer, .find { display: flex; justify-content: space-between; align-items: center; gap: 0 1rem; color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
header { margin-block-end: var(--gap); }
.stamp { inline-size: min(10.75rem, 48%); flex: none; margin-inline-start: auto; color: var(--accent); }
h1, .signed { color: var(--accent); font-style: italic; font-size: min(var(--display-size), 4.5rem); }
h1.long { font-size: min(2.75rem, var(--display-size)); }
main > p, .closing { line-height: max(1.4, var(--text-lead)); margin-block-start: calc(.55em + var(--row) / 2); }
.closing { break-inside: avoid; }
.signed { font-family: var(--display); font-size: 1.65em; }
.signature { display: block; inline-size: min(10rem, 100%); min-block-size: 2.75rem; color: var(--accent); }
.signature svg { display: block; inline-size: 100%; }
.signature + h1 { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.ps { font-size: .93em; }
.ps i { color: var(--accent); }
footer, .find { flex-wrap: wrap; overflow-wrap: anywhere; }
footer { border-block-start: var(--rule) solid var(--line); margin-block-start: var(--gap); padding-block-start: .6rem; }
.find { flex: auto; color: var(--accent); }
footer span + .find { flex: initial; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@media print {
  main { padding: 0; font-size: 1.12rem; }
  header, footer { margin-block: 1rem; }
  .stamp { inline-size: 8.5rem; }
  .find a { display: block; }
}`,
};
