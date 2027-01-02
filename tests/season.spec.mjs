// The season on the photo, and the terminal's receipt and credits
import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const phone = (testInfo) => ['iphone', 'android'].includes(testInfo.project.name);
const PHOTO = '.me[data-season]';
const calm = { emoji: '', code: 113, desc: 'Sunny', f: 60, c: 16, windDir: 'W', windMph: 3, humidity: 50 };

async function open(page, date, { weather = calm, path = '/' } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/weather', (r) => r.fulfill({ json: weather }));
  if (date) await page.clock.install({ time: new Date(`${date}T20:00:00Z`) });
  await page.goto(path);
  return errors;
}
// How much is drawn on the photo's canvas, 0 to 1, in the strip along the print's top edge
const settled = (page) => page.evaluate(() => {
  const c = document.querySelector('.me .season');
  const { data } = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height * 0.3));
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 200) n++;
  return n / (data.length / 4);
});

for (const [kind, date] of [['winter', '2027-01-10'], ['spring', '2027-04-01'], ['summer', '2027-07-10'], ['fall', '2027-10-25']]) {
  test(`photo: ${kind} settles on it, and the page gets no wider`, async ({ page }) => {
    const errors = await open(page, date);
    await expect(page.locator(PHOTO)).toHaveAttribute('data-season', kind, { timeout: 15_000 });
    await expect.poll(() => settled(page)).toBeGreaterThan(0.0005);
    // The screen's own width: a page that's too wide stretches innerWidth on phones
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    const canvas = page.locator('.me .season');
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas).toHaveCSS('pointer-events', 'none');
    expect(errors).toEqual([]);
  });
}

test('photo: bare between seasons, dressed on the day one starts', async ({ page }) => {
  await open(page, '2027-03-11');
  await page.waitForTimeout(1200);
  await expect(page.locator('.me .season')).toHaveCount(0);
  await page.clock.fastForward('24:00:00');
  await expect(page.locator(PHOTO)).toHaveAttribute('data-season', 'spring', { timeout: 15_000 });
});

test('photo: it snows when it snows in Seattle', async ({ page }) => {
  await open(page, '2027-01-10');
  await expect(page.locator(PHOTO)).toHaveAttribute('data-season', 'winter', { timeout: 15_000 });
  const usual = await settled(page);
  // In any month, and with a lot more of it
  await open(page, '2027-03-05', { weather: { ...calm, code: 338, desc: 'Heavy snow' } });
  await expect(page.locator(PHOTO)).toHaveAttribute('data-season', 'winter', { timeout: 15_000 });
  await expect.poll(() => settled(page)).toBeGreaterThan(usual * 1.2);
});

test('photo: on a slow connection the snow has as much room as ever', async ({ page }) => {
  const wide = () => page.locator('.me .season').evaluate((c) => c.width);
  await open(page, '2027-01-10');
  await expect(page.locator(PHOTO)).toHaveAttribute('data-season', 'winter', { timeout: 15_000 });
  const usual = await wide();
  // Its code comes in late, with the print already swinging
  await page.route(/\/chunks?[-/].*\.js|\/photo[^/]*\.js/, async (r) => { await new Promise((done) => setTimeout(done, 1200)); await r.fallback(); });
  await page.reload();
  await expect(page.locator(PHOTO)).toHaveAttribute('data-season', 'winter', { timeout: 15_000 });
  expect(await wide()).toBe(usual);
});

test('photo: the rain falls straight past the leaves', async ({ page }) => {
  await open(page, '2027-10-25', { weather: { ...calm, code: 389, desc: 'Moderate or heavy rain with thunder', windMph: 26 } });
  await expect(page.locator(PHOTO)).toHaveAttribute('data-season', 'fall', { timeout: 15_000 });
  // Each leaf turns the canvas. It has to be straight again for the rain
  const turned = () => page.locator('.hero .air').first().evaluate((c) => { const m = c.getContext('2d').getTransform(); return Math.abs(m.b) + Math.abs(m.c); });
  for (let i = 0; i < 6; i++) { expect(await turned()).toBe(0); await page.waitForTimeout(120); }
});

