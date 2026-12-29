// What people leave with: one file, a folder, or words for their agent. And the way back in, since a file
// made here can be opened here again. me.md is Fable's format, described in the personal-site skill.
import { ROWS } from './answers.js';
import { icon, make, pageOf } from './build.js';
import { facesOf } from './styles.js';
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
  out.push('---', '', `# ${flat(a.full || a.name)}`, '', '<!--', 'Everything you told the maker at mubbie.dev, in your own words. Change anything in a text editor,', 'open it there again, or hand it to an AI agent to build from. It’s private, so keep it off your site.', '-->', '');
  for (const [label, id] of Object.entries(HEADS)) if (a[id]?.trim()) out.push(`${label}: ${flat(a[id])}`);
  const part = (title, body) => out.push('', `## ${title}`, '', ...body);
  for (const [id, title] of Object.entries(LISTS)) if (['hellos'].includes(id) && a[id]?.trim()) part(title, items(a[id]));
  for (const [id, title] of Object.entries(TEXTS)) if (a[id]?.trim()) part(title, [keep(a[id])]);
  for (const [id, title] of Object.entries(TABLES)) {
    const rows = (a[id] ?? []).filter((r) => Object.values(r).some(Boolean));
    if (!rows.length) continue;
    const [first, ...rest] = ROWS[id];
    part(title, rows.flatMap((r, i) => [`- ${flat(first === 'photo' ? photoAt[`${id}.${i}`] ?? 'a photo to attach' : r[first])}`, ...rest.flatMap((k) => {
      if (k === 'photo') return r.photo ? [`  - photo: ${photoAt[`${id}.${i}`] ?? 'to attach'}`] : [];
      if (!r[k]?.trim()) return [];
      return k === 'text' ? ['  - text:', ...r[k].trim().split('\n').map((l) => `    ${l}`)] : [`  - ${k}: ${flat(r[k])}`];
    })]));
  }
  if (a.photo) part('Photo', [`- ${photoAt.photo ?? 'to attach'}`, ...(a.alt ? [`  - shows: ${flat(a.alt)}`] : [])]);
  if (a.deck?.some((d) => d.answer?.trim())) part('One more', a.deck.filter((d) => d.answer?.trim()).map((d) => `- ${flat(d.label)}: ${flat(d.answer)}`));
  for (const [id, title] of Object.entries(LISTS)) if (id !== 'hellos' && a[id]?.trim()) part(title, items(a[id]));
  if (a.signature) part('Signature', [a.signature]);
  const words = Object.entries(a.words ?? {}).filter(([, v]) => v?.trim());
  if (words.length) part('Words on the page', words.map(([k, v]) => `- ${k}: ${flat(v)}`));
  return `${out.join('\n')}\n`;
}
const items = (text) => text.split('\n').map(flat).filter(Boolean).map((l) => `- ${l}`);

