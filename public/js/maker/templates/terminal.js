import { html, raw } from '../html.js';
import { clock, deck, find, intro, list, named, shot } from '../parts.js';

// Compact 5x7 display bitmap for the block-letter nameplate; each name gets its own block geometry
const GLYPHS = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1c12111111121c',
  E: '1f10101e10101f', F: '1f10101e101010', G: '0e11101711110f', H: '1111111f111111',
  I: '0e04040404040e', J: '0702020212120c', K: '11121418141211', L: '1010101010101f',
  M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', P: '1e11111e101010',
  Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404',
  U: '1111111111110e', V: '11111111110a04', W: '11111115151b11', X: '11110a040a1111',
  Y: '11110a04040404', Z: '1f01020408101f', 0: '0e11131519110e', 1: '040c040404040e',
  2: '0e11010608101f', 3: '1e01010e01011e', 4: '02060a121f0202', 5: '1f101e0101110e',
  6: '0e10101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01010e',
  '-': '0000001f000000', '.': '00000000000c0c', "'": '04040800000000', '&': '0c12140815120d',
  ' ': '00000000000000',
};
// FNV-1a gives strong spread even on short names like Rosa, Sam, and Bo
const hashOf = (s) => [...s.toLowerCase()].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : /\p{Lu}/u.test(c) ? 0.72 : 0.6);
const wide = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n, c) => n + em(c), 0))).toFixed(2);

function blockName(name) {
  const upper = name.toUpperCase().replace(/[’‘]/g, "'");
  const chars = [...upper];
  if (!chars.length || chars.length > 11 || chars.some((c) => !GLYPHS[c])) return '';
  const mode = hashOf(name) % 4;
  const cols = chars.length * 6 - 1, rows = 7;
  const shapes = [];
  chars.forEach((ch, ci) => {
    const bits = GLYPHS[ch];
    for (let r = 0; r < rows; r++) {
      const row = parseInt(bits.slice(r * 2, r * 2 + 2), 16);
      for (let c = 0; c < 5; c++) {
        const x = ci * 6 + c, y = r, on = (row >> (4 - c)) & 1;
        if (!on) {
          if (mode === 2) shapes.push(`<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.11" fill="currentColor" opacity="0.18"/>`);
          continue;
        }
        const d = `data-col="${x}"`;
        if (mode === 0) {
          // Slatted hardware louvers with accent top and base rails
          shapes.push(`<rect ${d} x="${x + 0.05}" y="${y + 0.08}" width="0.9" height="0.34" fill="currentColor"/>`);
          shapes.push(`<rect ${d} x="${x + 0.05}" y="${y + 0.54}" width="0.9" height="0.36" fill="${r === 0 || r === 6 ? 'var(--accent)' : 'currentColor'}"/>`);
        } else if (mode === 1) {
          // Bold chamfered terminal blocks with flat accent shadow step
          shapes.push(`<rect ${d} x="${x + 0.22}" y="${y + 0.22}" width="0.78" height="0.78" fill="var(--accent)"/>`);
          shapes.push(`<rect ${d} x="${x}" y="${y}" width="0.82" height="0.82" fill="currentColor"/>`);
        } else if (mode === 2) {
          // Flip-dot LED matrix
          shapes.push(`<circle ${d} cx="${x + 0.5}" cy="${y + 0.5}" r="0.41" fill="${(r + c) % 5 === 0 ? 'var(--accent)' : 'currentColor'}"/>`);
        } else {
          // Twin-rail stencil columns with accent cap
          shapes.push(`<rect ${d} x="${x + 0.06}" y="${y + 0.06}" width="0.38" height="0.88" fill="currentColor"/>`);
          shapes.push(`<rect ${d} x="${x + 0.54}" y="${y + 0.06}" width="0.38" height="0.88" fill="${c === 4 || r === 0 ? 'var(--accent)' : 'currentColor'}"/>`);
        }
      }
    }
  });
  return raw(`<svg class="banner" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${shapes.join('')}</svg>`);
}

// For non-Latin or very long names, draw a deterministic 3-row terminal signal bar above the display heading
function signalMatrix(name) {
  let seed = hashOf(name);
  const cells = [];
  for (let i = 0; i < 72; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = i % 24, y = Math.floor(i / 24), v = (seed >>> 28) & 3;
    if (v > 0) cells.push(`<rect data-col="${x}" x="${x * 1.4}" y="${y * 1.4}" width="1.05" height="1.05" fill="${v === 3 ? 'var(--accent)' : 'currentColor'}" opacity="${v === 1 ? '0.24' : '1'}"/>`);
  }
  return raw(`<svg class="matrix" viewBox="0 0 33.25 3.85" aria-hidden="true">${cells.join('')}</svg>`);
}

