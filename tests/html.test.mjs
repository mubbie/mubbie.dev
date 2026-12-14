// Inline <script> blocks aren't loaded by any other unit test; a syntax error in one
// silently kills the page (the admin review page shipped like that once).
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const PUBLIC = new URL('../public/', import.meta.url);

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return htmlFiles(new URL(`${e.name}/`, dir));
    return e.name.endsWith('.html') ? [new URL(e.name, dir)] : [];
  });
}

for (const file of htmlFiles(PUBLIC)) {
  const name = file.pathname.slice(PUBLIC.pathname.length);
  test(`inline scripts parse: ${name}`, () => {
    const html = readFileSync(file, 'utf8');
    // classic inline scripts only (no src, not modules or JSON-LD)
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?:module|application\/ld\+json)")[^>]*>([\s\S]*?)<\/script>/g)];
    for (const [, code] of scripts) {
      assert.doesNotThrow(() => new vm.Script(code, { filename: name }), name);
    }
  });
}

// iOS draws ↗ (U+2197) as an emoji, so outbound arrows come from CSS instead
test('no typed ↗ arrows in the pages or the Lately data', () => {
  const files = [...htmlFiles(PUBLIC), new URL('data/currently.json', PUBLIC)];
  const offenders = files.filter((f) => readFileSync(f, 'utf8').includes('↗'))
    .map((f) => f.pathname.slice(PUBLIC.pathname.length));
  assert.deepEqual(offenders, []);
});

// The Content-Security-Policy in public/_headers allows inline scripts by hash only
test('every inline script is allowed by its hash in the Content-Security-Policy', () => {
  const headers = readFileSync(new URL('_headers', PUBLIC), 'utf8');
  const csp = /^\s+Content-Security-Policy: (.*)$/m.exec(headers)?.[1] ?? '';
  const missing = htmlFiles(PUBLIC).flatMap((file) => {
    const html = readFileSync(file, 'utf8');
    return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
      .map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
      .filter((hash) => !csp.includes(hash))
      .map((hash) => `${file.pathname.slice(PUBLIC.pathname.length)}: ${hash}`);
  });
  assert.deepEqual(missing, [], 'add these to script-src in public/_headers (and drop the old ones)');
});
