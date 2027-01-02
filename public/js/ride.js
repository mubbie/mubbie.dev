// The bike ride on Vancouver's card. Seattle to Vancouver, 184 miles over two August days, the way the
// RSVP ride goes. The riders stay put and the road moves past them; ride-land.js draws what goes by.
// It plays once when scrolled to, and the picture is a button that pauses, plays and starts it again.
// With reduced motion it is a still picture of the finish.
import { breath, reducedMotion as reduced, textScale } from './util.js';
import { BACK, BELL, bike, BORDER, FAR, LIGHTS, MID, mileAt, PLACES, pos, tinter, TOTAL, view, wetAt, world } from './ride-land.js';
import { createRideLife } from './ride-life.js';
import { aim, clamp, drawMoon, FRIENDS, h, INK, LAMP, ME, mix, palette, PEARL, pens, rider, smooth } from './pixels.js';

const ABOUT = 'Seattle to Vancouver by bike, 184 miles. Day one ends in Bellingham after 105 miles. Day two crosses the border at the Peace Arch and ends in Vancouver.';
const P1 = pos(BELL), P2 = pos(TOTAL);
const T1 = 34000, TN = 7000, T2 = 24000, T_END = T1 + TN + T2, LINGER = 8000;
const TOP = 8, H = 118;   // the rows of the 128-row drawing that show

// p goes 0 sunrise, 1 midday, 2 sunset, 3 night, 4 sunrise, 5 midday
const LIGHT1 = [[0, 0.06], [9, 0.22], [20, 0.5], [34, 0.9], [44, 1], [64, 1.12], [76, 1.42], [84, 1.8], [92, 2], [100, 2.2], [105, 2.42]];
const LIGHT2 = [[105, 4], [116, 4.16], [130, 4.6], [142, 4.94], [150, 5], [184, 5.06]];
const along = (list, m) => { let i = 1; while (i < list.length - 1 && m > list[i][0]) i++; const [a, u] = list[i - 1], [b, v] = list[i]; return u + (v - u) * clamp((m - a) / (b - a)); };
const KEYS = [0.06, 0.3, 0.62, 1, 1.3, 1.65, 2, 2.42, 3, 3.6, 4, 4.3, 4.65, 5, 5.06];
const roll = (u, r) => { u = clamp(u); const v = 1 / (1 - r); if (u < r) return (v * u * u) / (2 * r); if (u > 1 - r) return 1 - (v * (1 - u) ** 2) / (2 * r); return v * (u - r / 2); };

function at(ms) {
  if (ms <= T1) { const x = P1 * roll(ms / T1, 0.07), m = Math.min(BELL, mileAt(x)); return { x, m, p: along(LIGHT1, m), day: 1, night: 0 }; }
  if (ms <= T1 + TN) {
    const u = (ms - T1) / TN;
    return { x: P1, m: BELL, p: u < 0.4 ? 2.42 + 0.58 * smooth(u / 0.34) : 3 + smooth((u - 0.54) / 0.46), day: u < 0.55 ? 1 : 2, night: u || 1e-6 };
  }
  const x = P1 + (P2 - P1) * roll((ms - T1 - TN) / T2, 0.1), m = Math.min(TOTAL, mileAt(x));
  return { x, m, p: along(LIGHT2, m), day: 2, night: 0 };
}
// The moment each mile goes by, so boats and birds can set off from there
const PASS = Array.from({ length: TOTAL + 1 }, (_, m) => { let a = m > BELL ? T1 + TN : 0, c = m > BELL ? T_END : T1; for (let i = 0; i < 18; i++) { const t = (a + c) / 2; if (at(t).m < m) a = t; else c = t; } return a; });
const keyAt = (p) => { let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1]) i++; return [i, clamp((p - KEYS[i]) / (KEYS[i + 1] - KEYS[i]))]; };

const colours = new Map();
function palettes(p) {
  const k = Math.round(p * 100);
  if (!colours.has(k)) { if (colours.size > 80) colours.clear(); colours.set(k, palette({ p: k / 100, cover: 0.05, snow: 0, fog: 0, rain: 0 })); }
  return colours.get(k);
}

// Where every strip sits at a moment. Used to paint, and to get the next tiles ready
function strips(W, phone, now, life) {
  const ax = Math.round(W * (phone ? 0.56 : 0.42)), cx = Math.round(W / 2), out = [];
  out.push({ name: 'cloud', day: 0, x: -Math.round(now.x * 0.03 + life / 900), a: 0.9 - 0.45 * palettes(now.p).night });
  // Overnight, one side of the road gives way to the other
  const n = now.night, sides = n > 0.45 && n < 0.66 ? [[1, 1], [2, smooth((n - 0.45) / 0.21)]] : [[n ? (n < 0.55 ? 1 : 2) : now.day, 1]];
  for (const [d, a] of sides) {
    for (const [name, k, mid, sink] of view(d === 1 ? Math.min(now.m, 105) : Math.max(now.m, 105.002))) out.push({ name, day: 0, x: cx - Math.round((now.x - pos(mid)) * FAR), y: Math.round(sink), a: a * k });
    out.push({ name: 'back', day: d, x: cx - Math.round(now.x * BACK), a });
    out.push({ name: 'mid', day: d, x: cx - Math.round(now.x * MID), a });
  }
  for (const [d, a] of sides) out.push({ name: 'near', day: d, x: ax - Math.round(now.x), a });
  return { ax, cx, list: out };
}

