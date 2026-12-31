// The drive from Boston to Seattle and the bike ride to Vancouver on /places: what answers a tap, and the seasons
import { test, expect } from '@playwright/test';

const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(e.message)); return errors; };
// Another copy of each picture over the page, one its test can hold still and move by hand
const mount = async (page, date) => {
  await page.goto('/places');
  await page.evaluate(async (date) => {
    const [{ mountRoadSigns }, { mountRide }, data] = await Promise.all([import('/js/road-signs.js'), import('/js/ride.js'), fetch('/data/places.json').then((r) => r.json())]);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;background:#fff';
    box.innerHTML = '<div class="road-trip"><div class="hw-scene"></div></div><div class="ride"></div>';
    document.body.append(box);
    window.car = mountRoadSigns(box.firstChild, data.places.find((p) => p.id === 'boston-seattle'), { date });
    window.ride = mountRide(box.lastChild);
    window.shot = (n) => { const c = box.querySelectorAll('canvas')[n]; return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
    // The share of the picture that differs
    window.differs = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n / (a.length / 4); };
  }, date);
  await expect.poll(() => page.evaluate(() => Boolean(window.car.scene && window.ride.scene)), { timeout: 15_000 }).toBe(true);
};

test('drives: the season follows the date, with bare weeks between', async ({ page }) => {
  await page.goto('/places');
  const kinds = await page.evaluate(async () => {
    const { driveSeason } = await import('/js/drive-seasons.js');
    return ['2027-01-10', '2027-03-01', '2027-04-01', '2028-02-29', '2027-07-10', '2027-10-25', '2027-11-28', '2027-12-20'].map((d) => { const { kind, amount } = driveSeason(d); return `${kind} ${amount}`; });
  });
  expect(kinds).toEqual(['winter 1', 'bare 0', 'spring 1', 'bare 0', 'summer 1', 'fall 1', 'bare 0', 'winter 1']);
});

test('drives: every season draws its own road, and the same date draws the same one', async ({ page }) => {
  const errors = watch(page);
  await mount(page, '2027-07-10');
  const shares = await page.evaluate(async () => {
    const { mountRoadSigns } = await import('/js/road-signs.js');
    const { places } = await fetch('/data/places.json').then((r) => r.json());
    const place = places.find((p) => p.id === 'boston-seattle');
    const draw = async (date) => {
      const el = document.createElement('div');
      el.innerHTML = '<div class="hw-scene"></div>';
      document.querySelector('.road-trip').parentNode.prepend(el);
      const car = mountRoadSigns(el, place, { date }), canvas = el.querySelector('canvas');
      while (!car.scene) await new Promise((f) => setTimeout(f, 20));
      car.stop(3); // Chicago, with more leaves than firs
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      el.remove();
      return data;
    };
    const [winter, spring, summer, fall, again] = [await draw('2027-01-10'), await draw('2027-04-10'), await draw('2027-07-10'), await draw('2027-10-25'), await draw('2027-01-10')];
    return { apart: [[winter, spring], [spring, summer], [summer, fall], [fall, winter]].map(([a, b]) => differs(a, b)), same: differs(winter, again) };
  });
  for (const share of shares.apart) expect(share).toBeGreaterThan(0.02);
  expect(shares.same).toBe(0);
  expect(errors).toEqual([]);
});

test('drives: the wagon waits while bison cross in Yellowstone, and they answer a tap', async ({ page }) => {
  const errors = watch(page);
  await mount(page, '2027-07-10');
  const seen = await page.evaluate(() => {
    const at = car.stops[8];
    // Quickly to just before the crossing, then a tenth of a second at a time. Every step paints the picture
    let s = 0;
    for (car.seek(0); s <= car.END && car.scene.t < at - 1; s += 1) car.seek(s);
    for (s = Math.max(0, s - 3); s <= car.END; s += 0.1) { car.seek(s); if (car.scene.hold > 0.45) break; }
    const first = car.scene, t = first.t, half = first.hold;
    // Whichever animal stands somewhere over the road in front of the wagon
    let hit = null;
    for (let y = 112; y > 84 && !hit; y -= 6) for (let x = 20; x < first.W && !hit; x += 8) if (Math.abs(x - first.car) > 40 && car.tap(x, y) === true) hit = [x, y];
    car.seek(s + 0.5);
    const later = car.scene;
    return { at, t, half, waited: later.t === t && later.hold > half, hit };
  });
  expect(seen.half).toBeGreaterThan(0.45);
  expect(Math.abs(seen.t - seen.at)).toBeLessThan(1);
  expect(seen.waited).toBe(true);
  expect(seen.hit).not.toBeNull();
  expect(errors).toEqual([]);
});

