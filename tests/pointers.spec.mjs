// /play/pointers/: the demos that go with the pointers essay.
// Run: npm run test:browser -- pointers

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push(m.text()); });
  await page.goto('/play/pointers/');
});
test.afterEach(({ page }) => expect(page.problems).toEqual([]));

test('every demo starts, and its font loads', async ({ page }) => {
  await expect(page.locator('[data-demo][data-ready]')).toHaveCount(10);
  await expect(page.locator('[data-demo=hero] .say')).toContainText('The ticket says 1008. Go there, and you find 30.');
  expect(await page.evaluate(() => document.fonts.load('700 20px Shantell').then((f) => f.length))).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a demo runs by itself, and stops when touched', async ({ page }) => {
  const demo = page.locator('[data-demo=past]');
  await demo.locator('.st').scrollIntoViewIfNeeded();
  await expect(demo.locator('.tm')).toContainText('10 20', { timeout: 8000 });
  await demo.getByRole('button', { name: 'Next step' }).click();
  await expect(demo.locator('.run')).toHaveText('Let it run');
});

test('drag the arrow to the 30, go there, and change it to 99', async ({ page }) => {
  await page.locator('#mem').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  const from = await page.locator('#grip .dot').boundingBox();
  const to = await page.locator('#nums .cell .b').nth(2).boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 20, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('#pv')).toHaveText('1008');
  await page.locator('#write').click();
  await expect(page.locator('#nums .cell .b').nth(2)).toHaveText('99');
  await expect(page.locator('#prog')).toContainText('*p = 99;');
});
