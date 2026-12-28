// ─── Races: a season picker, a trail of pins, and the full list ───

import { q, qa, esc, safeUrl, shortDate, calendarDate, reducedMotion, ICONS, externalLinks } from './util.js';
import { fetchJSON } from './dom.js';
import { relabelHeadingLink } from './heading-links.js';
import { outing } from './moments.js';
import { onNewDay } from './while-open.js';

// Each season has its own file, copy and look. The list ids are what the terminal reads.
export const SEASONS = {
  2027: {
    file: '/data/races-2027.json',
    sport: 'ride',
    listId: 'race-rail',
    rowClass: 'rail-race',
    plan: true,
    title: 'Riding to <em>Vancouver</em>',
    intro: 'In August I’m biking 184 miles from Seattle to Vancouver. I kept one half marathon and a HYROX race on the calendar, both with friends.',
    goalNote: 'goal ride',
  },
  2026: {
    file: '/data/races.json',
    sport: 'run',
    listId: 'races-list',
    rowClass: 'race-item',
    plan: false,
    title: 'My first <em>26.2</em>',
    intro: 'I missed the Lake Washington half in October with an injury. Six weeks later I ran my first marathon.',
    goalNote: 'first marathon',
  },
};
const YEARS = Object.keys(SEASONS).map(Number).sort((a, b) => b - a);

// How far down the trail each pin sits, in percent. The longer the race, the higher the pin.
// Square roots keep a 5K and a half marathon apart when the longest is 206 miles. A race timed
// in minutes has no miles, so it sits as low as the shortest.
export function hills(events) {
  const miles = events.map((x) => (Number(x.miles) > 0 ? Number(x.miles) : 0));
  const longest = Math.max(...miles);
  if (!longest) return events.map(() => 55);
  const shortest = Math.min(...miles.filter(Boolean));
  return miles.map((m) => 84 - 60 * Math.sqrt((m || shortest) / longest));
}

const data = {};
const choice = {};
let year = null;
let pendingYear = null;
// Set once every season's trail and list are on the page
let built = false;

export function dateLabel(x) {
  const date = calendarDate(x.date);
  if (!date) return '';
  if (x.tba) return `${date.toLocaleDateString('en-US', { month: 'short' })} TBA`;
  const end = calendarDate(x.endDate);
  return shortDate(x.date) + (end && end > date ? `-${end.getDate()}` : '');
}

export function statusOf(x) {
  if (x.completed === false) return 'Missed';
  if (x.pr) return 'PR';
  if (x.completed) return 'Finished';
  return typeof x.distance === 'string' ? x.distance : '';
}

