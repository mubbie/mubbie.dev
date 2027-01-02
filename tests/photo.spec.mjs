// The photo on the home page: it swings on its tape, the tape peels off, and there's another photo behind it
import { test, expect as check } from '@playwright/test';

// GitHub's machines can take seconds to draw what takes a moment here
const expect = check.configure({ timeout: 15_000 });
test.slow();

const calm = { emoji: '', code: 113, desc: 'Sunny', f: 60, c: 16, windDir: 'W', windMph: 3, humidity: 50 };
const storm = { ...calm, code: 389, desc: 'Moderate or heavy rain with thunder', f: 58, windDir: 'SW', windMph: 26, gustMph: 48, cloud: 100, mm: 6, miles: 3 };
const PRINT = '.hero .me';

async function open(page, weather = calm) {
  const errors = [];
  // Safari's own notice when the screen turns, with or without the photo
  page.on('pageerror', (e) => !/^ResizeObserver loop/.test(e.message) && errors.push(e.message));
  await page.route('**/api/weather', (r) => r.fulfill({ json: weather }));
  await page.goto('/');
  // The photo's own code comes in after the page
  await expect.poll(() => page.locator(PRINT).evaluate((f) => f.getBoundingClientRect().width)).toBeGreaterThan(60);
  await page.waitForTimeout(1200);
  return errors;
}
const angle = (page) => page.locator(PRINT).evaluate((f) => parseFloat(f.style.rotate) || 0);
const wider = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function peel(page, end = 1) {
  const r = await page.locator(PRINT).boundingBox();
  const k = r.width / 290;
  const [x, y] = [r.x + r.width / 2 + end * 40 * k, r.y + 14 * k];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 24; i++) await page.mouse.move(x - end * i * 8 * k, y - i * 3 * k);
  await page.mouse.up();
}

// Holds the fall in the air, just after the tape comes free of the wall, however slow the computer is
async function holdFall(page, at = '.scrap canvas') {
  await page.evaluate((at) => {
    const raf = window.requestAnimationFrame.bind(window);
    let held = [];
    window.requestAnimationFrame = (then) => raf((now) => {
      if (held && document.querySelector(at)) held.push(then);
      else then(now);
    });
    window.fallHeld = () => held?.length > 0;
    window.letFall = () => { const waiting = held; held = null; for (const then of waiting) raf(then); };
  }, at);
  return { inAir: () => page.waitForFunction(() => window.fallHeld()), letGo: () => page.evaluate(() => window.letFall()) };
}

test('photo: pulled aside it follows, and let go it swings back to rest', async ({ page }) => {
  const errors = await open(page);
  const r = await page.locator(PRINT).boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height * 0.8);
  await page.mouse.down();
  for (let i = 1; i <= 14; i++) { await page.mouse.move(r.x + r.width / 2 - i * r.width / 20, r.y + r.height * 0.8); await page.waitForTimeout(16); }
  await expect.poll(async () => Math.abs(await angle(page))).toBeGreaterThan(6);
  expect(await wider(page)).toBeLessThanOrEqual(0);
  await page.mouse.up();
  await expect.poll(async () => Math.abs(await angle(page)), { timeout: 15_000 }).toBeLessThan(0.6);
  expect(errors).toEqual([]);
});

