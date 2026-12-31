// The photo beside On repeat: it sways while a song plays, and on its back is the song's cover with a play button
import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

const A = '1111111111111111111111', B = '2222222222222222222222';
// Stands in for Spotify's player: it does what it's told, and reports as the real one does
const PLAYER = `<!DOCTYPE html><script>
  let on = false, at = 0, song = '${A}', timer;
  const say = () => parent.postMessage({ type: 'playback_update', payload: { isPaused: !on, position: at, duration: 30000, playingURI: 'spotify:track:' + song } }, '*');
  addEventListener('message', ({ data }) => {
    if (!data.command) return;
    parent.postMessage({ type: 'heard', command: data.command }, '*');
    if (data.command === 'play' || data.command === 'resume') { on = true; clearInterval(timer); timer = setInterval(() => { at += 1000; say(); }, 1000); say(); }
    if (data.command === 'pause') { on = false; clearInterval(timer); say(); }
    if (data.command === 'next') { song = '${B}'; at = 0; say(); }
  });
  parent.postMessage({ type: 'ready' }, '*');
</script>`;
const PIC = (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300"><rect width="300" height="300" fill="${color}"/></svg>`;

async function open(page, { known = true } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const asked = [];
  page.on('request', (r) => { if (/spotify|scdn/.test(new URL(r.url()).hostname)) asked.push(r.url()); });
  await page.route('https://open.spotify.com/embed/**', (r) => r.fulfill({ contentType: 'text/html', body: PLAYER }));
  await page.route('https://open.spotify.com/oembed?**', (r) => {
    const id = decodeURIComponent(r.request().url()).split('/').pop();
    if (!known) return r.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
    return r.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: { title: id === A ? 'First Song' : 'Second Song', thumbnail_url: `https://image-cdn-ak.spotifycdn.com/image/${id}` } });
  });
  await page.route('https://image-cdn-ak.spotifycdn.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: PIC(r.request().url().endsWith(A) ? '#a33' : '#33a') }));
  await page.addInitScript(() => {
    window.__violations = []; window.__heard = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    addEventListener('message', (e) => { if (e.data?.type === 'heard') window.__heard.push(e.data.command); });
  });
  await page.goto('/favorites#songs');
  const me = page.locator('#songs .me');
  await expect(me).toHaveClass(/\bpl\b/);
  await me.scrollIntoViewIfNeeded();
  return { me, errors, asked, heard: () => page.evaluate(() => window.__heard.filter((c) => c !== 'load_complete_ack')) };
}
async function flick(page, me) {
  const r = await me.boundingBox();
  const [x, y] = [r.x + r.width / 2, r.y + r.height * 0.8];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x - i * (r.width / 9), y);
  await page.mouse.up();
}

// It sways, so it's never still enough for a click that waits for that
async function press(page, button) {
  await expect(button).toBeVisible();
  // But the photo has to be done turning over, or the click lands where the button was
  let r;
  await expect.poll(async () => {
    const was = await button.locator('svg').boundingBox();
    await page.waitForTimeout(100);
    r = await button.locator('svg').boundingBox();
    return Math.hypot(r.x - was.x, r.y - was.y) + Math.abs(r.width - was.width);
  }).toBeLessThan(3);
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}

