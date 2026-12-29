// `layers` in the terminal: the waterfront pulled apart, following the sky while it's open
import { expect, test } from '@playwright/test';

const SUN = { code: 113, desc: 'Sunny', f: 65, c: 18, windDir: 'NW', windMph: 6, humidity: 55, cloud: 10, mm: 0, miles: 10 };
const FOG = { code: 248, desc: 'Fog', f: 46, c: 8, windDir: 'S', windMph: 2, humidity: 99, cloud: 100, mm: 0, miles: 0.2 };
const RAIN = { code: 302, desc: 'Moderate rain', f: 46, c: 8, windDir: 'S', windMph: 16, gustMph: 26, humidity: 92, cloud: 95, mm: 3.5, miles: 4 };
const NOON = '2026-06-10T20:00:00Z';

async function open(page, { path = '/', weather = SUN, at = NOON, still = false } = {}) {
  await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
  await page.route('**/api/**', (r) => r.fulfill(r.request().url().includes('/api/weather') ? { json: weather } : { status: 503, json: {} }));
  await page.clock.install({ time: new Date(at) });
  await page.goto(path);
  await layers(page);
}
async function layers(page) {
  const input = page.locator('#terminal-input');
  if (await page.locator('#shade').count() && !await page.locator('#shade').isVisible()) await page.getByRole('button', { name: /terminal/i }).first().click();
  // On the 404 page its code comes with the first tap
  else if (!await page.locator('#terminal[data-ready]').count()) await page.locator('#terminal').click();
  await expect(page.locator('#terminal[data-ready]')).toBeAttached({ timeout: 10_000 });
  await input.fill('layers');
  await input.press('Enter');
  await expect(page.locator('dialog.layers-overlay')).toBeVisible();
}
const picture = (page) => page.locator('.layers-canvas').evaluate((c) => c.toDataURL());
const settle = (page) => page.clock.runFor(1500);

test('layers: the keys work, every time, also with less motion', async ({ page }) => {
  await open(page, { still: true });
  // The pointer still rests where the terminal's button was, and picks nothing out
  const all = await picture(page);
  for (const key of ['1', '4', '6']) {
    await page.keyboard.press(key);
    await expect(page.locator(`.layers-label[data-index="${key - 1}"]`)).toHaveAttribute('aria-pressed', 'true');
    expect(await picture(page), `${key} shows its plate`).not.toBe(all);
  }
  await page.keyboard.press('0');
  expect(await picture(page)).toBe(all);
  await page.keyboard.press('s');
  await expect(page.getByRole('button', { name: 'Pull apart' })).toBeVisible();
});

test('layers: closes however you ask, and opens again', async ({ page }) => {
  await open(page);
  const dialog = page.locator('dialog.layers-overlay');
  await settle(page);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await layers(page);
  // Less motion, asked for while it's folding up
  await settle(page);
  await page.keyboard.press('Escape');
  await page.clock.runFor(60);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(dialog).toHaveCount(0);
  await layers(page);
  await dialog.evaluate((d) => d.close());
  await expect(dialog).toHaveCount(0);
  await layers(page);
  await page.getByRole('button', { name: 'Close layers' }).click();
  await expect(dialog).toHaveCount(0);
});

test('layers: Seattle’s light and weather keep going while it’s open', async ({ page }) => {
  // Five minutes before the light turns to sunset
  await open(page, { at: '2026-06-10T03:30:00Z' });
  await expect(page.locator('.layers-meta')).toContainText('clear');
  await page.unroute('**/api/**');
  await page.route('**/api/**', (r) => r.fulfill(r.request().url().includes('/api/weather') ? { json: RAIN } : { status: 503, json: {} }));
  await page.clock.fastForward(21 * 60000);
  await settle(page);
  await expect(page.locator('.layers-meta')).toContainText('raining');
  await expect(page.locator('.layers-meta')).toContainText('sunset');
});

test('layers: stacked again, it’s the same picture the home page draws', async ({ page }, info) => {
  test.skip(['iphone', 'android'].includes(info.project.name), 'on a phone, home shows a narrower stretch of the shore');
  for (const weather of [SUN, FOG]) {
    await open(page, { weather, still: true });
    await expect(page.locator('.layers-meta')).toContainText(weather === FOG ? 'foggy' : 'clear');
    await page.getByRole('button', { name: 'Stack' }).click();
    // The plate's picture, taken back to the size home's is drawn at, against the same stretch of home's.
    // The trees stand at the edges, which are further apart at home, so this is the middle
    const apart = await page.evaluate(() => {
      const plate = document.querySelector('.layers-canvas'), home = document.querySelector('#skyline');
      const dpr = plate.width / plate.clientWidth, raw = Math.min((plate.clientWidth - 96) / 520, (plate.clientHeight - 64) / 128, 2);
      const phone = document.querySelector('.layers-compact') ? Math.min((plate.clientWidth - 24) / 520, (plate.clientHeight - 64) / 128, 1.15) : raw;
      const scale = (phone >= 1 ? Math.floor(phone * dpr) / dpr : phone) * dpr;
      const small = Object.assign(document.createElement('canvas'), { width: 520, height: 128 }), ctx = small.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(plate, plate.width / 2 - 260 * scale, plate.height / 2 - 64 * scale, 520 * scale, 128 * scale, 0, 0, 520, 128);
      const mine = ctx.getImageData(0, 0, 520, 128).data;
      const theirs = home.getContext('2d').getImageData(home.width / 2 - 260, 0, 520, 128).data;
      let off = 0;
      for (let i = 0; i < mine.length; i += 4) if (Math.abs((i / 4) % 520 - 260) < 130 && ([0, 1, 2, 3].some((k) => Math.abs(mine[i + k] - theirs[i + k]) > 24))) off++;
      return off / (260 * 128);
    });
    expect(apart).toBeLessThan(0.04);
    await page.keyboard.press('Escape');
    await page.unrouteAll();
  }
});

test('layers: nothing sits on anything else, at any size of window or text', async ({ page }) => {
  await open(page, { still: true });
  const sizes = page.viewportSize().width < 700 ? [[390, 844, 100], [320, 568, 100], [390, 844, 200], [740, 360, 100]] : [[1280, 800, 100], [960, 620, 100], [1600, 1000, 150], [2560, 1440, 200], [1280, 540, 100]];
  for (const [width, height, text] of sizes) {
    await page.setViewportSize({ width, height });
    await page.evaluate((n) => { document.documentElement.style.fontSize = `${n}%`; dispatchEvent(new Event('resize')); }, text);
    await expect.poll(() => page.evaluate(() => {
      const r = [...document.querySelectorAll('.layers-item')].map((x) => x.getBoundingClientRect());
      return r.some((a, i) => r.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
    }), { message: `${width}×${height} at ${text}%` }).toBe(false);
    await expect.poll(() => page.evaluate(() => { const d = document.querySelector('.layers-overlay'); return Math.max(d.scrollWidth, document.querySelector('.layers-body').scrollWidth) - innerWidth; }), { message: `${width}×${height} at ${text}%, sideways` }).toBeLessThanOrEqual(0);
  }
});

test('layers: it looks the same from a page that isn’t home', async ({ page }) => {
  await open(page, { path: '/nothing-here', weather: RAIN, still: true });
  await expect(page.locator('.layers-meta')).toContainText('raining');
  const close = page.getByRole('button', { name: 'Close layers' });
  expect(await close.evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  expect(await page.locator('.layers-note').first().evaluate((n) => getComputedStyle(n).color !== getComputedStyle(document.querySelector('.layers-overlay')).backgroundColor)).toBe(true);
});
