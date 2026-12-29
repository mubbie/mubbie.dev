// The maker on /steal: answer a few questions, watch your site appear, and leave with it as one file.
// Nothing is sent anywhere. The answers are kept in this browser until "Start over"; the photo isn't kept.
import { COLORS, LETTERS, VIEWS, bodyOf, greetings, headOf, siteOf, toLink } from './starter.js';
import { start } from './starter-live.js';
import { SITE_PROMPT } from './terminal/commands/make.js';

const KEY = 'mubbie-maker';
const FIELDS = [
  ['You', [
    ['name', 'What do people call you?', 'Ada'],
    ['work', 'What do you do?', 'I teach fourth grade math.', 'Say it the way you’d tell a neighbor.', 2],
    ['off', 'And after hours?', 'I bake bread, play bass and lose at chess.', '', 2],
    ['hellos', 'How do you say hi?', 'Hey, Hola, What’s good', 'Give a few, with commas. Pressing the first one shows the next.'],
  ]],
  ['Your things', [
    ['things', 'What have you made?', 'Tomato journal, everything I grew this year, tomatoes.com\nThe porch, two weekends and one bad cut', 'One per line. A name, a line about it, then a link if there is one. A cake counts.', 3],
    ['lately', 'What are you into lately?', 'Reading Pachinko\nLearning to swim', 'One per line.', 3],
    ['links', 'Where can people find you?', 'ada@email.com\ngithub.com/ada', 'One per line. An email or a link.', 3],
  ]],
];
const NAMED = { plain: 'Plain', bookish: 'Bookish', typed: 'Typed' };
const named = (word) => word[0].toUpperCase() + word.slice(1);
const cityOf = (zone) => (zone ?? '').split('/').pop().replaceAll('_', ' ');
const zones = () => { try { return Intl.supportedValuesOf('timeZone').filter((z) => z.includes('/') && !z.startsWith('Etc/')); } catch { return []; } };

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const keep = (a) => { try { const { photo, ...rest } = a; localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* storage blocked, so it lasts as long as the page */ } };

// Cut to the frame's shape, small, and drawn again from scratch, which leaves the place and camera behind
async function smaller(file) {
  const img = new Image();
  img.src = await new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = fail; r.readAsDataURL(file); });
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 480, height: 600 }), k = Math.max(480 / img.naturalWidth, 600 / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k, g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 480, 600);
  g.imageSmoothingQuality = 'high';
  // Faces sit in the upper part of a photo
  g.drawImage(img, (480 - w) / 2, (600 - h) * 0.3, w, h);
  return c.toDataURL('image/jpeg', 0.82);
}

