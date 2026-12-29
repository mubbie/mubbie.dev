// ─── The input line: prompt, drawn caret, keys, Ctrl+R search, Tab ───

import { tabComplete } from './completer.js';

// els: { terminalEl, historyEl, inputEl, typedEl, typedAfterEl, promptEl, inputLine }
// onSubmit(line) runs Enter's line; onInterrupt(typed) handles Ctrl+C.
export function createInput({ els, history, base, promptText, getCompletionContext, onSubmit, onInterrupt }) {
  const { inputEl, historyEl, typedEl, typedAfterEl, caretEl, promptEl, inputLine } = els;
  let search = null; // { query, index, original } while in Ctrl+R mode
  let lastTab = null;

  function updatePrompt() {
    if (promptEl) promptEl.textContent = search ? `(reverse-i-search)\`${search.query}': ` : `${promptText()} `;
  }

  // Draw the typed text with the caret where the input's cursor really is
  function render() {
    if (search) {
      typedEl.textContent = search.index >= 0 ? history.get(search.index) : '';
      if (typedAfterEl) typedAfterEl.textContent = '';
      return;
    }
    const { value } = inputEl;
    const caret = typedAfterEl ? (inputEl.selectionStart ?? value.length) : value.length;
    typedEl.textContent = value.slice(0, caret);
    if (typedAfterEl) typedAfterEl.textContent = value.slice(caret);
  }

  // A line longer than its box scrolls, so the caret stays in view while you type
  function showCaret() {
    if (document.activeElement !== inputEl || !inputEl.value) return;
    requestAnimationFrame(() => caretEl?.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
  }

  // The letter under the pointer. The invisible input lays its text out on one row and the drawn line
  // wraps, so the browser's own guess lands somewhere else
  function letterAt({ clientX, clientY }) {
    inputEl.style.pointerEvents = 'none';
    const at = document.caretPositionFromPoint?.(clientX, clientY) ?? document.caretRangeFromPoint?.(clientX, clientY);
    inputEl.style.pointerEvents = '';
    const node = at?.offsetNode ?? at?.startContainer;
    const n = at?.offset ?? at?.startOffset ?? 0;
    const inText = node?.nodeType === Node.TEXT_NODE;
    if (promptEl?.contains(node)) return 0;
    if (typedEl.contains(node)) return inText || !n ? n : typedEl.textContent.length;
    if (typedAfterEl?.contains(node)) return typedEl.textContent.length + (inText || !n ? n : typedAfterEl.textContent.length);
    return caretEl?.contains(node) ? typedEl.textContent.length : inputEl.value.length;
  }

  function setInput(value, caret = value.length) {
    inputEl.value = value;
    inputEl.setSelectionRange(caret, caret);
    render();
    showCaret();
  }

  function startSearch() {
    search = { query: '', index: -1, original: inputEl.value };
    inputEl.value = '';
    updatePrompt();
    render();
  }

  function endSearch(accept) {
    if (!search) return;
    const match = search.index >= 0 ? history.get(search.index) : null;
    const value = accept && match ? match : search.original;
    search = null;
    updatePrompt();
    setInput(value);
  }

  function submit(line) {
    history.reset(); // Up starts from the newest entry again, whatever happened to this line
    setInput('');
    const done = onSubmit(line);
    updatePrompt();
    // a cd after a network command changes the prompt later
    done?.then(updatePrompt);
  }

  // Ctrl+C: abandon the line (and stop anything running), like a real terminal
  function interrupt() {
    const typed = search ? '' : inputEl.value;
    search = null;
    history.reset();
    onInterrupt(typed);
    setInput('');
    updatePrompt();
  }

  // Tab: complete the word at the caret; a second Tab with nothing new to add lists the options.
  // Returns false when there's nothing to do, so Tab moves focus as usual.
  function complete() {
    const { value } = inputEl;
    const caret = inputEl.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const result = tabComplete(before, getCompletionContext());
    if (!result) return false;
    if (result.value !== before) {
      // text after the caret stays, without doubling the space a completed command adds
      const after = value.slice(caret);
      const rest = result.value.endsWith(' ') && after.startsWith(' ') ? after.slice(1) : after;
      setInput(result.value + rest, result.value.length);
      lastTab = null;
      return true;
    }
    if (result.candidates.length < 2) return false;
    if (lastTab === value) {
      base.addLine(promptText(), value, result.candidates.map((c) => c.replace(/^.*\/(?=.)/, '')).join('  '));
      lastTab = null;
    } else {
      lastTab = value;
    }
    return true;
  }

  function onSearchKey(e, ctrl, key) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const match = search.index >= 0 ? history.get(search.index) : '';
      // nothing found: give back what was typed before searching
      if (!match) {
        endSearch(false);
        return;
      }
      search = null;
      submit(match);
    } else if (ctrl && key === 'r') {
      e.preventDefault();
      const next = history.search(search.query, search.index);
      if (next >= 0) search.index = next;
      render();
    } else if (e.key === 'Escape' || (ctrl && key === 'g')) {
      e.preventDefault();
      endSearch(false);
    } else if (ctrl && key === 'c') {
      e.preventDefault();
      interrupt();
    } else if (ctrl && key === 'l') {
      e.preventDefault();
      base.clear();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.key) || (ctrl && (key === 'a' || key === 'e'))) {
      e.preventDefault();
      endSearch(true);
    }
  }

  function onKey(e) {
    // IME composition (e.g. Japanese input) owns Enter until it's done
    if (e.isComposing) return;
    // Shift+Tab moves focus out, like everywhere else
    if (e.key === 'Tab' && e.shiftKey) return;
    if (e.shiftKey && (e.key === 'PageUp' || e.key === 'PageDown')) {
      e.preventDefault();
      historyEl.scrollBy({ top: historyEl.clientHeight * (e.key === 'PageUp' ? -0.9 : 0.9), behavior: 'instant' });
      return;
    }
    if (e.key !== 'Tab') lastTab = null;
    const ctrl = e.ctrlKey && !e.metaKey && !e.altKey;
    const key = (e.key || '').toLowerCase();

    if (search) {
      onSearchKey(e, ctrl, key);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      submit(inputEl.value);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const val = history.up(inputEl.value);
      if (val !== null) setInput(val);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const val = history.down();
      if (val !== null) setInput(val);
    } else if (e.key === 'Tab') {
      // With something typed it stays, as in a shell. Shift+Tab, or Tab on an empty line, leaves
      if (complete() || inputEl.value) e.preventDefault();
    } else if (ctrl && key === 'l') {
      e.preventDefault();
      base.clear();
    } else if (ctrl && key === 'c') {
      // with text selected, Ctrl+C is copy; otherwise it's interrupt
      if (inputEl.selectionStart !== inputEl.selectionEnd) return;
      e.preventDefault();
      interrupt();
    } else if (ctrl && key === 'r') {
      e.preventDefault();
      startSearch();
    } else if (ctrl && key === 'a') {
      e.preventDefault();
      setInput(inputEl.value, 0);
    } else if (ctrl && key === 'e') {
      e.preventDefault();
      setInput(inputEl.value);
    } else if (ctrl && key === 'u') {
      // delete everything before the cursor
      e.preventDefault();
      setInput(inputEl.value.slice(inputEl.selectionStart), 0);
    } else if (ctrl && key === 'k') {
      // delete everything after the cursor
      e.preventDefault();
      const caret = inputEl.selectionStart;
      setInput(inputEl.value.slice(0, caret), caret);
    } else if (ctrl && key === 'w') {
      // delete the word before the cursor
      e.preventDefault();
      const caret = inputEl.selectionStart;
      const before = inputEl.value.slice(0, caret).replace(/\S+\s*$/, '');
      setInput(before + inputEl.value.slice(caret), before.length);
    } else if (ctrl && key === 'd' && !inputEl.value) {
      e.preventDefault();
      base.addLine(promptText(), 'logout', 'bye for now.');
      document.dispatchEvent(new CustomEvent('terminal:close'));
    }
  }

  // A click on the input line puts the caret there. So does one on the output, unless it selects
  // text or follows a link. A finger may only be scrolling, and would bring up the keyboard
  let pressed = null;
  inputLine?.addEventListener('pointerdown', (e) => { pressed = search || e.shiftKey || e.target.closest('a') ? null : letterAt(e); });
  inputLine?.addEventListener('click', () => {
    inputEl.focus();
    // a drag or a double click has selected something
    if (pressed !== null && inputEl.selectionStart === inputEl.selectionEnd) {
      inputEl.setSelectionRange(pressed, pressed);
      render();
    }
    pressed = null;
  });
  historyEl.addEventListener('click', (e) => {
    if (e.target.closest('a, button, input') || String(getSelection()) || matchMedia('(pointer: coarse)').matches) return;
    inputEl.focus({ preventScroll: true });
  });
  // Typing over the output lands on the line. Space and the arrows still scroll, and / has its own job
  historyEl.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.length !== 1 || e.key === ' ' || e.key === '/' || e.target.closest('a, button, input')) return;
    e.stopPropagation(); // or a number would jump to a section
    inputEl.focus({ preventScroll: true });
  });
  inputEl.addEventListener('input', () => {
    if (search) {
      search.query = inputEl.value;
      search.index = history.search(search.query);
      updatePrompt();
    }
    render();
    showCaret();
  });
  // Keep the drawn caret in step with clicks and arrow keys
  ['keyup', 'click', 'select'].forEach((type) => inputEl.addEventListener(type, () => { if (!search) render(); }));
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === inputEl && !search) render();
  });
  inputEl.addEventListener('keydown', onKey);

  updatePrompt();
  render();

  return { updatePrompt, focus: () => inputEl.focus() };
}
