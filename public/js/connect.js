// Fills in the /connect scenes. The race bib comes from /data/races-2027.json, the week shows the
// days that are open to book, and the other scenes play once when they come into view.
import { courseOf, roadFor } from './courses.js';
import { fetchJSON } from './dom.js';
import { initHeader } from './page-header.js';
import { legDay, redPen } from './paper.js';
import { inlineTerminal } from './inline-terminal.js';
import { initPrints } from './prints.js';
import { mountRecords } from './records.js';
import { esc, externalLinks, reducedMotion, safeUrl, scrollLinks } from './util.js';
import { showDays, weekPassed } from './week.js';
import { onNewDay, whileOpen } from './while-open.js';

initHeader();
externalLinks();
mountRecords();

const $ = (id) => document.getElementById(id);
// The tabs set this once they're ready, so a change to the rows can mark the right tab again
let remark = () => {};
const DAY = 86400000;
const at = (iso) => new Date(`${iso}T12:00:00`);
// Days count in Seattle time, like the race list on home
const seattleToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
const short = (iso) => at(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
// Dates read like the race list on home, "Jun TBA" while unset and "May 21-23" for a weekend
const when = (r) => r.tba ? `${at(r.date).toLocaleDateString('en-US', { month: 'short' })} TBA`
  : short(r.date) + (!(r.endDate > r.date) ? '' : at(r.endDate).getMonth() === at(r.date).getMonth() ? `-${at(r.endDate).getDate()}` : `-${short(r.endDate)}`);

// ─── The race bib ───
function showRace(race, buttons) {
  const days = Math.round((at(race.date) - at(seattleToday())) / DAY);
  // No countdown to a date that isn't set yet
  $('race-days').textContent = !race.tba && days > 0 ? days : '';
  $('race-days-word').textContent = race.tba ? 'date not set yet' : days > 1 ? 'days to go' : days === 1 ? 'day to go' : 'race day';
  $('race-name').textContent = race.name;
  const link = $('race-name');
  link.href = safeUrl(race.url) || '/#races';
  ['target', 'rel', 'aria-describedby'].forEach((name) => link.removeAttribute(name));
  externalLinks(link.parentElement);
  const ft = courseOf(race.name)?.ft;
  const dots = (...parts) => parts.filter(Boolean).join(' · ');
  $('race-meta').textContent = [dots(when(race), race.location), dots(race.distance, ft && `${ft.toLocaleString('en-US')} ft up`)].filter(Boolean).join('\n');
  $('race-note').hidden = !race.note;
  $('race-note').textContent = race.note || '';
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.date === race.date));
}

// The race's real hills, with me on them. I cross them in the 120 days before the race, and get to
// the flag on the day. The line is solid behind me and dashed ahead.
function drawRoad(race, spare = 0) {
  const road = $('road');
  const { width } = road.getBoundingClientRect();
  if (!width) return;
  const height = Math.round(Math.max(76, width * 0.24) + spare);
  const course = courseOf(race.name);
  const { d, start, end } = roadFor(course?.hills, width, height);
  road.setAttribute('viewBox', `0 0 ${width} ${height}`);
  road.style.height = `${height}px`;
  const part = (name) => road.querySelector(`.${name}`);
  part('ahead').setAttribute('d', d);
  part('behind').setAttribute('d', d);
  part('ground').setAttribute('d', course ? `${d}V${height}H${start[0]}Z` : '');
  part('flag').setAttribute('d', `M${end}v-14l10 4-10 4`);
  part('start').setAttribute('cx', start[0]);
  part('start').setAttribute('cy', start[1]);
  const days = Math.round((at(race.date) - at(seattleToday())) / DAY);
  const ride = race.tba ? 0.08 : Math.min(1, Math.max(0.08, 1 - days / 120));
  // How far along the line that is, since a hill is longer than the ground under it
  const line = part('ahead');
  const length = line.getTotalLength();
  const x = start[0] + ride * (end[0] - start[0]);
  let near = 0;
  let far = length;
  for (let i = 0; i < 20; i += 1) {
    const mid = (near + far) / 2;
    if (line.getPointAtLength(mid).x < x) near = mid;
    else far = mid;
  }
  road.style.setProperty('--ride', (ride === 1 ? 100 : (near / length) * 100).toFixed(2));
  part('rider').style.offsetPath = `path("${d}")`;
}

