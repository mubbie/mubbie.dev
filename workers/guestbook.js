// ─── Guestbook: public notes, moderated before anyone sees them ───
//
// Routes:
//   GET  /api/guestbook/config   → { open, siteKey }  (is it accepting notes?)
//   GET  /api/guestbook          → approved notes, newest first
//   POST /api/guestbook          → submit { name, message, token } (Turnstile token)
//   GET  /api/guestbook/admin    → pending / approved / rejected   (admin only)
//   POST /api/guestbook/admin    → { action: approve|reject|delete|block, id }  (admin only)
//   GET  /admin/guestbook        → the review page                 (admin only; the Worker runs
//                                   before static assets for /admin/*, so the file is never served directly)
//
// Layers, in order: Turnstile bot check → block list → rate limit → hard rules
// (length, links, emails, phone numbers) → spam phrases → AI screening (Llama Guard,
// when the AI binding exists) → pending queue. Nothing is public until approved.
//
// Storage (the existing KV namespace, under gb:). One key per note, so no two writes ever
// touch the same key and a stale KV read can't drop a note:
//   gb:p:<id>        pending note
//   gb:a:<id>        published note
//   gb:r:<id>        auto-rejected or rejected note, kept 30 days for a look, then gone
//   gb:rate:<hash>   submissions this hour from one visitor
//   gb:block:<hash>  blocked visitor
// Ids sort newest first. Visitors are identified by a salted SHA-256 of their IP; the raw
// IP is never stored.
//
// Config (missing pieces fail closed):
//   TURNSTILE_SITE_KEY (var) + TURNSTILE_SECRET + GUESTBOOK_SALT (secrets) → accepts notes
//   AI binding                                              → AI screening
//   GUESTBOOK_EMAIL send_email binding + NOTIFY_FROM, NOTIFY_TO (vars) → email when a note waits
//   ACCESS_TEAM_DOMAIN + ACCESS_AUD (vars)                  → admin via Cloudflare Access
//   ADMIN_TOKEN (secret)                                    → admin via bearer token (local dev)

import { json, methodNotAllowed, text, bearerMatches } from './http.js';
import { verifyAccessJwt } from './access.js';
import LOOKALIKES from './lookalikes.js';

const MAX_NAME = 40;
const MAX_MESSAGE = 500;
const RATE_LIMIT = 3; // notes per visitor per hour
const RATE_WINDOW_SECONDS = 3600;
const REJECTED_TTL_SECONDS = 30 * 24 * 3600;
const MAX_PUBLISHED = 200; // shown publicly, newest first
const MAX_ADMIN_LIST = 200; // per pile on the review page, so a spam wave can't break it
const MAX_PENDING = MAX_ADMIN_LIST; // a full queue takes no more notes, so every waiting note is on the review page
const ALERT_WHILE_PENDING_UNDER = 5; // past this many waiting notes, no more emails until the queue is reviewed
const PUBLIC_LIST_MAX_AGE = 60;
const MAX_BODY_BYTES = 16 * 1024; // a note is ~2 KB at most; refuse anything bigger unread
const KV_BULK_GET = 100; // KV's limit for one bulk get
const AI_MODEL = '@cf/meta/llama-guard-3-8b';
const SITE_ORIGIN = 'https://mubbie.dev';
const THANKS = 'Thanks. It’ll show up once I’ve read it.';
const OWNER_FLAG = 'name looks like yours';

// Common spam; abuse is caught by the AI screen and, failing that, by review
const SPAM_PHRASES = ['crypto', 'bitcoin', 'casino', 'viagra', 'cialis', 'forex', 'seo service', 'backlink', 'escort', 'onlyfans', 'telegram @', 'whatsapp +'];

const RULE_MESSAGES = {
  'name-required': 'Add a name. A nickname is fine.',
  'message-required': 'Write a note first.',
  'name-too-long': `Keep the name under ${MAX_NAME} characters.`,
  'message-too-long': `Keep the note under ${MAX_MESSAGE} characters.`,
  'links-not-allowed': 'No links, please. It keeps the spam out.',
  'emails-not-allowed': 'No email addresses, please. Anyone can read these.',
  'phone-numbers-not-allowed': 'No phone numbers, please. Anyone can read these.',
};

const isOpen = (env) => Boolean(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET && env.GUESTBOOK_SALT);

// ─── Text checks ───

