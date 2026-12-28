// ─── Lately, stepping back in time ───
//
// Each row's label is a button when the row has a past. A tap shows what it was before, with
// the month under the label, and after the oldest one it comes back to now. The value stays a
// link all along, when that one had a link.

import { externalLinks } from './util.js';

function past(row) {
  try {
    return JSON.parse(row.dataset.was);
  } catch {
    return [];
  }
}

export function initLately(section = document.getElementById('lately')) {
  if (!section) return;
  const seen = new WeakMap(); // row → { now, at }: today's value, and how far back it's turned
  section.addEventListener('click', (e) => {
    const button = e.target.closest('.back');
    const row = button?.closest('.currently-item');
    if (!row) return;
    const link = row.querySelector('.currently-value');
    const was = past(row);
    if (!was.length) return;
    const state = seen.get(row) ?? { now: { value: link.textContent, url: link.getAttribute('href') ?? '' }, at: 0 };
    state.at = (state.at + 1) % (was.length + 1);
    seen.set(row, state);
    const item = state.at ? was[state.at - 1] : state.now;
    // The terminal reads the page, and it should still say what I'm on now
    row.dataset.now = state.now.value;
    link.textContent = item.value;
    for (const name of ['href', 'target', 'rel', 'aria-describedby']) link.removeAttribute(name);
    if (item.url) link.href = item.url;
    externalLinks(row);
    row.querySelector('.back em').textContent = item.when ?? '';
    row.querySelector('.back').toggleAttribute('data-then', state.at > 0);
  });
}