test('photo: it lies around the edges, and the face and the signature stay clear', async ({ page }) => {
  for (const [kind, date] of [['winter', '2027-01-10'], ['spring', '2027-04-01'], ['fall', '2027-10-25']]) {
    // Without motion only what has settled is drawn
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, date);
    await expect(page.locator(PHOTO)).toHaveAttribute('data-season', kind, { timeout: 15_000 });
    // The share of each part of the print that's covered, in parts of its width and height
    const covered = await page.evaluate(() => {
      const fig = document.querySelector('.me');
      const c = fig.querySelector('.season');
      const [room, dpr] = [-parseFloat(c.style.left), c.height / parseFloat(c.style.height)];
      const part = (x, y, w, h) => {
        const { data } = c.getContext('2d').getImageData((room + x * fig.offsetWidth) * dpr, (room + y * fig.offsetHeight) * dpr, w * fig.offsetWidth * dpr, h * fig.offsetHeight * dpr);
        let n = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 120) n++;
        return n / (data.length / 4);
      };
      return { foot: part(0.03, 0.8, 0.25, 0.14), face: part(0.3, 0.3, 0.38, 0.32), signature: part(0.45, 0.8, 0.45, 0.16) };
    });
    expect(covered.foot, kind).toBeGreaterThan(0.05);
    expect(covered.face, kind).toBeLessThan(0.02);
    expect(covered.signature, kind).toBeLessThan(0.06);
  }
});

