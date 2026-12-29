import { html } from '../html.js';
import { clock, deck, find, intro, list, named, shot } from '../parts.js';

export default {
  id: 'terminal', name: 'Terminal', says: 'Visitors can type a command or tap it to read your answers.',
  asks: ['made', 'lately', 'deck', 'secret', 'says', 'hellos'],
  style: { palette: 'lichen', type: 'signal', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['terminal'],
  page(me) {
    const commands = [me.hellos.length && 'hello', me.made.length && 'made', me.lately.length && 'lately', me.deck.length && 'notes',
      me.links.length && 'links', 'help'].filter(Boolean);
    return html`
<main data-secret="${me.secret}" data-says="${me.says}">
<header>
<p class="command" dir="ltr"><span>~ $</span> whoami</p>
${clock(me)}
</header>
<h1 class="${me.name.length > 15 ? 'long' : 'name'}">${me.name}</h1>
${me.hellos.length > 0 && html`<p data-hellos="${JSON.stringify(me.hellos)}">${me.hellos[0]}</p>`}
${intro(me)}
<div class="console" hidden>
<div class="commands" dir="ltr">
${commands.map((cmd) => html`<button type="button" data-run="${cmd}" aria-pressed="false">${cmd}</button>\n`)}
</div>
<form dir="ltr">
<label for="cmd" aria-hidden="true">~ $</label>
<input id="cmd" placeholder=" " aria-label="${me.words.command}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="120">
<button type="submit" aria-label="${me.words.run}">↵</button>
</form>
</div>
<div class="output" aria-live="polite">
<p class="echo" hidden></p>
<p class="answer" hidden></p>
<div class="addresses"></div>
${me.made.length > 0 && html`<section class="made" data-command="made">
<h2>${me.words.made}</h2>
${me.made.map((r) => html`<article>
${shot(r)}
<h3>${named({ ...r, name: r.name || r.alt || me.words.made })}${r.year && html` <small>${r.year}</small>`}</h3>
${r.about && html`<p>${r.about}</p>`}
</article>
`)}
</section>`}
${me.lately.length > 0 && html`<section data-command="lately">
<h2>${me.words.lately}</h2>
${list(me.lately, 'lately')}
</section>`}
${me.deck.length > 0 && html`<div data-command="notes">
${deck(me)}
</div>`}
</div>
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
main { inline-size: min(100% - 2 * var(--gutter), 47rem); margin: clamp(2rem, 10svh, 6rem) auto; overflow-wrap: anywhere; container-type: inline-size; font-size: min(var(--text-size), 1.3rem); line-height: max(1.45, var(--text-lead)); }
header { display: flex; flex-wrap: wrap; gap: 0 1rem; justify-content: space-between; align-items: baseline; }
.command span, label, h2, .find, .answer { color: var(--accent); }
.clock, .commands, small, .echo { color: var(--soft); font-size: .9em; }
h1 { font-family: var(--text); font-weight: 700; font-size: clamp(2.5rem, 14cqi, 6.75rem); margin-block: 1.3rem; line-height: 1.1; letter-spacing: -.045em; text-shadow: .025em .025em var(--paper), .055em .055em var(--accent); }
h1.long { font-size: clamp(1.65rem, 8cqi, 3.5rem); text-shadow: none; }
[data-hellos] { color: var(--accent); }
main > p { max-inline-size: 63ch; margin-block-start: .35em; }
.console, footer { margin-block-start: var(--gap); }
.commands, .find { display: flex; flex-wrap: wrap; gap: 0 1.25em; }
.commands button, form button { min-inline-size: 2.75rem; min-block-size: 2.75rem; text-align: center; }
.commands button:hover, .commands [aria-pressed=true] { color: var(--accent); text-decoration: underline; text-underline-offset: .35em; }
form { position: relative; display: flex; gap: .65rem; align-items: center; border-block-end: var(--rule) solid var(--line); }
form:focus-within { border-color: var(--accent); }
form button { color: var(--accent); font-size: 1.35em; }
label { white-space: nowrap; }
input { background: transparent; border: 0; min-inline-size: 0; min-block-size: 2.75rem; color: inherit; font: inherit; padding: 0; flex: 1; caret-color: var(--accent); }
input:focus-visible { outline-offset: 0; }
form:has(input:placeholder-shown:not(:focus)) label::after { content: ""; position: absolute; inline-size: .6em; block-size: 1.18em; margin-inline-start: .65rem; inset-block-start: calc(50% - .59em); background: var(--accent); pointer-events: none; }
.echo, [data-command], .answer { margin-block-start: 1.25rem; }
.echo { direction: ltr; }
.echo + .answer { margin-block-start: .5rem; }
h2, h3 { font: inherit; }
h2 { margin-block-end: var(--row); }
article { display: flow-root; margin-block-start: var(--row); }
article img { float: inline-end; inline-size: min(22%, 5.5rem); margin-inline-start: .75rem; border-radius: var(--corner); }
article a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
article p { color: var(--soft); }
.lately li::before { content: "+ "; color: var(--accent); }
.deck { margin: 0; display: grid; gap: var(--row); }
.deck > div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 1rem; }
.find { margin-block-start: .5rem; }
.addresses a { display: flex; min-block-size: 2.75rem; align-items: center; color: var(--accent); }
.find a { max-inline-size: 100%; }
@container (max-width: 26rem) {
  .deck > div { display: block; }
  form { gap: .45rem; }
  .commands, .find { gap: 0 .75em; }
}
@media print {
  [data-hellos] { display: block; }
  main { inline-size: 100%; margin: 0; }
  .console, .echo, .answer, .addresses { display: none; }
  [data-command], .find a { display: block; }
  [data-command] { opacity: 1 !important; }
  h1 { text-shadow: none; font-size: 3rem; }
}`,
};
