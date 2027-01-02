// ─── /mubbie.md: the whole site as plain text ───
//
// For pasting into an AI tool, or reading without the pages. Made from the same pages and data
// files as the site, so there is nothing to keep in step by hand. The build saves it as
// /data/mubbie.txt, and the Worker answers /mubbie.md with it and the newest essays (workers/about.js).
// A page that changes shape fails the build here instead of dropping a section quietly.
//
// npm run check reads the server's own files. This one is the build's, so the checker skips it.
// @ts-nocheck

const SITE = 'https://mubbie.dev';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©' };
const decode = (s) => s
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all);
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const strip = (html) => squash(decode(html.replace(/<[^>]+>/g, '')));

// Group invites stay behind the page: a plain text file is easy to scrape
const INVITE = /^https:\/\/chat\.whatsapp\.com\//;
const absolute = (href) => (href.startsWith('/') ? SITE + href : href);
const mdLink = (label, href) => `[${label.replace(/([[\]])/g, '\\$1')}](${href.replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29')})`;

// A bit of page HTML as Markdown. A link to a spot on the same page is only its words.
const prose = (html) => strip(html.replace(/<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, words) => {
  const label = strip(words);
  return href.startsWith('#') ? label : mdLink(label, absolute(decode(href)));
}));

const all = (html, re) => [...html.matchAll(re)];
function need(value, what) {
  if (!value || value.length === 0) throw new Error(`mubbie.md: found no ${what}`);
  return value;
}
const one = (html, re, what) => need(re.exec(html)?.[1], what);
const part = (html, open, close, what) => one(html, new RegExp(`${open}([\\s\\S]*?)${close}`), what);

const day = (iso, options = { month: 'short', day: 'numeric' }) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
const bullets = (rows) => rows.map((row) => `- ${row}`).join('\n');
const upper = (s) => s[0].toUpperCase() + s.slice(1);
const listed = (parts) => parts.filter(Boolean).join(', ');

// ─── The notebook ───
// Shared with the Worker, which swaps in the newest list
export const NOTEBOOK = '## My writing';
/** @param {Post[]} posts @returns {string} */
export function notebookRows(posts) {
  return bullets(posts.map((p) => {
    const minutes = Math.round(Number(p.wordcount) / 250);
    const date = new Date(p.post_date).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', year: 'numeric' });
    return listed([mdLink(squash(p.title), p.canonical_url), date, minutes > 0 && `${minutes} min read`]);
  }));
}

function raceWhen(r) {
  if (r.tba) return `${day(r.date, { month: 'short' })}, day not set yet`;
  if (!r.endDate || r.endDate === r.date) return day(r.date);
  const [from, to] = [day(r.date), day(r.endDate)];
  return from.split(' ')[0] === to.split(' ')[0] ? `${from}-${to.split(' ')[1]}` : `${from}-${to}`;
}
const race = (r) => listed([
  mdLink(r.fullName ?? r.name, r.url), raceWhen(r), r.location, r.distance ?? `${r.miles} mi`,
  r.pr && 'personal record', r.completed === false && 'didn’t run', r.note,
]);

const book = (b) => listed([b.url ? mdLink(b.title, b.url) : b.title, b.by, b.detail?.replace(/ · /g, ', '), b.reread && 'reread']);
const monthName = (month) => day(`${month}-15`, { month: 'long', year: 'numeric' });
function planMonth(m) {
  const on = (n) => day(`${m.month}-${String(n).padStart(2, '0')}`);
  return [
    `### ${monthName(m.month)}, ${m.topic}`,
    bullets([
      ...m.books.map((b) => `Book: ${book(b)}`),
      ...(m.optional ? [`Optional: ${book(m.optional)}`] : []),
      ...m.papers.map((p) => `Paper: ${book(p)}`),
      ...(m.essay ? [`Essay: ${m.essay.title}, ${on(m.essay.day)}`] : []),
      ...m.posts.map((p) => `Short post: ${p.title}, ${on(p.day)}`),
      ...(m.spares.length ? [`Spare ideas: ${m.spares.join('; ')}`] : []),
    ]),
  ].join('\n');
}

