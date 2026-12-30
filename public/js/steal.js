// ─── /steal: the guide to making your own site ───
//
// The three ways in become tabs, each tick is kept in this browser, and every part to steal
// is built from the code printed beside it: its HTML goes into the stage, its CSS into a
// <style>, and its script runs from RUN below. The page's security policy runs no script from
// text, so each script is here a second time, word for word (tests/steal.test.mjs checks).

import { initHeader } from './page-header.js';
import { toggleTheme } from './theme.js';
import { q, qa, ICONS, externalLinks, reducedMotion, scrollLinks } from './util.js';

const root = document.documentElement;
const said = q('#said');

// ─── Three ways in ───
const WAY_KEY = 'mubbie-steal-way';
function initWays() {
  const list = q('#ways');
  const tabs = qa('.way-tab', list);
  const panels = tabs.map((tab) => q(tab.hash));
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Ways to start');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = -1;
    // The chosen tab now reads as the panel's title, so its own title is only for screen readers
    q('h3', panels[i]).classList.add('sr-only');
  });
  const choose = (i, { focus = false, keep = true } = {}) => {
    tabs.forEach((tab, n) => {
      tab.setAttribute('aria-selected', n === i);
      // One Tab stop. The arrow keys reach the rest
      tab.tabIndex = n === i ? 0 : -1;
      panels[n].hidden = n !== i;
    });
    if (focus) tabs[i].focus();
    if (!keep) return;
    try { localStorage.setItem(WAY_KEY, panels[i].id); } catch { /* lasts for this visit */ }
    // The address said one way, and now it's another. A reload, or a link they copy, opens this one
    if (panels.some((panel) => location.hash === `#${panel.id}`)) history.replaceState(history.state, '', `#${panels[i].id}`);
  };
  list.addEventListener('click', (e) => {
    const i = tabs.indexOf(e.target.closest('.way-tab'));
    if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    choose(i);
  });
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(e.target.closest('.way-tab'));
    if (i < 0) return;
    // A link answers Enter by itself. A tab answers Space too
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1, ' ': i }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose((to + tabs.length) % tabs.length, { focus: true });
  });
  // A link to one way, or to anything inside it, opens that way first
  const fromHash = () => {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* not an address in this page */ }
    const target = id && document.getElementById(id);
    const i = panels.findIndex((panel) => target && panel.contains(target));
    if (i < 0) return false;
    choose(i);
    // Land on the three choices with this one lit, not under them. The browser scrolls to the
    // hash again once the page has loaded, so the room is kept on the panel itself
    const room = parseFloat(getComputedStyle(q('#start')).scrollMarginTop) || 0;
    panels[i].style.scrollMarginTop = `${panels[i].getBoundingClientRect().top - q('#start').getBoundingClientRect().top + room}px`;
    target.scrollIntoView();
    return true;
  };
  addEventListener('hashchange', fromHash);
  // The letters arriving moves the page, so land once more unless the reader has already moved
  let scrolled = false;
  document.fonts?.ready.then(() => { if (!scrolled) fromHash(); });
  for (const kind of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(kind, () => { scrolled = true; }, { once: true, passive: true });
  if (fromHash()) return;
  let kept = null;
  try { kept = localStorage.getItem(WAY_KEY); } catch { /* storage blocked */ }
  choose(Math.max(0, panels.findIndex((panel) => panel.id === kept)), { keep: false });
}

// ─── Ticks, kept in this browser ───
const DONE_KEY = 'mubbie-steal-done';
function initTicks() {
  const boxes = qa('.tick input');
  const steps = boxes.filter((box) => box.dataset.step);
  const name = (box) => box.dataset.step || box.dataset.tick;
  let done = [];
  try { done = JSON.parse(localStorage.getItem(DONE_KEY)) ?? []; } catch { /* storage blocked, or not a list */ }
  if (!Array.isArray(done)) done = [];
  const count = q('#count');
  const again = q('#again');
  const show = () => {
    const n = steps.filter((box) => box.checked).length;
    count.textContent = `${n} of ${steps.length} done`;
    count.hidden = !n;
    q('#bar').style.width = `${(n / steps.length) * 100}%`;
    for (const box of steps) box.closest('.step').classList.toggle('done', box.checked);
    q('#finished').hidden = n < steps.length;
    again.hidden = !boxes.some((box) => box.checked);
  };
  const save = () => {
    try { localStorage.setItem(DONE_KEY, JSON.stringify(boxes.filter((box) => box.checked).map(name))); } catch { /* lasts for this visit */ }
  };
  for (const box of boxes) {
    box.checked = done.includes(name(box));
    box.addEventListener('change', () => { save(); show(); });
  }
  again.addEventListener('click', () => {
    for (const box of boxes) box.checked = false;
    save();
    show();
    q('#yours').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    q('#yours').focus({ preventScroll: true });
  });
  show();
}

