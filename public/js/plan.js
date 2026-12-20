// Monthly reading and writing calendar. Only scheduled items contribute to the totals.
import { q, qa, esc, safeUrl, calendarDate, shortDate, icon, ICONS, externalLinks } from './util.js';
import { fetchJSON } from './dom.js';
import { initHeader } from './page-header.js';
import { CAT_SVG } from './scenes.js';

const calendar = icon('M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1m4 0h1');
const read = icon('M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15');
const pen = icon('M5 15 17 3q1-1 2 0l2 2q1 1 0 2L9 19l-6 2Zm10-10 4 4M3 21h18');
const paper = icon('M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h5');
const back = icon('M21 12H3m7-7-7 7 7 7');
const forward = icon('M3 12h18m-7-7 7 7-7 7');
const chevron = icon('M9 5l7 7-7 7');
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const small = matchMedia('(max-width: 610px)');
const heights = [50, 41, 48, 51, 42, 38, 48, 54, 41, 39, 51, 45];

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
function titled(item) {
  const split = item.title.lastIndexOf(' ') + 1;
  return esc(item.title.slice(0, split)) + `<span class="last-word">${esc(item.title.slice(split))}${safeUrl(item.url) ? ICONS.arrow : ''}</span>`;
}

function book(item) {
  const detail = [item.detail, item.reread && 'Reread'].filter(Boolean).join(' · ');
  return link(item, `${cover(item)}<span><b>${titled(item)}</b>
    <small>${esc(item.by)}</small>${detail ? `<span class="detail">${esc(detail)}</span>` : ''}</span>`, 'book');
}

function reading(m) {
  const papers = m.papers.map(p => `<p>${link(p, titled(p))}<small>${esc(p.by)}</small></p>`).join('') || '<span>None picked yet</span>';
  return `<section class="column"><h3 class="colhead">${read}Reading</h3>
    ${m.books.map(book).join('')}
    ${m.other?.length ? `<div class="other">Also reading · ${m.other.map(esc).join(' and ')}</div>` : ''}
    ${m.optional ? `<div class="alt">Optional · ${link(m.optional, titled(m.optional))}</div>` : ''}
    <div class="papers">${paper}<strong>Paper${m.papers.length === 1 ? '' : 's'}</strong>${papers}</div>
  </section>`;
}

function spareIdeas(groups) {
  const n = groups.reduce((sum, [, ideas]) => sum + ideas.length, 0);
  if (!n) return '';
  const rows = groups.filter(([, ideas]) => ideas.length).map(([label, ideas]) =>
    `<div class="idea-group">${label ? `<h3 class="ideahead">${esc(label)}</h3>` : ''}
      <ul>${ideas.map(title => `<li>${esc(title)}</li>`).join('')}</ul>
    </div>`).join('');
  return `<details class="ideas"><summary>${count(n, 'spare idea')}<small>Undated</small></summary>
    <div class="idea-list">${rows}</div></details>`;
}

function writing(m) {
  const date = (day) => {
    const value = `${m.month}-${String(day).padStart(2, '0')}`;
    return `<time datetime="${esc(value)}">${shortDate(value)}</time>`;
  };
  const essay = m.essay ? `<div class="essay"><div class="group">Long essay · ${date(m.essay.day)}</div>
    <h4>${esc(m.essay.title)}</h4></div>` : '';
  const posts = m.posts.map(p => `<li class="note">${date(p.day)}<span>${esc(p.title)}</span></li>`).join('');
  return `<section class="column"><h3 class="colhead">${pen}Writing</h3>${essay}
    ${posts ? `<h4 class="group shorts">Short post${m.posts.length === 1 ? '' : 's'}</h4><ul>${posts}</ul>` : ''}
    ${spareIdeas([['', m.spares]])}</section>`;
}

function fullPlan(months, extras) {
  const ideas = spareIdeas([...months.map(m => [m.name, m.spares]), ...Object.entries(extras)]);
  const rows = months.map(m => `<button type="button" class="yearrow" data-month="${m.month}">
    <span class="month">${m.name.slice(0, 3)}<small>${m.year}</small></span>
    <span class="stack">${m.books.slice(0, 3).map(cover).join('')}</span>
    <span class="titleline"><strong>${esc(m.topic)}</strong><span class="snippet">${esc(m.essay?.title)}</span>
      <span class="bookline">${m.books.map(b => esc(b.title)).join(' · ')}</span></span>${chevron}
  </button>`).join('');
  return ideas + rows;
}

// Draw the dashed trail through the centers of the buttons, in two rows on phones.
function drawTrail(months) {
  const size = small.matches ? 6 : 12;
  const rows = [];
  for (let i = 0; i < months.length; i += size) {
    const row = months.slice(i, i + size);
    const width = 100 * row.length;
    const path = row.map(({ y }, j) => j
      ? `C${j*100} ${row[j-1].y} ${j*100} ${y} ${j*100+50} ${y}` : `M50 ${y}`).join(' ');
    const stops = row.map(m => `<button type="button" class="stop" style="--y:${m.y}%" data-month="${m.month}"
      aria-label="${m.name}">${m.name.slice(0, 3)}</button>`).join('');
    rows.push(`<div class="leg"><svg aria-hidden="true" viewBox="0 0 ${width} 100" preserveAspectRatio="none">
      <path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 5"
        vector-effect="non-scaling-stroke"/></svg>${stops}</div>`);
  }
  q('#legs').innerHTML = rows.join('');
}

