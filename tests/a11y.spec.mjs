// Accessibility: an axe scan of every page and of what opens on it, plus the settings people
// change for themselves (text size, contrast, spacing, keyboard).
// Run: npm run test:browser -- a11y
// The rules are the same in every browser, so the scans run in one. Large text needs its own
// browser, because Playwright can't change the default text size of one that's already open.

import { test, expect, chromium } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

const PAGES = ['/', '/favorites', '/places', '/plan', '/lena', '/connect', '/steal', '/make', '/play/pointers/', '/not-a-page'];
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'one browser is enough');
});

// Nothing outside the site loads, and nothing is ever sent
async function offline(page, base) {
  await page.route((url) => url.origin !== new URL(base).origin, (r) => r.abort());
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
}

async function visit(page, path, base) {
  await offline(page, base);
  await page.goto(new URL(path, base).href);
  await page.evaluate(() => document.fonts.ready);
  // Scroll through once, so what loads or appears on the way down is there
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      scrollTo(0, y);
      await new Promise((done) => { setTimeout(done, 30); });
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
}

// Words cut off by the page's edge or by a box that hides what doesn't fit. The page's own width
// can't show these: a box that hides its overflow never makes the page wider.
const cutOff = (page) => page.evaluate(() => {
  const found = [];
  const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = words.nextNode(); node; node = words.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('.sr-only, .band-head:has(+ .luggage), .skip, .skip-link, .dock-label, svg, script, style, [aria-hidden="true"]')) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let left = 0;
    let right = document.documentElement.clientWidth;
    for (let box = el; box !== document.body; box = box.parentElement) {
      const { overflowX } = getComputedStyle(box);
      if (/auto|scroll/.test(overflowX)) { left = -Infinity; right = Infinity; break; } // it scrolls
      if (/hidden|clip/.test(overflowX)) {
        const edge = box.getBoundingClientRect();
        left = Math.max(left, edge.left);
        right = Math.min(right, edge.right);
      }
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    if ([...range.getClientRects()].some((r) => r.width > 1 && (r.right > right + 2 || r.left < left - 2))) found.push(node.data.trim());
  }
  return found;
});

async function scan(page, { rules, include } = {}) {
  let axe = new AxeBuilder({ page });
  axe = rules ? axe.withRules(rules) : axe.withTags(RULES).options({ rules: { 'label-content-name-mismatch': { enabled: true } } });
  if (include) axe = axe.include(include);
  const { violations } = await axe.analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))
    // The words on the drawn album cover count as the button's text to axe. They're part of a picture.
    .filter((found) => found !== 'label-content-name-mismatch: .sp');
}

// axe says nothing about words in exactly the color behind them. It takes them for hidden.
const unseen = (page) => page.evaluate(() => [...document.querySelectorAll('a, button')].filter((el) => {
  const { color, backgroundColor } = getComputedStyle(el);
  return color === backgroundColor && el.checkVisibility() && el.innerText?.trim();
}).map((el) => el.innerText.trim()));

const openTerminal = async (page) => {
  await page.keyboard.press('/');
  await expect(page.locator('#terminal-input')).toBeFocused();
  await expect(page.locator('#terminal[data-ready]')).toHaveCount(1);
};
const run = async (page, line) => {
  await page.locator('#terminal-input').fill(line);
  await page.keyboard.press('Enter');
};