async function sha256(input) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// An IPv6 address as its eight 16-bit groups, or null if it isn't one. Takes every
// spelling: "::" shorthand, leading zeros, upper case, a zone (%eth0), a dotted quad at
// the end (two groups).
function ipv6Groups(ip) {
  let s = ip.toLowerCase().replace(/%.*$/, '');
  const quad = /^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
  if (quad) {
    const [a, b, c, d] = quad.slice(2).map(Number);
    if ([a, b, c, d].some((n) => n > 255)) return null;
    s = `${quad[1]}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const [left, right = null] = halves.map((h) => (h ? h.split(':') : []));
  if (![...left, ...(right ?? [])].every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  let groups = left;
  if (right) {
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    groups = [...left, ...Array(missing).fill('0'), ...right];
  }
  return groups.length === 8 ? groups.map((g) => parseInt(g, 16)) : null;
}

// The address a visitor is counted (and blocked) by. An IPv6 user normally holds a whole
// /64 and can pick any address in it, so IPv6 counts by /64; IPv4, and IPv4-mapped IPv6
// (::ffff:a.b.c.d in any spelling), by the full IPv4 address. Anything that doesn't parse
// counts as itself, so it can't land in someone else's bucket.
export function visitorAddress(ip) {
  if (!ip.includes(':')) return ip;
  const g = ipv6Groups(ip);
  if (!g) return ip;
  if (g.slice(0, 5).every((n) => n === 0) && g[5] === 0xffff) return [g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255].join('.');
  return `${g.slice(0, 4).map((n) => n.toString(16)).join(':')}::/64`;
}

// [current hash, hash under the old full-address scheme]. Blocks made before IPv6 was
// counted by /64 used the full address, so both are checked.
async function visitorHashes(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const current = await sha256(`${env.GUESTBOOK_SALT}:${visitorAddress(ip)}`);
  const legacy = visitorAddress(ip) === ip ? current : await sha256(`${env.GUESTBOOK_SALT}:${ip}`);
  return [current, legacy];
}

// Newest first when KV lists keys in lexicographic order
function newId(now) {
  return `${String(9_999_999_999_999 - now).padStart(13, '0')}-${crypto.randomUUID().slice(0, 8)}`;
}

// Characters that draw nothing but can hide or disguise text: every format character
// (zero-width spaces and joiners, bidi controls that reverse a name, BOM, soft hyphen, tag
// characters, shorthand and hieroglyph format controls…) and every default-ignorable one
// (variation selectors, Hangul and Khmer fillers and other blank "letters"). Kept, since
// they draw a single picture:
//   - a joiner between two emoji (👩‍💻, 👩🏾‍💻, 🏳️‍🌈)
//   - VS16 right after an emoji (❤️), or on a keycap base (1️⃣)
//   - the three subdivision flags emoji fonts draw: 🏴 + tag letters gbeng, gbsct or gbwls +
//     cancel tag (England, Scotland, Wales). Every other tag character goes, so 🏴 can't
//     carry hidden text, even dressed up as a flag ("🏴" + tags "ignore" + cancel).
// The first group is what to keep; everything else matched is removed.
const tagLetters = (s) => [...s].map((c) => `\\u{${(0xE0000 + c.codePointAt(0)).toString(16)}}`).join('');
const SUBDIVISION_FLAG = `\\u{1F3F4}(?:${['gbeng', 'gbsct', 'gbwls'].map(tagLetters).join('|')})\\u{E007F}`;
// a picture, maybe a skin tone or VS16, then the joiner, then another picture
const EMOJI_JOINER = '(?<=\\p{Extended_Pictographic}[\\uFE0F\\p{Emoji_Modifier}]?)\\u200D(?=\\p{Extended_Pictographic})';
const EMOJI_VS16 = '(?<=\\p{Extended_Pictographic})\\uFE0F|(?<=[0-9#*])\\uFE0F(?=\\u20E3)';
const INVISIBLE = new RegExp(
  `(${SUBDIVISION_FLAG}|${EMOJI_JOINER}|${EMOJI_VS16})|[\\p{Cf}\\p{Default_Ignorable_Code_Point}]`,
  'gu',
);
// Combining marks stacked on one letter ("Zalgo" text) can draw far above and below the
// line and over other notes. Real writing uses a few at most. Applied after the invisible
// characters are gone, so one slipped between every few marks doesn't reset the count.
const STACKED_MARKS = /(\p{M}{4})\p{M}+/gu;

// Drop half surrogate pairs (not characters at all), control characters (except newlines)
// and invisible characters, then NFC, then cap combining marks. NFC comes after the
// removals, since what's left may now combine ("e" + ZWSP + U+0301 becomes "é"): the
// result is NFC, and cleaning it again changes nothing. Line and paragraph separators
// become newlines; trailing spaces go and runs of blank lines collapse.
// Runs on up to 16 KB of anyone's text, so every step is linear: trailing spaces are
// trimmed line by line, not with a /[^\S\n]+\n/ pattern, which rescans a long run of
// spaces once per space (16 KB of them took 115 ms in Node). Exported for tests.
export function clean(input) {
  return String(input)
    .replace(/\p{Cs}/gu, '')
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, '')
    .replace(INVISIBLE, (_, keep) => keep ?? '')
    .normalize('NFC')
    .replace(STACKED_MARKS, '$1')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Symbols that draw nothing: the Braille blank, the object replacement character (blank in
// Chrome and Safari) and the musical null notehead
const BLANK_SYMBOLS = '\u2800\uFFFC\u{1D159}';
// Blank-looking: nothing but whitespace, blank symbols and combining marks (which, with no
// letter under them, draw nothing or float over the note above)
const VISIBLE = new RegExp(`[^\\p{White_Space}\\p{M}${BLANK_SYMBOLS}]`, 'u');
const isBlank = (s) => !VISIBLE.test(s);

// Characters, as people count them: an emoji is one, not two
const charCount = (s) => [...s].length;

// Characters that draw like Latin letters, as those letters: Unicode's confusables list
// (lookalikes.js, made by scripts/lookalikes.mjs), plus lowercase Cherokee (the list has
// the capitals), letters in boxes and regional indicators (🅼 🆄 🇲 🇺), and letters the list
// leaves out because the likeness is loose or only in the other case (Cyrillic м for m,
// Greek ε for e), in both cases.
const LOOSE_LOOKALIKES = { b: 'βßẞБбь', c: 'ς', d: 'ДдԀɗƊ', e: 'εєЄ€ⲉⲈ', k: 'кκᴋ', m: 'мʍᴍ', u: 'μЦцʊƱ' };
const LATIN = new Map();
for (const [letters, chars] of Object.entries(LOOKALIKES)) for (const c of chars) LATIN.set(c, letters);
for (const [c, letters] of [...LATIN]) {
  if (/\p{Script=Cherokee}/u.test(c) && !LATIN.has(c.toLowerCase())) LATIN.set(c.toLowerCase(), letters);
}
for (let i = 0; i < 26; i++) {
  // negative circled 🅐, negative squared 🅰, regional indicator 🇦
  for (const a of [0x1F150, 0x1F170, 0x1F1E6]) LATIN.set(String.fromCodePoint(a + i), String.fromCharCode(97 + i));
}
for (const [letter, chars] of Object.entries(LOOSE_LOOKALIKES)) for (const c of chars) LATIN.set(c, letter);
const MARKS_AND_BLANKS = new RegExp(`[\\p{M}${BLANK_SYMBOLS}]`, 'gu');
const LOOKALIKE = new RegExp(`[${[...LATIN.keys()].map((c) => `\\u{${c.codePointAt(0).toString(16)}}`).join('')}]`, 'gu');

// Text as the Latin letters it passes for: compatibility forms unfolded (ｗ → w, 𝐦 → m),
// accents and blank symbols dropped, lookalikes swapped ("сrурtо" → crypto), anything else
// kept as it is. In lowercase, or with lower false in the case it was written in (Cyrillic
// С reads as C, с as c). With lAsI, lookalikes of l (Cyrillic palochka ӏ, Hebrew vav) read
// as i, since l and capital I draw the same in many fonts; a plain l stays l.
// A character is looked up before NFKD, which turns some lookalikes into other letters
// (Greek Ϲ, which draws as C, is Σ in NFKD).
// Lookalikes are swapped before NFKD and again after it, for the ones NFKD makes. The text
// is normalized in one call, not one character at a time, which took 6 times as long on
// 64 KB of Chinese.
function latin(s, lAsI = false, lower = true) {
  const swap = (c) => {
    const letters = LATIN.get(c);
    const read = letters === 'l' && lAsI ? 'i' : letters;
    return lower || c === c.toLowerCase() ? read : read.toUpperCase();
  };
  const out = s.replace(MARKS_AND_BLANKS, '').replace(LOOKALIKE, swap)
    .normalize('NFKD').replace(MARKS_AND_BLANKS, '').replace(LOOKALIKE, swap);
  return lower ? out.toLowerCase() : out;
}

// The letters in text, read as Latin, with everything else a space: a symbol that passes for
// a letter (¡ for i, € for e) is a break here, not a letter
const latinLetters = (s) => latin(s.replace(MARKS_AND_BLANKS, '').replace(/\P{L}/gu, ' '));

// For names only: digits and symbols that stand in for letters, letter pairs that draw like
// one letter ("rn" for m, "cl" for d), and l, which draws like I in many fonts
const STAND_INS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 6: 'b', 8: 'b', '!': 'i', '|': 'i', '@': 'a', $: 's', l: 'i' };
const standIns = (s) => s.replace(/rn/g, 'm').replace(/cl/g, 'd').replace(/[013468!|@$l]/g, (c) => STAND_INS[c]);
const OWNER_NAMES = ['mubbie', 'mubarak', 'idoko'].map((s) => standIns(latin(s)));

// "Mubbie", "Мubbіe" (Cyrillic М and і), "mubb1e", "M u b b i e", "TheRealMubbie": names a
// reviewer could mistake for the site owner's. Letters are folded to plain Latin and split
// into words at anything else. An owner name counts inside one word, or across several
// when it starts and ends on word edges, so "David Okonkwo" and "Aldo Koch" (which run
// together to "...idoko...") don't. Stand-ins are read two ways: as letters ("mubb!e"),
// and as breaks between words, so "M u b b i e!" and "Mub.bie$" count too. Read as breaks,
// a symbol (! | @ $) is a break anywhere, a digit only on the edge of a word: "M.u.b.b.i.e1"
// and "@M.u.b.b.1.e!" (where the lone 1 is still i) both count. And once more with only the
// letters, for symbols that pass for a letter at the edge of a name ("¡M u b b i e!").
export function looksLikeOwner(name) {
  const letters = latin(name);
  const asBreaks = letters.replace(/[!|@$]/g, ' ').replace(/(?<=[a-z])\d+(?![a-z\d])|(?<![a-z\d])\d+(?=[a-z])/g, ' ');
  return hasOwnerName(standIns(letters)) || (asBreaks !== letters && hasOwnerName(standIns(asBreaks)))
    || hasOwnerName(standIns(latinLetters(name)));
}

function hasOwnerName(letters) {
  const words = letters.match(/[a-z]+/g) ?? [];
  const joined = words.join('');
  const edges = new Set([0]);
  let at = 0;
  for (const w of words) edges.add(at += w.length);
  return OWNER_NAMES.some((owner) => {
    if (words.some((w) => w.includes(owner))) return true;
    for (let i = joined.indexOf(owner); i !== -1; i = joined.indexOf(owner, i + 1)) {
      if (edges.has(i) && edges.has(i + owner.length)) return true;
    }
    return false;
  });
}

// Which words the hard rules read as Latin. Lookalikes are swapped only in words that look
// made up, so Russian "Привет.Со" ("Hi.With") and Greek "Ελλάδα.Με" aren't read as links to
// "bet.co" and ".me". A word counts as made up when it has:
//   - a Latin letter ("spаm.сom" with Cyrillic а, с, о), an @ or :// ("а@Ь.со")
//   - letters that pass for Latin ones from outside the alphabets people write here every
//     day: Cyrillic letters outside Russian, Ukrainian and Belarusian (Ѕ, Ԝ, һ), Greek
//     outside the modern alphabet (Ϲ, ϳ), scripts made of Latin lookalikes or long out of use
//     (Lisu, Coptic, Old Italic…), and symbols (letters in boxes, regional indicators).
//     Currency and math signs don't count: "10€.Με" and "2×3.Со" are prices and sizes.
//   - lookalikes from two alphabets at once (Cyrillic С with Greek Ο)
//   - a start that reads as "www." ("шшш.spam", Russian sha), after any brackets or quotes
//     and with any full stop NFKD reads as one ("(шшш.ѕрам)", "шшш․ѕрам" with U+2024)
// The trade-off: a Serbian, Macedonian or Kazakh word glued to the next one by a full stop
// with no space can read as a link, and is refused with "No links, please", unless the
// next word reads as a capitalised Me or Co ("Ја.Ме", SENTENCE_JOIN).
// Single-alphabet Arabic, Hebrew, Armenian, Cherokee, CJK, Indic and other words are never
// swapped. Cherokee capitals look Latin, but people write Cherokee every day, so a link
// spelled in Cherokee alone goes to the review queue rather than risk refusing their notes.
const ORDINARY_LETTER = /[А-яЁёІіЇїЄєҐґЎў\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03CE]/u;
const LOOKALIKE_SCRIPT = /[\p{sc=Cyrillic}\p{sc=Greek}\p{sc=Common}\p{sc=Lisu}\p{sc=Coptic}\p{sc=Old_Italic}\p{sc=Carian}\p{sc=Lycian}\p{sc=Lydian}\p{sc=Deseret}\p{sc=Warang_Citi}\p{sc=Elbasan}\p{sc=Miao}\p{sc=Old_Hungarian}\p{sc=Old_Turkic}\p{sc=Runic}\p{sc=Osage}]/u;
const ALPHABETS = ['Cyrillic', 'Greek', 'Armenian', 'Georgian', 'Hebrew', 'Arabic', 'Cherokee'].map((sc) => new RegExp(`\\p{sc=${sc}}`, 'u'));
const unusualLookalike = (c) => LATIN.has(c) && LOOKALIKE_SCRIPT.test(c) && !ORDINARY_LETTER.test(c) && !/[\p{P}\p{Sc}\p{Sm}]/u.test(c);
function madeUp(word) {
  if (/\p{Script=Latin}|@|:\/\//u.test(word.normalize('NFKD'))) return true;
  for (const c of word) {
    if (LATIN.has(c) ? unusualLookalike(c) : c >= '\x80' && [...c.normalize('NFKD')].some(unusualLookalike)) return true;
  }
  if (ALPHABETS.filter((sc) => sc.test(word)).length > 1) return true;
  return /[.\u2024\uFE52\uFF0E]/.test(word) && /^[^\p{L}\p{N}]*www\.[\p{L}\p{N}]/u.test(latin(word));
}

// The hard rules. Returns a reason code, or null when the note may proceed. The patterns
// only start a match where a word starts (the lookbehinds), so a long word with no @ or
// dot in it is read once, not once per letter. Exported for tests.
export function ruleViolation(name, message) {
  if (isBlank(name)) return 'name-required';
  if (isBlank(message)) return 'message-required';
  if (charCount(name) > MAX_NAME) return 'name-too-long';
  if (charCount(message) > MAX_MESSAGE) return 'message-too-long';
  return contentViolation(name, message);
}

// The rules on what a note says: no links, emails or phone numbers. Exported so the tests
// can time it on input longer than ruleViolation lets through.
export function contentViolation(name, message) {
  // Fold compatibility forms first, so "ｗｗｗ．spam．com" (full-width) reads as
  // www.spam.com, and drop accents and blank symbols, so "206-555⠀0100" (a Braille blank
  // inside) reads as a phone number. Then check again with lookalikes swapped in words that
  // look made up (madeUp, above).
  const text = `${name}\n${message}`.replace(MARKS_AND_BLANKS, '');
  const both = text.normalize('NFKC').replace(MARKS_AND_BLANKS, '');
  // folded from the text as written, since NFKC turns some lookalikes into other letters,
  // and in the case it was written in, for SENTENCE_JOIN
  const fold = (lAsI) => text.replace(/\S+/g, (word) => (madeUp(word) ? latin(word, lAsI, false) : word.normalize('NFKC')));
  const folded = fold(false);
  const found = (pattern) => pattern.test(both) || pattern.test(folded);
  // emails first: "a@b.co" also looks like a link, but the email message is the useful one
  if (found(/(?<![\w.+-])[\w.+-]+@[\w-]+\.[\w.]+/)) return 'emails-not-allowed';
  const link = (s) => LINK.test(s.replace(SENTENCE_JOIN, '. '));
  // and once more with l lookalikes as i, for "spam.ӀO" (palochka)
  if (link(both) || link(folded) || (folded !== both && link(fold(true)))) return 'links-not-allowed';
  if (hasPhoneNumber(both) || hasPhoneNumber(folded)) return 'phone-numbers-not-allowed';
  return null;
}

// The TLD must end the word: "spam.com!" and "spam.com/x" are links, but "site.Comédie",
// "Coğrafya" and "сајт.Међутим" are words that start with Co or Me. Only letters of the
// alphabets that write those words end it, so "spam.com查看" is still a link.
const LINK = /https?:\/\/|www\.|(?<![\w-])[\w-]+\.(com|net|org|io|dev|xyz|ru|cn|info|biz|co|me|ly)(?![\p{sc=Latin}\p{sc=Cyrillic}\p{sc=Greek}\p{N}_])/iu;
// "Love it.Me too", "Great post.Co-workers loved it": a sentence that runs into the next
// one, not a link to .me or .co. Only after a lowercase letter, with Me or Co written as a
// word starts a sentence (not "ME", "co") and no path, query or fragment after it. Read
// as a full stop then a space, so "it.Me.com" still has its link ("Me.com").
const SENTENCE_JOIN = /(?<=\p{Ll})\.(?=(?:Me|Co)(?![\p{L}\p{N}_\/?#:]))/gu;

// A phone number: ten digits or more, each step at most three spaces, tabs, dashes, dots or
// brackets. Never across a line break, so the name and the message (and two lines of one
// note) are never read as one number. Inside such a run, these are breaks, not parts of a
// number: a full stop then a space, where a sentence ends ("Ran in 2025. 2026 is next");
// dates ("2026-12-14 10:30", "14.12.2026"); year ranges ("1990 - 2020"); and IPv4 addresses.
const PHONE = /(?<!\d)\+?\d(?:[ \t().-]{0,3}\d){9,}(?!\d)/g;
const PHONE_IN_PART = new RegExp(PHONE.source);
const YEAR = '(?:1\\d|20)\\d\\d'; // 1000 to 2099
const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
// A date or IPv4 address counts only standing alone (not "01.23.45.67.89", a French number,
// or "1.206.555.100"), and a year range only with no other digits beside it, so
// "+49 30 1990-2020" is still a number while "2019 - 2022 - 2025" is not.
const NOT_A_PHONE = new RegExp([
  '\\.[ \\t]',
  `(?<![\\d./-])(?:${YEAR}[-./]\\d\\d?[-./]\\d\\d?|\\d\\d?[-./]\\d\\d?[-./]${YEAR})(?![\\d/-]|\\.\\d)`,
  `(?<!\\d[ \\t().-]{0,3})${YEAR}(?:(?: ?- ?| )${YEAR})+(?![ \\t().-]{0,3}\\d)`,
  `(?<![\\d.])${OCTET}(?:\\.${OCTET}){3}(?!\\d|\\.\\d)`,
].join('|'), 'g');
function hasPhoneNumber(s) {
  for (const [run] of s.matchAll(PHONE)) if (PHONE_IN_PART.test(run.replace(NOT_A_PHONE, '\n'))) return true;
  return false;
}

// The first spam phrase in the note, read as the Latin letters it passes for, so "сrypto"
// (Cyrillic с), "cŕypto" and "c⠀rypto" (a Braille blank inside) count. l and I draw alike in
// many fonts, so both sides read every l as i: "vlagra" and "VӀAGRA" (palochka) count too.
// No word in /usr/share/dict/words gains a phrase from reading l as i.
// A phrase counts anywhere ("888casino", "BuyViagra"), except those that ordinary words
// have inside them ("socialist", "unescorted", "microcrystalline", "Paseo service"): those
// count where a word starts, after a non-letter or where lowercase turns to uppercase
// ("BuyCialis"). Not that last for crypto: developers write WebCrypto, SubtleCrypto and
// CryptoKit. A symbol that passes for a letter isn't one here, so "¡crypto" and "€scort"
// count. Dictionary words also start with crypto, escort and viagra ("cryptography",
// "escorted", "viagraph"), so those count only as the spam words themselves. Two-word
// phrases count across any run of spaces or none ("telegram@x", "seo\nservice"), but not
// across punctuation ("No SEO, service workers"). The name and the note are read apart, so
// "Ji-woo Seo" writing "Service was great" isn't spam. Exported for tests.
const iForL = (s) => s.replaceAll('l', 'i');
const SPAM_WORDS = {
  crypto: 'crypto(?:s|currenc(?:y|ies)|coins?)?(?![\\p{L}\\p{N}])',
  escort: 'escorts?(?![\\p{L}\\p{N}])',
  viagra: 'viagra(?!m|ph|n)', // not "viagram", "viagraph", or Dutch "vlagrand" (l read as i)
  'seo service': 'seo\\s*services?(?![\\p{L}\\p{N}])', // not "Seo serviced my bike"
  'whatsapp +': 'whatsapp\\s*\\+\\s*\\d', // a number to message, not "WhatsApp + Signal"
};
const AT_WORD_START = ['crypto', 'escort', 'cialis', 'seo service'];
const SPAM_PATTERNS = SPAM_PHRASES.map((p) => new RegExp(
  `${AT_WORD_START.includes(p) ? '(?<!\\p{L})' : ''}${SPAM_WORDS[p] ?? iForL(p).replace(/[+]/g, '\\$&').replace(/ /g, '\\s*')}`, 'u'));
export function spamPhrase(name, message) {
  for (const field of [name, message]) {
    const text = iForL(latin(field));
    // letters only, and the same with a break where lowercase turns to uppercase
    const letters = iForL(latinLetters(field));
    const words = iForL(latinLetters(field.replace(/(?<=\p{Ll})(?=\p{Lu})/gu, ' ')));
    const i = SPAM_PATTERNS.findIndex((p, k) => p.test(text) || (!SPAM_PHRASES[k].includes(' ') && p.test(SPAM_PHRASES[k] === 'crypto' ? letters : words)));
    if (i !== -1) return SPAM_PHRASES[i];
  }
  return undefined;
}

async function verifyTurnstile(token, request, env) {
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000) });
    return (await res.json()).success === true;
  } catch {
    return false;
  }
}

// Llama Guard says "safe", or "unsafe" plus category codes ("unsafe\nS10"). Depending on the
// API version the answer is that text, or an object { safe, categories }; accept both.
// If the model is unavailable the note still goes to review, so nothing slips through.
async function aiScreen(input, env) {
  if (!env.AI) return { checked: false };
  try {
    const { response } = await env.AI.run(AI_MODEL, { messages: [{ role: 'user', content: input }] });
    // Only a clear "safe" or "unsafe" counts as checked; anything else goes to review unchecked
    if (response && typeof response === 'object') {
      if (response.safe === false) return { checked: true, unsafe: true, categories: [].concat(response.categories || []).join(',') };
      if (response.safe === true) return { checked: true, unsafe: false };
      return { checked: false };
    }
    const verdict = String(response ?? '').trim();
    if (/^unsafe/i.test(verdict)) return { checked: true, unsafe: true, categories: verdict.split(/\s+/).slice(1).join(',') };
    if (/^safe\b/i.test(verdict)) return { checked: true, unsafe: false };
    return { checked: false };
  } catch (err) {
    console.error('ai screen failed:', err);
    return { checked: false };
  }
}

// ─── Email alert ───

const base64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

// Header text as RFC 2047 UTF-8, so a name like "Zoë 😀" survives the subject line. An
// encoded-word may be 75 characters at most, on a line of 76 at most, so the text is
// split into words of up to 39 bytes (52 base64 characters; "Subject: " + one word is 73),
// never inside a character, each on its own folded line.
const HEADER_WORD_BYTES = 39;
function encodeHeader(s) {
  const words = [];
  let word = '';
  for (const char of s) {
    if (new TextEncoder().encode(word + char).byteLength > HEADER_WORD_BYTES) {
      words.push(word);
      word = '';
    }
    word += char;
  }
  words.push(word);
  return words.map((w) => `=?UTF-8?B?${base64(w)}?=`).join('\r\n ');
}

// The alert as a raw MIME message (exported for tests)
export function alertEmail(note, env) {
  return [
    `From: mubbie.dev guestbook <${env.NOTIFY_FROM}>`,
    `To: <${env.NOTIFY_TO}>`,
    `Subject: ${encodeHeader(`New guestbook note from ${note.name}`)}`,
    `Date: ${new Date(note.createdAt).toUTCString()}`,
    `Message-ID: <${note.id}@mubbie.dev>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    // base64, not 8bit: a line of 500 emoji is 2,000 bytes, and mail lines stop at 998
    'Content-Transfer-Encoding: base64',
    '',
    ...base64([
      `${note.name} wrote:`,
      '',
      note.message,
      '',
      ...(note.flag ? [`(${note.flag})`, ''] : []),
      'Review it: https://mubbie.dev/admin/guestbook',
    ].join('\r\n').replace(/\r?\n/g, '\r\n')).match(/.{1,76}/g),
    '', // the message ends with a line break
  ].join('\r\n');
}

