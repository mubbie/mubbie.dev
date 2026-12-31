// The studio at /make. First your name and a line, and every template shows you in it. Pick one, and it
// opens beside the questions it can use, the ways it can look, and the ways to take it with you.
// Nothing is sent anywhere. Answers stay in this browser until "Start over".
import { esc } from './html.js';
import { MANY, WORDS, lines, person, toLink, zoneOk } from './answers.js';
import { make } from './build.js';
import { fill, lightOf, refresh } from './frames.js';
import { KEY, forget, forgotten, read, save } from './keep.js';
import { DECK, EVERYDAY, LIVES, QUESTIONS, nudge } from './questions.js';
import { AGENTS, CHATS, ghName, github } from './onward.js';
import { hubPanel } from './hub.js';
import { mountPad } from './pad.js';
import { PALETTES, PAPERS, SHAPES, SPACES, TYPES, styleOf } from './styles.js';
import { art } from './templates/poster.js';
import { TEMPLATES, templateOf } from './templates/index.js';
import * as live from './moves.js';

const SITE = location.origin;
const LOOK = [['palette', 'Colors', PALETTES], ['type', 'Letters', TYPES], ['paper', 'Paper', PAPERS], ['shape', 'Corners', SHAPES], ['space', 'Room', SPACES]];
const MOST = [['photos', 'Photos', ['wall', 'scrapbook', 'field', 'gazette', 'work', 'sleeve']], ['words', 'Words', ['letter', 'gazette', 'notebook', 'interview', 'now', 'index']], ['work', 'Work', ['work', 'resume', 'index', 'field', 'departures']], ['little', 'Not much yet', ['window', 'loom', 'poster', 'card', 'letter', 'now']]];
const VIEWS = ['mountains', 'city', 'sea', 'fields', 'desert', 'hills'];
const questionOf = (id) => QUESTIONS.find((q) => q.id === id);
// Browsers still use some old names for these
const NOW = { Kiev: 'Kyiv', Calcutta: 'Kolkata', Saigon: 'Ho Chi Minh City', Katmandu: 'Kathmandu', Rangoon: 'Yangon', Godthab: 'Nuuk', Faeroe: 'Faroe Islands', Asmera: 'Asmara', 'Ponape': 'Pohnpei', Truk: 'Chuuk' };
const cityOf = (zone) => { const city = (zone ?? '').split('/').pop().replaceAll('_', ' '); return NOW[city] ?? city; };
const zoneName = (zone) => (zone.includes('/') ? `${cityOf(zone)}, ${zone.split('/').slice(0, -1).reverse().join(', ').replaceAll('_', ' ').replace(/^Indian$/, 'Indian Ocean')}` : zone);
const here = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
const zones = (() => { try { return Intl.supportedValuesOf('timeZone').filter((z) => z.includes('/') && !z.startsWith('Etc/')); } catch { return []; } })();
// Four hundred places take a while to sort, so it's done once
let sorted = null;
const zoneList = (mine) => {
  sorted ??= [...new Set([here, ...zones])].filter(Boolean).map((z) => [z, zoneName(z)]).sort(((c) => ([, x], [, y]) => c.compare(x, y))(new Intl.Collator('en')));
  const all = !mine || sorted.some(([z]) => z === mine) || !zoneOk(mine) ? sorted : [[mine, zoneName(mine)], ...sorted];
  return all.map(([z, name]) => `<option value="${esc(z)}"${z === mine ? ' selected' : ''}>${esc(name)}</option>`).join('');
};
// Some designs draw their own paper, or have no corners to round. Those choices would do nothing, so they aren't offered
const OWN_PAPER = ['card', 'departures'], OFFERED = { shape: /var\(--(corner|rule)\)/, space: /var\(--(row|gap|gutter)\)/ };
export const offers = (t, look) => (look === 'paper' ? !OWN_PAPER.includes(t.id) : !OFFERED[look] || OFFERED[look].test(t.css));
// The drawings a choice is shown with
const DRAWN = { emblem: art };
const PLAIN = '<button type="button" class="st-link" data-plain>Use the palette’s</button>';
const LANGS = ['en', 'es', 'fr', 'pt', 'de', 'it', 'nl', 'sv', 'da', 'nb', 'fi', 'pl', 'cs', 'ro', 'hu', 'el', 'tr', 'ru', 'uk', 'ar', 'he', 'fa', 'ur', 'hi', 'bn', 'ta', 'te', 'pa', 'th', 'vi', 'id', 'ms', 'tl', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'sw', 'yo', 'ig', 'ha', 'idu', 'pcm', 'am', 'so', 'zu', 'af', 'ca', 'eu', 'ga', 'cy', 'ht'];
// Each language by its own name
const named = { idu: 'Idoma' }; // browsers don't know this one yet
const tongue = (code) => named[code] ??= (() => { try { const n = new Intl.DisplayNames([code], { type: 'language' }).of(code); return n[0].toLocaleUpperCase(code) + n.slice(1); } catch { return code; } })();
const some = (v) => (Array.isArray(v) ? v.some((r) => Object.entries(r).some(([k, x]) => !['label', 'of'].includes(k) && x)) : !!v?.trim?.());
// Their own day, not Greenwich's
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
// A phone or a tablet: no folders to drag, no desktop apps to open, and a tab that may be thrown away
const touch = matchMedia('(pointer: coarse)').matches;
// Another app's own browser, which often can't save a file
const INSIDE = [['Instagram', /Instagram/], ['Facebook', /FBA[NV]|FB_IAB/], ['LinkedIn', /LinkedInApp/], ['TikTok', /TikTok|musical_ly|BytedanceWebview/], ['Snapchat', /Snapchat/], ['X', /Twitter for/], ['LINE', /\bLine\//], ['WeChat', /MicroMessenger/]].find(([, is]) => is.test(navigator.userAgent))?.[0];
const PLACE = 'make-place';
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fresh = () => ({ a: { zone: here, view: 'hills' }, pick: {}, looks: {} });

export async function mountStudio(root) {
  let { a, pick, most, looks, at: left } = { ...fresh(), ...await read() }, open = false, tab = 'words', size = matchMedia('(min-width: 60rem)').matches ? 'wide' : 'phone', past = [];
  const life = Math.floor(Math.random() * LIVES), hand = DECK.map((d) => [Math.random(), d]).sort(([x], [y]) => x - y).map(([, d]) => d);
  root.classList.add('studio');
  root.innerHTML = `
<section class="st-start" aria-label="Start">
<form class="st-first" novalidate></form>
<div class="st-who"><div role="group" aria-label="Show the designs with"><button type="button" data-who="me">You</button><button type="button" data-who="rosa">Rosa</button></div><p class="st-note">Rosa is made up. She shows each design filled in.</p></div>
<p class="st-trouble st-unkept" hidden></p>
<div class="st-wall" role="list"></div>
</section>
<section class="st-room" aria-label="Your site" hidden>
<div class="st-bar"><button type="button" class="st-back">All<span> designs</span></button><h2 class="st-name" tabindex="-1"></h2>
<div class="st-swap" role="group" aria-label="Show"><button type="button" data-show="write" aria-pressed="true">Write</button><button type="button" data-show="see" aria-pressed="false">Preview</button></div></div>
<div class="st-two" data-show="write">
<div class="st-panel">
<p class="st-trouble st-unkept" hidden></p>
<div class="st-tabs" role="tablist" aria-label="Your site">${[['words', 'Words'], ['look', 'Look'], ['take', 'Take it']].map(([id, name]) => `<button type="button" role="tab" id="st-tab-${id}" aria-controls="st-${id}">${name}</button>`).join('')}</div>
${['words', 'look', 'take'].map((id) => `<div role="tabpanel" id="st-${id}" aria-labelledby="st-tab-${id}" tabindex="-1" hidden></div>`).join('')}
</div>
<div class="st-see">
<div class="st-tools"><div role="group" aria-label="Screen">${[['wide', 'Desktop'], ['phone', 'Phone']].map(([id, name]) => `<button type="button" data-size="${id}">${name}</button>`).join('')}</div><div role="group" aria-label="Light">${[['light', 'Day'], ['dark', 'Night']].map(([id, name]) => `<button type="button" data-light="${id}">${name}</button>`).join('')}</div></div>
<div class="st-frame"><iframe title="Your site"></iframe></div>
<p class="st-note st-hers" hidden>Rosa is made up. She’s here until you write something.</p>
</div>
</div>
</section>
<p class="st-said" role="status"></p>`;
  const q = (s, el = root) => el.querySelector(s), all = (s, el = root) => [...el.querySelectorAll(s)];
  const said = q('.st-said'), frame = q('.st-frame iframe'), room = q('.st-room');
  let hush = 0;
  const say = (text) => { said.textContent = ''; clearTimeout(hush); if (text) { requestAnimationFrame(() => { said.textContent = text; }); hush = setTimeout(() => { said.textContent = ''; }, 9000); } };
  let light = lightOf(), sky; // the sky follows the clock until they press Day or Night

  // Each design keeps the colors and letters picked for it
  const turnTo = (id) => { if (pick.template === id) return; if (pick.template) looks[pick.template] = pick; pick = looks[id] ?? {}; past = []; };

  // ── Keeping ──
  let warned = false, later = 0, touched = false, safe = 'all';
  const wait = (e) => e.preventDefault();
  const store = async () => {
    touched = false;
    safe = await save({ a, pick, most, looks, at: open ? pick.template : '' });
    const why = { words: 'Your photos are too big to keep here between visits. Take a copy before you close this.', nothing: 'This browser won’t keep your answers. Take a copy before you close this.' }[safe] ?? '';
    all('.st-unkept').forEach((p) => { p.hidden = !why; p.textContent = why; });
    (why && !blank() ? addEventListener : removeEventListener)('beforeunload', wait);
    if (!why || warned) return;
    warned = true;
    say(why);
  };
  const keep = () => { touched = true; clearTimeout(later); later = setTimeout(store, 400); };
  // A phone may drop the page any time it's out of sight, without another word to it
  const leaving = () => {
    clearTimeout(later);
    if (touched) store();
    try { if (open) sessionStorage.setItem(PLACE, JSON.stringify({ of: pick.template, tab, show: q('.st-two').dataset.show, y: scrollY, repo: hub?.repo })); else sessionStorage.removeItem(PLACE); } catch { /* it opens at the top */ }
  };
  addEventListener('pagehide', leaving);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });
  // Another tab started over, so this one does too. Another tab changed something, and this one isn't being used
  addEventListener('storage', async (e) => { if ((e.key === KEY || e.key === null) && !e.newValue) { forgotten(); empty(); } else if (e.key === KEY && document.hidden) { const got = await read(); if (!got) return; ({ a, pick, most, looks } = { ...fresh(), ...got }); first(); wall(); if (open) enter(pick.template, false); } });

  // ── Pages in frames. They hold no scripts. What moves in them is run from here ──
  const fontAt = (f) => `${SITE}/fonts/${f}`;
  const build = (template) => make(a.name?.trim() ? { ...a, updated: a.updated || today() } : { ...a, updated: today(), name: 'Your name', days: a.days || 'What you do goes here, the way you’d say it.' }, { ...(template === pick.template ? pick : looks[template]), template }, { fontAt });
  const how = () => ({ get light() { return light; }, get sky() { return sky; } });
  // With nothing written yet, Rosa stands in here too, so an empty page is never the first thing they see
  const blank = () => !Object.entries(a).some(([k, v]) => !['zone', 'updated'].includes(k) && some(v) && !(k === 'view' && v === 'hills'));
  const page = () => {
    const hers = blank() && her;
    q('.st-hers').hidden = !hers;
    return hers ? make(her, pick, { fontAt }) : build(pick.template);
  };

  // ── The start, and every template with you in it ──
  function first() {
    q('.st-first').innerHTML = `${['name', 'days'].map((id) => field(questionOf(id), 'st0')).join('')}
<fieldset class="st-most"><legend>What do you have the most of?</legend><div>${MOST.map(([id, name]) => `<label><input type="radio" name="most" value="${id}"${most === id ? ' checked' : ''}><span>${name}</span></label>`).join('')}</div></fieldset>
<p class="st-open">Made a site here before? <label class="st-link">Open its file to change it<input type="file" multiple accept=".html,.md,.zip,.txt${matchMedia('(pointer: coarse)').matches ? '' : ',image/jpeg'}"></label></p>
<div class="st-lone" hidden><p class="st-trouble"></p><button type="button" class="st-link" data-lone>Open it without them</button></div>${INSIDE ? `<p class="st-trouble">You’re in ${INSIDE}’s own browser, which may not let you save your site at the end. Open this page in Safari or Chrome before you start.</p>` : ''}`;
  }
  // Until there's a name to show, the designs show Rosa's
  // Their own page shows from the first thing they write, whichever question it answers
  const begun = () => Object.entries(a).some(([k, v]) => !['zone', 'city', 'lang', 'view', 'updated'].includes(k) && typeof v === 'string' && v.trim());
  let who = begun() ? 'me' : 'rosa', her = null;
  const meet = async () => { if (who === 'rosa' && !her) { try { her = await (await import('./rosa.js')).rosa(); wall(); } catch { who = 'me'; wall(); } if (open) refresh(frame, page(), how()); } };
  // The one they're looking at first, and one new page at a time, so typing and scrolling stay smooth
  const line = new Set();
  let drawing = false;
  const draw = (card) => { line.add(card); if (!drawing) { drawing = true; requestAnimationFrame(next); } };
  const gone = (card) => { const r = card.getBoundingClientRect(); return Math.max(0, r.top - innerHeight, -r.bottom); };
  function next() {
    const by = performance.now() + 6, queue = [...line].filter((c) => c.near).map((c) => [gone(c), c]).sort(([x], [y]) => x - y);
    line.clear();
    for (const [, c] of queue) line.add(c);
    for (const [, card] of queue) {
      line.delete(card);
      const el = q('iframe', card), first = !el.dataset.of;
      thumb(card);
      if (first && el.dataset.of) { // a whole new page. The next one waits until it's in
        const on = () => { clearTimeout(late); el.removeEventListener('load', on); requestAnimationFrame(next); }, late = setTimeout(on, 1500);
        el.addEventListener('load', on);
        return;
      }
      if (performance.now() > by) break;
    }
    drawing = line.size > 0;
    if (drawing) requestAnimationFrame(next);
  }
  const seen = new IntersectionObserver((es) => es.forEach((e) => { e.target.near = e.isIntersecting; if (e.isIntersecting) draw(e.target); }), { rootMargin: '400px' });
  // Twenty pages at once is a lot for a phone, so the ones far from the screen are let go
  const far = touch && new IntersectionObserver((es) => es.forEach((e) => { const el = q('iframe', e.target); if (e.isIntersecting || !el.dataset.of) return; const next = el.cloneNode(); next.removeAttribute('srcdoc'); delete next.dataset.of; el.replaceWith(next); e.target.was = null; }), { rootMargin: '2000px' });
  function thumb(card) {
    if (who === 'rosa' && !her) return;
    const el = q('iframe', card), made = who === 'rosa' ? make(her, { template: card.dataset.id }, { fontAt }) : build(card.dataset.id), now = JSON.stringify([made.css, made.body, light]);
    if (card.was === now) return;
    card.was = now;
    refresh(el, made, how());
    // Moved a moment ago, Firefox has an empty page here until the frame loads again
    const top = el.contentDocument?.documentElement;
    if (top) top.dataset.theme = light;
  }
  const order = () => { const lead = MOST.find(([id]) => id === most)?.[2] ?? []; return [...TEMPLATES].sort((x, y) => (lead.indexOf(x.id) + 1 || 99) - (lead.indexOf(y.id) + 1 || 99)); };
  function wall() {
    const box = q('.st-wall');
    all('[data-who]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.who === who));
    meet();
    if (!box.children.length) {
      for (const t of TEMPLATES) {
        const card = document.createElement('div');
        card.setAttribute('role', 'listitem'); card.className = 'st-card'; card.dataset.id = t.id;
        card.innerHTML = `<button type="button"><span class="st-mini" style="background:light-dark(${PALETTES[t.style.palette].light[0]},${PALETTES[t.style.palette].dark[0]})"><iframe tabindex="-1" aria-hidden="true" title="" inert></iframe></span><b>${esc(t.name)}</b><small>${esc(t.says)}</small></button>`;
        box.append(card); seen.observe(card); if (far) far.observe(card);
      }
      const fit = new ResizeObserver((es) => es.forEach((e) => e.target.style.setProperty('--k', e.contentRect.width / (matchMedia('(min-width: 45em)').matches ? 1200 : 390))));
      all('.st-mini', box).forEach((m) => fit.observe(m));
    }
    order().forEach((t, i) => { const card = q(`[data-id="${t.id}"]`, box); if (box.children[i] !== card) box.insertBefore(card, box.children[i]); });
    all('.st-card', box).forEach((c) => { if (c.near) draw(c); });
  }

  // ── The questions ──
  const thinOf = {};
  function field(qn, at = 'st') {
    const id = `${at}-${qn.id}`, v = a[qn.id] ?? '', sample = qn.samples?.[life % qn.samples.length] ?? '';
    const note = `${qn.note ? `<p id="${id}-note" class="st-note">${qn.note}</p>` : ''}`, by = qn.note ? ` aria-describedby="${id}-note"` : '';
    const head = `<div class="st-q" data-q="${qn.id}">`, ways = qn.ways ? `<button type="button" class="st-way" data-way="${qn.id}">Ask me another way</button>` : '';
    const label = (forId = id) => `<label for="${forId}">${qn.ask}</label>`;
    const box = (rows) => `<textarea id="${id}" data-a="${qn.id}" rows="${rows}"${qn.kind === 'links' ? ' autocapitalize="off" autocorrect="off" spellcheck="false"' : ''} placeholder="${esc(sample)}"${by}>${esc(v)}</textarea>`;
    if (qn.kind === 'line' || qn.kind === 'date') return `${head}${label()}${note}<input id="${id}"${qn.kind === 'date' ? ' type="date"' : ''} data-a="${qn.id}" value="${esc(v)}" placeholder="${esc(sample)}" autocomplete="${qn.fill ?? 'off'}" enterkeyhint="done"${qn.id === 'name' ? ' autocapitalize="words"' : ''}${by}><p class="st-nudge" aria-live="polite"></p></div>`;
    if (qn.kind === 'text' || qn.kind === 'lines' || qn.kind === 'long') return `${head}${label()}${note}${box({ text: 2, lines: 3, long: 7 }[qn.kind])}<p class="st-nudge" aria-live="polite"></p>${ways}</div>`;
    if (qn.kind === 'links') return `${head}${label()}${note}${box(3)}<ul class="st-became" aria-live="polite">${became()}</ul></div>`;
    if (qn.kind === 'place') return `${head}${label()}${note}<div class="st-place"><input id="${id}" data-a="city" value="${esc(a.city ?? '')}" placeholder="${esc(sample)}" autocomplete="address-level2"${by}><select data-a="zone" aria-label="Time zone">${zoneList(a.zone)}</select></div></div>`;
    if (qn.kind === 'view') return `${head}<fieldset class="st-views"><legend>${qn.ask}</legend><div>${VIEWS.map((n, i) => `<label><input type="radio" name="view" data-a="view" value="${n}"${a.view === n ? ' checked' : ''}><i style="background-position:${i * 20}% 0"></i><span>${n[0].toUpperCase()}${n.slice(1)}</span></label>`).join('')}</div></fieldset></div>`;
    if (qn.kind === 'photo') return `${head}${label()}${note}${picture(id, 'photo', a.photo)}${a.photo ? `<label class="st-small" for="${id}-alt">What’s in it, for someone who can’t see it?</label><input id="${id}-alt" data-a="alt" value="${esc(a.alt ?? '')}">` : ''}</div>`;
    if (qn.kind === 'sign') return `${head}<p class="st-label" id="${id}-label">${qn.ask}</p>${note}<div class="st-pad" data-pad></div></div>`;
    if (qn.kind === 'choice') return `${head}<fieldset class="st-choice${DRAWN[qn.id] ? ' st-drawn' : ''}"><legend>${qn.ask}</legend>${note}<div>${qn.choices.map(([val, name]) => `<label><input type="radio" name="${qn.id}" data-a="${qn.id}" value="${esc(val)}"${(a[qn.id] ?? '') === val ? ' checked' : ''}>${DRAWN[qn.id] ? `<i>${DRAWN[qn.id][val] ? `<svg viewBox="-204 -204 408 408" aria-hidden="true" fill="none" stroke="currentColor" style="--paper:var(--bg)">${DRAWN[qn.id][val]}</svg>` : esc((a.name?.trim() || '?')[0])}</i>` : ''}<span>${esc(name)}</span></label>`).join('')}</div></fieldset></div>`;
    if (qn.kind === 'deck') return `${head}<p class="st-label">${qn.ask}</p>${note}${deckOf()}</div>`;
    // Rows, and photos, which are rows that start with a picture
    const rows = a[qn.id]?.length ? a[qn.id] : qn.kind === 'photos' ? [] : [{}];
    return `${head}<p class="st-label">${qn.ask}</p>${note}
<ol class="st-rows">${rows.map((r, i) => `<li>${qn.kind !== 'photos' ? '' : r.photo ? `<img src="${esc(r.photo)}" alt="${esc(r.alt || `Photo ${i + 1}`)}">` : `<div class="st-cell">${picture(`${at}-photos-${i}-photo`, `photos.${i}`, '')}</div>`}${qn.fields.map((f) => rowField(qn, f, r, i, at)).join('')}
${rows.length > 1 || some([r]) ? `<div class="st-row-tools">${i ? `<button type="button" data-row="up" data-of="${qn.id}" data-i="${i}" aria-label="Move up, ${qn.kind === 'photos' ? 'photo ' : ''}${i + 1}">Move up</button>` : ''}<button type="button" data-row="drop" data-of="${qn.id}" data-i="${i}" aria-label="Take it off, ${qn.kind === 'photos' ? 'photo ' : ''}${i + 1}">Take it off</button></div>` : ''}</li>`).join('')}</ol>
${qn.kind === 'photos' ? `<label class="st-link">Add photos<input type="file" accept="image/*" multiple data-many="${qn.id}"></label>` : `<button type="button" class="st-link" data-row="add" data-of="${qn.id}">${qn.more}</button>`}${ways}<p class="st-nudge" aria-live="polite"></p></div>`;
  }
  function rowField(qn, [key, name, kind, samples], r, i, at) {
    const id = `${at}-${qn.id}-${i}-${key}`, data = `id="${id}" data-r="${qn.id}" data-i="${i}" data-k="${key}"`, sample = esc(samples?.[life % samples.length] ?? '');
    if (kind === 'photo') return `<div class="st-cell"><span class="st-small">${name}</span>${picture(id, `${qn.id}.${i}`, r.photo)}${r.photo ? `<label class="st-small" for="${id}-alt">What’s in it, for someone who can’t see it?</label><input id="${id}-alt" data-r="${qn.id}" data-i="${i}" data-k="alt" value="${esc(r.alt ?? '')}">` : ''}</div>`;
    return `<div class="st-cell${['year', 'date', 'years'].includes(key) ? ' st-short' : ''}"><label class="st-small" for="${id}">${name}</label>${kind === 'text' || kind === 'long' ? `<textarea ${data} rows="${kind === 'long' ? 6 : 2}" placeholder="${sample}">${esc(r[key] ?? '')}</textarea>` : `<input ${data}${kind === 'date' ? ' type="date"' : ''}${kind === 'link' ? ' inputmode="url" autocapitalize="off"' : ''} value="${esc(r[key] ?? '')}" placeholder="${sample || ' '}">`}</div>`;
  }
  const picture = (id, of, src) => `<div class="st-pick">${src ? `<img src="${esc(src)}" alt="">` : ''}<label class="st-link">${src ? 'Choose another' : 'Choose a photo'}<input id="${id}" type="file" accept="image/*" data-photo="${of}"></label>${src ? `<button type="button" class="st-link" data-off="${of}">Take it off</button>` : ''}</div>`;
  const became = () => lines(a.links).map((l) => { const to = toLink(l); return `<li${to ? '' : ' class="st-odd"'}>${to ? `${esc(to.name)}${to.kind === 'mail' ? ', opens their mail app' : to.kind === 'phone' ? '. Your number will be public' : ''}` : /^@/.test(l) ? `${esc(l)} needs the whole address, like instagram.com/${esc(l.slice(1))}` : `“${esc(l)}” isn’t a link yet. Paste the address of your page`}</li>`; }).join('');
  function deckOf() {
    const held = a.deck ?? [], used = held.map((d) => d.of ?? d.label), next = hand.find(([, label]) => !used.includes(label));
    return `<ol class="st-deck">${held.map((d, i) => `<li><label class="st-small" for="st-deck-${i}">${(DECK.find(([, l]) => l === d.label) ?? DECK.find(([, l]) => l === d.of))?.[0] ?? esc(d.label)}</label><input id="st-deck-${i}" data-r="deck" data-i="${i}" data-k="answer" value="${esc(d.answer ?? '')}">${a.lang && a.lang !== 'en' ? `<label class="st-small" for="st-deck-${i}-label">What the page calls it</label><input id="st-deck-${i}-label" data-r="deck" data-i="${i}" data-k="label" value="${esc(d.label ?? '')}">` : ''}<button type="button" class="st-link" data-row="drop" data-of="deck" data-i="${i}">Take it off</button></li>`).join('')}</ol>
${held.length < 3 && next ? `<div class="st-dealt"><p>${next[0]}</p><button type="button" data-deal="keep">Answer it</button><button type="button" class="st-link" data-deal="next">Deal another</button></div>` : ''}`;
  }
  // On a phone the tabs are a long way back up
  const onTo = (id, name) => `<button type="button" class="st-main st-onto" data-onto="${id}">${name}</button>`;
  function wordsTab() {
    const asks = templateOf(pick.template).asks, on = QUESTIONS.filter((qn) => EVERYDAY.includes(qn.id) || asks.includes(qn.id));
    const kept = QUESTIONS.filter((qn) => !on.includes(qn) && some(a[qn.id]) && !['view', 'signature', 'updated'].includes(qn.id));
    q('#st-words').innerHTML = `<p class="st-note">Only your name is needed. You can change everything later, and three answers make a page.</p>
<form novalidate>${on.map((qn) => field(qn)).join('')}</form>
${kept.length ? `<p class="st-note">${templateOf(pick.template).name} doesn’t show ${kept.map((qn) => `“${qn.ask}”`).join(', ')}. Your answers are kept for the designs that do.</p>` : ''}
${small()}
<div class="st-friend"><p>Stuck? People describe their friends better than themselves.</p><button type="button" class="st-link" data-copy-friend>Copy a message to send a friend</button></div>
${onTo('look', 'Next, the look')}`;
    all('[data-pad]').forEach((el) => mountPad(el, a.signature, (path) => { a.signature = path; changed(); }));
  }

  // The few words the design adds around theirs. Only the ones on this page, found by swapping each for a mark
  function small() {
    const marked = make({ ...a, name: a.name || 'x', words: Object.fromEntries(Object.keys(WORDS).map((k) => [k, `§${k}§`])) }, { ...pick }).body;
    const words = person({ lang: a.lang }).words, on = Object.keys(WORDS).filter((k) => marked.includes(`§${k}§`));
    return `<details class="st-more"${a.lang && a.lang !== 'en' ? ' open' : ''}><summary>Another language, or other small words</summary>
<div class="st-q"><label for="st-lang">Your page is in</label><select id="st-lang" data-a="lang">${LANGS.map((c) => `<option value="${c}"${(a.lang || 'en') === c ? ' selected' : ''}>${esc(tongue(c))}</option>`).join('')}</select></div>
${on.map((k) => `<div class="st-cell"><label class="st-small" for="st-word-${k}">In place of “${esc(words[k])}”</label><input id="st-word-${k}" data-w="${k}" maxlength="80" value="${esc(a.words?.[k] ?? '')}" placeholder="${esc(words[k])}"></div>`).join('')}</details>`;
  }

  // ── The look ──
  function lookTab() {
    const style = styleOf(pick, templateOf(pick.template).style), name = esc(a.name?.trim() || 'Your name'), days = esc((a.days?.trim() || 'What you do goes here').split(/\s+/).slice(0, 5).join(' '));
    const face = (t) => `font: ${t.display[3]} 1.5rem/1.1 ${esc(t.display[0].stack)}; letter-spacing: ${t.display[5]}em`;
    const inside = {
      palette: (p) => `<i class="st-chip" style="--p:${p[light][0]};--i:${p[light][1]};--a:${p[light][4]}"></i><span>${p.name}</span>`,
      type: (t) => `<b style='${face(t).replaceAll('&quot;', '"')}'>${name}<q style='font: ${t.text[3]} 0.9375rem/1.35 ${esc(t.text[0].stack).replaceAll('&quot;', '"')}'>${days}</q></b><span>${t.name}</span>`,
      paper: (p) => `<i class="st-sheet" style='${p.css ? `--ink:${PALETTES[style.palette][light][1]};background:${p.css}, ${PALETTES[style.palette][light][0]}` : `background:${PALETTES[style.palette][light][0]}`}'></i><span>${p.name}</span>`,
      shape: (s) => `<i class="st-corner" style="--c:${s.corner};--r:${s.rule}"></i><span>${s.name}</span>`,
      space: (s) => `<i class="st-room-i" style="--g:${s.row * 0.4}rem"></i><span>${s.name}</span>`,
    };
    q('#st-look').innerHTML = `<div class="st-deal"><button type="button" class="st-main" data-deal-look>Surprise me</button><button type="button" class="st-link" data-undo${past.length ? '' : ' hidden'}>Go back one</button></div>
${LOOK.filter(([k]) => offers(templateOf(pick.template), k)).map(([k, title, set]) => `<fieldset class="st-look st-${k}"><legend>${title}</legend><div>${Object.entries(set).map(([id, s]) => `<label><input type="radio" name="${k}" value="${id}"${style[k] === id ? ' checked' : ''}>${inside[k](s)}</label>`).join('')}</div>
${k === 'palette' ? `<div class="st-own"><label for="st-accent">Your own accent</label><input id="st-accent" type="color" value="${style.accent || PALETTES[style.palette][light][4]}">${style.accent ? PLAIN : ''}</div>` : ''}</fieldset>`).join('')}
${onTo('take', 'Next, take it')}`;
  }
  function deal() {
    past.push({ ...pick });
    const any = (list, not) => { const l = list.filter((x) => x !== not); return l[Math.floor(Math.random() * l.length)]; }, now = styleOf(pick, templateOf(pick.template).style), set = any(TEMPLATES).style;
    pick = { template: pick.template, palette: any(Object.keys(PALETTES), now.palette), type: any(Object.keys(TYPES), now.type), shape: set.shape, space: set.space, paper: set.paper };
  }

  // ── Taking it ──
  // Their GitHub name stays in this browser, like the rest. Often it's already in their links
  let hub = null;
  const hubOf = () => (hub ??= { user: lines(a.links).map((l) => (/github\.com\//i.test(l) ? ghName(l) : '')).find(Boolean) ?? '', repo: '' });
  function hubSteps() {
    const to = github(hubOf().user, hub.repo);
    if (!to) return hub.user.trim() ? '<p class="st-note">That doesn’t look like a GitHub name. It’s the part after github.com/ on your profile.</p>' : '';
    const out = (href, text) => `<a class="st-link" href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
    return `<ol class="st-steps"><li>${out(to.make, 'Make the repository')}. It opens filled in, so press Create repository.</li><li>On the page that comes up, choose “uploading an existing file”, add your index.html and commit it.</li><li>${out(to.pages, 'Turn on Pages')}. Pick “Deploy from a branch”, then main, then Save.</li></ol>
<p>Your site will be at <b>${esc(to.address)}</b>. The first time can take ten minutes, and everything in the repository is public.</p>
<div class="st-cell"><label class="st-small" for="st-repo">Already have a site at ${esc(to.root)}? Call this one something else</label><input id="st-repo" value="${esc(hub.repo)}" placeholder="${esc(to.root)}" autocapitalize="off" spellcheck="false"></div>
<details><summary>I’d rather type it</summary><p>Unzip the folder below, then run these beside it. They use <a href="https://cli.github.com">gh</a>, GitHub’s own tool.</p><pre tabindex="0" role="region" aria-label="Commands for GitHub">${esc(to.commands)}</pre><button type="button" class="st-link" data-copy-gh>Copy the commands</button></details>`;
  }
  const away = (href, text) => `<a class="st-link" href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  const listed = (all) => `${all.slice(0, -1).join(', ')} or ${all.at(-1)}`;
  let hubOn = false;
  const saver = hubPanel({
    siteOf: async () => { const { take, scripts, fonts } = await pack(); return take.filesOf(a, { ...pick, ...styleOf(pick, templateOf(pick.template).style) }, { scripts, fonts }); },
    wanted: () => hub?.repo ?? '',
    sameTab: touch,
    // On a phone GitHub opens in this tab and comes back to it. A second tab could find this one thrown away
    here: async () => { if (!touch) return false; await store(); if (safe !== 'all') return false; leaving(); return true; },
    hear: (words) => { const el = q('.st-hub-hear'); if (el) el.textContent = words; },
  });
  function takeTab() {
    const byHand = `<div class="st-cell"><label class="st-small" for="st-gh">Your GitHub name</label><input id="st-gh" value="${esc(hubOf().user)}" autocapitalize="off" spellcheck="false" autocomplete="off"></div><div class="st-hub-steps">${hubSteps()}</div>`;
    // Links with room for a thumb
    const apart = (all) => `<span class="st-next">${all.join('')}</span>`;
    const site = (name, href) => away(href, name), sites = [site('Cloudflare', 'https://cloudflare.com/drop'), site('Vercel', 'https://vercel.com/drop')];
    const minute = `<div class="st-spot"><h4>In a minute, with no account</h4>
<ol class="st-steps"><li>Download your site. All of it is one file, called index.html.<button type="button" class="st-main" data-take="file">Download my site</button>${canSend() ? '<button type="button" class="st-link" data-take="send">Or send the file somewhere</button>' : ''}</li>
${touch ? `<li>Open one of these and choose that file. It’ll be in your downloads.${apart(sites)}Your site is online right away. A free account, made within the hour, keeps it there.</li>`
      : `<li>Drop that file on ${listed(sites)}. It’s online right away. A free account, made within the hour, keeps it there.</li>`}</ol></div>`;
    const theirs = `<div class="st-spot st-hub"><h4>On your GitHub</h4>
<div class="st-hub-press" hidden><div class="st-hub-box"></div><p class="st-hub-hear" role="status"></p></div>
<details class="st-hub-hand"><summary>Do it step by step</summary>${byHand}</details></div>`;
    const chats = CHATS.map(({ name, href }) => away(href, name));
    q('#st-take').innerHTML = `
<section class="st-way-out"><h3>Put it online</h3>
<p>Every way here is free. Pick whichever you like.</p>
${touch && hubOn ? theirs + minute : minute + theirs}
<details class="st-spot"><summary>More places</summary>
<ul class="st-spots">${touch ? '' : `<li><b>Netlify</b> takes a folder. Download the folder below, unzip it and drop only the site folder on ${away('https://app.netlify.com/drop', 'Netlify Drop')}.</li>`}
<li><b>Neocities</b> gives handmade sites a home, with 1 GB of room. ${away('https://neocities.org', 'Make a free site')}, then upload your index.html over the one that’s there.</li>
<li><b>Somewhere you already have.</b> If you pay for web hosting, or have a server, upload what’s in the site folder.</li>
${touch ? '' : '<li><b>From the terminal.</b> Unzip the folder and run <code>npx vercel site</code> or <code>npx surge site</code>.</li>'}</ul></details></section>
<section class="st-way-out"><h3>Keep building it</h3>
${touch ? `<p>You can carry on from here. Copy your answers and paste them into one of these.</p>
<button type="button" class="st-main st-second" data-take="words">Copy my answers</button>${apart(chats)}
<p>For later, on a computer, there’s a folder. It has your site in tidy files, your answers in me.md, and a skill that teaches ${listed(AGENTS.map(({ name }) => name))} to take it anywhere from here.</p>
<button type="button" class="st-main st-second" data-take="folder">Download the folder</button>` : `<p>The folder has your site in tidy files, your answers in me.md, and a skill that teaches an agent to take it anywhere from here. All twenty designs are in it.</p>
<button type="button" class="st-main st-second" data-take="folder">Download the folder</button>
<p>Then start in ${listed(AGENTS.map(({ name, href }) => away(href, name)))}, or open it in any editor.</p>
<p>Prefer to chat? <button type="button" class="st-link" data-take="words">Copy my answers</button> and paste them into ${listed(chats)}.</p>`}
<details class="st-agent"><summary>Two more things an agent should know</summary>
<div class="st-q"><label for="st-voice">How do you write?</label><p class="st-note" id="st-voice-note">Paste two or three texts you really sent, one per line.</p><textarea id="st-voice" data-a="voice" rows="3" aria-describedby="st-voice-note">${esc(a.voice ?? '')}</textarea></div>
<div class="st-q"><label for="st-off">What stays off your site?</label><p class="st-note" id="st-off-note">One per line. This goes to your agent and never on the page.</p><textarea id="st-off" data-a="off" rows="3" aria-describedby="st-off-note">${esc(a.off ?? '')}</textarea></div></details></section>
<section class="st-way-out"><h3>Change it later</h3><p>Open your file here again and everything is where you left it. Your own address, a link preview and the rest are in <a class="st-link" href="/steal#ship">the guide</a>.</p></section>
<p class="st-note">Everything happens in this browser. Nothing you wrote and none of your photos leave it<span class="st-hub-press" hidden>, unless you save your site to your own GitHub</span>.</p>
<p class="st-note"><button type="button" class="st-link" data-again>Start over</button></p>`;
    // The button shows up once the site says it's ready to be pressed
    const press = q('div.st-hub-press');
    saver.ready().then((on) => { if (!press.isConnected) return; if (!on) { q('.st-hub-hand').open = true; return; } all('.st-hub-press').forEach((x) => { x.hidden = false; }); q('.st-hub-hand summary').textContent = 'Or do it step by step'; saver.mount(q('.st-hub-box')); });
  }
  // Whether this browser can hand a file to Messages, Mail or another app
  const canSend = () => { try { return touch && navigator.canShare({ files: [new File([''], 'index.html', { type: 'text/html' })] }); } catch { return false; } };
  let packed = null;
  const get = async (path, as) => { const r = await fetch(path); if (!r.ok) throw new Error(`${path} ${r.status}`); return as === 'uri' ? new Promise((done) => { const f = new FileReader(); f.onload = () => done(f.result.replace(/^data:[^;,]*/, 'data:font/woff2')); r.blob().then((b) => f.readAsDataURL(b)); }) : r.text(); };
  const every = async (names, path, as) => Object.fromEntries(await Promise.all(names.map(async (n) => [n, await get(path(n), as)])));
  // Fetched as soon as the studio opens, so a download works even if the connection goes
  function pack() {
    packed ??= (async () => {
      const files = [...new Set(Object.values(TYPES).flatMap((t) => [t.display[0], t.text[0], t.small[0]]).flatMap((f) => f.files.map(([n]) => n)))];
      const [take, scripts, fonts, legal] = await Promise.all([import('./take.js'), every(Object.keys(live), (n) => `/js/maker/live/${n}.js`), every(files, (n) => `/fonts/${n}`, 'uri'), get('/fonts/OFL.txt')]);
      return { take, scripts, fonts: { ...fonts, 'OFL.txt': legal } };
    })().catch((e) => { packed = null; throw e; });
    return packed;
  }
  // Only the folder carries the skill, so only the folder waits for it
  async function skillWith(fonts) {
    const list = JSON.parse(await get('/skills/personal-site/files.json'));
    return { ...await every(list, (n) => `/skills/personal-site/${n}`), ...Object.fromEntries(Object.entries(fonts).map(([n, v]) => [`assets/fonts/${n}`, v])) };
  }
  const give = (what, name) => { const url = URL.createObjectURL(what instanceof Blob ? what : new Blob([what], { type: 'text/html' })); Object.assign(document.createElement('a'), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 120000); };
  async function takeIt(how, button) {
    if (!a.name?.trim()) { say('It needs your name first.'); show('words'); q('#st-name')?.focus(); return; }
    button.disabled = true;
    try {
      const { take, scripts, fonts } = await pack(), whole = { ...pick, ...styleOf(pick, templateOf(pick.template).style) };
      if (how === 'file') { const on = take.onPage(a, whole); give(take.oneFile(a, whole, { scripts, fonts }, on), 'index.html'); say(`That’s your site, a file called index.html. Next, put it online.${take.leftOut(a, whole, on) ? ' It holds what this design shows. The folder keeps all your answers.' : ''}`); }
      if (how === 'send') await navigator.share({ files: [new File([take.oneFile(a, whole, { scripts, fonts })], 'index.html', { type: 'text/html' })] }).catch((e) => { if (e.name !== 'AbortError') throw e; });
      if (how === 'folder') { give(take.folder(a, whole, { scripts, fonts, skill: await skillWith(fonts) }), 'my-website.zip'); say('That’s your folder. Unzip it and open READ ME FIRST. Only the site folder goes online.'); }
      if (how === 'words') { const { SITE_PROMPT } = await import('../terminal/commands/make.js'); await navigator.clipboard.writeText(take.forAgent(a, whole, SITE_PROMPT)); say('Copied. Paste it to your agent and it’ll start from here.'); }
    } catch (e) { console.warn(e); say(how === 'words' ? 'Your browser didn’t let me copy that.' : 'That didn’t work. Check your connection and try again.'); }
    button.disabled = false; button.focus();
  }

  // ── Moving around ──
  function show(id) {
    tab = id; q('.st-two').dataset.tab = id;
    all('[role=tab]').forEach((t) => { const on = t.id === `st-tab-${id}`; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    all('[role=tabpanel]').forEach((p) => { p.hidden = p.id !== `st-${id}`; });
    ({ words: wordsTab, look: lookTab, take: takeTab })[id]();
    // On a phone the page shows beside its colors and letters, and nowhere else but Preview
    if (id === 'look' && open && frame.offsetParent) { fit(); refresh(frame, page(), how()); }
  }
  function enter(id, jump = true) {
    pick = { ...pick, template: templateOf(id).id }; open = true; a.updated ||= today();
    q('.st-start').hidden = true; room.hidden = false;
    history.scrollRestoration = 'manual'; // it goes back to its place by itself
    q('.st-name').textContent = templateOf(id).name;
    show(tab); fit(); keep();
    // The questions come up at once, and the page a moment after
    requestAnimationFrame(() => setTimeout(() => { if (open && pick.template === templateOf(id).id) fill(frame, page(), how()); }));
    saver.ready().then((on) => { hubOn = on; });
    // Once it's open and still
    setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => pack().catch(() => { /* tried again when they press download */ })), 1500);
    if (jump) { wrote = 0; view('write'); scrollTo({ top: 0, behavior: 'instant' }); q('.st-name').focus({ preventScroll: true }); }
  }
  // An open design has its own address, so the back button and a swipe back close it and stay here
  const inside = () => TEMPLATES.find((t) => location.hash === `#${t.id}`)?.id;
  const step = (id) => { if (inside() !== id) history.pushState({ opened: true }, '', `#${id}`); enter(id); };
  addEventListener('popstate', () => {
    const id = inside();
    if (id && (!open || id !== pick.template)) { turnTo(id); enter(id); } else if (!id && open && !document.getElementById(location.hash.slice(1))) leave();
  });
  // Writing and looking each keep their place on a phone
  let wrote = 0, last = '';
  function view(id) {
    const two = q('.st-two');
    if (two.dataset.show === 'write' && id === 'see') wrote = scrollY;
    if (two.dataset.show === id) return;
    two.dataset.show = id;
    all('.st-swap button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.show === id));
    fit(); refresh(frame, page(), how());
    scrollTo({ top: id === 'write' ? wrote : room.offsetTop, behavior: 'instant' });
    if (id === 'see' && tab === 'words' && last) setTimeout(() => look(last), 200);
  }
  function leave() {
    open = false; room.hidden = true; q('.st-start').hidden = false; first(); wall(); keep();
    history.scrollRestoration = 'auto';
    const card = q(`.st-card[data-id="${pick.template}"] button`); card?.scrollIntoView({ block: 'center', behavior: 'instant' }); card?.focus({ preventScroll: true });
  }
  const empty = () => { history.replaceState(null, '', location.pathname); ({ a, pick, looks } = fresh()); most = undefined; past = []; tab = 'words'; who = 'rosa'; hub = null; leave(); clearTimeout(later); touched = false; };
  // A desktop page is drawn at its real width and shown smaller. A phone is a phone
  function fit() {
    all('button[data-size]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === size));
    all('button[data-light]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.light === light));
    q('.st-frame').dataset.size = size;
    const w = q('.st-frame').clientWidth;
    if (w) q('.st-frame').style.setProperty('--k', size === 'wide' ? Math.min(1, w / 1200) : Math.min(1, w / 390));
  }
  new ResizeObserver(fit).observe(q('.st-see'));
  new ResizeObserver(([e]) => { const h = e.target.offsetHeight; if (h) room.style.setProperty('--bar', `${h}px`); }).observe(q('.st-bar'));
  new ResizeObserver(([e]) => { const h = e.target.offsetHeight; if (h) room.style.setProperty('--tabs', `${h}px`); }).observe(q('.st-tabs'));
  function lit(to) { light = to; for (const f of all('iframe')) if (f.contentDocument?.documentElement) { f.contentDocument.documentElement.dataset.theme = to; if (sky && f.dataset.of === 'window') { f.contentDocument.documentElement.dataset.sky = sky; f.contentDocument.dispatchEvent(new f.contentWindow.Event('redraw')); } } fit(); if (tab === 'look' && open) lookTab(); all('.st-card').forEach((c) => { c.was = null; }); }
  new MutationObserver(() => { const to = document.documentElement.dataset.theme; if (to !== light) lit(to); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  let soon = 0, picking = false; // a color dragged around is one step to go back
  const changed = (now = false) => { keep(); clearTimeout(soon); soon = setTimeout(() => { if (!open) wall(); else if (frame.offsetParent) refresh(frame, page(), how()); }, now ? 0 : 120); };
  const nearTo = { made: '.made', lately: '.lately', links: '.find', view: 'canvas', city: '.clock', zone: '.clock', ask: '.ask', deck: '.deck', emblem: '.emblem', letter: '.letter', signature: '.signature', loves: '.loves', stops: '.stops', photos: '.photos' };
  // Bring the part they're writing into view
  function look(id) {
    const doc = frame.contentDocument, win = frame.contentWindow, part = doc?.querySelector(nearTo[id] ?? '.nothing');
    if (!part) return;
    const r = part.getBoundingClientRect();
    if (r.top < 0 || r.bottom > win.innerHeight) win.scrollTo({ top: r.top + win.scrollY - win.innerHeight / 3, behavior: quiet() ? 'instant' : 'smooth' });
  }

  root.addEventListener('submit', (e) => { e.preventDefault(); if (touch) document.activeElement?.blur(); if (e.target.matches('[data-hub-name]')) saver.name(q('#st-hub-name').value); });
  root.addEventListener('input', (e) => {
    const { a: id, r, i, k, w } = e.target.dataset;
    if (e.target.type === 'file') return;
    if (e.target.id === 'st-gh') { hub.user = e.target.value; q('.st-hub-steps').innerHTML = hubSteps(); return; }
    if (e.target.id === 'st-repo') { hub.repo = e.target.value; const at = e.target.selectionStart; q('.st-hub-steps').innerHTML = hubSteps(); const again = q('#st-repo'); again?.focus(); again?.setSelectionRange(at, at); return; }
    if (e.target.name === 'most') { most = e.target.value; wall(); keep(); return; }
    if (w) { a.words = { ...a.words, [w]: e.target.value }; changed(); return; }
    if (id) {
      if (id === 'zone' && (!a.city || [here, ...zones].some((z) => cityOf(z) === a.city))) { const city = e.target.closest('.st-place').querySelector('input'); city.value = a.city = cityOf(e.target.value); }
      a[id] = e.target.value;
      who = begun() ? 'me' : 'rosa';
      if (id === 'links') q('.st-became').innerHTML = became();
      const qn = questionOf(id), note = e.target.closest('.st-q')?.querySelector('.st-nudge');
      // It goes as soon as the answer gets better, and only comes when they stop
      if (note) { clearTimeout(thinOf[id]); if (!nudge(qn?.thin, a[id])) note.textContent = ''; thinOf[id] = setTimeout(() => { const t = nudge(qn?.thin, a[id]); if (note.textContent !== t) note.textContent = t; }, 1200); }
      last = id; changed(); setTimeout(() => open && look(id), 200);
      if (id === 'lang') { wordsTab(); q('.st-more').open = true; q('#st-lang').focus({ preventScroll: true }); }
    } else if (r) {
      const list = a[r]?.length ? a[r] : (a[r] = [{}]);
      list[i] = { ...list[i], [k]: e.target.value };
      last = r; changed(); setTimeout(() => open && look(r), 200);
    } else if (e.target.id === 'st-accent') {
      if (!picking) { picking = true; past.push({ ...pick }); q('[data-undo]').hidden = false; }
      pick = { ...pick, accent: e.target.value }; if (!q('.st-own [data-plain]')) e.target.parentNode.insertAdjacentHTML('beforeend', PLAIN); changed(true); } else if (LOOK.some(([key]) => key === e.target.name)) {
      past.push({ ...pick }); pick = { ...pick, [e.target.name]: e.target.value }; if (e.target.name === 'palette') delete pick.accent;
      const { name, value } = e.target; lookTab(); q(`#st-look input[name="${name}"][value="${value}"]`).focus({ preventScroll: true }); changed(true);
    }
  });
  let asking = null; // a file that came without its photos
  const bring = (got) => {
    a = { ...fresh().a, ...got.a }; pick = got.pick; looks = {}; past = []; who = begun() ? 'me' : 'rosa'; store();
    if (got.pick.template) step(got.pick.template); else { first(); wall(); }
    say(`Welcome back${a.name ? `, ${a.name}` : ''}.`);
  };
  const spot = (of) => { const [kind, i] = of.split('.'); return i === undefined ? [a, 'photo'] : [(a[kind]?.length ? a[kind] : (a[kind] = [{}]))[i], 'photo']; };
  // Its list follows the page, so it's made again each time it opens
  root.addEventListener('toggle', (e) => { if (e.target.matches('.st-more[open]') && !e.target.contains(document.activeElement?.closest('input, select'))) { const now = document.createElement('div'); now.innerHTML = small(); e.target.replaceChildren(...now.firstChild.childNodes); q('summary', e.target).focus({ preventScroll: true }); } }, true);
  root.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.id === 'st-accent') picking = false;
    if (el.type !== 'file' || !el.files.length) return;
    const { smaller } = await import('./photos.js');
    if (el.closest('.st-open')) {
      const { openFiles } = await import('./take.js');
      let got = null;
      try { got = await openFiles(el.files); } catch { /* said below */ }
      el.value = '';
      if (!got) { say('I couldn’t find a site from here in that. Try your index.html, your me.md or the whole folder.'); return; }
      if (got.missing) { asking = got; const box = q('.st-lone'); q('p', box).textContent = `That file has ${got.missing === 1 ? 'a photo' : `${got.missing} photos`} that didn’t come with it. Choose the whole my-website.zip to bring ${got.missing === 1 ? 'it' : 'them'} back.`; box.hidden = false; q('button', box).focus(); return; }
      bring(got);
      return;
    }
    if (el.dataset.many) {
      const id = el.dataset.many, bad = [], from = a[id]?.length ?? 0;
      const fits = Math.min(30, MANY - from);
      if (el.files.length > 1 && fits > 0) say('Getting your photos ready.');
      for (const f of [...el.files].slice(0, Math.max(0, fits))) try { (a[id] ??= []).push({ photo: await smaller(f, 1200) }); } catch { bad.push(f.name); }
      wordsTab(); changed(true); (q('input', all(`[data-q="${id}"] li`)[from]) ?? q(`[data-many="${id}"]`))?.focus(); say(bad.length ? `${bad.join(', ')} wouldn’t open. Try a JPG or a PNG.` : el.files.length <= fits ? '' : fits === 30 ? 'That’s the first 30. Add the rest the same way.' : `${MANY} photos is as many as fit here, so ${el.files.length - Math.max(0, fits)} didn’t go in.`);
      return;
    }
    const of = el.dataset.photo;
    try { const uri = await smaller(el.files[0], of === 'photo' ? 720 : 1200), [at, key] = spot(of); at[key] = uri; wordsTab(); changed(true); q(`[id="${el.id}-alt"]`)?.focus(); say(''); } catch { el.value = ''; say('That photo wouldn’t open. Try a JPG or a PNG.'); }
  });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (b.closest('.st-card')) { turnTo(b.parentNode.dataset.id); step(b.parentNode.dataset.id); }
    else if (b.classList.contains('st-back')) { if (history.state?.opened) history.back(); else { history.replaceState(null, '', location.pathname); leave(); } }
    else if (d.lone !== undefined) bring(asking);
    else if (d.onto) { show(d.onto); scrollTo({ top: room.offsetTop, behavior: 'instant' }); q(`#st-tab-${d.onto}`).focus({ preventScroll: true }); }
    else if (b.role === 'tab' || b.getAttribute('role') === 'tab') show(b.id.replace('st-tab-', ''));
    else if (d.who) { who = d.who; wall(); }
    else if (d.show) view(d.show);
    else if (d.size) { size = d.size; fit(); }
    else if (d.light) { sky = d.light; lit(sky); }
    else if (d.take) takeIt(d.take, b);
    else if (d.hub) { if (a.name?.trim()) saver.press(); else { say('It needs your name first.'); show('words'); q('#st-name')?.focus(); } }
    else if (d.copyGh !== undefined) navigator.clipboard.writeText(github(hub.user, hub.repo).commands).then(() => say('Copied.'), () => say('Your browser didn’t let me copy that.'));
    else if (d.dealLook !== undefined) { deal(); lookTab(); q('[data-deal-look]').focus(); changed(true); }
    else if (d.undo !== undefined) { pick = past.pop(); lookTab(); (q('[data-undo]:not([hidden])') ?? q('[data-deal-look]')).focus(); changed(true); }
    else if (d.plain !== undefined) { past.push({ ...pick }); pick = { ...pick }; delete pick.accent; lookTab(); q('#st-accent').focus(); changed(true); }
    else if (d.off) { const [at] = spot(d.off); delete at.photo; delete at.alt; wordsTab(); changed(true); q(`[data-photo="${d.off}"]`)?.focus(); }
    else if (d.way) { const qn = questionOf(d.way), label = q('label, .st-label', b.closest('.st-q')), at = [qn.ask, ...qn.ways], next = at[(at.indexOf(label.textContent) + 1) % at.length]; label.textContent = next; q('textarea, input', b.closest('.st-q')).focus(); }
    else if (d.row) {
      const list = (a[d.of] ??= []), i = +d.i;
      if (d.row === 'add' && list.length >= MANY) { say(`${MANY} is as many as fit here.`); return; }
      if (d.row === 'add') { if (!list.length) list.push({}); list.push({}); } else if (d.row === 'up') [list[i - 1], list[i]] = [list[i], list[i - 1]]; else list.splice(i, 1);
      wordsTab(); changed(true);
      const rows = all(`[data-q="${d.of}"] li`); // Back on a button, so a phone's keyboard stays down
      if (d.row === 'add') q('input, textarea', rows.at(-1))?.focus();
      else { const li = rows[d.row === 'up' ? i - 1 : Math.min(i, rows.length - 1)]; (li && (q(`[data-row="${d.row}"]`, li) ?? q('[data-row="drop"]', li)) || q('[data-many], [data-row="add"], [data-deal]', q(`[data-q="${d.of}"]`)))?.focus(); }
    } else if (d.deal) {
      const used = (a.deck ?? []).map((x) => x.of ?? x.label), at = hand.findIndex(([, l]) => !used.includes(l));
      if (d.deal === 'keep') (a.deck ??= []).push({ label: hand[at][1], of: hand[at][1], answer: '' }); else hand.push(hand.splice(at, 1)[0]);
      const box = b.closest('.st-q'); box.outerHTML = field(questionOf('deck')); (d.deal === 'keep' ? all('.st-deck input').at(-1) : q('[data-deal=next]'))?.focus();
    } else if (d.copyFriend !== undefined) navigator.clipboard.writeText('I’m making a website about me. What three things would you tell a stranger about me?').then(() => say('Copied. Send it to someone who knows you.'), () => say('Your browser didn’t let me copy that.'));
    else if (d.again !== undefined) {
      if (d.sure === undefined) { d.sure = ''; b.textContent = 'Press again to clear everything'; setTimeout(() => { delete d.sure; b.textContent = 'Start over'; }, 5000); return; }
      forget(); saver.clear();
      clearTimeout(later); touched = false; empty(); scrollTo({ top: 0, behavior: 'instant' }); q('#st0-name').focus({ preventScroll: true }); say('Cleared.');
    }
  });
  q('.st-tabs').addEventListener('keydown', (e) => {
    const tabs = all('[role=tab]'), i = tabs.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); const t = tabs[(to + tabs.length) % tabs.length]; show(t.id.replace('st-tab-', '')); t.focus();
  });

  first(); wall();
  // Someone who was in the middle of it comes back to where they were
  const at = inside(), place = (() => { try { return JSON.parse(sessionStorage.getItem(PLACE)); } catch { return null; } })();
  let word = null; // from GitHub, when it was asked in this tab
  try { word = JSON.parse(sessionStorage.getItem('make-github')); sessionStorage.removeItem('make-github'); } catch { /* nothing asked */ }
  if (at && at !== pick.template) { turnTo(at); pick = { ...pick, template: at }; }
  if (at || (left && left === pick.template)) {
    if (place?.of === pick.template) { tab = ['words', 'look', 'take'].includes(place.tab) ? place.tab : 'words'; if (place.repo) hubOf().repo = String(place.repo); }
    history.replaceState(history.state, '', `#${pick.template}`);
    if (word) { hubOn = await saver.ready(); tab = 'take'; }
    enter(pick.template, false);
    if (place?.of === pick.template && place.show === 'see') view('see');
    if (word) { saver.resume(word); q('.st-hub').scrollIntoView({ block: 'center', behavior: 'instant' }); } else if (place?.of === pick.template) scrollTo({ top: +place.y || 0, behavior: 'instant' });
  }
  // A message stays above the keyboard
  const pane = window.visualViewport, lift = () => said.style.setProperty('--up', `${Math.max(0, Math.round(innerHeight - pane.height - pane.offsetTop))}px`);
  pane?.addEventListener('resize', lift); pane?.addEventListener('scroll', lift);
}
