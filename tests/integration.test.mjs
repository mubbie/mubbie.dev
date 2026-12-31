// Integration tests against a running server (real Substack/xkcd upstreams).
// Run: npm run dev   (in another terminal), then: npm run test:integration
// Or against production: BASE_URL=https://mubbie.dev npm run test:integration

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:8787';
const isLocal = /localhost|127\.0\.0\.1/.test(BASE);

// Local runs read the dev token from .dev.vars; production token is never needed here.
const devVars = new URL('../.dev.vars', import.meta.url);
const TOKEN = isLocal && existsSync(devVars)
  ? (readFileSync(devVars, 'utf8').match(/^REFRESH_TOKEN=(.+)$/m) || [])[1]
  : null;

const get = (path, headers = {}) => fetch(BASE + path, { headers, redirect: 'manual' });

before(async () => {
  try {
    await get('/');
  } catch {
    throw new Error(`No server at ${BASE}. Start one with: npm run dev`);
  }
});

test('posts: trimmed, small, cacheable JSON', async () => {
  const res = await get('/api/posts?limit=4');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^application\/json/);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=600');
  const text = await res.text();
  assert.ok(text.length < 5000, `payload ${text.length} bytes`);
  const posts = JSON.parse(text);
  assert.equal(posts.length, 4);
  for (const p of posts) {
    assert.deepEqual(Object.keys(p).sort(), ['canonical_url', 'post_date', 'slug', 'title', 'wordcount']);
  }
});

test('posts: second request is served from KV (or stale)', async () => {
  await get('/api/posts?limit=4');
  const res = await get('/api/posts?limit=1');
  // STALE-REFRESH: saved posts past their freshness, served while a refresh runs
  assert.ok(['HIT-KV', 'STALE', 'STALE-REFRESH'].includes(res.headers.get('x-cache')), res.headers.get('x-cache'));
  assert.equal((await res.json()).length, 1);
});

test('refresh: ignored without a valid token', async () => {
  for (const headers of [{}, { Authorization: 'Bearer wrong-token' }]) {
    const res = await get('/api/posts?refresh=1', headers);
    assert.notEqual(res.headers.get('x-cache'), 'BYPASS');
  }
});

test('refresh: valid dev token bypasses the cache', { skip: !TOKEN && 'no local REFRESH_TOKEN in .dev.vars' }, async () => {
  const res = await get('/api/posts?refresh=1', { Authorization: `Bearer ${TOKEN}` });
  // STALE is fine too: it means the token worked but Substack refused (rate limit)
  assert.ok(['BYPASS', 'STALE'].includes(res.headers.get('x-cache')), res.headers.get('x-cache'));
});

test('xkcd: latest + specific comic', async () => {
  const latest = await get('/api/xkcd');
  assert.equal(latest.status, 200);
  const l = await latest.json();
  assert.ok(l.num > 0 && l.img.startsWith('https://'));

  const one = await (await get('/api/xkcd?num=353')).json();
  assert.equal(one.num, 353);
});

test('xkcd: errors are not cacheable', async () => {
  // bad numbers are refused before calling xkcd; a comic that doesn't exist is a 502
  for (const [path, status] of [['/api/xkcd?num=abc', 400], ['/api/xkcd?num=0', 400], ['/api/xkcd?num=404', 502]]) {
    const res = await get(path);
    assert.equal(res.status, status, path);
    assert.equal(res.headers.get('cache-control'), 'no-store', path);
  }
});

test('unknown /api route → JSON 404', async () => {
  const res = await get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /^application\/json/);
});

test('static assets are served', async () => {
  const paths = [
    '/', '/base.css', '/home.css', '/pages.css', '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png', '/og-image.png', '/og-places.png', '/og-connect.png', '/og-favorites.png', '/og-plan.png', '/og-lena.png',
    '/data/races.json', '/data/bucketlist.json', '/data/currently.json', '/data/fortunes.json',
    '/lena', '/lena.css', '/js/lena.js', '/js/main.js', '/js/terminal/index.js',
    '/places', '/places.css', '/js/places.js', '/js/stamps.js', '/js/records.js', '/js/suitcase.js', '/js/suitcase/case.js', '/js/suitcase/stickers.js', '/img/suitcase/wide-light.webp', '/img/suitcase/tall-dark.webp', '/js/postcard.js', '/suitcase.css', '/data/places.json', '/img/places/bahamas-2.webp', '/img/places/waterfront.webp',
    '/records.css', '/connect', '/connect.css', '/js/connect.js', '/data/races-2027.json', '/img/connect/run-streets.svg', '/img/connect/race-ride.webp',
  ];
  for (const p of paths) {
    const res = await get(p);
    assert.equal(res.status, 200, p);
  }
});

