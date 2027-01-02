// Browser tests for the homepage, the terminal drawer, and the 404 page.
// Run: npm run test:browser   (desktop Chrome/Safari/Firefox + iPhone/Android emulation)

import { test, expect } from '@playwright/test';

const isMobile = (testInfo) => ['iphone', 'android'].includes(testInfo.project.name);
const SECTIONS = ['projects', 'notebook', 'lately', 'races', 'bucketlist', 'connect'];

// Record window.open calls instead of opening tabs. `window.__blockPopups = true` simulates a blocker.
async function stubWindowOpen(page) {
  await page.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => {
      if (window.__blockPopups) return null;
      window.__opened.push(String(url));
      return {};
    };
  });
}

// Four posts without reaching Substack, so the page and its tests don't depend on it
const POSTS = [
  { title: 'Agents are Loops', slug: 'a', canonical_url: 'https://notebook.mubbie.dev/p/agents-are-loops', post_date: '2026-04-28T00:29:07.967Z', wordcount: 8773 },
  { title: 'ChatGPT Doesn’t Think. It Pays Attention.', slug: 'b', canonical_url: 'https://notebook.mubbie.dev/p/chatgpt', post_date: '2026-04-27T15:43:57.160Z', wordcount: 11639 },
  { title: 'Getting Lean Before GTA 6', slug: 'c', canonical_url: 'https://notebook.mubbie.dev/p/gta', post_date: '2026-02-21T18:19:33.159Z', wordcount: 6759 },
  { title: 'Garbage Collection (More Like Recycling)', slug: 'd', canonical_url: 'https://notebook.mubbie.dev/p/gc', post_date: '2026-02-17T08:10:28.668Z', wordcount: 3035 },
  { title: 'A Fifth Post', slug: 'e', canonical_url: 'https://notebook.mubbie.dev/p/fifth', post_date: '2026-01-10T18:00:00.000Z', wordcount: 2000 },
  { title: 'A Sixth Post', slug: 'f', canonical_url: 'https://notebook.mubbie.dev/p/sixth', post_date: '2026-01-05T18:00:00.000Z', wordcount: 1500 },
];

async function load(page, path = '/', { posts = true, hello = 0 } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await stubWindowOpen(page);
  // The greeting is random on each visit; pin it ("What’s poppin’" is first) unless a test wants chance
  if (hello !== null) await page.addInitScript((i) => { window.__hello = i; }, hello);
  if (posts) await page.route('**/api/posts?limit=6', (r) => r.fulfill({ json: POSTS }));
  await page.goto(path);
  await expect(page.locator('.race-item')).toHaveCount(16);
  await expect(page.locator('.writing-item').first()).toBeVisible();
  return errors;
}

// Open the terminal drawer the way a keyboard user does, and return its input once its code has loaded
async function openTerm(page) {
  if (await page.locator('#shade').isHidden()) {
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press('/');
    await expect(page.locator('#shade')).toBeVisible();
  }
  await expect(page.locator('#terminal[data-ready]')).toHaveCount(1);
  return page.locator('#terminal-input');
}

// clear empties the screen down to the welcome line
async function expectClearedToIntro(page) {
  await expect(page.locator('#terminal-history > *')).toHaveCount(1);
  await expect(page.locator('#terminal-history .intro')).toHaveText('This is my terminal. Type help to see what it can do.');
}

// Type a command into the terminal and return its output
async function run(page, cmd, { wait = 0 } = {}) {
  const input = await openTerm(page);
  await page.evaluate(() => { document.getElementById('terminal-history').innerHTML = ''; });
  await input.fill(cmd);
  await input.press('Enter');
  if (wait) await page.waitForTimeout(wait);
  return page.locator('#terminal-history').innerText();
}

// Resolve once smooth scrolling has stopped (scrollY unchanged across two samples)
async function scrollSettled(page) {
  let prev = -1;
  await expect.poll(async () => {
    const y = await page.evaluate(() => window.scrollY);
    const still = y === prev;
    prev = y;
    return still;
  }, { intervals: [200], timeout: 10_000 }).toBe(true);
  return prev;
}

const seattleToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());

// ─── Page content ───

test('homepage renders every section with no script errors', async ({ page }) => {
  const errors = await load(page);
  await expect(page.locator('.project-card')).toHaveCount(6);
  await expect(page.locator('.writing-item')).toHaveCount(6);
  const currently = await (await page.request.get('/data/currently.json')).json();
  await expect(page.locator('.currently-item')).toHaveCount(currently.length);
  await expect(page.locator('.dock-item')).toHaveCount(7);
  await expect(page.locator('.bucket-item')).toHaveCount(12);
  await expect(page.locator('.connect-link')).toHaveCount(7);
  await expect(page.locator('#connect .join')).toHaveAttribute('href', /^https:\/\/chat\.whatsapp\.com\//);
  await expect(page.locator('#helloText')).toHaveText('What’s poppin’');
  await expect(page.locator('h1')).toHaveText('I’m Mubbie');
  await expect(page.locator('.punch p')).toHaveText([
    'Engineer at Microsoft Security*.',
    'After hours, I write, train and help build Lena.',
    'Hiring? Here’s my résumé.',
  ]);
  await expect(page.locator('.punch a', { hasText: 'write' })).toHaveAttribute('href', '#notebook');
  await expect(page.locator('.punch a', { hasText: 'train' })).toHaveAttribute('href', '#races');
  // House style: no em dashes anywhere a visitor can read
  expect(await page.title()).not.toContain('—');
  expect(await page.evaluate(() => document.body.innerText)).not.toContain('—');
  expect(await page.locator('meta[name="description"]').getAttribute('content')).not.toContain('—');
  expect(errors).toEqual([]);
});

test('writing: titles, dates with the year, and read times', async ({ page }) => {
  await load(page);
  const items = page.locator('.writing-item');
  for (const [i, post] of POSTS.entries()) {
    await expect(items.nth(i).locator('h3')).toHaveText(post.title);
    await expect(items.nth(i).locator('time')).toHaveText(/^[A-Z][a-z]{2} \d{1,2}, 2026$/);
    await expect(items.nth(i).locator('.read')).toHaveText(`${Math.round(post.wordcount / 250)} min read`);
    await expect(items.nth(i)).toHaveAttribute('href', post.canonical_url);
    await expect(items.nth(i)).toHaveAttribute('target', '_blank');
  }
  // The "more" link stays after the posts, then the plan
  await expect(page.locator('#notebook > .writing-item ~ .outlinks + .planLink:last-child')).toBeVisible();
});

test('home: no section menu, and gx docs sit beside the gx name', async ({ page }) => {
  await load(page);
  await expect(page.locator('header nav')).toHaveCount(0);
  const gx = page.locator('#projects .gx');
  await expect(gx.locator('h3 a').first()).toHaveAttribute('href', 'https://github.com/mubbie/gx-cli');
  await expect(gx.locator('.docs')).toHaveAttribute('href', 'https://gx.mubbie.dev');
  await expect(page.locator('#projects .outlinks a')).toHaveText(['More projects on GitHub', 'Make your own site']);
  await gx.scrollIntoViewIfNeeded();
  // a tap on the description still opens the repo, and docs stays its own link
  const box = await gx.locator('p').boundingBox();
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('a')?.href, [box.x + 10, box.y + box.height / 2])).toBe('https://github.com/mubbie/gx-cli');
  const docs = await gx.locator('.docs').boundingBox();
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('a')?.href, [docs.x + docs.width / 2, docs.y + docs.height / 2])).toBe('https://gx.mubbie.dev/');
});

test('races: opens on the right season and event, and every control walks it', async ({ page }, testInfo) => {
  await load(page);
  const seasons = {
    2026: await (await page.request.get('/data/races.json')).json(),
    2027: await (await page.request.get('/data/races-2027.json')).json(),
  };
  const today = seattleToday();
  const thisYear = Number(today.slice(0, 4));
  let opened = seasons[thisYear] ? thisYear : 2027;
  if (seasons[opened].every((r) => typeof r.completed === 'boolean') && seasons[opened + 1]) opened += 1;
  await expect(page.locator(`#y${opened}`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`#trail-${opened}`)).toBeVisible();

  for (const year of [2027, 2026]) {
    const events = seasons[year];
    await page.locator(`#y${year}`).click();
    await expect(page.locator(`#y${year}`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`#trail-${year}`)).toBeVisible();
    await expect(page.locator(`#trail-${year === 2027 ? 2026 : 2027}`)).toBeHidden();
    await expect(page.locator(`#trail-${year} .pin`)).toHaveCount(events.length);
    await expect(page.locator('#allEvents summary')).toHaveText(`All ${events.length} events in ${year}`);
    const list = page.locator(year === 2027 ? '#race-rail' : '#races-list');
    await expect(list.locator('.entry')).toHaveCount(events.length);
    // Default event: the next one still to come, else the goal
    const next = events.findIndex((x) => x.completed === undefined && (x.endDate || x.date) >= today);
    const start = next >= 0 ? next : Math.max(0, events.findIndex((x) => x.goal));
    const where = page.locator('#where');
    await expect(where.locator('time')).toContainText(`${start + 1} of ${events.length}`);
    await expect(where.locator('a')).toContainText(events[start].name);
    // → and ← step, wrapping around
    await page.locator('#stop [data-step="1"]').click();
    await expect(where.locator('a')).toContainText(events[(start + 1) % events.length].name);
    await page.locator('#stop [data-step="-1"]').click();
    await page.locator('#stop [data-step="-1"]').click();
    await expect(where.locator('a')).toContainText(events[(start - 1 + events.length) % events.length].name);
    // A pin (on phones, the scrubber) jumps straight there
    if (isMobile(testInfo)) await page.locator(`#trail-${year} .scrubber`).fill('2');
    else await page.locator(`#trail-${year} .pin`).nth(2).click();
    await expect(where.locator('a')).toContainText(events[2].name);
    await expect(page.locator(`#trail-${year} .pin`).nth(2)).toHaveAttribute('aria-pressed', 'true');
    // The full list's locate buttons do the same
    await page.locator('#allEvents summary').click();
    await list.locator('.locate').last().click();
    await expect(where.locator('a')).toContainText(events.at(-1).name);
    await page.locator('#allEvents summary').click();
  }
  // Totals for the finished season
  const done = seasons[2026];
  await expect(page.locator('#totals')).toHaveText(
    `${done.filter((x) => x.completed).length} finishes · ${done.filter((x) => x.pr).length} PRs · ${done.filter((x) => x.completed === false).length} missed`,
  );
  await expect(page.locator('.raceintro h2')).toHaveText(/^My first 26\.2/);
  await expect(page.locator('.raceintro .hlink')).toHaveAttribute('aria-label', 'Copy a link to My first 26.2');
  await expect(page.locator('.raceintro p')).toHaveText('I missed the Lake Washington half in October with an injury. Six weeks later I ran my first marathon.');
  await page.locator('#y2027').click();
  await expect(page.locator('.raceintro h2')).toHaveText(/^Riding to Vancouver/);
  await expect(page.locator('.raceintro .hlink')).toHaveAttribute('aria-label', 'Copy a link to Riding to Vancouver');
  await expect(page.locator('.raceintro p')).toHaveText('In August I’m biking 184 miles from Seattle to Vancouver. I kept one half marathon and a HYROX race on the calendar, both with friends.');
  // TBA dates say so instead of showing a made-up day
  for (const [i, r] of seasons[2027].entries()) {
    await expect(page.locator('#race-rail .race-date').nth(i)).toHaveText(r.tba ? /^[A-Z][a-z]{2} TBA$/ : /^[A-Z][a-z]{2} \d{1,2}(-\d{1,2})?$/);
  }
  if (!isMobile(testInfo)) {
    // Arrow keys on a pin walk the trail and keep focus on the chosen pin
    // Safari doesn't focus a button on click, so focus it the way a keyboard would
    await page.locator('#trail-2027 .pin').first().click();
    await page.locator('#trail-2027 .pin').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#trail-2027 .pin').nth(1)).toBeFocused();
    await expect(page.locator('#trail-2027 .pin').nth(1)).toHaveAttribute('aria-pressed', 'true');
  }
});

test('races: a season picked while the other still loads shows once both are in', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let release;
  const gate = new Promise((done) => { release = done; });
  await page.route('**/data/races.json', async (r) => { await gate; await r.continue(); });
  await page.goto('/#races');
  await page.locator('#y2027').click();
  release();
  await expect(page.locator('.raceintro h2')).toHaveText(/^Riding to Vancouver/);
  await expect(page.locator('#y2027')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('races: the terminal picks the season, and bad or missing data never breaks the section', async ({ page }) => {
  await page.route('**/data/races-2027.json', (r) => r.fulfill({
    json: [
      { date: '2027-05-01', name: '<img src=x onerror="window.__pwned=1">', location: 'Here', url: 'javascript:alert(1)' },
      { date: 'not a date', name: 'Broken' },
      null,
      { date: '2027-04-01', name: 'Only one that counts', location: 'There', url: 'https://example.com/' },
    ],
  }));
  const errors = await load(page);
  await page.locator('#y2027').click();
  await expect(page.locator('#trail-2027 .pin')).toHaveCount(2);
  // sorted by date, names are text, unsafe links dropped
  await expect(page.locator('#race-rail .race-name')).toHaveText(['Only one that counts', '<img src=x onerror="window.__pwned=1">']);
  expect(await page.locator('#races img[src="x"]').count()).toBe(0);
  expect(await page.locator('#races a[href^="javascript:"]').count()).toBe(0);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  await run(page, 'cd running');
  await expect(page.locator('#y2026')).toHaveAttribute('aria-pressed', 'true');
  await run(page, 'cd cycling');
  await expect(page.locator('#y2027')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('races: a season that fails to load hides its button; both failing leaves a note', async ({ page }) => {
  await page.route('**/data/races.json', (r) => r.fulfill({ status: 500, body: 'nope' }));
  await stubWindowOpen(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#trail-2027')).toBeVisible();
  await expect(page.locator('#y2026')).toBeHidden();
  await expect(page.locator('#races-list')).toHaveCount(0);

  await page.route('**/data/races-2027.json', (r) => r.abort());
  await page.reload();
  await expect(page.locator('#races .section-fallback')).toHaveText('Could not load my races right now.');
  await expect(page.locator('#races .share')).toBeHidden();
  expect(errors).toEqual([]);
});

test('share my year: a poster from fresh data, saved as a PNG', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'android', 'downloads in Android emulation');
  await load(page);
  await page.locator('#y2026').click();
  await page.locator('#races .share').click();
  const dialog = page.locator('#poster');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#yr')).toHaveValue('2026');
  await expect(dialog.locator('.msg')).toHaveText('1080 × 1350 px · PNG', { timeout: 15_000 });
  await expect(dialog.locator('canvas')).toBeVisible();
  expect(await dialog.locator('canvas').evaluate((c) => [c.width, c.height])).toEqual([1080, 1350]);
  // The poster isn't blank: plenty of ink on the white background
  const inked = await dialog.locator('canvas').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i] < 200) n++;
    return n;
  });
  expect(inked).toBeGreaterThan(5000);

  await dialog.locator('#format').selectOption('1920');
  await expect(dialog.locator('.msg')).toHaveText('1080 × 1920 px · PNG', { timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), dialog.locator('#save').click()]);
  expect(download.suggestedFilename()).toBe('Mubbie-2026-story-light.png');

  // Data that changes between the preview and the save is redrawn first, not shipped stale
  let calls = 0;
  await page.route('**/data/races-2027.json?*', async (r) => {
    calls++;
    const res = await r.fetch();
    const json = await res.json();
    if (calls > 1) json[0].name = 'Renamed while you looked';
    await r.fulfill({ json });
  });
  await dialog.locator('#yr').selectOption('2027');
  await expect(dialog.locator('.msg')).toHaveText(/px · PNG/, { timeout: 15_000 });
  let downloaded = false;
  page.once('download', () => { downloaded = true; });
  await dialog.locator('#save').click();
  await expect(dialog.locator('.msg')).toHaveText('Calendar updated. Check the new image, then tap Save, Copy or Share again.', { timeout: 15_000 });
  await page.waitForTimeout(300);
  expect(downloaded).toBe(false);

  // Offline: an error and a retry, no stale image to save
  await page.route('**/data/races-2027.json?*', (r) => r.abort());
  await dialog.locator('#tone').selectOption('dark');
  await expect(dialog.locator('.msg')).toHaveText('Couldn’t check the latest calendar. Check your connection and try again.', { timeout: 15_000 });
  await expect(dialog.locator('#retry')).toBeVisible();
  await expect(dialog.locator('#save')).toHaveAttribute('aria-disabled', 'true');
  await expect(dialog.locator('canvas')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('lately, bucket list and dock come built from data, and a failed posts refresh keeps the list', async ({ page }, testInfo) => {
  await load(page);
  const bucket = await (await page.request.get('/data/bucketlist.json')).json();
  const featured = bucket.filter((b) => b.featured).sort((a, b) => a.featured - b.featured);
  await expect(page.locator('#bucketlist > .tick .bucket-text')).toHaveText(featured.map((b) => b.item));
  await expect(page.locator('#bucketlist details .bucket-item')).toHaveCount(bucket.length - featured.length);
  await expect(page.locator('.bucket-item.done')).toHaveCount(bucket.filter((b) => b.done).length);
  await expect(page.locator('.bucket-note')).toHaveCount(bucket.filter((b) => b.note).length);

  const tools = await (await page.request.get('/data/uses.json')).json();
  const items = page.locator('.dock-item');
  await page.locator('#tools').scrollIntoViewIfNeeded();
  for (const [i, t] of tools.entries()) {
    await expect(items.nth(i)).toHaveAttribute('href', t.url);
    await expect.poll(() => items.nth(i).locator('img').evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
  const reason = page.locator('#reason');
  await expect(reason).toHaveText('');
  await items.nth(2).focus();
  await expect(reason).toHaveText(`${tools[2].name} · ${tools[2].note}`);
  await expect(items.nth(2)).toHaveClass(/active/);
  if (!isMobile(testInfo)) {
    await items.nth(4).hover();
    await page.waitForTimeout(250);
    await items.nth(4).hover();
    await expect(reason).toContainText(tools[4].note);
  }

  // The built sections are in the page before any script runs, and need no data requests
  const asked = [];
  page.on('request', (r) => { if (/\/data\/(currently|bucketlist|uses)\.json/.test(r.url())) asked.push(r.url()); });
  await page.route('**/api/posts?limit=6', (r) => r.fulfill({ status: 503, body: 'down' }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.reload();
  const html = await (await page.request.get('/')).text();
  for (const id of ['notebook', 'lately', 'bucketlist', 'tools']) expect(html, id).toContain(`<section id="${id}" tabindex="-1" data-built>`);
  await expect(page.locator('.race-item')).toHaveCount(16);
  expect(asked).toEqual([]);
  // Posts couldn't refresh: the built list stays, with no error note
  await expect(page.locator('#notebook .writing-item').first()).toBeVisible();
  await expect(page.locator('#notebook .section-fallback')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// The built sections' escaping is checked in tests/sections.test.mjs. Posts also refresh in
// the page, so a new post from Substack goes through the same code there.
test('data is text, never markup', async ({ page }) => {
  await page.route('**/api/posts?limit=6', (r) => r.fulfill({ json: [{ title: '<img src=x onerror=window.__pwned=3>', canonical_url: 'https://notebook.mubbie.dev/p/x', post_date: 'garbage', wordcount: 'lots' }] }));
  await page.goto('/');
  await expect(page.locator('.writing-item h3')).toHaveText('<img src=x onerror=window.__pwned=3>');
  await expect(page.locator('.writing-item .meta')).toHaveText('');
  expect(await page.locator('#pwn, img[src="x"], main script').count()).toBe(0);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
});

test('greeting: “What’s poppin’” pops popcorn; the hand only changes the hand', async ({ page }) => {
  await load(page);
  await page.evaluate(() => {
    window.__kernels = 0;
    new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => {
      if (n.classList?.contains('popcorn-kernel')) window.__kernels++;
    }))).observe(document.body, { childList: true });
  });
  const hello = page.locator('#helloText');
  await hello.click();
  await expect.poll(() => page.evaluate(() => window.__kernels)).toBeGreaterThan(0);
  await expect(hello).toHaveText('What’s poppin’');
  const wave = page.locator('.greetings .wave');
  await wave.click();
  await expect(wave).toHaveText('💪🏾');
  await wave.click();
  await expect(wave).toHaveText('✌🏾');
  // Neither click nor time moves the greeting
  await page.waitForTimeout(7500);
  await expect(hello).toHaveText('What’s poppin’');
  // The greeting fits on its line at any width
  expect(await page.locator('.greetings').evaluate((g) => g.scrollWidth <= g.clientWidth + 1)).toBe(true);
});

test('greeting: any other hello is plain text, and clicking it does nothing', async ({ page }) => {
  await load(page, '/', { hello: 1 });
  const hello = page.locator('#helloText');
  await expect(hello).toHaveText(/^Good (morning|afternoon|evening)$/);
  expect(await hello.evaluate((el) => el.tagName)).toBe('SPAN');
  const text = await hello.innerText();
  await hello.click();
  await page.waitForTimeout(400);
  await expect(hello).toHaveText(text);
  expect(await page.locator('.popcorn-kernel').count()).toBe(0);
  await expect(page.locator('.greetings .wave')).toHaveText('👋🏾');
});

test('greeting: a fresh visit picks a hello at random', async ({ page }) => {
  const seen = new Set();
  await stubWindowOpen(page);
  for (let i = 0; i < 12 && seen.size < 2; i++) {
    await page.goto('/');
    seen.add(await page.locator('#helloText').innerText());
  }
  expect(seen.size).toBeGreaterThan(1);
});

test('greeting: one visit in five is “What’s poppin’”, and the rest are shared out', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 5, 9));
  for (const [r, hello] of [[0, 'What’s poppin’'], [0.199, 'What’s poppin’'], [0.201, 'Good morning'], [0.9999, 'Kedu']]) {
    await page.addInitScript((n) => { Math.random = () => n; }, r);
    await page.goto('/');
    await expect(page.locator('#helloText')).toHaveText(hello);
  }
});

test('greeting: the hand sits level with the words, whatever the hello', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.clock.setFixedTime(new Date(2027, 0, 5, 9));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const n of [0, 3, 5, 7]) {
    await page.addInitScript((i) => { window.__hello = i; }, n);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    // Where the words are, not the box around them
    const off = await page.evaluate(() => {
      const middle = (el) => { const range = document.createRange(); range.selectNodeContents(el); const b = range.getBoundingClientRect(); return b.top + b.height / 2; };
      return Math.abs(middle(document.querySelector('#helloText')) - middle(document.querySelector('.greetings .wave')));
    });
    expect(off, String(n)).toBeLessThan(5);
  }
});

test('photo: signed across the corner, clear of the face, and the drawing loads', async ({ page }) => {
  for (const width of [320, 390, 1100]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const spot = await page.locator('.home .hero .me .autograph').evaluate(async (s) => {
      await s.decode(); // throws if the drawing is missing or broken
      const print = s.offsetParent;
      const photo = print.querySelector('picture img');
      print.style.transform = 'none'; // the print is tilted, so straighten it to measure
      print.style.transition = 'none';
      const p = print.getBoundingClientRect();
      const f = photo.getBoundingClientRect();
      const b = s.getBoundingClientRect();
      return { inside: b.left >= p.left && b.right <= p.right && b.bottom <= p.bottom, crosses: b.top < f.bottom && b.bottom > f.bottom, from: (b.top - p.top) / p.height, wide: b.width };
    });
    expect(spot.inside, String(width)).toBe(true);
    expect(spot.crosses, String(width)).toBe(true);
    expect(spot.from, String(width)).toBeGreaterThan(0.7);
    expect(spot.wide, String(width)).toBeGreaterThan(50);
  }
});

test('greeting: hellos from home are in the mix at any hour, each in its language', async ({ page }) => {
  const home = [['How far', 'pcm'], ['How you dey', 'pcm'], ['Wetin dey happen', 'pcm'], ['Báwo ni', 'yo'], ['Abólè', 'idu'], ['Sannu', 'ha'], ['Kedu', 'ig']];
  for (const [hour, ownCount] of [[9, 5], [14, 5], [20, 4]]) {
    await page.clock.setFixedTime(new Date(2027, 0, 5, hour));
    for (const [i, [hello, lang]] of home.entries()) {
      if (hour !== 9 && i) continue;
      await page.addInitScript((n) => { window.__hello = n; }, ownCount + i);
      await page.goto('/');
      const text = page.locator('#helloText');
      await expect(text).toHaveText(hello);
      await expect(text).toHaveAttribute('lang', lang);
      expect(await text.evaluate((el) => el.tagName)).toBe('SPAN');
      expect(await page.locator('.greetings').evaluate((g) => g.scrollWidth <= g.clientWidth + 1), hello).toBe(true);
    }
  }
});

test('recruiters: the intro links the résumé, and so does the terminal', async ({ page }) => {
  await load(page);
  await expect(page.locator('.punch')).toContainText('Hiring? Here’s my résumé.');
  await expect(page.locator('.punch a', { hasText: 'my résumé' })).toHaveAttribute('href', '/resume');
  await run(page, 'sudo hire-me');
  await expect(page.locator('#terminal-history a', { hasText: 'the full résumé' })).toHaveAttribute('href', '/resume');
});

test('the hero keeps just the terminal bar, and the terminal just points to help', async ({ page }) => {
  await load(page);
  await expect(page.locator('.home .starter button')).toHaveCount(1);
  await page.locator('.starter .enter').click();
  // No suggested lines or shortcut row: help and clear in the top bar are the only buttons
  await expect(page.locator('#console [data-run]')).toHaveText(['help', 'clear']);
  await expect(page.locator('#terminal .intro')).toHaveText('This is my terminal. Type help to see what it can do.');
  for (const width of [320, 390, 711, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const intro = page.locator('#terminal .intro');
    expect(await intro.evaluate((r) => r.scrollWidth <= r.clientWidth + 1), `${width}px`).toBe(true);
  }
});

test('Say hi links: centered rows, in page order', async ({ page }) => {
  await load(page);
  for (const width of [320, 356, 390, 711, 800, 841, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const rows = await page.locator('#connect .social a').evaluateAll((els) => {
      const byTop = new Map();
      for (const e of els) {
        const r = e.getBoundingClientRect();
        const top = Math.round(r.top);
        if (!byTop.has(top)) byTop.set(top, []);
        byTop.get(top).push([Math.round(r.left), e.textContent]);
      }
      return [...byTop.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row.sort((a, b) => a[0] - b[0]).map(([, t]) => t));
    });
    expect(rows.length, `${width}px`).toBeLessThanOrEqual(width < 711 ? 3 : 1);
    expect(rows.flat(), `${width}px`).toEqual(['hi@mubbie.dev', 'GitHub', 'Strava', 'LinkedIn', 'X', 'Instagram', 'Threads']);
    // centered: the room left of the links matches the room right of them
    const [left, right] = await page.locator('#connect .social').evaluate((box) => {
      const links = [...box.children].map((a) => a.getBoundingClientRect());
      const b = box.getBoundingClientRect();
      const first = links.filter((r) => Math.round(r.top) === Math.round(links[0].top));
      return [first[0].left - b.left, b.right - first.at(-1).right];
    });
    expect(Math.abs(left - right), `${width}px`).toBeLessThan(2);
  }
});

test('Say hi: the guestbook sits beside the chat on wide screens, under it on phones', async ({ page }, testInfo) => {
  await load(page);
  const guest = await page.locator('#connect .guest').boundingBox();
  const join = await page.locator('#connect .join').boundingBox();
  const invite = await page.locator('#connect .invite').boundingBox();
  // The link to /connect sits under the chat, and the guestbook lines up with it
  const more = await page.locator('#connect .connectLink').boundingBox();
  expect(more.y).toBeGreaterThan(join.y + join.height);
  if (isMobile(testInfo)) {
    expect(guest.y).toBeGreaterThan(more.y + more.height + 24);
    expect(guest.y).toBeLessThan(more.y + more.height + 64);
  } else {
    expect(guest.x).toBeLessThan(join.x);
    expect(Math.abs(guest.x - invite.x)).toBeLessThan(2);
    expect(Math.abs(guest.y + guest.height / 2 - (more.y + more.height / 2))).toBeLessThan(16);
  }
  // The closed-guestbook note stays hidden until the button is pressed
  await expect(page.locator('#connect .sign-note')).toBeHidden();
  await expect(page.locator('#tools .byline')).toHaveCount(0);
});

test('steal: opens the guide, and says what stays mine', async ({ page }) => {
  await load(page);
  const out = await run(page, 'steal');
  for (const words of ['the code is yours to use', 'photos, drawings, writing, signature and résumé stay mine', 'opening mubbie.dev/steal']) expect(out).toContain(words);
  expect(await page.evaluate(() => window.__opened)).toEqual(['/steal']);
  expect(await run(page, 'help all')).toContain('steal');
});

test('make site: copies the agent prompt and prints it', async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || isMobile(testInfo), 'clipboard permissions are a Chromium feature');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await load(page);
  await run(page, 'make site');
  const history = page.locator('#terminal-history');
  await expect(history).toContainText('✓ prompt copied to your clipboard');
  await expect(history).toContainText('1. Interview me');
  await expect(history.locator('a', { hasText: 'mubbie.dev/make' })).toHaveAttribute('href', '/make');
  await expect(history.locator('a', { hasText: 'mubbie.dev/steal' })).toHaveAttribute('href', '/steal');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^Help me build a personal website/);
  expect(copied).toContain('Expect this to take 20 to 40 questions.');
});

test('focus rings: a click leaves none behind, the keyboard still gets one', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'keyboard focus');
  await load(page);
  const wave = page.locator('.greetings .wave');
  const ring = () => page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  await wave.click();
  // Chrome would otherwise draw the ring here, e.g. when Shift is pressed for a screenshot
  await page.keyboard.press('Shift');
  if (await wave.evaluate((el) => el === document.activeElement)) expect(await ring()).toBe('none');
  // Tabbing is keyboard use: the ring comes back
  await page.keyboard.press('Tab');
  expect(await ring()).not.toBe('none');
});

test('things rotate on their own, and hold still for reduced motion', async ({ page }) => {
  await load(page);
  // Only what's on screen moves
  const idea = page.locator('#activity');
  const firstIdea = await idea.innerText();
  await page.waitForTimeout(5500);
  await expect(idea).toHaveText(firstIdea);
  await page.mouse.move(0, 0);
  await idea.scrollIntoViewIfNeeded();
  await expect(idea).not.toHaveText(firstIdea, { timeout: 9000 });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('.dock-item').first()).toBeVisible();
  await page.waitForTimeout(9500);
  await expect(page.locator('#helloText')).toHaveText('What’s poppin’');
  await expect(idea).toHaveText('game night');
  // Popcorn becomes a quiet emoji
  await page.locator('#helloText').click();
  await expect(page.locator('.greetings .wave')).toHaveText('🍿');
  expect(await page.locator('.popcorn-kernel').count()).toBe(0);
  // It's text, not a control
  expect(await idea.evaluate((el) => Boolean(el.closest('a, button')))).toBe(false);
  // The chat is simply there
  await expect(page.locator('.chat .waiting')).toHaveCount(0);
});

test('the invite: a group chat arrives line by line, and your reply opens WhatsApp', async ({ page }) => {
  await load(page);
  const lines = page.locator('.chat li');
  await expect(lines).toHaveCount(4);
  await expect(page.locator('.chat .waiting')).toHaveCount(4);
  const height = () => page.locator('.chat').evaluate((el) => el.offsetHeight);
  const before = await height();
  await page.locator('.chat').scrollIntoViewIfNeeded();
  await expect(page.locator('.chat .waiting')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('.chat .dots')).toHaveCount(0);
  await expect(lines.last()).toContainText('so 9pm');
  // Stamps read like a phone's, 24-hour. The messages say times the way people do
  await expect(page.locator('.chat time')).toHaveText(['19:02', '19:03', '19:04', '19:05']);
  // Nothing below moved while it played
  expect(await height()).toBe(before);
  const reply = page.getByRole('link', { name: 'I’m in, add me on WhatsApp' });
  await expect(reply).toHaveAttribute('target', '_blank');
  expect((await reply.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

// ─── Reactions on the game night chat ───
test.describe('the group chat takes reactions', () => {
  const ready = async (page) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(page);
    await page.locator('.chat').scrollIntoViewIfNeeded();
    await expect(page.locator('.chat .add')).toBeVisible();
  };
  const react = async (page, emoji, from = page.locator('.chat .add')) => {
    // A message can slide away under the mouse when Always Late answers. Anyone would tap again
    await expect(async () => {
      if (!(await page.locator('.picker').count())) await from.click({ timeout: 2000 });
      await expect(page.locator('.picker')).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
    const choice = page.locator('.picker button', { hasText: emoji });
    if (!(await choice.count())) await page.locator('.picker .plus').click();
    await choice.click();
  };
  const said = (page) => page.locator('.chat .words');

  test('they wait for the four messages to land, and nothing below ever moves', async ({ page }) => {
    await load(page);
    await expect(page.locator('.chat .waiting')).toHaveCount(4);
    await expect(page.locator('.chat .tap')).toHaveCount(0);
    await page.locator('.chat').scrollIntoViewIfNeeded();
    const height = () => page.locator('.chat').evaluate((el) => el.offsetHeight);
    const before = await height();
    await expect(page.locator('.chat .add')).toBeVisible({ timeout: 12_000 });
    expect(await height()).toBe(before);
    await react(page, '👍🏾');
    await expect(said(page)).toHaveText(['great, see you at 8', '*9'], { timeout: 12_000 });
    expect(await height()).toBe(before);
  });

  test('one reaction each: add, swap and take back', async ({ page }) => {
    await ready(page);
    const pill = page.locator('.chat li').nth(3).locator('.react:not(.add)');
    await expect(pill).toHaveText('😂 4');
    await pill.click();
    await expect(pill).toHaveText('😂 5');
    await pill.click();
    await expect(pill).toHaveText('😂 4');
    await react(page, '❤️');
    await expect(pill).toHaveText('😂❤️ 5');
    // From the message itself, since Always Late may have answered by now and taken the + with them
    await react(page, '🍕', page.locator('.chat li').nth(3).locator('.tap'));
    await expect(pill).toHaveText('😂🍕 5');
    // Every emoji is behind the +, whole and on screen
    await page.locator('.chat li').nth(1).locator('.tap').click();
    await page.locator('.picker .plus').click();
    await expect(page.locator('.picker button')).toHaveCount(28);
    expect(await page.locator('.picker').evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight
        && [...el.children].every((b) => b.getBoundingClientRect().right <= box.right + 0.5 && b.offsetWidth >= 44);
    })).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('.picker')).toHaveCount(0);
    // Even when the page moved and only the first few are still on screen
    await page.locator('.chat li').nth(1).locator('.tap').click();
    await page.evaluate(() => scrollBy({ top: document.querySelector('.chat li:nth-child(2)').getBoundingClientRect().top - innerHeight - 30, behavior: 'instant' }));
    await page.locator('.picker .plus').evaluate((el) => el.click());
    await expect.poll(() => page.locator('.picker').evaluate((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    })).toBe(true);
  });

  test('Always Late answers six times, never the same line twice, then the phone dies', async ({ page }) => {
    test.setTimeout(60_000);
    await ready(page);
    const steps = [['😂', 1], ['👍🏾', 3], ['👍🏾', 4], ['🎉', 5], ['🌧️', 7], ['❤️', 9]];
    for (const [emoji, lines] of steps) {
      await react(page, emoji);
      await expect(said(page)).toHaveCount(lines, { timeout: 12_000 });
    }
    await expect(said(page)).toHaveText(['hey i made 8:45 last time', 'great, see you at 8', '*9', 'you said that already',
      'wait which friday', 'it’s raining', 'so 9:30', 'phone on 1%', 'see you frid']);
    await react(page, '🐢');
    await page.waitForTimeout(1500);
    await expect(said(page)).toHaveCount(9);
  });

  for (const motion of ['still', 'moving']) {
    test(`the chat scrolls back to the older messages, and comes down again for a reply (${motion})`, async ({ page }) => {
      if (motion === 'still') await ready(page);
      else {
        await load(page);
        await page.locator('.chat').scrollIntoViewIfNeeded();
        await expect(page.locator('.chat .add')).toBeVisible({ timeout: 12_000 });
      }
      const thread = page.locator('.thread');
      const box = () => thread.evaluate((el) => ({ top: el.scrollTop, end: el.scrollHeight - el.clientHeight - el.scrollTop }));
      // Four messages fit, so a swipe over them moves the page and not the chat
      expect(await thread.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
      await react(page, '👍🏾');
      await expect(said(page)).toHaveCount(2, { timeout: 12_000 });
      // At the newest message, with nothing faded below it
      await expect(thread).not.toHaveClass(/more-below/);
      await expect.poll(async () => (await box()).end).toBeLessThan(2);
      expect((await box()).top).toBeGreaterThan(20);
      await expect(thread).toHaveClass(/more-above/);
      await thread.evaluate((el) => { el.scrollTop = 0; });
      await expect(thread).toHaveClass(/more-below/);
      await expect(thread).not.toHaveClass(/more-above/);
      const first = page.locator('.chat li').first();
      expect(await first.evaluate((li) => li.getBoundingClientRect().top >= li.closest('.thread').getBoundingClientRect().top)).toBe(true);
      // A reaction up here is answered down there
      await react(page, '😮', first.locator('.tap'));
      await expect(first.locator('.react')).toHaveText('😮');
      await expect(said(page)).toHaveCount(3, { timeout: 12_000 });
      // At the newest message, with nothing faded below it
      await expect(thread).not.toHaveClass(/more-below/);
      await expect.poll(async () => (await box()).end).toBeLessThan(2);
    });
  }

  test('works from the keyboard, and the focus is never lost', async ({ page }) => {
    await ready(page);
    const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    await page.locator('.chat .add').focus();
    await page.keyboard.press('Enter');
    expect(await focused()).toBe('thumbs up');
    await page.keyboard.press('ArrowRight');
    expect(await focused()).toBe('heart');
    await page.keyboard.press('Escape');
    expect(await focused()).toBe('Add a reaction');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(said(page)).toHaveCount(2, { timeout: 12_000 });
    // The smiley moved to the newest message and took the focus with it
    expect(await focused()).toBe('Add a reaction');
    expect(await page.evaluate(() => document.activeElement.closest('li').textContent)).toContain('*9');
  });

  test('scrolling away from an open emoji bar closes it, and gives the focus back', async ({ page }) => {
    await ready(page);
    await react(page, '👍🏾');
    await expect(said(page)).toHaveCount(2, { timeout: 12_000 });
    const first = page.locator('.chat li').first().locator('.tap');
    await page.locator('.thread').evaluate((el) => { el.scrollTop = 0; });
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.picker button').first()).toBeFocused();
    await page.locator('.thread').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(page.locator('.picker')).toHaveCount(0);
    await expect(first).toBeFocused();
  });

  test('the checks beside 7pm say who read it', async ({ page }) => {
    await ready(page);
    const checks = page.getByRole('button', { name: 'Who read this' });
    await checks.click();
    await expect(page.locator('.receipt')).toHaveText('read by Always Late at 19:04');
    await checks.click();
    await expect(page.locator('.receipt')).toHaveText('already running late at 19:05');
    await checks.click();
    await expect(page.locator('.receipt')).toHaveCount(0);
  });

  test('every emoji can be tapped, even where they open over the section above', async ({ page }) => {
    await ready(page);
    for (const n of [0, 3]) {
      await page.locator('.chat li').nth(n).locator('.tap').click();
      await page.locator('.picker .plus').click();
      expect(await page.locator('.picker button').evaluateAll((all) => all.filter((el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return !el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      }).map((el) => el.textContent))).toEqual([]);
      await page.keyboard.press('Escape');
    }
  });

  // ─── What a reaction does to its message ───
  const settled = async (page) => {
    await load(page);
    await page.locator('.chat').scrollIntoViewIfNeeded();
    await expect(page.locator('.chat .add')).toBeVisible({ timeout: 12_000 });
  };
  const stage = (page) => page.locator('.chat .stage');
  const wordsHome = (page) => page.locator('.chat li').evaluateAll((all) => all.every((li) => {
    const parts = [li, ...li.querySelectorAll('.w, time, b, .react')];
    return parts.every((el) => getComputedStyle(el).transform === 'none' && getComputedStyle(el).opacity === '1');
  }));

  test('every emoji does something to its message, and leaves it as it was', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await settled(page);
    const first = page.locator('.chat li').first();
    await first.locator('.tap').click();
    await page.locator('.picker .plus').click();
    const all = await page.locator('.picker button').allTextContents();
    expect(all).toHaveLength(28);
    await page.keyboard.press('Escape');
    for (const emoji of all) {
      // Always a new one, so the last one is cut short every time
      await first.locator('.tap').evaluate((el) => el.click());
      await page.locator('.picker .plus').evaluate((el) => el.click());
      await page.locator('.picker button', { hasText: emoji }).evaluate((el) => el.click());
      await expect(stage(page), emoji).toHaveCount(1);
      expect(await page.locator('.chat').evaluate((chat) => {
        const inStage = (a) => a.effect.target.closest('.stage, .w, time, li');
        return chat.getAnimations({ subtree: true }).filter(inStage).length;
      }), emoji).toBeGreaterThan(0);
    }
    await expect(stage(page)).toHaveCount(0, { timeout: 12_000 });
    await expect.poll(() => wordsHome(page)).toBe(true);
    expect(await first.evaluate((li) => li.querySelector('.w').parentElement.textContent)).toBe('game night at mine friday');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('Always Late lets a reaction finish before answering, and taking it back stops it', async ({ page }) => {
    await settled(page);
    const first = page.locator('.chat li').first();
    await react(page, '😢', first.locator('.tap'));
    await expect(stage(page)).toHaveCount(1);
    await page.waitForTimeout(1500);
    await expect(page.locator('.chat .typing')).toHaveCount(0);
    await expect(said(page)).toHaveCount(2, { timeout: 12_000 });
    await expect(stage(page)).toHaveCount(0);
    await react(page, '😴', first.locator('.tap'));
    await expect(stage(page)).toHaveCount(1);
    await first.locator('.react').click();
    await expect(stage(page)).toHaveCount(0);
    await expect.poll(() => wordsHome(page)).toBe(true);
  });

  test('🎉 throws its paper past the top of the chat, and the page gets no wider', async ({ page }) => {
    await settled(page);
    // Held at the top of its flight as soon as it's thrown
    await page.evaluate(() => new MutationObserver(() => {
      for (const a of document.querySelector('.paper-sky')?.getAnimations({ subtree: true }) ?? []) { a.pause(); a.currentTime = 520; }
    }).observe(document.querySelector('.chat'), { childList: true }));
    await react(page, '🎉', page.locator('.chat li').first().locator('.tap'));
    await expect(page.locator('.paper-sky i')).toHaveCount(26, { timeout: 12_000 });
    const flight = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect();
      const sky = box(document.querySelector('.paper-sky'));
      const tops = [...document.querySelectorAll('.paper-sky i')].map((el) => box(el).top);
      const root = document.documentElement;
      return { above: box(document.querySelector('.chat')).top - Math.min(...tops), spare: Math.min(...tops) - sky.top, sides: [sky.left, root.clientWidth - sky.right].map(Math.round), wide: root.scrollWidth - root.clientWidth };
    });
    expect(flight.above).toBeGreaterThan(32);
    expect(flight.spare).toBeGreaterThan(0);
    expect(flight.sides).toEqual([0, 0]);
    expect(flight.wide).toBeLessThanOrEqual(0);
  });

  test('nothing moves with reduced motion, or while the invite is paused', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => asked.push(r.url()));
    await ready(page);
    await react(page, '🎉', page.locator('.chat li').first().locator('.tap'));
    await expect(said(page)).toHaveCount(1, { timeout: 12_000 });
    await expect(stage(page)).toHaveCount(0);
    await expect(page.locator('.paper-sky')).toHaveCount(0);
    // It isn't even fetched
    expect(asked.filter((url) => url.includes('chat-moves'))).toEqual([]);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await settled(page);
    const first = page.locator('.chat li').first();
    await react(page, '😴', first.locator('.tap'));
    await expect(stage(page)).toHaveCount(1);
    expect(asked.some((url) => url.includes('chat-moves'))).toBe(true);
    await page.getByRole('button', { name: 'Pause the motion here' }).click();
    await expect(stage(page)).toHaveCount(0);
    // Their answer brings the chat down, which would close the emoji
    await expect(said(page).first()).toBeVisible({ timeout: 12_000 });
    await expect(page.locator('.chat .typing')).toHaveCount(0);
    await react(page, '🐢', first.locator('.tap'));
    await expect(first.locator('.react')).toHaveText('🐢');
    await page.waitForTimeout(400);
    await expect(stage(page)).toHaveCount(0);
  });
});

test('skyline: follows Seattle light, a tap explores, and it comes back', async ({ page }) => {
  await load(page);
  const canvas = page.locator('#skyline');
  await expect(canvas).toHaveAttribute('data-phase', /^(sunrise|day|sunset|night)$/);
  const live = await canvas.getAttribute('data-phase');
  const painted = await canvas.evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 64, c.width, 64).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++;
    return n;
  });
  expect(painted).toBeGreaterThan(16_000);
  await expect(page.locator('#credit time')).toHaveText(/^([01]\d|2[0-3]):[0-5]\d$/);

  const order = ['sunrise', 'day', 'sunset', 'night'];
  const next = order[(order.indexOf(live) + 1) % 4];
  await page.locator('.viewSky').click();
  await expect(canvas).toHaveAttribute('data-phase', next);
  const back = page.locator('#connect .live');
  await expect(back).toBeVisible();
  await back.click();
  await expect(canvas).toHaveAttribute('data-phase', live);
  await expect(back).toBeHidden();

  // The sky command closes the terminal and shows that time of day
  await run(page, 'sky sunset');
  await expect(page.locator('#shade')).toBeHidden();
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
  expect(await run(page, 'sky purple')).toContain('sky: try sky sunrise');
  await run(page, 'sky live');
  await expect(canvas).toHaveAttribute('data-phase', live);
  // A theme change redraws it
  const mode = await canvas.getAttribute('data-mode');
  await page.locator('header .mode').click();
  await expect(canvas).not.toHaveAttribute('data-mode', mode);
});

// ─── The skyline follows Seattle's weather and the moon ───

const conditions = (code) => ({ json: { code, desc: 'x', f: 40, c: 4, windDir: 'S', windMph: 5, humidity: 80 } });
const frameOf = (page) => page.locator('#skyline').evaluate((c) => c.toDataURL());
// To say it's still, poll this. The picture also changes on every half minute, with the clock
async function moves(page) {
  const before = await frameOf(page);
  await page.waitForTimeout(500);
  return before !== await frameOf(page);
}

test('skyline: rains and snows with Seattle, and stays clear when the weather is or won’t load', async ({ page }) => {
  const canvas = page.locator('#skyline');
  const view = page.locator('.viewSky');
  for (const [code, weather, label] of [[113, 'clear', ''], [116, 'partly', ''], [119, 'cloudy', ', cloudy'], [143, 'fog', ', foggy'], [389, 'thunder', ', thunder and rain'], [176, 'light', ', light rain'], [302, 'rain', ', raining'], [338, 'snow', ', snowing']]) {
    await page.unroute('**/api/weather');
    await page.route('**/api/weather', (route) => route.fulfill(conditions(code)));
    await load(page);
    await expect(page.locator('#credit .weather')).toContainText('40°F / 4°C');
    await expect(canvas).toHaveAttribute('data-weather', weather);
    await expect(view).toHaveAttribute('aria-label', new RegExp(`^Seattle waterfront, (sunrise|midday|sunset|night)${label}\\. Show`));
  }
  // Another time of day keeps the snow
  const phase = await canvas.getAttribute('data-phase');
  await view.click();
  await expect(canvas).not.toHaveAttribute('data-phase', phase);
  await expect(canvas).toHaveAttribute('data-weather', 'snow');

  await page.unroute('**/api/weather');
  await page.route('**/api/weather', (route) => route.abort());
  await load(page);
  await expect(canvas).toHaveAttribute('data-weather', 'clear');
  await expect(page.locator('#credit .weather')).toBeHidden();
});

test('skyline: snow and light rain fall too', async ({ page }) => {
  for (const code of [338, 176]) {
    await page.unroute('**/api/weather');
    await page.route('**/api/weather', (route) => route.fulfill(conditions(code)));
    await load(page);
    await page.locator('#skyline').scrollIntoViewIfNeeded();
    await expect.poll(() => moves(page), String(code)).toBe(true);
  }
});

test('skyline: the weather and the light can change while the page is open', async ({ page }) => {
  let code = 302;
  let asked = 0;
  await page.route('**/api/weather', (route) => { asked++; return route.fulfill(conditions(code)); });
  // Just before dark in Seattle
  await page.clock.install({ time: new Date('2026-12-25T00:52:00Z') });
  await load(page);
  const canvas = page.locator('#skyline');
  const footer = page.locator('#credit .weather');
  await expect(canvas).toHaveAttribute('data-weather', 'rain');
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
  code = 113;
  await page.clock.fastForward('15:00');
  await expect(canvas).toHaveAttribute('data-weather', 'clear');
  await expect(canvas).toHaveAttribute('data-phase', 'night');
  await expect(footer).toContainText('🌙');

  // At dusk the sun goes from the footer without asking for the weather again
  await page.clock.setSystemTime(new Date('2026-12-26T00:52:00Z'));
  await load(page);
  await expect(footer).toContainText('☀️');
  const before = asked;
  await page.clock.fastForward('14:00');
  await expect(canvas).toHaveAttribute('data-phase', 'night');
  await expect(footer).toContainText('🌙');
  expect(asked).toBe(before);
});

test('skyline: a laptop that wakes up asks for the weather again, and once more if nothing answered', async ({ page }) => {
  let asked = 0;
  let online = true;
  await page.route('**/api/weather', (route) => { asked++; return online ? route.fulfill(conditions(302)) : route.abort(); });
  await page.clock.install({ time: new Date('2026-12-25T20:00:00Z') });
  await load(page);
  const footer = page.locator('#credit .weather');
  await expect(footer).toBeVisible();
  const back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(asked).toBe(1);
  // Asleep, so the clock moves and no timer runs
  await page.clock.setSystemTime(new Date('2026-12-25T20:10:00Z'));
  await back();
  expect(asked).toBe(1);
  online = false;
  await page.clock.setSystemTime(new Date('2026-12-25T20:21:00Z'));
  await back();
  await expect(footer).toBeHidden();
  expect(asked).toBe(2);
  online = true;
  await back();
  await expect(footer).toBeVisible();
  expect(asked).toBe(3);
});

test('skyline: zoomed to 200% on a small phone the whole moon is there', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'a phone project lays out no narrower than its own screen');
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  for (const width of [160, 195]) {
    await page.setViewportSize({ width, height: 400 });
    await load(page);
    const left = await page.locator('#skyline').evaluate((c) => { const b = c.getBoundingClientRect(); return b.left + b.width * (188 - 260 + c.width / 2) / c.width; });
    expect(left, String(width)).toBeGreaterThan(0);
  }
});

test('skyline: a browser that can’t draw it gives up quietly', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(302)));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) { return this.id === 'skyline' ? null : real.apply(this, args); };
  });
  await load(page);
  await expect(page.locator('#credit .weather')).toContainText('40°F / 4°C');
  await page.locator('.viewSky').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('skyline: at twice the text size a small phone still has the moon and the way back', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'styling the text bigger skips the media queries a real setting triggers, so a phone lays the page out too wide');
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.clock.setFixedTime(new Date('2027-01-05T08:30:00Z'));
  await load(page);
  await page.addStyleTag({ content: 'html { font-size: 32px !important; }' });
  // The moon's left edge is 72 art pixels left of the middle
  const left = await page.locator('#skyline').evaluate((c) => { const b = c.getBoundingClientRect(); return b.left + b.width * (188 - 260 + c.width / 2) / c.width; });
  expect(left).toBeGreaterThan(0);
  await page.locator('.viewSky').click();
  const back = page.locator('.live');
  await expect(back).toBeVisible();
  const { x, width } = await back.boundingBox();
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(320);
});

test('skyline: rain falls only on screen, and the pause button stops it', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(302)));
  await load(page);
  const canvas = page.locator('#skyline');
  await expect(canvas).toHaveAttribute('data-weather', 'rain');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => moves(page)).toBe(false);
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(() => moves(page)).toBe(true);
  await page.getByRole('button', { name: 'Pause the motion here' }).click();
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(() => moves(page)).toBe(false);
  await page.getByRole('button', { name: 'Start the motion again' }).click();
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(() => moves(page)).toBe(true);
});

test('skyline: a clear day moves too, slowly, and with reduced motion nothing does and a tap cuts', async ({ page }) => {
  let code = 113;
  await page.route('**/api/weather', (route) => route.fulfill(conditions(code)));
  await load(page);
  const canvas = page.locator('#skyline');
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(() => moves(page)).toBe(true);

  code = 302;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  await expect(canvas).toHaveAttribute('data-weather', 'rain');
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await expect.poll(() => moves(page)).toBe(false);
  const before = await frameOf(page);
  await page.locator('.viewSky').click();
  expect(await frameOf(page)).not.toBe(before);
  await expect.poll(() => moves(page)).toBe(false);
});

test('skyline: a clear night has tonight’s moon, when it is up, and no sun in the footer', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // How much of the left and right halves of the moon is brightly lit, and how far below its middle the light sits
  const moonOn = async (time, taps) => {
    await page.clock.setFixedTime(new Date(time));
    await load(page);
    for (let i = 0; i < taps; i++) await page.locator('.viewSky').click();
    await expect(page.locator('#skyline')).toHaveAttribute('data-phase', 'night');
    return page.locator('#skyline').evaluate((c, tapped) => {
      const { data } = c.getContext('2d').getImageData(c.width / 2 - 72, tapped ? 28 : 0, 27, tapped ? 27 : 62);
      const lit = [0, 0, 0];
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 1] <= 150 || data[i + 3] < 255) continue;
        lit[(i / 4) % 27 < 13 ? 0 : 1]++;
        lit[2] += Math.floor(i / 4 / 27) - 13;
      }
      return lit;
    }, taps > 0);
  };
  // From midday, two taps on
  const [fullL, fullR] = await moonOn('2026-12-24T20:00:00Z', 2);
  expect(Math.min(fullL, fullR)).toBeGreaterThan(100);
  const [newL, newR] = await moonOn('2027-01-07T20:00:00Z', 2);
  expect(newL + newR).toBeLessThan(20);
  // Waxing is lit on the right, waning on the left, and both from below, where the sun is
  const [waxL, waxR, waxDown] = await moonOn('2027-01-13T20:00:00Z', 2);
  expect(waxR).toBeGreaterThan(waxL * 2);
  const [wanL, wanR, wanDown] = await moonOn('2027-01-01T20:00:00Z', 2);
  expect(wanL).toBeGreaterThan(wanR * 2);
  expect(waxDown).toBeGreaterThan(0);
  expect(wanDown).toBeGreaterThan(0);

  // At half past midnight the full moon is high, and the young one has already set
  const [upL, upR] = await moonOn('2026-12-24T08:30:00Z', 0);
  expect(upL + upR).toBeGreaterThan(150);
  await expect(page.locator('#credit .weather')).toContainText('🌙');
  const [downL, downR] = await moonOn('2027-01-13T08:30:00Z', 0);
  expect(downL + downR).toBeLessThan(20);
});

// ─── The rare ones: New Year's Eve, race days and an orca ───

// How many pixels of the picture are exactly this colour
const pixelsOf = (page, hex) => page.locator('#skyline').evaluate((c, want) => {
  const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) === want && data[i + 3] === 255) n++;
  return n;
}, parseInt(hex.slice(1), 16));

// And how many are close to one
const pixelsNear = (page, rgb) => page.locator('#skyline').evaluate((c, want) => {
  const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (want.every((v, j) => Math.abs(v - data[i + j]) < 30)) n++;
  return n;
}, rgb);

test('skyline: fireworks at New Year’s in Seattle, and not a minute before or after', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  const view = page.locator('.viewSky');
  const at = async (time) => {
    await page.clock.setFixedTime(new Date(time));
    await load(page);
    await expect(page.locator('#skyline')).toHaveAttribute('data-phase', 'night');
    await view.scrollIntoViewIfNeeded();
  };
  for (const [time, on] of [['2027-01-01T07:49:00Z', false], ['2027-01-01T07:51:00Z', true], ['2032-01-01T08:00:30Z', true], ['2027-01-01T08:11:00Z', false]]) {
    await at(time);
    if (on) await expect(view).toHaveAttribute('aria-label', /night, fireworks\. Show/);
    else await expect(view).not.toHaveAttribute('aria-label', /fireworks/);
  }
  // Not in the daylight someone taps to
  await at('2027-01-01T08:00:30Z');
  await expect.poll(() => moves(page)).toBe(true);
  await view.click();
  await expect(view).not.toHaveAttribute('aria-label', /fireworks/);

  // Reduced motion gets a still picture of them
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await at('2027-01-01T07:49:00Z');
  const dark = await frameOf(page);
  await at('2027-01-01T08:00:30Z');
  await expect(view).toHaveAttribute('aria-label', /fireworks/);
  expect(await frameOf(page)).not.toBe(dark);
  await expect.poll(() => moves(page)).toBe(false);
});

test('skyline: the light shows, the drones and the new year over the Needle', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('console', (m) => { if (/skyline/.test(m.text())) errors.push(m.text()); });
  const view = page.locator('.viewSky');
  const at = async (time) => {
    await page.clock.setFixedTime(new Date(`2027-01-01T${time}Z`));
    await load(page);
    await expect(page.locator('#skyline')).toHaveAttribute('data-phase', 'night');
    await view.scrollIntoViewIfNeeded();
  };
  await at('06:20:00');
  await expect(view).toHaveAttribute('aria-label', /night\. Show/);
  const dark = await frameOf(page), red = await pixelsNear(page, [255, 98, 114]);
  await at('06:05:00');
  await expect(view).toHaveAttribute('aria-label', /night, light show\. Show/);
  await expect.poll(() => frameOf(page)).not.toBe(dark);
  // The last thing they draw before the year is a heart
  await at('07:58:55');
  await expect(view).toHaveAttribute('aria-label', /night, drones\. Show/);
  await expect.poll(() => pixelsNear(page, [255, 98, 114])).toBeGreaterThan(red + 80);
  expect(errors).toEqual([]);
});

test('skyline: without the lights and the drones there are still fireworks', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.route(/needle/, (route) => route.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2027-01-01T08:11:00Z'));
  await load(page);
  const dark = await frameOf(page);
  await page.clock.setFixedTime(new Date('2027-01-01T08:00:30Z'));
  await load(page);
  await expect(page.locator('.viewSky')).toHaveAttribute('aria-label', /fireworks/);
  await expect.poll(() => frameOf(page)).not.toBe(dark);
});

test('skyline: the clock, the date and the year turn over right at midnight', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  // Opened at an odd second, so nothing lines up by luck
  await page.clock.install({ time: new Date('2027-01-01T07:58:47Z') });
  await load(page);
  await page.clock.pauseAt(new Date('2027-01-01T07:59:58Z'));
  await expect(page.locator('#credit time')).toHaveText('23:59');
  await expect(page.locator('#credit .date')).toHaveText('Thu, Dec 31');
  await page.clock.runFor(2500);
  await expect(page.locator('#credit .date')).toHaveText('Fri, Jan 1');
  await expect(page.locator('#credit time')).toHaveText('00:00');
  await expect(page.locator('#credit .year')).toHaveText('2027');
});

test('skyline: Seattle’s date, time and weather stay on one line on a phone', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill({ json: { code: 122, desc: 'Overcast', f: 88, c: 31, windDir: 'S', windMph: 5, humidity: 70 } }));
  await page.clock.install({ time: new Date('2026-12-30T20:00:00Z') });
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page);
  await expect(page.locator('#credit .weather')).toBeVisible();
  const line = page.locator('#credit .status');
  for (const [width, words, lines] of [[390, 'Wed, Dec 30', 1], [360, 'Dec 30', 1], [320, 'Dec 30', 2]]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.locator('#credit .date').evaluate((e) => e.innerText)).toBe(words);
    expect(await line.evaluate((e) => 1 + [...e.children].filter((x, i, all) => i && x.getBoundingClientRect().top > all[i - 1].getBoundingClientRect().bottom - 6).length), `at ${width}`).toBe(lines);
  }
});

test('skyline: friends come along on race days and Sundays, on bikes or on foot', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const view = page.locator('.viewSky');
  // A bike frame, and a pair of running shorts
  // An ordinary Sunday is a run too, but nobody calls it a race
  for (const [day, bikes, shorts] of [['2027-04-25', true, false], ['2027-03-14', false, true], ['2027-05-22', false, true], ['2027-04-26', false, false], ['2027-01-17', false, true]]) {
    await page.clock.setFixedTime(new Date(`${day}T20:00:00Z`));
    await load(page);
    if (day !== '2027-01-17' && (bikes || shorts)) await expect(view).toHaveAttribute('aria-label', /, race day\. Show/);
    else { await page.waitForTimeout(400); await expect(view).not.toHaveAttribute('aria-label', /race day/); }
    expect((await pixelsOf(page, '#f2668b')) > 5, `bikes on ${day}`).toBe(bikes);
    expect((await pixelsOf(page, '#3d4a63')) > 5, `runners on ${day}`).toBe(shorts);
  }
});

test('pixels: a sheet puts down exactly the pixels the canvas would', async ({ page }, testInfo) => {
  await page.route('**/api/posts?limit=6', (r) => r.fulfill({ json: POSTS }));
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { pens, sheet, sheets } = await import('/js/pixels.js');
    // Sheets are on only where they're faster, but they're checked in every browser
    const usual = sheets.on;
    sheets.on = true;
    let n = 7;
    const rand = () => (n = (n * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rand() * a.length)];
    const hex = (k) => '#' + Array.from({ length: k }, () => Math.floor(rand() * 256).toString(16).padStart(2, '0')).join('');
    // Mostly plain colours, which go through the sheet; the rest go straight to the canvas, 'oops' included,
    // which the canvas ignores and so leaves the colour before it in place
    const colour = () => pick([hex(3), hex(3), hex(3), hex(3).toUpperCase(), hex(4), hex(3) + 'ff', '#0a1326', 'red', 'oops']);
    // Where the browser has no OffscreenCanvas there's no sheet, and the squares go straight to the canvas
    const supported = typeof OffscreenCanvas !== 'undefined';
    const W = 64, H = 48, out = { rounds: 0, wrong: [], supported }, pairs = [];
    const canvas = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
    for (let round = 0; round < 60; round++) {
      const a = canvas(), b = canvas(), dx = (round % 5) - 2, dy = (round % 3) - 1, whole = round % 3 === 0, ground = hex(3);
      for (const g of [a, b]) {
        if (round % 2) { g.fillStyle = ground; g.fillRect(0, 0, W, H); }
        g.translate(dx, dy);
      }
      // A third of the time the sheet covers the whole canvas; otherwise a corner, so squares spill past it
      // and the corner sometimes starts between pixels, as the canvas rounds it
      const s = whole ? sheet(b, -dx, -dy, W, H, true) : round % 4 === 1 ? sheet(b, 10.4, 5.6, 30, 22) : sheet(b, 10, 6, 30, 22);
      if (!s && supported) out.wrong.push(`round ${round}: no sheet`);
      const pa = pens(a), pb = pens(b, s);
      for (let i = 0; i < 160; i++) {
        const x = rand() * (W + 24) - 12, y = rand() * (H + 24) - 12, c = colour(), kind = rand();
        if (kind < 0.55) { const w = rand() * 30 - 8, h = rand() * 14 - 4; pa.box(x, y, w, h, c); pb.box(x, y, w, h, c); }
        else if (kind < 0.75) { pa.dot(x, y, c); pb.dot(x, y, c); }
        else if (kind < 0.88) { const u = rand() * W, v = rand() * H; pa.line(x, y, u, v, c); pb.line(x, y, u, v, c); }
        else if (kind < 0.96) { const r = Math.floor(rand() * 7); pa.disc(x, y, r, c); pb.disc(x, y, r, c); }
        else { const k = rand(), c = hex(3); pa.glow(x, y, 9, c, k); pb.glow(x, y, 9, c, k); }
      }
      s?.done();
      pairs.push([round, a, b]);
    }
    // Read back only once every round is drawn: Safari copies one canvas onto another late, so a sheet
    // that reused what it drew from would show up here as the wrong picture
    for (const [round, a, b] of pairs) {
      const pxA = a.getImageData(0, 0, W, H).data, pxB = b.getImageData(0, 0, W, H).data;
      let first = -1;
      for (let i = 0; i < pxA.length; i++) if (pxA[i] !== pxB[i]) { first = i; break; }
      if (first >= 0) out.wrong.push(`round ${round}: pixel ${first >> 2} is ${[...pxB.slice(first & ~3, (first & ~3) + 4)]}, not ${[...pxA.slice(first & ~3, (first & ~3) + 4)]}`);
      if (typeof a.fillStyle === 'string' && a.fillStyle !== b.fillStyle) out.wrong.push(`round ${round}: fill colour ${b.fillStyle}, not ${a.fillStyle}`);
      out.rounds++;
    }
    // It stays shut where a solid square wouldn't come out solid, or not on whole pixels
    const g = canvas(), shut = [];
    g.globalAlpha = 0.5; shut.push(sheet(g, 0, 0, W, H));
    g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; shut.push(sheet(g, 0, 0, W, H));
    g.globalCompositeOperation = 'source-over'; g.setTransform(2, 0, 0, 2, 0, 0); shut.push(sheet(g, 0, 0, W, H));
    g.setTransform(1, 0, 0, 1, 0.5, 0); shut.push(sheet(g, 0, 0, W, H));
    g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = '#000'; g.shadowBlur = 2; shut.push(sheet(g, 0, 0, W, H));
    g.shadowBlur = 0; g.shadowOffsetX = 1; shut.push(sheet(g, 0, 0, W, H));
    g.shadowOffsetX = 0;
    if ('filter' in g) { g.filter = 'opacity(50%)'; shut.push(sheet(g, 0, 0, W, H)); g.filter = 'none'; }
    out.shut = shut.every((s) => s === null);
    // A sheet that works puts down its two squares and nothing between them
    const works = (w, h) => {
      const c = canvas(), s = sheet(c, 0, 0, w, h);
      if (!s) return false;
      const p = pens(c, s);
      p.box(1, 1, 1, 1, '#336699'); p.box(5, 5, 1, 1, '#336699'); s.done();
      const at = (x, y) => [...c.getImageData(x, y, 1, 1).data].join();
      return at(1, 1) === '51,102,153,255' && at(5, 5) === '51,102,153,255' && at(3, 3) === '0,0,0,0';
    };
    if (supported) {
      // A browser missing a part gets no sheet, and once the part is back the sheet works again
      const { getContext } = OffscreenCanvas.prototype, transfer = Object.getOwnPropertyDescriptor(OffscreenCanvas.prototype, 'transferToImageBitmap');
      OffscreenCanvas.prototype.getContext = () => null;
      out.noContext = sheet(canvas(), 0, 0, 13, 11);
      OffscreenCanvas.prototype.getContext = getContext;
      delete OffscreenCanvas.prototype.transferToImageBitmap;
      out.noTransfer = sheet(canvas(), 0, 0, 13, 11);
      Object.defineProperty(OffscreenCanvas.prototype, 'transferToImageBitmap', transfer);
      out.worksAgain = works(13, 11);
      // A sheet left open, say by a painter that threw, doesn't spoil the next one the same size
      sheet(canvas(), 0, 0, 17, 9).box(0, 0, 17, 9, '#ff0000');
      out.afterOpen = works(17, 9) && works(17, 9);
    }
    sheets.on = usual;
    out.usual = usual;
    return out;
  });
  expect(result.wrong).toEqual([]);
  expect(result.rounds).toBe(60);
  expect(result.shut).toBe(true);
  // On their own, sheets open in Chromium only
  expect(result.usual).toBe(['chromium', 'android'].includes(testInfo.project.name));
  if (result.supported) {
    expect(result.noContext).toBeNull();
    expect(result.noTransfer).toBeNull();
    expect(result.worksAgain).toBe(true);
    expect(result.afterOpen).toBe(true);
  }
});

test('waterfront: snow lands on a tree as it would if each row were painted in turn', async ({ page }) => {
  await page.route('**/api/posts?limit=6', (r) => r.fulfill({ json: [] }));
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const [{ formTree, snowOn, treeList }, { pens, seeded }] = await Promise.all([import('/js/waterfront.js'), import('/js/pixels.js')]);
    // The plain way to paint a snowy tree: every row in turn, its snow along with it
    const rowByRow = ([x, height, color], P) => {
      const half = Math.ceil(height * 0.27) + 4, c = Object.assign(document.createElement('canvas'), { width: half * 2 + 2, height: height + 3 });
      const { box } = pens(c.getContext('2d')), r = seeded(9900 + Math.abs(x)), X = half, Y = 2;
      box(X, Y, 2, height, color);
      for (let j = 3; j < height - 5; j++) {
        const w = Math.floor(j * 0.22 * (0.52 + r() * 0.68)), a = Math.floor(w * r() * 0.56);
        box(X - w, Y + j, 2 * w + 2 - a, 1, color);
        if (j % 4) continue;
        box(X - w - 1, Y + j + 1, 3, 1, color);
        box(X + w - a, Y + j + 1, 3, 1, color);
        if (P && (Math.abs(x) + j * 5) % 7 < 4) {
          box(X - w + Math.abs(x * 13 + j * 19) % 3, Y + j - 1, 1 + Math.floor(w * 0.42), 1, (j + Math.abs(x)) % 3 ? P.glass[2] : P.snowcap);
          if (w > 4) box(X + w - a - 1, Y + j, 2, 1, P.peak[2]);
        }
      }
      return c;
    };
    const lights = [['#cfe4f7', '#ffffff', '#9fb8d6'], ['#41557f', '#8294b8', '#2c3b5e']].map(([glass, snowcap, peak]) => ({ glass: [0, 0, glass], snowcap, peak: [0, 0, peak] }));
    const px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const same = (a, b) => {
      const one = px(a), two = px(b);
      return a.width === b.width && a.height === b.height && one.every((v, i) => v === two[i]);
    };
    const wrong = [];
    let trees = 0, snowy = 0;
    // A phone, a laptop and a very wide screen
    for (const W of [300, 640, 1400]) {
      const L = 260 - W / 2;
      for (const tree of treeList(L, L + W, W < 330)) {
        const t = formTree(tree), at = `${tree.join()} at ${W}`;
        if (!same(t.bare, rowByRow(tree))) wrong.push(`bare ${at}`);
        // The light moves and comes back, on the canvas the tree keeps: nothing of the old light may stay
        for (const [i, P] of [...lights, lights[0]].entries()) if (!same(snowOn(t, P), rowByRow(tree, P))) wrong.push(`snow ${i} ${at}`);
        if (!same(t.bare, rowByRow(tree))) wrong.push(`bare after snow ${at}`);
        trees++;
        if (t.snow.length) snowy++;
      }
    }
    return { wrong, trees, snowy };
  });
  expect(result.wrong).toEqual([]);
  expect(result.trees).toBeGreaterThan(100);
  expect(result.snowy).toBeGreaterThan(result.trees * 0.8);
});

test('skyline: once in a while an orca comes up to breathe', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  // A lucky visit
  await page.addInitScript(() => { Math.random = () => 0.01; });
  await load(page);
  await page.locator('#skyline').scrollIntoViewIfNeeded();
  expect(await pixelsOf(page, '#f8fcff')).toBe(0);
  await expect.poll(() => pixelsOf(page, '#f8fcff'), { timeout: 25000, intervals: [150] }).toBeGreaterThan(2);
});

test('skyline: a tap moves nothing on the page, and Escape, the line above or 20 seconds bring Seattle time back', async ({ page }, testInfo) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.clock.install({ time: new Date('2026-12-26T20:00:00Z') });
  await load(page);
  const canvas = page.locator('#skyline');
  const view = page.locator('.viewSky');
  const back = page.locator('.panorama .live');
  await view.scrollIntoViewIfNeeded();
  const top = () => view.evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
  const before = await top();
  await (isMobile(testInfo) ? view.tap() : view.click());
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
  await expect(back).toHaveText('Sunset 16:24 · Back to Seattle time ↺');
  await expect(view).not.toHaveAttribute('title');
  expect(await top()).toBe(before);
  // The line sits above the picture,
  const [line, picture] = [await back.boundingBox(), await view.boundingBox()];
  expect(line.y + line.height).toBeLessThanOrEqual(picture.y + 1);
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveAttribute('data-phase', 'day');
  await expect(back).toBeHidden();
  await expect(view).toBeFocused();

  await view.press('Enter');
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(canvas).toHaveAttribute('data-phase', 'day');
  await expect(view).toBeFocused();

  // It waits for a mouse resting on the picture
  if (!isMobile(testInfo)) {
    await view.click();
    await page.clock.fastForward(21_000);
    await expect(canvas).toHaveAttribute('data-phase', 'sunset');
    await page.mouse.move(5, 5);
    await page.clock.fastForward(21_000);
    await expect(canvas).toHaveAttribute('data-phase', 'day');
  }
  await view.press('Enter');
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
  await page.clock.fastForward(21_000);
  await expect(canvas).toHaveAttribute('data-phase', 'day');
});

// A tap at x, y in the picture's own pixels, where 260 is the middle
const tapPicture = async (page, x, y) => {
  const at = await page.locator('#skyline').evaluate((c, [x, y]) => {
    const r = c.getBoundingClientRect(), k = r.width / c.width;
    return { x: r.left + (x - 260 + c.width / 2) * k, y: r.top + y * k };
  }, [x, y]);
  await page.mouse.click(at.x, at.y);
};
// The highest row with any of my bike's orange frame in it
const frameTop = (page) => page.locator('#skyline').evaluate((c) => {
  const { data } = c.getContext('2d').getImageData(0, 80, c.width, 48);
  for (let i = 0; i < data.length; i += 4) if (data[i] > 235 && Math.abs(data[i + 1] - 172) < 22 && data[i + 2] < 100) return 80 + Math.floor(i / 4 / c.width);
  return 128;
});

test('skyline: a tap on me is a hop, a tap on a lamp or the ferry is theirs, and the sky still moves the day', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  // A Tuesday, so I'm on the bike and alone
  await page.clock.install({ time: new Date('2027-01-19T20:00:00Z') });
  await load(page);
  const canvas = page.locator('#skyline'), back = page.locator('.panorama .live');
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(() => moves(page)).toBe(true);
  const ground = await frameTop(page);
  expect(ground).toBeLessThan(120);
  await tapPicture(page, 264, 106);
  let top = ground;
  await expect.poll(async () => (top = Math.min(top, await frameTop(page))), { intervals: [30] }).toBeLessThan(ground - 4);
  await expect.poll(() => frameTop(page)).toBeGreaterThan(ground - 3);
  // Lamps stand in the same place on every phone, and in another on wider screens
  const lamp = await canvas.evaluate((c) => (c.width < 330 ? 260 - c.width / 2 + 31 : 138));
  await tapPicture(page, lamp, 80);
  await tapPicture(page, lamp + 34, 92);
  await expect(canvas).toHaveAttribute('data-phase', 'day');
  await expect(back).toBeHidden();
  // Open sky, over the mountain, still runs the day forward
  await tapPicture(page, 262, 25);
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
  await expect(back).toBeVisible();

  // Held still, nothing in the picture can answer, so every tap is the time of day
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  await canvas.scrollIntoViewIfNeeded();
  await tapPicture(page, 264, 106);
  await expect(canvas).toHaveAttribute('data-phase', 'sunset');
});

test('skyline: the cherry blooms in spring and stands bare in winter', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.fulfill(conditions(113)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const pinkOn = async (day) => {
    await page.clock.setFixedTime(new Date(`${day}T20:00:00Z`));
    await load(page);
    await expect(page.locator('#skyline')).toHaveAttribute('data-phase', 'day');
    return page.locator('#skyline').evaluate((c) => {
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, 86);
      let n = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 180 && data[i] - data[i + 1] > 25 && data[i + 2] - data[i + 1] > 5) n++;
      return n;
    });
  };
  expect(await pinkOn('2027-01-20')).toBeLessThan(20);
  expect(await pinkOn('2027-03-30')).toBeGreaterThan(150);
});

test('skyline: every pixel is the same size, and the city is on screen at any width', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'a phone project lays out no narrower than its own screen');
  for (const width of [320, 390, 744, 1024, 1440, 1931, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    await load(page);
    const { pixel, left, right, art } = await page.locator('#skyline').evaluate((c) => {
      const b = c.getBoundingClientRect();
      return { pixel: b.width / c.width * devicePixelRatio, left: b.left, right: b.right, art: c.width };
    });
    expect(Math.abs(pixel - Math.round(pixel)), String(width)).toBeLessThan(0.01);
    expect(left, String(width)).toBeLessThanOrEqual(1);
    expect(right, String(width)).toBeGreaterThanOrEqual(width - 1);
    expect(art, String(width)).toBeGreaterThanOrEqual(258);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0);
  }
});

test('terminal drawer: opens from anywhere, traps focus, and gives it back', async ({ page }, testInfo) => {
  await load(page);
  const shade = page.locator('#shade');
  const opener = page.locator('.starter .enter');
  // (Safari doesn't focus a clicked button, so open it from the keyboard to check focus comes back)
  if (isMobile(testInfo)) await opener.click();
  else {
    await opener.focus();
    await page.keyboard.press('Enter');
  }
  await expect(shade).toBeVisible();
  await expect(page.locator('#terminal-input')).toBeFocused();
  expect(await page.locator('#site').evaluate((s) => s.inert)).toBe(true);
  await expect(page.locator('#terminal .intro')).toContainText('This is my terminal.');
  if (!isMobile(testInfo)) {
    // Tab stays inside, both ways
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.querySelector('#console').contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await page.evaluate(() => document.querySelector('#console').contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(shade).toBeHidden();
    await expect(opener).toBeFocused();
  } else {
    await page.locator('[data-close-terminal]').click();
    await expect(shade).toBeHidden();
  }
  expect(await page.locator('#site').evaluate((s) => s.inert)).toBe(false);

  // cd keeps the drawer open while the page moves behind it
  await run(page, 'cd cycling');
  await expect(shade).toBeVisible();
  await expect(page.locator('#y2027')).toHaveAttribute('aria-pressed', 'true');
  await expect(promptOf(page)).toHaveText(/~\/mubbie\/races\/cycling \$/);
  // A click on the backdrop closes it
  await page.mouse.click(5, 5);
  await expect(shade).toBeHidden();
  // Header help and clear
  await page.locator('.starter .enter').click();
  await page.locator('.termTop [data-run="help"]').click();
  await expect(page.locator('#terminal-history')).toContainText('guestbook [sign]');
  await page.locator('.termTop [data-run="clear"]').click();
  await expectClearedToIntro(page);
});

test('terminal: help is the short list, and help all has every visible command', async ({ page }, testInfo) => {
  await load(page);
  const rows = page.locator('.terminal-help-row');
  const short = await run(page, 'help');
  await expect(rows).toHaveCount(24);
  expect(short).toContain('sky [time]');
  expect(short).toMatch(/help all\s+all 50 commands/);
  expect(short).not.toContain('cowsay');
  const hint = page.locator('.terminal-help-hint');
  if (isMobile(testInfo)) await expect(hint).toHaveText('tap the prompt, type a command, and hit enter.');
  else await expect(hint).toContainText('to autocomplete');
  await run(page, 'clear');
  const all = await run(page, 'help all');
  await expect(rows).toHaveCount(50);
  for (const name of ['confetti', 'cowsay', 'matrix', 'neofetch', 'ping', 'curl xkcd', 'steal']) expect(all).toContain(name);
  // The toys that went say so like any other word it doesn't know
  for (const gone of ['coffee', 'flip', '8ball', 'random']) expect(await run(page, gone)).toContain('command not found');
  expect(await run(page, 'officecat')).toContain('officecat reads Word docs in your terminal');
  expect(await run(page, 'man sky')).toContain('sky live');
});

test('guestbook: the page invites you, and the terminal does the signing', async ({ page }) => {
  await mockGuestbook(page, { notes: [{ name: 'Ada', message: 'love the dock', createdAt: '2026-10-28T12:00:00Z' }] });
  await load(page);
  await page.locator('#connect .guest').click();
  await expect(page.locator('.editor-overlay textarea')).toHaveValue(/^;; I learned Emacs in CS50 at Dartmouth and loved it\./);
  await expect(page.locator('#shade')).toBeVisible();
  await expect(page.locator('.editor-overlay')).toHaveCount(1);
  await expect(page.locator('.editor-mode-line').last()).toContainText('guestbook');
  await page.locator('.editor-key', { hasText: 'C-x C-c' }).evaluate((b) => b.click());
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
  // You came from the page, so leaving takes you back to it
  await expect(page.locator('#shade')).toBeHidden();
  await expect(page.locator('#connect .guest')).toBeInViewport();
  expect(await run(page, 'ls')).not.toContain('guestbook');
  await run(page, 'guestbook');
  await expect(page.locator('#terminal-history')).toContainText('"love the dock"');
  await expect(page.locator('#terminal-history')).toContainText('1 note. run guestbook sign to add yours');
});

test('theme: the header button and the terminal agree, and the choice persists', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await load(page);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('header .mode')).toHaveAttribute('aria-label', 'Switch to dark theme');
  await page.locator('header .mode').click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(page.locator('header .mode')).toHaveAttribute('aria-label', 'Switch to light theme');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');

  // The 404 page follows the same choice, in both directions
  await page.goto('/missing-page');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.goto('/');
  await run(page, 'theme light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.goto('/missing-page');
  await expect(html).toHaveAttribute('data-theme', 'light');
});

test('every new-tab link is noopener, and no link points nowhere', async ({ page }) => {
  await load(page);
  const bad = await page.evaluate(() => [...document.querySelectorAll('a')]
    .filter((a) => (a.hasAttribute('href') && ['', '#'].includes(a.getAttribute('href')))
      || (a.target === '_blank' && !a.rel.includes('noopener')))
    .map((a) => a.outerHTML.slice(0, 80)));
  expect(bad).toEqual([]);
  // Links without an href are only the plain-text values
  const placeholders = await page.evaluate(() => [...document.querySelectorAll('a:not([href])')]
    .filter((a) => !a.matches('.currently-value, #where a, .entry a')).length);
  expect(placeholders).toBe(0);
});

test('no horizontal scrolling at any width, in either theme', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
  await load(page);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    for (const width of [320, 360, 390, 430, 600, 710, 711, 768, 900, 1024, 1280, 1600]) {
      await page.setViewportSize({ width, height: 900 });
      // Some of the page is laid out again after a resize, which takes a moment on a slow machine
      const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await expect.poll(over, { message: `${theme} ${width}px` }).toBeLessThanOrEqual(0);
    }
  }
  // The drawer fits a short phone screen too
  await page.setViewportSize({ width: 320, height: 480 });
  await run(page, 'help');
  const box = await page.locator('#console').boundingBox();
  expect(box.width).toBeLessThanOrEqual(320);
  expect(box.y).toBeGreaterThanOrEqual(0);
});

test('the page shows its content even if JavaScript fails', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('I’m Mubbie');
  await expect(page.locator('.punch')).toBeVisible();
  await expect(page.locator('.hero .me picture img')).toBeVisible();
  await expect(page.locator('.project-card')).toHaveCount(6);
  await expect(page.locator('.chat li').last()).toBeVisible();
  await expect(page.locator('.connect-link')).toHaveCount(7);
  for (const id of SECTIONS) await expect(page.locator(`#${id} h2`).first()).toBeVisible();
  await expect(page.locator('#shade')).toBeHidden();
  await page.goto('/lena');
  await expect(page.locator('.desk .paper')).toContainText(['Adébáyọ̀', 'Chidinma', 'Fatima']);
  await expect(page.locator('.finder li')).toHaveCount(2);
  await context.close();
});

test('page still works when localStorage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('blocked', 'SecurityError'); },
    });
  });
  const errors = await load(page);
  await expect(page.locator('.bucket-item')).toHaveCount(12);
  await page.locator('header .mode').click();
  expect(await run(page, 'theme light')).toContain('theme: light');
  expect(errors).toEqual([]);
});

test('keyboard: number keys jump to sections, and are left alone in the terminal', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'no physical keyboard on phones');
  await load(page);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  // The keys follow the page's order, and races come third
  await page.keyboard.press('3');
  await expect.poll(() => page.locator('#races').evaluate((el) => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(200);
  await expect(page.locator('#races')).toBeFocused();
  const y = await scrollSettled(page);
  const input = await openTerm(page);
  await page.keyboard.press('2');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  await expect(input).toHaveValue('2');
  await page.keyboard.press('Escape');
  // The round arrow in the corner goes back to the top
  const top = page.locator('.totop');
  await expect(top).toBeVisible();
  await top.click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(5);
  await expect(top).toBeHidden();
});

// Stand-ins for the guestbook API and Cloudflare Turnstile (no outside calls in tests)
async function mockGuestbook(page, { open = true, notes = [], onPost } = {}) {
  await page.route('**/api/guestbook/config', (r) => r.fulfill({ json: { open, siteKey: open ? 'test-site-key' : null } }));
  await page.route('**/api/guestbook', async (r) => {
    if (r.request().method() === 'POST') {
      const body = r.request().postDataJSON();
      if (onPost) onPost(body);
      await r.fulfill({ json: { ok: true, message: 'Thanks. It’ll show up once I’ve read it.' } });
    } else {
      await r.fulfill({ json: notes });
    }
  });
  await page.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: 'window.__turnstileRemoved = 0; window.turnstile = { render(el, o) { this.o = o; return 1; }, execute() { setTimeout(() => this.o.callback("test-token"), 50); }, reset() {}, remove() { window.__turnstileRemoved++; } };',
  }));
}

// Type a command and wait for the next prompt; returns the terminal text
const promptOf = (page) => page.locator('.terminal-input-line .terminal-prompt');


test('shell: a real working directory (cd, pwd, ls, prompt)', async ({ page }) => {
  await load(page);
  await run(page, 'cd races');
  await expect(promptOf(page)).toHaveText(/^~\/mubbie\/races \$/);
  expect(await run(page, 'pwd')).toContain('~/mubbie/races');
  const ls = await run(page, 'ls');
  expect(ls).toContain('cycling/');
  expect(ls).toContain('Hot Chocolate 15K');
  await run(page, 'cd cycling');
  await expect(promptOf(page)).toHaveText(/^~\/mubbie\/races\/cycling \$/);
  await expect(page.locator('#y2027')).toHaveAttribute('aria-pressed', 'true');
  expect(await run(page, 'ls')).toContain('STP');
  await run(page, 'cd ..');
  expect(await run(page, 'pwd')).toContain('~/mubbie/races');
  expect(await run(page, 'cd -')).toContain('~/mubbie/races/cycling'); // cd - prints where it went
  await run(page, 'cd ~/mubbie/lately');
  expect(await run(page, 'cat reading')).toContain('A Philosophy of Software Design');
  await run(page, 'cd /');
  expect(await run(page, 'ls')).toContain('dev/  home/');
  await run(page, 'cd ~');
  await expect(promptOf(page)).toHaveText(/^~\/mubbie \$/);
  expect(await run(page, 'cd about.txt')).toContain('Not a directory');
  expect(await run(page, 'cat bucketlist.md')).toContain('- [x] Run a half marathon');
});

test('shell: pipes, chaining, variables, and exit status', async ({ page }) => {
  await load(page);
  const races = await (await page.request.get('/data/races.json')).json();
  const halves = races.filter((r) => /half/i.test(r.name)).length;
  expect(await run(page, 'ls races | grep half | wc -l')).toContain(`\n${halves}`);
  expect(await run(page, 'ls races | head -2')).toContain(`${races[0].name}`);
  const bucket = await (await page.request.get('/data/bucketlist.json')).json();
  expect(await run(page, 'cat bucketlist.md | grep -c "[x]"')).toContain(`\n${bucket.filter((b) => b.done).length}`);
  // A count of nothing is still a failed grep, so && stops and || runs
  // (the first line is the command itself)
  const none = (await run(page, 'echo green | grep -c orange && echo PASSED')).split('\n').slice(1);
  expect(none).toEqual(['0']);
  expect((await run(page, 'echo green | grep -c orange || echo NONE')).split('\n').slice(1)).toEqual(['0', 'NONE']);
  expect(await run(page, 'help | grep theme')).toContain('theme [mode]');
  expect(await run(page, 'whoami | cowsay')).toContain('(oo)');
  expect(await run(page, 'ls |')).toContain('syntax error');
  expect(await run(page, 'weather | head')).toContain("can't be piped");
  expect(await run(page, 'echo "a|b; c"')).toContain('a|b; c'); // quotes protect | and ;
  expect(await run(page, 'false || echo recovered')).toContain('recovered');
  expect(await run(page, 'true && echo chained')).toContain('chained');
  // only the echoed command line may mention it, not the output below it
  expect((await run(page, 'cd nowhere && echo SHOULD-NOT-PRINT')).split('\n').slice(1).join('\n')).not.toContain('SHOULD-NOT-PRINT');
  expect(await run(page, 'nope; echo $?')).toContain('127');
  expect(await run(page, 'echo $USER $EDITOR')).toContain('mubbie emacs');
  await run(page, 'export GREETING=hey');
  expect(await run(page, 'echo $GREETING')).toContain('hey');
  expect(await run(page, "echo '$GREETING'")).toContain('$GREETING'); // single quotes don't expand
  expect(await run(page, 'env')).toContain('PWD=~/mubbie');
  expect(await run(page, 'which ll')).toContain('aliased to ls -l');
  expect(await run(page, 'tree races')).toContain('└──');
  expect(await run(page, 'grpe marathon')).toContain('did you mean grep?');
  expect(await run(page, 'head -n 1 bucketlist.md')).toContain('- [x]');
});

test('shell: history expansion and persistence', async ({ page }) => {
  await load(page);
  await run(page, 'whoami');
  expect(await run(page, '!!')).toContain('mubbie idoko');
  await run(page, 'ping');
  expect(await run(page, '!who')).toContain('mubbie idoko');
  expect(await run(page, '!9999')).toContain('event not found');
  await run(page, 'ls');
  const sudo = await run(page, 'sudo !!');
  expect(sudo).toContain('sudo ls'); // the expanded line is what's echoed
  expect(sudo).toContain('nice try');
  await page.reload();
  await (await openTerm(page)).press('ArrowUp');
  await expect(page.locator('#terminal-input')).toHaveValue('sudo ls');
  expect(await run(page, 'history -c && history')).toContain('no commands in history yet');
});

test.describe('shell keys', () => {
  test.skip(({ isMobile }) => isMobile, 'hardware keyboard');

  test('Ctrl+C cancels the line and stops running output', async ({ page }) => {
    await load(page);
    const input = await openTerm(page);
    await input.fill('half typed');
    await input.press('Control+c');
    await expect(input).toHaveValue('');
    await expect(page.locator('#terminal-history')).toContainText('half typed^C');
    await run(page, 'ssh');
    await input.press('Control+c');
    await page.waitForTimeout(2600);
    await expect(page.locator('#terminal-history')).not.toContainText('access granted');
  });

  test('Ctrl+R searches history; Enter runs the match, Esc restores', async ({ page }) => {
    await load(page);
    for (const c of ['pwd', 'echo needle in history', 'whoami']) await run(page, c);
    const input = await openTerm(page);
    await input.press('Control+r');
    await input.pressSequentially('needle');
    await expect(promptOf(page)).toContainText('(reverse-i-search)`needle\'');
    await expect(page.locator('#terminal-typed')).toHaveText('echo needle in history');
    await input.press('Escape');
    await expect(promptOf(page)).toHaveText(/^~\/mubbie \$/);
    await input.press('Control+r');
    await input.pressSequentially('needle');
    await input.press('Enter');
    await expect(page.locator('#terminal-history')).toContainText('\nneedle in history');
  });

  test('line editing: Ctrl+A/E/U/K/W, and the caret is drawn where it really is', async ({ page }) => {
    await load(page);
    const input = await openTerm(page);
    await input.fill('echo hello world');
    await input.press('Control+a');
    await expect(page.locator('#terminal-typed')).toHaveText('');
    await expect(page.locator('#terminal-typed-after')).toHaveText('echo hello world');
    await input.press('Control+e');
    await input.press('Control+w');
    await expect(input).toHaveValue('echo hello ');
    await input.press('Control+a');
    await input.press('ArrowRight');
    await input.press('ArrowRight');
    await input.press('Control+k');
    await expect(input).toHaveValue('ec');
    await input.press('Control+u');
    await expect(input).toHaveValue('');
  });

  test('Tab completes as far as matches agree; a second Tab lists them', async ({ page }) => {
    await load(page);
    const input = await openTerm(page);
    await input.fill('open s');
    await input.press('Tab');
    await expect(input).toHaveValue('open s');
    await input.press('Tab');
    await expect(page.locator('#terminal-history')).toContainText('sorcery  substack  strava');
    await input.fill('cd races && ls cyc');
    await input.press('Tab');
    await expect(input).toHaveValue('cd races && ls cycling/');
  });
});

test('emacs: scratch, M-x doctor and butterfly, read-only files, C-x C-c', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard; phones get on-screen chords (tested separately)');
  await load(page);
  await run(page, 'emacs');
  const modeLine = page.locator('.editor-mode-line');
  await expect(modeLine).toContainText('*scratch*');
  await expect(modeLine).toContainText('(Lisp Interaction)');
  // M-x via Esc then x, with Tab completion
  await page.keyboard.press('Escape');
  await page.keyboard.press('x');
  await page.keyboard.type('doc');
  await page.keyboard.press('Tab');
  await expect(page.locator('.editor-mini-input')).toHaveValue('doctor');
  await page.keyboard.press('Enter');
  await expect(modeLine).toContainText('(Doctor)');
  await page.keyboard.type('I am worried about vim');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('.editor-buffer')).toHaveValue(/vim might be the source of your problems/);
  // M-x via Alt+x
  await page.keyboard.press('Alt+x');
  await page.keyboard.type('butterfly');
  await page.keyboard.press('Enter');
  await page.keyboard.type('yes');
  await page.keyboard.press('Enter');
  await expect(page.locator('.editor-echo a')).toHaveAttribute('href', 'https://xkcd.com/378/', { timeout: 5000 });
  await page.keyboard.press('Control+x');
  await page.keyboard.press('Control+c');
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
  await expect(page.locator('#terminal-input')).toBeFocused();

  await run(page, 'emacs bucketlist.md');
  await expect(modeLine).toContainText('%%');
  await page.keyboard.type('x');
  await expect(page.locator('.editor-echo')).toContainText('Buffer is read-only');
  await page.keyboard.press('Control+x');
  await page.keyboard.press('Control+c');
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
});

test('vim: easy to get in, :q to get out', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  await load(page);
  await run(page, 'vim');
  await expect(page.locator('.editor-vim')).toBeVisible();
  for (const k of ['j', 'k', 'Escape', 'h']) await page.keyboard.press(k);
  await expect(page.locator('.editor-echo')).toContainText('everyone gets stuck');
  await page.keyboard.type(':q');
  await page.keyboard.press('Enter');
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
  await expect(page.locator('#terminal-history')).toContainText('you escaped vim');
});

test('editors on phones: chords are buttons', async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo), 'phone-only');
  await load(page);
  await run(page, 'emacs');
  const keys = page.locator('.editor-key');
  await expect(keys.filter({ hasText: 'M-x' })).toBeVisible();
  await keys.filter({ hasText: 'C-x C-c' }).tap();
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
  await run(page, 'vi');
  await page.locator('.editor-key', { hasText: ':q' }).tap();
  await expect(page.locator('#terminal-history')).toContainText('you escaped vim');
});

test('guestbook: the page button says when it is closed, without opening the terminal', async ({ page }) => {
  await mockGuestbook(page, { open: false });
  await load(page);
  await page.locator('#connect .guest').click();
  await expect(page.locator('#connect .sign-note')).toHaveText('The guestbook opens soon. Come back in a bit.');
  await expect(page.locator('#terminal-history')).toBeHidden();
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
});

test('guestbook: empty, and closed until configured', async ({ page }) => {
  await mockGuestbook(page, { open: false });
  await load(page);
  await run(page, 'guestbook');
  await expect(page.locator('#terminal-history')).toContainText('no notes yet. run guestbook sign to leave the first one');
  await run(page, 'guestbook sign');
  await expect(page.locator('#terminal-history')).toContainText('the guestbook opens soon');
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
});

test('guestbook: guestbook sign, then the send button', async ({ page }) => {
  let sent = null;
  await mockGuestbook(page, { onPost: (b) => { sent = b; } });
  await load(page);
  await run(page, 'guestbook sign');
  const buffer = page.locator('.editor-buffer');
  await expect(buffer).toBeFocused();
  await buffer.evaluate((t) => { t.value = t.value.replace('Name: ', 'Name: Ada').replace('Message:\n', 'Message:\nhello from a test\n'); t.dispatchEvent(new Event('input')); });
  await page.locator('.editor-key', { hasText: 'send' }).click();
  await expect.poll(() => sent).not.toBeNull();
  expect(sent).toEqual({ name: 'Ada', message: 'hello from a test', token: 'test-token' });
  await expect(page.locator('#terminal-history')).toContainText('note sent');
  await expect(page.locator('.editor-overlay')).toHaveCount(0, { timeout: 5000 });
});

test('guestbook: refuses an empty note without sending', async ({ page }) => {
  let posts = 0;
  await mockGuestbook(page, { onPost: () => { posts++; } });
  await load(page);
  await run(page, 'guestbook sign');
  await page.locator('.editor-key', { hasText: 'send' }).click();
  await expect(page.locator('.editor-echo')).toContainText('Add your name');
  await page.locator('.editor-key', { hasText: 'C-x C-c' }).click();
  expect(posts).toBe(0);
});

test('guestbook: hostile notes print as plain text, and long words wrap', async ({ page }) => {
  await mockGuestbook(page, { notes: [
    { name: '<img src=x onerror="window.__pwned=1">', message: '<script>window.__pwned=2</script>', createdAt: '2026-10-28T12:00:00Z' },
    { name: 'long', message: 'W'.repeat(480), createdAt: '2026-10-28T12:00:00Z' },
  ] });
  await load(page);
  await run(page, 'guestbook');
  await expect(page.locator('#terminal-history')).toContainText('"<script>window.__pwned=2</script>"');
  expect(await page.locator('#terminal-history').evaluate((h) => h.querySelectorAll('img, script').length)).toBe(0);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  expect(await page.locator('#terminal-history').evaluate((h) => h.scrollWidth <= h.clientWidth + 1)).toBe(true);
});

test('guestbook: emacs guestbook + C-c C-c, the Emacs way', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  let sent = null;
  await mockGuestbook(page, { onPost: (b) => { sent = b; } });
  await load(page);
  await run(page, 'emacs guestbook');
  await expect(page.locator('.editor-mode-line')).toContainText('guestbook.txt');
  await page.keyboard.type('Grace');
  await page.keyboard.press('Control+n');
  await page.keyboard.press('Control+e');
  await page.keyboard.press('Enter');
  await page.keyboard.type('C-c C-c is muscle memory');
  await page.waitForTimeout(150); // let the bot check token arrive
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+c');
  await expect.poll(() => sent).not.toBeNull();
  expect(sent.name).toBe('Grace');
  expect(sent.message).toBe('C-c C-c is muscle memory');
  await expect(page.locator('#terminal-history')).toContainText('note sent');
});

test('shell hardening: what a session of trying to break it turned up', async ({ page }) => {
  await load(page);
  // empty commands next to operators are syntax errors, not silently skipped or run
  for (const bad of ['|', '&&', ';', '&& ls', 'echo a && && echo b', 'ls &&']) {
    expect(await run(page, bad), bad).toContain('syntax error');
  }
  expect((await run(page, 'echo a && && echo b')).split('\n').slice(1).join('\n')).not.toContain('b');
  expect(await run(page, 'echo "a && b; c | d"')).toContain('a && b; c | d'); // still fine inside quotes
  // punctuation isn't treated as a typo of "?"
  expect(await run(page, '!')).not.toContain('did you mean');
  expect(await run(page, '$')).not.toContain('did you mean');
  // a failed expansion isn't saved, so !! still means the last real command
  await run(page, 'whoami');
  await run(page, '!nonexistent');
  expect(await run(page, '!!')).toContain('mubbie idoko');
  // cd -- dir works; bad counts and flags are errors
  await run(page, 'cd -- races');
  await expect(promptOf(page)).toHaveText(/^~\/mubbie\/races \$/);
  await run(page, 'cd ~');
  expect(await run(page, 'head -n abc bucketlist.md')).toContain('invalid number of lines');
  expect(await run(page, 'ls | grep -z x')).toContain('invalid option');
  // variables: prototype names are ordinary; runaway growth is capped
  await run(page, 'export __proto__=proto');
  expect(await run(page, 'echo $__proto__')).toContain('proto');
  await run(page, 'export A=aaaaaaaaaa');
  let last = '';
  for (let i = 0; i < 12; i++) last = await run(page, 'export A=$A$A');
  expect(last).toContain('value too long');
  // long words wrap instead of scrolling the terminal sideways
  await run(page, 'echo ' + 'x'.repeat(3000));
  expect(await page.locator('#terminal-history').evaluate((h) => h.scrollWidth <= h.clientWidth + 1)).toBe(true);
});

// What a command printed, without the echoed command line above it
const outputOf = async (page, cmd) => (await run(page, cmd)).split('\n').slice(1).join('\n');

test('shell: || runs the next command only after a failure', async ({ page }) => {
  await load(page);
  expect(await outputOf(page, 'false || echo recovered')).toBe('recovered');
  expect(await outputOf(page, 'true || echo no')).toBe('');
  expect(await outputOf(page, 'nope || echo fallback')).toMatch(/command not found: nope[^]*\nfallback$/);
  expect(await outputOf(page, 'echo "a || b" | cat')).toBe('a || b');
  expect(await outputOf(page, 'ls | grep races || echo none')).not.toContain('none');
  for (const bad of ['ls ||', '|| ls', 'echo a || || echo b']) expect(await run(page, bad), bad).toContain('syntax error');
});

test('shell: && and || wait for a network command, and stop when it is interrupted', async ({ page }) => {
  await page.route('**/api/weather', (route) => route.abort());
  await load(page);
  const history = page.locator('#terminal-history');
  const printed = (text) => history.locator('.terminal-output, .terminal-ok', { hasText: text });
  await run(page, 'weather && echo SHOULD-NOT-PRINT');
  await expect(history).toContainText('could not fetch weather');
  await page.waitForTimeout(300);
  await expect(printed('SHOULD-NOT-PRINT')).toHaveCount(0);
  await run(page, 'weather || echo fallback');
  await expect(printed('fallback')).toHaveCount(1);
  expect((await history.innerText()).indexOf('could not fetch weather')).toBeLessThan((await history.innerText()).indexOf('\nfallback'));

  // A reply that never comes in time: clear stops the rest of the line
  await page.unroute('**/api/weather');
  let release;
  const gate = new Promise((done) => { release = done; });
  await page.route('**/api/weather', async (route) => { await gate; await route.abort(); });
  await run(page, 'weather; echo AFTER');
  await expect(history).toContainText('fetching seattle weather');
  await page.locator('.termTop [data-run="clear"]').click();
  release();
  await page.waitForTimeout(400);
  await expect(printed('AFTER')).toHaveCount(0);
});

test('shell hardening: Ctrl+R with no match gives your line back', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  await load(page);
  const input = await openTerm(page);
  await input.fill('my draft');
  await input.press('Control+r');
  await input.pressSequentially('zzznomatch');
  await input.press('Enter');
  await expect(input).toHaveValue('my draft');
  await expect(promptOf(page)).toHaveText(/^~\/mubbie \$/);
});

test('editors: one at a time, and the page behind is unreachable while open', async ({ page }) => {
  await mockGuestbook(page);
  await load(page);
  await run(page, 'emacs');
  await expect(page.locator('.editor-overlay')).toHaveCount(1);
  // links behind the editor can't be reached by Tab
  expect(await page.locator('header .brand').evaluate((a) => a.closest('[inert]') !== null)).toBe(true);
  // and a second editor refuses to open on top
  await page.evaluate(async () => (await import('/js/guestbook.js')).signGuestbook());
  await page.waitForTimeout(300);
  await expect(page.locator('.editor-overlay')).toHaveCount(1);
  // (on desktop the chord buttons are hidden unless there's something to send)
  await page.locator('.editor-key', { hasText: 'C-x C-c' }).evaluate((b) => b.click());
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
  // only the page behind the terminal drawer (and its back-to-top link) stays out of reach
  expect(await page.locator('[inert]').evaluateAll((els) => els.map((e) => e.id || e.className))).toEqual(['site', 'totop']);
  expect(await page.evaluate(() => document.body.classList.contains('editor-open'))).toBe(false);
  await page.keyboard.press('Escape');
  expect(await page.locator('[inert]').count()).toBe(0);
});

// ─── Regressions from the production review ───

test('review: links from APIs only open over https; javascript: is refused', async ({ page }) => {
  await page.route('**/api/posts?limit=1', (r) => r.fulfill({ json: [{ title: 'evil', canonical_url: 'javascript:alert(1)' }] }));
  await load(page);
  await run(page, 'open latest', { wait: 300 });
  await expect(page.locator('#terminal-history')).toContainText('refusing to open that link');
  expect(await page.evaluate(() => window.__opened)).toEqual([]);
  expect(await page.locator('#terminal-history a[href^="javascript:"]').count()).toBe(0);
});

test('review: Ctrl+C and clear drop network output that arrives afterwards', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  let release;
  const gate = new Promise((done) => { release = done; });
  await page.route('**/api/xkcd', async (r) => { await gate; await r.fulfill({ json: { num: 1, title: 'late comic', img: '/favicon.svg', alt: 'x' } }); });
  await load(page);
  await run(page, 'curl xkcd');
  await page.locator('#terminal-input').press('Control+c');
  release();
  await page.waitForTimeout(400);
  await expect(page.locator('#terminal-history')).not.toContainText('late comic');
});

test('review: shell details (quotes, pipes, exit codes, man, history position)', async ({ page }, testInfo) => {
  await load(page);
  expect(await run(page, 'echo "it\'s $USER"')).toContain("it's mubbie");
  expect(await run(page, 'grep "half marathon"')).toMatch(/match/);
  expect(await run(page, 'grep "half marathon"')).not.toContain('no matches');
  await run(page, 'false | cat');
  expect(await run(page, 'echo $?')).toContain('0');
  expect(await run(page, 'man sl')).not.toMatch(/sl · \n/);
  expect(await run(page, 'matrix | cat')).toContain('needs a screen');
  expect(await page.locator('#matrix-canvas.on').count()).toBe(0);
  expect(await run(page, 'cocktail random | wc')).toContain('needs a screen');
  if (isMobile(testInfo)) return;
  // Up, Up, clear the line, Enter: the next Up starts from the newest entry again
  await run(page, 'whoami');
  await run(page, 'pwd');
  const input = await openTerm(page);
  await input.press('ArrowUp');
  await input.press('ArrowUp');
  await input.press('Control+u');
  await input.press('Enter');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('pwd');
  // Enter while an input method is composing doesn't submit
  await input.fill('ls');
  await input.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })));
  await expect(input).toHaveValue('ls');
});

test('review: emacs M-x prompt never traps you; closing the guestbook editor cleans up', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  await mockGuestbook(page);
  await load(page);
  await run(page, 'emacs');
  const buffer = page.locator('.editor-buffer');
  await buffer.press('Alt+x');
  await expect(page.locator('.editor-mini-input')).toBeFocused();
  await buffer.click(); // wander back into the buffer with the prompt open
  await buffer.press('Control+x');
  await buffer.press('Control+c');
  await expect(page.locator('.editor-overlay')).toHaveCount(0);

  await run(page, 'guestbook sign');
  await expect(page.locator('.editor-overlay')).toHaveCount(1);
  await page.waitForTimeout(200); // the bot-check widget renders
  await page.locator('.editor-buffer').press('Control+x');
  await page.locator('.editor-buffer').press('Control+c');
  await expect(page.locator('.editor-overlay')).toHaveCount(0);
  expect(await page.evaluate(() => window.__turnstileRemoved)).toBe(1);
  await expect(page.locator('#terminal-input')).toBeFocused();
});

test('terminal: every alias runs its command', async ({ page }) => {
  // Reduced motion keeps `hack` (matrix) from taking over the screen mid-loop
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  // Read the aliases from the site's own registry, so new ones are covered automatically
  const aliases = await page.evaluate(async () => {
    const { COMMAND_DEFS } = await import('/js/terminal/commands.js');
    return COMMAND_DEFS.flatMap((c) => (c.aliases || []).map((a) => [a, c.name]));
  });
  expect(aliases.length).toBeGreaterThan(10);
  for (const [alias, name] of aliases) {
    const out = await run(page, alias);
    // aliases that open an editor (vi): close it, since the terminal is unreachable behind it
    if (await page.locator('.editor-overlay').count()) {
      await page.locator('.editor-key', { hasText: /:q|C-x C-c/ }).first().evaluate((b) => b.click());
    }
    expect.soft(out, `${alias} → ${name}`).not.toContain('command not found');
    // clear and its aliases wipe the history; everything else echoes the command line
    if (name !== 'clear') expect.soft(out, `${alias} → ${name}`).toContain(alias);
  }
  // man resolves aliases to their command's page
  expect(await run(page, 'man cls')).toContain('clear · ');
});

test('terminal: clear empties the screen down to the welcome line; history -c forgets', async ({ page }) => {
  await load(page);
  await run(page, 'whoami');
  await run(page, 'clear');
  await expectClearedToIntro(page);
  expect(await run(page, 'history')).toContain('whoami');
  expect(await run(page, 'help')).toContain('clear the screen');
  expect(await run(page, 'man history')).toContain('history -c     delete saved commands');
  // focus on a link that clear takes away stays in the drawer
  await run(page, 'credits');
  await page.locator('#terminal-history a', { hasText: 'Vitoria Lima' }).focus();
  await page.locator('.termTop [data-run="clear"]').evaluate((b) => b.click());
  await expectClearedToIntro(page);
  expect(await page.evaluate(() => document.activeElement !== document.body
    && document.querySelector('#console').contains(document.activeElement))).toBe(true);
  // only history -c forgets, across visits too
  await run(page, 'history -c');
  await page.reload();
  await expect(page.locator('.race-item')).toHaveCount(16);
  expect(await run(page, 'history')).not.toContain('whoami');
});

test('terminal: exit, quit, q and Ctrl+D say goodbye and close the drawer', async ({ page }, testInfo) => {
  await load(page);
  for (const cmd of ['exit', 'quit', 'q']) {
    await run(page, cmd);
    await expect(page.locator('#shade'), cmd).toBeHidden();
    await expect(page.locator('#terminal-history')).toContainText('bye for now.');
  }
  if (!isMobile(testInfo)) {
    const input = await openTerm(page);
    await input.press('Control+d');
    await expect(page.locator('#shade')).toBeHidden();
  }
  // in a pipe it is only text
  expect(await outputOf(page, 'exit | wc -l')).toBe('1');
  await expect(page.locator('#shade')).toBeVisible();
});

test('terminal: weather shows live conditions, and degrades gracefully', async ({ page }) => {
  // Stand in for /api/weather so the test never depends on wttr.in
  const conditions = { code: 113, desc: 'Sunny', f: 55, c: 13, windDir: 'NW', windMph: 5, humidity: 70 };
  await page.route('**/api/weather', (route) => route.fulfill({ json: conditions }));
  await load(page);
  await run(page, 'weather');
  await expect(page.locator('#terminal-history')).toContainText('seattle, sunny, 55°F/13°C · NW 5mph · 70% humidity');

  await page.unroute('**/api/weather');
  await page.route('**/api/weather', (route) => route.abort());
  await run(page, 'weather');
  await expect(page.locator('#terminal-history')).toContainText('could not fetch weather. try again later.');
});

test('theme default: forgets the explicit choice and follows the device again', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await load(page);
  await run(page, 'theme dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  expect(await run(page, 'theme default')).toContain('theme: default (light, following your device)');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => localStorage.getItem('mubbie-theme-explicit'))).toBeNull();

  // Follows live OS changes again, and still does after a reload
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // Aliases
  expect(await run(page, 'theme system')).toContain('theme: default');
  expect(await run(page, 'theme auto')).toContain('theme: default');
});

test('nested missing page shows the styled 404', async ({ page }) => {
  const res = await page.goto('/some/nested/missing-page');
  expect(res.status()).toBe(404);
  await expect(page.locator('.error-code')).toHaveText('404');
  // Styled: the stylesheet loaded (unstyled default would be ~16px)
  const size = await page.locator('.error-code').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThan(40);
});

// ─── Terminal commands ───

const COMMANDS = [
  ['whoami', 'mubbie idoko'],
  ['pwd', '~/mubbie'],
  ['ls', 'projects/  writing/  lately/  races/  bucketlist/  connect/'],
  ['ls -la', 'drwxr-xr-x  mubbie  staff  ./'],
  ['ll', 'drwxr-xr-x  mubbie  staff  projects/'],
  ['ls /dev', 'secrets.txt  fuel  goals  mood  about.txt'],
  ['ls -x', 'ls: unknown option: -x'],
  ['ls lately', 'tools/  reading  playing  learning  watching  planning  listening'],
  ['ls currently', 'tools/  reading  playing  learning  watching  planning  listening'], // the old name still works
  ['ls tools', 'Heynote'],
  ['ls projects', 'gx  officecat'],
  ['ls nope', 'No such file or directory'],
  ['hangout', 'next hangout, '],
  ['ls cycling', 'STP'],
  ['grep vancouver', 'races/cycling/'],
  ['grep party', 'Ride from Seattle to Vancouver and Party ('],
  ['cat /dev/secrets.txt', 'uncharted 4'],
  ['cat secrets.txt', 'uncharted 4'],
  ['cat about', 'software engineer at microsoft security'],
  ['cat', 'usage: cat'],
  ['cat nope', 'No such file or directory'],
  ['cd /dev', 'you found the secret directory'],
  ['cd ~', '/dev $ cd ~'], // echoed at the prompt it was typed at
  ['cd nowhere', 'No such file or directory'],
  ['open', 'usage: open'],
  ['open s', 'ambiguous'],
  ['open zzz', 'not found'],
  ['theme blue', "unknown value 'blue'"],
  ['theme blue', 'use dark, light or default'],
  ['echo hello <b>x</b>', 'hello <b>x</b>'],
  ['ping', 'pong'],
  ['claude', 'helped build'],
  ['exit', 'bye for now.'],
  ['quit', 'bye for now.'],
  ['rm -rf /', 'permission denied'],
  ['sudo hire-me', 'access granted'],
  ['sudo hire-me', 'microsoft sentinel graph'],
  ['sudo hire-me', 'hi@mubbie.dev'],
  ['cat resume.md', 'dartmouth'],
  ['make', 'No targets specified'],
  ['make coffee', "No rule to make target 'coffee'"],
  ['sudo ls', 'nice try'],
  ['sudo apt install -rf', 'nice try'],
  ['neofetch', 'os: human 1.0'],
  ['cocktail', 'pick a shelf and a mood'],
  ['cocktail foo bar', 'unknown incantation'],
  ['man ls', 'NAME'],
  ['man ll', 'ls · '],
  ['man zzz', 'no manual entry'],
  ['man', 'what manual page'],
  ['curl', 'usage: curl'],
  ['curl google.com', 'unsupported target'],
  ['grep', 'usage: grep'],
  ['grep qqqzzz', 'no matches'],
  ['grep marathon', 'races/'],
  ['grep secrets', '/dev/'],
  ['grep heynote', 'Heynote: scratch pad'],
  ['project', 'usage: project <name>. try one of lena, gx, officecat, portctl, chaos-pong, read, sorcery'],
  ['project gx', 'Undo a Git mistake. Then undo the undo.'],
  ['project gx', 'github.com/mubbie/gx-cli · docs at gx.mubbie.dev'],
  ['project portctl', "Find out who's hogging port 3000."],
  ['project nope', "project: no project called 'nope'"],
  ['read nope', 'usage: read latest'],
  ['race nope', 'usage: race next'],
  ['places nope', 'usage: places spin'],
  ['lena', 'Schools run on Lena, even on weak internet.'],
  ['lena', 'see what I built'],
  ['meow', 'meow.'],
  ['which meow', 'meow not found'],
  ['blah', "command not found: blah. try 'help'"],
  // Object.prototype names must not resolve to anything
  ['constructor', 'command not found: constructor'],
  ['__proto__', 'command not found: __proto__'],
  ['cat constructor', 'No such file or directory'],
  ['cd toString', 'No such file or directory'],
  ['man constructor', 'no manual entry'],
];

test('terminal: every command produces the expected output', async ({ page }) => {
  await load(page);
  for (const [cmd, expected] of COMMANDS) {
    expect.soft(await run(page, cmd), cmd).toContain(expected);
  }
  // The PR tag lives inside the race name; terminal output should show the plain name
  expect(await run(page, 'grep shamrock')).not.toMatch(/MarathonPR|★/);
  expect(await run(page, 'grep uncharted')).not.toContain('uncharted 4'); // /dev contents stay hidden
});

test('terminal: read, race, favorite and places spin show one piece of the site', async ({ page }) => {
  const today = new Date();
  const day = (offset) => new Date(today.getFullYear() + offset, 1, 28).toISOString().slice(0, 10);
  await page.route('**/data/races-2027.json', (r) => r.fulfill({ json: [
    { date: day(-1), name: 'Already Ridden', location: 'Seattle', distance: '10 mi', url: 'https://example.com/old' },
    { date: day(2), name: 'Later Ride', location: 'Tacoma', distance: '50 mi', url: 'https://example.com/later' },
    { date: day(1), name: 'Chilly Hilly', location: 'Bainbridge Island', distance: '33 mi', url: 'https://cascade.org/chilly-hilly' },
  ] }));
  await page.route('**/api/posts?limit=1', (r) => r.fulfill({ json: [POSTS[0]] }));
  await load(page);
  const history = page.locator('#terminal-history');

  await run(page, 'read latest');
  await expect(history).toContainText('Agents are Loops');
  await expect(history).toContainText('Apr 2');
  await expect(history).toContainText('about 35 min read');
  await expect(history.locator('a')).toHaveAttribute('href', POSTS[0].canonical_url);
  await expect(history.locator('a')).toHaveAttribute('target', '_blank');

  // The next race is the soonest one still ahead, from any season's file
  await run(page, 'race next');
  await expect(history).toContainText('Chilly Hilly');
  await expect(history).toContainText('Feb 28 · Bainbridge Island · 33 mi');
  await expect(history.locator('a')).toHaveAttribute('href', 'https://cascade.org/chilly-hilly');

  await run(page, 'fav movies');
  await expect(history).toContainText('One of my favorite movies');
  await run(page, 'fav websites');
  await expect(history).toContainText('An interesting website');
  await run(page, 'clear');
  await run(page, 'fav movies');
  await expect(history.locator('a')).toHaveAttribute('href', '/favorites#movies');
  // a page on this site opens in the same tab
  await expect(history.locator('a')).not.toHaveAttribute('target', '_blank');
  await run(page, 'favorite socks');
  await expect(history.locator('.terminal-error')).toContainText("favorite: no shelf called 'socks'");

  await run(page, 'places spin');
  await expect(history).toContainText(/The needle stops on .+\. ([A-Z]{3}, )?[\d,]+ mi from Seattle\./);
  await expect(history.locator('a')).toHaveAttribute('href', /^\/places#[a-z-]+$/);

  // They fetch, so they can't feed a pipe
  await run(page, 'race next | wc -l');
  await expect(history).toContainText("can't be piped");
});

test('terminal: read latest never links a script URL', async ({ page }) => {
  await page.route('**/api/posts?limit=1', (r) => r.fulfill({ json: [{ title: 'evil', canonical_url: 'javascript:alert(1)', post_date: '2026-04-28' }] }));
  await load(page);
  await run(page, 'read latest');
  await expect(page.locator('#terminal-history')).toContainText('evil');
  await expect(page.locator('#terminal-history a')).toHaveCount(0);
});

test('terminal: man page exists for every command', async ({ page }) => {
  await load(page);
  const cmds = ['help', 'ls', 'cd', 'cat', 'open', 'whoami', 'theme', 'weather', 'sudo', 'matrix',
    'cocktail', 'echo', 'date', 'pwd', 'repo', 'steal', 'clear', 'claude', 'history',
    'neofetch', 'ping', 'man', 'uptime', 'curl', 'grep', 'popcorn', 'confetti', 'ssh', 'rm', 'exit', 'quit',
    'project', 'read', 'race', 'favorite', 'places', 'lena', 'officecat'];
  for (const c of cmds) {
    const out = await run(page, `man ${c}`);
    expect.soft(out, c).toContain('NAME');
    expect.soft(out, c).toContain('DESCRIPTION');
  }
});

test('terminal: uptime, date', async ({ page }) => {
  await load(page);
  expect(await run(page, 'uptime')).toMatch(/up (\d+h )?(\d+m )?\d+s, since/);
  expect(await run(page, 'date')).toMatch(/\d{4}/);
});

test('terminal: cd scrolls to sections', async ({ page }) => {
  await load(page);
  for (const [arg, id] of [['races', 'races'], ['bucket', 'bucketlist'], ['now', 'lately'], ['tools', 'tools'], ['cycling', 'races']]) {
    await run(page, `cd ${arg}`);
    await scrollSettled(page);
    expect(await page.locator(`#${id}`).evaluate((el) => Math.abs(el.getBoundingClientRect().top)), `cd ${arg}`)
      .toBeLessThan(200);
  }
  await expect(page.locator('#y2027')).toHaveAttribute('aria-pressed', 'true'); // cd cycling opened its tab
  await run(page, 'cd ~');
  expect(await scrollSettled(page)).toBeLessThan(50);
});

test('terminal: open, open latest, repo and the popup-blocked fallback', async ({ page }) => {
  await load(page);
  for (const [name, url] of [['gx', 'gx-cli'], ['linkedin', 'linkedin.com'], ['strava', 'strava.app.link']]) {
    await run(page, `open ${name}`);
    expect(await page.evaluate(() => window.__opened.pop())).toContain(url);
  }
  await run(page, 'open latest');
  await expect.poll(() => page.evaluate(() => window.__opened.at(-1) || '')).toMatch(/^https:\/\/(notebook\.mubbie\.dev\/p|lena\.africa\/now\/post)\//);

  await page.evaluate(() => { window.__blockPopups = true; });
  expect(await run(page, 'open gx')).toContain('popup blocked');
  const link = page.locator('#terminal-history a');
  await expect(link).toHaveAttribute('href', /gx-cli/);
  await expect(link).toHaveAttribute('rel', /noopener/);
});

test('terminal: timed animations finish, and clear cancels them', async ({ page }) => {
  await load(page);
  expect(await run(page, 'ssh', { wait: 2700 })).toContain('access granted');
  expect(await run(page, 'sudo rm -rf /', { wait: 4400 })).toContain('just kidding');
  await run(page, 'sudo rm -rf /', { wait: 400 });
  await run(page, 'clear', { wait: 4000 });
  await expectClearedToIntro(page);
});

test('terminal: cocktail opens sorcery with the right mood', async ({ page }) => {
  await load(page);
  await run(page, 'cocktail archmage brooding');
  expect(await page.evaluate(() => window.__opened.at(-1))).toBe('https://sorcery.lol?tier=archmage&mood=brooding');
});

test('terminal: curl xkcd shows a linked comic', async ({ page }) => {
  await load(page);
  await run(page, 'curl xkcd');
  await expect(page.locator('#terminal-history img.terminal-image')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#terminal-history a')).toHaveAttribute('href', /^https:\/\/xkcd\.com\/\d+\/$/);
});

test('terminal: confetti covers the page without getting in the way, then clears up', async ({ page }) => {
  await load(page);
  expect(await run(page, 'true && confetti', { wait: 400 })).toContain('congrats');
  const sky = page.locator('canvas.confetti');
  await expect(sky).toHaveCount(1);
  const painted = () => sky.evaluate((c) => {
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    let left = 0;
    let right = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]) { if ((i >> 2) % c.width < c.width / 2) left++; else right++; }
    return Math.min(left, right);
  }).catch(() => 0);
  await expect.poll(painted).toBeGreaterThan(200); // both cannons
  // The terminal still answers under it, and a second go adds to the same sky
  expect(await run(page, 'echo still here')).toContain('still here');
  await run(page, 'confetti');
  await expect(sky).toHaveCount(1);
  await expect(sky).toHaveCount(0, { timeout: 15000 });

  // On a slow computer it's jerkier, not slower
  await page.evaluate(() => { window.requestAnimationFrame = (fn) => setTimeout(() => fn(performance.now()), 300); });
  await run(page, 'confetti');
  await expect(sky).toHaveCount(1);
  await expect(sky).toHaveCount(0, { timeout: 9000 });

  expect(await run(page, 'confetti | wc -l')).toMatch(/\d/);
  await expect(sky).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await run(page, 'confetti')).toContain('reduced motion');
  await expect(sky).toHaveCount(0);
});

test('terminal: it fills the screen and goes back, and stays the way you left it', async ({ page }) => {
  await load(page);
  await page.locator('[data-open-terminal]').click();
  const box = page.locator('#console');
  const grow = page.locator('[data-grow-terminal]');
  const covers = () => box.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return Math.round(r.width) >= document.documentElement.clientWidth && Math.round(r.height) >= Math.floor(visualViewport.height) - 1;
  });
  expect(await covers()).toBe(false);
  await grow.click();
  await expect(grow).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(covers).toBe(true);
  await expect(page.locator('#terminal-input')).toBeInViewport();
  await page.locator('[data-close-terminal]').click();
  await page.locator('[data-open-terminal]').click();
  await expect.poll(covers).toBe(true);
  await grow.click();
  await expect(grow).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(covers).toBe(false);
  await page.locator('.termTop').dblclick({ position: { x: 40, y: 20 } });
  await expect.poll(covers).toBe(true);
});

test('terminal: matrix starts, Esc stops it, reduced motion skips it', async ({ page }) => {
  await load(page);
  await run(page, 'matrix', { wait: 700 });
  await expect(page.locator('#matrix-canvas')).toHaveClass(/on/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#matrix-canvas')).not.toHaveClass(/on/);

  // Called off before it starts, it lets go of Esc
  await run(page, 'matrix');
  await page.keyboard.press('Control+c');
  await page.waitForTimeout(500);
  await expect(page.locator('#matrix-canvas')).not.toHaveClass(/on/);
  await page.evaluate(() => document.addEventListener('keydown', (e) => { window.heard = e.key; }, { capture: true, once: true }));
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.heard)).toBe('Escape');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await run(page, 'matrix', { wait: 700 })).toContain('reduced motion');
  await expect(page.locator('#matrix-canvas')).not.toHaveClass(/on/);
});

test('terminal: history is oldest → newest', async ({ page }) => {
  await load(page);
  for (const c of ['pwd', 'whoami', 'ping']) await run(page, c);
  const lines = (await run(page, 'history')).split('\n').filter((l) => /^\s*\d+\s/.test(l));
  expect(lines.slice(-4).map((l) => l.trim().split(/\s+/)[1])).toEqual(['pwd', 'whoami', 'ping', 'history']);
});

// ─── Keyboard (desktop only) ───

test.describe('keyboard', () => {
  test.skip(({ isMobile }) => isMobile, 'no physical keyboard on phones');

  test('Tab completes commands and arguments', async ({ page }) => {
    await load(page);
    const input = await openTerm(page);
    for (const [typed, expected] of [['neo', 'neofetch '], ['cd ra', 'cd races/'], ['open gi', 'open github'],
      ['cat /dev/s', 'cat /dev/secrets.txt'], ['theme l', 'theme light'], ['curl xkcd r', 'curl xkcd random']]) {
      await input.fill(typed);
      await input.press('Tab');
      await expect(input).toHaveValue(expected);
    }
  });

  test('Tab completes at the caret, stays while something is typed, and leaves an empty line', async ({ page }) => {
    await load(page);
    const input = await openTerm(page);
    await input.fill('ca about.txt');
    await input.evaluate((el) => el.setSelectionRange(2, 2));
    await input.press('Tab');
    await expect(input).toHaveValue('cat about.txt');
    expect(await input.evaluate((el) => el.selectionStart)).toBe(4);
    await input.fill('open gi && pwd');
    await input.evaluate((el) => el.setSelectionRange(7, 7));
    await input.press('Tab');
    await expect(input).toHaveValue('open github && pwd');
    // a finished word: Tab stays, as in a shell. On an empty line it leaves, and stays in the drawer
    await input.fill('theme dark');
    await input.press('Tab');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('theme dark');
    await input.fill('');
    await input.press('Tab');
    await expect(input).not.toBeFocused();
    expect(await page.evaluate(() => document.querySelector('#console').contains(document.activeElement))).toBe(true);
  });

  test('↑/↓ walk command history and restore the draft', async ({ page }) => {
    await load(page);
    await run(page, 'pwd');
    await run(page, 'whoami');
    const input = await openTerm(page);
    await input.fill('draft');
    await input.press('ArrowUp');
    await expect(input).toHaveValue('whoami');
    await input.press('ArrowUp');
    await expect(input).toHaveValue('pwd');
    await input.press('ArrowDown');
    await input.press('ArrowDown');
    await expect(input).toHaveValue('draft');
  });

  test('Ctrl+L clears the terminal', async ({ page }) => {
    await load(page);
    await run(page, 'ping');
    await page.locator('#terminal-input').press('Control+l');
    await expectClearedToIntro(page);
  });

  test('"/" opens the terminal; modifier combos are left to the browser', async ({ page }) => {
    await load(page);
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Control+/');
    await expect(page.locator('#shade')).toBeHidden();
    await page.keyboard.press('/');
    await expect(page.locator('#shade')).toBeVisible();
    await expect(page.locator('#terminal-input')).toBeFocused();
  });

});

// ─── Phones ───

test.describe('phones', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone-only');

  test('hero: the name sits beside the photo, then the intro and the terminal, with room between', async ({ page }) => {
    await load(page);
    const box = (sel) => page.locator(sel).evaluate((el) => el.getBoundingClientRect().toJSON());
    const [hello, name, me, punch, enter] = await Promise.all(['.greetings', '.bio h1', '.hero .me', '.punch', '.starter .enter'].map(box));
    // Greeting above the name, both left of the photo
    expect(hello.top).toBeLessThan(name.top);
    expect(name.right).toBeLessThanOrEqual(me.left);
    expect(me.top).toBeLessThan(name.bottom);
    // The intro starts under the photo, and the terminal under the intro, each with air
    expect(punch.top - me.bottom).toBeGreaterThanOrEqual(16);
    expect(enter.top - punch.bottom).toBeGreaterThanOrEqual(24);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test('"open terminal" opens the drawer ready to type', async ({ page }) => {
    await load(page);
    await page.locator('.starter .enter').tap();
    await expect(page.locator('#shade')).toBeVisible();
    await expect(page.locator('#terminal-input')).toBeFocused();
    // once it has slid up, it sits fully on screen
    const viewport = page.viewportSize();
    await expect.poll(async () => {
      const box = await page.locator('#console').boundingBox();
      return box.y >= 0 && box.y + box.height <= viewport.height + 1;
    }).toBe(true);
    // The quick chips scroll sideways inside the drawer, not the page
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.locator('[data-close-terminal]').tap();
    await expect(page.locator('#shade')).toBeHidden();
  });

  test('dock: a tap opens the app, and every app sits on one line on screen', async ({ page }) => {
    await load(page);
    const tools = await (await page.request.get('/data/uses.json')).json();
    const items = page.locator('.dock-item');
    await items.first().scrollIntoViewIfNeeded();
    const width = page.viewportSize().width;
    const boxes = await items.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    for (const box of boxes) {
      expect(box.width).toBeGreaterThanOrEqual(40);
      expect(Math.abs(box.y - boxes[0].y)).toBeLessThan(2);
      expect(box.right).toBeLessThanOrEqual(width);
    }
    const [popup] = await Promise.all([page.waitForEvent('popup'), items.nth(1).tap()]);
    expect(popup.url()).toContain(new URL(tools[1].url).hostname);
  });
});

// ─── What the adversarial review turned up ───

test('races: the first and last stops can be tapped at every width', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
  await load(page);
  for (const width of [320, 390, 565, 810]) {
    await page.setViewportSize({ width, height: 900 });
    for (const y of [2027, 2026]) {
      await page.locator(`#y${y}`).click();
      const pins = page.locator(`#trail-${y} .pin`);
      const n = await pins.count();
      for (const [from, to] of [[n - 1, 0], [0, n - 1]]) {
        await page.locator(`#trail-${y} .scrubber`).evaluate((s, v) => { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); }, from);
        // at the bottom edge, where the back-to-top circle would sit on the last stop if it didn't step aside
        await page.locator(`#trail-${y}`).scrollIntoViewIfNeeded();
        const dot = await pins.nth(to).locator('span').boundingBox();
        await page.mouse.click(dot.x + dot.width / 2, dot.y + dot.height / 2);
        await expect(pins.nth(to), `${width}px ${y} stop ${to}`).toHaveAttribute('aria-pressed', 'true');
      }
    }
  }
});

test('races: a malformed row is skipped, and the poster agrees with the page', async ({ page }) => {
  const real = await (await page.request.get('/data/races-2027.json')).json();
  const rows = [...real, { date: '2027-09-09', location: 'no name' }, { name: 'Array date', date: ['2027-07-01'] }, { name: 'Month only', date: '2027-08' }];
  rows[0] = { ...rows[0], location: { city: 'nope' } };
  await page.route('**/data/races-2027.json*', (r) => r.fulfill({ json: rows }));
  const errors = await load(page);
  await page.locator('#y2027').click();
  await expect(page.locator('#race-rail .entry')).toHaveCount(real.length);
  await expect(page.locator('#races')).not.toContainText('[object Object]');
  await page.locator('#races .share').click();
  await expect(page.locator('#poster .msg')).toHaveText(/px · PNG/, { timeout: 15_000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('#races .share')).toBeFocused();
  expect(errors).toEqual([]);
});

test('share my year: Copy works even when the calendar check is slow', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName === 'firefox' || testInfo.project.name === 'android', 'no clipboard permission to grant');
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await load(page);
  await page.route('**/data/races-2027.json?*', async (r) => {
    await new Promise((done) => setTimeout(done, 1500));
    await r.fulfill({ response: await r.fetch() });
  });
  await page.locator('#races .share').click();
  const dialog = page.locator('#poster');
  await expect(dialog.locator('.msg')).toHaveText(/px · PNG/, { timeout: 15_000 });
  await dialog.locator('#copy').click();
  await expect(dialog.locator('.msg')).toHaveText('Copied. Paste it into your post.', { timeout: 15_000 });
});

test('terminal: typing before its code arrives shows, and Enter runs once it loads', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  await page.route(TERMINAL_CODE, async (r) => {
    await new Promise((done) => setTimeout(done, 2500));
    await r.fulfill({ response: await r.fetch() });
  });
  await page.goto('/');
  await expect(page.locator('.race-item')).toHaveCount(16);
  await page.keyboard.press('/');
  await expect(page.locator('#shade')).toBeVisible();
  await page.keyboard.type('whoami');
  await expect(page.locator('#terminal-typed')).toHaveText('whoami');
  await page.keyboard.press('Enter');
  await expect(page.locator('#terminal-history')).toContainText('mubbie idoko', { timeout: 10_000 });
});

// The terminal's code: /js/terminal/index.js unbundled, /assets/terminal-<hash>.js once built
const TERMINAL_CODE = /\/(js\/terminal\/index|assets\/terminal-\w+)\.js$/;

test('terminal: if its code cannot load, the drawer says so', async ({ page }) => {
  await page.route(TERMINAL_CODE, (r) => r.abort());
  await page.goto('/');
  await expect(page.locator('.race-item')).toHaveCount(16);
  await page.locator('.starter .enter').click();
  await page.locator('.termTop [data-run="help"]').click();
  await expect(page.locator('#terminal-history')).toContainText('The terminal didn’t load. Refresh the page to try again.');
});

test('terminal: its code loads only when you head for it, and uptime counts from page load', async ({ page }, testInfo) => {
  const asked = [];
  page.on('request', (r) => { if (TERMINAL_CODE.test(r.url())) asked.push(r.url()); });
  await load(page);
  await page.waitForTimeout(3500);
  expect(asked).toHaveLength(0);
  if (isMobile(testInfo)) await page.locator('.starter .enter').focus();
  else await page.locator('.starter .enter').hover();
  await expect.poll(() => asked.length).toBe(1);
  await expect(page.locator('#terminal[data-ready]')).toHaveCount(1);
  const [, h, m, s] = (await run(page, 'uptime')).match(/up (?:(\d+)h )?(?:(\d+)m )?(\d+)s/);
  expect(Number(h || 0) * 3600 + Number(m || 0) * 60 + Number(s)).toBeGreaterThanOrEqual(3);
});

test('terminal: closing it while its code loads drops the button you pressed', async ({ page }) => {
  let release;
  const gate = new Promise((done) => { release = done; });
  await page.route(TERMINAL_CODE, async (r) => { await gate; await r.fulfill({ response: await r.fetch() }); });
  await page.goto('/');
  await expect(page.locator('.race-item')).toHaveCount(16);
  await page.locator('.starter .enter').click();
  await page.locator('.termTop [data-run="help"]').click();
  await page.locator('[data-close-terminal]').click();
  await expect(page.locator('#shade')).toBeHidden();
  release();
  await expect(page.locator('#terminal[data-ready]')).toHaveCount(1);
  await page.waitForTimeout(300);
  await expect(page.locator('#terminal-history')).not.toContainText('guestbook [sign]');
});

test('terminal: a new button stops the last one still animating', async ({ page }) => {
  await load(page);
  await run(page, 'ssh');
  await expect(page.locator('#terminal-history')).toContainText('connecting');
  await page.locator('.termTop [data-run="help"]').click();
  await page.waitForTimeout(4000);
  const text = await page.locator('#terminal-history').innerText();
  expect(text).toContain('guestbook [sign]');
  expect(text).not.toContain('authenticating');
});

test('long unbroken words wrap instead of widening the page', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
  const word = 'https://www.strava.com/activities/1234567890';
  await page.route('**/data/currently.json', (r) => r.fulfill({ json: [{ label: word, value: word, url: 'https://example.com' }] }));
  await page.route('**/data/bucketlist.json', (r) => r.fulfill({ json: [{ item: word, note: word, featured: 1 }] }));
  const races = await (await page.request.get('/data/races-2027.json')).json();
  await page.route('**/data/races-2027.json*', (r) => r.fulfill({ json: races.map((x) => ({ ...x, name: word, location: word })) }));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('**/api/posts?limit=6', (r) => r.fulfill({ json: [{ ...POSTS[0], title: word }] }));
  await page.goto('/');
  await expect(page.locator('.race-item')).toHaveCount(16);
  await page.locator('#y2027').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

// ─── Favorite things (/favorites) ───

test.describe('favorites', () => {
  // A stand-in for Spotify's player: its buttons send the messages the real one does
  test.beforeEach(async ({ page }) => {
    await page.route('https://open.spotify.com/**', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><button>play</button><button>pause</button><button>other</button>
<script>const tell = (type, isPaused) => parent.postMessage({ type, payload: { isPaused } }, '*');
const [play, pause, other] = document.querySelectorAll('button');
play.onclick = () => tell('playback_update', false);
pause.onclick = () => tell('playback_update', true);
other.onclick = () => tell('ready', false);</script>` }));
  });

  test('every shelf renders from the data, and every cover links out', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.__violations = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await page.goto('/favorites');
    const data = await (await page.request.get('/data/favorites.json')).json();
    const shelves = [...data.favorites, ...data.list];
    await expect(page.locator('.shelf')).toHaveCount(shelves.length);
    // A long shelf gets the rest of its covers when it's opened
    for (const all of await page.locator('.all:visible').all()) await all.click();
    await expect(page.locator('.cover')).toHaveCount(shelves.reduce((n, s) => n + s.items.length, 0));
    await expect(page.locator('.jump a')).toHaveCount(data.favorites.length + 2); // and On repeat, and the list
    await expect(page.locator('#list h2')).toHaveText('On my list');
    // Each cover is a link to the thing, opening in a new tab, with art, a title card, or a list card
    const bad = await page.evaluate(() => [...document.querySelectorAll('.cover')].filter((c) =>
      !c.matches('a[href^="https://"][target="_blank"][rel~="noopener"]') || !c.querySelector('.art img, .art.none, .art.list')).length);
    expect(bad).toBe(0);
    // The big lists lead To read and To watch, as cards that link to the whole list
    await expect(page.locator('#next-books .cover').first()).toHaveAttribute('href', /nytimes\.com\/interactive\/2024\/books\/best-books-21st-century/);
    await expect(page.locator('#next-books .art.list').first()).toContainText('best books of the century');
    await expect(page.locator('#next-movies .art.list')).toHaveCount(3);
    await expect(page.locator('#next-movies .cover').nth(1)).toHaveAttribute('href', /best-tv-shows-21st-century/);
    await expect(page.locator('#next-movies .cover').nth(2)).toHaveAttribute('href', /rottentomatoes\.com\/guide\/best-movies-of-all-time/);
    const cards = await page.locator('.art.list').evaluateAll((els) => els.map((e) => e.scrollWidth - e.clientWidth));
    expect(cards.every((d) => d <= 0), 'nothing spills out of a list card').toBe(true);
    const titles = await page.locator('.art.none').evaluateAll((els) => els.map((e) => e.scrollHeight - e.clientHeight));
    expect(titles.every((d) => d <= 1), 'a title card holds its whole title').toBe(true);
    // Handwritten notes come through
    await expect(page.locator('#tv .note').first()).toHaveText('the best show I’ve ever seen');
    expect(await page.evaluate(() => document.body.innerText)).not.toContain('—');
    // Nothing the security policy has to block: the theme script's hash is in public/_headers
    await page.locator('.favfoot').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.__violations)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('long shelves fold to a row and open in place; phones swipe a row that ends in "All"', async ({ page }, testInfo) => {
    await page.goto('/favorites');
    const data = await (await page.request.get('/data/favorites.json')).json();
    const total = data.list.find((s) => s.key === 'books').items.length;
    const books = page.locator('#next-books');
    await expect(books.locator('h3')).toHaveText('To read');
    const all = books.locator('.all');
    await expect(all).toHaveText(`All ${total}`);
    // Phones show 12 in a row you swipe, then a card that opens the rest; wider screens, one full row
    const shown = isMobile(testInfo) ? 12 : Number(await books.locator('.row').evaluate((r) => getComputedStyle(r).getPropertyValue('--cols')));
    await expect(books.locator('.cover:visible')).toHaveCount(shown);
    if (isMobile(testInfo)) {
      expect(await books.locator('.row').evaluate((r) => r.scrollWidth > r.clientWidth)).toBe(true);
      await expect(books.locator('.rest')).toHaveText(`All ${total}`);
    }
    await all.click();
    await expect(books.locator('.cover:visible')).toHaveCount(total);
    await expect(all).toHaveAttribute('aria-expanded', 'true');
    await expect(all).toHaveText('Fewer');
    await books.locator('.fewer').click();
    await expect(books.locator('.cover:visible')).toHaveCount(shown);
    await expect(all).toHaveAttribute('aria-expanded', 'false');
    // Five apps never fold
    await expect(page.locator('#apps .all')).toBeHidden();
    await expect(page.locator('#apps .cover:visible')).toHaveCount(data.favorites.find((s) => s.key === 'apps').items.length);
  });

  test('opening a shelf from the keyboard carries on from the first new cover', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'keyboard');
    await page.goto('/favorites');
    const books = page.locator('#books');
    const cols = Number(await books.locator('.row').evaluate((r) => getComputedStyle(r).getPropertyValue('--cols')));
    await books.locator('.all').focus();
    await page.keyboard.press('Enter');
    await expect(books.locator('.cover').nth(cols)).toBeFocused();
  });

  test('the links stay at the top as you scroll, mark the shelf you are on, and slide to keep it in sight', async ({ page }) => {
    await page.goto('/favorites');
    const jump = page.locator('.jump');
    await expect(page.locator('#albums .cover').first()).toBeAttached();
    await page.evaluate(() => scrollTo({ top: document.getElementById('albums').getBoundingClientRect().top + scrollY - 80, behavior: 'instant' }));
    await expect.poll(() => jump.evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
    await expect(jump.locator('a[aria-current]')).toHaveAttribute('href', '#albums');
    await jump.locator('a', { hasText: 'Things' }).click();
    await expect.poll(() => page.locator('#things').evaluate((el) => Math.abs(el.getBoundingClientRect().top - 60) < 30)).toBe(true);
    await expect(jump.locator('a[aria-current]')).toHaveAttribute('href', '#things');
    // On a narrow screen the row slides so the shelf you are on is never cut off at the edge
    await page.locator('.jump a').last().click();
    await expect.poll(() => jump.locator('a[aria-current]').evaluate((a) => {
      const r = a.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth;
    })).toBe(true);
    // One row, never two
    expect(await jump.evaluate((el) => el.offsetHeight)).toBeLessThan(50);
  });

  test('phones: two covers and part of the next show at every width, and notes sit under the art', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
    await page.goto('/favorites');
    for (const width of [320, 360, 375, 390, 414, 430]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      for (const id of ['books', 'albums']) {
        const peek = await page.locator(`#${id} .row`).evaluate((row) => {
          const third = row.querySelectorAll('.cover')[2].getBoundingClientRect();
          return (innerWidth - third.left) / third.width;
        });
        expect(peek, `${id} at ${width}px`).toBeGreaterThan(0.3);
        expect(peek, `${id} at ${width}px`).toBeLessThan(0.6);
      }
      // A note sits under its title, never on top of the cover art
      const over = await page.locator('#games').evaluate((s) => [...s.querySelectorAll('.cover')].filter((c) => {
        const note = c.querySelector('.note');
        return note && note.getBoundingClientRect().top < c.querySelector('.art').getBoundingClientRect().bottom;
      }).length);
      expect(over, `games at ${width}px`).toBe(0);
    }
  });

  test('on repeat: Spotify’s player, and we dance only while a song plays', async ({ page }) => {
    await page.addInitScript(() => {
      window.__violations = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await page.goto('/favorites#songs');
    const songs = page.locator('#songs');
    await expect(songs.locator('h2')).toHaveText('On repeat');
    await expect(songs.getByRole('link', { name: 'Songs I can’t get enough of right now' })).toHaveAttribute('href', /^https:\/\/open\.spotify\.com\/playlist\/\w+$/);
    await songs.getByRole('button', { name: /^Play On Repeat/ }).click();
    await expect(songs.locator('iframe')).toHaveAttribute('title', 'On repeat, on Spotify');
    expect(await page.evaluate(() => document.querySelector('#songs').nextElementSibling.id)).toBe('albums');
    const player = songs.frameLocator('iframe');
    await player.getByText('other').click();
    await expect(songs).not.toHaveClass(/playing/);
    await player.getByText('play').click();
    await expect(songs).toHaveClass(/playing/);
    await player.getByText('pause').click();
    await expect(songs).not.toHaveClass(/playing/);
    // The player going quiet stops us too
    await player.getByText('play').click();
    await expect(songs).toHaveClass(/playing/);
    await expect(songs).not.toHaveClass(/playing/, { timeout: 6000 });
    // Only the player can start the dancing
    await page.evaluate(() => postMessage({ type: 'playback_update', payload: { isPaused: false } }, '*'));
    await page.waitForTimeout(100);
    await expect(songs).not.toHaveClass(/playing/);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await player.getByText('play').click();
    await expect(songs).toHaveClass(/playing/);
    expect(await page.evaluate(() => window.__violations)).toEqual([]);
  });

  test('Spotify’s player loads only when it’s tapped, in place of a drawing of it, and starts playing', async ({ page }, testInfo) => {
    const asked = [];
    page.on('request', (r) => { if (r.url().startsWith('https://open.spotify.com/')) asked.push(r.url()); });
    // This stand-in says it is ready, then tells the page which commands it heard
    await page.route('https://open.spotify.com/**', (r) => r.fulfill({ contentType: 'text/html', body: `<script>
      parent.postMessage({ type: 'ready' }, '*');
      addEventListener('message', (e) => parent.postMessage({ type: 'heard', command: e.data && e.data.command }, '*'));
    </script>` }));
    await page.addInitScript(() => {
      window.__heard = [];
      addEventListener('message', (e) => { if (e.data?.type === 'heard') window.__heard.push(e.data.command); });
    });
    await page.goto('/favorites');
    const songs = page.locator('#songs');
    await songs.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.evaluate(() => scrollBy(0, 2000));
    await page.waitForTimeout(800);
    // Scrolled past and lingered, and nothing from Spotify yet
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(asked).toEqual([]);
    const facade = songs.getByRole('button', { name: /^Play On Repeat/ });
    await expect(facade).toBeVisible();
    // It takes the player's place, as wide and as tall
    const box = await facade.boundingBox();
    expect(box.height).toBe(152);
    await facade.click();
    const player = songs.locator('iframe');
    await expect(player).toHaveAttribute('src', /^https:\/\/open\.spotify\.com\/embed\/playlist\/\w+$/);
    await expect(player).toHaveAttribute('title', 'On repeat, on Spotify');
    await expect(facade).toHaveCount(0);
    expect((await player.boundingBox()).height).toBe(152);
    expect(Math.abs((await player.boundingBox()).width - box.width)).toBeLessThan(1);
    // The one tap is enough, since the page asks the player to play as soon as it is ready
    await expect.poll(() => page.evaluate(() => window.__heard)).toContain('play');
    expect(asked).toHaveLength(1);
    // From the keyboard, focus lands on the player
    if (!isMobile(testInfo)) {
      await page.reload();
      await songs.getByRole('button', { name: /^Play On Repeat/ }).focus();
      await page.keyboard.press('Enter');
      await expect(songs.locator('iframe')).toBeFocused();
    }
  });

  test('covers load, and a missing cover shows the title instead', async ({ page }) => {
    await page.goto('/favorites');
    const first = page.locator('#books .art img').first();
    await expect.poll(() => first.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator('#articles .art.none').first()).toHaveText('Mechanical Habits');
    // With a picture or without, every card has its title underneath, big enough to read
    const untitled = await page.locator('.cover:visible .t').evaluateAll((els) => els.filter((e) => e.offsetHeight < 12).map((e) => e.textContent));
    expect(untitled).toEqual([]);
  });

  test('a deep link lands on its shelf; shelves come built with their first covers, the rest when opened', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => { if (r.url().includes('/data/favorites.json')) asked.push(r.url()); });
    const html = await (await page.request.get('/favorites')).text();
    expect(html).toContain('<div id="shelves" data-built>');
    expect(html).toContain('data-shown="14"');
    await page.goto('/favorites#games');
    await expect.poll(() => page.locator('#games').evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 80)).toBe(true);
    await expect(page.locator('#shelves')).toHaveClass(/laid/);
    // Nothing more is fetched until a shelf is opened, and then only that shelf is filled
    expect(asked).toHaveLength(0);
    expect(await page.locator('#games').evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 80)).toBe(true);
    const waiting = await page.locator('#shelves [data-shown]').count();
    expect(waiting).toBeGreaterThan(3);
    await page.locator('#albums .all').click();
    await expect(page.locator('#shelves [data-shown]')).toHaveCount(waiting - 1);
    expect(asked).toHaveLength(1);
    const [n, covers] = await page.locator('#albums').evaluate((el) => [Number(el.dataset.n), el.querySelectorAll('.cover').length]);
    expect(covers).toBe(n);
    expect(await page.locator('#albums .rest').evaluate((b) => b === b.parentElement.lastElementChild)).toBe(true);
  });

  test('a shelf opened before the rest of its covers arrive shows them all once they do', async ({ page }) => {
    let release;
    const gate = new Promise((done) => { release = done; });
    await page.route('**/data/favorites.json', async (route) => { await gate; await route.continue(); });
    await page.goto('/favorites');
    const books = page.locator('#books');
    await books.locator('.all').click();
    await expect(books).toHaveClass(/open/);
    const n = Number(await books.getAttribute('data-n'));
    expect(await books.locator('.cover').count()).toBe(14);
    release();
    await expect(books.locator('.cover')).toHaveCount(n);
    await expect(books).toHaveClass(/open/);
    await expect(books.locator('.cover.past').first()).toBeVisible();
  });

  test('theme button works here too, and the clock stays on home', async ({ page }) => {
    await page.goto('/favorites');
    await expect(page.locator('header .clock')).toHaveCount(0);
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.locator('header .mode').click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', before);
    await page.reload();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', before);
  });

  test('no horizontal scrolling at any width', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
    await page.goto('/favorites');
    await expect(page.locator('.cover').first()).toBeVisible();
    for (const width of [320, 390, 710, 711, 820, 899, 900, 959, 960, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0);
      // The links that stay at the top keep to one line
      expect(await page.locator('.jump').evaluate((el) => el.offsetHeight), `${width}px`).toBeLessThan(50);
    }
  });

  test('the dock links here with a fan of covers', async ({ page }) => {
    await load(page);
    const link = page.locator('#tools .shelfLink');
    await expect(link).toHaveAttribute('href', '/favorites');
    await expect(link).toHaveText('More of my favorite things');
    await link.scrollIntoViewIfNeeded();
    await expect.poll(() => link.locator('img').evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
    await link.click();
    await expect(page).toHaveURL(/\/favorites$/);
    await expect(page.locator('h1')).toHaveText('Favorite things');
  });
});

// ─── What I build at Lena (/lena) ───

test.describe('lena', () => {
  test('the part about no signal links to what I wrote about it', async ({ page }) => {
    await page.goto('/lena');
    const link = page.locator('.feature').first().getByRole('link', { name: 'how it works' });
    await expect(link).toHaveAttribute('href', 'https://lena.africa/now/post/hand-it-in-anyway');
    await expect(link).toHaveAttribute('target', '_blank');
    // The receipt prints the post's own name, not the words of this link
    await link.evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); });
    expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage }))).toContain('Hand it in anyway');
  });

  const open = async (page) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.__violations = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await page.goto('/lena');
    await page.evaluate(() => document.fonts.ready);
    return errors;
  };

  test('both ways in from the homepage, and the way back', async ({ page }) => {
    await load(page);
    await expect(page.locator('.punch a', { hasText: 'Lena' })).toHaveAttribute('href', '/lena');
    const fan = page.locator('#projects .lenaLink');
    await expect(fan).toHaveText(/What I build at Lena$/);
    await fan.click();
    await expect(page).toHaveURL(/\/lena$/);
    await expect(page.locator('h1')).toHaveText('After hours, I help build Lena');
    await page.locator('.brand').click();
    await expect(page.locator('h1')).toHaveText('I’m Mubbie');
  });

  // The sync scene: where the essay is, what the phone shows, and what the status says
  const scene = (page) => page.evaluate(async () => {
    const route = document.querySelector('.route');
    // Read the phone once its fades have finished
    await Promise.all(route.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
    const opacity = (s) => Number(getComputedStyle(document.querySelector(s)).opacity);
    const restart = document.querySelector('.restart');
    return {
      phase: route.dataset.phase,
      status: document.querySelector('.status').textContent,
      sheet: opacity('.sheet') > 0.5,
      tick: opacity('.sent') > 0.5,
      flag: route.classList.contains('held'),
      restart: !restart.hidden,
    };
  });
  const settle = async (page, phase) => expect.poll(async () => (await scene(page)).phase, { timeout: 5000 }).toBe(phase);

  test('the essay gets in with no data, a dead server, or both', async ({ page }) => {
    const errors = await open(page);
    const data = page.getByRole('switch', { name: 'Mobile data' });
    const server = page.getByRole('switch', { name: 'Server' });
    await expect(page.locator('.status')).toHaveText('Saved on the phone');
    expect(await scene(page)).toMatchObject({ phase: 'home', sheet: true, tick: false, restart: false });
    // Server down: the edge inbox takes it and raises its flag
    await server.click();
    await data.click();
    await settle(page, 'held');
    expect(await scene(page)).toMatchObject({ status: 'In the inbox at 23:58', sheet: false, tick: true, flag: true });
    // The inbox keeps it with the data off, and hands it on when the server is back
    await data.click();
    await page.waitForTimeout(400);
    expect(await scene(page)).toMatchObject({ phase: 'held', sheet: false, tick: true });
    await server.click();
    await settle(page, 'done');
    expect(await scene(page)).toMatchObject({ status: 'Handed in at 23:58', sheet: false, tick: true, flag: false, restart: true });
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__violations)).toEqual([]);
  });

  test('once it is handed in nothing undoes it, and Start over sends a fresh one the other way', async ({ page }) => {
    await open(page);
    const data = page.getByRole('switch', { name: 'Mobile data' });
    const server = page.getByRole('switch', { name: 'Server' });
    await data.click();
    await settle(page, 'done');
    // The recording that found the bug: server off, data off and on again
    await server.click();
    await data.click();
    await data.click();
    await data.click();
    await page.waitForTimeout(400);
    expect(await scene(page)).toMatchObject({ phase: 'done', sheet: false, tick: true, flag: false, restart: true });
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(data).toBeFocused();
    await expect(data).toHaveAttribute('aria-checked', 'false');
    await expect(server).toHaveAttribute('aria-checked', 'false'); // the server stays as you left it
    expect(await scene(page)).toMatchObject({ phase: 'home', sheet: true, tick: false, restart: false });
    // So this time the inbox catches it, and you can see it sitting on the mailbox
    await data.click();
    await settle(page, 'held');
    const [paper, mailbox] = await Promise.all([page.locator('.parcel .carry'), page.locator('.inbox svg')].map((l) => l.boundingBox()));
    expect(paper.y).toBeLessThan(mailbox.y + mailbox.height * 0.27); // its top shows above the roof
    expect(paper.x).toBeGreaterThan(mailbox.x);
    expect(paper.x + paper.width).toBeLessThan(mailbox.x + mailbox.width);
  });

  test('cutting the data before the inbox brings it home; after the inbox it carries on', async ({ page }) => {
    await open(page);
    const data = page.getByRole('switch', { name: 'Mobile data' });
    // Each leg takes under a second, so the page flips the switch back itself. A slow machine could miss it.
    const midway = await data.evaluate(async (el) => {
      const frame = () => new Promise(requestAnimationFrame);
      const route = document.querySelector('.route');
      el.click();
      while (route.dataset.phase === 'home') await frame();
      await frame();
      await frame();
      const seen = { phase: route.dataset.phase, tick: Number(getComputedStyle(document.querySelector('.sent')).opacity) > 0.5 };
      el.click();
      return seen;
    });
    expect(midway).toEqual({ phase: 'sending', tick: false }); // no tick before the inbox has it
    await settle(page, 'home');
    expect(await scene(page)).toMatchObject({ sheet: true, tick: false });
    // Past the inbox, the data no longer matters
    await data.click();
    await expect.poll(async () => (await scene(page)).tick, { timeout: 4000 }).toBe(true);
    await data.click();
    await settle(page, 'done');
    // Pulling the plug while it heads for the server sends it back to the inbox, never the phone
    await page.getByRole('button', { name: 'Start over' }).click();
    await data.evaluate((el) => new Promise((done) => {
      const route = document.querySelector('.route');
      const watch = new MutationObserver(() => {
        if (route.dataset.phase !== 'onward') return;
        watch.disconnect();
        document.querySelector('.switch.power').click();
        done();
      });
      watch.observe(route, { attributeFilter: ['data-phase'] });
      el.click();
    }));
    await settle(page, 'held');
    expect(await scene(page)).toMatchObject({ sheet: false, tick: true, flag: true });
  });

  test('resizing or turning the phone mid-send only redraws the path', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    const data = page.getByRole('switch', { name: 'Mobile data' });
    await data.click();
    await page.waitForTimeout(150);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(60);
    expect(['sending']).toContain((await scene(page)).phase);
    await data.click();
    await settle(page, 'home');
  });

  test('on a phone the status sits inside the phone, above Mobile data', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    const box = async (s) => page.locator(s).boundingBox();
    for (const step of ['home', 'done']) {
      if (step === 'done') {
        await page.getByRole('switch', { name: 'Mobile data' }).click();
        await settle(page, 'done');
      }
      const [phone, status, toggle] = await Promise.all(['.handset', '.status', '.switch.data'].map(box));
      expect(status.x).toBeGreaterThanOrEqual(phone.x);
      expect(status.x + status.width).toBeLessThanOrEqual(phone.x + phone.width);
      expect(status.y + status.height).toBeLessThanOrEqual(toggle.y);
      expect(toggle.y - (status.y + status.height)).toBeLessThan(80);
    }
    const [restart, toggle] = await Promise.all(['.restart', '.switch.data'].map(box));
    expect(restart.y + restart.height).toBeLessThanOrEqual(toggle.y);
  });

  test('reduced motion lands each step at once, and the status says each step once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await page.evaluate(() => {
      window.__said = [];
      new MutationObserver(() => window.__said.push(document.querySelector('.status').textContent))
        .observe(document.querySelector('.status'), { childList: true, characterData: true, subtree: true });
    });
    const data = page.getByRole('switch', { name: 'Mobile data' });
    const server = page.getByRole('switch', { name: 'Server' });
    await server.click();
    expect((await scene(page)).phase).toBe('home');
    await data.click();
    expect((await scene(page)).phase).toBe('held');
    await data.click();
    await data.click();
    await server.click();
    expect(await scene(page)).toMatchObject({ phase: 'done', status: 'Handed in at 23:58' });
    expect(await page.evaluate(() => window.__said)).toEqual(['In the inbox at 23:58', 'Handed in at 23:58']);
  });

  test('the path runs out of the phone, into the mailbox and into the server at every width', async ({ page }) => {
    for (const width of [320, 390, 768, 900, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await page.evaluate(() => document.fonts.ready);
      const ends = await page.evaluate(() => {
        const path = document.querySelector('.footpath path');
        const route = document.querySelector('.route').getBoundingClientRect();
        const rect = (s) => document.querySelector(s).getBoundingClientRect();
        const inside = (pt, r) => pt.x + route.left > r.left && pt.x + route.left < r.right && pt.y + route.top > r.top && pt.y + route.top < r.bottom;
        const length = path.getTotalLength();
        // The stop at the inbox is wherever the path is nearest the middle of the mailbox
        const box = rect('.inbox svg');
        let best = { d: Infinity };
        for (let i = 0; i <= 400; i++) {
          const pt = path.getPointAtLength((i / 400) * length);
          const d = Math.hypot(pt.x + route.left - (box.left + box.width / 2), pt.y + route.top - (box.top + box.height / 2));
          if (d < best.d) best = { d, pt };
        }
        return {
          start: inside(path.getPointAtLength(0), rect('.handset')),
          inbox: inside(best.pt, box),
          end: inside(path.getPointAtLength(length), rect('.server .screen')),
        };
      });
      expect(ends, `at ${width}px`).toEqual({ start: true, inbox: true, end: true });
    }
  });

  test('the agent fills in the papers, and nothing is stamped until you approve it', async ({ page }) => {
    await open(page);
    const button = page.locator('.desk .action');
    const stamped = page.locator('.desk .paper.ok');
    await page.locator('.desk .papers').scrollIntoViewIfNeeded();
    await expect(button).toBeVisible({ timeout: 8000 });
    await expect(button).toHaveText('Approve 2');
    await expect(stamped).toHaveCount(0);
    await button.click();
    await expect(stamped).toHaveCount(2);
    await expect(button).toHaveText('Slang’s fine');
    await button.click();
    await expect(stamped).toHaveCount(3);
    await expect(page.locator('.paper').last()).toContainText('15/15');
    // Changing your mind halfway leaves nothing from the last job behind
    await page.getByRole('button', { name: 'Build a course from my outline' }).click();
    await page.getByRole('button', { name: 'Who hasn’t handed in?' }).click();
    await expect(page.locator('.paper strong')).toHaveText(['Tunde', 'Ngọzi', 'Musa']);
    await expect(button).toHaveText('Remind them');
    await button.click();
    await expect(page.locator('.hint')).toHaveText('nobody had to shout');
  });

  test('search forgives accents, spaces and typos', async ({ page }) => {
    await open(page);
    const input = page.getByRole('textbox', { name: 'Search a pretend class' });
    const found = page.locator('.finder li');
    for (const [typed, name] of [['adebayo', 'Adébáyọ̀ Ọláwálé'], ['chidinam', 'Chidinma Ezeh'], ['oluwaseun', 'Olúwas\u0323eun Bákàrè'], ['eng101', 'ENG 101']]) {
      await input.fill(typed);
      await expect(found.first(), typed).toContainText(name);
    }
    await input.fill('<img src=x>');
    await expect(found).toHaveText('No matches in my pretend class');
    // Screen readers hear the result once typing settles
    const status = page.locator('.finder [role="status"]');
    await expect(status).toHaveText('No matches');
    await input.fill('eng101');
    await expect(status).toContainText('ENG 101');
    await input.fill('');
    await expect(found).toHaveCount(0);
  });

  test('reduced motion: everything is already in place', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(page.locator('.desk dd.in')).toHaveCount(9);
    await expect(page.locator('.lane .time span')).toHaveText(['1.42 s', '0.11 s']);
    await page.getByRole('switch', { name: 'Mobile data' }).click();
    await expect(page.locator('.status')).toHaveText('Handed in at 23:58');
  });

  test('no sideways scroll, and the path stays on its stage', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
    await open(page);
    for (const width of [320, 375, 390, 680, 710, 711, 820, 1000, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0);
      const stage = await page.locator('.route').boundingBox();
      expect(stage.x >= 0 && stage.x + stage.width <= width, `${width}px`).toBe(true);
    }
  });
});

// ─── Reading and writing plan (/plan) ───

test.describe('plan', () => {
  const open = async (page, hash = '') => {
    await page.goto('/plan' + hash);
    await expect(page.locator('main:not([aria-busy])')).toBeAttached();
  };
  const pressed = (page) => page.locator('.stop[aria-pressed=true]');

  test('every month shows its books, essay and dated posts, with totals for the year', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.__violations = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await open(page);
    const { months } = await (await page.request.get('/data/plan.json')).json();
    // It opens on this year, with this month's books as the ones I'm reading now
    const now = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' }).slice(0, 7);
    if (months.some((m) => m.month === now)) {
      await expect(page.locator(`.years [data-year="${now.slice(0, 4)}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.colhead').first()).toHaveText('Reading now');
    }
    await page.locator('.years [data-year="2027"]').click();
    const year = months.filter((m) => m.month.startsWith('2027'));
    await expect(page.locator('#stats')).toHaveText(
      `${new Set(year.flatMap((m) => m.books.map((b) => b.title))).size} books${year.length} essays${year.flatMap((m) => m.posts).length} short posts`);
    for (const m of year) {
      await page.locator(`.stop[data-month="${m.month}"]`).click();
      await expect(page).toHaveURL(new RegExp(`#${m.month}$`));
      await expect(page.locator('.topic')).toHaveText(m.topic);
      await expect(page.locator('#content .book')).toHaveCount(m.books.length);
      await expect(page.locator('.essay h4')).toHaveText(m.essay.title);
      const papers = page.locator('#content .papers a');
      await expect(papers).toHaveText(m.papers.map((p) => p.title));
      for (const [i, p] of m.papers.entries()) await expect(papers.nth(i)).toHaveAttribute('href', p.url);
      // A post that's out already has a tick after its title
      const notes = page.locator('.note > span');
      await expect.poll(async () => (await notes.allTextContents()).map((t) => t.replace(/\s*✓$/, ''))).toEqual(m.posts.map((p) => p.title));
      await expect.poll(() => page.locator('#content img').evaluateAll((a) => a.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
    }
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__violations)).toEqual([]);
  });

  test('arrows and arrow keys step through the year, and the route marks the month', async ({ page }, testInfo) => {
    await open(page, '#2027-06');
    await expect(page.locator('#month')).toHaveText('June');
    await page.getByRole('button', { name: 'Next month' }).click();
    await expect(page.locator('#month')).toHaveText('July');
    await expect(pressed(page)).toHaveAttribute('data-month', '2027-07');
    await page.goto('/plan#2027-12');
    await page.getByRole('button', { name: 'Next month' }).click();
    await expect(page.locator('#month')).toHaveText('January');
    if (isMobile(testInfo)) return;
    await pressed(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#month')).toHaveText('February');
    await expect(pressed(page)).toBeFocused();
  });

  test('the full plan lists every month, opens one, and can be linked to', async ({ page }) => {
    await open(page, '#all');
    const { months, extras } = await (await page.request.get('/data/plan.json')).json();
    await expect(page.locator('.yearrow')).toHaveCount(months.length);
    const spares = [...months.map((m) => m.spares), ...Object.values(extras)].flat();
    await page.locator('#yearview summary').click();
    await expect(page.locator('#yearview .ideas li')).toHaveText(spares);
    await page.locator('.yearrow[data-month="2027-08"]').click();
    await expect(page.locator('#month')).toHaveText('August');
    await expect(page.locator('#month')).toBeFocused();
    await expect(page.locator('#yearview')).toBeHidden();
    await page.locator('.view').click();
    await page.getByRole('button', { name: 'Back to August' }).click();
    await expect(page.locator('#month')).toHaveText('August');
  });

  test('2026 has one month, so there is no trail to pick from', async ({ page }) => {
    await open(page);
    await page.locator('[data-year="2026"]').click();
    await expect(page.locator('#month')).toHaveText('December');
    await expect(page.locator('.route')).toBeHidden();
    await expect(page.locator('.pager')).toBeHidden();
    await page.locator('[data-year="2027"]').click();
    await expect(page.locator('.route')).toBeVisible();
  });

  test('swiping the schedule changes the month; scrolling does not', async ({ page }) => {
    await open(page, '#2027-03');
    const swipe = (dx, dy) => page.evaluate(([x, y]) => {
      const el = document.querySelector('#schedule');
      const fire = (type, key, px, py) => {
        const e = new Event(type, { bubbles: true });
        Object.defineProperty(e, key, { value: [{ clientX: px, clientY: py }] });
        el.dispatchEvent(e);
      };
      fire('touchstart', 'touches', 200, 400);
      fire('touchend', 'changedTouches', 200 + x, 400 + y);
    }, [dx, dy]);
    await swipe(-120, 10);
    await expect(page.locator('#month')).toHaveText('April');
    await swipe(-80, 200);
    await expect(page.locator('#month')).toHaveText('April');
    await swipe(120, 0);
    await expect(page.locator('#month')).toHaveText('March');
  });

  test('if the plan cannot load, the page says so', async ({ page }) => {
    await page.route('**/data/plan.json', (r) => r.fulfill({ status: 503, body: 'down' }));
    await open(page);
    await expect(page.locator('#plan-status')).toContainText('Could not load my plan');
    await expect(page.locator('.plan-bar')).toBeHidden();
  });

  test('no horizontal scrolling at any width, and months stay easy to tap', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
    for (const hash of ['#2027-02', '#2027-09', '#2026-12', '#all']) {
      await page.goto('/');
      await open(page, hash);
      for (const width of [320, 390, 610, 611, 710, 830, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(60);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${hash} ${width}px`).toBeLessThanOrEqual(0);
        const small = await page.locator('.stop:visible').evaluateAll((a) => a.filter((b) => b.offsetWidth < 44 || b.offsetHeight < 44).length);
        expect(small, `${hash} ${width}px`).toBe(0);
      }
    }
  });

  test('my notebook and favorite things link here', async ({ page }) => {
    await load(page);
    const link = page.locator('#notebook .planLink');
    await expect(link).toHaveText('Reading and writing');
    await link.scrollIntoViewIfNeeded();
    await expect.poll(() => link.locator('img').evaluateAll((a) => a.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
    await link.click();
    await expect(page).toHaveURL(/\/plan$/);
    await expect(page.locator('h1')).toHaveText('Reading and writing');
    await page.goto('/favorites');
    await expect(page.locator('.planLink')).toHaveText('Reading and writing');
    await page.locator('.planLink').click();
    await expect(page).toHaveURL(/\/plan$/);
  });
});

// ─── Places to go (/places) ───

test.describe('places', () => {
  const open = async (page) => {
    await page.goto('/places');
    await expect(page.locator('main:not([aria-busy])')).toBeAttached();
  };

  test('a link to one place opens its fold and lands on it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/places#peru');
    const row = page.locator('[data-place="peru"]');
    await expect(row).toBeInViewport();
    await expect(page.locator('#compass-active-label')).toHaveText('LIM');
  });

  test('every place, town and stamp shows, with no errors or policy violations', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.__violations = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await open(page);
    const { places, groups } = await (await page.request.get('/data/places.json')).json();
    const toGo = places.filter((p) => p.group !== 'been');
    const been = places.filter((p) => p.visits.length > 0);
    const ids = [...toGo, ...toGo.flatMap((p) => p.towns || [])].map((p) => p.id);
    for (const id of ids) await expect(page.locator(`[data-place="${id}"]:not(.stick)`)).toHaveCount(1);
    await expect(page.locator('section[data-group]')).toHaveCount(groups.length);
    // Every stamp has its slot now, and is drawn as it comes near (see the next test)
    await expect(page.locator('.stamp-slot[data-stamp]')).toHaveCount(ids.length);
    await expect(page.locator('.case .stick')).toHaveCount(been.length);
    await expect(page.locator('#stats')).toContainText(`${toGo.length} to go`);
    await expect(page.locator('#stats')).toContainText(`${been.length} been`);
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__violations)).toEqual([]);
  });

  test('stamps are drawn as they come near the screen, all of them with reduced motion, and at the same size', async ({ page }) => {
    test.slow(); // it scrolls past every stamp
    await open(page);
    const slots = page.locator('.stamp-slot[data-stamp]');
    const total = await slots.count();
    const drawn = () => page.locator('.stamp-slot .ps-kit').count();
    // Up top, only the stamps near the screen are drawn
    const first = await drawn();
    expect(first).toBeLessThan(total / 2);
    // Open every group and scroll through, and each stamp is drawn on the way
    await page.evaluate(() => document.querySelectorAll('.fold-foot:not([hidden]) .fold-btn[aria-expanded="false"]').forEach((b) => b.click()));
    await expect(page.locator('.fold-foot:not([hidden]) .fold-btn[aria-expanded="false"]')).toHaveCount(0);
    const opened = await page.locator('#places-sections').evaluate((el) => el.offsetHeight);
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += 400) {
      // Two frames at each stop, so the page has seen what's near even on a slow machine
      await page.evaluate(async (top) => {
        scrollTo({ top, behavior: 'instant' });
        for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      }, y);
    }
    await expect.poll(drawn).toBe(total);
    // An empty slot held the height its stamp took, so nothing moved when they were drawn
    expect(await page.locator('#places-sections').evaluate((el) => el.offsetHeight)).toBe(opened);
    // With reduced motion every stamp is there at once
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(page.locator('.stamp-slot .ps-kit')).toHaveCount(total);
  });

  test('no Spotify player loads until a record is tapped', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => { if (r.url().startsWith('https://open.spotify.com/')) asked.push(r.url()); });
    await page.route('https://open.spotify.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<p>player</p>' }));
    await open(page);
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += 500) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(500);
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(asked).toEqual([]);
    const vienna = page.getByRole('button', { name: /Play Vienna by Billy Joel/ });
    await vienna.scrollIntoViewIfNeeded();
    await vienna.click();
    await expect(page.locator('.rec-embed iframe')).toHaveCount(1);
    await expect.poll(() => asked.length).toBe(1);
  });

  // Scrolls to the suitcase, which is only built once you're near it
  const suitcase = async (page) => {
    test.slow();
    await open(page);
    const luggage = page.locator('.luggage');
    await luggage.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    // The first drawing takes seconds with no graphics chip
    await expect(page.locator('.peel').first()).toBeAttached({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Dartmouth sticker. Peel it off.' })).toBeVisible({ timeout: 20_000 });
    return luggage;
  };
  // Round to the places. On a slow machine the turn takes a while.
  const turned = async (page, side = 'places') => {
    await expect(page.locator(`.luggage[data-side="${side}"]:not([data-turning])`)).toBeVisible({ timeout: 20_000 });
  };
  const toPlaces = async (page) => {
    await page.getByRole('button', { name: 'Fly the plane to the other side, with the places' }).click();
    await turned(page);
  };
  const middle = async (at) => {
    const b = await at.boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
  };
  const sticker = (page, name) => page.locator('.case').getByRole('button', { name, exact: true });
  // They're only marked as moving when the next frame is drawn, which a slow machine can take a while over
  const still = async (page) => {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await expect(page.locator('.stick.moving')).toHaveCount(0);
  };

  test('Been there is a suitcase that opens on its plain side, and is only built once you’re near it', async ({ page }) => {
    const asked = [];
    page.on('request', (r) => { if (/\/(assets\/suitcase-.*\.js|img\/suitcase\/|img\/signature)/.test(r.url())) asked.push(r.url()); });
    await open(page);
    // Its heading is there to be read out, not seen. The sticker says the same thing
    await expect(page.getByRole('heading', { name: 'Been there' })).toHaveCount(1);
    expect(await page.locator('#sec-been .band-head').evaluate((el) => el.offsetHeight)).toBe(1);
    const tall = () => page.locator('#sec-been').evaluate((el) => el.offsetHeight);
    const was = await tall();
    await page.waitForTimeout(500);
    expect(asked).toEqual([]);
    await expect(page.locator('.stick svg')).toHaveCount(0);
    await page.locator('.luggage').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(page.locator('.stick .vinyl')).not.toHaveCount(0);
    expect(asked.length).toBeGreaterThan(0);
    // It held its place, so nothing moved when it came
    expect(await tall()).toBe(was);
    await expect(page.locator('.luggage')).toHaveAttribute('data-side', 'plain');
    await expect(page.locator('.case')).toHaveAttribute('inert');
    await expect(page.locator('.stick').first()).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('the suitcase is out of sight until all of it is there', async ({ page }) => {
    await open(page);
    await page.locator('.luggage').evaluate((el) => {
      window.seen = [];
      new MutationObserver(() => window.seen.push([getComputedStyle(el).visibility, el.querySelectorAll('.vinyl').length]))
        .observe(el, { attributeFilter: ['class'] });
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    await expect(page.getByRole('button', { name: 'Dartmouth sticker. Peel it off.' })).toBeVisible({ timeout: 20_000 });
    const all = await page.locator('.stick').count();
    expect(await page.evaluate(() => window.seen.at(-1))).toEqual(['visible', all]);
    expect(await page.evaluate(() => window.seen.slice(0, -1).every(([shown]) => shown === 'hidden'))).toBe(true);
  });

  test('the suitcase arriving and turning leaves the page where you scrolled it', async ({ page }) => {
    await open(page);
    await page.evaluate(() => document.fonts.ready); // which move things too
    const compass = page.locator('.compass-stage');
    await compass.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const at = () => compass.evaluate((el) => Math.round(el.getBoundingClientRect().top));
    const was = await at();
    await expect(page.locator('.stick .vinyl')).not.toHaveCount(0);
    await page.waitForTimeout(300);
    expect(Math.abs(await at() - was)).toBeLessThan(3);
    await page.locator('.fly').dispatchEvent('click');
    await turned(page);
    expect(Math.abs(await at() - was)).toBeLessThan(3);
  });

  test('the places have a sticker for everywhere with a trip behind it, and keep off the compass', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await suitcase(page);
    await toPlaces(page);
    const { places } = await (await page.request.get('/data/places.json')).json();
    const been = places.filter((p) => p.visits.length > 0);
    const names = await page.locator('.case .stick').evaluateAll((all) => all.map((el) => el.ariaLabel));
    expect(names.sort()).toEqual(been.map((p) => p.name).sort());
    await expect(page.locator('.case .vinyl')).toHaveCount(been.length);
    // Each has its name printed on it, and sits on the case
    const off = await page.locator('.case').evaluate((box) => {
      const letters = (text) => text.toLowerCase().replace(/[^a-z]/g, '');
      const b = box.getBoundingClientRect();
      return [...box.querySelectorAll('.stick')].filter((el) => {
        const r = el.getBoundingClientRect();
        const printed = letters([...el.querySelectorAll('text')].map((t) => t.textContent).join(''));
        return printed !== letters(el.ariaLabel) || r.left < b.left - 2 || r.right > b.right + 2 || r.top < b.top - 2 || r.bottom > b.bottom + 2;
      }).map((el) => el.ariaLabel);
    });
    expect(off).toEqual([]);
    for (const p of places.filter((p) => p.group === 'been')) {
      await expect(page.locator(`.compass-node[data-node-id="${p.id}"]`)).toHaveCount(0);
    }
  });

  test('the Dartmouth sticker peels off, falls, and goes back on', async ({ page }) => {
    await suitcase(page);
    const status = page.locator('.luggage [role="status"]');
    const peel = page.locator('.peel').first();
    const up = await middle(peel);
    await peel.locator('i').click();
    await expect(peel).toHaveAccessibleName('Dartmouth sticker, on the floor. Put it back.', { timeout: 20_000 });
    await expect(status).toHaveText('The sticker fell off. Under it, Thayer School of Engineering.');
    expect((await middle(peel)).y).toBeGreaterThan(up.y + 120);
    await peel.locator('i').click();
    await expect(peel).toHaveAccessibleName('Dartmouth sticker. Peel it off.', { timeout: 20_000 });
    await expect(status).toHaveText('Stuck back on.');
    // where it was, if a little more crooked
    await expect.poll(async () => Math.abs((await middle(peel)).y - up.y)).toBeLessThan(75);
  });

  test('the plane takes the suitcase round to the places, and the handle turns it back', async ({ page }) => {
    test.slow();
    // In 3D even where there's no graphics chip, which is most of the machines these run on
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(kind, options) {
        if (kind === 'webgl2' && this.width > 8) window.in3D = true;
        return real.call(this, kind, { ...options, failIfMajorPerformanceCaveat: false });
      };
      const { RENDERER } = WebGL2RenderingContext, ask = WebGL2RenderingContext.prototype.getParameter;
      WebGL2RenderingContext.prototype.getParameter = function getParameter(what) {
        return what === RENDERER ? 'A graphics chip' : ask.call(this, what);
      };
    });
    await suitcase(page);
    if (await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))) expect(await page.evaluate(() => window.in3D)).toBe(true);
    await expect(page.locator('.stand .jet')).toHaveCount(1);
    await toPlaces(page);
    await expect(page.locator('.case')).not.toHaveAttribute('inert');
    await expect(page.locator('.stand .jet')).toHaveCount(1);
    await expect(page.locator('.stick').first()).toBeVisible();
    // With the keyboard, you come round with it
    await page.getByRole('button', { name: 'See the other side' }).press('Enter');
    await turned(page, 'plain');
    const plane = page.getByRole('button', { name: 'Fly the plane to the other side, with the places' });
    await expect(plane).toBeFocused();
    await plane.press('Enter');
    await turned(page);
    await expect(page.locator('.stick:focus')).toHaveCount(1);
  });

  test('a sticker opens with a click, and closes with another, a click outside it or Escape', async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await suitcase(page);
    await toPlaces(page);
    const portland = sticker(page, 'Portland');
    const small = await middle(portland);
    const wide = async () => (await middle(portland)).w;
    const shut = async () => {
      await expect(portland).toHaveAttribute('aria-pressed', 'false');
      expect(Math.abs(await wide() - small.w)).toBeLessThan(4);
    };
    await portland.click();
    await expect(portland).toHaveAttribute('aria-pressed', 'true');
    expect(await wide()).toBeGreaterThan(small.w * 2);
    // Everyone else made room, and it's all still on the case
    const under = await page.locator('.case').evaluate((box) => {
      const at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const [b, o] = [box, box.querySelector('[aria-pressed="true"]')].map((el) => el.getBoundingClientRect());
      return [...box.querySelectorAll('[aria-pressed="false"]')].filter((el) => {
        const [x, y] = at(el);
        return (x > o.left && x < o.right && y > o.top && y < o.bottom) || x < b.left || x > b.right || y < b.top || y > b.bottom;
      }).map((el) => el.ariaLabel);
    });
    expect(under).toEqual([]);
    await portland.click();
    await shut();
    await portland.click();
    await sticker(page, 'Maine').click();
    await expect(sticker(page, 'Maine')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.stick[aria-pressed="true"]')).toHaveCount(1);
    await page.locator('#sec-been').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('.stick[aria-pressed="true"]')).toHaveCount(0);
    if (isMobile) return;
    await portland.click();
    await page.keyboard.press('Escape');
    await expect(portland).toHaveAttribute('aria-pressed', 'false');
  });

  test('a sticker drags with a mouse and stays where it’s put, on a case of any size', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a mouse');
    await suitcase(page);
    await toPlaces(page);
    const portland = sticker(page, 'Portland');
    const from = await middle(portland);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 120, from.y + 40, { steps: 6 });
    await page.mouse.up();
    await still(page);
    const to = await middle(portland);
    expect(Math.hypot(to.x - from.x + 120, to.y - from.y - 40)).toBeLessThan(4);
    // and the click that ended the drag didn't open it
    await expect(page.locator('.stick[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('.luggage [role="status"]')).toHaveText('Portland moved.');
    // A little narrower, it's still there, as a share of the case
    const share = () => page.locator('.case').evaluate((box) => {
      const [b, r] = [box, box.querySelector('[data-place="portland"]')].map((n) => n.getBoundingClientRect());
      return [(r.left + r.width / 2 - b.left) / b.width, (r.top + r.height / 2 - b.top) / b.height];
    });
    const was = await share();
    await page.setViewportSize({ width: 900, height: 800 });
    await expect.poll(async () => Math.max(...(await share()).map((v, i) => Math.abs(v - was[i])))).toBeLessThan(0.01);
  });

  test('a drag too quick for the browser to say it moved is still a drag', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a mouse');
    await suitcase(page);
    await toPlaces(page);
    await page.evaluate(() => addEventListener('pointermove', (e) => e.stopImmediatePropagation(), true));
    const portland = sticker(page, 'Portland');
    const from = await middle(portland);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 120, from.y + 40);
    await page.mouse.up();
    await still(page);
    const to = await middle(portland);
    expect(Math.hypot(to.x - from.x + 120, to.y - from.y - 40)).toBeLessThan(4);
    await expect(page.locator('.stick[aria-pressed="true"]')).toHaveCount(0);
  });

  test('stickers work from the keyboard, and Escape closes one', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a keyboard');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await suitcase(page);
    await toPlaces(page);
    await expect(page.locator('.stick[tabindex="0"]')).toHaveCount(1);
    await page.locator('.stick[tabindex="0"]').focus();
    const first = await page.locator('.stick:focus').getAttribute('aria-label');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    const now = page.locator('.stick:focus');
    expect(await now.getAttribute('aria-label')).not.toBe(first);
    await expect(page.locator('.stick[tabindex="0"]')).toHaveCount(1);
    await page.keyboard.press('Space');
    await expect(now).toHaveAttribute('aria-pressed', 'true');
    // Open, the arrows move it, away from whichever edge it's by
    const from = await middle(now);
    const box = await middle(page.locator('.case'));
    await page.keyboard.press(from.y < box.y ? 'ArrowDown' : 'ArrowUp');
    expect(Math.abs((await middle(now)).y - from.y)).toBeGreaterThan(10);
    await page.keyboard.press('Escape');
    await expect(now).toHaveAttribute('aria-pressed', 'false');
    await expect(now).toBeFocused();
  });

  test('the suitcase tips when it is pushed and comes to rest where it was', async ({ page, isMobile }) => {
    const luggage = await suitcase(page);
    const sides = page.locator('.sides');
    // The furthest it leans, and how wide the page gets while it does
    await sides.evaluate((el) => {
      window.most = { lean: 0, wide: 0 };
      (function look() {
        const lean = Math.abs(parseFloat(el.style.transform.slice(7)) || 0);
        window.most = { lean: Math.max(window.most.lean, lean), wide: Math.max(window.most.wide, document.documentElement.scrollWidth) };
        requestAnimationFrame(look);
      })();
    });
    const b = await sides.boundingBox();
    const at = [b.x + b.width * 0.96, b.y + b.height * 0.4];
    await (isMobile ? page.touchscreen.tap(...at) : page.mouse.click(...at));
    await expect.poll(() => page.evaluate(() => window.most.lean)).toBeGreaterThan(0.3);
    await expect(sides).toHaveCSS('transform', 'none', { timeout: 15_000 }); // two and a half seconds on a fast one
    await expect(luggage).not.toHaveClass(/tipping/);
    // The handle is a button too
    await page.evaluate(() => { window.most.lean = 0; });
    await page.getByRole('button', { name: 'Push the suitcase' }).press('Enter');
    await expect.poll(() => page.evaluate(() => window.most.lean)).toBeGreaterThan(0.3);
    await expect(sides).toHaveCSS('transform', 'none', { timeout: 15_000 });
    expect(await page.evaluate(() => window.most.wide)).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('the plane on the tag lands on a sticker, goes where it goes, and is called home by the handle', async ({ page, isMobile }) => {
    test.slow();
    await suitcase(page);
    await toPlaces(page);
    const parked = page.getByRole('button', { name: 'Fly the plane home' });
    const status = page.locator('.luggage [role="status"]');
    const names = await page.evaluate(async () => (await (await fetch('/data/places.json')).json()).places.filter((p) => p.visits.length && p.code).map((p) => p.name));
    const fly = page.getByRole('button', { name: 'Fly the plane', exact: true });
    await fly.click();
    await expect(parked).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('.stand .jet')).toHaveCount(0);
    // It's on top of its sticker, which has opened, with room for a finger
    const under = page.locator('.stick:has(+ .perch)');
    await still(page);
    const name = await under.getAttribute('aria-label');
    expect(names).toContain(name);
    await expect(status).toHaveText(`The plane is in ${name}.`);
    await expect(under).toHaveAttribute('aria-pressed', 'true');
    const press = await parked.boundingBox();
    expect(Math.min(press.width, press.height)).toBeGreaterThanOrEqual(43.9);
    const [on, plane] = [await under.boundingBox(), await middle(page.locator('.perch .jet'))];
    expect(plane.x).toBeGreaterThan(on.x);
    expect(plane.x).toBeLessThan(on.x + on.width);
    expect(plane.y).toBeGreaterThan(on.y);
    expect(plane.y).toBeLessThan(on.y + on.height);
    // Dragged by the plane, the sticker comes along with it, and that isn't a tap
    if (!isMobile) {
      const from = await middle(under);
      const box = await middle(page.locator('.case'));
      const way = from.x < box.x ? 1 : -1;
      await page.mouse.move(plane.x, plane.y);
      await page.mouse.down();
      await page.mouse.move(plane.x + way * 90, plane.y, { steps: 5 });
      await page.mouse.up();
      await still(page);
      const [now, there] = [await middle(under), await middle(page.locator('.perch .jet'))];
      expect((now.x - from.x) * way).toBeGreaterThan(50);
      expect(Math.abs((there.x - plane.x) - (now.x - from.x))).toBeLessThan(3);
    }
    await parked.click();
    await expect(page.locator('.stand .jet')).toHaveCount(1, { timeout: 20_000 });
    await expect(status).toHaveText('The plane is home.');
    await expect(parked).toHaveCount(0);
    await expect(page.locator('.stick[aria-pressed="true"]')).toHaveCount(0);
    // The case doesn't turn without it
    await fly.click();
    await expect(parked).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'See the other side' }).click();
    await turned(page, 'plain');
    await expect(page.locator('.stand .jet')).toHaveCount(1);
  });

  test('with reduced motion the suitcase stands still, and everything’s simply there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await suitcase(page);
    await page.getByRole('button', { name: 'Push the suitcase' }).click();
    await expect(page.locator('.sides')).toHaveCSS('transform', 'none');
    const peel = page.locator('.peel').nth(1);
    await peel.locator('i').click();
    await expect(peel).toHaveAccessibleName('Been there sticker, on the floor. Put it back.');
    await toPlaces(page);
    await expect(page.locator('.aloft')).toHaveCount(0);
    await page.getByRole('button', { name: 'Fly the plane', exact: true }).click();
    await expect(page.locator('.perch .jet')).toHaveCount(1);
    await expect(page.locator('.aloft')).toHaveCount(0);
    // Home again, nothing's left on the sticker, and the keyboard is on the tag
    await page.getByRole('button', { name: 'Fly the plane home' }).press('Enter');
    await expect(page.locator('.stand .jet')).toHaveCount(1);
    await expect(page.locator('.perch')).toHaveCount(0);
    await expect(page.locator('.fly')).toBeFocused();
  });

  test('somewhere new gets a sticker by itself, and however many there are, every name shows', async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let visit = 0;
    await page.route('**/data/places.json*', async (route) => {
      const data = await (await route.fetch()).json();
      for (const p of data.places.filter((p) => !p.visits.length).slice(0, visit)) p.visits = [{ when: '2027-06' }];
      data.places.push({ id: 'atlantis', name: 'Atlantis <b>', group: 'been', lat: 31, lng: -24, visits: [{}] });
      await route.fulfill({ json: data });
    });
    // The names with another sticker on top of them, and stickers that aren't on the case
    const wrong = () => page.locator('.case').evaluate((box) => {
      const all = [...box.querySelectorAll('.stick')];
      const b = box.getBoundingClientRect();
      return all.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom || [...el.querySelectorAll('text')].some((text) => {
          const t = text.getBBox();
          const m = text.getScreenCTM();
          return [0.1, 0.5, 0.9].some((across) => {
            const at = new DOMPoint(t.x + t.width * across, t.y + t.height / 2).matrixTransform(m);
            return all.some((over) => {
              const cut = over.querySelector('.vinyl > g:last-of-type path');
              return over !== el && cut.isPointInFill(at.matrixTransform(cut.getScreenCTM().inverse()));
            });
          });
        });
      }).map((el) => el.ariaLabel);
    });
    for (const more of [0, 40]) {
      visit = more;
      await suitcase(page);
      await toPlaces(page);
      await expect(page.locator('.case .vinyl')).toHaveCount(34 + more);
      expect(await wrong(), `${34 + more} places`).toEqual([]);
    }
    await expect(sticker(page, 'Atlantis <b>')).toHaveCount(1);
    await expect(page.locator('.case .vinyl b')).toHaveCount(0);
  });

  test('3D worked out on the processor counts as no 3D', async ({ page }) => {
    await page.addInitScript(() => {
      const { RENDERER } = WebGL2RenderingContext, ask = WebGL2RenderingContext.prototype.getParameter;
      WebGL2RenderingContext.prototype.getParameter = function getParameter(what) {
        return what === RENDERER ? 'llvmpipe (LLVM 15.0.7, 256 bits)' : ask.call(this, what);
      };
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(kind, ...rest) {
        if (kind === 'webgl2' && this.width > 8) window.in3D = true;
        return real.call(this, kind, ...rest);
      };
    });
    await suitcase(page);
    await expect(page.locator('canvas.metal:not([hidden])')).toHaveCount(1);
    expect(await page.evaluate(() => window.in3D)).toBeUndefined();
  });

  test('3D that turns out slow is given up before anyone touches the suitcase', async ({ page }) => {
    await page.addInitScript(() => {
      const real = WebGL2RenderingContext.prototype.readPixels;
      WebGL2RenderingContext.prototype.readPixels = function readPixels(...how) {
        for (const start = performance.now(); performance.now() - start < 60;); // three canvases, so 180 ms
        return real.apply(this, how);
      };
    });
    await suitcase(page);
    await expect.poll(() => page.locator('canvas.metal:not([hidden])').evaluate((c) => Boolean(c.getContext('2d')))).toBe(true);
  });

  test('without 3D the suitcase is drawn flat, and does all it did', async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(kind, ...rest) {
        return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest);
      };
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await suitcase(page);
    // The case is a picture of itself
    await expect.poll(() => page.locator('canvas.metal:not([hidden])').evaluate((c) => c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3])).toBe(255);
    const peel = page.locator('.peel').nth(1);
    await peel.locator('i').click();
    await expect(peel).toHaveAccessibleName('Been there sticker, on the floor. Put it back.', { timeout: 20_000 });
    await toPlaces(page);
    await expect(page.locator('.stick').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('if the suitcase can’t load, its stickers are on the page in rows', async ({ page }) => {
    await page.route('**/assets/suitcase-*.js', (r) => r.abort());
    await open(page);
    await page.locator('.luggage').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const { places } = await (await page.request.get('/data/places.json')).json();
    await expect(page.locator('.stickers-plain li')).toHaveCount(places.filter((p) => p.visits.length > 0).length);
    await expect(page.locator('.stickers-plain .vinyl').first()).toBeVisible();
    await expect(page.locator('.luggage')).toHaveCount(0);
    expect(await page.locator('#sec-been .band-head').evaluate((el) => el.offsetHeight)).toBeGreaterThan(20); // and the heading shows
  });

  test('a finger that starts on a sticker still scrolls the page, and a sideways pull picks it up', async ({ page, isMobile, browserName }) => {
    test.skip(!isMobile || browserName !== 'chromium', 'needs real touches');
    await suitcase(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await toPlaces(page);
    const client = await page.context().newCDPSession(page);
    const send = (type, x, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const swipe = async (x, y, dx, dy) => {
      await send('touchStart', x, y);
      for (let i = 1; i <= 12; i++) {
        await send('touchMove', x + (dx * i) / 12, y + (dy * i) / 12);
        await page.waitForTimeout(16);
      }
      await send('touchEnd');
    };
    const maine = sticker(page, 'Maine');
    await maine.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const from = await middle(maine);
    const way = from.x < page.viewportSize().width / 2 ? 1 : -1;
    const top = await page.evaluate(() => scrollY);
    await swipe(from.x, from.y, 110 * way, 20);
    await expect.poll(async () => ((await middle(maine)).x - from.x) * way).toBeGreaterThan(90);
    expect(await page.evaluate(() => scrollY)).toBe(top);
    const spot = await maine.evaluate((el) => el.style.transform);
    const now = await middle(maine);
    await swipe(now.x, now.y, 4, -200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 100);
    await expect.poll(() => maine.evaluate((el) => el.style.transform)).toBe(spot);
  });

  test('the postcard answers what’s written on it, stamps it, and opens an email', async ({ page }) => {
    await open(page);
    await expect(page.locator('.postcard h2')).toHaveText('Where else should I go?');
    const to = page.locator('.postcard .pc-to');
    const note = page.locator('.pc-note');
    await expect(to).toHaveAttribute('href', 'mailto:hi@mubbie.dev?subject=You%20should%20go%20to%20');
    await expect(note).toHaveText('Email me and I’ll add it.');
    const field = page.getByRole('textbox', { name: 'A place I should go' });
    for (const [name, back] of [
      ['Lisbon', 'Send it and I’ll add it.'],
      ['the bahamas', 'Already on my list.'],
      ['Austin', 'I’ve been. Should I go back?'],
      ['Ghana', 'I’ve been. It’s on my list again.'],
      ['Seattle', 'I live here.'],
    ]) {
      await field.fill(name);
      await expect(note).toHaveText(back);
      await expect(to).toHaveAttribute('href', `mailto:hi@mubbie.dev?subject=${encodeURIComponent(`You should go to ${name}`)}`);
    }
    await expect(page.locator('.pc-post.inked')).toHaveCount(1);
    // What's written is only ever text
    await field.fill('<img src=x onerror=1>');
    await expect(page.locator('.pc-stamp text').last()).toHaveText('<img src=x onerror=1>');
    await field.fill('');
    await expect(note).toHaveText('Email me and I’ll add it.');
    await expect(page.locator('.pc-stamp')).toHaveText('?');
  });

  test('the postcard turns over to its picture and back, one side at a time', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    // The side that's down can't be reached (inert)
    const turn = page.locator('.postcard:not([inert])').getByRole('button', { name: 'See the picture on the postcard' });
    const back = page.locator('.pc-pic:not([inert])');
    const card = () => page.locator('.pc-card').evaluate((el) => [el.offsetWidth, el.offsetHeight]);
    const was = await card();
    await expect(back).toHaveCount(0);
    await turn.focus();
    await page.keyboard.press('Enter');
    await expect(back).toBeFocused();
    await expect(back).toHaveAccessibleName(/Back to the message/);
    await expect(turn).toHaveCount(0);
    await expect.poll(() => page.locator('.pc-pic img').evaluate((img) => img.complete && img.naturalWidth)).toBe(460);
    // Turned over, it's the card it was: as wide, and a click still gets to it
    expect(await card()).toEqual(was);
    await back.click();
    await expect(turn).toHaveCount(1);
    expect(await card()).toEqual(was);
    await turn.focus();
    await page.keyboard.press('Enter');
    await expect(back).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(turn).toBeFocused();
    await expect(back).toHaveCount(0);
  });

  test('the links under the intro jump to every group and stay at the top, marking the one you are in', async ({ page }) => {
    await open(page);
    const { groups } = await (await page.request.get('/data/places.json')).json();
    const jump = page.locator('#jump');
    await expect(jump.locator('a')).toHaveCount(groups.length);
    await jump.locator('a[href="#sec-africa"]').click();
    await expect(page.locator('#sec-africa h2')).toBeInViewport();
    await expect(page.locator('[data-place="bahamas"]')).toBeAttached();
    await expect.poll(() => jump.evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
    await expect(jump.locator('a[aria-current]')).toHaveAttribute('href', '#sec-africa');
    await jump.locator('a[href="#sec-europe"]').click();
    await expect(page.locator('#sec-europe h2')).toBeInViewport();
    await expect(jump.locator('a[aria-current]')).toHaveAttribute('href', '#sec-europe');
    await expect.poll(() => jump.locator('a[aria-current]').evaluate((a) => {
      const r = a.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth;
    })).toBe(true);
  });

  test('the car drives the coast once on its own, then goes where you tap', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page);
    const pch = page.locator('[data-road="pch"]');
    const stops = pch.locator('.atlas .target');
    const car = pch.locator('.road-car');
    const here = pch.locator('.atlas .focus');
    await expect(stops).toHaveCount(18);
    await pch.locator('.atlas').scrollIntoViewIfNeeded();
    await expect(car).toHaveAttribute('aria-label', 'Pause the drive');
    await expect(stops.last()).toHaveAttribute('aria-pressed', 'true', { timeout: 25_000 });
    await expect(car).toHaveAttribute('aria-label', 'Drive it again');
    await expect(here.locator('strong')).toHaveText('San Diego');
    await expect(here.locator('small')).toHaveText('End of the road');
    await expect(pch.locator('.stop-pin.passed')).toHaveCount(18);
    // The car sits on the last pin
    const [box, pin] = await Promise.all([car.boundingBox(), pch.locator('.stop-pin').last().boundingBox()]);
    expect(Math.hypot(box.x + box.width / 2 - pin.x - pin.width / 2, box.y + box.height / 2 - pin.y - pin.height / 2)).toBeLessThan(6);
    await stops.nth(3).click();
    await expect(stops.nth(3)).toHaveAttribute('aria-pressed', 'true');
    await expect(car).toHaveAttribute('aria-label', 'Keep driving');
    await expect(here.locator('strong')).toHaveText('Oregon Dunes');
    await expect(here.locator('small')).toHaveText('190 mi to Crater Lake');
    await expect(pch.locator('.stop-pin.passed')).toHaveCount(4);
    expect(errors).toEqual([]);
  });

  test('the stops are one Tab stop, and arrow keys drive between them', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'keyboard');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const pch = page.locator('[data-road="pch"]');
    const stops = pch.locator('.atlas .target');
    await expect(pch.locator('.atlas .target[tabindex="0"]')).toHaveCount(1);
    await stops.last().focus();
    await page.keyboard.press('Home');
    await expect(stops.first()).toBeFocused();
    await expect(stops.first()).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(stops.nth(1)).toBeFocused();
    await expect(stops.nth(1)).toHaveAttribute('tabindex', '0');
    await expect(pch.locator('.atlas .target[tabindex="0"]')).toHaveCount(1);
  });

  test('reduced motion: the map starts finished, and the car jumps to the stop you tap', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const pch = page.locator('[data-road="pch"]');
    const stops = pch.locator('.atlas .target');
    const car = pch.locator('.road-car');
    await expect(stops.last()).toHaveAttribute('aria-pressed', 'true');
    await expect(car).toHaveAttribute('aria-label', 'Back to Seattle');
    await stops.nth(2).click();
    await expect(car).toHaveAttribute('aria-label', 'Keep driving');
    await expect(pch.locator('.atlas .focus strong')).toHaveText('Portland');
    await stops.last().click();
    await expect(car).toHaveAttribute('aria-label', 'Back to Seattle');
  });

  test('tapping the car mid-drive parks it on the road, and tapping again carries on from there', async ({ page }) => {
    test.setTimeout(60_000);
    await open(page);
    const pch = page.locator('[data-road="pch"]');
    const car = pch.locator('.road-car');
    await pch.locator('.atlas').scrollIntoViewIfNeeded();
    await expect(car).toHaveAttribute('aria-label', 'Pause the drive');
    await page.waitForTimeout(1500);
    // The car is moving, so tap it without waiting for it to hold still
    await car.dispatchEvent('click');
    await expect(car).toHaveAttribute('aria-label', 'Keep driving');
    const parked = await car.boundingBox();
    await page.waitForTimeout(700);
    expect(await car.boundingBox()).toEqual(parked);
    await car.click();
    await expect(pch.locator('.atlas .target').last()).toHaveAttribute('aria-pressed', 'true', { timeout: 25_000 });
    await expect(car).toHaveAttribute('aria-label', 'Drive it again');
  });

  test('the cross-country drive waits in Boston, and any stop on the list goes straight there', async ({ page }) => {
    await open(page);
    const i90 = page.locator('[data-road="boston-seattle"]');
    await expect(i90.locator('h2')).toHaveText('Boston to Seattle');
    const picker = i90.getByRole('combobox', { name: 'Go to a stop' });
    await expect(picker.locator('option')).toHaveCount(12);
    await expect(picker.locator('option').first()).toHaveText('Boston · 0 mi');
    await expect(picker.locator('option').last()).toHaveText('Seattle · 3,260 mi');
    await expect(i90.locator('.hw-sign')).toContainText('Seattle 3,260 mi');
    await expect(i90.locator('.hw-play')).toHaveAttribute('aria-label', 'Drive it');
    const at = i90.locator('.hw-current strong');
    await expect(at).toHaveText('Boston');
    for (const [stop, day] of [['Mount Rushmore', 'Day 4'], ['Yellowstone', 'Day 5'], ['Seattle', 'Day 6']]) {
      const value = await picker.locator('option', { hasText: stop }).getAttribute('value');
      await picker.selectOption(value);
      await expect(at).toHaveText(stop);
      await expect(i90.locator('.hw-current small')).toHaveText(day);
    }
    await expect(i90.locator('.hw-sign')).toContainText('END');
    await expect(i90.locator('.hw-play')).toHaveAttribute('aria-label', 'Drive again');
    await expect(i90.locator('.hw-view')).toHaveAccessibleDescription('Seattle, mile 3,260 of 3,260, day 6.');
    // The road runs west, so the left arrow goes on to the next stop and the right one goes back
    await picker.press('Home');
    await expect(at).toHaveText('Boston');
    await picker.press('ArrowLeft');
    await expect(at).toHaveText('Niagara Falls');
    await picker.press('ArrowRight');
    await expect(at).toHaveText('Boston');
  });

  test('the I-90 drive only moves when asked, and the picture and the button both pause it', async ({ page }) => {
    await open(page);
    const i90 = page.locator('[data-road="boston-seattle"]');
    const view = i90.locator('.hw-view'), play = i90.locator('.hw-play');
    const mile = async () => Number((await view.getAttribute('aria-describedby').then((id) => page.locator(`#${id}`).textContent())).match(/mile ([\d,]+)/)[1].replace(',', ''));
    await view.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(600);
    expect(await mile()).toBe(0);
    await view.click();
    await expect(play).toHaveAttribute('aria-label', 'Pause');
    await expect.poll(mile).toBeGreaterThan(20);
    await play.click();
    await expect(play).toHaveAttribute('aria-label', 'Resume');
    const stopped = await mile();
    await page.waitForTimeout(600);
    expect(await mile()).toBe(stopped);
    await play.press('Enter');
    await expect(view).toHaveAttribute('aria-label', 'Pause');
    await expect.poll(mile).toBeGreaterThan(stopped);
  });

  test('with reduced motion the I-90 drive is a still picture, and the list of stops still changes it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const i90 = page.locator('[data-road="boston-seattle"]');
    await expect(i90.locator('.hw-play')).toBeHidden();
    await expect(i90.getByRole('img', { name: 'Boston to Seattle on I-90' })).toBeVisible();
    await i90.getByRole('combobox', { name: 'Go to a stop' }).selectOption({ label: 'Chicago · 1,020 mi' });
    await expect(i90.locator('.hw-current strong')).toHaveText('Chicago');
  });

  test('a link to a group lands on its heading, and one to a place you’ve been lands on its sticker', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/places#sec-europe');
    const europe = page.locator('#sec-europe h2');
    await expect(europe).toBeInViewport();
    await expect.poll(() => europe.evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(200);
    await page.goto('about:blank');
    await page.goto('/places#houston');
    // Its side of the suitcase, with it open
    const houston = page.locator('[data-place="houston"]');
    await turned(page);
    await expect(houston).toHaveAttribute('aria-pressed', 'true');
    await expect(houston).toBeInViewport();
    await expect(houston).toBeFocused();
  });

  test('a stamp comes up close with a tap, and a tap, Escape or scrolling puts it back', async ({ page }) => {
    await open(page);
    const kit = page.locator('[data-place="london"] .stamp-slot .ps-kit');
    await page.locator('[data-place="london"]').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(kit).toBeVisible();
    const width = () => kit.evaluate((el) => el.getBoundingClientRect().width);
    const small = await kit.evaluate((el) => el.offsetWidth);
    const held = page.locator('.ps-kit.is-held');
    // Tap the spot. kit.click() waits for a moving stamp to settle, and scrolls the page when it won't
    const tap = async () => {
      const at = await kit.boundingBox();
      await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    };
    await tap();
    await expect.poll(width).toBeGreaterThan(small * 1.8);
    const box = await kit.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    await tap();
    await expect(held).toHaveCount(0);
    await expect.poll(width).toBeLessThan(small * 1.15);
    await tap();
    await expect(held).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(held).toHaveCount(0);
    await expect.poll(width).toBeLessThan(small * 1.15);
    await tap();
    await expect(held).toHaveCount(1);
    await page.evaluate(() => scrollBy(0, 40));
    await expect(held).toHaveCount(0);
  });

  test('Fewer stays where it was pressed, and find in page can open a folded group', async ({ page }) => {
    await open(page);
    const btn = page.locator('.fold-btn[aria-controls="list-europe"]');
    await btn.click();
    await btn.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const top = () => btn.evaluate((el) => el.getBoundingClientRect().top);
    const was = await top();
    await btn.click();
    await expect(btn).toHaveText('11 more');
    expect(Math.abs(await top() - was)).toBeLessThan(3);
    const croatia = page.locator('[data-place="croatia"]');
    await expect(croatia).toBeHidden();
    if (await croatia.evaluate((el) => 'onbeforematch' in el)) {
      await expect(croatia).toHaveAttribute('hidden', 'until-found');
      await croatia.evaluate((el) => el.dispatchEvent(new Event('beforematch', { bubbles: true })));
      await expect(croatia).toBeVisible();
      await expect(btn).toHaveText('Fewer');
    }
  });

  test('the compass shows the stamp of its pick, and never picks a finished place', async ({ page }) => {
    await page.route('**/data/places.json*', async (route) => {
      const data = await (await route.fetch()).json();
      // Every place is done but Spokane and Vancouver
      for (const p of data.places) if (p.group !== 'been' && !['spokane', 'vancouver'].includes(p.id)) p.visits = [{ when: '2026-01' }, { when: '2026-02' }];
      await route.fulfill({ json: data });
    });
    await open(page);
    await expect(page.locator('#tele-stamp .ps-kit')).toHaveCount(1);
    for (const place of ['Spokane', 'Vancouver', 'Spokane']) {
      await page.getByRole('button', { name: 'Pick another' }).click();
      await expect(page.locator('#telemetry')).toContainText(place);
    }
    await expect(page.locator('#tele-stamp .ps-kit')).toHaveCount(1);
  });

  test('the compass’s stamp comes up close with a tap, clear of its name, and the tap that puts it back presses nothing', async ({ page }) => {
    await open(page);
    const kit = page.locator('.tele-stamp .ps-kit');
    await kit.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    const tap = async (el) => {
      const b = await el.boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    };
    await tap(kit);
    await expect(kit).toHaveClass(/is-held/);
    await expect.poll(async () => {
      const [front, name] = [await kit.locator('.ps-front').boundingBox(), await page.locator('#telemetry').boundingBox()];
      return front.width > 200 && front.y + front.height <= name.y;
    }).toBe(true);
    const y = await page.evaluate(() => scrollY);
    await tap(page.locator('#telemetry'));
    await expect(kit).not.toHaveClass(/is-held/);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await expect(page.locator('.is-spotlight')).toHaveCount(0);
  });

  test('the compass stays one size for every place, and the stamp keeps off the S and the name', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 768, height: 1024 });
    await open(page);
    const seen = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const south = [...document.querySelectorAll('.compass-cardinal')].find((t) => t.textContent === 'S');
      const sizes = new Set();
      const close = [];
      for (const node of document.querySelectorAll('.compass-node')) {
        node.focus({ preventScroll: true });
        sizes.add(`${box('.compass-shell').width.toFixed(1)} ${box('.compass-stage').height.toFixed(1)}`);
        const top = Math.min(...[...document.querySelectorAll('.tele-stamp :is(.ps-old, .ps-front)')].map((el) => el.getBoundingClientRect().top));
        if (top < south.getBoundingClientRect().bottom + 6 || box('.tele-stamp .ps-front').bottom > box('#telemetry').top - 6) close.push(node.dataset.nodeId);
      }
      return { sizes: [...sizes], close };
    });
    expect(seen.sizes).toHaveLength(1);
    expect(seen.close).toEqual([]);
  });

  test('a dot that scrolls under a still mouse doesn’t change the pick, and one the mouse moves to does', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones have no mouse');
    await open(page);
    await page.locator('.compass-stage').scrollIntoViewIfNeeded();
    await expect(page.locator('#tele-detail')).toContainText('Vancouver');
    const dot = page.locator('.compass-node[data-node-id="hawaii"]');
    const b = await dot.locator('.node-dot').boundingBox();
    const at = { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2, pointerType: 'mouse', bubbles: true };
    await page.evaluate((o) => document.body.dispatchEvent(new PointerEvent('pointermove', o)), at);
    await dot.dispatchEvent('pointerenter', at);
    await dot.dispatchEvent('pointermove', at);
    await expect(page.locator('#tele-detail')).toContainText('Vancouver');
    await dot.dispatchEvent('pointermove', { ...at, clientX: at.clientX + 1 });
    await expect(page.locator('#tele-detail')).toContainText('Hawaii');
  });

  test('a finished trip drops its plan, keeps a note about a song, and is postmarked with its month', async ({ page }) => {
    await page.route('**/data/places.json*', async (route) => {
      const data = await (await route.fetch()).json();
      const visits = { chicago: [{ when: 'round 1' }, { when: '2027-03' }], bahamas: [{ when: '2027-11' }] };
      for (const p of data.places) if (visits[p.id]) p.visits = visits[p.id];
      await route.fulfill({ json: data });
    });
    await open(page);
    const row = (id) => page.locator(`.ledger-row[data-place="${id}"]`);
    await row('chicago').scrollIntoViewIfNeeded();
    await expect(row('chicago').locator('.row-quip')).toBeHidden();
    await expect(row('chicago').locator('.ps-front .ps-mark')).toContainText('MAR 2027');
    await expect(row('san-francisco').locator('.row-quip')).toHaveText('round two');
    await expect(row('san-francisco').locator('.row-quip')).toBeVisible();
    await row('bahamas').scrollIntoViewIfNeeded();
    await expect(row('bahamas').locator('.row-quip')).not.toHaveAttribute('hidden');
    await expect(row('bahamas').locator('.ps-front .ps-mark')).toContainText('NOV 2027');
  });

  test('when the places can’t load there’s a way to try again, and without its map the coast is a list', async ({ page }) => {
    let down = true;
    await page.route('**/data/places.json*', (route) => (down ? route.abort() : route.continue()));
    await page.goto('/places');
    await expect(page.locator('#places-status')).toContainText('Could not load the places.');
    await expect(page.locator('.compass-stage')).toBeHidden();
    await expect(page.locator('#invite-heading')).toBeVisible();
    await page.route('**/data/pch-map.json*', (route) => route.abort());
    down = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    const list = page.getByRole('list', { name: 'Coast stops' });
    await list.scrollIntoViewIfNeeded().catch(() => {});
    await page.locator('[data-road="pch"]').scrollIntoViewIfNeeded();
    await expect(list.locator('li').first()).toHaveText('Seattle0 mi');
    await expect(list.locator('li').last()).toHaveText('San Diego1,770 mi');
  });

  test('long groups fold to a few, and the button under them opens and closes the rest', async ({ page }) => {
    await open(page);
    const btn = page.locator('.fold-btn[aria-controls="list-europe"]');
    await expect(btn).toHaveText('11 more');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#list-europe')).toHaveClass(/folded/);
    await expect(page.locator('#list-europe > [data-place]').first()).toHaveAttribute('data-place', 'london');
    await expect(page.locator('[data-place="italy"]')).toBeVisible();
    await expect(page.locator('[data-place="manchester"]')).toBeHidden();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(btn).toHaveText('Fewer');
    await expect(page.locator('[data-place="manchester"]')).toBeVisible();
    await btn.click();
    await expect(btn).toHaveText('11 more');
    await expect(page.locator('[data-place="manchester"]')).toBeHidden();
    // Two places is too few to fold
    await expect(page.locator('.fold-btn[aria-controls="list-canada"]')).toBeHidden();
    await expect(page.locator('[data-place="montreal"]')).toBeVisible();
  });

  test('the compass chip and a jump link open a folded group before going there', async ({ page }) => {
    await open(page);
    const btn = page.locator('.fold-btn[aria-controls="list-long-haul"]');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-place="peru"]')).toBeHidden();
    await page.locator('.compass-node[data-node-id="peru"]').focus();
    await expect(page.locator('#telemetry')).toContainText('Peru');
    await page.locator('#telemetry').click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-place="peru"]')).toBeInViewport();

    await page.locator('#jump a[href="#sec-africa"]').click();
    await expect(page.locator('#sec-africa h2')).toBeInViewport();
    await expect(page.locator('.fold-btn[aria-controls="list-africa"]')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-place="egypt"]')).toBeVisible();
  });

  test('pick one for me points the compass somewhere new, and the chip jumps there', async ({ page }) => {
    await open(page);
    const chip = page.locator('#telemetry');
    await expect(chip).toContainText('Vancouver');
    await page.getByRole('button', { name: 'Pick another' }).click();
    await expect(chip).not.toContainText('Vancouver');
    const id = await page.locator('.compass-node.is-active').getAttribute('data-node-id');
    await chip.click();
    // The first is where it's written up. Somewhere I'd go again is on the suitcase too.
    await expect(page.locator(`[data-place="${id}"]`).first()).toBeInViewport();
  });

  test('Pick one for me at the top goes down to the compass and picks there', async ({ page }) => {
    await open(page);
    const chip = page.locator('#telemetry');
    await expect(chip).toContainText('Vancouver');
    await page.getByRole('link', { name: 'Pick one for me' }).click();
    await expect(page.locator('.compass-stage')).toBeInViewport();
    await expect(chip).not.toContainText('Vancouver');
    await expect(page.locator('#compass-status')).toContainText('Picked');
    await expect(page.locator('#spin-btn')).toBeFocused();
  });

  test('on a phone the first tap on a dot picks it and the second goes there; a mouse goes on the first click', async ({ page }, testInfo) => {
    await open(page);
    const node = page.locator('.compass-node[data-node-id="kenya"]');
    const chip = page.locator('#telemetry');
    await page.locator('.compass-stage').scrollIntoViewIfNeeded();
    if (isMobile(testInfo)) {
      await node.tap();
      await expect(chip).toContainText('Kenya');
      await expect(chip).toHaveClass(/is-picked/);
      await expect(page.locator('[data-place="kenya"]')).not.toBeInViewport();
      await node.tap();
    } else {
      await node.click();
    }
    await expect(page.locator('[data-place="kenya"]')).toBeInViewport();
  });

  test('the distance rings are labeled where those distances really fall', async ({ page }) => {
    await open(page);
    await expect(page.locator('.compass-ring-label')).toHaveText(['200 mi', '1,000 mi', '5,000 mi']);
    await expect(page.locator('.compass-ring-label').first()).toBeVisible();
    // A dot sits nearer the middle than the 200 mi ring only if the place is under 200 miles away
    const r200 = Number(await page.locator('.compass-ring.dashed').first().getAttribute('r'));
    const yvr = page.locator('.compass-node[data-node-id="vancouver"] .node-dot');
    const [cx, cy] = [Number(await yvr.getAttribute('cx')), Number(await yvr.getAttribute('cy'))];
    expect(Math.hypot(cx - 190, cy - 190)).toBeLessThan(r200);
  });

  test('the compass is one Tab stop: arrow keys go round the dial and Enter goes to the place', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'keyboard');
    await open(page);
    const svg = page.locator('.compass-svg');
    await expect(svg).toHaveAttribute('role', 'group');
    await expect(page.locator('.compass-node[tabindex="0"]')).toHaveCount(1);
    const first = page.locator('.compass-node[tabindex="0"]');
    await expect(first).toHaveAttribute('data-node-id', 'vancouver');
    await first.focus();
    await page.keyboard.press('ArrowRight');
    const next = page.locator('.compass-node.is-active');
    const id = await next.getAttribute('data-node-id');
    expect(id).not.toBe('vancouver');
    await expect(next).toBeFocused();
    await expect(page.locator('.compass-node[tabindex="0"]')).toHaveCount(1);
    // The picked code is drawn once, on top of every dot
    const name = await page.locator('#compass-active-label').textContent();
    expect(name.length).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    await expect(page.locator(`[data-place="${id}"]`)).toBeInViewport();
  });

  // A stand-in for Spotify's player frame. It says it is ready, then answers play and pause
  // the way the real one does, and tells the page which commands it heard.
  const fakeSpotify = (page) => page.route('https://open.spotify.com/**', (r) => r.fulfill({
    status: 200,
    contentType: 'text/html',
    body: `<script>
      parent.postMessage({ type: 'ready' }, '*');
      addEventListener('message', (e) => {
        const c = e.data && e.data.command;
        parent.postMessage({ type: 'heard', command: c }, '*');
        if (c === 'play' || c === 'pause') parent.postMessage({ type: 'playback_update', payload: { isPaused: c === 'pause', position: 1200 } }, '*');
      });
    </script>`,
  }));
  const heard = (page) => page.addInitScript(() => {
    window.__heard = [];
    addEventListener('message', (e) => {
      if (e.data?.type !== 'heard') return;
      const f = [...document.querySelectorAll('.rec-embed iframe')].find((x) => x.contentWindow === e.source);
      window.__heard.push(`${f?.src.match(/track\/(\w+)/)[1]} ${e.data.command}`);
    });
  });

  test('the Bahamas and Vienna records play my favorite songs with one tap, one at a time, and the pass closes', async ({ page }) => {
    await fakeSpotify(page);
    await heard(page);
    await open(page);
    const said = () => page.evaluate(() => window.__heard);
    const bahamas = page.getByRole('button', { name: /Play Bahamas by Young Jonn/ });
    await bahamas.scrollIntoViewIfNeeded();
    await bahamas.click();
    await expect(bahamas).toHaveAttribute('aria-pressed', 'true');
    const pass = page.locator('.rec-ticket');
    await expect(pass).toHaveClass(/open/);
    await expect(pass.locator('.rec-player')).toHaveAttribute('data-state', 'playing');
    await expect(pass.locator('.rec-stub .rec-to')).toHaveText('NAS');
    await expect(pass.locator('.rec-where')).toHaveText('The Bahamas');
    await expect(pass.locator('iframe:not([hidden])')).toHaveAttribute('src', /open\.spotify\.com\/embed\/track\/75c5cm8y5Fzb6aTZM3MOpN/);
    await expect.poll(said).toContain('75c5cm8y5Fzb6aTZM3MOpN play');

    const vienna = page.getByRole('button', { name: /Play Vienna by Billy Joel ?, my second favorite song ever/ });
    await vienna.scrollIntoViewIfNeeded();
    await vienna.click();
    await expect(vienna).toHaveAttribute('aria-pressed', 'true');
    await expect(bahamas).toHaveAttribute('aria-pressed', 'false');
    const player = pass.locator('iframe:not([hidden])');
    await expect(player).toHaveCount(1);
    await expect(player).toHaveAttribute('src', /open\.spotify\.com\/embed\/track\/7gREIuHognJFspylIDJ94p/);
    await expect(player).toHaveAttribute('title', 'Vienna by Billy Joel on Spotify');
    await expect(pass.locator('.rec-stub .rec-to')).toHaveText('VIE');
    await expect(pass.locator('.rec-where')).toHaveText('Vienna');
    await expect.poll(said).toEqual(expect.arrayContaining(['75c5cm8y5Fzb6aTZM3MOpN pause', '7gREIuHognJFspylIDJ94p play']));

    await page.getByRole('button', { name: 'Close the player' }).click();
    await expect(vienna).toHaveAttribute('aria-pressed', 'false');
    await expect(pass).not.toHaveClass(/open/);
    await expect.poll(said).toContain('7gREIuHognJFspylIDJ94p pause');
  });

  test('if Spotify never answers, the pass links to the song instead', async ({ page }) => {
    await page.route('https://open.spotify.com/**', (r) => r.abort());
    await open(page);
    const vienna = page.getByRole('button', { name: /Play Vienna by Billy Joel/ });
    await vienna.scrollIntoViewIfNeeded();
    await vienna.click();
    const out = page.locator('.rec-ticket .rec-out');
    await expect(out).toBeVisible({ timeout: 12_000 });
    await expect(out).toHaveText('Open in Spotify');
    await expect(out).toHaveAttribute('href', 'https://open.spotify.com/track/7gREIuHognJFspylIDJ94p');
  });

  test('Vancouver draws the ride there: its own row, a button that pauses and plays it, and a still picture with reduced motion', async ({ page }, testInfo) => {
    await open(page);
    const card = page.locator('[data-place="vancouver"]');
    await expect(card.locator('.place-code')).toContainText('184 mi by bike');
    const ride = card.locator('#ride .ride-btn');
    await expect(ride).toHaveAccessibleDescription(/Seattle to Vancouver by bike, 184 miles\. Day one ends in Bellingham/);
    if (!isMobile(testInfo)) {
      // On a wide screen the ride gets the whole row, Bellingham does not squeeze in beside it
      const [v, b] = await Promise.all(['vancouver', 'bellingham'].map((id) => page.locator(`[data-place="${id}"]`).boundingBox()));
      expect(b.y).toBeGreaterThan(v.y + v.height - 1);
    }
    await card.scrollIntoViewIfNeeded();
    await expect(ride).toHaveAttribute('aria-label', 'Pause the ride');
    await ride.click();
    await expect(ride).toHaveAttribute('aria-label', 'Play the ride');
    await ride.press('Enter');
    await expect(ride).toHaveAttribute('aria-label', 'Pause the ride');
    await expect(card.locator('.ride-day')).toHaveText('Day 1');
    await expect(card.locator('.ride-place')).toHaveText('Seattle');

    // Asking for less motion partway stops it on a still picture of the finish
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const still = page.locator('#ride [role="img"]');
    await expect(still).toHaveAttribute('aria-label', /^Seattle to Vancouver by bike, 184 miles/);
    await expect(page.locator('#ride button')).toHaveCount(0);
    await expect(page.locator('#ride .r-miles')).toHaveText('184 mi');
    await expect(page.locator('#ride .ride-place')).toHaveText('Vancouver');
  });

  test('the ride goes through every place in order, crosses the border on day two and can be ridden again', async ({ page }) => {
    // The whole ride in Safari takes GitHub's machines a minute on a slow day
    test.setTimeout(150_000);
    // Every frame counts as a tenth of a second, so the 65 seconds go by quickly
    await page.addInitScript(() => {
      const real = window.requestAnimationFrame.bind(window);
      let t = 0;
      window.requestAnimationFrame = (f) => real(() => f((t += 100)));
    });
    await open(page);
    const card = page.locator('[data-place="vancouver"]');
    const ride = card.locator('.ride-btn');
    await page.evaluate(() => {
      const seen = (window.seenOnRide = []);
      const place = document.querySelector('.ride-place'), day = document.querySelector('.ride-day');
      const note = () => { const s = `${day.textContent} ${place.textContent}`; if (seen.at(-1) !== s) seen.push(s); };
      note();
      new MutationObserver(note).observe(document.querySelector('.ride-axis'), { childList: true, characterData: true, subtree: true });
    });
    await ride.scrollIntoViewIfNeeded();
    await expect(ride).toHaveAttribute('aria-label', 'Ride again', { timeout: 110_000 });
    expect(await page.evaluate(() => window.seenOnRide)).toEqual([
      'Day 1 Seattle', 'Day 1 Lake Washington', 'Day 1 Snohomish', 'Day 1 Centennial Trail', 'Day 1 Skagit Valley', 'Day 1 Chuckanut Drive', 'Day 1 Bellingham',
      'Day 2 Bellingham', 'Day 2 Whatcom County', 'Day 2 Drayton Harbor', 'Day 2 Peace Arch', 'Day 2 White Rock', 'Day 2 Fraser River', 'Day 2 Vancouver',
    ]);
    await expect(card.locator('.r-miles')).toHaveText('184 mi');
    await ride.click();
    await expect(ride).toHaveAttribute('aria-label', 'Pause the ride');
    await expect(card.locator('.ride-day')).toHaveText('Day 1');
  });

  test('the ride fits its card at any text size', async ({ page }) => {
    await open(page);
    for (const size of ['16px', '24px', '32px']) {
      await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
      await expect.poll(() => page.evaluate(() => {
        const card = document.querySelector('[data-place="vancouver"]').getBoundingClientRect(), ride = document.querySelector('#ride .ride-btn').getBoundingClientRect();
        return ride.left >= card.left - 1 && ride.right <= Math.min(card.right, innerWidth) + 1;
      }), size).toBe(true);
    }
  });

  test('if the places cannot load, the page says so', async ({ page }) => {
    await page.route('**/data/places.json', (r) => r.fulfill({ status: 503, body: 'down' }));
    await open(page);
    await expect(page.locator('#places-status')).toContainText('Could not load the places');
    await expect(page.locator('#jump')).toBeHidden();
  });

  test('no horizontal scrolling at any width', async ({ page }, testInfo) => {
    test.skip(isMobile(testInfo), 'desktop resizes cover the widths');
    await open(page);
    for (const width of [320, 390, 640, 641, 900, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(80);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test('the bucket list links here', async ({ page }) => {
    await load(page);
    const link = page.locator('#bucketlist .placesLink');
    await expect(link).toHaveText('Places to go');
    await link.scrollIntoViewIfNeeded();
    await expect.poll(() => link.locator('img').evaluateAll((a) => a.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
    await link.click();
    await expect(page).toHaveURL(/\/places$/);
    await expect(page.locator('h1')).toHaveText('Places to go');
  });
});

// ─── Security headers ───

test('security headers: the page, terminal, guestbook and poster run without a single policy violation', async ({ page }) => {
  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await mockGuestbook(page, { notes: [{ name: 'Ada', message: 'hi', createdAt: '2026-01-01T00:00:00Z' }] });
  await page.route('**/api/weather', (r) => r.fulfill({ json: { code: 113, desc: 'Sunny', f: 55, c: 13, windDir: 'NW', windMph: 5, humidity: 70 } }));
  await page.route('**/api/xkcd', (r) => r.fulfill({ json: { num: 1, title: 'Barrel', alt: 'x', img: 'https://imgs.xkcd.com/comics/barrel.png' } }));
  await page.route('https://imgs.xkcd.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>' }));

  const [home] = await Promise.all([page.waitForResponse((r) => new URL(r.url()).pathname === '/'), load(page)]);
  const headers = home.headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');

  await run(page, 'weather');
  await expect(page.locator('#terminal-history')).toContainText('seattle, ');
  await run(page, 'curl xkcd');
  await expect(page.locator('.terminal-image')).toHaveJSProperty('complete', true);
  await run(page, 'guestbook');
  await expect(page.locator('#terminal-history')).toContainText('1 note.');
  await run(page, 'guestbook sign');
  await expect(page.locator('.editor-overlay')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(window.turnstile))).toBe(true);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  await page.goto('/');
  await page.locator('#races .share').click();
  await expect(page.locator('#poster .msg')).toHaveText(/px · PNG/, { timeout: 15_000 });
  expect(await page.evaluate(() => window.__violations)).toEqual([]);

  const missing = await page.goto('/no/such/page');
  expect(missing.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light/);
  expect(await page.evaluate(() => window.__violations)).toEqual([]);
});

// ─── Guestbook review page ───

// The page comes from the Worker with its real headers (the test server runs with an admin
// token and Access off, see playwright.config.mjs); only its API is mocked
test('review page: says when email alerts are paused and when the queue is full', async ({ page }) => {
  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const note = (i) => ({ id: `n${i}`, name: `n${i}`, message: 'm', createdAt: '2026-01-01T00:00:00Z' });
  let state;
  await page.route('**/api/guestbook/admin', (r) => r.fulfill({ json: {
    pending: Array.from({ length: state.waiting }, (_, i) => note(i)), approved: [], rejected: [],
    aiScreening: true, emailAlerts: true, alertsPaused: state.paused, queueFull: state.full,
  } }));
  const status = page.locator('#status');

  state = { waiting: 2, paused: false, full: false };
  const res = await page.goto('/admin/guestbook');
  expect(res.status(), 'a reused dev server needs .dev.vars from .dev.vars.example').toBe(200);
  const headers = res.headers();
  expect(headers['content-security-policy']).toMatch(/script-src 'self' .*'sha256-/);
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['cache-control']).toBe('no-store');
  expect(headers['x-frame-options']).toBe('DENY');
  await expect(status).toHaveText('2 waiting · AI screening on · email alerts on');

  state = { waiting: 7, paused: true, full: false };
  await page.reload();
  await expect(status).toHaveText('7 waiting · AI screening on · email alerts paused until you catch up');

  state = { waiting: 200, paused: true, full: true };
  await page.reload();
  await expect(status).toHaveText('200 waiting · AI screening on · email alerts paused until you catch up · queue full: new notes are turned away until you review some');
  expect(await page.evaluate(() => window.__violations)).toEqual([]);
});

// ─── Caching ───

test('browsers keep fonts, pictures and bundles for good, and check pages and data on every visit', async ({ page }) => {
  const cache = async (path) => {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
    return res.headers();
  };
  // Bundled scripts and styles are named after their content, so they're kept for good too
  const home = await (await page.request.get('/')).text();
  const bundled = [...home.matchAll(/(?:src|href)="(\/assets\/[\w-]+\.(?:js|css))"/g)].map((m) => m[1]);
  expect(bundled.length).toBeGreaterThanOrEqual(3);
  for (const path of ['/fonts/caveat-500.woff2', '/img/me-480.avif', '/img/thumbs/240/next-books-code.webp', ...bundled]) {
    expect((await cache(path))['cache-control'], path).toBe('public, max-age=31536000, immutable');
  }
  for (const path of ['/base.css', '/places.css', '/js/main.js', '/js/terminal/index.js', '/data/places.json']) {
    expect((await cache(path))['cache-control'], path).toBe('public, max-age=0, must-revalidate');
  }
  // Pages are asked for again on every visit, and keep their security headers
  for (const path of ['/', '/places', '/favorites', '/connect']) {
    const headers = await cache(path);
    expect(headers['cache-control'], path).toBe('public, max-age=0, must-revalidate');
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['strict-transport-security'], path).toBe('max-age=31536000; includeSubDomains');
  }
});

test('terminal: about prints the short bio, and project lena works', async ({ page }) => {
  await page.goto('/');
  expect(await run(page, 'about')).toContain('software engineer at microsoft security in seattle');
  expect(await run(page, 'project lena')).toContain('Keeps schools learning on a weak connection. AI grades, teachers decide.');
  expect(await run(page, 'sudo hire-me')).not.toMatch(/now:|school:/);
});

test('section headings carry a # link that copies the address', async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || isMobile(testInfo), 'clipboard permissions are a Chromium feature');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await load(page);
  for (const id of ['projects', 'notebook', 'lately', 'races', 'bucketlist', 'connect']) {
    await expect(page.locator(`a.hlink[href="#${id}"]`)).toHaveCount(1);
  }
  const link = page.locator('a.hlink[href="#races"]');
  await expect(link).toHaveAttribute('aria-label', /^Copy a link to /);
  await link.scrollIntoViewIfNeeded();
  await link.click();
  await expect(page).toHaveURL(/#races$/);
  await expect(page.locator('a.hlink[href="#races"] + .hcopied')).toHaveText('link copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/#races$/);
});

test('a two-line heading keeps its # on the last line, not a line of its own', async ({ page }) => {
  const cases = [
    ['#connect .hangout h2', [390, 440, 1280]],
    ['.raceintro h2', [320, 390, 440]],
  ];
  for (const [heading, widths] of cases) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await load(page);
      const fit = await page.locator(heading).evaluate((h2) => {
        const link = h2.querySelector('.hlink').getBoundingClientRect();
        const text = document.createRange();
        text.setStartBefore(h2.firstChild);
        text.setEndBefore(h2.querySelector('.hlink'));
        const tops = [...new Set([...text.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4)))];
        const last = [...text.getClientRects()].filter((r) => r.width > 1).at(-1);
        return { lines: tops.length, beside: link.top < last.bottom && link.bottom > last.top && link.left >= last.right - 1 };
      });
      expect(fit, `${heading} at ${width}px`).toEqual({ lines: 2, beside: true });
    }
  }
});

test('old #writing and #currently links land on #notebook and #lately', async ({ page }) => {
  await load(page, '/#writing');
  await expect(page).toHaveURL(/#notebook$/);
  await expect(page.locator('#notebook')).toBeInViewport();
  await page.evaluate(() => { location.hash = 'currently'; });
  await expect(page).toHaveURL(/#lately$/);
  await expect(page.locator('#lately')).toBeInViewport();
});

test('places: the coast map shows no stop names until it can put them in their places', async ({ page }) => {
  let release;
  const gate = new Promise((done) => { release = done; });
  await page.route('**/data/pch-map.json', async (route) => { await gate; await route.continue(); });
  await page.goto('/places');
  const names = page.locator('.atlas .target');
  await expect(names.first()).toBeAttached();
  await page.locator('.atlas').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await expect(names.first()).toBeHidden();
  release();
  await expect(names.first()).toBeVisible();
  const tops = await names.evaluateAll((all) => new Set(all.map((n) => Math.round(n.getBoundingClientRect().top))).size);
  expect(tops).toBeGreaterThan(5);
});

test('plan: arrows on a book link change the month and keep keyboard focus', async ({ page }) => {
  await page.goto('/plan#2027-01');
  const link = page.locator('#schedule a[href]').first();
  await link.focus();
  const before = await page.locator('.stop[aria-pressed=true]').textContent();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.stop[aria-pressed=true]')).not.toHaveText(before);
  expect(await page.evaluate(() => document.activeElement?.matches('.stop[aria-pressed=true]'))).toBe(true);
});

test('connect: the tabs fit on desktop, so scrolling never cuts off the first one', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/connect');
  const tabs = page.locator('#jump .tabs');
  await expect(tabs.locator('a').first()).toHaveText('Race');
  expect(await tabs.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await page.locator('#talk').scrollIntoViewIfNeeded();
  await expect(tabs.locator('a').first()).not.toHaveAttribute('aria-current');
  expect(await tabs.evaluate((el) => el.scrollLeft)).toBe(0);
});

test('connect: the race row counts the races left and a pick changes the bib', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2027-03-10T12:00:00-08:00'));
  await page.goto('/connect');
  // Chilly Hilly is done by March 10, so 12 of the 13 races are left
  await expect(page.locator('#race-count')).toHaveText('12 races');
  await expect(page.locator('#race .copy p')).toHaveText('I have 12 races coming up in 2027. Pick one and I’ll see you at the start.');
  const picks = page.locator('#race-strip button');
  await expect(picks).toHaveCount(3);
  await expect(picks.first()).toHaveAttribute('aria-pressed', 'true');
  await picks.nth(1).click();
  await expect(picks.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#race-name')).toHaveText(/McClinchy/);
  await expect(page.locator('.page-footer a').first()).toHaveText('Back to mubbie.dev');
  expect(errors).toEqual([]);
});

test('connect: the race card draws each race’s own hills, with the countdown along them', async ({ page }) => {
  const real = await (await page.request.get('/data/races-2027.json')).json();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/data/races-2027.json', (route) => route.fulfill({ json: [real[0], real[2], { date: '2027-04-26', name: 'Somewhere New', location: 'Seattle', distance: '10 mi' }] }));
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00-08:00'));
  await page.goto('/connect');
  const road = page.locator('#road');
  const line = () => road.locator('.ahead').getAttribute('d');
  // How far across the road the dot is, from its start to the flag
  const across = () => road.evaluate((el) => {
    const mid = (part) => { const r = el.querySelector(part).getBoundingClientRect(); return r.left + r.width / 2; };
    return (mid('.rider') - mid('.start')) / (el.querySelector('.flag').getBoundingClientRect().left - mid('.start'));
  });
  const picks = page.locator('#race-strip button');
  await expect(picks).toHaveCount(3);
  await expect(page.locator('#race-meta')).toHaveText(/33 mi · 2,181 ft up/);
  // 60 of the last 120 days are left, so it's halfway
  await expect.poll(across).toBeGreaterThan(0.47);
  expect(await across()).toBeLessThan(0.53);
  const chilly = await line();
  const height = () => page.locator('.bib').evaluate((el) => Math.round(el.getBoundingClientRect().height));
  const tall = await height();
  await picks.nth(1).click();
  await expect(page.locator('#race-meta')).toHaveText(/4,721 ft up/);
  expect(await line()).not.toBe(chilly);
  expect(Math.abs(await height() - tall)).toBeLessThanOrEqual(1);
  // One without a course gets a level road and no climb
  await picks.nth(2).click();
  await expect(page.locator('#race-meta')).not.toHaveText(/ft up/);
  await expect(road.locator('.ground')).toHaveAttribute('d', '');
  expect(await road.locator('.ahead').evaluate((el) => el.getBBox().height)).toBeLessThan(1);
  // On the day it's at the flag
  await page.clock.setFixedTime(new Date('2027-02-28T12:00:00-08:00'));
  await page.reload();
  await expect(page.locator('#race-days-word')).toHaveText('race day');
  await expect.poll(across).toBeGreaterThan(0.97);
});

test('connect: picking a race rides in from the start again, unless less motion is wanted', async ({ page }) => {
  await page.goto('/connect');
  const dot = page.locator('#road .rider');
  const rides = () => dot.evaluate((el) => el.getAnimations().length);
  const picks = page.locator('#race-strip button');
  await picks.first().scrollIntoViewIfNeeded();
  await expect(page.locator('.bib')).toHaveClass(/played/);
  await expect.poll(rides, { timeout: 8000 }).toBe(0);
  await picks.nth(1).click();
  expect(await rides()).toBe(1);
  // A second pick part way starts over, and it still stops at its place
  await picks.nth(2).click();
  expect(await rides()).toBe(1);
  await expect.poll(rides, { timeout: 8000 }).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await picks.first().click();
  expect(await rides()).toBe(0);
});

test('connect: if the race list won’t load, the next race still has its hills', async ({ page }) => {
  await page.route('**/data/races-2027.json', (route) => route.abort());
  await page.goto('/connect');
  await expect(page.locator('#race-strip')).toBeHidden();
  await expect(page.locator('#race-name')).toHaveText('Chilly Hilly');
  await expect(page.locator('#road .ahead')).toHaveAttribute('d', /^M6 /);
});

test('connect: the photos fan out, and a tap, a swipe or an arrow key turns them', async ({ page }, testInfo) => {
  // A Tuesday: on Fridays the coffee cup is in front, and it has its own test
  await page.clock.setFixedTime(new Date('2027-01-05T20:00:00Z'));
  await page.goto('/connect');
  const deck = page.locator('#deck');
  const cards = deck.locator('button');
  const mid = deck.locator('[data-at="0"] img');
  const phone = isMobile(testInfo);
  await deck.scrollIntoViewIfNeeded();
  await expect(deck).toHaveClass(/played/);
  await expect(cards).toHaveCount(11);
  await expect(mid).toHaveAttribute('alt', /beret/);
  // Every photo loads
  await expect.poll(() => deck.locator('img').evaluateAll((els) => els.every((el) => el.complete && el.naturalWidth === 464))).toBe(true);

  // A tap brings a photo to the middle, and the middle one makes way for the next
  // The edge that shows, clear of the photo in front of it
  const next = await deck.locator('[data-at="1"]').boundingBox();
  const spot = [next.x + next.width * 0.78, next.y + next.height * 0.4];
  if (phone) await page.touchscreen.tap(...spot);
  else await page.mouse.click(...spot);
  await expect(mid).toHaveAttribute('alt', /Rainier/);
  await deck.locator('[data-at="0"]').click();
  await expect(mid).toHaveAttribute('alt', /skydiving/);
  await expect(deck.locator('[aria-current="true"]')).toHaveCount(1);

  // Arrow keys go both ways and round the ends, and focus follows
  await deck.locator('[data-at="0"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(mid).toHaveAttribute('alt', /pink shorts/);
  await page.keyboard.press('ArrowRight');
  await expect(mid).toHaveAttribute('alt', /swimming pool/);
  await expect(deck.locator('[data-at="0"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(mid).toHaveAttribute('alt', /pink shorts/);
  // Enter keeps going round, one photo at a time
  await page.keyboard.press('Enter');
  await expect(mid).toHaveAttribute('alt', /swimming pool/);
  await page.keyboard.press('Enter');
  await expect(mid).toHaveAttribute('alt', /great smile/);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(mid).toHaveAttribute('alt', /pink shorts/);

  // A drag to the left brings in the next one, and letting go isn't a tap
  const at = await deck.locator('[data-at="0"]').boundingBox();
  const y = at.y + at.height / 2;
  await page.mouse.move(at.x + at.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width * 0.1, y, { steps: 6 });
  await page.mouse.up();
  await expect(mid).toHaveAttribute('alt', /swimming pool/);

  // A small drag that turns nothing isn't a tap either
  await page.mouse.move(at.x + at.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 + 12, y, { steps: 3 });
  await page.mouse.up();
  await expect(mid).toHaveAttribute('alt', /swimming pool/);
  // A short flick to the right goes back one, and forward again to the left
  for (const [by, alt] of [[30, /pink shorts/], [-30, /swimming pool/]]) {
    await page.mouse.move(at.x + at.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width / 2 + by, y, { steps: 4 });
    await page.mouse.up();
    await expect(mid).toHaveAttribute('alt', alt);
  }
  // Held-down arrow keys outrun the animation, and focus still follows
  expect(await deck.evaluate((el) => {
    const middle = () => el.querySelector('[data-at="0"]');
    middle().focus();
    return [...el.children].every(() => {
      middle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      return document.activeElement === middle();
    });
  })).toBe(true);
  // One Tab stop, then the links
  await expect(deck.locator('button:not([tabindex="-1"])')).toHaveCount(1);
  await expect(deck.locator('[data-at="0"]')).not.toHaveAttribute('tabindex', '-1');

  // Seven show, or five on a phone, and the rest are out of reach. Nothing makes the page wider
  await expect.poll(() => cards.evaluateAll((els) => els.filter((el) => getComputedStyle(el).visibility === 'visible').length)).toBe(phone ? 5 : 7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator('#keep-up .elsewhere a')).toHaveText(['Instagram', 'Threads', 'X', 'LinkedIn']);
});

// One shared fan: three things, the middle one in front, all of them moving on hover
test('every fan link has the same angles, order and hover', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const read = (link) => link.locator('.fan > *').evaluateAll((els) => els.map((el) => {
    const s = getComputedStyle(el);
    return `${s.transform} ${s.zIndex}`;
  }));
  const links = await page.locator('.shelfLink:has(.fan)').all();
  expect(links).toHaveLength(5);
  const rest = await read(links[0]);
  expect(rest).toHaveLength(3);
  expect(rest.map((s) => s.split(' ').pop())).toEqual(['auto', '1', 'auto']);
  for (const link of links) expect(await read(link)).toEqual(rest);
  if (isMobile(testInfo)) return;
  await links[0].hover();
  const spread = await read(links[0]);
  spread.forEach((s, i) => expect(s).not.toBe(rest[i]));
  for (const link of links) {
    await link.hover();
    expect(await read(link)).toEqual(spread);
  }
});

// ─── Small fixes from the December 2026 review ───

test('a missing picture or bundle is a 404 no browser keeps', async ({ page }) => {
  for (const path of ['/img/connect/not-there.webp', '/assets/not-there.js', '/fonts/not-there.woff2', '/not-there']) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(404);
    expect(res.headers()['cache-control'], path).toBe('public, max-age=0, must-revalidate');
    expect(res.headers()['x-frame-options'], path).toBe('DENY');
    expect(await res.text(), path).toContain('<title>404');
  }
});

test('connect: "See all the races" lands on the open list', async ({ page }) => {
  await page.goto('/connect');
  await page.getByRole('link', { name: 'See all the races' }).click();
  await expect(page).toHaveURL(/\/#allEvents$/);
  await expect(page.locator('#allEvents')).toHaveAttribute('open', '');
  await expect(page.locator('#allEvents .entry').first()).toBeInViewport();
  // Home on its own keeps the list closed
  await page.goto('/connect');
  await page.goto('/#races');
  await expect(page.locator('#allEvents summary')).toContainText(/events in/i);
  await expect(page.locator('#allEvents')).not.toHaveAttribute('open');
});

test('terminal: race next says TBA until the date is set', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-08T12:00:00-07:00'));
  await page.goto('/');
  await run(page, 'race next');
  const out = page.locator('#terminal-history');
  await expect(out).toContainText('Volunteer Park Criterium');
  await expect(out).toContainText('Jun TBA');
  await expect(out).not.toContainText('Jun 12');
});

test('lena: a stamp is only read out once you approve it', async ({ page }) => {
  await page.goto('/lena');
  const papers = page.locator('.desk .papers');
  await page.getByRole('button', { name: 'Who hasn’t handed in?' }).click();
  await expect(page.locator('.desk .action')).toHaveText('Remind them');
  expect(await papers.ariaSnapshot()).not.toContain('sent');
  await page.locator('.desk .action').click();
  await expect(page.locator('.paper.ok')).toHaveCount(3);
  await expect.poll(() => papers.ariaSnapshot()).toContain('sent');
  await page.getByRole('button', { name: 'Grade Essay 2 for me' }).click();
  await expect(page.locator('.desk .action')).toHaveText('Approve 2');
  await expect.poll(() => papers.ariaSnapshot()).toContain('is this slang ok?');
  await page.locator('.desk .action').click();
  await page.getByRole('button', { name: 'Slang’s fine' }).click();
  await expect.poll(() => papers.ariaSnapshot()).not.toContain('is this slang ok?');
});

test('places: the compass says a road trip’s driving distance', async ({ page }) => {
  await page.goto('/places');
  const trip = page.locator('.compass-node[data-node-id="boston-seattle"]');
  await expect(trip).toHaveAttribute('aria-label', 'Boston to Seattle, about 3,260 miles by road, east of Seattle');
});

// ─── What the December 2026 review found ───

test('guestbook: a held or doubled copy shortcut never sends a note; two presses do', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  // As on Windows, where Ctrl+C is copy
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'platform', { get: () => 'Win32' }));
  const sent = [];
  await mockGuestbook(page, { onPost: (b) => sent.push(b) });
  await load(page);
  await run(page, 'guestbook sign');
  const buffer = page.locator('.editor-buffer');
  await expect(buffer).toBeFocused();
  await buffer.fill('Name: Ada\nMessage:\nHello there');
  await page.waitForTimeout(150);
  // Copying selected text twice is just copying
  await buffer.evaluate((el) => el.setSelectionRange(0, 4));
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+c');
  await expect(page.locator('.editor-echo')).not.toHaveText(/C-c-/);
  expect(sent).toEqual([]);
  // C held down arms the chord once and stops there
  await buffer.evaluate((el) => el.setSelectionRange(4, 4));
  await page.keyboard.down('Control');
  for (let i = 0; i < 5; i++) await page.keyboard.down('c');
  await page.keyboard.up('c');
  await page.waitForTimeout(200);
  expect(sent).toEqual([]);
  await page.keyboard.press('c');
  await page.keyboard.up('Control');
  await expect.poll(() => sent.length).toBe(1);
});

test('guestbook: closed before its answer comes, the editor stays away', async ({ page }) => {
  let answer;
  await mockGuestbook(page);
  await page.route('**/api/guestbook/config', async (r) => {
    await new Promise((resolve) => { answer = resolve; });
    await r.fulfill({ json: { open: true, siteKey: 'test-site-key' } });
  });
  await load(page);
  for (const cmd of ['guestbook sign', 'emacs guestbook']) {
    answer = null;
    await run(page, cmd);
    await expect.poll(() => Boolean(answer)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('#shade')).toBeHidden();
    answer();
    await page.waitForTimeout(300);
    await expect(page.locator('.editor-overlay')).toHaveCount(0);
    // Asked once per page, so the second way in starts over
    await page.reload();
    await expect(page.locator('.writing-item').first()).toBeVisible();
  }
});

test('guestbook: after a lost answer the next try has a new bot check', async ({ page }) => {
  await mockGuestbook(page);
  const tokens = [];
  await page.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: 'let n = 0, options; window.turnstile = { render(el, o) { options = o; return 1; }, execute() { setTimeout(() => options.callback("token-" + ++n), 50); }, reset() {}, remove() {} };',
  }));
  await page.route('**/api/guestbook', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: [] });
    tokens.push(r.request().postDataJSON().token);
    return tokens.length === 1 ? r.abort() : r.fulfill({ json: { ok: true, message: 'Thanks.' } });
  });
  await load(page);
  await run(page, 'guestbook sign');
  await page.locator('.editor-buffer').fill('Name: Ada\nMessage:\nHello there');
  const send = page.locator('.editor-overlay').getByRole('button', { name: /send/i });
  await send.click();
  await expect(page.locator('.editor-echo')).toContainText('Couldn’t reach the server');
  await expect(page.locator('.editor-buffer')).toHaveValue(/Hello there/);
  await send.click();
  await expect.poll(() => tokens).toEqual(['token-1', 'token-2']);
});

test('emacs: Tab in M-x lists what fits and keeps the prompt', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'hardware keyboard');
  await load(page);
  await run(page, 'emacs');
  await page.locator('.editor-buffer').press('Alt+x');
  const input = page.locator('.editor-mini-input');
  await expect(input).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.editor-echo')).toContainText('Possible completions: doctor');
  await expect(input).toBeFocused();
  await page.keyboard.type('doc');
  await expect(page.locator('.editor-echo')).not.toContainText('Possible completions');
  await page.keyboard.press('Tab');
  await expect(input).toHaveValue('doctor');
  await page.keyboard.press('Enter');
  await expect(page.locator('.editor-mode-line')).toContainText('*doctor*');
});

test('footer: the year is Seattle’s, wherever you are', async ({ browser }) => {
  for (const [timezoneId, at, year] of [
    ['Pacific/Honolulu', '2027-01-01T08:01:00Z', '2027'], ['Pacific/Honolulu', '2027-01-01T09:00:00Z', '2027'],
    ['Asia/Tokyo', '2026-12-31T20:00:00Z', '2026'],
  ]) {
    const context = await browser.newContext({ timezoneId });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(at));
    await page.goto('/');
    await expect(page.locator('#credit .year')).toHaveText(year);
    await context.close();
  }
});

test('skyline: the midnight still lights the steel and its reflection on separate layers', async ({ page }) => {
  await page.goto('/');
  const [leg, deck, glints] = await page.evaluate(async () => {
    const [{ createBay }, { live, read }, needle] = await Promise.all([import('/js/waterfront.js'), import('/js/climate.js'), import('/js/needle.js')]);
    const canvas = () => Object.assign(document.createElement('canvas'), { width: 520, height: 128 });
    const bay = createBay(canvas()), split = Object.fromEntries(['sky', 'clouds', 'land', 'water', 'trees', 'path'].map((key) => [key, canvas()]));
    bay.size(520);
    bay.draw({ p: 3, moon: 0, moonUp: -2, dark: true, day: 1, outing: { sport: 'ride', friends: 0 }, still: true,
      midnight: Date.parse('2027-01-01T08:00:00Z'), show: 0, party: 1, needle, ...live(read({}), 40) }, 40, 0, split);
    const pink = (layer, x, y, w, h) => {
      const { data } = layer.getContext('2d').getImageData(x, y, w, h);
      let n = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > data[i + 1] + 70 && data[i + 2] > data[i + 1] + 30) n++;
      return n;
    };
    return [pink(split.land, 291, 63, 17, 24), pink(split.land, 290, 34, 19, 7), pink(split.water, 292, 88, 15, 21)];
  });
  expect(leg).toBeGreaterThan(50);
  expect(deck).toBeGreaterThan(50);
  expect(glints).toBeGreaterThan(10);
});

test('waterfront: no fireworks by day, even for ones still in the air when the tab was left', async ({ page }) => {
  await page.goto('/');
  const same = await page.evaluate(async () => {
    const [{ createBay }, { live, read }] = await Promise.all([import('/js/waterfront.js'), import('/js/climate.js')]);
    const canvas = document.createElement('canvas'), bay = createBay(canvas);
    bay.size(480);
    const s = { p: 3, moon: 0, moonUp: -2, dark: true, party: 1, outing: { sport: 'ride', friends: 0, race: false }, still: false, day: 1, ...live(read({}), 40) };
    const picture = () => canvas.getContext('2d').getImageData(0, 0, 480, 60).data.join();
    for (let i = 0; i < 40; i++) bay.draw(s, i, 1);
    // Back in the morning, with the show long over
    Object.assign(s, { p: 1, party: 0 });
    bay.draw(s, 40, 0);
    const after = picture();
    // Standing still clears any that are left, so if there were none, drawing again changes nothing
    s.still = true;
    bay.draw(s, 40, 0);
    return after === picture();
  });
  expect(same).toBe(true);
});

test('invite: pausing stops the typing mid-word, and it picks up where it was', async ({ page }) => {
  await load(page);
  const word = page.locator('#activity');
  await word.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  // Catch it part way through a change
  await page.evaluate(() => new Promise((done) => {
    const el = document.querySelector('#activity'), from = el.textContent;
    new MutationObserver((_, mo) => {
      if (from.length - el.textContent.length < 3) return;
      mo.disconnect();
      document.querySelector('.invite .hold').click();
      done();
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }));
  const paused = await word.textContent();
  await page.waitForTimeout(700);
  await expect(word).toHaveText(paused);
  await page.locator('.invite .hold').click();
  await page.mouse.move(0, 0);
  await expect(word).not.toHaveText(paused);
});

test('plan: turning the phone keeps the keyboard on its month', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/plan#2027-03');
  const march = page.locator('.stop[data-month="2027-03"]');
  await march.focus();
  await page.setViewportSize({ width: 400, height: 800 });
  await expect(page.locator('.leg')).toHaveCount(2);
  await expect(march).toBeFocused();
  await expect(march).toHaveAttribute('aria-pressed', 'true');
});

test('connect: asking for less motion part way finishes every scene', async ({ page }) => {
  await page.goto('/connect');
  await page.locator('#run-map').scrollIntoViewIfNeeded();
  await expect(page.locator('#run-map .map')).toHaveClass(/is-running/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#run-now')).toHaveText('back at REI');
  await expect(page.locator('#run-map .map')).not.toHaveClass(/is-running/);
  const view = page.locator('#run-map .view');
  const at = await view.getAttribute('style');
  await page.locator('#pitch').scrollIntoViewIfNeeded();
  await expect(page.locator('#score')).toHaveText('1');
  await expect(page.locator('#pitch .replay')).toBeHidden();
  await page.locator('#run-map').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  expect(await view.getAttribute('style')).toBe(at);
});

test('connect: leg day and the terminal are finished when you get there', async ({ page }) => {
  await page.goto('/connect');
  await expect(page.locator('.log [role="checkbox"]').first()).toBeEnabled();
  for (const box of await page.locator('.log [role="checkbox"]').all()) await expect(box).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#term-lines')).toContainText('To github.com:you/your-idea.git');
  await page.locator('.log').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  for (const card of ['.log', '.term']) {
    expect(await page.locator(card).evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.effect.target.closest('i, #term-lines')).length), card).toBe(0);
  }
});

test('connect: the dance steps keep going, and a tap pauses them', async ({ page }) => {
  await page.goto('/connect');
  const card = page.locator('.beat');
  const hold = card.locator('.hold');
  await card.locator('.count8').scrollIntoViewIfNeeded();
  await expect(card).toHaveClass(/played/);
  const steps = () => card.locator('.count8').evaluate((el) => el.getAnimations({ subtree: true }).map((a) => [a.playState, a.effect.getTiming().iterations]));
  expect(await steps()).toEqual(Array(8).fill(['running', Infinity]));
  await expect(hold).toHaveText('');
  await hold.click();
  await expect(hold).toHaveAttribute('aria-label', 'Carry on with the steps');
  expect((await steps()).every(([state]) => state === 'paused')).toBe(true);
  await hold.press('Enter');
  expect((await steps()).every(([state]) => state === 'running')).toBe(true);
  // Off screen they wait
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(card).toHaveClass(/away/);
  expect((await steps()).every(([state]) => state !== 'running')).toBe(true);
});

test('connect: with less motion the dance steps are still, with nothing to pause', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/connect');
  await page.locator('.beat').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await page.locator('.beat .count8').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(page.locator('.beat .hold')).toBeHidden();
});

test('connect: a click anywhere on the pitch plays the goal again', async ({ page }) => {
  await page.goto('/connect');
  const score = page.locator('#score');
  await page.locator('#pitch').scrollIntoViewIfNeeded();
  await expect(score).toHaveText('0');
  await expect(score).toHaveText('1', { timeout: 15000 });
  await expect(page.locator('#pitch .replay')).toHaveText('');
  await page.locator('#pitch .field').click({ position: { x: 12, y: 12 }, force: true });
  await expect(score).toHaveText('0');
  await expect(score).toHaveText('1', { timeout: 15000 });
});

test('connect: without the race list there’s no empty picker, and a race that’s been isn’t offered', async ({ page }) => {
  await page.route('**/data/races-2027.json', (r) => r.abort());
  await page.clock.setFixedTime(new Date('2027-02-28T20:00:00Z'));
  await page.goto('/connect');
  await expect(page.locator('#race-strip')).toBeHidden();
  await expect(page.locator('#race-name')).toHaveText('Chilly Hilly');
  await page.clock.setFixedTime(new Date('2027-10-04T20:00:00Z'));
  await page.reload();
  await expect(page.locator('#race')).toBeHidden();
  await expect(page.locator('.jump a[href="#race"]')).toBeHidden();
});

test('connect: left open past midnight, the race row moves on to the next race', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-01T07:58:00Z') });
  await page.goto('/connect');
  await expect(page.locator('#race-days-word')).toHaveText('race day');
  await expect(page.locator('#race-count')).toHaveText('13 races');
  await page.clock.runFor(3 * 60_000);
  await expect(page.locator('#race-count')).toHaveText('12 races');
  await expect(page.locator('#race-name')).toHaveText('Shamrock Half Marathon');
  await expect(page.locator('#race-strip button').first()).toContainText('Shamrock');
  await page.locator('#race-strip button').nth(1).click();
  await expect(page.locator('#race-name')).toHaveText('McClinchy Camano Classic');
});

test('places: the I-90 drive plays with only the top of it showing', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/places');
  const scene = page.locator('.hw-scene');
  await scene.scrollIntoViewIfNeeded();
  await expect(scene.locator('.hw-play')).toHaveAttribute('aria-label', 'Drive it');
  // About a quarter of the picture, and all of the controls under it
  await page.evaluate(() => { const r = document.querySelector('.hw-scene canvas').getBoundingClientRect(); scrollBy({ top: r.bottom - r.height * 0.24, behavior: 'instant' }); });
  await page.waitForTimeout(200);
  await scene.locator('.hw-play').evaluate((b) => b.click());
  const pos = () => scene.locator('.hw-track').evaluate((t) => parseFloat(t.style.getPropertyValue('--pos')));
  await expect.poll(pos).toBeGreaterThan(0);
  // Out of sight it waits
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(300);
  const at = await pos();
  await page.waitForTimeout(400);
  expect(await pos()).toBe(at);
});

test('places: trees on the drive go on past the edge of a tile', async ({ page }) => {
  await page.goto('/places');
  const cut = await page.evaluate(async () => {
    const { verge, country, light, keys } = await import('/js/road-signs.js');
    const { world } = await import('/js/ride-land.js');
    const out = {};
    for (const [name, paint] of Object.entries({ verge, country })) {
      out[name] = 0;
      const tiles = world(light, keys, { [name]: paint });
      const canvas = () => Object.assign(document.createElement('canvas'), { width: 256, height: 128 }).getContext('2d');
      // Every seam in the forests: the 256 pixels around it, from tiles split there and from tiles split elsewhere
      for (let n = -20; n < 0; n++) {
        const a = canvas(), b = canvas();
        tiles.lay(a, 256, name, 0, 1, 128 - n * 256);
        // The same stretch as one tile, painted through the same code half a tile along
        const whole = world(light, keys, { [name]: (box, L, R, ...rest) => { const half = 128; paint({ ...box, box: (x, ...r) => box.box(x + half, ...r), dot: (x, ...r) => box.dot(x + half, ...r), line: (x, y, u, ...r) => box.line(x + half, y, u + half, ...r), disc: (x, ...r) => box.disc(x + half, ...r), glow: (x, ...r) => box.glow(x + half, ...r), off: (x, w) => box.off(x + half, w) }, L - half, R - half, ...rest); } });
        whole.lay(b, 256, name, 0, 1, -n * 256);
        const p = a.getImageData(0, 0, 256, 128).data, q = b.getImageData(0, 0, 256, 128).data;
        for (let i = 3; i < p.length; i += 4) if (p[i] !== q[i]) out[name]++;
      }
    }
    return out;
  });
  expect(cut).toEqual({ verge: 0, country: 0 });
});

test('places: without motion, the end of the coast goes back to the start', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/places');
  const car = page.locator('.road-car');
  await car.scrollIntoViewIfNeeded();
  const here = page.locator('.readout strong').first();
  await expect(here).toHaveText('San Diego');
  await expect(car).toHaveAttribute('aria-label', 'Back to Seattle');
  await car.click();
  await expect(here).toHaveText('Seattle');
  await expect(car).toHaveAttribute('aria-label', 'Drive it');
  await car.click();
  await expect(here).toHaveText('San Diego');
});

test('favorites: a shelf whose covers failed to load says so, and opens on the next try', async ({ page }) => {
  let down = true;
  await page.route('**/data/favorites.json', (r) => (down ? r.abort() : r.continue()));
  await page.goto('/favorites');
  const shelf = page.locator('.shelf[data-shown]').first();
  const id = await shelf.getAttribute('id');
  const books = page.locator(`#${id}`);
  const n = Number(await books.getAttribute('data-n'));
  await books.locator('.all').click();
  await expect(books.getByRole('status')).toHaveText('Could not load the rest right now. Try again in a bit.');
  await expect(books.locator('.all')).toHaveText(`All ${n}`);
  await expect(books.locator('.all')).toHaveAttribute('aria-expanded', 'false');
  down = false;
  await books.locator('.all').click();
  await expect(books.locator('.all')).toHaveText('Fewer');
  await expect(books.locator('.cover')).toHaveCount(n);
  await expect(books.getByRole('status')).toHaveCount(0);
});

test('writing: an old list never takes away a newer post, and a newer one still shows', async ({ page }) => {
  const posts = (day, title) => [{ title, slug: 'x', canonical_url: 'https://notebook.mubbie.dev/p/x', post_date: `${day}T20:00:00Z`, wordcount: 500 }];
  let answer = { json: posts('2020-02-21', 'An old one'), headers: { 'X-Cache': 'STALE-REFRESH' } };
  await page.route('**/api/posts?limit=6', (r) => r.fulfill(answer));
  await page.goto('/');
  const built = await page.evaluate(async () => new DOMParser().parseFromString(await (await fetch('/')).text(), 'text/html').querySelectorAll('.writing-item').length);
  test.skip(!built, 'built without a network');
  await page.waitForTimeout(500);
  await expect(page.locator('.writing-item')).toHaveCount(built);
  answer = { json: posts('2030-02-21', 'A new one'), headers: { 'X-Cache': 'STALE-REFRESH' } };
  await page.reload();
  await expect(page.locator('.writing-item h3')).toHaveText('A new one');

  // The newest one can be on the old list too (Lena's are always there), with the next one missing
  const rows = await page.evaluate(async () => [...new DOMParser().parseFromString(await (await fetch('/')).text(), 'text/html').querySelectorAll('.writing-item')]
    .map((a) => ({ title: a.querySelector('h3').textContent, slug: 'x', canonical_url: a.href, post_date: `${a.querySelector('time').dateTime}T20:00:00Z`, wordcount: 500 })));
  answer = { json: rows.filter((_, i) => i !== 1), headers: { 'X-Cache': 'STALE-REFRESH' } };
  await page.reload();
  await page.waitForTimeout(500);
  await expect(page.locator('.writing-item h3')).toHaveText(rows.map((r) => r.title));
});

test('very large text on a phone: the plan and the poster pickers still fit', async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || isMobile(testInfo), 'only desktop Chrome can set the text size from here');
  const cdp = await page.context().newCDPSession(page);
  for (const [width, text] of [[390, 32], [320, 32], [320, 16]]) {
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: text, fixed: text } });
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/plan#2027-01');
    await page.reload();
    await expect(page.locator('#month')).toHaveText('January');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // The arrows don't sit on the month's name
    const clear = await page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById('month'));
      const a = range.getBoundingClientRect();
      const b = document.querySelector('.pager').getBoundingClientRect();
      return a.right <= b.left || a.bottom <= b.top;
    });
    expect(clear, `month and arrows at ${width}px, text ${text}px`).toBe(true);
    await page.goto('/');
    await page.locator('.share').click();
    await expect(page.locator('#poster')).toBeVisible();
    const cut = await page.locator('#poster select').evaluateAll((all) => all.filter((s) => {
      const css = getComputedStyle(s);
      const pen = document.createElement('canvas').getContext('2d');
      pen.font = css.font;
      return pen.measureText(s.selectedOptions[0].textContent).width > s.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    }).map((s) => s.id));
    expect(cut, `pickers at ${width}px, text ${text}px`).toEqual([]);
  }
});

test('popcorn: nothing pops when motion is off, so nothing is left behind', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  await run(page, 'popcorn', { wait: 300 });
  await expect(page.locator('#terminal-history')).toContainText("what's poppin'");
  await expect(page.locator('.popcorn-kernel')).toHaveCount(0);
});

test('records: turning motion off mid-song stops the notes and clears the ones in the air', async ({ page }) => {
  await page.route(/spotify/, (r) => r.fulfill({ contentType: 'text/html', body: '' }));
  await page.goto('/places');
  const notes = page.locator('.rec-notes');
  await expect(notes.first()).toBeAttached();
  await notes.first().evaluate((el) => el.append(document.createElement('i')));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.rec-notes i')).toHaveCount(0);
});

test('places: the compass stamp keeps its colors in high contrast', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chrome can turn it on from here');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/places');
  await expect(page.locator('#tele-stamp')).toHaveCSS('forced-color-adjust', 'none');
});

test('races: a pin says how the race went, and takes the focus when clicked', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'phones pick a race with the slider over the pins');
  await load(page);
  await page.locator('#races [data-year="2027"]').click();
  await page.locator('.pin[data-event="0"]:visible').click();
  await expect(page.locator('.pin[data-event="0"]:visible')).toBeFocused();
  await expect(page.locator('.pin.goal:visible')).toHaveAttribute('aria-label', /^RSVP, .*, goal, 184 mi/);
});

test('plan: the way back from the full plan says which December', async ({ page }) => {
  for (const [hash, back] of [['2026-12', 'Back to December 2026'], ['2027-08', 'Back to August']]) {
    await page.goto(`/plan#${hash}`);
    await page.reload();
    await expect(page.locator('#month')).toBeVisible();
    await page.locator('.view').click();
    await expect(page.locator('.view')).toHaveText(back);
  }
});

test('home: a slow list never pulls you back once you’ve scrolled away from a #link', async ({ page }) => {
  let release;
  const gate = new Promise((done) => { release = done; });
  const post = [{ title: 'A new one', slug: 'x', canonical_url: 'https://notebook.mubbie.dev/p/x', post_date: '2030-02-21T20:00:00Z', wordcount: 500 }];
  await page.route('**/api/posts?limit=6', async (r) => { await gate; await r.fulfill({ json: post }); });
  await page.goto('/#bucketlist');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  await scrollSettled(page);
  // Dragging the scrollbar sends no click, key or wheel
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(100);
  release();
  await expect(page.locator('.writing-item h3').first()).toHaveText('A new one');
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('search engines get a list of every page, and the 404 stays out', async ({ page }) => {
  const robots = await page.request.get('/robots.txt');
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect(await robots.text()).toContain('Sitemap: https://mubbie.dev/sitemap.xml');
  const map = await (await page.request.get('/sitemap.xml')).text();
  const urls = [...map.matchAll(/<loc>https:\/\/mubbie\.dev(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toEqual(['/', '/connect', '/lena', '/plan', '/favorites', '/places', '/steal', '/make', '/play/pointers/']);
  for (const url of urls) {
    const res = await page.request.get(url, { maxRedirects: 0 });
    expect(res.status(), url).toBe(200);
    expect(await res.text(), url).toContain(`<link rel="canonical" href="https://mubbie.dev${url === '/' ? '' : url}">`);
  }
  expect(await (await page.request.get('/nope')).text()).toContain('<meta name="robots" content="noindex">');
});

test('home: a screen reader hears the gx heading as gx', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'gx', exact: true })).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'gx docs' })).toHaveCount(1);
});

test('home: a slow list that moves things still leaves a #link on its section', async ({ page }) => {
  let release;
  const gate = new Promise((done) => { release = done; });
  const post = [{ title: 'A new one', slug: 'x', canonical_url: 'https://notebook.mubbie.dev/p/x', post_date: '2030-02-21T20:00:00Z', wordcount: 500 }];
  await page.route('**/api/posts?limit=6', async (r) => { await gate; await r.fulfill({ json: post }); });
  await page.goto('/#lately');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  await scrollSettled(page);
  const top = () => page.locator('#lately').evaluate((el) => el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop));
  release();
  await expect(page.locator('.writing-item h3').first()).toHaveText('A new one');
  await page.waitForTimeout(300);
  await scrollSettled(page);
  expect(Math.abs(await top())).toBeLessThan(3);
});

test('places: the I-90 drive goes through rain after Coeur d’Alene and comes out dry in Seattle', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Every frame counts as a tenth of a second, so the last stretch goes by quickly
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    let t = 0;
    window.requestAnimationFrame = (f) => real(() => f((t += 100)));
  });
  await page.goto('/places');
  // Where the car is at each stop, and on the pass
  const weather = await page.evaluate(async () => {
    const { rainAt, wetAt, greyAt } = await import('/js/road-signs.js');
    return { rain: [0, 66, 105, 112, 118.7, 124].map(rainAt), wet: [112, 124].map(wetAt), grey: [112, 118.7, 124].map(greyAt) };
  });
  expect(weather).toEqual({ rain: [0, 0, 0, 0, 1, 0], wet: [0, 1], grey: [0, 1, 0] });

  const scene = page.locator('.hw-scene'), picker = scene.getByRole('combobox', { name: 'Go to a stop' });
  const picture = () => scene.locator('canvas').evaluate((c) => c.toDataURL());
  await scene.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await picker.selectOption({ label: 'Coeur d’Alene · 2,945 mi' });
  await scene.locator('.hw-play').click();
  await expect(scene.locator('.hw-play')).toHaveAttribute('aria-label', 'Drive again', { timeout: 60_000 });
  // Driving in ends on the same picture as going straight to Seattle, with no drops left hanging
  const driven = await picture();
  await picker.selectOption({ label: 'Boston · 0 mi' });
  await picker.selectOption({ label: 'Seattle · 3,260 mi' });
  expect(await picture() === driven).toBe(true);
  expect(errors).toEqual([]);
});

// ─── The fun ones ───

test('bucket list: a photo slides out from "twice", and goes back every way you’d try', async ({ page }) => {
  await load(page);
  const snap = page.locator('#bucketlist .snap').first();
  const photo = page.locator('.snapshot');
  await snap.scrollIntoViewIfNeeded();
  await snap.click();
  await expect(snap).toHaveAttribute('aria-expanded', 'true');
  await expect(photo.locator('img')).toHaveAttribute('alt', /.{10,}/);
  await expect(photo).toHaveClass(/out/);
  expect(await photo.locator('img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(100);
  await snap.click();
  await expect(photo).toHaveCount(0);
  await snap.focus();
  await page.keyboard.press('Enter');
  await expect(photo).toHaveClass(/out/);
  await page.keyboard.press('Escape');
  await expect(photo).toHaveCount(0);
  await expect(snap).toBeFocused();
  await expect(snap).toHaveAttribute('aria-expanded', 'false');
});

test('bucket list: the photo never makes the page wider than the screen', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await load(page);
    await page.locator('#bucketlist .snap').first().scrollIntoViewIfNeeded();
    // From before it slides to after
    await page.evaluate(() => {
      window.widest = 0;
      const look = () => { window.widest = Math.max(window.widest, document.documentElement.scrollWidth); requestAnimationFrame(look); };
      look();
    });
    await page.locator('#bucketlist .snap').first().click();
    await expect(page.locator('.snapshot')).toHaveClass(/out/);
    await page.waitForTimeout(450);
    expect(await page.evaluate(() => window.widest)).toBe(width);
  }
});

test('lately: a label steps back in time and round to now, and the title is a link all along', async ({ page }) => {
  await load(page);
  const row = page.locator('#lately .currently-item[data-was]').first();
  const back = row.locator('.back');
  const value = row.locator('.currently-value');
  await row.scrollIntoViewIfNeeded();
  const now = await value.textContent();
  const href = await value.getAttribute('href');
  const was = JSON.parse(await row.getAttribute('data-was'));
  for (const then of was) {
    await back.click();
    await expect(value).toHaveText(new RegExp(then.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await expect(row.locator('.back em')).toHaveText(then.when);
    if (then.url) await expect(value).toHaveAttribute('href', then.url);
  }
  // The terminal still says what I’m on now
  await back.click();
  await expect(value).toHaveText(now);
  await expect(value).toHaveAttribute('href', href);
  await expect(row.locator('.back em')).toHaveText('');
});

test('terminal: git log lists the site’s changes, never an email address', async ({ page }) => {
  await load(page);
  const log = await run(page, 'git log');
  expect(log).toMatch(/\b[0-9a-f]{7,}\b \S/);
  expect(log).not.toMatch(/\S@\S/);
  await run(page, 'clear');
  expect((await run(page, 'git log -2')).match(/^[0-9a-f]{7,} /gm)).toHaveLength(2);
  expect(await run(page, 'git push')).toContain('nice try');
});

test('guestbook: notes sit in a window of their own above the page you write on', async ({ page }, testInfo) => {
  const notes = Array.from({ length: 60 }, (_, i) => ({ name: `Ada ${i}`, message: `Note ${i}. ${'Hello there. '.repeat(i % 5)}`, createdAt: '2026-12-01T12:00:00Z' }));
  await mockGuestbook(page, { notes });
  await load(page);
  await run(page, 'guestbook sign');
  const shelf = page.getByRole('region', { name: 'Notes people left' });
  await expect(shelf.locator('article')).toHaveCount(60);
  await expect(page.locator('.editor-notes + .editor-mode-line')).toContainText('Top  (60 notes)');
  // A long list scrolls on its own and leaves the buffer where it is
  const buffer = page.locator('.editor-buffer');
  const before = await buffer.boundingBox();
  expect(before.height).toBeGreaterThan(100);
  await shelf.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await expect(page.locator('.editor-notes + .editor-mode-line')).toContainText('Bot');
  expect(await buffer.boundingBox()).toEqual(before);
  await expect(buffer).toBeFocused();
  if (!isMobile(testInfo)) {
    await page.keyboard.press('Control+x');
    await page.keyboard.press('o');
    await expect(shelf).toBeFocused();
  }
});

test('guestbook: a note with parts missing never stops anyone from signing', async ({ page }) => {
  await mockGuestbook(page, { notes: [null, 'hm', { name: 'No words' }, { message: 'No name', createdAt: 'soon' }, { name: 'Ada', message: 'Hi', createdAt: '2026-12-01T12:00:00Z' }] });
  await load(page);
  await run(page, 'guestbook sign');
  const shelf = page.getByRole('region', { name: 'Notes people left' });
  await expect(shelf.locator('article')).toHaveCount(2);
  await expect(shelf).toContainText('Ada, dec 1, 2026');
  await expect(shelf).not.toContainText(/undefined|invalid/i);
});

test('guestbook: notes that come in late leave the lines you fill in on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 540 });
  await mockGuestbook(page, {});
  await page.route('**/api/guestbook', async (r) => {
    await new Promise((done) => { setTimeout(done, 1200); });
    await r.fulfill({ json: Array.from({ length: 9 }, (_, i) => ({ name: `Ada ${i}`, message: 'Hello there', createdAt: '2026-12-01T12:00:00Z' })) }).catch(() => {});
  });
  await load(page);
  await run(page, 'guestbook sign');
  await expect(page.locator('.editor-notes article')).toHaveCount(9);
  const left = await page.locator('.editor-buffer').evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  expect(left).toBeLessThan(2);
});

test('guestbook: notes that come in late leave someone who’s writing alone', async ({ page }) => {
  await mockGuestbook(page, {});
  let answer;
  await page.route('**/api/guestbook', async (r) => {
    await new Promise((done) => { answer = done; });
    await r.fulfill({ json: [{ name: 'Ada', message: 'Hello there', createdAt: '2026-12-01T12:00:00Z' }] });
  });
  await load(page);
  await run(page, 'guestbook sign');
  const buffer = page.locator('.editor-buffer');
  await expect(buffer).toBeFocused();
  await page.keyboard.type('Grace');
  const got = page.waitForResponse('**/api/guestbook');
  answer();
  await got;
  await page.waitForTimeout(200);
  await expect(page.locator('.editor-notes')).toHaveCount(0);
  await expect(buffer).toHaveValue(/Name: Grace/);
});

test('guestbook: the bot check waits for send, asks on its own line, and then the note goes', async ({ page }) => {
  const sent = [];
  await mockGuestbook(page, { notes: [{ name: 'Ada', message: 'Hi', createdAt: '2026-12-01T12:00:00Z' }], onPost: (note) => sent.push(note) });
  await page.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({
    contentType: 'text/javascript',
    body: `window.checks = 0; window.turnstile = { render(el, o) { this.el = el; this.o = o; return 1; }, reset() {}, remove() {},
      execute() { window.checks++; setTimeout(() => { this.o['before-interactive-callback'](); const box = document.createElement('button'); box.id = 'human'; box.style.height = '65px'; box.textContent = 'I am'; this.el.append(box);
        box.onclick = () => { box.remove(); this.o['after-interactive-callback'](); this.o.callback('ticked'); }; }, 50); } };`,
  }));
  await load(page);
  await run(page, 'guestbook sign');
  await page.locator('.editor-buffer').fill('Name: Ada\nMessage:\nHello there');
  await expect.poll(() => page.evaluate(() => Boolean(window.turnstile?.o))).toBe(true);
  expect(await page.evaluate(() => window.checks), 'nothing runs while someone writes').toBe(0);
  const send = page.locator('.editor-key', { hasText: 'send' });
  await send.click();
  const echo = page.locator('.editor-echo');
  await expect(echo).toContainText('Are you human?');
  const [question, box, keys] = await Promise.all([echo, page.locator('#human'), page.locator('.editor-keys')].map((l) => l.boundingBox()));
  expect(box.y).toBeGreaterThanOrEqual(question.y + question.height - 1);
  expect(keys.y).toBeGreaterThanOrEqual(box.y + box.height);
  expect(keys.y + keys.height).toBeLessThanOrEqual(page.viewportSize().height + 1);
  await send.click(); // asking twice doesn’t send twice
  await page.locator('#human').click();
  await expect(echo).toContainText('Thanks');
  expect(sent).toEqual([{ name: 'Ada', message: 'Hello there', token: 'ticked' }]);
  expect(await page.evaluate(() => window.checks)).toBe(1);
});

test('plan: what’s published gets a check and a link, and the month its dot', async ({ page }) => {
  const plan = await (await page.request.get('/data/plan.json')).json();
  const month = plan.months.find((m) => m.essay && m.posts?.length);
  await page.clock.setFixedTime(new Date(`${month.month}-28T20:00:00Z`));
  await page.route('**/api/posts?all=1', (r) => r.fulfill({ json: [
    { title: month.essay.title.toUpperCase(), canonical_url: 'https://notebook.mubbie.dev/p/essay', wordcount: 2750, post_date: `${month.month}-02T16:00:00Z` },
    { title: 'Something else', canonical_url: 'https://notebook.mubbie.dev/p/other', wordcount: 10 },
  ] }));
  await page.goto(`/plan#${month.month}`);
  const essay = page.locator('.essay');
  await expect(essay.locator('a')).toHaveAttribute('href', 'https://notebook.mubbie.dev/p/essay');
  await expect(essay.getByRole('img', { name: 'Published' })).toBeVisible();
  await expect(essay.locator('.read')).toHaveText('11 min read');
  await expect(page.locator('.note a')).toHaveCount(0);
  // Both kinds of writing have a green label, so the gray in between is only the reading time
  const color = (l) => l.evaluate((el) => getComputedStyle(el).color);
  expect(await color(page.locator('.shorts'))).toBe(await color(essay.locator('.group')));
  expect(await color(page.locator('.shorts'))).not.toBe(await color(essay.locator('.read')));
});

test('plan: a link being read keeps the focus when the checks come in', async ({ page }) => {
  const { months } = await (await page.request.get('/data/plan.json')).json();
  const month = months.find((m) => m.month >= '2027-01' && m.books?.some((b) => b.url));
  let answer;
  await page.route('**/api/posts?all=1', async (r) => {
    await new Promise((done) => { answer = done; });
    await r.fulfill({ json: [{ title: month.essay.title, canonical_url: 'https://notebook.mubbie.dev/p/essay', wordcount: 2750 }] });
  });
  await page.goto(`/plan#${month.month}`);
  const link = page.locator('#content a').first();
  const href = await link.getAttribute('href');
  await link.focus();
  await expect.poll(() => Boolean(answer)).toBe(true);
  answer();
  await expect(page.locator('.check').first()).toBeAttached();
  expect(await page.evaluate(() => document.activeElement.getAttribute('href'))).toBe(href);
});

test('plan: the month being read has a ring, and only a published essay fills its dot', async ({ page }) => {
  const { months } = await (await page.request.get('/data/plan.json')).json();
  const [first, second] = months.filter((m) => m.essay && m.month >= '2027-01');
  await page.clock.setFixedTime(new Date(`${months.at(-1).month}-15T20:00:00Z`));
  await page.route('**/api/posts?all=1', (r) => r.fulfill({ json: [{ title: first.essay.title, canonical_url: 'https://notebook.mubbie.dev/p/essay', wordcount: 2750, post_date: `${first.month}-02T16:00:00Z` }] }));
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(`/plan#${second.month}`);
  const dot = (l) => l.evaluate((el) => { const s = getComputedStyle(el, '::before'); return { fill: s.backgroundColor, ring: s.boxShadow }; });
  await expect(page.locator('.stop.out')).toHaveCount(1);
  const [out, late] = [await dot(page.locator('.stop.out')), await dot(page.locator('.stop[aria-pressed="true"]'))];
  expect(late.fill).not.toBe(out.fill);
  expect(late.ring).not.toBe('none');
  expect(out.ring).toBe('none');
});

test('plan: the trail is solid up to this month and dashed after, and an outage changes nothing', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-10T20:00:00Z'));
  await page.route('**/api/posts?all=1', (r) => r.fulfill({ status: 502, json: {} }));
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/plan#2027-04');
  await expect(page.locator('.stop')).toHaveCount(12);
  const lines = page.locator('#legs path');
  await expect(lines).toHaveCount(2);
  expect(await lines.evaluateAll((all) => all.map((l) => l.hasAttribute('stroke-dasharray')))).toEqual([false, true]);
  await expect(page.locator('.stop.out, .check')).toHaveCount(0);
});

test('connect: the calendar shows five days with the open ones in the middle', async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2027-01-04T20:00:00Z'));
  let answer = { json: { slots: ['2027-01-09T01:00:00.000Z', '2027-01-10T21:00:00.000Z'] } };
  await page.route('**/api/slots', (r) => r.fulfill(answer));
  const week = page.locator('#week');
  const days = async () => (await week.locator('.days').innerText()).replace(/\s+/g, ' ').trim();
  const open = async () => {
    await page.goto('/connect');
    await expect(week).toHaveAttribute('data-week', /./);
    await week.scrollIntoViewIfNeeded();
  };
  await open();
  expect(await days()).toBe('Thu 7 Fri 8 Sat 9 Sun 10 Mon 11');
  await expect(week.locator('a.slot')).toHaveCount(2);
  await expect(week.getByRole('link', { name: 'you + me, Friday, January 8' })).toHaveAttribute('href', 'https://cal.com/mubbie/30min?month=2027-01&date=2027-01-08');
  await expect(week.locator('.pen')).toHaveText('your pick');
  // The note has a row to itself
  const note = await week.locator('.pen').boundingBox();
  for (const box of await week.locator('.slot').all()) expect((await box.boundingBox()).y).toBeGreaterThan(note.y + note.height / 2);

  answer = { json: { slots: ['2027-02-06T01:00:00.000Z'] } };
  await open();
  expect(await days()).toBe('Wed 3 Thu 4 Fri 5 Sat 6 Sun 7');
  await expect(week.locator('.pen')).toHaveText('see you in February');

  // Cal.com down: a sketch of next week, and every way to book still there
  answer = { status: 502, json: { error: 'upstream-unavailable' } };
  await open();
  await expect(week).toHaveAttribute('data-week', 'sketch');
  expect(await days()).toBe('Mon 11 Tue 12 Wed 13 Thu 14 Fri 15');
  await expect(week.locator('a.slot')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Pick a time' })).toHaveAttribute('href', 'https://cal.com/mubbie/30min');
  await expect(page.getByRole('link', { name: 'Or email hi@mubbie.dev' })).toBeVisible();
  await context.close();
});

test('connect: the calendar never waits on Cal.com for long, and says which month it’s in', async ({ page }) => {
  await page.route('**/api/slots', () => {}); // never answers
  await page.goto('/connect');
  await expect(page.locator('#week')).toHaveAttribute('data-week', 'sketch', { timeout: 7000 });
  await expect(page.locator('#week .days b')).toHaveCount(5);
  await page.clock.setFixedTime(new Date('2026-12-28T20:00:00Z'));
  await page.unroute('**/api/slots');
  await page.route('**/api/slots', (r) => r.fulfill({ json: { slots: ['2027-01-09T01:00:00.000Z', '2027-01-10T21:00:00.000Z'] } }));
  await page.goto('/connect');
  await expect(page.locator('#week .pen')).toHaveText(/see you in January$/);
});

test('connect: skip a lift on leg day and you hear about it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/connect');
  const boxes = page.locator('.log [role="checkbox"]');
  await expect(boxes.first()).toBeEnabled();
  await boxes.nth(1).scrollIntoViewIfNeeded();
  await boxes.nth(1).press('Space');
  await expect(boxes.nth(1)).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('.log .pen')).toHaveText('nice try. no skipping leg day');
  await boxes.nth(1).press('Space');
  await expect(page.locator('.log .pen')).toHaveText('good luck with the stairs');
});

test('connect: the crossed-out words come out of the draft at a tap', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/connect');
  const cuts = page.locator('#draft s');
  await cuts.first().scrollIntoViewIfNeeded();
  const height = await page.locator('#draft').evaluate((el) => el.offsetHeight);
  const n = await cuts.count();
  for (let i = 0; i < n; i++) await page.locator('#draft s:not(.cut)').first().click();
  await expect(page.locator('#draft s:not(.cut)')).toHaveCount(0);
  await expect(cuts.first()).toHaveAttribute('aria-hidden', 'true');
  expect(await page.locator('#draft').evaluate((el) => el.offsetHeight), 'the page doesn’t jump').toBe(height);
});

test('connect: a photo lifts off the page and goes back every way you’d try', async ({ page }) => {
  await page.goto('/connect');
  const photos = page.locator('.snaps button');
  await expect(photos).toHaveCount(8);
  for (const src of await photos.evaluateAll((all) => all.map((b) => b.dataset.big))) {
    const res = await page.request.get(src);
    expect(res.headers()['content-type'], src).toBe('image/webp');
    expect((await res.body()).length, src).toBeLessThan(220_000);
  }
  const print = page.locator('.print');
  const first = photos.first();
  await first.scrollIntoViewIfNeeded();
  await first.click();
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => print.locator('img').evaluate((img) => img.naturalWidth)).toBe(880);
  // All of it is on screen
  await expect.poll(async () => { const b = await print.boundingBox(), v = page.viewportSize(); return b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height; }).toBe(true);
  await page.mouse.click(4, page.viewportSize().height - 40);
  await expect(print).toHaveCount(0);
  await expect(page).toHaveURL(/\/connect$/);
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(print).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(print).toHaveCount(0);
  await expect(first).toBeFocused();
  await first.click();
  await expect(print).toHaveCount(1);
  await page.evaluate(() => window.scrollBy(0, 300));
  await expect(print).toHaveCount(0);
});

test('connect: a photo picked up again on its way back leaves nothing behind it', async ({ page }) => {
  await page.goto('/connect');
  const first = page.locator('.snaps button').first();
  await first.scrollIntoViewIfNeeded();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.print')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await expect(page.locator('.print')).toHaveCount(1);
  await expect(first).toHaveClass(/lifted/);
});

test('connect: the coffee cup is in front on Fridays in Seattle, the beret every other day', async ({ page }) => {
  for (const [at, front] of [['2027-01-08T20:00:00Z', 'up-cup'], ['2027-01-09T07:30:00Z', 'up-cup'], ['2027-01-09T08:30:00Z', 'up-beret'], ['2027-01-06T20:00:00Z', 'up-beret']]) {
    await page.clock.setFixedTime(new Date(at));
    await page.goto('/connect');
    await expect(page.locator('#deck [aria-current] img'), at).toHaveAttribute('src', new RegExp(front));
  }
});

test('404: the terminal works there, loads only when it’s wanted, and cd ~ goes home', async ({ page }, testInfo) => {
  const asked = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  await page.goto('/no/such-place');
  await expect(page.locator('#terminal')).toContainText('No such file or directory');
  await page.waitForTimeout(400);
  expect(asked.filter((p) => /\/terminal(\/index)?(-\w+)?\.js$/.test(p))).toEqual([]);
  expect(await page.evaluate(() => document.activeElement === document.body), 'no phone keyboard until it’s asked for').toBe(true);
  if (isMobile(testInfo)) await page.locator('#terminal').tap();
  else await page.locator('#terminal').click();
  const history = page.locator('#terminal-history');
  // Typed before it has loaded, and still answered
  await page.keyboard.type('ls');
  await page.keyboard.press('Enter');
  await expect(history).toContainText('projects/');
  await page.keyboard.type('cat reading');
  await page.keyboard.press('Enter');
  await expect(history).not.toContainText(/undefined|NaN/);
  await page.keyboard.type('sky night');
  await page.keyboard.press('Enter');
  await expect(history).toContainText('the waterfront is on the home page');
  expect(asked.filter((p) => p.startsWith('/img/'))).toEqual([]);
  await page.keyboard.type('cd ~');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/:\d+\/$/);
});

test('connect: the terminal there works, git included, and a push opens an email', async ({ page }, testInfo) => {
  const asked = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  // Nothing on a test machine answers a mailto link, so catch it where the browser would take over
  await page.addInitScript(() => {
    window.__mail = [];
    addEventListener('click', (e) => {
      const link = e.target.closest?.('a[href^="mailto:"]');
      if (!link) return;
      e.preventDefault();
      window.__mail.push(link.getAttribute('href'));
    }, true);
  });
  await page.goto('/connect');
  const term = page.locator('.term');
  await term.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  expect(asked.filter((p) => /\/terminal(\/index)?(-\w+)?\.js$/.test(p))).toEqual([]);
  expect(await page.evaluate(() => document.activeElement === document.body), 'no phone keyboard until it’s asked for').toBe(true);
  const height = await page.locator('#build').evaluate((el) => el.offsetHeight);
  // A tap puts the cursor there
  if (isMobile(testInfo)) await term.tap();
  else await term.click();
  await expect(page.locator('#term-lines')).toContainText('To github.com:you/your-idea.git');
  const history = term.locator('.terminal-history');
  const run = async (line) => { await page.keyboard.type(line); await page.keyboard.press('Enter'); };
  await run('git checkout -b my-app');
  await expect(history).toContainText("Switched to a new branch 'my-app'");
  await expect(term.locator('.bar')).toHaveText('~/your-idea (my-app)');
  await run('git push');
  await expect(history).toContainText("nothing to push on 'my-app' yet");
  // Curly quotes, as an iPhone types them, and none at all
  await run('git commit -m “it runs”');
  await expect(history).toContainText(/\[my-app [0-9a-f]{7}\] it runs/);
  await run('git commit -m <b>twice</b> & counting');
  await expect(history).toContainText('] <b>twice</b> & counting');
  await expect(history.locator('b')).toHaveCount(0);
  await run('git push');
  await expect(history).toContainText('* [new branch] my-app -> my-app');
  const [mail] = await page.evaluate(() => window.__mail);
  const url = new URL(mail);
  expect(url.pathname).toBe('hi@mubbie.dev');
  expect(url.searchParams.get('subject')).toBe('Here’s what I’m building (my-app)');
  expect(url.searchParams.get('body').trim().split(/\r?\n/)).toEqual(['it runs', '<b>twice</b> & counting']);
  await expect(history.locator('a', { hasText: 'your email' })).toHaveAttribute('href', mail);
  await run('git push');
  await expect(history).toContainText('Everything up-to-date');
  expect(await page.evaluate(() => window.__mail.length)).toBe(1);
  await run('git log');
  await expect(history).toContainText('an idea');
  await run('git commit -m "- a dash and \\"quotes\\""');
  await expect(history).toContainText('] - a dash and "quotes"');
  // Tab with something typed stays on the line, and cd stays on the page
  await page.keyboard.type('git commit -m "it');
  await page.keyboard.press('Tab');
  await expect(term.locator('input')).toBeFocused();
  await page.keyboard.press('Control+u');
  await run('cd ~');
  await run('pwd');
  await expect(history).toContainText('~/your-idea');
  expect(new URL(page.url()).pathname).toBe('/connect');
  await run('git checkout main && git push');
  await expect(history).toContainText('start a branch first');
  await run('whoami');
  await expect(history).toContainText('mubbie idoko');
  if (!isMobile(testInfo)) expect(await page.locator('#build').evaluate((el) => el.offsetHeight), 'the page stays where it is').toBe(height);
  // Long enough to be cut at 1200 letters, in the middle of an emoji
  await run('git checkout -b long');
  await page.keyboard.insertText(`git commit -m ${'x'.repeat(1199)}🚀🚀`);
  await page.keyboard.press('Enter');
  await run('git push');
  const long = await page.evaluate(() => window.__mail.at(-1));
  expect(new URL(long).searchParams.get('body').trim().endsWith('x🚀')).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await run('exit');
  await expect(term.locator('input')).not.toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/connect');
});

test('terminal: a click on the output and then typing lands on the line, numbers too', async ({ page }, testInfo) => {
  await load(page);
  await openTerm(page);
  const input = page.locator('#terminal-input');
  await input.focus();
  await page.keyboard.type('ls');
  await page.keyboard.press('Enter');
  const history = page.locator('#terminal-history');
  await expect(history).toContainText('projects/');
  if (!isMobile(testInfo)) {
    await history.click({ position: { x: 200, y: 8 } });
    await expect(input).toBeFocused();
  }
  const { y } = await page.evaluate(() => ({ y: scrollY }));
  await history.evaluate((el) => { el.tabIndex = 0; el.focus({ preventScroll: true }); });
  await page.keyboard.type('3 cats');
  await expect(input).toHaveValue('3 cats');
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

test('terminal: the help button opens at the top of the list', async ({ page }) => {
  await load(page);
  await openTerm(page);
  await page.locator('.termTop [data-run="help"]').click();
  const history = page.locator('#terminal-history');
  await expect(history.locator('.terminal-help-table')).toBeVisible();
  await expect(history).toHaveAttribute('data-more', '');
  expect(await history.evaluate((el) => {
    const asked = [...el.querySelectorAll('.terminal-cmd')].at(-1).getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return asked.top >= box.top && asked.top < box.top + 40;
  })).toBe(true);
});

test('connect: a long line wraps as one, a click finds its letter, and the receipt fits', async ({ page }, testInfo) => {
  await page.goto('/connect');
  const term = page.locator('.term');
  await term.scrollIntoViewIfNeeded();
  const press = (locator, options) => (isMobile(testInfo) ? locator.tap(options) : locator.click(options));
  await press(term);
  await expect(term).toHaveAttribute('data-ready', 'true');
  const line = term.locator('.terminal-input-line');
  const input = term.locator('input');
  const typed = 'git commit -m "I built a tiny app to show my friends where I run every Sunday."';
  await page.keyboard.insertText(typed);
  const fits = () => line.evaluate((el) => {
    const caret = el.querySelector('.cursor').getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return caret.width > 1 && caret.right <= box.right + 1 && caret.bottom <= box.bottom + 1;
  });
  expect(await fits()).toBe(true);
  for (const n of [5, 60, typed.length]) {
    const position = await line.evaluate((el, at) => {
      const [before, after] = el.querySelectorAll('.terminal-typed');
      const [node, i] = at <= before.textContent.length ? [before.firstChild, at] : [after.firstChild, at - before.textContent.length];
      const range = document.createRange();
      range.setStart(node, i - 1);
      range.setEnd(node, i);
      const letter = [...range.getClientRects()].at(-1);
      const box = el.getBoundingClientRect();
      return { x: letter.right - 1 - box.left, y: letter.top + letter.height / 2 - box.top };
    }, n);
    await press(line, { position });
    await expect.poll(() => input.evaluate((el) => el.selectionStart), `after letter ${n}`).toBe(n);
  }
  await input.evaluate((el) => el.select());
  await page.keyboard.insertText('receipt');
  await page.keyboard.press('Enter');
  const save = term.locator('.receipt-save');
  await expect(save).toBeVisible();
  expect(await save.evaluate((el) => {
    const log = el.closest('.terminal-history');
    return [log.scrollWidth <= log.clientWidth, el.getBoundingClientRect().right <= log.getBoundingClientRect().left + log.clientWidth];
  })).toEqual([true, true]);
  // With answers there to read, a finger on them scrolls. Only the line brings the keyboard back
  if (!isMobile(testInfo)) return;
  await input.evaluate((el) => el.blur());
  await term.locator('.terminal-history').tap({ position: { x: 8, y: 8 } });
  await expect(input).not.toBeFocused();
  await line.tap();
  await expect(input).toBeFocused();
});

test('404: if the terminal can’t load it says so, and the way home still works', async ({ page }) => {
  await page.route(/\/(js\/terminal\/index|assets\/terminal-\w+)\.js$/, (r) => r.abort());
  await page.goto('/no/such-place');
  await page.locator('#terminal').click();
  await page.keyboard.type('ls');
  await page.keyboard.press('Enter');
  await expect(page.locator('#terminal-history')).toContainText(/refresh/i);
  await page.getByRole('link', { name: 'cd ~' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
});

test('404: a slow connection doesn’t hold up an answer, and tabbing past loads nothing', async ({ page, browserName }, testInfo) => {
  const asked = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  await page.route('**/api/posts*', () => {}); // never answers
  await page.goto('/no/such-place');
  await page.locator('#terminal-input').focus();
  await page.waitForTimeout(400);
  expect(asked).not.toContain('/');
  await page.keyboard.type('echo still here');
  await page.keyboard.press('Enter');
  await expect(page.locator('#terminal-history')).toContainText('still here', { timeout: 4000 });
  // A click on the rain hands the keyboard back
  if (isMobile(testInfo) || browserName === 'webkit') return;
  await page.keyboard.type('matrix');
  await page.keyboard.press('Enter');
  await expect(page.locator('#matrix-canvas')).toHaveClass(/on/);
  await page.locator('#matrix-canvas').click();
  await expect(page.locator('#terminal-input')).toBeFocused();
});

test('404: what’s typed stays on the line while the terminal loads, and a failure is said once', async ({ page }) => {
  let go;
  const wait = new Promise((done) => { go = done; });
  const code = /\/(js\/terminal\/index|assets\/terminal-\w+)\.js$/;
  await page.route(code, async (r) => { await wait; await r.continue(); });
  await page.goto('/no/such-place');
  await page.locator('#terminal').click();
  await page.keyboard.type('whoami');
  await page.keyboard.press('Enter');
  await expect(page.locator('#terminal-typed')).toHaveText('whoami');
  go();
  await expect(page.locator('#terminal-history')).toContainText('whoami');
  await expect(page.locator('#terminal-typed')).toHaveText('');
  await page.unroute(code);
  await page.route(code, (r) => r.abort());
  await page.goto('/no/such-place');
  for (let i = 0; i < 3; i++) {
    await page.locator('#terminal').click();
    await page.waitForTimeout(150);
  }
  await expect(page.locator('#terminal-history').getByText(/refresh/i)).toHaveCount(1);
});

test('stamps: each keeps its own place’s time, and turns over at sunset without landing again', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-16T00:40:00Z') }); // 16:40 in Seattle, sunset is 16:47
  await page.goto('/places');
  const stamp = page.locator('#tele-stamp .ps-kit');
  await expect(stamp).toHaveCount(1);
  await expect(stamp).not.toHaveClass(/is-night/); // Vancouver, a few minutes before its own
  const day = await stamp.locator('.ps-front .ps-paper').innerHTML();
  await stamp.evaluate((el) => { window.kept = el; });
  await page.clock.runFor(25 * 60_000);
  await expect(stamp).toHaveClass(/is-night/);
  expect(await stamp.locator('.ps-front .ps-paper').innerHTML()).not.toBe(day);
  expect(await stamp.evaluate((el) => el === window.kept)).toBe(true);
  // Where it’s already night, or still day
  await page.locator('.stamp-slot[data-stamp="london"]').scrollIntoViewIfNeeded();
  await expect(page.locator('.stamp-slot[data-stamp="london"] .ps-kit')).toHaveClass(/is-night/);
  await page.locator('.stamp-slot[data-stamp="hawaii"]').scrollIntoViewIfNeeded();
  await expect(page.locator('.stamp-slot[data-stamp="hawaii"] .ps-kit:not(.is-night)')).toHaveCount(1);
});

test('stickers: each keeps its own place’s time too, and turns over at sunset where it was left', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-16T00:40:00Z') }); // 16:40 in Seattle, sunset is 16:47
  await page.goto('/places');
  await page.locator('.luggage').scrollIntoViewIfNeeded();
  await expect(page.locator('.stick .vinyl')).not.toHaveCount(0);
  const sky = (name) => page.locator(`.stick[aria-label="${name}"] .vinyl`).evaluate((el) => el.style.getPropertyValue('--sky'));
  const [boston, tacoma] = [await sky('Boston'), await sky('Tacoma')];
  expect(tacoma).toBe('#a9e4da'); // the paper it's printed on, by day
  expect(boston).not.toBe('#c3deff');
  const spot = await page.locator('.stick[aria-label="Tacoma"]').getAttribute('style');
  await page.clock.runFor(25 * 60_000);
  await expect.poll(() => sky('Tacoma')).not.toBe(tacoma);
  expect(await sky('Boston')).toBe(boston);
  expect(await page.locator('.stick[aria-label="Tacoma"]').getAttribute('style')).toBe(spot);
});

test('races: the line is solid as far as the last race that’s been and gone, marked done or not', async ({ page }) => {
  await page.route('**/data/races-2027.json', (r) => r.fulfill({ json: ['2027-02-01', '2027-03-01', '2027-06-01', '2027-08-01'].map((date, i) => ({ date, name: `Race ${i}`, distance: `${10 + i} mi` })) }));
  await page.clock.setFixedTime(new Date('2027-03-20T20:00:00Z'));
  await load(page);
  const lines = page.locator('#trail-2027 svg path');
  expect(await lines.evaluateAll((all) => all.map((l) => [l.hasAttribute('stroke-dasharray'), l.getAttribute('d').split('C').length - 1]))).toEqual([[false, 1], [true, 2]]);
});

test('favorites: the covers a phone shows first come before every other picture', async ({ page }) => {
  await page.goto('/favorites');
  const first = await page.locator('.shelf').first().locator('.cover img').evaluateAll((all) => all.slice(0, 5).map((i) => i.fetchPriority));
  expect(first).toEqual(['high', 'high', 'high', 'auto', 'auto']);
  await expect(page.locator('img[fetchpriority="high"]')).toHaveCount(3);
});

test('no page loads the rarer letters, or the same font twice', async ({ page }) => {
  for (const path of ['/', '/connect', '/favorites', '/plan', '/places', '/lena', '/make', '/steal']) {
    const fonts = [];
    const note = (r) => { if (r.url().includes('/fonts/')) fonts.push(r.url().split('/').pop()); };
    page.on('request', note);
    await page.goto(path);
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);
    page.off('request', note);
    expect(fonts.filter((f) => !/-core\.woff2$/.test(f) && f !== 'newsreader-500-dots.woff2'), path).toEqual([]);
    expect(fonts.length, path).toBeGreaterThan(0);
  }
});

test('favorites: a cover shows its own color until its picture is in, and see-through ones stay plain', async ({ page }) => {
  await page.route('**/img/favorites/*.webp', (r) => r.abort());
  await page.goto('/favorites');
  const first = page.locator('.cover .art:has(img)').first();
  await expect(first).toHaveAttribute('style', /^--tone:#[0-9a-f]{6}$/);
  const color = (el) => el.evaluate((e) => getComputedStyle(e).backgroundColor);
  const app = page.locator('.s-apps .cover', { hasText: 'Runna' }).locator('.art');
  await expect(app).not.toHaveAttribute('style', /./);
  expect(await color(first)).not.toBe(await color(app));
});

test('buttons press in while they are held, but not with less motion', async ({ page }) => {
  await page.goto('/connect');
  const pill = page.locator('.join').first();
  const hold = async () => {
    await pill.scrollIntoViewIfNeeded();
    const box = await pill.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
  };
  const letGo = async () => { await page.mouse.up(); await page.mouse.move(1, 1); };
  await pill.evaluate((el) => el.addEventListener('click', (e) => { e.preventDefault(); el.dataset.clicks = Number(el.dataset.clicks ?? 0) + 1; }));
  await hold();
  await expect(pill).toHaveCSS('scale', '0.97');
  await letGo();
  await expect(pill).toHaveCSS('scale', 'none');
  // The edge pulls in, but a click that starts there still counts
  await pill.evaluate((el) => { el.dataset.clicks = 0; });
  const box = await pill.boundingBox();
  for (const x of [box.x + 1, box.x + box.width - 1]) {
    await page.mouse.move(x, box.y + box.height / 2);
    await page.mouse.down();
    await expect(pill).toHaveCSS('scale', '0.97');
    await page.mouse.up();
    await expect(pill).toHaveCSS('scale', 'none');
  }
  await expect(pill).toHaveAttribute('data-clicks', '2');
  await page.mouse.move(1, 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await hold();
  await page.waitForTimeout(250);
  await expect(pill).toHaveCSS('scale', 'none');
  await letGo();
});

test('guestbook: keys pressed while reading the notes never touch or send what you wrote', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'keys');
  const sent = [];
  await mockGuestbook(page, { notes: Array.from({ length: 40 }, (_, i) => ({ name: `Ada ${i}`, message: 'Hello there', createdAt: '2026-12-01T12:00:00Z' })), onPost: (note) => sent.push(note) });
  await load(page);
  await run(page, 'guestbook sign');
  const buffer = page.locator('.editor-buffer');
  const words = 'Name: Grace\nMessage:\nHello there';
  await buffer.fill(words);
  await buffer.evaluate((el) => el.setSelectionRange(3, 3));
  const shelf = page.getByRole('region', { name: 'Notes people left' });
  await shelf.focus();
  for (const key of ['c', 'c', 'k', 'd', 'c', 'c']) await page.keyboard.press(`Control+${key}`);
  await expect(buffer).toHaveValue(words);
  await expect(page.locator('.editor-echo')).not.toContainText(/C-c-|sending|human|check/i);
  expect(sent).toEqual([]);
  await page.keyboard.press('Control+n');
  await expect.poll(() => shelf.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  // C-x o is still the way back
  await page.keyboard.press('Control+x');
  await page.keyboard.press('o');
  await expect(buffer).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(buffer).not.toHaveValue(words);
});

test('guestbook: a phone on its side still shows the notes, and a keyboard still moves them away', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 340 });
  await mockGuestbook(page, { notes: Array.from({ length: 9 }, (_, i) => ({ name: `Ada ${i}`, message: 'Hello there', createdAt: '2026-12-01T12:00:00Z' })) });
  await load(page);
  await run(page, 'guestbook sign');
  const shelf = page.getByRole('region', { name: 'Notes people left' });
  await expect(shelf).toBeVisible();
  expect((await page.locator('.editor-buffer').boundingBox()).height).toBeGreaterThan(60);
  for (const bar of await page.locator('.editor-mode-line').all()) expect((await bar.boundingBox()).height).toBeGreaterThan(20);
  await page.setViewportSize({ width: 740, height: 170 });
  await expect(shelf).toBeHidden();
  await page.setViewportSize({ width: 390, height: 420 });
  await expect(shelf).toBeHidden();
  await page.setViewportSize({ width: 390, height: 760 });
  await expect(shelf).toBeVisible();
});

test('connect: a booking time that’s started makes way for the next one', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-08T23:50:00Z') });
  let slots = ['2027-01-09T00:00:00.000Z', '2027-01-10T21:00:00.000Z'];
  await page.route('**/api/slots', (r) => r.fulfill({ json: { slots } }));
  await page.goto('/connect');
  await expect(page.locator('#week a.slot')).toHaveCount(2);
  slots = slots.slice(1);
  await page.clock.setSystemTime(new Date('2027-01-09T00:02:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#week a.slot')).toHaveCount(1);
  await expect(page.locator('#week a.slot')).toHaveAttribute('href', /date=2027-01-1[01]$/);
});

test('connect: Tab puts an open photo back, so it never covers what’s next', async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo), 'keys');
  await page.goto('/connect');
  const photo = page.locator('.snaps button').first();
  await expect(photo).toBeEnabled();
  await photo.focus();
  await page.keyboard.press('Enter');
  await expect(photo).toHaveAttribute('aria-expanded', 'true');
  await photo.press('Tab');
  await expect(photo).toHaveAttribute('aria-expanded', 'false');
  await expect(photo).not.toBeFocused();
});

test('races: past midnight the line behind me grows, and the race being looked at stays', async ({ page }, testInfo) => {
  await page.route('**/data/races-2027.json', (r) => r.fulfill({ json: ['01-10', '02-10', '03-10'].map((d, i) => ({ name: `Race ${i}`, date: `2027-${d}`, distance: '10 mi', location: 'Seattle' })) }));
  await page.clock.install({ time: new Date('2027-02-11T07:50:00Z') }); // 23:50 on Feb 10 in Seattle
  await page.goto('/');
  const lines = page.locator('#trail-2027 svg path');
  await expect(lines).toHaveCount(1); // all dashed, with only the first behind
  await page.locator('#trail-2027 .pin').nth(2).focus();
  // A jump, since playing it through would draw the season on the photo thousands of times
  await page.clock.fastForward(15 * 60 * 1000);
  await expect(lines).toHaveCount(2);
  if (!isMobile(testInfo)) await expect(page.locator('#trail-2027 .pin').nth(2)).toBeFocused();
});

test('plan: a new month moves the solid line, and the ideas being read keep the focus', async ({ page }) => {
  const { months } = await (await page.request.get('/data/plan.json')).json();
  const month = months.find((m) => m.month >= '2027-02' && m.spares.length);
  const [y, m] = month.month.split('-').map(Number);
  await page.clock.install({ time: new Date(Date.UTC(y, m, 1, 5)) }); // its last evening in Seattle
  let answer;
  await page.route('**/api/posts?all=1', async (r) => {
    await new Promise((done) => { answer = done; });
    await r.fulfill({ json: [{ title: month.essay.title, canonical_url: 'https://notebook.mubbie.dev/p/essay', wordcount: 2750 }] });
  });
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(`/plan#${month.month}`);
  const ideas = page.locator('#content .ideas summary');
  await ideas.focus();
  await expect.poll(() => Boolean(answer)).toBe(true);
  answer();
  await expect(page.locator('#content .check').first()).toBeAttached();
  await expect(ideas).toBeFocused();
  await expect(page.locator('.colhead').first()).toHaveText('Reading now');
  const solid = () => page.locator('#legs path').first().getAttribute('d');
  const before = await solid();
  await page.clock.runFor(4 * 60 * 60 * 1000);
  await expect(page.locator('.colhead').first()).toHaveText('Reading');
  expect((await solid()).length).toBeGreaterThan(before.length);
  await expect(ideas).toBeFocused();
});

test('git log: none means none', async ({ page }) => {
  await load(page);
  for (const line of ['git log -0', 'git log -n 0']) expect(await run(page, line)).not.toMatch(/^[0-9a-f]{7,} /m);
});
