// Fills in covers and links for public/data/favorites.json.
//
//   npm run favorites            fetch whatever is missing
//   npm run favorites -- --force refetch every cover and link
//
// Add an item by adding one line to the data file, then run this. It looks up a
// cover and a link for anything without them, saves the cover as a small webp in
// public/img/favorites/, and writes "img" and "url" back into that line. Set either
// by hand to override the lookup; the script never touches values that are already
// there (without --force). To pick a cover yourself, paste an image address as "img"
// and run it again. Anything without a cover still shows, as a title card.
//
// Where things come from:
//   books        cover: Apple Books, then Open Library   link: Goodreads
//   films        cover: Letterboxd, then Wikipedia      link: Letterboxd
//   TV, docs     cover: TVmaze, then Letterboxd         link: Letterboxd, else IMDb
//   games        cover: Steam, then Wikipedia           link: official site (https), then Steam
//   albums/songs cover: Apple Music                     link: Spotify (via Wikidata, then
//                                                        MusicBrainz, else a Spotify search)
//   podcasts     cover: Apple Podcasts                  link: set by hand
//   apps         icon: App Store                        link: set by hand
//   videos       YouTube thumbnail                      link: set by hand
//   articles, sites the page’s og:image                 link: set by hand
// "wiki" on an item names its Wikipedia page, for titles that are ambiguous.
// "list" marks a link to a whole list ("100", "best books of the century", "NYT"): it
// gets a drawn card instead of a cover, so it is skipped here.

import { readFile, writeFile, mkdir, access, readdir, unlink } from 'node:fs/promises';
import sharp from 'sharp';

const ROOT = new URL('../public/', import.meta.url);
const DATA = new URL('data/favorites.json', ROOT);
const PLAN = new URL('data/plan.json', ROOT);
const OUT = new URL('img/favorites/', ROOT);
const FORCE = process.argv.includes('--force');
// A plain client name; nothing that identifies the site or its owner
const UA = 'favorites-cover-fetcher/1.0';

// How each kind is drawn: tall posters and book covers, square album art, app icons,
// and wide thumbnails for videos and articles. Sizes are 2x the largest display size.
const SHAPE = {
  book: 'tall', film: 'tall', tv: 'tall', doc: 'tall', game: 'tall',
  album: 'square', song: 'square', podcast: 'square', thing: 'square', app: 'icon',
  video: 'wide', article: 'wide', site: 'wide',
};
const SIZE = { tall: [320, 480], square: [340, 340], icon: [184, 184], wide: [520, 292] };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[’'‘]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
export const slug = (s) => norm(s).replace(/ /g, '-').slice(0, 60);

async function get(url, as = 'json', tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, accept: as === 'json' ? 'application/json' : '*/*' }, redirect: 'follow' });
      if (res.status === 429 || res.status >= 500) {
        // Rate limited: wait as long as asked (or a while), then try again
        const wait = Number(res.headers.get('retry-after')) || 5 * (i + 1);
        if (i < tries - 1) { await sleep(Math.min(wait, 60) * 1000); continue; }
        throw new Error(`HTTP ${res.status}`);
      }
      if (!res.ok) return null;
      if (as === 'json') return await res.json();
      if (as === 'text') return await res.text();
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i === tries - 1) { console.warn(`  ! ${url.slice(0, 90)}: ${e.message}`); return null; }
      await sleep(2000 * (i + 1));
    }
  }
}