// ─── Copy buttons ───
function initCopy() {
  document.addEventListener('click', async (e) => {
    const button = e.target.closest?.('.code .copy');
    if (!button) return;
    const pre = button.parentElement.querySelector('pre');
    let word = 'Copied';
    try {
      await navigator.clipboard.writeText(pre.textContent);
    } catch {
      // No clipboard here (an old browser, or no permission), so the text is picked out to copy by hand
      getSelection().selectAllChildren(pre);
      word = 'Selected';
    }
    button.textContent = word;
    button.classList.add('done');
    said.textContent = word;
    clearTimeout(button.timer);
    button.timer = setTimeout(() => {
      button.textContent = 'Copy';
      button.classList.remove('done');
      said.textContent = '';
    }, 1800);
  });
}

// ─── The tabs mark the group you're reading ───
// ─── The small pictures beside a step ───
function initShows() {
  // My list crosses its common lines out as it comes into view
  const cut = q('.show.cut');
  if (cut && !reducedMotion.matches) {
    cut.classList.add('wait');
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      cut.classList.remove('wait');
      seen.disconnect();
    }, { threshold: 0.9 });
    seen.observe(cut);
  }
  // The keys go down with yours
  const caps = qa('.show.keys kbd');
  const press = (down) => (e) => {
    for (const cap of caps) if (cap.dataset.key === e.key) cap.classList.toggle('down', down);
  };
  document.addEventListener('keydown', press(true));
  document.addEventListener('keyup', press(false));
  addEventListener('blur', () => caps.forEach((cap) => cap.classList.remove('down')));
}

