// "Save to my GitHub" on /make: what the Worker asks GitHub for, and what the browser writes
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import test from 'node:test';
import { handleGithub, passFor } from '../workers/github.js';
import { Taken, hubWith, onlySite } from '../public/js/maker/github.js';

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = (type) => keys.privateKey.export({ type, format: 'pem' });
const env = { GITHUB_APP: 'an-app', GITHUB_CLIENT_ID: 'an-id', GITHUB_CLIENT_SECRET: 'a-secret', GITHUB_PRIVATE_KEY: pem('pkcs1') };
const at = (path, init) => new Request(`https://site.example/api/github${path}`, init);
const answer = (body, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status });
// Stands in for GitHub, and writes down everything it was asked
async function against(reply, run) {
  const real = globalThis.fetch, asked = [];
  globalThis.fetch = async (url, { method = 'GET', headers = {}, body } = {}) => {
    const one = { method, url: String(url), headers, body: body && JSON.parse(body) };
    asked.push(one);
    return reply(one) ?? answer({ message: 'Not Found' }, 404);
  };
  try { return { got: await run(), asked }; } finally { globalThis.fetch = real; }
}

test('github: off until all four settings are there', async () => {
  for (const name of Object.keys(env)) {
    const some = { ...env, [name]: '' };
    assert.deepEqual(await (await handleGithub(at(''), some)).json(), { open: false });
    assert.equal((await handleGithub(at('/start'), some)).status, 503);
  }
  const said = await (await handleGithub(at(''), env)).text();
  assert.deepEqual(JSON.parse(said), { open: true, api: 'https://api.github.com' });
  assert.equal((await handleGithub(at('/nope'), env)).status, 404);
  assert.equal((await handleGithub(at('/done'), env)).status, 405);
});

