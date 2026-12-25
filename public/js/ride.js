// The bike ride on Vancouver's card. Seattle to Vancouver, 184 miles over two days, the way
// the RSVP ride goes. Day one ends in Bellingham (105 mi), day two crosses at the Peace Arch
// (151 mi). Drawn pixel by pixel like the waterfront at the bottom of the homepage, and the
// rider is the homepage's cyclist. It plays once when scrolled to, and the scene is a button
// that pauses, plays and starts it again. With reduced motion it is a still picture of the finish.

import { textScale } from './util.js';

const TOTAL_MILES = 184;
const DESCRIPTION = 'Seattle to Vancouver by bike, 184 miles. Day one ends in Bellingham after 105 miles. Day two crosses the border at the Peace Arch and ends in Vancouver.';
const BELL = 105 / TOTAL_MILES;
const BORDER = 151 / TOTAL_MILES;

// Day one, the night in Bellingham, day two (ms)
const T_D1 = 3600;
const T_NIGHT = 1400;
const T_D2 = 2800;
const T_END = T_D1 + T_NIGHT + T_D2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// The homepage's colors for each time of day
const SKIES = {
  day: ['#409acf', '#58b3e5', '#64bcec', '#87cdf1', '#b6def1', '#d7e9e7', '#fff6db'],
  dusk: ['#0b1220', '#1a203f', '#383369', '#704c88', '#c16587', '#fc896e', '#ffcb7c'],
  night: ['#0b1220', '#101934', '#1b2953', '#273c6a', '#365686', '#4877a3', '#70abc1'],
  dawn: ['#534881', '#8864a3', '#ce82ad', '#f9a6a0', '#ffb676', '#ffdc89', '#fff5d2'],
};
const INK = '#0b1220';
const DEEP = '#131d34';

// Small pixel tools, the same ones the homepage uses
function pen(g) {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.floor(x), Math.floor(y), w, h); };
  const dot = (x, y, c) => box(x, y, 1, 1, c);
  const line = (x, y, a, b, c) => {
    const n = Math.max(Math.abs(a - x), Math.abs(b - y)) || 1;
    for (let i = 0; i <= n; i++) dot(Math.round(x + (i * (a - x)) / n), Math.round(y + (i * (b - y)) / n), c);
  };
  const circle = (x, y, R, c) => {
    for (let i = -R; i <= R; i++) { const j = Math.floor(Math.sqrt(R * R - i * i)); box(x - j, y + i, 2 * j + 1, 1, c); }
  };
  return { box, dot, line, circle };
}