function positionCat(m) {
  if (q('#monthly').hidden || q('.route').hidden) return;
  const stops = qa('.stop');
  const pin = stops.find(btn => btn.dataset.month === m.month);
  for (const btn of stops) btn.setAttribute('aria-pressed', String(pin === btn));
  const marker = q('.marker');
  // A share of the width, so a narrower screen never leaves the cat past its edge
  marker.style.left = (pin.offsetLeft + pin.offsetWidth / 2) / q('.route').offsetWidth * 100 + '%';
  marker.style.top = (pin.parentElement.offsetTop + pin.offsetHeight * m.y / 100) + 'px';
}

let quipTimer;
function showArt(isWriting, tapped = false) {
  const [a, b] = qa('.art img');
  a.hidden = isWriting;
  b.hidden = !isWriting;
  const quip = q('.quip');
  clearTimeout(quipTimer);
  quip.textContent = '';
  if (tapped) {
    quip.textContent = isWriting ? 'That was my good draft.' : 'Asleep by page two.';
    quipTimer = setTimeout(() => { quip.textContent = ''; }, 2350);
  }
}

function initPlan(data) {
  const months = data.months.map(m => {
    const date = /^\d{4}-(0[1-9]|1[0-2])$/.test(m.month) && calendarDate(m.month + '-01');
    if (!date) throw new Error('Invalid plan month');
    return { ...m, year: m.month.slice(0, 4), name: date.toLocaleString('en-US', { month: 'long' }), y: heights[date.getMonth()] };
  });
  const years = [...new Set(months.map(m => m.year))].reverse();
  const current = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' }).slice(0, 7);
  const selected = new Map(years.map(y => [y, months.find(m => m.year === y && m.month === current) || months.find(m => m.year === y)]));
  let active = selected.get(years[0]);
  let overview = false;
  let year = [];
  const intro = q('#subtitle').textContent;
  const view = q('.view');
  const route = q('.route');
  const monthly = q('#monthly');
  const all = q('#yearview');
  q('.years').innerHTML = years.map(y => `<button type="button" data-year="${y}">${y}</button>`).join('');
  q('.marker').innerHTML = CAT_SVG;
  q('[data-step="-1"]').innerHTML = back;
  q('[data-step="1"]').innerHTML = forward;
  q('.bottom button').insertAdjacentHTML('beforeend', icon('M5 9l7 7 7-7'));
  q('.plan-bar').hidden = false;

  function render(m, showAll = false) {
    if (showAll !== overview) showArt(showAll);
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
    view.innerHTML = overview ? `${back} Back to ${m.name}` : `${calendar} Full plan`;
    q('#stats').innerHTML = totals(overview ? months : year);
    if (overview) {
      const first = months[0], last = months.at(-1);
      q('#subtitle').textContent = `${first.name} ${first.year} through ${last.name} ${last.year}. One long essay every month.`;
      if (!all.hasChildNodes()) all.innerHTML = fullPlan(months, data.extras);
      return;
    }
    q('#subtitle').textContent = m.year === '2026' ? 'A little head start on next year. First up, pointers and file systems.' : intro;
    route.hidden = q('.pager').hidden = year.length < 2;
    q('#month').textContent = m.name;
    q('.topic').textContent = m.topic;
    q('#content').innerHTML = `<div class="columns" role="group" aria-label="${m.name} ${m.year}, ${esc(m.topic)}">
      ${reading(m)}${writing(m)}</div>`;
    externalLinks(q('#content'));
    positionCat(m);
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
  q('.bottom button').addEventListener('click', () => {
    go(active, true);
    all.querySelector('summary, button').focus({ preventScroll: true });
    all.scrollIntoView({ block: 'start' });
  });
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
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
    if (route.contains(e.target)) q('.stop[aria-pressed=true]').focus();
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

  small.addEventListener('change', () => { drawTrail(year); positionCat(active); });
  new ResizeObserver(() => positionCat(active)).observe(route);
  window.addEventListener('hashchange', readHash);
  readHash();
  q('#plan-status').hidden = true;
}

initHeader();
q('.art').addEventListener('click', () => showArt(!q('.art img').hidden, true));
// The hidden picture loads once someone reaches for a button that shows it
const warmArt = () => { qa('.art img')[1].loading = 'eager'; };
for (const el of [q('.art'), q('.view')]) {
  el.addEventListener('pointerenter', warmArt, { once: true });
  el.addEventListener('focusin', warmArt, { once: true });
}
fetchJSON('/data/plan.json').then(initPlan).catch(() => {
  q('.plan-bar').hidden = q('#monthly').hidden = q('#yearview').hidden = true;
  q('#plan-status').textContent = 'Could not load my plan right now. Try again in a bit.';
}).finally(() => q('#main').removeAttribute('aria-busy'));

