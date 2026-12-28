// The five days on "Book a call" (public/js/week.js). Times here are Seattle's.
process.env.TZ = 'America/Los_Angeles';
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.location ??= { href: 'https://mubbie.dev/' };
const { openDays } = await import('../public/js/week.js');

const now = new Date('2027-01-04T12:00:00');
const at = (day, hour = 17) => new Date(`2027-${day}T${String(hour).padStart(2, '0')}:00:00`).toISOString();
const weekday = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
// "Thu*5" would be Thursday open; this gives the five days with a star on the open ones
const shown = (slots, when = now) => {
  const week = openDays(slots, when);
  if (!week) return null;
  return [0, 1, 2, 3, 4].map((n) => {
    const day = new Date(week.start.getFullYear(), week.start.getMonth(), week.start.getDate() + n);
    return weekday(day) + (week.days.some((d) => d.i === n && d.at.toDateString() === day.toDateString()) ? '*' : '');
  }).join(' ');
};

test('booking: the open days sit in the middle of five', () => {
  assert.equal(shown([at('01-08'), at('01-10', 13)]), 'Thu Fri* Sat Sun* Mon');
  assert.equal(shown([at('01-08')]), 'Wed Thu Fri* Sat Sun');
  assert.equal(shown([at('01-10', 13)]), 'Fri Sat Sun* Mon Tue');
  assert.equal(shown([at('01-08'), at('01-09')]), 'Thu Fri* Sat* Sun Mon');
  assert.equal(shown(['04', '05', '06', '07', '08'].map((d) => at(`01-${d}`))), 'Mon* Tue* Wed* Thu* Fri*');
});

test('booking: the next open days show, however far off, and the week after that waits', () => {
  assert.equal(shown([at('01-10', 13), at('01-15'), at('01-17', 13)]), 'Fri Sat Sun* Mon Tue');
  assert.equal(openDays([at('02-05')], now).start.toDateString(), 'Wed Feb 03 2027');
  // A slot that has been and gone doesn't count
  assert.equal(shown([at('01-08'), at('01-10', 13)], new Date('2027-01-09T09:00:00')), 'Fri Sat Sun* Mon Tue');
  // The clocks go forward on March 14
  assert.equal(shown([at('03-12'), at('03-14', 13)], new Date('2027-03-10T09:00:00')), 'Thu Fri* Sat Sun* Mon');
});

test('booking: nothing open, or an answer that makes no sense, is no week at all', () => {
  for (const slots of [[], null, undefined, 'nope', { slots: [] }, ['soon', null, {}], [at('01-01')]]) assert.equal(openDays(slots, now), null);
});

test('week: two times on one Seattle day can be two days for someone else, and both show', () => {
  const zone = process.env.TZ;
  process.env.TZ = 'Asia/Tokyo';
  try {
    // 06:00 and 08:00 on Friday in Seattle: 23:00 on Friday and 01:00 on Saturday in Tokyo
    const week = openDays(['2027-01-08T14:00:00Z', '2027-01-08T16:00:00Z'], new Date('2027-01-04T20:00:00Z'));
    assert.deepEqual(week.days.map(({ at }) => at.getDate()), [8, 9]);
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
