// ─── The chase behind the GTA 6 essays ───
//
// Rest on the link and the beach fades in behind it. Before the game it's sunset, and the wanted
// stars climb while an ice cream truck and a burger come after me. After it, it's night, and I
// lose them one star at a time. On phones each plays once, when its row comes to rest on screen.
// Come back from reading one and the mission is passed.

import { PAL, waterfront, palm, runner, truck, heli, star, wash, box } from './beach-art.js';
import { reducedMotion } from './util.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (x) => 1 - (1 - x) ** 3;
const canHover = matchMedia('(hover: hover)');
const plainColors = matchMedia('(forced-colors: active)');
const HIGH = 80; // the drawing's own height; everything scales from it
const AWAY_MS = 15_000; // long enough to have read some of it
const WON_MS = 3200;

export const sceneFor = (title) => (/\bGTA\s*(6|VI)\b/i.test(title) ? (/\bafter\b/i.test(title) ? 'after' : 'before') : null);

// Where the row's words are, in the drawing's units. `text` is how far the title runs, and
// `right` is where anything set against the far edge starts (the old layout keeps its date there)
function words(row, sky) {
  const box = sky.getBoundingClientRect();
  const k = box.height / HIGH;
  const range = document.createRange();
  const runs = [];
  const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (!walk.currentNode.data.trim() || el.closest('.beach-won, .arrow')) continue;
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) runs.push([(r.left - box.left) / k, (r.right - box.left) / k, (r.top - box.top) / k]);
  }
  runs.sort((x, y) => x[0] - y[0]);
  let text = 0;
  let right = Infinity;
  for (const [from, to] of runs) {
    if (text && from > text + 90) { right = from; break; }
    text = Math.max(text, to);
  }
  const top = Math.min(...runs.map((r) => r[2]));
  return { k, W: box.width / k, text, right, top };
}

// Who stands where: me, the sun or moon, the last star, and how big the truck can be
function places({ W, text, right, top }) {
  if (right < W) {
    const me = text + (right - text) * 0.56;
    return { me, orb: me + 52, stars: me + 92, size: 1 };
  }
  // One line leaves no room beside it for everything, so the stars go over the title
  if (top > 22 && W - text < 190) {
    const me = W - 25;
    return { me, orb: me + 12, stars: me - 71, size: clamp((me - text - 10) / 64, 0.6, 1) };
  }
  const me = Math.max(W * 0.802, 282 + (W - 320) * 0.47);
  return { me, orb: (me + W) / 2 + 1, stars: W - 12, size: clamp((me - text - 6) / 64, 0.76, 1) };
}

// The stars, out of five, this many seconds in
const wanted = { before: (s) => clamp((s - 0.5) / 1.25, 0, 5), after: (s) => clamp(5 - (s - 1.1) / 1.15, 0, 5) };