// Everything that stays still, from the sky and Mount Baker to the towns, trees and fields
function backdrop(W, H, phase, X) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const { box, dot, line, circle } = pen(g);
  let seed = 7;
  const r = (n) => (((seed = (seed * 16807) % 2147483647) / 2147483647) * n) | 0;
  const night = phase === 'night', day = phase === 'day', dawn = phase === 'dawn', dusk = phase === 'dusk';
  const lit = night || dusk;
  const light = night ? '#a1e2ff' : '#fff0b3';
  const sky = SKIES[phase];
  const horizon = H - 16;

  for (let y = 0; y < horizon; y++) {
    const t = Math.min(5.999, (y / horizon) * 6), k = t | 0;
    const col = [1, 3, 5].map((j) => {
      const a = parseInt(sky[k].slice(j, j + 2), 16), b = parseInt(sky[k + 1].slice(j, j + 2), 16);
      return Math.round((a + (b - a) * (t - k)) / 3) * 3;
    });
    box(0, y, W, 1, `rgb(${col})`);
  }
  for (let i = 0; i < W / 4; i++) { const x = r(W), y = r(horizon - 20); if (night) dot(x, y, i % 3 ? '#a097b5' : light); }

  // Sun or moon over Mount Baker
  const bx = Math.round(W * 0.6);
  circle(bx - 2, night ? 12 : dawn || dusk ? 24 : 9, 5, light);
  if (night) circle(bx - 4, 10, 5, sky[1]);
  for (let i = 0; i < W / 40; i++) {
    const x = r(W), y = 8 + r(16);
    for (let j = 0; j < 6; j++) { const w = 4 + r(10), xx = x + r(20), yy = y + r(3); if (!night) box(xx, yy, w, 1, day ? '#e4f1f6' : dawn ? '#ffd8b6' : '#e17b87'); }
  }

  const ridge = (pts, col) => {
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i - 1], [a, b] = pts[i];
      for (let j = Math.round(x); j < a; j++) { const h = Math.round(y + ((b - y) * (j - x)) / (a - x)) + r(2); box(j, h, 1, H - h, col); }
    }
  };
  const far = day ? '#5681a4' : night ? '#304071' : '#7c5478';
  const mid = day ? '#395f76' : night ? '#243155' : '#503d64';
  const near = day ? '#2b4a5e' : night ? '#1a2645' : '#3a2f52';
  ridge(Array.from({ length: Math.ceil(W / 18) + 1 }, (_, i) => [i * 18, horizon - 14 + r(8)]), far);
  ridge([[bx - 30, horizon - 10], [bx - 12, horizon - 26], [bx - 5, horizon - 33], [bx + 3, horizon - 33], [bx + 10, horizon - 26], [bx + 30, horizon - 10]], far);
  ridge([[bx - 12, horizon - 26], [bx - 5, horizon - 33], [bx + 3, horizon - 33], [bx + 10, horizon - 26]], day ? '#fffbf3' : night ? '#83aac6' : '#ffc195');
  ridge([[bx - 13, horizon - 25], [bx - 7, horizon - 28], [bx - 6, horizon - 26], [bx - 1, horizon - 29], [bx + 2, horizon - 27], [bx + 6, horizon - 29], [bx + 11, horizon - 25]], far);
  ridge(Array.from({ length: Math.ceil(W / 14) + 1 }, (_, i) => [i * 14, horizon - 6 + r(5)]), mid);

  // Chuckanut Bay, just before Bellingham
  const water = day ? '#3683a9' : night ? '#333862' : '#4b456f';
  for (let y = horizon - 2; y < horizon + 4; y++) for (let x = Math.round(X(BELL) - 22); x < X(BELL) - 8; x++) if (r(4)) dot(x, y, r(5) ? water : light);

  // Seattle at the start, the Space Needle and a few towers
  const towers = (list) => {
    for (const [x, h] of list) {
      box(x, horizon - h, 4, h, DEEP);
      for (let y = horizon - h + 2; y < horizon; y += 3) if (r(2)) dot(x + 1 + r(2), y, lit ? light : '#444160');
    }
  };
  const sx = 10;
  towers([[sx + 6, 14], [sx + 11, 18], [sx + 15, 11], [sx + 19, 16]]);
  box(sx, horizon - 22, 1, 22, DEEP);
  box(sx - 3, horizon - 20, 7, 2, DEEP);
  box(sx - 1, horizon - 18, 3, 1, light);
  dot(sx, horizon - 23, '#ff8478');

  // Bellingham, a small harbor town, its windows warm once it gets dark
  const bel = Math.round(X(BELL));
  for (let i = 0; i < 6; i++) {
    const x = bel - 12 + i * 5, h = 4 + r(5);
    box(x, horizon - h, 4, h, DEEP);
    box(x, horizon - h - 1, 4, 1, i % 2 ? '#7a3b2e' : DEEP);
    dot(x + 1, horizon - h + 2, lit || dawn ? '#ffd36e' : '#444160');
  }

  // The Peace Arch at the border, a flag either side
  const pa = Math.round(X(BORDER));
  box(pa - 4, horizon - 9, 9, 9, '#e8e4da');
  box(pa - 2, horizon - 6, 5, 6, near);
  box(pa - 5, horizon - 10, 11, 1, '#e8e4da');
  box(pa - 6, horizon - 15, 1, 6, INK);
  box(pa - 9, horizon - 15, 3, 2, '#d23a3a');
  box(pa + 6, horizon - 15, 1, 6, INK);
  box(pa + 7, horizon - 15, 3, 2, '#3f63c8');

  // Vancouver at the finish, its towers and the Lions Gate Bridge
  const vx = W - 34;
  line(vx - 18, horizon - 3, vx - 10, horizon - 12, DEEP);
  line(vx - 10, horizon - 12, vx - 2, horizon - 3, DEEP);
  box(vx - 11, horizon - 13, 2, 13, DEEP);
  towers([[vx + 2, 16], [vx + 7, 21], [vx + 12, 13], [vx + 16, 18], [vx + 21, 11], [vx + 25, 15]]);

  const pine = (x, y, h, col) => {
    box(x, y - h, 1, h, col);
    for (let j = 2; j < h; j++) { const w = ((j / h) * 3.4) | 0; box(x - w, y - h + j, 2 * w + 1, 1, col); }
  };
  for (let i = 0; i < W / 9; i++) {
    const x = r(W), h = 4 + r(6), col = r(2) ? near : INK;
    if (Math.abs(x - bel) > 16 && Math.abs(x - pa) > 12 && x > 34 && x < vx - 22) pine(x, horizon + 1, h, col);
  }

  // Fields in rows below the road, like the water on the homepage
  box(0, horizon, W, H - horizon, day ? '#24433a' : night ? '#151d33' : '#2a2440');
  for (let y = horizon + 9; y < H; y++) {
    for (let i = 0; i < W / 10; i++) {
      const x = r(W), w = 1 + r(5), two = r(2);
      box(x, y, w, 1, day ? (two ? '#2e5244' : '#36604c') : night ? (two ? '#1b2540' : '#232c4a') : (two ? '#332a4c' : '#3d3156'));
    }
  }
  for (let i = 0; i < W / 16; i++) pine(r(W), H, 3 + r(4), day ? '#1c3a30' : night ? '#0e1426' : '#221b36');
  return c;
}

