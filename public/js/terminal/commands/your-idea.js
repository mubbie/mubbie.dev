// ─── git in the window on /connect: a small repo of your own ───
//
// Branches and commits are kept until the page closes. A push opens an email with them filled in,
// and nothing is sent until you press send.

const TO = 'hi@mubbie.dev';
const MAX_BODY = 1200; // a mailto link much longer than this won't open everywhere

// What `help` and `man git` say in this window
export const GIT_THERE = {
  usage: 'git push',
  help: 'send me what you’re building',
  page: 'A small repo of your own. It’s gone when you close the page.\n\n  git checkout -b <name>    start a branch\n  git commit -m <message>   say what you did\n  git push                  open an email to me with all of it in\n\n  Nothing is sent until you press send.',
};

// "-m 'half works'" → ['-m', 'half works']
const words = (text) => [...text.matchAll(/(?:"[^"]*"|'[^']*'|[^\s"']|["'])+/g)]
  .map(([word]) => word.replace(/"([^"]*)"|'([^']*)'/g, (_, a, b) => a ?? b));

// The names git won't take for a branch
const badName = (name) => !name || /[\s~^:?*[\\\p{Cc}]|\.\.|@\{|\/\/|^[-/.]|[/.]$|\.lock$/u.test(name) || name.length > 80;

function hashOf(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

export function yourIdea({ out, onBranch = () => {} }) {
  // The page has typed the first branch and its commit already
  const branches = new Map([['main', []], ['with-mubbie', [['7c1e9a4', 'half works, ship it']]]]);
  const pushed = new Map(); // branch → how many commits went with the last push
  let on = 'with-mubbie';
  let before = 'main';

  const go = (name) => {
    if (name === on) return;
    [before, on] = [on, name];
    onBranch(name);
  };

  function draft() {
    const own = on === 'with-mubbie' ? '' : `: ${on}`;
    const body = branches.get(on).map(([, message]) => message).join('\r\n');
    return `mailto:${TO}?subject=${encodeURIComponent(`Here’s what I’m building${own}`)}&body=${encodeURIComponent(`${[...body].slice(0, MAX_BODY).join('')}\r\n\r\n`)}`;
  }

  function change(line, sub, args) {
    const say = (text, bad) => out.addLine('$', line, text, bad);
    const flag = args.find((a) => /^-[bBcC]$|^--create$/.test(a));
    if (flag) {
      const name = args[args.indexOf(flag) + 1] ?? '';
      if (!name) return say(`error: switch \`${flag.replace(/^-+/, '')}' requires a value`, true);
      if (badName(name)) return say(`fatal: '${name}' is not a valid branch name`, true);
      if (branches.has(name)) return say(`fatal: a branch named '${name}' already exists`, true);
      branches.set(name, []);
      go(name);
      return say(`Switched to a new branch '${name}'`);
    }
    const name = args[0] === '-' ? before : args[0];
    if (!name) return say(`usage: git ${sub} ${sub === 'switch' ? '-c' : '-b'} my-idea`, true);
    if (!branches.has(name)) return say(`error: pathspec '${name}' did not match any file(s) known to git`, true);
    if (name === on) return say(`Already on '${name}'`);
    go(name);
    return say(`Switched to branch '${name}'`);
  }

  function commit(line, args) {
    const i = args.findIndex((a) => /^-[a-z]*m$|^--message$/.test(a));
    const joined = args.find((a) => a.startsWith('--message='));
    // Without quotes git would take the first word only. Nobody wants that here
    const rest = i < 0 ? [] : args.slice(i + 1);
    const end = rest.findIndex((a) => a.startsWith('-'));
    const message = (i < 0 ? joined?.slice(10) ?? '' : rest.slice(0, end < 0 ? undefined : end).join(' ')).trim();
    if (!message) return out.addLine('$', line, 'Aborting commit due to empty commit message.', true);
    const list = branches.get(on);
    const hash = hashOf(`${on}\n${list.length}\n${message}`);
    list.push([hash, message]);
    return out.addLine('$', line, `[${on} ${hash}] ${message}`);
  }

  function push(line) {
    if (on === 'main') return out.addLine('$', line, ' ! [rejected] main -> main (start a branch first)', true);
    const count = branches.get(on).length;
    if (!count) return out.addLine('$', line, `nothing to push on '${on}' yet`, true);
    if (pushed.get(on) === count) return out.addLine('$', line, 'Everything up-to-date');
    const isNew = !pushed.has(on);
    const href = draft();
    out.addLine('$', line, `To ${TO}\n${isNew ? ' * [new branch] ' : '   '}${on} -> ${on}`);
    if (!out.live) return undefined;
    pushed.set(on, count);
    out.addLinks(['press send in ', { text: 'your email', href }, ' and I’ll see it']);
    // Opened like a tapped link, so the page stays where it is
    const link = Object.assign(document.createElement('a'), { href, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    return undefined;
  }

  const oneWay = { init: 'Reinitialized existing Git repository in ~/your-idea/.git/', stash: 'No local changes to save', pull: 'Already up to date.', fetch: null, merge: 'Already up to date.', add: null, diff: null, blame: 'it was me' };
  const UNDO = new Set(['reset', 'revert', 'restore', 'rebase']);
  const COMMANDS = ['add', 'blame', 'branch', 'checkout', 'commit', 'diff', 'fetch', 'init', 'log', 'merge', 'pull', 'push', 'rebase', 'remote', 'reset', 'restore', 'revert', 'stash', 'status', 'switch'];

  function branch(line, args) {
    const say = (text, bad) => out.addLine('$', line, text, bad);
    const names = args.filter((a) => !a.startsWith('-'));
    if (!names.length) return say([...branches.keys()].sort().map((b) => `${b === on ? '*' : ' '} ${b}`).join('\n'));
    const [name] = names;
    if (args.some((a) => /^-[dD]$|^--delete$/.test(a))) {
      if (!branches.has(name)) return say(`error: branch '${name}' not found`, true);
      if (name === on) return say(`error: cannot delete branch '${name}' used by worktree at '~/your-idea'`, true);
      const last = branches.get(name).at(-1)?.[0] ?? '7c1e9a4';
      branches.delete(name);
      pushed.delete(name);
      if (before === name) before = 'main';
      return say(`Deleted branch ${name} (was ${last}).`);
    }
    if (badName(name)) return say(`fatal: '${name}' is not a valid branch name`, true);
    if (branches.has(name)) return say(`fatal: a branch named '${name}' already exists`, true);
    branches.set(name, []);
    return say(null);
  }

  function status(line) {
    const ahead = branches.get(on).length - (pushed.get(on) ?? 0);
    const more = pushed.has(on) && ahead ? `Your branch is ahead of 'origin/${on}' by ${ahead} commit${ahead === 1 ? '' : 's'}.\n` : '';
    return out.addLine('$', line, `On branch ${on}\n${more}nothing to commit, working tree clean`);
  }

  function log(line) {
    const list = branches.get(on);
    if (!list.length) return out.addLine('$', line, `fatal: your current branch '${on}' does not have any commits yet`, true);
    const rows = [...list].reverse();
    const shown = out.addLine('$', line, rows.map((row) => row.join(' ')).join('\n'));
    // Hashes in green, like git log on the other pages
    shown?.replaceChildren(...rows.flatMap(([hash, message], i) => [
      i ? '\n' : '', Object.assign(document.createElement('span'), { className: 'terminal-ok', textContent: hash }), ` ${message}`,
    ]));
    return shown;
  }

  function git(line, arg) {
    const [sub = '', ...args] = words(arg.trim());
    const what = sub.toLowerCase();
    if (!what) return out.addLine('$', line, 'usage: git checkout, commit or push', true);
    if (what === 'checkout' || what === 'switch') return change(line, what, args);
    if (what === 'commit') return commit(line, args);
    if (what === 'push') return push(line);
    if (what === 'branch') return branch(line, args);
    if (what === 'status') return status(line);
    if (what === 'log') return log(line);
    if (what === 'remote') return out.addLine('$', line, args.length ? `origin  ${TO} (push)` : 'origin');
    if (Object.hasOwn(oneWay, what)) return out.addLine('$', line, oneWay[what]);
    if (UNDO.has(what)) {
      out.addLine('$', line, null);
      return out.addLinks(['undoing is what ', { text: 'gx', href: 'https://github.com/mubbie/gx-cli' }, ' is for']);
    }
    return out.addLine('$', line, `git: '${sub}' is not a git command. try git status`, true);
  }

  // Tab: git ch → checkout, git checkout my → my-app
  git.complete = (typed) => {
    if (typed.length === 2) return COMMANDS;
    return ['checkout', 'switch', 'branch', 'merge', 'push'].includes(typed[1]) ? [...branches.keys()] : [];
  };

  return { git };
}
