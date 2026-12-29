// ─── git in the window on /connect: a small repo of your own ───
//
// Branches and commits are kept until the page closes. A push opens an email with them filled in,
// and nothing is sent until you press send.

const TO = 'hi@mubbie.dev';
const MAX_BODY = 1200; // a mailto link much longer than this won't open everywhere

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

export function yourIdea({ out }) {
  // The page has typed the first branch and its commit already
  const branches = new Map([['main', []], ['with-mubbie', [['7c1e9a4', 'half works, ship it']]]]);
  const pushed = new Map(); // branch → how many commits went with the last push
  let on = 'with-mubbie';
  let before = 'main';

  const go = (name) => { if (name !== on) [before, on] = [on, name]; };

  function draft() {
    const own = on === 'with-mubbie' ? '' : `: ${on}`;
    const body = branches.get(on).map(([, message]) => message).join('\r\n').slice(0, MAX_BODY);
    return `mailto:${TO}?subject=${encodeURIComponent(`Here’s what I’m building${own}`)}&body=${encodeURIComponent(`${body}\r\n\r\n`)}`;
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
    const message = (i >= 0 ? args[i + 1] ?? '' : joined?.slice(10) ?? '').trim();
    if (!message) return out.addLine('$', line, 'Aborting commit due to empty commit message.', true);
    const list = branches.get(on);
    const hash = hashOf(`${on}\n${list.length}\n${message}`);
    list.push([hash, message]);
    return out.addLine('$', line, `[${on} ${hash}] ${message}`);
  }

  function push(line) {
    if (on === 'main') return out.addLine('$', line, ' ! [rejected] main -> main (start a branch first)', true);
    const count = branches.get(on).length;
    if (pushed.get(on) === count) return out.addLine('$', line, 'Everything up-to-date');
    const isNew = !pushed.has(on);
    out.addLine('$', line, `To ${TO}\n${isNew ? ' * [new branch] ' : '   '}${on} -> ${on}`);
    if (!out.live) return undefined;
    pushed.set(on, count);
    const href = draft();
    out.addLinks(['press send in ', { text: 'your email', href }, ' and I’ll see it']);
    // Opened like a tapped link, so the page stays where it is
    const link = Object.assign(document.createElement('a'), { href, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    return undefined;
  }

  return {
    git(line, arg) {
      const [sub = '', ...args] = words(arg.trim());
      const what = sub.toLowerCase();
      const list = branches.get(on);
      switch (what) {
        case '': return out.addLine('$', line, 'usage: git checkout, commit or push', true);
        case 'checkout':
        case 'switch': return change(line, what, args);
        case 'commit': return commit(line, args);
        case 'push': return push(line);
        case 'add': return out.addLine('$', line, null);
        case 'branch': {
          if (args[0] && !args[0].startsWith('-')) {
            const [name] = args;
            if (badName(name)) return out.addLine('$', line, `fatal: '${name}' is not a valid branch name`, true);
            if (branches.has(name)) return out.addLine('$', line, `fatal: a branch named '${name}' already exists`, true);
            branches.set(name, []);
            return out.addLine('$', line, null);
          }
          return out.addLine('$', line, [...branches.keys()].sort().map((b) => `${b === on ? '*' : ' '} ${b}`).join('\n'));
        }
        case 'status': {
          const ahead = list.length - (pushed.get(on) ?? 0);
          const more = pushed.has(on) && ahead ? `Your branch is ahead of 'origin/${on}' by ${ahead} commit${ahead === 1 ? '' : 's'}.\n` : '';
          return out.addLine('$', line, `On branch ${on}\n${more}nothing to commit, working tree clean`);
        }
        case 'log': return list.length
          ? out.addLine('$', line, [...list].reverse().map((row) => row.join(' ')).join('\n'))
          : out.addLine('$', line, `fatal: your current branch '${on}' does not have any commits yet`, true);
        case 'pull':
        case 'fetch':
        case 'merge': return out.addLine('$', line, 'Already up to date.');
        case 'blame': return out.addLine('$', line, 'it was me');
        default: return out.addLine('$', line, `git ${sub}: not in this window. checkout, commit and push work`, true);
      }
    },
  };
}
