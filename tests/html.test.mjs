// Inline <script> blocks aren't loaded by any other unit test; a syntax error in one
// silently kills the page (the admin review page shipped like that once).
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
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

// Every project row ends in the same ↗, the Lena page included
test('the home page project rows all share one arrow', () => {
  const html = readFileSync(new URL('index.html', PUBLIC), 'utf8');
  const rows = html.split('\n').filter((line) => line.includes('class="project project-card'));
  assert.equal(rows.length, 5);
  const arrows = rows.map((row) => [...row.matchAll(/<path d="([^"]+)"/g)].at(-1)?.[1]);
  assert.deepEqual([...new Set(arrows)], ['M6 18 18 6M6 6h12v12']);
});

// The Content-Security-Policy in public/_headers allows inline scripts by hash only
const csp = () => /^\s+Content-Security-Policy: (.*)$/m.exec(readFileSync(new URL('_headers', PUBLIC), 'utf8'))?.[1] ?? '';
// The sources of the script-src directive alone: a hash under style-src allows no script
const scriptSources = (policy) => policy.split(';').map((d) => d.trim().split(/\s+/))
  .find(([directive]) => directive === 'script-src')?.slice(1) ?? [];
const inlineScriptHashes = () => htmlFiles(PUBLIC).flatMap((file) => {
  const html = readFileSync(file, 'utf8');
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(([, code]) => ({
    file: file.pathname.slice(PUBLIC.pathname.length),
    hash: `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
  }));
});
const missingHashes = (policy, scripts) => scripts.filter(({ hash }) => !scriptSources(policy).includes(hash));
const staleHashes = (policy, scripts) => {
  const used = new Set(scripts.map(({ hash }) => hash));
  return scriptSources(policy).filter((source) => /^'sha256-/.test(source) && !used.has(source));
};

test('only script-src hashes count: a hash under another directive allows no script', () => {
  const scripts = [{ file: 'a.html', hash: "'sha256-AAAA'" }];
  assert.deepEqual(missingHashes("default-src 'self'; style-src 'sha256-AAAA'; script-src 'self'", scripts), scripts);
  assert.deepEqual(missingHashes("script-src 'self' 'sha256-AAAA'; style-src 'self'", scripts), []);
  assert.deepEqual(missingHashes("script-src-elem 'sha256-AAAA'", scripts), scripts);
  assert.deepEqual(staleHashes("script-src 'self'; style-src 'sha256-BBBB'", scripts), []);
  assert.deepEqual(staleHashes("script-src 'sha256-AAAA' 'sha256-BBBB'", scripts), ["'sha256-BBBB'"]);
});

test('every inline script is allowed by its hash in the Content-Security-Policy', () => {
  const missing = missingHashes(csp(), inlineScriptHashes()).map(({ file, hash }) => `${file}: ${hash}`);
  assert.deepEqual(missing, [], 'add these to script-src in public/_headers (and drop the old ones)');
});

// A hash no script has any more still allows that old script to run if it's ever injected
test('every script hash in the Content-Security-Policy belongs to an inline script', () => {
  assert.deepEqual(staleHashes(csp(), inlineScriptHashes()), [], 'drop these from script-src in public/_headers');
});

// Small covers come from copies that npm run thumbs makes; a new cover needs its copy
test('every thumbnail the pages and plan.json use exists (npm run thumbs)', async () => {
  const { FAN, planCovers, thumb } = await import('../scripts/thumbs.mjs');
  const wanted = [...FAN.map((src) => thumb(src, 192)), ...(await planCovers()).map((src) => thumb(src, 240))];
  const inPages = htmlFiles(PUBLIC).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/"(\/img\/thumbs\/[^"]+)"/g)].map((m) => m[1]));
  assert.ok(inPages.length >= 5, 'the fans use thumbnails');
  const missing = [...wanted, ...inPages].filter((src) => !existsSync(new URL(src.slice(1), PUBLIC)));
  assert.deepEqual(missing, [], 'run npm run thumbs');
});

// Each page's link preview is its own picture, at the size the tags promise
test('every link preview has its picture, 1200 by 630', () => {
  const seen = new Set();
  for (const page of ['index', 'places', 'connect', 'favorites', 'plan', 'lena', 'steal']) {
    const html = readFileSync(new URL(`${page}.html`, PUBLIC), 'utf8');
    const image = html.match(/property="og:image" content="https:\/\/mubbie\.dev\/([^"?]+)/)?.[1];
    assert.ok(image, `${page} has a preview picture`);
    assert.ok(html.includes(`name="twitter:image" content="https://mubbie.dev/${image}`), `${page} shows the same one on Twitter`);
    const png = readFileSync(new URL(image, PUBLIC));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], image);
    seen.add(image);
  }
  assert.equal(seen.size, 7, 'no two pages share a picture');
});
