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
