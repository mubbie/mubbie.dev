import { html, raw } from '../html.js';
import { clock, deck, find, photo, shot } from '../parts.js';

const pad = (n) => String(n + 1).padStart(2, '0');

export default {
  id: 'work', name: 'Work', says: 'A list of projects opens one at a time to show what you did.',
  asks: ['work', 'photo', 'deck'],
  style: { palette: 'studio', type: 'survey', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['work'],
  page: (me) => {
    const items = me.work;
    const title = me.words.work;
    const long = me.name.length > 22;
    const hasFoot = (items.length > 0 && me.own) || me.deck.length > 0 || me.ask || me.links.length > 0 || me.city;
    return html`
<main>
<header class="head${!items.length && !hasFoot ? ' solo' : ''}">
<h1${long && raw(' class="long"')}>${me.name}</h1>
${photo(me)}
${me.days && html`<p class="lead">${me.days}</p>`}
${!items.length && me.own && html`<p class="own">${me.own}</p>`}
</header>
${items.length > 0 && html`<section class="cases" aria-labelledby="work-head">
<div class="board" style="--rows: ${items.length + 1}">
<div class="rail-head">
<h2 id="work-head">${title}</h2>
<span class="count" aria-hidden="true">${pad(0)} / ${pad(items.length - 1)}</span>
</div>
${items.map((r, i) => html`<div class="proj">
<a class="pick" href="#study-${i}" data-pick="${i}"${i === 0 && raw(' aria-current="true"')}>
<span class="num">${pad(i)}</span>
<span class="name">${r.name || r.alt || title}</span>
${r.year && html`<span class="yr">${r.year}</span>`}
</a>
<article class="study${i === 0 ? ' is-on' : ''}" id="study-${i}" data-study="${i}">
<div class="study-head">
<h3>${r.name || r.alt || title}</h3>
${r.year && html`<span class="yr">${r.year}</span>`}
</div>
${r.photo && html`<figure class="plate">
${shot(r)}
</figure>`}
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
</article>
</div>
`)}
</div>
</section>`}
${hasFoot && html`<footer class="foot">
${items.length > 0 && me.own && html`<p class="own">${me.own}</p>`}
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
main { container-type: inline-size; inline-size: min(100% - 2 * var(--gutter), 72rem); margin-inline: auto; padding-block: clamp(2rem, 6vw, 4.5rem) clamp(3rem, 7vw, 5rem); }
.head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 1.5rem; padding-block-end: var(--gap); border-block-end: var(--rule) solid var(--ink); }
.head.solo { padding-block-start: clamp(2rem, 8vw, 5rem); border-block-start: calc(var(--rule) * 2) solid var(--ink); border-block-end: 0; }
h1 { font-size: min(var(--display-size), 5.25rem); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 3rem); line-height: 1.08; }
.lead, .head .own { grid-column: 1; }
.lead { margin-block-start: 1rem; max-inline-size: 40rem; font-size: 1.125em; }
.own { margin-block-start: 0.625rem; max-inline-size: 42rem; color: var(--soft); }
.me { grid-column: 2; grid-row: 1 / span 3; inline-size: clamp(4rem, 16vw, 8.5rem); aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

@media (max-width: 36rem) {
  .head { column-gap: 1rem; padding-block-end: 1.5rem; }
  .me { grid-row: 1; aspect-ratio: 1; inline-size: min(22vw, 5rem); }
  .lead, .head .own { grid-column: 1 / -1; }
  .lead { font-size: 1em; }
}
@container (max-width: 16rem) {
  .head { column-gap: .5rem; }
  h1, h1.long { font-size: 1.75rem; }
  .pick .yr { grid-column: 2 / -1; }
  .pick .name { grid-column: 2 / -1; }
}
.cases { margin-block-start: var(--gap); }
.rail-head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding-block-end: 0.75rem; }
.rail-head h2 { color: var(--accent); text-transform: uppercase; }
.count { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); font-variant-numeric: tabular-nums; color: var(--soft); }

.board { display: block; }
.proj { border-block-start: var(--rule) solid var(--line); }
.proj:last-child { border-block-end: var(--rule) solid var(--line); }

