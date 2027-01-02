// Each font comes in two parts, so a page loads only the letters it uses (scripts/split-fonts.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const at = (path) => new URL(`../public/${path}`, import.meta.url);
const css = await readFile(at('base.css'), 'utf8');
const faces = [...css.matchAll(/@font-face \{([\s\S]*?)\n\}/g)].map(([, rule]) => ({
  file: /\/fonts\/([\w-]+\.woff2)/.exec(rule)[1],
  letters: /unicode-range:([^;]+);/.exec(rule)?.[1].replace(/\s+/g, ' ').trim(),
}));
const split = faces.filter((f) => f.letters);

test('fonts: both parts of each are there, and say which letters they hold', async () => {
  const files = await readdir(at('fonts/'));
  assert.equal(split.length, 14);
  for (let i = 0; i < split.length; i += 2) {
    const [rest, core] = [split[i], split[i + 1]];
    assert.equal(rest.file.replace('-rest', '-core'), core.file);
    assert.ok(files.includes(rest.file) && files.includes(core.file), core.file);
    assert.equal(rest.letters, split[0].letters);
    assert.equal(core.letters, split[1].letters);
  }
});

test('fonts: a page shown in a frame shares them with the page around it', async () => {
  const { inParts } = await import('../public/js/maker/frames.js');
  const face = (file) => `@font-face { font-family: "x"; src: url(https://mubbie.dev/fonts/${file}.woff2) format("woff2"); font-weight: 500; }`;
  const got = inParts(`${face('caveat-500')}\nbody { color: red; }`);
  assert.ok(got.includes(`caveat-500-rest.woff2) format("woff2"); font-weight: 500; unicode-range: ${split[0].letters}; }`));
  assert.ok(got.includes(`caveat-500-core.woff2) format("woff2"); font-weight: 500; unicode-range: ${split[1].letters}; }`));
  assert.ok(got.endsWith('body { color: red; }'));
  assert.equal(inParts('body { color: red; }'), 'body { color: red; }');
});

test('fonts: every page asks for its styles before its fonts, and only for the common letters', async () => {
  for (const name of (await readdir(at(''))).filter((n) => n.endsWith('.html'))) {
    const head = (await readFile(at(name), 'utf8')).split('</head>')[0];
    const fonts = [...head.matchAll(/rel="preload" href="\/fonts\/([^"]+)"/g)];
    if (!fonts.length) continue;
    assert.ok(head.lastIndexOf('rel="stylesheet"') < fonts[0].index, name);
    for (const [, file] of fonts) assert.match(file, /-core\.woff2$/, name);
  }
});
