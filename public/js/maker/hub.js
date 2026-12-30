// "Save to my GitHub", from the first press to a live address. github.js does the saving; this is what
// people see and press. What they've done so far is kept here, so moving between tabs loses nothing.
import { esc } from './html.js';
import { Taken, hubWith, onlySite } from './github.js';
import { github } from './onward.js';

const AGAIN = 'make-gh-again', BEGUN = 'make-gh-begun';
const out = (href, text, main) => `<a class="${main ? 'st-main st-as' : 'st-link'}" href="${esc(href)}"${/^http|^\/api/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;

// siteOf gives the files as they are right now, and wanted a name for the repository, if they typed one
// hear is told each step, for people who listen to the page
// here says yes when GitHub should open in this same tab, and has kept everything by then
export function hubPanel({ siteOf, wanted, hear, sameTab = false, here = async () => false }) {
  let at = 'idle', trouble = '', open = null, box = null, token = '', login = '', repo = null, address = '', taken = '', filled = false, up = false, gave = null, asked = null, tabbed = sameTab;
  // On a phone the page is new again each time GitHub hands it back, so what's half done is written down
  const begun = () => { try { if (repo) sessionStorage.setItem(BEGUN, JSON.stringify({ login, repo, address, filled, done: at === 'done', gave })); else sessionStorage.removeItem(BEGUN); } catch { /* it starts again */ } };
  try { const was = sameTab && JSON.parse(sessionStorage.getItem(BEGUN)); if (was?.repo) ({ login, repo, address, filled } = was); if (was?.done) { at = 'done'; gave = was.gave ?? false; } } catch { /* nothing begun */ }
  // The name this page goes by, so an answer meant for another open maker is left alone
  const me = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => n.toString(16).padStart(2, '0')).join('');
  const line = 'BroadcastChannel' in window ? new BroadcastChannel('make-github') : null;

  const gone = () => (gave === null ? 'I’ll give my access back as soon as it’s up.' : gave === true ? 'I’ve given my access back.'
    : gave === 'half' ? `My app is off your account, but GitHub still lists it as allowed. You can remove it on ${out('https://github.com/settings/apps/authorizations', 'this page')}.`
    : `I couldn’t take my app off your account. You can, on ${out('https://github.com/settings/installations', 'this page')}.`);
  const steps = [['make', 'Making the repository'], ['fill', 'Adding your site'], ['turn', 'Turning it on']];
  function draw(focus) {
    if (!box?.isConnected) return;
    const work = steps.findIndex(([id]) => id === at);
    box.innerHTML = at === 'idle' ? `<p>This makes a public repository, adds your site and turns on a free address. Then I give my access back. Your answers in me.md stay with you.</p>
${trouble ? `<p class="st-trouble">${trouble}</p>` : ''}<button type="button" class="st-main" data-hub="go">${trouble ? 'Try again' : 'Save to my GitHub'}</button>`
      : at === 'asking' ? `<p>GitHub is asking you in another tab. Say yes there and this carries on by itself.</p>
<p class="st-note">If it wants to know which repositories, any answer works. It only touches the new one it makes.</p>
<button type="button" class="st-link" data-hub="go">Open that tab again</button>`
      : at === 'name' ? `<form data-hub-name><div class="st-cell"><label for="st-hub-name">You already have a repository called ${esc(taken)}, and it’s staying as it is. What should this one be called?</label><input id="st-hub-name" value="${esc(taken.endsWith('.github.io') ? 'my-website' : `${taken}-2`)}" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="100"></div><button class="st-main">Use this name</button></form>`
      : at === 'done' ? `<p class="st-done">${address ? `Your site is at <a href="${esc(address)}" target="_blank" rel="noopener">${esc(address.replace(/^https:\/\/|\/$/g, ''))}</a>. <span data-hub-live>${up ? 'It’s live.' : 'The first time can take ten minutes.'}</span>` : `Your files are in. One thing is left. On ${out(`${repo.url}/settings/pages`, 'this page')}, pick “Deploy from a branch”, then ${esc(repo.branch)}, then Save.`}</p>