// The homepage's cyclist, with x at the middle of the bike and y at the axles
function cyclist(p, x, y, { crank = 0, jersey = '#fc6347', shade = '#ff8459', frame = '#ffa152', skin = '#c5805d', cheer = false, ghost = false }) {
  const { box, dot, line, circle } = p;
  const tire = ghost ? '#3b4258' : INK;
  const spoke = ghost ? '#4a5168' : '#6b6680';
  for (const n of [x - 7, x + 7]) {
    circle(n, y, 5, tire);
    circle(n, y, 4, ghost ? '#4a5168' : '#4e4960');
    circle(n, y, 3, '#232942');
    // Spokes turn with the pedals
    const a = crank * 1.6;
    line(Math.round(n - Math.cos(a) * 3), Math.round(y - Math.sin(a) * 3), Math.round(n + Math.cos(a) * 3), Math.round(y + Math.sin(a) * 3), spoke);
    line(n, y, x + 1, y, frame);
  }
  line(x - 2, y - 7, x + 5, y - 7, frame);
  line(x, y, x + 5, y - 7, frame);
  line(x - 3, y - 9, x + 1, y, tire);
  line(x + 5, y - 7, x + 6, y - 9, tire);
  // Each leg runs hip to knee to pedal, the far one first and darker
  const hip = [x - 3, y - 8];
  for (const [k, col] of [[Math.PI, ghost ? '#2a2f42' : '#1a1f30'], [0, tire]]) {
    const fx = x + 1 + Math.cos(crank + k) * 3, fy = y + Math.sin(crank + k) * 3;
    const dx = fx - hip[0], dy = fy - hip[1], d = Math.min(Math.hypot(dx, dy), 10.8);
    const bend = Math.sqrt(Math.max(0, 5.5 ** 2 - (d / 2) ** 2));
    const kx = hip[0] + dx / 2 + (-dy / Math.hypot(dx, dy)) * -bend, ky = hip[1] + dy / 2 + (dx / Math.hypot(dx, dy)) * -bend;
    line(hip[0], hip[1], Math.round(kx), Math.round(ky), col);
    line(Math.round(kx), Math.round(ky), Math.round(fx), Math.round(fy), col);
    if (!k) box(Math.round(fx) - 1, Math.round(fy), 3, 1, ghost ? '#6b7186' : '#fff0b3');
  }
  // Body, head and arms
  line(x - 4, y - 9, x, y - 13, jersey);
  line(x - 4, y - 8, x + 1, y - 13, jersey);
  line(x - 2, y - 8, x + 1, y - 11, shade);
  circle(x + 2, y - 15, 3, tire);
  box(x + 3, y - 15, 3, 2, skin);
  if (cheer) {
    line(x + 1, y - 12, x + 3, y - 18, tire);
    dot(x + 3, y - 19, skin);
  } else {
    line(x + 1, y - 12, x + 5, y - 9, tire);
  }
}