// ---- Apple (iTunes Search API): books, albums, songs, podcasts, apps ----
const ITUNES = { book: 'ebook', album: 'album', song: 'song', podcast: 'podcast', app: 'software' };
async function itunes(item, kind) {
  const entity = ITUNES[kind];
  const media = { ebook: 'ebook', album: 'music', song: 'music', podcast: 'podcast', software: 'software' }[entity];
  const term = kind === 'app' || kind === 'podcast' ? item.title : `${item.title} ${item.by ?? ''}`;
  const q = new URLSearchParams({ term, media, entity, limit: '10', country: 'us' });
  const res = await get(`https://itunes.apple.com/search?${q}`);
  await sleep(400);
  const hits = res?.results ?? [];
  const name = (h) => h.trackName ?? h.collectionName ?? '';
  const t = norm(item.title);
  const by = norm(item.by ?? '').split(' ')[0];
  const ok = (h) => {
    const n = norm(name(h).replace(/\s*[([].*?[)\]]/g, ''));
    const titleOk = n === t || n.startsWith(t) || t.startsWith(n);
    const byOk = !by || kind === 'app' || kind === 'podcast' || norm(h.artistName ?? '').includes(by);
    return titleOk && byOk;
  };
  let hit = hits.find(ok);
  // Search can bury a smaller artist's album; their own catalog won't
  if (!hit && kind === 'album' && item.by && !/various/i.test(item.by)) {
    const who = await get(`https://itunes.apple.com/search?${new URLSearchParams({ term: item.by.split(/ and |,/)[0], entity: 'musicArtist', limit: '1' })}`);
    const id = who?.results?.[0]?.artistId;
    const cat = id ? await get(`https://itunes.apple.com/lookup?id=${id}&entity=album&limit=200`) : null;
    await sleep(400);
    hit = (cat?.results ?? []).slice(1).find(ok);
  }
  const art = hit?.artworkUrl100 ?? hit?.artworkUrl512;
  return art ? art.replace(/\/\d+x\d+bb\./, '/600x600bb.') : null;
}

// ---- Goodreads: the search box's autocomplete, matched on author, most-rated edition ----
async function goodreads(item) {
  const res = await get(`https://www.goodreads.com/book/auto_complete?${new URLSearchParams({ format: 'json', q: item.title })}`);
  await sleep(800);
  const last = norm(item.by ?? '').split(' and ')[0].split(' ').pop();
  const t = norm(item.title);
  const hits = (res ?? []).filter((x) => norm(x.bookTitleBare ?? x.title).startsWith(t)
    && !/summary|workbook|study guide/i.test(x.title) && (!last || norm(x.author?.name ?? '').includes(last)));
  hits.sort((a, b) => b.ratingsCount - a.ratingsCount);
  return hits[0] ? `https://www.goodreads.com/book/show/${hits[0].bookId}` : null;
}

// ---- Open Library: a cover when Apple has none, and a Goodreads fallback ----
async function openLibrary(item) {
  const q = new URLSearchParams({ title: item.title, fields: 'title,cover_i,id_goodreads', limit: '5' });
  if (item.by) q.set('author', item.by.split(/ and |,/)[0]);
  const res = await get(`https://openlibrary.org/search.json?${q}`);
  await sleep(500);
  const docs = res?.docs ?? [];
  const d = docs.find((x) => x.id_goodreads?.length) ?? docs[0];
  return {
    url: d?.id_goodreads?.[0] ? `https://www.goodreads.com/book/show/${d.id_goodreads[0]}` : null,
    img: docs.find((x) => x.cover_i) ? `https://covers.openlibrary.org/b/id/${docs.find((x) => x.cover_i).cover_i}-L.jpg` : null,
  };
}

