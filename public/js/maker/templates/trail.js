import { html } from '../html.js';
import { find, intro } from '../parts.js';

// Draw the contours once, then reuse the same little square of countryside for each stretch.
function terrain() {
  const hills = [[67, 78, 110, 80, 5], [505, 252, 135, 102, 6], [117, 417, 74, 99, 4],
    [355, 530, 133, 80, 3.5], [301, 11, 85, 105, 2.5], [-30, 309, 145, 94, 3.1]];
  function height(x, y) {
    const land = hills.reduce((z, [a, b, w, h, peak]) =>
      z + peak * Math.exp(-(((x - a) / w) ** 2 + ((y - b) / h) ** 2) / 2), 0);
    return 4 * (land + .14 * Math.sin(.049 * x + .025 * y) + .3 * Math.cos(.045 * y + .01 * x)
      + .04 * Math.sin(.124 * y + .042 * x) + .036 * Math.cos(.136 * x - .01 * y));
  }
  // On a grid, join up the two edges where the ground crosses each level.
  const lines = ['', ''];
  const grid = Array.from({ length: 57 }, (_, x) =>
    Array.from({ length: 59 }, (_, y) => height(x * 10, y * 10)));
  for (let x = 0; x < 560; x += 10) {
    for (let y = 0; y < 580; y += 10) {
      const corners = [[x, y], [x + 10, y], [x + 10, y + 10], [x, y + 10]];
      const z = corners.map(([a, b]) => grid[a / 10][b / 10]);
      for (let level = Math.ceil(Math.min(...z)); level <= Math.max(...z); level++) {
        const crossings = [];
        corners.forEach(([a, b], i) => {
          const j = (i + 1) % 4;
          if ((z[i] < level) === (z[j] < level)) return;
          const t = (level - z[i]) / (z[j] - z[i]);
          const px = a + t * (corners[j][0] - a), py = b + t * (corners[j][1] - b);
          crossings.push(+px.toFixed(1) + ' ' + +py.toFixed(1));
        });
        while (crossings.length >= 2) lines[level % 5 ? 0 : 1] += 'M' + crossings.splice(0, 2).join('L');
      }
    }
  }
  return html`<g id="terrain" opacity=".8" stroke="var(--line)" stroke-linecap="round">
<path d="${lines[0]}"/>
<path stroke-width="2" d="${lines[1]}"/>
</g>`;
}
let contours;
const number = (n) => String(n).padStart(2, '0');
const points = [[65, 488], [285, 352], [209, 171], [443, 80], [488, 246], [404, 437]];
const paths = [
  'M65 488C176 537 221 423 155 401S165 281 285 352',
  'M285 352C366 402 466 333 382 285S185 277 209 171',
  'M209 171C216 115 266 68 316 117S393 83 443 80',
  'M443 80C500 77 523 101 487 142S445 219 488 246',
  'M488 246C550 284 466 317 474 360S490 456 404 437',
];

function map(start, count) {
  const steps = paths.slice(0, Math.max(0, count - 1)), pins = count > 1 ? points.slice(0, count) : [[280, 290]];
  return html`<figure>
<svg viewBox="0 0 560 580" fill="none" aria-hidden="true">
${start ? html`<use href="#terrain"/>` : (contours ??= terrain())}
${steps.length > 0 && html`<path d="${steps.join(' ')}" stroke="var(--paper)" stroke-width="11"/>
<path d="${steps.join(' ')}" stroke="var(--ink)" stroke-dasharray="5 9" stroke-linecap="round" stroke-width="3.5"/>
${steps.map((d) => html`<path class="track" stroke="var(--accent)" stroke-linecap="round" stroke-dasharray="1" pathLength="1" stroke-width="6" d="${d}"/>\n`)}`}
${pins.map(([x, y], i) => html`<g class="pin" transform="translate(${x} ${y})">
<circle r="26" stroke="var(--ink)" stroke-width="3" fill="var(--paper)"/>
${count ? html`<text fill="var(--ink)" font-size="22" text-anchor="middle" y="8">${number(start + i + 1)}</text>` : html`<circle r="15" fill="var(--accent)"/>`}
</g>
`)}
<g transform="translate(502 508)" fill="var(--ink)">
<path d="M0 -36L13 10 0 0 -13 10Z"/>
<path d="M0 -36L0 0 13 10Z" fill="var(--paper)" stroke="var(--ink)"/>
<path d="M-5 35V21L5 35V21" fill="none" stroke="var(--ink)" stroke-width="2"/>
</g>
</svg>
</figure>`;
}

