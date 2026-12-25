// /lena: the three demos. Everything here is pretend, except the two load times in the race.
import { q, qa, esc, reducedMotion, externalLinks } from './util.js';
import { initHeader } from './page-header.js';

const calm = () => reducedMotion.matches;

// Run something once, when it comes into view
function whenSeen(el, run, threshold = 0.35) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    run();
  }, { threshold }).observe(el);
}

// ─── Offline: the essay travels as far as the network allows ───

function initRoute() {
  const route = q('.route');
  const path = q('.footpath path');
  const parcel = q('.parcel');
  const status = q('.status');
  const restart = q('.restart');
  const dataSwitch = q('.switch.data');
  const powerSwitch = q('.switch.power');
  const signal = q('.signal');
  const face = q('.face');
  const LEG = 900; // ms for the essay to cover one leg
  let data = false;
  let power = true;
  // Where the essay is, counted in legs: 0 the phone, 1 the edge inbox, 2 Lena's server.
  // Data moves it along the first leg, the server along the second. Once the inbox has it,
  // it never goes back to the phone, and once the server has it, it stays there until Start over.
  let pos = 0;
  let stamped = false; // the inbox held it this time round
  let inbox = 0.5; // the inbox's share of the whole path, from layOut
  let frame = 0;
  let last = 0;

  const target = () => (pos >= 2 ? 2 : pos >= 1 ? (power ? 2 : 1) : data ? 1 : 0);

  const put = () => {
    const length = path.getTotalLength();
    if (!length) return;
    const share = pos <= 1 ? pos * inbox : inbox + (pos - 1) * (1 - inbox);
    const { x, y } = path.getPointAtLength(share * length);
    parcel.style.transform = `translate(${x}px, ${y}px)`;
  };

  const WORDS = {
    home: 'Saved on the phone',
    sending: 'Sending it',
    back: 'No data, so it stays on the phone',
    held: 'In the inbox at 11:58\u00a0pm',
    onward: 'Sending it',
    resumed: 'Server’s back, sending it on',
    retreat: 'Server’s down, the inbox keeps it',
    done: 'Handed in at 11:58\u00a0pm',
  };
  const render = () => {
    const to = target();
    let phase;
    if (pos === 0) phase = 'home';
    else if (pos < 1) phase = to > pos ? 'sending' : 'back';
    else if (pos === 1 && !power) phase = 'held';
    else if (pos < 2) phase = to > pos ? (stamped ? 'resumed' : 'onward') : 'retreat';
    else phase = 'done';
    if (phase === 'held') stamped = true;
    route.dataset.phase = phase;
    route.classList.toggle('out', pos > 0);
    route.classList.toggle('accepted', pos >= 1);
    route.classList.toggle('held', phase === 'held');
    route.classList.toggle('done', phase === 'done');
    restart.hidden = phase !== 'done';
    // Only write when the words change, so a screen reader hears each step once
    if (status.textContent !== WORDS[phase]) status.textContent = WORDS[phase];
  };

  const tick = (now) => {
    frame = 0;
    const to = target();
    // A frame late after a hidden tab still moves only a frame's worth
    const step = Math.min(64, Math.max(0, now - last)) / LEG;
    last = now;
    pos = pos < to ? Math.min(pos + step, to) : Math.max(pos - step, to);
    put();
    render();
    if (pos !== target()) frame = requestAnimationFrame(tick);
  };

  const go = () => {
    if (calm()) {
      cancelAnimationFrame(frame);
      frame = 0;
      pos = target();
      if (pos === 1 && power) pos = 2; // straight through when the server is up
    } else if (pos !== target() && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    put();
    render();
  };

  const update = () => {
    route.classList.toggle('on', data);
    route.classList.toggle('down', !power);
    signal.textContent = data ? '3G' : 'No data';
    face.textContent = power ? '^_^' : 'x_x';
    dataSwitch.setAttribute('aria-checked', String(data));
    powerSwitch.setAttribute('aria-checked', String(power));
    go();
  };

  // The path joins three things that move with the width, so it's drawn from where they are.
  // Each stop sits behind its drawing, so the essay slides out of the phone, into the mailbox
  // (its top showing above the roof while the inbox holds it) and on into the laptop screen.
  // Redrawing never moves the essay along, it only finds the same spot on the new path.
  const layOut = () => {
    const box = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    const inRoute = (el) => {
      const r = el.getBoundingClientRect();
      const o = route.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
    const phone = box(q('.handset'));
    const server = box(q('.server'));
    const screen = inRoute(q('.server .screen'));
    const mailbox = inRoute(q('.inbox svg'));
    const scale = mailbox.w / 92; // the mailbox is drawn on a 92 unit grid, its roof at 24
    const paper = parcel.offsetHeight;
    const stacked = server.y + server.h < mailbox.y; // phones put the server above the inbox
    // With large text on a phone they're all in one column, and the path runs straight down
    const column = mailbox.y > phone.y + phone.h;
    const from = column
      ? [phone.x + phone.w / 2, phone.y + phone.h - 22]
      : [phone.x + phone.w - 22, phone.y + phone.h * (stacked ? 0.78 : 0.6)];
    const via = [mailbox.x + mailbox.w / 2, mailbox.y + 24 * scale + paper * 0.45];
    const to = [screen.x + screen.w / 2, screen.y + screen.h / 2];
    const reach = (via[0] - from[0]) / 2;
    const first = `M${from}C${from[0] + reach} ${from[1]} ${via[0] - reach} ${via[1]} ${via}`;
    // On a phone the server is up and to the left, so the path leaves the mailbox the way it came
    // and climbs the gap beside the server, clear of its switch
    const lane = server.x - Math.max(30, (server.x - phone.x - phone.w) * 0.55);
    const second = stacked
      ? `C${lane} ${via[1] - 14} ${lane} ${to[1]} ${to}`
      : `C${via[0] + (to[0] - via[0]) / 2} ${via[1]} ${to[0] - (to[0] - via[0]) / 2} ${to[1]} ${to}`;
    path.setAttribute('d', first);
    const half = path.getTotalLength();
    path.setAttribute('d', first + second);
    inbox = half / path.getTotalLength();
    put();
  };

  dataSwitch.addEventListener('click', () => { data = !data; update(); });
  powerSwitch.addEventListener('click', () => { power = !power; update(); });
  restart.addEventListener('click', () => {
    // A fresh essay on the phone. The server stays as you left it, so you can try the other way.
    cancelAnimationFrame(frame);
    frame = 0;
    data = false;
    pos = 0;
    stamped = false;
    update();
    dataSwitch.focus({ preventScroll: true });
  });
  reducedMotion.addEventListener?.('change', go);
  if ('ResizeObserver' in window) new ResizeObserver(() => layOut()).observe(route);
  else addEventListener('resize', layOut);
  document.fonts?.ready.then(layOut);
  layOut();
  update();
}

// ─── The race: both loads at their measured speed ───

function initRace() {
  const MS = [1417, 110];
  const lanes = qa('.lane').map((lane) => ({ bar: q('.track i', lane), clock: q('.time span', lane) }));
  let frame;
  let start = 0;
  let pausedAt = 0;
  let onScreen = true;
  const tick = (now) => {
    frame = 0;
    // Off screen it waits where it is, and carries on from there when it's back
    if (!onScreen) {
      pausedAt = now;
      return;
    }
    const elapsed = calm() ? MS[0] : Math.max(0, now - start);
    lanes.forEach(({ bar, clock }, i) => {
      const ms = Math.min(MS[i], elapsed);
      bar.style.transform = `scaleX(${ms / MS[0]})`;
      clock.textContent = `${(ms / 1000).toFixed(2)} s`;
    });
    if (elapsed < MS[0]) frame = requestAnimationFrame(tick);
  };
  const race = () => {
    cancelAnimationFrame(frame);
    pausedAt = 0;
    start = performance.now();
    frame = requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen && pausedAt) {
        start += performance.now() - pausedAt;
        pausedAt = 0;
        frame = requestAnimationFrame(tick);
      }
    }).observe(q('.race'));
  }
  q('.race .action').addEventListener('click', race);
  if (!calm()) whenSeen(q('.race'), race);
}

