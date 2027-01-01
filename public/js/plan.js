// Monthly reading and writing calendar. Only scheduled items contribute to the totals.
import { q, qa, esc, safeUrl, calendarDate, shortDate, icon, ICONS, externalLinks } from './util.js';
import { fetchJSON } from './dom.js';
import { initHeader } from './page-header.js';
import { onNewDay } from './while-open.js';

const calendar = icon('M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1m4 0h1');
const read = icon('M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15');
const pen = icon('M5 15 17 3q1-1 2 0l2 2q1 1 0 2L9 19l-6 2Zm10-10 4 4M3 21h18');
const paper = icon('M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h5');
const back = icon('M21 12H3m7-7-7 7 7 7');
const forward = icon('M3 12h18m-7-7 7 7-7 7');
const chevron = icon('M9 5l7 7-7 7');
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const small = matchMedia('(max-width: 38.125em)');

// How full a month is: its books, papers, essay and short posts
const planned = m => m.books.length + m.papers.length + (m.essay ? 1 : 0) + m.posts.length;

// How far down the trail each month sits, in percent. The fullest month of the year is on top.
export function heights(year) {
  const counts = year.map(planned);
  const least = Math.min(...counts);
  const most = Math.max(...counts);
  return counts.map(n => (most === least ? 45 : 62 - (44 * (n - least)) / (most - least)));
}

// ─── What's published ───
// A title matches only as a whole. Capitals, curly quotes and extra spaces don't count.
export const sameTitle = title => String(title ?? '').normalize('NFKC').toLowerCase()
  .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

let out = new Map();
const published = item => (item ? out.get(sameTitle(item.title)) : undefined);
function setPublished(posts) {
  if (!Array.isArray(posts)) return;
  out = new Map(posts.filter(p => p && safeUrl(p.canonical_url)).map(p => [sameTitle(p.title), p]));
}

function totals(months) {
  const books = new Set(months.flatMap(m => m.books.map(b => b.title)));
  const essays = months.filter(m => m.essay).length;
  const posts = months.reduce((n, m) => n + m.posts.length, 0);
  return [count(books.size, 'book'), count(essays, 'essay'), count(posts, 'short post')]
    .map(label => `<span>${label}</span>`).join('');
}

// Covers show small here, so they come from the copies npm run thumbs makes (240px tall)
function cover(book) {
  const name = /^\/img\/(?:favorites|plan)\/([\w.-]+\.webp)$/.exec(book.img ?? '')?.[1];
  return name ? `<img alt="" src="/img/thumbs/240/${esc(name)}" loading="lazy" decoding="async">` : '';
}

function link(item, content = esc(item.title), cls = '') {
  const url = safeUrl(item.url);
  return url ? `<a class="${cls}" href="${esc(url)}">${content}</a>` : `<span class="${cls}">${content}</span>`;
}

// Keep the outbound arrow with the last word, even on narrow screens.
function titled(item, mark = '') {
  const split = item.title.lastIndexOf(' ') + 1;
  return esc(item.title.slice(0, split)) + `<span class="last-word">${esc(item.title.slice(split))}${mark}${safeUrl(item.url) ? ICONS.arrow : ''}</span>`;
}

function book(item) {
  const detail = [item.detail, item.reread && 'Reread'].filter(Boolean).join(' · ');
  return link(item, `${cover(item)}<span><b>${titled(item)}</b>
    <small>${esc(item.by)}</small>${detail ? `<span class="detail">${esc(detail)}</span>` : ''}</span>`, 'book');
}

// This month's books are the ones I'm reading now
const thisMonth = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' }).slice(0, 7);

function reading(m) {
  const papers = m.papers.map(p => `<p>${link(p, titled(p))}<small>${esc(p.by)}</small></p>`).join('');
  return `<section class="column"><h3 class="colhead">${read}${m.month === thisMonth() ? 'Reading now' : 'Reading'}</h3>
    ${m.books.map(book).join('')}
    ${m.other?.length ? `<div class="other">Also reading · ${m.other.map(esc).join(' and ')}</div>` : ''}
    ${m.optional ? `<div class="alt">Optional · ${link(m.optional, titled(m.optional))}</div>` : ''}
    ${papers ? `<div class="papers">${paper}<strong>Paper${m.papers.length === 1 ? '' : 's'}</strong>${papers}</div>` : ''}
  </section>`;
}

