// ─── Terminal DOM output helpers ───

import { safeUrl } from './args.js';
import { externalLinks } from '../util.js';

// getPrompt: the live prompt ("~/mubbie/races $"). A prompt argument of '$' means
// "use the live prompt"; any other string is printed as-is (the prompt a line was typed at).
export function createOutput(historyEl, getPrompt = () => '~/mubbie $') {
  // Timers for multi-step animations (sudo, coffee, ssh…), cancelled by clear(). Each keeps
  // what to do if that happens, if anything
  const pending = new Map();
  // Bumped by Ctrl+C and clear, so a network reply that lands afterwards is dropped
  let generation = 0;
  // The welcome line and its suggestions come back after clear
  const intro = historyEl.querySelector('.intro')?.cloneNode(true);

  function later(fn, delay, cancelled) {
    const id = setTimeout(() => {
      pending.delete(id);
      fn();
    }, delay);
    pending.set(id, cancelled);
  }
  // The line of the command that's running. Its answer is read from the top, so once the
  // answer is taller than the screen, the command stays at the top instead of scrolling past.
  let asked = null;
  // While there's more below, the last line fades instead of being cut in half (terminal.css)
  const markMore = () => historyEl.toggleAttribute('data-more', historyEl.scrollHeight - historyEl.clientHeight - historyEl.scrollTop > 4);
  historyEl.addEventListener('scroll', markMore, { passive: true });
  function scrollToBottom() {
    const end = historyEl.scrollHeight - historyEl.clientHeight;
    const top = asked?.isConnected ? historyEl.scrollTop + asked.getBoundingClientRect().top - historyEl.getBoundingClientRect().top : end;
    historyEl.scrollTop = Math.min(end, top);
    markMore();
  }

  // Returns the output element (or null), e.g. for sl to animate its train
  function addLine(prompt, cmd, output, isError) {
    let outSpan = null;
    if (prompt !== null) {
      const line = document.createElement('div');
      line.className = 'terminal-history-line';
      const promptSpan = document.createElement('span');
      promptSpan.className = 'terminal-prompt';
      promptSpan.textContent = `${prompt === '$' ? getPrompt() : prompt} `;
      const cmdSpan = document.createElement('span');
      cmdSpan.className = 'terminal-cmd';
      cmdSpan.textContent = cmd;
      line.appendChild(promptSpan);
      line.appendChild(cmdSpan);
      historyEl.appendChild(line);
      asked = line;
    }

    if (output != null) {
      const outLine = document.createElement('div');
      outLine.className = 'terminal-history-line';
      outSpan = document.createElement('span');
      outSpan.className = isError ? 'terminal-error' : 'terminal-output';
      outSpan.textContent = output;
      outLine.appendChild(outSpan);
      historyEl.appendChild(outLine);
    }

    scrollToBottom();
    return outSpan;
  }

  function addOk(text) {
    const line = document.createElement('div');
    line.className = 'terminal-history-line';
    const span = document.createElement('span');
    span.className = 'terminal-ok';
    span.textContent = text;
    line.appendChild(span);
    historyEl.appendChild(line);
    scrollToBottom();
  }

  function addHelpTable(helpItems) {
    const table = document.createElement('div');
    table.className = 'terminal-history-line terminal-help-table';

    helpItems.forEach((h) => {
      if (h.h) {
        const head = document.createElement('div');
        head.className = 'terminal-help-head';
        head.textContent = h.h;
        table.appendChild(head);
        return;
      }
      const row = document.createElement('div');
      row.className = 'terminal-help-row';
      const cmd = document.createElement('span');
      cmd.className = 'terminal-help-cmd';
      cmd.textContent = h.c;
      const desc = document.createElement('span');
      desc.className = 'terminal-help-desc';
      desc.textContent = h.d;
      row.append(cmd, desc);
      table.appendChild(row);
    });
    // static markup only
    const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    table.insertAdjacentHTML('beforeend', isTouch
      ? '<div class="terminal-help-hint">tap the prompt, type a command, and hit enter.</div>'
      : '<div class="terminal-help-hint"><span data-keys>press <kbd>/</kbd> from anywhere to jump here. </span><kbd>Tab</kbd> to autocomplete. <kbd>↑</kbd><kbd>↓</kbd> for history.</div>');
    historyEl.appendChild(table);
    // The list is long, so start at its top, with the "$ help" line above it, not at its end
    const start = table.previousElementSibling ?? table;
    historyEl.scrollTop += start.getBoundingClientRect().top - historyEl.getBoundingClientRect().top;
    markMore();
  }

  function addImage(src, alt, href) {
    const line = document.createElement('div');
    line.className = 'terminal-history-line';
    const img = document.createElement('img');
    img.className = 'terminal-image';
    img.src = src;
    img.alt = alt || '';
    if (alt) img.title = alt;
    img.loading = 'lazy';
    if (href) {
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.appendChild(img);
      line.appendChild(link);
    } else {
      line.appendChild(img);
    }
    externalLinks(line);
    historyEl.appendChild(line);
    img.onload = scrollToBottom;
    scrollToBottom();
  }

  // Something drawn for one command, like the receipt
  function addNode(node) {
    historyEl.appendChild(node);
    scrollToBottom();
  }

  function addLink(text, href) {
    const line = document.createElement('div');
    line.className = 'terminal-history-line';
    const link = document.createElement('a');
    link.className = 'terminal-ok';
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = text;
    line.appendChild(link);
    externalLinks(line);
    historyEl.appendChild(line);
    scrollToBottom();
  }

  // One line of text and links, after an arrow: ['docs at ', { text, href }].
  // Pages on this site and emails to me open from the same tab, everything else in a new one.
  function addLinks(parts) {
    const line = document.createElement('div');
    line.className = 'terminal-history-line';
    const span = document.createElement('span');
    span.className = 'terminal-output';
    span.append('→ ');
    for (const part of parts) {
      // a link we wouldn't open (javascript:, http:) shows as plain text
      const mail = typeof part !== 'string' && part.href.startsWith('mailto:hi@mubbie.dev?');
      const href = typeof part === 'string' ? null : mail ? part.href : safeUrl(part.href);
      if (!href) {
        span.append(typeof part === 'string' ? part : part.text);
        continue;
      }
      const link = document.createElement('a');
      link.className = 'terminal-ok';
      link.href = href;
      if (!mail && new URL(href, location.href).origin !== location.origin) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      link.textContent = part.text;
      if (part.opened) link.addEventListener('click', part.opened);
      span.appendChild(link);
    }
    line.appendChild(span);
    externalLinks(line);
    historyEl.appendChild(line);
    scrollToBottom();
  }

  // Ctrl+C: stop running animations but keep what's on screen
  function cancelPending() {
    generation++;
    const stopped = [...pending];
    pending.clear();
    for (const [id, cancelled] of stopped) { clearTimeout(id); cancelled?.(); }
  }

  // Clears the screen only. Saved commands stay until history -c.
  function clear() {
    cancelPending();
    // a focused suggestion is about to go, so keep focus in the log instead of the page
    const hadFocus = historyEl.contains(document.activeElement) && document.activeElement !== historyEl;
    historyEl.replaceChildren(...(intro ? [intro.cloneNode(true)] : []));
    if (hadFocus) historyEl.focus({ preventScroll: true });
    markMore();
  }

  return { addLine, addOk, addHelpTable, addImage, addNode, follow: scrollToBottom, addLink, addLinks, later, cancelPending, clear, generation: () => generation };
}
