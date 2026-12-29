// The skill carries every design, so an agent can set someone up without the studio. This bundles them into one
// readable file and puts the open fonts beside it. Run it with npm run skill after changing a design.
// tests/maker.test.mjs fails when the copy in skills/ is behind.
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), LIVE = join(root, 'public/js/maker/live');
export async function bundle() {
  const { outputFiles: [file] } = await build({
    absWorkingDir: root, entryPoints: ['scripts/skill/draft.js'], bundle: true, write: false, platform: 'node', format: 'esm', target: 'node20', charset: 'utf8', legalComments: 'none',
    banner: { js: '#!/usr/bin/env node\n// Made from https://github.com/mubbie/mubbie.dev by npm run skill. MIT license.\n// It reads the me.md and photos you name, writes to the folder you name, and uses no network.' },
    plugins: [{ name: 'live', setup(b) {
      b.onResolve({ filter: /^live:scripts$/ }, () => ({ path: 'scripts', namespace: 'live' }));
      b.onLoad({ filter: /.*/, namespace: 'live' }, async () => ({ loader: 'json', contents: JSON.stringify(Object.fromEntries(await Promise.all((await readdir(LIVE)).sort().map(async (f) => [f.slice(0, -3), await readFile(join(LIVE, f), 'utf8')])))) }));
    } }],
  });
  return file.text;
}
export const FONTS = ['caveat-500.woff2', 'plex-mono-400.woff2', 'plex-mono-500.woff2', 'plex-sans-400-600.woff2', 'source-serif-4-500.woff2', 'source-serif-4-500-italic.woff2', 'OFL.txt'];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const to = join(root, 'skills/personal-site');
  await mkdir(join(to, 'scripts'), { recursive: true }); await mkdir(join(to, 'assets/fonts'), { recursive: true });
  await writeFile(join(to, 'scripts/draft.mjs'), await bundle());
  for (const f of FONTS) await copyFile(join(root, 'public/fonts', f), join(to, 'assets/fonts', f));
}