// After the last race of the season, the row and its tab go away
function endSeason() {
  $('race').hidden = true;
  document.querySelector('.jump a[href="#race"]').hidden = true;
  remark();
}

let races = null;
let ahead = [];
let picked = null;
// Fills the bib with what's left of the season as of today
function fillRaces() {
  const today = seattleToday();
  const left = races.filter((r) => (r.endDate || r.date) >= today);
  ahead = left.slice(0, 3);
  $('race-count').textContent = `${left.length} race${left.length === 1 ? '' : 's'}`;
  if (!ahead.length) return endSeason();
  const strip = $('race-strip');
  const focused = strip.contains(document.activeElement);
  strip.innerHTML = ahead.map((r) =>
    `<button type="button" data-date="${esc(r.date)}"><time>${esc(when(r))}</time> ${esc(r.name)}</button>`).join('');
  strip.style.gridTemplateColumns = ahead.length < 3 ? `repeat(${ahead.length}, minmax(0, 1fr))` : '';
  picked = ahead.find((r) => r === picked) ?? ahead[0];
  if (focused) strip.children[ahead.indexOf(picked)].focus({ preventScroll: true });
  return undefined;
}

fetchJSON('/data/races-2027.json').then((data) => {
  races = data;
  fillRaces();
  if (!ahead.length) return;
  // The bib keeps the height of its tallest race, so picking one never moves the buttons.
  // A shorter race leaves the spare room to its hills
  const live = $('race-live');
  let tallest = 0;
  let width = 0;
  const show = (race) => showRace(race, [...$('race-strip').children]);
  const pick = (race) => {
    picked = race;
    show(race);
    drawRoad(race, Math.max(0, tallest - live.getBoundingClientRect().height));
  };
  $('race-strip').addEventListener('click', (e) => {
    const i = [...$('race-strip').children].indexOf(e.target.closest('button'));
    if (i < 0) return;
    pick(ahead[i]);
    // Ride in from the start again, over the new hills
    const moving = $('road').querySelectorAll('.rider, .behind');
    for (const el of moving) el.style.animation = 'none';
    $('road').getBoundingClientRect();
    for (const el of moving) el.style.animation = '';
  });
  const hold = () => {
    if (live.offsetWidth === width || !ahead.length) return;
    width = live.offsetWidth;
    const loud = live.getAttribute('aria-live');
    live.removeAttribute('aria-live');
    tallest = 0;
    for (const r of ahead) { show(r); tallest = Math.max(tallest, live.getBoundingClientRect().height); }
    pick(picked);
    if (loud) live.setAttribute('aria-live', loud);
  };
  hold();
  new ResizeObserver(hold).observe(live);
  document.fonts?.ready.then(() => { width = 0; hold(); });
  // Announce picks from here on, not the first fill
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  onNewDay(() => { fillRaces(); width = 0; hold(); });
}).catch(() => {
  // The written-in race stays until it's been, without a strip to pick from
  $('race-strip').hidden = true;
  drawRoad({ name: $('race-name').textContent, date: $('race').dataset.next });
  if (seattleToday() > $('race').dataset.next) endSeason();
});

// ─── The calendar by the title opens on the coming Monday, and the week lower down on the days to book ───
function fillWeek() {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  $('cal-day').textContent = d.toLocaleDateString('en-US', { weekday: 'short' });
  $('cal-date').textContent = d.getDate();
  showDays($('week'));
}
fillWeek();
onNewDay(fillWeek);
// Once the first time it shows has started, that day may not be open anymore
whileOpen(() => { if (weekPassed()) showDays($('week')); });
initPrints();
legDay(document.querySelector('.log'));
redPen($('draft'));

