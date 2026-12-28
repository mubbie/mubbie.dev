// The small pictures over words in the home intro, the button that copies my email address,
// and the plain text page linked at the bottom.
import { test, expect } from '@playwright/test';

const WORDS = ['write', 'train', 'my résumé', 'Lena', 'Microsoft Security'];
const mouse = (page) => page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
const word = (page, name) => page.locator('a.peek', { hasText: name });

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.fulfill({ json: [] }));
  await page.goto('/');
});

test('a word shows its picture under a mouse, and a phone shows none', async ({ page }) => {
  const hover = await mouse(page);
  for (const name of WORDS) {
    const link = word(page, name);
    const pop = link.locator('.word-pic');
    if (!hover) {
      await expect(pop, name).toBeHidden();
      continue;
    }
    await expect(pop, name).toHaveCSS('opacity', '0');
    await link.hover();
    await expect(pop, name).toHaveCSS('opacity', '1');
    const box = await pop.boundingBox();
    expect(box.x, name).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, name).toBeLessThanOrEqual(page.viewportSize().width);
    await page.mouse.move(0, 0);
    await expect(pop, name).toHaveCSS('opacity', '0');
  }
});

test('the pictures add nothing to the words, for copying or a screen reader', async ({ page }) => {
  for (const name of WORDS) await expect(page.getByRole('link', { name, exact: true }).first()).toBeAttached();
  for (const name of WORDS) expect((await word(page, name).evaluate((a) => a.textContent)).trim()).toBe(name);
  await expect(word(page, 'Microsoft Security')).toHaveAttribute('href', 'https://www.microsoft.com/en/security');
});

test('the star after Microsoft says whose opinions these are, in the terminal', async ({ page }) => {
  await page.locator('.star').click();
  const said = page.locator('#terminal-history').getByText('The things and opinions here are mine, not Microsoft’s.');
  await expect(said).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator('#terminal-history')).toContainText('disclaimer');
});

test('the button copies my email address and says so', async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.copied = s; } } });
  });
  await expect(page.locator('.mail a')).toHaveAttribute('href', 'mailto:hi@mubbie.dev');
  await page.locator('.copy-mail').click();
  await expect(page.locator('.mail-note')).toHaveText('copied');
  expect(await page.evaluate(() => window.copied)).toBe('hi@mubbie.dev');
  await expect(page.locator('.mail-note')).toHaveText('', { timeout: 4000 });
});

test('with no clipboard the address is selected instead', async ({ page }) => {
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
  await page.locator('.copy-mail').click();
  await expect(page.locator('.mail-note')).toHaveText('selected');
  expect(await page.evaluate(() => getSelection().toString().trim())).toBe('hi@mubbie.dev');
});

test('mubbie.md opens from the bottom of home, and /llms.txt leads there', async ({ page, request }) => {
  await expect(page.locator('a[href="/mubbie.md"]')).toBeVisible();
  const res = await request.get('/mubbie.md');
  expect(res.headers()['content-type']).toBe('text/plain; charset=utf-8');
  expect(await res.text()).toMatch(/^# Mubbie Idoko\n/);
  const llms = await request.get('/llms.txt', { maxRedirects: 0 });
  expect(llms.status()).toBe(302);
  expect(llms.headers().location).toBe('/mubbie.md');
});
