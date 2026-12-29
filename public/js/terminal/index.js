// ─── Terminal: wires the pieces together ───
//
//   state.js      where you are, your variables
//   router.js     where output goes (screen, or the next stage of a pipe)
//   commands/     the command handlers, by theme
//   executor.js   runs a typed line: history expansion, ; && ||, pipes, $?
//   input.js      the input line: keys, caret, Ctrl+R, Tab, hints
//   shell.js, fs.js, history.js, completer.js, output.js, editor.js: the building blocks

import { ALL_COMMANDS } from './commands.js';
import { createHistory } from './history.js';
import { createOutput } from './output.js';
import { HOME, displayPath } from './fs.js';
import { FILTERS } from './shell.js';
import { createShellState } from './state.js';
import { createRouter } from './router.js';
import { createHandlers } from './commands/index.js';
import { createExecutor } from './executor.js';
import { createInput } from './input.js';
import { isMatrixActive, stopMatrix } from '../matrix.js';
import { fetchJSON } from '../dom.js';

// Used until data/fortunes.json loads (or if it can't)
const DEFAULT_FORTUNES = [
  'the best time to start was yesterday. the second best time is now.',
  'fortune favors the bold.',
  'have you tried turning it off and on again?',
];

// away: not on the home page, so a cd has no section to scroll to (js/inline-terminal.js).
// idea: git works on a small repo of the visitor's own, as on /connect.
// box: the terminal's element. A page can have two
export function initTerminal({ away = false, idea = false, box = document.getElementById('terminal') } = {}) {
  const find = (selector) => box?.querySelector(selector) ?? null;
  const [typedEl, typedAfterEl] = box?.querySelectorAll('.terminal-typed') ?? [];
  const els = {
    terminalEl: box,
    historyEl: find('.terminal-history'),
    typedEl,
    typedAfterEl,
    caretEl: find('.cursor'),
    inputEl: find('.terminal-hidden-input'),
    promptEl: find('.terminal-input-line .terminal-prompt'),
    inputLine: find('.terminal-input-line'),
  };
  if (!els.terminalEl || !els.inputEl) return null;

  const sh = createShellState();
  const promptText = () => (away && sh.cwd === HOME ? '$' : `${displayPath(sh.cwd)} $`);
  const base = createOutput(els.historyEl);
  // The lines the page has typed in the window on /connect
  const history = createHistory(idea ? ['git push -u origin with-mubbie', 'git commit -m "half works, ship it"', 'git checkout -b with-mubbie'] : []);
  const router = createRouter(base);

  let fortunes = DEFAULT_FORTUNES;
  fetchJSON('/data/fortunes.json').then((data) => { fortunes = data; }).catch(() => {});

  const handlers = createHandlers({
    away,
    idea,
    box,
    out: router.out,
    sh,
    history,
    getFortunes: () => fortunes,
    focusInput: () => els.inputEl.focus(),
  });

  // Everything Tab, "did you mean", man and which know as a command name
  const commandNames = [...new Set([...ALL_COMMANDS, ...Object.keys(FILTERS)])].sort();

  const run = createExecutor({ router, handlers, sh, history, base, promptText, commandNames });

  const input = createInput({
    els,
    history,
    base,
    promptText,
    getCompletionContext: () => ({ cwd: sh.cwd, commands: commandNames, git: handlers.git.complete }),
    onSubmit: run,
    onInterrupt(typed) {
      base.cancelPending();
      if (isMatrixActive()) stopMatrix();
      base.addLine(promptText(), `${typed}^C`, null);
      sh.env['?'] = '130';
    },
  });
  // the terminal loads after the page; this marks it ready for input (tests wait for it)
  els.terminalEl.dataset.ready = 'true';

  return {
    // run a command as if typed (the drawer's shortcut buttons)
    run(line) {
      // a new button press interrupts whatever is still animating
      base.cancelPending();
      if (isMatrixActive()) stopMatrix();
      history.reset();
      const done = run(line);
      input.updatePrompt();
      // a cd after a network command changes the prompt later
      done?.then(input.updatePrompt);
    },
    // stop anything still animating when the drawer closes
    stop: () => base.cancelPending(),
  };
}