export function mountMaker(root) {
  const here = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
  const fresh = () => ({ zone: here, city: cityOf(here), color: 'green', letters: 'plain', view: 'hills' });
  let a = { ...fresh(), ...read() };
  const field = ([id, label, sample, note, rows]) => `<div class="mk-field"><label for="mk-${id}">${label}</label>${note ? `<p id="mk-${id}-note">${note}</p>` : ''}${rows
    ? `<textarea id="mk-${id}" name="${id}" rows="${rows}" placeholder="${sample}"${note ? ` aria-describedby="mk-${id}-note"` : ''}></textarea>`
    : `<input id="mk-${id}" name="${id}" autocomplete="${id === 'name' ? 'name' : 'off'}" placeholder="${sample}"${note ? ` aria-describedby="mk-${id}-note"` : ''}>`}</div>`;
  const picks = (id, label, all, inside) => `<fieldset class="mk-field mk-${id}"><legend>${label}</legend><div>${all.map((v, i) => `<label><input type="radio" name="${id}" value="${v}">${inside(v, i)}</label>`).join('')}</div></fieldset>`;
  root.classList.add('maker');
  root.innerHTML = `
<form class="mk-form" autocomplete="on" novalidate>
${FIELDS.map(([title, fields]) => `<h3>${title}</h3>${fields.map(field).join('')}`).join('')}
<h3>How it looks</h3>
<div class="mk-field"><label for="mk-photo">A photo of you, if you like</label><div class="mk-photo"><input id="mk-photo" type="file" accept="image/*"><button type="button" class="mk-drop" hidden>Take it off</button></div></div>
<div class="mk-field"><label for="mk-city">Where are you?</label><p id="mk-city-note">Your clock and your sky follow the time there.</p><div class="mk-place"><input id="mk-city" name="city" autocomplete="address-level2" aria-describedby="mk-city-note"><select name="zone" aria-label="Time zone"></select></div></div>
${picks('view', 'What’s out your window?', VIEWS, (v, i) => `<i style="background-position:${i * 20}% 0"></i><span>${named(v)}</span>`)}
${picks('color', 'Your color', Object.keys(COLORS), (v) => `<i style="--light:${COLORS[v][0]};--dark:${COLORS[v][1]}"></i><span>${named(v)}</span>`)}
${picks('letters', 'Your letters', Object.keys(LETTERS), (v) => `<b style='font-family:${LETTERS[v]}' aria-hidden="true">Ag</b><span>${NAMED[v]}</span>`)}
<a class="mk-see" href="#mk-side">See my site</a>
</form>
<div class="mk-side" id="mk-side">
<div class="mk-frame"><iframe title="Your site so far"></iframe></div>
<div class="mk-out"><button type="button" class="mk-get">Download my site</button><button type="button" class="mk-ai">Copy it for my AI agent</button><button type="button" class="mk-over">Start over</button></div>
<p class="mk-said" role="status"></p>
</div>`;
  const q = (s) => root.querySelector(s), form = q('form'), frame = q('iframe'), said = q('.mk-said');
  const list = zones();
  q('select').innerHTML = [...new Set([here, a.zone, ...list])].filter(Boolean).map((z) => `<option value="${z}">${z.replaceAll('_', ' ')}</option>`).join('');

  const fill = () => {
    for (const el of form.elements) if (el.name && el.type !== 'file') { if (el.type === 'radio') el.checked = a[el.name] === el.value; else el.value = a[el.name] ?? ''; }
    q('.mk-drop').hidden = !a.photo;
  };

  // The preview is a page of its own with no scripts in it, and this page's rules block any others.
  // What moves in it runs from here
  let live = null, doc = null;
  function show() {
    if (!doc) return;
    doc.querySelector('style').textContent = headOf(a);
    doc.documentElement.style.colorScheme = '';
    Object.assign(doc.body.dataset, { view: a.view, zone: a.zone ?? '' });
    // Only the words are replaced, so it stays scrolled where it was and the view keeps moving
    const next = doc.createElement('template');
    next.innerHTML = bodyOf(a, { sample: true });
    doc.querySelector('main').replaceWith(next.content.querySelector('main'));
    live.repaint();
  }
  frame.addEventListener('load', () => {
    if (doc) return;
    doc = frame.contentDocument;
    doc.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });
    live = start(doc);
    show();
  });
  frame.srcdoc = `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><style>${headOf(a)}</style></head><body data-view="${a.view}">${bodyOf(a, { sample: true })}</body></html>`;

  // Bring the part they're working on into the preview
  const near = { things: '.things', lately: '.lately', links: '.find', city: '.view', zone: '.view', view: '.view' };
  const look = (name) => {
    if (!doc) return;
    const part = doc.querySelector(near[name] ?? '.none'), win = frame.contentWindow;
    const top = part ? part.getBoundingClientRect().top + win.scrollY - (win.innerHeight - Math.min(part.offsetHeight, win.innerHeight)) / 2 : 0;
    if (['color', 'letters'].includes(name) || Math.abs(win.scrollY - top) < 40) return;
    win.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  const say = (text) => { said.textContent = ''; requestAnimationFrame(() => { said.textContent = text; }); };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', async (e) => {
    const el = e.target;
    if (el.type === 'file') return;
    a[el.name] = el.value;
    // A new time zone brings its city along, unless they've already said where they are in their own words
    if (el.name === 'zone' && (!a.city || list.some((z) => cityOf(z) === a.city))) { a.city = cityOf(el.value); q('#mk-city').value = a.city; }
    keep(a);
    show();
    look(el.name);
  });
  q('#mk-photo').addEventListener('change', async (e) => {
    const [file] = e.target.files;
    if (!file) return;
    try { a.photo = await smaller(file); q('.mk-drop').hidden = false; show(); look('photo'); say(''); }
    catch { say('That photo wouldn’t open. Try a JPG or a PNG.'); }
  });
  q('.mk-drop').addEventListener('click', () => { a.photo = null; q('#mk-photo').value = ''; q('.mk-drop').hidden = true; q('#mk-photo').focus(); show(); });

  const wants = () => {
    if (a.name?.trim()) return false;
    say('It needs your name first.');
    q('#mk-name').focus();
    return true;
  };
  // A line under "Where can people find you?" that isn't an email or a link would be left out without a word
  const lost = () => (a.links ?? '').split('\n').map((l) => l.trim()).filter((l) => l && !toLink(l));
  q('.mk-get').addEventListener('click', async () => {
    if (wants()) return;
    try {
      const res = await fetch('/js/starter-live.js');
      if (!res.ok) throw new Error(res.status);
      const url = URL.createObjectURL(new Blob([siteOf(a, await res.text())], { type: 'text/html' }));
      Object.assign(document.createElement('a'), { href: url, download: 'index.html' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      const left = lost();
      say(left.length ? `That’s your site, index.html. I left out “${left[0]}”, which isn’t an email or a link.` : 'That’s your site, index.html. Open it to have a look.');
    } catch { say('The download didn’t work. Check your connection and try again.'); }
  });
  q('.mk-ai').addEventListener('click', () => {
    const told = [['Name', a.name], ['What I do', a.work], ['After hours', a.off], ['How I say hi', a.hellos && greetings(a).join(', ')], ['Things I’ve made', a.things], ['Lately', a.lately], ['Where to find me', a.links], ['City', a.city], ['Out my window', a.view]]
      .filter(([, v]) => v?.trim()).map(([k, v]) => `- ${k}: ${v.trim().replaceAll('\n', '; ')}`).join('\n');
    const text = `${SITE_PROMPT}\n\nHere's what I've told you already. Start the interview from here and don't ask for it again.\n\n${told}`;
    (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => say('Copied. Paste it to your agent and it’ll take it from there.'), () => say('Your browser didn’t let me copy that.'));
  });
  q('.mk-over').addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch { /* nothing kept */ }
    a = fresh(); q('#mk-photo').value = ''; fill(); show(); say('Cleared.'); q('#mk-name').focus();
  });
  fill();
}
