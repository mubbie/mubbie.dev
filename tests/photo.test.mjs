// The photo on the home page: its swing, its fall and the photo behind it
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paper, swing } from '../public/js/photo-motion.js';
import { pick } from '../public/js/photo-under.js';
import { photoFloor } from '../public/js/photo-floor.js';

test('photo: pulled aside, it swings and comes to rest where it hung', () => {
  let p = { a: 14, v: 0 };
  let crossed = 0;
  for (let i = 0; i < 120 * 12; i++) { const was = p.a; p = swing(p, 1 / 120); if (was > 0 !== p.a > 0) crossed++; assert.ok(Math.abs(p.a) <= 14.01); }
  assert.ok(crossed > 3, `it swung ${crossed} times`);
  assert.ok(Math.abs(p.a) < 0.05 && Math.abs(p.v) < 0.2);
});

test('photo: either end can let go, the foot lands first, and the print settles face up', () => {
  for (const w of [133, 272]) for (const end of [-1, 1]) for (const speed of [0.1, 0.9]) {
    const h = w * 1.36, x = 320, y = h, floor = y + h * 0.62;
    const b = paper({ w, h, x, y, angle: 0.05, floor, left: 20, right: 610, top: 100, end, pin: 0.2 * w, speed });
    let first = null;
    const step = (hand = null, returning = false) => b.step(1 / 120, hand, returning, -0.6 * end);
    for (let i = 0; i < 240; i++) {
      if (step() > 0 && !first) first = b.pitch;
      if (i === 12) {
        assert.ok(b.pinned);
        assert.ok((b.a - 0.05) * end > 0);
        assert.ok(b.bend > 1);
      }
      for (const p of b.grid) {
        assert.ok(p.sx + b.x >= 19.99 && p.sx + b.x <= 610.01);
        assert.ok(p.sy + b.cy <= floor + 0.01);
      }
    }
    assert.ok(first > 0 && first < 0.6);
    assert.ok(b.quiet > 0.22 && b.pitch > 1.56);
    const height = () => b.at(w / 2, h)[1] - b.at(w / 2, 0)[1];
    assert.ok(Math.abs(height() / h - 0.19) < 0.025);
    const [px, py] = b.at(w / 2, h / 2);
    const [u, v] = b.local(px, py);
    step({ u, v, x: px, y: py });
    assert.ok(height() < h * 0.23);
    for (let i = 0; i < 60; i++) step({ u, v, x: px - 20, y: py - h * 0.28 });
    assert.ok(height() > h * 0.6);
    for (let i = 0; i < 360; i++) step();
    assert.ok(b.quiet > 0.22);
    for (let i = 0; i < 150; i++) step(null, true);
    assert.ok(Math.abs(b.x - x) < 0.1 && Math.abs(b.y - y) < 0.1 && b.pitch < 0.001);
  }
});

test('photo: the impact travels up the paper and the air slows the last edge', () => {
  const w = 272, h = 370;
  const b = paper({ w, h, x: 450, y: 310, angle: 0.05, floor: 542, left: 50, right: 850, top: 100, end: 1, pin: 50, speed: 0.55 });
  const step = () => b.step(1 / 120, null, false, 0);
  for (let i = 0; i < 80; i++) if (step() > 0) break;
  const stride = b.cols + 1;
  const mid = (row) => b.grid[row * stride + b.cols / 2].z;
  for (let i = 0; i < 9; i++) step();
  assert.ok(mid(b.rows - 1) > mid(1));
  for (let i = 0; i < 24; i++) step();
  assert.ok(mid(1) > mid(b.rows - 1));
  let fast = 0, last = 0;
  for (let i = 0; i < 160; i++) {
    step();
    if (b.pitch < 1.3) fast = Math.max(fast, b.vp);
    else if (b.pitch > 1.53 && b.pitch < 1.56) last = Math.max(last, b.vp);
  }
  assert.ok(last > 0 && last < fast * 0.65);
  assert.ok(b.at(w, 0)[1] < b.at(0, 0)[1] - 3);
});

test('photo: the one behind follows the day, and the weather first', () => {
  const dry = { rain: 0, snow: 0 };
  assert.equal(pick('2027-01-10', dry), 'winter');
  assert.equal(pick('2027-04-01', null), 'spring');
  assert.equal(pick('2027-07-10', dry), 'summer');
  assert.equal(pick('2027-10-25', dry), 'fall');
  assert.equal(pick('2027-12-05', dry), 'winter');
  assert.equal(pick('2027-07-10', { rain: 0.6, snow: 0 }), 'rain');
  assert.equal(pick('2027-04-01', { rain: 0, snow: 0.5 }), 'winter');
  assert.equal(pick('2027-12-25', { rain: 0.6, snow: 0 }), 'christmas');
});

test('photo: the edge of a leaf and scattered snow stay off the signature', () => {
  const grains = [];
  const floor = photoFloor({
    W: 272, H: 370, S: 1, face: () => 1, rnd: () => 0.5, between: (a, b) => b,
    layer: () => [null, { beginPath() {}, ellipse(x, y, rx, ry) { grains.push({ x, y, rx, ry }); }, fill() {} }],
  });
  assert.equal(floor.leaf(101, 302, { size: 14 }, 1, 0), false);
  assert.equal(floor.leaf(80, 302, { size: 14 }, 1, 0), true);
  floor.snow(130, 250, 2);
  assert.equal(grains.length, 0);
  floor.snow(130, 210, 2);
  assert.ok(grains.length && grains.every(q => q.y + q.ry < 278));
});

// Once the photo has been tilted, Chrome draws an outline far too thick, and it stays that way
test('photo: the signature is all fills, no outline', () => {
  assert.doesNotMatch(readFileSync('public/img/signature.svg', 'utf8'), /stroke/);
});
