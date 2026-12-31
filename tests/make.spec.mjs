// The maker at /make, the way someone would use it: type, pick, change, take it home, open it again
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PHOTO = fileURLToPath(new URL('../public/img/steal/hills.jpg', import.meta.url));
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const wide = (page) => page.viewportSize().width >= 960;
const touch = () => /iphone|android/.test(test.info().project.name);
const pageIn = (page) => page.frameLocator('.st-frame iframe');
const see = async (page) => { if (!wide(page)) await page.getByRole('button', { name: 'Preview' }).click(); };
const write = async (page) => { if (!wide(page)) await page.getByRole('button', { name: 'Write' }).click(); };
const start = async (page, design = 'window') => {
  await page.goto('/make');
  await page.getByLabel('What do people call you?').fill('Kofi');
  await page.locator(`.st-card[data-id="${design}"] button`).click();
  await expect(page.locator('.st-room')).toBeVisible();
};

test('make: Rosa fills the designs until you type your name, and none of hers is kept', async ({ page }) => {
  await page.goto('/make');
  const first = page.frameLocator('.st-card iframe').first();
  await page.locator('.st-card').first().scrollIntoViewIfNeeded();
  await expect(first.locator('h1')).toContainText('Rosa');
  await page.getByLabel('What do people call you?').fill('Kofi');
  await expect(first.locator('h1')).toContainText('Kofi');
  await expect.poll(() => page.evaluate(() => localStorage['mubbie-maker'] ?? '')).toContain('Kofi');
  expect(await page.evaluate(() => localStorage['mubbie-maker'])).not.toContain('Rosa');
  // Sorting the designs moves their frames, and a browser loads a frame again when it moves
  for (const most of ['Photos', 'Work', 'Words']) {
    await page.locator('.st-most label', { hasText: most }).click();
    await expect(first.locator('h1')).toContainText('Kofi');
    for (let i = 0; i < 3; i++) await expect(page.frameLocator(`.st-card:nth-child(${i + 1}) iframe`).locator('body')).not.toContainText('Rosa');
  }
  await page.getByRole('button', { name: 'Rosa', exact: true }).click();
  await expect(first.locator('h1')).toContainText('Rosa');
});

test('make: a design that is loading again doesn’t stop the others from changing', async ({ page }) => {
  // Firefox has an empty page in a frame that was just moved. Here the first design stays like that
  await page.addInitScript(() => {
    const real = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentDocument');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentDocument', { configurable: true, get() {
      return window.moved && this.closest('.st-card:first-child') ? new Document() : real.get.call(this);
    } });
  });
  await page.goto('/make');
  await page.locator('.st-card').first().scrollIntoViewIfNeeded();
  const second = page.frameLocator('.st-card:nth-child(2) iframe').locator('h1');
  await expect(second).toContainText('Rosa');
  await page.evaluate(() => { window.moved = true; });
  await page.getByLabel('What do people call you?').fill('Kofi');
  await expect(second).toContainText('Kofi');
});

test('make: Rosa stands in for an empty page, and leaves at the first word', async ({ page }) => {
  await page.goto('/make');
  await page.locator('.st-card[data-id="window"] button').click();
  await see(page);
  await expect(pageIn(page).locator('h1')).toContainText('Rosa');
  await expect(page.locator('.st-hers')).toBeVisible();
  await write(page);
  await page.locator('#st-name').fill('Kofi');
  await see(page);
  await expect(pageIn(page).locator('body')).not.toContainText('Rosa');
  await expect(pageIn(page).locator('h1')).toContainText('Kofi');
  await expect(page.locator('.st-hers')).toBeHidden();
});

test('make: Day and Night change the sky, and a long name stays above the land', async ({ page }) => {
  // The sky follows the clock, and at dawn Night is still the dawn it is
  await page.clock.setFixedTime(new Date(2027, 0, 10, 12));
  await start(page);
  await write(page);
  await page.locator('#st-name').fill('Alexandria-Catherine');
  await see(page);
  const pixel = () => pageIn(page).locator('.outside canvas').first().evaluate((c) => [...c.getContext('2d').getImageData(4, 4, 1, 1).data].slice(0, 3).reduce((x, y) => x + y));
  await page.locator('[data-light="light"]').click();
  await expect.poll(pixel).toBeGreaterThan(300);
  await page.locator('[data-light="dark"]').click();
  await expect.poll(pixel).toBeLessThan(200);
  // The page can be redrawn between finding the name and measuring it, so this looks until it holds
  const hidden = () => pageIn(page).locator('.outside').evaluate((o) => {
    const land = o.querySelectorAll('canvas')[1], r = document.createRange(); r.selectNodeContents(o.querySelector('h1'));
    const box = o.getBoundingClientRect(), k = box.width / land.width, name = [...r.getClientRects()].at(-1); if (!name) return 1;
    const cap = parseFloat(getComputedStyle(o.querySelector('h1')).fontSize) * 0.72, foot = name.bottom - (name.height - cap) / 2;
    const ctx = land.getContext('2d'), from = Math.floor((name.left - box.left) / k), to = Math.floor((name.right - box.left) / k), row = Math.floor((foot - cap / 2 - box.top) / k) - (Math.round(box.height / k) - land.height);
    let n = 0; for (let x = from; x < to; x++) if (row >= 0 && ctx.getImageData(x, row, 1, 1).data[3]) n++;
    return n / (to - from);
  });
  await expect.poll(hidden).toBeLessThan(0.25);
});

