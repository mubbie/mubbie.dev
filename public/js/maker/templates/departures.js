import { html, raw } from '../html.js';
import { clock, copyMail, deck, hello, photo, shot } from '../parts.js';

const flap = (text, extra = '') => html`<span class="flap${extra ? ` ${extra}` : ''}"><span class="txt">${text}</span></span>`;

function services(me) {
  const rows = [];
  me.lately.forEach((line, i) => rows.push({
    code: `L${i + 1}`, title: line, status: me.words.now, live: true, detail: '', photo: '', alt: '', href: '',
  }));
  const works = me.made.length ? me.made : me.work;
  works.forEach((r, i) => rows.push({
    code: `M${i + 1}`, title: r.name, status: r.year || me.words.made, live: false,
    detail: [r.about, r.did, r.after].filter(Boolean).join(' '), photo: r.photo, alt: r.alt, href: r.href,
  }));
  me.links.forEach((l, i) => rows.push({
    code: String(i + 1).padStart(2, '0'), title: l.name,
    status: l.kind === 'mail' ? 'MAIL' : l.kind === 'phone' ? 'CALL' : 'WEB',
    live: false, detail: '', photo: '', alt: '', href: l.href, isLink: true,
  }));
  return rows;
}

export default {
  id: 'departures', name: 'Departures', says: 'A calm station departures board where your life and links are the services.',
  asks: ['lately', 'made', 'hellos', 'photo', 'deck'],
  style: { palette: 'carbon', type: 'signal', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['departures'],
  page: (me) => {
    const rows = services(me);
    const long = me.name.length > 22;
    const soloNotice = rows.length === 0 && (me.days || me.own);
    return html`
<main>
<header class="station">
<div class="rail">
<span class="badge">${me.words.departures}</span>
${clock(me)}
</div>
<div class="ident">
<div class="who">
${hello(me)}
<h1${long && raw(' class="long"')}>${me.name}</h1>
${!soloNotice && me.days && html`<p class="days">${me.days}</p>`}
${!soloNotice && me.own && html`<p class="own">${me.own}</p>`}
</div>
${photo(me, 'me')}
</div>
</header>
${soloNotice && html`<section class="board" aria-label="${me.words.departures}">
<div class="board-head">
<span class="col-name">${me.words.service}</span>
<span class="col-stat" aria-hidden="true">${me.words.status}</span>
</div>
<ul class="rows">
${me.days && html`<li>
<div class="row">
<span class="code" aria-hidden="true">01</span>
<span class="dest">${flap(me.days)}</span>
<span class="stat">${flap(me.words.now, 'is-live')}</span>
<span class="mark" aria-hidden="true"></span>
</div>
</li>`}
${me.own && html`<li>
<div class="row">
<span class="code" aria-hidden="true">02</span>
<span class="dest">${flap(me.own)}</span>
<span class="stat"></span>
<span class="mark" aria-hidden="true"></span>
</div>
</li>`}
</ul>
</section>`}
${rows.length > 0 && html`<section class="board" aria-labelledby="board-title">
<div class="board-head">
<h2 id="board-title">${me.words.service}</h2>
<span class="col-stat" aria-hidden="true">${me.words.status}</span>
</div>
<ul class="rows">
${rows.map((r) => {
  const hasDrawer = !r.isLink && (r.detail || r.photo || r.href);
  if (hasDrawer) {
    return html`<li>
<details class="entry">
<summary class="row">
<span class="code" aria-hidden="true">${r.code}</span>
<span class="dest">${flap(r.title)}</span>
<span class="stat">${flap(r.status, r.live ? 'is-live' : '')}</span>
<span class="mark" aria-hidden="true"></span>
</summary>
<div class="drawer">
${r.detail && html`<p class="note">${flap(r.detail, 'on-open')}</p>`}
${r.photo && html`<figure class="snap">${shot(r)}</figure>`}
${r.href && html`<p class="go"><a href="${r.href}">${r.href.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></p>`}
</div>
</details>
</li>
`;
  }
  if (r.isLink) {
    return html`<li>
<a class="row row-link" href="${r.href}"${r.href.startsWith('http') && raw(' rel="me"')}>
<span class="code" aria-hidden="true">${r.code}</span>
<span class="dest">${flap(r.title)}</span>
<span class="stat">${flap(r.status)}</span>
<span class="mark arrow" aria-hidden="true">↗</span>
</a>
</li>
`;
  }
  return html`<li>
<div class="row">
<span class="code" aria-hidden="true">${r.code}</span>
<span class="dest">${flap(r.title)}</span>
<span class="stat">${flap(r.status, r.live ? 'is-live' : '')}</span>
<span class="mark" aria-hidden="true"></span>
</div>
</li>
`;
})}
</ul>
</section>`}
${(me.deck.length > 0 || me.ask || me.mail) && html`<footer class="concourse">
${deck(me)}
${(me.ask || me.mail) && html`<div class="closing">
${me.ask && html`<p class="ask">${me.ask}</p>`}
${copyMail(me)}
</div>`}
</footer>`}
</main>`;
  },
  css: `
main { inline-size: min(100% - 2 * var(--gutter), 68rem); margin-inline: auto; padding-block: clamp(1.75rem, 5vw, 4rem) clamp(3rem, 7vw, 5rem); }

.station { border-block-start: calc(var(--rule) * 2) solid var(--ink); padding-block-start: 1rem; }
.rail { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1.5rem; padding-block-end: 1rem; border-block-end: var(--rule) solid var(--line); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.badge { display: inline-flex; align-items: center; gap: 0.5rem; text-transform: uppercase; color: var(--accent); }
.badge::before { content: ""; inline-size: 0.5rem; block-size: 0.5rem; border-radius: 50%; background: var(--accent); }
.clock { color: var(--soft); font-variant-numeric: tabular-nums; }

.ident { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1.5rem 2.5rem; padding-block: 1.5rem var(--gap); }
.who { flex: 1 1 18rem; min-inline-size: 0; }
.who .hello { display: inline-flex; align-items: center; max-inline-size: 100%; overflow-wrap: anywhere; margin-block-end: 0.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1 { font-size: min(var(--display-size), 5rem); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 2.75rem); line-height: 1.08; }
.days { margin-block-start: 0.875rem; max-inline-size: 40rem; }
.own { margin-block-start: 0.45rem; max-inline-size: 40rem; color: var(--soft); }
.me { flex: none; inline-size: clamp(4.75rem, 14vw, 7rem); aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

.board { border: var(--rule) solid var(--line); border-radius: var(--corner); background: color-mix(in srgb, var(--ink) 3%, var(--paper)); overflow: hidden; }
.board-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-block: 0.75rem; padding-inline: 1rem; background: color-mix(in srgb, var(--ink) 6%, var(--paper)); border-block-end: var(--rule) solid var(--ink); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); text-transform: uppercase; color: var(--ink); }
.board-head h2 { color: var(--ink); }
.col-stat { color: var(--soft); }

.rows > li { border-block-end: var(--rule) solid var(--line); }
.rows > li:last-child { border-block-end: 0; }

.row { display: grid; grid-template-columns: 2.75rem minmax(0, 1fr) auto 1.25rem; align-items: center; gap: 0.5rem 0.875rem; min-block-size: 3.375rem; padding-block: 0.625rem; padding-inline: 0.875rem; text-decoration: none; }
.row-link { transition: background-color 140ms ease; }
@media (hover: hover) { .row-link:hover, summary.row:hover { background: color-mix(in srgb, var(--ink) 5%, transparent); color: var(--ink); } }

summary.row { list-style: none; cursor: pointer; }
summary.row::-webkit-details-marker { display: none; }

/* Split-flap plate: crisp horizontal seam through the center of each mechanical tile */
.code { display: inline-grid; place-items: center; min-block-size: 1.85rem; padding-inline: 0.35rem; border: var(--rule) solid var(--line); border-radius: var(--corner); background: linear-gradient(180deg, color-mix(in srgb, var(--ink) 7%, var(--paper)) 0 48%, var(--line) 48% 52%, color-mix(in srgb, var(--ink) 3%, var(--paper)) 52% 100%); font: var(--small-weight) var(--small-size)/1 var(--small); font-variant-numeric: tabular-nums; color: var(--ink); }

.dest { min-inline-size: 0; }
.stat { justify-self: end; }
.stat .flap { display: inline-block; padding-block: 0.25rem; padding-inline: 0.6rem; border: var(--rule) solid var(--line); border-radius: var(--corner); background: linear-gradient(180deg, color-mix(in srgb, var(--ink) 6%, var(--paper)) 0 48%, var(--line) 48% 52%, color-mix(in srgb, var(--ink) 3%, var(--paper)) 52% 100%); font: var(--small-weight) var(--small-size)/1.15 var(--small); font-variant-numeric: tabular-nums; letter-spacing: var(--small-track); text-transform: uppercase; color: var(--ink); }
.stat .flap.is-live { background: linear-gradient(180deg, var(--accent) 0 48%, color-mix(in srgb, var(--paper) 28%, var(--accent)) 48% 52%, var(--accent) 52% 100%); border-color: var(--accent); color: var(--paper); }

.flap { position: relative; display: inline-block; max-inline-size: 100%; overflow-wrap: anywhere; }
.flap .txt { display: inline; }
/* While flapping, real text remains in flow for screen readers and stable geometry; visual layer sits above it */
.flap.is-flapping .txt { color: transparent; }
.flap-vis { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.flap.is-shutter { animation: flap-tick 110ms ease-in-out 2; }
@keyframes flap-tick { 50% { transform: scaleY(0.18); } }

.mark { justify-self: end; font: var(--small-weight) var(--small-size)/1 var(--small); color: var(--soft); }
summary.row .mark::before { content: "+"; }
details[open] > summary.row .mark::before { content: "−"; color: var(--accent); }
.row-link .arrow { color: var(--accent); display: inline-block; }
[dir="rtl"] .row-link .arrow { transform: scaleX(-1); }

.drawer { padding-block: 0.75rem 1.25rem; padding-inline: 4.5rem 1.25rem; display: grid; gap: 0.875rem; border-block-start: var(--rule) dashed var(--line); background: color-mix(in srgb, var(--ink) 2%, var(--paper)); }
.drawer .note { max-inline-size: 46rem; }
.drawer .snap img { max-inline-size: 24rem; inline-size: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }
.drawer .go a { display: inline-flex; align-items: center; min-block-size: 2.75rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); overflow-wrap: anywhere; }

@media (max-width: 34rem) {
  .col-stat { display: none; }
  .row { grid-template-columns: 2.5rem minmax(0, 1fr) 1.25rem; row-gap: 0.375rem; }
  .stat { grid-column: 2; justify-self: start; }
  .mark { grid-column: 3; grid-row: 1; }
  .drawer { padding-inline: 1rem; }
}

.concourse { margin-block-start: var(--gap); display: grid; gap: 1.75rem; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem 2rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); margin-block-end: 0.25rem; }
.closing { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 1rem 2rem; padding-block-start: 1.25rem; border-block-start: var(--rule) solid var(--line); }
.ask { max-inline-size: 38rem; font-size: 1.2em; }
button.copy { flex: none; min-block-size: 2.75rem; padding-inline: 0.875rem; border: var(--rule) solid var(--line); border-radius: var(--corner); font: var(--small-weight) var(--small-size)/1 var(--small); letter-spacing: var(--small-track); }
@media (hover: hover) { button.copy:hover { border-color: var(--accent); color: var(--accent); } }

@media print {
  .board, .board-head, .drawer { background: none; }
  .flap.is-flapping .txt { color: inherit !important; }
  .flap-vis { display: none !important; }
  .drawer { display: grid !important; }
  button.copy { display: none !important; }
  .row-link[href^="http"]::after { content: attr(href); grid-column: 2 / -1; font: var(--small-weight) var(--small-size)/1.3 var(--small); color: var(--soft); overflow-wrap: anywhere; }
}`,
};