export default {
  id: 'terminal', name: 'Terminal', says: 'Visitors can type a command or tap it to read your answers.',
  asks: ['made', 'lately', 'deck', 'secret', 'says', 'hellos'],
  style: { palette: 'blueprint', type: 'ledger', shape: 'cut', space: 'regular', paper: 'plain' },
  live: ['terminal'],
  page(me) {
    const commands = [me.hellos.length && 'hello', me.made.length && 'made', me.lately.length && 'lately', me.deck.length && 'notes',
      me.links.length && 'links', 'help'].filter(Boolean);
    const banner = blockName(me.name);
    return html`
<main data-secret="${me.secret}" data-says="${me.says}">
<header class="bar">
<p class="command" dir="ltr"><span>~ $</span> whoami${me.full !== me.name && html` <em>${me.full}</em>`}</p>
${clock(me)}
</header>
<div class="screen">
<div class="identity">
${!banner && signalMatrix(me.name)}
<h1${banner ? raw(' class="has-banner"') : raw(` class="${me.name.length > 16 ? 'long' : 'text-name'}" style="--wide: ${wide(me.name)}"`)}>${banner ? html`<span class="sr-only">${me.name}</span>${banner}` : me.name}</h1>
${me.hellos.length > 0 && html`<p class="greeting" data-hellos="${JSON.stringify(me.hellos)}">${me.hellos[0]}</p>`}
${(me.days || me.own) && html`<div class="lead">
${intro(me)}
</div>`}
</div>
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
<div class="grid">
${me.made.map((r) => html`<article>
${shot(r)}
<h3>${named({ ...r, name: r.name || r.alt || me.words.made })}${r.year && html` <small>${r.year}</small>`}</h3>
${r.about && html`<p>${r.about}</p>`}
</article>
`)}
</div>
</section>`}
${me.lately.length > 0 && html`<section data-command="lately">
<h2>${me.words.lately}</h2>
${list(me.lately, 'lately')}
</section>`}
${me.deck.length > 0 && html`<div data-command="notes">
${deck(me)}
</div>`}
</div>
</div>
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
/* Full-screen display terminal: strong color, flush-aligned custom block-letter nameplate, hardware keys */
body { min-block-size: 100svh; }
main {
  min-block-size: 100svh; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr auto;
  inline-size: min(100%, 82rem); margin-inline: auto;
  padding: min(clamp(1rem, 3vw, 2.25rem), 5vw) min(clamp(1rem, 4vw, 3.5rem), 5vw);
  overflow-wrap: anywhere; container-type: inline-size;
  font-size: clamp(1rem, 1.35cqi, 1.2rem); line-height: max(1.45, var(--text-lead));
}
.bar {
  display: flex; flex-wrap: wrap; gap: .5rem 1.5rem; justify-content: space-between; align-items: baseline; min-inline-size: 0;
  padding-block-end: 1rem; border-block-end: max(var(--rule), 2px) solid var(--line);
  font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small);
}
.command span, label, h2, .answer, .greeting { color: var(--accent); }
.command em { font-style: normal; color: var(--soft); margin-inline-start: .75em; }
.clock, small, .echo { color: var(--soft); font-variant-numeric: tabular-nums; }

