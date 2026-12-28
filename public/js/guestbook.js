// ─── Guestbook (visitor side). Read notes in the terminal with `guestbook`; sign from the
// page's "Sign my guestbook", `guestbook sign` or `emacs guestbook`.
//
// Notes are written in the Emacs editor and sent with C-c C-c (or the send button).
// Cloudflare Turnstile checks for bots; the server reviews everything before it's public.

import { openEmacs } from './terminal/editor.js';

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

// Only a real answer is kept. A failed request is asked again next time, so one bad
// moment doesn't close the guestbook until the page reloads.
let configPromise = null;
export function getConfig() {
  configPromise ??= fetch('/api/guestbook/config')
    .then((r) => {
      if (!r.ok) throw new Error(`config ${r.status}`);
      return r.json();
    })
    .catch(() => {
      configPromise = null;
      return { open: false };
    });
  return configPromise;
}

export async function fetchNotes() {
  const res = await fetch('/api/guestbook');
  if (!res.ok) throw new Error(res.status);
  const notes = await res.json();
  return Array.isArray(notes) ? notes : [];
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase();
}

let turnstilePromise = null;
function loadTurnstile() {
  turnstilePromise ??= new Promise((resolve, reject) => {
    if (window.turnstile) { resolve(window.turnstile); return; }
    const script = document.createElement('script');
    script.src = TURNSTILE_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')));
    script.onerror = () => { turnstilePromise = null; reject(new Error('turnstile failed to load')); };
    document.head.appendChild(script);
  });
  return turnstilePromise;
}

// Built with explicit spaces: editors strip trailing whitespace from template literals
const TEMPLATE = [
  ';; I learned Emacs in CS50 at Dartmouth and loved it. Now I just talk to agents, lol.',
  ';; So humor me and write this one by hand. C-c C-c or the button sends it.',
  ';; I read every note before it shows up. No links, emails or phone numbers.',
  ';; Up to 500 characters. C-x C-c to leave without sending.',
  '',
  'Name: ',
  'Message:',
  '',
  '',
].join('\n');
// Start typing right after "Name: "
const NAME_CARET = TEMPLATE.indexOf('Name: ') + 'Name: '.length;

// Pull the name and message out of the buffer, ignoring ;; comment lines
function parseNote(text) {
  const lines = text.split('\n').filter((l) => !l.startsWith(';;'));
  const nameLine = lines.find((l) => /^name:/i.test(l)) || '';
  const at = lines.findIndex((l) => /^message:/i.test(l));
  const message = at >= 0
    ? [lines[at].replace(/^message:\s*/i, ''), ...lines.slice(at + 1)].join('\n').trim()
    : '';
  return { name: nameLine.replace(/^name:\s*/i, '').trim(), message };
}

// Open the editor to write a note. onDone(text) is called with a one-line result for the terminal.
// ready(fn) gives back an fn that does nothing once the terminal that asked has closed.
export async function signGuestbook({ onDone = () => {}, onExit = () => {}, ready = (fn) => fn } = {}) {
  let here = false;
  const check = ready(() => { here = true; });
  const config = await getConfig();
  check();
  if (!here) return;
  if (!config.open) {
    onDone({ ok: false, text: 'the guestbook opens soon. come back in a bit.' });
    return;
  }

  // Turnstile renders into the editor's button row; most people never see a challenge
  const widget = document.createElement('div');
  widget.className = 'editor-turnstile';
  let token = null;
  let widgetId = null;
  let sending = false;
  let sent = false;
  let closeTimer = null;
  let editorClosed = false;
  // Sending before the bot check finishes waits for it instead of failing
  let tokenWaiters = [];
  const setToken = (t) => {
    token = t;
    if (t) { tokenWaiters.forEach((resolve) => resolve(t)); tokenWaiters = []; }
  };
  // A used token can't be reused, so get a new one
  const freshToken = () => {
    setToken(null);
    if (window.turnstile && widgetId !== null && !editorClosed) window.turnstile.reset(widgetId);
  };
  const waitForToken = (ms) => (token ? Promise.resolve(token) : new Promise((resolve) => {
    tokenWaiters.push(resolve);
    setTimeout(() => resolve(token), ms);
  }));

  const editor = openEmacs({
    name: 'guestbook.txt',
    text: TEMPLATE,
    mode: 'Text',
    submitLabel: 'send',
    caret: NAME_CARET,
    widget,
    onSubmit: async ({ text, message, exit }) => {
      if (sending) return;
      const note = parseNote(text);
      if (!note.name) { message('Add your name after "Name:". A nickname is fine.'); return; }
      if (!note.message) { message('Write your note after "Message:".'); return; }
      // count characters the way people do (an emoji is one), same as the server
      const chars = [...note.message].length;
      if (chars > 500) { message(`That’s ${chars} characters. Keep it under 500.`); return; }
      sending = true;
      if (!token) {
        message('Checking you’re human…', { sticky: true });
        await waitForToken(8000);
        if (!token) {
          sending = false;
          message('The bot check didn’t finish. Try again in a moment?');
          return;
        }
      }
      message('Sending…', { sticky: true });
      try {
        const res = await fetch('/api/guestbook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...note, token }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          // stays "sending" while the thanks shows, so another C-c C-c can't send it twice
          sent = true;
          message(data.message || 'Thanks. It’ll show up once I’ve read it.', { sticky: true });
          closeTimer = setTimeout(() => exit('sent'), 1400);
          onDone({ ok: true, text: 'note sent. it’ll show up once I’ve read it.' });
        } else {
          message(data.message || 'Something went wrong. Try again?');
          freshToken();
        }
      } catch {
        message('Couldn’t reach the server. Try again?');
        // The note may have got there and only the answer been lost
        freshToken();
      } finally {
        sending = sent;
      }
    },
    onExit: () => {
      editorClosed = true;
      clearTimeout(closeTimer);
      // the bot check's widget (and its refresh timers) goes with the editor
      try {
        if (widgetId !== null) window.turnstile?.remove(widgetId);
      } catch { /* cleanup never blocks closing the editor */ }
      onExit();
    },
  });
  if (!editor) {
    onDone({ ok: false, text: 'an editor is already open. finish there first.' });
    return;
  }

  try {
    const turnstile = await loadTurnstile();
    if (editorClosed) return; // closed while the script was loading
    widgetId = turnstile.render(widget, {
      sitekey: config.siteKey,
      appearance: 'interaction-only',
      theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
      callback: (t) => setToken(t),
      'expired-callback': () => setToken(null),
      'error-callback': () => setToken(null),
    });
  } catch {
    editor.message('Couldn’t load the bot check. Refresh and try again?', { sticky: true });
  }
}