function paint(g, W, land, ms, life, phone, again, living) {
  const now = at(ms), { x: road, m, p, day } = now, P = palettes(p), b = pens(g), T = tinter(p, P);
  const [key, f] = keyAt(p), { ax, cx, list } = strips(W, phone, now, life);
  const lay = (s) => {
    g.globalAlpha = s.a; land.lay(g, W, s.name, s.day, key, s.x, s.y);
    if (f > 0.02) { g.globalAlpha = s.a * f; land.lay(g, W, s.name, s.day, key + 1, s.x, s.y); }
    g.globalAlpha = 1;
  };
  g.setTransform(1, 0, 0, 1, 0, -TOP);
  for (let y = TOP; y < 92; y++) { const t = Math.min(4.999, y / 17), n = Math.floor(t); b.box(0, y, W, 1, mix(P.sky[n], P.sky[n + 1], t - n)); }
  const starry = smooth(P.night * 1.5 - 0.35);
  if (starry > 0) {
    g.globalAlpha = starry;
    for (let n = 0; n < W / 2.6; n++) {
      const x = Math.floor(h(n * 3) * W), y = 10 + Math.floor(h(n * 3 + 1) * 58), tw = h(n + Math.floor(life / 700)) > 0.93;
      if (n % 41 === 7) { b.box(x - 1, y, 3, 1, '#7eb3ed'); b.box(x, y - 1, 1, 3, '#7eb3ed'); }
      b.dot(x, y, tw ? '#ffffff' : n % 9 === 0 ? '#d9f2ff' : n % 3 ? '#6075a5' : '#9fb6d6');
    }
    g.globalAlpha = 1;
    // Now and then a shooting star, on a second ride
    const v = (now.night - 0.27) / 0.12;
    if (again % 2 === 1 && v > 0 && v < 1) for (let j = 0; j < 15; j++) { g.globalAlpha = (1 - j / 15) * Math.sin(v * Math.PI); b.dot(W * 0.78 - 46 * v + j, 17 + 19 * v - j * 0.42, PEARL); }
    g.globalAlpha = 1;
  }
  // The sun comes up on the left at Seattle, goes down over the islands, and is back behind Baker
  let sun = null;
  if (p < 0.62) sun = { x: W * 0.13, y: 88 - 120 * p, r: 11, k: 1 };
  else if (p > 1.02 && p < 2.6) sun = { x: W * 0.62, y: -16 + 106 * clamp((p - 1) / 1.35) ** 0.75, r: 9 + 3 * clamp(p - 1), k: 1 };
  else if (p > 3.6) sun = { x: cx + 30 - 26 * clamp((p - 3.9) / 1.2), y: 92 - 112 * clamp((p - 3.62) / 1.38) ** 1.15, r: 12 - 3 * clamp(p - 4), k: 1 };
  if (sun) { const x = Math.round(sun.x), y = Math.round(sun.y); b.glow(x, y, 84, P.glow, (0.85 - 0.5 * P.day) * (1 - P.night)); b.glow(x, y, 26, P.sun, 0.5); b.disc(x, y, Math.round(sun.r), P.sun); }
  // A young moon follows it down in the west
  const moon = P.night > 0.2 && now.night < 0.46 ? { x: Math.round(W * (phone ? 0.6 : 0.55)), y: Math.round(26 + 26 * clamp((p - 2.2) / 1.4)) } : null;
  if (moon) { g.globalAlpha = smooth((P.night - 0.2) / 0.4) * (1 - smooth((now.night - 0.36) / 0.1)); b.glow(moon.x, moon.y, 40, '#5da7ff', 0.34); drawMoon(b.dot, moon.x, moon.y, 8, 0.14, '#e0f7ff', P.sky); g.globalAlpha = 1; }

  const S = living.scene = { b, g, W, phone, key, P, T, now, since: (mile) => (ms - PASS[mile]) / 1000, life, road, m, day, cx, ax, again, sun, moon, sx: (mile) => cx + Math.round((pos(mile) - road) * MID), spots: {} };
  living.sky(S);
  for (const s of list) {
    if (s.name === 'near') continue;
    lay(s);
    if (s.name === 'mid' && s.a === 1) shimmer(S, s.x, s.day, living);
  }
  const crossing = list.filter((s) => s.name === 'near').length > 1;
  if (!crossing) { rows(S); guests(S, living); living.behind(S); }
  for (const s of list) if (s.name === 'near') lay(s);
  if (!crossing) { front(S); living.road(S); }

  // The riders. Overnight only the bikes are left, against the rail
  const n = now.night, asleep = n ? smooth((n - 0.12) / 0.1) * (1 - smooth((n - 0.86) / 0.1)) : 0, glowK = 0.75 + 0.25 * Math.sin(life / 600);
  const sway = (i) => Math.round(3.4 * Math.sin(road / 90 + i * 2.1)), team = phone ? [[FRIENDS[again % 3], -39]] : [[FRIENDS[again % 3], -42], [FRIENDS[(again + 2) % 3], 45]];
  S.asleep = asleep;
  S.atEnd = m >= TOTAL - 0.02;
  S.riders = [{ id: 0, kit: ME, x: ax, me: true }, ...team.map(([kit, o], i) => ({ id: i + 1, kit, x: ax + o + sway(i), me: false }))];
  if (asleep > 0) {
    g.globalAlpha = asleep;
    bike(b, ax, ME.frame);
    team.forEach(([kit, o], i) => bike(b, ax + o + sway(i), kit.frame));
    g.globalAlpha = 1;
    living.bikes(S, asleep);
  }
  if (asleep < 1) {
    g.globalAlpha = 1 - asleep;
    team.forEach(([kit, o], i) => {
      const rx = ax + o + sway(i);
      living.rider(g, rx, i + 1, kit, (ctx) => rider(ctx, rx, road + i * 11 + 7, { snow: 0 }, P, glowK, kit), S);
    });
    living.rider(g, ax, 0, ME, (ctx) => rider(ctx, ax, road, { snow: 0 }, P, glowK), S);
  }
  g.globalAlpha = 1;
  living.front(S);
  return now;
}

