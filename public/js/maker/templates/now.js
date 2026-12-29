import { html } from '../html.js';
import { clock, find, hello, list, section } from '../parts.js';

// The day this was last true. Noon keeps the date the same everywhere, and a date that can't be is left out
const when = (me) => { const day = new Date(`${me.updated}T12:00:00Z`); return me.updated && !isNaN(day) ? day : null; };
const say = (me, parts) => when(me).toLocaleDateString(me.lang, { ...parts, timeZone: 'UTC' });
// "Updated 20 December 2026", in whatever words and order they chose
const updated = (me) => {
  const [before, after = ''] = me.words.updated.split('{date}');
  return html`<p>${before}<time datetime="${me.updated}">${say(me, { day: 'numeric', month: 'long', year: 'numeric' })}</time>${after}</p>`;
};
// How wide a word is, in ems, so the month or the name can be set as wide as the page
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? .98 : /[ijltfrI1.,'’-]/.test(c) ? .4 : /\p{Lu}/u.test(c) ? .72 : .6);
const wide = (name) => Math.max(...name.split(/\s+/).map((word) => [...word].reduce((sum, c) => sum + em(c), 0))).toFixed(2);
// One mark for each day of that month. The days gone by hang long, the day itself longest and in color, the rest wait
const days = (me) => {
  const day = when(me).getUTCDate(), last = new Date(Date.UTC(when(me).getUTCFullYear(), when(me).getUTCMonth() + 1, 0)).getUTCDate();
  return html`<svg class="days" viewBox="0 0 ${last * 10 - 7} 20" preserveAspectRatio="none" aria-hidden="true">
${Array.from({ length: last }, (_, i) => html`<rect${i + 1 === day && html` class="today"`} x="${i * 10}" width="3" height="${i + 1 === day ? 20 : i + 1 < day ? 14 : 5}"/>\n`)}</svg>`;
};

export default {
  id: 'now', name: 'Now', says: 'A dated page says what you’re up to and what you’re saying no to.',
  asks: ['lately', 'no', 'updated', 'hellos'],
  style: { palette: 'pollen', type: 'survey', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['now'],
  // Things made, photos and the deck are left out. This page is only about this month
  page: (me) => html`
<main>
<header>
<div class="top">
<h1 style="--wide: ${wide(me.name)}">${hello(me)} ${me.name}</h1>
${clock(me)}
</div>
${when(me) && html`<p class="month" style="--wide: ${wide(say(me, { month: 'long' }))}">
${days(me)}
<time datetime="${me.updated.slice(0, 7)}">${say(me, { month: 'long' })}</time>
</p>
${updated(me)}`}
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
main { inline-size: min(100% - 2 * var(--gutter), 96rem); margin-inline: auto; padding-block: clamp(1rem, 2.5vw, 2rem) clamp(3rem, 8vw, 6rem); container-type: inline-size; }
/* --big is the size at which one word fills the page from side to side, held back so it never fills the window top to bottom */
.month, h1 { --big: clamp(2.5rem, min(var(--fit, 97cqi) / (var(--wide) * var(--display-set, 1)), 62vh), 40rem); font-family: var(--display); font-weight: var(--display-weight); letter-spacing: var(--display-track); overflow-wrap: anywhere; }
/* Joined-up scripts run wider and taller than the guess, so they're given more room */
:is(.month, h1):is(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { --fit: 62cqi; letter-spacing: 0; line-height: 1.25; }

/* The top line: who this is, and what time it is where they are */
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 2rem; }
h1 { flex: 100%; margin-inline-start: max(-.04em, -.5rem); font-size: var(--big); line-height: .86; }
/* Without a date the name is the picture, with the greeting as a small line over it and the clock under it */
.hello { display: block; margin-block-end: 1.2rem; font: var(--small-weight) clamp(1.15rem, 1rem + .6vw, 1.5rem)/1.3 var(--small); letter-spacing: var(--small-track); }
.top .clock { margin-block-start: clamp(.75rem, 2cqi, 1.5rem); }
.clock, header > p:last-child { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

/* With a date, the month is the picture and the name steps back to the top line */
header:has(.month) h1 { flex: 1; margin: 0; font: var(--small-weight) clamp(1.15rem, 1rem + .6vw, 1.5rem)/1.3 var(--small); letter-spacing: var(--small-track); }
header:has(.month) .hello { display: inline; margin-inline-end: .2em; color: var(--soft); font: inherit; }
header:has(.month) .clock { margin: 0; }
.month { display: table; margin-block-start: clamp(.75rem, 2cqi, 1.75rem); padding-block-end: .13em; color: var(--accent); font-size: var(--big); line-height: .8; }
.month time { display: block; margin-inline-start: max(-.05em, -.5rem); }
/* The days hang over the month like the marks on a ruler, exactly as wide as the word under them */
.days { display: block; inline-size: 0; min-inline-size: 100%; block-size: .2em; margin-block-end: .1em; fill: var(--ink); }
.days .today { fill: var(--accent); }
[dir="rtl"] .days { scale: -1 1; }

/* What they do, at a size that holds its own under the month */
.intro { max-inline-size: 24em; margin-block-start: clamp(2.5rem, 7cqi, 6rem); font-size: clamp(1.5rem, 1rem + 2.3cqi, 2.9rem); line-height: 1.16; letter-spacing: -.012em; text-wrap: balance; }
.intro p + p { max-inline-size: 30em; margin-block-start: 1em; font-size: max(.5em, var(--text-size)); line-height: var(--text-lead); letter-spacing: 0; }

/* Two lists side by side: yes on one side, no on the other */
.lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: var(--gap) clamp(2rem, 6cqi, 6rem); margin-block-start: clamp(3rem, 8cqi, 7rem); }
h2 { margin-block-end: .9rem; color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.lists li { font: var(--display-weight) clamp(1.6rem, 1.05rem + 2cqi, 2.75rem)/1.08 var(--display); letter-spacing: calc(var(--display-track) * .7); text-wrap: balance; }
.lists li + li { margin-block-start: .42em; }
/* What they're saying no to is crossed out. The line is drawn as a background so the script can draw it across */
.no li { color: var(--soft); }
.no span { background: linear-gradient(var(--accent) 0 0) no-repeat 0 54% / 100% max(.09em, 3px); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.no li:not(.undrawn) span { transition: background-size .5s cubic-bezier(.6, 0, .3, 1); }
[dir="rtl"] .no span { background-position-x: 100%; }
.no .undrawn span { background-size: 0 max(.09em, 3px); }

footer { margin-block-start: clamp(3rem, 8cqi, 7rem); }
.ask { max-inline-size: 24em; font-size: clamp(1.5rem, 1rem + 2.3cqi, 2.9rem); line-height: 1.16; letter-spacing: -.012em; text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; margin-block-start: .75rem; }

@media print {
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
  .no span { background: none; text-decoration: line-through; }
}`,
};