async function notify(note, env) {
  if (!env.GUESTBOOK_EMAIL || !env.NOTIFY_FROM || !env.NOTIFY_TO) return;
  try {
    const { EmailMessage } = await import('cloudflare:email');
    // the recipient must match the binding's verified destination_address
    await env.GUESTBOOK_EMAIL.send(new EmailMessage(env.NOTIFY_FROM, env.NOTIFY_TO, alertEmail(note, env)));
  } catch (err) {
    // a failed email never blocks a submission; the note is safely queued
    console.error('guestbook alert failed:', err);
  }
}

// The body as text, or null once it passes maxBytes (reading stops there)
async function readCapped(request, maxBytes) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

// ─── Storage ───

// Notes under a prefix, newest first, read in bulk (one KV call per 100 keys, not per note)
async function listNotes(kv, prefix, max) {
  const names = [];
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor, limit: Math.min(1000, max - names.length) });
    names.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && names.length < max);

  const notes = [];
  for (let i = 0; i < names.length; i += KV_BULK_GET) {
    const batch = await kv.get(names.slice(i, i + KV_BULK_GET), 'json');
    // a key listed but already deleted (KV lists lag) comes back null; skip it
    for (const name of names.slice(i, i + KV_BULK_GET)) if (batch.get(name)) notes.push(batch.get(name));
  }
  return notes;
}