// Light on the water: under the sun or moon, under the lamps, and a soft shimmer everywhere else
function shimmer({ b, g, W, P, life, sun, moon }, ox, day, living) {
  const beat = Math.floor(life / 260), src = moon ? { x: moon.x, c: '#cfeaff', k: 0.85 } : sun ? { x: sun.x, c: mix(P.sun, P.glow, 0.35), k: 0.35 + 0.65 * (1 - P.day) } : null;
  for (let y = 90; y < 114; y++) {
    const d = y - 89;
    for (let n = 0; n < W / 26; n++) {
      const span = W + 20, x = Math.floor(((h(n * 31 + y * 7) * span + (life / 1000) * (0.8 + d * 0.12) * (y % 2 ? 1 : -1)) % span + span) % span) - 10;
      if (h(n * 7 + y * 3 + beat) < 0.62 && wetAt(x - ox, y, day) && wetAt(x + 5 - ox, y, day)) { g.globalAlpha = 0.34; b.box(x, y, 2 + d * 0.3, 1, y % 3 ? P.water[0] : P.water[3]); }
    }
    if (src) for (let n = 0; n < 6; n++) {
      const x = Math.round(src.x + (h(n * 17 + y * 5 + beat) - 0.5) * (5 + d * 0.9) * 2);
      if (wetAt(x - ox, y, day) && h(n + y * 11 + beat * 3) < 0.78) { g.globalAlpha = src.k * (0.35 + 0.6 * h(n * 3 + beat + y)); b.box(x, y, 1 + n % 4, 1, src.c); }
    }
  }
  if (P.lamps > 0.3 && day === 1) LIGHTS().forEach(([at, w], li) => {
    const x0 = at + ox, dim = li < 5 ? living.pierLampDim(li, P) : 1;
    if (x0 < -20 || x0 > W + 20 || dim <= 0.02) return;
    for (let y = 100; y < 114; y++) for (let n = 0; n < 2; n++) {
      const k = h(at + y * 13 + n * 5 + Math.floor(life / 340 + h(y + at) * 3)), x = Math.round(x0 + (k - 0.5) * w);
      if (!wetAt(x - ox, y, day)) continue;
      g.globalAlpha = P.lamps * dim * (0.25 + 0.6 * k) * (1 - (y - 100) / 22); b.box(x, y, 1 + k * 5, 1, n ? '#ff9d44' : LAMP);
    }
  });
  g.globalAlpha = 1;
}

// Crops in rows, fanning out toward the road as it goes by
function rows({ b, W, T, now, day, cx, ax, road, P }) {
  const field = day === 1 ? { a: 57.6, c: 79, gap: 24, soil: '#d9ae4e', dark: '#b98a3c', lite: '#ffe28c' } : { a: 113, c: 135.4, gap: 27, soil: '#a98a62', dark: '#3f7d43', lite: '#69a656' };
  if (now.night || pos(field.a) - road > W * 2 || road - pos(field.c) > W * 2) return;
  const A = pos(field.a), C = pos(field.c), soil = T(field.soil, 0.05), dark = T(field.dark, 0.05), lite = T(field.lite, 0.05), berry = T('#c4394c');
  for (let y = 96; y < 112; y++) {
    const t = (y - 90) / 25, k = MID + (1 - MID) * t, mid = cx + (ax - cx) * t, X = (v) => mid + (v - road) * k;
    const l = Math.max(0, Math.round(X(A) - (y - 96) * 1.5)), r = Math.min(W, Math.round(X(C) + (y - 96) * 1.5));
    if (r <= l) continue;
    b.box(l, y, r - l, 1, soil);
    for (let v = Math.ceil((road + (l - mid) / k) / field.gap) * field.gap - field.gap; X(v) < r; v += field.gap) {
      const x = Math.round(X(v)), w = Math.round(field.gap * k * 0.62), from = Math.max(l, x), to = Math.min(r, x + w);
      if (to <= from) continue;
      b.box(from, y, to - from, 1, day === 1 ? lite : dark);
      if (day === 1) { if (x >= l && x < r) b.box(x, y, 1 + t, 1, dark); } else { if (h(v + y * 7) > 0.35) b.box(from, y, Math.max(1, (to - from) * 0.5), 1, lite); if (h(v * 3 + y * 11) > 0.72) b.dot(Math.round((from + to) / 2), y, berry); }
    }
    for (let i = 0; i < 5; i++) { const v = Math.floor(road / 60 + i * 3) * 60 + h(y * 9 + i) * 60, x = Math.round(X(v)); if (x > l && x < r - 3) b.box(x, y, 2, 1, i % 2 ? soil : lite); }
  }
}