// These have a link worth following. A book, a movie or an album is easy to find by its name.
const LINKED = ['podcasts', 'videos', 'articles', 'apps', 'websites', 'things'];
const YEARS = ['film', 'tv', 'doc', 'game'];
const favorite = (shelf) => (it) => {
  const title = LINKED.includes(shelf.key) || it.list ? mdLink(it.title, it.url) : it.title;
  return listed([YEARS.includes(shelf.kind) && /^\d{4}/.test(it.by ?? '') ? `${title} (${it.by})` : listed([title, it.by]), it.note]);
};
const shelf = (s) => `### ${s.label}\n${bullets(s.items.map(favorite(s)))}`;

function place(p) {
  if (p.stops) return `${p.name}. ${p.subtitle}. Stops at ${p.stops.slice(1, -1).map((s) => s.name).join(', ')}`;
  if (p.towns) return `${p.name}. ${p.towns.map((t) => `${t.name} (${t.theme})`).join(', ')}`;
  return listed([p.name, p.bikeMiles && `${p.bikeMiles} miles by bike`, p.note && (p.song ? `${p.note} (${mdLink(p.song.title, p.song.url)} by ${p.song.artist})` : p.note)]);
}

// One way to link up: its words, the small facts on its card, and where its buttons go
function wayToLinkUp(html, id) {
  const copy = part(html, '<div class="copy">', '</div>', `words for ${id}`);
  const facts = Object.fromEntries(all(html, /<dt[^>]*>([\s\S]*?)<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/g).map(([, dt, dd]) => [strip(dt).toLowerCase(), strip(dd)]));
  const lifts = all(html, /<p[^>]*>([^<]*)<em[^>]*>[\s\S]*?<\/em><\/p>\s*<span[^>]*>([^<]*)<\/span>/g).map(([, name, sets]) => `${strip(name).replace(/^(Squat|Walking)/, (w) => w.toLowerCase())} ${strip(sets)}`);
  const go = all(part(html, '<div class="go">', '</article>', `buttons for ${id}`), /<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)
    .map(([, href, label]) => mdLink(upper(strip(label).replace(/^Or /, '')), INVITE.test(href) ? `${SITE}/connect#${id}` : absolute(decode(href))));
  return [
    `### ${strip(one(copy, /<h3>([\s\S]*?)<\/h3>/, `name for ${id}`))}`,
    ...all(copy, /<p>([\s\S]*?)<\/p>/g).map(([, p]) => prose(p)),
    // The run's card only repeats its own words, so just the clinic needs a line
    facts.first ? `${upper(facts.first)} first, then ${facts.then}. It’s ${facts.cost}.` : '',
    lifts.length ? `A leg day is ${lifts.slice(0, -1).join(', ')} and ${lifts.at(-1)}.` : '',
    bullets(need(go, `links for ${id}`)),
  ].filter(Boolean).join('\n\n');
}

const WAYS = ['race', 'run', 'lift', 'soccer', 'dance', 'build', 'write', 'talk'];

