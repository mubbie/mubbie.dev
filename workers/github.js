// ─── "Save to my GitHub" on /make ───
//
//   GET  /api/github           is it on, and where GitHub's API is
//   GET  /api/github/start     off to GitHub, to be asked
//   GET  /api/github/callback  back from GitHub, with the key handed to the page that asked. With ?here at
//                              the start, that's the same tab, which goes back to /make
//   POST /api/github/done      gives the key back, and takes the app off their account
//
// This Worker only does what needs the app's secret. The site itself goes from the browser straight to
// GitHub (public/js/maker/github.js), so nobody's words or photos pass through here, and nothing is kept.
// It stays off until all four of GITHUB_APP, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and
// GITHUB_PRIVATE_KEY are set.

import { API_HEADERS, json, methodNotAllowed } from './http.js';

const hostOf = (/** @type {Env} */ env) => env.GITHUB_HOST || 'https://github.com';
const apiOf = (/** @type {Env} */ env) => env.GITHUB_API || 'https://api.github.com';
/** @param {Env} env @returns {env is GithubEnv} */
const isOpen = (env) => !!(env.GITHUB_APP && env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && env.GITHUB_PRIVATE_KEY);
// GitHub turns away callers with no name, so this gives a plain one
const HEADERS = { Accept: 'application/vnd.github+json', 'User-Agent': 'site-maker', 'X-GitHub-Api-Version': '2022-11-28' };

/** @param {Request} request @param {Env} env */
export async function handleGithub(request, env) {
  const url = new URL(request.url), what = url.pathname.slice('/api/github'.length);
  const allowed = { '': 'GET', '/start': 'GET', '/callback': 'GET', '/done': 'POST' }[what];
  if (!allowed) return json({ error: 'not-found' }, 404);
  if (request.method !== allowed) return methodNotAllowed(allowed);
  if (what === '') return json(isOpen(env) ? { open: true, api: env.GITHUB_BROWSER_API || apiOf(env) } : { open: false });
  if (!isOpen(env)) return json({ error: 'closed' }, 503);
  if (what === '/start') return start(url, env);
  if (what === '/callback') return callback(request, url, env);
  return done(request, env);
}

// ── Asking ──
// The cookie ties the answer to the browser that asked, so nobody can be handed someone else's account.
// Each open maker has a name of its own and a cookie of its own, so two of them never take each other's answer
/** @param {URL} url @param {string} tab @param {string} value @param {number} age */
const cookieOf = (url, tab, value, age) => `gh_state_${tab}=${value}; Path=/api/github; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;

/** @param {URL} url @param {GithubEnv} env */
function start(url, env) {
  const asked = url.searchParams.get('tab') ?? '', tab = TAB.test(asked) ? asked : crypto.randomUUID().slice(0, 8);
  const state = `${crypto.randomUUID()}.${tab}${url.searchParams.has('here') ? HERE : ''}`;
  // Someone who still has the app only needs to say yes. GitHub's install page would show them its settings
  const to = url.searchParams.has('again')
    ? `${hostOf(env)}/login/oauth/authorize?${new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, state })}`
    : `${hostOf(env)}/apps/${encodeURIComponent(env.GITHUB_APP)}/installations/new?${new URLSearchParams({ state })}`;
  return new Response(null, { status: 302, headers: { ...API_HEADERS, Location: to, 'Cache-Control': 'no-store', 'Set-Cookie': cookieOf(url, tab, state, 1800) } });
}

const HERE = '-here', TAB = /^[0-9a-f]{8}$/;
const tabOf = (/** @type {URL} */ url) => url.searchParams.get('state')?.match(/\.([0-9a-f]{8})(?:-here)?$/)?.[1] ?? '';

/** @param {Request} request @param {URL} url @param {GithubEnv} env */
async function callback(request, url, env) {
  const tab = tabOf(url), kept = tab && request.headers.get('Cookie')?.match(new RegExp(`(?:^|;\\s*)gh_state_${tab}=([\\w.-]+)`))?.[1], code = url.searchParams.get('code');
  if (!kept || kept !== url.searchParams.get('state')) return back(url, { error: 'state' });
  if (!code) return back(url, { error: url.searchParams.has('error') ? 'no' : 'code' });
  try {
    const res = await fetch(`${hostOf(env)}/login/oauth/access_token`, {
      method: 'POST',
      headers: { ...HEADERS, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
    });
    const { access_token: token } = await res.json();
    return back(url, token ? { token } : { error: 'code' });
  } catch (e) {
    console.error('github callback:', e);
    return back(url, { error: 'code' });
  }
}

// A small page that hands the answer to the page that asked, on this site only, and closes itself. In the same
// tab it leaves the answer in that tab's own storage, which /make empties as it reads it
/** @param {URL} url @param {{ token: string } | { error: string }} answer */
function back(url, answer) {
  const here = url.searchParams.get('state')?.endsWith(HERE), nonce = crypto.randomUUID(), tab = tabOf(url), note = JSON.stringify({ ...answer, tab }).replaceAll('<', '\\u003c');
  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Back to your site</title>
<style nonce="${nonce}">:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;font:1.125rem/1.5 system-ui,sans-serif}p{margin:0;padding:1.5rem;text-align:center}</style>
</head>
<body>
${here ? '<p><a href="/make">Back to your site</a></p>' : '<p>You can close this tab and go back to your site.</p>'}
<script nonce="${nonce}">
history.replaceState(null, '', '/api/github/callback');
${here ? `try { sessionStorage.setItem('make-github', ${JSON.stringify(note).replaceAll('<', '\\u003c')}); } catch { /* it asks again */ }
location.replace('/make');`
    : `const answer = ${note}, line = new BroadcastChannel('make-github');
