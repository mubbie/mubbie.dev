// ─── What Cloudflare runs (wrangler.jsonc "main"): the Worker, and the guestbook's Durable Object ───
//
// The Worker itself is index.js. The Durable Object class imports cloudflare:workers, which
// only exists on Workers, so it's exported here and the tests import index.js alone.

export { default } from './index.js';
export { Guestbook } from './guestbook-do.js';
