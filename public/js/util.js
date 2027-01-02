// ─── Small helpers shared by the page modules ───

export const q = (selector, root = document) => root.querySelector(selector);
export const qa = (selector, root = document) => [...root.querySelectorAll(selector)];

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
// How much bigger than usual the reader's text is: 1 at the browser's default size, 1.5 at 24px.
// Sizes in the CSS are in rem, so anything a script places by the pixel divides by this first.
export const textScale = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
// The pause button by the invite holds everything that moves down there: the ideas, the rain and
// the snow. Whoever starts later reads it here; 'motion:held' says when it changes.
export const motion = { held: false };
export const coarsePointer = matchMedia('(pointer: coarse)');

// The single-key shortcuts (/ and 1 to 6) can be turned off in the terminal with `shortcuts off`,
// for people whose voice control or keyboard sends stray letters
const SHORTCUTS_KEY = 'mubbie-shortcuts';
let shortcuts = 'on';
try { shortcuts = localStorage.getItem(SHORTCUTS_KEY) === 'off' ? 'off' : 'on'; } catch { /* storage blocked */ }
export const shortcutsOn = () => shortcuts === 'on';
// Hints about the keys (anything marked data-keys) go away with them
export function showKeyHints() {
  document.documentElement.classList.toggle('no-keys', !shortcutsOn());
  const input = document.getElementById('terminal-input');
  if (input?.ariaLabel?.startsWith('Terminal command input')) {
    input.ariaLabel = `Terminal command input${shortcutsOn() ? '. Press / to focus' : ''}`;
  }
}
export function setShortcuts(value) {
  shortcuts = value;
  showKeyHints();
  try { localStorage.setItem(SHORTCUTS_KEY, value); } catch { /* lasts for this visit */ }
}

// Data from JSON goes into markup through this, never raw
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

// Only http(s) and mailto links make it onto the page (kept as written)
export function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim(), location.href);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? value.trim() : null;
  } catch {
    return null;
  }
}

export const icon = (d, box = 24, width = 1.7) =>
  `<svg aria-hidden="true" viewBox="0 0 ${box} ${box}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

export const ICONS = {
  moon: icon('M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z'),
  sun: icon('M17 12a5 5 0 1 1-10 0a5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4'),
  arrow: icon('M6 18 18 6M6 6h12v12', 24, 2),
  share: icon('M12 16V3m-5 5 5-5 5 5M4 12v9h16v-9'),
  pause: icon('M8 5v14M16 5v14', 24, 3),
  play: icon('M8 5v14l11-7Z', 24, 2),
};

// Dates in the data are calendar days ("2026-11-29"); noon keeps them on that day in every time zone
// The day something happened in Seattle, as YYYY-MM-DD. A plain date stays as it is; a moment
// in time (a post's 2026-04-28T00:29Z) is the Seattle day it fell on (Apr 27).
export function seattleDay(value) {
  const text = String(value ?? '');
  if (!/T\d{2}:\d{2}/.test(text)) return text.slice(0, 10);
  const moment = new Date(text);
  return Number.isNaN(moment.getTime()) ? '' : moment.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
}

export function calendarDate(value) {
  const day = seattleDay(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function shortDate(value) {
  const date = calendarDate(value);
  return date ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
}

export function postDate(value) {
  const date = calendarDate(value);
  return date ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
}

export const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Links that leave the site open in a new tab, and screen readers are told so
const NEW_TAB = 'opens-new-tab';
export function externalLinks(root = document) {
  if (!document.getElementById(NEW_TAB)) {
    document.body.append(Object.assign(document.createElement('span'), { id: NEW_TAB, hidden: true, textContent: 'opens in a new tab' }));
  }
  qa('a[href^="http"]', root).forEach((a) => {
    if (new URL(a.href).origin === location.origin) return;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (!a.hasAttribute('aria-describedby')) a.setAttribute('aria-describedby', NEW_TAB);
  });
}

// Something worth animating on its own: on screen, not hovered or focused, no dialog or terminal up
export function canRotate(el) {
  if (!el || document.hidden || reducedMotion.matches) return false;
  if (document.querySelector('dialog[open]') || document.body.classList.contains('inShell')) return false;
  if (!coarsePointer.matches && el.matches(':hover')) return false;
  if (el.matches(':focus-visible') || el.querySelector(':focus-visible')) return false;
  const box = el.getBoundingClientRect();
  return box.top < innerHeight && box.bottom > 0;
}

// Changes `el` every `ms` (counted from shownAt()) while it's on screen and free to change.
// Nothing runs while it's off screen or the tab is hidden. When hovered, focused or behind the
// terminal it looks again a second later. soon() runs `lead` ms before a change is due, while
// it's on screen, so the next picture can load first. held() is true while someone has it paused;
// call the returned check when they let it go.
export function autoRotate(el, { ms, shownAt, change, soon, lead = 0, held = () => false }) {
  let timer = 0;
  let onScreen = !('IntersectionObserver' in window);
  let warned = -1;
  const check = () => {
    clearTimeout(timer);
    if (!onScreen || document.hidden || reducedMotion.matches || held()) return;
    const at = shownAt();
    const wait = at + ms - Date.now();
    if (soon && wait <= lead && warned !== at) {
      warned = at;
      soon();
    }
    if (wait > 0) timer = setTimeout(check, soon && wait > lead ? wait - lead : wait);
    else if (canRotate(el)) {
      change();
      timer = setTimeout(check, 0);
    } else timer = setTimeout(check, 1000);
  };
  if (!onScreen) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      check();
    }).observe(el);
  }
  document.addEventListener('visibilitychange', check);
  reducedMotion.addEventListener?.('change', check);
  el.addEventListener('pointerleave', check);
  el.addEventListener('focusout', check);
  return check;
}

// In-page links inside `box` scroll the page themselves. Safari sometimes changes the address
// but never scrolls for a smooth in-page link, so the click is handled here.
export function scrollLinks(box) {
  box.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    // Keyboard focus moves there too, as it would for a plain link
    const heading = target.matches('h2, h3') ? target : target.querySelector('h2, h3') || target;
    if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  });
}

// Until the browser has a moment to spare, for work that can be done in pieces while someone scrolls.
// Safari can't say when that is, so there it's a little after the next thing it does
export const breath = () => new Promise((done) => {
  if (window.requestIdleCallback) requestIdleCallback(() => done(), { timeout: 60 });
  else setTimeout(done, 12);
});
