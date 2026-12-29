// The site people download from the maker on /steal: one HTML file made from their answers.
// Every word they type is escaped, and a link only counts if it goes to a web page or an email.

// Each reads at 4.5:1 or better on its own paper, light and dark
export const COLORS = {
  green: ['#137a38', '#4ade80'], blue: ['#1d4ed8', '#8ab4ff'], clay: ['#a8400c', '#ff9d5c'],
  plum: ['#8a2468', '#f29ad0'], teal: ['#0f6666', '#4fd1c5'], ink: ['#262626', '#ededed'],
};
export const LETTERS = {
  plain: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  bookish: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  typed: 'ui-monospace, "SF Mono", Menlo, "Cascadia Code", Consolas, monospace',
};
export const VIEWS = ['mountains', 'city', 'sea', 'fields', 'desert', 'hills'];

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lines = (text = '') => text.split('\n').map((l) => l.trim()).filter(Boolean);
const NAMES = { 'github.com': 'GitHub', 'linkedin.com': 'LinkedIn', 'instagram.com': 'Instagram', 'x.com': 'X', 'twitter.com': 'X', 'strava.com': 'Strava', 'youtube.com': 'YouTube', 'tiktok.com': 'TikTok', 'threads.net': 'Threads', 'threads.com': 'Threads', 'bsky.app': 'Bluesky', 'goodreads.com': 'Goodreads', 'letterboxd.com': 'Letterboxd', 'open.spotify.com': 'Spotify', 'behance.net': 'Behance', 'dribbble.com': 'Dribbble', 'medium.com': 'Medium' };

// "me@home.com", "github.com/ada" or a full address → a link with a name. Anything else → null
export function toLink(text) {
  const raw = text.trim();
  if (/^(mailto:)?[^\s@/:?&]+@[^\s@/:?&]+\.[a-z]{2,}$/i.test(raw)) { const mail = raw.replace(/^mailto:/i, ''); return { href: `mailto:${mail}`, name: mail }; }
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol) || !/\.[a-z]{2,}$/i.test(url.hostname) || url.username) return null;
    const host = url.hostname.replace(/^www\./, '');
    return { href: url.href, name: NAMES[host] ?? (/\.substack\.com$/.test(host) ? 'Substack' : host) };
  } catch { return null; }
}

// "Tomato journal, what I grew this year, tomatoes.com" → its name, a line about it, and where it goes
export function toThing(line) {
  const parts = line.split(/\s*,\s*/).filter(Boolean), link = parts.length > 1 ? toLink(parts.at(-1)) : null;
  const said = link ? parts.slice(0, -1) : parts;
  return { name: said[0] ?? '', about: said.slice(1).join(', '), href: link?.href ?? null };
}

export const greetings = (a) => { const all = (a.hellos ?? '').split(',').map((w) => w.trim()).filter(Boolean); return all.length ? all : ['Hey']; };

const CSS = (a) => {
  const [light, dark] = COLORS[a.color] ?? COLORS.green;
  return `
  /* Colors. The first set is for light screens, the second for dark ones */
  :root {
    color-scheme: light dark;
    --accent: ${light};
    --paper: color-mix(in srgb, var(--accent) 3%, #fff);
    --ink: #1c1c1c;
    --soft: #595959;
    --line: color-mix(in srgb, var(--ink) 16%, var(--paper));
    --letters: ${LETTERS[a.letters] ?? LETTERS.plain};
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --accent: ${dark};
      --paper: color-mix(in srgb, var(--accent) 4%, #0b0b0c);
      --ink: #ececec;
      --soft: #a9a9a9;
    }
  }
  * { box-sizing: border-box; }
  body { display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; margin: 0; overflow-x: hidden; background: var(--paper); color: var(--ink); font: 1.0625rem/1.55 var(--letters); -webkit-text-size-adjust: 100%; }
  main { width: min(100% - 2.5rem, 40rem); margin: 0 auto; padding: clamp(2.5rem, 9vw, 6rem) 0 3rem; }
  header { display: flex; flex-wrap: wrap-reverse; align-items: center; justify-content: space-between; gap: 1.75rem 2rem; }
  header > div { flex: 1 1 17rem; min-width: 0; }
  h1, h2, h3, p, ul { margin: 0; padding: 0; overflow-wrap: anywhere; }
  h1 { font-size: clamp(2.25rem, 8vw, 3.375rem); font-weight: 650; line-height: 1.08; letter-spacing: -0.02em; text-wrap: balance; }
  .hello { display: block; padding: 0; border: 0; background: none; color: var(--accent); font: inherit; letter-spacing: inherit; text-align: left; cursor: pointer; touch-action: manipulation; }
  .intro { margin-top: 1.125rem; font-size: 1.1875rem; text-wrap: pretty; }
  .intro + .intro { margin-top: 0.375rem; color: var(--soft); }
  .me { width: clamp(7.5rem, 30vw, 11rem); height: auto; aspect-ratio: 4 / 5; object-fit: cover; border: 0.5rem solid #fff; border-radius: 0.125rem; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.07), 0 0.75rem 1.75rem -0.75rem rgb(0 0 0 / 0.4); rotate: 2.5deg; }
  section { margin-top: 3.25rem; }
  h2 { margin-bottom: 0.5rem; color: var(--accent); font-size: 1rem; font-weight: 600; }
  ul { list-style: none; }
  .things li { border-bottom: 1px solid var(--line); }
  .things li > * { display: block; padding: 0.875rem 0; color: inherit; text-decoration: none; }
  h3 { font-size: 1.1875rem; font-weight: 600; line-height: 1.35; }
  .things a h3 { text-decoration: underline; text-decoration-color: var(--accent); text-decoration-thickness: 2px; text-underline-offset: 0.25em; }
  .things p { color: var(--soft); }
  .lately li { padding: 0.1875rem 0; }
  .find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-top: 2.75rem; }
  .find a { display: inline-flex; align-items: center; min-height: 2.75rem; color: var(--ink); text-decoration-color: var(--accent); text-decoration-thickness: 2px; text-underline-offset: 0.25em; overflow-wrap: anywhere; }
  a:hover, a:hover h3 { color: var(--accent); }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 0.25rem; border-radius: 0.125rem; }
  footer { margin-top: 2.25rem; color: var(--soft); font-size: 0.9375rem; }
  .view { display: block; align-self: center; flex: none; height: 24rem; margin-top: auto; image-rendering: pixelated; touch-action: manipulation; }
  @media (max-width: 699px) { .view { height: 18rem; } }
`;
};

