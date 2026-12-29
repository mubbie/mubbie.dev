// The maker at /make, the way someone would use it: type, pick, change, take it home, open it again
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PHOTO = fileURLToPath(new URL('../public/img/steal/hills.jpg', import.meta.url));
const wide = (page) => page.viewportSize().width >= 960;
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
  await expect(first.locator('h1')).toContainText('Rosa');
  await page.getByLabel('What do people call you?').fill('Kofi');
  await expect(first.locator('h1')).toContainText('Kofi');
  await expect.poll(() => page.evaluate(() => localStorage['mubbie-maker'] ?? '')).toContain('Kofi');
  expect(await page.evaluate(() => localStorage['mubbie-maker'])).not.toContain('Rosa');
  await page.getByRole('button', { name: 'Rosa', exact: true }).click();
  await expect(first.locator('h1')).toContainText('Rosa');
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
  const wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  await page.goto('/make');
  await page.getByLabel('What do people call you?').fill('Kofi');
  const ids = await page.locator('.st-card').evaluateAll((all) => all.map((c) => c.dataset.id));
  expect(ids.length).toBeGreaterThanOrEqual(12);
  for (const id of ids) {
    await page.locator(`.st-card[data-id="${id}"] button`).click();
    await see(page);
    await expect(pageIn(page).locator('h1')).toContainText('Kofi');
    expect(await pageIn(page).locator('html').evaluate((h) => h.scrollWidth - h.clientWidth), id).toBeLessThanOrEqual(0);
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

test('make: a new photo asks what’s in it', async ({ page }) => {
  await start(page, 'work');
  await page.locator('#st-photo').setInputFiles(PHOTO);
  await expect(page.locator('#st-photo-alt')).toBeFocused();
});

test('make: the way online writes out GitHub’s steps from your name, and no link carries an answer', async ({ page }) => {
  await start(page);
  await page.locator('#st-days').fill('I bake bread.');
  await page.locator('#st-links').fill('github.com/kofi');
  await page.getByRole('tab', { name: 'Take it' }).click();
  await page.getByText('Keep it on GitHub').click();
  await expect(page.locator('#st-gh')).toHaveValue('kofi');
  await expect(page.locator('.st-hub-steps')).toContainText('https://kofi.github.io');
  expect(new URL(await page.getByRole('link', { name: 'Make the repository' }).getAttribute('href')).searchParams.get('name')).toBe('kofi.github.io');
  await page.locator('#st-repo').pressSequentially('bread');
  await expect(page.locator('#st-repo')).toHaveValue('bread');
  await expect(page.locator('.st-hub-steps')).toContainText('https://kofi.github.io/bread/');
  await page.locator('#st-gh').fill('not a name');
  await expect(page.locator('.st-hub-steps')).toContainText('doesn’t look like a GitHub name');
  const links = await page.locator('#st-take a').evaluateAll((all) => all.map((a) => a.href));
  for (const name of ['claude-cli:', 'codex:', 'cursor.com', 'vscode:']) expect(links.some((l) => l.includes(name))).toBe(true);
  expect(links.some((l) => /bake|Kofi/.test(l))).toBe(false);
});

test('steal: the skill for the Claude app is a zip with its folder inside', async ({ page, request }) => {
  await page.goto('/steal#way-agent');
  const href = await page.getByRole('link', { name: 'Download the skill' }).getAttribute('href');
  const zip = await (await request.get(href)).body();
  expect(zip.subarray(0, 2).toString()).toBe('PK');
  expect(zip.includes('personal-site/SKILL.md') && zip.includes('personal-site/scripts/draft.mjs')).toBe(true);
});
