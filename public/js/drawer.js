// ─── The terminal drawer: slides up over the page, traps focus, Escape closes it ───

import { q, coarsePointer } from './util.js';
import { isMatrixActive, stopMatrix } from './matrix.js';

let session = null; // Promise<{ run, stop }>
let ready = false;
let failNoted = false;
let previous = null;
let forEditor = false; // opened by the page only to write in the guestbook
let els = null;
let launch = 0; // bumped on close, so a shortcut still waiting for the code is dropped

// The terminal is its own module: if it fails to load, the page carries on without it
export function loadTerminal() {
  session ??= import('./terminal/index.js')
    .then(({ initTerminal }) => initTerminal())
    .then((s) => {
      if (!s) throw new Error('terminal markup missing');
      ready = true;
      return s;
    })
    .catch((err) => {
      console.error('terminal failed to load:', err);
      session = null;
      noteFailure();
      throw err;
    });
  return session;
}

// Say so in the drawer instead of leaving a prompt that does nothing
function noteFailure() {
  const history = q('#terminal-history');
  if (!history || failNoted) return;
  failNoted = true;
  const line = document.createElement('div');
  line.className = 'terminal-history-line';
  line.innerHTML = '<span class="terminal-error">The terminal didn’t load. Refresh the page to try again.</span>';
  history.append(line);
  scrollHistoryToEnd();
}

const isOpen = () => Boolean(els && !els.shade.hidden);
const editorOpen = () => Boolean(document.querySelector('.editor-overlay'));

// Size the drawer to what's visible (phone keyboards shrink the viewport)
function fitViewport() {
  const vv = window.visualViewport;
  if (!vv || !isOpen()) return;
  els.shade.classList.toggle('short', vv.height < 550);
  els.shade.style.height = `${vv.height}px`;
  els.shade.style.top = `${vv.offsetTop}px`;
}

function scrollHistoryToEnd() {
  const history = q('#terminal-history');
  if (history) history.scrollTop = history.scrollHeight;
}

// Run a command in the open terminal; keep the keyboard on the input where there is one
async function runShortcut(cmd) {
  const id = launch;
  try {
    const s = await loadTerminal();
    // closed while the code was loading: don't run it behind the visitor's back
    if (id !== launch || !isOpen()) return;
    failNoted = false;
    s.run(cmd);
  } catch {
    return;
  }
  if (isOpen() && !editorOpen()) {
    if (!coarsePointer.matches) els.input.focus({ preventScroll: true });
    // clear can take the focused suggestion away; the log keeps it without raising a phone keyboard
    else if (!els.console.contains(document.activeElement)) q('#terminal-history')?.focus({ preventScroll: true });
  }
}

export function openTerminal(cmd) {
  if (!els) return;
  if (cmd && isOpen()) {
    runShortcut(cmd);
    return;
  }
  if (!isOpen()) {
    previous = document.activeElement;
    els.shade.hidden = false;
    els.site.inert = true;
    // The back-to-top link sits outside #site, so it's shut out from the terminal too
    const top = document.querySelector('.totop');
    if (top) top.inert = true;
    document.body.classList.add('inShell');
  }
  fitViewport();
  if (cmd) {
    q('.termTop button', els.shade)?.focus({ preventScroll: true });
    runShortcut(cmd);
  } else {
    els.input.focus({ preventScroll: true });
    loadTerminal().catch(() => {});
  }
  scrollHistoryToEnd();
}

export function closeTerminal() {
  if (!isOpen()) return;
  launch++;
  if (isMatrixActive()) stopMatrix();
  session?.then((s) => s.stop()).catch(() => {});
  els.shade.hidden = true;
  els.site.inert = false;
  const top = document.querySelector('.totop');
  if (top) top.inert = false;
  document.body.classList.remove('inShell');
  els.shade.style.height = '';
  els.shade.style.top = '';
  if (previous?.isConnected) previous.focus({ preventScroll: true });
  previous = null;
  forEditor = false;
}

// Keys while the drawer is open. Returns true when it handled the key.
export function onDrawerKey(e) {
  if (!isOpen()) return false;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeTerminal();
    return true;
  }
  if (e.key === 'Tab') {
    const focusable = [...els.console.querySelectorAll('button, input, [tabindex="0"], a[href]')]
      .filter((x) => x.getClientRects().length && !x.disabled);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first) return true;
    if (e.shiftKey && (document.activeElement === first || !els.console.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !els.console.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  }
  return true;
}

// The whole screen, or back to a drawer. It stays the way you left it until you leave the page
function growTerminal() {
  const full = els.shade.classList.toggle('full');
  q('[data-grow-terminal]', els.shade)?.setAttribute('aria-pressed', String(full));
}

export function initDrawer() {
  const shade = q('#shade');
  const consoleBox = q('#console');
  const site = q('#site');
  const input = q('#terminal-input');
  if (!shade || !consoleBox || !site || !input) return;
  els = { shade, console: consoleBox, site, input };

  shade.addEventListener('click', (e) => { if (e.target === shade) closeTerminal(); });
  q('[data-close-terminal]', shade)?.addEventListener('click', closeTerminal);
  q('[data-grow-terminal]', shade)?.addEventListener('click', growTerminal);
  // Double-clicking the bar does the same, as on a Mac
  q('.termTop', shade)?.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) growTerminal(); });
  // Buttons that run a command: in the drawer, the hero, the footer
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-run]');
    if (button?.matches('.guest') && !isOpen()) signFromPage(button);
    else if (button) {
      forEditor = false;
      openTerminal(button.dataset.run);
    }
    else if (e.target.closest('[data-open-terminal]')) openTerminal();
  });
  document.addEventListener('terminal:close', closeTerminal);
  // Signing the guestbook from the page ends back on the page, not in a terminal you didn't open
  document.addEventListener('editor:exit', () => { if (forEditor) closeTerminal(); });

  // Until the terminal's code arrives, show what's typed and hold Enter for it
  const typed = q('#terminal-typed');
  input.addEventListener('input', () => {
    if (!ready && typed) typed.textContent = input.value;
  });
  input.addEventListener('keydown', (e) => {
    if (ready || e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (typed) typed.textContent = '';
    if (line) runShortcut(line);
    else loadTerminal().catch(() => {});
  });
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);

  // Fetch the code only when someone looks likely to open it: a pointer over, focus on or touch
  // of a terminal button. "/" and opening load it too, through openTerminal.
  const intent = (e) => {
    if (!e.target.closest?.('[data-open-terminal], [data-run], .guest')) return;
    INTENT_EVENTS.forEach((type) => document.removeEventListener(type, intent, true));
    loadTerminal().catch(() => {});
  };
  INTENT_EVENTS.forEach((type) => document.addEventListener(type, intent, { capture: true, passive: true }));
}

const INTENT_EVENTS = ['pointerenter', 'focusin', 'touchstart'];

// "Sign my guestbook" on the page. While signing is closed, a quiet note under the button
// says so, instead of a terminal that opens only to print an error.
async function signFromPage(button) {
  const note = button.parentElement.querySelector('.sign-note');
  if (note) note.textContent = '';
  let open = true;
  try {
    const { getConfig, fetchNotes } = await import('./guestbook.js');
    ({ open } = await getConfig());
    // Closed for signing, there may still be notes to read
    if (!open) open = (await fetchNotes().catch(() => [])).length > 0;
  } catch {
    // The terminal says what went wrong
  }
  if (!open && note) {
    note.textContent = 'The guestbook opens soon. Come back in a bit.';
    return;
  }
  forEditor = true;
  openTerminal(button.dataset.run);
}
