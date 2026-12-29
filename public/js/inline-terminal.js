// ─── A terminal that sits in a page: the box on the 404 page and the window on /connect ───
//
// It's the same terminal as home's. Its code comes only when someone taps the box or starts typing.

import { isMatrixActive, stopMatrix } from './matrix.js';
import { q } from './util.js';

// ls, grep and cat read the sections of the home page, so its sections come along, out of sight.
// Without them the terminal still works, only those lists are empty.
async function bringHome() {
  const res = await fetch('/', { headers: { Accept: 'text/html' }, signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`home: ${res.status}`);
  const page = new DOMParser().parseFromString(await res.text(), 'text/html');
  const host = document.createElement('div');
  host.hidden = true;
  host.inert = true;
  for (const section of page.querySelectorAll('#main section[id]')) {
    // Words only: no pictures to download, and no waterfront to draw
    section.querySelectorAll('img, picture, video, canvas, iframe, script, .panorama').forEach((el) => el.remove());
    host.append(document.importNode(section, true));
  }
  document.body.append(host);
  const [{ initSections }, { initRaces }] = await Promise.all([import('./sections.js'), import('./races.js')]);
  await Promise.allSettled([...initSections(), initRaces()]);
}

// options go to initTerminal. onClose runs after `exit`. Returns the input, or null without a box
export function inlineTerminal(box, { options = {}, onClose } = {}) {
  if (!box) return null;
  const input = q('.terminal-hidden-input', box);
  const log = q('.terminal-history', box);
  const typed = q('.terminal-typed', box);
  if (!input || !log) return null;
  let session = null;
  let ready = false;

  function load() {
    session ??= (async () => {
      // On a slow connection the terminal doesn't wait for those lists. They fill in when they land
      const home = bringHome().catch((err) => console.warn('home sections:', err));
      const [{ initTerminal }] = await Promise.all([
        import('./terminal/index.js'),
        Promise.race([home, new Promise((done) => { setTimeout(done, 1500); })]),
      ]);
      if (!q('#matrix-canvas')) document.body.append(Object.assign(document.createElement('canvas'), { id: 'matrix-canvas', ariaHidden: 'true' }));
      log.tabIndex = 0;
      const s = initTerminal({ away: true, box, ...options });
      ready = true;
      return s;
    })().catch((err) => {
      session = null;
      if (log.lastElementChild?.dataset.failed) throw err; // said so already
      const line = document.createElement('div');
      line.className = 'terminal-history-line';
      line.dataset.failed = 'true';
      line.innerHTML = '<span class="terminal-error">The terminal didn’t load. Refresh the page to try again.</span>';
      log.append(line);
      throw err;
    });
    return session;
  }

  const showInput = () => q('.terminal-input-line', box).scrollIntoView({ block: 'nearest' });

  input.disabled = false;
  // Tabbing past it loads nothing
  const start = () => { if (!ready) load().catch((err) => console.error('terminal failed to load:', err)); };
  // A tap anywhere in the box starts typing, unless it's to select text or follow a link. Once there are
  // answers to read, a finger on them only scrolls, and the line itself is what brings up the keyboard
  box.addEventListener('click', (e) => {
    start();
    if (e.target.closest('a, button') || String(getSelection())) return;
    if (box.classList.contains('answered') && matchMedia('(pointer: coarse)').matches && !e.target.closest('.terminal-input-line')) return;
    input.focus({ preventScroll: true });
  });

  // Until the code arrives, show what's typed and hold each Enter for it. The line stays there while it waits
  const held = [];
  input.addEventListener('input', () => {
    if (ready) return;
    typed.textContent = input.value;
    start();
  });
  input.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter' && !e.isComposing) box.classList.add('answered');
    if (ready || e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const line = input.value;
    input.value = '';
    if (!line.trim()) return;
    held.push(line);
    if (held.length > 1) return;
    try {
      const s = await load();
      typed.textContent = input.value;
      while (held.length) s.run(held.shift());
      showInput();
    } catch {
      held.length = 0;
      typed.textContent = input.value;
    }
  });

  // The box grows as answers come in, so keep the line being typed on screen
  new MutationObserver(() => { if (box.classList.contains('answered')) showInput(); }).observe(log, { childList: true });

  // On a page with two, only the one that was typed in closes
  document.addEventListener('terminal:close', () => { if (box.contains(document.activeElement)) onClose?.(input); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isMatrixActive() || !ready) return;
    // On a page with two, it goes back to the one it came from
    const from = document.activeElement?.closest('.terminal-hidden-input');
    if (from && from !== input) return;
    e.preventDefault();
    stopMatrix();
    input.focus({ preventScroll: true });
  });
  return input;
}