test('make: what you type shows up as you type it, and nothing is sent', async ({ page }) => {
  const sent = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || new URL(r.url()).search.includes('Kofi')) sent.push(r.url()); });
  await start(page);
  await page.locator('#st-days').fill('I bake <b>bread</b> & sell it.');
  await page.locator('#st-made-0-name').fill('Loaf 41');
  await page.getByRole('button', { name: 'Add another' }).first().click();
  await page.keyboard.type('Loaf 42');
  await page.locator('#st-links').fill('kofi@example.com\n@kofi');
  await expect(page.locator('.st-became')).toContainText('needs the whole address');
  await page.locator('#st-photo').setInputFiles(PHOTO);
  await see(page);
  for (const words of ['I bake <b>bread</b> & sell it.', 'Loaf 41', 'Loaf 42', 'kofi@example.com']) await expect(pageIn(page).locator('body')).toContainText(words);
  await expect(pageIn(page).locator('main img')).toHaveCount(1);
  expect(sent).toEqual([]);
});

test('make: the look changes, and goes back', async ({ page }) => {
  await start(page, 'poster');
  await page.getByRole('tab', { name: 'Look' }).click();
  const paper = () => pageIn(page).locator('body').evaluate((b) => getComputedStyle(b).backgroundColor);
  await see(page);
  const before = await paper();
  await write(page);
  await page.getByRole('radio', { name: 'Pool' }).check({ force: true });
  await expect.poll(paper).not.toBe(before);
  await page.getByRole('button', { name: 'Go back one' }).click();
  await expect.poll(paper).toBe(before);
});