// ─── Every scene plays the same way ───
// It starts once about half of it is on screen. Scrolled away mid-play, it waits where it is and
// carries on when it's back. Once it has finished and gone fully off screen, it starts over next time.
// The CSS scenes get this from the played and away classes. The run and the pitch move in JS,
// so they hand scene() their own show, peek and hide
const animate = !reducedMotion.matches && 'IntersectionObserver' in window;
const scenes = new Map();
const io = animate && new IntersectionObserver((entries) => {
  for (const e of entries) {
    const s = scenes.get(e.target);
    if (e.intersectionRatio >= 0.45) s.show();
    else if (e.isIntersecting) s.peek?.();
    else s.hide();
  }
}, { threshold: [0, 0.45] });
const scene = (el, s) => {
  if (!animate) return;
  scenes.set(el, s);
  io.observe(el);
};
// Someone who asks for less motion while the page is open gets every scene finished and still
// Paper gets the same, with the photos in place
const settled = [];
if (animate) {
  const settle = () => {
    if (!document.documentElement.classList.contains('animate')) return;
    io.disconnect();
    document.documentElement.classList.remove('animate');
    settled.splice(0).forEach((finish) => finish());
  };
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) settle(); });
  matchMedia('print').addEventListener('change', (e) => {
    if (!e.matches) return;
    settle();
    for (const img of document.querySelectorAll('main img[loading="lazy"]')) img.loading = 'eager';
  });
  document.documentElement.classList.add('animate');
  for (const el of document.querySelectorAll('.scene .art:not(#run-map, #pitch)')) {
    scene(el, {
      show: () => { el.classList.remove('away'); el.classList.add('played'); },
      peek: () => el.classList.remove('away'),
      // Mid-play it waits where it is. Finished, it starts over next time. The terminal types only once
      hide: () => {
        const busy = el.getAnimations({ subtree: true })
          .some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime));
        el.classList.add('away');
        if (!busy && !el.classList.contains('term')) {
          el.classList.remove('played', 'rested');
          el.dispatchEvent(new Event('startover'));
        }
      },
    });
  }
}