test('drives: a tap changes the picture and it settles back, and nothing answers at Little Bighorn but the road', async ({ page }) => {
  const errors = watch(page);
  await mount(page, '2027-07-10');
  const seen = await page.evaluate(() => {
    car.stop(0);
    const before = shot(0), go = car.tap(car.scene.car, 107);
    car.run(0.6, false);
    const during = differs(before, shot(0));
    car.stop(0);
    const after = differs(before, shot(0));
    // Every few pixels of the whole picture
    car.stop(7);
    const answers = new Set();
    for (let x = 0; x < car.scene.W; x += 6) for (let y = 2; y < 128; y += 6) answers.add(String(car.tap(x, y)));
    return { go, during, after, answers: [...answers].sort() };
  });
  expect(seen.go).toBe('go');
  expect(seen.during).toBeGreaterThan(0);
  expect(seen.after).toBe(0);
  expect(seen.answers).toEqual(['go', 'null']);
  expect(errors).toEqual([]);
});

test('drives: on the page a tap on the wagon sets it off and never stops it, and one on the open road does', async ({ page }) => {
  await page.goto('/places');
  const scene = page.locator('[data-road="boston-seattle"] .hw-scene'), view = scene.locator('.hw-view'), play = scene.locator('.hw-play');
  await view.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(play).toHaveAttribute('aria-label', 'Drive it');
  const box = await view.boundingBox();
  // In Boston the wagon stands a little right of the middle on every screen
  const { car, W } = await page.evaluate(() => { const c = document.querySelector('.hw-view canvas'); return { car: Math.round(c.width * 0.5), W: c.width }; });
  const tap = (x, y) => view.click({ position: { x: (x / W) * box.width, y: (y / 128) * box.height } });
  await tap(car, 108);
  await expect(play).toHaveAttribute('aria-label', 'Pause');
  await page.waitForTimeout(300);
  await tap(car, 108);
  await expect(play).toHaveAttribute('aria-label', 'Pause');
  await tap(4, 125);
  await expect(play).toHaveAttribute('aria-label', 'Resume');
  // A phone’s screen reader taps the exact middle, which always plays and pauses
  await view.click();
  await expect(play).toHaveAttribute('aria-label', 'Pause');
});

test('drives: a tap on a rider never stops the ride, one on the road does, and so does the exact middle', async ({ page }) => {
  await page.goto('/places');
  const ride = page.locator('#ride .ride-btn'), picture = page.locator('#ride canvas');
  await ride.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(ride).toHaveAttribute('aria-label', 'Pause the ride');
  await ride.click();
  await expect(ride).toHaveAttribute('aria-label', 'Play the ride');
  await ride.click();
  await expect(ride).toHaveAttribute('aria-label', 'Pause the ride');
  const { width, height } = await picture.boundingBox();
  await picture.click({ position: { x: 6, y: height - 4 } });
  await expect(ride).toHaveAttribute('aria-label', 'Play the ride');
  await picture.click({ position: { x: width - 6, y: height - 4 } });
  await expect(ride).toHaveAttribute('aria-label', 'Pause the ride');
});

test('drives: the riders answer a tap on the way and at the finish', async ({ page }) => {
  const errors = watch(page);
  await mount(page);
  const seen = await page.evaluate(() => {
    const tap = () => ride.tap(ride.scene.riders.find((r) => r.me).x, 108);
    ride.seek(ride.passes(65)); ride.run(0.1, false);
    const way = tap(), ms = ride.ms;
    let most = 0;
    const was = shot(1);
    for (let i = 0; i < 10; i++) { ride.run(0.1, false); most = Math.max(most, differs(was, shot(1))); }
    const still = ride.ms === ms;
    ride.seek(ride.END + 500); ride.run(0.2, false);
    return { way, most, still, end: tap() };
  });
  expect(seen.way).toBe('go');
  expect(seen.most).toBeGreaterThan(0);
  expect(seen.still).toBe(true);
  expect(seen.end).toBe(true);
  expect(errors).toEqual([]);
});

test('drives: with reduced motion both are still pictures that answer nothing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/places');
  for (const sel of ['.hw-view', '#ride .ride-btn']) {
    const view = page.locator(sel);
    await expect(view).toHaveAttribute('role', 'img');
    await view.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const shot = () => view.locator('canvas').evaluate((c) => c.toDataURL());
    // It's plain black till the browser says it's near, which a slow machine can take a while over
    let before;
    await expect.poll(async () => {
      const was = before;
      before = await shot();
      const drawn = await view.locator('canvas').evaluate((c) => new Set(new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)).size > 9);
      return drawn && before === was;
    }, { intervals: [600], timeout: 15_000 }).toBe(true);
    const box = await view.boundingBox();
    for (const x of [0.2, 0.5, 0.8]) await view.click({ position: { x: box.width * x, y: box.height * 0.6 } });
    await page.waitForTimeout(300);
    expect(await shot() === before).toBe(true);
  }
});

