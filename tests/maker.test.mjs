// The maker at /make: whatever people type, every design has to be safe, readable and theirs to take away
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { MANY, ROWS, clean, person, toLink } from '../public/js/maker/answers.js';
import { make, pageOf } from '../public/js/maker/build.js';
import * as live from '../public/js/maker/moves.js';
import { AGENTS, ghName, github } from '../public/js/maker/onward.js';
import { strip } from '../public/js/maker/strip.js';
import { FONTS, bundle } from '../scripts/skill/build.mjs';
import { DECK, LIVES, QUESTIONS, nudge, shrug } from '../public/js/maker/questions.js';
import { PALETTES, PAPERS, SHAPES, SPACES, TYPES, contrast, colorsOf, facesOf, styleOf } from '../public/js/maker/styles.js';
import { folder, forAgent, fromMe, leftOut, onPage, oneFile, openFiles, toMe } from '../public/js/maker/take.js';
import { WORDS } from '../public/js/maker/answers.js';
import { TONGUES } from '../public/js/maker/tongues.js';
import { TEMPLATES } from '../public/js/maker/templates/index.js';

const dir = new URL('../public/js/maker/', import.meta.url);
// The smallest thing with a JPEG's bones. The number tells one from another
const jpeg = (n) => [0xff, 0xd8, 0xff, 0xdb, 0, 4, n, n, 0xff, 0xd9];
const PIC = `data:image/jpeg;base64,${Buffer.from(jpeg(1)).toString('base64')}`;
const ROSA = {
  name: 'Rosa', full: 'Rosa Delgado', hellos: 'Hey\nHola', days: 'I keep six people alive at a time, nights.', own: 'I hike with a dog who hates hiking.', line: 'Night nurse. Slow hiker.', city: 'Tucson', zone: 'America/Phoenix', view: 'desert',
  made: [{ name: 'The porch', about: 'Two weekends and one bad cut.', year: '2023', link: 'example.com/porch', photo: PIC, alt: 'A porch' }], work: [{ name: 'The handoff sheet', about: 'Half the story.', did: 'I drew a sheet.', after: 'Four units use it.', year: '2025' }],
  writing: [{ name: '4am', date: '2026-10-02', text: 'There are four alarms.\n\n- not a list\n# not a heading' }], loves: [{ name: 'Middlemarch', why: 'My aunt’s copy.', year: '1871' }], stops: [{ name: 'Nogales', what: 'Born over a shoe shop.', year: '1991' }], jobs: [{ name: 'Nurse', where: 'A hospital', years: '2021 to now', better: 'Cut handoffs to 12 minutes.' }],
  photos: [{ photo: PIC, alt: 'A dog', caption: 'Just before he sat down.' }], deck: [{ label: 'The usual', answer: 'Horchata, no ice' }], school: 'BSN, 2015', lately: 'Pachinko, slowly', no: 'Extra shifts', to: 'whoever is up', letter: 'I’m Rosa.\n\nWrite to me.', bye: 'Yours,', ps: 'The dog says hello.', secret: 'dog', says: 'Asleep.', ask: 'Write to me.', links: 'rosa@example.com\ngithub.com/rosa', signature: 'M1,1 L2,2', voice: 'omw', off: 'my address',
};
const EVE = Object.fromEntries(Object.entries(ROSA).map(([k, v]) => [k, Array.isArray(v) ? v.map((r) => Object.fromEntries(Object.keys(r).map((f) => [f, '"><script>alert(1)</script><img src=x onerror=alert(1)>']))) : '</style></script><script>alert(1)</script>']));
const scripts = Object.fromEntries(await Promise.all(Object.keys(live).map(async (n) => [n, await readFile(new URL(`live/${n}.js`, dir), 'utf8')])));
const names = [...new Set(Object.values(TYPES).flatMap((t) => facesOf(styleOf({ type: Object.keys(TYPES).find((k) => TYPES[k] === t) }, {}))).flatMap((f) => f.files.map(([n]) => n)))];
const fonts = Object.fromEntries(names.map((n) => [n, 'data:font/woff2;base64,AAAA'])); fonts['OFL.txt'] = 'license';