test('data files are valid JSON with the expected shape', async () => {
  const races = await (await get('/data/races.json')).json();
  assert.ok(races.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.name && r.url));
  assert.deepEqual(races.map((r) => r.date), [...races.map((r) => r.date)].sort(), 'races sorted by date');

  const bucket = await (await get('/data/bucketlist.json')).json();
  assert.ok(bucket.every((b) => typeof b.item === 'string' && typeof b.done === 'boolean'));

  const now = await (await get('/data/currently.json')).json();
  assert.ok(now.every((n) => n.icon && n.label && n.value));
});

test('nested missing page → styled 404', async () => {
  const res = await get('/no/such/page');
  assert.equal(res.status, 404);
  const html = await res.text();
  // The build names stylesheets by content (/assets/pages-<hash>.css), and the 404 must load its own
  const css = html.match(/href="(\/assets\/pages-[0-9a-f]+\.css)"/);
  assert.ok(css, 'the 404 links the pages stylesheet');
  const sheet = await get(css[1]);
  assert.equal(sheet.status, 200, css[1]);
  assert.match(sheet.headers.get('content-type'), /^text\/css/);
});

test('résumé: /resume points at the PDF the site hosts', async () => {
  for (const p of ['/resume', '/resume/']) {
    const res = await get(p);
    assert.equal(res.status, 302, p);
    assert.equal(new URL(res.headers.get('location'), BASE).pathname, '/resume.pdf', p);
  }
  const pdf = await get('/resume.pdf');
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /application\/pdf/);
  // It saves under a real name, the same one the browser tab shows
  const name = pdf.headers.get('content-disposition').match(/^inline; filename="(.+)\.pdf"$/)[1];
  const title = Buffer.from(await pdf.arrayBuffer()).toString('latin1').match(/\/Title \(([^)]*)\)/)[1];
  assert.equal(title, name);
});

test('the bike is sold, so its sale page and photos are gone', async () => {
  for (const p of ['/rad-sale', '/rad-sale.html', '/img/rad-sale/og.jpg']) {
    assert.equal((await get(p)).status, 404, p);
  }
});

test('guestbook: config, public list, and a locked admin', async () => {
  const cfg = await get('/api/guestbook/config');
  assert.equal(cfg.status, 200);
  const { open, siteKey } = await cfg.json();
  assert.equal(typeof open, 'boolean');
  assert.ok(open ? typeof siteKey === 'string' && siteKey.length > 0 : siteKey === null);

  const list = await get('/api/guestbook');
  assert.equal(list.status, 200);
  const notes = await list.json();
  assert.ok(Array.isArray(notes));
  assert.ok(notes.every((n) => typeof n.name === 'string' && typeof n.message === 'string' && !('visitor' in n)), 'no visitor hashes in public notes');

  // Locked = refused by the Worker (401), or sent to the Cloudflare Access login first
  const accessLogin = (res) => [302, 303].includes(res.status) && /\.cloudflareaccess\.com\/cdn-cgi\/access\/login\//.test(res.headers.get('Location') || '');
  // The admin API never answers without credentials
  const api = await get('/api/guestbook/admin');
  assert.ok(api.status === 401 || accessLogin(api), `admin API: ${api.status}`);
  // The review page always goes through an auth check, never straight from assets:
  // refused, sent to Access, or (token mode, where the page asks for the token) marked no-store
  for (const path of ['/admin/guestbook', '/admin/guestbook.html']) {
    const page = await get(path);
    assert.ok(page.status === 401 || accessLogin(page) || page.headers.get('Cache-Control') === 'no-store', `${path}: ${page.status} ${page.headers.get('Cache-Control')}`);
  }
});

test('guestbook: submissions without a bot-check token are refused', async () => {
  const res = await fetch(`${BASE}/api/guestbook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'integration test', message: 'should never be stored' }),
  });
  // closed (503) or failed bot check (403); never accepted
  assert.ok([403, 503].includes(res.status), `got ${res.status}`);
});
