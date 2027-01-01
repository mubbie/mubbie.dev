// ─── Build: public/ → dist/, which is what the Worker serves ───
//
// Each page's scripts become one bundle (plus shared chunks), and every bundle and
// stylesheet gets a name that changes with its content, under /assets/. Those never
// change once deployed, so browsers keep them for a year without asking, and a deploy
// is seen on the next page view: the HTML is always checked and points at the new names.
//
// wrangler runs this before `wrangler dev` and `wrangler deploy` (see wrangler.jsonc).
// Everything else in public/ is copied as is.

import { build } from 'esbuild';
import { cp, rm, readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, basename, extname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { aboutText } from './about.mjs';
import { withLena } from '../workers/lena-posts.js';
import { zip } from '../public/js/maker/zip.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(root, 'public');
const OUT = join(root, 'dist');
const ASSETS = 'assets';

// The module each page starts from
const ENTRIES = {
  main: 'js/main.js',
  favorites: 'js/favorites.js',
  places: 'js/places.js',
  plan: 'js/plan.js',
  lena: 'js/lena.js',
  connect: 'js/connect.js',
  make: 'js/make.js',
  steal: 'js/steal.js',
  'not-found': 'js/not-found.js',
  // Loaded on demand, named so they're easy to spot
  terminal: 'js/terminal/index.js',
  guestbook: 'js/guestbook.js',
  'chat-moves': 'js/chat-moves.js',
  suitcase: 'js/suitcase/case.js',
};

const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);

const SUBSTACK = 'https://notebook.mubbie.dev/api/v1/posts?limit=6';

// The latest posts for the page as built. The page asks again after it loads, so a post
// published between deploys still shows. Without a network the page loads them as before.
async function latestPosts() {
  try {
    const res = await fetch(SUBSTACK, { headers: { 'User-Agent': 'mubbie.dev build', Accept: 'application/json' }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`${res.status}`);
    const body = await res.json();
    const posts = Array.isArray(body) ? body : body?.posts;
    return withLena(posts).map(({ title, canonical_url, post_date, wordcount }) => ({ title, canonical_url, post_date, wordcount }));
  } catch (err) {
    console.warn(`build: posts not built in (${err.message})`);
    return null;
  }
}

// The newest commits, for `git log` in the terminal: hash and subject, never an email.
// A deploy may only have the last commit, so it gets the rest first. If that fails, the list is
// what there is, and the terminal links to GitHub either way.
const COMMITS = 60;
const git = async (...args) => (await promisify(execFile)('git', args, { cwd: root, timeout: 15000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })).stdout.trim();
export async function commits() {
  try {
    if (await git('rev-parse', '--is-shallow-repository') === 'true') {
      await git('fetch', '--quiet', `--depth=${COMMITS}`, 'https://github.com/mubbie/mubbie.dev.git', await git('rev-parse', 'HEAD')).catch(() => {});
    }
    const log = await git('log', `-${COMMITS}`, '--no-merges', '--format=%h%x09%s');
    return log.split('\n').filter(Boolean).map((line) => {
      const [hash, ...subject] = line.split('\t');
      return [hash, subject.join(' ').replace(/ \(#\d+\)$/, '').replace(/\S+@\S+\.\S+/g, '(email)')];
    });
  } catch (err) {
    console.warn(`build: no commits for git log (${err.message.split('\n')[0]})`);
    return [];
  }
}

// Each cover's average color, so its place on the shelf shows that while the picture loads.
// A picture with see-through parts gets none, since the color would show behind it. Without
// sharp, or for a picture it can't read, the shelf stays the plain gray.
async function tones(data) {
  const sharp = await import('sharp').then((m) => m.default, () => null);
  if (!sharp) { console.warn('build: no sharp, so covers load without their colors'); return data; }
  const items = [...(data.favorites ?? []), ...(data.list ?? [])].flatMap((s) => s.items ?? []);
  const queue = items.filter((it) => it.img);
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let it = queue.pop(); it; it = queue.pop()) {
      try {
        const picture = sharp(join(SRC, it.img));
        if (!(await picture.stats()).isOpaque) continue;
        const [r, g, b] = await picture.resize(1, 1, { fit: 'fill' }).toColourspace('srgb').removeAlpha().raw().toBuffer();
        it.tone = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
      } catch (err) {
        console.warn(`build: no color for ${it.img} (${err.message})`);
      }
    }
  }));
  return data;
}

