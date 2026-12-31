// The home sections' rows (public/js/section-html.js), which the build puts in the page
import { readFileSync } from 'node:fs';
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

test('waterfront: any weather report makes a picture, whole or with parts missing', async () => {
  const { between, live, read } = await import('../public/js/climate.js');
  const parts = ['cover', 'rain', 'snow', 'fog', 'thunder', 'wind', 'gust', 'wet', 'lying', 'frost', 'sunbreak', 'rainbow'];
  const readings = [{}, { cloud: 100, mm: 0, miles: 0, mph: 60, gustMph: 90, from: 200, f: 20 }, { cloud: 40, mm: 30, miles: 10, mph: 0, f: 90, earlier: [{ hours: 1, mm: 9, snow: false }, { hours: 6, mm: 4, snow: true }] }];
  for (const sky of [undefined, 'clear', 'partly', 'cloudy', 'fog', 'light', 'rain', 'snow', 'thunder']) {
    for (const r of readings) {
      const climate = read(r, sky);
      for (let t = 0; t < 4000; t += 37) {
        const now = live(climate, t, 0.5);
        for (const k of parts) assert.ok(now[k] >= 0 && now[k] <= 1, `${sky} ${k} is ${now[k]} at ${t}`);
        assert.ok(Math.abs(now.dir) >= 0.3 && Math.abs(now.dir) <= 1);
      }
    }
  }
  const [dry, wet, snow] = [read({ cloud: 10 }, 'clear'), read({}, 'rain'), read({ f: 30 }, 'snow')];
  assert.equal(dry.rain + dry.snow + dry.wet + dry.lying, 0);
  assert.ok(wet.rain > 0.5 && !wet.snow && snow.snow > 0.3 && !snow.rain && snow.lying > 0.5);
  // More rain falls harder, and the ground is still wet an hour after it stops
  assert.ok(read({ mm: 4 }, 'rain').rain > read({ mm: 0.5 }, 'rain').rain);
  assert.ok(read({ earlier: [{ hours: 1, mm: 3, snow: false }] }, 'clear').wet > 0.5);
  // While it rains there is always some falling
  for (let t = 0; t < 9000; t += 50) assert.ok(live(read({ mm: 0.1 }, 'light'), t).rain > 0.1, `dry at ${t}`);
  // New weather rolls in from the old and ends as itself
  assert.deepEqual([between(dry, wet, 0), between(dry, wet, 1)], [dry, wet]);
});

test('waterfront: fireworks around the drones from 23:50 to 00:10 every New Year’s Eve in Seattle, biggest at midnight', async () => {
  const { newYear, showSize } = await import('../public/js/moments.js');
  const size = (iso) => { const at = new Date(iso); const m = newYear(at); return m === null ? 0 : showSize((at - m) / 60000); };
  // Midnight in Seattle is 08:00 UTC
  for (const y of [2027, 2028, 2031, 2040]) {
    assert.equal(newYear(new Date(`${y}-01-01T07:55:00Z`)), Date.parse(`${y}-01-01T08:00:00Z`));
    assert.equal(newYear(new Date(`${y}-01-01T08:05:00Z`)), Date.parse(`${y}-01-01T08:00:00Z`));
    assert.equal(size(`${y}-01-01T07:49:59Z`), 0);
    assert.ok(size(`${y}-01-01T07:50:00Z`) > 0);
    assert.equal(size(`${y}-01-01T07:56:00Z`), 0, 'a clear sky for the drones');
    assert.equal(size(`${y}-01-01T08:00:00Z`), 1);
    assert.ok(size(`${y}-01-01T08:09:59Z`) > 0);
    assert.equal(size(`${y}-01-01T08:10:00Z`), 0);
  }
  // To the millisecond, whenever the page was opened
  assert.equal(newYear(new Date('2027-01-01T07:59:52.900Z')), Date.parse('2027-01-01T08:00:00Z'));
  assert.equal(newYear(new Date('2027-01-01T08:00:07.250Z')), Date.parse('2027-01-01T08:00:00Z'));
  // Midnight somewhere else, and midnight on any other day
  for (const iso of ['2027-01-01T00:00:00Z', '2027-01-01T05:00:00Z', '2027-01-02T08:00:00Z', '2027-07-05T07:00:00Z']) assert.equal(size(iso), 0, iso);
});