// What moves by itself (and answers taps via living)
function guests({ b, g, W, P, T, now, since, life, m, day, cx, sx, again, spots }, living) {
  const near = (x, w = 60) => x > -w && x < W + w, w = T('#fdfaf0'), dark = T('#33465a'), beat = life / 1000;
  spots.flocks = []; spots.sails = []; spots.balloons = []; spots.ferries = [];
  const birds = (id, x, y, n, seed) => {
    if (near(x, 36)) spots.flocks.push({ id, x, y });
    const c = T('#24354a'), sc = living.flock(id);
    const k = sc ? Math.sin(clamp(sc.t / sc.dur) * Math.PI) ** 0.75 : 0;
    for (let i = 0; i < n; i++) {
      const ang = h(i * 19 + seed * 7) * Math.PI * 2;
      const dx = k ? Math.round(Math.cos(ang) * (14 + h(i * 11 + seed) * 14) * k) : 0;
      const dy = k ? Math.round((-8 + Math.sin(ang) * 11) * k) : 0;
      const a = x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 6 + dx;
      const d = y + Math.ceil(i / 2) * 3 + dy;
      const up = Math.sin(beat * (k > 0.1 ? 11 : 4.6) + i + seed) > 0 ? 1 : 0;
      b.dot(a, d, c); b.box(a - 2, d - up, 2, 1, c); b.box(a + 1, d - up, 2, 1, c);
    }
  };
  const sail = (key, x, y, t) => {
    if (!near(x, 18)) return;
    const heel = living.sail(key), surge = Math.round(heel * 5);
    x += surge;
    y += Math.round(0.6 * Math.sin(beat * 1.4 + x * 0.01));
    spots.sails.push({ key, x, y, t });
    for (let i = 0; i < t; i++) {
      const lean = Math.round(heel * 3.6 * (t - i) / t);
      const wide = Math.ceil(i * (0.55 + 0.14 * heel));
      b.box(x + 1 + lean, y - t + i, wide, 1, heel > 0.35 && i < t - 1 ? mix(w, PEARL, 0.35 * heel) : w);
      b.box(x - Math.ceil(i * 0.35) + lean, y - t + i, Math.ceil(i * 0.35), 1, T('#e3d9d6'));
    }
    b.box(x - 3, y, 8, 1, dark);
    if (heel > 0.15) {
      b.box(x - 9 - Math.round(heel * 4), y + 1, 7 + Math.round(heel * 4), 1, mix(P.water[0], '#ffffff', 0.55 * heel));
      b.dot(x + 6, y, mix(P.water[0], '#ffffff', 0.7 * heel));
    }
    for (let j = 1; j < 4; j++) { g.globalAlpha = 0.4 - j * 0.1; b.box(x - 1 + Math.sin(beat * 2 + j), y + j * 2, 3, 1, w); } g.globalAlpha = 1;
  };
  if (day === 1) {
    // A seaplane on Lake Union
    const spT = living.seaplane(), spLift = spT ? Math.round(Math.sin(clamp(spT / 2.2) * Math.PI) * 5) : 0;
    const f = sx(-3.6) + Math.round(since(0) * 4) + (spT ? Math.round(Math.sin(clamp(spT / 2.2) * Math.PI) * 6) : 0), r = T('#d8492f');
    if (near(f)) {
      const y = 97 - spLift;
      spots.seaplane = { x: f, y: 97 };
      b.box(f - 9, y - 5, 18, 3, w); b.box(f - 13, y - 5, 5, 2, w); b.box(f - 14, y - 9, 3, 4, r); b.box(f - 9, y - 3, 17, 1, r); b.box(f + 2, y - 6, 5, 2, dark); b.box(f - 4, y - 8, 11, 2, w); b.box(f - 4, y - 7, 11, 1, r); b.box(f + 9, y - 5, 1, 2, dark); b.box(f + 10, y - 7 + Math.floor(beat * (spT ? 28 : 14)) % 3, 1, 3, spT ? PEARL : dark); b.box(f - 4, y - 2, 1, 3, dark); b.box(f + 4, y - 2, 1, 3, dark); b.box(f - 8, y + 1, 17, 1, w);
      b.box(f - 16 - (spT ? 6 : 0), 99, 25 + (spT ? 8 : 0), 1, mix(P.water[0], '#ffffff', spT ? 0.6 : 0.35));
    }
    sail('s0', sx(-9) + Math.round(Math.sin(beat / 5) * 4), 94, 8); sail('s1', sx(2.6) + Math.round(Math.sin(beat / 6 + 2) * 4), 92, 6);
    // A crew out early on Lake Washington, under Rainier
    const cr = living.crew(), c = sx(12.6) + Math.round(since(13) * 4 + cr.surge);
    if (near(c)) {
      const y = 98, pull = Math.sin(cr.phase || beat * 2.6), pwr = cr.power;
      spots.crew = { x: c, y };
      b.box(c - 25, y + 1, 51, 1, T('#ffbf50')); b.box(c - 22, y, 44, 1, w); b.box(c - 22, y + 2, 48, 1, P.water[3]);
      for (let i = 0; i < 4; i++) {
        const a = c - 15 + i * 9, q = Math.round((1.4 + 1.1 * pwr) * pull);
        b.line(a, y - 1, a + q, y - 4, dark); b.box(a + q - 1, y - 6, 2, 2, T('#2a1c1a')); b.box(a + q - 1, y - 3, 2, 2, T('#6a4aa8'));
        b.line(a, y - 1, a + (5 + pwr) * pull, y + 3, dark); b.box(a + (5 + pwr) * pull - 1, y + 3, 2, 1, w);
        if (pwr > 0.2 && Math.abs(pull) > 0.65) { b.dot(a + 5 * pull, y + 2, '#ffffff'); b.box(a + 5 * pull - 2, y + 3, 4, 1, mix(P.water[0], '#ffffff', 0.65 * pwr)); }
      }
      b.box(c - 33 - Math.round(pwr * 10), y + 1, 8 + Math.round(pwr * 10), 1, mix(P.water[0], '#ffffff', 0.4 + 0.3 * pwr));
    }
    // Snohomish mornings bring out the balloons
    [[28.2, 40, 8, 1.5], [31.4, 27, 5, 1]].forEach(([q, y, s, v], bi) => {
      const bl = living.balloon(bi);
      const x = sx(q) - 12 + Math.round(since(28) * v), z = y + Math.round(1.5 * Math.sin(beat * 0.5 + q) - bl.lift);
      if (!near(x, 22) || m < 18 || m > 44) return;
      spots.balloons.push({ i: bi, x, y: z, s });
      if (bl.heat > 0.04) b.glow(x, z + Math.round(s * 0.45), Math.round(s * 2.5), '#ffae44', 0.42 * bl.heat);
      for (let j = -s; j <= s + 2; j++) {
        const t = j < 1 ? Math.sqrt(s * s - j * j) : s - (j * j) / (s + 3);
        const warm = bl.heat * clamp((j + s * 0.75) / (s * 1.9));
        for (let i = -Math.round(t); i <= Math.round(t); i++) {
          const k = Math.round((i / Math.max(1, t)) * 2.4);
          let col = T(k % 2 ? '#f6e7b8' : k === 0 ? '#e0563f' : '#eea33b');
          if (warm > 0.03) {
            const core = 1 - Math.abs(i) / Math.max(1, t + 1) * 0.55;
            col = mix(col, j > s * 0.35 ? '#fff7c8' : '#ffcf66', clamp(warm * core * 0.92));
          }
          b.dot(x + i, z + j, col);
        }
      }
      b.box(x - 1, z + s + 3, 1, 2, dark); b.box(x + 1, z + s + 3, 1, 2, dark); b.box(x - 1, z + s + 5, 3, 2, T('#8a5a3a'));
      if (bl.burn > 0) {
        const fl = 1 + (Math.floor(beat * 18 + bi) % 2);
        b.box(x, z + s + 3 - (fl - 1), 1, fl + 1, '#fff8d0');
        b.dot(x, z + s + 4, '#ff9830');
        b.glow(x, z + s + 3, 5, '#ffbe55', 0.7 * bl.heat);
      }
    });
    birds('f0', sx(13) - 60 + Math.round(since(13) * 6), 40, 5, 1); birds('f1', sx(67) - 20 + Math.round(since(67) * 8), 42, 5, 2);
    for (const [q, y, t] of [[84.8, 93, 7], [88.4, 91, 5], [92.6, 96, 10], [96.2, 92, 6]]) sail(`s${q}`, sx(q) + Math.round(Math.sin(life / 5000 + q) * 5), y, t);
    // An orca off Chuckanut, on a third ride
    if (again % 3 === 2 && m > 86 && m < 96) { const u = (beat % 5) / 5, up = Math.sin(clamp(u / 0.6) * Math.PI) * 7, x = sx(91) + Math.round(u * 26); if (up > 0.5) { b.box(x - 5, 102 - Math.round(up * 0.45), 11, Math.round(up * 0.45), INK); b.box(x - 1, 102 - Math.round(up), 2, Math.round(up), INK); b.box(x + 3, 101 - Math.round(up * 0.3), 2, 1, PEARL); b.box(x - 8, 102, 17, 1, mix(P.water[0], '#ffffff', 0.4)); } }
    // The train runs along the water below Chuckanut Drive
    if (m > 84 && m < 101) {
      const tr = living.train();
      const x = Math.round(W + 40 - (now.x - pos(86)) * (W + 260) / 300), l = Math.max(0, sx(83.4)), r = Math.min(W, sx(98));
      if (r > l) b.box(l, 106, r - l, 1, T('#5a4b4a'));
      let minX = r, maxX = l, headX = null;
      for (let k = 0; k < 6; k++) {
        const a = x + k * 25; if (a + 24 > r || a < l) continue;
        minX = Math.min(minX, a); maxX = Math.max(maxX, a + 24);
        b.box(a, 99, 24, 6, T(k ? '#eee9dc' : '#2f6b52')); b.box(a, 103, 24, 2, T(k ? '#2f6b52' : '#8a5a3a'));
        if (!k) {
          headX = a;
          b.box(a - 2, 101, 2, 4, T('#2f6b52')); b.dot(a - 2, 103, PEARL);
          if (tr.lamp > 0.05) {
            b.glow(a - 3, 103, 9, PEARL, 0.75 * tr.lamp);
            for (let row = 0; row < 4; row++) {
              const len = Math.min(a - l, 12 + row * 5);
              if (len > 0) { g.globalAlpha = (0.34 - row * 0.05) * tr.lamp; b.box(a - 2 - len, 101 + row, len, 1, PEARL); }
            }
            g.globalAlpha = 1;
          }
        }
        const winCol = mix(mix(T('#39495a'), LAMP, clamp(now.p - 1.4)), PEARL, 0.75 * tr.lamp);
        for (let i = 2; i < 22; i += 4) b.box(a + i, 100, 3, 2, winCol);
        if (tr.lamp > 0.1) b.glow(a + 12, 101, 10, LAMP, 0.22 * tr.lamp);
      }
      if (maxX > minX) spots.train = { l: minX, r: maxX, head: headX ?? minX };
    }
    // A boat at anchor in Bellingham, its mast light on
    const an = living.anchor(), a = sx(105) + 14;
    const y = 103 + Math.round(0.6 * Math.sin(beat * 1.5) + an.glow * Math.sin(an.rock * 8) * 1.1);
    if (near(a, 30)) {
      spots.anchor = { x: a, y };
      const lit = Math.max(P.lamps, an.glow);
      b.box(a - 11, y, 22, 2, T('#e8eceb')); b.box(a - 9, y + 2, 17, 1, dark); b.box(a - 4, y - 3, 9, 3, T('#c9d2d6'));
      for (const o of [-3, 0, 3]) b.box(a + o, y - 2, 2, 1, lit > 0.25 ? mix(LAMP, PEARL, an.glow * 0.6) : dark);
      if (an.glow > 0.1) b.glow(a, y - 2, 8, LAMP, 0.55 * an.glow);
      b.box(a, y - 22, 1, 19, T('#dfe5e6')); b.line(a, y - 20, a + 10, y - 1, T('#8697a3', 0.3)); b.line(a, y - 20, a - 9, y - 1, T('#8697a3', 0.3)); b.box(a - 8, y - 6, 8, 1, T('#5b7fa8')); b.dot(a, y - 23, PEARL);
      if (lit > 0.2) b.glow(a, y - 23, 6 + Math.round(an.glow * 4), PEARL, 0.65 * lit);
    }
  } else {
    if (!now.night) { birds('f2', sx(122) - 40 - Math.round(since(122) * 6), 34, 3, 5); birds('f3', sx(158) + Math.round(since(158) * 7), 46, 5, 3); }
    // A heron fishing the edge of Drayton Harbor
    const q = sx(142), y = 106, hr = living.heron();
    if (near(q, 40)) {
      spots.heron = { x: q, y };
      const c = T('#7f95a8'), wing = T('#5b7186');
      if (hr.mode === 'fly') {
        const u = smooth(hr.t / hr.dur), ang = u * Math.PI * 2;
        const hx = Math.round(q + Math.sin(ang) * 28), hy = Math.round(y - 8 - (1 - Math.cos(ang)) * 11);
        const dir = Math.cos(ang) >= 0 ? 1 : -1;
        const flap = Math.sin(hr.t * 9) > 0 ? -1 : 1;
        b.box(hx - 4, hy, 8, 2, c);
        b.line(hx - dir * 4, hy + 1, hx - dir * 8, hy + 2, dark); // trailing legs
        b.box(hx + dir * 3, hy - 1, 3, 1, w); b.box(hx + dir * 5, hy - 1, 3, 1, T('#e0a33c')); // neck & bill
        b.box(hx - 2, hy + flap * 2, 5, 2, wing); b.box(hx - 1, hy + flap * 4, 3, 1, wing);
      } else {
        let dip = Math.sin(beat * 0.7) > 0.75 ? 3 : 0, fish = false;
        if (hr.mode === 'strike') {
          const a = hr.t;
          if (a < 0.16) dip = -1;
          else if (a < 0.34) dip = 4.5 * smooth((a - 0.16) / 0.12);
          else if (a < 1.1) { dip = -1 * smooth((a - 0.34) / 0.18); fish = true; }
          else dip = 0;
        }
        const dx = Math.round(dip);
        b.box(q - 1, y - 5, 1, 6, dark); b.box(q + 1, y - 5, 1, 6, dark);
        b.box(q - 4, y - 9, 7, 3, c); b.box(q - 6, y - 8, 3, 2, wing);
        b.line(q + 2, y - 9, q + 4 + dx, y - 14 + dx * 2, c);
        b.box(q + 3 + dx, y - 15 + dx * 2, 2, 1, w);
        b.box(q + 5 + dx, y - 15 + dx * 2, 3, 1, T('#e0a33c'));
        if (fish) { b.box(q + 7 + dx, y - 14 + dx * 2, 3, 1, '#eef8ff'); b.dot(q + 8 + dx, y - 15 + dx * 2, '#9ec4d8'); }
      }
    }
    sail('s144', sx(144.2) + Math.round(Math.sin(beat / 5) * 4), 92, 6);
    const a = sx(BORDER), fl = living.flags(), amp = 1 + fl.gust * 0.9, stretch = Math.round(fl.gust * 2);
    const wv = (i) => Math.round(Math.sin((fl.phase || beat * 3) + i * 0.85) * amp);
    if (near(a, 46)) {
      spots.flags = { x: a };
      for (let i = 0; i < 12 + stretch; i++) for (let j = 0; j < 7; j++) {
        const u = Math.floor(i * 12 / (12 + stretch));
        const us = u < 5 && j < 4 ? (u + j) % 2 ? '#34508c' : '#4a68a8' : j % 2 ? '#f6f3ec' : '#cf3440';
        const ca = u < 3 || u > 8 ? '#d8343c' : (u === 5 || u === 6) && j > 0 && j < 6 || (u === 4 || u === 7) && (j === 2 || j === 3) ? '#d8343c' : '#fbf8f2';
        b.dot(a - 8 + i, 42 + j + wv(i), T(us));
        b.dot(a + 10 + i, 42 + j + wv(i + 3), T(ca));
      }
    }
    // SkyTrain over the river, and a tug with its raft of logs below
    const s = sx(170.8);
    if (near(s, 130)) {
      const sk = living.skytrain();
      const L = sx(165.8), R = sx(176.3), x = Math.round(L - 60 + ((now.x - pos(164)) * (R - L + 120)) / 240 + sk.extra);
      let vis = false;
      for (let k = 0; k < 4; k++) {
        const v = x + k * 13;
        if (v > L && v + 12 < R) {
          vis = true;
          b.box(v, 73, 12, 5, T('#f3f5f4'));
          b.box(v, 76, 12, 1, T('#2f6bb0'));
          b.box(v + 1, 74, 10, 1, mix(T('#33475a'), PEARL, 0.7 * sk.boost));
          if (k === 3 && sk.boost > 0.08) { b.dot(v + 12, 75, PEARL); b.glow(v + 13, 75, 7, PEARL, 0.65 * sk.boost); }
        }
      }
      if (sk.returnTrain) {
        const u = sk.returnTrain.t / sk.returnTrain.dur, rx = Math.round(R - u * (R - L + 52));
        for (let k = 0; k < 4; k++) {
          const v = rx + k * 13;
          if (v > L && v + 12 < R) {
            b.box(v, 73, 12, 5, T('#f3f5f4')); b.box(v, 76, 12, 1, T('#2f6bb0')); b.box(v + 1, 74, 10, 1, PEARL);
            if (k === 0) { b.dot(v - 1, 75, PEARL); b.glow(v - 2, 75, 6, PEARL, 0.55); }
          }
        }
      }
      spots.skytrain = { L, R, visible: vis };
      const tg = living.tug(), tk = tg.active ? Math.sin(clamp(tg.t / 2.1) * Math.PI) : 0;
      const t = sx(171.6) + Math.round(since(171) * 2 + tk * 3);
      spots.tug = { x: t, y: 100 };
      b.box(t, 100, 13, 3, T('#a8372e')); b.box(t + 1, 103, 11, 1, dark); b.box(t + 5, 96, 6, 4, w); b.box(t + 6, 97, 4, 1, tk > 0.2 ? mix(dark, LAMP, tk) : dark); b.box(t + 3, 94, 2, 6, T('#e0a33c')); b.line(t, 101, t - 10, 103, dark);
      if (tk > 0.15) {
        b.box(t + 13, 102, 4, 1, mix(P.water[0], '#ffffff', 0.75 * tk));
        b.dot(t + 14, 101, '#ffffff');
        b.glow(t + 8, 97, 5, LAMP, 0.45 * tk);
      }
      for (let i = 0; i < 9; i++) { b.box(t - 38 + i * 3, 102 + (i % 2), 9, 1, T('#7a5a42')); b.dot(t - 38 + i * 3, 102 + (i % 2), T('#b98d63')); }
    }
    // Vancouver's little rainbow ferries, and a floatplane going over
    const cols = ['#e84b3c', '#ff9038', '#ffcf47', '#45bc65', '#3996e6', '#8759bd'];
    [[62, 98, 1.6], [150, 95, -1.2]].forEach(([q, y, v], fi) => {
      const fe = living.ferry(fi), fk = fe.active ? Math.sin(clamp(fe.t / 2.2) * Math.PI) : 0;
      const x = sx(184) + q + Math.round((since(184) + 1) * v);
      const z = y + Math.round(0.6 * Math.sin(beat * 2 + q) + fk * Math.sin(fe.t * 11) * 1.1);
      if (!near(x, 26)) return;
      spots.ferries.push({ i: fi, x, y: z });
      b.box(x - 13, z, 26, 2, T('#1c2a3c')); b.box(x - 10, z - 7, 20, 7, w); b.box(x - 11, z - 8, 22, 1, T('#1c2a3c')); b.box(x - 4, z - 10, 6, 2, T('#d53834')); for (let i = -9; i < 10; i += 4) b.box(x + i, z - 6, 3, 3, fk > 0.2 ? mix(dark, LAMP, 0.55 * fk) : dark);
      for (let i = 0; i < 6; i++) b.box(x - 12 + i * 4, z - 2, 4, 2, T(cols[i]));
      const wake = 8 + Math.round(fk * 7);
      b.box(v > 0 ? x - 13 - wake : x + 13, z + 1, wake, 1, mix(P.water[0], '#ffffff', 0.45 + 0.35 * fk));
      if (fk > 0.08) {
        // Rainbow shimmer on the False Creek water under the ferry
        for (let i = 0; i < 6; i++) {
          g.globalAlpha = 0.55 * fk;
          b.box(x - 12 + i * 4 + Math.round(Math.sin(fe.t * 9 + i) * 1), z + 3 + (i % 2), 4, 1, T(cols[i]));
        }
        g.globalAlpha = 1;
      }
    });
    if (m > 177) {
      const vp = living.vplane(), rock = vp ? Math.round(Math.sin(vp * 10) * Math.sin(clamp(vp / 1.8) * Math.PI) * 2) : 0;
      const u = since(180) * 15, x = Math.round(cx + W * 0.62 - u), y = 58 - Math.round(u / 22);
      if (near(x, 20)) {
        spots.vplane = { x: x + 5, y };
        b.box(x, y, 11, 2, w); b.box(x + 9, y - 2, 2, 2, T('#d8343c')); b.box(x + 2, y - 1 + rock, 5, 1, T('#d8343c')); b.box(x + 1, y + 3 - Math.round(rock * 0.5), 8, 1, w); b.dot(x - 1, y + (Math.floor(beat * 12) % 2), dark);
        if (vp && Math.abs(rock) > 0) b.dot(x + 4, y - 1 + rock, '#ffffff');
      }
    }
  }
}
// Early light through the firs on the Centennial Trail
function front({ g, b, W, P, m, day, road, life }) {
  const k = day === 1 ? smooth((m - 34.5) / 3) * (1 - smooth((m - 46) / 3)) : 0;
  if (k <= 0) return;
  for (let j = 0; j < W / 74 + 2; j++) {
    const n = Math.floor(road * 0.34 / 74) + j, x = n * 74 - road * 0.34 + h(n * 7) * 30;
    for (let i = 0; i < 4; i++) { const w = 3 + h(n * 5 + i) * 7, o = x + i * 9; g.globalAlpha = k * (0.09 + 0.05 * Math.sin(life / 1700 + n + i)); g.fillStyle = '#ffeaa0'; g.beginPath(); g.moveTo(o, 0); g.lineTo(o + w, 0); g.lineTo(o + w + 56, 112); g.lineTo(o + 50, 112); g.fill(); }
  }
  g.globalAlpha = 1;
  b.glow(W * 0.55, 34, 80, '#ffe99c', 0.2 * k);
}

