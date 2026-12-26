// The home sections' rows (public/js/section-html.js), which the build puts in the page
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.location ??= { href: 'https://mubbie.dev/' };
const { writingRows, latelyRows, bucketRows, dockItems } = await import('../public/js/section-html.js');

test('sections: data is text, never markup', () => {
  const dock = dockItems([
    { icon: 'img/tools/notion.webp', name: '<b id="pwn">x</b>', note: '"><img src=x onerror=window.__pwned=1>', url: 'https://example.com' },
    { icon: 'javascript:alert(1)', name: 'bad icon', note: 'n', url: 'javascript:alert(1)' },
  ]);
  assert.equal((dock.match(/class="dock-item"/g) || []).length, 1, 'the javascript: link is dropped');
  assert.ok(dock.includes('aria-label="&lt;b id=&quot;pwn&quot;&gt;x&lt;/b&gt;"'));
  assert.ok(!dock.includes('<img src=x'));

  const lately = latelyRows([{ label: 'reading', value: '<script>window.__pwned=2</script>', url: 'javascript:alert(1)' }]);
  assert.ok(lately.includes('&lt;script&gt;'));
  assert.ok(!lately.includes('href='), 'an unsafe link becomes plain text');

  const bucket = bucketRows([{ item: '<i>pwn</i>', done: true, note: '<b>n</b>' }]);
  assert.ok(bucket.includes('<s>&lt;i&gt;pwn&lt;/i&gt;</s>'));
  assert.ok(bucket.includes('&lt;b&gt;n&lt;/b&gt;'));

  const posts = writingRows([{ title: '<img src=x onerror=1>', canonical_url: 'https://notebook.mubbie.dev/p/x', post_date: 'garbage', wordcount: 'lots' }]);
  assert.ok(posts.includes('<h3>&lt;img src=x onerror=1&gt;</h3>'));
  assert.ok(posts.includes('<div class="meta"></div>'), 'a bad date and word count show nothing');
});

test('sections: bad rows are skipped, and an empty list throws so the page can say so', () => {
  assert.throws(() => latelyRows([null, { label: '', value: 'x' }]));
  assert.throws(() => bucketRows('nope'));
  assert.throws(() => dockItems([{ name: 'x', url: 'javascript:1' }]));
  assert.throws(() => writingRows([]));
  assert.equal((latelyRows([null, { label: 'a', value: 'b' }]).match(/currently-item/g) || []).length, 1);
});

test('sections: featured bucket items come first, the rest fold away', () => {
  const html = bucketRows([{ item: 'c' }, { item: 'b', featured: 2 }, { item: 'a', featured: 1 }]);
  assert.ok(html.indexOf('>a<') < html.indexOf('>b<'));
  assert.ok(html.indexOf('<details>') < html.indexOf('>c<'));
});

test('sections: a post shows the day it went out in Seattle, not in London', async () => {
  const { seattleDay, postDate, shortDate } = await import('../public/js/util.js');
  // Published 17:29 on Apr 27 in Seattle, which is already Apr 28 in UTC
  assert.equal(seattleDay('2026-04-28T00:29:07.967Z'), '2026-04-27');
  assert.equal(postDate('2026-04-28T00:29:07.967Z'), 'Apr 27, 2026');
  assert.equal(shortDate('2026-04-28T00:29:07.967Z'), 'Apr 27');
  // Plain dates (races, plans) stay the day they say
  assert.equal(seattleDay('2026-05-12'), '2026-05-12');
  assert.equal(postDate('nonsense'), '');
  assert.ok(writingRows([{ title: 'Agents are Loops', canonical_url: 'https://notebook.mubbie.dev/p/agents', post_date: '2026-04-28T00:29:07.967Z' }])
    .includes('datetime="2026-04-27"'));
});

test('weather: every code has an emoji and a picture that agree', async () => {
  const { readFile } = await import('node:fs/promises');
  const { skyFor } = await import('../public/js/weather.js');
  const source = await readFile(new URL('../public/js/weather.js', import.meta.url), 'utf8');
  const codes = [...source.matchAll(/^  (\d{3}): '([^']+)'/gm)].map(([, code, emoji]) => [Number(code), emoji]);
  assert.equal(codes.length, 48);
  const allowed = {
    clear: ['☀️'], partly: ['⛅'], cloudy: ['☁️'], fog: ['🌫️'], light: ['🌦️', '🌧️'], rain: ['🌧️'], snow: ['🌨️', '❄️'], thunder: ['⛈️'],
  };
  for (const [code, emoji] of codes) assert.ok(allowed[skyFor(code)].includes(emoji), `${code} ${emoji} draws ${skyFor(code)}`);
  // Both rains share an emoji, so the light ones are named
  assert.deepEqual([176, 182, 374, 302, 392, 395, 389].map(skyFor), ['light', 'light', 'light', 'rain', 'snow', 'snow', 'thunder']);
  assert.equal(skyFor(999), 'clear');
});