test('waterfront: New Year’s Eve runs in the Needle’s own order', async () => {
  const { eve, newYear, showing } = await import('../public/js/moments.js');
  const { colors, drawing, lightsUp, onWater } = await import('../public/js/needle.js');
  const midnight = Date.parse('2027-01-01T08:00:00Z');
  const on = (time) => { const at = new Date(time); return showing(eve(newYear(at), +at).show); };
  // Seattle's 22:00 is 06:00 UTC
  for (const [time, what] of [['05:59:59', ''], ['06:00:00', 'light show'], ['06:09:59', 'light show'], ['06:10:00', ''], ['06:30:00', 'light show'], ['07:05:00', 'light show'], ['07:30:00', 'light show'],
    ['07:40:00', ''], ['07:50:00', 'fireworks'], ['07:53:00', 'drones'], ['07:59:59', 'drones'], ['08:00:00', 'fireworks'], ['08:09:59', 'fireworks'], ['08:10:00', '']]) assert.equal(on(`2027-01-01T${time}Z`), what, time);
  assert.equal(showing(null), '');
  assert.deepEqual(eve(null), { party: 0, show: null });
  // The lights are only up while something says so, and come up and go down slowly
  for (let m = -125; m < 12; m += 0.01) {
    // They come up with the last six seconds of the countdown
    if (lightsUp(m) > 0 && !(m > -0.11 && m < 0)) assert.match(showing(m), /light show|fireworks/, `at ${m}`);
    assert.ok(Math.abs(lightsUp(m + 1 / 900) - lightsUp(m)) < 0.02, `a jump at ${m}`);
  }
  // The drones write the old year, count down a second at a time, and write the new one, whichever year it is
  const names = (from, to, year) => { const all = []; for (let s = from; s < to; s += 0.25) { const n = drawing(s, year)?.name; if (n !== all.at(-1)) all.push(n); } return all; };
  assert.deepEqual(names(-30, 30, 2027), ['2026', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '2027']);
  assert.deepEqual([drawing(-20, 2040).name, drawing(5, 2040).name], ['2039', '2040']);
  assert.deepEqual([drawing(-421, 2027), drawing(200, 2027)], [null, null]);
  assert.equal(new Set(names(-420, -60, 2027)).size, 10);
  for (let s = -420; s < 600; s += 3) for (const [x, , , c, k] of onWater(s / 60, 2027, 113, 1)) assert.ok(x > 113 && /^#[0-9a-f]{6}$/.test(c) && k > 0, `at ${s}`);
  // Nothing changes colour or goes out all at once, on the tower or in the drones' glow
  const seen = (s, wide) => { const q = onWater(s / 60, 2027, 113, 1).find((x) => x[1] === wide); return [1, 3, 5].map((i) => (q ? parseInt(q[3].slice(i, i + 2), 16) * q[4] : 0)); };
  for (const wide of [10, 20]) {
    for (let s = -421, was = seen(s, wide); s < 600; s += 0.05) {
      const is = seen(s, wide);
      assert.ok(is.every((c, i) => Math.abs(c - was[i]) < 10), `a jump at ${s}`);
      was = is;
    }
  }
  assert.equal(colors(0), null);
  assert.equal(colors(4).length, 2);
  assert.equal(midnight, newYear(new Date('2027-01-01T06:15:00Z')));
});

test('waterfront: the midnight row clears the drones and still opens without the light show', async () => {
  const { shellsAt } = await import('../public/js/waterfront.js');
  const needle = await import('../public/js/needle.js');
  const row = shellsAt(2.1, needle);
  assert.deepEqual(shellsAt(2.1), row);
  assert.equal(row.length, 5);
  assert.ok(row.every((f) => f.kind === 'peony' && f.y === row[0].y && f.y < 19 && f.light > 0));
  assert.ok(row[0].x < 299 && row[2].x === 299 && row[4].x > 299);
  assert.notDeepEqual(row[2].colors, row[0].colors);
  // On a 360-pixel phone nothing runs into the year or off the edge, and the sky is never empty for long
  let quiet = 0;
  for (let s = 0; s < 594; s += 0.5) {
    const up = shellsAt(s, needle, 140, 380);
    for (const f of up) assert.ok(f.x - f.r * 1.1 > 218 && f.x + f.r * 1.1 < 380, `${f.kind} at ${s}`);
    quiet = up.some((f) => f.light > 0.02) ? 0 : quiet + 0.5;
    assert.ok(quiet <= 5, `nothing up at ${s}`);
  }
  const kinds = new Set();
  for (let s = 0; s < 600; s++) {
    for (const f of shellsAt(s, needle)) {
      kinds.add(f.kind);
      if (s < 105) assert.ok(f.x - f.r * 1.1 > 190 && f.x + f.r * 1.1 < 407);
      const palette = needle.colors((s - f.a - 1) / 60);
      if (palette) assert.ok(palette.includes(f.colors));
    }
  }
  assert.deepEqual([...kinds].sort(), ['crackle', 'palm', 'peony', 'ring', 'willow']);
});

test('waterfront: race days follow the race list, on a bike or on foot', async () => {
  const { readFile } = await import('node:fs/promises');
  const { raceOn } = await import('../public/js/moments.js');
  const read = async (f) => JSON.parse(await readFile(new URL(`../public/data/${f}`, import.meta.url), 'utf8'));
  const seasons = [{ sport: 'ride', races: await read('races-2027.json') }, { sport: 'run', races: await read('races.json') }];
  const on = (day) => raceOn(day, seasons);
  assert.equal(on('2027-04-25'), 'ride');
  assert.equal(on('2027-03-14'), 'run', 'Shamrock Half');
  assert.deepEqual(['2027-05-20', '2027-05-21', '2027-05-22', '2027-05-23', '2027-05-24'].map(on), ['', 'run', 'run', 'run', '']);
  assert.equal(on('2026-04-18'), 'run', 'every race in a running season');
  assert.equal(on('2027-01-15'), '');
  const rows = (x) => [{ sport: 'run', races: [{ date: '2028-01-01', ...x }] }];
  assert.equal(raceOn('2028-01-01', rows({ tba: true })), '', 'a date still to confirm');
  assert.equal(raceOn('2028-01-01', rows({ completed: false })), '', 'a missed race');
  assert.equal(raceOn('2028-01-01', rows({ sport: 'ride' })), 'ride');
  assert.equal(raceOn('2028-01-01', rows({ sport: 7 })), 'run');
});

test('waterfront: Sundays are a run with two friends, unless there’s a race', async () => {
  const { readFile } = await import('node:fs/promises');
  const { outing } = await import('../public/js/moments.js');
  const read = async (f) => JSON.parse(await readFile(new URL(`../public/data/${f}`, import.meta.url), 'utf8'));
  const seasons = [{ sport: 'ride', races: await read('races-2027.json') }, { sport: 'run', races: await read('races.json') }];
  const on = (day, loaded) => outing(day, seasons, loaded);
  assert.deepEqual(on('2027-01-17'), { sport: 'run', friends: 2, race: false }, 'an ordinary Sunday');
  assert.deepEqual(on('2027-01-18'), { sport: 'ride', friends: 0, race: false }, 'a Monday');
  assert.deepEqual(on('2027-03-14'), { sport: 'run', friends: 4, race: true }, 'five of us at the Shamrock Half');
  assert.deepEqual(on('2027-02-28'), { sport: 'ride', friends: 3, race: true }, 'a bike race on a Sunday stays a bike race');
  // Before the races load there's no telling, so nobody starts running and then gets on a bike
  assert.deepEqual(on('2027-01-17', false), { sport: 'ride', friends: 0, race: false });
});

test('races: the hills follow the real distances', async () => {
  const { readFile } = await import('node:fs/promises');
  const { hills } = await import('../public/js/races.js');
  const read = async (f) => JSON.parse(await readFile(new URL(`../public/data/${f}`, import.meta.url), 'utf8'));
  for (const season of [await read('races-2027.json'), await read('races.json')]) {
    const tops = hills(season); // percent down from the top, so a longer race is a smaller number
    season.forEach((a, i) => {
      if (a.sport !== undefined && !(Number(a.miles) > 0)) assert.equal(a.name, 'Volunteer Park Criterium', `${a.name} has its miles`);
      assert.ok(tops[i] >= 20 && tops[i] <= 90, `${a.name} stays on the trail`);
      season.forEach((b, j) => { if (a.miles > b.miles) assert.ok(tops[i] < tops[j], `${a.name} is above ${b.name}`); });
    });
  }
  assert.deepEqual(hills([{ miles: 'far' }, {}]), [55, 55], 'no distances, a flat road');
  assert.ok(hills([{ miles: 100 }, {}]).every(Number.isFinite));
});

test('lately: a row steps back only through a past that makes sense, and its text stays text', () => {
  const row = (was) => latelyRows([{ label: 'reading', value: 'Now', was }]);
  const html = row([{ value: '<b>Then</b>', url: 'javascript:alert(1)', when: 'November' }, { value: 'no month' }, null]);
  assert.ok(html.includes('<button class="back" type="button">'));
  const was = JSON.parse(html.match(/data-was="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  assert.deepEqual(was, [{ value: '<b>Then</b>', url: '', when: 'November' }]);
  assert.ok(!html.includes('<b>Then'));
  assert.ok(!row([]).includes('button'), 'no past, no button');
  assert.ok(!row('nope').includes('button'));
});

test('race courses: the hills stay inside the card, and a race without a course gets a level road', async () => {
  const { courseOf, roadFor } = await import('../public/js/courses.js');
  const chilly = courseOf('Chilly Hilly');
  assert.equal(chilly.ft, 2181);
  for (const { name } of JSON.parse(readFileSync(new URL('../public/data/races-2027.json', import.meta.url), 'utf8'))) {
    const course = courseOf(name);
    if (!course) continue;
    assert.ok(course.hills.length > 40, name);
    assert.ok(course.hills.every((h) => h >= 0 && h <= 100), name);
    const { d, start, end } = roadFor(course.hills, 294, 76);
    assert.ok(!/NaN|undefined|Infinity/.test(d), name);
    const ys = d.match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2);
    assert.ok(Math.min(...ys) >= 19 && Math.max(...ys) <= 59, `${name} stays inside the card`);
    assert.equal(start[0], 6);
    assert.equal(end[0], 283);
  }
  // A race nobody has mapped gets a level road, and no invented climb
  assert.equal(courseOf('Somewhere New'), null);
  assert.equal(courseOf('constructor'), null);
  const level = roadFor(undefined, 294, 76);
  assert.equal(level.start[1], level.end[1]);
});