test.describe('axe finds nothing', () => {
  for (const theme of ['light', 'dark']) {
    for (const [size, viewport] of [['desktop', { width: 1280, height: 850 }], ['phone', { width: 390, height: 850 }]]) {
      for (const path of PAGES) {
        test(`on ${path}, ${theme}, ${size}`, async ({ page, baseURL }) => {
          await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
          await page.setViewportSize(viewport);
          await visit(page, path, baseURL);
          expect(await scan(page)).toEqual([]);
          expect(await unseen(page)).toEqual([]);
        });
      }
    }

    test(`in what opens, ${theme}`, async ({ page, baseURL }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await visit(page, '/', baseURL);
      await page.evaluate(() => { for (const more of document.querySelectorAll('main details')) more.open = true; });
      expect(await scan(page)).toEqual([]);

      await page.locator('.racebar .share').click();
      await expect(page.locator('dialog[open] canvas')).toBeVisible();
      expect(await scan(page)).toEqual([]);
      // Closing hands focus back to the share button a few ms later; "/" sooner than that would lose it
      await page.evaluate(() => { window.__closed = new Promise((done) => { document.querySelector('#poster').addEventListener('close', done, { once: true }); }); });
      await page.keyboard.press('Escape');
      await page.evaluate(() => window.__closed.then(() => {}));

      await openTerminal(page);
      await run(page, 'help');
      expect(await scan(page)).toEqual([]);
      await run(page, 'emacs');
      await expect(page.locator('.editor-overlay')).toBeVisible();
      expect(await scan(page)).toEqual([]);
    });

    test(`on open shelves and a playing record, ${theme}`, async ({ page, baseURL }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await visit(page, '/favorites', baseURL);
      await page.locator('.shelf .all').first().click();
      await page.waitForTimeout(500);
      expect(await scan(page)).toEqual([]);
      await visit(page, '/places', baseURL);
      await page.getByRole('button', { name: /Play Bahamas/ }).click();
      await expect(page.locator('.rec-ticket.open')).toBeVisible();
      expect(await scan(page)).toEqual([]);
    });
  }
});

