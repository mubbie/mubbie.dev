// Sets up a personal site from a me.md, in any of the maker's designs. It reads the files you name, writes to the
// folder you name, and uses no network. npm run skill bundles it into skills/personal-site/scripts/draft.mjs.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { person } from '../../public/js/maker/answers.js';
import { esc } from '../../public/js/maker/html.js';
import { PALETTES, PAPERS, SHAPES, SPACES, TYPES, styleOf } from '../../public/js/maker/styles.js';
import { filesOf, fromMe, oneFile, withPhotos } from '../../public/js/maker/take.js';
import { TEMPLATES, templateOf } from '../../public/js/maker/templates/index.js';
import scripts from 'live:scripts';

const HELP = `Set up a personal site from a me.md, in any of twenty designs.

  node draft.mjs --list                       the designs, what each one shows, and the looks
  node draft.mjs me.md                        a draft in every design, with drafts/all.html to see them together
  node draft.mjs me.md --design letter        the site itself, in site/
  node draft.mjs me.md --design letter --looks    that design in every palette and every set of letters

  --out FOLDER      where to write (drafts, or site with --design)
  --again           write over a site that's already there
  --palette, --type, --paper, --shape, --space    a look by name, from --list
  --accent '#137a38'    a color of their own

What me.md holds is described in references/me-md.md.`;

const LOOKS = { palette: PALETTES, type: TYPES, paper: PAPERS, shape: SHAPES, space: SPACES };
const n = (v) => v?.length ?? 0;
// What a design needs before it's worth showing someone. The rest work with a name and a sentence
const NEEDS = {
  gazette: ['what they do all day', (m) => m.days],
  letter: ['a few words to one reader', (m) => n(m.letter)],
  scrapbook: ['three photos', (m) => n(m.photos) >= 3],
  shelf: ['three things they love', (m) => n(m.loves) >= 3],
  resume: ['a job', (m) => n(m.jobs)],
  trail: ['three places they’ve lived', (m) => n(m.stops) >= 3],
  wall: ['five photos', (m) => n(m.photos) >= 5],
  sleeve: ['four things they’ve made or love', (m) => n(m.made) + n(m.loves) >= 4],
  now: ['two things they’re into this month', (m) => n(m.lately) >= 2],
  work: ['two pieces of work, with what changed after', (m) => n(m.work) >= 2],
  field: ['three things they’ve made', (m) => n(m.made) >= 3],
  interview: ['two answers from the deck', (m) => n(m.deck) >= 2],
  departures: ['four things they’re doing or have made', (m) => n(m.lately) + n(m.made) >= 4],
  notebook: ['a piece of writing', (m) => n(m.writing)],
  index: ['five things made, written or worked on, with years', (m) => n(m.made) + n(m.work) + n(m.writing) + n(m.jobs) >= 5],
};

const stop = (text) => { console.error(text); process.exit(1); };
const { values: is, positionals: [mePath] } = (() => {
  try { return parseArgs({ allowPositionals: true, options: { help: { type: 'boolean' }, list: { type: 'boolean' }, looks: { type: 'boolean' }, again: { type: 'boolean' }, ...Object.fromEntries(['design', 'out', 'accent', ...Object.keys(LOOKS)].map((k) => [k, { type: 'string' }])) } }); } catch (e) { return stop(`${e.message}\n\n${HELP}`); }
})();

if (is.list) {
  const wide = (s, w) => s.padEnd(w);
  console.log(`Designs\n${TEMPLATES.map((t) => `  ${wide(t.id, 12)}${t.says}${NEEDS[t.id] ? ` Needs ${NEEDS[t.id][0]}.` : ''}`).join('\n')}\n`);
  console.log(Object.entries(LOOKS).map(([k, all]) => `${wide(k, 9)}${Object.keys(all).join(', ')}`).join('\n'));
  process.exit();
}
if (is.help || !mePath) { console.log(HELP); process.exit(is.help ? 0 : 1); }
if (!existsSync(mePath)) stop(`There’s no file at ${mePath}.`);
if (is.design && !TEMPLATES.some((t) => t.id === is.design)) stop(`There’s no design called ${is.design}. They are ${TEMPLATES.map((t) => t.id).join(', ')}.`);
for (const [k, all] of Object.entries(LOOKS)) if (is[k] && !Object.hasOwn(all, is[k])) stop(`There’s no ${k} called ${is[k]}. They are ${Object.keys(all).join(', ')}.`);
if (is.accent && !/^#[\da-f]{6}$/i.test(is.accent)) stop('--accent takes a color like #137a38.');

// ── Their answers, and their photos with the hidden notes taken out ──
const home = dirname(resolve(mePath)), got = fromMe(readFileSync(mePath, 'utf8')), notes = [];
if (!got.a.name) stop(`${mePath} has no name in it yet. It starts with a line like “# Rosa Delgado”.`);
const { a, pick } = withPhotos(got, (path) => {
  const at = resolve(home, path);
  if (!existsSync(at)) return void notes.push(`${path} isn’t there, so it was left out.`);
  const b = readFileSync(at);
  if (b.length > 600_000) notes.push(`${path} is ${(b.length / 1e6).toFixed(1)} MB. Make it smaller before it goes online. references/photos.md says how.`);
  return b;
});
for (const path of Object.values(got.at)) if (path && !/\.(jpe?g|png|webp)$/i.test(path) && /\.\w{3,4}$/.test(path)) notes.push(`${path} was left out. Turn it into a JPG first.`);
const look = Object.fromEntries([...Object.keys(LOOKS), 'accent'].filter((k) => is[k]).map((k) => [k, is[k]]));

const letters = join(dirname(fileURLToPath(import.meta.url)), '../assets/fonts');
const load = (path) => { const f = readFileSync(join(letters, path)); return path.endsWith('.txt') ? String(f) : `data:font/woff2;base64,${f.toString('base64')}`; };
const fonts = new Proxy({}, { get: (_, name) => load(name) });
const write = (path, what) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, what); };

