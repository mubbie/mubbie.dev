// ─── A photo that slides out from a note, like "twice" beside skydiving ───
//
// It goes back when you tap it, tap the note again or anywhere else, press Escape, or scroll it away.

import { q } from './util.js';

let open = null; // { button, card, seen }

function close({ focus = false } = {}) {
  if (!open) return;
  const { button, card, seen } = open;
  open = null;
  seen.disconnect();
  button.setAttribute('aria-expanded', 'false');
  card.classList.remove('out');
  const gone = () => card.remove();
  card.addEventListener('transitionend', gone, { once: true });
  setTimeout(gone, 400);
  if (focus) button.focus({ preventScroll: true });
}

function show(button) {
  const row = button.closest('.bucket-item');
  if (!row) return;
  const card = document.createElement('span');
  card.className = 'snapshot';
  const img = new Image();
  img.alt = button.dataset.alt ?? '';
  img.width = 464;
  img.height = 766;
  img.src = button.dataset.photo;
  card.append(img);
  row.append(card);
  button.setAttribute('aria-expanded', 'true');
  const seen = new IntersectionObserver((entries) => {
    if (!entries.at(-1).isIntersecting && card.classList.contains('out')) close();
  });
  const mine = { button, card, seen };
  open = mine;
  const out = () => {
    if (open !== mine) return;
    card.getBoundingClientRect(); // so it slides from where it starts
    card.classList.add('out');
    seen.observe(card);
  };
  // Slides once the picture is ready, so it never comes out blank
  img.decode().then(out, () => { if (open === mine) close(); });
}

export function initSnaps(root = q('#bucketlist')) {
  if (!root) return;
  document.addEventListener('click', (e) => {
    const button = e.target.closest?.('.snap');
    const was = open?.button;
    if (open) {
      // The tap that puts it away does nothing else, so it can't follow a link by accident.
      // Enter on a link (detail 0) was meant for the link.
      if (!button && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
      }
      close();
    }
    if (button && button !== was && root.contains(button)) show(button);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open) return;
    e.preventDefault();
    close({ focus: true });
  }, true);
}
