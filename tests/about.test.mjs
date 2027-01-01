// /mubbie.md, the whole site as plain text (scripts/about.mjs and workers/about.js), made here
// from the real pages and data files.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { aboutText, notebookRows } from '../scripts/about.mjs';
import { withLena } from '../workers/lena-posts.js';
import worker from '../workers/index.js';

const page = (name) => readFile(new URL(`../public/${name}.html`, import.meta.url), 'utf8');
const data = async (name) => JSON.parse(await readFile(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));
const [home, connect, lena] = await Promise.all(['index', 'connect', 'lena'].map(page));
const [currently, races, races2027, bucketlist, plan, places, uses, favorites] = await Promise.all(
  ['currently', 'races', 'races-2027', 'bucketlist', 'plan', 'places', 'uses', 'favorites'].map(data));
const all = { currently, races, races2027, bucketlist, plan, places, uses, favorites };

const post = (n) => ({ title: `Essay ${n}`, slug: `essay-${n}`, canonical_url: `https://notebook.mubbie.dev/p/essay-${n}`, post_date: '2026-12-01T18:00:00Z', wordcount: 1000 });
const make = (over = {}) => aboutText({ pages: { home, connect, lena }, data: all, posts: [post(1), post(2)], playlist: 'abc123', mine: 'The opinions are mine.', ...over });
const text = make();
const section = (title) => text.split(`\n## ${title}\n`)[1].split('\n## ')[0];

test('everything on the site is in the text, under its own heading', () => {
  const holds = (title, names) => names.forEach((name) => assert.ok(section(title).includes(name), `${title} is missing ${name}`));
  holds('Lately', currently.map((x) => x.value));
  holds('My 2027 races', races2027.map((r) => r.fullName ?? r.name));
  holds('My 2026 races', races.map((r) => r.fullName ?? r.name));
  holds('The bucket list', bucketlist.map((x) => x.item));
  holds('Places to go', places.places.map((p) => p.name));
  holds('My favorite tools', uses.map((t) => t.name));
  holds('My favorite things', favorites.favorites.flatMap((s) => [s.label, ...s.items.map((x) => x.title)]));
  holds('My list', favorites.list.flatMap((s) => [s.label, ...s.items.map((x) => x.title)]));
  holds('What I’m reading and writing', plan.months.flatMap((m) => [m.topic, ...m.books.map((b) => b.title), ...m.papers.map((p) => p.title), ...m.posts.map((p) => p.title)]));
  const ways = [...connect.matchAll(/<div class="copy">\s*<h3>([^<]+)<\/h3>/g)].map(([, name]) => name.replace(/&rsquo;/g, '’'));
  assert.ok(ways.length >= 8);
  holds('Ways to link up', ways);
  const projects = home.split('<section id="projects"')[1].split('</section>')[0].split('project-card').length - 1;
  assert.equal(section('Things I make').match(/^### /gm).length, projects);
});

test('the text reads clean', () => {
  assert.doesNotMatch(text, /\b(undefined|null|NaN)\b|\[object/);
  assert.doesNotMatch(text, /<\/?(a|p|span|b|em|div|svg)\b/, 'no HTML left behind');
  assert.doesNotMatch(text, /&(amp|rsquo|nbsp|#\d+);/, 'no HTML codes left behind');
  assert.doesNotMatch(text, /—/, 'no em dashes');
  assert.doesNotMatch(text, /\n{3}/, 'no gaps');
});

test('the note about Microsoft is in the text, without its star', () => {
  assert.match(text, /same data as the site\. The opinions are mine\./);
  assert.throws(() => make({ mine: undefined }), /found no disclaimer/);
  assert.match(text, /\/en\/security\)\.\n/);
});

test('group invites and the shared planning sheet stay out of it', () => {
  assert.match(connect, /chat\.whatsapp\.com/);
  assert.doesNotMatch(text, /chat\.whatsapp\.com|docs\.google\.com/);
});

test('a page that changed shape stops the build', () => {
  assert.throws(() => make({ pages: { home, connect: connect.replace('id="soccer"', 'id="football"'), lena } }), /mubbie\.md: found no way to link up "soccer"/);
  assert.throws(() => make({ playlist: undefined }), /found no playlist/);
});

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const env = { ASSETS: { fetch: async (req) => (new URL(req.url).pathname === '/data/mubbie.txt' ? new Response(text) : new Response('', { status: 404 })) } };
const get = (method = 'GET') => worker.fetch(new Request('https://mubbie.dev/mubbie.md', { method }), env, { waitUntil() {} });

test('/mubbie.md is plain text with the newest essays, and nothing else changes', async () => {
  globalThis.fetch = async () => Response.json({ posts: [post(3), post(2), post(1)] });
  const res = await get();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(await res.text(), text.replace(notebookRows([post(1), post(2)]), notebookRows(withLena([post(3), post(2), post(1)]))));
});

test('/mubbie.md keeps the built list when the essays can’t be read', async (t) => {
  t.mock.method(console, 'error', () => {});
  globalThis.fetch = async () => new Response('', { status: 503 });
  assert.equal(await (await get()).text(), text);
});

test('a HEAD to /mubbie.md asks for nothing', async () => {
  globalThis.fetch = async () => assert.fail('asked upstream');
  const res = await get('HEAD');
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '');
});