test('photo: pull the tape off and it falls, lies down and shows the one behind, and waits for a tap', async ({ page }) => {
  const errors = await open(page);
  await peel(page);
  await expect(page.locator(PRINT)).toHaveClass(/flat/);
  await expect(page.locator('.hero .under')).toHaveAttribute('aria-hidden', 'true');
  expect(await page.locator('.hero .under img').evaluate((i) => i.naturalWidth)).toBe(480);
  // Lying down it leaves the words alone
  const [card, name] = [await page.locator(PRINT).boundingBox(), await page.locator('.hero h1 em').boundingBox()];
  expect(card.y >= name.y + name.height - 4 || card.x >= name.x + name.width).toBe(true);
  expect(await wider(page)).toBeLessThanOrEqual(0);
  await page.waitForTimeout(10_000);
  const print = page.locator(PRINT);
  await expect(print).toHaveClass(/flat/);
  const floor = await print.boundingBox();
  const scrap = page.locator('.scrap');
  await expect(scrap).toHaveAttribute('aria-hidden', 'true');
  const tape = await scrap.locator('canvas').boundingBox();
  expect(tape.y + tape.height / 2).toBeGreaterThan(floor.y);
  expect(tape.y + tape.height / 2).toBeLessThan(floor.y + floor.height);
  expect(floor.height).toBeCloseTo(card.height, 0);
  await page.mouse.move(floor.x + floor.width / 2, floor.y + floor.height / 2);
  await print.evaluate((f) => {
    f.heights = [];
    function sample() {
      f.heights.push([performance.now(), f.getBoundingClientRect().height]);
      if (f.classList.contains('loose')) requestAnimationFrame(sample);
    }
    sample();
  });
  await page.mouse.down();
  await page.waitForTimeout(100);
  expect((await print.boundingBox()).height).toBeLessThan(floor.height * 1.3);
  await page.mouse.up();
  await expect(print).not.toHaveClass(/loose|untaped/);
  const heights = await print.evaluate((f) => f.heights);
  expect(heights.length).toBeGreaterThan(2);
  const full = (await print.boundingBox()).height;
  // It never jumps. A slow computer leaves out frames, so only ones close together are compared
  for (let i = 1; i < heights.length; i++) if (heights[i][0] - heights[i - 1][0] < 40) expect(Math.abs(heights[i][1] - heights[i - 1][1])).toBeLessThan(full * 0.32);
  expect(await print.evaluate((f) => f.sheet)).toBeNull();
  await expect(page.locator('.scrap, .sheet')).toHaveCount(0);
  expect(await wider(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('photo: another one is behind it in the rain', async ({ page }) => {
  await open(page, storm);
  // hover() would wait for it to hold still, and in this wind it doesn't
  const r = await page.locator(PRINT).boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await expect(page.locator('.hero .under img')).toHaveAttribute('src', /under\/(rain|christmas)\.webp$/);
});

test('photo: with reduced motion it stays where it is', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, storm);
  await peel(page);
  await page.waitForTimeout(500);
  await expect(page.locator(PRINT)).not.toHaveClass(/loose|untaped/);
  expect(await angle(page)).toBe(0);
});

for (const pause of ['Reduce Motion', 'the page pause']) {
  test(`photo: ${pause} during the fall settles both pieces and a tap returns the print immediately`, async ({ page }) => {
    const errors = await open(page);
    const print = page.locator(PRINT);
    const original = await print.boundingBox();
    const fall = await holdFall(page);
    await peel(page);
    await fall.inAir();
    const tape = page.locator('.scrap canvas');
    await expect(tape).toHaveCount(1);
    await expect(print).not.toHaveClass(/flat/);
    if (pause === 'Reduce Motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    else await page.getByRole('button', { name: 'Pause the motion here' }).evaluate(button => button.click());
    // It settles without another frame
    await expect(print).toHaveClass(/flat/);
    await fall.letGo();
    const floor = await print.boundingBox(), scrap = await tape.boundingBox();
    expect(scrap.y + scrap.height / 2).toBeGreaterThan(floor.y);
    expect(scrap.y + scrap.height / 2).toBeLessThan(floor.y + floor.height);
    // Held for over a second, so the page looks at the wind while it's pressed
    await page.mouse.move(floor.x + floor.width / 2, floor.y + floor.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1100);
    await page.mouse.up();
    await expect(print).not.toHaveClass(/loose|untaped/);
    await expect(page.locator('.scrap, .sheet')).toHaveCount(0);
    expect((await print.boundingBox()).height).toBeGreaterThan(original.height * 0.9);
    expect(errors).toEqual([]);
  });
}

test('photo: turning mid-peel keeps the loose end under the same grip', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page);
  const print = page.locator(PRINT);
  const r = await print.boundingBox();
  const x = r.x + r.width / 2 + 18, y = r.y + 7;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 32, y);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => print.locator('.tape').evaluate(c => parseFloat(c.style.width))).toBeGreaterThan(400);
  await page.mouse.move(x - 42, y);
  await expect(print).not.toHaveClass(/loose/);
  await page.mouse.move(x - 130, y);
  await page.mouse.up();
  await expect(print).toHaveClass(/loose/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(print).toHaveClass(/flat/);
  expect(errors).toEqual([]);
});

