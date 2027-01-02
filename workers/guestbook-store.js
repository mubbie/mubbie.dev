// ─── Guestbook storage: every note, block and hourly count, kept in one Durable Object ───
//
// A Durable Object runs one request at a time for its storage: while a method waits on a
// read or write, no other request starts. Every method here only reads and writes storage
// (no network), so each one runs whole before the next begins:
//   - two review actions on one note (a double click, two tabs) run one after the other,
//     so a note always ends up in exactly one pile
//   - the hourly limit and the queue cap are counted exactly, even for notes sent at once
//
// Keys (the same names the guestbook used in KV):
//   gb:p:<id>        pending note
//   gb:a:<id>        published note
//   gb:r:<id>        rejected note, with rejectedAt; gone after 30 days
//   gb:rate:<hash>   when this visitor's last notes came in (ms), within the hour
//   gb:block:<hash>  blocked visitor
//   gb:meta:moved    set once the notes kept in KV have been copied here
//
// Plain code with no Workers imports, so the tests run it with storage kept in memory.
// guestbook-do.js wraps it as the Durable Object.

export const RATE_LIMIT = 3; // notes per visitor in any hour
export const RATE_WINDOW_MS = 3600 * 1000;
export const MAX_PENDING = 200; // a full queue takes no more notes, so every waiting note is on the review page
export const REJECTED_KEEP_MS = 30 * 24 * 3600 * 1000;
export const MAX_REJECTED = 1000; // past this, the oldest rejected notes go early
const PRUNE_EVERY_MS = 3600 * 1000;
/** @type {Pile[]} */
const PILES = ['p', 'r', 'a']; // where a note is looked for, in this order
const MOVED = 'gb:meta:moved';

const noteKey = (/** @type {Pile} */ pile, /** @type {string} */ id) => `gb:${pile}:${id}`;

export class GuestbookStore {
  /** @param {DurableObjectStorage} storage @param {Pick<Env, 'POSTS_CACHE'>} env */
  constructor(storage, env = {}) {
    this.storage = storage;
    this.env = env;
  }

  // Copies the notes and blocks kept in KV before this, once. Run before any request (the
  // Durable Object wraps it in blockConcurrencyWhile). The KV copies stay where they are.
  async moveFromKV() {
    if (await this.storage.get(MOVED)) return;
    const kv = this.env.POSTS_CACHE;
    if (kv) {
      for (const pile of ['p', 'a', 'r', 'block']) {
        /** @type {string | null | undefined} */
        let cursor;
        do {
          /** @type {KVNamespaceListResult<unknown, string>} */
          const page = await kv.list({ prefix: `gb:${pile}:`, cursor });
          // a block's value is just "1"; notes are read 100 at a time (KV's most per read)
          for (let i = 0; i < page.keys.length; i += 100) {
            const keys = page.keys.slice(i, i + 100);
            const values = pile === 'block' ? null : /** @type {Map<string, Note | null>} */ (await kv.get(keys.map((k) => k.name), 'json'));
            /** @type {Record<string, Note | 1>} */
            const entries = {};
            for (const { name, expiration } of keys) {
              const value = values ? values.get(name) : 1;
              if (value == null) continue;
              // a rejected note in KV expired 30 days after it was rejected
              if (pile === 'r' && value !== 1) value.rejectedAt = expiration ? expiration * 1000 - REJECTED_KEEP_MS : Date.now();
              entries[name] = value;
            }
            // put() takes up to 128 entries at a time
            if (Object.keys(entries).length) await this.storage.put(entries);
          }
          cursor = page.list_complete ? null : page.cursor;
        } while (cursor);
      }
    }
    await this.storage.put(MOVED, Date.now());
    await this.wakeLater(Date.now());
  }

  // Whether a note from these visitor hashes would be taken right now. Read only: the
  // Worker asks before screening a note, so a blocked or rate-limited visitor costs no AI
  // call. add() checks again, since another note can land in between.
  /** @param {Visitors} visitors @param {number} now */
  async check(visitors, now = Date.now()) {
    const { blocked, recent, pending } = await this.state(visitors, now);
    return { blocked, limited: recent.length >= RATE_LIMIT, full: pending >= MAX_PENDING, pending };
  }

  // Stores a note in the pending ('p') or rejected ('r') pile, if the visitor isn't blocked
  // or over the limit and the queue has room. Answers { status, pending }, where pending is
  // the number waiting before this note.
  /** @param {Note} note @param {Pile} pile @param {Visitors} visitors @param {number} now */
  async add(note, pile, visitors, now = Date.now()) {
    const { blocked, recent, pending } = await this.state(visitors, now);
    if (blocked) return { status: 'blocked', pending };
    if (recent.length >= RATE_LIMIT) return { status: 'rate-limited', pending };
    if (pending >= MAX_PENDING) return { status: 'queue-full', pending };
    const stored = pile === 'r' ? { ...note, rejectedAt: now } : note;
    await this.storage.put({ [noteKey(pile, note.id)]: stored, [`gb:rate:${visitors[0]}`]: [...recent, now] });
    await this.wakeLater(now);
    return { status: 'ok', pending };
  }

  // Published notes, newest first
  /** @param {number} max */
  async published(max) {
    return this.pile('a', max);
  }

  // Every pile for the review page, newest first. Rejected notes past 30 days are left out
  // even before the cleanup gets to them.
  /** @param {number} max @param {number} now */
  async review(max, now = Date.now()) {
    const [pending, approved, rejected] = await Promise.all([this.pile('p', max), this.pile('a', max), this.pile('r', max)]);
    return { pending, approved, rejected: rejected.filter((n) => !expired(n, now)) };
  }