function scene(kind, row, sky) {
  const c = sky.getContext('2d');
  const P = PAL[kind];
  const nt = kind === 'after';
  let at = null;
  let back = null;
  let shade = [];
  let s = 0;
  let T = 0;
  let road = 40;
  let stride = 6.5 * Math.PI / 8;
  let level = 0;
  const lit = [0, 0, 0, 0, 0];
  let van = null; // the truck's place, its speed and how it leans
  let rope = null; // the helicopter, and the burger swinging under it

  function size() {
    const now = words(row, sky);
    const d = Math.min(3, devicePixelRatio || 1);
    const w = Math.round(sky.clientWidth * d);
    const h = Math.round(sky.clientHeight * d);
    if (at && sky.width === w && sky.height === h) return;
    sky.width = w;
    sky.height = h;
    now.W = w * HIGH / h;
    at = { ...now, ...places(now), px: h / HIGH };
    const { W, text, right } = at;
    // The sky and the far shore never change, so they're painted once
    back = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const b = back.getContext('2d');
    b.scale(at.px, at.px);
    waterfront(b, W, HIGH, 50, at.orb, at.me, P);
    // Dusk behind the words
    const far = right < W ? text + 95 : Math.max(text + 45, W * 0.72);
    const g = c.createLinearGradient(0, 0, far, 0);
    g.addColorStop(0, nt ? '#0b0825ef' : '#2a134bf2');
    g.addColorStop(0.55, nt ? '#100b29b5' : '#32134bbd');
    g.addColorStop(clamp(text / far, 0.56, 0.98), nt ? '#140a3388' : '#381446a6');
    g.addColorStop(1, '#30134300');
    shade = [[g, 0, W]];
    if (right < W) {
      const r = c.createLinearGradient(right - 46, 0, right + 24, 0);
      r.addColorStop(0, '#30134300');
      r.addColorStop(1, nt ? '#100b29c0' : '#32134bd0');
      shade.push([r, right - 46, W - right + 46]);
    }
  }

  // The truck gains and falls back on springs, and dips as it does
  function drive(dt, near, still) {
    const goal = -41 - (1 - near) * (at.right < at.W ? 210 : Math.max(60, at.me - 250)) + Math.sin(T * 1.7) * 1.35;
    if (!van || still) van = { x: still ? -41 : goal, v: 0, tilt: 0 };
    const pull = (goal - van.x) * 26 - van.v * 9;
    van.v += pull * dt;
    van.x += van.v * dt;
    van.tilt += (clamp(-pull * 0.00045, -0.035, 0.035) - van.tilt) * Math.min(1, dt * 7);
  }

  // The burger is a weight on a rope: it swings because the helicopter moves
  function fly(dt, here, still) {
    const x = -41 - (1 - here) * 34 + Math.sin(T * 1.1) * 2;
    const y = -(1 - here) * 42 + Math.sin(T * 2.1) * 0.88;
    if (!rope || still) rope = { x, y, v: 0, a: -0.16, w: 0 };
    if (!dt) return;
    const v = (x - rope.x) / dt;
    const push = clamp((v - rope.v) / dt, -160, 160);
    rope.v = v;
    rope.x = x;
    rope.y = y;
    for (let i = 0; i < 2; i += 1) {
      rope.w += (-17 * Math.sin(rope.a + 0.1) - push * 0.075 * Math.cos(rope.a) - rope.w * 0.9) * dt / 2;
      rope.a = clamp(rope.a + rope.w * dt / 2, -0.75, 0.75);
    }
  }

  function draw(dt, { going, won, still }) {
    size();
    const { W, me, size: k } = at;
    s += dt;
    T += dt;
    if (going) level = wanted[kind](still ? 3.2 : s);
    const speed = 58 + 34 * clamp(level / 5);
    road += speed * dt;
    // The planted shoe travels 2.7 units a pose, 16 poses a stride, so the feet never slide
    stride += speed * dt * Math.PI * 2 / (43.2 * 28 / 26);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(back, 0, 0);
    c.setTransform(at.px, 0, 0, at.px, 0, 0);
    for (let i = 0; i < 13; i += 1) {
      const w = 2 + Math.sin(i * 17 + T * 2) * 1.5 + i * 0.17;
      box(c, nt ? '#e5ffffcc' : '#ffffcecf', at.orb + Math.sin(i * 4 + T * 0.7) * (3 + i * 0.44) - w / 2, 50.55 + i * 1.21, w, 0.55);
    }
    if (nt && !won && !still) fallingStar((s - 7.7) / 0.9);
    const gap = 415;
    const past = still ? 82 : road * 0.65 % gap;
    for (let i = -Math.ceil((me + 340) / gap); i < W / gap + 2; i += 1) {
      for (const [offset, tall] of [[34, 53], [155, 40], [280, 56]]) {
        const x = me + i * gap + offset - past;
        if (x > -43 && x < W + 43) palm(c, x, 69, tall, T, P.palm);
      }
    }
    for (let i = 0; i < W / 45 + 2; i += 1) box(c, '#ffffff35', i * 45 - road % 45, HIGH - 2.65, 17, 0.8);
    for (const [g, x, w] of shade) box(c, g, x, 0, w, HIGH);

    const near = won ? 0 : nt ? clamp((level - 0.9) / 1.3) : ease(clamp((level - 1.7) / 1.2));
    const here = won ? 0 : ease(clamp((level - 4) / 0.9));
    if (here > 0) {
      fly(dt, here, still);
      c.save();
      c.translate(me, 12);
      c.scale(k, k);
      heli(c, rope.x, rope.y, T, P, Math.min(1, here * 3), nt, rope.a, clamp(rope.v * 0.008, -0.14, 0.14));
      c.restore();
    } else rope = null;
    if (near > 0) {
      drive(dt, near, still);
      c.save();
      c.globalAlpha = clamp(near * 2);
      c.translate(me, 73);
      c.scale(k, k);
      truck(c, van.x, 0, T, P, nt, van.tilt);
      if (!still) jingle(van.x, clamp(near * 2));
      c.restore();
    } else van = null;
    c.save();
    c.translate(me + 1, 58);
    c.scale(0.87, 1.3);
    wash(c, 0, 0, 17, nt ? '#ffafc47c' : '#ffbc887b', nt ? '#fea7cf00' : '#ffb17200');
    c.restore();
    runner(c, me, 73, 28, still ? 6.32 * Math.PI / 8 : stride, P.body);
    if (!won) stars(dt, still);
  }

  // All five stars gone, and one real one crosses
  function fallingStar(t) {
    if (t <= 0 || t >= 1) return;
    const x = at.me - 8 - 78 * t;
    const y = 7 + 17 * t;
    const long = 24 * Math.sin(Math.PI * t);
    const g = c.createLinearGradient(x, y, x + long, y - long * 0.22);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#bfe3ff00');
    c.globalAlpha = Math.sin(Math.PI * t) ** 0.6;
    c.strokeStyle = g;
    c.lineWidth = 1.1;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + long, y - long * 0.22);
    c.stroke();
    c.lineCap = 'butt';
    c.globalAlpha = 1;
  }

  // The truck plays its tune, a note at a time
  function jingle(x, a) {
    c.strokeStyle = c.fillStyle = '#fff';
    c.lineWidth = 0.7;
    for (let i = 0; i < 2; i += 1) {
      const t = (T * 0.42 + i * 0.5) % 1;
      const nx = x - 11 - t * 13;
      const ny = -27 - t * 13 + Math.sin(t * 7 + i * 2) * 1.6;
      c.globalAlpha = a * 0.85 * Math.sin(Math.PI * t);
      c.beginPath();
      c.ellipse(nx, ny, 1.5, 1.1, -0.35, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(nx + 1.3, ny - 0.3);
      c.lineTo(nx + 1.3, ny - 5.2);
      c.quadraticCurveTo(nx + 2, ny - 3.9, nx + 3.3, ny - 3.5);
      c.stroke();
    }
  }

  function stars(dt, still) {
    // At night the empty ones leave too
    const row = nt && !still ? clamp(1 - (s - 7.1) / 0.6) : 1;
    if (!row) return;
    const step = at.stars === at.W - 12 ? clamp((at.W - at.me + 41 * at.size - 30) / 4.6, 7, 14) : 14;
    for (let i = 0; i < 5; i += 1) {
      const on = i < (nt ? Math.ceil(level - 0.001) : Math.floor(level + 0.001));
      lit[i] = !still ? clamp(lit[i] + (on ? dt * 4.2 : -dt * 2.6)) : Number(on);
      const x = at.stars - i * step;
      const glow = lit[i];
      c.globalAlpha = row;
      wash(c, x, 13, step * 0.82, glow > 0.5 ? '#270e389c' : '#270e3859', '#270e3800');
      // At sunset each one lands with a small bounce. At night the next to go breathes first
      star(c, x, 13, step * 0.39 * (nt ? 1 : 1 + 0.38 * Math.sin(Math.PI * glow) * (on ? 1 : 0)));
      if (glow < 1) {
        c.globalAlpha = (1 - glow) * row;
        c.strokeStyle = '#ffffffa0';
        c.lineWidth = 1;
        c.stroke();
      }
      if (glow > 0) {
        const going = nt && on && i === Math.ceil(level - 0.001) - 1 && level % 1 > 0 && level % 1 < 0.6;
        c.globalAlpha = glow * (going ? 0.68 + 0.32 * Math.cos(T * 9) : 1);
        c.fillStyle = '#fff';
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }

  return {
    draw,
    restart() { s = 0; level = nt ? 5 : 0; lit.fill(nt ? 1 : 0); van = null; rope = null; },
    resized() { at = null; },
  };
}

let playing = null; // one at a time

function setup(row, kind) {
  const sky = document.createElement('canvas');
  sky.className = 'beach-sky';
  sky.setAttribute('aria-hidden', 'true');
  row.classList.add('beach');
  row.prepend(sky);
  const show = scene(kind, row, sky);
  let on = false;
  let won = false;
  let raf = 0;
  let last = 0;
  let ends = 0;
  let timer = 0;

  function frame(now) {
    raf = 0;
    const still = reducedMotion.matches;
    const dt = still ? 0 : clamp((now - last) / 1000, 0, 0.05);
    last = now;
    show.draw(dt, { going: on, won, still });
    if (!still && (on || now < ends)) raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const api = {
    row,
    start() {
      if (on || plainColors.matches || !row.isConnected) return;
      if (playing !== api) playing?.stop(true);
      playing = api;
      // A quick way back in picks up where it was
      if (performance.now() > ends) show.restart();
      on = true;
      row.classList.add('on');
      run();
    },
    stop(now = false) {
      if (!on || (won && !now)) return;
      clearTimeout(timer);
      if (won) passed(false);
      on = false;
      ends = performance.now() + 450;
      row.classList.remove('on');
      if (playing === api) playing = null;
    },
    win() {
      if (won || plainColors.matches) return;
      api.start();
      passed(true);
      timer = setTimeout(() => {
        passed(false);
        if (!row.matches(':hover') || !canHover.matches) api.stop();
      }, WON_MS);
    },
    playFor(ms) {
      api.start();
      timer = setTimeout(() => api.stop(), ms);
    },
    get on() { return on; },
  };
  function passed(yes) {
    won = yes;
    row.classList.toggle('won', yes);
    row.querySelector('.beach-won')?.remove();
    if (!yes) { show.restart(); run(); return; }
    const note = document.createElement('div');
    note.className = 'beach-won';
    note.setAttribute('aria-hidden', 'true');
    note.innerHTML = '<b>mission passed</b><span>respect +</span>';
    row.append(note);
    run();
  }

  row.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') api.start(); });
  row.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !row.querySelector(':focus-visible') && !row.matches(':focus-visible')) api.stop(); });
  row.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) api.start(); });
  row.addEventListener('focusout', () => { if (!row.matches(':hover')) api.stop(); });
  row.addEventListener('click', (e) => {
    if (e.target.closest('a[href]') && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) left = { api, at: performance.now(), hid: 0 };
  });
  new ResizeObserver(() => { show.resized(); if (on) run(); }).observe(row);
  return api;
}