// The page itself. sample fills the gaps while someone is still answering
export function bodyOf(a, { sample = false } = {}) {
  const or = (value, words) => value?.trim() || (sample ? words : '');
  const name = or(a.name, 'your name'), hellos = greetings(a), things = lines(a.things).slice(0, 12).map(toThing), lately = lines(a.lately).slice(0, 12), links = lines(a.links).map(toLink).filter(Boolean).slice(0, 12);
  if (sample && !things.length) things.push({ name: 'Something you made', about: 'and a line about it', href: null });
  const place = a.city?.trim();
  const out = ['<main>', '  <header>', '    <div>',
    `      <h1>${hellos.length > 1 ? `<button class="hello" type="button" data-ways="${esc(hellos.join('|'))}">${esc(hellos[0])}</button>` : `<span class="hello">${esc(hellos[0])}</span>`} I’m ${esc(name)}</h1>`];
  const work = or(a.work, 'What you do goes here.'), off = or(a.off, 'And who you are after hours.');
  if (work) out.push(`      <p class="intro">${esc(work)}</p>`);
  if (off) out.push(`      <p class="intro">${esc(off)}</p>`);
  out.push('    </div>');
  if (a.photo) out.push(`    <img class="me" src="${esc(a.photo)}" alt="${esc(name)}" width="480" height="600">`);
  out.push('  </header>');
  if (things.length) {
    out.push('', '  <section>', '    <h2>Things I make</h2>', '    <ul class="things">');
    for (const t of things) { const words = `<h3>${esc(t.name)}</h3>${t.about ? `<p>${esc(t.about)}</p>` : ''}`; out.push(`      <li>${t.href ? `<a href="${esc(t.href)}">${words}</a>` : `<div>${words}</div>`}</li>`); }
    out.push('    </ul>', '  </section>');
  }
  if (lately.length) out.push('', '  <section>', '    <h2>Lately</h2>', '    <ul class="lately">', ...lately.map((l) => `      <li>${esc(l)}</li>`), '    </ul>', '  </section>');
  if (links.length) out.push('', '  <nav class="find" aria-label="Find me">', ...links.map((l) => `    <a href="${esc(l.href)}">${esc(l.name)}</a>`), '  </nav>');
  if (place) out.push('', `  <footer>It’s <time>now</time> in ${esc(place)}</footer>`);
  out.push('</main>', '', '<!-- The view at the bottom. It follows the time where you are -->', '<canvas class="view" aria-hidden="true"></canvas>');
  return out.join('\n');
}
export const headOf = (a) => CSS(a);

// The whole file. live is the text of starter-live.js, so the script can be read and changed too
export function siteOf(a, live) {
  const name = a.name.trim(), about = [a.work, a.off].map((t) => t?.trim()).filter(Boolean).join(' ');
  const mark = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${(COLORS[a.color] ?? COLORS.green)[0]}"/><text x="16" y="23" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="20" fill="#fff">${esc([...name][0].toUpperCase())}</text></svg>`)}`;
  return `<!DOCTYPE html>
<html lang="en">
<!--
  Your website. It's this one file, and it's yours to change.
  Open it in any text editor. The words are near the middle, between <main> and </main>.
  Started at https://mubbie.dev/steal, which also says how to put it online.
-->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<meta name="description" content="${esc(about || name)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(about || name)}">
<link rel="icon" href="${esc(mark)}">
<style>${CSS(a)}</style>
</head>
<body data-view="${esc(VIEWS.includes(a.view) ? a.view : 'hills')}" data-zone="${esc(a.zone ?? '')}">
${bodyOf(a)}

<script>
${live.replace('export function start', 'function start').replaceAll('</script', '<\\/script').trim()}
start(document);
</script>
</body>
</html>
`;
}
