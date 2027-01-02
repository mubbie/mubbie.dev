// ─── Same-origin proxies for APIs that send no CORS headers ───
//
//   GET /api/posts?limit=N   latest posts, Lena's blog included (KV-cached, stale on upstream error)
//   GET /api/posts?all=1     every post, so /plan can tick off what's out, however old
//   GET /api/xkcd[?num=N]    an xkcd comic, for the terminal's `curl xkcd`
//
// Forcing a posts refresh: GET /api/posts?refresh=1 with `Authorization: Bearer <REFRESH_TOKEN>`.
// Without a valid token the param is ignored, so the public can't bypass the cache.

import { json, bearerMatches } from './http.js';
import { withLena } from './lena-posts.js';

const SUBSTACK_BASE = 'https://notebook.mubbie.dev/api/v1/posts';
const ARCHIVE = 'https://notebook.mubbie.dev/api/v1/archive?sort=new&limit=25'; // lighter: no post bodies
const ARCHIVE_MAX_PAGES = 12;
const POSTS_CACHE_KEY = 'posts-v3';
const POSTS_CACHE_TTL_SECONDS = 30 * 60;
const STALE_GRACE_SECONDS = 24 * 60 * 60; // serve stale this long if Substack is down
const POSTS_MAX_LIMIT = 20;
const POSTS_DEFAULT_LIMIT = 4; // the writing list's needs
const UPSTREAM_TIMEOUT_MS = 5000;
const PUBLIC_CACHE = 'public, max-age=600';
const STALE_CACHE = 'no-cache'; // an old list is asked for again next time, when the new one is in

// Upstream failures carry a short code for headers and logs; raw error text stays in logs.
export class UpstreamError extends Error {
  /** @param {string} code */
  constructor(code) {
    super(code);
    this.code = code;
  }
}
const errorCode = (/** @type {unknown} */ err) => (err instanceof UpstreamError ? err.code : 'network');

// cacheTtl (seconds) also keeps the upstream answer in Cloudflare's cache, so repeat
// requests don't reach the upstream at all
/**
 * @param {string} url @param {string} userAgent @param {number} [cacheTtl] @param {Record<string, string>} headers
 * @returns {Promise<unknown>}
 */
export async function fetchUpstream(url, userAgent, cacheTtl, headers = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': userAgent, Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    ...(cacheTtl ? { cf: { cacheTtl, cacheEverything: true } } : {}),
  });
  if (!res.ok) throw new UpstreamError(`http-${res.status}`);
  return res.json();
}

// Only posts the page can show, so a broken answer never replaces a good saved list
/** @param {any} post @returns {post is Post} */
const validPost = (post) =>
  typeof post?.title === 'string' && post.title.trim() !== '' &&
  typeof post.canonical_url === 'string' && /^https?:\/\//.test(post.canonical_url) && URL.canParse(post.canonical_url) &&
  typeof post.post_date === 'string' && !Number.isNaN(Date.parse(post.post_date)) && typeof post.slug === 'string';

// A saved list is usable if it has at least one post and every post is whole
/** @param {unknown} list @returns {list is Post[]} */
const validPosts = (list) => Array.isArray(list) && list.length > 0 && list.every(validPost);

// One page of posts, trimmed, and the cursor of the page after it
/** @param {string} url */
async function fetchPage(url) {
  const body = /** @type {{ posts?: unknown, nextCursor?: unknown } | null} */ (await fetchUpstream(url, 'mubbie.dev writing list'));
  // Substack used to return a bare array; since Nov 2026 it wraps it as { posts: [...] }
  const list = Array.isArray(body) ? body : body?.posts;
  if (!Array.isArray(list)) throw new UpstreamError('bad-shape');
  // One broken post is skipped rather than failing the whole list. An empty answer
  // never replaces good saved posts.
  const posts = list.filter(validPost);
  // Keep only what the site uses; full posts (body_html etc.) run to ~500 KB
  return {
    posts: posts.map(({ title, slug, canonical_url, post_date, wordcount }) => ({ title, slug, canonical_url, post_date, wordcount })),
    next: typeof body?.nextCursor === 'string' ? body.nextCursor : '',
  };
}

