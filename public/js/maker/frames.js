// Made pages, shown in frames. A frame holds no scripts. What moves in it is run from out here
import { pageOf } from './build.js';
import * as live from './moves.js';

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
  el.srcdoc = pageOf(made, { bare: true });
  el.dataset.of = made.template.id;
}
function write(doc, made) {
  doc.documentElement.lang = made.me.lang; doc.documentElement.dir = made.me.dir;
  doc.querySelector('style').textContent = made.css;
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