const publicNote = ({ name, message, createdAt }) => ({ name, message, createdAt });

// The public list is kept a minute in this data center's cache: building it costs a KV
// list plus bulk reads, and anyone can ask for it as often as they like. The cache key
// ignores the query string, so ?x=1 can't skip it. The Cache API keeps it for s-maxage.
// Browsers keep nothing: only this cache is cleared after a review action, and the
// reviewer should see the change at once. A cache hit comes back with the zone's browser
// cache time (4 hours) written into it, so every answer gets its header set again here.
const publishedKey = (request) => new Request(new URL('/api/guestbook', request.url));
const BROWSER_CACHE = 'no-cache';

function forBrowsers(res) {
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', BROWSER_CACHE);
  return out;
}

async function publishedNotes(request, kv, ctx) {
  const cache = globalThis.caches?.default;
  const hit = cache && await cache.match(publishedKey(request));
  if (hit) return forBrowsers(hit);
  const notes = await listNotes(kv, 'gb:a:', MAX_PUBLISHED);
  const res = json(notes.map(publicNote), 200, { 'Cache-Control': `public, max-age=0, s-maxage=${PUBLIC_LIST_MAX_AGE}` });
  if (cache) ctx.waitUntil(cache.put(publishedKey(request), res.clone()));
  return forBrowsers(res);
}