.screen { padding-block: clamp(1.75rem, 5svh, 4rem) clamp(2rem, 5svh, 3.5rem); display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: clamp(1.75rem, 4svh, 3.25rem); min-inline-size: 0; }
.identity { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(1.25rem, 3svh, 2.25rem); min-inline-size: 0; }
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.has-banner { line-height: 0; }
.banner { display: block; inline-size: 100%; max-block-size: clamp(6rem, 34svh, 20rem); block-size: auto; color: var(--ink); }
.matrix { display: block; inline-size: min(100%, 26rem); block-size: auto; color: var(--ink); }
.text-name { font-size: clamp(2.75rem, min(84cqi / var(--wide), 24svh), 9.5rem); line-height: .96; letter-spacing: -.045em; }
.long { font-size: clamp(1.75rem, min(68cqi / var(--wide), 13svh), 4.25rem); line-height: 1.04; letter-spacing: -.03em; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { font-size: clamp(3rem, 13cqi, 9rem); line-height: 1.22; letter-spacing: 0; }

.lead { display: grid; gap: .75rem; max-inline-size: 46rem; }
.lead p { font-size: clamp(1.2rem, 2.4cqi, 1.85rem); line-height: 1.28; }
.lead p + p { font-size: clamp(1.05rem, 1.6cqi, 1.25rem); color: var(--soft); line-height: 1.45; }

.console { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.15rem; padding-block-start: .5rem; min-inline-size: 0; }
.commands { display: flex; flex-wrap: wrap; gap: .55rem; }
.commands button {
  min-inline-size: 2.75rem; max-inline-size: 100%; min-block-size: 2.75rem; padding-inline: min(1.05rem, 4cqi); text-align: center;
  background: color-mix(in srgb, var(--ink) 10%, var(--paper));
  border: 0; border-block-end: 3px solid var(--line); border-radius: var(--corner);
  font: var(--small-weight) var(--small-size)/1 var(--small); color: var(--ink);
}
@media (hover: hover) { .commands button:hover { background: color-mix(in srgb, var(--ink) 16%, var(--paper)); border-block-end-color: var(--accent); color: var(--accent); } }
.commands button[aria-pressed="true"] { background: var(--accent); border-block-end-color: var(--ink); color: var(--paper); font-weight: 600; }

form {
  position: relative; display: flex; gap: .75rem; align-items: center;
  border-block-end: max(var(--rule), 2px) solid var(--ink); padding-block: .25rem;
  font-size: clamp(1.05rem, 1.6cqi, 1.3rem);
}
form:focus-within { border-color: var(--accent); }
label { white-space: nowrap; font-weight: 600; }
input { background: transparent; border: 0; min-inline-size: 0; min-block-size: 2.75rem; color: inherit; font: inherit; padding: 0; flex: 1; caret-color: var(--accent); }
input:focus-visible { outline-offset: 0; }
form button { min-inline-size: 2.75rem; min-block-size: 2.75rem; text-align: center; color: var(--accent); font-size: 1.35em; }
form:has(input:placeholder-shown:not(:focus)) label::after {
  content: ""; position: absolute; inline-size: .6em; block-size: 1.15em;
  margin-inline-start: .75rem; inset-block-start: calc(50% - .575em);
  background: var(--accent); pointer-events: none;
}

.output { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; min-inline-size: 0; }
.echo { direction: ltr; font-size: var(--small-size); }
.answer { font-size: clamp(1.1rem, 1.9cqi, 1.45rem); line-height: 1.35; }
h2 { font: var(--display-weight) clamp(1.1rem, 1.7cqi, 1.35rem)/1.2 var(--display); margin-block-end: 1rem; }
.made .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: 2rem clamp(1.25rem, 3cqi, 2.5rem); }
article { display: grid; gap: .6rem; align-content: start; }
article img { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--corner); }
h3 { font-size: 1.15em; font-weight: 600; }
article a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
article p { color: var(--soft); }
.lately { display: grid; gap: .6rem; font-size: clamp(1.1rem, 1.8cqi, 1.35rem); }
.lately li::before { content: "+ "; color: var(--accent); font-weight: 700; }
.deck { margin: 0; display: grid; gap: 1rem; max-inline-size: 46rem; }
.deck > div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: .5rem 1.5rem; }
.addresses { display: grid; gap: .25rem; }
.addresses a { display: inline-flex; min-block-size: 2.75rem; align-items: center; color: var(--accent); }

footer {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 1rem 3rem; min-inline-size: 0;
  padding-block-start: clamp(1.5rem, 3.5svh, 2.5rem);
  border-block-start: max(var(--rule), 2px) solid var(--line);
}
.ask { font: var(--display-weight) clamp(1.2rem, 2.3cqi, 1.85rem)/1.2 var(--display); max-inline-size: 32ch; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; color: var(--accent); }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }

@container (max-width: 30rem) {
  .deck > div { display: block; }
  form { gap: .45rem; }
  .commands { gap: .4rem; }
  .find { gap: 0 1rem; }
}
@media print {
  main { min-block-size: auto; display: block; inline-size: 100%; padding: 0; }
  .greeting { display: block; }
  .console, .echo, .answer, .addresses { display: none; }
  [data-command], .find a { display: block; }
  [data-command] { opacity: 1 !important; margin-block-start: 1.5rem; }
  .banner { max-block-size: 5rem; }
  footer { display: block; margin-block-start: 2rem; }
}`,
};