// ─── The Sunday run ───
// The club runs out to the turnaround and back together, on the real route, and I'm the orange dot.
// The map zooms in and follows the pack, then pulls back to show the whole run. The stops send the
// pack there, and my dot pauses the run or starts it again
{
  const card = $('run-map');
  const path = $('run-path');
  if (card && path) {
    const MILES = 3.5;
    const RUN_S = 13;
    const ZOOM = 1.8;
    // How far the pack spreads, as a share of the route. The run ends when the last of us is home
    const GAP = 0.03;
    const END = 1 + 2 * GAP;
    // Each runner: how far behind the front, which side of the line, and their own sway
    const PACK = [[0, -3, 0.3], [GAP * 0.5, 2.6, 1.9], [GAP, 0, 0], [GAP * 1.5, -2.4, 3.3], [GAP * 2, 3, 4.6]];
    const ME = 2;
    const turn = Number(card.dataset.turn);
    const map = card.querySelector('.map');
    const view = card.querySelector('.view');
    const runner = card.querySelector('.runner');
    const stops = [...card.querySelectorAll('.stop')];
    const dots = PACK.map((_, i) => {
      if (i === ME) return runner;
      const dot = document.createElement('i');
      dot.className = 'friend';
      dot.setAttribute('aria-hidden', 'true');
      view.insertBefore(dot, runner);
      return dot;
    });
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    $('run-now-label').textContent = 'Now';
    const clamp = (u) => Math.max(0, Math.min(1, u));
    const bell = (x, w) => Math.exp(-((x / w) ** 2));
    // Without motion, or without a way to tell it's on screen, the run shows already done
    let still = !animate;
    let T = still ? END : 0;
    let mode = 'idle';
    let hop = null;
    let following = false;
    let parked = false;
    let clock = 0;
    let ran = 0;
    let then = 0;
    let frame = 0;
    const cam = { x: 160, y: 95, k: 1 };
    const pins = [...card.querySelectorAll('.pin')].map((el) => [el, Number(el.getAttribute('r'))]);
    const lines = card.querySelectorAll('.route :is(.base, .past)');

    // Where runner i is on the map, and which way they're heading
    const spot = (i) => {
      const [lag, side, sway] = PACK[i];
      // Everyone bunches up at the turnaround, so nobody gets left behind, and drifts a little elsewhere
      const squeeze = 1 - 0.8 * bell(clamp(T - GAP) - turn, 0.04);
      const drift = i === ME ? 0 : 0.005 * Math.sin(clock * 0.8 + sway);
      const d = clamp(T - GAP - (lag - GAP + drift) * squeeze) * len;
      const a = path.getPointAtLength(Math.max(0, d - 1.5));
      const b = path.getPointAtLength(Math.min(len, d + 1.5));
      const pt = path.getPointAtLength(d);
      const n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const off = side * squeeze + (i === ME ? 0 : 0.7 * Math.sin(clock * 1.3 + sway));
      return { x: pt.x - (off * (b.y - a.y)) / n, y: pt.y + (off * (b.x - a.x)) / n, heading: Math.atan2(b.y - a.y, b.x - a.x) };
    };
    const paint = () => {
      const pts = PACK.map((_, i) => spot(i));
      pts.forEach(({ x, y }, i) => {
        dots[i].style.left = `${x / 3.2}%`;
        dots[i].style.top = `${y / 1.9}%`;
      });
      runner.style.setProperty('--heading', `${pts[ME].heading.toFixed(3)}rad`);
      // The line fills in behind whoever is out in front
      path.style.strokeDashoffset = len * (1 - clamp(T));
      const p = clamp(T - GAP);
      const near = Math.abs(p - turn) < 0.02;
      $('run-now').textContent = T === 0 ? 'at REI' : T === END ? 'back at REI' : near ? 'turning around' : p < turn ? 'heading out' : 'heading back';
      $('run-miles').textContent = `${(p * MILES).toFixed(1)} mi`;
      runner.setAttribute('aria-label', mode === 'run' ? 'Pause the run' : T === END ? 'Run it again' : T > 0 ? 'Keep running' : 'Run it');
      stops.forEach((el, i) => {
        if (i ? near : T === 0 || T === END) el.setAttribute('aria-current', 'location');
        else el.removeAttribute('aria-current');
      });
      return pts;
    };
    // The camera eases toward the middle of the pack, zoomed in while it follows and all the way out after
    const aim = (pts, dt) => {
      const k = following && T > 0 && T < END ? ZOOM : 1;
      const x = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const y = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const ease = dt ? 1 - Math.exp(-dt * 2.6) : 1;
      cam.k += (k - cam.k) * ease;
      cam.x += (x - cam.x) * ease;
      cam.y += (y - cam.y) * ease;
      const w = map.clientWidth;
      const h = map.clientHeight;
      const u = w / 320;
      const tx = Math.min(0, Math.max(w - w * cam.k, w / 2 - cam.x * u * cam.k));
      const ty = Math.min(0, Math.max(h - h * cam.k, h / 2 - cam.y * u * cam.k));
      view.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${cam.k.toFixed(4)})`;
      view.style.setProperty('--k', cam.k.toFixed(4));
      // The pins and the line stay about their own size as the map zooms
      pins.forEach(([el, r]) => { el.setAttribute('r', (r / cam.k).toFixed(2)); el.style.strokeWidth = 2 / cam.k; });
      lines.forEach((el) => { el.style.strokeWidth = 3 / Math.sqrt(cam.k); });
      return Math.abs(k - cam.k) < 0.002 && Math.abs(x - cam.x) < 0.2 && Math.abs(y - cam.y) < 0.2;
    };
    const tick = (now) => {
      const dt = then ? Math.min(0.05, (now - then) / 1000) : 0;
      then = now;
      if (mode === 'run') {
        ran += dt;
        clock += dt;
        // An easy start, a slower stretch through the turnaround, and an easy finish
        const pace = Math.min(1, 0.25 + ran / 1.2) * (1 - 0.55 * bell(clamp(T - GAP) - turn, 0.03)) * Math.min(1, 0.2 + (END - T) / 0.05);
        T = Math.min(END, T + (END / RUN_S) * pace * dt);
        if (T === END) {
          mode = 'idle';
          following = false;
          card.classList.add('home');
        }
      } else if (mode === 'hop') {
        clock += dt;
        const t = clamp((now - hop.start) / hop.ms);
        T = hop.from + (hop.to - hop.from) * t * t * (3 - 2 * t);
        if (t === 1) mode = 'idle';
      }
      map.classList.toggle('is-running', mode !== 'idle');
      map.classList.toggle('is-following', following);
      const settled = aim(paint(), dt);
      if (mode !== 'idle' || !settled) frame = requestAnimationFrame(tick);
      else then = 0;
    };
    const wake = () => {
      cancelAnimationFrame(frame);
      then = 0;
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      card.classList.remove('home');
      if (still) T = END;
      else {
        if (T >= END) T = 0;
        ran = T === 0 ? 0 : 1.2;
        mode = 'run';
        following = true;
      }
      wake();
    };
    const pause = () => {
      mode = 'idle';
      wake();
    };
    const hopTo = (to) => {
      card.classList.remove('home');
      following = false;
      if (still) T = to;
      else {
        hop = { from: T, to, start: performance.now(), ms: 350 + Math.abs(to - T) * 900 };
        mode = 'hop';
      }
      wake();
    };
    // REI is the start before the turnaround and the finish after it
    stops[0].addEventListener('click', () => hopTo(T > turn + GAP ? END : 0));
    stops[1].addEventListener('click', () => hopTo(turn + GAP));
    stops.forEach((el) => { el.disabled = false; });
    const rest = () => {
      runner.disabled = true;
      runner.setAttribute('aria-hidden', 'true');
    };
    if (still) rest();
    else runner.addEventListener('click', () => (mode === 'run' ? pause() : run()));
    settled.push(() => {
      still = true;
      T = END;
      mode = 'idle';
      following = parked = false;
      card.classList.add('home');
      rest();
      wake();
    });
    runner.hidden = false;
    new ResizeObserver(() => { if (mode === 'idle') aim(paint(), 0); }).observe(map);
    map.addEventListener('focusin', (e) => {
      if (!e.target.classList.contains('stop') || !following) return;
      following = false;
      wake();
    });
    wake();
    scene(card, {
      show: () => { if (parked || T === 0) { parked = false; run(); } },
      peek: () => { if (parked) { parked = false; run(); } },
      hide: () => {
        if (mode === 'run') { pause(); parked = true; }
        else if (T === END) { T = 0; card.classList.remove('home'); wake(); }
      },
    });
  }
}

// ─── Saturday soccer: a goal from the scrimmage, played out on the little pitch ───
// Each player runs through their spots in seconds. The ball sits at someone's feet or travels a pass
{
  const card = $('pitch');
  if (card) {
    const END = 6;
    const ease = (u) => u * u * (3 - 2 * u);
    const out = (u) => 1 - (1 - u) * (1 - u);
    const clamp = (u) => Math.max(0, Math.min(1, u));
    const PLAN = {
      p1: [[0, 40, 126], [0.85, 72, 116], [3, 150, 100], [4.3, 236, 118], [5.2, 278, 142]],
      p2: [[0, 112, 70], [1.25, 130, 50], [2.45, 176, 62], [3.6, 210, 76], [4.4, 228, 110], [5.2, 286, 130]],
      p3: [[0, 196, 140], [2.5, 214, 132], [3.3, 258, 106], [3.5, 262, 104], [4.9, 294, 148]],
      d1: [[0, 206, 46], [2.3, 192, 48], [2.8, 202, 62], [3.8, 236, 94]],
      d2: [[0, 268, 128], [2.7, 266, 124], [3.5, 272, 116], [3.9, 274, 114], [4.8, 286, 102]],
      gk: [[0, 311, 85], [3.3, 310, 92], [3.55, 310, 90], [3.85, 307, 70]],
    };
    const KICKS = { p1: 0.85, p2: 2.5, p3: 3.5 };
    const spot = (k, t) => {
      const keys = PLAN[k];
      const i = keys.findIndex(([at]) => at >= t);
      if (i <= 0) return (i ? keys.at(-1) : keys[0]).slice(1);
      const [t0, x0, y0] = keys[i - 1];
      const [t1, x1, y1] = keys[i];
      const u = ease((t - t0) / (t1 - t0));
      return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    };
    const line = ([x0, y0], [x1, y1], u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    const curve = ([x0, y0], [cx, cy], [x1, y1], u) => [
      (1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1,
      (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1,
    ];
    // Where the ball is, and how high it's off the grass
    const ballAt = (t) => {
      const feet = (k, dx, dy) => { const [x, y] = spot(k, t); return [x + dx, y + dy, 0]; };
      if (t < 0.85) return feet('p1', 6, -1);
      if (t < 1.3) return [...line([78, 115], [136, 51], out((t - 0.85) / 0.45)), 0];
      if (t < 2.5) { const [x, y] = feet('p2', 6, 2); return [x + Math.sin(t * 14) * 1.2, y, 0]; }
      if (t < 3.3) return [...line([182, 64], [262, 105], out((t - 2.5) / 0.8)), 0];
      if (t < 3.5) return feet('p3', 5, 0);
      if (t < 3.95) { const u = out((t - 3.5) / 0.45); return [...curve([267, 104], [300, 116], [327, 99], u), Math.sin(Math.PI * u) * 6]; }
      return [...line([327, 99], [329, 98], clamp((t - 3.95) / 0.3)), 0];
    };
    const TRAILS = [[0.85, 1.3], [2.5, 3.3], [3.5, 3.95]];
    const people = [...card.querySelectorAll('[data-k]')];
    const trails = [...card.querySelectorAll('.trail')];
    const ball = card.querySelector('.ball');
    const shadow = card.querySelector('.shadow');
    const replay = card.querySelector('.replay');
    let t = END;
    let spin = 0;
    let last = null;
    let frame = 0;
    let then = 0;
    const paint = () => {
      for (const el of people) {
        const k = el.dataset.k;
        let [x, y] = spot(k, t);
        // The scorer jumps three times
        if (k === 'p3' && t > 4.9 && t < 5.8) y -= 4 * Math.abs(Math.sin((t - 4.9) * Math.PI * 3.3));
        const kick = t - (KICKS[k] ?? -9);
        el.setAttribute('cx', x.toFixed(1));
        el.setAttribute('cy', y.toFixed(1));
        if (k in KICKS) el.setAttribute('r', (6.5 + (kick > 0 && kick < 0.3 ? 1.6 * Math.sin(Math.PI * kick / 0.3) : 0)).toFixed(2));
      }
      const [x, y, lift] = ballAt(t);
      // Slow enough to see the patches turn
      if (last) spin += Math.hypot(x - last[0], y - last[1]) * 6;
      last = [x, y];
      ball.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - lift).toFixed(1)}) rotate(${(spin % 360).toFixed(0)})`);
      shadow.setAttribute('cx', (x + 1).toFixed(1));
      shadow.setAttribute('cy', (y + 4).toFixed(1));
      // A pass draws its line behind the ball, then the line fades once the ball gets there
      trails.forEach((el, i) => {
        const [from, to] = TRAILS[i];
        el.style.strokeDashoffset = 1 - clamp((t - from) / (to - from));
        el.style.opacity = t < from ? 0 : 1 - clamp((t - to - 0.2) / 0.6);
      });
      const scored = t >= 3.95;
      if (scored !== card.classList.contains('scored')) {
        card.classList.toggle('scored', scored);
        $('score').textContent = scored ? 1 : 0;
      }
    };
    const play = (from = 0) => {
      cancelAnimationFrame(frame);
      card.classList.add('playing');
      if (from === 0) { spin = 0; last = null; }
      t = from;
      then = 0;
      const step = (now) => {
        t = Math.min(END, t + (then ? Math.min(0.05, (now - then) / 1000) : 0));
        then = now;
        paint();
        if (t < END) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const pause = () => cancelAnimationFrame(frame);
    if (animate) {
      replay.hidden = false;
      replay.addEventListener('click', () => play(0));
      t = 0;
      card.classList.add('playing');
      $('score').textContent = 0;
      paint();
      let parked = false;
      scene(card, {
        show: () => { if (parked || t === 0) { parked = false; play(t); } },
        peek: () => { if (parked) { parked = false; play(t); } },
        hide: () => {
          if (t > 0 && t < END) { pause(); parked = true; }
          else if (t === END) { t = 0; paint(); }
        },
      });
      settled.push(() => {
        pause();
        t = END;
        paint();
        card.classList.remove('playing');
        replay.hidden = true;
      });
    }
  }
}