async function fetchLatest() {
  const { posts } = await fetchPage(`${SUBSTACK_BASE}?limit=${POSTS_MAX_LIMIT}`);
  if (!posts.length) throw new UpstreamError('no-posts');
  return posts;
}

// Page after page until there are no more. A page that fails fails the lot, so a short list
// never replaces a whole one.
async function fetchAll() {
  const found = new Map();
  let cursor = '';
  for (let i = 0; i < ARCHIVE_MAX_PAGES; i++) {
    const { posts, next } = await fetchPage(ARCHIVE + (cursor && `&cursor=${encodeURIComponent(cursor)}`));
    posts.forEach((p) => found.set(p.slug, p));
    if (!next) {
      if (!found.size) throw new UpstreamError('no-posts');
      return [...found.values()];
    }
    if (next === cursor) break;
    cursor = next;
  }
  // It never got to the end, and part of the list can't stand in for all of it
  throw new UpstreamError('unfinished');
}

// The two saved lists. Every post is kept for a month if Substack is down, since a check
// on /plan shouldn't come and go
const LATEST = { key: POSTS_CACHE_KEY, fetch: fetchLatest, grace: STALE_GRACE_SECONDS };
const ALL = { key: 'posts-all-v1', fetch: fetchAll, grace: 30 * STALE_GRACE_SECONDS };

// Substack's archive can list a new post long after its latest posts do, so whatever is newer
// in the saved latest list goes on top. It asks Substack for nothing more.
/** @param {Post[]} posts @param {KVNamespace | undefined} kv */
async function withNewer(posts, kv) {
  const saved = (await kv?.getWithMetadata(LATEST.key, 'json').catch(() => null))?.value;
  if (!validPosts(saved)) return posts;
  const newest = Math.max(...posts.map((p) => Date.parse(p.post_date)));
  return [...saved.filter((p) => Date.parse(p.post_date) > newest), ...posts];
}

// A saved list, and when it was asked for
/** @param {KVNamespace} kv @param {string} key @returns {Promise<KVNamespaceGetWithMetadataResult<unknown, { fetchedAt: number }>>} */
const readSaved = (kv, key) => kv.getWithMetadata(key, 'json');

// Two refreshes can overlap, and the one that asked first can hear back last. A list is dated
// by when it was asked for, and an older one never replaces a newer one.
/** @param {KVNamespace} kv @param {{ key: string, grace: number }} list @param {Post[]} posts @param {number} askedAt */
async function savePosts(kv, { key, grace }, posts, askedAt) {
  const saved = await readSaved(kv, key).catch(() => null);
  if (validPosts(saved?.value) && (saved?.metadata?.fetchedAt ?? 0) >= askedAt) return;
  await kv.put(key, JSON.stringify(posts), {
    expirationTtl: POSTS_CACHE_TTL_SECONDS + grace,
    metadata: { fetchedAt: askedAt },
  });
}

// Saves the new list. With ctx the save finishes after the answer is sent.
/** @param {KVNamespace | undefined} kv @param {typeof LATEST} from @param {Ctx} [ctx] */
async function refreshPosts(kv, from, ctx) {
  const askedAt = Date.now();
  const posts = await from.fetch();
  if (kv) {
    const save = savePosts(kv, from, posts, askedAt);
    if (ctx) ctx.waitUntil(save);
    else await save;
  }
  return posts;
}

