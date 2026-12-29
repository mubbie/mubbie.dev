// ─── git in the window on /connect: a small repo of your own ───
//
// Branches and commits are kept until the page closes. A push opens an email with them filled in,
// and nothing is sent until you press send.

const TO = 'hi@mubbie.dev';
// A mailto link much longer than this won't open everywhere
const MAX_BODY = 1200;
const MAX_ENCODED = 1800;

// What `help` and `man git` say in this window
export const GIT_THERE = {
  usage: 'git push',
  help: 'send me what you’re building',
  page: 'git checkout -b <name>    start a branch\ngit commit -m <message>   say what you did\ngit push                  write me an email\n\nNothing is sent until you press send.\nIt’s your own small repo, gone when you close the page.',
};

// "-m 'half works'" → -m, half works. Each knows whether it was in quotes, where a dash isn't a flag
const words = (text) => [...text.matchAll(/(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\]|["'\\])+/g)]
  .map(([word]) => ({
    quoted: /^["']/.test(word),
    text: word.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'|\\(.)/g, (_, a, b, c) => a?.replace(/\\(["\\$`])/g, '$1') ?? b ?? c),
  }));

// The names git won't take for a branch
const badName = (name) => !name || /[\s~^:?*[\\\p{Cc}]|\.\.|@\{|\/\/|^[-/.]|[/.]$|\.lock$/u.test(name) || name.length > 80;

function hashOf(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

export function yourIdea({ out, onBranch = () => {} }) {
  // The page has typed the first branch and its commit already. from: how many commits came with it
  const branches = new Map([
    ['main', { list: [['e41b0c2', 'an idea']], from: 0 }],
    ['with-mubbie', { list: [['e41b0c2', 'an idea'], ['7c1e9a4', 'half works, ship it']], from: 1 }],
  ]);
  const pushed = new Map(); // branch → how many commits it had at the last push
  let on = 'with-mubbie';
  let before = 'main';
  const here = () => branches.get(on);

  const go = (name) => {
    if (name === on) return;
    [before, on] = [on, name];
    onBranch(name);
  };
  const start = (name) => branches.set(name, { list: [...here().list], from: here().list.length });

  // The branch and what was done on it. Cut between letters, never in the middle of an emoji
  function draft() {
    const { list, from } = here();
    const own = on === 'with-mubbie' ? '' : ` (${on})`;
    let body = [...list.slice(from).map(([, message]) => message).join('\r\n')].slice(0, MAX_BODY);
    while (encodeURIComponent(body.join('')).length > MAX_ENCODED) body = body.slice(0, -10);
    return `mailto:${TO}?subject=${encodeURIComponent(`Here’s what I’m building${own}`)}&body=${encodeURIComponent(`${body.join('')}\r\n\r\n`)}`;
  }

  function change(line, sub, args) {
    const say = (text, bad) => out.addLine('$', line, text, bad);
    const flag = args.find((a) => /^-[bBcC]$|^--create$/.test(a));
    if (flag) {
      const name = args[args.indexOf(flag) + 1] ?? '';
      if (!name) return say(`error: switch \`${flag.replace(/^-+/, '')}' requires a value`, true);
      if (badName(name)) return say(`fatal: '${name}' is not a valid branch name`, true);
      if (branches.has(name)) return say(`fatal: a branch named '${name}' already exists`, true);
      start(name);
      go(name);
      return say(`Switched to a new branch '${name}'`);
    }
    const name = args[0] === '-' ? before : args[0];
    if (!name) return say(`usage: git ${sub} ${sub === 'switch' ? '-c' : '-b'} my-idea`, true);
    if (!branches.has(name)) return say(sub === 'switch' ? `fatal: invalid reference: ${name}` : `error: pathspec '${name}' did not match any file(s) known to git`, true);
    if (name === on) return say(`Already on '${name}'`);
    go(name);
    return say(`Switched to branch '${name}'`);
  }

  // -m "a message", -m"a message", -am, --message=. Without quotes git would take the first word
  // only, and nobody wants that here
  function messageIn(args) {
    const i = args.findIndex((a) => !a.quoted && /^-[a-z]*m|^--message(=|$)/i.test(a.text));
    if (i < 0) return '';
    const joined = args[i].text.replace(/^-[a-z]*?m|^--message=?/i, '');
    const rest = args.slice(i + 1);
    if (joined || rest[0]?.quoted) return joined || rest[0].text;
    const end = rest.findIndex((a) => !a.quoted && a.text.startsWith('-'));
    return rest.slice(0, end < 0 ? undefined : end).map((a) => a.text).join(' ');
  }

  function commit(line, args) {
    const message = messageIn(args).trim();
    if (!message) return out.addLine('$', line, 'Aborting commit due to empty commit message.', true);
    const { list } = here();
    const hash = hashOf(`${on}\n${list.length}\n${message}`);
    list.push([hash, message]);
    return out.addLine('$', line, `[${on} ${hash}] ${message}`);
  }

  function push(line) {
    if (on === 'main') return out.addLine('$', line, ' ! [rejected] main -> main (start a branch first)', true);
    const { list, from } = here();
    if (list.length === from) return out.addLine('$', line, `nothing to push on '${on}' yet`, true);
    if (pushed.get(on) === list.length) return out.addLine('$', line, 'Everything up-to-date');
    const href = draft();
    out.addLine('$', line, `To ${TO}\n${pushed.has(on) ? '   ' : ' * [new branch] '}${on} -> ${on}`);
    if (!out.live) return undefined;
    out.addLinks(['press send in ', { text: 'your email', href }, ' and I’ll see it']);
    // Opened like a tapped link, so the page stays where it is
    const link = Object.assign(document.createElement('a'), { href, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    pushed.set(on, list.length);
    return undefined;
  }

  function branch(line, args) {
    const say = (text, bad) => out.addLine('$', line, text, bad);
    const names = args.filter((a) => !a.startsWith('-'));
    const [name] = names;
    if (args.some((a) => /^-[dD]$|^--delete$/.test(a))) {
      if (!name) return say('fatal: branch name required', true);
      if (!branches.has(name)) return say(`error: branch '${name}' not found`, true);
      if (name === on) return say(`error: cannot delete branch '${name}' used by worktree at '~/your-idea'`, true);
      const [last] = branches.get(name).list.at(-1);
      branches.delete(name);
      pushed.delete(name);
      if (before === name) before = 'main';
      return say(`Deleted branch ${name} (was ${last}).`);
    }
    const move = args.some((a) => /^-[mM]$|^--move$/.test(a));
    if (!name) return move ? say('fatal: branch name required', true) : say([...branches.keys()].sort().map((b) => `${b === on ? '*' : ' '} ${b}`).join('\n'));
    const fresh = move ? names.at(-1) : name;
    if (badName(fresh)) return say(`fatal: '${fresh}' is not a valid branch name`, true);
    if (branches.has(fresh)) return say(`fatal: a branch named '${fresh}' already exists`, true);
    if (!move) {
      start(fresh);
      return say(null);
    }
    const old = names.length > 1 ? name : on;
    if (!branches.has(old)) return say(`fatal: no branch named '${old}'`, true);
    if (old === 'main') return say('main is fine as it is', true);
    branches.set(fresh, branches.get(old));
    branches.delete(old);
    pushed.delete(old);
    if (before === old) before = fresh;
    if (on === old) {
      on = fresh;
      onBranch(fresh);
    }
    return say(null);
  }

  function status(line) {
    const ahead = here().list.length - (pushed.get(on) ?? 0);
    const more = !pushed.has(on) ? '' : ahead ? `Your branch is ahead of 'origin/${on}' by ${ahead} commit${ahead === 1 ? '' : 's'}.\n` : `Your branch is up to date with 'origin/${on}'.\n`;
    return out.addLine('$', line, `On branch ${on}\n${more}nothing to commit, working tree clean`);
  }

  function log(line) {
    const rows = [...here().list].reverse();
    const shown = out.addLine('$', line, rows.map((row) => row.join(' ')).join('\n'));
    // Hashes in green, like git log on the other pages
    shown?.replaceChildren(...rows.flatMap(([hash, message], i) => [
      i ? '\n' : '', Object.assign(document.createElement('span'), { className: 'terminal-ok', textContent: hash }), ` ${message}`,
    ]));
    return shown;
  }

  const ONE_LINE = {
    init: 'Reinitialized existing Git repository in ~/your-idea/.git/',
    stash: 'No local changes to save',
    pull: 'Already up to date.',
    merge: 'Already up to date.',
    blame: 'it was you',
    fetch: null,
    add: null,
    diff: null,
    tag: null,
    config: null,
    help: GIT_THERE.page,
    '--help': GIT_THERE.page,
    '--version': 'git version 2.52.0',
  };
  const UNDO = new Set(['reset', 'revert', 'restore', 'rebase']);
  const COMMANDS = ['add', 'blame', 'branch', 'checkout', 'commit', 'diff', 'fetch', 'help', 'init', 'log', 'merge', 'pull', 'push', 'rebase', 'remote', 'reset', 'restore', 'revert', 'show', 'stash', 'status', 'switch', 'tag'];

  function git(line, arg) {
    const [first, ...tokens] = words(arg.trim());
    const args = tokens.map((t) => t.text);
    const what = first?.text.toLowerCase();
    const say = (text, bad) => out.addLine('$', line, text, bad);
    if (!what) return say('usage: git checkout, commit or push', true);
    if (what === 'checkout' || what === 'switch') return change(line, what, args);
    if (what === 'commit') return commit(line, tokens);
    if (what === 'push') return push(line);
    if (what === 'branch') return branch(line, args);
    if (what === 'status') return status(line);
    if (what === 'log') return log(line);
    if (what === 'show') return say(`commit ${here().list.at(-1).join('\n\n    ')}`);
    if (what === 'remote') return say(args.length ? `origin  ${TO} (push)` : 'origin');
    if (what === 'clone') return say("fatal: destination path 'your-idea' already exists and is not an empty directory.", true);
    if (Object.hasOwn(ONE_LINE, what)) return say(ONE_LINE[what]);
    if (UNDO.has(what)) {
      say(null);
      return out.addLinks(['undoing is what ', { text: 'gx', href: 'https://github.com/mubbie/gx-cli' }, ' is for']);
    }
    return say(`git: '${first.text}' is not a git command. try git status`, true);
  }

  // Tab: git ch → checkout, git checkout my → my-app. A new branch needs a name that isn't taken
  git.complete = (typed) => {
    if (typed.length === 2) return COMMANDS;
    if (typed.some((t) => /^-[bBcC]$|^--create$/.test(t))) return [];
    if (typed[1] === 'push') return typed.length < 4 ? ['origin'] : [...branches.keys()];
    return ['checkout', 'switch', 'branch', 'merge'].includes(typed[1]) ? [...branches.keys()] : [];
  };

  return { git };
}
