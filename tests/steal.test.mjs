// The guide at /steal says the same thing in four places: the page, steal.md, the terminal's
// prompt, and the scripts that run its live parts. These keep them from drifting apart.
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

import { SITE_PROMPT } from '../public/js/terminal/commands/make.js';

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');
const html = read('public/steal.html');
const md = read('public/steal.md');
const js = read('public/js/steal.js');

const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
// Each part to steal: its name and the code printed for it
const parts = [...html.matchAll(/<article class="part" id="part-([\w-]+)">[\s\S]*?<pre[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)]
  .map(([, name, code]) => ({ name, code: plain(code) }));
const flush = (code) => code.split('\n').map((line) => line.trim()).filter(Boolean).join('\n');

test('steal: the prompt is the same on the page, in steal.md and in the terminal', () => {
  const printed = plain(html.match(/<pre class="prose" id="prompt"[^>]*>([\s\S]*?)<\/pre>/)[1]);
  assert.equal(printed, SITE_PROMPT);
  assert.ok(md.includes(SITE_PROMPT), 'steal.md has it word for word');
});

test('steal: eight parts, and every one is in steal.md as printed', () => {
  assert.equal(parts.length, 8);
  for (const { name, code } of parts) assert.ok(md.includes(code), `${name} is in steal.md`);
});

test('steal: each part runs the script printed beside it', () => {
  let ran = 0;
  for (const { name, code } of parts) {
    for (const [, script] of code.matchAll(/<script>\n([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => new vm.Script(script, { filename: `${name}.js` }), name);
      // The theme's script belongs in a real <head>; the page's own theme stands in for it
      if (name === 'theme') continue;
      // Printed inside a block so two parts never fight over a name; the page runs what is inside
      const body = script.trim().replace(/^\{\n/, '').replace(/\n\}$/, '');
      assert.ok(flush(js).includes(flush(body)), `${name}: js/steal.js runs the printed script`);
      ran += 1;
    }
  }
  assert.equal(ran, 5, 'clock, hello, copy, print and sunset');
});

test('steal: every file the guide names is in the repo', () => {
  const named = new Set([...html.matchAll(/<code>((?:public|workers|scripts|tests)\/[\w./-]*|wrangler\.jsonc|LICENSE)<\/code>/g)].map((m) => m[1]));
  assert.ok(named.size > 20, 'the file map is still there');
  const missing = [...named].filter((path) => !existsSync(new URL(path, ROOT)));
  assert.deepEqual(missing, []);
});

test('steal: thirteen steps, each with its own tick, and the same thirteen in steal.md', () => {
  const steps = [...html.matchAll(/data-step="([\w-]+)"/g)].map((m) => m[1]);
  assert.equal(steps.length, 13);
  assert.equal(new Set(steps).size, 13);
  const titles = [...html.matchAll(/<article class="step"[\s\S]*?<h3>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]));
  assert.equal(titles.length, 13);
  for (const title of titles) assert.ok(md.includes(title), `steal.md has “${title}”`);
  // A tick is remembered by its name, so two with one name would tick together
  const ticks = [...html.matchAll(/data-tick="([\w-]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ticks).size, ticks.length);
});

test('steal: every way to go online is in steal.md too', () => {
  const steps = html.match(/<article class="step" id="host"[\s\S]*?<\/article>/)[0];
  for (const [, href] of steps.matchAll(/href="(https:[^"]+)"/g)) assert.ok(md.includes(plain(href)), href);
});

test('steal: the page leaves room for the maker', () => {
  assert.ok(/<div id="maker">/.test(html));
});
