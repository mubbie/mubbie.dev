import { html, raw } from '../html.js';
import { clock, copyMail, deck, find, hello, lightSwitch, list, named, photo, shot } from '../parts.js';

const handle = (text, fallback) => {
  const clean = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return [...clean].slice(0, 20).join('') || fallback;
};

export default {
  id: 'terminal', name: 'Terminal', says: 'A quiet terminal where visitors can type, or click straight to every answer.',
  asks: ['made', 'lately', 'deck', 'secret', 'says', 'hellos'],
  style: { palette: 'lichen', type: 'ledger', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['terminal'],
  page: (me) => {
    const long = me.name.length > 22;
    const host = me.city ? handle(me.city, 'site') : 'site';
    const user = handle(me.name, 'me');
    const works = me.made.length ? me.made : me.work;
    const workCmd = me.made.length ? 'made' : 'work';
    const workLabel = me.made.length ? me.words.made : me.words.work;
    const navItems = [
      works.length > 0 && [workCmd, `#sec-${workCmd}`],
      me.lately.length > 0 && ['lately', '#sec-lately'],
      me.deck.length > 0 && ['notes', '#sec-deck'],
      me.links.length > 0 && ['links', '#sec-links'],
    ].filter(Boolean);

    return html`
<main class="shell" data-secret="${me.secret}" data-says="${me.says}">
<header class="topbar">
<span class="session">${user}@${host}:~</span>
<div class="meta">
${clock(me)}
${lightSwitch(me)}
</div>
</header>

<section class="block about" id="sec-about" aria-labelledby="term-name">
<p class="cmd" aria-hidden="true"><span class="ps">$</span> whoami</p>
<div class="hero">
<div class="hero-text">
${hello(me)}
<h1 id="term-name"${long && raw(' class="long"')}>${me.name}</h1>
${me.days && html`<p class="days">${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
</div>
${photo(me, 'me')}
</div>
</section>

${navItems.length > 0 && html`<nav class="cmds" aria-label="${me.words.command}">
${navItems.map(([cmd, href]) => html`<a class="chip" href="${href}" data-jump="${cmd}"><span aria-hidden="true">$</span> ${cmd}</a>\n`)}
<button class="chip only-live" type="button" data-run="help"><span aria-hidden="true">$</span> help</button>
</nav>`}

<section class="console" data-console aria-label="${me.words.command}">
<div class="log" role="log" aria-live="polite" aria-relevant="additions"></div>
<form class="prompt" novalidate>
<label class="ps-label" for="term-in"><span aria-hidden="true">$</span><span class="sr">${me.words.command}</span></label>
<input id="term-in" name="cmd" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="help">
<button class="go" type="submit">${me.words.run}</button>
</form>
</section>

${works.length > 0 && html`<section class="block" id="sec-${workCmd}" data-sec="${workCmd}" aria-labelledby="h-${workCmd}">
<div class="sec-head">
<p class="cmd" aria-hidden="true"><span class="ps">$</span> ls ${workCmd}</p>
<h2 id="h-${workCmd}">${workLabel}</h2>
</div>
<ul class="items">
${works.map((t) => html`<li>
<div class="line">
<span class="yr">${t.year || '····'}</span>
<div class="detail">
<h3>${named(t)}</h3>
${t.about && html`<p>${t.about}</p>`}
${t.after && html`<p class="after">${t.after}</p>`}
${shot(t)}
</div>
</div>
</li>
`)}
</ul>
</section>`}

${me.lately.length > 0 && html`<section class="block" id="sec-lately" data-sec="lately" aria-labelledby="h-lately">
<div class="sec-head">
<p class="cmd" aria-hidden="true"><span class="ps">$</span> cat lately</p>
<h2 id="h-lately">${me.words.lately}</h2>
</div>
${list(me.lately, 'lately')}
</section>`}

${me.deck.length > 0 && html`<section class="block" id="sec-deck" data-sec="notes" aria-labelledby="h-deck">
<div class="sec-head">
<p class="cmd" aria-hidden="true"><span class="ps">$</span> cat notes</p>
<h2 id="h-deck" class="sr">Notes</h2>
</div>
${deck(me)}
</section>`}

${me.ask && html`<section class="block" id="sec-ask" data-sec="ask">
<p class="cmd" aria-hidden="true"><span class="ps">$</span> echo ask</p>
<p class="ask">${me.ask}</p>
</section>`}

${me.links.length > 0 && html`<footer class="block" id="sec-links" data-sec="links">
<div class="sec-head">
<p class="cmd" aria-hidden="true"><span class="ps">$</span> ls links</p>
</div>
<div class="links-row">
${find(me)}
${copyMail(me)}
</div>
</footer>`}
</main>`;
  },
  css: `
main.shell { inline-size: min(100% - 2 * var(--gutter), 56rem); margin-inline: auto; padding-block: clamp(1.5rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem); }

.sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1.25rem; padding-block: 0.5rem; padding-inline: 0.875rem; border: var(--rule) solid var(--line); border-radius: var(--corner); background: color-mix(in srgb, var(--ink) 4%, var(--paper)); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.session { color: var(--accent); font-weight: 500; overflow-wrap: anywhere; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.25rem; }
.clock { color: var(--soft); font-variant-numeric: tabular-nums; }
button.light { min-block-size: 2.75rem; padding-inline: 0.75rem; border: var(--rule) solid var(--line); border-radius: var(--corner); background: var(--paper); font: inherit; }
@media (hover: hover) { button.light:hover { border-color: var(--accent); color: var(--accent); } }

.block { margin-block-start: var(--gap); }
.block.about { margin-block-start: 2rem; }
.sec-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.25rem 1rem; margin-block-end: 0.875rem; padding-block-end: 0.5rem; border-block-end: var(--rule) solid var(--line); }
.sec-head .cmd { margin-block-end: 0; }
.sec-head h2 { color: var(--soft); text-transform: uppercase; }
.cmd { margin-block-end: 0.5rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--ink); }
.ps { color: var(--accent); font-weight: 600; }

.hero { display: flex; flex-wrap: wrap; align-items: start; justify-content: space-between; gap: 1.25rem 2rem; }
.hero-text { flex: 1 1 18rem; min-inline-size: 0; }
.hero-text .hello { display: inline-flex; align-items: center; max-inline-size: 100%; overflow-wrap: anywhere; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1 { font-size: min(var(--display-size), 4.5rem); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 2.75rem); line-height: 1.08; }
.days { margin-block-start: 0.875rem; max-inline-size: 42rem; }
.own { margin-block-start: 0.45rem; max-inline-size: 42rem; color: var(--soft); }
.me { flex: none; inline-size: clamp(4.5rem, 13vw, 6.75rem); aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

.cmds { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-block-start: 1.75rem; padding-block: 0.875rem; border-block: var(--rule) solid var(--line); }
.chip { display: inline-flex; align-items: center; gap: 0.35rem; min-block-size: 2.75rem; padding-inline: 0.875rem; border: var(--rule) solid var(--line); border-radius: var(--corner); background: color-mix(in srgb, var(--ink) 3%, var(--paper)); font: var(--small-weight) var(--small-size)/1 var(--small); letter-spacing: var(--small-track); text-decoration: none; transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease; }
.chip span { color: var(--accent); }
.only-live { display: none; }
.shell[data-live] .only-live { display: inline-flex; }
@media (hover: hover) { .chip:hover { border-color: var(--accent); background: var(--accent); color: var(--paper); } .chip:hover span { color: var(--paper); } }

/* Interactive prompt appears only when JavaScript is active, so no-script pages have no dead form */
.console { display: none; margin-block-start: 1.25rem; border: var(--rule) solid var(--line); border-radius: var(--corner); background: color-mix(in srgb, var(--ink) 4%, var(--paper)); }
.shell[data-live] .console { display: block; }
.log { display: grid; gap: 0.75rem; }
.log:not(:empty) { padding: 1rem; border-block-end: var(--rule) solid var(--line); }
.out-entry { display: grid; gap: 0.25rem; }
.out-cmd { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }
.out-cmd strong { color: var(--accent); font-weight: 600; }
.out-lines { display: grid; gap: 0.2rem; }
.out-line { opacity: 1; animation: line-in 120ms ease both; }
.out-secret { margin-block-start: 0.25rem; padding-block: 0.5rem; padding-inline-start: 0.875rem; border-inline-start: 3px solid var(--accent); font-weight: 500; }
@keyframes line-in { from { opacity: 0; translate: 0 2px; } to { opacity: 1; translate: 0 0; } }

.prompt { display: flex; align-items: stretch; gap: 0.5rem; padding-inline: 0.875rem 0.375rem; padding-block: 0.375rem; }
.ps-label { display: inline-flex; align-items: center; font: var(--small-weight) var(--small-size)/1 var(--small); color: var(--accent); font-weight: 600; }
.prompt input { flex: 1 1 8rem; min-inline-size: 0; min-block-size: 2.75rem; padding-inline: 0.375rem; border: 0; background: transparent; color: var(--ink); font: var(--small-weight) var(--small-size)/1.4 var(--small); }
.prompt input::placeholder { color: var(--soft); opacity: 0.85; }
.prompt .go { flex: none; min-block-size: 2.75rem; padding-inline: 1rem; border: var(--rule) solid var(--accent); border-radius: var(--corner); background: var(--accent); color: var(--paper); font: var(--small-weight) var(--small-size)/1 var(--small); letter-spacing: var(--small-track); }

.items { display: grid; }
.line { display: grid; grid-template-columns: 3.75rem minmax(0, 1fr); gap: 0.25rem 1rem; align-items: baseline; padding-block: var(--row); border-block-end: var(--rule) solid var(--line); }
.yr { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }
.detail { min-inline-size: 0; }
.detail h3 { font-weight: 500; }
.detail p { margin-block-start: 0.25rem; color: var(--soft); max-inline-size: 42rem; }
.detail .after { color: var(--ink); }
.detail img { margin-block-start: 0.75rem; max-inline-size: 22rem; inline-size: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

.lately { display: grid; gap: 0.375rem; }
.lately li { display: flex; gap: 0.625rem; }
.lately li::before { content: "-"; color: var(--accent); flex: none; }

.deck { display: grid; gap: 0.75rem; margin: 0; }
.deck > div { display: grid; grid-template-columns: minmax(0, 14rem) minmax(0, 1fr); gap: 0.25rem 1.25rem; align-items: baseline; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
@media (max-width: 36rem) {
  .deck > div { grid-template-columns: minmax(0, 1fr); }
  .line { grid-template-columns: minmax(0, 1fr); }
}

.ask { padding-inline-start: 1rem; border-inline-start: 3px solid var(--accent); max-inline-size: 42rem; font-size: 1.15em; }

.links-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1.5rem; }
.find { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
button.copy { flex: none; min-block-size: 2.75rem; padding-inline: 0.875rem; border: var(--rule) solid var(--line); border-radius: var(--corner); font: var(--small-weight) var(--small-size)/1 var(--small); letter-spacing: var(--small-track); }
@media (hover: hover) { button.copy:hover { border-color: var(--accent); color: var(--accent); } }

@media print {
  .topbar { background: none; }
  .cmds, .console, button.copy { display: none !important; }
}`,
};