.pick { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) fit-content(28%); align-items: baseline; gap: 0.25rem 0.75rem; min-block-size: 2.75rem; padding-block: var(--row); padding-inline: 0.75rem 0.5rem; border-inline-start: 3px solid transparent; text-decoration: none; transition: border-color 160ms ease, background-color 160ms ease, color 160ms ease; }
.pick .num { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }
.pick .name { font-weight: 500; overflow-wrap: anywhere; }
.pick .yr { overflow-wrap: anywhere; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }
.pick[aria-current="true"] { border-inline-start-color: var(--accent); background: color-mix(in srgb, var(--ink) 5%, transparent); }
.pick[aria-current="true"] .num { color: var(--accent); }
@media (hover: hover) { .pick:hover { background: color-mix(in srgb, var(--ink) 4%, transparent); color: var(--ink); } }

.study { padding-block: 1rem 1.75rem; padding-inline-start: 1rem; border-inline-start: 3px solid color-mix(in srgb, var(--line) 70%, transparent); }
.board[data-staged] .study:not(.is-on) { display: none; }
.board[data-staged] .study.is-on { animation: work-in 180ms ease both; }
@keyframes work-in { from { opacity: 0; translate: 0 0.25rem; } to { opacity: 1; translate: 0 0; } }

.study-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.5rem 1.5rem; padding-block-end: 0.75rem; border-block-end: var(--rule) solid var(--line); }
.study-head h3 { font: var(--display-weight) clamp(1.25rem, 2.5vw, 2.25rem)/1.12 var(--display); letter-spacing: var(--display-track); }
.study-head .yr { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

/* On narrow screens the pick row above already shows the year, so keep the study heading crisp without repeating it */
@media (max-width: 55.99rem) {
  .board[data-staged] .study-head { display: none; }
  .board[data-staged] .study { padding: 0 0 1.5rem; border: 0; }
  .board[data-staged] .plate { margin-block-start: .75rem; }
}

.plate { margin-block-start: 1.25rem; }
.plate img { inline-size: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

.notes > div { min-inline-size: 0; }
.notes { display: grid; gap: 1.25rem; margin-block: 1.5rem 0; }
.notes dt { margin-block-end: 0.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); text-transform: uppercase; color: var(--soft); }
.notes dd { margin: 0; max-inline-size: 46rem; }
.notes .outcome { padding-block: 0.75rem; padding-inline-start: 1rem; border-inline-start: 3px solid var(--accent); background: color-mix(in srgb, var(--accent) 6%, transparent); }
.notes .outcome dt { color: var(--accent); }
.notes .outcome dd { font-weight: 500; }
.summary { margin-block-start: 1.25rem; max-inline-size: 46rem; }

@media (min-width: 56rem) {
  .board[data-staged] { display: grid; grid-template-rows: repeat(var(--rows), max-content) 1fr; grid-template-columns: minmax(15rem, 21rem) minmax(0, 1fr); column-gap: clamp(2.25rem, 4.5vw, 4.25rem); align-items: start; }
  .board[data-staged] .rail-head { grid-column: 1; grid-row: 1; }
  .board[data-staged] .proj { display: contents; }
  .board[data-staged] .pick { grid-column: 1; border-block-start: var(--rule) solid var(--line); }
  .board[data-staged] .proj:last-child .pick { border-block-end: var(--rule) solid var(--line); }
  .board[data-staged] .study { grid-column: 2; grid-row: 1 / -1; padding-block: 0; padding-inline-start: 0; border-inline-start: 0; }
}

.visit a { display: inline-flex; align-items: center; min-block-size: 2.75rem; margin-block-start: 1rem; font: var(--small-weight) var(--small-size)/1.4 var(--small); color: var(--accent); }
.foot { margin-block-start: var(--gap); padding-block-start: var(--gap); border-block-start: var(--rule) solid var(--line); display: grid; gap: 1.5rem; }
.foot .own { margin-block-start: 0; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem 2rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); margin-block-end: 0.25rem; }
.ask { max-inline-size: 40rem; font-size: 1.25em; }
.find { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }

@media print {
  .board[data-staged] { display: block; }
  .board[data-staged] .rail-head { display: none; }
  .board[data-staged] .proj { display: block; break-inside: avoid; border: 0; }
  .board[data-staged] .pick { display: none !important; }
  .board[data-staged] .study { animation: none; display: block !important; padding-block: 1.25rem; padding-inline-start: 0; border: 0; }
  .board[data-staged] .study-head, .board[data-staged] .study-head .yr { display: block !important; }
  .plate img { max-block-size: 16rem; object-fit: contain; border: 0; }
  .find a { display: block; }
}`,
};
