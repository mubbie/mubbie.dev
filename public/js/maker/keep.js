// What people have written, kept in this browser and nowhere else. The words go in localStorage. Photos are
// far bigger, and a dozen won't fit there, so they go in IndexedDB and the words point to them.
import { clean, cleanPick } from './answers.js';

export const KEY = 'mubbie-maker';
const SHELF = 'photos';
const ids = new Map(); // each photo already on the shelf, and its number there
let shelf = null;
let last = null, clears = 0; // what this tab wrote last, and how many times it's all been cleared

// Safari can lose hold of it while the page is in the background, so it's opened again when that happens
const opened = () => (shelf ??= new Promise((done, fail) => {
  const r = indexedDB.open(KEY, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(SHELF);
  r.onsuccess = () => { r.result.onclose = () => { shelf = null; }; done(r.result); };
  r.onerror = r.onblocked = () => fail(r.error ?? new Error('blocked'));
}));
async function on(mode, act, tries = 2) {
  try {
    const tx = (await opened()).transaction(SHELF, mode), asked = act(tx.objectStore(SHELF));
    return await new Promise((done, fail) => { tx.oncomplete = () => done(asked?.result); tx.onerror = tx.onabort = () => fail(tx.error); });
  } catch (e) { shelf = null; if (tries > 1) return on(mode, act, tries - 1); throw e; }
}

const mark = (id) => `on the shelf ${id}`;
const photosIn = (a) => [a.photo, ...Object.values(a).flatMap((v) => (Array.isArray(v) ? v.map((r) => r?.photo) : []))].filter(Boolean);
const write = (kept, odd = (v) => v) => { const words = JSON.stringify(kept, (k, v) => (k === 'photo' && v ? (ids.has(v) ? mark(ids.get(v)) : odd(v)) : v)); localStorage.setItem(KEY, words); last = words; };

// Right now, with whatever is on the shelf already. The page may be on its way out
export function saveNow(kept) {
  try { write(kept); return 'all'; } catch { /* a photo that isn't on the shelf yet, or storage is off */ }
  try { write(kept, () => undefined); return 'words'; } catch { return 'nothing'; }
}
// Puts new photos on the shelf first. Says how much of it is safe: all, words or nothing
export async function save(kept) {
  const how = saveNow(kept), now = photosIn(kept.a), then = clears;
  if (how === 'nothing') return how;
  try {
    for (const uri of new Set(now)) if (!ids.has(uri)) { const id = crypto.randomUUID(); await on('readwrite', (s) => s.put(uri, id)); if (then !== clears) return 'all'; ids.set(uri, id); }
  } catch { return how; }
  const after = saveNow(kept);
  // Photos nobody uses any more come off it
  if (after === 'all') {
    const used = new Set(now.map((v) => ids.get(v)));
    for (const [uri, id] of ids) if (!used.has(id)) { ids.delete(uri); on('readwrite', (s) => s.delete(id)).catch(() => { /* next time */ }); }
  }
  return after;
}

export async function read() {
  let got = null;
  const then = clears;
  try { got = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing, or not ours */ }
  if (!got?.a || !got.pick) return null;
  const rows = [got.a, ...Object.values(got.a).flatMap((v) => (Array.isArray(v) ? v : []))].filter((r) => typeof r?.photo === 'string' && r.photo.startsWith(mark('')));
  await Promise.all(rows.map(async (r) => {
    const id = r.photo.slice(mark('').length);
    try { r.photo = await on('readonly', (s) => s.get(id)); if (typeof r.photo === 'string') ids.set(r.photo, id); } catch { delete r.photo; }
  }));
  if (then !== clears) return null; // cleared while the photos were coming
  // Photos taken off in an earlier visit go too
  const used = new Set(ids.values());
  if (rows.length === used.size) on('readonly', (s) => s.getAllKeys()).then((all) => { const left = all.filter((id) => !used.has(id)); return left.length && on('readwrite', (s) => { for (const id of left) s.delete(id); }); }).catch(() => { /* next time */ });
  return { a: clean(got.a), pick: cleanPick(got.pick), looks: Object.fromEntries(Object.entries(got.looks ?? {}).slice(0, 40).map(([id, p]) => [id, cleanPick(p)])), ...(typeof got.most === 'string' && { most: got.most }), at: typeof got.at === 'string' ? got.at : '' };
}
// Another tab cleared it all. What this one wrote a moment before could land after that and bring it back,
// so that goes too. Anything newer is the other tab's
export function forgotten() {
  clears++; ids.clear();
  try { if (last && localStorage.getItem(KEY) === last) localStorage.removeItem(KEY); } catch { /* nothing kept */ }
}
export function forget() {
  clears++;
  try { localStorage.removeItem(KEY); } catch { /* nothing kept */ }
  ids.clear();
  on('readwrite', (s) => s.clear()).catch(() => { /* there was no shelf */ });
}
