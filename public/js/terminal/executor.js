// ─── Running a typed line: history expansion, ; && || sequencing, pipes, exit status ───

import { ALIASES } from './commands.js';
import { parseLine, syntaxError, expandHistory, expandVars, FILTERS, suggest } from './shell.js';
import { NETWORK_COMMANDS } from './commands/index.js';

// Aliases that carry flags, like a real shell's ll / la
const ALIAS_ARGS = { ll: '-l', la: '-a' };
const MAX_SAVED_LINE = 2000; // longer lines run but aren't kept in history

// Split "ls -l races" into a command name (aliases resolved) and its argument string
function splitCommand(stage) {
  const text = stage.trim();
  const word = text.split(/\s+/)[0];
  const lower = word.toLowerCase();
  let arg = text.slice(word.length).trim();
  if (Object.hasOwn(ALIAS_ARGS, lower)) arg = `${ALIAS_ARGS[lower]} ${arg}`.trim();
  const name = Object.hasOwn(ALIASES, lower) ? ALIASES[lower] : lower;
  return { name, arg, text };
}

export function createExecutor({ router, handlers, sh, history, base, promptText, commandNames }) {
  const { out, runner, capture, withCurrent } = router;

  // Returns what the handler returns: a promise when its output arrives later
  function runHandler(name, text, arg, ctx) {
    if (Object.hasOwn(handlers, name)) return handlers[name](text, arg);
    const guess = suggest(name, commandNames);
    out.addLine('$', text, `command not found: ${name}.${guess ? ` did you mean ${guess}?` : " try 'help'"}`, true);
    ctx.notFound = true;
    return undefined;
  }

  // Run one pipeline; returns its exit status (0 ok, 1 error, 127 not found).
  // Like bash, the status is the last stage's. A network command makes it a promise of one.
  function runPipeline(stages, ctx) {
    ctx.failed = false;
    ctx.notFound = false;
    let stdin = null;

    for (let i = 0; i < stages.length; i++) {
      const isLast = i === stages.length - 1;
      const { name, arg, text } = splitCommand(expandVars(stages[i], sh.env));
      sh.lastFailed = false;

      // A filter reading the previous command's output
      if (stdin !== null && (Object.hasOwn(FILTERS, name) || (name === 'cat' && !arg))) {
        const result = name === 'cat' ? { lines: stdin } : FILTERS[name](stdin, arg ? arg.split(/\s+/) : []);
        if (result.error) {
          withCurrent(runner(ctx), () => out.addLine('$', text, `${name}: ${result.error}`, true));
          return 1;
        }
        if (isLast) {
          withCurrent(runner(ctx), () => out.addLine('$', text, result.lines.length ? result.lines.join('\n') : null));
          return result.failed ? 1 : 0;
        }
        stdin = result.lines;
        continue;
      }

      if (!isLast) {
        if (NETWORK_COMMANDS.has(name)) {
          withCurrent(runner(ctx), () => out.addLine('$', text, `${name}: its output arrives over the network and can't be piped`, true));
          return 1;
        }
        const cap = capture(ctx);
        withCurrent(cap, () => runHandler(name, text, arg, ctx));
        if (ctx.notFound) return 127;
        stdin = cap.lines;
        continue;
      }

      // Last stage, a regular command (it ignores any piped input, like echo does)
      ctx.failed = false;
      const pending = withCurrent(runner(ctx), () => runHandler(name, text, arg, ctx));
      // Wait for a network reply before && or || look at the status
      if (pending && typeof pending.then === 'function') {
        const generation = base.generation();
        return Promise.resolve(pending).catch(() => { ctx.failed = true; }).then(() => {
          // Ctrl+C, clear or closing the drawer dropped the reply: stop the chain
          if (base.generation() !== generation) ctx.interrupted = true;
          return status(ctx);
        });
      }
    }
    return status(ctx);
  }

  function status(ctx) {
    if (ctx.notFound) return 127;
    return ctx.failed || sh.lastFailed ? 1 : 0;
  }

  // Run what the user typed. Lines that didn't run (blank, failed !-expansion) aren't saved.
  // Without network commands it all happens before this returns; with them it returns a
  // promise that settles when the chain is done.
  return function run(rawInput) {
    // An iPhone turns "quotes" and --flags into curly ones and dashes
    const typed = rawInput.trim().replace(/[“”„]/g, '"').replace(/(^|\s)[—–](?=[a-z](?:\s|$))/gi, '$1-').replace(/(^|\s)[—–](?=[a-z])/gi, '$1--')
      .replace(/(^|[\s=])‘((?:[^’]|’(?=\w))*)’(?=$|[\s;|&])/g, "$1'$2'"); // an apostrophe, as in it’s, stays
    if (!typed) return;
    const prompt = promptText();

    // !! / !n / !prefix, before anything else (like bash)
    const expansion = expandHistory(typed, history.getAll());
    if (expansion.error) {
      base.addLine(prompt, typed, expansion.error, true);
      sh.env['?'] = '1';
      return;
    }
    const { line } = expansion;
    if (line.length <= MAX_SAVED_LINE) history.push(line);

    const bad = syntaxError(line);
    if (bad) {
      base.addLine(prompt, line, bad, true);
      sh.env['?'] = '2';
      return;
    }

    // the echoed line is what actually ran
    const ctx = { prompt, line, echoed: false, interrupted: false };
    const pipelines = parseLine(line);
    let last = 0;

    // Runs pipelines from i on; stops to wait when one returns a promise
    const next = (i) => {
      for (; i < pipelines.length; i++) {
        const pipeline = pipelines[i];
        if (i > 0 && pipeline.op === '&&' && last !== 0) continue;
        if (i > 0 && pipeline.op === '||' && last === 0) continue;
        const result = runPipeline(pipeline.stages, ctx);
        if (typeof result === 'number') {
          settle(result);
          continue;
        }
        const after = i + 1;
        return result.then((code) => {
          if (ctx.interrupted) {
            sh.env['?'] = '130';
            return undefined;
          }
          settle(code);
          return next(after);
        });
      }
      // cd, export… print nothing, but the line still shows on screen
      if (!ctx.echoed) base.addLine(prompt, line, null);
      return undefined;
    };
    // $? is updated after every pipeline, so "nope; echo $?" prints 127
    const settle = (code) => {
      last = code;
      sh.env['?'] = String(code);
    };
    return next(0);
  };
}
