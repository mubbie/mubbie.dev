// What the photo wears when (public/js/photo-season.js), and what the receipt adds up
// (public/js/visit.js, public/js/terminal/receipt.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';

const quiet = { addEventListener() {}, removeEventListener() {} };
globalThis.matchMedia ??= () => ({ matches: false, ...quiet });
globalThis.location ??= { href: 'https://mubbie.dev/', pathname: '/' };
globalThis.document ??= { hidden: false, ...quiet };
globalThis.addEventListener ??= () => {};
const { seasonOn, pushOf } = await import('../public/js/photo-season.js');
const { clock, wrap, receiptLines } = await import('../public/js/terminal/receipt.js');
const { pageName, startVisit, visitSoFar, openedEssay } = await import('../public/js/visit.js');

test('photo: each season has its dates, with a bare photo in between', () => {
  const on = (iso) => seasonOn(iso)?.kind ?? 'bare';
  assert.deepEqual(['2026-12-01', '2026-12-31', '2027-01-01', '2027-02-25'].map(on), Array(4).fill('winter'));
  assert.deepEqual(['2027-03-12', '2027-04-01', '2027-05-05'].map(on), Array(3).fill('spring'));
  assert.deepEqual(['2027-05-26', '2027-07-15', '2027-09-05'].map(on), Array(3).fill('summer'));
  assert.deepEqual(['2027-09-22', '2027-10-20', '2027-11-25'].map(on), Array(3).fill('fall'));
  assert.deepEqual(['2027-02-26', '2027-03-11', '2027-05-06', '2027-05-25', '2027-09-06', '2027-09-21', '2027-11-26', '2027-11-30'].map(on), Array(8).fill('bare'));
});

test('photo: every day of any year has an answer, and seasons come on and thin out', () => {
  for (let d = new Date('2027-01-01T12:00Z'); d.getUTCFullYear() < 2029; d.setUTCDate(d.getUTCDate() + 1)) {
    const now = seasonOn(d.toISOString().slice(0, 10));
    if (now) assert.ok(now.amount >= 0.3 && now.amount <= 1, `${d.toISOString()} ${now.amount}`);
  }
  const amount = (iso) => seasonOn(iso).amount;
  assert.ok(amount('2027-10-20') === 1 && amount('2027-01-10') === 1 && amount('2027-04-01') === 1);
  assert.ok(amount('2027-09-23') < amount('2027-10-05') && amount('2027-11-24') < amount('2027-11-12'));
  assert.ok(amount('2027-12-02') < amount('2027-12-10'));
});

test('photo: snow in Seattle brings snow in any month', () => {
  assert.deepEqual(seasonOn('2027-03-05', true), { kind: 'winter', amount: 1, much: 1 });
  assert.deepEqual(seasonOn('2027-11-10', true), { kind: 'winter', amount: 1, much: 1 });
});

test('photo: a west wind blows to the right, and no reading means no wind', () => {
  assert.ok(pushOf({ wind: 'W 25mph', windMph: 25 }) > 0.99);
  assert.ok(pushOf({ wind: 'E 12mph', windMph: 12 }) < -0.4);
  assert.ok(Math.abs(pushOf({ wind: 'S 40mph', windMph: 40 })) < 0.01);
  assert.ok(pushOf({ wind: 'SW 90mph', windMph: 90 }) <= 1);
  for (const none of [null, undefined, {}, { wind: 'undefined NaNmph', windMph: 0 }]) assert.equal(Math.abs(pushOf(none)), 0);
});

test('receipt: times read like a stopwatch', () => {
  assert.deepEqual([0, 9, 74, 3600, 3725].map(clock), ['0:00', '0:09', '1:14', '1:00:00', '1:02:05']);
});

test('receipt: long titles wrap, and nothing is wider than the paper', () => {
  assert.deepEqual(wrap('Agents are Loops', '35 min read'), ['Agents are Loops']);
  assert.deepEqual(wrap('ChatGPT Doesn’t Think. It Pays Attention.', '47 min read'), ['ChatGPT Doesn’t Think. It Pays', 'Attention.']);
  for (const title of ['Garbage Collection (More Like Recycling)', 'x'.repeat(95), 'one two three four five six seven eight nine ten eleven', 'Abcdefghijklmnopqrstuvwxyz 123']) {
    const lines = wrap(title, '112 min read');
    assert.equal(lines.join('').replaceAll(' ', ''), title.replaceAll(' ', ''));
    assert.ok(lines.every((l) => l.length <= 30), lines.join('|'));
    assert.ok(lines.at(-1).length + '112 min read'.length + 3 <= 30, lines.join('|'));
  }
});

test('receipt: Seattle’s date and 24-hour time, the pages, the essays and the total', () => {
  const lines = receiptLines({ pages: [['Home', 74], ['Places', 65]], essays: [['Agents are Loops', 35], ['A short one', null]], total: 139 }, new Date('2026-12-29T03:05:00Z'));
  const said = lines.filter((l) => l.text !== undefined).map((l) => [l.text, l.value].filter(Boolean).join(' '));
  assert.deepEqual(said, ['mubbie.dev', 'Seattle, WA', 'Dec 28, 2026, 19:05', 'Home 1:14', 'Places 1:05', 'Opened', 'Agents are Loops 35 min read', 'A short one', 'Time here 2:19', 'Total $0.00', 'Thanks for stopping by.']);
  assert.ok(!receiptLines({ pages: [['Home', 1]], essays: [], total: 1 }).some((l) => l.text === 'Opened'));
});

test('visit: pages have names, and it counts without storage', () => {
  assert.deepEqual(['/', '/index.html', '/favorites', '/places/', '/connect.html', '/nope'].map(pageName), ['Home', 'Home', 'Favorite things', 'Places', 'Let’s link', 'A wrong turn']);
  startVisit('/places');
  openedEssay('  Agents are   Loops ', 35.2);
  openedEssay('Agents are Loops', 35);
  openedEssay('', 3);
  const { pages, essays, total } = visitSoFar();
  assert.deepEqual([pages, essays, total], [[['Places', 1]], [['Agents are Loops', 35]], 1]);
});