test('every design file is listed, and everything it moves with exists', async () => {
  const files = (await readdir(new URL('templates/', dir))).filter((f) => f !== 'index.js').map((f) => f.replace('.js', '').replace('directory', 'index')).sort();
  assert.deepEqual(TEMPLATES.map((t) => t.id).sort(), files);
  assert.deepEqual(Object.keys(live).sort(), (await readdir(new URL('live/', dir))).map((f) => f.replace('.js', '')).sort());
  for (const t of TEMPLATES) {
    for (const n of t.live ?? []) assert.ok(live[n], `${t.id} needs live/${n}.js`);
    for (const id of t.asks) assert.ok(QUESTIONS.some((q) => q.id === id), `${t.id} asks for ${id}, which has no question`);
    assert.ok(t.says.length <= 80, `${t.id} says too much`);
    for (const [k, set] of [['palette', PALETTES], ['type', TYPES], ['shape', SHAPES], ['space', SPACES], ['paper', PAPERS]]) assert.ok(set[t.style[k]], `${t.id}: ${k}`);
  }
});

test('nothing typed into the maker can run in the page it makes', () => {
  for (const t of TEMPLATES) {
    const page = oneFile(EVE, { template: t.id }, { scripts, fonts });
    assert.ok(!/<script>alert|<img src=x/.test(page), t.id);
    assert.ok(!/<a [^>]*href="(javascript|data):/i.test(page), t.id);
  }
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'README.md', '2026', '@rosa.hikes', 'Mr.Bubbles']) assert.equal(toLink(bad), null, bad);
  assert.equal(toLink('github.com/rosa').name, 'GitHub');
  assert.equal(person({ name: 'Bo', links: 'github.com/%zz\ngithub.com/bo' }).links.length, 2, 'an odd address doesn’t stop the page');
});