function spareIdeas(groups) {
  const n = groups.reduce((sum, [, ideas]) => sum + ideas.length, 0);
  if (!n) return '';
  const rows = groups.filter(([, ideas]) => ideas.length).map(([label, ideas]) =>
    `<div class="idea-group">${label ? `<h3 class="ideahead">${esc(label)}</h3>` : ''}
      <ul>${ideas.map(title => `<li>${esc(title)}</li>`).join('')}</ul>
    </div>`).join('');
  return `<details class="ideas"><summary>${count(n, 'spare idea')}</summary>
    <div class="idea-list">${rows}</div></details>`;
}

function writing(m) {
  const date = (day) => {
    const value = `${m.month}-${String(day).padStart(2, '0')}`;
    return `<time datetime="${esc(value)}">${shortDate(value)}</time>`;
  };
  // Once it's out, a title gets a check and links to it
  const check = '<span class="check" role="img" aria-label="Published">✓</span>';
  const post = (item, mark) => {
    const live = published(item);
    return live ? link({ url: live.canonical_url }, titled({ title: item.title, url: live.canonical_url }, mark), 'live') : esc(item.title);
  };
  const live = published(m.essay);
  const minutes = Math.round(Number(live?.wordcount) / 250);
  const essay = m.essay ? `<div class="essay"><div class="group">Long essay · ${date(m.essay.day)}${live ? ` ${check}` : ''}</div>
    <h4>${post(m.essay)}</h4>${minutes > 0 ? `<small class="read">${minutes} min read</small>` : ''}</div>` : '';
  const posts = m.posts.map(p => `<li class="note">${date(p.day)}<span>${post(p, ` ${check}`)}</span></li>`).join('');
  return `<section class="column"><h3 class="colhead">${pen}Writing</h3>${essay}
    ${posts ? `<h4 class="group shorts">Short post${m.posts.length === 1 ? '' : 's'}</h4><ul>${posts}</ul>` : ''}
    ${spareIdeas([['', m.spares]])}</section>`;
}

function fullPlan(months, extras) {
  const ideas = spareIdeas([...months.map(m => [m.name, m.spares]), ...Object.entries(extras)]);
  const rows = months.map(m => `<button type="button" class="yearrow" data-month="${m.month}">
    <span class="month">${m.name.slice(0, 3)}<small>${m.year}</small></span>
    <span class="stack">${m.books.slice(0, 3).map(cover).join('')}</span>
    <span class="titleline"><strong>${esc(m.topic)}</strong><span class="snippet">${esc(m.essay?.title)}${published(m.essay) ? '&nbsp;<span class="check" role="img" aria-label="Published">✓</span>' : ''}</span>
      <span class="bookline">${m.books.map(b => esc(b.title)).join(' · ')}</span></span>${chevron}
  </button>`).join('');
  return ideas + rows;
}