// ─── With the song on, the count follows the song itself ───
// Spotify's player says where it is in the song a few times a second. Between those reports the
// count keeps time on its own at the song's 127 beats a minute, and a pause, seek or stall resets it
{
  const card = document.querySelector('.beat');
  if (card) {
    const TRACK = '0sFvANVCB08GDLjjUx7NDm';
    const BEAT = 60000 / 127.013;
    // Where the first beat falls, in milliseconds from the start of what's playing
    const FIRST = 0;
    const cells = [...card.querySelectorAll('.count8 li')];
    const sides = [...card.querySelectorAll('.sides span')];
    let anchor = null;
    let frame = 0;
    let lit = -1;
    const light = (i) => {
      if (i === lit) return;
      lit = i;
      cells.forEach((c, n) => c.classList.toggle('on', n === i));
      // Counts 1 to 4 step left, 5 to 8 step right
      sides.forEach((s, n) => s.classList.toggle('on', i >= 0 && (i < 4) === (n === 0)));
    };
    const tick = () => {
      const beat = Math.floor((performance.now() - anchor - FIRST) / BEAT);
      light(beat < 0 ? -1 : beat % 8);
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      // After the song, the count rests until the card comes back into view
      if (card.classList.contains('in-time')) card.classList.add('rested');
      cancelAnimationFrame(frame);
      anchor = null;
      card.classList.remove('in-time');
      light(-1);
    };
    document.addEventListener('rec:time', (e) => {
      const { track, position, isPaused } = e.detail;
      if (track !== TRACK || reducedMotion.matches) return;
      if (isPaused || typeof position !== 'number') return stop();
      const next = performance.now() - position;
      // A little jitter in the reports leaves the count alone. A seek or a stall moves it
      if (anchor === null || Math.abs(next - anchor) > 150) anchor = next;
      if (!card.classList.contains('in-time')) {
        card.classList.add('in-time');
        frame = requestAnimationFrame(tick);
      }
    });
    document.addEventListener('rec:stop', stop);
    settled.push(stop);
  }
}

