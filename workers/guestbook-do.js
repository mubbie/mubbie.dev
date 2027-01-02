// ─── The guestbook's Durable Object: one instance holds every note (guestbook-store.js) ───
//
// The Worker reaches it with env.GUESTBOOK (wrangler.jsonc) and calls these methods over
// RPC. Each one only touches storage, so the instance runs them one at a time.

import { DurableObject } from 'cloudflare:workers';
import { GuestbookStore } from './guestbook-store.js';

export class Guestbook extends DurableObject {
  /** @param {DurableObjectState} ctx @param {Env} env */
  constructor(ctx, env) {
    super(ctx, env);
    this.store = new GuestbookStore(ctx.storage, env);
    // the notes kept in KV come over before the first request is answered
    ctx.blockConcurrencyWhile(() => this.store.moveFromKV());
  }

  /** @param {Visitors} visitors */
  check(visitors) { return this.store.check(visitors); }
  /** @param {Note} note @param {Pile} pile @param {Visitors} visitors */
  add(note, pile, visitors) { return this.store.add(note, pile, visitors); }
  /** @param {number} max */
  published(max) { return this.store.published(max); }
  /** @param {number} max */
  review(max) { return this.store.review(max); }
  /** @param {string} action @param {string} id */
  act(action, id) { return this.store.act(action, id); }
  alarm() { return this.store.prune(); }
}