  // A review action. The note is read and moved in one go, so it ends up in exactly one
  // pile (or none, for delete). Answers { status: 'ok' | 'not-found' }.
  /** @param {string} action @param {string} id @param {number} now */
  async act(action, id, now = Date.now()) {
    const keys = PILES.map((pile) => noteKey(pile, id));
    /** @type {Map<string, Note>} */
    const found = await this.storage.get(keys);
    const note = keys.map((k) => found.get(k)).find(Boolean);
    const others = (/** @type {string} */ keep) => keys.filter((k) => k !== keep);
    // the writes and deletes are sent together, so storage applies them as one
    /** @param {string} key @param {Note} value @param {Record<string, 1>} extra */
    const move = (key, value, extra = {}) => Promise.all([this.storage.put({ [key]: value, ...extra }), this.storage.delete(others(key))]);

    if (action === 'delete') {
      await this.storage.delete(keys);
      return { status: 'ok' };
    }
    if (!note) return { status: 'not-found' };
    const { rejectedFor, rejectedAt, ...clean } = note;
    if (action === 'approve') {
      await move(noteKey('a', id), clean);
    } else if (action === 'reject') {
      await move(noteKey('r', id), { ...clean, rejectedFor: 'you', rejectedAt: now });
    } else if (action === 'block') {
      if (!note.visitor) return { status: 'not-found' };
      await move(noteKey('r', id), { ...clean, rejectedFor: 'blocked', rejectedAt: now }, { [`gb:block:${note.visitor}`]: 1 });
    } else {
      return { status: 'not-found' };
    }
    await this.wakeLater(now);
    return { status: 'ok' };
  }

  // The cleanup (the Durable Object's alarm): rejected notes past 30 days, or past the
  // newest MAX_REJECTED, and hourly counts with nothing left in the hour. Comes back in an
  // hour while there's anything left to expire.
  /** @param {number} now */
  async prune(now = Date.now()) {
    /** @type {Map<string, Note>} */
    const rejected = await this.storage.list({ prefix: 'gb:r:' });
    /** @type {string[]} */
    const gone = [];
    /** @type {[string, Note][]} */
    const live = [];
    for (const [key, note] of rejected) {
      if (expired(note, now)) gone.push(key);
      else live.push([key, note]);
    }
    // past the cap, the ones rejected longest ago go first (not the oldest notes: a note
    // published long ago and rejected today is the newest here)
    live.sort(([, a], [, b]) => (b.rejectedAt ?? 0) - (a.rejectedAt ?? 0));
    gone.push(...live.slice(MAX_REJECTED).map(([key]) => key));
    /** @type {Map<string, number[]>} */
    const counts = await this.storage.list({ prefix: 'gb:rate:' });
    /** @type {Record<string, number[]>} */
    const writes = {};
    for (const [key, times] of counts) {
      const recent = times.filter((t) => now - t < RATE_WINDOW_MS);
      if (!recent.length) gone.push(key);
      else if (recent.length < times.length) writes[key] = recent;
    }
    // delete() and put() take up to 128 keys at a time
    for (let i = 0; i < gone.length; i += 128) await this.storage.delete(gone.slice(i, i + 128));
    const entries = Object.entries(writes);
    for (let i = 0; i < entries.length; i += 128) await this.storage.put(Object.fromEntries(entries.slice(i, i + 128)));
    await this.wakeLater(now, true);
  }

  // ─── helpers ───

  // Whether any of the visitor's hashes is blocked, when their notes came in this hour (by
  // the first hash), and how many notes are waiting
  /** @param {Visitors} visitors @param {number} now */
  async state(visitors, now) {
    const [who] = visitors;
    const keys = [...new Set(visitors)].map((v) => `gb:block:${v}`);
    const [found, waiting] = await Promise.all([
      this.storage.get([...keys, `gb:rate:${who}`]),
      this.storage.list({ prefix: 'gb:p:', limit: MAX_PENDING }),
    ]);
    const times = /** @type {number[]} */ (found.get(`gb:rate:${who}`) ?? []);
    return {
      blocked: keys.some((k) => found.has(k)),
      recent: times.filter((t) => now - t < RATE_WINDOW_MS),
      pending: waiting.size,
    };
  }

  // Ids sort newest first
  /** @param {Pile} pile @param {number} max @returns {Promise<Note[]>} */
  async pile(pile, max) {
    /** @type {Map<string, Note>} */
    const notes = await this.storage.list({ prefix: `gb:${pile}:`, limit: max });
    return [...notes.values()];
  }

  // Sets the cleanup alarm if something may need expiring and none is set. After a cleanup
  // (afterPrune) the alarm that just ran is gone, so it's set again only if there's more to do.
  /** @param {number} now @param {boolean} afterPrune */
  async wakeLater(now, afterPrune = false) {
    if (!this.storage.setAlarm) return;
    if (!afterPrune && (await this.storage.getAlarm()) != null) return;
    const [rejected, counts] = await Promise.all([
      this.storage.list({ prefix: 'gb:r:', limit: 1 }),
      this.storage.list({ prefix: 'gb:rate:', limit: 1 }),
    ]);
    if (rejected.size || counts.size) await this.storage.setAlarm(now + PRUNE_EVERY_MS);
  }
}

// A note rejected before rejectedAt was kept counts from when it was written
const expired = (/** @type {Note} */ note, /** @type {number} */ now) => now - (note.rejectedAt ?? (Date.parse(note.createdAt) || now)) >= REJECTED_KEEP_MS;
