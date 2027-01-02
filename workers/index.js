// ─── Worker entry: routes API and admin paths, everything else is a static asset ───
//
//   /api/posts       cached Substack posts             (posts.js)
//   /api/xkcd        xkcd proxy for the terminal       (posts.js)
//   /api/weather     Seattle's weather, trimmed        (weather.js)
//   /api/slots       days open to book on Cal.com      (slots.js)
//   /api/guestbook*  guestbook notes and moderation    (guestbook.js)
//   /admin/guestbook the review page, behind Access    (guestbook.js)
//   /api/github*     "Save to my GitHub" on /make   (github.js)
//   /api/card        what `curl mubbie.dev` prints  (card.js)
//   /mubbie.md       the whole site as plain text      (about.js)
//   *                the 404 page, for a path with no file
//
// wrangler.jsonc sends /api/* and /admin/* here before the asset handler, and anything it has no file for after.

import { json, text } from './http.js';
import { handleAbout } from './about.js';
import { handleCard } from './card.js';
import { handlePosts, handleXkcd } from './posts.js';
import { handleGithub } from './github.js';
import { handleGuestbook, handleAdminPage } from './guestbook.js';
import { handleSlots } from './slots.js';
import { handleWeather } from './weather.js';

/** @param {Request} request @param {Env} env @param {Ctx} ctx */
async function route(request, env, ctx) {
  const { pathname } = new URL(request.url);

  // The read-only APIs answer GET (and HEAD) only
  if (['/api/posts', '/api/xkcd', '/api/weather', '/api/slots', '/api/card'].includes(pathname) && !['GET', 'HEAD'].includes(request.method)) {
    return json({ error: 'method-not-allowed' }, 405, { Allow: 'GET, HEAD' });
  }
  if (pathname === '/api/posts') return handlePosts(request, env, ctx);
  if (pathname === '/api/xkcd') return handleXkcd(request);
  if (pathname === '/api/weather') return handleWeather();
  if (pathname === '/api/slots') return handleSlots(env, ctx);
  if (pathname === '/api/card') return handleCard(request, env, ctx);
  if (pathname === '/api/github' || pathname.startsWith('/api/github/')) return handleGithub(request, env);
  if (pathname === '/api/guestbook' || pathname.startsWith('/api/guestbook/')) return handleGuestbook(request, env, ctx);
  if (pathname.startsWith('/api/')) return json({ error: 'not-found' }, 404);

  if (pathname.startsWith('/admin/')) {
    if (/^\/admin\/guestbook(\.html|\/)?$/.test(pathname)) return handleAdminPage(request, env);
    return text('Not found', 404);
  }

  if (pathname === '/mubbie.md' && ['GET', 'HEAD'].includes(request.method)) return handleAbout(request, env, ctx);

  // Files and redirects are served before this runs, so what's left has no file. Without this
  // a missing picture would carry /img/*'s year of caching (public/_headers), and one asked for
  // while a deploy is still rolling out would stay broken in that browser.
  const res = await env.ASSETS.fetch(request);
  return res.status === 404 && ['GET', 'HEAD'].includes(request.method) ? notFound(request, env) : res;
}

// The 404 page, asked for again every time
/** @param {Request} request @param {Env} env */
async function notFound(request, env) {
  const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url), { method: request.method }));
  const headers = new Headers(page.headers);
  headers.delete('ETag');
  headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  return new Response(page.body, { status: 404, headers });
}

export default {
  /** @param {Request} request @param {Env} env @param {Ctx} ctx */
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      // A KV or platform failure answers in the API's own format, never a Cloudflare error page
      console.error('unhandled error:', err);
      const { pathname } = new URL(request.url);
      return pathname.startsWith('/api/') ? json({ error: 'server-error' }, 500) : text('Something went wrong.', 500);
    }
  },
};
