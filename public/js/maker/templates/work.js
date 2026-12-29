import { html, raw } from '../html.js';
import { clock, deck, find, photo, shot } from '../parts.js';

const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : /\p{Lu}/u.test(c) ? 0.72 : 0.6);
const wide = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n, c) => n + em(c), 0))).toFixed(2);

export default {
  id: 'work', name: 'Work', says: 'A list of projects opens one at a time to show what you did.',
  asks: ['work', 'photo', 'deck'],
  style: { palette: 'studio', type: 'survey', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['work'],
  page: (me) => {
    const items = me.work;
    const title = me.words.work;
    const hasFoot = (items.length > 0 && (me.own || me.photo)) || me.deck.length > 0 || me.ask || me.links.length > 0 || me.city;
    return html`
<main>
<header class="head${!items.length ? ' solo' : ''}">
<h1${me.name.length > 18 && raw(' class="long"')} style="--wide: ${wide(me.name)}">${me.name}</h1>
${me.days && html`<p class="lead">${me.days}</p>`}
${!items.length && me.own && html`<p class="own">${me.own}</p>`}
${!items.length && me.photo && html`<figure class="solo-photo">${photo(me)}</figure>`}
</header>
${items.length > 0 && html`<section class="cases" aria-labelledby="work-head">
<div class="board">
<div class="index-bar">
<h2 id="work-head" class="sr-only">${title}</h2>
<nav class="picks" aria-label="${title}">
${items.map((r, i) => html`<a class="pick" href="#study-${i}" data-pick="${i}"${i === 0 && raw(' aria-current="true"')}>
<span class="name">${r.name || r.alt || title}</span>
${r.year && html`<span class="yr">${r.year}</span>`}
</a>
`)}
</nav>
</div>
<div class="stage">
${items.map((r, i) => html`<article class="study${i === 0 ? ' is-on' : ''}${!r.photo ? ' no-photo' : ''}" id="study-${i}" data-study="${i}">
${r.photo && html`<figure class="plate">
${shot(r)}
</figure>`}
<div class="study-body">
<div class="study-head">
<h3>${r.name || r.alt || title}</h3>
${r.year && html`<span class="yr">${r.year}</span>`}
</div>
${(r.did || r.after) ? html`<dl class="notes">
${r.about && html`<div>
<dt>${me.words.before}</dt>
<dd>${r.about}</dd>
</div>`}
${r.did && html`<div>
<dt>${me.words.did}</dt>
<dd>${r.did}</dd>
</div>`}
${r.after && html`<div class="outcome">
<dt>${me.words.after}</dt>
<dd>${r.after}</dd>
</div>`}
</dl>` : r.about && html`<p class="summary">${r.about}</p>`}
${r.href && html`<p class="visit"><a href="${r.href}">${r.href.replace(/^https?:\/\//, '')} ↗</a></p>`}
</div>
</article>
`)}
</div>
</div>
</section>`}
${hasFoot && html`<footer class="foot">
${(items.length > 0 && (me.own || me.photo)) && html`<div class="about">
${me.photo && photo(me)}
${me.own && html`<p class="own">${me.own}</p>`}
</div>`}
${deck(me)}
${(me.ask || me.links.length > 0 || me.city) && html`<div class="end">
${me.ask && html`<p class="ask">${me.ask}</p>`}
<div class="meta">
${find(me)}
${clock(me)}
</div>
</div>`}
</footer>`}
</main>`;
  },
  css: `
/* Studio monograph: compact masthead, quiet index strip, full-width project plates aligned to one crisp edge */
main {
  container-type: inline-size; inline-size: min(100%, 92rem); margin-inline: auto;
  padding: clamp(1.25rem, 3.5vw, 2.75rem) clamp(1rem, 4vw, 3.5rem) clamp(3rem, 7vw, 6rem);
}
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.head {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 28rem);
  align-items: end; gap: 1rem clamp(1.5rem, 4cqi, 4rem);
  padding-block-end: clamp(1.25rem, 3cqi, 2.25rem);
}
.head h1 { font-size: clamp(2.25rem, min(52cqi / var(--wide), 5rem), 5.25rem); line-height: .94; letter-spacing: -.045em; }
.head h1.long { font-size: clamp(1.75rem, min(50cqi / var(--wide), 3.25rem), 3.25rem); line-height: 1.04; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.22; letter-spacing: 0; }
.lead { font-size: clamp(1.1rem, 1.8cqi, 1.35rem); line-height: 1.38; color: var(--soft); }

/* When there are no projects yet, the studio statement commands the whole first screen */
.head.solo {
  display: flex; flex-direction: column; justify-content: center; align-items: start;
  min-block-size: min(76svh, 46rem); gap: clamp(1.25rem, 3cqi, 2.5rem);
  padding-block: clamp(2rem, 6svh, 5rem) clamp(2rem, 5svh, 4rem);
  border-block-end: max(var(--rule), 2px) solid var(--ink);
}
.head.solo h1 { font-size: clamp(3.25rem, min(86cqi / var(--wide), 28svh), 14rem); line-height: .88; letter-spacing: -.055em; }
.head.solo h1.long { font-size: clamp(2rem, min(72cqi / var(--wide), 14svh), 4.75rem); line-height: 1.02; }
.head.solo .lead { font-size: clamp(1.35rem, 2.8cqi, 2.35rem); line-height: 1.22; max-inline-size: 34ch; color: var(--ink); }
.head.solo .own { font-size: clamp(1.1rem, 1.8cqi, 1.4rem); max-inline-size: 42ch; color: var(--soft); }
.solo-photo { inline-size: 100%; margin-block-start: 1rem; }
.solo-photo img { inline-size: min(100%, 42rem); }

/* Quiet horizontal project index that stays out of the work's way */
.cases { margin-block-start: .5rem; }
.index-bar { border-block-start: var(--rule) solid var(--line); padding-block: .35rem; margin-block-end: clamp(1rem, 2.5cqi, 1.75rem); }
.picks { display: flex; flex-wrap: wrap; align-items: baseline; gap: .15rem clamp(1.25rem, 2.8cqi, 2.5rem); }
.pick {
  display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: .15rem .5rem;
  max-inline-size: 100%; min-block-size: 2.75rem; padding-block: .55rem;
  text-decoration: none; color: var(--soft); border-block-end: 3px solid transparent;
  font: var(--small-weight) clamp(.95rem, 1.35cqi, 1.05rem)/1.25 var(--small);
  transition: color 140ms ease, border-color 140ms ease;
}
.pick .name { font-weight: 500; overflow-wrap: anywhere; }
.pick .yr { font-variant-numeric: tabular-nums; color: var(--soft); }
.pick[aria-current="true"] { color: var(--ink); border-block-end-color: var(--accent); }
.pick[aria-current="true"] .name { font-weight: 700; }
@media (hover: hover) { .pick:hover { color: var(--ink); } }

/* The full-page project plate and editorial spread */
.stage { position: relative; }
.board[data-staged] .study:not(.is-on) { display: none; }
.board[data-staged] .study.is-on { animation: work-in 200ms ease both; }
@keyframes work-in { from { opacity: 0; translate: 0 .35rem; } to { opacity: 1; translate: 0 0; } }

.study { display: grid; gap: clamp(1.75rem, 3.8cqi, 3.25rem); }
.board:not([data-staged]) .study + .study { margin-block-start: clamp(3rem, 7cqi, 6rem); padding-block-start: clamp(2rem, 5cqi, 4rem); border-block-start: var(--rule) solid var(--line); }
.plate img { inline-size: 100%; aspect-ratio: 16 / 9; max-block-size: 65svh; object-fit: cover; border-radius: var(--corner); }

.study-body { display: grid; gap: clamp(1.5rem, 3.2cqi, 2.75rem); }
.study-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .5rem 2rem; }
.study-head h3 { font: var(--display-weight) clamp(2rem, 4.8cqi, 4.25rem)/1.02 var(--display); letter-spacing: var(--display-track); }
.study.no-photo { padding-block-start: clamp(1.5rem, 4.5cqi, 3.25rem); }
.study.no-photo .study-head h3 { font-size: clamp(2.25rem, 6cqi, 5.25rem); }
.study-head .yr { font: var(--small-weight) clamp(1rem, 1.5cqi, 1.15rem)/1.2 var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

.notes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: 1.75rem clamp(2rem, 4.5cqi, 4.25rem); margin: 0; align-items: start; }
.notes > div { min-inline-size: 0; display: grid; gap: .5rem; }
.notes dt { font: var(--small-weight) clamp(.95rem, 1.25cqi, 1.05rem)/1.3 var(--small); color: var(--soft); }
.notes dd { margin: 0; font-size: clamp(1.1rem, 1.5cqi, 1.25rem); line-height: 1.48; }
.notes .outcome dt { color: var(--accent); font-weight: 600; }
.notes .outcome dd { font: var(--display-weight) clamp(1.25rem, 2.3cqi, 1.85rem)/1.18 var(--display); letter-spacing: -.02em; color: var(--ink); }
.summary { max-inline-size: 46rem; font-size: clamp(1.15rem, 1.7cqi, 1.35rem); line-height: 1.45; }
.visit a { display: inline-flex; align-items: center; min-block-size: 2.75rem; font: var(--small-weight) clamp(1rem, 1.35cqi, 1.1rem)/1.3 var(--small); color: var(--accent); font-weight: 600; }

/* Studio colophon footer: large unbordered photo beside after-hours statement */
.foot {
  margin-block-start: clamp(3.5rem, 9cqi, 7.5rem);
  padding-block-start: clamp(2.5rem, 6cqi, 5rem);
  border-block-start: max(var(--rule), 2px) solid var(--ink);
  display: grid; gap: clamp(2.5rem, 6cqi, 4.5rem);
}
.about { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 1.75rem clamp(2rem, 5cqi, 5rem); align-items: end; }
.about .me { inline-size: 100%; border-radius: var(--corner); }
.about .own { font: var(--display-weight) clamp(1.6rem, 3.6cqi, 3rem)/1.08 var(--display); letter-spacing: -.025em; max-inline-size: 22ch; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 1.25rem 2.5rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); margin-block-end: .25rem; }
.deck dd { font-size: 1.1rem; }
.end { display: grid; gap: 1.5rem; }
.ask { font: var(--display-weight) clamp(1.75rem, 4.5cqi, 3.6rem)/1.05 var(--display); letter-spacing: var(--display-track); max-inline-size: 22ch; }
.meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .75rem 2rem; }
.find { display: flex; flex-wrap: wrap; gap: .25rem 1.75rem; font-size: 1.15rem; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }

@container (max-width: 46rem) {
  .head { grid-template-columns: minmax(0, 1fr); align-items: start; }
  .plate img { aspect-ratio: 4 / 3; }
}
@container (max-width: 22rem) {
  .head h1, .head h1.long, .head.solo h1 { font-size: 2rem; }
  .study-head h3, .study.no-photo .study-head h3 { font-size: 1.65rem; }
}
@media print {
  main { padding: 0; }
  .head.solo { min-block-size: 0; padding-block: 0 1.5rem; }
  .index-bar { display: none; }
  .board[data-staged] .study { animation: none; display: grid !important; break-inside: avoid; margin-block-start: 2rem; }
  .plate img { max-block-size: 16rem; object-fit: contain; }
  .about { grid-template-columns: 12rem 1fr; }
  .find a { display: block; }
}`,
};
