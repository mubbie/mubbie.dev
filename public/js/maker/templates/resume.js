import { html, raw } from '../html.js';

// On paper a link can't be pressed, so each one is also written out. Guard bare % signs in addresses.
const address = (href) => {
  let text = href;
  try { text = decodeURI(href); } catch { /* leave malformed escapes as typed */ }
  return text.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
};
const spelled = (name, href) => (/^https?:/.test(href) && address(href) !== name ? html`<span class="called">${name}</span><span class="spelled">${address(href)}</span>` : name);
const linked = (r, fallback) => {
  const title = r.name || r.alt || fallback;
  return r.href ? html`<a href="${r.href}">${title}</a> <span class="spelled">${address(r.href)}</span>` : title;
};

// How wide the longest word of the full name is, so the letterhead commands the top cleanly
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : /\p{Lu}/u.test(c) ? 0.72 : 0.6);
const wide = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n, c) => n + em(c), 0))).toFixed(2);

// Count roughly how many lines the sheet needs, so most people print on exactly one page
const lines = (me) => {
  const wraps = (text, w = 80) => Math.ceil([...text].length / w);
  return 6 + wraps(me.days) + wraps(me.own) + wraps(me.ask)
    + [me.jobs, me.school, me.made, me.deck].filter((all) => all.length).length * 2.5
    + me.jobs.reduce((n, j) => n + 1.7 + wraps(j.better), 0)
    + me.school.length * 1.2
    + me.made.reduce((n, t) => n + 1.4 + wraps(t.about), 0)
    + me.deck.reduce((n, d) => n + 0.5 + wraps(d.answer), 0);
};
const fit = (me) => (lines(me) < 38 ? 'roomy' : lines(me) > 43 ? 'tight' : '');
const part = (title, inside) => html`<section>
<h2>${title}</h2>
${inside}
</section>`;

