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
  return Array.isArray(notes) ? notes.filter((n) => typeof n?.message === 'string' && n.message.trim()) : [];
}

export function formatDate(iso) {
  const day = new Date(iso);
  return Number.isNaN(day.getTime()) ? '' : day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase();
}

export const byline = (n) => [n.name, formatDate(n.createdAt)].filter(Boolean).join(', ');

// A note as the editor shows it
const shown = (n) => ({ text: n.message, by: byline(n) });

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
  const yes = ready(() => { here = true; });
  const stillHere = () => {
    here = false;
    yes();
    return here;
  };
  // What others wrote goes in a window of its own above. It never holds up the page: notes
  // that take longer than a moment come in once they're here, and none is fine too
  const notes = fetchNotes().then((all) => all.map(shown)).catch(() => []);
  const config = await getConfig();
  const early = await Promise.race([notes, new Promise((resolve) => { setTimeout(resolve, 700); })]);
  if (!stillHere()) return;
  if (!config.open) {
    // Closed for signing, open for reading
    const written = early ?? await notes;
    if (!stillHere()) return;
    if (written.length && openEmacs({ name: 'guestbook.txt', text: ';; The guestbook opens for new notes soon.\n', mode: 'Text', readOnly: true, notes: written, onExit })) return;
    onDone({ ok: false, text: 'the guestbook opens soon. come back in a bit.' });
    return;
  }

  // The bot check runs when a note is sent, so nothing comes up while someone is writing. Most people
  // never see it. When it needs a click, it gets a line of its own under the question, and the note
  // goes by itself once it's answered.
  const widget = document.createElement('div');
  widget.className = 'editor-turnstile';
  let widgetId = null;
  let used = false;
  let sending = false;
  let sent = false;
  let closeTimer = null;
  let editorClosed = false;
  let settle = () => {}; // ends the check that's running: a token, or nothing when it failed

  const asking = (on) => {
    widget.parentElement?.classList.toggle('editor-asking', on);
    if (on) {
      editor.message('Are you human? Tick the box to send.', { sticky: true });
      editor.buffer.blur(); // puts a phone's keyboard away
    }
  };

  const mount = async () => {
    const turnstile = await loadTurnstile();
    if (editorClosed || widgetId !== null) return; // closed while the script was loading, or already there
    widgetId = turnstile.render(widget, {
      sitekey: config.siteKey,
      appearance: 'interaction-only',
      execution: 'execute',
      size: 'flexible',
      theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
      callback: (token) => settle(token),
      'before-interactive-callback': () => { settle.wait?.(); asking(true); },
      'after-interactive-callback': () => asking(false),
      'error-callback': () => { settle(null); },
      'timeout-callback': () => settle(null),
    });
  };

  // A token for one note. Someone ticking the box can take as long as they like
  const getToken = async () => {
    await mount();
    if (editorClosed) return null;
    const token = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 12000);
      settle = Object.assign((t) => { clearTimeout(timer); resolve(t); }, { wait: () => clearTimeout(timer) });
      if (used) window.turnstile.reset(widgetId); // a token works once
      used = true;
      window.turnstile.execute(widgetId);
    });
    asking(false);
    return token;
  };

  const editor = openEmacs({
    name: 'guestbook.txt',
    text: TEMPLATE,
    mode: 'Text',
    submitLabel: 'send',
    caret: NAME_CARET,
    widget,
    notes: early,
    onSubmit: async ({ text, message, exit }) => {
      if (sending) return;
      const note = parseNote(text);
      if (!note.name) { message('Add your name after "Name:". A nickname is fine.'); return; }
      if (!note.message) { message('Write your note after "Message:".'); return; }
      // count characters the way people do (an emoji is one), same as the server
      const chars = [...note.message].length;
      if (chars > 500) { message(`That’s ${chars} characters. Keep it under 500.`); return; }
      sending = true;
      message('Checking you’re human…', { sticky: true });
      // What's sent is what was there when they sent it
      editor.buffer.readOnly = true;
      const token = await getToken().catch(() => null);
      if (editorClosed) return;
      editor.buffer.readOnly = false;
      if (!token) {
        sending = false;
        message('The bot check didn’t finish. Try again in a moment?');
        return;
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
        }
      } catch {
        message('Couldn’t reach the server. Try again?');
      } finally {
        sending = sent;
      }
    },
    onExit: () => {
      editorClosed = true;
      clearTimeout(closeTimer);
      settle(null);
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

  if (!early) notes.then((late) => editor.showNotes(late));

  // Ready before the note is, so sending doesn't wait for it to load
  mount().catch(() => { if (!editorClosed) editor.message('Couldn’t load the bot check. Sending will try it again.', { sticky: true }); });
}
