// What people leave with: one file, a folder, or words for their agent. And the way back in, since a file
// made here can be opened here again. me.md is Fable's format, described in the personal-site skill.
import { ROWS, clean, cleanPick, lines } from './answers.js';
import { icon, make, pageOf } from './build.js';
import { facesOf } from './styles.js';
import { strip } from './strip.js';
import { unzip, zip } from './zip.js';

// ── me.md ──
const TEXTS = { days: 'My days', own: 'When the day is mine', line: 'In six words', ask: 'The ask', to: 'Letter to', letter: 'Letter', bye: 'Sign off', ps: 'P.S.', secret: 'Secret word', says: 'What it says' };
const LISTS = { hellos: 'Hello', lately: 'Lately', no: 'Saying no to', school: 'School', links: 'Find me', voice: 'How I write', off: 'Keep off the site' };
const TABLES = { made: 'Made', work: 'Work', writing: 'Writing', loves: 'Loves', stops: 'Where I’ve lived', jobs: 'Jobs', photos: 'Photos' };
const HEADS = { Called: 'name', City: 'city' }, FRONT = { zone: 'zone', window: 'view', emblem: 'emblem', language: 'lang', updated_on_page: 'updated' };
const flat = (t) => String(t ?? '').replace(/\s*\n\s*/g, ' ').trim();
// A line that starts like a heading, a list or a comment stays part of what they said
const keep = (t) => String(t ?? '').replace(/\r\n?/g, '\n').trim().replace(/^(#|- |<!--)/gm, '\\$1');
const free = (t) => t.replace(/^\\(#|- |<!--)/gm, '$1').trim();

export function toMe(a, pick, { today = new Date(), photoAt = {} } = {}) {
  const out = ['---', 'me: 1', `updated: ${today.toISOString().slice(0, 10)}`];
  for (const [k, v] of Object.entries(pick)) if (v) out.push(`${k}: ${flat(v)}`);
  for (const [k, id] of Object.entries(FRONT)) if (a[id]) out.push(`${k}: ${flat(a[id])}`);
  out.push('---', '', `# ${flat(a.full || a.name)}`, '', '<!--', 'Everything you told the maker at mubbie.dev, in your own words. Change anything in a text editor,', 'open the whole folder there again, or hand it to an AI agent to build from. It’s private, so keep it off your site.', '-->', '');
  for (const [label, id] of Object.entries(HEADS)) if (a[id]?.trim()) out.push(`${label}: ${flat(a[id])}`);
  const part = (title, body) => out.push('', `## ${title}`, '', ...body);
  for (const [id, title] of Object.entries(LISTS)) if (['hellos'].includes(id) && a[id]?.trim()) part(title, items(a[id]));
  for (const [id, title] of Object.entries(TEXTS)) if (a[id]?.trim()) part(title, [keep(a[id])]);
  for (const [id, title] of Object.entries(TABLES)) {
    // Each keeps the number its photo was saved with
    const rows = (a[id] ?? []).map((r, i) => [r, i]).filter(([r]) => Object.values(r).some(Boolean));
    if (!rows.length) continue;
    const [first, ...rest] = ROWS[id];
    part(title, rows.flatMap(([r, i]) => [`- ${flat(first === 'photo' ? photoAt[`${id}.${i}`] ?? 'a photo to attach' : r[first])}`, ...rest.flatMap((k) => {
      if (k === 'photo') return r.photo ? [`  - photo: ${photoAt[`${id}.${i}`] ?? 'to attach'}`] : [];
      if (!r[k]?.trim()) return [];
      return k === 'text' ? ['  - text:', ...r[k].trim().split('\n').map((l) => `    ${l}`)] : [`  - ${k}: ${flat(r[k])}`];
    })]));
  }
  if (a.photo) part('Photo', [`- ${photoAt.photo ?? 'to attach'}`, ...(a.alt ? [`  - alt: ${flat(a.alt)}`] : [])]);
  if (a.deck?.some((d) => d.answer?.trim())) part('One more', a.deck.filter((d) => d.answer?.trim()).map((d) => `- ${flat(d.label)}: ${flat(d.answer)}`));
  for (const [id, title] of Object.entries(LISTS)) if (id !== 'hellos' && a[id]?.trim()) part(title, items(a[id]));
  if (a.signature) part('Signature', [a.signature]);
  const words = Object.entries(a.words ?? {}).filter(([, v]) => v?.trim());
  if (words.length) part('Words on the page', words.map(([k, v]) => `- ${k}: ${flat(v)}`));
  // What an agent added is theirs to keep
  if (a.rest?.trim()) out.push('', a.rest.trim());
  return `${out.join('\n')}\n`;
}
const items = (text) => text.split('\n').map(flat).filter(Boolean).map((l) => `- ${l}`);

// People and agents edit this by hand, so it forgives another apostrophe, a * for a bullet and a stray space.
// `at` says which file each photo is in
const plain = (t) => t.trim().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').toLowerCase();
const by = (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [plain(v), k]));
const BLOCKS = { ...by(TEXTS), ...by(LISTS), ...by(TABLES), signature: 'signature', 'one more': 'deck', 'words on the page': 'words', photo: 'photo' };
export function fromMe(text) {
  const a = {}, pick = {}, at = {}, [, front = '', body = ''] = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/) ?? [null, '', text];
  for (const line of front.split('\n')) { const [, k, v] = line.match(/^\s*(\w+):\s*(.+?)\s*$/) ?? []; if (!k) continue; const val = v.replace(/^(["'])(.*)\1$/, '$2'); if (FRONT[k]) a[FRONT[k]] = val; else pick[k] = val; }
  const [top, ...parts] = body.replace(/^<!--[\s\S]*?-->$/gm, '').split(/^## /m), rest = [];
  a.full = top.match(/^# (.+)$/m)?.[1]?.trim() ?? '';
  for (const [label, id] of Object.entries(HEADS)) a[id] = top.match(new RegExp(`^${label}:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? '';
  let known = 'me' in pick || !!a.name;
  a.name ||= a.full;
  if (a.full === a.name) a.full = '';
  for (const part of parts) {
    const cut = part.indexOf('\n'), title = part.slice(0, cut < 0 ? undefined : cut), inside = cut < 0 ? '' : part.slice(cut + 1).replace(/\s+$/, '').replace(/^\n+/, '');
    const id = BLOCKS[plain(title)], list = inside.replace(/^(\s*)[*•+] /gm, '$1- ');
    if (!id) { rest.push(`## ${part.trim()}`); continue; }
    known = true;
    if (id in TEXTS) a[id] = free(inside);
    else if (id in LISTS) a[id] = list.split('\n').map((l) => l.replace(/^\s*(- |> )/, '').trim()).filter(Boolean).join('\n');
    else if (id === 'signature') a.signature = inside.trim();
    else if (id === 'deck') a.deck = [...list.matchAll(/^- ([^:\n]+):\s*(.+)$/gm)].map(([, label, answer]) => ({ label, answer: answer.trim() }));
    else if (id === 'words') a.words = Object.fromEntries([...list.matchAll(/^- (\w+):\s*(.+)$/gm)].map(([, k, v]) => [k, v.trim()]));
    else if (id === 'photo') { a.alt = list.match(/^\s+- (?:alt|shows):\s*(.+)$/m)?.[1]?.trim() ?? ''; at.photo = list.match(/^- (.+)$/m)?.[1]?.trim(); }
    else {
      const [first] = ROWS[id];
      a[id] = list.split(/^(?=- )/m).filter((c) => /^- /.test(c)).map((chunk, i) => {
        const lead = chunk.match(/^- (.+)$/m)?.[1]?.trim() ?? '', r = first === 'photo' ? {} : { [first]: lead };
        if (first === 'photo') at[`${id}.${i}`] = lead;
        const long = chunk.match(/^\s+- text:[ \t]*\n((?:(?: {4}| {2,3}(?! *- \w+:)).*\n?|[ \t]*\n)+)/m);
        for (const [, k, v] of (long ? chunk.replace(long[0], '') : chunk).matchAll(/^\s+- (\w+):[ \t]*(\S.*)$/gm)) {
          if (k === 'photo') at[`${id}.${i}`] = v.trim(); else if (k === 'shows') r.alt = v.trim(); else if (ROWS[id].includes(k)) r[k] = v.trim();
        }
        if (long) r.text = long[1].replace(/^ {2,4}/gm, '').trim();
        return r;
      });
    }
  }
  if (rest.length) a.rest = rest.join('\n\n');
  // A list only goes so far, and a photo past the end of it has nowhere to go
  const kept = clean(a);
  for (const key of Object.keys(at)) { const [id, i] = key.split('.'); if (i !== undefined && !kept[id]?.[i]) delete at[key]; }
  return { a: kept, pick: cleanPick(pick), at, known };
}

// ── The one file. It carries the answers that are on the page, and only those, so it can be opened here again ──
// Each answer comes out in turn, down to a single line or box. If the page is the same without it, it stays out
const LINED = ['links', 'hellos', 'lately', 'no', 'school'];
export function onPage(a, pick) {
  // Photos are long, and only which one it is matters here
  const photos = [], small = JSON.parse(JSON.stringify(a, (k, v) => { if (k !== 'photo' || !v) return v; if (!photos.includes(v)) photos.push(v); return `data:image/png;base64,${photos.indexOf(v)}`; }));
  const draw = (x) => pageOf(make(x, pick), { bare: true }), page = draw(small);
  let kept = small;
  const without = (next) => { const same = draw(next) === page; if (same) kept = next; return same; };
  const drop = (o, k) => { const { [k]: gone, ...rest } = o; return rest; };
  for (const k of Object.keys(small)) {
    if (k === 'name' || without(drop(kept, k))) continue;
    if (LINED.includes(k)) {
      const all = () => kept[k].split('\n');
      for (let i = all().length - 1; i >= 0; i--) without({ ...kept, [k]: all().filter((_, n) => n !== i).join('\n') });
    } else if (k === 'words') {
      for (const w of Object.keys(kept.words)) without({ ...kept, words: drop(kept.words, w) });
    } else if (Array.isArray(small[k])) {
      for (let i = kept[k].length - 1; i >= 0; i--) {
        if (without({ ...kept, [k]: kept[k].filter((_, n) => n !== i) })) continue;
        for (const f of Object.keys(kept[k][i])) if (f !== 'of') without({ ...kept, [k]: kept[k].map((r, n) => (n === i ? drop(r, f) : r)) });
      }
    }
  }
  return JSON.parse(JSON.stringify(kept), (k, v) => (k === 'photo' ? photos[v.split(',')[1]] : v));
}
const inPage = (page) => [...page.matchAll(/src="(data:image[^"]+)"/g)].map(([, src]) => src);
export function oneFile(a, pick, { scripts, fonts }) {
  const made = make(a, pick, { fontAt: (f) => fonts[f] }), page = pageOf(made, { scripts }), all = inPage(page);
  // Pictures are already in the page. The note only says which is which
  const note = JSON.stringify({ a: onPage(a, pick), pick }, (k, v) => (k === 'photo' && typeof v === 'string' && v.startsWith('data:') ? (all.includes(v) ? `picture ${all.indexOf(v)}` : undefined) : v)).replaceAll('<', '\\u003c');
  return page.replace('</body>', () => `<!-- What you answered, so mubbie.dev/make can open this file again. You can delete it -->\n<script type="application/json" id="answers">${note}</script>\n</body>`);
}
// Is there anything they gave that this design has no place for?
export function leftOut(a, pick) {
  const on = onPage(a, pick), much = (v) => (Array.isArray(v) ? v.flatMap((r) => Object.entries(r).filter(([k, x]) => !['label', 'of'].includes(k) && x)).length : lines(v).length);
  return Object.keys(a).some((k) => !['voice', 'off', 'rest', 'view', 'emblem', 'signature', 'words', 'zone', 'lang', 'updated'].includes(k) && much(a[k]) > much(on[k]));
}
export function fromPage(text) {
  const doc = new DOMParser().parseFromString(text, 'text/html'), note = doc.getElementById('answers');
  if (!note) return null;
  const all = inPage(text), got = JSON.parse(note.textContent, (k, v) => (k === 'photo' && /^picture \d+$/.test(v) ? all[v.slice(8)] ?? '' : v));
  const a = clean(got?.a);
  return a.name || a.days ? { a, pick: cleanPick(got.pick) } : null;
}

// ── The folder ──
const bytes = (uri) => Uint8Array.from(atob(uri.split(',')[1]), (c) => c.charCodeAt(0));
const typeOf = (uri) => uri.match(/^data:image\/(png|webp)/)?.[1] ?? 'jpg';
export const folder = (a, pick, all) => zip(filesOf(a, pick, all));
export function filesOf(a, pick, { scripts, fonts, skill = {} }) {
  const photoAt = {}, files = {}, byUri = new Map(), made = make(a, pick, { fontAt: (f) => `fonts/${f}` });
  let page = pageOf(made, { css: 'style.css', js: 'script.js', iconHref: 'icon.svg' });
  // Only the photos on the page go in the folder that goes online. The rest wait beside it
  const save = (key, uri, name) => {
    if (!uri) return;
    if (!byUri.has(uri)) { const path = `${page.includes(uri) ? 'site/' : ''}photos/${name}.${typeOf(uri)}`; byUri.set(uri, path); files[path] = bytes(uri); }
    photoAt[key] = byUri.get(uri);
  };
  save('photo', a.photo, 'me');
  for (const k of ['made', 'work', 'photos']) (a[k] ?? []).forEach((r, i) => save(`${k}.${i}`, r.photo, `${k}-${i + 1}`));
  for (const [uri, path] of byUri) page = page.replaceAll(uri, path.replace('site/', ''));
  files['site/index.html'] = page;
  files['site/style.css'] = made.css;
  files['site/script.js'] = `${made.live.map((n) => scripts[n].replace('export function', 'function').trim()).join('\n\n')}\n\n${made.live.map((n) => `${n}(document);`).join('\n')}\n`;
  files['site/icon.svg'] = icon(made);
  const letters = facesOf(made.style).flatMap((f) => f.files.map(([file]) => file));
  for (const f of letters) files[`site/fonts/${f}`] = bytes(fonts[f]);
  if (letters.length) files['site/fonts/OFL.txt'] = fonts['OFL.txt'];
  files['me.md'] = toMe(a, pick, { photoAt });
  for (const [path, what] of Object.entries(skill)) { const text = typeof what === 'string' && what.startsWith('data:') ? bytes(what) : what; files[`.claude/skills/personal-site/${path}`] = text; files[`.agents/skills/personal-site/${path}`] = text; }
  files['READ ME FIRST.md'] = `# Your website

- **site** is your website. Open site/index.html to see it. The site folder is the only part that goes online.
- **me.md** is everything you answered. It’s private, so keep it off your site.
- **my-website.zip**, the file this came in, opens at https://mubbie.dev/make and brings everything back, photos too.
- The hidden folders hold a skill for AI agents, with every design in it. Open this folder in Claude Code, Codex, Copilot or Grok Build and say “Help me with my website”.

To put it online for free, drag the site folder onto https://cloudflare.com/drop. It’s live right away, and a free account within the hour keeps it there. https://vercel.com/drop and https://app.netlify.com/drop take the same folder. There’s more at https://mubbie.dev/steal.

The site is yours. It needs no credit and no notice.
`;
  return files;
}

// Whatever they hand back: a page, a me.md with its photos beside it, or the whole folder
export async function openFiles(list) {
  const files = {};
  for (const f of list) Object.assign(files, /\.zip$/i.test(f.name) ? await unzip(f) : { [f.name]: new Uint8Array(await f.arrayBuffer()) });
  const text = (b) => new TextDecoder().decode(b), names = Object.keys(files), me = names.find((n) => /(^|\/)me\.md$/i.test(n)) ?? names.find((n) => /\.(md|txt)$/i.test(n) && !/READ ME/.test(n));
  if (!me) { const page = names.find((n) => /\.html?$/i.test(n)); return page ? fromPage(text(files[page])) : null; }
  const got = fromMe(text(files[me]));
  if (!got.known) return null;
  // Each photo is named in me.md, and found by its path or, if someone moved it, by its name
  const { a, pick } = withPhotos(got, (path) => files[names.find((x) => x === path || x.endsWith(`/${path}`)) ?? names.find((x) => x.split('/').pop() === path.split('/').pop())]);
  // A me.md on its own names photos that didn't come with it
  const missing = Object.entries(got.at).filter(([key, path]) => { const [id, i] = key.split('.'); return /\.(jpe?g|png|webp)$/i.test(path ?? '') && !(i === undefined ? a : a[id]?.[i])?.photo; }).length;
  return a.name || a.days ? { a, pick, missing } : null;
}
// An agent may have put the original beside me.md, so where it was taken comes out here
export function withPhotos({ a, pick, at }, read) {
  for (const [key, path] of Object.entries(at)) {
    const [, kind] = path?.match(/\.(jpe?g|png|webp)$/i) ?? [], b = kind && read(path), plain = b && strip(b), [id, i] = key.split('.');
    if (plain) (i === undefined ? a : a[id][i]).photo = `data:image/${{ png: 'png', webp: 'webp' }[kind.toLowerCase()] ?? 'jpeg'};base64,${btoa(Array.from(plain, (c) => String.fromCharCode(c)).join(''))}`;
  }
  return { a, pick };
}

// ── Words for an agent that only takes text ──
export const forAgent = (a, pick, prompt) => `${prompt}\n\nI've already answered some questions and picked a look. My me.md is below. Start from it, don't ask again for what it answers well, and read https://mubbie.dev/steal.md if you can.\n\n${toMe(a, pick)}`;