// ─── The agent: it fills in three papers, then waits for you ───

const graded = (name, [argument, evidence, grammar], query) => ({
  name,
  rows: [['Argument', `${argument}/5`], ['Evidence', `${evidence}/5`], ['Grammar', `${grammar}/5`, Boolean(query)]],
  query,
  stamp: `${argument + evidence + grammar}/15`,
});
const week = (name, topic) => ({ name, rows: [['Topic', topic], ['Notes', 'done'], ['Quiz', '10 qs']], stamp: 'live' });
const missing = (name) => ({ name, rows: [['Essay 2', 'missing', true], ['Due', '23:59'], ['Quiz 4', 'done']], stamp: 'sent' });

// Each job: three papers, then the steps you approve (button, what the agent says, papers it stamps)
const JOBS = [
  {
    papers: [graded('Adébáyọ̀', [5, 4, 4]), graded('Chidinma', [4, 5, 5]), graded('Fatima', [5, 5, 3], 'is this slang ok?')],
    steps: [['Approve 2', 'it’s sure about these', [0, 1]], ['Slang’s fine', 'one needs your eyes', [2]]],
    end: 'class graded, go home',
  },
  {
    papers: [week('Week 1', 'Cells'), week('Week 2', 'Genes'), week('Week 3', 'Evolution')],
    steps: [['Publish', 'only you can see it', [0, 1, 2]]],
    end: 'that was your Sunday',
  },
  {
    papers: [missing('Tunde'), missing('Ngọzi'), missing('Musa')],
    steps: [['Remind them', 'three people forgot', [0, 1, 2]]],
    end: 'nobody had to shout',
  },
];