// ─── Coming back from reading ───
// The essay opens in a new tab, which hides this one. Opened in the background, it never does.
let left = null;
function onVisibility() {
  if (!left) return;
  const now = performance.now();
  if (document.hidden) {
    if (!left.hid) { if (now - left.at < 3000) left.hid = now; else left = null; }
    return;
  }
  const { api, hid } = left;
  left = null;
  if (!hid || now - hid < AWAY_MS) return;
  setTimeout(() => {
    const r = api.row.getBoundingClientRect();
    if (!document.hidden && api.row.isConnected && r.top >= 0 && r.bottom <= innerHeight) api.win();
  }, 500);
}

// ─── Phones ───
// Nothing rests on a link there, so each plays once a visit, when its row has settled on screen
const PLAYS = { before: 8600, after: 9800 };
const played = (kind) => { try { return sessionStorage.getItem(`beach-${kind}`); } catch { return null; } };
function watchPhone(api, kind) {
  let wait = 0;
  new IntersectionObserver((seen, watcher) => {
    const e = seen.at(-1);
    clearTimeout(wait);
    if (!e.isIntersecting) { api.stop(true); return; }
    if (e.intersectionRatio < 0.99 || canHover.matches || reducedMotion.matches || played(kind)) return;
    const go = () => {
      if (!api.row.isConnected) { watcher.disconnect(); return; }
      // The other one goes first
      if (playing) { wait = setTimeout(go, 800); return; }
      try { sessionStorage.setItem(`beach-${kind}`, '1'); } catch { /* it plays again next time */ }
      api.playFor(PLAYS[kind]);
    };
    wait = setTimeout(go, 800);
  }, { threshold: [0, 0.99] }).observe(api.row);
}

// Finds the rows, and finds them again when the list is redrawn
export function initBeach(list) {
  if (!list) return;
  const known = new WeakSet();
  const scan = () => {
    for (const row of list.querySelectorAll('.writing-item, .note')) {
      if (known.has(row)) continue;
      known.add(row);
      const kind = sceneFor((row.querySelector('h3') ?? row).textContent);
      if (kind) watchPhone(setup(row, kind), kind);
    }
  };
  scan();
  new MutationObserver(scan).observe(list, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', onVisibility);
}