// Until the page that asked says it heard, the app may still be on their account, and the next press needs to know
if (answer.token) try { localStorage.setItem('make-gh-again', '1'); } catch { /* it asks the usual way */ }
line.onmessage = ({ data }) => { if (data?.heard === answer.tab) window.close(); };
line.postMessage(answer);
setTimeout(() => { document.querySelector('p').textContent = 'Go back to your site. If nothing is happening there, press Save to my GitHub again.'; }, 1500);`}
</script>
</body>
</html>
`, { headers: {
    ...API_HEADERS,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'`,
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
    ...(tab && { 'Set-Cookie': cookieOf(url, tab, '', 0) }),
  } });
}

// ── Giving it back ──
// Whoever holds the key can only undo with it, so it's all this needs to be told
/** @param {Request} request @param {GithubEnv} env */
async function done(request, env) {
  let token;
  try { ({ token } = JSON.parse((await request.text()).slice(0, 2000))); } catch { /* said below */ }
  if (typeof token !== 'string' || !/^[\w-]{10,255}$/.test(token)) return json({ error: 'token' }, 400);
  let off = true;
  // The app comes off their account first, while the key can still say which one is theirs
  try {
    const [me, all] = await Promise.all(['/user', '/user/installations?per_page=100'].map(async (path) => {
      const res = await fetch(apiOf(env) + path, { headers: { ...HEADERS, Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(`${path} ${res.status}`);
      return res.json();
    }));
    // The list also has accounts they only share a repository with, and those aren't theirs to touch
    const mine = me.id ? all.installations.filter((/** @type {any} */ i) => i.app_slug === env.GITHUB_APP && i.target_type === 'User' && i.account?.id === me.id) : [];
    const pass = mine.length && await passFor(env);
    for (const { id } of mine) {
      const gone = await fetch(`${apiOf(env)}/app/installations/${Number(id)}`, { method: 'DELETE', headers: { ...HEADERS, Authorization: `Bearer ${pass}` } });
      if (!gone.ok && gone.status !== 404) throw new Error(`uninstall ${gone.status}`);
    }
  } catch (e) { console.error('github done:', e); off = false; }
  // Then the yes itself, and every key that came with it
  const res = await fetch(`${apiOf(env)}/applications/${encodeURIComponent(env.GITHUB_CLIENT_ID)}/grant`, {
    method: 'DELETE',
    headers: { ...HEADERS, 'Content-Type': 'application/json', Authorization: `Basic ${btoa(`${env.GITHUB_CLIENT_ID}:${env.GITHUB_CLIENT_SECRET}`)}` },
    body: JSON.stringify({ access_token: token }),
  }).catch(() => null);
  return json({ off, revoked: !!res && (res.ok || res.status === 404) });
}

// ── The app's own pass, good for a few minutes, signed with its private key ──
const b64 = (/** @type {Uint8Array} */ bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
/** @param {GithubEnv} env @param {number} now */
export async function passFor(env, now = Math.floor(Date.now() / 1000)) {
  const enc = new TextEncoder(), part = (/** @type {object} */ o) => b64(enc.encode(JSON.stringify(o)));
  const words = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iat: now - 60, exp: now + 300, iss: env.GITHUB_CLIENT_ID })}`;
  const key = await crypto.subtle.importKey('pkcs8', keyBytes(env.GITHUB_PRIVATE_KEY), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  return `${words}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(words))))}`;
}
// GitHub hands out the older "RSA PRIVATE KEY" wrapping, and Workers only read the newer one.
// The key inside is the same, so this puts the newer wrapping around it
/** @param {string} pem */
function keyBytes(pem) {
  const raw = Uint8Array.from(atob(pem.replace(/\\n/g, '\n').replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  if (!pem.includes('BEGIN RSA PRIVATE KEY')) return raw;
  const sized = (/** @type {number} */ tag, /** @type {ArrayLike<number> & Iterable<number>} */ body) => {
    const n = body.length, size = n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255];
    return Uint8Array.from([tag, ...size, ...body]);
  };
  const rsa = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];
  return sized(0x30, [0x02, 0x01, 0x00, ...rsa, ...sized(0x04, raw)]);
}
