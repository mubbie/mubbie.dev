import { html } from '../html.js';
import { find, intro } from '../parts.js';

// A small repeat in three threads. Mirror one corner across both axes to
// make a whole star. Each letter in the name changes the stitches.
function band(me) {
  const seed = [...me.name].reduce((s, ch) => (s * 37 + ch.codePointAt(0)) % 104729, 11);
  function pattern(n) {
    const size = 18, paths = ['', '', ''];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const a = 17 - x, b = 17 - y;
        const r = Math.max(a, b), d = a + b;
        const spoke = Math.abs(a - b);
        const star = Math.min(2 * r + spoke, 2 * r + Math.min(a, b));
        const ring = [star, d * 2, 3 * r - spoke][n];
        let thread = ring < 8 ? 1 : ring < 13 ? 2 : ring < 23 ? 0 : ring < 28 ? 2 : 1;
        if (ring < 23 && ring > 14 && (spoke < 2 || !a || !b)) thread = 1;
        if (d > 23) thread = (d + seed + n) % 5 < 2 ? 0 : 2;
        if (r === 17 && d < 22) thread = 0;
        if (ring < 4 || ((seed >> (d % 13)) & 1) && ring === 10) thread = 0;
        if (r > 9 && d < 22 && (seed >> (r - 10) & 1) && spoke < 5) thread = 2;
        paths[thread] += 'M' + x + ' ' + y + 'h1v1h-1z';
      }
    }
    return html`<pattern id="cloth-${n}" patternUnits="userSpaceOnUse" width="36" height="36">
<g id="quarter-${n}">
${paths.map((d, i) => html`<path fill="${['var(--ink)', 'var(--accent)', 'var(--paper)'][i]}" d="${d}"/>\n`)}
</g>
<use href="#quarter-${n}" transform="translate(36 0) scale(-1 1)"/>
<use href="#quarter-${n}" transform="translate(0 36) scale(1 -1)"/>
<use href="#quarter-${n}" transform="translate(36 36) scale(-1 -1)"/>
</pattern>
`;
  }
  return html`<button type="button" aria-label="${me.words.weave}">
<svg viewBox="0 0 252 60" aria-hidden="true" shape-rendering="crispEdges">
<defs>
${[0, 1, 2].map(pattern)}
<pattern id="hem" patternUnits="userSpaceOnUse" width="8" height="8">
<path fill="var(--ink)" d="M0 3h1V2h1V1h1V0h2v1h1v1h1v1h1v2H7v1H6v1H5v1H3V7H2V6H1V5H0Z"/>
<path fill="var(--accent)" d="M3 2h2v1h1v2H5v1H3V5H2V3h1Z"/>
</pattern>
<pattern id="threads" patternUnits="userSpaceOnUse" width="1" height="1">
<path fill="var(--ink)" opacity=".2" d="M0 0h1v.25H0Z"/>
<path fill="var(--paper)" opacity=".26" d="M0 0h.25v1H0Z"/>
</pattern>
<g id="border">
<rect width="252" height="2" fill="var(--accent)"/>
<rect y="3" width="252" height="6" fill="url(#hem)"/>
<rect y="10" width="252" height="1" fill="var(--ink)"/>
</g>
</defs>
<use href="#border"/>
<use href="#border" transform="translate(0 60) scale(1 -1)"/>
<svg y="12" width="252" height="36">
<rect class="cloth" width="252" height="36" fill="url(#cloth-${seed % 3})"/>
</svg>
<rect width="252" height="60" fill="url(#threads)"/>
</svg>
</button>`;
}

export default {
  id: 'loom', name: 'Loom', says: 'Your name sets the pattern on a woven hanging you can change.',
  asks: ['line'],
  style: { palette: 'rosewood', type: 'almanac', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['loom'],
  page: (me) => html`
<main>
<div class="rod" aria-hidden="true"></div>
<article>
${band(me)}
<div class="label">
${me.line && html`<p class="line">${me.line}</p>`}
<h1 class="${me.name.length > 14 ? 'long' : 'name'}">${me.name}</h1>
${intro(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</div>
<div class="hem" aria-hidden="true"></div>
</article>
<svg class="fringe" viewBox="0 0 600 54" aria-hidden="true" stroke="currentColor" fill="none">
${Array.from({ length: 30 }, (_, i) => html`<g transform="translate(${i * 20 + 10} 0)">
<path d="M-7 0L0 11L7 0M-4 0L0 10L4 0M0 0V10"/>
<path d="M-3 9H3M-3 11H3M-3 13H3" stroke-width="2"/>
${Array.from({ length: 9 }, (_, j) => html`<path d="M${(j - 4) / 2} 13q${i % 3 - 1} 15 ${j - 4} ${27 + (j * 17 + i * 5) % 9}"/>\n`)}
</g>
`)}
</svg>
</main>`,
  css: `
body { display: grid; min-block-size: 100svh; align-items: center; }
main { inline-size: min(100% - 2 * var(--gutter), 38rem); margin: var(--gap) auto; text-align: center; container-type: inline-size; }
.rod { block-size: .8rem; margin-inline: -4%; background: var(--ink); border-radius: .5rem; box-shadow: inset 0 .2rem var(--soft); }
article { margin-block-start: -.9rem; padding-block-start: 1.4rem; border-inline: var(--rule) dashed var(--line); background-color: var(--paper); background-image: repeating-linear-gradient(90deg, transparent 0 .15rem, color-mix(in srgb, var(--ink) 4%, transparent) .15rem .2rem); box-shadow: 0 1rem 2rem -.6rem color-mix(in srgb, var(--ink) 20%, transparent); }
button, svg { display: block; inline-size: 100%; }
button { min-block-size: 2.75rem; }
.label { padding: var(--gap) min(8%, var(--gap)); overflow-wrap: anywhere; }
h1 { font-size: clamp(2.75rem, 18cqi, 6.75rem); line-height: 1.07; }
h1.long { font-size: clamp(1.8rem, 9cqi, 3.5rem); }
.line, .find { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--accent); letter-spacing: .08em; }
.line { text-transform: uppercase; margin-block-end: var(--row); }
p { margin-inline: auto; max-inline-size: 34ch; line-height: max(1.35, var(--text-lead)); }
h1 + p, .find { margin-block-start: 1.25rem; }
p + p { margin-block-start: .5rem; }
.ask { font-style: italic; margin-block-start: 1.5rem; }
.find { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 1.25rem; }
.find a { max-inline-size: 100%; }
.hem { border-block: .25rem double var(--accent); block-size: 1.4rem; background: repeating-linear-gradient(115deg, var(--ink) 0 .2rem, transparent .2rem .4rem, var(--accent) .4rem .6rem, transparent .6rem .8rem) center / 100% 45% no-repeat; }
.fringe { color: var(--accent); }
@media print {
  body { display: block; }
  main { margin: 0 auto; max-inline-size: 30rem; }
  article { box-shadow: none; }
  .find a { display: block; }
}`,
};