test('photo: a cursor brushes the leaves off, and more come down', async ({ page }, testInfo) => {
  test.skip(phone(testInfo), 'a cursor');
  test.setTimeout(90_000); // every picture is drawn, and a machine with no graphics chip takes its time
  await open(page, '2027-10-25');
  await expect(page.locator(PHOTO)).toHaveCount(1);
  const before = await settled(page);
  const box = await page.locator('.me').boundingBox();
  await page.mouse.move(box.x - 30, box.y + 4);
  // Along the top, then back across the corners of the picture
  for (const [y, back] of [[4, false], [40, true], [70, false]]) {
    // In a few long strokes: on a slow machine many short ones look like a slow hand, which only nudges the leaves
    for (let i = 0; i <= 5; i++) await page.mouse.move(box.x - 30 + ((box.width + 60) * (back ? 5 - i : i)) / 5, box.y + y + (i % 2) * 10);
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
  // The rest is played on the page's clock, 20 pictures a second. A slow machine draws fewer than that, and there
  // the leaves fall in slow motion: by a real clock they'd be late
  await page.evaluate(() => {
    window.requestAnimationFrame = (run) => setTimeout(() => run(performance.now()), 50);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
  const play = async (secs, done) => {
    let now = await settled(page);
    for (let i = 0; i < secs * 2 && !done(now); i++) {
      await page.clock.runFor(500);
      now = await settled(page);
    }
    return now;
  };
  expect(await play(5, (now) => now < before * 0.6)).toBeLessThan(before * 0.6);
  // They take about 12 seconds to come back
  expect(await play(25, (now) => now > before * 0.7)).toBeGreaterThan(before * 0.7);
});

test('photo: with reduced motion it lies still, and still brushes off', async ({ page }, testInfo) => {
  test.skip(phone(testInfo), 'a cursor');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await open(page, '2027-04-01');
  await expect(page.locator(PHOTO)).toHaveCount(1);
  const picture = () => page.evaluate(() => document.querySelector('.me .season').toDataURL());
  const first = await picture();
  await page.waitForTimeout(700);
  expect(await picture()).toBe(first);
  const box = await page.locator('.me').boundingBox();
  for (let i = 0; i <= 12; i++) await page.mouse.move(box.x + (box.width * i) / 12, box.y + 4);
  expect(await picture()).not.toBe(first);
  expect(errors).toEqual([]);
});

test('photo: it stops while motion is paused', async ({ page }) => {
  await open(page, '2027-01-10');
  await expect(page.locator(PHOTO)).toHaveCount(1);
  const button = page.getByRole('button', { name: 'Pause the motion here' });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  const picture = () => page.evaluate(() => document.querySelector('.me .season').toDataURL());
  const first = await picture();
  await page.waitForTimeout(500);
  expect(await picture()).toBe(first);
});

test('photo: turning the phone keeps it inside the screen', async ({ page }) => {
  await open(page, '2027-10-25');
  await expect(page.locator(PHOTO)).toHaveCount(1);
  for (const size of [{ width: 844, height: 390 }, { width: 320, height: 640 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    await expect.poll(() => page.evaluate(() => { const m = document.querySelector('.me'); return Math.abs(parseFloat(m.querySelector('.season').style.height) - m.offsetHeight - (m.offsetWidth < 200 ? 92 : 208)); })).toBeLessThan(2);
  }
});

test('photo: a printed page leaves the season out', async ({ page }) => {
  await open(page, '2027-10-25');
  await expect(page.locator('.me .season')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.me .season')).toBeHidden();
});

// ─── The receipt ───
async function terminal(page) {
  if (await page.locator('#shade').count() && await page.locator('#shade').isHidden()) await page.keyboard.press('/');
  const input = page.locator('#terminal-input');
  await input.focus();
  await expect(page.locator('#terminal[data-ready]')).toHaveCount(1);
  return input;
}
async function type(page, line) {
  const input = await terminal(page);
  await input.fill(line);
  await input.press('Enter');
}
// It prints a line at a time, which takes a slow machine a while
const printed = (page) => expect(page.locator('.receipt-slip:not([data-printing]) .receipt-paper').last()).toBeVisible({ timeout: 20_000 });

test('receipt: the pages, the essay and the time, counted in this tab only', async ({ page, context }) => {
  const sent = [];
  context.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`); });
  await context.route('https://notebook.mubbie.dev/**', (r) => r.fulfill({ body: 'the essay' }));
  const errors = await open(page, null, { path: '/favorites' });
  await page.waitForTimeout(1300);
  await page.goto('/');
  const essay = page.locator('.writing-item').first();
  const title = (await essay.locator('h3').textContent()).trim();
  await essay.evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); });
  await type(page, 'receipt');
  await printed(page);
  const paper = page.locator('.receipt-paper');
  await expect(paper.locator('.receipt-row').first()).toHaveText(/^Favorite things 0:0[1-9]$/);
  await expect(paper).toContainText('Home');
  expect((await paper.innerText()).replace(/\s+/g, ' ')).toContain(title.replace(/\s+/g, ' ').slice(0, 20));
  await expect(paper).toContainText('min read');
  await expect(paper).toContainText('$0.00');
  // Another tab starts from nothing
  const other = await context.newPage();
  await other.goto('/places');
  expect(await other.evaluate(() => JSON.parse(sessionStorage.getItem('mubbie-visit')).pages.map(([name]) => name))).toEqual(['Places']);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Favorite things');
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('receipt: Save it keeps a picture, made in the browser', async ({ page }, testInfo) => {
  test.skip(phone(testInfo), 'phones get their own share sheet');
  await open(page);
  await type(page, 'receipt');
  await printed(page);
  const asked = [];
  page.on('request', (r) => { if (!/^(blob|data):/.test(r.url()) && !r.url().includes('/api/')) asked.push(r.url()); });
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save it' }).press('Enter')]);
  await expect(page.getByRole('button', { name: 'Save it' })).toBeFocused();
  expect(file.suggestedFilename()).toBe('mubbie-dev-receipt.png');
  const png = await readFile(await file.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBeGreaterThan(900); // its width
  expect(asked).toEqual([]);
});

test('receipt: phones share the picture', async ({ page }, testInfo) => {
  test.skip(!phone(testInfo), 'phones');
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async ({ files }) => { window.__shared = [files[0].name, files[0].type, files[0].size > 5000]; };
  });
  await open(page);
  await type(page, 'receipt');
  await printed(page);
  const save = page.getByRole('button', { name: 'Save it' });
  const box = await save.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await save.tap();
  await expect.poll(() => page.evaluate(() => window.__shared)).toEqual(['mubbie-dev-receipt.png', 'image/png', true]);
});

for (const colorScheme of ['light', 'dark']) {
  test(`receipt: an accessibility scan finds nothing (${colorScheme})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'one browser is enough');
    await page.emulateMedia({ colorScheme });
    await open(page);
    await type(page, 'receipt');
    await printed(page);
    const { violations } = await new AxeBuilder({ page }).include('.receipt-slip').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([]);
  });
}

test('receipt: it works on a page that is not there', async ({ page }) => {
  await open(page, null, { path: '/not-a-page' });
  // Its terminal loads once someone starts typing
  await page.locator('#terminal-input').pressSequentially('receipt');
  await page.keyboard.press('Enter');
  await printed(page);
  await expect(page.locator('.receipt-row').first()).toContainText('A wrong turn');
  await expect(page.locator('.receipt-paper')).toContainText('$0.00');
});

test('receipt: it pipes as text, and Ctrl+C prints the rest at once', async ({ page }) => {
  await open(page);
  await type(page, 'receipt | grep Total');
  await expect(page.locator('#terminal-history')).toContainText(/Total \.+ \$0\.00/);
  await expect(page.locator('.receipt-slip')).toHaveCount(0);
  await type(page, 'receipt');
  await expect(page.locator('.receipt-slip[data-printing]')).toHaveCount(1);
  await page.keyboard.press('Control+c');
  await expect(page.locator('.receipt-slip[data-printing]')).toHaveCount(0, { timeout: 300 });
  const [feed, paper] = await page.evaluate(() => ['.receipt-feed', '.receipt-paper'].map((s) => document.querySelector(s).offsetHeight));
  expect(feed).toBeGreaterThanOrEqual(paper);
});

for (const width of [320, 360, 390]) {
  test(`receipt: fits a screen ${width} wide, with the button in reach`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await open(page);
    await type(page, 'receipt');
    await printed(page);
    const fit = await page.evaluate(() => {
      const log = document.querySelector('#terminal-history');
      return { sideways: log.scrollWidth - log.clientWidth, spill: Math.max(...[...document.querySelectorAll('.receipt-row')].map((r) => r.scrollWidth - r.clientWidth)), page: document.documentElement.scrollWidth };
    });
    expect(fit).toEqual({ sideways: 0, spill: 0, page: width });
  });
}

test('receipt: its paper leaves the chat’s “read by” line alone', async ({ page }) => {
  await open(page);
  await page.locator('.chat').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Who read this' }).click({ timeout: 15_000 });
  const line = page.locator('.chat .receipt');
  await expect(line).toBeVisible();
  const look = await line.evaluate((el) => ({ margin: getComputedStyle(el).margin, slot: getComputedStyle(el, '::before').content }));
  expect(look).toEqual({ margin: '0px', slot: 'none' });
});

test('credits: everyone who inspired the site has a link, once', async ({ page }) => {
  await open(page);
  await type(page, 'credits');
  const links = await page.locator('#terminal-history a[target="_blank"]').evaluateAll((all) => all.map((a) => [a.href, a.firstChild.textContent]));
  const people = links.filter(([href]) => !/openstreetmap|ridewithgps/.test(href));
  expect(people).toHaveLength(60);
  expect(new Set(people.map(([href]) => href)).size).toBe(60);
  for (const host of ['vitorialima.com', 'spaceneedle.com', 'rockstargames.com', 'danizer.es', 'hallee.me', 'nedimyer.xyz', 'tcosta.com', 'antwi.dev', 'landonorris.com', 'zarazhang.com', 'calissa.ai', 'fortuneking.dev', 'portfolios.here', 'lanternwick', 'solenne', 'baothiento.com', 'makingsoftware.com', 'modernfontstacks.com', 'raycast.com', 'samwho.dev']) {
    expect(people.some(([href]) => href.includes(host)), host).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('credits: the link in the footer runs it in the terminal', async ({ page }) => {
  await page.goto('/');
  await page.locator('footer').getByRole('button', { name: 'credits' }).click();
  const history = page.locator('#terminal-history');
  await expect(history).toContainText('Vitoria Lima');
  await expect(history).toBeInViewport();
});
