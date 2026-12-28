// ─── The days in "Book a call": five of them, with the next ones open on Cal.com in the middle ───
//
// /api/slots sends every open time. Days here are the visitor's own, the same as Cal.com shows
// them, so the box is on the day the call would fall for them. With no answer, or
// nothing open, the card is a sketch of the coming week that links to Cal.com, as it always was.

import { fetchJSON } from './dom.js';
import { externalLinks } from './util.js';

const CAL = 'https://cal.com/mubbie/30min';
const DAYS = [0, 1, 2, 3, 4];
const WAIT_MS = 4000;
const two = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nextMonday = (d) => plus(d, 8 - (d.getDay() || 7));

// Earlier times sit higher. The top row is the note's.
const row = (d) => (d.getHours() < 15 ? 2 : 3);

// What to draw: the first of the five days, and which of them are open. The next open day comes
// with any others close enough to fit, and they sit in the middle. Friday and Sunday show Thursday
// to Monday, and a Friday alone shows Wednesday to Sunday. null when nothing is open.
export function openDays(slots, now = new Date()) {
  const open = (Array.isArray(slots) ? slots : []).map((s) => new Date(s)).filter((d) => d > now).sort((a, b) => a - b);
  if (!open.length) return null;
  const days = new Map();
  for (const d of open) {
    const i = DAYS.find((n) => iso(plus(open[0], n)) === iso(d));
    if (i !== undefined && !days.has(i)) days.set(i, d);
  }
  const before = Math.floor((4 - Math.max(...days.keys())) / 2);
  return { start: plus(open[0], -before), days: [...days].map(([i, at]) => ({ i: i + before, at })) };
}

function draw(card, start, slots, words) {
  card.querySelector('.days').innerHTML = DAYS.map((n) => {
    const day = plus(start, n);
    return `<b>${day.toLocaleDateString('en-US', { weekday: 'short' })}<small>${day.getDate()}</small></b>`;
  }).join('');
  const grid = card.querySelector('.grid');
  const held = grid.contains(document.activeElement);
  grid.innerHTML = `${slots}<span class="pen" aria-hidden="true">${words}</span>`;
  externalLinks(card);
  if (held) grid.querySelector('a')?.focus({ preventScroll: true });
}

function sketch(card) {
  draw(card, nextMonday(new Date()), '<span class="slot" aria-hidden="true" style="grid-area:2 / 3 / span 2">you<br>+ me</span>', 'your pick');
}

// When the first time on the card starts
let until = null;
export const weekPassed = (now = new Date()) => until !== null && until <= now;

let asked = 0;
export async function showDays(card) {
  if (!card) return;
  const mine = ++asked;
  until = null;
  // Which days these are depends on the answer, so the card keeps their room until it's here, or
  // until it's taken too long
  const answer = await Promise.race([
    fetchJSON('/api/slots').catch(() => null),
    new Promise((done) => { setTimeout(done, WAIT_MS, null); }),
  ]);
  if (mine !== asked) return;
  const week = openDays(answer?.slots);
  until = week?.days[0].at ?? null;
  card.dataset.week = week ? 'open' : 'sketch';
  if (!week) return sketch(card);
  const slots = week.days.map(({ i, at }) => {
    const day = iso(at);
    const name = at.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return `<a class="slot" href="${CAL}?month=${day.slice(0, 7)}&amp;date=${day}" style="grid-area:${row(at)} / ${i + 1} / span 2" aria-label="you + me, ${name}">you<br>+ me</a>`;
  }).join('');
  // Past the coming week and into another month, or more than two weeks off, the note says which
  // month the numbers are in
  const { at: first } = week.days[0];
  const now = new Date();
  const far = first > plus(now, 14) || (first > plus(now, 7) && first.getMonth() !== now.getMonth());
  const words = far ? `see you in ${first.toLocaleDateString('en-US', { month: 'long' })}` : week.days.length > 1 ? 'your pick' : 'see you then';
  draw(card, week.start, slots, words);
}