function initJump() {
  const jump = q('#jump');
  const tabs = q('.tabs', jump);
  const links = qa('a', tabs);
  const groups = links.map((a) => q(a.hash));
  scrollLinks(jump);
  let current = -1;
  let queued = false;
  const mark = () => {
    queued = false;
    const line = Math.min(140, innerHeight / 3);
    let here = 0;
    groups.forEach((el, i) => { if (el.getBoundingClientRect().top <= line) here = i; });
    if (here === current) return;
    current = here;
    links.forEach((a, i) => {
      if (i !== here) return a.removeAttribute('aria-current');
      a.setAttribute('aria-current', 'true');
      if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: a.offsetLeft - 16, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  mark();
}

// ─── Parts to steal ───

// What a demo shows where the code has a stand-in
const MINE = {
  copy: [['you@example.com', 'hi@mubbie.dev']],
  peek: [['href="#"', 'href="/#bucketlist"'], ['skydive.jpg', '/img/connect/up-skydive.webp']],
  print: [['you.jpg', '/img/me.jpg']],
};

// Each part's script, the same as the one printed on the page
const RUN = {
  clock() {
    // Any city works. Look yours up in the list of tz database time zones
    const ZONE = 'America/Los_Angeles';
    const clock = document.getElementById('clock');
    const tick = () => {
      const now = new Date();
      clock.textContent = now.toLocaleTimeString('en-GB', {
        timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      });
      clock.dateTime = now.toISOString();
      // Wake up as the next minute starts, so it is never a minute behind
      setTimeout(tick, 60000 - (now % 60000));
    };
    tick();
  },
  hello() {
    // The visitor's own time of day, then hellos from home. Each one has its
    // language, so a screen reader says it right
    const hour = new Date().getHours();
    const HELLOS = [
      [hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening', 'en'],
      ['What’s good', 'en'],
      ['How far', 'pcm'],
      ['Kedu', 'ig'],
      ['Sannu', 'ha'],
      ['Abólè', 'idu'],
    ];
    const hello = document.getElementById('hello');
    let at = Math.floor(Math.random() * HELLOS.length);
    const say = () => {
      [hello.textContent, hello.lang] = HELLOS[at];
    };
    // A new one on every visit, and the next one on every tap
    hello.addEventListener('click', () => {
      at = (at + 1) % HELLOS.length;
      say();
    });
    say();
  },
  copy() {
    const mail = document.getElementById('mail');
    const note = document.getElementById('copied');
    document.getElementById('copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(mail.textContent);
        note.textContent = 'copied';
      } catch {
        // No clipboard here, so the address is picked out to copy by hand
        getSelection().selectAllChildren(mail);
        note.textContent = 'selected';
      }
      setTimeout(() => { note.textContent = ''; }, 1800);
    });
  },
  print() {
    // A mouse only has to hover. A finger picks it up with one tap and puts it
    // down with the next
    const print = document.querySelector('.print');
    print.addEventListener('click', () => print.classList.toggle('up'));
  },
  sunset() {
    const button = document.getElementById('sunset');
    const canvas = button.querySelector('canvas');
    const g = canvas.getContext('2d');
    const W = 96, H = 40, SEA = 27;
    // The same "random" numbers every time, so the skyline never changes
    let seed = 11;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const towers = [];
    for (let x = 0; x < W; x += Math.floor(rand() * 2)) {
      const w = 3 + Math.floor(rand() * 4);
      // Mostly low roofs, and now and then a tower
      const h = rand() < 0.3 ? 9 + Math.floor(rand() * 9) : 2 + Math.floor(rand() * 5);
      towers.push({ x, w, h, on: Array.from({ length: 60 }, rand) });
      x += w;
    }
    const stars = Array.from({ length: 12 }, () => [Math.floor(rand() * W), Math.floor(rand() * 16)]);
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    const dot = (x, y, w, h, c) => { g.fillStyle = `rgb(${c})`; g.fillRect(x, y, w, h); };
    // The sky from the top down to the water, at sunset and at night
    const DUSK = [[64, 62, 128], [142, 84, 138], [226, 118, 104], [250, 170, 98], [255, 208, 128]];
    const NIGHT = [[7, 10, 28], [10, 15, 38], [14, 22, 52], [20, 30, 68], [30, 42, 86]];
    const sky = (y, night) => {
      const at = Math.min(3.999, (Math.floor(y / 3) * 3 / SEA) * 4);
      const pick = (set) => mix(set[Math.floor(at)], set[Math.floor(at) + 1], at % 1);
      return mix(pick(DUSK), pick(NIGHT), night);
    };
    let night = 0, goal = 0, t = 0;

    function draw() {
      for (let y = 0; y < SEA; y++) dot(0, y, W, 1, sky(y, night));
      for (const [i, [x, y]] of stars.entries()) {
        // One star in seven is out at any moment, so they twinkle
        if (night > 0.5 && (i + Math.floor(t / 8)) % 7) dot(x, y, 1, 1, mix(sky(y, night), [255, 245, 210], night - 0.5));
      }
      // The sun goes down behind the city as night comes
      const sunY = 21 + Math.round(night * 12);
      const sun = mix([255, 236, 170], [255, 150, 90], Math.min(1, night * 2));
      for (let dy = -5; dy <= 5; dy++) {
        const half = Math.floor(Math.sqrt(30 - dy * dy));
        if (sunY + dy < SEA) dot(60 - half, sunY + dy, half * 2 + 1, 1, sun);
      }
      // Water: the sky upside down and a little bluer, with the sun laid across it
      const water = (y) => mix(sky(SEA - 1 - (y - SEA) * 2, night), [34, 44, 96], 0.22 + (y - SEA) / 60);
      const wall = mix([46, 36, 84], [8, 10, 26], night);
      for (let y = SEA; y < H; y++) dot(0, y, W, 1, water(y));
      for (const { x, w, h } of towers) {
        for (let y = SEA; y < Math.min(H, SEA + Math.ceil(h / 2)); y++) dot(x, y, w, 1, mix(water(y), wall, 0.3));
      }
      for (let y = SEA; y < H; y += 2) {
        const wide = 6 - Math.floor((y - SEA) / 3) + Math.round(Math.sin(t / 5 + y * 1.7));
        if (sunY - 5 < SEA) dot(60 - wide, y, wide * 2 + 1, 1, mix(sun, water(y), 0.2 + (y - SEA) / 26));
      }
      for (const { x, w, h, on } of towers) {
        dot(x, SEA - h, w, h, wall);
        // More windows come on as it gets dark
        for (let wy = 1; wy < h - 1; wy += 2) {
          for (let wx = 1; wx < w - 1; wx += 2) {
            if (on[wy * 3 + wx] > 0.12 + night * 0.5) continue;
            dot(x + wx, SEA - h + wy, 1, 1, [255, 220, 136]);
            // Each lit window lies on the water too, and comes and goes with the ripples
            const deep = SEA + h - wy - 1;
            if (deep < H && (deep + Math.floor(t / 4)) % 3) dot(x + wx, deep, 1, 1, mix([255, 200, 110], water(deep), 0.5));
          }
        }
      }
    }

    // A tap turns sunset into night, and the next one brings it back
    button.addEventListener('click', () => { goal = goal ? 0 : 1; if (still.matches) step(); });
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    // Nothing is drawn while it's off screen or the tab is hidden
    let seen = false, timer = 0;
    const step = () => {
      if (still.matches) night = goal;
      else {
        night += (goal - night) * 0.06;
        t++;
      }
      draw();
    };
    // With less motion it's one picture, drawn again when it's tapped
    const run = () => {
      clearInterval(timer);
      timer = 0;
      if (seen && !document.hidden && !still.matches) timer = setInterval(step, 120);
      else if (seen && still.matches) step();
    };
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }).observe(canvas);
    document.addEventListener('visibilitychange', run);
    still.addEventListener('change', run);
    draw();
  },
};

