// What people type, turned into something a template can use. Nothing here trusts its input, since answers
// also come back from storage and from files people open.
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
  if (!given || /\s/.test(given)) return null;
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
  const end = decodeURI(new URL(l.href).pathname).replace(/\/$/, '').split('/').pop();
  return end ? { ...l, name: `${l.name}, ${end}` } : l;
});

const LONG = { name: 120, line: 400, about: 6000 };
const str = (v, most = LONG.line) => (typeof v === 'string' ? [...v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/g, '')].slice(0, most).join('').trim() : '');
const one = (v, most) => str(v, most).replace(/\s+/g, ' ');
export const lines = (v, most = 40) => str(v, 8000).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, most);
// Pictures only ever come from this browser's own canvas
const picture = (v) => (typeof v === 'string' && /^data:image\/(jpeg|png|webp|svg\+xml);base64,[a-z\d+/=]+$/i.test(v) ? v : '');
const rows = (v, most) => (Array.isArray(v) ? v : []).slice(0, most).filter((r) => r && typeof r === 'object');

export const zoneOk = (zone) => { try { return !!zone && !!new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { return false; } };
const RTL = /^(ar|arc|ckb|dv|fa|he|iw|ks|ku-arab|ps|sd|ug|ur|yi)\b/i;
export const langOk = (lang) => { try { return Intl.getCanonicalLocales(lang)[0] ?? 'en'; } catch { return 'en'; } };

// The small words a page needs. Each can be changed, so a site can be in any language
export const WORDS = { iam: 'I’m {name}', things: 'Things I’ve made', lately: 'Lately', loves: 'Things I love', path: 'How I got here', about: 'About me', find: 'Find me', time: 'It’s {time} in {city}' };

export function person(a = {}) {
  const lang = langOk(a.lang || 'en');
  const hellos = [...new Set(one(a.hellos).split(/[,،、，]/).map((w) => w.trim()).filter(Boolean))].slice(0, 20);
  return {
    lang, dir: RTL.test(lang) ? 'rtl' : 'ltr',
    name: one(a.name, LONG.name), hellos,
    work: one(a.work), off: one(a.off), about: str(a.about, LONG.about).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    photo: picture(a.photo), alt: one(a.alt),
    things: rows(a.things, 60).map((t) => ({ name: one(t.name, 160), about: one(t.about), year: one(t.year, 24), href: toLink(t.link)?.href ?? '', photo: picture(t.photo), alt: one(t.alt) })).filter((t) => t.name || t.photo),
    lately: lines(a.lately), loves: lines(a.loves),
    path: lines(a.path).map((l) => { const [, year, what] = l.match(/^([^\s,:]*\d{4}[^\s,:]*)[\s,:]+(.+)$/) ?? [null, '', l]; return { year, what }; }),
    links: apart(lines(a.links).map(toLink).filter(Boolean)),
    city: one(a.city, 80), zone: zoneOk(a.zone) ? a.zone : '', view: one(a.view, 20) || 'hills',
    signature: picture(a.signature),
    words: Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, one(a.words?.[k], 80) || v])),
  };
}

// Lines under "Where can people find you?" that aren't links would otherwise vanish without a word
export const lost = (a) => lines(a.links).filter((l) => !toLink(l));

// For the preview, while someone is still answering
export const sample = (me) => ({
  ...me, name: me.name || 'your name', work: me.work || (me.off ? '' : 'What you do goes here, the way you’d say it.'),
  things: me.things.length ? me.things : [{ name: 'Something you made', about: 'and a line about it', year: '', href: '', photo: '', alt: '' }],
});