test('drives: a paused ride still plays what a tap starts, down to the trains', async ({ page }) => {
  await mount(page);
  await page.waitForTimeout(300);
  for (const [name, from, to] of [['train', 84, 96], ['skytrain', 164, 176], ['crew', 4, 14]]) {
    // Somewhere along there, with room to tap it away from the riders and the exact middle
    const spot = await page.evaluate(([name, from, to]) => {
      for (let ms = ride.passes(from); ms < ride.passes(to); ms += 100) {
        ride.seek(ms); ride.run(0.05, false);
        const { spots, W } = ride.scene, s = spots[name];
        if (!s || name === 'skytrain' && !s.visible) continue;
        const l = Math.max(4, s.l ?? s.L ?? s.x - 8), r = Math.min(W - 4, s.r ?? s.R ?? s.x + 8);
        if (r - l > 10) return { x: (l + r) / 2 / W, y: ((name === 'train' ? 101 : name === 'skytrain' ? 74 : s.y) - 8) / 118 };
      }
      return null;
    }, [name, from, to]);
    expect(spot, name).not.toBeNull();
    const view = page.locator('.ride-btn').last(), picture = view.locator('canvas'), box = await picture.boundingBox();
    const before = await page.evaluate(() => { window.was = shot(1); return ride.ms; });
    await picture.click({ position: { x: spot.x * box.width, y: spot.y * box.height } });
    await expect.poll(() => page.evaluate(() => differs(was, shot(1))), name).toBeGreaterThan(0);
    expect(await page.evaluate(() => ride.ms), name).toBe(before);
    await expect(view).toHaveAttribute('aria-label', 'Play the ride');
  }
});

test('drives: a wave ends before Little Bighorn, the bull looks up at the first tap, and a bison behind the hood answers', async ({ page }) => {
  await mount(page, '2027-01-10');
  const seen = await page.evaluate(() => {
    const wagon = () => car.tap(car.scene.car, 107);
    // The last wave on the way there, and how much of it is left beneath the memorial
    let s = 0, most = 0, there = 0;
    for (car.stop(7), s = car.s; Math.abs(car.scene.t - 85) < 2.75; s -= 0.05) car.seek(s);
    wagon();
    for (let i = 0; i < 60; i++) { car.run(1 / 30); if (Math.abs(car.scene.t - 85) < 2.65) { there++; most = Math.max(most, car.wave); } }
    // The bull, from the moment the stop is picked. Both run on alike but for the tap
    const bull = (tapped) => { car.stop(8); if (tapped) wagon(); car.run(1); return shot(0); };
    const { W, car: x } = (car.stop(8), car.scene), a = bull(false), b = bull(true);
    let ahead = 0;
    for (let y = 60; y < 126; y++) for (let c = 0; c < x - 40; c++) { const i = (y * W + c) * 4; if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) ahead++; }
    // Over the hood the wagon leaves room for what's behind it, and its roof and body are still its own
    car.stop(5);
    const m = car.scene.car;
    return { there, most, ahead, over: car.tap(m - 30, 92), roof: car.tap(m, 92), hood: car.tap(m - 30, 104) };
  });
  expect(seen.there).toBeGreaterThan(10);
  expect(seen.most).toBe(0);
  expect(seen.ahead).toBeGreaterThan(4);
  expect(seen.over).not.toBe('go');
  expect(seen.roof).toBe('go');
  expect(seen.hood).toBe('go');
});

test('drives: the exact middle of the picture plays too, and a tap on the wagon in Seattle sets off waving', async ({ page }) => {
  await mount(page, '2027-07-10');
  await page.waitForTimeout(300);
  const view = page.locator('.ride-btn').last(), box = await view.locator('canvas').boundingBox();
  // At the Peace Arch the flags are in the middle
  await page.evaluate(() => { ride.seek(ride.passes(151)); });
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(view).toHaveAttribute('aria-label', 'Pause the ride');
  const drive = page.locator('.hw-view').last(), at = await drive.boundingBox();
  await page.evaluate(() => car.seek(car.END));
  const share = await page.evaluate(() => (car.scene.car + 6) / car.scene.W);
  await drive.click({ position: { x: share * at.width, y: (107 / 128) * at.height } });
  await expect(drive).toHaveAttribute('aria-label', 'Pause');
  await expect.poll(() => page.evaluate(() => car.wave)).toBeGreaterThan(0.5);
});
