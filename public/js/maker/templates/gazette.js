import { html } from '../html.js';
import { clock, deck, find, list, photo, section } from '../parts.js';

// How wide the longest word of a name is, in ems, so the nameplate can run the width of the paper
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? .98 : /[ijltfrI1.,'’-]/.test(c) ? .4 : /\p{Lu}/u.test(c) ? .72 : .6);
const wide = (name) => Math.max(...name.split(/\s+/).map((word) => [...word].reduce((sum, c) => sum + em(c), 0))).toFixed(2);

// Numbers from 0 to 1 that follow from a name, so each person's engraving is theirs and never changes
const dice = (name) => { let n = [...name].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) >>> 0, 7); return () => (n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32; };
// How the land outside each window rises: how tall, and whether it rolls (0), comes to points (1) or steps like roofs (2)
const LAND = { hills: [52, 0], mountains: [88, 1], city: [56, 2], sea: [3, 0], fields: [18, 0], desert: [46, 1] };

// The view from their window as a wood engraving across the paper: a sun, a ruled sky, and three ranges
// of land, each shaded by lines cut in another direction. No issue number, price or date to make up
function engraving(me) {
  const roll = dice(me.name), [tall, kind] = LAND[me.view] ?? LAND.hills, sun = 600 + (roll() - .5) * 420, r = 40 + roll() * 16, rays = 20 + Math.floor(roll() * 5) * 2;
  const range = (k) => {
    const base = 96 + k * 24, high = tall * (1 - k * .28), [a, b, c, d] = [roll() * 6, roll() * 6, 420 + roll() * 380, 150 + roll() * 150];
    let y = 0, until = 0, d0 = '';
    for (let x = 0; x <= 1200; x += kind === 2 ? 1 : 15) {
      if (kind === 2) { if (x < until) continue; until = x + 12 + roll() * 46; y = base - high * roll() ** 1.6; d0 += `${d0 ? 'V' : 'M0 '}${y.toFixed()}H${Math.min(1200, until).toFixed()}`; continue; }
      const wave = kind === 1 ? (1 - Math.abs(Math.sin(x / c * 3 + a))) * (.55 + .45 * Math.sin(x / d + b)) : .5 + .3 * Math.sin(x / c * 6.3 + a) + .2 * Math.sin(x / d * 6.3 + b);
      d0 += `${x ? 'L' : 'M'}${x} ${(base - high * wave).toFixed()}`;
    }
    return html`<pattern id="cut-${k}" width="${7 - k * 1.5}" height="${7 - k * 1.5}" patternUnits="userSpaceOnUse" patternTransform="rotate(${[0, -32, 38][k]})"><path d="M0 1H7" stroke-width="${1 + k * .55}"/></pattern>
<path d="${d0}V170H0Z" fill="var(--paper)" stroke="none"/>
<path d="${d0}V170H0Z" fill="url(#cut-${k})" stroke-width="2.5"/>
`;
  };
  return html`<svg viewBox="0 0 1200 164" preserveAspectRatio="xMidYMax slice" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
${Array.from({ length: 9 }, (_, i) => html`<path d="M0 ${10 + i * 9}H1200" stroke-dasharray="${[0, 1, 2, 3].map(() => (30 + roll() * 240).toFixed()).join(' ')}"/>\n`)}
<circle cx="${sun.toFixed()}" cy="92" r="${(r + 40).toFixed()}" fill="var(--paper)" stroke="none"/>
${Array.from({ length: rays + 1 }, (_, i) => html`<path transform="translate(${sun.toFixed()} 92) rotate(${(-90 + (i * 180) / rays).toFixed(1)})" d="M0 -${(r + 7).toFixed()}V-${(r + (i % 2 ? 20 : 34)).toFixed()}" stroke-width="${i % 2 ? 1.2 : 2.2}"/>\n`)}
<circle cx="${sun.toFixed()}" cy="92" r="${r.toFixed()}" stroke-width="2.5"/>
${Array.from({ length: 2 + Math.floor(roll() * 4) }, () => { const [x, y] = [sun + (roll() < .5 ? -1 : 1) * (90 + roll() * 200), 18 + roll() * 34]; return html`<path d="M${x.toFixed()} ${y.toFixed()}q5 -7 10 0q5 -7 10 0" stroke-width="2"/>\n`; })}
${[0, 1, 2].map(range)}</svg>`;
}

