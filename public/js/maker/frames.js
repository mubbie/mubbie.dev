// Made pages, shown in frames. A frame holds no scripts. What moves in it is run from out here
import { pageOf } from './build.js';
import * as live from './moves.js';

// The site's own pages load each font in two parts (base.css), so a page shown on one shares them
const CORE = 'U+0020-007E, U+00A0, U+00A9, U+00B0, U+00B7, U+00D7, U+00E0-00E1, U+00E8-00E9, U+00ED, U+00F1, U+00F3, U+00F6, U+00FC, U+2013, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2191, U+2193';
const REST = 'U+00A1-00A8, U+00AA-00AC, U+00AE-00AF, U+00B1-00B6, U+00B8-00D6, U+00D8-00DF, U+00E2-00E7, U+00EA-00EC, U+00EE-00F0, U+00F2, U+00F4-00F5, U+00F7-00FB, U+00FD-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2002, U+2009, U+2014, U+201A, U+201E, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2212, U+2215';
export const inParts = (css) => css.replace(/^@font-face \{.*\/fonts\/[\w-]+\.woff2.*\}$/gm, (face) => [['rest', REST], ['core', CORE]]
  .map(([part, letters]) => face.replace('.woff2', `-${part}.woff2`).replace(/\}$/, `unicode-range: ${letters}; }`)).join('\n'));
const shown = (made) => ({ ...made, css: inParts(made.css) });

export const lightOf = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
export function fill(el, made, options = {}) {
  el.made = made;
  el.onload = () => {
    const doc = el.contentDocument;
    if (!doc?.body) return;
    // A browser loads a frame again when it's moved, from the first page it was given
    if (el.made !== made) write(doc, el.made);
    const { light = lightOf(), sky } = options;
    doc.documentElement.dataset.theme = light;
    if (sky) doc.documentElement.dataset.sky = sky;
    // A small picture of a page can't be scrolled, so it doesn't show a scrollbar
    if (el.closest('.mini, .st-mini')) doc.documentElement.style.scrollbarWidth = 'none';
    doc.addEventListener('click', (e) => {
      if (e.target.closest('a:not([href^="#"])')) e.preventDefault();
    }, true);
    // Clocks and slow drawings wait while their frame is put away
    const { defaultView: win } = doc, every = win.setInterval.bind(win);
    win.setInterval = (run, ms) => every(() => { if (el.offsetParent) run(); }, ms);
    for (const n of made.live) live[n]?.(doc);
  };
  el.srcdoc = pageOf(shown(made), { bare: true });
  el.dataset.of = made.template.id;
}
function write(doc, made) {
  doc.documentElement.lang = made.me.lang; doc.documentElement.dir = made.me.dir;
  doc.querySelector('style').textContent = inParts(made.css);
  doc.body.innerHTML = made.body;
}
// The words change in place, so it stays scrolled where it was
export function refresh(el, made, options) {
  const doc = el.contentDocument;
  // Moved a moment ago, so it's loading again by itself. Filling it now would add a page to Safari's history
  if (el.made && el.dataset.of === made.template.id && !doc?.querySelector('style')) { el.made = made; return; }
  if (el.dataset.of !== made.template.id || !doc?.querySelector('style')) return fill(el, made, options);
  el.made = made;
  if (doc.readyState !== 'complete') return; // still loading, and it takes the newest when it's done
  write(doc, made);
  doc.dispatchEvent(new doc.defaultView.Event('redraw'));
}
