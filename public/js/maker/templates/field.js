import { html } from '../html.js';
import { find, intro, named } from '../parts.js';

// An engraved sprig for each entry without a photograph. Its shape comes from the
// letters in the title. The little lines are veins, drawn once and reused.
const veins = Array.from({ length: 13 }, (_, i) => {
  const y = 7 + i * 4, w = Math.round(Math.sin(Math.PI * (i + 2) / 16) * 14);
  return html`<path d="M0 -${y}q${w / 2} -2 ${w} -11M0 -${y}q-${w / 2} -2 -${w} -11"/>\n`;
});

function specimen(text, n) {
  const seed = [...text].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 99991, 17);
  const petals = [5, 8, 13, 19][seed % 4], lean = seed % 27 - 13;
  const leaves = 5 + seed % 4, width = [.65, 1, 1.1][seed % 3];
  const id = 'sprig-' + n;
  const kind = n === 'cover' ? 0 : 1 + n % 5;
  const leavesOn = (count, draw) => Array.from({ length: count }, (_, i) => draw(i));
  const plants = [
    () => html`<path d="M138 301Q173 192 150 68M141 301Q176 192 150 68M149 263Q161 190 81 147M157 195Q150 141 209 111"/>
${Array.from({ length: leaves }, (_, i) => {
    const y = 275 - Math.round(i * 166 / leaves);
    const side = i % 2 ? -1 : 1;
    return html`<use href="#${id}" transform="translate(${i ? 157 : 147} ${y}) rotate(${side * (61 - i * 2)}) scale(${width} ${(1.38 - i * .09).toFixed(2)})"/>\n`;
  })}
<use href="#${id}" transform="translate(126 185) rotate(-75) scale(.78 .81)"/>
<use href="#${id}" transform="translate(172 145) rotate(14) scale(.65 .72)"/>
<use href="#${id}-flower" transform="translate(80 143) rotate(-32) scale(.57)"/>
<use href="#${id}-flower" transform="translate(211 109) rotate(15) scale(.72)"/>
<use href="#${id}-flower" transform="translate(150 69)"/>
`,
    // A fern, with pairs of smaller leaves toward the tip.
    () => html`<path d="M114 305Q177 164 151 52" stroke-width="3"/>
${leavesOn(15, (i) => {
    const t = i / 16, x = Math.round(114 + 126 * t - 89 * t * t), y = Math.round(305 - 282 * t + 29 * t * t);
    return [-1, 1].map((side) => html`<use href="#${id}" transform="translate(${x} ${y}) rotate(${side * (71 - 2 * i) + 14 - i * 2}) scale(.44 ${(1.28 - t).toFixed(2)})"/>\n`);
  })}
<use href="#${id}" transform="translate(151 65) rotate(-12) scale(.38 .65)"/>`,
    // A single bloom.
    () => html`<path d="M155 304Q180 236 150 101L151 101Q186 233 159 304Z"/>
<use href="#${id}" transform="translate(166 251) rotate(-51) scale(1.4 1.72)"/>
<use href="#${id}" transform="translate(168 225) rotate(52) scale(1.1 1.36)"/>
<use href="#${id}-flower" transform="translate(150 106) scale(1.6)"/>`,
    // A branch of berries.
    () => html`<path d="M95 299Q177 213 162 51M146 213Q117 129 64 115M152 187Q210 159 223 87" stroke-width="3"/>
${leavesOn(6, (i) => html`<use href="#${id}" transform="translate(${119 + i * 9} ${273 - i * 39}) rotate(${i % 2 ? -57 : 64}) scale(1.32 1.02)"/>\n`)}
${[[167,65], [85,120], [218,96]].map(([x, y]) => html`<g transform="translate(${x} ${y})">
${leavesOn(9, (i) => html`<g transform="rotate(${137 * i}) translate(0 ${9 * Math.sqrt(i)})">
<circle r="9" fill="var(--accent)"/>
<path d="M-5 0Q-4 -6 1 -5" stroke="var(--paper)" stroke-width="2"/>
</g>
`)}
</g>
`)}`,
    // Grass heads.
    () => [[140, 290, -18], [147, 302, 5], [148, 288, 24]].map(([x, y, angle], i) => html`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${i === 1 ? 1 : .8})">
<path d="M0 0V-230" stroke-width="2"/>
<use href="#${id}" transform="translate(0 -36) rotate(-23) scale(.45 1.7)"/>
${leavesOn(18, (j) => html`<g transform="translate(0 ${-150 - j * 5}) rotate(${(j % 2 ? -1 : 1) * (45 - j)})">
<ellipse cy="-15" rx="4" ry="15" fill="var(--paper)"/>
<path d="M0 -4V-43" stroke="var(--accent)"/>
</g>
`)}
</g>
`),
    // Broad leaves on long stems.
    () => leavesOn(5, (i) => html`<g transform="translate(150 303) rotate(${(i - 2) * 19})">
<path d="M0 0V-${95 - 13 * Math.abs(i - 2)}" stroke-width="3"/>
<use href="#${id}" transform="translate(0 ${-92 + 13 * Math.abs(i - 2)}) scale(1.85 ${(2.5 - Math.abs(i - 2) * .48).toFixed(2)})"/>
</g>
`),
  ];
  return html`<svg viewBox="0 0 300 320" stroke="currentColor" stroke-width="1.4" fill="none" aria-hidden="true">
<defs>
<g id="${id}">
<path d="M0 0Q-35 -25 0 -76Q35 -25 0 0Z" fill="var(--paper)"/>
<path d="M0 0Q-35 -25 0 -76Z" fill="currentColor" opacity=".21"/>
<path d="M0 0V-75"/>
<g stroke-width=".65">
${veins}
</g>
</g>
${(kind === 0 || kind === 2) && html`<g id="${id}-flower">
${Array.from({ length: petals }, (_, i) => html`<g transform="rotate(${(360 * i / petals).toFixed(2)}) scale(${(7 / petals).toFixed(2)} 1)">
<path d="M0 -6Q-29 -47 -9 -55Q-3 -58 0 -55Q5 -59 11 -54Q25 -46 0 -6Z" fill="var(--paper)"/>
<path d="M0 -6Q-29 -47 -9 -55Q-3 -58 0 -55Q5 -59 11 -54Q25 -46 0 -6Z" fill="var(--accent)" opacity=".22"/>
<path d="M0 -9Q-10 -33 -9 -50M0 -10Q10 -33 9 -51M0 -8V-48M0 -19Q-6 -36 -5 -52M1 -20Q5 -39 5 -53" stroke-width=".9"/>
</g>
`)}
<circle r="14" fill="var(--accent)"/>
<circle r="10" stroke="var(--paper)" stroke-dasharray="1 3" stroke-width="3"/>
<circle r="5" fill="var(--paper)"/>
</g>`}
</defs>
<g transform="rotate(${lean} 150 160)">
${plants[kind]()}
</g>
</svg>`;
}

