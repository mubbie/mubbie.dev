// ─── `curl mubbie.dev`: a small card in plain text, for a terminal ───
//
// Lives at /api/card. A URL Rewrite Rule on the domain (Cloudflare dashboard, Rules) sends / here for
// tools that name themselves and didn't ask for HTML, so the page itself is always a plain file and
// never counts toward the Worker's daily limit:
//   http.host eq "mubbie.dev" and http.request.uri.path eq "/"
//   and (starts_with(http.user_agent, "curl/") or starts_with(http.user_agent, "Wget/")
//        or starts_with(http.user_agent, "HTTPie/") or starts_with(http.user_agent, "xh/"))
//   and not any(http.request.headers["accept"][*] contains "text/html")
// A line whose data doesn't come in time is left out.

import { API_HEADERS } from './http.js';
import { handlePosts } from './posts.js';
import { handleWeather } from './weather.js';

const SEASONS = ['/data/races-2027.json', '/data/races.json']; // the same files as public/js/races.js
const WAIT_MS = 1500;

const green = (/** @type {string} */ s) => `\x1b[32m${s}\x1b[0m`;
// Nothing from a data source gets to move the cursor, change colors, turn the text around or run on
const plain = (/** @type {unknown} */ s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, 120);
/** @param {Promise<string | null>} promise @returns {Promise<string | null>} */
const inTime = (promise) => Promise.race([
  Promise.resolve(promise).catch(() => null),
  new Promise((done) => { setTimeout(done, WAIT_MS, null); }),
]);

/** @param {Response} res @returns {Promise<any>} */
const read = async (res) => (res.ok ? res.json() : null);

// "Feb 28", "May 21-23" or "Jun TBA"
/** @param {{ date: string, endDate?: string, tba?: boolean }} race */
function when(race) {
  const noon = (/** @type {string} */ d) => new Date(`${d}T12:00:00Z`);
  const from = noon(race.date), to = race.endDate ? noon(race.endDate) : null;
  const month = (/** @type {Date} */ d) => d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' });
  if (race.tba) return `${month(from)} TBA`;
  const last = !to || to <= from ? '' : month(to) === month(from) ? `-${to.getUTCDate()}` : `-${month(to)} ${to.getUTCDate()}`;
  return `${month(from)} ${from.getUTCDate()}${last}`;
}

/** @param {Request} request @param {Env} env */
async function nextRace(request, env) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' });
  const seasons = await Promise.all(SEASONS.map((file) => env.ASSETS.fetch(new Request(new URL(file, request.url))).then(read).catch(() => null)));
  const race = seasons.filter(Array.isArray).flat()
    .filter((r) => typeof r?.name === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.date) && r.completed === undefined && (r.endDate || r.date) >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  return race ? [race.name, when(race), race.distance].filter(Boolean).join(', ') : null;
}

/** @param {Request} request @param {Env} env @param {Ctx} ctx */
async function lastPost(request, env, ctx) {
  const [post] = await read(await handlePosts(new Request(new URL('/api/posts?limit=1', request.url)), env, ctx)) ?? [];
  if (!post) return null;
  const minutes = Math.round(Number(post.wordcount) / 250);
  return minutes > 0 ? `${post.title}, ${minutes} min` : post.title;
}

async function seattle() {
  const w = await read(await handleWeather());
  return w ? `${w.f}°F, ${w.desc.toLowerCase()}` : null;
}

const HEADERS = { ...API_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' };

/** @param {Request} request @param {Env} env @param {Ctx} ctx */
export async function handleCard(request, env, ctx) {
  if (request.method === 'HEAD') return new Response(null, { headers: HEADERS });
  const [race, post, weather] = await Promise.all([nextRace(request, env), lastPost(request, env, ctx), seattle()].map(inTime));
  const rows = (/** @type {[string, string | null][]} */ list) => list.filter(([, value]) => value).map(([label, value]) => green(label.padEnd(12)) + plain(value));
  const body = [
    '',
    green('Mubbie Idoko'),
    'Engineer at Microsoft Security.',
    'After hours, I write, train and help build Lena.',
    '',
    ...rows([['next race', race], ['last post', post], ['seattle', weather]]),
    '',
    ...rows([['notebook', 'notebook.mubbie.dev'], ['github', 'github.com/mubbie'], ['say hi', 'hi@mubbie.dev']]),
    '',
    '',
  ].join('\n').replace(/\n{3,}(?=.)/g, '\n\n');
  return new Response(body, { headers: HEADERS });
}
