// ─── Races: a season picker, a trail of pins Officecat walks along, and the full list ───

import { q, qa, esc, safeUrl, shortDate, calendarDate, reducedMotion, ICONS, externalLinks } from './util.js';
import { fetchJSON } from './dom.js';
import { prints, sceneSrc, sceneSrcset, CAT_SVG } from './scenes.js';
import { bell } from './sound.js';

// Each season has its own file, copy and look. The list ids are what the terminal reads.
export const SEASONS = {
  2027: {
    file: '/data/races-2027.json',
    listId: 'race-rail',
    rowClass: 'rail-race',
    plan: true,
    scene: 1,
    title: 'Next stop, <em>Vancouver</em>',
    intro: 'In August I’m biking 184 miles from Seattle to Vancouver. I kept one half marathon and a HYROX race on the calendar, both with friends.',
    artLabel: 'Ring the bell and ride to the next event',
    cheer: 'tring tring',
    goalNote: 'goal ride',
  },
  2026: {
    file: '/data/races.json',
    listId: 'races-list',
    rowClass: 'race-item',
    plan: false,
    scene: 0,
    title: 'My first <em>26.2</em>',
    intro: 'I missed the Lake Washington half in October with an injury. Six weeks later I ran my first marathon.',
    artLabel: 'Race Officecat to the next stop',
    cheer: 'by a whisker',
    goalNote: 'first marathon',
  },
};
const YEARS = Object.keys(SEASONS).map(Number).sort((a, b) => b - a);

// Heights of the pins along the trail, as a fraction of its height
const STOPS = [0.61, 0.74, 0.48, 0.39, 0.58, 0.66, 0.53, 0.36, 0.52, 0.72, 0.51, 0.34, 0.48, 0.59, 0.44, 0.62];

const data = {};
const choice = {};
let year = null;
let pendingYear = null;
let cheerTimer = null;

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

function trail(y, events) {
  const n = events.length;
  const coords = events.map((_, i) => [n > 1 ? 4 + (i * 92) / (n - 1) : 50, STOPS[i % STOPS.length] * 100]);
  const d = coords.map(([x, z], i) => {
    if (!i) return `M${x} ${z}`;
    const [a, b] = coords[i - 1];
    return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${z} ${x} ${z}`;
  }).join(' ');
  const pins = events.map((e, i) => {
    const label = `${e.name}, ${dateLabel(e)}`;
    const cls = ['pin', e.goal && 'goal', e.completed && 'done', e.completed === false && 'miss'].filter(Boolean).join(' ');
    return `<button type="button" style="left:${coords[i][0]}%;top:${coords[i][1]}%" class="${cls}" title="${esc(`${e.name} · ${dateLabel(e)}`)}" aria-label="${esc(label)}" data-event="${i}"><span>${e.pr ? '★' : e.completed === false ? '×' : e.goal ? '⚑' : ''}</span></button>`;
  }).join('');
  return `<div class="trail" id="trail-${y}" hidden><svg style="width:100%;height:100%" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="${SEASONS[y].plan ? '4 5' : '0'}" vector-effect="non-scaling-stroke"/></svg>${pins}<input class="scrubber" type="range" min="0" max="${Math.max(0, n - 1)}" value="0" step="1" aria-label="Pick a ${y} event"><div class="tracker" aria-hidden="true">${CAT_SVG}</div></div>`;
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
  q('.raceintro h2').innerHTML = season.title;
  q('.raceintro p').textContent = season.intro;
  q('#totals').textContent = totals(events, season);
  // Only a different scene changes the picture, so the first one isn't asked for twice
  const art = q('.raceArt img');
  if (art.getAttribute('src') !== sceneSrc(season.scene, 480)) {
    art.srcset = sceneSrcset(season.scene);
    art.src = sceneSrc(season.scene, 480);
  }
  q('.raceArt').setAttribute('aria-label', season.artLabel);
  q('.raceArt span').textContent = '';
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
  const tracker = rail.querySelector('.tracker');
  qa('.pin', rail).forEach((pin, k) => {
    pin.setAttribute('aria-pressed', String(k === i));
    if (k === i) {
      tracker.style.left = pin.style.left;
      tracker.style.top = pin.style.top;
    }
  });
  const scrub = rail.querySelector('.scrubber');
  scrub.value = i;
  scrub.setAttribute('aria-valuetext', `${dateLabel(r)}, ${r.name}, ${i + 1} of ${events.length}`);
  const season = SEASONS[year];
  const extra = r.note || (r.goal ? season.goalNote : '');
  const url = safeUrl(r.url);
  const name = `${esc(r.name)} ${ICONS.arrow}`;
  q('#where').innerHTML = `<time>${i + 1} of ${events.length} &nbsp; · &nbsp; ${esc(dateLabel(r))}</time>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}</a>` : `<a>${name}</a>`}<small>${[r.location, statusOf(r), extra].filter(Boolean).map(esc).join(' · ')}</small>`;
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

// The picture walks (or rides) to the next stop
function advance() {
  if (!data[year]) return;
  const season = SEASONS[year];
  if (season.plan) bell();
  else prints(q('.raceintro'));
  step(1);
  const bubble = q('.raceArt span');
  bubble.textContent = season.cheer;
  if (!reducedMotion.matches) {
    q('.raceArt img').animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(-5px) rotate(-2deg)' }, { transform: 'translateY(0)' }], { duration: 330 });
  }
  clearTimeout(cheerTimer);
  cheerTimer = setTimeout(() => { bubble.textContent = ''; }, 1250);
}

// Used by the terminal: cd running, cd cycling
export function selectRaceTab(y) {
  const n = Number(y);
  if (data[n]?.length) chooseYear(n);
  else pendingYear = n;
}

export const currentYear = () => year;

// Arrow keys on the trail, the stop arrows or the picture walk the season
export function onRaceKey(e) {
  if (!e.target.closest?.('.trail, #stop, .raceArt') || !year) return false;
  if (e.target.matches('.scrubber')) return false; // the range input moves itself
  e.preventDefault();
  step(e.key === 'ArrowLeft' ? -1 : 1);
  if (e.target.closest('.trail')) q(`#trail-${year} [aria-pressed="true"]`)?.focus({ preventScroll: true });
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

  section.addEventListener('click', (e) => {
    const yearButton = e.target.closest('.racebar [data-year]');
    if (yearButton) return chooseYear(Number(yearButton.dataset.year));
    const pin = e.target.closest('.pin[data-event]');
    if (pin) return chooseEvent(Number(pin.dataset.event));
    // A tap that lands on the trail beside the scrubber picks the closest stop
    const rail = e.target.closest('.trail');
    if (rail && !e.target.matches('.scrubber')) return chooseEvent(nearestPin(rail, e.clientX));
    const locate = e.target.closest('.locate[data-event]');
    if (locate) return chooseEvent(Number(locate.dataset.event), true);
    const arrow = e.target.closest('#stop [data-step]');
    if (arrow) return step(Number(arrow.dataset.step));
    if (e.target.closest('.raceArt')) advance();
    return undefined;
  });
  section.addEventListener('input', (e) => {
    if (e.target.matches('.scrubber')) chooseEvent(Number(e.target.value));
  });

  return Promise.all(YEARS.map((y) => fetchJSON(SEASONS[y].file)
    .then((raw) => { data[y] = cleanRaces(raw, y); })
    .catch((err) => { console.warn(`races ${y}:`, err); data[y] = []; })))
    .then(() => {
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
      chooseYear(pendingYear && data[pendingYear]?.length ? pendingYear : defaultYear(seasons));
    });
}

export const seasonData = (y) => data[y];
