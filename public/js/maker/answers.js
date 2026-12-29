// What people type, turned into something a template can use. Nothing here trusts its input, since answers
// also come back from storage and from files people open.
import { shrug } from './questions.js';
import { TONGUES } from './tongues.js';

const NAMES = {
  'github.com': 'GitHub', 'linkedin.com': 'LinkedIn', 'instagram.com': 'Instagram', 'x.com': 'X', 'twitter.com': 'X', 'strava.com': 'Strava', 'youtube.com': 'YouTube', 'tiktok.com': 'TikTok',
  'threads.net': 'Threads', 'threads.com': 'Threads', 'bsky.app': 'Bluesky', 'goodreads.com': 'Goodreads', 'letterboxd.com': 'Letterboxd', 'open.spotify.com': 'Spotify', 'soundcloud.com': 'SoundCloud',
  'behance.net': 'Behance', 'dribbble.com': 'Dribbble', 'medium.com': 'Medium', 'scholar.google.com': 'Google Scholar', 'orcid.org': 'ORCID', 'facebook.com': 'Facebook', 'pinterest.com': 'Pinterest',
  'etsy.com': 'Etsy', 'twitch.tv': 'Twitch', 'gitlab.com': 'GitLab', 'codepen.io': 'CodePen', 'figma.com': 'Figma', 'cal.com': 'Book a time', 'calendly.com': 'Book a time', 'wa.me': 'WhatsApp',
};

// "me@home.com", "github.com/ada" or a full address becomes a link with a name. Anything else is null
export function toLink(text) {
  const given = String(text ?? '').trim();
  if (/^(mailto:)?[^\s@/:?&<>"]+@[^\s@/:?&<>"]+\.[\p{L}]{2,}$/iu.test(given)) { const mail = given.replace(/^mailto:/i, ''); return { href: `mailto:${mail}`, name: mail, kind: 'mail' }; }
  const phone = given.replace(/^tel:/i, '');
  if (/^\+?[\d\s().-]{7,20}$/.test(phone) && phone.replace(/\D/g, '').length >= 7) return { href: `tel:${phone.replace(/[^\d+]/g, '')}`, name: phone, kind: 'phone' };
  // A file's name or "Mr.Bubbles" looks like an address and isn't one
  if (!given || /\s|^@/.test(given) || /^[^/]*\.(md|txt|pdf|zip|docx?|jpe?g|png)$/i.test(given) || /^[^/]*[a-z]\.[A-Z][a-z]+$/.test(given)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(given) ? given : `https://${given}`);
    if (!/^https?:$/.test(url.protocol) || !/\.\p{L}[\p{L}\d-]+$/iu.test(url.hostname) || url.hostname.includes('..') || url.username || url.password) return null;
    const host = url.hostname.replace(/^www\./, ''), typed = given.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
    return { href: url.href, name: NAMES[host] ?? (/\.substack\.com$/.test(host) ? 'Substack' : /\.bandcamp\.com$/.test(host) ? 'Bandcamp' : host.includes('xn--') ? typed : host), kind: 'web' };
  } catch { return null; }
}

// Two GitHub links need more than "GitHub" twice, so the end of the address goes with them
const apart = (links) => links.map((l) => {
  if (links.filter((o) => o.name === l.name && o.href !== l.href).length === 0) return l;
  let end = new URL(l.href).pathname.replace(/\/$/, '').split('/').pop();
  try { end = decodeURIComponent(end); } catch { /* shown as it came */ }
  return end ? { ...l, name: `${l.name}, ${end}` } : l;
});

const str = (v, most = 400) => (typeof v === 'string' ? [...v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/g, '')].slice(0, most).join('').trim() : '');
const one = (v, most) => str(v, most).replace(/\s+/g, ' ');
const paragraphs = (v) => str(v, 12000).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
export const lines = (v, most = 100) => str(v, 12000).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, most);
// Pictures only ever come from this browser's own canvas
const picture = (v) => (typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(v) ? v : '');
// Pen strokes drawn on the signature pad, as an SVG path and nothing else
const strokes = (v) => (typeof v === 'string' && v.length < 60000 && /^M[\d\s.,MLQC-]+$/.test(v) ? v : '');

// Lists people fill in a row at a time, up to this many. The first word is what a row can't do without
export const MANY = 100;
export const ROWS = {
  made: ['name', 'about', 'year', 'link', 'photo', 'alt'],
  work: ['name', 'about', 'did', 'after', 'year', 'link', 'photo', 'alt'],
  writing: ['name', 'text', 'date', 'link'],
  loves: ['name', 'why', 'year', 'link'],
  photos: ['photo', 'alt', 'caption'],
  stops: ['name', 'what', 'year'],
  jobs: ['name', 'where', 'years', 'better'],
  deck: ['answer', 'label'],
};
const row = (kind, r) => Object.fromEntries(ROWS[kind].map((k) => [k === 'link' ? 'href' : k, k === 'link' ? toLink(r.link)?.href ?? '' : k === 'photo' ? picture(r.photo) : k === 'text' ? paragraphs(r.text) : one(r[k], 600)]));
const rows = (kind, all) => (Array.isArray(all) ? all : []).slice(0, MANY).filter((r) => r && typeof r === 'object').map((r) => row(kind, r)).filter((r) => (r[ROWS[kind][0]] || r.photo || r.text?.length) && !shrug(r.name ?? ''));