function initDesk() {
  const papers = qa('.desk .paper');
  const button = q('.desk .action');
  const hint = q('.desk .hint');
  const asks = qa('.ask');
  let job = 0;
  let step = 0;
  let run = 0; // a newer job cancels whatever the last one still had to do

  const later = (action, ms) => {
    const mine = run;
    if (calm()) action();
    else setTimeout(() => { if (mine === run) action(); }, ms);
  };

  let refocus = false; // hiding the button drops the keyboard's place, so it's given back
  const askTeacher = () => {
    const next = JOBS[job].steps[step];
    button.textContent = next ? next[0] : 'Again';
    hint.textContent = next ? next[1] : JOBS[job].end;
    button.style.visibility = '';
    if (refocus && document.activeElement === document.body) button.focus({ preventScroll: true });
    refocus = false;
  };

  const layOut = (index) => {
    run++;
    job = index;
    step = 0;
    asks.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    button.style.visibility = 'hidden';
    hint.textContent = '';
    papers.forEach((paper, i) => {
      const { name, rows, query, stamp } = JOBS[index].papers[i];
      paper.classList.remove('ok');
      paper.innerHTML = `<strong>${esc(name)}</strong>
        <dl>${rows.map(([label, value, unsure]) => `<div><dt>${esc(label)}</dt><dd class="${unsure ? 'unsure' : ''}">${esc(value)}</dd></div>`).join('')}</dl>
        ${query ? `<p class="query">${esc(query)}</p>` : ''}<span class="stamp">${esc(stamp)}</span>`;
    });
  };

  const fillIn = () => {
    const marks = qa('.desk dd, .desk .query');
    marks.forEach((mark, i) => later(() => mark.classList.add('in'), 200 + 140 * i));
    later(askTeacher, 300 + 140 * marks.length);
  };

  button.addEventListener('click', () => {
    const next = JOBS[job].steps[step];
    if (!next) {
      refocus = document.activeElement === button;
      layOut(job);
      fillIn();
      return;
    }
    next[2].forEach((i, n) => later(() => {
      const unsure = q('.query', papers[i]) && q('.unsure', papers[i]);
      if (unsure) {
        // You said the slang is fine, so the grammar mark goes up
        unsure.textContent = '5/5';
        unsure.classList.remove('unsure');
        q('.stamp', papers[i]).textContent = '15/15';
      }
      papers[i].classList.add('ok');
    }, 180 * n));
    step++;
    askTeacher();
  });
  asks.forEach((b, i) => b.addEventListener('click', () => { layOut(i); fillIn(); }));

  layOut(0);
  if (calm()) fillIn();
  else whenSeen(q('.desk .papers'), () => { if (run === 1) fillIn(); });
}

// ─── Search: accents, spaces and small typos don't matter ───
// (The font has a dot to put under an s, but no ready-made ṣ, so that name spells it as two characters.)

const CLASS = [
  ['Adébáyọ̀ Ọláwálé', 'Student'], ['Chidinma Ezeh', 'Student'], ['Olúwas\u0323eun Bákàrè', 'Student'], ['Ngọzi Adébáyọ̀', 'Teacher'],
  ['Fatima Bello', 'Student'], ['ENG 101', 'Course'], ['Essay 2', 'Assignment'], ['MTH 204', 'Course'],
];
const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s/g, '');

// How many edits apart two words are; swapped neighbors count as one
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function find(query) {
  if (!query) return [];
  const slack = query.length > 6 ? 2 : query.length > 3 ? 1 : 0;
  return CLASS.filter(([name]) => fold(name).includes(query)
    || (slack && name.split(' ').some((word) => distance(fold(word), query) <= slack)));
}

function initFinder() {
  const input = q('.finder input');
  const list = q('.finder ul');
  const status = q('.finder [role="status"]');
  let typing = 0;
  let settle = 0;

  const look = () => {
    const query = fold(input.value);
    const found = find(query).slice(0, 2);
    list.innerHTML = found.map(([name, kind]) => `<li>${esc(name)}<span>${esc(kind)}</span></li>`).join('')
      || (query ? '<li><span>No matches in my pretend class</span></li>' : '');
    clearTimeout(settle);
    settle = setTimeout(() => {
      status.textContent = !query ? '' : found.length ? found.map(([name, kind]) => `${name}, ${kind}`).join('. ') : 'No matches';
    }, 400);
  };
  const type = async (word) => {
    const mine = ++typing;
    for (let n = calm() ? word.length : 0; n <= word.length; n++) {
      if (mine !== typing) return;
      input.value = word.slice(0, n);
      look();
      await new Promise((done) => { setTimeout(done, 95); });
    }
  };
  input.addEventListener('input', () => { typing++; look(); });
  input.addEventListener('focus', () => { typing++; });
  for (const b of qa('.tries button')) b.addEventListener('click', () => type(b.textContent));
  look();
  if (!calm()) whenSeen(q('.finder'), () => { if (!typing) type('adebayo'); }, 0.6);
}

initHeader();
externalLinks();
initRoute();
initRace();
initDesk();
initFinder();