// After a review action, so the change shows here right away (elsewhere within a minute)
async function forgetPublished(request) {
  await globalThis.caches?.default?.delete(publishedKey(request));
}

// ─── Admin auth ───

async function isAdmin(request, env) {
  if (bearerMatches(request, env.ADMIN_TOKEN)) return true;
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  return Boolean(jwt) && verifyAccessJwt(jwt, env);
}

// ─── Handlers ───

export async function handleGuestbook(request, env, ctx) {
  const { pathname } = new URL(request.url);
  const kv = env.POSTS_CACHE;
  if (!kv) return json({ error: 'unavailable' }, 503);

  if (pathname === '/api/guestbook/config') {
    return json({ open: isOpen(env), siteKey: isOpen(env) ? env.TURNSTILE_SITE_KEY : null });
  }
  if (pathname === '/api/guestbook/admin') {
    if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
    return handleAdmin(request, env, kv);
  }
  if (pathname !== '/api/guestbook') return json({ error: 'not-found' }, 404);

  if (request.method === 'GET') return publishedNotes(request, kv, ctx);
  if (request.method !== 'POST') return methodNotAllowed('GET, POST');
  return submitNote(request, env, ctx, kv);
}

async function submitNote(request, env, ctx, kv) {
  // Closed until the bot check (and the salt that keeps visitor ids private) is configured
  if (!isOpen(env)) return json({ error: 'closed', message: 'The guestbook opens soon.' }, 503);

  // Refuse oversized bodies before reading them, and stop reading one that grows too big
  // on the way (a chunked upload has no Content-Length)
  if (parseInt(request.headers.get('Content-Length') || '0', 10) > MAX_BODY_BYTES) return json({ error: 'too-large' }, 413);
  let body;
  try {
    const raw = await readCapped(request, MAX_BODY_BYTES);
    if (raw === null) return json({ error: 'too-large' }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'bad-request' }, 400);
  }
  // A JSON object with string fields, nothing else ("null", arrays, numbers, objects)
  if (!body || typeof body !== 'object' || Array.isArray(body)
      || typeof (body.name ?? '') !== 'string' || typeof (body.message ?? '') !== 'string') {
    return json({ error: 'bad-request' }, 400);
  }
  // The bot check comes before any work on the text, so a request without a valid token
  // costs nothing beyond parsing it
  if (typeof body.token !== 'string' || !body.token || !(await verifyTurnstile(body.token, request, env))) {
    return json({ error: 'bot-check-failed', message: 'Couldn\'t verify you\'re human. Try again?' }, 403);
  }
  const name = clean(body.name ?? '').replace(/\n/g, ' ');
  const message = clean(body.message ?? '');

  const [who, legacy] = await visitorHashes(request, env);
  // don't tell a blocked visitor; their notes just never appear
  const blocked = await kv.get(`gb:block:${who}`) || (legacy !== who && await kv.get(`gb:block:${legacy}`));
  if (blocked) return json({ ok: true, message: THANKS });

  // KV counters are best effort under concurrency; each attempt also costs a fresh Turnstile pass
  const rateKey = `gb:rate:${who}`;
  const count = parseInt((await kv.get(rateKey)) || '0', 10);
  if (count >= RATE_LIMIT) return json({ error: 'rate-limited', message: 'That\'s a lot of notes. Try again in an hour.' }, 429);

  // A note that breaks the rules doesn't use up one of your tries
  const violation = ruleViolation(name, message);
  if (violation) return json({ error: violation, message: RULE_MESSAGES[violation] }, 400);

  // A spam wave that gets past the bot check fills the queue, not the storage and inbox
  const pending = (await kv.list({ prefix: 'gb:p:', limit: MAX_PENDING })).keys.length;
  if (pending >= MAX_PENDING) return json({ error: 'queue-full', message: 'I have a pile of notes to read first. Try again tomorrow?' }, 503);
  await kv.put(rateKey, String(count + 1), { expirationTtl: RATE_WINDOW_SECONDS });

  const now = Date.now();
  const note = { id: newId(now), name, message, createdAt: new Date(now).toISOString(), visitor: who };
  // Kept in the queue for the reviewer to judge, with a note on why it needs a closer look
  if (looksLikeOwner(name)) note.flag = OWNER_FLAG;

  // Spam phrases and AI-flagged notes go straight to the rejected pile (30 days, then gone).
  // The visitor sees the same thanks either way, so trolls learn nothing.
  const spam = spamPhrase(name, message);
  const ai = spam ? { checked: false } : await aiScreen(`${name}: ${message}`, env);
  if (spam || ai.unsafe) {
    note.rejectedFor = spam ? `spam: ${spam}` : `ai: ${ai.categories || 'unsafe'}`;
    await kv.put(`gb:r:${note.id}`, JSON.stringify(note), { expirationTtl: REJECTED_TTL_SECONDS });
  } else {
    note.aiChecked = ai.checked;
    await kv.put(`gb:p:${note.id}`, JSON.stringify(note));
    // One email per waiting note, until a handful are waiting
    if (pending < ALERT_WHILE_PENDING_UNDER) ctx.waitUntil(notify(note, env));
  }
  return json({ ok: true, message: THANKS });
}