<p data-hub-gave>${gone()}</p>
<ul class="st-next"><li>${out(repo.url, 'See the repository')}</li><li>${out(repo.url.replace('https://github.com/', 'https://github.dev/'), 'Edit it in your browser')}</li><li>${out(`${repo.url}/upload/${repo.branch}`, 'Put in a newer version')}</li>${sameTab ? '' : `<li>${out(`vscode://vscode.git/clone?url=${encodeURIComponent(`${repo.url}.git`)}`, 'Open it in VS Code')}</li>`}</ul>`
      : `<ol class="st-going">${steps.map(([, name], i) => `<li${i === work ? ' aria-current="step"' : ''} data-state="${i < work ? 'done' : i === work ? 'now' : 'next'}">${name}</li>`).join('')}</ol>`;
    if (focus) {
      // Firefox can miss this while the other tab is still closing, so it's asked twice
      const el = box.querySelector('input, button, a'), move = () => el?.isConnected && document.activeElement !== el && el.focus({ preventScroll: true });
      move(); setTimeout(move, 400);
    }
  }
  const put = (where, html) => { const el = box?.querySelector(where); if (el) el.innerHTML = html; };
  function to(next, words = '', focus) {
    at = next; draw(focus);
    if (words) hear(words);
  }
  const failed = (words) => { trouble = words; to('idle', words); };

  // ── Asking ──
  function ask() {
    trouble = '';
    // Opened by their press, before anything else, or the browser would block it
    let again = '';
    try { again = localStorage.getItem(AGAIN) ? '&again' : ''; } catch { /* asked the usual way */ }
    if (tabbed) { here().then((yes) => { if (yes) location.assign(`/api/github/start?here&tab=${me}${again}`); else { tabbed = false; ask(); } }); return; }
    if (!line) { failed('This browser is too old for that. The steps below still work.'); return; }
    window.open(`/api/github/start?tab=${me}${again}`, '_blank');
    to('asking', 'GitHub is asking you in another tab.');
  }
  const answer = (data) => {
    if (data?.token) { token = data.token; run(); return; }
    failed(data?.error === 'no' ? 'You said no, so nothing was made.' : 'GitHub didn’t finish that. Nothing was made.');
  };
  line?.addEventListener('message', ({ data }) => {
    // Only the tab that asked listens
    if (at !== 'asking' || data?.tab !== me) return;
    line.postMessage({ heard: me });
    answer(data);
  });

  // ── Doing ──
  async function run(name) {
    const hub = hubWith({ api: open.api, token });
    try {
      const now = await hub.who();
      if (now !== login) { login = now; repo = null; filled = false; }
      if (!repo) {
        to('make', 'Making the repository.');
        const where = github(login, name ?? wanted());
        address = where.address;
        repo = await hub.make(where.repo, where.address);
        begun();
      }
      if (!filled) {
        to('fill', 'Adding your site.');
        await hub.fill(repo, onlySite(await siteOf(), address));
        filled = true;
        begun();
      }
      to('turn', 'Turning it on.');
      address = await hub.live(repo);
    } catch (e) {
      if (e instanceof Taken) { taken = e.message; to('name', 'You already have a repository with that name.', true); return; }
      console.warn(e);
      const there = repo ? ` The repository <b>${esc(repo.name)}</b> is there, and trying again carries on with it.` : ' Nothing was made.';
      await giveBack();
      failed(`That didn’t work.${there}`);
      return;
    }
    // GitHub says when it's up, so the key is kept until then, and for two minutes at most
    to('done', address ? 'Your site is on GitHub.' : 'Your files are on GitHub. One thing is left.', true);
    begun();
    if (address && await hub.built(repo)) { up = true; put('[data-hub-live]', 'It’s live.'); hear('Your site is live.'); }
    await giveBack();
    put('[data-hub-gave]', gone());
  }
  async function giveBack() {
    if (!token) return;
    const body = JSON.stringify({ token });
    token = '';
    try {
      const { off, revoked } = await (await fetch('/api/github/done', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })).json();
      // Both have to work before it can say so: the app off their account, and their yes taken back
      gave = off === true && (revoked === true || 'half');
    } catch { gave = false; }
    if (at === 'done') begun();
    try { if (gave) localStorage.removeItem(AGAIN); else localStorage.setItem(AGAIN, '1'); } catch { /* asked the usual way next time */ }
  }
  // They've gone to look at it, and a phone may not bring this page back
  document.addEventListener('visibilitychange', () => { if (document.hidden && sameTab && at === 'done') giveBack(); });
  addEventListener('pagehide', () => { if (token) navigator.sendBeacon('/api/github/done', JSON.stringify({ token })); });

  // Whether the button is there at all. Without it, the steps to do it by hand are what people see
  const ready = () => (asked ??= fetch('/api/github').then((r) => (r.ok ? r.json() : { open: false })).catch(() => ({ open: false }))).then((got) => { open = got; return got.open === true; });
  return {
    ready,
    mount(el) { box = el; draw(); },
    press: () => ask(),
    // Everything cleared, so the next site gets a repository of its own
    clear() { giveBack(); at = 'idle'; trouble = address = ''; repo = null; filled = up = false; gave = null; begun(); draw(); },
    // Back from GitHub in the same tab, with what it said
    resume: async (data) => { await ready(); answer(data); },
    name(text) { to('make', 'Making the repository.'); run(text); },
    busy: () => ['asking', 'make', 'fill', 'turn'].includes(at),
  };
}
