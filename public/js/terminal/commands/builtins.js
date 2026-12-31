// ─── Shell builtins: help, echo, env, export, which, history, man, theme, … ───

import { HELP_ITEMS, HELP_SHORT, ALIASES, MAN_PAGES, COMMAND_DEFS, FILES } from '../commands.js';
import { GIT_THERE } from './your-idea.js';
import { FILTERS, unquote } from '../shell.js';
import { lookup, rejectFlags } from '../args.js';
import { applyTheme, toggleTheme, setThemePreference, useSystemTheme } from '../../theme.js';
import { setShortcuts, shortcutsOn } from '../../util.js';

const READ_ONLY_VARS = ['PWD', 'HOME', 'USER'];
const MAX_VAR_LENGTH = 10000; // $A$A doubling would otherwise grow until the tab freezes

// `which` answers for names that aren't plain commands
const WHICH_SPECIAL = {
  ll: 'll: aliased to ls -l',
  la: 'la: aliased to ls -a',
  vim: '/usr/bin/vim (are you sure? try emacs)',
  vi: 'vi: aliased to vim',
  emacs: '/usr/bin/emacs',
  nano: '/usr/bin/nano',
};

export function builtinCommands({ out, sh, history, getFortunes, has, idea }) {
  function printEnv(trimmed) {
    const shown = Object.entries(sh.env).filter(([k]) => k !== '?').sort(([a], [b]) => a.localeCompare(b));
    out.addLine('$', trimmed, shown.map(([k, v]) => `${k}=${v}`).join('\n'));
  }

  // The joke stays as a farewell, then the drawer closes (not from inside a pipe)
  const exitMessage = (trimmed) => {
    out.addLine('$', trimmed, null);
    out.addLine(null, null, 'bye for now.');
    if (out.live) document.dispatchEvent(new CustomEvent('terminal:close'));
  };

  return {
    help(trimmed, arg) {
      out.addLine('$', trimmed, null);
      const items = arg.trim() === 'all' ? HELP_ITEMS : HELP_SHORT;
      out.addHelpTable(idea ? items.map((h) => (h.c === 'git log' ? { c: GIT_THERE.usage, d: GIT_THERE.help } : h)) : items);
    },

    about(trimmed) {
      out.addLine('$', trimmed, FILES['about.txt']);
    },

    whoami(trimmed) {
      out.addLine('$', trimmed, 'mubbie idoko');
    },

    clear() {
      out.clear();
    },

    date(trimmed) {
      out.addLine('$', trimmed, new Date().toString());
    },

    uptime(trimmed) {
      // time since the page started loading, not since this code arrived
      const elapsed = performance.now();
      const seconds = Math.floor(elapsed / 1000);
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const parts = [h && `${h}h`, m && `${m}m`, `${seconds % 60}s`].filter(Boolean);
      out.addLine('$', trimmed, `up ${parts.join(' ')}, since ${new Date(Date.now() - elapsed).toLocaleTimeString('en-GB', { hourCycle: 'h23' })}`);
    },

    random(trimmed) {
      const fortunes = getFortunes();
      out.addLine('$', trimmed, fortunes[Math.floor(Math.random() * fortunes.length)]);
    },

    echo(trimmed, arg) {
      out.addLine('$', trimmed, unquote(arg || ''));
    },

    env: printEnv,

    export(trimmed, arg) {
      const text = arg.trim();
      if (!text) {
        printEnv(trimmed);
        return;
      }
      const m = /^([A-Za-z_]\w*)=(.*)$/.exec(text);
      if (!m) {
        out.addLine('$', trimmed, `export: not valid: ${text}. usage: export NAME=value`, true);
        return;
      }
      if (READ_ONLY_VARS.includes(m[1])) {
        out.addLine('$', trimmed, `export: ${m[1]}: read-only variable (nice try)`, true);
        return;
      }
      const value = unquote(m[2]);
      if (value.length > MAX_VAR_LENGTH) {
        out.addLine('$', trimmed, `export: ${m[1]}: value too long (max ${MAX_VAR_LENGTH} characters)`, true);
        return;
      }
      sh.env[m[1]] = value;
      out.addLine('$', trimmed, null);
    },

    which(trimmed, arg) {
      const name = arg.trim().toLowerCase();
      if (!name) out.addLine('$', trimmed, 'usage: which <command>', true);
      else if (Object.hasOwn(WHICH_SPECIAL, name)) out.addLine('$', trimmed, WHICH_SPECIAL[name]);
      else if (Object.hasOwn(ALIASES, name)) out.addLine('$', trimmed, `${name}: aliased to ${ALIASES[name]}`);
      else if (Object.hasOwn(FILTERS, name)) out.addLine('$', trimmed, `/usr/bin/${name}`);
      else if (has(name)) out.addLine('$', trimmed, `/usr/local/bin/${name}`);
      else out.addLine('$', trimmed, `${name} not found`, true);
    },

    history(trimmed, arg) {
      if (arg.trim() === '-c') {
        history.clear();
        out.addLine('$', trimmed, null);
        return;
      }
      const all = history.getAll();
      if (!all.length) {
        out.addLine('$', trimmed, 'no commands in history yet');
        return;
      }
      // entries are newest-first; print oldest → newest like a real shell
      const recent = all.slice(0, 20).reverse();
      const start = all.length - recent.length + 1;
      out.addLine('$', trimmed, null);
      recent.forEach((h, i) => out.addLine(null, null, `  ${String(start + i).padStart(3)}  ${h}`));
    },

    man(trimmed, arg) {
      const target = rejectFlags(out, trimmed, 'man', arg);
      if (target === null) return;
      if (!target) {
        out.addLine('$', trimmed, 'what manual page do you want? usage: man <command>', true);
        return;
      }
      const resolved = lookup(ALIASES, target.toLowerCase()) || target.toLowerCase();
      const there = idea && resolved === 'git' ? GIT_THERE : null;
      const page = lookup(MAN_PAGES, resolved);
      if (!page) {
        out.addLine('$', trimmed, `no manual entry for '${target}'`, true);
        return;
      }
      if (there) {
        out.addLine('$', trimmed, `git · ${there.help}\n\n${there.page}`);
        return;
      }
      const def = COMMAND_DEFS.find((c) => c.name === resolved);
      out.addLine('$', trimmed, null);
      out.addLine(null, null, `NAME\n    ${resolved}${def?.help ? ` · ${def.help}` : ''}`);
      out.addLine(null, null, `\nSYNOPSIS\n    ${def?.usage || resolved}`);
      out.addLine(null, null, `\nDESCRIPTION\n    ${page.replace(/\n(?=[^\n])/g, '\n  ')}`);
    },

    theme(trimmed, arg) {
      const target = rejectFlags(out, trimmed, 'theme', arg);
      if (target === null) return;
      const lower = target.toLowerCase();
      if (lower === 'dark' || lower === 'light') {
        setThemePreference(lower);
        applyTheme(lower);
        out.addLine('$', trimmed, null);
        out.addOk(`theme: ${lower}`);
      } else if (lower === 'default' || lower === 'system' || lower === 'auto') {
        const theme = useSystemTheme();
        out.addLine('$', trimmed, null);
        out.addOk(`theme: default (${theme}, following your device)`);
      } else if (!target) {
        const next = toggleTheme();
        out.addLine('$', trimmed, null);
        out.addOk(`theme: ${next}`);
      } else {
        out.addLine('$', trimmed, `theme: unknown value '${target}'. use dark, light or default`, true);
      }
    },

    shortcuts(trimmed, arg) {
      const target = rejectFlags(out, trimmed, 'shortcuts', arg);
      if (target === null) return;
      const lower = target.toLowerCase();
      if (lower && lower !== 'on' && lower !== 'off') {
        out.addLine('$', trimmed, `shortcuts: unknown value '${target}'. use on or off`, true);
        return;
      }
      if (lower) setShortcuts(lower);
      out.addLine('$', trimmed, null);
      out.addOk(`shortcuts: ${shortcutsOn() ? 'on' : 'off'}`);
    },

    true(trimmed) {
      out.addLine('$', trimmed, null);
    },

    false(trimmed) {
      out.addLine('$', trimmed, null);
      sh.lastFailed = true;
    },

    exit: exitMessage,
    quit: exitMessage,
  };
}
