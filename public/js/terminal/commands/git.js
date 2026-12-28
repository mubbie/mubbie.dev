// ─── git: what changed on this site. The commits are put in by the build (scripts/build.mjs) ───

/* global __GIT_LOG__ */
const LOG = typeof __GIT_LOG__ === 'undefined' ? [] : __GIT_LOG__;
const REPO = 'https://github.com/mubbie/mubbie.dev';
const SHOWN = 10;

// "git log -3", "git log -n 3", "git log --oneline -n3": how many to show, nothing when it
// doesn't say, or null for a flag it doesn't know
function howMany(words) {
  let n;
  for (let i = 0; i < words.length; i++) {
    const m = /^-(?:n)?(\d+)$/.exec(words[i]) ?? /^--max-count=(\d+)$/.exec(words[i]);
    if (m) n = Number(m[1]);
    else if (words[i] === '-n' && /^\d+$/.test(words[i + 1] ?? '')) n = Number(words[++i]);
    else if (words[i] !== '--oneline') return null;
  }
  return n;
}

const LOOK_ONLY = new Set(['push', 'commit', 'add', 'merge', 'rebase', 'reset', 'revert', 'stash', 'rm', 'mv', 'tag', 'checkout', 'switch', 'restore', 'cherry-pick']);

export function gitCommands({ out }) {
  return {
    git(trimmed, arg) {
      const [sub = '', ...words] = arg.trim().split(/\s+/);
      const what = sub.toLowerCase();
      if (!what) {
        out.addLine('$', trimmed, 'usage: git log', true);
      } else if (what === 'log') {
        const n = howMany(words);
        if (n === null) {
          out.addLine('$', trimmed, 'git log: try git log or git log -3', true);
          return;
        }
        const rows = LOG.slice(0, n ?? (out.live ? SHOWN : LOG.length));
        const shown = out.addLine('$', trimmed, rows.length ? rows.map((row) => row.join(' ')).join('\n') : null);
        // Hashes in green, as git does in yellow
        shown?.replaceChildren(...rows.flatMap(([hash, subject], i) => {
          const code = Object.assign(document.createElement('span'), { className: 'terminal-ok', textContent: hash });
          return [i ? '\n' : '', code, ` ${subject}`];
        }));
        if (out.live) out.addLinks([{ text: rows.length ? 'the rest is on GitHub' : 'it’s all on GitHub', href: `${REPO}/commits/main` }]);
      } else if (what === 'status') {
        out.addLine('$', trimmed, 'On branch main\nnothing to commit, working tree clean');
      } else if (what === 'blame') {
        out.addLine('$', trimmed, 'it was me');
      } else if (what === 'clone' || what === 'pull' || what === 'fetch') {
        out.addLine('$', trimmed, 'the code is all on GitHub');
        out.addLinks([{ text: 'mubbie/mubbie.dev', href: REPO }]);
      } else if (LOOK_ONLY.has(what)) {
        out.addLine('$', trimmed, `git ${what}: nice try. you can look but not touch`, true);
      } else {
        out.addLine('$', trimmed, `git: '${sub}' is not a git command. try git log`, true);
      }
    },
  };
}
