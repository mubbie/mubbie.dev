// ─── The 404 page: the path that was asked for, in a terminal that works ───

import { inlineTerminal } from './inline-terminal.js';
import { q } from './util.js';
import { startVisit } from './visit.js';

startVisit();

// The page shows the path that was asked for, not a stand-in
let path = location.pathname;
try { path = decodeURIComponent(path); } catch { /* a malformed path shows as typed */ }
document.querySelectorAll('.path').forEach((el) => { el.textContent = path; });

const input = inlineTerminal(q('#terminal'), { onClose: () => setTimeout(() => location.assign('/'), 700) });

// Start typing anywhere and it lands in the terminal
if (input) {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || e.key === ' ') return;
    if (document.querySelector('.editor-overlay') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    input.focus({ preventScroll: true });
  });
}