export function fromMe(text) {
  const a = {}, pick = {}, [, front = '', body = ''] = text.replace(/\r\n?/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [null, '', text];
  for (const line of front.split('\n')) { const [, k, v] = line.match(/^(\w+):\s*(.+)$/) ?? []; if (!k) continue; if (FRONT[k]) a[FRONT[k]] = v; else if (['template', 'palette', 'type', 'shape', 'space', 'paper', 'accent'].includes(k)) pick[k] = v; }
  const [top, ...parts] = body.replace(/^<!--[\s\S]*?-->$/gm, '').split(/^## /m);
  a.full = top.match(/^# (.+)$/m)?.[1]?.trim() ?? '';
  for (const [label, id] of Object.entries(HEADS)) a[id] = top.match(new RegExp(`^${label}: (.+)$`, 'm'))?.[1]?.trim() ?? '';
  a.name ||= a.full;
  if (a.full === a.name) a.full = '';
  const by = (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [v, k])), texts = by(TEXTS), lists = by(LISTS), tables = by(TABLES);
  for (const part of parts) {
    const at = part.indexOf('\n'), title = part.slice(0, at < 0 ? undefined : at).trim(), inside = at < 0 ? '' : part.slice(at + 1).trim();
    if (texts[title]) a[texts[title]] = free(inside);
    else if (lists[title]) a[lists[title]] = inside.split('\n').map((l) => l.replace(/^(- |> )/, '').trim()).filter(Boolean).join('\n');
    else if (title === 'Signature') a.signature = inside;
    else if (title === 'One more') a.deck = [...inside.matchAll(/^- ([^:\n]+): (.+)$/gm)].map(([, label, answer]) => ({ label, answer }));
    else if (title === 'Words on the page') a.words = Object.fromEntries([...inside.matchAll(/^- (\w+): (.+)$/gm)].map(([, k, v]) => [k, v]));
    else if (title === 'Photo') a.alt = inside.match(/^ {2}- shows: (.+)$/m)?.[1] ?? '';
    else if (tables[title]) {
      const id = tables[title], [first] = ROWS[id];
      a[id] = inside.split(/^(?=- )/m).filter(Boolean).map((chunk) => {
        const r = first === 'photo' ? {} : { [first]: chunk.match(/^- (.+)$/m)?.[1] ?? '' };
        for (const [, k, v] of chunk.matchAll(/^ {2}- (\w+): (.+)$/gm)) if (ROWS[id].includes(k) && k !== 'photo') r[k] = v;
        const long = chunk.match(/^ {2}- text:\n((?: {4}.*\n?|\n)+)/m);
        if (long) r.text = long[1].replace(/^ {4}/gm, '').trim();
        return r;
      });
    }
  }
  return { a, pick };
}

// ── The one file. It carries the answers that are on the page, and only those, so it can be opened here again ──
const pictures = (a) => [a.photo, ...['made', 'work', 'photos'].flatMap((k) => (a[k] ?? []).map((r) => r.photo))];
const shown = (a, asks) => Object.fromEntries(Object.entries(a).filter(([k, v]) => v && v.length !== 0 && (['name', 'full', 'days', 'own', 'city', 'zone', 'ask', 'links', 'alt', 'words', 'lang', 'updated'].includes(k) || asks.includes(k))));
export function oneFile(a, pick, { scripts, fonts }) {
  const made = make(a, pick, { fontAt: (f) => fonts[f] }), page = pageOf(made, { scripts });
  // Pictures are already in the page. The note only says which is which
  const note = JSON.stringify({ a: shown(a, made.template.asks), pick }, (k, v) => (k === 'photo' && typeof v === 'string' && v.startsWith('data:') ? `picture ${[...page.matchAll(/src="(data:image[^"]+)"/g)].findIndex(([, src]) => src === v)}` : v)).replaceAll('<', '\\u003c');
  return page.replace('</body>', () => `<!-- What you answered, so mubbie.dev/make can open this file again. You can delete it -->\n<script type="application/json" id="answers">${note}</script>\n</body>`);
}
export function fromPage(text) {
  const doc = new DOMParser().parseFromString(text, 'text/html'), note = doc.getElementById('answers');
  if (!note) return null;
  const all = [...text.matchAll(/src="(data:image[^"]+)"/g)].map(([, src]) => src);
  return JSON.parse(note.textContent, (k, v) => (k === 'photo' && /^picture -?\d+$/.test(v) ? all[v.slice(8)] ?? '' : v));
}

// ── The folder ──
const bytes = (uri) => Uint8Array.from(atob(uri.split(',')[1]), (c) => c.charCodeAt(0));
export function folder(a, pick, { scripts, fonts, skill = {} }) {
  const photoAt = {}, files = {}, byUri = new Map();
  const save = (key, uri, name) => { if (!uri) return; if (!byUri.has(uri)) { byUri.set(uri, `photos/${name}.jpg`); files[`site/photos/${name}.jpg`] = bytes(uri); } photoAt[key] = byUri.get(uri); };
  save('photo', a.photo, 'me');
  for (const k of ['made', 'work', 'photos']) (a[k] ?? []).forEach((r, i) => save(`${k}.${i}`, r.photo, `${k}-${i + 1}`));
  const made = make(a, pick, { fontAt: (f) => `fonts/${f}` });
  let page = pageOf(made, { css: 'style.css', js: 'script.js', iconHref: 'icon.svg' });
  for (const [uri, path] of byUri) page = page.replaceAll(uri, path);
  files['site/index.html'] = page;
  files['site/style.css'] = made.css;
  files['site/script.js'] = `${made.live.map((n) => scripts[n].replace('export function', 'function').trim()).join('\n\n')}\n\n${made.live.map((n) => `${n}(document);`).join('\n')}\n`;
  files['site/icon.svg'] = icon(made);
  const letters = facesOf(made.style).flatMap((f) => f.files.map(([file]) => file));
  for (const f of letters) files[`site/fonts/${f}`] = bytes(fonts[f]);
  if (letters.length) files['site/fonts/OFL.txt'] = fonts['OFL.txt'];
  files['me.md'] = toMe(a, pick, { photoAt: Object.fromEntries(Object.entries(photoAt).map(([k, v]) => [k, `site/${v}`])) });
  for (const [path, text] of Object.entries(skill)) { files[`.claude/skills/personal-site/${path}`] = text; files[`.agents/skills/personal-site/${path}`] = text; }
  files['READ ME FIRST.md'] = `# Your website

- **site** is your website. Open site/index.html to see it. The site folder is the only part that goes online.
- **me.md** is everything you answered. It’s private. Open it at https://mubbie.dev/make to carry on where you left off.
- The hidden folders hold a skill for AI agents. Open this folder in Claude Code, Codex or Cursor and say “Help me with my website”.

To put it online for free, drag the site folder onto https://app.netlify.com/drop. There’s more at https://mubbie.dev/steal.
`;
  return zip(files);
}

// Whatever they hand back: a page, a me.md with its photos beside it, or the whole folder
export async function openFiles(list) {
  const files = {};
  for (const f of list) Object.assign(files, /\.zip$/i.test(f.name) ? await unzip(f) : { [f.name]: new Uint8Array(await f.arrayBuffer()) });
  const text = (b) => new TextDecoder().decode(b), names = Object.keys(files), me = names.find((n) => /(^|\/)me\.md$/i.test(n)) ?? names.find((n) => /\.(md|txt)$/i.test(n) && !/READ ME/.test(n));
  if (!me) { const page = names.find((n) => /\.html?$/i.test(n)); return page ? fromPage(text(files[page])) : null; }
  const { a, pick } = fromMe(text(files[me]));
  // Photos kept their names, so each finds its way back to its place
  for (const n of names) {
    const [, kind, i] = n.match(/(?:^|\/)(me|made|work|photos)(?:-(\d+))?\.jpe?g$/i) ?? [];
    if (!kind) continue;
    const uri = `data:image/jpeg;base64,${btoa(Array.from(files[n], (b) => String.fromCharCode(b)).join(''))}`;
    if (kind === 'me') a.photo = uri; else if (a[kind]?.[i - 1]) a[kind][i - 1].photo = uri;
  }
  return a.name || a.days ? { a, pick } : null;
}

// ── Words for an agent that only takes text ──
export const forAgent = (a, pick, prompt) => `${prompt}\n\nI've already answered some questions and picked a look. My me.md is below. Start from it, don't ask again for what it answers well, and read https://mubbie.dev/steal.md if you can.\n\n${toMe(a, pick)}`;