function plate(me, r, i) {
  const label = me.words.plate + ' ' + String(i + 1).padStart(2, '0');
  const title = r.name || r.alt || me.words.made;
  return html`<figure>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.inspect} · ${label} · ${title}">
${r.photo ? html`<img src="${r.photo}" loading="lazy" alt="${r.alt}">` : specimen(title, i)}
</button>
<figcaption>
<small>${label}${r.year && html` · ${r.year}`}</small>
<h3>${named({ ...r, name: title })}</h3>
${(r.about || r.why) && html`<p>${r.about || r.why}</p>`}
</figcaption>
</figure>
`;
}

export default {
  id: 'field', name: 'Field guide', says: 'Numbered plates pair your projects and favorites with photos or drawings.',
  asks: ['made', 'loves'],
  style: { palette: 'bindery', type: 'dispatch', shape: 'cut', space: 'regular', paper: 'fleck' },
  live: ['field'],
  page(me) {
    const section = (key, start) => me[key].length > 0 && html`<section class="${key}">
<h2>${me.words[key]}</h2>
<div class="plates">
${me[key].map((r, i) => plate(me, r, start + i))}
</div>
</section>`;
    return html`
<main>
<header>
<div>
<small>${me.words.guide}</small>
<h1 class="${me.name.length > 16 ? 'long' : 'name'}">${me.name}</h1>
${intro(me)}
</div>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.inspect} · ${me.name}">
${specimen(me.name, 'cover')}
</button>
</header>
${section('made', 0)}
${section('loves', me.made.length)}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
<dialog aria-label="${me.words.inspect}">
<form method="dialog">
<button type="submit" aria-label="${me.words.close}" autofocus>×</button>
</form>
<figure></figure>
</dialog>
</main>`;
  },
  css: `
main { max-inline-size: 62rem; margin-inline: auto; padding: var(--gap) var(--gutter); container-type: inline-size; overflow-wrap: anywhere; }
header { display: grid; grid-template-columns: minmax(0, 1fr) 36%; align-items: center; gap: 4%; }
header:not(:has(~ section, ~ footer)) { min-block-size: 70svh; }
small, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
small { color: var(--accent); text-transform: uppercase; letter-spacing: .12em; }
h1 { font-size: clamp(3rem, 10cqi, 6.5rem); font-style: italic; margin-block: .25rem 1rem; }
h1.long { font-size: clamp(2rem, 6cqi, 3.75rem); }
header p { max-inline-size: 34ch; }
header p + p { margin-block-start: .5rem; color: var(--soft); }
header button { cursor: zoom-in; min-block-size: 2.75rem; }
header svg { display: block; inline-size: 100%; }
section, footer { margin-block-start: var(--gap); }
h2 { display: flex; align-items: center; gap: 1rem; text-align: center; font: italic var(--display-weight) 1.5rem/1.25 var(--display); }
h2::before, h2::after { content: ""; flex: 1; border-block-start: var(--rule) solid var(--line); }
.plates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--gap) 6%; margin-block-start: var(--gap); }
figure { text-align: center; break-inside: avoid; }
figure:last-child:nth-child(odd) { grid-column: 1 / -1; }
.plates button { display: grid; place-items: center; min-block-size: 2.75rem; inline-size: 100%; cursor: zoom-in; }
.plates svg, .plates img { display: block; inline-size: 100%; block-size: min(32cqi, 18rem); object-fit: contain; border-radius: var(--corner); transition: scale .25s; }
.plates button:hover > *, .plates button:focus-visible > * { scale: 1.04; }
figcaption { max-inline-size: 30ch; margin: 1.25rem auto 0; font-size: min(1.16rem, var(--text-size)); }
h3 { font: italic var(--display-weight) 1.6rem/1.22 var(--display); letter-spacing: var(--display-track); margin-block: .3rem; }
h3 a { display: inline-block; min-block-size: 2.75rem; }
footer { display: flex; flex-wrap: wrap; align-items: baseline; gap: 1rem; justify-content: space-between; padding-block-start: var(--row); border-block-start: var(--rule) solid var(--line); }
.find { display: flex; flex-wrap: wrap; gap: 0 1rem; color: var(--accent); }
dialog { color: var(--ink); background: var(--paper); border: var(--rule) solid var(--line); padding: 0 var(--gutter) 1.5rem; inline-size: min(45rem, 95%); border-radius: var(--corner); }
dialog::backdrop { background: color-mix(in srgb, var(--ink) 35%, transparent); }
dialog button { display: block; text-align: center; font-size: 1.8rem; inline-size: 2.75rem; min-block-size: 2.75rem; margin-inline-start: auto; outline-offset: -.2rem; }
dialog svg, dialog img { inline-size: 100%; block-size: 60svh; object-fit: contain; }
@container (max-width: 35rem) {
  header { display: flex; flex-direction: column-reverse; gap: 1.5rem; justify-content: center; text-align: center; }
  header button { inline-size: min(64%, 14rem); }
  .plates { grid-template-columns: minmax(0, 1fr); }
  .plates svg, .plates img { block-size: min(75cqi, 17rem); }
}
@media print {
  main { padding: 0; font-size: 1rem; }
  header:not(:has(~ section, ~ footer)) { min-block-size: 0; }
  .plates { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; }
  .plates svg, .plates img { block-size: 10rem; }
  .find a { display: block; }
  dialog[open] { display: none; }
}`,
};