test('a page asks for nothing from anywhere else', () => {
  for (const t of TEMPLATES) for (const type of Object.keys(TYPES)) {
    const page = oneFile(ROSA, { template: t.id, type }, { scripts, fonts });
    assert.ok(!/(src|srcset)="(https?:)?\/\//.test(page) && !/url\((?!["']?(data:|#))/.test(page) && !/@import|<link rel="stylesheet"/.test(page), `${t.id} ${type}`);
  }
});

test('a name alone makes a page, and no design leaves a hole', () => {
  for (const t of TEMPLATES) for (const a of [{ name: 'Bo' }, { name: 'Bo', days: 'I bake.' }, ROSA]) {
    const page = pageOf(make(a, { template: t.id }), { bare: true });
    assert.equal(page.match(/<h1[\s>]/g)?.length, 1, `${t.id} needs one h1`);
    assert.ok(!/undefined|NaN|\[object|null</.test(page), t.id);
    assert.ok(page.includes(a.name) && (!a.days || page.includes(a.days)), `${t.id} drops the answers`);
  }
});

test('words can be read in every palette, by day and by night, with any accent', () => {
  for (const palette of Object.keys(PALETTES)) for (const accent of [undefined, '#ffff00', '#000000', '#ffffff', '#ff69b4']) for (const c of Object.values(colorsOf(styleOf({ palette, accent }, {})))) {
    const [paper, ink, soft, , mark] = c;
    assert.ok(contrast(ink, paper) >= 4.5, `${palette} ink`);
    assert.ok(contrast(soft, paper) >= 4.5, `${palette} soft`);
    assert.ok(contrast(mark, paper) >= 4.5, `${palette} ${accent} accent ${contrast(mark, paper)}`);
  }
});

test('me.md keeps every answer, and reads back the same', () => {
  const text = toMe(ROSA, { template: 'window', palette: 'pool' }), { a, pick } = fromMe(text);
  assert.deepEqual(pick, { template: 'window', palette: 'pool' });
  for (const [k, v] of Object.entries(ROSA)) {
    if (k === 'photos') assert.equal(a.photos[0].caption, v[0].caption);
    else if (Array.isArray(v)) assert.deepEqual(a[k], v.map(({ photo, ...r }) => r), k);
    else assert.equal(a[k], v, k);
  }
  for (const rows of Object.keys(ROWS)) assert.ok(rows === 'deck' || text.includes('## '), rows);
  assert.ok(forAgent(ROSA, {}, 'Help me').includes('Keep off the site'));
});

test('what’s private stays out of the page', () => {
  for (const t of TEMPLATES) { const page = oneFile(ROSA, { template: t.id }, { scripts, fonts }); assert.ok(!page.includes('my address') && !page.includes('omw'), t.id); }
});

test('the folder unzips, and holds the site, the answers and the skill', async () => {
  const skill = { 'SKILL.md': await readFile(new URL('../skills/personal-site/SKILL.md', import.meta.url), 'utf8') };
  const at = await mkdtemp(join(tmpdir(), 'maker-')), file = join(at, 'site.zip');
  await writeFile(file, Buffer.from(await folder(ROSA, { template: TEMPLATES[0].id, type: 'dispatch' }, { scripts, fonts, skill }).arrayBuffer()));
  assert.match(execFileSync('unzip', ['-t', file], { encoding: 'utf8' }), /No errors detected/);
  const list = execFileSync('unzip', ['-Z1', file], { encoding: 'utf8' });
  for (const f of ['site/index.html', 'site/style.css', 'site/script.js', 'site/icon.svg', 'me.md', 'READ ME FIRST.md', '.claude/skills/personal-site/SKILL.md', '.agents/skills/personal-site/SKILL.md']) assert.ok(list.includes(f), f);
  assert.ok(!list.split('\n').some((f) => f.startsWith('site/') && f.endsWith('.md')), 'nothing private goes in the site folder');
});

test('the skill follows the rules agents load skills by, and knows the maker', async () => {
  const root = new URL('../skills/personal-site/', import.meta.url), text = await readFile(new URL('SKILL.md', root), 'utf8');
  const name = text.match(/^name: (.+)$/m)[1], about = text.match(/^description: (.+)$/m)[1];
  assert.equal(name, 'personal-site'); assert.ok(about.length <= 1024 && text.split('\n').length < 500);
  for (const [, ref] of text.matchAll(/`(references\/[\w-]+\.md)`/g)) await readFile(new URL(ref, root));
  const me = await readFile(new URL('references/me-md.md', root), 'utf8');
  for (const id of [...TEMPLATES.map((t) => t.id), ...Object.keys(PALETTES), ...Object.keys(TYPES)]) assert.match(me, new RegExp(`\\b${id}\\b`), id);
});

test('questions have an example from each life, and thin answers get a nudge', () => {
  for (const q of QUESTIONS) if (['line', 'text'].includes(q.kind) && q.samples && q.samples.length > 1) assert.equal(q.samples.length, LIVES, q.id);
  assert.equal(new Set(DECK.map(([, label]) => label)).size, DECK.length);
  assert.ok(nudge('title', 'I’m a nurse.')); assert.ok(nudge('list', 'music')); assert.ok(shrug('nothing really')); assert.equal(nudge('title', ROSA.days), '');
  assert.equal(person({ name: 'Bo', made: [{ name: 'Nothing really' }] }).made.length, 0, 'a shrug is never printed as something they made');
});

test('the small words are whole in every language offered', () => {
  for (const [lang, words] of Object.entries(TONGUES)) for (const [k, v] of Object.entries(WORDS)) {
    assert.ok(words[k], `${lang} is missing ${k}`);
    assert.deepEqual(words[k].match(/\{\w+\}/g), v.match(/\{\w+\}/g), `${lang} ${k}`);
  }
  assert.equal(person({ name: 'Rosa', lang: 'es-MX' }).words.made, TONGUES.es.made);
});

const file = (name, body) => ({ name, arrayBuffer: async () => { const b = typeof body === 'string' ? Buffer.from(body) : body; return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
test('answers from outside are cleaned before the studio shows them', () => {
  const a = clean({ name: 'X', photo: '"><style>body{}</style>', made: [{ name: 'A', photo: 'x" onerror="y', evil: 'z' }, null, 3], photos: 'no', words: { made: 'Mine', nope: 'x' }, days: { a: 1 }, 'on"x': 'y' });
  assert.deepEqual(a, { name: 'X', made: [{ name: 'A' }, {}, {}], words: { made: 'Mine' } });
  for (const odd of [null, 3, 'x', []]) assert.deepEqual(clean(odd), {});
});

test('a folder comes back whole, even squeezed again, with one photo used twice and an empty first row', async () => {
  const OTHER = `data:image/jpeg;base64,${Buffer.from(jpeg(2)).toString('base64')}`;
  const a = { ...ROSA, photo: PIC, alt: 'Me', made: [{}, { name: 'The porch', photo: PIC }, { name: 'A shed', photo: OTHER }] };
  const at = await mkdtemp(join(tmpdir(), 'maker-')), made = join(at, 'made.zip');
  await writeFile(made, Buffer.from(await folder(a, { template: 'letter' }, { scripts, fonts }).arrayBuffer()));
  execFileSync('unzip', ['-q', made, '-d', join(at, 'out')]); execFileSync('zip', ['-qr', join(at, 'again.zip'), '.'], { cwd: join(at, 'out') });
  for (const f of ['made.zip', 'again.zip']) {
    const got = await openFiles([file(f, await readFile(join(at, f)))]);
    assert.equal(got.a.photo, PIC, f); assert.equal(got.a.alt, 'Me');
    assert.deepEqual(got.a.made, [{ name: 'The porch', photo: PIC }, { name: 'A shed', photo: OTHER }], f);
    assert.equal(got.pick.template, 'letter');
  }
});

test('a list with more in it than fits still opens, with everything up to there', async () => {
  const photos = Array.from({ length: MANY + 2 }, (_, i) => ({ photo: `data:image/jpeg;base64,${Buffer.from(jpeg(i)).toString('base64')}`, alt: `Photo ${i + 1}` }));
  const got = await openFiles([file('made.zip', Buffer.from(await folder({ ...ROSA, photos }, { template: 'wall' }, { scripts, fonts }).arrayBuffer()))]);
  assert.deepEqual(got.a.photos, photos.slice(0, MANY));
  assert.equal(got.missing, 0);
});

test('only the photos on the page go in the folder that goes online, or in the file', async () => {
  const HIDDEN = `data:image/jpeg;base64,${Buffer.from(jpeg(3)).toString('base64')}`, a = { name: 'Rosa', links: 'rosa@example.com', photos: [{ photo: HIDDEN }] };
  const pick = { template: 'card' }, at = await mkdtemp(join(tmpdir(), 'maker-')), made = join(at, 'made.zip');
  await writeFile(made, Buffer.from(await folder(a, pick, { scripts, fonts }).arrayBuffer()));
  const list = execFileSync('unzip', ['-Z1', made], { encoding: 'utf8' }).split('\n');
  assert.ok(list.includes('photos/photos-1.jpg') && !list.some((f) => f.startsWith('site/photos/')));
  assert.equal((await openFiles([file('made.zip', await readFile(made))])).a.photos[0].photo, HIDDEN);
  const page = oneFile(a, pick, { scripts, fonts });
  assert.ok(!page.includes(HIDDEN) && !page.includes('picture -1') && leftOut(a, pick));
  assert.ok(!leftOut({ name: 'Rosa', links: 'rosa@example.com' }, pick));
});

test('the file holds what its design shows and nothing else, and opens to the same page', () => {
  const a = { ...ROSA, links: `${ROSA.links}\n@notalink`, voice: 'how I text', off: 'my street' };
  for (const { id } of TEMPLATES) {
    const pick = { template: id }, kept = onPage(a, pick), page = (x) => pageOf(make(x, pick), { bare: true });
    assert.equal(page(kept), page(a), `${id} comes back the same`);
    assert.ok(!kept.voice && !kept.off && !/notalink/.test(kept.links ?? ''), id);
    // Take out any answer that's left, and the page changes
    for (const k of Object.keys(kept)) if (k !== 'name') { const { [k]: gone, ...rest } = kept; assert.notEqual(page(rest), page(a), `${id} keeps ${k} for a reason`); }
    for (const [k, all] of Object.entries(kept)) if (Array.isArray(all)) for (const r of all) if ('alt' in r) assert.ok(r.photo, `${id} describes a photo it doesn’t have, in ${k}`);
  }
  // A city typed for one design doesn't go out with another
  const poster = oneFile({ name: 'Kofi', days: 'I bake.', city: 'Accra', zone: 'Africa/Accra' }, { template: 'poster' }, { scripts, fonts });
  assert.ok(!poster.includes('Accra'));
  assert.ok(leftOut({ name: 'Kofi', city: 'Accra' }, { template: 'poster' }) && !leftOut({ name: 'Kofi', days: 'I bake.' }, { template: 'poster' }));
});

test('a me.md that comes without its photos says how many are missing', async () => {
  const text = toMe({ ...ROSA, photo: PIC, made: [] }, { template: 'wall' }, { photoAt: { photo: 'photos/me.jpg', 'photos.0': 'site/photos/photos-1.jpg' } });
  assert.equal((await openFiles([file('me.md', text)])).missing, 2);
  assert.equal((await openFiles([file('me.md', text), file('me.jpg', Buffer.from(jpeg(1))), file('photos-1.jpg', Buffer.from(jpeg(1)))])).missing, 0);
});

test('a me.md changed by hand, or by an agent, still opens', async () => {
  const { a, pick, known } = fromMe("---\r\nme: 1\r\ntemplate: letter  \r\npalette: 'pool'\r\n---\r\n# Rosa Delgado\r\nCalled:  Rosa \r\n\r\n## where i've lived\r\n\r\n* Nogales\r\n  * year: 1991\r\n\r\n## Lately \r\n\r\n* Pachinko\r\n\r\n## Photos\r\n\r\n- site/photos/a.jpg\r\n  - shows: A dog\r\n\r\n## Decisions\r\n\r\n- 2026-12-29 the letter\r\n\r\n## Agent notes\r\nAsk about the dog.\r\n");
  assert.ok(known); assert.deepEqual(pick, { template: 'letter', palette: 'pool' });
  assert.equal(a.name, 'Rosa'); assert.equal(a.lately, 'Pachinko');
  assert.deepEqual(a.stops, [{ name: 'Nogales', year: '1991' }]); assert.deepEqual(a.photos, [{ alt: 'A dog' }]);
  const again = toMe(a, pick);
  assert.ok(again.includes('## Decisions\n\n- 2026-12-29 the letter') && again.includes('Ask about the dog.'));
  assert.ok(!oneFile(a, pick, { scripts, fonts }).includes('Ask about the dog'));
  assert.equal(await openFiles([file('list.md', '# Shopping\n\n- Milk\n')]), null, 'a shopping list isn’t a site');
});

test('a photo keeps its picture and loses where it was taken', async () => {
  const raw = sharp({ create: { width: 60, height: 40, channels: 3, background: '#c42' } });
  const hidden = (img) => img.withExif({ IFD0: { Make: 'SecretPhone' }, IFD3: { GPSLatitude: '32/1 13/1 0/1' } });
  for (const kind of ['jpeg', 'png', 'webp']) {
    const b = await hidden(raw.clone())[kind]().toBuffer(), s = Buffer.from(strip(new Uint8Array(b)));
    assert.ok(b.includes('SecretPhone') && !s.includes('SecretPhone'), kind);
    assert.ok((await sharp(b).raw().toBuffer()).equals(await sharp(s).raw().toBuffer()), `${kind} looks the same`);
  }
  const turned = await raw.clone().withMetadata({ orientation: 6 }).jpeg().toBuffer(), s = Buffer.from(strip(new Uint8Array(turned)));
  assert.equal((await sharp(s).metadata()).orientation, 6, 'it stays the right way up');
  const two = Buffer.concat([await raw.clone().jpeg().toBuffer(), await hidden(raw.clone()).jpeg().toBuffer()]);
  assert.ok(!Buffer.from(strip(new Uint8Array(two))).includes('SecretPhone'), 'a second picture after the end goes too');
  for (const odd of [[], [1, 2, 3], [0xff, 0xd8, 0xff, 0xe1, 0, 90]]) assert.equal(strip(Uint8Array.from(odd)), null);
});

test('GitHub steps come out right, and nothing that isn’t a name gets into a link', () => {
  for (const typed of ['rosa', '@rosa', ' github.com/rosa/ ', 'https://github.com/rosa']) assert.equal(ghName(typed), 'rosa', typed);
  for (const odd of ['', 'rosa delgado', 'rosa/repo', '-rosa', 'rosa-', 'https://evil.example/rosa', '"><b>', 'a'.repeat(40)]) assert.equal(ghName(odd), '', odd);
  const own = github('Rosa'), other = github('Rosa', 'my site; rm -rf /');
  assert.equal(own.repo, 'rosa.github.io'); assert.equal(own.address, 'https://rosa.github.io');
  assert.equal(other.repo, 'my-site-rm-rf'); assert.equal(other.address, 'https://rosa.github.io/my-site-rm-rf/');
  assert.equal(new URL(own.make).searchParams.get('name'), 'rosa.github.io');
  assert.equal(github('not a name'), null);
  for (const { href } of AGENTS) assert.ok(href.length < 2000 && !/["<> ]/.test(href));
  // Copilot's prompt has to come out whole on the far side of GitHub's launcher
  const inner = new URL(new URL(AGENTS.find(({ name }) => name === 'Copilot').href).searchParams.get('open'));
  assert.equal(inner.protocol, 'ghapp:');
  assert.match(inner.searchParams.get('prompt'), /my-website\.zip.*personal-site skill/);
});

test('the skill carries every design as it is now', async () => {
  const root = new URL('../skills/personal-site/', import.meta.url);
  assert.ok(await readFile(new URL('scripts/draft.mjs', root), 'utf8') === await bundle(), 'a design changed since the skill was made. Run npm run skill');
  assert.deepEqual([...FONTS].sort(), [...new Set(Object.values(TYPES).flatMap((t) => [t.display[0], t.text[0], t.small[0]]).flatMap((f) => f.files.map(([n]) => n))), 'OFL.txt'].sort());
  for (const f of FONTS) assert.ok((await readFile(new URL(`assets/fonts/${f}`, root))).equals(await readFile(new URL(`../public/fonts/${f}`, import.meta.url))), f);
});

test('the skill sets someone up from a me.md alone, and never writes over their site', async () => {
  const at = await mkdtemp(join(tmpdir(), 'skill-')), draft = fileURLToPath(new URL('../skills/personal-site/scripts/draft.mjs', import.meta.url));
  const photo = await sharp({ create: { width: 60, height: 40, channels: 3, background: '#c42' } }).withExif({ IFD0: { Make: 'SecretPhone' } }).jpeg().toBuffer();
  await writeFile(join(at, 'porch.jpg'), photo);
  await writeFile(join(at, 'me.md'), toMe({ ...ROSA, made: [{ name: 'The porch', photo: PIC }], photos: [] }, { template: 'letter' }, { photoAt: { photo: 'gone.jpg', 'made.0': 'porch.jpg' } }));
  const run = (...args) => spawnSync(process.execPath, [draft, ...args], { cwd: at, encoding: 'utf8' });
  assert.equal(run('me.md').status, 0);
  const drafts = await readdir(join(at, 'drafts'));
  for (const t of TEMPLATES) assert.ok(drafts.includes(`${t.id}.html`), t.id);
  assert.ok(drafts.includes('all.html'));
  const said = run('me.md', '--design', 'field', '--palette', 'pool');
  assert.equal(said.status, 0, said.stderr); if (ROSA.photo) assert.match(said.stdout, /gone\.jpg isn’t there/);
  const list = await readdir(join(at, 'site'), { recursive: true });
  for (const f of ['index.html', 'style.css', 'script.js', 'icon.svg', join('photos', 'made-1.jpg')]) assert.ok(list.includes(f), f);
  assert.ok(!list.some((f) => f.endsWith('.md')), 'their answers stay out of the site');
  assert.ok(!(await readFile(join(at, 'site/photos/made-1.jpg'))).includes('SecretPhone'));
  await writeFile(join(at, 'site/index.html'), 'mine now');
  assert.equal(run('me.md', '--design', 'letter').status, 1);
  assert.equal(await readFile(join(at, 'site/index.html'), 'utf8'), 'mine now');
  assert.equal(run('me.md', '--design', 'letter', '--again').status, 0);
  // Letter shows no work, so its photo leaves the folder that goes online. Someone's own file there stays
  await writeFile(join(at, 'site/photos/mine.jpg'), photo);
  assert.equal(run('me.md', '--design', 'field', '--again').status, 0);
  assert.match(run('me.md', '--design', 'letter', '--again').stdout, /won’t go online/);
  assert.deepEqual(await readdir(join(at, 'site/photos')), ['mine.jpg']);
  assert.deepEqual(await readdir(join(at, 'site-unused/photos')), ['made-1.jpg']);
  for (const bad of [['nope.md'], ['me.md', '--design', 'nope'], ['me.md', '--palette', 'toString'], ['me.md', '--accent', 'red'], ['--wat']]) assert.equal(run(...bad).status, 1, bad.join(' '));
});

test('every example has one from each of the five lives, so they always belong to the same person', async () => {
  const { LIVES, QUESTIONS } = await import('../public/js/maker/questions.js');
  for (const q of QUESTIONS) {
    if (q.samples) assert.equal(q.samples.length, LIVES, q.id);
    for (const [key, , , samples] of q.fields ?? []) if (samples) assert.equal(samples.length, LIVES, `${q.id} ${key}`);
  }
});