// Answers come back from storage and from files anyone could have changed. Only the kinds of things the
// maker writes get through, and a picture is a picture or nothing
const thing = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const words = (v) => (typeof v === 'string' ? v.slice(0, 20000) : typeof v === 'number' ? String(v) : '');
export function clean(raw) {
  const a = {};
  for (const [k, v] of Object.entries(thing(raw))) {
    const keep = k === 'photo' ? picture(v) : k === 'signature' ? strokes(v)
      : k === 'words' ? Object.fromEntries(Object.keys(WORDS).filter((w) => words(thing(v)[w])).map((w) => [w, words(v[w])]))
        : ROWS[k] ? (Array.isArray(v) ? v : []).slice(0, MANY).map((r) => Object.fromEntries([...ROWS[k], ...(k === 'deck' ? ['of'] : [])].map((f) => [f, f === 'photo' ? picture(thing(r)[f]) : words(thing(r)[f])]).filter(([, x]) => x)))
          : /^[a-z]{2,12}$/i.test(k) ? words(v) : '';
    if (Object.keys(keep).length) a[k] = keep;
  }
  return a;
}
export const cleanPick = (raw) => Object.fromEntries(['template', 'palette', 'type', 'shape', 'space', 'paper', 'accent'].map((k) => [k, thing(raw)[k]]).filter(([, v]) => typeof v === 'string' && /^#?[\w-]{1,24}$/.test(v)));

const realDay = (d) => { try { return new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d; } catch { return false; } };
const zonesKnown = new Map(); // asking takes a while, so each is asked once
export const zoneOk = (zone) => { if (!zonesKnown.has(zone)) { let ok = false; try { ok = !!zone && !!new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { /* there's no such place */ } zonesKnown.set(zone, ok); } return zonesKnown.get(zone); };
const RTL = /^(ar|arc|ckb|dv|fa|he|iw|ks|ku-arab|ps|sd|ug|ur|yi)\b/i;
const langOk = (lang) => { try { return Intl.getCanonicalLocales(lang)[0] ?? 'en'; } catch { return 'en'; } };

// The small words a page needs around theirs. Each can be changed, so a site can be in any language
export const WORDS = {
  iam: 'I’m {name}', made: 'Things I’ve made', work: 'Work', writing: 'Writing', loves: 'Things I love', stops: 'How I got here', jobs: 'Where I’ve worked', school: 'School',
  ps: 'P.S.', replay: 'Replay signature', turn: 'Turn the emblem', enlarge: 'Enlarge photo', close: 'Close', day: 'A day outside',
  lately: 'Lately', find: 'Find me', time: 'It’s {time} in {city}', dear: 'Dear {to},', updated: 'Updated {date}', no: 'Saying no to', copy: 'Copy email', copied: 'Copied', light: 'Light or dark',
  before: 'Before', did: 'What I did', after: 'After', all: 'All', byYear: 'By year', byKind: 'By kind',
  departures: 'Departures', service: 'Service', status: 'Status', now: 'Now', command: 'Type a command', run: 'Run',
  gazette: 'The Gazette', classified: 'Classifieds', guide: 'Field guide', plate: 'Plate', inspect: 'Look closer', weave: 'Weave another pattern',
  sideA: 'Side A', sideB: 'Side B', flip: 'Turn the card over', pull: 'Slide out record',
  print: 'Print', qdays: 'What do you do all day?', qown: 'And when the day is yours?', qask: 'And if someone likes this page?',
};

// Leave it blank to put your initial on the poster.
export const EMBLEMS = ['wheel', 'flower', 'record', 'orbit', 'orange', 'aperture'];

// Everything a template gets. Text is trimmed and still has to be escaped, which html`…` does
export function person(a = {}) {
  a = a && typeof a === 'object' ? a : {};
  const lang = langOk(a.lang || 'en'), links = lines(a.links).map(toLink).filter(Boolean);
  return {
    lang, dir: RTL.test(lang) ? 'rtl' : 'ltr',
    name: one(a.name, 200), full: one(a.full, 200) || one(a.name, 200), hellos: [...new Set(lines(a.hellos, 30).map((h) => one(h, 80)))],
    days: one(a.days, 600), own: one(a.own, 600), ask: shrug(one(a.ask, 600)) ? '' : one(a.ask, 600), line: one(a.line, 120),
    emblem: EMBLEMS.includes(a.emblem) ? a.emblem : '',
    photo: picture(a.photo), alt: one(a.alt), signature: strokes(a.signature),
    to: one(a.to, 120), letter: paragraphs(a.letter), bye: one(a.bye, 120), ps: one(a.ps, 600),
    ...Object.fromEntries(Object.keys(ROWS).map((k) => [k, rows(k, a[k])])),
    lately: lines(a.lately), no: lines(a.no), school: lines(a.school), updated: realDay(a.updated) ? a.updated : '',
    secret: one(a.secret, 40), says: one(a.says, 400),
    links: apart(links), mail: links.find((l) => l.kind === 'mail')?.name ?? '',
    city: one(a.city, 80), zone: zoneOk(a.zone) ? a.zone : '', view: one(a.view, 20) || 'hills',
    words: Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, one(a.words?.[k], 80) || TONGUES[lang.split('-')[0]]?.[k] || v])),
  };
}

// Lines under "Where can people find you?" that aren't links would otherwise vanish without a word
export const lost = (a) => lines(a.links).filter((l) => !toLink(l));