export default {
  id: 'trail', name: 'Trail', says: 'A route through the places and moments that brought you here.',
  asks: ['stops'],
  style: { palette: 'lichen', type: 'survey', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['trail'],
  page: (me) => html`
<main>
${Array.from({ length: Math.ceil(me.stops.length / 6) || 1 }, (_, row) => {
    const start = row * 6, stops = me.stops.slice(start, start + 6);
    return html`<div class="stage">
${map(start, stops.length)}
<div class="journal">
${!row && html`<header>
<h1 class="${me.name.length > 20 ? 'long' : 'name'}">${me.name}</h1>
${intro(me)}
</header>`}
${stops.length > 0 && html`<ol aria-label="${me.words.stops}">
${stops.map((s, i) => html`<li>
<button type="button" aria-expanded="${i === Math.min(1, stops.length - 1)}" aria-controls="stop-${start + i}">
<small>${number(start + i + 1)}</small>
<span>${s.name}</span>
${s.year && html`<small>${s.year}</small>`}
</button>
<div id="stop-${start + i}">
${s.what && html`<p>${s.what}</p>`}
</div>
</li>
`)}
</ol>`}
${start + stops.length === me.stops.length && (me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>`}
</div>
</div>
`;
  })}
</main>`,
  css: `
main { margin-inline: auto; max-inline-size: 82rem; padding: var(--gap) max(var(--gutter), 5%); display: grid; min-block-size: 100svh; align-content: center; gap: var(--gap); container-type: inline-size; }
.stage { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6%; align-items: center; }
.journal { display: grid; gap: calc(.65 * var(--gap)); }
.stage figure { outline: var(--rule) solid var(--line); border-radius: var(--corner); overflow: hidden; }
svg { display: block; inline-size: 100%; }
text { font-family: var(--small); letter-spacing: 0; }
.track { stroke-dashoffset: 1; transition: stroke-dashoffset .55s cubic-bezier(.2,.7,.2,1); }
.track.on { stroke-dashoffset: 0; }
.pin.on circle { fill: var(--accent); stroke: var(--accent); }
.pin.on text { fill: var(--paper); }
header { align-self: end; }
h1 { font-size: min(var(--display-size), 6rem); }
h1.long { font-size: min(3.25rem, var(--display-size)); }
header p { max-inline-size: 34ch; margin-block-start: .7em; }
ol { align-self: center; border-block-end: var(--rule) solid var(--line); }
li { border-block-start: var(--rule) solid var(--line); break-inside: avoid; }
button { display: grid; align-items: center; grid-template-columns: auto minmax(0, 1fr) fit-content(28%); gap: 1rem; inline-size: 100%; min-block-size: 2.75rem; padding-block: var(--row); font: var(--display-weight) min(1.6rem, var(--text-size) * 1.2)/1.25 var(--display); letter-spacing: calc(var(--display-track) / 2); overflow-wrap: anywhere; }
small, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
button[aria-expanded=true], footer { color: var(--accent); }
li p { margin-block-end: var(--row); margin-inline-start: 2.25rem; color: var(--soft); max-inline-size: 34ch; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.4rem; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@media screen {
  .ready button[aria-expanded=false] + div { display: none; }
}
@container (max-width: 47rem) {
  .stage { display: flex; flex-direction: column; gap: 1.65rem; }
  .journal { display: contents; }
  header { order: -1; }
  .stage figure { align-self: center; inline-size: min(100%, 23rem); }
  header, ol { align-self: stretch; }
  button { gap: .6rem; }
  li p { margin-inline-start: 1.7rem; }
}
@media print {
  main, .stage, .journal { display: block; padding: 0; min-block-size: auto; }
  button { padding-block: .5rem; }
  footer { margin-block-start: 1rem; }
  .stage figure { float: inline-end; inline-size: 11rem; margin: 1rem; }
  ol { clear: both; }
  .find a { display: block; }
}`,
};
