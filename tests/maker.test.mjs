// The maker at /make: whatever people type, every design has to be safe, readable and theirs to take away
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROWS, clean, person, toLink } from '../public/js/maker/answers.js';
import { make, pageOf } from '../public/js/maker/build.js';
import * as live from '../public/js/maker/moves.js';
import { DECK, LIVES, QUESTIONS, nudge, shrug } from '../public/js/maker/questions.js';
import { PALETTES, PAPERS, SHAPES, SPACES, TYPES, contrast, colorsOf, facesOf, styleOf } from '../public/js/maker/styles.js';
import { folder, forAgent, fromMe, leftOut, oneFile, openFiles, toMe } from '../public/js/maker/take.js';
import { WORDS } from '../public/js/maker/answers.js';
import { TONGUES } from '../public/js/maker/tongues.js';
import { TEMPLATES } from '../public/js/maker/templates/index.js';

const dir = new URL('../public/js/maker/', import.meta.url);
const PIC = `data:image/jpeg;base64,${Buffer.from('not really a photo').toString('base64')}`;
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
  const OTHER = `data:image/jpeg;base64,${Buffer.from('another photo').toString('base64')}`;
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

test('only the photos on the page go in the folder that goes online, or in the file', async () => {
  const HIDDEN = `data:image/jpeg;base64,${Buffer.from('kept at home').toString('base64')}`, a = { name: 'Rosa', links: 'rosa@example.com', photos: [{ photo: HIDDEN }] };
  const pick = { template: 'card' }, at = await mkdtemp(join(tmpdir(), 'maker-')), made = join(at, 'made.zip');
  await writeFile(made, Buffer.from(await folder(a, pick, { scripts, fonts }).arrayBuffer()));
  const list = execFileSync('unzip', ['-Z1', made], { encoding: 'utf8' }).split('\n');
  assert.ok(list.includes('photos/photos-1.jpg') && !list.some((f) => f.startsWith('site/photos/')));
  assert.equal((await openFiles([file('made.zip', await readFile(made))])).a.photos[0].photo, HIDDEN);
  const page = oneFile(a, pick, { scripts, fonts });
  assert.ok(!page.includes(HIDDEN) && !page.includes('picture -1') && leftOut(a, pick, page));
  assert.ok(!leftOut({ name: 'Rosa', links: 'rosa@example.com' }, pick, oneFile({ name: 'Rosa', links: 'rosa@example.com' }, pick, { scripts, fonts })));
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