// The favorites shelves, from the same code the browser uses
async function buildFavorites() {
  const html = await import(pathToFileURL(join(SRC, 'js/favorites-html.js')));
  const data = await tones(JSON.parse(await readFile(join(SRC, 'data/favorites.json'), 'utf8')));
  await writeFile(join(OUT, 'data/favorites.json'), JSON.stringify(data));
  const page = join(OUT, 'favorites.html');
  let out = await readFile(page, 'utf8');
  for (const [label, before, after] of [
    ['links', '<nav class="jump" aria-label="Shelves"></nav>', `<nav class="jump" aria-label="Shelves">${html.navHTML(html.navItems(data))}</nav>`],
    ['shelves', '<div id="shelves" aria-busy="true"></div>', `<div id="shelves" data-built>${html.shelvesHTML(data, html.BUILT_COVERS)}</div>`],
  ]) {
    if (!out.includes(before)) throw new Error(`build: favorites has no ${label} slot`);
    out = out.replace(before, after);
  }
  await writeFile(page, out);
}

// Home's sections, filled at build time from the same code the browser uses, so they show
// with the first paint instead of after the scripts and data arrive
async function buildHome() {
  const rows = await import(pathToFileURL(join(SRC, 'js/section-html.js')));
  const data = async (name) => JSON.parse(await readFile(join(SRC, 'data', name), 'utf8'));
  const page = join(OUT, 'index.html');
  let html = await readFile(page, 'utf8');
  const put = (label, before, after) => {
    if (!html.includes(before)) throw new Error(`build: home has no ${label} slot`);
    html = html.replace(before, after);
  };
  const posts = await latestPosts();
  if (posts) {
    put('notebook', '<section id="notebook" tabindex="-1"><h2>My writing</h2>\n<p class="loading" role="status">Loading posts…</p>',
      `<section id="notebook" tabindex="-1" data-built><h2>My writing</h2>${rows.writingRows(posts)}`);
  }
  put('lately', '<section id="lately" tabindex="-1"><h2>Lately</h2>',
    `<section id="lately" tabindex="-1" data-built><h2>Lately</h2>${rows.latelyRows(await data('currently.json'))}`);
  put('bucket list', '<section id="bucketlist" tabindex="-1"><h2>The bucket list</h2>',
    `<section id="bucketlist" tabindex="-1" data-built><h2>The bucket list</h2>${rows.bucketRows(await data('bucketlist.json'))}`);
  put('tools', '<section id="tools" tabindex="-1"><h2>My favorite tools</h2><div class="dock"></div>',
    `<section id="tools" tabindex="-1" data-built><h2>My favorite tools</h2><div class="dock">${rows.dockItems(await data('uses.json'))}</div>`);
  // Races are drawn by the script; start fetching their data with the page, not after it
  const raceData = ['/data/races-2027.json', '/data/races.json'];
  html = html.replace('</head>', `${raceData.map((href) => `  <link rel="preload" as="fetch" href="${href}" crossorigin>\n`).join('')}</head>`);
  await writeFile(page, html);
  return posts;
}

// The whole site as plain text. The Worker serves it at /mubbie.md
async function buildAbout(posts) {
  const page = (name) => readFile(join(SRC, `${name}.html`), 'utf8');
  const data = async (name) => JSON.parse(await readFile(join(SRC, 'data', `${name}.json`), 'utf8'));
  const [home, connect, lena] = await Promise.all(['index', 'connect', 'lena'].map(page));
  const [currently, races, races2027, bucketlist, plan, places, uses, favorites] = await Promise.all(
    ['currently', 'races', 'races-2027', 'bucketlist', 'plan', 'places', 'uses', 'favorites'].map(data));
  const [, playlist] = /PLAYLIST = '(\w+)'/.exec(await readFile(join(SRC, 'js/favorites-html.js'), 'utf8')) ?? [];
  const [, mine] = /disclaimer\(trimmed\) \{\s*out\.addLine\('\$', trimmed, '([^']+)'/.exec(await readFile(join(SRC, 'js/terminal/commands/web.js'), 'utf8')) ?? [];
  await writeFile(join(OUT, 'data/mubbie.txt'), aboutText({
    pages: { home, connect, lena }, posts, playlist, mine,
    data: { currently, races, races2027, bucketlist, plan, places, uses, favorites },
  }));
}

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await htmlFiles(path));
    else if (entry.name.endsWith('.html')) out.push(path);
  }
  return out;
}

