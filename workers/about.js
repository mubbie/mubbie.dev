// ─── /mubbie.md: the whole site as plain text ───
//
// scripts/about.mjs makes the text when the site is built. There is no file at /mubbie.md, so
// the request comes here, and the notebook's list is swapped for the newest one. If the posts
// don't come in time, the list from the last build stays.

import { API_HEADERS } from './http.js';
import { handlePosts } from './posts.js';
import { NOTEBOOK, notebookRows } from '../scripts/about.mjs';

const WAIT_MS = 1500;

/** @param {Request} request @param {Env} env @param {Ctx} ctx @returns {Promise<Post[] | null>} */
async function newestPosts(request, env, ctx) {
  const res = await handlePosts(new Request(new URL('/api/posts?all=1', request.url)), env, ctx);
  return res.ok ? res.json() : null;
}

/** @param {Request} request @param {Env} env @param {Ctx} ctx */
export async function handleAbout(request, env, ctx) {
  const headers = { ...API_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const [page, posts] = await Promise.all([
    env.ASSETS.fetch(new Request(new URL('/data/mubbie.txt', request.url))),
    Promise.race([
      newestPosts(request, env, ctx).catch(() => null),
      new Promise((done) => { setTimeout(done, WAIT_MS, null); }),
    ]),
  ]);
  if (!page.ok) throw new Error(`mubbie.md: ${page.status}`);
  const text = await page.text();
  if (!posts?.length) return new Response(text, { headers });
  // The heading and its one line stay; the list under them runs to the next section
  const [before, rest] = text.split(`\n${NOTEBOOK}\n`);
  const [line] = rest.trimStart().split('\n');
  const after = rest.slice(rest.indexOf('\n## '));
  return new Response(`${before}\n${NOTEBOOK}\n\n${line}\n\n${notebookRows(posts)}\n${after}`, { headers });
}