// ─── The terminal types its commands, and each output appears whole ───
const term = document.querySelector('.term');
const pre = $('term-lines');
if (term && document.documentElement.classList.contains('animate')) {
  const lines = pre.textContent.split('\n').map((text) => ({ cmd: text.startsWith('$ '), text: text.replace(/^\$ /, '') }));
  const written = pre.innerHTML;
  // A screen reader gets all of it at once, not letter by letter
  const whole = Object.assign(document.createElement('div'), { className: 'sr-only', textContent: pre.textContent });
  term.prepend(whole);
  pre.ariaHidden = 'true';
  // The line to type on takes over where the typing ends
  term.classList.add('typing');
  // Hold the finished height so nothing below moves while it types
  pre.style.minHeight = `${pre.offsetHeight}px`;
  pre.innerHTML = '<span class="ps">$</span> <span class="caret"></span>';
  // A step that comes due while the terminal is off screen waits for it to come back
  let timer = 0;
  let due = null;
  const away = () => term.classList.contains('away');
  const later = (fn, ms) => { timer = setTimeout(() => { if (away()) due = fn; else fn(); }, ms); };
  const back = new MutationObserver(() => {
    if (!due || away()) return;
    const fn = due;
    due = null;
    fn();
  });
  back.observe(term, { attributes: true, attributeFilter: ['class'] });
  const start = () => {
    let html = '';
    let li = 0;
    const next = () => {
      if (li >= lines.length) { finish(); return; }
      const { cmd, text } = lines[li++];
      if (!cmd) {
        html += `<span class="out">${esc(text)}</span>\n`;
        pre.innerHTML = li < lines.length ? `${html}<span class="ps">$</span> <span class="caret"></span>` : written;
        return li < lines.length ? later(next, 350) : finish();
      }
      let n = 0;
      const type = () => {
        n += 1;
        pre.innerHTML = `${html}<span class="ps">$</span> ${esc(text.slice(0, n))}<span class="caret"></span>`;
        if (n < text.length) return later(type, 38);
        html += `<span class="ps">$</span> ${esc(text)}\n`;
        later(next, 450);
      };
      later(type, 300);
    };
    next();
  };
  const first = new MutationObserver(() => {
    if (!term.classList.contains('played')) return;
    first.disconnect();
    start();
  });
  first.observe(term, { attributes: true, attributeFilter: ['class'] });
  // Also what a tap in the middle of it does, so there's never a wait to type
  const finish = () => {
    if (!term.classList.contains('typing')) return;
    clearTimeout(timer);
    first.disconnect();
    back.disconnect();
    pre.innerHTML = written;
    pre.style.minHeight = '';
    pre.removeAttribute('aria-hidden');
    whole.remove();
    term.classList.remove('typing');
  };
  term.addEventListener('pointerdown', finish);
  term.addEventListener('focusin', finish);
  settled.push(finish);
}
inlineTerminal(term, { options: { idea: true }, onClose: (input) => input.blur() });