export default {
  id: 'gazette', name: 'Gazette', says: 'Your name tops the front page and your day makes the headline.',
  asks: ['lately', 'photo', 'deck', 'view'],
  style: { palette: 'carbon', type: 'folio', shape: 'cut', space: 'regular', paper: 'plain' },
  page(me) {
    const lead = me.days || me.own, size = lead.length > 190 ? 'longest' : lead.length > 95 ? 'long' : '';
    return html`
<main>
<header>
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
${engraving(me)}
<div class="dateline">
<p>${me.words.gazette}</p>
${clock(me)}
</div>
</header>
<div class="fold">
${lead && html`<p class="headline ${size}">${lead}</p>`}
${me.days && me.own && html`<p class="second">${me.own}</p>`}
${me.photo && html`<figure>
${photo(me)}
${me.alt && html`<figcaption>${me.alt}</figcaption>`}
</figure>`}
${section(me.words.lately, list(me.lately), 'briefs')}
${deck(me)}
${(me.ask || me.links.length > 0) && html`<footer>
<h2>${me.words.classified}</h2>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</div>
</main>`;
  },
  css: `
/* The paper runs from one edge of the window to the other. Sizes in cqi follow its width, and --room is
   the space between one story and the next */
main { --room: clamp(1.1rem, 2.4cqi, 2.4rem); max-inline-size: 110rem; margin-inline: auto; padding: clamp(.75rem, 2cqi, 2rem) clamp(1rem, 2.6vw, 2.75rem) var(--gap); container-type: inline-size; }
/* The nameplate is as wide as the paper lets it be, up to a third of the paper's width in height.
   Only a real bold is used. A face that has none keeps the weight it has */
h1 { font-size: clamp(2rem, min(95cqi / (var(--wide) * var(--display-set, 1)), max(32cqi, 12rem)), 34rem); line-height: .86; font-weight: 700; font-synthesis: none; letter-spacing: -.03em; text-align: center; text-wrap: wrap; hyphens: auto; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.3; letter-spacing: 0; }
svg { display: block; inline-size: 100%; block-size: clamp(5rem, 12cqi, 11rem); margin-block-start: clamp(.25rem, 1.2cqi, 1rem); border-block-end: .3rem solid; }
.dateline { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 2rem; padding-block: .55rem; border-block-end: var(--rule) solid; }
.dateline, figcaption, dt, footer h2 { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

/* Below the nameplate the paper opens once, the way a folded one does */
.fold { display: grid; gap: var(--room) 0; padding-block-start: calc(var(--room) * 1.2); transform-origin: center top; animation: unfold .5s cubic-bezier(.18,.68,.28,1); }
.fold > * { grid-column: 1 / -1; min-inline-size: 0; margin: 0; }
@keyframes unfold { from { transform: perspective(90rem) rotateX(-23deg); opacity: .4; } }

/* The headline is their day, set across every column, with the second line of the story under it */
.headline { font: var(--display-weight) clamp(2.5rem, 8.4cqi, 11rem)/.98 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.headline.long { font-size: clamp(2.1rem, 5.6cqi, 7.5rem); line-height: 1.02; }
.headline.longest { font-size: clamp(1.6rem, 3.3cqi, 4.5rem); line-height: 1.1; }
.headline:only-child { font-size: clamp(3rem, 10.4cqi, 13rem); }
.headline:lang(ar), .headline:lang(fa), .headline:lang(ur), .headline:lang(he) { line-height: 1.3; letter-spacing: 0; }
.second { max-inline-size: 34em; margin-block-start: calc(var(--room) * -.4); font-size: clamp(1.3rem, 2.5cqi, 2.4rem); line-height: 1.2; }

/* The short stories: what they're into lately, and each answer from the deck under its question */
.briefs, .deck { padding-block-start: var(--room); border-block-start: var(--rule) solid; }
.briefs h2, dd { margin: 0; font: var(--display-weight) clamp(1.5rem, 2.5cqi, 2.4rem)/1.08 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.briefs li { padding-block-start: .9rem; line-height: 1.3; }
.deck dt { margin-block-end: .4rem; color: var(--soft); }
.deck > :first-child dd { font-size: clamp(1.9rem, 4.4cqi, 4.25rem); line-height: 1; }
/* A short dash between one and the next */
.briefs li + li::before, .deck > div + div::before { content: ""; display: block; inline-size: 1.75rem; margin-block: .9rem; border-block-start: var(--rule) solid; }
.briefs li + li { padding-block-start: 0; }
.me { inline-size: 100%; filter: grayscale(1) contrast(1.1); }
figcaption { margin-block-start: .5rem; color: var(--soft); }

/* The last word is an advertisement, the way the back of a paper is */
footer { padding: clamp(1.25rem, 3.2cqi, 3rem); background: var(--ink); color: var(--paper); text-align: center; }
.ask { max-inline-size: 24em; margin: .5rem auto; font: var(--display-weight) clamp(1.75rem, 4.6cqi, 4.5rem)/1.04 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 1.75rem; }
.find a { max-inline-size: 100%; text-decoration-color: currentColor; }
footer :focus-visible { outline-color: var(--paper); }
@media (hover: hover) { footer a:hover { color: var(--paper); text-decoration-thickness: .25em; } }

/* On a wide paper the stories stand in columns with a rule between */
@container (min-width: 46rem) {
  /* With a picture: the picture takes the wide column and the short stories the narrow one beside it */
  .fold:has(figure) { grid-template-columns: minmax(0, 2.5fr) minmax(0, 1fr); grid-template-rows: repeat(4, auto) 1fr; }
  .fold > figure { grid-column: 1; grid-row: span 3; padding-block-start: var(--room); border-block-start: var(--rule) solid; }
  figure:has(~ :is(.briefs, .deck)) { padding-inline-end: var(--room); border-inline-end: var(--rule) solid; }
  .fold:has(figure) > :is(.briefs, .deck) { grid-column: 2; padding-inline-start: var(--room); }
  .fold:has(figure) > .briefs + .deck { padding-block-start: 0; border: 0; }
  .fold:has(figure) > .briefs + .deck::before { content: ""; display: block; inline-size: 1.75rem; margin-block-end: var(--room); border-block-start: var(--rule) solid; }
  .fold:has(figure) .deck > :first-child dd { font-size: clamp(1.9rem, 3.4cqi, 3.4rem); }
  /* Without one: the briefs run in columns of their own, and the answers stand side by side */
  .fold:not(:has(figure)) .briefs ul { columns: 3 15rem; column-gap: calc(var(--room) * 2); column-rule: var(--rule) solid; }
  .fold:not(:has(figure)) .briefs li { break-inside: avoid; padding-block: .5rem; }
  .fold:not(:has(figure)) :is(.briefs li, .deck > div)::before { content: none; }
  .fold:not(:has(figure)) .deck { display: flex; }
  .fold:not(:has(figure)) .deck > div { flex: 1; min-inline-size: 0; padding-inline: var(--room); }
  .fold:not(:has(figure)) .deck > div + div { border-inline-start: var(--rule) solid; }
  .fold:not(:has(figure)) .deck > :first-child { flex: 2; padding-inline-start: 0; }
}
@media print {
  main { padding: 0; }
  .fold { animation: none; }
  footer { background: none; color: inherit; border: .2rem solid; }
  .find a { display: block; }
}`,
};
