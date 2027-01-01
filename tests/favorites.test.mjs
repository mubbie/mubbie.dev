// The favorites data: every item is complete, links out over https, and points at a cover that exists.
// The reading and writing plan (/plan) borrows those covers, so it is checked here too.
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { format } from '../scripts/favorites.mjs';

const PUBLIC = new URL('../public/', import.meta.url);
const text = readFileSync(new URL('data/favorites.json', PUBLIC), 'utf8');
const data = JSON.parse(text);
const KINDS = ['book', 'film', 'tv', 'doc', 'game', 'album', 'song', 'podcast', 'thing', 'app', 'video', 'article', 'site'];
const shelves = [...data.favorites, ...data.list];
const items = shelves.flatMap((s) => s.items);
const planText = readFileSync(new URL('data/plan.json', PUBLIC), 'utf8');
const plan = JSON.parse(planText);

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

test('favorites: a list is a link to a whole list, drawn as a card: a count, what it is of, and whose', () => {
  const lists = items.filter((i) => i.list);
  assert.ok(lists.length >= 3);
  for (const it of lists) {
    assert.ok(!it.img, `${it.title} draws its own card`);
    const { n, of, from } = it.list;
    assert.ok([n, of, from].every((v) => typeof v === 'string' && v.trim()), it.title);
  }
});

test('favorites: covers are local webp files that exist, and every file is used', () => {
  for (const it of items.filter((i) => i.img)) {
    assert.match(it.img, /^\/img\/favorites\/[\w.-]+\.webp$/, it.title);
    assert.ok(existsSync(new URL(it.img.slice(1), PUBLIC)), `missing ${it.img}`);
  }
  const used = new Set([...items, ...plan.months.flatMap((m) => m.books)].map((i) => i.img?.split('/').pop()));
  const unused = readdirSync(new URL('img/favorites/', PUBLIC)).filter((f) => !used.has(f));
  assert.deepEqual(unused, []);
});

test('favorites: house style (no em dashes), and one item per line', () => {
  assert.ok(!text.includes('—'));
  assert.equal(text, format(data), 'run npm run favorites to reformat');
});

test('plan: months run in order without gaps, each with a topic, books and an essay', () => {
  let next = plan.months[0].month;
  for (const m of plan.months) {
    assert.equal(m.month, next);
    const [y, mo] = m.month.split('-').map(Number);
    next = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
    assert.ok(m.topic && m.books.length && Array.isArray(m.papers) && Array.isArray(m.spares), m.month);
    // Essays go out on a Sunday, except pointers on Thursday, December 31; short posts mostly do (file systems get a Thursday, GTA 6 New Year’s Day). Short posts in date order
    const days = m.posts.map((p) => p.day);
    assert.deepEqual(days, [...days].sort((a, b) => a - b), m.month);
    for (const p of [m.essay, ...m.posts]) {
      const date = new Date(Date.UTC(y, mo - 1, p.day));
      assert.ok(p.title.trim() && date.getUTCMonth() === mo - 1, `${m.month}-${p.day} ${p.title}`);
      if (p === m.essay && m.month !== '2026-12') assert.equal(date.getUTCDay(), 0, `${m.month}-${p.day} ${p.title}`);
    }
  }
});

test('plan: papers have a title, an author and an https link', () => {
  for (const m of plan.months) {
    for (const p of m.papers) {
      assert.ok(p.title && p.by, m.month);
      assert.match(p.url, /^https:\/\//, p.title);
    }
  }
});

test('plan: books have an author, an https link and a cover that exists; favorites are marked as rereads', () => {
  const read = new Set(data.favorites.find((s) => s.key === 'books').items.map((i) => i.title));
  for (const m of plan.months) {
    for (const b of m.books) {
      assert.ok(b.title && b.by, m.month);
      assert.match(b.url, /^https:\/\//, b.title);
      assert.match(b.img, /^\/img\/(favorites|plan)\/[\w.-]+\.webp$/, b.title);
      assert.ok(existsSync(new URL(b.img.slice(1), PUBLIC)), `missing ${b.img}`);
      if (b.reread) assert.ok(read.has(b.title), `${b.title} is not in favorite books`);
    }
  }
  assert.ok(!planText.includes('—'));
});