// Draw the trail through the centers of the buttons, in two rows on phones. It's solid up to
// this month and dashed after. A month's dot fills in once its essay is out.
function drawTrail(months) {
  const size = small.matches ? 6 : 12;
  const now = thisMonth();
  const behind = months.findLastIndex(m => m.month <= now);
  const rows = [];
  for (let i = 0; i < months.length; i += size) {
    const row = months.slice(i, i + size);
    const width = 100 * row.length;
    const curve = (from, to) => row.slice(from, to + 1).map(({ y }, k) => {
      const j = from + k;
      return k ? `C${j*100} ${row[j-1].y} ${j*100} ${y} ${j*100+50} ${y}` : `M${j*100+50} ${y}`;
    }).join(' ');
    const last = row.length - 1;
    const split = Math.min(Math.max(behind - i, 0), last);
    const line = (d, dash) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8"${dash ? ' stroke-dasharray="4 5"' : ''}
        vector-effect="non-scaling-stroke"/>`;
    const stops = row.map(m => `<button type="button" class="stop${published(m.essay) ? ' out' : ''}" style="--y:${m.y}%" data-month="${m.month}"
      aria-label="${m.name.slice(0, 3)}${published(m.essay) ? ', essay published' : ''}">${m.name.slice(0, 3)}</button>`).join('');
    rows.push(`<div class="leg"><svg aria-hidden="true" viewBox="0 0 ${width} 100" preserveAspectRatio="none">
      ${split > 0 ? line(curve(0, split)) : ''}${split < last ? line(curve(split, last), true) : ''}</svg>${stops}</div>`);
  }
  q('#legs').innerHTML = rows.join('');
}

// Marks the month being read on the route
function pressStop(m) {
  if (q('#monthly').hidden || q('.route').hidden) return;
  const stops = qa('.stop');
  const pin = stops.find(btn => btn.dataset.month === m.month);
  for (const btn of stops) btn.setAttribute('aria-pressed', String(pin === btn));
}

function initPlan(data) {
  const months = data.months.map(m => {
    const date = /^\d{4}-(0[1-9]|1[0-2])$/.test(m.month) && calendarDate(m.month + '-01');
    if (!date) throw new Error('Invalid plan month');
    return { ...m, year: m.month.slice(0, 4), name: date.toLocaleString('en-US', { month: 'long' }) };
  });
  const years = [...new Set(months.map(m => m.year))].reverse();
  for (const y of years) {
    const all = months.filter(m => m.year === y);
    heights(all).forEach((h, i) => { all[i].y = h; });
  }
  const current = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' }).slice(0, 7);
  const selected = new Map(years.map(y => [y, months.find(m => m.year === y && m.month === current) || months.find(m => m.year === y)]));
  // Open on this year; the tabs stay newest first
  let active = selected.get(current.slice(0, 4)) || selected.get(years[0]);
  let overview = false;
  let year = [];
  const intro = q('#subtitle').textContent;
  const view = q('.view');
  const route = q('.route');
  const monthly = q('#monthly');
  const all = q('#yearview');
  q('.years').innerHTML = years.map(y => `<button type="button" data-year="${y}">${y}</button>`).join('');
  q('[data-step="-1"]').innerHTML = back;
  q('[data-step="1"]').innerHTML = forward;
  q('.plan-bar').hidden = false;

  function render(m, showAll = false) {
    overview = showAll;
    active = m;
    selected.set(m.year, m);
    if (year[0]?.year !== m.year) {
      year = months.filter(item => item.year === m.year);
      drawTrail(year);
    }
    for (const btn of qa('.years button')) {
      btn.setAttribute('aria-pressed', String(!overview && btn.dataset.year === m.year));
    }
    monthly.hidden = overview;
    all.hidden = !overview;
    view.setAttribute('aria-expanded', String(overview));
    view.innerHTML = overview ? `${back} Back to ${m.name}${months.some((o) => o.name === m.name && o !== m) ? ` ${m.year}` : ''}` : `${calendar} Full plan`;
    q('#stats').innerHTML = totals(overview ? months : year);
    if (overview) {
      const first = months[0], last = months.at(-1);
      q('#subtitle').textContent = `${first.name} ${first.year} through ${last.name} ${last.year}. One long essay every month.`;
      if (!all.hasChildNodes()) all.innerHTML = fullPlan(months, data.extras);
      return;
    }
    q('#subtitle').textContent = m.year === '2026' ? 'A little head start on 2027. First up, pointers and file systems.' : intro;
    route.hidden = q('.pager').hidden = year.length < 2;
    q('#month').textContent = m.name;
    q('.topic').textContent = m.topic;
    q('#content').innerHTML = `<div class="columns" role="group" aria-label="${m.name} ${m.year}, ${esc(m.topic)}">
      ${reading(m)}${writing(m)}</div>`;
    externalLinks(q('#content'));
    pressStop(m);
  }

  // A month can be shared without filling the visitor's Back history on each swipe.
  function go(m, showAll = false) {
    render(m, showAll);
    history.replaceState(null, '', showAll ? '#all' : '#' + m.month);
  }
  function step(by) {
    if (overview || year.length < 2) return;
    go(year[(year.indexOf(active) + by + year.length) % year.length]);
  }
  function readHash() {
    const hash = location.hash.slice(1);
    const target = months.find(m => m.month === hash);
    if (target || hash === 'all' || !year.length) render(target || active, hash === 'all');
  }

  q('.years').addEventListener('click', e => {
    const btn = e.target.closest('[data-year]');
    if (btn) go(selected.get(btn.dataset.year));
  });
  view.addEventListener('click', () => go(active, !overview));
  q('main').addEventListener('click', e => {
    const btn = e.target.closest('[data-month]');
    if (!btn) return;
    const fromOverview = overview;
    go(months.find(m => m.month === btn.dataset.month));
    if (fromOverview) {
      q('#month').focus({ preventScroll: true });
      (route.hidden ? q('#schedule') : route).scrollIntoView({ block: 'start' });
    }
  });
  for (const btn of qa('[data-step]')) btn.addEventListener('click', () => step(Number(btn.dataset.step)));
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || overview || year.length < 2) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    // Arrows move the caret while typing, in the terminal or anywhere else
    if (e.target.closest?.('input, textarea, [contenteditable]')) return;
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
    if (route.contains(e.target)) q('.stop[aria-pressed=true]').focus();
    // A link in the month that was just replaced takes focus with it: keep it on the month's stop
    else if (!e.target.isConnected) q('.stop[aria-pressed=true]').focus({ preventScroll: true });
  });

  let start;
  const schedule = q('#schedule');
  schedule.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  schedule.addEventListener('touchcancel', () => { start = null; });
  schedule.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  small.addEventListener('change', () => {
    const month = document.activeElement?.closest('.stop')?.dataset.month;
    drawTrail(year);
    pressStop(active);
    if (month) q(`.stop[data-month="${month}"]`)?.focus({ preventScroll: true });
  });
  new ResizeObserver(() => pressStop(active)).observe(route);
  window.addEventListener('hashchange', readHash);
  readHash();
  q('#plan-status').hidden = true;

  // "Reading now" and the solid part of the trail follow the month
  let drawn = thisMonth();
  onNewDay(() => {
    if (thisMonth() === drawn) return;
    drawn = thisMonth();
    refresh();
  });

  // Draws it all again. What's being read, focused or unfolded stays that way
  function refresh() {
    const focus = document.activeElement?.closest('.stop')?.dataset.month;
    const link = document.activeElement?.closest('#content a')?.href;
    const summary = ['#content', '#yearview'].map(id => `${id} .ideas summary`).find(s => document.activeElement?.matches(s));
    const open = q('#content .ideas')?.open;
    const row = document.activeElement?.closest('.yearrow')?.dataset.month;
    const ideas = q('#yearview .ideas')?.open;
    all.replaceChildren();
    if (year.length) drawTrail(year);
    render(active, overview);
    if (open && q('#content .ideas')) q('#content .ideas').open = true;
    if (ideas && q('#yearview .ideas')) q('#yearview .ideas').open = true;
    if (focus) q(`.stop[data-month="${focus}"]`)?.focus({ preventScroll: true });
    if (row) q(`.yearrow[data-month="${row}"]`)?.focus({ preventScroll: true });
    if (link) qa('#content a').find(a => a.href === link)?.focus({ preventScroll: true });
    if (summary) q(summary)?.focus({ preventScroll: true });
  }

  // The checks come in on their own time, and the plan is fine without them
  fetchJSON('/api/posts?all=1').then((posts) => {
    setPublished(posts);
    if (months.some(m => [m.essay, ...m.posts].some(published))) refresh();
  }).catch((err) => console.warn('posts:', err));
}

initHeader();
(window.requestIdleCallback ?? setTimeout)(() => {
  import('./beach.js').then(({ initBeach }) => initBeach(q('#content'))).catch((err) => console.error('beach failed:', err));
}, { timeout: 2500 });
fetchJSON('/data/plan.json').then(initPlan).catch(() => {
  q('.plan-bar').hidden = q('#monthly').hidden = q('#yearview').hidden = true;
  q('#plan-status').textContent = 'Could not load my plan right now. Try again in a bit.';
}).finally(() => q('#main').removeAttribute('aria-busy'));

