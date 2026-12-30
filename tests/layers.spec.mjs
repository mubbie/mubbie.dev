// `layers` in the terminal: the waterfront pulled apart, following the sky while it's open
import { expect, test } from '@playwright/test';

// Every frame the clock plays is drawn, and a machine with no graphics chip takes its time
test.describe.configure({ timeout: 90_000 });

const SUN = { code: 113, desc: 'Sunny', f: 65, c: 18, windDir: 'NW', windMph: 6, humidity: 55, cloud: 10, mm: 0, miles: 10 };
const FOG = { code: 248, desc: 'Fog', f: 46, c: 8, windDir: 'S', windMph: 2, humidity: 99, cloud: 100, mm: 0, miles: 0.2 };
const RAIN = { code: 302, desc: 'Moderate rain', f: 46, c: 8, windDir: 'S', windMph: 16, gustMph: 26, humidity: 92, cloud: 95, mm: 3.5, miles: 4 };
const NOON = '2026-06-10T20:00:00Z';

async function open(page, { path = '/', weather = SUN, at = NOON, still = false } = {}) {
  await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
  await page.route('**/api/**', (r) => r.fulfill(r.request().url().includes('/api/weather') ? { json: weather } : { status: 503, json: {} }));
  await page.clock.install({ time: new Date(at) });
  // Safari's engine takes a tenth of a second to draw each one without a graphics chip, so it draws 20 a second
  if (/webkit|iphone/.test(test.info().project.name)) await page.addInitScript(() => { window.requestAnimationFrame = (run) => setTimeout(() => run(performance.now()), 50); window.cancelAnimationFrame = (id) => clearTimeout(id); });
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
// Lets the wait before Seattle's own sky comes back go by without drawing all of it, then plays the way back
const goBack = async (page) => { await page.clock.fastForward(20000); await page.clock.runFor(4000); };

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

// Where the rider is on the screen, going by the orange of the jersey and the bike, and how high up
const rider = (page) => page.locator('.layers-canvas').evaluate((c) => {
  const { data, width } = c.getContext('2d').getImageData(0, 0, c.width, c.height), k = c.width / c.clientWidth, box = c.getBoundingClientRect();
  let x = 0, y = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] > 225 && data[i + 1] > 70 && data[i + 1] < 175 && data[i + 2] < 80 && data[i + 3] > 200) { n++; x += (i / 4) % width; y += Math.floor(i / 4 / width); }
  return { x: box.left + x / n / k, y: box.top + y / n / k, n };
});
// They ride in from one side and out the other, so wait until they're well in view
const riding = async (page) => {
  const { x, width } = await page.locator('.layers-canvas').boundingBox();
  for (let i = 0; i < 120; i++) {
    const at = await rider(page), along = (at.x - x) / width;
    if (at.n > 8 && along > 0.42 && along < 0.58) return at;
    await page.clock.runFor(500);
  }
  throw new Error('the rider never came by');
};
const press = (page, at) => (test.info().project.use.hasTouch ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y));
const pressed = (page) => page.locator('.layers-label[aria-pressed="true"]');

for (const stacked of [false, true]) {
  test(`layers: the rider hops when tapped, ${stacked ? 'stacked' : 'pulled apart'}`, async ({ page }) => {
    await open(page);
    await settle(page);
    if (stacked) { await page.getByRole('button', { name: 'Stack' }).click(); await settle(page); }
    const before = await riding(page);
    await press(page, before);
    let top = before.y;
    for (let i = 0; i < 14; i++) { await page.clock.runFor(70); top = Math.min(top, (await rider(page)).y); }
    expect(before.y - top).toBeGreaterThan(3);
    // It was for the rider, so no layer was picked out and the day stayed where it was
    await expect(pressed(page)).toHaveCount(0);
    await expect(page.locator('.layers-meta')).toContainText('daytime');
  });
}

test('layers: a tap on the open sky runs the day on, and it goes back to Seattle’s by itself', async ({ page }) => {
  await open(page);
  await settle(page);
  await page.getByRole('button', { name: 'Stack' }).click();
  await settle(page);
  const box = await page.locator('.layers-canvas').boundingBox(), meta = page.locator('.layers-meta'), light = page.locator('.layers-item[data-layer="0"] .layers-note');
  await press(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 - 48 });
  await expect(meta).toContainText('sunset');
  await page.clock.runFor(4000);
  await expect(light).toContainText('2.00');
  // It stays that way pulled apart
  await page.getByRole('button', { name: 'Pull apart' }).click();
  await settle(page);
  await expect(meta).toContainText('sunset');
  await page.mouse.move(5, 5);
  await goBack(page);
  await expect(meta).toContainText('daytime');
  // The same from the keyboard, and with less motion
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.press('t');
  await expect(meta).toContainText('sunset');
  await expect(light).toContainText('2.00');
});