test('on repeat: the back has the cover and a button that plays and pauses the song', async ({ page }) => {
  const { me, errors, asked, heard } = await open(page);
  const back = me.locator('.pl-back');
  const button = me.locator('.pl-play');
  await expect(button).toBeHidden();
  expect(asked).toEqual([]); // nothing from Spotify until someone wants it
  await flick(page, me);
  // Before any song, it's the cover of On Repeat. The player comes in, and waits
  await expect(button).toBeVisible();
  await expect(button).toHaveAccessibleName('Play');
  await expect(back.locator('.pl-art svg')).toBeVisible();
  await expect(page.locator('#songs iframe')).toHaveCount(1);
  await page.waitForTimeout(400);
  expect(await heard()).toEqual([]);
  expect(asked).toHaveLength(1);
  await press(page, button);
  await expect(button).toHaveAccessibleName('Pause');
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  await expect(page.locator('#songs iframe')).not.toBeFocused();
  await expect(back.locator('.pl-art img')).toHaveAttribute('alt', 'The cover of First Song');
  await expect(back.locator('.pl-name')).toHaveText('First Song');
  await press(page, button);
  await expect(page.locator('#songs')).not.toHaveClass(/playing/);
  await expect(button).toHaveAccessibleName('Play');
  await press(page, button);
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  expect(await heard()).toEqual(['play', 'pause', 'resume']);
  // The next song brings its own cover, on the same side
  await page.evaluate(() => document.querySelector('#songs iframe').contentWindow.postMessage({ command: 'next' }, '*'));
  await expect(back.locator('.pl-name')).toHaveText('Second Song');
  await expect(back.locator('.pl-art img')).toHaveCount(1);
  await expect(button).toBeVisible();
  await flick(page, me);
  await expect(button).toBeHidden();
  await expect(me.locator('.pl-front img')).toBeVisible();
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  expect(await page.evaluate(() => window.__violations)).toEqual([]);
  expect(errors).toEqual([]);
});

test('on repeat: the photo sways while a song plays, and lies as it did once it stops', async ({ page }) => {
  const { me } = await open(page);
  const card = me.locator('.pl-card');
  const lie = () => card.evaluate((el) => getComputedStyle(el).transform);
  const before = await lie();
  await page.waitForTimeout(300);
  expect(await lie()).toBe(before);
  await page.getByRole('button', { name: /^Play On Repeat/ }).click();
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  await page.waitForTimeout(900);
  const one = await lie();
  await page.waitForTimeout(300);
  expect(await lie()).not.toBe(one);
  await page.evaluate(() => document.querySelector('#songs iframe').contentWindow.postMessage({ command: 'pause' }, '*'));
  await expect.poll(lie, { timeout: 8000 }).toBe(before);
  await expect(me).not.toHaveClass(/pl-go/);
});

test('on repeat: a tap on the photo makes the covers around it bounce, and they settle again', async ({ page }) => {
  const { me } = await open(page);
  const r = await me.boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await expect.poll(() => page.locator('.art.pl-go').count()).toBeGreaterThan(1);
  await expect(page.locator('.art.pl-go')).toHaveCount(0, { timeout: 8000 });
  expect(await page.evaluate(() => [...document.querySelectorAll('.art')].filter((a) => a.style.rotate || a.style.translate).length)).toBe(0);
});

test('on repeat: the keyboard turns the photo over and plays the song', async ({ page }, testInfo) => {
  test.skip(['iphone', 'android'].includes(testInfo.project.name), 'keyboard');
  const { me } = await open(page);
  await me.getByRole('button', { name: 'Turn the photo over' }).focus();
  await page.keyboard.press('Enter');
  await expect(me.getByRole('button', { name: 'Turn the photo back' })).toBeFocused();
  const button = me.locator('.pl-play');
  await expect(button).toBeVisible();
  await button.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  await expect(button).toBeFocused();
  const results = await new AxeBuilder({ page }).include('#songs').exclude('iframe').analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
});

test('on repeat: with less motion it turns over at once and nothing sways', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { me } = await open(page);
  await flick(page, me);
  const button = me.locator('.pl-play');
  await expect(button).toBeVisible();
  await press(page, button);
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  await expect(me.locator('.pl-name')).toHaveText('First Song');
  const card = me.locator('.pl-card');
  const one = await card.evaluate((el) => getComputedStyle(el).transform);
  await page.waitForTimeout(500);
  expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe(one);
});

test('on repeat: a song Spotify can’t name leaves the first cover, and still plays', async ({ page }) => {
  const { me, errors } = await open(page, { known: false });
  await flick(page, me);
  await press(page, me.locator('.pl-play'));
  await expect(page.locator('#songs')).toHaveClass(/playing/);
  await page.waitForTimeout(400);
  await expect(me.locator('.pl-art svg')).toBeVisible();
  await expect(me.locator('.pl-name')).toHaveText('On repeat');
  expect(errors).toEqual([]);
});