export async function buildSite({ quiet = false } = {}) {
  await rm(OUT, { recursive: true, force: true });
  await cp(SRC, OUT, { recursive: true });
  await mkdir(join(OUT, ASSETS), { recursive: true });
  // The row builders run in the browser; give them the two things they look up there
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.location ??= { href: 'https://mubbie.dev/' };
  // The agent skill lives at the top of the repo, where installers look for it. The maker puts a copy in the folder people take
  await cp(join(root, 'skills'), join(OUT, 'skills'), { recursive: true });
  await writeFile(join(OUT, 'skills/personal-site/files.json'), JSON.stringify((await readdir(join(root, 'skills/personal-site'), { recursive: true })).filter((f) => /\.(md|mjs)$/.test(f)).sort()));
  // Claude's own apps take a skill as a zip with its folder inside
  const parts = (await readdir(join(root, 'skills'), { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && !f.name.startsWith('.')).map((f) => join(f.parentPath, f.name)).sort();
  await writeFile(join(OUT, 'skills/personal-site.zip'), Buffer.from(await zip(Object.fromEntries(await Promise.all(parts.map(async (f) => [relative(join(root, 'skills'), f), new Uint8Array(await readFile(f))])))).arrayBuffer()));
  await buildAbout(await buildHome());
  await buildFavorites();

  // Scripts: one bundle per page, shared code split into chunks, lazy parts (the
  // terminal, the guestbook) kept lazy
  const result = await build({
    absWorkingDir: root,
    entryPoints: Object.fromEntries(Object.entries(ENTRIES).map(([name, file]) => [name, join('public', file)])),
    bundle: true,
    splitting: true,
    format: 'esm',
    define: { __GIT_LOG__: JSON.stringify(await commits()) },
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    outdir: join(OUT, ASSETS),
    entryNames: '[name]-[hash]',
    chunkNames: 'chunk-[hash]',
    metafile: true,
    logLevel: 'warning',
  });

  // For each page script: its bundle, and the chunks it needs at once (fetched alongside it)
  const scripts = {};
  for (const [file, info] of Object.entries(result.metafile.outputs)) {
    if (!info.entryPoint) continue;
    const src = `/${info.entryPoint.replace(/^public\//, '')}`;
    const url = (f) => `/${f.replace(/^dist\//, '')}`;
    const eager = info.imports.filter((i) => i.kind === 'import-statement').map((i) => url(i.path));
    scripts[src] = { bundle: url(file), eager };
  }

  // Styles: same content, a name that follows it
  const styles = {};
  for (const name of await readdir(SRC)) {
    if (extname(name) !== '.css') continue;
    const css = await readFile(join(SRC, name));
    const hashed = `${basename(name, '.css')}-${hash(css)}.css`;
    await writeFile(join(OUT, ASSETS, hashed), css);
    styles[`/${name}`] = `/${ASSETS}/${hashed}`;
  }

  // Point every page at the new names
  for (const page of await htmlFiles(OUT)) {
    let html = await readFile(page, 'utf8');
    html = html.replace(/<link rel="stylesheet" href="(\/[\w-]+\.css)">/g, (tag, href) =>
      (styles[href] ? `<link rel="stylesheet" href="${styles[href]}">` : tag));
    const preloads = [];
    html = html.replace(/<script type="module" src="(\/js\/[\w/-]+\.js)"><\/script>/g, (tag, src) => {
      const s = scripts[src];
      if (!s) return tag;
      preloads.push(...s.eager);
      return `<script type="module" src="${s.bundle}"></script>`;
    });
    // Chunks the page script imports right away start loading with the page, not after it
    if (preloads.length) {
      html = html.replace('</head>', `${preloads.map((href) => `  <link rel="modulepreload" href="${href}">\n`).join('')}</head>`);
    }
    await writeFile(page, html);
  }

  if (!quiet) {
    const bytes = Object.entries(result.metafile.outputs).reduce((n, [, o]) => n + o.bytes, 0);
    console.log(`built dist/: ${Object.keys(scripts).length} page bundles, ${Object.keys(result.metafile.outputs).length} script files (${Math.round(bytes / 1024)} KB), ${Object.keys(styles).length} stylesheets`);
  }
  return { scripts, styles };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildSite();
}