test.describe('text size and spacing', () => {
  // Twice the default size, like zooming to 200% (WCAG 1.4.4)
  for (const [text, width] of [[32, 1280], [24, 768], [32, 390], [24, 390], [32, 320], [20, 320]]) {
    test(`the layout holds at ${text}px text, ${width}px wide`, async ({ baseURL }) => {
      const browser = await chromium.launch({ args: [`--blink-settings=defaultFontSize=${text}`] });
      try {
        const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
        // The booking card's longest note
        const far = new Date();
        far.setFullYear(far.getFullYear() + 1, 8, 10); // September
        await page.route('**/api/slots', (r) => r.fulfill({ json: { slots: [far.toISOString()] } }));
        for (const path of PAGES) {
          await visit(page, path, baseURL);
          const seen = await page.evaluate(() => ({
            root: parseFloat(getComputedStyle(document.documentElement).fontSize),
            body: parseFloat(getComputedStyle(document.querySelector('main p') || document.body).fontSize),
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          }));
          expect(seen.root, path).toBe(text);
          expect(seen.body, path).toBeGreaterThan(text * 0.65);
          expect(seen.over, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
          expect(await cutOff(page), `${path} cuts words off`).toEqual([]);
        }
      } finally {
        await browser.close();
      }
    });
  }

  test('with large text on a phone, the Lena demo stacks instead of overlapping', async ({ baseURL }) => {
    const browser = await chromium.launch({ args: ['--blink-settings=defaultFontSize=32'] });
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 850 }, reducedMotion: 'reduce' });
      await visit(page, '/lena', baseURL);
      const boxes = await page.evaluate(() => ['.handset', '.inbox', '.server'].map((s) => {
        const { top, bottom } = document.querySelector(s).getBoundingClientRect();
        return { top, bottom };
      }));
      expect(boxes[1].top).toBeGreaterThan(boxes[0].bottom);
      expect(boxes[2].top).toBeGreaterThan(boxes[1].bottom);
      await page.locator('.switch.data').click();
      await expect(page.locator('.status')).not.toHaveText('Saved on the phone');
    } finally {
      await browser.close();
    }
  });

  // WCAG 1.4.12
  test('wider letter, word and line spacing cuts nothing off', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 390, height: 850 });
    for (const path of PAGES) {
      await visit(page, path, baseURL);
      await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('more contrast', () => {
  for (const theme of ['light', 'dark']) {
    test(`words reach 7:1, ${theme}`, async ({ page, baseURL }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce', contrast: 'more' });
      // /play/pointers/ stands alone, without the site's colors
      for (const path of PAGES.filter((p) => !p.startsWith('/play/'))) {
        await visit(page, path, baseURL);
        const vars = await page.evaluate(() => {
          const css = getComputedStyle(document.documentElement);
          const rgb = (name) => {
            const d = document.createElement('i');
            d.style.color = css.getPropertyValue(name);
            document.body.append(d);
            const c = getComputedStyle(d).color.match(/[\d.]+/g).slice(0, 3).map(Number);
            d.remove();
            return c;
          };
          return { bg: rgb('--bg'), dim: rgb('--text-dim'), accent: rgb('--accent') };
        });
        const light = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
          .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const ratio = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
        expect(ratio(vars.dim, vars.bg), `${path} quiet text`).toBeGreaterThan(7);
        expect(ratio(vars.accent, vars.bg), `${path} green text`).toBeGreaterThan(7);
        expect(await scan(page), path).toEqual([]);
      }
    });
  }

  test('Windows high contrast keeps the Lena switches and the picked race visible', async ({ page, baseURL }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await visit(page, '/lena', baseURL);
    const track = (on) => page.locator(`.switch[aria-checked="${on}"] u`).first().evaluate((u) => getComputedStyle(u).backgroundColor);
    expect(await track(true)).not.toBe(await track(false));
    await visit(page, '/', baseURL);
    const line = (on) => page.locator(`.racebar [aria-pressed="${on}"]`).first().evaluate((b) => getComputedStyle(b).borderBottomColor);
    expect(await line(true)).not.toBe(await line(false));
  });
});

test.describe('keyboard and screen readers', () => {
  test('section headings are named by their own words', async ({ page, baseURL }) => {
    await visit(page, '/', baseURL);
    await expect(page.locator('h2 .hlink').first()).toBeAttached();
    for (const h2 of await page.locator('h2:has(.hlink)').all()) await expect(h2).not.toHaveAccessibleName(/copy a link/i);
    await expect(page.getByRole('heading', { name: 'Riding to Vancouver', exact: true })).toBeVisible();
    await page.locator('.racebar [data-year="2026"]').click();
    await expect(page.getByRole('heading', { name: 'My first 26.2', exact: true })).toBeVisible();
  });

  test('the bucket list says what is done', async ({ page, baseURL }) => {
    await visit(page, '/', baseURL);
    const { done, open } = await page.evaluate(() => ({
      done: [...document.querySelectorAll('.bucket-item.done')].map((x) => x.textContent),
      open: [...document.querySelectorAll('.bucket-item:not(.done)')].map((x) => x.textContent),
    }));
    expect(done.length).toBeGreaterThan(0);
    for (const text of done) expect(text).toContain('Done: ');
    for (const text of open) expect(text).toContain('Not yet: ');
  });

  test('the ideas in the invite can be paused', async ({ page, baseURL }) => {
    await visit(page, '/', baseURL);
    const word = page.locator('#activity');
    await word.scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Pause the motion here' }).click();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(1500); // anything half typed finishes
    const held = await word.textContent();
    await page.waitForTimeout(4000);
    await expect(word).toHaveText(held);
    await page.getByRole('button', { name: 'Start the motion again' }).click();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement.blur());
    await expect(word).not.toHaveText(held, { timeout: 8000 });
  });

  test('the single-key shortcuts can be turned off, and stay off', async ({ page, baseURL }) => {
    await visit(page, '/', baseURL);
    await openTerminal(page);
    await run(page, 'shortcuts off');
    await expect(page.locator('#terminal-history')).toContainText('shortcuts: off');
    await run(page, 'help');
    await expect(page.locator('.terminal-help-hint [data-keys]')).toBeHidden();
    await visit(page, '/', baseURL);
    await page.keyboard.press('/');
    await page.keyboard.press('3');
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('#terminal-input')).not.toBeFocused();
    await expect(page.locator('#terminal-input')).toHaveAttribute('aria-label', 'Terminal command input');
  });

  test('links made later say they open a new tab too', async ({ page, baseURL }) => {
    await visit(page, '/places', baseURL);
    await page.getByRole('button', { name: /Play Bahamas/ }).click();
    await expect(page.locator('.rec-out')).toHaveAccessibleDescription(/opens in a new tab/);
    await visit(page, '/', baseURL);
    await openTerminal(page);
    await run(page, 'credits');
    await expect(page.locator('#terminal-history a[target="_blank"]').first()).toHaveAccessibleDescription(/opens in a new tab/);
  });

  test('vim tells screen readers how to leave, and Tab counts as being stuck', async ({ page, baseURL }) => {
    await visit(page, '/', baseURL);
    await openTerminal(page);
    await run(page, 'vim');
    await expect(page.locator('.editor-buffer')).toHaveAttribute('aria-description', 'To leave, type :q and press Enter');
    for (const k of ['j', 'k', 'h', 'Tab']) await page.keyboard.press(k);
    await expect(page.locator('.editor-echo')).toContainText('type :q');
  });

  test('links that open a new tab say so', async ({ page, baseURL }) => {
    for (const path of ['/', '/connect', '/favorites', '/lena']) {
      await visit(page, path, baseURL);
      const links = page.locator('main a[target="_blank"]:visible');
      expect(await links.count(), path).toBeGreaterThan(0);
      expect(await links.evaluateAll((all) => all.filter((l) => l.getAttribute('aria-describedby') !== 'opens-new-tab').map((l) => l.href)), path).toEqual([]);
      await expect(links.first(), path).toHaveAccessibleDescription(/opens in a new tab/);
      expect(await page.locator('main a[target="_blank"]:not([aria-describedby])').count(), path).toBe(0);
    }
  });

  // Tab through each page: every stop is on screen, not under the pinned tabs, and shows a ring
  // Every page, forward from the top and backward from the bottom
  for (const path of PAGES) {
    for (const [key, from] of [['Tab', 'the top'], ['Shift+Tab', 'the bottom']]) {
      test(`${key} from ${from} of ${path} shows where you are`, async ({ page, baseURL }) => {
        test.setTimeout(60_000);
        await page.emulateMedia({ reducedMotion: 'reduce' }); // no smooth scrolling, so each stop is where it will stay
        await visit(page, path, baseURL);
        if (key === 'Shift+Tab') {
          await page.evaluate(() => {
            const last = Object.assign(document.createElement('button'), { id: 'after-everything', textContent: 'end' });
            document.body.append(last);
            last.focus();
          });
        }
        const lost = [];
        let stops = 0;
        for (; stops < 60; stops++) {
          await page.keyboard.press(key);
          const stop = await page.evaluate(async () => {
            const frame = () => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
            const settle = async () => {
              await frame();
              await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {})));
            };
            await settle();
            const el = document.activeElement;
            if (!el || el === document.body) return null;
            const r = el.getBoundingClientRect();
            const at = (y) => document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, y)));
            const bar = at(r.top + r.height / 2)?.closest('.jump');
            const seen = r.bottom > 0 && r.top < innerHeight && !(bar && !bar.contains(el));
            // The ring has to appear with focus and go without it, on the element, inside it, or just around it
            const look = () => {
              const near = [el, ...el.querySelectorAll('*')];
              for (let n = el.parentElement; n && near.length < 80; n = n.parentElement) near.push(n);
              return [...near.map((n) => getComputedStyle(n)), getComputedStyle(el, '::after')]
                .map((c) => [c.outlineStyle, c.outlineWidth, c.outlineColor, c.boxShadow, c.borderColor, c.stroke, c.strokeWidth].join());
            };
            const focused = look();
            el.blur();
            await settle();
            const plain = look();
            el.focus({ preventScroll: true });
            return {
              what: `${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className} "${(el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30)}"`,
              ring: focused.some((style, n) => style !== plain[n]),
              seen,
            };
          });
          if (!stop) break;
          if (!stop.ring) lost.push(`no ring: ${stop.what}`);
          if (!stop.seen) lost.push(`hidden: ${stop.what}`);
        }
        expect(stops).toBeGreaterThan(0);
        expect(lost).toEqual([]);
      });
    }
  }
});