// ─── The photos fan out, and a tap, a swipe or an arrow key brings another one to the middle ───
{
  const deck = $('deck');
  const cards = [...deck.children];
  const n = cards.length;
  const front = cards.findIndex((c) => c.dataset.at === '0');
  let mid = front;
  const turn = (by) => {
    mid = (mid + by % n + n) % n;
    cards.forEach((card, i) => {
      const at = (i - mid + n) % n;
      card.dataset.at = at > n / 2 ? at - n : at;
      // One Tab stop. The arrow keys reach the rest
      card.tabIndex = i === mid ? 0 : -1;
      if (i === mid) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
    });
  };
  // The cup says to have a fantastic Friday, so on Fridays it's the one in front. A tab left open
  // changes at midnight too, unless someone has already turned the fan
  const cup = cards.findIndex((c) => c.querySelector('img[src*="/up-cup"]'));
  let dealt = mid;
  const deal = () => {
    if (mid !== dealt) return;
    const friday = new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long' }) === 'Friday';
    turn((friday && cup >= 0 ? cup : front) - mid);
    dealt = mid;
  };
  deal();
  onNewDay(deal);
  // A drag turns the fan one photo at a time as it goes
  let from = null;
  let turned = 0;
  let dragged = false;
  const drop = () => { from = null; deck.classList.remove('dragging'); };
  deck.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    from = e.clientX;
    turned = 0;
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (from === null || !e.isPrimary) return;
    // The mouse let go outside the window
    if (e.pointerType === 'mouse' && !e.buttons) return drop();
    if (Math.abs(e.clientX - from) > 8) dragged = true;
    const now = Math.round((e.clientX - from) / (cards[0].offsetWidth * 0.55));
    if (now === turned) return;
    turn(turned - now);
    turned = now;
    deck.classList.add('dragging');
  });
  addEventListener('pointerup', (e) => {
    if (from === null || !e.isPrimary) return;
    // A short flick still turns it by one
    const by = e.clientX - from;
    if (dragged && !turned && Math.abs(by) > 16) turn(by < 0 ? 1 : -1);
    drop();
  });
  addEventListener('pointercancel', drop);
  deck.addEventListener('click', (e) => {
    const i = cards.indexOf(e.target.closest('button'));
    // Letting go of a drag is not a tap. The keyboard's click has no detail
    if (i < 0 || (dragged && e.detail)) return;
    // The one in the middle makes way for the next
    turn(i === mid ? 1 : Number(cards[i].dataset.at));
    // Focus stays in the middle, so Enter keeps going round
    if (!e.detail) cards[mid].focus({ preventScroll: true });
  });
  deck.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    turn(by);
    cards[mid].focus({ preventScroll: true });
  });
  // Once open, it stays open
  scene(deck, { show: () => deck.classList.add('played'), hide: () => {} });
}

