// ─── Commands that show one piece of the site: project, read, race, favorite, places, lena ───

import { openedEssay } from '../../visit.js';
import { PROJECTS } from '../commands.js';
import { fetchJSON } from '../../dom.js';
import { postDate } from '../../util.js';
import { SEASONS, dateLabel } from '../../races.js';

// These fetch the site's own data, so like web.js's they can't feed a pipe
export const ME_NETWORK_COMMANDS = new Set(['read', 'race', 'favorite', 'places']);

const WORDS_PER_MINUTE = 250;
// Shelves by their kind, as they'd read after "one of my favorite"
const SHELF_NAMES = {
  book: 'books', film: 'movies', tv: 'TV shows', doc: 'documentaries', game: 'games',
  album: 'albums', podcast: 'podcasts', video: 'talks', article: 'articles', app: 'apps', site: 'websites', thing: 'things',
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
// "https://github.com/mubbie/gx-cli" reads as "github.com/mubbie/gx-cli"
const bare = (url) => url.replace(/^\/(?=.)/, 'mubbie.dev/').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function milesFrom(home, place) {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(place.lat - home.lat) / 2) ** 2
    + Math.cos(rad(home.lat)) * Math.cos(rad(place.lat)) * Math.sin(rad(place.lng - home.lng) / 2) ** 2;
  return Math.round(2 * 3958.7613 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// A year or "the trilogy" goes in brackets; a person goes after "by". Apps and websites list a use, not a maker.
function byline(item, kind) {
  if (!item.by || kind === 'app' || kind === 'site') return item.title;
  return /^\d{4}$|^the /.test(item.by) ? `${item.title} (${item.by})` : `${item.title}, by ${item.by}`;
}

export function meCommands({ out }) {
  return {
    project(trimmed, arg) {
      const name = arg.trim().toLowerCase();
      const names = PROJECTS.map((p) => p.name).join(', ');
      if (!name) {
        out.addLine('$', trimmed, `usage: project <name>. try one of ${names}`, true);
        return;
      }
      const p = PROJECTS.find((x) => x.name === name);
      if (!p) {
        out.addLine('$', trimmed, `project: no project called '${arg.trim()}'. try one of ${names}`, true);
        return;
      }
      out.addLine('$', trimmed, null);
      out.addOk(p.name);
      out.addLine(null, null, p.line);
      const links = [{ text: bare(p.href), href: p.href }];
      if (p.docs) links.push(' · docs at ', { text: bare(p.docs), href: p.docs });
      out.addLinks(links);
    },

    read(trimmed, arg) {
      const what = arg.trim().toLowerCase();
      if (what && what !== 'latest') {
        out.addLine('$', trimmed, 'usage: read latest', true);
        return;
      }
      out.addLine('$', trimmed, null);
      return fetchJSON('/api/posts?limit=1')
        .then(out.guard((posts) => {
          const post = Array.isArray(posts) && posts[0];
          if (!post) throw new Error('no posts');
          const link = post.canonical_url || `https://notebook.mubbie.dev/p/${encodeURIComponent(post.slug)}`;
          const minutes = Math.max(1, Math.round((post.wordcount || 0) / WORDS_PER_MINUTE));
          out.addOk(post.title);
          out.addLine(null, null, [postDate(post.post_date), `about ${minutes} min read`].filter(Boolean).join(' · '));
          out.addLinks([{ text: bare(link), href: link, opened: () => openedEssay(post.title, minutes) }]);
        }))
        .catch(out.guard(() => out.addLine(null, null, 'could not fetch the latest post. try open notebook', true)));
    },

    race(trimmed, arg) {
      const what = arg.trim().toLowerCase();
      if (what && what !== 'next') {
        out.addLine('$', trimmed, 'usage: race next', true);
        return;
      }
      out.addLine('$', trimmed, null);
      // the same "today" as the race section: Seattle's date
      const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' });
      return Promise.all(Object.values(SEASONS).map((s) => fetchJSON(s.file).catch(() => null)))
        .then(out.guard((seasons) => {
          if (seasons.every((s) => !Array.isArray(s))) throw new Error('no races');
          const next = seasons.filter(Array.isArray).flat()
            .filter((r) => r.completed === undefined && (r.endDate || r.date) >= today)
            .sort((a, b) => a.date.localeCompare(b.date))[0];
          if (!next) {
            out.addLine(null, null, 'nothing on the calendar yet. try cd races');
            return;
          }
          out.addOk(next.name);
          out.addLine(null, null, [dateLabel(next), next.location, next.distance].filter(Boolean).join(' · '));
          if (next.url) out.addLinks([{ text: bare(next.url), href: next.url }]);
        }))
        .catch(out.guard(() => out.addLine(null, null, 'could not load the races. try cd races', true)));
    },

    favorite(trimmed, arg) {
      const want = arg.trim().toLowerCase();
      out.addLine('$', trimmed, null);
      return fetchJSON('/data/favorites.json')
        .then(out.guard((data) => {
          const shelves = data.favorites.filter((s) => s.items.length);
          // "favorite movies" or "favorite movie" narrows it to one shelf
          const shelf = want
            ? shelves.find((s) => [s.key, SHELF_NAMES[s.kind]].some((n) => n && n.toLowerCase().replace(/s$/, '') === want.replace(/s$/, '')))
            : pick(shelves);
          if (!shelf) {
            const names = shelves.map((s) => s.key).join(', ');
            out.addLine(null, null, `favorite: no shelf called '${arg.trim()}'. try one of ${names}`, true);
            return;
          }
          const item = pick(shelf.items);
          out.addLine(null, null, shelf.kind === 'site' ? 'An interesting website' : `One of my favorite ${SHELF_NAMES[shelf.kind] ?? shelf.key}`);
          out.addOk(byline(item, shelf.kind));
          out.addLinks([{ text: 'the rest are on /favorites', href: `/favorites#${shelf.key}` }]);
        }))
        .catch(out.guard(() => out.addLine(null, null, 'could not load my favorites. try again in a bit.', true)));
    },

    places(trimmed, arg) {
      const what = arg.trim().toLowerCase();
      if (what && what !== 'spin') {
        out.addLine('$', trimmed, 'usage: places spin', true);
        return;
      }
      out.addLine('$', trimmed, null);
      return fetchJSON('/data/places.json')
        .then(out.guard((data) => {
          // The same places the compass on /places points at, less the road trips
          const spots = data.places.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)
            && p.group !== 'been' && p.group !== 'road-trip');
          const place = pick(spots);
          const miles = `${milesFrom(data.home, place).toLocaleString('en-US')} mi from ${data.home.city}`;
          out.addLine(null, null, `The needle stops on ${place.name}. ${place.code ? `${place.code}, ` : ''}${miles}.`);
          out.addLinks([{ text: 'see it on /places', href: `/places#${encodeURIComponent(place.id)}` }]);
        }))
        .catch(out.guard(() => out.addLine(null, null, 'could not load the places. try again in a bit.', true)));
    },

    lena(trimmed) {
      out.addLine('$', trimmed, 'Schools run on Lena, even on weak internet.');
      out.addLinks([{ text: 'see what I built', href: '/lena' }]);
    },
  };
}