if (is.design && !is.looks) {
  // ── The site ──
  const out = resolve(is.out ?? join(home, 'site'));
  if (existsSync(join(out, 'index.html')) && !is.again) stop(`There’s already a site in ${out}. Add --again to write over it, or --out to put this one somewhere else.`);
  const files = filesOf(a, { ...(pick.template === is.design ? pick : {}), ...look, template: is.design }, { scripts, fonts });
  for (const [path, what] of Object.entries(files)) if (path.startsWith('site/')) write(join(out, path.slice(5)), what);
  // Another design may show fewer photos. The ones an earlier run put here would still go online, so they step outside
  const ours = /^(me|(made|work|photos)-\d+)\.(jpg|png|webp)$/, aside = join(dirname(out), `${basename(out)}-unused`, 'photos');
  const extra = existsSync(join(out, 'photos')) ? readdirSync(join(out, 'photos')).filter((f) => ours.test(f) && !files[`site/photos/${f}`]) : [];
  for (const f of extra) { mkdirSync(aside, { recursive: true }); renameSync(join(out, 'photos', f), join(aside, f)); }
  if (extra.length) notes.push(`${templateOf(is.design).name} doesn’t show ${extra.join(', ')}, so ${extra.length === 1 ? 'it' : 'they'} moved to ${aside} and won’t go online.`);
  console.log(`${templateOf(is.design).name} is in ${out}. Open index.html to see it.`);
} else {
  // ── Drafts, side by side ──
  const out = resolve(is.out ?? join(home, 'drafts')), me = person(a), all = [];
  const add = (file, title, about, choice, group) => { write(join(out, `${file}.html`), oneFile(a, choice, { scripts, fonts })); all.push({ file, title, about, group }); };
  if (is.looks) {
    const t = templateOf(is.design), style = { ...styleOf({ ...(pick.template === t.id ? pick : {}), ...look }, t.style), template: t.id };
    for (const [id, p] of Object.entries(PALETTES)) add(`${t.id}-${id}`, p.name, `--palette ${id}`, { ...style, accent: '', palette: id }, 'Colors');
    for (const [id, l] of Object.entries(TYPES)) add(`${t.id}-${id}`, l.name, `--type ${id}`, { ...style, type: id }, 'Letters');
  } else {
    const fits = (t) => !NEEDS[t.id] || NEEDS[t.id][1](me);
    for (const t of [...TEMPLATES].sort((x, y) => !!fits(y) - !!fits(x))) add(t.id, t.name, fits(t) ? t.says : `Better with ${NEEDS[t.id][0]}.`, { ...(pick.template === t.id ? pick : {}), ...look, template: t.id }, fits(t) ? 'Ready now' : 'With a little more from you');
  }
  write(join(out, 'all.html'), sheet(me.name, all));
  console.log(`${all.length} drafts are in ${out}. Open all.html to see them together.`);
  for (const g of new Set(all.map((x) => x.group))) console.log(`${g}: ${all.filter((x) => x.group === g).map((x) => (is.looks ? x.about : x.file)).join(', ')}`);
}
for (const x of new Set(notes)) console.log(x);

function sheet(name, all) {
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Drafts for ${esc(name)}</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; padding: clamp(1rem, 3vw, 3rem); background: light-dark(#fff, #111); color: light-dark(#111, #f4f4f4); font: 1.0625rem/1.4 system-ui, sans-serif; }
h1 { margin: 0; font-size: clamp(2.5rem, 8vw, 6rem); line-height: 1; letter-spacing: -0.04em; overflow-wrap: anywhere; }
h2 { margin: 4rem 0 1.25rem; font-size: 1.5rem; letter-spacing: -0.02em; }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr)); gap: 2.5rem 1.5rem; margin: 0; padding: 0; list-style: none; }
a { display: block; color: inherit; text-decoration: none; }
b, small { display: block; font-size: 1rem; } b { margin-top: 0.75rem; }
.page { display: block; position: relative; aspect-ratio: 1200 / 800; overflow: hidden; container-type: inline-size; outline: 1px solid light-dark(#0002, #fff3); }
iframe { position: absolute; inset: 0 auto auto 0; width: 1200px; height: 800px; border: 0; pointer-events: none; transform-origin: 0 0; transform: scale(var(--k, 0.3)); }
a:focus-visible .page { outline: 3px solid; outline-offset: 3px; }
</style>
<main><h1>${esc(name)}</h1>
${[...new Set(all.map((x) => x.group))].map((g) => `<h2>${g}</h2><ul>${all.filter((x) => x.group === g).map((x) => `<li><a href="${x.file}.html"><span class="page"><iframe src="${x.file}.html" loading="lazy" tabindex="-1" aria-hidden="true" title=""></iframe></span><b>${esc(x.title)}</b><small>${esc(x.about)}</small></a></li>`).join('')}</ul>`).join('\n')}
</main>
<script>const size = () => document.querySelectorAll('.page').forEach((p) => p.style.setProperty('--k', p.clientWidth / 1200)); addEventListener('resize', size); size();</script>
</html>
`;
}