const ADMIN_ACTIONS = {
  async approve(kv, id, note) {
    if (!note) return json({ error: 'not-found' }, 404);
    const { rejectedFor, ...published } = note;
    await kv.put(`gb:a:${id}`, JSON.stringify(published));
    await Promise.all([kv.delete(`gb:p:${id}`), kv.delete(`gb:r:${id}`)]);
    return json({ ok: true });
  },
  async reject(kv, id, note) {
    if (!note) return json({ error: 'not-found' }, 404);
    await kv.put(`gb:r:${id}`, JSON.stringify({ ...note, rejectedFor: 'you' }), { expirationTtl: REJECTED_TTL_SECONDS });
    await Promise.all([kv.delete(`gb:p:${id}`), kv.delete(`gb:a:${id}`)]);
    return json({ ok: true });
  },
  // remove a note from every pile
  async delete(kv, id) {
    await Promise.all(['p', 'a', 'r'].map((pile) => kv.delete(`gb:${pile}:${id}`)));
    return json({ ok: true });
  },
  // hide the note and everything its sender writes from now on
  async block(kv, id, note) {
    if (!note?.visitor) return json({ error: 'not-found' }, 404);
    await kv.put(`gb:block:${note.visitor}`, '1');
    await kv.put(`gb:r:${id}`, JSON.stringify({ ...note, rejectedFor: 'blocked' }), { expirationTtl: REJECTED_TTL_SECONDS });
    await Promise.all([kv.delete(`gb:p:${id}`), kv.delete(`gb:a:${id}`)]);
    return json({ ok: true });
  },
};

