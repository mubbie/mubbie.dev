// ─── /api/slots: the days open to book on Cal.com, for the week on /connect ───
//
//   { slots: ["2027-01-09T00:00:00.000Z", ...] }   every open time, in order
//
// Cal.com's public API needs no key. Cloudflare's cache holds its answer for five minutes, and the
// last good one is kept in KV, so if Cal.com is down the week still shows for up to a day.

import { json } from './http.js';
import { fetchUpstream, UpstreamError } from './posts.js';

const SLOTS = 'https://api.cal.com/v2/slots?eventTypeSlug=30min&username=mubbie&timeZone=America/Los_Angeles';
const API_VERSION = '2024-09-04';
const DAYS_AHEAD = 60;
const MOST = 1000;
const CACHE_SECONDS = 300;
const KEY = 'slots-v1';
const KEEP_SECONDS = 24 * 60 * 60;
const SAVE_AGAIN_MS = 60 * 60 * 1000; // an unchanged answer is saved again only this often

// Seattle's date: past 16:00 there, it's already tomorrow in UTC, and tonight's times would be missed
const day = (/** @type {number} */ ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' });
const time = (/** @type {unknown} */ v) => (typeof v === 'string' && v.length < 40 && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

// Every open time, in order. A day in Seattle can be two days somewhere else, so the page picks the
// days, not this. null when Cal.com sends something else, so it never replaces a good answer
/** @param {any} body */
export function openSlots(body) {
  const days = body?.data;
  if (body?.status !== 'success' || !days || typeof days !== 'object' || Array.isArray(days)) return null;
  const open = new Set();
  for (const list of Object.values(days)) {
    if (!Array.isArray(list)) return null;
    const times = list.map((s) => time(s?.start)).filter(Boolean);
    if (list.length && !times.length) return null;
    times.forEach((t) => open.add(t));
  }
  return [...open].sort().slice(0, MOST);
}

/** @param {Env} env @param {Ctx} ctx */
export async function handleSlots(env, ctx) {
  const now = Date.now();
  const kv = env.POSTS_CACHE;
  const saved = /** @type {KVNamespaceGetWithMetadataResult<unknown, { savedAt: number }> | null | undefined} */ (await kv?.getWithMetadata(KEY, 'json').catch(() => null));
  try {
    const url = `${SLOTS}&start=${day(now)}&end=${day(now + DAYS_AHEAD * 86400000)}`;
    const slots = openSlots(await fetchUpstream(url, 'mubbie.dev booking week', CACHE_SECONDS, { 'cal-api-version': API_VERSION }));
    if (!slots) throw new UpstreamError('bad-shape');
    const same = JSON.stringify(saved?.value) === JSON.stringify(slots);
    if (kv && !(same && now - (saved?.metadata?.savedAt ?? 0) < SAVE_AGAIN_MS)) {
      ctx.waitUntil(kv.put(KEY, JSON.stringify(slots), { expirationTtl: KEEP_SECONDS, metadata: { savedAt: now } })
        .catch((err) => console.error('slots save failed:', err)));
    }
    return json({ slots }, 200, { 'Cache-Control': `public, max-age=${CACHE_SECONDS}` });
  } catch (err) {
    console.error('slots upstream failed:', err);
    if (Array.isArray(saved?.value)) return json({ slots: saved.value }, 200, { 'Cache-Control': 'no-cache', 'X-Cache': 'STALE' });
    return json({ error: 'upstream-unavailable' }, 502);
  }
}