// ─── The tabs mark the last row whose top has passed under them ───
{
  const jump = $('jump');
  scrollLinks(jump);
  const tabs = jump.querySelector('.tabs');
  const links = [...jump.querySelectorAll('a')];
  const rows = links.map((a) => document.getElementById(a.hash.slice(1)));
  let current = null;
  let queued = false;
  let held = -1;
  jump.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    held = links.indexOf(a);
    mark();
  });
  for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, () => { held = -1; }, { passive: true, capture: true });
  const mark = () => {
    queued = false;
    const line = Math.min(140, innerHeight / 3);
    let here = Math.max(0, rows.findIndex((el) => !el.hidden));
    rows.forEach((el, i) => { if (!el.hidden && el.getBoundingClientRect().top <= line) here = i; });
    // At the very bottom the last row may never reach the line, so it gets the tab
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) here = rows.length - 1;
    if (held >= 0 && !rows[held].hidden) here = held;
    if (here === current) return;
    current = here;
    links.forEach((a, i) => {
      if (i !== here) return a.removeAttribute('aria-current');
      a.setAttribute('aria-current', 'true');
      if (tabs.scrollWidth > tabs.clientWidth) {
        const pad = parseFloat(getComputedStyle(tabs).paddingLeft) || 0;
        tabs.scrollTo({ left: a.offsetLeft - pad, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
    });
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  mark();
  remark = () => { current = null; mark(); };
}