// Keep rows that can be drawn, in date order
export function cleanRaces(raw, y) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x.name === 'string' && x.name.trim() && typeof x.date === 'string' && x.date.startsWith(`${y}-`) && calendarDate(x.date))
    .map((x, i) => {
      // Text fields that aren't text are dropped rather than printed as [object Object]
      const row = { ...x, order: i };
      for (const k of ['location', 'note', 'distance', 'fullName', 'url', 'endDate']) {
        if (k in row && typeof row[k] !== 'string') delete row[k];
      }
      return row;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
}

const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' });

// The waterfront goes by what's on today
export const outingToday = () => outing(today(), YEARS.map((y) => ({ sport: SEASONS[y].sport, races: data[y] ?? [] })), YEARS.every((y) => data[y]));

// Next event still to come, else the goal, else the first
export function defaultEvent(events, now = today()) {
  const next = events.findIndex((x) => x.completed === undefined && (x.endDate || x.date) >= now);
  if (next >= 0) return next;
  const goal = events.findIndex((x) => x.goal);
  return goal >= 0 ? goal : 0;
}

// This year's season, unless every event in it is settled and a later one exists
export function defaultYear(seasons, now = today()) {
  const loaded = Object.keys(seasons).map(Number).filter((y) => seasons[y]?.length).sort((a, b) => a - b);
  if (!loaded.length) return null;
  const thisYear = Number(now.slice(0, 4));
  let pickYear = loaded.includes(thisYear) ? thisYear : loaded.find((y) => y > thisYear) ?? loaded.at(-1);
  const finished = seasons[pickYear].every((x) => typeof x.completed === 'boolean');
  const later = loaded.find((y) => y > pickYear);
  if (finished && later) pickYear = later;
  return pickYear;
}

function stopsOf(events) {
  const n = events.length;
  const heights = hills(events);
  return events.map((_, i) => [n > 1 ? 4 + (i * 92) / (n - 1) : 50, heights[i]]);
}

function trailLine(events) {
  const n = events.length;
  const coords = stopsOf(events);
  const curve = (from, to) => coords.slice(from, to + 1).map(([x, z], k) => {
    const i = from + k;
    if (!k) return `M${x} ${z}`;
    const [a, b] = coords[i - 1];
    return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${z} ${x} ${z}`;
  }).join(' ');
  // Solid as far as the last race that's behind me, dashed for what's ahead
  const now = today();
  const behind = events.findLastIndex((e) => typeof e.completed === 'boolean' || (!e.tba && (e.endDate || e.date) < now));
  const path = (d, dash) => (d ? `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2"${dash ? ' stroke-dasharray="4 5"' : ''} vector-effect="non-scaling-stroke"/>` : '');
  return path(behind > 0 && curve(0, behind)) + path(behind < n - 1 && curve(Math.max(0, behind), n - 1), true);
}

function trail(y, events) {
  const n = events.length;
  const coords = stopsOf(events);
  const pins = events.map((e, i) => {
    const label = [e.name, dateLabel(e), e.goal && 'goal', statusOf(e)].filter(Boolean).join(', ');
    const cls = ['pin', e.goal && 'goal', e.completed && 'done', e.completed === false && 'miss'].filter(Boolean).join(' ');
    return `<button type="button" style="left:${coords[i][0]}%;top:${coords[i][1]}%" class="${cls}" title="${esc(`${e.name} · ${dateLabel(e)}`)}" aria-label="${esc(label)}" data-event="${i}" data-stop="${i + 1}"><span>${e.pr ? '★' : e.completed === false ? '×' : e.goal ? '⚑' : ''}</span></button>`;
  }).join('');
  return `<div class="trail" id="trail-${y}" hidden><svg style="width:100%;height:100%" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${trailLine(events)}</svg>${pins}<input class="scrubber" type="range" min="0" max="${Math.max(0, n - 1)}" value="0" step="1" aria-label="Pick a ${y} event"></div>`;
}

function calendar(y, events) {
  const season = SEASONS[y];
  const rows = events.map((x, i) => {
    const url = safeUrl(x.url);
    const mark = x.pr ? '★' : x.completed ? '✓' : x.completed === false ? '×' : x.goal ? '⚑' : '○';
    const where = esc(x.location || '') + (x.note ? ` · ${esc(x.note)}` : '');
    return `<div class="entry ${season.rowClass}${x.goal ? ' major' : ''}" title="${esc(x.fullName || x.name)}"><button class="locate" aria-label="Show ${esc(x.name)} on the route" data-event="${i}">${mark}</button><a${url ? ` href="${esc(url)}"` : ''}><time class="race-date rail-part">${esc(dateLabel(x))}</time><div><b class="race-name rail-name">${esc(x.name)}</b> <small class="race-location rail-part">${where}</small></div><span class="rail-part">${esc(statusOf(x))}</span>${ICONS.arrow}</a></div>`;
  }).join('');
  return `<div class="schedule" id="${season.listId}" hidden>${rows}</div>`;
}

function totals(events, season) {
  if (season.plan) return `${events.length} events · ${events.filter((x) => x.tba).length} dates to confirm`;
  const count = (f) => events.filter(f).length;
  return `${count((x) => x.completed)} finishes · ${count((x) => x.pr)} PRs · ${count((x) => x.completed === false)} missed`;
}

export function chooseYear(y, i = choice[y]) {
  // A season picked while the others still load is shown once they're all in
  if (!built) {
    pendingYear = y;
    return;
  }
  if (!data[y]?.length) return;
  year = y;
  const season = SEASONS[y];
  const events = data[y];
  for (const n of YEARS) {
    q(`#y${n}`)?.setAttribute('aria-pressed', String(n === y));
    const rail = q(`#trail-${n}`);
    if (rail) rail.hidden = n !== y;
    const list = document.getElementById(SEASONS[n].listId);
    if (list) list.hidden = n !== y;
  }
  // Swap the title but keep the heading's # link
  const heading = q('.raceintro h2');
  const extras = [...heading.querySelectorAll('.hlink, .hcopied')];
  heading.innerHTML = season.title;
  heading.append(...extras);
  relabelHeadingLink(heading);
  q('.raceintro p').textContent = season.intro;
  q('#totals').textContent = totals(events, season);
  q('#allEvents summary').textContent = events.length === 1 ? `The one event in ${y}` : `All ${events.length} events in ${y}`;
  chooseEvent(i ?? defaultEvent(events));
}

export function chooseEvent(i, scroll = false) {
  const events = data[year];
  if (!events?.length) return;
  i = Math.min(Math.max(0, Number(i) || 0), events.length - 1);
  choice[year] = i;
  const r = events[i];
  const rail = q(`#trail-${year}`);
  if (!rail) return;
  qa('.pin', rail).forEach((pin, k) => pin.setAttribute('aria-pressed', String(k === i)));
  const scrub = rail.querySelector('.scrubber');
  scrub.value = i;
  scrub.setAttribute('aria-valuetext', `${dateLabel(r)}, ${r.name}, ${i + 1} of ${events.length}`);
  const season = SEASONS[year];
  const extra = r.note || (r.goal ? season.goalNote : '');
  const url = safeUrl(r.url);
  const name = `${esc(r.name)} ${ICONS.arrow}`;
  q('#where').innerHTML = `<time>${i + 1} of ${events.length} &nbsp; · &nbsp; ${esc(dateLabel(r))}</time>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}</a>` : `<a>${name}</a>`}<small>${[r.location, statusOf(r), extra].filter(Boolean).map(esc).join(' · ')}</small>`;
  externalLinks(q('#where'));
  if (scroll) {
    rail.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    (scrub.offsetWidth ? scrub : rail.querySelector('[aria-pressed="true"]'))?.focus({ preventScroll: true });
  }
}

export function step(n) {
  const events = data[year];
  if (!events?.length) return;
  chooseEvent((((choice[year] ?? 0) + n) % events.length + events.length) % events.length);
}

// Used by the terminal: cd running, cd cycling
export function selectRaceTab(y) {
  const n = Number(y);
  if (built && data[n]?.length) chooseYear(n);
  else pendingYear = n;
}

export const currentYear = () => year;

// Arrow keys on the trail or the stop arrows walk the season
export function onRaceKey(e) {
  if (!e.target.closest?.('.trail, #stop') || !year) return false;
  if (e.target.matches('.scrubber')) return false; // the range input moves itself
  e.preventDefault();
  // The race name is redrawn, so note where focus was before it goes
  const onName = e.target.closest('#where');
  step(e.key === 'ArrowLeft' ? -1 : 1);
  if (e.target.closest('.trail')) q(`#trail-${year} [aria-pressed="true"]`)?.focus({ preventScroll: true });
  else if (onName) q('#where a')?.focus({ preventScroll: true });
  return true;
}

function nearestPin(rail, x) {
  let best = 0;
  let gap = Infinity;
  qa('.pin', rail).forEach((pin, i) => {
    const box = pin.getBoundingClientRect();
    const d = Math.abs(box.left + box.width / 2 - x);
    if (d < gap) { gap = d; best = i; }
  });
  return best;
}

export function initRaces() {
  const section = q('#races');
  if (!section) return Promise.resolve();
  const stop = q('#stop');
  const details = q('#allEvents');
  // "See all the races" on /connect links here, so the list is open on arrival
  if (location.hash === '#allEvents') details.open = true;

  section.addEventListener('click', (e) => {
    const yearButton = e.target.closest('.racebar [data-year]');
    if (yearButton) return chooseYear(Number(yearButton.dataset.year));
    const pin = e.target.closest('.pin[data-event]');
    if (pin) {
      // Safari doesn't focus a clicked button, and the arrow keys work from the focused pin
      pin.focus({ preventScroll: true });
      return chooseEvent(Number(pin.dataset.event));
    }
    // A tap that lands on the trail beside the scrubber picks the closest stop
    const rail = e.target.closest('.trail');
    if (rail && !e.target.matches('.scrubber')) return chooseEvent(nearestPin(rail, e.clientX));
    const locate = e.target.closest('.locate[data-event]');
    if (locate) return chooseEvent(Number(locate.dataset.event), true);
    const arrow = e.target.closest('#stop [data-step]');
    if (arrow) return step(Number(arrow.dataset.step));
    return undefined;
  });
  section.addEventListener('input', (e) => {
    if (e.target.matches('.scrubber')) chooseEvent(Number(e.target.value));
  });

  return Promise.all(YEARS.map((y) => fetchJSON(SEASONS[y].file)
    .then((raw) => { data[y] = cleanRaces(raw, y); })
    .catch((err) => { console.warn(`races ${y}:`, err); data[y] = []; })))
    .then(() => {
      document.dispatchEvent(new CustomEvent('races:loaded'));
      const loaded = YEARS.filter((y) => data[y].length);
      YEARS.forEach((y) => {
        const button = q(`#y${y}`);
        if (button) button.hidden = !data[y].length;
      });
      if (!loaded.length) {
        section.classList.add('unavailable');
        const note = document.createElement('p');
        note.className = 'section-fallback';
        note.textContent = 'Could not load my races right now.';
        stop.replaceWith(note);
        details.hidden = true;
        q('.racebar .share').hidden = true;
        return;
      }
      stop.insertAdjacentHTML('beforebegin', loaded.map((y) => trail(y, data[y])).join(''));
      details.insertAdjacentHTML('beforeend', loaded.map((y) => calendar(y, data[y])).join(''));
      externalLinks(details);
      const seasons = Object.fromEntries(loaded.map((y) => [y, data[y]]));
      built = true;
      onNewDay(() => loaded.forEach((y) => { q(`#trail-${y} svg`).innerHTML = trailLine(data[y]); }));
      chooseYear(pendingYear && data[pendingYear]?.length ? pendingYear : defaultYear(seasons));
    });
}
