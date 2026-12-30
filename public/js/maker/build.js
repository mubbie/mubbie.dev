// From answers and a style to a whole page. The preview, the download, the folder and the tests all come
// through here, so what people see is what they take.
import { esc, tidy } from './html.js';
import { person } from './answers.js';
import { colorsOf, styleOf, tokens } from './styles.js';
import { templateOf } from './templates/index.js';

// Shared by every template. A template's own rules come after, so they win
const BASE = `*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { margin: 0; overflow-x: clip; overflow-wrap: break-word; background-color: var(--paper); color: var(--ink); font: var(--text-weight) var(--text-size)/var(--text-lead) var(--text); letter-spacing: var(--text-track); }
h1, h2, h3, p, ul, ol, figure, blockquote { margin: 0; padding: 0; }
h1, h2, h3, p, li, dt, dd, figcaption, blockquote { overflow-wrap: anywhere; }
h1, h2, h3 { text-wrap: balance; }
h1 { font: var(--display-weight) var(--display-size)/var(--display-lead) var(--display); letter-spacing: var(--display-track); }
h2 { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h3 { font: inherit; }
p { text-wrap: pretty; }
ul, ol { list-style: none; }
h3, p, li, dd, blockquote { unicode-bidi: plaintext; }
:is(h3, p, li):has(> :is(a, button):only-child) { unicode-bidi: normal; }
img { display: block; max-width: 100%; height: auto; }
button { padding: 0; border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; text-align: start; cursor: pointer; touch-action: manipulation; }
a { color: inherit; text-decoration-color: var(--accent); text-decoration-thickness: 2px; text-underline-offset: 0.25em; }
button.hello { min-height: 2.75rem; }
.hello { color: var(--accent); }
.deck dt { color: var(--soft); }
.deck dd { margin: 0; }
.find a { display: inline-flex; align-items: center; min-height: 2.75rem; overflow-wrap: anywhere; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 0.25rem; }
@media (hover: hover) { a:hover { color: var(--accent); } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
@media (forced-colors: active) { button { border: 1px solid; } }
@media print {
  :root, :root[data-theme] { color-scheme: light; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { background: none; }
  canvas, button[data-light], .copy { display: none !important; }
  .find a[href^="http"]::after { content: "(" attr(href) ")"; margin-inline-start: 0.35em; }
}
`;

export function make(answers, pick = {}, { shape = (me) => me, fontAt } = {}) {
  const me = shape(person(answers)), template = templateOf(pick.template), style = styleOf(pick, template.style);
  return {
    me, template, style,
    css: `${tokens(style, fontAt)}\n${BASE}\n/* ${template.name} */${template.css}\n`,
    body: tidy(template.page(me)),
    live: ['everyday', ...(template.live ?? [])],
  };
}

// The name's first letter on their color. Whole letters only, so names in any script and emoji hold together
export function icon({ me, style }) {
  const [first] = new Intl.Segmenter(me.lang, { granularity: 'grapheme' }).segment(me.name || '·');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${colorsOf(style).light[4]}"/><text x="16" y="23" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="20" fill="${colorsOf(style).light[0]}">${esc((first?.segment ?? '·').toLocaleUpperCase(me.lang))}</text></svg>`;
}

const STARTED = 'https://mubbie.dev/steal';
// scripts is the readable text of each file in live/, by name
export function pageOf(made, { scripts, css, js, iconHref, bare = false } = {}) {
  const { me } = made, says = [me.days, me.own, me.line, me.letter[0]].filter(Boolean).join(' ').slice(0, 300) || me.full;
  const code = scripts && made.live.map((n) => scripts[n].replace('export function', 'function').replaceAll('</script', '<\\/script').trim()).join('\n\n');
  return `<!DOCTYPE html>
<html lang="${esc(me.lang)}"${me.dir === 'rtl' ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(me.full)}</title>
<meta name="description" content="${esc(says)}">
<meta property="og:title" content="${esc(me.full)}">
<meta property="og:description" content="${esc(says)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<link rel="icon" href="${esc(iconHref ?? `data:image/svg+xml,${encodeURIComponent(icon(made))}`)}">
<!-- Your website. The words are in the body, the look is in the style, and it's all yours to change.
     Started at ${STARTED}, which also says how to put it online. -->
${css ? `<link rel="stylesheet" href="${css}">` : `<style>\n${made.css}</style>`}
</head>
<body>
${made.body}
${bare ? '' : js ? `<script src="${js}"></script>` : `<script>\n${code}\n\n${made.live.map((n) => `${n}(document);`).join('\n')}\n</script>`}
</body>
</html>
`;
}
