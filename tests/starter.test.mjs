import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { bodyOf, siteOf, toLink, toThing } from '../public/js/starter.js';

const live = await readFile(new URL('../public/js/starter-live.js', import.meta.url), 'utf8');

test('the maker: a link is a web page or an email, and nothing else', () => {
  assert.deepEqual(toLink('ada@email.com'), { href: 'mailto:ada@email.com', name: 'ada@email.com' });
  assert.deepEqual(toLink('github.com/ada'), { href: 'https://github.com/ada', name: 'GitHub' });
  for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'just words', 'file:///etc', 'https://me:secret@home.com', '']) assert.equal(toLink(bad), null, bad);
});

test('the maker: a line becomes a thing, with its link only when there is one', () => {
  assert.deepEqual(toThing('Tomato journal, what I grew, and lost, tomatoes.com'), { name: 'Tomato journal', about: 'what I grew, and lost', href: 'https://tomatoes.com/' });
  assert.deepEqual(toThing('The porch'), { name: 'The porch', about: '', href: null });
});

test('the maker: what people type stays text', () => {
  const nasty = '<script>x</script>"\'&';
  const html = bodyOf({ name: nasty, work: nasty, off: nasty, hellos: `${nasty}, hi`, things: `${nasty}, ${nasty}`, lately: nasty, city: nasty, links: nasty });
  assert.ok(!/<script|"'/.test(html));
});

test('the maker: the file stands on its own and leaves empty answers out', () => {
  const site = siteOf({ name: 'Ada', view: 'sea', color: 'clay', letters: 'plain', zone: 'Europe/Lisbon' }, live);
  assert.ok(site.startsWith('<!DOCTYPE html>') && site.includes('start(document);') && !site.includes('export function'));
  assert.equal(site.match(/<\/script>/g).length, 1);
  assert.ok(!/<h2>|goes here|undefined|null</.test(site.slice(site.indexOf('<body'), site.indexOf('<script>'))));
  assert.ok(!/(src|href)="(?!data:|https?:|mailto:)/.test(site));
});
