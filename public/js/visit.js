// ─── This visit, for the terminal's `receipt` ───
//
// Which pages were open, for how long, and which essays were opened. It's kept in this tab only
// (sessionStorage): closing the tab throws it away, and none of it is ever sent anywhere.

const KEY = 'mubbie-visit';
const PAGES = { '/': 'Home', '/favorites': 'Favorite things', '/places': 'Places', '/plan': 'Reading and writing', '/lena': 'Lena', '/connect': 'Let’s link' };
const MOST = 12; // essays remembered

export const pageName = (path) => PAGES[path.replace(/(\.html|\/)+$/, '').replace(/^\/index$/, '') || '/'] ?? 'A wrong turn';

const isText = (v) => typeof v === 'string' && v.trim() !== '';
function load() {
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* blocked, or not ours */ }
  const rows = (list, ok) => (Array.isArray(list) ? list.filter((r) => Array.isArray(r) && isText(r[0]) && ok(r[1])) : []);
  return { pages: rows(saved?.pages, (ms) => ms >= 0), essays: rows(saved?.essays, (m) => m === null || m > 0) };
}

let kept = null; // when storage is blocked, the visit is this page
function save(visit) {
  kept = visit;
  try { sessionStorage.setItem(KEY, JSON.stringify(visit)); } catch { /* kept in memory */ }
}
function read() {
  const visit = load();
  return visit.pages.length || !kept ? visit : kept;
}

// Only time spent looking counts, so a tab left in the background adds nothing
let since = null;
let here = null;
function count() {
  const now = performance.now();
  const visit = read();
  if (here) {
    let row = visit.pages.find(([name]) => name === here);
    if (!row) visit.pages.push((row = [here, 0]));
    if (since !== null) row[1] += Math.max(0, now - since);
    save(visit);
  }
  since = document.hidden ? null : now;
  return visit;
}

// { pages: [[name, seconds]], essays: [[title, minutes or null]], total } as of now
export function visitSoFar() {
  const { pages, essays } = count();
  const rows = pages.map(([name, ms]) => [name, Math.max(1, Math.round(ms / 1000))]);
  return { pages: rows, essays, total: rows.reduce((sum, [, s]) => sum + s, 0) };
}

export function openedEssay(title, minutes) {
  const name = String(title ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
  if (!name) return;
  const visit = count();
  visit.essays = [...visit.essays.filter(([t]) => t !== name), [name, minutes > 0 ? Math.round(minutes) : null]].slice(-MOST);
  save(visit);
}

// Where my posts are
const POST = ['https://notebook.mubbie.dev/p/', 'https://lena.africa/now/post/'].map((at) => `a[href^="${at}"]`).join();

function onOpen(e) {
  if (e.type === 'auxclick' && e.button !== 1) return;
  const link = e.target.closest?.(POST);
  if (!link) return;
  const title = link.dataset.title ?? (link.querySelector('h3, .entry-title, .writing-title') ?? link).textContent.replace(/[✓↗]/g, '');
  // A link that only shows its address (the terminal's) says what it is when it's clicked
  if (/^(notebook\.mubbie\.dev|lena\.africa)\//.test(title.trim())) return;
  openedEssay(title, parseInt((link.querySelector('.read, .writing-read') ?? link.closest('.essay')?.querySelector('.read'))?.textContent, 10));
}

export function startVisit(path = location.pathname) {
  here = pageName(path);
  count();
  document.addEventListener('visibilitychange', count);
  // Leaving, and coming back with the back button
  addEventListener('pagehide', () => { count(); since = null; });
  addEventListener('pageshow', (e) => { if (e.persisted) since = document.hidden ? null : performance.now(); });
  document.addEventListener('click', onOpen);
  document.addEventListener('auxclick', onOpen);
}