export function mountRide(host) {
  const living = createRideLife();
  const uid = `ride-${Math.random().toString(36).slice(2, 8)}`, land = world(palettes, KEYS);
  let still, btn, canvas, g, el, W = 0, phone = false, ms = 0, life = 4000, again = 0, playing = false, started = false, near = false, visible = false, ample = false, frame = 0, last = 0, readied = 0;

  // Whole screen pixels only, so every square is the same size. Phones get slightly smaller ones
  function layout() {
    const dpr = globalThis.devicePixelRatio || 1, px = Math.round(host.getBoundingClientRect().width * dpr), scale = textScale();
    if (!px) return;
    phone = px / dpr / scale < 600;
    const unit = Math.max(1, Math.min(Math.floor(px / 150) || 1, Math.round(dpr * scale * (phone ? 2 : 2.5)))), w = Math.max(150, Math.ceil(px / unit)), size = Math.min(unit, px / 150) / dpr;
    canvas.style.width = `${w * size}px`; canvas.style.height = `${H * size}px`;
    if (w !== W || !g) { W = canvas.width = w; canvas.height = H; g = canvas.getContext('2d', { alpha: false }); }
    draw();
  }
  const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function draw() {
    if (!g) return;
    const now = near ? paint(g, W, land, ms, life, phone, again, living) : at(ms);
    put(el.day, `Day ${ms < T1 + TN * 0.6 ? 1 : 2}`); put(el.place, PLACES.findLast(([m]) => now.m + 0.01 >= m)[1]); put(el.miles, `${Math.floor(now.m + 0.01)} mi`);
    el.line.style.setProperty('--at', (now.m / TOTAL).toFixed(4));
  }
  // One coming tile at a time, so nothing stutters. True when there are none left to paint
  function ahead(times = [900, 2200, 3600]) {
    for (const t of times) {
      const now = at(Math.min(T_END, ms + t)), [key] = keyAt(now.p);
      for (const s of strips(W, phone, now, life + t).list) for (const k of [key, key + 1]) if (!land.ready(W, s.name, s.day, k, s.x)) return false;
    }
    return true;
  }
  // The first picture takes a dozen of them, so they're painted on the way here. Arriving early draws what's left
  async function prepare() {
    while (!near && !ahead([0])) await breath();
    if (!near) { near = true; draw(); }
  }
  const label = () => { if (!still) btn.setAttribute('aria-label', playing && ms < T_END ? 'Pause the ride' : ms >= T_END ? 'Ride again' : 'Play the ride'); };
  function tick(t) {
    frame = 0;
    if (!(playing || living.busy()) || !visible || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(100, t - last) : 16, done = ms >= T_END;
    last = t; life += dt;
    if (playing) ms = Math.min(T_END + LINGER, ms + dt);
    if (living.scene) living.step(dt / 1000, living.scene);
    draw();
    if (!done && ms >= T_END) label();
    if (ms >= T_END + LINGER) playing = false;
    if (!playing && !living.busy()) { last = 0; return; }
    if (playing && t - readied > 60) { readied = t; ahead(); }
    frame = requestAnimationFrame(tick);
  }
  const go = () => { last = 0; if ((playing || living.busy()) && visible && !document.hidden && !frame) frame = requestAnimationFrame(tick); };
  function press() {
    if (ms >= T_END) { ms = 0; again += 1; playing = true; living.reset(); } else playing = !playing;
    started = true; label(); draw(); go();
  }
  // Something in the picture answers a tap, or else it plays and pauses. A tap on a rider never pauses,
  // and sets them off if they were standing. The keyboard always plays and pauses.
  function tapped(e) {
    const spot = aim(e, canvas, W, H), hit = spot && living.scene ? living.tap(spot[0], TOP + spot[1], living.scene) : null;
    if (!hit || (hit === 'go' && !playing)) press(); else go();
  }
  function mount() {
    still = reduced.matches; playing = started = false; g = null; W = 0;
    ms = still ? T_END : 0;
    const open = still ? `div role="img" aria-label="${ABOUT}"` : `button type="button" aria-describedby="${uid}"`;
    host.classList.add('ride-host');
    host.innerHTML = `<${open} class="ride-btn">
      <span class="ride-frame"><canvas class="ride-canvas" aria-hidden="true"></canvas></span>
      <span class="ride-axis" aria-hidden="true"><span class="ride-day"></span><span class="ride-place"></span><span class="ride-line"><i style="left:${(BELL / TOTAL) * 100}%"></i><i style="left:${(BORDER / TOTAL) * 100}%"></i></span><span class="r-miles"></span></span>
    </${still ? 'div' : 'button'}>${still ? '' : `<p class="ride-about" id="${uid}">${ABOUT}</p>`}`;
    const $ = (q) => host.querySelector(q);
    btn = $('.ride-btn'); canvas = $('canvas'); el = { day: $('.ride-day'), place: $('.ride-place'), miles: $('.r-miles'), line: $('.ride-line') };
    if (!still) btn.addEventListener('click', tapped);
    label(); layout();
    if (ample && !still && 'IntersectionObserver' in window) { started = playing = true; label(); go(); }
  }
  mount();
  reduced.addEventListener('change', mount);
  document.addEventListener('visibilitychange', go);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); prepare(); } }, { rootMargin: '800px 0px' }).observe(host);
    // It starts by itself with a third of it showing. After that it runs while any of it shows
    new IntersectionObserver((entries) => {
      const e = entries.at(-1);
      visible = e.isIntersecting;
      if (visible && !near) { near = true; draw(); }
      ample = e.intersectionRatio >= 0.35;
      if (ample && !started && !still) { started = playing = true; label(); }
      go();
    }, { threshold: [0, 0.35] }).observe(host);
  } else {
    near = visible = true;
    draw();
  }
  new ResizeObserver(layout).observe(host);
  return {
    END: T_END, passes: (mile) => PASS[mile],
    seek(at) { const to = clamp(at, 0, T_END + LINGER); if (Math.abs(to - ms) > 3000) living.reset(); playing = false; started = true; ms = to; label(); near = true; draw(); go(); },
    run(secs, moving = true) { for (let i = 0; i < secs * 30; i++) { life += 1000 / 30; if (moving) ms = Math.min(T_END + LINGER, ms + 1000 / 30); living.step(1 / 30, living.scene); draw(); } },
    tap(x, y) { const hit = living.tap(x, y, living.scene); draw(); return hit; },
    again(n) { again = n; draw(); },
    get scene() { return living.scene; }, get ms() { return ms; },
  };
}
