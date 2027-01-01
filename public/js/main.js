// ─── Entry point ───
//
// Every part starts on its own: if one throws, the rest of the page still works.

import { initTheme, toggleTheme } from './theme.js';
import { q, ICONS, externalLinks, shortcutsOn, showKeyHints } from './util.js';
import { initGreeting } from './greeting.js';
import { initSections, landOnHash } from './sections.js';
import { initLately } from './lately.js';
import { initSnaps } from './snap.js';
import { initRaces, onRaceKey } from './races.js';
import { initPoster } from './poster.js';
import { initHangout } from './hangout.js';
import { initSky } from './sky.js';
import { initFooter } from './footer.js';
import { initHeadingLinks, followRenamedHash } from './heading-links.js';
import { initCopyMail } from './copy-mail.js';
import { initDrawer, openTerminal, onDrawerKey } from './drawer.js';
import { isMatrixActive, stopMatrix } from './matrix.js';
import { startVisit } from './visit.js';

function safely(name, fn) {
  try {
    const result = fn();
    if (result?.catch) result.catch((err) => console.error(`${name} failed:`, err));
  } catch (err) {
    console.error(`${name} failed:`, err);
  }
}

// The header button shows the theme you'd switch to
function initThemeButton() {
  const button = q('header .mode');
  if (!button) return;
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    button.innerHTML = dark ? ICONS.sun : ICONS.moon;
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  button.addEventListener('click', toggleTheme);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
}

// The round arrow at the bottom right shows up once you've scrolled a screen or so
function initTopButton() {
  const button = q('.totop');
  if (!button) return;
  // It steps aside when a small link or button sits under it, or the race trail, whose stops take taps.
  // At the end of the page it waits just above the skyline, and lets the way back to Seattle time through.
  const CONTROL = 'a, button, input, select, textarea, summary, label';
  const TAPPABLE = '.trail';
  const covers = () => {
    const r = button.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const d = r.width / 2 - 4;
    return [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([dx, dy]) => {
      const under = document.elementsFromPoint(x + dx, y + dy).find((el) => !button.contains(el));
      const hit = under?.closest(CONTROL);
      return Boolean(under?.closest(TAPPABLE)) || Boolean(hit?.matches('.live')) || Boolean(hit && hit.getBoundingClientRect().width < innerWidth / 2);
    });
  };
  const skyline = q('.viewSky');
  const sync = () => {
    const lift = skyline ? Math.max(0, innerHeight - skyline.getBoundingClientRect().top - 12) : 0;
    button.style.translate = `0 ${-lift}px`;
    button.classList.toggle('on', scrollY > 600 && !covers());
  };
  addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  // Measured on the next frame, since the button moving can't be part of the same measuring
  const moved = new ResizeObserver(() => requestAnimationFrame(sync));
  for (const el of document.querySelectorAll('.viewSky, .panorama .live')) moved.observe(el);
  sync();
  button.addEventListener('click', (e) => {
    // a keyboard press keeps the plain jump, so focus lands at the top too
    if (e.detail === 0) return;
    e.preventDefault();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    button.blur();
  });
}

const SECTION_KEYS = ['projects', 'notebook', 'races', 'lately', 'bucketlist', 'connect'];

function onKey(e) {
  if (e.defaultPrevented || e.isComposing) return;
  if (document.querySelector('dialog[open], .editor-overlay')) return;
  if (e.key === 'Escape' && isMatrixActive()) {
    e.preventDefault();
    stopMatrix();
    return;
  }
  if (onDrawerKey(e)) return;
  if (e.target.closest?.('input, select, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    onRaceKey(e);
    return;
  }
  if (!shortcutsOn()) return;
  if (e.key === '/') {
    e.preventDefault();
    openTerminal();
    return;
  }
  if (/^[1-6]$/.test(e.key)) {
    const section = document.getElementById(SECTION_KEYS[Number(e.key) - 1]);
    if (!section) return;
    section.scrollIntoView();
    section.focus({ preventScroll: true });
  }
}

safely('theme', initTheme);
safely('visit', () => startVisit());
safely('theme button', initThemeButton);
safely('links', () => externalLinks());
safely('key hints', showKeyHints);
safely('greeting', initGreeting);
const loads = [];
safely('sections', () => loads.push(...initSections()));
safely('lately', initLately);
safely('snaps', initSnaps);
safely('races', () => { const p = initRaces(); loads.push(p); return p; });
safely('old links', followRenamedHash);
safely('landing', () => landOnHash(loads));
// Snow, petals, a butterfly or leaves on the photo. It's decoration, so it waits for a quiet moment
safely('photo season', () => new Promise((quiet) => { (window.requestIdleCallback ?? setTimeout)(quiet, { timeout: 2000 }); })
  .then(() => import('./photo-season.js'))
  .then(({ initPhotoSeason }) => initPhotoSeason(q('.hero .me'))));
// The beach behind the GTA 6 essays. Its code comes once the page is quiet
safely('beach', () => new Promise((quiet) => { (window.requestIdleCallback ?? setTimeout)(quiet, { timeout: 2500 }); })
  .then(() => import('./beach.js'))
  .then(({ initBeach }) => initBeach(q('#notebook'))));
// The handwriting is the biggest font here and nothing at the top is set in it, so it comes with the first scroll
safely('handwriting', () => {
  const bring = () => { near.disconnect(); removeEventListener('scroll', bring); document.body.classList.add('hand'); };
  const near = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) bring(); });
  addEventListener('scroll', bring, { passive: true });
  for (const el of document.querySelectorAll('.tick small, .fan, #activity, .chat, .now')) near.observe(el);
});
safely('poster', initPoster);
safely('hangout', initHangout);
safely('sky', initSky);
safely('footer', initFooter);
safely('copy email', initCopyMail);
safely('drawer', initDrawer);
safely('top button', initTopButton);
safely('heading links', () => initHeadingLinks('.home section[id]'));
document.addEventListener('keydown', onKey);

// A click shouldn't leave a focus ring behind. Chrome shows one on the clicked control as soon
// as any key is pressed, even Shift for a screenshot. Only the clicked control is marked, until
// focus leaves it or a real key is pressed, so focus that moves any other way shows its ring.
const MODIFIERS = new Set(['Shift', 'Meta', 'Control', 'Alt', 'CapsLock', 'Fn']);
let clicked = null;
const unmark = () => {
  clicked?.removeAttribute('data-clicked');
  clicked = null;
};
document.addEventListener('pointerdown', (e) => {
  unmark();
  clicked = e.target.closest?.('a, button, summary, [tabindex]') ?? null;
  if (!clicked) return;
  clicked.dataset.clicked = '';
  clicked.addEventListener('blur', unmark, { once: true });
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' || (!MODIFIERS.has(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey)) unmark();
}, true);