test('github: the way there carries a state that the cookie has to match', async () => {
  const res = await handleGithub(at('/start'), env), to = new URL(res.headers.get('Location')), cookie = res.headers.get('Set-Cookie');
  assert.equal(to.origin + to.pathname, 'https://github.com/apps/an-app/installations/new');
  const state = to.searchParams.get('state');
  assert.match(state, /^[\da-f-]{36}\.[\da-f]{8}$/);
  assert.ok(cookie.startsWith(`gh_state_${state.slice(-8)}=${state};`));
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(cookie.includes(part), part);
  assert.ok((await handleGithub(at('/start?again'), env)).headers.get('Location').startsWith('https://github.com/login/oauth/authorize?client_id=an-id&state='));

  for (const [path, headers] of [['/callback?code=c&state=one', {}], ['/callback?code=c&state=one.0000000a', { Cookie: 'gh_state_0000000a=two.0000000a' }]]) {
    const { got, asked } = await against(() => null, () => handleGithub(at(path, { headers }), env));
    assert.match(await got.text(), /const answer = \{"error":"state",/);
    assert.equal(asked.length, 0);
  }
});

test('github: the key goes to the page that asked and nowhere else', async () => {
  const back = (query, reply) => against(reply, () => handleGithub(at(`/callback?state=one.0000000a&${query}`, { headers: { Cookie: 'gh_state_0000000a=one.0000000a' } }), env));
  const { got, asked } = await back('code=c', () => answer({ access_token: 'ghu_abcdefghij' })), page = await got.text();
  assert.deepEqual(asked[0].body, { client_id: 'an-id', client_secret: 'a-secret', code: 'c' });
  assert.match(page, /const answer = \{"token":"ghu_abcdefghij","tab":"0000000a"\}/);
  assert.ok(!page.includes('a-secret'));
  assert.equal(got.headers.get('Cache-Control'), 'no-store');
  assert.match(got.headers.get('Content-Security-Policy'), /default-src 'none'/);
  assert.match(got.headers.get('Set-Cookie'), /Max-Age=0/);
  assert.match(await (await back('error=access_denied', () => null)).got.text(), /"error":"no"/);
  assert.match(await (await back('code=c', () => answer({ error: 'bad' }))).got.text(), /"error":"code"/);
  assert.match(await (await back('code=c', () => answer({ access_token: '</script>x' }))).got.text(), /\\u003c\/script>x/);
});

test('github: two open makers each get their own answer', async () => {
  const asks = await Promise.all(['0000000a', '0000000b'].map(async (tab) => {
    const res = await handleGithub(at(`/start?tab=${tab}`), env);
    return { tab, state: new URL(res.headers.get('Location')).searchParams.get('state'), cookie: res.headers.get('Set-Cookie').split(';')[0] };
  }));
  const Cookie = asks.map((x) => x.cookie).join('; ');
  for (const { tab, state } of asks) {
    const { got } = await against(() => answer({ access_token: 'ghu_abcdefghij' }), () => handleGithub(at(`/callback?code=c&state=${state}`, { headers: { Cookie } }), env));
    assert.ok((await got.text()).includes(`"tab":"${tab}"`));
    assert.ok(got.headers.get('Set-Cookie').startsWith(`gh_state_${tab}=;`));
  }
  // A name that isn't one of ours is swapped for a new one
  const odd = await handleGithub(at('/start?tab=x;Path=/'), env);
  assert.match(odd.headers.get('Set-Cookie'), /^gh_state_[\da-f]{8}=/);
});

test('github: on a phone it all happens in one tab', async () => {
  const to = new URL((await handleGithub(at('/start?here'), env)).headers.get('Location')), state = to.searchParams.get('state');
  assert.match(state, /-here$/);
  const { got } = await against(() => answer({ access_token: 'ghu_abcdefghij' }), () => handleGithub(at(`/callback?code=c&state=${state}`, { headers: { Cookie: `gh_state_${state.slice(-13, -5)}=${state}` } }), env)), page = await got.text();
  // It waits in that tab's own storage, as text /make can read back, and goes nowhere else
  const kept = JSON.parse(page.match(/setItem\('make-github', (".*?")\);/)[1]);
  assert.deepEqual(JSON.parse(kept), { token: 'ghu_abcdefghij', tab: state.slice(-13, -5) });
  assert.match(page, /location\.replace\('\/make'\)/);
  assert.ok(!page.includes('BroadcastChannel'));
  // Someone else's state gets nothing
  const wrong = await against(() => null, () => handleGithub(at('/callback?code=c&state=x-here', { headers: { Cookie: `gh_state_${state.slice(-13, -5)}=${state}` } }), env));
  assert.match(await wrong.got.text(), /error/);
  assert.equal(wrong.asked.length, 0);
});

test('github: the app’s pass is signed, from either wrapping of its key', async () => {
  for (const key of [pem('pkcs1'), pem('pkcs8'), pem('pkcs1').replaceAll('\n', '\\n')]) {
    const [head, body, sign] = (await passFor({ ...env, GITHUB_PRIVATE_KEY: key }, 1000)).split('.');
    assert.ok(createVerify('RSA-SHA256').update(`${head}.${body}`).verify(keys.publicKey, Buffer.from(sign, 'base64url')));
    assert.deepEqual(JSON.parse(Buffer.from(body, 'base64url')), { iat: 940, exp: 1300, iss: 'an-id' });
  }
});

test('github: giving it back takes off this app only, and only from the person', async () => {
  const list = { installations: [{ id: 1, app_slug: 'an-app', target_type: 'User', account: { id: 70 } }, { id: 2, app_slug: 'an-app', target_type: 'Organization', account: { id: 71 } }, { id: 3, app_slug: 'other', target_type: 'User', account: { id: 70 } },
    // A friend's, listed because the two of them share a repository
    { id: 4, app_slug: 'an-app', target_type: 'User', account: { id: 72 } }] };
  const read = (r) => answer(r.url.endsWith('/user') ? { id: 70, login: 'kofi' } : list);
  const give = (reply) => against(reply, () => handleGithub(at('/done', { method: 'POST', body: JSON.stringify({ token: 'ghu_abcdefghij' }) }), env));
  const { got, asked } = await give((r) => (r.method === 'GET' ? read(r) : answer(null, 204)));
  assert.deepEqual(await got.json(), { off: true, revoked: true });
  assert.deepEqual(asked.filter((r) => r.method === 'DELETE').map((r) => new URL(r.url).pathname), ['/app/installations/1', '/applications/an-id/grant']);
  // The yes is taken back even when the app won't come off
  const bad = await give((r) => (r.url.includes('/app/installations/') ? answer({}, 500) : r.method === 'GET' ? read(r) : answer(null, 204)));
  assert.deepEqual(await bad.got.json(), { off: false, revoked: true });
  for (const body of ['', '{}', '{"token":"no spaces allowed"}']) assert.equal((await handleGithub(at('/done', { method: 'POST', body }), env)).status, 400);
});

test('github: only the site goes up, in one commit, to a new repository', async () => {
  const files = onlySite({ 'site/index.html': 'héllo', 'site/photos/me.jpg': new Uint8Array([1, 2, 255]), 'me.md': 'private', 'READ ME FIRST.md': 'x', '.claude/skills/a.md': 'x' }, 'https://kofi.github.io');
  assert.deepEqual(Object.keys(files).sort(), ['.nojekyll', 'README.md', 'index.html', 'photos/me.jpg']);
  let looked = 0;
  const hub = hubWith({ api: 'https://api.example', token: 't', pause: async () => {} });
  const { asked } = await against(({ url, method }) => {
    if (url.endsWith('/user/repos')) return answer({ owner: { login: 'Kofi' }, name: 'kofi.github.io', default_branch: 'main', html_url: 'https://github.com/Kofi/kofi.github.io' }, 201);
    if (url.includes('/git/ref/')) return looked++ ? answer({ object: { sha: 'abc' } }) : answer({}, 409);
    if (url.endsWith('/graphql')) return answer({ data: {} });
    if (url.endsWith('/pages') && method === 'POST') return answer({ html_url: 'https://kofi.github.io/' }, 201);
  }, async () => { const repo = await hub.make('kofi.github.io', 'https://kofi.github.io'); await hub.fill(repo, files); assert.equal(await hub.live(repo), 'https://kofi.github.io/'); });
  assert.equal(asked[0].body.private, false);
  const { input } = asked.find((r) => r.url.endsWith('/graphql')).body.variables;
  assert.equal(input.expectedHeadOid, 'abc');
  const sent = Object.fromEntries(input.fileChanges.additions.map((f) => [f.path, Buffer.from(f.contents, 'base64')]));
  assert.equal(sent['index.html'].toString(), 'héllo');
  assert.deepEqual([...sent['photos/me.jpg']], [1, 2, 255]);
});

test('github: a repository that’s already there is left alone', async () => {
  const hub = hubWith({ api: 'https://api.example', token: 't', pause: async () => {} });
  const { asked } = await against(() => answer({ errors: [{ message: 'name already exists on this account' }] }, 422), () => assert.rejects(hub.make('kofi.github.io', ''), Taken));
  assert.equal(asked.length, 1);
  await against(() => answer({ message: 'down' }, 500), () => assert.rejects(hub.make('kofi.github.io', ''), (e) => !(e instanceof Taken)));
  const { got } = await against(() => answer({}, 403), () => hub.live({ owner: 'k', name: 'r', branch: 'main' }));
  assert.equal(got, '');
});