export function mountRide(host) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = reduced.matches;
  const uid = `r${Math.floor(Math.random() * 1e6).toString(36)}`;
  const state = { raf: 0, running: false, visible: true, autoplayed: false, held: null, offAt: null, t0: 0, ms: still ? T_END : 0 };
  let scene = null;

  host.classList.add('ride-host');
  host.innerHTML = `
    <${still ? 'div role="img"' : 'button type="button"'} class="ride-btn" aria-label="${still ? DESCRIPTION : 'Play the ride'}"${still ? '' : ` aria-describedby="${uid}-about"`}>
      <span class="ride-frame"><canvas class="ride-canvas" aria-hidden="true"></canvas><span class="r-miles" aria-hidden="true">0 mi</span></span>
      <span class="ride-axis" aria-hidden="true">
        <span class="ride-axis-end is-start">SEA</span>
        <span class="ride-axis-stop r-stop-bell">BLI</span>
        <span class="ride-axis-end is-finish">YVR</span>
      </span>
    </${still ? 'div' : 'button'}>
    ${still ? '' : `<p class="ride-about" id="${uid}-about">${DESCRIPTION}</p>`}`;
  const btn = host.querySelector('.ride-btn');
  const canvas = host.querySelector('.ride-canvas');
  const miles = host.querySelector('.r-miles');
  const bell = host.querySelector('.r-stop-bell');

  // The width at normal text size, so larger text gets a larger picture
  const designWidth = () => Math.round((host.clientWidth || 0) / textScale());

  // Big screens get slightly bigger pixels, phones a few more of them
  function build() {
    const cssW = Math.max(240, designWidth() || 360);
    const size = cssW >= 600 ? 2.5 : 2;
    const W = Math.round(cssW / size);
    const H = 76;
    canvas.width = W;
    canvas.height = H;
    // Both ends keep the whole bike clear of the faded edges
    const x0 = 18;
    const x1 = W - 26;
    const X = (s) => x0 + s * (x1 - x0);
    const horizon = H - 16;
    const roadY = Array.from({ length: W }, (_, x) => {
      const t = x / W;
      return Math.round(horizon + 6 + Math.sin(t * 17) * 1.6 + Math.sin(t * 5.3) * 1.2);
    });
    const skies = Object.fromEntries(Object.keys(SKIES).map((k) => [k, backdrop(W, H, k, X)]));
    scene = { W, H, X, roadY, skies, g: canvas.getContext('2d'), sameSize: cssW };
    bell.style.left = `${((X(BELL) / W) * 100).toFixed(2)}%`;
  }

  // How far along the ride is at a moment, which sky it's under, and whether they're resting
  function at(ms) {
    if (ms <= T_D1) {
      const u = ms / T_D1;
      return { s: BELL * ease(u), a: 'day', b: 'dusk', w: smooth(0.6, 1, u), crank: ms / 70 };
    }
    if (ms <= T_D1 + T_NIGHT) {
      const u = (ms - T_D1) / T_NIGHT;
      return u < 0.5
        ? { s: BELL, a: 'dusk', b: 'night', w: smooth(0, 0.4, u), crank: T_D1 / 70, rest: u }
        : { s: BELL, a: 'night', b: 'dawn', w: smooth(0.6, 1, u), crank: T_D1 / 70, rest: u };
    }
    const v = Math.min(1, (ms - T_D1 - T_NIGHT) / T_D2);
    return { s: BELL + (1 - BELL) * ease(v), a: 'dawn', b: 'day', w: smooth(0, 0.6, v), crank: (ms - T_NIGHT) / 70 };
  }

  function draw(ms) {
    const { W, H, X, roadY, skies, g } = scene;
    const now = at(ms);
    const p = pen(g);
    g.globalAlpha = 1;
    g.drawImage(skies[now.a], 0, 0);
    if (now.w > 0) {
      g.globalAlpha = now.w;
      g.drawImage(skies[now.b], 0, 0);
      g.globalAlpha = 1;
    }
    const done = '#3ad07a';
    const left = now.a === 'night' || now.b === 'night' ? '#2c3554' : '#3d5a4c';
    const x = Math.round(X(now.s));
    for (let i = Math.round(X(0)); i <= X(1); i++) p.box(i, roadY[i], 1, 2, i <= x ? done : left);
    for (const s of [BELL, BORDER]) { const mx = Math.round(X(s)); p.box(mx - 1, roadY[mx] - 1, 3, 4, now.s >= s ? done : '#8fa3a6'); }

    // A friend rides a little behind, the way the RSVP goes in groups
    const fx = x - 22;
    if (fx > 8) cyclist(p, fx, roadY[fx] - 6, { crank: now.crank + 1.3, jersey: '#5b7fb8', shade: '#7a9bd0', frame: '#9aa3b8', skin: '#8a6a58', ghost: true });
    const y = roadY[x] - 6;
    cyclist(p, x, y, { crank: now.crank, cheer: ms >= T_END });
    // A night's sleep in Bellingham
    if (now.rest != null && now.rest > 0.15 && now.rest < 0.85) {
      const lift = Math.round(((now.rest * 6) % 1) * 4);
      p.line(x + 6, y - 22 - lift, x + 8, y - 22 - lift, '#a1e2ff');
      p.line(x + 8, y - 22 - lift, x + 6, y - 20 - lift, '#a1e2ff');
      p.line(x + 6, y - 20 - lift, x + 8, y - 20 - lift, '#a1e2ff');
    }

    miles.textContent = `${Math.round(now.s * TOTAL_MILES)} mi`;
    miles.style.left = `${(x / W) * 100}%`;
    miles.style.top = `${((y - 22) / H) * 100}%`;
    miles.classList.toggle('is-end', x > W - 30);
    bell.classList.toggle('is-reached', now.s >= BELL);
    host.classList.toggle('is-done', ms >= T_END);
  }

  function tick(now) {
    if (!state.running) return;
    if (!state.visible) {
      state.offAt = now - state.t0;
      state.raf = 0;
      return;
    }
    state.ms = Math.min(T_END, now - state.t0);
    draw(state.ms);
    if (state.ms < T_END) state.raf = requestAnimationFrame(tick);
    else {
      state.running = false;
      state.raf = 0;
      label('Ride again');
    }
  }

  const label = (text) => { if (!still) btn.setAttribute('aria-label', text); };
  function ride() {
    cancelAnimationFrame(state.raf);
    state.running = true;
    state.held = null;
    state.offAt = null;
    state.t0 = performance.now();
    state.raf = requestAnimationFrame(tick);
    label('Pause the ride');
  }
  if (!still) {
    btn.addEventListener('click', () => {
      if (state.running) {
        state.held = performance.now() - state.t0;
        state.running = false;
        cancelAnimationFrame(state.raf);
        state.raf = 0;
        label('Play the ride');
      } else if (state.held != null) {
        state.t0 = performance.now() - state.held;
        state.held = null;
        state.running = true;
        state.raf = requestAnimationFrame(tick);
        label('Pause the ride');
      } else {
        state.autoplayed = true;
        ride();
      }
    });
  }

  build();
  draw(state.ms);

  // It rides once when it comes into view, and waits while it's off screen
  if (!still && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      if (!state.visible) return;
      if (state.running && state.offAt != null && !state.raf) {
        state.t0 = performance.now() - state.offAt;
        state.offAt = null;
        state.raf = requestAnimationFrame(tick);
      } else if (!state.autoplayed && !state.running) {
        state.autoplayed = true;
        ride();
      }
    }, { threshold: 0.35 }).observe(host);
  }

  // A new width redraws the scene at the same moment of the ride
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      const w = Math.max(240, designWidth());
      if (host.clientWidth >= 200 && Math.abs(w - scene.sameSize) > 2) {
        build();
        draw(state.ms);
      }
    }).observe(host);
  }

  return { ride, DURATION: T_END, BELL, BORDER };
}