// ---- Wikipedia + Wikidata, in batches: posters, box art, and the IDs links come from ----
async function wikiBatch(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 40) {
    const chunk = titles.slice(i, i + 40);
    const q = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', redirects: '1',
      prop: 'pageprops', ppprop: 'wikibase_item|page_image|page_image_free',
      titles: chunk.join('|'),
    });
    const res = await get(`https://en.wikipedia.org/w/api.php?${q}`);
    await sleep(1000);
    if (!res?.query) continue;
    // Map what was asked for to the page it landed on, through normalization and redirects
    const hop = new Map();
    for (const n of res.query.normalized ?? []) hop.set(n.from, n.to);
    for (const r of res.query.redirects ?? []) hop.set(r.from, r.to);
    const pages = new Map(res.query.pages.map((p) => [p.title, p]));
    for (const t of chunk) {
      let k = t; for (let j = 0; j < 3 && hop.has(k); j++) k = hop.get(k);
      const p = pages.get(k);
      if (!p || p.missing) { console.warn(`  ? no Wikipedia page: ${t}`); continue; }
      // page_image includes non-free posters and covers, which pageimages leaves out
      const file = p.pageprops?.page_image ?? p.pageprops?.page_image_free ?? null;
      out.set(t, { page: p.title, file, img: null, qid: p.pageprops?.wikibase_item ?? null });
    }
  }
  const files = [...new Set([...out.values()].map((v) => v.file).filter(Boolean))];
  const urls = new Map();
  for (let i = 0; i < files.length; i += 40) {
    const q = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '640',
      titles: files.slice(i, i + 40).map((f) => `File:${f}`).join('|'),
    });
    const res = await get(`https://en.wikipedia.org/w/api.php?${q}`);
    await sleep(1000);
    const hop = new Map((res?.query?.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of res?.query?.pages ?? []) {
      const info = p.imageinfo?.[0];
      const name = (hop.get(p.title) ?? p.title).replace(/^File:/, '');
      if (info) urls.set(name, info.thumburl ?? info.url);
    }
  }
  for (const v of out.values()) v.img = v.file ? urls.get(v.file) ?? urls.get(v.file.replace(/_/g, ' ')) ?? null : null;
  const qids = [...new Set([...out.values()].map((v) => v.qid).filter(Boolean))];
  const claims = new Map();
  for (let i = 0; i < qids.length; i += 50) {
    const q = new URLSearchParams({ action: 'wbgetentities', format: 'json', props: 'claims', ids: qids.slice(i, i + 50).join('|') });
    const res = await get(`https://www.wikidata.org/w/api.php?${q}`);
    await sleep(3000);
    for (const [id, e] of Object.entries(res?.entities ?? {})) {
      const val = (p) => e.claims?.[p]?.find((c) => c.rank !== 'deprecated')?.mainsnak?.datavalue?.value ?? null;
      claims.set(id, {
        letterboxd: val('P6127'), imdb: val('P345'), site: val('P856'), steam: val('P1733'),
        spotifyAlbum: val('P2205'), spotifyTrack: val('P2207'),
      });
    }
  }
  for (const v of out.values()) v.ids = claims.get(v.qid) ?? {};
  return out;
}

// ---- Albums: find the Wikipedia page ("X (Artist album)", "X (album)", "X") whose short
// description says it's an album by this artist, so Wikidata can give the Spotify link ----
async function findAlbumPages(items) {
  const tries = items.map((it) => {
    const title = it.title.replace(/\s*\((?:original motion picture soundtrack|deluxe.*?)\)/i, '');
    return { it, cands: [`${title} (${it.by} album)`, `${title} (album)`, `${title} (soundtrack)`, title] };
  });
  const all = [...new Set(tries.flatMap((t) => t.cands))];
  const desc = new Map();
  for (let i = 0; i < all.length; i += 40) {
    const chunk = all.slice(i, i + 40);
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageprops', ppprop: 'wikibase-shortdesc', titles: chunk.join('|') });
    const res = await get(`https://en.wikipedia.org/w/api.php?${q}`);
    await sleep(1000);
    const hop = new Map();
    for (const n of res?.query?.normalized ?? []) hop.set(n.from, n.to);
    for (const r of res?.query?.redirects ?? []) hop.set(r.from, r.to);
    const pages = new Map((res?.query?.pages ?? []).map((p) => [p.title, p]));
    for (const t of chunk) {
      let k = t; for (let j = 0; j < 3 && hop.has(k); j++) k = hop.get(k);
      const p = pages.get(k);
      if (p && !p.missing) desc.set(t, { page: p.title, desc: p.pageprops?.['wikibase-shortdesc'] ?? '' });
    }
  }
  for (const { it, cands } of tries) {
    const who = norm(it.by ?? '').split(' and ')[0].split(' ').filter((w) => w.length > 2).pop() ?? '';
    const hit = cands.map((c) => desc.get(c)).find((d) => d && /album|soundtrack|mixtape|\bep\b|score/i.test(d.desc)
      && (/various/i.test(it.by ?? '') ? /soundtrack|score/i.test(d.desc) : norm(d.desc).includes(who)));
    if (hit) it.wiki = hit.page;
  }
}

