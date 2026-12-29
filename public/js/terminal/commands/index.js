// ─── Every command handler, by name ───
//
// A handler is (trimmed, arg) => void: `trimmed` is the command as typed (echoed above its
// output), `arg` is everything after the command name. Handlers print through deps.out and
// mark failure with deps.sh.lastFailed (or by printing an error). One whose output arrives
// later returns a promise, and the next command in a chain waits for it.

import { fileCommands } from './files.js';
import { searchCommands } from './search.js';
import { builtinCommands } from './builtins.js';
import { webCommands } from './web.js';
import { editorCommands } from './editors.js';
import { funCommands } from './fun.js';
import { makeCommands } from './make.js';
import { gitCommands } from './git.js';
import { yourIdea } from './your-idea.js';
import { meCommands, ME_NETWORK_COMMANDS } from './me.js';
import { NETWORK_COMMANDS as WEB_NETWORK_COMMANDS } from './web.js';

// Commands whose output arrives over the network, so they can't feed a pipe
export const NETWORK_COMMANDS = new Set([...WEB_NETWORK_COMMANDS, ...ME_NETWORK_COMMANDS]);

// deps: { out, sh, history, getFortunes, focusInput }
export function createHandlers(deps) {
  const handlers = {};
  const has = (name) => Object.hasOwn(handlers, name);
  const all = { ...deps, has };
  Object.assign(
    handlers,
    fileCommands(all),
    searchCommands(all),
    builtinCommands(all),
    webCommands(all),
    editorCommands(all),
    funCommands(all),
    makeCommands(all),
    deps.idea ? yourIdea({ ...all, onBranch: (name) => { const title = deps.box.querySelector('.bar span'); if (title) title.textContent = `~/your-idea (${name})`; } }) : gitCommands(all),
    meCommands(all),
  );
  return handlers;
}
