// The favorites data: every item is complete, links out over https, and points at a cover that exists.
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { format } from '../scripts/favorites.mjs';

const PUBLIC = new URL('../public/', import.meta.url);
const text = readFileSync(new URL('data/favorites.json', PUBLIC), 'utf8');
const data = JSON.parse(text);
const KINDS = ['book', 'film', 'tv', 'doc', 'game', 'album', 'song', 'podcast', 'thing', 'app', 'video', 'article'];
const shelves = [...data.favorites, ...data.list];
const items = shelves.flatMap((s) => s.items);

test('favorites: every shelf has a key, a label, a known kind, and items', () => {
  const keys = new Set();
  for (const s of shelves) {
    assert.match(s.key, /^[a-z]+$/, s.key);
    assert.ok(s.label && KINDS.includes(s.kind) && s.items.length, s.key);
  }
  for (const s of data.favorites) { assert.ok(!keys.has(s.key), `duplicate ${s.key}`); keys.add(s.key); }
});

test('favorites: every item has a title and an https link', () => {
  for (const it of items) {
    assert.ok(typeof it.title === 'string' && it.title.trim(), JSON.stringify(it));
    assert.match(it.url ?? '', /^https:\/\//, it.title);
  }
});

test('favorites: covers are local webp files that exist, and every file is used', () => {
  for (const it of items.filter((i) => i.img)) {
    assert.match(it.img, /^\/img\/favorites\/[\w.-]+\.webp$/, it.title);
    assert.ok(existsSync(new URL(it.img.slice(1), PUBLIC)), `missing ${it.img}`);
  }
  const used = new Set(items.map((i) => i.img?.split('/').pop()));
  const unused = readdirSync(new URL('img/favorites/', PUBLIC)).filter((f) => !used.has(f));
  assert.deepEqual(unused, []);
});

test('favorites: house style (no em dashes), and one item per line', () => {
  assert.ok(!text.includes('—'));
  assert.equal(text, format(data), 'run npm run favorites to reformat');
});
