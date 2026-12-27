// Makes small copies of the covers that show at thumbnail size, so a 42px cover doesn't
// download a 480px picture.
//
//   npm run thumbs
//
// Two sizes, each a little over 3x where they show, so phones get sharp covers:
//   public/img/thumbs/192/  the fans of covers in the links to /plan and /favorites (42px tall)
//   public/img/thumbs/240/  the covers on /plan, from plan.json (76px tall at most)
// Each copy is the whole picture scaled down, so object-fit crops it the same way. Run this
// after adding a book to plan.json; npm test fails until every cover has its copy.

import { readFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = new URL('../public/', import.meta.url);

// The covers in the fans on / and /favorites
export const FAN = [
  '/img/plan/a-philosophy-of-software-design-2.webp',
  '/img/favorites/next-books-designing-data-intensive-applications.webp',
  '/img/favorites/books-never-split-the-difference.webp',
  '/img/favorites/albums-random-access-memories.webp',
  '/img/favorites/tv-band-of-brothers.webp',
];

// Every cover plan.json points at
export async function planCovers() {
  const plan = JSON.parse(await readFile(new URL('data/plan.json', ROOT), 'utf8'));
  const found = new Set();
  JSON.stringify(plan, (key, value) => {
    if (key === 'img' && typeof value === 'string') found.add(value);
    return value;
  });
  return [...found];
}

// Where a cover's small copy lives, so /img/favorites/x.webp at 240 is /img/thumbs/240/x.webp
export const thumb = (src, height) => `/img/thumbs/${height}/${basename(src)}`;

async function make(sources, height) {
  const dir = new URL(`img/thumbs/${height}/`, ROOT);
  await mkdir(dir, { recursive: true });
  const names = new Set();
  for (const src of sources) {
    const name = basename(src);
    if (names.has(name)) throw new Error(`two covers are named ${name}`);
    names.add(name);
    await sharp(fileURLToPath(new URL(src.slice(1), ROOT)))
      .resize({ height, withoutEnlargement: true })
      .webp({ quality: 90, effort: 6 })
      .toFile(fileURLToPath(new URL(name, dir)));
  }
  // Copies of covers nothing uses any more
  for (const f of await readdir(dir)) {
    if (!names.has(f)) { await unlink(new URL(f, dir)); console.log(`  - removed ${height}/${f}`); }
  }
  console.log(`${names.size} covers at ${height}px`);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  await make(FAN, 192);
  await make(await planCovers(), 240);
}
