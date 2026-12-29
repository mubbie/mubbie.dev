import { html } from '../html.js';
import { clock, find, hello, list, section } from '../parts.js';

// The month and the day this was last true, in their language. Noon keeps the date the same everywhere
const when = (me) => (me.updated ? new Date(`${me.updated}T12:00:00Z`) : null);
const say = (me, parts) => when(me).toLocaleDateString(me.lang, { ...parts, timeZone: 'UTC' });
// "Updated 20 December 2026", in whatever words and order they chose
const updated = (me) => {
  const [before, after = ''] = me.words.updated.split('{date}');
  return html`<p>${before}<time datetime="${me.updated}">${say(me, { day: 'numeric', month: 'long', year: 'numeric' })}</time>${after}</p>`;
};
const cls = (name) => name && html` class="${name}"`;
// A very long word in a name would be chopped in half at full size, so it gets a smaller one
const step = (name) => { const longest = Math.max(...name.split(/\s+/).map((word) => [...word].length)); return longest > 20 ? 'longest' : longest > 11 ? 'long' : ''; };

export default {
  id: 'now', name: 'Now', says: 'What you’re up to this month, and what you’re saying no to.',
  asks: ['lately', 'no', 'updated', 'city', 'hellos'],
  style: { palette: 'pollen', type: 'signal', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['now'],
  // Things made, photos and the deck are left out. This page is only about this month
  page: (me) => html`
<main${cls(when(me) && 'dated')}>
<header>
<h1${cls(step(me.name))}>${hello(me)} ${me.name}</h1>
${when(me) && html`<p class="month"><time datetime="${me.updated.slice(0, 7)}">${say(me, { month: 'long' })} <small>${say(me, { year: 'numeric' })}</small></time></p>`}
${(when(me) || me.city) && html`<div class="facts">
${when(me) && updated(me)}
${clock(me)}
</div>`}
</header>
${(me.days || me.own) && html`<div class="intro">
${me.days && html`<p>${me.days}</p>`}
${me.own && html`<p>${me.own}</p>`}
</div>`}
${(me.lately.length > 0 || me.no.length > 0) && html`<div class="lists">
${section(me.words.lately, list(me.lately))}
${section(me.words.no, me.no.length > 0 && html`<ul>
${me.no.map((n) => html`<li><span>${n}</span></li>\n`)}</ul>`, 'no')}
</div>`}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`,
  css: `
main { inline-size: min(100% - 2 * var(--gutter), 62rem); margin-inline: auto; padding-block: clamp(2rem, 7vw, 5rem); container-type: inline-size; }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }
h1 .hello { margin-inline-end: 0.2em; }

/* With a date, the month is the headline and the name steps back to sit above it */
.dated h1 { font-size: clamp(1.5rem, 1.1rem + 1.6vw, 2.25rem); line-height: 1.15; }
.dated h1.longest { font-size: 1.25rem; }
/* The month is as large as the page lets it be. 16cqi is about a sixth of the page's width for each letter's height */
.month { margin-block: 0.05em 0; margin-inline-start: -0.04em; color: var(--accent); font: var(--display-weight) min(16cqi, calc(var(--display-size) * 2.4))/0.95 var(--display); letter-spacing: var(--display-track); overflow-wrap: anywhere; }
.month small { font: var(--small-weight) var(--small-size)/1 var(--small); letter-spacing: var(--small-track); color: var(--soft); white-space: nowrap; }
header { padding-block-end: 1.25rem; border-block-end: max(var(--rule), 2px) solid var(--ink); }
header:has(.facts) { padding: 0; border: 0; }
.facts { display: flex; flex-wrap: wrap; gap: 0.25rem 2rem; margin-block-start: 1.25rem; padding-block-start: 0.875rem; border-block-start: max(var(--rule), 2px) solid var(--ink); color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

.intro { max-inline-size: 36rem; margin-block-start: var(--gap); font-size: 1.3em; line-height: max(var(--text-lead), 1.3); }
.intro p + p { margin-block-start: 0.5rem; color: var(--soft); font-size: 0.8em; line-height: max(var(--text-lead), 1.4); }
.lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: var(--gap) 3rem; margin-block-start: var(--gap); }
h2 { margin-block-end: 0.5rem; padding-block-end: 0.5rem; border-block-end: var(--rule) solid var(--line); color: var(--accent); }
.lists li { padding-block: calc(var(--row) / 2); font-size: 1.1em; }

/* What they're saying no to is crossed out. The line is drawn as a background so the script can draw it across */
.no li { color: var(--soft); }
.no span { background: linear-gradient(var(--accent) 0 0) no-repeat 0 56% / 100% max(0.08em, 2px); }
.no li:not(.undrawn) span { transition: background-size 0.5s cubic-bezier(0.6, 0, 0.3, 1); }
[dir="rtl"] .no span { background-position-x: 100%; }
.no .undrawn span { background-size: 0 max(0.08em, 2px); }

footer { margin-block-start: var(--gap); }
.ask { max-inline-size: 36rem; font-size: 1.3em; line-height: max(var(--text-lead), 1.3); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-block-start: 0.5rem; }

@media print {
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
  .no span { background: none; text-decoration: line-through; }
}`,
};