test('layers: pulled apart, the open sky and its button do the same, and a resting mouse doesn’t hold it', async ({ page }) => {
  await open(page);
  await settle(page);
  const meta = page.locator('.layers-meta'), box = await page.locator('.layers-canvas').boundingBox();
  // The sky's plate is the furthest back, so look for a bit of it with nothing in front
  const spot = async () => { for (let y = 0.92; y > 0.6; y -= 0.03) for (const x of [0.5, 0.42]) { await press(page, { x: box.x + box.width * x, y: box.y + box.height * y }); await page.clock.runFor(100); if (!(await meta.textContent()).startsWith('daytime')) return true; } return false; };
  expect(await spot()).toBe(true);
  await expect(meta).toContainText('sunset');
  await goBack(page);
  await expect(meta).toContainText('daytime');
  const day = page.getByRole('button', { name: 'Another time of day' });
  await day.focus();
  await page.keyboard.press('Enter');
  await expect(meta).toContainText('sunset');
});

test('layers: no sun is left behind under the horizon at night', async ({ page }) => {
  await open(page);
  await settle(page);
  for (const until of ['sunset', 'night']) { await page.keyboard.press('t'); await expect(page.locator('.layers-meta')).toContainText(until); await page.clock.runFor(2500); }
  await page.keyboard.press('1');
  await settle(page);
  // Orange, anywhere on the sky's plate, is only ever a sun
  const orange = await page.locator('.layers-canvas').evaluate((c) => { const { data } = c.getContext('2d').getImageData(c.width * 0.25, 0, c.width / 2, c.height * 0.6); let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i] > 225 && data[i + 1] > 90 && data[i + 1] < 170 && data[i + 2] < 90 && data[i + 3] > 200) n++; return n; });
  expect(orange).toBeLessThan(40);
});

test('layers: a tap where nothing lives still picks the layer', async ({ page }) => {
  await open(page);
  await settle(page);
  // The path's plate is empty over the rider's head
  const at = await riding(page);
  await press(page, { x: at.x + 34, y: at.y - 24 });
  await expect(page.locator('.layers-label[data-index="5"]')).toHaveAttribute('aria-pressed', 'true');
});

test('layers: stacked again, it’s the same picture the home page draws', async ({ page }) => {
  for (const weather of [SUN, FOG]) {
    await open(page, { weather, still: true });
    await expect(page.locator('.layers-meta')).toContainText(weather === FOG ? 'foggy' : 'clear');
    await page.getByRole('button', { name: 'Stack' }).click();
    // The plate's picture, taken back to the size home's is drawn at, against the same stretch of home's.
    // The trees stand at the edges, which are further apart at home, so this is the middle
    const apart = await page.evaluate(() => {
      const plate = document.querySelector('.layers-canvas'), home = document.querySelector('#skyline'), dpr = plate.width / plate.clientWidth;
      const upright = document.querySelector('.layers-compact') && plate.clientWidth < 480 && innerHeight > innerWidth;
      // A phone gets as much of the shore as home gives it, at the same size
      const unit = Math.min(Math.floor(plate.width / 240), Math.round(1.5 * dpr)), wide = upright ? home.width : 520;
      const fits = Math.min((plate.clientWidth - 96) / 520, (plate.clientHeight - 64) / 128, 4), scale = upright ? unit : Math.floor(fits * dpr);
      const small = Object.assign(document.createElement('canvas'), { width: wide, height: 128 }), ctx = small.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(plate, plate.width / 2 - wide / 2 * scale, plate.height / 2 - 64 * scale, wide * scale, 128 * scale, 0, 0, wide, 128);
      const mine = ctx.getImageData(0, 0, wide, 128).data, theirs = home.getContext('2d').getImageData(home.width / 2 - wide / 2, 0, wide, 128).data;
      const half = Math.min(130, wide / 2 - 30);
      let off = 0;
      for (let i = 0; i < mine.length; i += 4) if (Math.abs((i / 4) % wide - wide / 2) < half && ([0, 1, 2, 3].some((k) => Math.abs(mine[i + k] - theirs[i + k]) > 24))) off++;
      return off / (half * 2 * 128);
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

test('layers: with the arrow keys, the note picked is never behind the picture', async ({ page }) => {
  await open(page, { still: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.layers-overlay')).toHaveClass(/layers-compact/);
  for (const key of [...Array(6).fill('ArrowDown'), ...Array(5).fill('ArrowUp')]) {
    await page.keyboard.press(key);
    await expect.poll(() => page.evaluate(() => {
      const el = document.activeElement, r = el.getBoundingClientRect();
      return el.matches('.layers-label') && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + 8));
    }), { message: key }).toBe(true);
  }
});

test('layers: it looks the same from a page that isn’t home', async ({ page }) => {
  await open(page, { path: '/nothing-here', weather: RAIN, still: true });
  await expect(page.locator('.layers-meta')).toContainText('raining');
  const close = page.getByRole('button', { name: 'Close layers' });
  expect(await close.evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  expect(await page.locator('.layers-note').first().evaluate((n) => getComputedStyle(n).color !== getComputedStyle(document.querySelector('.layers-overlay')).backgroundColor)).toBe(true);
});

test('layers: turning the phone keeps the picture, also with less motion', async ({ page }) => {
  await open(page, { still: true });
  const drawn = () => page.locator('.layers-canvas').evaluate((c) => { const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height); let n = 0; for (let i = 3; i < data.length; i += 4) if (data[i]) n++; return n / (data.length / 4); });
  const before = await drawn();
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width: height, height: width });
  await page.clock.runFor(500);
  await page.setViewportSize({ width, height });
  await page.clock.runFor(500);
  expect(await drawn()).toBeGreaterThan(before * 0.95);
});