async function handleAdmin(request, env, kv) {
  if (request.method === 'GET') {
    const [pending, approved, rejected] = await Promise.all(
      ['gb:p:', 'gb:a:', 'gb:r:'].map((prefix) => listNotes(kv, prefix, MAX_ADMIN_LIST)),
    );
    const emailAlerts = Boolean(env.GUESTBOOK_EMAIL && env.NOTIFY_FROM && env.NOTIFY_TO);
    return json({
      pending, approved, rejected,
      aiScreening: Boolean(env.AI),
      emailAlerts,
      // the same limits submitNote applies, so the page can say why no email came
      alertsPaused: emailAlerts && pending.length >= ALERT_WHILE_PENDING_UNDER,
      queueFull: pending.length >= MAX_PENDING,
    });
  }
  if (request.method !== 'POST') return methodNotAllowed('GET, POST');

  // Only the review page may change things: JSON from this site, never a cross-site form post
  const origin = request.headers.get('Origin');
  if (origin && origin !== SITE_ORIGIN && origin !== new URL(request.url).origin) return json({ error: 'forbidden' }, 403);
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'json-required' }, 415);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad-request' }, 400);
  }
  const { action, id } = body && typeof body === 'object' ? body : {};
  if (!/^[\w-]{1,40}$/.test(String(id || ''))) return json({ error: 'bad-id' }, 400);
  if (!Object.hasOwn(ADMIN_ACTIONS, action)) return json({ error: 'unknown-action' }, 400);

  const note = (await kv.get(`gb:p:${id}`, 'json')) || (await kv.get(`gb:r:${id}`, 'json')) || (await kv.get(`gb:a:${id}`, 'json'));
  const res = await ADMIN_ACTIONS[action](kv, id, note);
  if (res.ok) await forgetPublished(request);
  return res;
}

// The review page holds no data (the admin API does). With Cloudflare Access configured,
// only signed-in admins may load it. In token-only mode (local dev) a browser can't send
// the token on a plain visit, so the page loads and asks for it; every API call still checks.
export async function handleAdminPage(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed('GET, HEAD');
  const accessOn = Boolean(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD);
  if (!accessOn && !env.ADMIN_TOKEN) return text('The guestbook admin is not configured yet.', 401);
  if (accessOn && !(await isAdmin(request, env))) return text('Not authorized. Sign in through Cloudflare Access.', 401);

  const res = await env.ASSETS.fetch(new Request(new URL('/admin/guestbook', request.url), { method: request.method, headers: request.headers }));
  // Replace (not add to) the asset's caching: an admin page must never be cached anywhere.
  // Its buttons publish and block, so no other site may frame it, whatever the asset carries.
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (!headers.has('Content-Security-Policy')) headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return new Response(res.body, { status: res.status, headers });
}