// One cache entry holds the latest POSTS_MAX_LIMIT posts; every ?limit is a slice of it.
// Fewer Substack calls (it rate-limits) and one shared stale fallback.
/** @param {Request} request @param {Env} env @param {Ctx} ctx */
export async function handlePosts(request, env, ctx) {
  const url = new URL(request.url);
  const force = url.searchParams.get('refresh') === '1' && bearerMatches(request, env.REFRESH_TOKEN);
  const rawLimit = parseInt(url.searchParams.get('limit') ?? '', 10);
  const from = url.searchParams.get('all') === '1' ? ALL : LATEST;
  const limit = Number.isFinite(rawLimit) ? Math.min(POSTS_MAX_LIMIT, Math.max(1, rawLimit)) : POSTS_DEFAULT_LIMIT;
  const kv = env.POSTS_CACHE;
  const answer = async (/** @type {Post[]} */ posts) => (from === ALL ? withLena(await withNewer(posts, kv)) : withLena(posts).slice(0, limit));

  // Always read KV, so a forced refresh still has a stale fallback if Substack fails
  /** @type {Post[] | null} */
  let stale = null;
  if (kv) {
    try {
      const { value, metadata } = await readSaved(kv, from.key);
      if (validPosts(value)) {
        const fresh = metadata && Date.now() - metadata.fetchedAt < POSTS_CACHE_TTL_SECONDS * 1000;
        if (!force && fresh) {
          return json(await answer(value), 200, { 'Cache-Control': PUBLIC_CACHE, 'X-Cache': 'HIT-KV' });
        }
        // An older copy answers at once while Substack is asked in the background, so a
        // visitor never waits on Substack when a saved list exists
        if (!force) {
          ctx.waitUntil(refreshPosts(kv, from).catch((err) => console.error('posts refresh failed:', err)));
          return json(await answer(value), 200, { 'Cache-Control': STALE_CACHE, 'X-Cache': 'STALE-REFRESH' });
        }
        stale = value;
      }
    } catch {
      // KV read failure: fall through to upstream
    }
  }

  try {
    const posts = await refreshPosts(kv, from, ctx);
    return json(await answer(posts), 200, { 'Cache-Control': PUBLIC_CACHE, 'X-Cache': force ? 'BYPASS' : 'MISS' });
  } catch (err) {
    console.error('posts upstream failed:', err);
    if (stale) {
      return json(await answer(stale), 200, { 'Cache-Control': STALE_CACHE, 'X-Cache': 'STALE', 'X-Upstream-Error': errorCode(err) });
    }
    // The client falls back to its "could not load posts" message
    return json({ error: 'upstream-unavailable' }, 502, { 'X-Cache': 'MISS' });
  }
}

// Only the fields the terminal shows, and only an image from xkcd's own image host,
// so the proxy never passes along whatever else the upstream returns
/** @param {any} raw */
function xkcdComic(raw) {
  const { num, title, alt, img } = raw ?? {};
  if (!Number.isInteger(num) || typeof title !== 'string' || typeof img !== 'string') return null;
  if (!img.startsWith('https://imgs.xkcd.com/')) return null;
  return { num, title, alt: typeof alt === 'string' ? alt : '', img };
}

// No num → latest comic; ?num=N → that comic. Comics never change, so cache them hard.
/** @param {Request} request */
export async function handleXkcd(request) {
  const num = new URL(request.url).searchParams.get('num');
  if (num !== null && !/^[1-9]\d{0,5}$/.test(num)) return json({ error: 'bad-num' }, 400);
  const upstream = num ? `https://xkcd.com/${num}/info.0.json` : 'https://xkcd.com/info.0.json';
  // the "latest" pointer changes a few times a week
  const maxAge = num ? 86400 : 3600;
  try {
    const comic = xkcdComic(await fetchUpstream(upstream, 'mubbie.dev terminal xkcd', maxAge));
    if (!comic) throw new UpstreamError('bad-shape');
    return json(comic, 200, { 'Cache-Control': `public, max-age=${maxAge}` });
  } catch (err) {
    console.error('xkcd upstream failed:', err);
    return json({ error: 'upstream-unavailable' }, 502);
  }
}