// Dark mode's code would restyle this whole page, so its demo is the page's own switch
function themeDemo(stage) {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'switch' });
  const sync = () => {
    const dark = root.dataset.theme === 'dark';
    button.innerHTML = `${dark ? ICONS.sun : ICONS.moon}<span>Switch to ${dark ? 'light' : 'dark'}</span>`;
  };
  button.addEventListener('click', toggleTheme);
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
  stage.append(button);
}

// The link preview is drawn from this page's own tags, the way a chat app would
function previewDemo(stage) {
  const tag = (name) => q(`meta[property="og:${name}"]`)?.content ?? '';
  const card = document.createElement('figure');
  card.className = 'unfurl';
  const img = Object.assign(new Image(), { alt: tag('image:alt'), width: 1200, height: 630, loading: 'lazy' });
  // The tag holds the full address. Here the picture comes from wherever the page is running
  img.src = new URL(tag('image')).pathname;
  const words = document.createElement('figcaption');
  for (const [el, text] of [['b', tag('title')], ['span', tag('description')], ['small', new URL(tag('url')).host]]) {
    words.append(Object.assign(document.createElement(el), { textContent: text }));
  }
  card.append(img, words);
  stage.append(card);
}

function initParts() {
  for (const stage of qa('.stage')) {
    const { part } = stage.dataset;
    if (part === 'theme') { themeDemo(stage); continue; }
    if (part === 'preview') { previewDemo(stage); continue; }
    const code = stage.parentElement.querySelector('pre').textContent;
    const style = /<style>([\s\S]*?)<\/style>/.exec(code)?.[1];
    let html = code.replace(/<(style|script)>[\s\S]*?<\/\1>/g, '');
    for (const [from, to] of MINE[part] ?? []) html = html.replaceAll(from, to);
    stage.innerHTML = html;
    if (style) document.head.append(Object.assign(document.createElement('style'), { textContent: style }));
    RUN[part]?.();
  }
}

// ─── The maker, a taste of it ───
// It's a fair bit of code, so it comes once the page has settled
function initMaker() {
  const el = q('#maker');
  new IntersectionObserver((seen, watch) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    watch.disconnect();
    import('./maker/taste.js').then((m) => m.mountTaste(el)).catch(() => { /* the link under it still goes there */ });
  }, { rootMargin: '400px' }).observe(el);
}

// Each starts on its own, so one that fails can't stop the rest
for (const start of [initHeader, initWays, initTicks, initCopy, initShows, initJump, initParts, initMaker, externalLinks]) {
  try { start(); } catch (err) { console.error(`${start.name} failed:`, err); }
}