export default {
  id: 'resume', name: 'Résumé', says: 'Your jobs read quickly on a screen and print on a sheet.',
  asks: ['jobs', 'school', 'made', 'deck', 'line'],
  style: { palette: 'carbon', type: 'dispatch', shape: 'cut', space: 'tight', paper: 'plain' },
  live: ['resume'],
  // No photo, hello, or clock: nothing fights the name, and on paper a clock would be wrong
  page: (me) => {
    const solo = !me.jobs.length && !me.school.length && !me.made.length && !me.deck.length;
    const classes = [fit(me), solo && 'solo'].filter(Boolean).join(' ');
    return html`
<main${classes && raw(` class="${classes}"`)}>
<header>
<h1${me.full.length > 22 && raw(' class="long"')} style="--wide: ${wide(me.full)}">${me.full}</h1>
${me.line && html`<p class="line">${me.line}</p>`}
<div class="bar">
${(me.city || me.links.length > 0) && html`<ul class="reach">
${me.city && html`<li>${me.city}</li>`}
${me.links.map((l) => html`<li><a href="${l.href}"${l.kind === 'web' && raw(' rel="me"')}>${spelled(l.name, l.href)}</a></li>\n`)}</ul>`}
<button class="print" type="button" data-print hidden>${me.words.print}</button>
</div>
</header>
${me.days && html`<p class="days">${me.days}</p>`}
${me.jobs.length > 0 && part(me.words.jobs, html`<ol class="entries">
${me.jobs.map((j) => html`<li>
<div class="row-top">
<div class="title"><h3>${j.name}</h3>${j.where && html`<span class="where">${j.where}</span>`}</div>
${j.years && html`<p class="when">${j.years}</p>`}
</div>
${j.better && html`<p class="detail">${j.better}</p>`}
</li>
`)}</ol>`)}
${me.school.length > 0 && part(me.words.school, html`<ul class="plain">
${me.school.map((s) => html`<li>${s}</li>\n`)}</ul>`)}
${me.made.length > 0 && part(me.words.made, html`<ul class="entries">
${me.made.map((t) => html`<li>
<div class="row-top">
<div class="title"><h3>${linked(t, me.words.made)}</h3></div>
${t.year && html`<p class="when">${t.year}</p>`}
</div>
${t.about && html`<p class="detail">${t.about}</p>`}
</li>
`)}</ul>`)}
${(me.deck.length > 0 || me.own || me.ask) && html`<footer>
${me.deck.length > 0 && html`<dl class="notes">
${me.deck.map((d) => html`<div>
<dt>${d.label}</dt>
<dd>${d.answer}</dd>
</div>
`)}</dl>`}
${me.own && html`<p class="own">${me.own}</p>`}
${me.ask && html`<p class="ask">${me.ask}</p>`}
</footer>`}
</main>`;
  },
  css: `
/* Bringhurst two-axis sheet: uncontested letterhead, section titles in the left margin, grouped by space */
main {
  --side: 12.5rem;
  container-type: inline-size;
  max-inline-size: 58rem; min-block-size: min(92svh, 66rem);
  margin: clamp(0rem, 4vw, 3rem) auto;
  padding: clamp(1.75rem, 6vw, 4.5rem) clamp(1.25rem, 6vw, 4.5rem);
  line-height: max(var(--text-lead), 1.44);
  transition: scale 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.25s, box-shadow 0.25s, color 0.25s;
}

header {
  display: grid; gap: .6rem;
  padding-block-end: 1.25rem;
  border-block-end: max(var(--rule), 2px) solid var(--ink);
}
h1 { font-size: clamp(2.5rem, min(72cqi / var(--wide), 5.5rem), 5.75rem); line-height: .96; letter-spacing: -.035em; }
h1.long { font-size: clamp(1.75rem, min(68cqi / var(--wide), 3.4rem), 3.5rem); line-height: 1.04; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.22; letter-spacing: 0; }
.line { font-size: clamp(1.15rem, 2cqi, 1.45rem); color: var(--soft); line-height: 1.3; }

.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; margin-block-start: .35rem; }
.reach, .print, h2, .when, dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.reach { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; }
.reach li, .reach a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
.spelled { display: none; }
.print {
  margin-inline-start: auto; min-block-size: 2.75rem; padding-inline: .25rem;
  color: var(--accent); font-weight: 600; text-decoration: underline; text-underline-offset: .25em;
}

.days {
  margin-block: clamp(2rem, 5cqi, 3.25rem) 0;
  margin-inline-start: calc(var(--side) + clamp(1.5rem, 4cqi, 3rem));
  max-inline-size: 38ch; font-size: clamp(1.2rem, 2.2cqi, 1.55rem); line-height: 1.36;
}
main.solo .days { margin-inline-start: 0; font-size: clamp(1.35rem, 2.8cqi, 2rem); max-inline-size: 34ch; line-height: 1.3; }

/* Group major sections by generous vertical rhythm instead of gray hairlines between every block */
section {
  display: grid; grid-template-columns: var(--side) minmax(0, 1fr);
  gap: .75rem clamp(1.5rem, 4cqi, 3rem); align-items: start;
  margin-block-start: clamp(2.5rem, 6cqi, 4rem);
}
h2 { color: var(--accent); font-weight: 600; padding-block-start: .22em; }
.entries { display: grid; gap: clamp(1.35rem, 3.2cqi, 2.15rem); }
.plain { display: grid; gap: .55rem; }
.entries li, .plain li { break-inside: avoid; }
.row-top { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .15rem 1.25rem; }
.title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 .65rem; }
h3 { font-weight: 600; font-size: 1.08em; }
h3 a { font-weight: inherit; text-decoration-thickness: 1px; }
.where { color: var(--soft); font-size: .96em; }
.when { color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
.detail { margin-block-start: .3rem; max-inline-size: 56ch; }

footer {
  margin-block-start: clamp(2.75rem, 6.5cqi, 4.25rem);
  padding-block-start: clamp(1.5rem, 3.5cqi, 2.25rem);
  border-block-start: var(--rule) solid var(--line);
  display: grid; gap: 1.25rem;
}
.notes { margin: 0; display: grid; gap: .85rem; }
.notes > div { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); gap: .25rem clamp(1.5rem, 4cqi, 3rem); align-items: baseline; }
.notes dt { color: var(--soft); }
.notes dd { margin: 0; }
.own, .ask { margin-inline-start: calc(var(--side) + clamp(1.5rem, 4cqi, 3rem)); max-inline-size: 46ch; }
main.solo .own, main.solo .ask { margin-inline-start: 0; }
.own { color: var(--soft); }
.ask { font-weight: 600; font-size: 1.12em; }

@container (max-width: 42rem) {
  main { --side: 0rem; }
  .days, .own, .ask { margin-inline-start: 0; }
  section, .notes > div { grid-template-columns: minmax(0, 1fr); }
  .row-top { flex-direction: column; gap: .1rem; }
  .when { white-space: normal; }
  .print { margin-inline-start: 0; }
}
@container (max-width: 20rem) {
  h1, h1.long { font-size: 1.75rem; }
}

/* Flat crisp sheet lift before printing: white paper, zero blurry shadow */
main.sheet {
  color-scheme: light; scale: 0.95; background-color: var(--paper); color: var(--ink);
  box-shadow: 0 0 0 1px var(--line), 12px 12px 0 color-mix(in srgb, var(--ink) 18%, var(--paper));
}
main.sheet .print { visibility: hidden; }

@page { margin: 14mm 16mm; }
@media print {
  main { --side: 32mm; max-inline-size: none; min-block-size: 0; margin: 0; padding: 0; font-size: 10pt; line-height: 1.36; box-shadow: none; scale: 1; }
  main.roomy { font-size: 11pt; }
  main.tight { font-size: 9pt; }
  header { gap: .3em; padding-block-end: .6em; }
  h1, h1.long { font-size: 2.5em; }
  .line { font-size: 1.1em; }
  .bar { margin-block-start: .2em; }
  .reach, h2, .when, dt { font-size: .84em; }
  .reach { gap: 0 1.4em; }
  .reach li, .reach a { min-block-size: 0; }
  .print, .called { display: none; }
  .spelled { display: inline; }
  h3 .spelled { margin-inline-start: .45em; color: var(--soft); font-weight: 400; font-size: .86em; }
  a { text-decoration: none; }
  .days { margin-block: 1em 0; margin-inline-start: calc(var(--side) + 8mm); font-size: 1.12em; }
  main.solo .days { margin-inline-start: 0; }
  section { gap: .4em 8mm; margin-block-start: 1.25em; }
  h2 { break-after: avoid; }
  .entries { gap: .8em; }
  .row-top { flex-direction: row; }
  footer { margin-block-start: 1.2em; padding-block-start: .7em; gap: .65em; }
  .notes > div { gap: .2em 8mm; }
  .own, .ask { margin-inline-start: calc(var(--side) + 8mm); }
}`,
};