test('make: the file opens on its own, and opens again in the maker', async ({ page, browser }, testInfo) => {
  await start(page, 'letter');
  await page.locator('#st-days').fill('I bake bread.');
  await page.getByRole('tab', { name: 'Look' }).click();
  await page.getByRole('radio', { name: 'Pool' }).check({ force: true });
  await page.getByRole('tab', { name: 'Take it' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download my site' }).click()]);
  expect(file.suggestedFilename()).toBe('index.html');
  const path = testInfo.outputPath('index.html');
  await file.saveAs(path);
  const html = await readFile(path, 'utf8');
  expect(html).not.toMatch(/(src|href)="(https?:)?\/\/(?!schema)[^"]*\.(js|css|woff2)/);

  const context = await browser.newContext();
  const again = await context.newPage();
  const asked = [], wrong = [];
  again.on('request', (r) => { if (/^http/.test(r.url())) asked.push(r.url()); });
  again.on('pageerror', (e) => wrong.push(e.message));
  await again.goto(`file://${path}`);
  await expect(again.locator('body')).toContainText('I bake bread.');
  expect(asked).toEqual([]);
  expect(wrong).toEqual([]);
  await again.goto(new URL('/make', page.url()).href);
  await again.locator('.st-open input').setInputFiles(path);
  await expect(again.locator('.st-name')).toHaveText('Letter');
  await expect(again.locator('#st-days')).toHaveValue('I bake bread.');
  await context.close();
});

test('make: it’s all still there after a reload, and Start over clears it', async ({ page }) => {
  await start(page);
  await page.locator('#st-own').fill('I climb badly.');
  await expect.poll(() => page.evaluate(() => localStorage['mubbie-maker'])).toContain('climb');
  await page.reload();
  await expect(page.locator('#st-own')).toHaveValue('I climb badly.');
  await page.getByRole('tab', { name: 'Take it' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Press again to clear everything' }).click();
  await expect(page.locator('#st0-name')).toHaveValue('');
  await expect(page.locator('#st0-name')).toBeFocused();
});

test('make: every design opens in the studio without an error, and fits', async ({ page }) => {
  test.slow(); // twenty of them, one after another
  const wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  await page.goto('/make');
  await page.getByLabel('What do people call you?').fill('Kofi');
  const ids = await page.locator('.st-card').evaluateAll((all) => all.map((c) => c.dataset.id));
  expect(ids.length).toBeGreaterThanOrEqual(12);
  for (const id of ids) {
    // The design before this one stays up until this one has loaded, so it's marked to tell them apart
    await page.locator('.st-frame iframe').evaluate((f) => { f.contentDocument.documentElement.dataset.before = ''; });
    await page.locator(`.st-card[data-id="${id}"] button`).click();
    await see(page);
    await expect(async () => {
      await expect(pageIn(page).locator('html:not([data-before]) h1')).toContainText('Kofi', { timeout: 1000 });
      expect(await pageIn(page).locator('html:not([data-before])').evaluate((h) => h.scrollWidth - h.clientWidth, null, { timeout: 1000 }), id).toBeLessThanOrEqual(0);
    }).toPass({ timeout: 10_000 });
    await write(page);
    await page.getByRole('button', { name: /^All/ }).click();
  }
  expect(wrong).toEqual([]);
});

test('make: the studio passes axe on every tab', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'one browser is enough');
  await start(page, 'poster');
  for (const tab of ['Words', 'Look', 'Take it']) {
    await page.getByRole('tab', { name: tab }).click();
    const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0].target}`), tab).toEqual([]);
  }
});

test('make: a file from somewhere else can’t change the studio', async ({ page }) => {
  const wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  await page.goto('/make');
  const open = (name, body) => page.locator('.st-open input').setInputFiles({ name, mimeType: 'text/html', buffer: Buffer.from(body) });
  const note = (v) => `<!doctype html><script type="application/json" id="answers">${JSON.stringify(v).replaceAll('<', '\\u003c')}</script>`;
  for (const bad of ['', 'plain words', note(123), note({ a: 3 }), note({ a: {}, pick: null })]) {
    await open('index.html', bad);
    await expect(page.locator('.st-said')).toContainText('couldn’t find');
    await expect(page.locator('.st-room')).toBeHidden();
  }
  await open('index.html', note({ a: { name: 'Kofi', photo: '"><style>body{background:red}</style><b class=pwned>' }, pick: { template: 'letter', palette: '"><b class=pwned>' } }));
  await expect(page.locator('.st-name')).toHaveText('Letter');
  await expect(page.locator('.pwned')).toHaveCount(0);
  expect(wrong).toEqual([]);
});

test('make: starting over in one tab clears the other', async ({ page, context }) => {
  await start(page, 'poster');
  const kept = () => page.evaluate(() => localStorage.getItem('mubbie-maker'));
  await expect.poll(kept).toContain('poster');
  const other = await context.newPage();
  await other.goto('/make');
  await expect(other.locator('.st-name')).toHaveText('Poster');
  await page.getByRole('tab', { name: 'Take it' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: /Press again/ }).click();
  await expect(other.locator('#st0-name')).toHaveValue('');
  await other.close({ runBeforeUnload: true });
  await expect.poll(kept).toBeNull();
});

test('make: what one tab wrote as another started over doesn’t come back', async ({ page }) => {
  await start(page, 'poster');
  const kept = () => page.evaluate(() => localStorage.getItem('mubbie-maker'));
  await expect.poll(kept).toContain('Kofi');
  // The other tab's word that it cleared everything comes in just after this one saved
  const cleared = () => page.evaluate(() => dispatchEvent(new StorageEvent('storage', { key: 'mubbie-maker', newValue: null })));
  await cleared();
  await expect(page.locator('#st0-name')).toHaveValue('');
  expect(await kept()).toBeNull();
  // Something new the other tab has written since then stays
  await page.locator('#st0-name').fill('Ada');
  await expect.poll(kept).toContain('Ada');
  await page.evaluate(() => { localStorage['mubbie-maker'] = localStorage['mubbie-maker'].replace('Ada', 'Zuri'); });
  await cleared();
  expect(await kept()).toContain('Zuri');
});

test('make: a new photo asks what’s in it', async ({ page }) => {
  await start(page, 'work');
  await page.locator('#st-photo').setInputFiles(PHOTO);
  await expect(page.locator('#st-photo-alt')).toBeFocused();
});

test('make: the way online writes out GitHub’s steps from your name, and no link carries an answer', async ({ page, context }) => {
  await context.route('**/api/github', (r) => r.fulfill({ json: { open: true } }));
  await start(page);
  await page.locator('#st-days').fill('I bake bread.');
  await page.locator('#st-links').fill('github.com/kofi');
  await page.getByRole('tab', { name: 'Take it' }).click();
  await page.getByText('Or do it step by step').click();
  await expect(page.locator('#st-gh')).toHaveValue('kofi');
  await expect(page.locator('.st-hub-steps')).toContainText('https://kofi.github.io');
  expect(new URL(await page.getByRole('link', { name: 'Make the repository' }).getAttribute('href')).searchParams.get('name')).toBe('kofi.github.io');
  await page.locator('#st-repo').pressSequentially('bread');
  await expect(page.locator('#st-repo')).toHaveValue('bread');
  await expect(page.locator('.st-hub-steps')).toContainText('https://kofi.github.io/bread/');
  await page.locator('#st-gh').fill('not a name');
  await expect(page.locator('.st-hub-steps')).toContainText('doesn’t look like a GitHub name');
  const links = await page.locator('#st-take a').evaluateAll((all) => all.map((a) => a.href));
  // A phone has no desktop apps to open
  for (const name of [...(touch() ? [] : ['claude-cli:', 'codex:', 'github.com/copilot/app/launch', 'cursor.com', 'vscode:', 'app.netlify.com/drop']), 'cloudflare.com/drop', 'vercel.com/drop', 'neocities.org', 'claude.ai', 'chatgpt.com', 'gemini.google.com', 'lovable.dev']) expect(links.some((l) => l.includes(name))).toBe(true);
  expect(links.some((l) => /bake|Kofi/.test(l))).toBe(false);
});

// GitHub as far as the page can tell, with nothing real behind it. The Worker's half is in github.test.mjs
async function pretend(context, { say = { token: 'ghu_pretend_key' }, taken = [], commit = () => 200, back = { off: true, revoked: true } } = {}) {
  const seen = { made: [], files: [], back: 0 }, json = (body, status = 200) => ({ status, json: body });
  await context.route('**/api/github', (r) => r.fulfill(json({ open: true, api: '/pretend' })));
  await context.route('**/api/github/start*', (r) => r.fulfill({ contentType: 'text/html', body: `<title>Asked</title><button>Answer</button><script>document.querySelector('button').onclick = () => { new BroadcastChannel('make-github').postMessage({ ...${JSON.stringify(say)}, tab: new URL(location).searchParams.get('tab') }); setTimeout(() => window.close(), 200); }; if (location.search.includes('here')) document.querySelector('button').onclick = () => { sessionStorage.setItem('make-github', ${JSON.stringify(JSON.stringify(say))}); location.replace('/make'); }</script>` }));
  await context.route('**/api/github/done', (r) => { seen.back += 1; return r.fulfill(json(back)); });
  await context.route('**/pretend/**', (r) => {
    const { pathname } = new URL(r.request().url()), body = r.request().postDataJSON();
    if (pathname === '/pretend/user') return r.fulfill(json({ login: 'kofi' }));
    if (pathname === '/pretend/user/repos') {
      if (taken.includes(body.name)) return r.fulfill(json({ errors: [{ message: 'name already exists on this account' }] }, 422));
      seen.made.push(body.name);
      return r.fulfill(json({ owner: { login: 'kofi' }, name: body.name, default_branch: 'main', html_url: `https://github.com/kofi/${body.name}` }, 201));
    }
    if (pathname.includes('/git/ref/')) return r.fulfill(json({ object: { sha: 'abc' } }));
    if (pathname === '/pretend/graphql') {
      const status = commit();
      if (status === 200) seen.files = body.variables.input.fileChanges.additions;
      return r.fulfill(json({ data: {} }, status));
    }
    const name = pathname.split('/')[4];
    return r.fulfill(json({ status: 'built', html_url: name === 'kofi.github.io' ? 'https://kofi.github.io/' : `https://kofi.github.io/${name}/` }));
  });
  return seen;
}
const press = async (page, name) => {
  // On a phone it's all in one tab, there and back
  if (touch()) {
    await page.getByRole('button', { name }).click();
    await page.getByRole('button', { name: 'Answer' }).click();
    await expect(page.locator('.st-room')).toBeVisible();
    return;
  }
  const [asked] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('button', { name }).click()]);
  await Promise.all([asked.waitForEvent('close'), asked.getByRole('button', { name: 'Answer' }).click()]);
  await page.bringToFront();
};

