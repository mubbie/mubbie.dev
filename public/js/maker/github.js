// Their site, from this browser straight to their GitHub. It only ever makes a new repository. It never
// writes to one that's already there, so nothing they have can be lost.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const base64 = (what) => {
  const b = typeof what === 'string' ? new TextEncoder().encode(what) : what;
  let out = '';
  for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(out);
};
export class Taken extends Error {}

// Only what goes online. Their answers in me.md stay with them
export function onlySite(files, address) {
  const site = Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith('site/')).map(([path, what]) => [path.slice(5), what]));
  site['.nojekyll'] = '';
  site['README.md'] = `# My website

It’s live at ${address}

- **index.html** has the words, **style.css** the look, and **script.js** what moves.
- To change something, open the file here, press the pencil, and commit. The site updates a minute later.
- Everything in this repository is public.
`;
  return site;
}

export function hubWith({ api, token, pause = wait }) {
  async function ask(path, { method = 'GET', body } = {}) {
    const res = await fetch(api + path, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
    const got = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(`${method} ${path} ${res.status} ${got.message ?? ''}`), { status: res.status, got });
    return got;
  }
  // GitHub takes a moment to catch up with itself after it makes something
  async function soon(what, tries = 6) {
    for (let i = 0; ; i++) try { return await what(); } catch (e) { if (i >= tries - 1 || ![404, 409, 502, 503].includes(e.status)) throw e; await pause(400 * 2 ** i); }
  }
  return {
    who: async () => (await ask('/user')).login,
    async make(name, homepage) {
      try {
        const repo = await ask('/user/repos', { method: 'POST', body: { name, homepage, description: 'My website', private: false, auto_init: true, has_wiki: false, has_projects: false } });
        return { owner: repo.owner.login, name: repo.name, branch: repo.default_branch, url: repo.html_url };
      } catch (e) {
        if (e.status === 422 && /already exists/.test(JSON.stringify(e.got))) throw new Taken(name);
        throw e;
      }
    },
    // Every file in one commit
    async fill(repo, files) {
      const head = await soon(() => ask(`/repos/${repo.owner}/${repo.name}/git/ref/heads/${repo.branch}`));
      const got = await ask('/graphql', { method: 'POST', body: {
        query: 'mutation ($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { url } } }',
        variables: { input: {
          branch: { repositoryNameWithOwner: `${repo.owner}/${repo.name}`, branchName: repo.branch },
          message: { headline: 'My website' },
          expectedHeadOid: head.object.sha,
          fileChanges: { additions: Object.entries(files).map(([path, what]) => ({ path, contents: base64(what) })) },
        } },
      } });
      if (got.errors) throw new Error(got.errors[0]?.message ?? 'commit');
    },
    // The address when GitHub turns it on, or nothing when they'll have to press it themselves
    async live(repo) {
      const at = `/repos/${repo.owner}/${repo.name}/pages`;
      try {
        return (await ask(at, { method: 'POST', body: { build_type: 'legacy', source: { branch: repo.branch, path: '/' } } })).html_url;
      } catch (e) {
        // A repository called name.github.io can come with its site already on
        return e.status === 409 ? (await ask(at).catch(() => ({}))).html_url ?? '' : '';
      }
    },
    async built(repo) {
      for (let i = 0; i < 30; i++) {
        const { status } = await ask(`/repos/${repo.owner}/${repo.name}/pages`).catch(() => ({}));
        if (status === 'built') return true;
        if (status === 'errored') return false;
        await pause(4000);
      }
      return false;
    },
  };
}