// ---- MusicBrainz: releases list their Spotify pages, for albums Wikidata doesn't link ----
async function musicbrainzSpotify(item) {
  const title = item.title.replace(/\s*\((?:original motion picture soundtrack|deluxe.*?|legacy.*?)\)/i, '');
  const artist = /various/i.test(item.by ?? '') ? '' : ` AND artist:"${(item.by ?? '').split(/ and |,/)[0].replace(/"/g, '')}"`;
  const q = `releasegroup:"${title.replace(/"/g, '')}"${artist}`;
  const res = await get(`https://musicbrainz.org/ws/2/release-group/?${new URLSearchParams({ query: q, fmt: 'json', limit: '5' })}`);
  await sleep(1100);
  const t = norm(title);
  const rg = (res?.['release-groups'] ?? []).find((g) => norm(g.title) === t && g.score >= 80);
  if (!rg) return null;
  const rel = await get(`https://musicbrainz.org/ws/2/release?${new URLSearchParams({ 'release-group': rg.id, inc: 'url-rels', fmt: 'json', limit: '25' })}`);
  await sleep(1100);
  for (const r of rel?.releases ?? []) {
    const hit = (r.relations ?? []).map((x) => x.url?.resource).find((u) => /^https:\/\/open\.spotify\.com\/album\//.test(u ?? ''));
    if (hit) return hit;
  }
  return null;
}

// ---- Steam: clean portrait library art for PC games ----
async function steam(item) {
  const q = new URLSearchParams({ term: item.title, cc: 'us', l: 'en' });
  const res = await get(`https://store.steampowered.com/api/storesearch/?${q}`);
  await sleep(400);
  const t = norm(item.title);
  const hit = res?.items?.find((x) => norm(x.name) === t);
  if (!hit) return null;
  const img = `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${hit.id}/library_600x900.jpg`;
  const head = await fetch(img, { method: 'HEAD', headers: { 'user-agent': UA } }).catch(() => null);
  return { id: hit.id, img: head?.ok ? img : null, url: `https://store.steampowered.com/app/${hit.id}/` };
}

// ---- TVmaze: proper posters for TV shows and docuseries (Wikipedia often has a title card) ----
async function tvmaze(item) {
  const res = await get(`https://api.tvmaze.com/search/shows?${new URLSearchParams({ q: item.title })}`);
  await sleep(600);
  const t = norm(item.title);
  const year = /^\d{4}$/.test(item.by ?? '') ? item.by : null;
  const hit = (res ?? []).map((r) => r.show).find((s) => norm(s.name) === t && (!year || s.premiered?.startsWith(year)));
  if (!hit) return null;
  return { img: hit.image?.original ?? null, imdb: hit.externals?.imdb ?? null };
}

// ---- Letterboxd: every film page carries a clean 2:3 poster in its structured data ----
async function letterboxdPoster(url) {
  if (!/^https:\/\/letterboxd\.com\/film\//.test(url ?? '')) return null;
  const html = await get(url, 'text');
  await sleep(800);
  return html?.match(/"image":"(https:\/\/a\.ltrbxd\.com\/resized\/(?:film-poster|sm\/upload)\/[^"]+)"/)?.[1] ?? null;
}

// ---- og:image for articles ----
async function ogImage(url) {
  const html = await get(url, 'text');
  if (!html) return null;
  const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i);
  const src = m?.[0].match(/content=["']([^"']+)/i)?.[1];
  return src ? new URL(src, url).href : null;
}

const ytId = (url) => url?.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
const spotifySearch = (item) => `https://open.spotify.com/search/${encodeURIComponent(`${item.title} ${item.by ?? ''}`.trim())}`;
const goodreadsSearch = (item) => `https://www.goodreads.com/search?q=${encodeURIComponent(`${item.title} ${item.by ?? ''}`.trim())}`;

// Where an item links to, given what Wikidata knows about it
function linkFor(kind, item, w) {
  const ids = w?.ids ?? {};
  const wiki = w ? `https://en.wikipedia.org/wiki/${encodeURIComponent(w.page.replace(/ /g, '_'))}` : null;
  const imdb = ids.imdb ? `https://www.imdb.com/title/${ids.imdb}/` : null;
  const lb = ids.letterboxd ? `https://letterboxd.com/film/${ids.letterboxd}/` : null;
  if (kind === 'film') return lb ?? imdb ?? wiki;
  if (kind === 'doc') return lb ?? imdb ?? wiki;
  if (kind === 'tv') return imdb ?? wiki;
  if (kind === 'game') return (ids.steam ? `https://store.steampowered.com/app/${ids.steam}/` : null) ?? wiki;
  if (kind === 'album') return ids.spotifyAlbum ? `https://open.spotify.com/album/${ids.spotifyAlbum}` : spotifySearch(item);
  if (kind === 'song') return ids.spotifyTrack ? `https://open.spotify.com/track/${ids.spotifyTrack}` : spotifySearch(item);
  return wiki;
}

async function save(src, file, shape, thing = false) {
  const buf = await get(src, 'buffer');
  if (!buf || buf.length < 1000) return false;
  const [w, h] = SIZE[shape];
  // Tall covers keep their own proportions (books vary); the page crops them to 2:3
  const img = sharp(buf).rotate();
  // A product cut out on a transparent background (a keyboard, a Steam Deck) would
  // lose its ends to a square crop, so it sits whole on white, like a shop photo
  if (thing && (await img.metadata()).hasAlpha) {
    const pad = Math.round(w * 0.08);
    const fit = img.trim().resize({ width: w - 2 * pad, height: h - 2 * pad, fit: 'contain', background: '#fff' })
      .flatten({ background: '#fff' }).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#fff' });
    await writeFile(new URL(file, OUT), await fit.webp({ quality: 80, effort: 6 }).toBuffer());
    return true;
  }
  // A square or see-through logo would lose its edges to a wide crop, so it sits whole on its own background
  const { width, height, hasAlpha } = await img.metadata();
  if (shape === 'wide' && (hasAlpha || width / height < 1.45)) {
    const { data } = await sharp(buf).rotate().flatten({ background: '#fff' }).extract({ left: 2, top: 2, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const background = { r: data[0], g: data[1], b: data[2] };
    const logo = await img.flatten({ background }).trim({ background, threshold: 12 }).resize({ width: Math.round(w * 0.7), height: Math.round(h * 0.7), fit: 'inside' }).toBuffer();
    const board = sharp({ create: { width: w, height: h, channels: 3, background } }).composite([{ input: logo }]);
    await writeFile(new URL(file, OUT), await board.webp({ quality: 80, effort: 6 }).toBuffer());
    return true;
  }
  const out = shape === 'tall'
    ? img.resize({ width: w, height: h, fit: 'outside', withoutEnlargement: true })
    // Product photos are composed around the product, so crop from the middle
    : img.resize({ width: w, height: h, fit: 'cover', position: thing ? 'centre' : 'attention', withoutEnlargement: true });
  await writeFile(new URL(file, OUT), await out.webp({ quality: 74, effort: 6 }).toBuffer());
  return true;
}

const exists = (u) => access(u).then(() => true, () => false);

async function main() {
  const text = await readFile(DATA, 'utf8');
  const data = JSON.parse(text);
  await mkdir(OUT, { recursive: true });
  const shelves = [...data.favorites.map((s) => [s, 'fav']), ...data.list.map((s) => [s, 'list'])];

  const albums = shelves.filter(([s]) => s.kind === 'album').flatMap(([s]) => s.items)
    .filter((it) => !it.wiki && (FORCE || !it.url || it.url.includes('/search/')));
  if (albums.length) await findAlbumPages(albums);

  const wikiTitles = [];
  for (const [s] of shelves) for (const it of s.items) {
    const want = FORCE || !it.img || !it.url || it.url.includes('open.spotify.com/search/');
    if (want && it.wiki) wikiTitles.push(it.wiki);
  }
  const wiki = wikiTitles.length ? await wikiBatch([...new Set(wikiTitles)]) : new Map();

  let changed = 0;
  for (const [shelf, group] of shelves) {
    const kind = shelf.kind;
    const shape = SHAPE[kind];
    console.log(`${group}/${shelf.key}`);
    for (const it of shelf.items) {
      // A list (a link to someone else's list) draws its own card: nothing to look up
      if (it.list) continue;
      // Two with the same name (War Machine, 2026 and 2017): the later one adds its year
      const twin = shelf.items.find((x) => slug(x.title) === slug(it.title)) !== it;
      const file = `${group === 'list' ? 'next-' : ''}${shelf.key}-${slug(twin ? `${it.title} ${it.by}` : it.title)}.webp`;
      // An "img" that's a web address is a hand-picked cover: download it and use that
      const picked = /^https?:/.test(it.img ?? '') ? it.img : null;
      const needImg = !!picked || FORCE || !it.img || !(await exists(new URL(it.img.replace(/^\//, ''), ROOT)));
      // A Spotify search link is a placeholder: try again for the real one
      const needUrl = FORCE || !it.url || (kind === 'album' && it.url.includes('open.spotify.com/search/'));
      if (!needImg && !needUrl) continue;
      const w = it.wiki ? wiki.get(it.wiki) : null;
      let src = null, url = null;

      if (kind === 'book') {
        const ol = await openLibrary(it);
        url = (needUrl ? await goodreads(it) : null) ?? ol.url ?? goodreadsSearch(it);
        if (needImg) src = (await itunes(it, kind)) ?? ol.img;
      } else if (kind === 'game') {
        const st = needImg || !w?.ids?.site ? await steam(it) : null;
        src = st?.img ?? w?.img;
        // Old official sites on Wikidata are often plain http and long dead; Steam pages stay up
        const site = w?.ids?.site?.startsWith('https://') ? w.ids.site : null;
        url = site ?? st?.url ?? linkFor(kind, it, w);
      } else if (kind === 'album' || kind === 'song') {
        if (needImg) src = (await itunes(it, kind)) ?? w?.img;
        url = linkFor(kind, it, w);
        if (kind === 'album' && needUrl && url.includes('/search/')) url = (await musicbrainzSpotify(it)) ?? url;
      } else if (kind === 'podcast' || kind === 'app') {
        if (needImg) src = await itunes(it, kind);
      } else if (kind === 'video') {
        const id = ytId(it.url);
        if (id && needImg) {
          src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
          const ok = await fetch(src, { method: 'HEAD' }).then((r) => r.ok, () => false);
          if (!ok) src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        }
      } else if (kind === 'article' || kind === 'site') {
        if (needImg && it.url) src = await ogImage(it.url);
      } else if (kind === 'tv' || kind === 'doc') {
        const tm = await tvmaze(it);
        src = tm?.img ?? (needImg ? await letterboxdPoster(it.url ?? linkFor(kind, it, w)) : null) ?? w?.img;
        url = linkFor(kind, it, w);
        if (tm?.imdb && (!url || url.includes('wikipedia.org'))) url = `https://www.imdb.com/title/${tm.imdb}/`;
      } else {
        url = linkFor(kind, it, w);
        if (needImg) src = (await letterboxdPoster(it.url ?? url)) ?? w?.img;
      }

      if (needUrl && url) { it.url = url; changed++; }
      if (picked) src = picked;
      if (needImg && src && await save(src, file, shape, kind === 'thing')) { it.img = `/img/favorites/${file}`; changed++; }
      console.log(`  ${it.img ? '■' : '□'} ${it.title}${it.url ? '' : '  (no link)'}`);
    }
  }

  // Covers nothing points at anymore (a renamed or removed favorite) go too. /plan borrows some.
  const planned = JSON.parse(await readFile(PLAN, 'utf8')).months.flatMap((m) => m.books);
  const used = new Set([...shelves.flatMap(([s]) => s.items), ...planned].map((it) => it.img?.split('/').pop()));
  for (const f of await readdir(OUT)) {
    if (f.endsWith('.webp') && !used.has(f)) { await unlink(new URL(f, OUT)); console.log(`  - removed ${f}`); }
  }

  if (changed) {
    await writeFile(DATA, format(data));
    console.log(`\nUpdated ${changed} covers and links.`);
  } else console.log('\nNothing to fetch.');
}

// One item per line, so adding or editing a favorite is a one-line change
export function format(data) {
  const shelf = (s) => [
    `    { "key": ${JSON.stringify(s.key)}, "label": ${JSON.stringify(s.label)}, "kind": ${JSON.stringify(s.kind)}, "items": [`,
    s.items.map((it) => `      ${JSON.stringify(it)}`).join(',\n'),
    '    ]}',
  ].join('\n');
  return `{\n  "favorites": [\n${data.favorites.map(shelf).join(',\n')}\n  ],\n  "list": [\n${data.list.map(shelf).join(',\n')}\n  ]\n}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) main();