test('make: save to my GitHub makes one repository, puts only the site in it, and gives the key back', async ({ page, context }) => {
  const seen = await pretend(context, { taken: ['kofi.github.io'] });
  await start(page);
  await page.locator('#st-days').fill('I bake bread.');
  await page.getByRole('tab', { name: 'Take it' }).click();
  await press(page, 'Save to my GitHub');
  // The one they had stays as it is
  const other = page.getByLabel(/kofi\.github\.io, and it’s staying as it is/);
  await expect(other).toBeVisible();
  // Firefox under test doesn't hand the window back when the other tab shuts, so ask the page itself
  await expect.poll(() => other.evaluate((el) => document.activeElement === el)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'kofi.github.io/my-website' })).toBeVisible();
  await expect(page.locator('.st-hub')).toContainText('It’s live.');
  await expect(page.locator('.st-hub')).toContainText('I’ve given my access back.');
  expect(seen.made).toEqual(['my-website']);
  expect(seen.back).toBe(1);
  const names = seen.files.map((f) => f.path);
  expect(names).toContain('index.html');
  expect(names.some((n) => /me\.md|skills|READ ME FIRST|^site\//.test(n))).toBe(false);
  expect(Buffer.from(seen.files.find((f) => f.path === 'index.html').contents, 'base64').toString()).toContain('I bake bread.');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('ghu_');
  expect((await new AxeBuilder({ page }).include('#st-take').analyze()).violations).toEqual([]);
  if (!touch()) return;
  // A phone that dropped the page still knows where their site is, and starting over lets go of it
  await expect(page.getByRole('link', { name: 'Open it in VS Code' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('link', { name: 'kofi.github.io/my-website' })).toBeVisible();
  await expect(page.locator('.st-hub')).toContainText('I’ve given my access back.');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Press again to clear everything' }).click();
  expect(await page.evaluate(() => sessionStorage.getItem('make-gh-begun'))).toBe(null);
});

test('make: saying no to GitHub makes nothing, and a failed try carries on where it stopped', async ({ page, context }) => {
  await pretend(context, { say: { error: 'no' } });
  await start(page);
  await page.getByRole('tab', { name: 'Take it' }).click();
  await press(page, 'Save to my GitHub');
  await expect(page.locator('.st-hub .st-trouble')).toHaveText('You said no, so nothing was made.');
  await context.unrouteAll();
  let tries = 0;
  const seen = await pretend(context, { commit: () => (tries++ ? 200 : 500) });
  await press(page, 'Try again');
  await expect(page.locator('.st-hub .st-trouble')).toContainText('trying again carries on with it');
  await press(page, 'Try again');
  await expect(page.getByRole('link', { name: 'kofi.github.io', exact: true })).toBeVisible();
  expect(seen.made).toEqual(['kofi.github.io']);
});

test('make: back closes a design and stays here, and a design has its own address', async ({ page }) => {
  await start(page, 'letter');
  expect(new URL(page.url()).hash).toBe('#letter');
  await page.goBack();
  await expect(page.locator('.st-wall')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.st-name')).toHaveText('Letter');
  await page.locator('.st-back').click();
  await expect(page.locator('.st-wall')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await page.goto('/make#poster');
  await page.reload();
  await expect(page.locator('.st-name')).toHaveText('Poster');
  await expect(page.locator('#st-name')).toHaveValue('Kofi');
});

test('make: a list says when it’s full, instead of losing what goes past the end', async ({ page }) => {
  await start(page, 'wall');
  const add = page.locator('[data-many="photos"]'), rows = page.locator('[data-q="photos"] li'), said = page.locator('.st-said');
  const pick = (n) => add.setInputFiles(Array.from({ length: n }, (_, i) => ({ name: `${i}.png`, mimeType: 'image/png', buffer: DOT })));
  for (const [n, now] of [[31, 30], [30, 60], [30, 90]]) { await pick(n); await expect(rows).toHaveCount(now, { timeout: 15_000 }); }
  await pick(12);
  await expect(rows).toHaveCount(100, { timeout: 15_000 });
  await expect(said).toHaveText('100 photos is as many as fit here, so 2 didn’t go in.');
  await pick(1);
  await expect(said).toHaveText('100 photos is as many as fit here, so 1 didn’t go in.');
  await expect(rows).toHaveCount(100);
});

test('make: a dozen photos are still there when the browser throws the page away', async ({ page }) => {
  test.setTimeout(60000);
  await start(page, 'scrapbook');
  // Noise doesn't get smaller, so together these are far more than localStorage holds
  const photos = await page.evaluate(() => Array.from({ length: 12 }, () => {
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 900 }), g = c.getContext('2d'), im = g.createImageData(1200, 900);
    for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/jpeg', 0.9).split(',')[1];
  }));
  await page.locator('[data-many="photos"]').setInputFiles(photos.map((p, i) => ({ name: `${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(p, 'base64') })));
  const shown = page.locator('[data-q="photos"] li img');
  await expect(shown).toHaveCount(12, { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (localStorage['mubbie-maker'].match(/on the shelf/g) ?? []).length), { timeout: 15_000 }).toBe(12);
  await page.getByRole('tab', { name: 'Look' }).click();
  await page.evaluate(() => scrollTo(0, 300));
  await page.reload();
  // Back where they were, with everything
  await expect(page.locator('#st-look')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(300);
  await page.getByRole('tab', { name: 'Words' }).click();
  await expect(shown).toHaveCount(12);
  expect(await shown.evaluateAll((all) => all.every((i) => i.src.startsWith('data:image/jpeg')))).toBe(true);
  // Starting over empties the shelf as well
  await page.getByRole('tab', { name: 'Take it' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Press again to clear everything' }).click();
  await expect.poll(() => page.evaluate(() => new Promise((done) => { const r = indexedDB.open('mubbie-maker'); r.onsuccess = () => { const n = r.result.transaction('photos').objectStore('photos').count(); n.onsuccess = () => { r.result.close(); done(n.result); }; }; }))).toBe(0);
});

test('make: a name comes down until it fits, whatever letters the phone has', async ({ page }) => {
  await start(page);
  if (touch()) await page.getByRole('button', { name: 'Preview' }).click();
  const name = page.frameLocator('.st-frame iframe').locator('h1');
  await expect(name).toBeVisible();
  // Letters far wider than the guess, the way Android swaps in its own for Times
  await expect(name).toHaveText('Kofi');
  await page.waitForTimeout(500); // the last keystroke is still on its way to the page
  const lines = await name.evaluate((el) => {
    el.style.fontFamily = 'monospace'; el.style.letterSpacing = '.12em';
    const count = () => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; }, before = count();
    el.ownerDocument.dispatchEvent(new Event('redraw'));
    return [before, count()];
  });
  expect(lines[0]).toBeGreaterThan(1);
  expect(lines[1]).toBe(1);
});

test('make: each design keeps the colors picked for it, and a moved row leaves the keyboard down', async ({ page }) => {
  await start(page, 'shelf');
  await page.getByRole('tab', { name: 'Look' }).click();
  await page.getByRole('radio', { name: 'Blueprint' }).check({ force: true });
  await page.getByRole('button', { name: 'All designs' }).click();
  await page.locator('.st-card[data-id="gazette"] button').click();
  await page.getByRole('tab', { name: 'Look' }).click();
  await expect(page.getByRole('radio', { name: 'Blueprint' })).not.toBeChecked();
  await page.getByRole('button', { name: 'All designs' }).click();
  await page.waitForTimeout(500);
  await page.reload();
  // They closed the last one, so it stays closed
  await expect(page.locator('.st-room')).toBeHidden();
  await page.locator('.st-card[data-id="shelf"] button').click();
  await page.getByRole('tab', { name: 'Look' }).click();
  await expect(page.getByRole('radio', { name: 'Blueprint' })).toBeChecked();
  await page.getByRole('tab', { name: 'Words' }).click();
  const loves = page.locator('[data-q="loves"]');
  await loves.locator('input, textarea').first().fill('Bread');
  await loves.locator('[data-row="add"]').click();
  await loves.locator('li').nth(1).locator('input, textarea').first().fill('Rain');
  await loves.getByRole('button', { name: 'Move up, 2' }).click();
  await expect(loves.locator('li').first().locator('input, textarea').first()).toHaveValue('Rain');
  expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BUTTON');
});

test('make: Card shows its front first, and its back when it’s turned', async ({ page }) => {
  await start(page);
  await page.goto('/make#card');
  if (touch()) await page.getByRole('button', { name: 'Preview' }).click();
  const card = page.frameLocator('.st-frame iframe');
  await expect(card.locator('.face')).toBeVisible();
  await expect(card.locator('.reverse')).toBeHidden();
  await card.locator('.turn').click();
  await expect(card.locator('.reverse')).toBeVisible();
  await expect(card.locator('.face')).toBeHidden();
});

test('make: with the GitHub button off, the steps are still there', async ({ page, context }) => {
  await context.route('**/api/github', (r) => r.fulfill({ json: { open: false } }));
  await start(page);
  await page.getByRole('tab', { name: 'Take it' }).click();
  await expect(page.getByText('Do it step by step', { exact: true })).toBeVisible();
  await expect(page.locator('#st-gh')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save to my GitHub' })).toBeHidden();
});

test('steal: the skill for the Claude app is a zip with its folder inside', async ({ page, request }) => {
  await page.goto('/steal#way-agent');
  const href = await page.getByRole('link', { name: 'Download the skill' }).getAttribute('href');
  const zip = await (await request.get(href)).body();
  expect(zip.subarray(0, 2).toString()).toBe('PK');
  expect(zip.includes('personal-site/SKILL.md') && zip.includes('personal-site/scripts/draft.mjs')).toBe(true);
});

const kept = (page) => page.evaluate(() => new Promise((done) => { const r = indexedDB.open('mubbie-maker'); r.onsuccess = () => { const n = r.result.transaction('photos').objectStore('photos').count(); n.onsuccess = () => { r.result.close(); done(n.result); }; }; }));
test('make: a photo taken off isn’t kept in the browser either', async ({ page }) => {
  await start(page);
  await page.locator('#st-photo').setInputFiles(PHOTO);
  await expect(page.locator('#st-photo-alt')).toBeVisible();
  // Its place is written down once the photo is on the shelf. Looking before that would make an empty shelf
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mubbie-maker') ?? '')).toContain('on the shelf');
  expect(await kept(page)).toBe(1);
  await page.getByRole('button', { name: /take it off/i }).first().click();
  await expect.poll(() => kept(page)).toBe(0);
});

test('make: a long name stays in one piece beside the clock', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await start(page, 'now');
  await page.getByLabel('What do people call you?').last().fill('Bartholomew');
  await page.getByRole('tab', { name: 'Look' }).click();
  await page.locator('input[name="type"][value="ledger"]').check();
  const lines = () => page.frameLocator('.st-frame iframe').locator('h1').evaluate((h) => { const t = [...h.childNodes].at(-1), at = t.data.indexOf('Bartholomew'); if (at < 0) return 0; const range = h.ownerDocument.createRange(); range.setStart(t, at); range.setEnd(t, at + 11); return new Set([...range.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size; });
  await expect.poll(lines).toBe(1);
});

test('steal: a way opened by its link shows the three choices, with that one chosen', async ({ page }) => {
  await page.goto('/steal#way-agent');
  await expect(page.locator('#tab-agent')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#start h2')).toBeInViewport();
  await expect(page.locator('#tab-agent')).toBeInViewport({ ratio: 0.9 });
});

test('make: back closes a design after the theme and the order have changed', async ({ page }) => {
  await page.goto('/make');
  await page.getByLabel('What do people call you?').fill('Kofi');
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => history.length);
  await page.getByRole('button', { name: /theme/i }).click();
  await page.locator('input[name="most"][value="words"]').check({ force: true });
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => history.length)).toBe(before);
  await page.locator('.st-card[data-id="gazette"] button').click();
  await expect(page.locator('.st-room')).toBeVisible();
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(page.locator('.st-wall')).toBeVisible();
  expect(page.url()).toMatch(/\/make$/);
});

test('make: a new name inside a design shows on the wall, and Back works from any address', async ({ page }) => {
  await page.goto('/make#nothing-here');
  await page.locator('.st-card[data-id="letter"] button').click();
  await page.locator('#st-name').fill('Kofi');
  await page.goBack();
  await expect(page.locator('.st-room')).toBeHidden();
  await expect(page.getByRole('button', { name: 'You', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.frameLocator('.st-card[data-id="window"] iframe').locator('h1')).toContainText('Kofi');
});

test('make: a me.md without its photos asks before it takes over', async ({ page }) => {
  await page.goto('/make');
  await page.getByLabel('What do people call you?').fill('Kofi');
  const me = '---\nme: 1\ntemplate: wall\n---\n\n# Ada\n\n## Photos\n\n- site/photos/photos-1.jpg\n  - caption: The lake\n';
  const open = () => page.locator('.st-open input').setInputFiles({ name: 'me.md', mimeType: 'text/markdown', buffer: Buffer.from(me) });
  await open();
  await expect(page.locator('.st-lone')).toContainText('a photo that didn’t come with it');
  await expect(page.locator('#st0-name')).toHaveValue('Kofi');
  await page.getByRole('button', { name: 'Open it without them' }).click();
  await expect(page.locator('.st-room')).toBeVisible();
  await expect(page.locator('#st-name')).toHaveValue('Ada');
});

test('make: only looks that change something are offered, and a color of your own can be taken back', async ({ page }) => {
  await start(page, 'poster');
  await page.getByRole('tab', { name: 'Look' }).click();
  await expect(page.locator('.st-space')).toBeVisible();
  await expect(page.locator('.st-shape')).toHaveCount(0);
  const undo = page.getByRole('button', { name: 'Go back one' }), color = page.locator('#st-accent'), was = await color.inputValue();
  await expect(undo).toBeHidden();
  // Dragging through three colors is one step
  await color.evaluate((el) => { for (const v of ['#aa0000', '#bb0000', '#cc2200']) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } el.dispatchEvent(new Event('change', { bubbles: true })); });
  await undo.click();
  await expect(color).toHaveValue(was);
  await expect(undo).toBeHidden();
});

test('make: on a small phone the tabs and the page stay in sight while you pick a look', async ({ page }) => {
  await start(page, 'poster');
  await page.getByRole('tab', { name: 'Look' }).click();
  for (const size of [{ width: 320, height: 568 }, { width: 320, height: 481 }]) {
    await page.setViewportSize(size);
    await page.evaluate(() => scrollTo(0, 900));
    await page.waitForTimeout(200);
    const seen = await page.evaluate(() => {
      const at = (el) => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 20)); return r.top >= 0 && r.bottom <= innerHeight && (el === hit || el.contains(hit)); };
      return [...document.querySelectorAll('.st-tabs button, .st-frame')].map(at);
    });
    expect(seen, `${size.width} by ${size.height}`).toEqual([true, true, true, true]);
  }
});

test('make: Tab never stops on something out of sight', async ({ page }) => {
  await start(page, 'letter');
  await page.getByRole('button', { name: /theme/i }).focus();
  await page.keyboard.press('Tab');
  // Safari's Tab skips links unless it's told not to, so it may already be further along
  const box = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { in: !!document.activeElement.closest('.st-room'), w: r.width, h: r.height }; });
  expect(box.in).toBe(true);
  expect(Math.min(box.w, box.h)).toBeGreaterThan(20);
});

test('steal: trying a name in the guide leaves a site already started alone', async ({ page }) => {
  await start(page, 'poster');
  await page.getByRole('tab', { name: 'Look' }).click();
  await page.getByRole('radio', { name: 'Pool' }).check({ force: true });
  await page.waitForTimeout(600);
  await page.goto('/steal');
  await page.locator('#maker').scrollIntoViewIfNeeded();
  await page.locator('#taste-name').fill('Somebody');
  await expect(page.locator('.taste-note')).toContainText('still says Kofi');
  await page.locator('.tastes a[data-id="poster"]').click();
  await expect(page.locator('.st-room')).toBeVisible();
  await page.getByRole('tab', { name: 'Look' }).click();
  await expect(page.getByRole('radio', { name: 'Pool' })).toBeChecked();
  await page.getByRole('tab', { name: 'Words' }).click();
  await expect(page.locator('#st-name')).toHaveValue('Kofi');
});

test('steal: a name typed in the guide goes along to a new site', async ({ page }) => {
  await page.goto('/steal');
  await page.locator('#maker').scrollIntoViewIfNeeded();
  await page.locator('#taste-name').fill('Ada');
  await expect(page.locator('.taste-note')).toBeHidden();
  await page.locator('.tastes a[data-id="window"]').click();
  await expect(page.locator('#st-name')).toHaveValue('Ada');
});

test('steal: the way you pick is still picked after a reload, whatever the address said', async ({ page }) => {
  await page.goto('/steal#way-agent');
  await page.locator('#tab-maker').click();
  await page.reload();
  await expect(page.locator('#tab-maker')).toHaveAttribute('aria-selected', 'true');
  await page.goto('/make');
  await page.goto('/steal#%');
  await expect(page.locator('.way:visible')).toHaveCount(1);
});

test('make: two open makers each keep to their own site', async ({ page, context }) => {
  test.skip(touch(), 'a phone does it all in one tab');
  const seen = await pretend(context);
  await start(page);
  await page.locator('#st-days').fill('I bake bread.');
  await page.getByRole('tab', { name: 'Take it' }).click();
  const [asked] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Save to my GitHub' }).click()]);
  // The other one is waiting on GitHub too
  const other = await context.newPage();
  await other.goto('/make');
  await other.evaluate(() => { window.took = 0; new BroadcastChannel('make-github').onmessage = ({ data }) => { if (data?.heard) window.took += 1; }; });
  await other.evaluate(() => new BroadcastChannel('make-github').postMessage({ token: 'ghu_someone_else', tab: '00000000' }));
  await expect(page.locator('.st-hub')).toContainText('GitHub is asking you in another tab');
  expect(seen.made).toEqual([]);
  await Promise.all([asked.waitForEvent('close'), asked.getByRole('button', { name: 'Answer' }).click()]);
  await expect(page.locator('.st-hub')).toContainText('I’ve given my access back.');
  expect(seen.made).toHaveLength(1);
  expect(await other.evaluate(() => window.took)).toBe(1);
});

test('make: it only says access was given back when all of it was', async ({ page, context }) => {
  await pretend(context, { back: { off: true, revoked: false } });
  await start(page);
  await page.locator('#st-days').fill('I bake bread.');
  await page.getByRole('tab', { name: 'Take it' }).click();
  await press(page, 'Save to my GitHub');
  await expect(page.locator('.st-hub')).toContainText('GitHub still lists it as allowed');
  await expect(page.locator('.st-hub')).not.toContainText('I’ve given my access back.');
  await expect(page.locator('.st-hub').getByRole('link', { name: 'this page' })).toHaveAttribute('href', 'https://github.com/settings/apps/authorizations');
});

test('make: one file comes down even when the skill can’t be fetched, and nothing asks for the skill before that', async ({ page }) => {
  let asked = 0;
  await page.route('**/skills/**', (r) => { asked += 1; return r.fulfill({ status: 503 }); });
  await start(page);
  await see(page);
  await expect(pageIn(page).locator('h1')).toContainText('Kofi');
  await write(page);
  await page.getByRole('tab', { name: 'Take it' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Download my site/ }).click()]);
  expect(file.suggestedFilename()).toBe('index.html');
  expect(asked).toBe(0);
});