test('photo: rotating in flight keeps the tape aloft and the paper curved', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Check the WebGL mesh in Chromium');
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page);
  const fall = await holdFall(page, 'body:has(.me.meshed) .scrap canvas');
  await peel(page);
  await fall.inAir();
  const print = page.locator(PRINT);
  const tape = page.locator('.scrap canvas');
  await expect(tape).toHaveCount(1);
  await expect(print).toHaveClass(/meshed/);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => print.evaluate(f => f.offsetWidth)).toBeGreaterThan(200);
  await expect.poll(() => tape.evaluate(c => parseFloat(c.style.width))).toBeGreaterThan(400);
  const card = await print.boundingBox(), scrap = await tape.boundingBox();
  expect(scrap.y + scrap.height / 2).toBeLessThan(card.y + card.height / 2);
  await expect(print).toHaveClass(/meshed/);
  await fall.letGo();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(print).toHaveClass(/flat/);
  await expect(print).toHaveClass(/meshed/);
  expect(await tape.evaluate(c => parseFloat(c.style.width))).toBeLessThan(250);
  expect(await wider(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('photo: keyboard focus marks the print and Enter and Space work both ways', async ({ page, browserName }) => {
  const errors = await open(page);
  const print = page.locator(PRINT);
  const action = page.getByRole('button', { name: 'Take the photo down' });
  await expect(action).toHaveCount(1);
  await expect(action).toHaveCSS('pointer-events', 'none');
  if (browserName === 'chromium') {
    await page.locator('.hero .punch a').last().focus();
    await page.keyboard.press('Tab');
  } else await action.focus();
  await expect(action).toBeFocused();
  await expect(print).toHaveCSS('outline-style', 'solid');
  const fall = await holdFall(page);
  await page.keyboard.press('Enter');
  await expect(print).toHaveClass(/loose/);
  await expect(print).not.toHaveClass(/flat/);
  await expect(page.locator('.hero .under img')).toBeVisible();
  await fall.letGo();
  await expect(print).toHaveClass(/flat/);
  await expect(page.getByRole('button', { name: 'Put the photo back up' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(print).not.toHaveClass(/loose|untaped/);
  await expect(action).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.press('Space');
  await expect(print).toHaveClass(/flat/);
  await page.keyboard.press('Enter');
  await expect(print).not.toHaveClass(/loose|untaped/);
  expect(errors).toEqual([]);
});

test('photo: a tap on the raised corner outside the figure puts it back', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Check the WebGL mesh in Chromium');
  await page.setViewportSize({ width: 320, height: 700 });
  const errors = await open(page);
  await peel(page, -1);
  const print = page.locator(PRINT);
  await expect(print).toHaveClass(/flat/);
  const [x, y, inside] = await print.evaluate(f => {
    const [x, y] = f.sheet.at(5, 4);
    return [x, y, f.contains(document.elementFromPoint(x, y))];
  });
  expect(inside).toBe(false);
  if (await page.evaluate(() => navigator.maxTouchPoints)) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(print).not.toHaveClass(/loose|untaped/);
  expect(errors).toEqual([]);
});

test('photo: a slow press puts it back too, and a drag does not', async ({ page }) => {
  const errors = await open(page);
  await peel(page);
  const print = page.locator(PRINT);
  await expect(print).toHaveClass(/flat/);
  const r = await print.boundingBox();
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 5; i++) await page.mouse.move(x + (i * r.width) / 12, y);
  await page.waitForTimeout(500);
  await page.mouse.up();
  await expect(print).toHaveClass(/loose.*flat/);
  const at = await print.boundingBox();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await expect(print).not.toHaveClass(/loose|untaped/);
  expect(errors).toEqual([]);
});

// How much of a canvas has something on it
const drawn = (page, at) => page.evaluate((at) => {
  const c = document.querySelector(at);
  if (!c?.width) return 0;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 24) n++;
  return n / (d.length / 4);
}, at);

test('photo: the one behind starts out dry, and the rain gets to it', async ({ page }) => {
  const errors = await open(page, storm);
  await expect(page.locator('.hero .under .season')).toHaveCount(0);
  await peel(page);
  await expect(page.locator(PRINT)).toHaveClass(/loose/);
  await expect(page.locator('.hero .under .season')).toHaveCount(1);
  const first = await drawn(page, '.hero .under .season');
  await expect.poll(() => drawn(page, '.hero .under .season'), { timeout: 15_000 }).toBeGreaterThan(first + 0.004);
  expect(await wider(page)).toBeLessThanOrEqual(0);
  // Back up, there's still only one of everything
  await expect(page.locator(PRINT)).toHaveClass(/flat/);
  const r = await page.locator(PRINT).boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await expect(page.locator(PRINT)).not.toHaveClass(/loose/);
  await expect(page.locator('.hero > .air')).toHaveCount(2);
  await expect(page.locator('.hero .under .season')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('photo: with reduced motion the keyboard button still brings out the one behind, already wet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await open(page, storm);
  await expect(page.locator('.hero .under')).toHaveCount(0);
  await page.getByRole('button', { name: 'Take the photo down' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(PRINT)).toHaveClass(/flat/);
  await expect(page.locator('.hero .under img')).toHaveAttribute('src', /under/);
  await expect.poll(() => drawn(page, '.hero .under .season')).toBeGreaterThan(0.004);
  expect(errors).toEqual([]);
});
