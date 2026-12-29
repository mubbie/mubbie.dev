// Made pages, shown in frames. A frame holds no scripts. What moves in it is run from out here
import { clean, cleanPick } from './answers.js';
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
    const { light = lightOf(), sky, onLight = () => {} } = options;
    doc.documentElement.dataset.theme = light;
    if (sky) doc.documentElement.dataset.sky = sky;
    doc.addEventListener('click', (e) => {
      if (e.target.closest('a:not([href^="#"])')) e.preventDefault();
      if (e.target.closest('[data-light]')) { e.stopPropagation(); onLight(); }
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
  if (el.dataset.of !== made.template.id || !doc?.querySelector('style')) return fill(el, made, options);
  el.made = made;
  if (doc.readyState !== 'complete') return; // still loading, and it takes the newest when it's done
  write(doc, made);
  doc.dispatchEvent(new doc.defaultView.Event('redraw'));
}

// Kept in this browser and nowhere else, so /steal can start what /make finishes
const KEY = 'mubbie-maker';
export { KEY };
export function read() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.a && s?.pick ? { a: clean(s.a), pick: cleanPick(s.pick), ...(typeof s.most === 'string' && { most: s.most }) } : null; } catch { return null; } }
