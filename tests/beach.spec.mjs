// The chase behind the two GTA 6 essays, on the home page and on the plan.
// Run with: npm run test:browser

import { test, expect } from '@playwright/test';

const post = (title, slug, date) => ({ title, canonical_url: `https://notebook.mubbie.dev/p/${slug}`, wordcount: 2000, post_date: date });
const POSTS = [
  post('Staying lean after GTA 6', 'after', '2027-01-01T08:00:00.000Z'),
  post('Pointers (Keep Your Ticket)', 'pointers', '2026-12-31T23:34:38.636Z'),
  post('Getting Lean Before GTA 6', 'before', '2026-02-21T18:19:33.159Z'),
];
const isMobile = (info) => ['iphone', 'android'].includes(info.project.name);
const picture = (row) => row.locator('.beach-sky').evaluate((c) => c.toDataURL());
const rowOf = (page, slug) => page.locator(`.writing-item[href$="/p/${slug}"]`);
const SCENES = ['before', 'after'];

async function open(page, path = '/') {
  await page.route('**/api/posts**', (r) => r.fulfill({ json: POSTS }));
  await page.goto(path);
  await expect(page.locator('.beach').first()).toBeAttached({ timeout: 15_000 });
}
const settle = async (row) => {
  await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await row.page().mouse.move(1, 1);
};

test('the chase plays behind both essays while the pointer rests on them, and nowhere else', async ({ page }, info) => {
  test.skip(isMobile(info), 'phones have no pointer to rest');
  await open(page);
  await expect(page.locator('.beach')).toHaveCount(2);
  for (const slug of SCENES) {
    const row = rowOf(page, slug);
    await settle(row);
    await row.hover();
    await expect(row).toHaveClass(/\bon\b/);
    await expect(page.locator('.beach.on')).toHaveCount(1);
    const first = await picture(row);
    await expect.poll(() => picture(row)).not.toBe(first);
    for (const words of ['h3', '.meta', 'time']) {
      await expect(row.locator(words).first()).toHaveCSS('color', 'rgb(255, 255, 255)');
    }
    await page.mouse.move(1, 1);
    await expect(row).not.toHaveClass(/\bon\b/);
    await expect(row.locator('h3')).not.toHaveCSS('color', 'rgb(255, 255, 255)');
  }
  await rowOf(page, 'pointers').hover();
  await expect(page.locator('.beach.on')).toHaveCount(0);
});

test('the plan plays it too, and the row keeps its place', async ({ page }, info) => {
  test.skip(isMobile(info), 'phones have no pointer to rest');
  await open(page, '/plan#2027-01');
  const row = page.locator('.note.beach');
  await expect(row).toHaveCount(1);
  await settle(row);
  const before = await row.boundingBox();
  await row.hover();
  await expect(row).toHaveClass(/\bon\b/);
  const first = await picture(row);
  await expect.poll(() => picture(row)).not.toBe(first);
  expect((await row.boundingBox()).height).toBe(before.height);
});

test('a phone plays each once a visit, and never makes the page wider', async ({ page }, info) => {
  test.skip(!isMobile(info), 'a pointer does this elsewhere');
  await open(page);
  const row = rowOf(page, 'before');
  await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(row).toHaveClass(/\bon\b/, { timeout: 15_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(row).not.toHaveClass(/\bon\b/);
  await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(2000);
  await expect(row).not.toHaveClass(/\bon\b/);
});

// The essay opens in its own tab. These tests hide and show this one by hand
async function readFor(page, row, ms, { hide = true } = {}) {
  await page.clock.install();
  await row.evaluate((el) => { el.addEventListener('click', (e) => e.preventDefault()); el.click(); });
  const turn = (hidden) => page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  if (hide) await turn(true);
  await page.clock.runFor(ms);
  if (hide) await turn(false);
  await page.clock.runFor(700);
}

test('coming back from reading one passes the mission, once', async ({ page }, info) => {
  test.skip(isMobile(info), 'the same code, and a phone plays the scene by itself first');
  await open(page);
  const row = rowOf(page, 'before');
  await settle(row);
  await readFor(page, row, 20_000);
  await expect(row.locator('.beach-won')).toHaveText('mission passedrespect +');
  await expect(row.locator('.beach-won')).toHaveAttribute('aria-hidden', 'true');
  await page.clock.runFor(4000);
  await expect(row.locator('.beach-won')).toHaveCount(0);
  await expect(row).not.toHaveClass(/\bon\b/);
});

for (const [what, ms, opts] of [['a quick look', 4000, {}], ['opening it in the background', 20_000, { hide: false }]]) {
  test(`${what} does not pass the mission`, async ({ page }, info) => {
    test.skip(isMobile(info), 'the same code');
    await open(page);
    const row = rowOf(page, 'after');
    await settle(row);
    await readFor(page, row, ms, opts);
    await expect(page.locator('.beach-won')).toHaveCount(0);
  });
}

test('less motion gets one still picture, and the keyboard gets the same scene', async ({ page }, info) => {
  test.skip(isMobile(info), 'phones leave it out');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const row = rowOf(page, 'before');
  await settle(row);
  await page.keyboard.press('Shift'); // the next focus is the keyboard's
  await row.focus();
  await expect(row).toHaveClass(/\bon\b/);
  await page.waitForTimeout(300);
  const first = await picture(row);
  await page.waitForTimeout(500);
  expect(await picture(row)).toBe(first);
});