export function aboutText({ pages, data, posts, playlist, mine }) {
  const { home, connect, lena } = pages;

  const intro = one(home.replace(/<button class="star"[\s\S]*?<\/button>/, ''), /(Engineer at[\s\S]*?Hiring\?[\s\S]*?)<\/p>/, 'intro').split(/<\/p>|<span>/)
    .map((line) => prose(line)).filter(Boolean);
  const contacts = need(all(home, /<a class="connect-link" href="([^"]+)"[^>]*>([^<]+)<\/a>/g), 'contact links')
    .map(([, href, label]) => (href.startsWith('mailto:') ? `Email: ${label}` : `${label}: ${decode(href)}`));

  const projects = need(part(home, '<section id="projects"', '<div class="outlinks">', 'projects').split('project-card').slice(1), 'projects').map((row) => {
    const [link, ...more] = all(`href="${row}`, /href="((?:https:|\/)[^"]+)"/g).map(([, href]) => absolute(href));
    const at = row.startsWith('"') && !link ? '' : link;
    return [
      `### ${strip(one(row, /<h3[^>]*>\s*(?:<a[^>]*>)?([^<]+)/, 'project name'))}`,
      strip(one(row, /<p>([\s\S]*?)<\/p>/, 'project line')), '',
      need(at, 'project link'),
      ...more.filter((href) => href.includes('.mubbie.dev')).map((href) => `Docs: ${href}`),
    ].join('\n');
  });

  const lenaMain = part(lena, '<main', '</main>', 'Lena page');
  const lenaLead = all(one(lenaMain, /<h1>[\s\S]*?<\/h1>([\s\S]*?)<\/div>/, 'Lena intro'), /<p[^>]*>([\s\S]*?)<\/p>/g).map(([, p]) => prose(p));
  const lenaParts = need(all(lenaMain, /<h2[^>]*>([\s\S]*?)<\/h2>\s*<p[^>]*>([\s\S]*?)<\/p>/g), 'Lena sections')
    .slice(0, -1).map(([, h2, p]) => `### ${strip(h2)}\n\n${prose(p)}`);

  const lenaLinks = need(all(lenaMain, /<a\b[^>]*href="(https:\/\/(?:lena|short\.lena)\.africa\/?(?:changelog|request-demo)?)"[^>]*>([\s\S]*?)<\/a>/g).slice(1), 'Lena links')
    .map(([, href, label]) => mdLink(strip(label), href));

  const ways = WAYS.map((id) => wayToLinkUp(one(connect, new RegExp(`id="${id}"([\\s\\S]*?</article>)`), `way to link up "${id}"`), id));

  const lately = data.currently.map((x) => {
    // Anyone with the link can edit the planning sheet, so only its name goes here
    const open = x.url && !x.url.startsWith('https://docs.google.com/');
    const before = (x.was ?? []).map((w) => `${w.value} (${upper(w.when)})`).join(', ');
    return `${upper(x.label)}: ${open ? mdLink(x.value, x.url) : x.value}${before ? `. Before that, ${before}` : ''}`;
  });

  const groups = data.places.groups.map((g) => {
    const names = data.places.places.filter((p) => p.group === g.id);
    return `### ${g.title}\n${bullets(names.map(place))}`;
  });

  const sections = [
    ['## Contact', bullets([...contacts, `Résumé: ${SITE}/resume`, 'Book a 30-minute call: https://cal.com/mubbie/30min'])],
    ['## Things I make', projects.join('\n\n')],
    ['## More about Lena', [...lenaLead, ...lenaParts, bullets([mdLink('See it on my site', `${SITE}/lena`), ...lenaLinks])].join('\n\n')],
    [NOTEBOOK, `I write about software, training, and anything that makes me curious. My essays are at https://notebook.mubbie.dev, and Lena’s blog is at https://lena.africa/now\n\n${posts?.length ? notebookRows(posts) : ''}`.trim()],
    ['## Lately', bullets(lately)],
    ['## Ways to link up', [
      strip(one(connect, /<h1[\s\S]*?<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/, 'link up intro')), ...ways,
      `### Seattle Hangouters\n\nWant more friends in Seattle? Join us for the next game night.\n\n- ${mdLink('Join on WhatsApp', `${SITE}/#connect`)}`,
    ].join('\n\n')],
    ['## My 2027 races', bullets(data.races2027.map(race))],
    ['## My 2026 races', bullets(data.races.map(race))],
    ['## The bucket list', data.bucketlist.map((x) => `- [${x.done ? 'x' : ' '}] ${x.item}${x.note ? ` (${x.note})` : ''}`).join('\n')],
    ['## What I’m reading and writing', [
      ...data.plan.months.map(planMonth),
      ...Object.entries(data.plan.extras).map(([name, ideas]) => `### ${name === 'Later' ? 'Ideas for later' : `${name} ideas`}\n${bullets(ideas)}`),
    ].join('\n\n')],
    ['## Places to go', groups.join('\n\n')],
    ['## My favorite tools', bullets(data.uses.map((t) => listed([mdLink(t.name, t.url), t.note])))],
    ['## My favorite things', [
      `### On repeat\n- ${mdLink('Songs I can’t get enough of right now', `https://open.spotify.com/playlist/${need(playlist, 'playlist')}`)}`,
      ...data.favorites.favorites.map(shelf),
    ].join('\n\n')],
    ['## My list', ['What I want to read, watch and play next.', ...data.favorites.list.map(shelf)].join('\n\n')],
  ];

  return `${[
    '# Mubbie Idoko',
    intro.join('\n'),
    `This is ${SITE} in plain text, made from the same data as the site. ${need(mine, 'disclaimer')}`,
    `On this page: ${sections.map(([title]) => title.slice(3)).join(', ')}.`,
    ...sections.map(([title, body]) => `${title}\n\n${body}`),
  ].join('\n\n')}\n`;
}
