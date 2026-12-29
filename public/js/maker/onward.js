// Where to go with it from here. These only make links and commands. Nothing is sent, and no link carries an answer.

// A GitHub name, however they paste it
export const ghName = (text) => { const m = String(text ?? '').trim().match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/|@)?([a-z\d](?:[a-z\d-]{0,38}))\/?$/i); return m && !m[1].endsWith('-') ? m[1] : ''; };
const repoName = (text) => String(text ?? '').trim().replace(/[^\w.]+/g, '-').replace(/^[-.]+|-+$/g, '').slice(0, 100);
export function github(name, repo) {
  const user = ghName(name);
  if (!user) return null;
  const root = `${user.toLowerCase()}.github.io`, called = repoName(repo) || root, home = `https://github.com/${user}/${called}`;
  return {
    user, root, repo: called,
    make: `https://github.com/new?${new URLSearchParams({ name: called, description: 'My website', visibility: 'public', owner: '@me' })}`,
    pages: `${home}/settings/pages`,
    address: called.toLowerCase() === root ? `https://${root}` : `https://${root}/${called}/`,
    commands: `cd site
git init -b main
git add .
git commit -m "My website"
gh repo create ${called} --public --source=. --push
gh api -X POST 'repos/{owner}/{repo}/pages' -f 'source[branch]=main' -f 'source[path]=/'`,
  };
}

// The folder has everything, so all an agent needs to be told is where it is
const START = 'I made a website at mubbie.dev/make and downloaded it as my-website.zip. Find it in my Downloads folder, unzip it, and read “READ ME FIRST.md” and me.md. Then use the personal-site skill inside to help me take it further.';
// Copilot's link goes through GitHub, which has a page for anyone without the app, so its prompt is encoded twice.
// Grok Build used to be Cursor, and its links still say so
const COPILOT = (say) => `https://github.com/copilot/app/launch?open=${encodeURIComponent(`ghapp://session/new?prompt=${say}`)}`;
export const AGENTS = [['Claude Code', 'claude-cli://open?q='], ['Codex', 'codex://new?prompt='], ['Copilot', COPILOT], ['Grok Build', 'https://cursor.com/link/prompt?text='], ['VS Code', 'vscode://agents/new?prompt=']].map(([name, url]) => ({ name, href: typeof url === 'string' ? url + encodeURIComponent(START) : url(encodeURIComponent(START)) }));

// Chats and builders that start from words. Their answers go on the clipboard, never in these links
export const CHATS = [['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app'], ['Lovable', 'https://lovable.dev/'], ['v0', 'https://v0.app/'], ['Bolt', 'https://bolt.new/'], ['Replit', 'https://replit.com/']].map(([name, href]) => ({ name, href }));
