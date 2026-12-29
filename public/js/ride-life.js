// ─── What answers a tap on the ride to Vancouver ───
//
// ride.js draws the road and calls these. Every one gets the scene S that ride.js paints with: { b, g, W,
// phone, P, T, now, life (ms, which keep going while the ride is paused), road, m (mile), day, cx, ax (my
// column, the friends ride either side), again, sx(mile), since(mile), spots, riders, asleep, atEnd }.
// y is the drawing's own, 8 to 126. All reaction timers step from dt (real time) so everything works while
// paused, and reactions on the land or water sit in world coordinates so they scroll cleanly with the road.
import { clamp, h, INK, LAMP, ME, mix, PEARL, pens, seeded, smooth } from './pixels.js';
import { MID, mileAt, pos, wetAt } from './ride-land.js';

const UP = 0.13, AIR = 0.44, DOWN = 0.17; // bunny hop: gather, air, land (secs)

// Exact near-layer tree positions from ride-land.js so taps match the drawn trunks and crowns
const NEAR_TREES = (() => {
  const out = [], x0 = (m) => Math.round(pos(m));
  const stand = (day, a, c, gap, lo, hi, seed) => {
    const q = seeded(seed);
    for (let x = x0(a); x < x0(c); x += gap + Math.floor(q() * gap)) {
      const t = q(), n = q();
      if (n < 0.78) out.push({ day, rx: x, tall: Math.floor(lo + t * (hi - lo)), kind: 'fir' });
      else out.push({ day, rx: x, tall: (9 + Math.floor(t * 6)) * 2 + 4, kind: 'leafy' });
    }
  };
  stand(1, -86, -11, 22, 28, 66, 5); stand(1, 4.6, 8.4, 12, 46, 82, 3); stand(1, 17.6, 24, 11, 40, 84, 9);
  stand(1, 37, 46.5, 34, 74, 104, 17); stand(1, 50.8, 54.6, 14, 34, 74, 23); stand(1, 79.8, 83.4, 12, 44, 86, 41);
  for (const m of [17, 26, 34.2]) out.push({ day: 1, rx: x0(m), tall: 18, kind: 'leafy' });
  out.push({ day: 1, rx: x0(85.3), tall: 38, kind: 'madrona', way: 1 });
  out.push({ day: 1, rx: x0(97.9), tall: 38, kind: 'madrona', way: -1 });
  stand(2, 111, 112.2, 14, 40, 70, 3); stand(2, 136.5, 139.6, 14, 36, 76, 13); stand(2, 145.4, 147, 15, 34, 66, 29);
  stand(2, 161, 166, 13, 38, 78, 37); stand(2, 176.8, 178.6, 15, 36, 64, 43);
  for (const m of [113.4, 154.6]) out.push({ day: 2, rx: x0(m), tall: 18, kind: 'leafy' });
  return out;
})();

const NEAR_LAMPS = {
  1: [-19, -11, -3.4, 99.6, 102.3, 108.2, 113, 121],
  2: [80, 88, 97, 102.3, 108.2, 179.6, 182.3, 186.6, 191, 196],
};

// Barns along the road (same geometry as barn() in ride-land.js)
const BARNS = [
  { id: 'b0', day: 1, mile: 49.9, dx: 6, base: 98, big: 1.25 },
  { id: 'b1', day: 1, mile: 67.5, dx: 0, base: 95, big: 1.35 },
  { id: 'b2', day: 1, mile: 75.5, dx: 0, base: 93, big: 0.9 },
  { id: 'b3', day: 2, mile: 117, dx: 0, base: 95, big: 1.15 },
  { id: 'b4', day: 2, mile: 132, dx: 0, base: 94, big: 1 },
];

// Pasture herds: dairy cows in Skagit & Whatcom, horses in Whatcom pasture
const HERDS = [
  { id: 'h0', day: 1, kind: 'cow', animals: [{ mile: 62.9, y: 95, dir: 1, coat: 0 }, { mile: 65.0, y: 96, dir: -1, coat: 1 }, { mile: 65.8, y: 95, dir: 1, coat: 0 }] },
  { id: 'h1', day: 1, kind: 'cow', animals: [{ mile: 76.9, y: 95, dir: -1, coat: 1 }, { mile: 77.6, y: 96, dir: 1, coat: 0 }] },
  { id: 'h2', day: 2, kind: 'horse', animals: [{ mile: 123.2, y: 95, dir: 1, coat: 0 }, { mile: 124.4, y: 96, dir: -1, coat: 1 }] },
  { id: 'h3', day: 2, kind: 'cow', animals: [{ mile: 128.4, y: 95, dir: 1, coat: 0 }, { mile: 129.4, y: 96, dir: -1, coat: 1 }] },
];

// White Rock pier & boulder gulls (Day 2, mid-layer scale)
const PIER_GULLS = [
  { id: 0, mile: 156.2, dx: 0, y: 92, dir: 1 },
  { id: 1, mile: 158.1, dx: 0, y: 92, dir: -1 },
  { id: 2, mile: 160, dx: 14, y: 97, dir: -1 },
];

// Vancouver glass towers (same offsets as ride-land.js)
const VAN_TOWERS = [
  [-68, 17, 6], [-60, 24, 7], [-51, 20, 6], [-43, 29, 7], [-34, 25, 6], [-26, 34, 7], [-17, 30, 6],
  [-9, 43, 8], [1, 35, 7], [10, 31, 6], [18, 38, 7], [27, 26, 6], [35, 20, 6], [101, 20, 7], [110, 28, 6], [118, 22, 7],
];

// Seal and mid-layer gull sprites
// deno-fmt-ignore
const SEAL_ART = {
  seal: ['.....HHHH...', '....HSSSSS..', '....SSSESSS.', '....SDSSMMME', '....SSDSMMM.', 'HHH.SSSSSS..'],
  nose: ['........ME..', '.....HHSMMM.', '....HSSESMM.', '....SSSSSS..', '....SDSSSS..', 'HHH.SSSSS...'],
};
// deno-fmt-ignore
const GULL_ART = {
  stand: ['..WWY', 'GGWW.', 'DWW..', '..P..'],
  up: ['.D...', '..WW.', 'WWWWY', '.WW..'],
  mid: ['DG...', '.GGG.', 'WWWWY'],
  down: ['WWWWY', '.GG..', '..D..'],
};

function drawSprite(b, rows, cx, by, pal, right = true, maxRows = rows.length) {
  const w = rows[0].length, x0 = Math.round(cx - w / 2), y0 = Math.round(by - maxRows + 1);
  for (let j = 0; j < maxRows; j++) {
    const row = rows[j];
    for (let i = 0; i < w; i++) {
      const ch = row[i];
      if (ch === '.') continue;
      b.dot(right ? x0 + i : x0 + w - 1 - i, y0 + j, pal[ch]);
    }
  }
}

export function createRideLife() {
  // Offscreen buffer for pixel-exact bunny hop column rotation (same approach as life.js)
  const buf = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: 60, height: 70 }) : null;
  const bg = buf?.getContext('2d');

  // ── Riders state ──
  let hop = null, streak = 0, sinceHop = 99, dust = [];
  const friendAct = new Map(); // id -> { mode, t, dur, again }
  let turns = [0, 0, 1]; // each friend waves, then rings, then waves. They start on different ones
  let cheer = null; // { t, dur } finish celebration
  let bikeGlow = null; // { t, dur, origin } Bellingham overnight bike lights

  // ── World & guest reactions ──
  const balloons = [0, 1].map(() => ({ burn: 0, heat: 0, lift: 0, vy: 0 }));
  const sails = new Map(); // key -> { heel, hold }
  const flocks = new Map(); // id -> { t, dur, amp }
  let crew = { power: 0, hold: 0, phase: 0, surge: 0 };
  let seaplane = { t: 0, active: false };
  let train = { lamp: 0, hold: 0 };
  let anchor = { glow: 0, hold: 0, rock: 0 };
  let heron = { mode: null, t: 0, dur: 0, count: 0 };
  let flags = { gust: 0, hold: 0, phase: 0, petals: [] };
  let sky = { boost: 0, hold: 0, extra: 0, returnTrain: null };
  let tug = { t: 0, active: false, puffs: [] };
  const ferries = [0, 1].map(() => ({ t: 0, active: false }));
  let vplane = { t: 0, active: false };

  // ── Scenery & wildlife reactions ──
  const herds = new Map(); // id -> { t, dur }
  const barns = new Map(); // id -> { lit, hold, swallows: [] }
  const lamps = new Map(); // key -> { t, dur, lit }
  const windows = new Map(); // key -> { t, dur, on }
  const pierGulls = PIER_GULLS.map((g) => ({ ...g, lift: null }));
  let needle = { t: 0, active: false }; // Seattle Space Needle
  let steeple = { t: 0, active: false }; // Snohomish church steeple
  let vanTowers = { t: 0, active: false };
  let bcPlace = { t: 0, active: false };
  let sciWorld = { t: 0, active: false };
  let cityHall = { t: 0, active: false };
  let rings = []; // { day, wx, y, t, dur }
  let marine = []; // { day, kind: 'orca'|'seal'|'salmon', wx, y, t, dur, dir, shy }
  let stars = []; // { x, y, vx, vy, t, dur }
  let firBirds = []; // { day, rx, y, vx, vy, t, dur, blue }
  let needles = []; // { day, rx, y, vx, vy, c, t, dur, floor }
  let dabs = 0, lastRoad = null, lastDay = null;

  // A light that's touched again while it's on stays on for longer. Touched while it's going out, it comes back
  // on once it's out. Nothing jumps
  function light(q, dur, out) {
    if (!q.active) Object.assign(q, { t: 0, dur, active: true, again: false });
    else if (q.t < q.dur - out) q.dur = Math.max(q.dur, q.t + dur - out);
    else q.again = true;
  }
  function burn(q, dt) {
    if (!q.active) return;
    q.t += dt;
    if (q.t < q.dur) return;
    if (q.again) Object.assign(q, { t: 0, again: false, flown: 0 }); else q.active = false;
  }
  // What lifts and settles again turns back up from the height it's at
  const back = (q, dur) => { q.t = q.active ? Math.min(q.t, Math.max(0, dur - q.t)) : 0; q.active = true; };

  const down = (n) => UP + AIR + 0.08 + n * 0.14;
  function startHop() {
    streak = hop || sinceHop < 1.2 ? Math.min(2, streak + 1) : 0;
    hop = { t: 0, high: 9 + 3.5 * streak, landed: [false, false, false], again: false };
  }
  function pose(at, high) {
    if (at < 0) return { front: 0, back: 0, dip: 0 };
    if (at < UP) return { front: 0, back: 0, dip: 2 * Math.sin((at / UP) * Math.PI / 2) };
    const k = (at - UP) / AIR;
    if (k <= 1) {
      const arc = (u) => high * 4 * clamp(u) * (1 - clamp(u));
      return { front: arc(k ** 0.78), back: arc(k ** 1.12), dip: k < 0.2 ? 2 - 10 * k : 0, air: true };
    }
    const d = (at - UP - AIR) / DOWN;
    return d < 1 ? { front: 0, back: 0, dip: 2.4 * Math.sin(d * Math.PI) } : null;
  }

  function greet(id) {
    const wave = turns[id]++ % 2 === 0;
    friendAct.set(id, { mode: wave ? 'wave' : 'bell', t: 0, dur: wave ? 1.35 : 1.25, again: false });
  }

  // A window lights, or goes dark. A second touch puts it back
  function toggle(key, q) {
    const was = windows.get(key);
    if (!was) windows.set(key, { ...q, t: 0 });
    else if (was.t < was.dur - 0.4) was.dur = was.t + 0.4;
  }

  function kickDust(x, S) {
    const n = 5 + streak * 2;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      dust.push({
        rx: S.road + (x - S.ax) + side * (8 + h(i * 5 + x) * 3),
        y: 118, vx: side * (6 + h(i * 3 + x) * 14), vy: -(12 + h(i * 7 + x) * 16),
        t: 0, dur: 0.45 + h(i) * 0.2, c: S.T(i % 3 ? '#9ba3ad' : '#d8d4c4'),
      });
    }
  }

  function addRing(day, wx, y) {
    if (rings.length > 5) rings.shift();
    rings.push({ day, wx, y: clamp(Math.round(y), 90, 108), t: 0, dur: 1.75 });
  }

  function reset() {
    hop = null; streak = 0; sinceHop = 99; dust = [];
    friendAct.clear(); turns = [0, 0, 1]; cheer = null; bikeGlow = null;
    balloons.forEach((q) => { q.burn = q.heat = q.lift = q.vy = 0; });
    sails.clear(); flocks.clear();
    crew = { power: 0, hold: 0, phase: 0, surge: 0 };
    seaplane = { t: 0, active: false };
    train = { lamp: 0, hold: 0 };
    anchor = { glow: 0, hold: 0, rock: 0 };
    heron = { mode: null, t: 0, dur: 0, count: 0 };
    flags = { gust: 0, hold: 0, phase: 0, petals: [] };
    sky = { boost: 0, hold: 0, extra: 0, returnTrain: null };
    tug = { t: 0, active: false, puffs: [] };
    ferries.forEach((q) => { q.t = 0; q.active = false; });
    vplane = { t: 0, active: false };
    herds.clear(); barns.clear(); lamps.clear(); windows.clear();
    pierGulls.forEach((g) => { g.lift = null; });
    needle = { t: 0, active: false }; steeple = { t: 0, active: false }; vanTowers = { t: 0, active: false };
    bcPlace = { t: 0, active: false }; sciWorld = { t: 0, active: false }; cityHall = { t: 0, active: false };
    rings = []; marine = []; stars = []; firBirds = []; needles = [];
    lastRoad = null; lastDay = null;
  }

  // Drawn helper: raised waving arm in a rider's own skin & sleeve colours
  function drawArm(b, x, kit, lift, swayPx, P) {
    if (lift <= 0.02) return;
    const lit = 0.12 * P.day;
    const [shade, skin, warm] = kit.skin.map((c, i) => mix(c, P.sky[4], [0.03, 0.05, 0.07][i] + lit * 0.4));
    const ex = Math.round(x + 6 + lift * (1 + swayPx * 0.22));
    const ey = Math.round(99.5 - lift * 4);
    const hx = Math.round(x + 7 + lift * (3 + swayPx));
    const hy = Math.round(100 - lift * 12.5);
    b.line(x + 3, 98, ex, ey, kit.sleeve[0]);
    b.line(x + 4, 98, ex, ey + 1, kit.sleeve[1]);
    b.line(ex, ey, hx, hy, skin);
    b.line(ex + 1, ey, hx + 1, hy, warm);
    b.box(hx, hy - 1, 2, 2, warm);
    b.dot(hx, hy, shade);
  }

  // Drawn helper: glancing head + brass handlebar bell shimmer
  function drawBell(b, g, x, kit, t, dur, towardRight, P) {
    const env = smooth(t / 0.14) * smooth((dur - t) / 0.2);
    const lit = 0.12 * P.day;
    const [shade, skin, warm] = kit.skin.map((c, i) => mix(c, P.sky[4], [0.03, 0.05, 0.07][i] + lit * 0.4));
    const shell = kit.hair ? kit.top[1] : INK;
    // Glance over toward Mubbie: ahead friend turns visor & face back left; trailing friend lifts chin forward
    if (env > 0.3) {
      if (!towardRight) {
        b.box(x + 1, 92, 6, 3, shell);
        b.box(x, 94, 4, 1, shell);
        b.box(x + 2, 92, 4, 1, kit.hat);
        b.box(x + 1, 95, 4, 3, skin);
        b.dot(x + 1, 95, warm); b.dot(x + 2, 95, warm);
        b.box(x + 3, 97, 3, 1, shade);
      } else {
        b.box(x + 4, 93, 4, 4, skin);
        b.dot(x + 7, 94, warm);
      }
    }
    // Brass bell on top of handlebar + two crisp acoustic ring pulses
    const bx = x + 7, by = 101;
    b.box(bx, by - 1, 2, 1, '#f6c84c');
    for (const start of [0.08, 0.46]) {
      const a = t - start;
      if (a < 0 || a > 0.5) continue;
      const u = a / 0.5;
      if (a < 0.18) {
        b.box(bx, by - 2, 2, 2, '#fff8d0');
        b.dot(bx + 1, by - 1, '#ffcf47');
      }
      for (const r of [2.4 + u * 6.5, u * 6.5 - 0.4]) {
        if (r < 2) continue;
        const k = (1 - u) * (r > 2 + u * 6 ? 1 : 0.72);
        for (let m = -2; m <= 2; m++) {
          const ang = -0.82 + m * 0.28;
          const rx = bx + 1 + Math.round(Math.cos(ang) * r), ry = by - 2 + Math.round(Math.sin(ang) * r);
          g.globalAlpha = 0.5 * k; b.dot(rx, ry + 1, INK);
          g.globalAlpha = 0.95 * k; b.dot(rx, ry, '#ffffff');
        }
      }
      g.globalAlpha = 1;
    }
  }

  // Lamp intensity multiplier (same flicker rhythm as life.js)
  function lampLevel(key, base) {
    const q = lamps.get(key);
    if (!q) return base;
    const a = q.t;
    if (q.lit) {
      // Off, dark pause, two catches, warm recovery
      const k = a < 0.08 ? 1 - a / 0.08 : a < 0.9 ? 0 : a < 1.02 ? 0.55 : a < 1.15 ? 0.08 : 0.45 + 0.55 * smooth((a - 1.15) / 0.65);
      return base * k;
    }
    // Daytime tap: clicks on briefly, glows warm, eases back off
    const k = a < 0.1 ? 0.5 : a < 0.2 ? 0.1 : a < 0.55 ? 0.1 + 0.9 * smooth((a - 0.2) / 0.35) : a < 2.2 ? 1 : 1 - smooth((a - 2.2) / 0.8);
    return Math.max(base, 0.88 * k);
  }

  function sealPalette(P) {
    const wetSkin = mix(mix(INK, '#5d6a78', 0.62 - 0.3 * P.night), P.water[3], 0.22);
    return {
      S: wetSkin,
      H: mix(wetSkin, P.water[0], 0.32),
      E: mix(INK, '#000000', 0.3),
      M: mix(wetSkin, mix('#d9dfe4', P.water[0], 0.35), 0.72 - 0.2 * P.night),
    };
  }

  function gullPalette(T) {
    return { W: T('#f6f9fc'), G: T('#a9b6c4'), D: T('#5e6a7c'), Y: T('#f0b540'), P: T('#c98f8a') };
  }

  return {
    scene: null,
    reset,

    // ── Queries used by ride.js so guests & reflections react directly without double drawing ──
    balloon(i) { return balloons[i]; },
    sail(key) { return sails.get(key)?.heel ?? 0; },
    flock(id) { return flocks.get(id) ?? null; },
    crew() { return crew; },
    seaplane() { return seaplane.active ? seaplane.t : 0; },
    train() { return train; },
    anchor() { return anchor; },
    heron() { return heron; },
    flags() { return flags; },
    skytrain() { return sky; },
    tug() { return tug; },
    ferry(i) { return ferries[i]; },
    vplane() { return vplane.active ? vplane.t : 0; },
    pierLampDim(i, P) {
      const q = lamps.get(`p${i}`);
      if (!q) return 1;
      return P.lamps > 0.05 ? lampLevel(`p${i}`, P.lamps) / P.lamps : 1;
    },

    // ── Riders wrapper: bunny hop (with friends answering a beat later), wave, bell, finish arms ──
    rider(g, x, id, kit, paintFn, S) {
      const { b, P, atEnd } = S;
      const lag = id === 0 ? 0 : id === 1 ? 0.14 : 0.24;
      const p = hop && pose(hop.t - lag, hop.high);
      const acting = friendAct.get(id);

      // What the arms are doing, drawn with the rider so a wave carries on through a hop
      const arms = (ctx) => {
        const pen = ctx === g ? b : pens(ctx);
        if (atEnd) {
          // At the finish Mubbie's arm is up, and a tap has all three wave
          const a = cheer ? cheer.t - lag * 0.6 : 0, k = cheer ? smooth(a / 0.24) * smooth((cheer.dur - a) / 0.34) : 0;
          if (id === 0) drawArm(pen, x, kit, 1, k * Math.sin(a * 9.5) * 2.6 + (1 - k) * 0.5 * Math.sin(S.life / 320), P);
          else if (k > 0) drawArm(pen, x, kit, k, Math.sin(a * 9.5 + id * 1.4) * 2.2, P);
        } else if (id > 0 && acting) {
          if (acting.mode === 'wave') drawArm(pen, x, kit, smooth(acting.t / 0.22) * smooth((acting.dur - acting.t) / 0.28), Math.sin(acting.t * 10.5) * 2.8, P);
          else drawBell(pen, ctx, x, kit, acting.t, acting.dur, x < S.ax, P);
        }
      };

      // Paint rider either ground-flat or column-sliced for the bunny hop
      if (hop && p && (p.front || p.back || p.dip) && bg) {
        if (hop.t - lag >= UP + AIR && !hop.landed[id]) { hop.landed[id] = true; kickDust(x, S); }
        bg.setTransform(1, 0, 0, 1, 0, 0);
        bg.clearRect(0, 0, 60, 70);
        bg.setTransform(1, 0, 0, 1, 30 - x, -60);
        paintFn(bg); arms(bg);
        const up = (p.front + p.back) / 2, half = Math.round(15 - up * 0.55);
        b.box(x - half, 119, half * 2 + 2, 1, mix('#050e1b', INK, clamp(up / 16)));
        for (let q = 0; q < 60; q++) {
          const u = clamp((q - 30 + 9) / 18), lift = Math.round(p.back + (p.front - p.back) * u);
          g.drawImage(buf, q, 41, 1, 18, x - 30 + q, 101 - lift, 1, 18);
          g.drawImage(buf, q, 0, 1, 41, x - 30 + q, 60 - lift + Math.round(p.dip), 1, 41);
        }
        return;
      }
      if (hop && p === null && !hop.landed[id]) { hop.landed[id] = true; kickDust(x, S); }
      paintFn(g); arms(g);
    },

    // ── Parked bikes in Bellingham at night: gentle headlight & tail-light wake ripple ──
    bikes(S, asleep) {
      if (!bikeGlow || asleep <= 0.1) return;
      const { b, g, riders } = S;
      for (const r of riders) {
        const dist = Math.abs(r.id - bikeGlow.origin);
        const a = bikeGlow.t - dist * 0.18;
        if (a <= 0 || a >= bikeGlow.dur) continue;
        // Two calm pulses then settle back to sleep
        const p1 = smooth(a / 0.14) * smooth((1.05 - a) / 0.35);
        const p2 = a > 0.9 ? smooth((a - 0.9) / 0.14) * smooth((bikeGlow.dur - a) / 0.45) : 0;
        const k = Math.max(p1, p2 * 0.85) * asleep;
        if (k <= 0.02) continue;
        const x = r.x;
        // Headlight lamp + crisp 1:1 pixel-stepped light pool on the dark quay/road
        b.box(x + 9, 100, 2, 2, PEARL);
        b.glow(x + 11, 101, 9, PEARL, 0.55 * k);
        for (let r = 0; r < 10; r++) {
          const l = x + 11 + Math.floor(r * 0.9), w = 6 + r * 2;
          g.globalAlpha = (0.2 - r * 0.015) * k;
          b.box(l, 102 + r, w, 1, PEARL);
        }
        g.globalAlpha = 0.24 * k;
        b.box(x + 15, 114, 18, 2, PEARL);
        g.globalAlpha = 1;
        // Red tail-light & spoke glint
        b.box(x - 10, 101, 2, 1, '#ff4936');
        b.glow(x - 10, 101, 6, '#ff4936', 0.65 * k);
        if (k > 0.5) { b.dot(x - 9, 106, PEARL); b.dot(x + 9, 106, PEARL); }
      }
    },

    // ── Sky layer (called in paint() right after stars/moon) ──
    sky(S) {
      if (!stars.length) return;
      const { b, g } = S;
      for (const s of stars) {
        const u = s.t / s.dur, headX = s.x + s.vx * s.t, headY = s.y + s.vy * s.t;
        const env = Math.sin(clamp(u) * Math.PI);
        for (let j = 0; j < 18; j++) {
          const f = 1 - j / 18;
          g.globalAlpha = f * f * env;
          b.dot(headX - (s.vx / 48) * j, headY - (s.vy / 48) * j, j < 3 ? '#ffffff' : j < 9 ? PEARL : '#8ec6ff');
        }
        g.globalAlpha = env;
        b.dot(headX, headY, '#ffffff');
      }
      g.globalAlpha = 1;
    },

    // ── Mid-layer living things: cows/horses, barns, landmarks, water life, gulls, ripples, steam ──
    behind(S) {
      const { b, g, W, P, T, day, cx, road, sx, m } = S;
      const midX = (wx) => cx + Math.round(wx - road * MID);
      const near = (x, pad = 40) => x > -pad && x < W + pad;

      // 1. Seattle Space Needle light ring & beacon (Day 1)
      if (day === 1 && needle.active) {
        const n = sx(0) - 44;
        if (near(n, 30)) {
          const a = needle.t, env = smooth(a / 0.16) * smooth((needle.dur - a) / 0.4);
          g.globalAlpha = env;
          // Warm golden light sweeps across observation deck
          for (let i = -7; i <= 7; i++) {
            const wave = 0.5 + 0.5 * Math.sin(a * 9 - i * 0.45);
            b.dot(n + i, 49, mix(LAMP, PEARL, wave));
          }
          g.globalAlpha = 1;
          b.glow(n, 49, 12, LAMP, 0.42 * env);
          // Red & pearl aviation beacon pulse at spire tip
          const blink = 0.5 + 0.5 * Math.sin(a * 11);
          g.globalAlpha = env;
          b.dot(n, 32, blink > 0.5 ? '#ff5442' : PEARL);
          g.globalAlpha = 1;
          b.glow(n, 32, 6, '#ff5442', 0.6 * env * blink);
        }
      }

      // 2. Barns: glowing hayloft & open doorway + darting barn swallows
      for (const bn of BARNS) {
        if (bn.day !== day) continue;
        const st = barns.get(bn.id);
        if (!st) continue;
        const x = sx(bn.mile) + bn.dx;
        if (near(x, 60)) {
          const w = Math.round(17 * bn.big), t = Math.round(8 * bn.big), e = Math.round(w * 0.6);
          const dx = x + Math.round(e / 2) - 2, lx = x + Math.round(e / 2) - 1;
          if (st.lit > 0.02) {
            const k = st.lit;
            b.box(lx, bn.base - t - 2, 2, 2, mix('#f3ece0', PEARL, k));
            b.glow(lx + 1, bn.base - t - 1, 7, LAMP, 0.55 * k);
            b.box(dx + 1, bn.base - 4, 2, 4, mix('#8a4b2a', LAMP, k));
            b.box(dx, bn.base - 4, 4, 1, mix('#d99b44', PEARL, k * 0.8));
            b.glow(dx + 2, bn.base - 2, 9, '#ffae44', 0.42 * k);
            g.globalAlpha = 0.32 * k;
            b.box(dx - 1, bn.base, 6, 2, LAMP);
            g.globalAlpha = 1;
          }
          for (const sw of st.swallows) {
            const u = sw.t / sw.dur, ang = u * Math.PI * 2;
            const sxp = lx + Math.round(sw.dir * sw.rx * Math.sin(ang));
            const syp = bn.base - t - 2 - Math.round(sw.ry * (1 - Math.cos(ang)) * 0.5 + Math.sin(u * Math.PI) * 5);
            const fl = Math.sin(sw.t * 22 + sw.seed) > 0 ? -1 : 1;
            const c = T('#20334d');
            b.dot(sxp, syp, c); b.dot(sxp - 1, syp + fl, c); b.dot(sxp + 1, syp + fl, c);
          }
        }
      }

      // 3. Cows & horses grazing in Skagit & Whatcom pastures — lift heads when tapped
      for (const herd of HERDS) {
        if (herd.day !== day) continue;
        const st = herds.get(herd.id);
        for (let i = 0; i < herd.animals.length; i++) {
          const an = herd.animals[i], x = sx(an.mile), y = an.y;
          if (!near(x, 20)) continue;
          const a = st ? st.t - i * 0.12 : -1;
          const alert = st && a > 0 && a < st.dur ? smooth(a / 0.22) * smooth((st.dur - a) / 0.35) : 0;
          const flick = alert > 0.2 ? Math.round(Math.sin(a * 16 + i) * 0.7) : 0;
          const d = an.dir;
          if (herd.kind === 'cow') {
            const body = T(an.coat ? '#b57b4a' : '#f1ede4');
            const patch = T(an.coat ? '#f1ede4' : '#262b34');
            const leg = T(an.coat ? '#7a4d2c' : '#262b34');
            // Shadow + legs + barrel body
            b.box(x - 3, y + 1, 7, 1, T('#3d6a40'));
            b.box(x - 2, y - 1, 1, 2, leg); b.box(x + 2, y - 1, 1, 2, leg);
            b.box(x - 3, y - 4, 7, 3, body);
            b.box(x - 1, y - 4, 3, 2, patch);
            b.dot(x - d * 3, y - 3 + flick, leg); // tail flick
            // Head: grazing low (y-2) -> lifted curious (y-6)
            const hy = Math.round(y - 2 - alert * 3.5);
            const hx = x + d * (alert > 0.5 ? 4 : 5);
            if (alert <= 0.5) b.box(x + d * 4, y - 3, 1, 2, body); // neck, down to the grass
            b.box(hx - (d < 0 ? 1 : 0), hy, 2, 2, body);
            b.dot(hx + d, hy, patch);
            if (alert > 0.45) b.dot(hx, hy - 1, leg); // perked ear
          } else {
            const body = T(an.coat ? '#9c5c34' : '#733e26');
            const mane = T('#291d1a');
            const blaze = T('#e8dcc6');
            // Shadow + slender legs + horse body
            b.box(x - 4, y + 1, 9, 1, T('#3c6c42'));
            const step = alert > 0.3 && a > 0.5 && a < 1.1 ? (i === 0 ? 1 : 0) : 0;
            b.box(x - 3, y - 2, 1, 3, body); b.box(x - 1, y - 2, 1, 3, mane);
            b.box(x + 2, y - 2, 1, 3 - step, body); b.box(x + 3, y - 2, 1, 3, mane);
            b.box(x - 3, y - 5, 7, 3, body);
            b.line(x - d * 4, y - 4, x - d * 5, y - 2 + flick, mane); // tail
            // Neck & head: grazing down -> proud arched lift
            const ny = Math.round(y - 3 - alert * 4.5);
            const nx = x + d * (alert > 0.5 ? 4 : 5);
            b.line(x + d * 3, y - 4, nx, ny, body);
            b.dot(x + d * 3, y - 5, mane);
            b.box(nx - (d < 0 ? 1 : 0), ny - 1, 2, 2, body);
            b.dot(nx + d, ny, an.coat ? blaze : mane);
            if (alert > 0.4) b.dot(nx, ny - 2, mane); // alert ears
          }
        }
      }

      // 4. Bellingham Old City Hall clock chime & toggled windows + Seattle houseboats + Snohomish main street
      if (day === 1 && cityHall.active) {
        const o = sx(101.5);
        if (near(o, 30)) {
          const a = cityHall.t, env = smooth(a / 0.15) * smooth((cityHall.dur - a) / 0.45);
          const chime = 0.6 + 0.4 * Math.sin(a * 9);
          g.globalAlpha = env;
          b.box(o - 2, 66, 4, 3, PEARL); b.box(o - 1, 65, 2, 5, PEARL);
          b.box(o - 1, 66, 1, 2, '#33302f'); b.dot(o, 67, '#33302f');
          for (let i = -11; i < 13; i += 4) b.box(o + i, 83, 2, 4, mix(LAMP, PEARL, 0.4));
          for (const a2 of [-13, 8]) b.box(o + a2 + 2, 76, 2, 3, PEARL);
          g.globalAlpha = 1;
          b.glow(o, 67, 11, LAMP, 0.65 * env * chime);
        }
      }
      for (const [k, q] of windows) {
        if (q.day !== day) continue;
        const x = sx(q.mile) + q.dx;
        if (!near(x, 20)) continue;
        const env = smooth(q.t / 0.12) * smooth((q.dur - q.t) / 0.4);
        g.globalAlpha = env;
        b.box(x, q.y, q.w, q.h, q.on ? mix(LAMP, PEARL, 0.35) : T('#334458', 0.05));
        g.globalAlpha = 1;
        if (q.on) b.glow(x + q.w / 2, q.y + q.h / 2, 6, LAMP, 0.45 * env);
      }

      // 5. Bellingham pier lamp flickers (Day 1)
      if (day === 1) {
        const p = sx(105) + 42;
        for (let i = 0; i < 15; i++) {
          const q = lamps.get(`p${i}`);
          if (!q) continue;
          const x = p + 6 + i * 27;
          if (!near(x, 20)) continue;
          const k = lampLevel(`p${i}`, P.lamps);
          b.box(x - 1, 80, 3, 2, mix(T('#39485a'), PEARL, clamp(k * 1.4)));
          if (k > P.lamps + 0.05) b.glow(x, 81, 11, '#ff9d44', 0.55 * (k - P.lamps));
          else if (k < P.lamps * 0.5) {
            b.glow(x, 81, 13, P.sky[4], 0.78 * (1 - k / Math.max(0.01, P.lamps)));
            b.box(x - 1, 80, 3, 2, T('#2d3c50'));
          }
        }
      }

      // 6. Snohomish steeple doves (re-using windows/barns pattern via steeple state)
      if (day === 1 && steeple.active) {
        const s = sx(30) + 34;
        if (near(s, 50)) {
          const a = steeple.t, env = smooth(a / 0.12) * smooth((steeple.dur - a) / 0.35);
          g.globalAlpha = env;
          b.box(s, 84, 2, 3, mix(LAMP, PEARL, env));
          g.globalAlpha = 1;
          b.glow(s + 1, 85, 7, LAMP, 0.45 * env);
          for (let i = 0; i < 3; i++) {
            const u = clamp((a - (steeple.flown ?? 0) - i * 0.14) / 2.0);
            if (u <= 0 || u >= 1) continue;
            const ang = u * Math.PI * 2, rx = 18 + i * 7, ry = 10 + i * 4;
            const bx = s + Math.round(Math.sin(ang) * rx * (i % 2 ? -1 : 1));
            const by = 78 - Math.round((1 - Math.cos(ang)) * ry * 0.65);
            const fl = Math.sin(a * 19 + i * 2) > 0 ? -1 : 1;
            const c = T('#fdfaf0');
            b.dot(bx, by, c); b.dot(bx - 1, by + fl, c); b.dot(bx + 1, by + fl, c);
          }
        }
      }

      // 7. Peace Arch breeze petals (Day 2)
      if (day === 2 && flags.petals.length) {
        const a = sx(151);
        for (const pt of flags.petals) {
          const x = a + Math.round(pt.x), y = Math.round(pt.y);
          if (!near(x, 10)) continue;
          g.globalAlpha = smooth(pt.t / 0.12) * smooth((pt.dur - pt.t) / 0.35);
          b.dot(x, y, T(pt.c));
        }
        g.globalAlpha = 1;
      }

      // 8. White Rock pier & boulder gulls (Day 2)
      if (day === 2 && m > 147 && m < 168) {
        const gp = gullPalette(T);
        for (const q of pierGulls) {
          const baseX = sx(q.mile) + q.dx;
          if (!near(baseX, 50)) continue;
          if (!q.lift || q.lift.t <= 0) {
            drawSprite(b, GULL_ART.stand, baseX, q.y, gp, q.dir > 0);
          } else {
            const u = smooth(q.lift.t / q.lift.dur), ang = u * Math.PI * 2;
            const gx = baseX + q.lift.dir * 24 * Math.sin(ang);
            const gy = q.y - 16 * (1 - Math.cos(ang)) * 0.55;
            const right = q.lift.dir * Math.cos(ang) > 0;
            const glide = u > 0.36 && u < 0.62;
            const frame = glide ? 'mid' : ['up', 'mid', 'down', 'mid'][Math.floor(q.lift.t * 10 + q.id) % 4];
            drawSprite(b, GULL_ART[frame], gx, gy, gp, right);
          }
        }
      }

      // 9. Vancouver landmarks: glass towers glint, BC Place aurora crown, Science World sparkles (Day 2)
      if (day === 2 && m > 170) {
        const v = sx(184);
        if (vanTowers.active && near(v, 140)) {
          const u = vanTowers.t / 1.8, sweep = -72 + u * 210;
          const env = smooth(vanTowers.t / 0.14) * smooth((1.8 - vanTowers.t) / 0.35);
          for (const [o, t, w] of VAN_TOWERS) {
            const dist = Math.abs(o - sweep);
            if (dist > 34) continue;
            const k = (1 - dist / 34) * env;
            const tx = v + o, top = 91 - t;
            g.globalAlpha = 0.85 * k;
            // Crisp diagonal sunlit window glint across glass facade
            for (let j = top + 2; j < 90; j += 3) {
              const gx = tx + 1 + ((Math.floor((j - top) / 3) + Math.floor(vanTowers.t * 10)) % Math.max(1, w - 2));
              b.box(gx, j, 1, 2, j % 2 ? '#ffffff' : PEARL);
            }
            if (k > 0.35) b.box(tx + Math.floor(w / 2), top - 1, 1, 2, '#ffffff');
          }
          g.globalAlpha = 1;
        }
        if (bcPlace.active && near(v + 70, 50)) {
          const s = v + 70, a = bcPlace.t, env = smooth(a / 0.18) * smooth((bcPlace.dur - a) / 0.45);
          const cols = ['#7fe8ff', '#ffd98a', '#ff9fb4', '#7fe3b6'];
          for (let i = -6; i <= 6; i++) {
            const c = cols[((Math.floor(a * 5 + i + 12) % cols.length) + cols.length) % cols.length];
            const mx2 = Math.round(s + i * 4.4 + i * 0.75), top = Math.round(60 + Math.abs(i) * 0.9);
            g.globalAlpha = env;
            b.dot(mx2, top, PEARL);
            b.box(Math.round(s + i * 4) - 1, 78, 3, 1, c);
          }
          g.globalAlpha = 1;
          b.glow(s, 74, 24, cols[Math.floor(a * 2.5) % cols.length], 0.25 * env);
        }
        if (sciWorld.active && near(v + 158, 30)) {
          const d = v + 158, a = sciWorld.t, env = smooth(a / 0.14) * smooth((sciWorld.dur - a) / 0.4);
          for (let k = 0; k < 14; k++) {
            const phase = (a * 4.5 + h(k * 17) * 6) % 2.4;
            if (phase > 0.7) continue;
            const ang = h(k * 31) * Math.PI * 2, rad = 2 + h(k * 13) * 7;
            const sx2 = d + Math.round(Math.cos(ang) * rad), sy2 = 75 + Math.round(Math.sin(ang) * rad * 0.85);
            if ((sx2 - d) ** 2 + (sy2 - 76) ** 2 > 82) continue;
            g.globalAlpha = env * Math.sin((phase / 0.7) * Math.PI);
            b.dot(sx2, sy2, k % 3 ? '#ffffff' : '#9eeeff');
          }
          g.globalAlpha = 1;
          b.glow(d, 76, 12, '#a8ecff', 0.28 * env);
        }
      }

      // 10. Water ripples (tied to mid-layer wx so they scroll cleanly with the water)
      const rim = mix(P.water[0], '#ffffff', 0.72 - 0.3 * P.night), dip = mix(P.water[3], INK, 0.2);
      for (const q of rings) {
        if (q.day !== day) continue;
        const x = midX(q.wx);
        if (!near(x, 30)) continue;
        const u = q.t / q.dur, fade = (1 - u) ** 0.9;
        for (const r of [1.5 + u * 18, u * 18 - 3.5]) {
          if (r < 1) continue;
          const tall = Math.max(1, Math.round(r * 0.28));
          for (let j = -tall; j <= tall; j++) {
            const out = j ? r * Math.sqrt(1 - ((Math.abs(j) - 0.5) / tall) ** 2) : r;
            const inn = r * Math.sqrt(Math.max(0, 1 - ((Math.abs(j) + 0.5) / tall) ** 2));
            const y = q.y + j;
            if (y < 89 || y > 111) continue;
            g.globalAlpha = fade * (j < 0 ? 0.6 : 1);
            if (Math.abs(j) === tall) {
              b.box(x - out, y, 2 * out + 1, 1, rim);
              if (j > 0 && r > 3) { g.globalAlpha = fade * 0.42; b.box(x - out + 1, y - 1, 2 * out - 1, 1, dip); }
            } else {
              b.box(x - out, y, Math.max(1, out - inn), 1, rim);
              b.box(x + inn + 1, y, Math.max(1, out - inn), 1, rim);
            }
          }
        }
        if (q.t < 0.22) {
          g.globalAlpha = 1 - q.t / 0.22;
          b.box(x, q.y - 1 - Math.round(Math.sin((q.t / 0.22) * Math.PI) * 2), 1, 2, rim);
        }
      }
      g.globalAlpha = 1;

      // 11. Authentic marine life: Salish Sea orca, harbour seal, freshwater/estuary leaping salmon
      const sp = sealPalette(P);
      for (const q of marine) {
        if (q.day !== day || q.t < 0) continue;
        const x0 = midX(q.wx);
        if (!near(x0, 40)) continue;
        const u = q.t / q.dur;
        if (q.kind === 'orca') {
          const x = x0 + Math.round(q.dir * u * 30), y = q.y, d = q.dir;
          // Sleek arching roll: curved back, swept-back dorsal fin, eye & saddle patches, blow mist, notched fluke
          const arch = Math.sin(clamp(u / 0.72) * Math.PI);
          const up = arch * 8;
          if (up > 0.6) {
            const bh = Math.max(1, Math.round(up * 0.42)), fh = Math.round(up);
            // Tapered arched body
            b.box(x - 6, y - 1, 13, 1, INK);
            if (bh >= 2) b.box(x - 5, y - 2, 11, 1, INK);
            if (bh >= 3) b.box(x - 4, y - 3, 8, 1, INK);
            if (bh >= 4) b.box(x - 3, y - 4, 5, 1, INK);
            // Swept-back tall dorsal fin (wide base, tapering backward toward tip)
            if (fh >= 3) {
              for (let j = bh; j <= fh; j++) {
                const f = (j - bh) / Math.max(1, fh - bh);
                const w = f < 0.35 ? 3 : f < 0.75 ? 2 : 1;
                const shift = Math.round(f * 2.2);
                b.box(x - d * (1 + shift) - (d < 0 ? w - 1 : 0), y - j, w, 1, INK);
              }
            }
            // Crisp white eye patch near snout & pale grey saddle patch behind dorsal base
            if (bh >= 2) {
              b.box(x + d * 3, y - Math.min(2, bh - 1), 2, 1, PEARL);
              b.box(x - d * 3, y - Math.min(2, bh - 1), 2, 1, T('#9cb0bd'));
            }
            // Waterline foam
            b.box(x - 8, y, 17, 1, rim);
          }
          // Misty V-shaped blow puff as head breaks surface
          if (u > 0.14 && u < 0.42) {
            const bu = (u - 0.14) / 0.28;
            g.globalAlpha = 0.78 * Math.sin(bu * Math.PI) * (1 - 0.35 * P.night);
            const bx = x + d * 4, by = y - 3 - Math.round(bu * 6);
            b.box(bx - Math.round(bu * 2), by, 1 + Math.round(bu * 1.5), 1, mix('#ffffff', P.sky[4], 0.18));
            b.box(bx + Math.round(bu * 2), by - 1, 1 + Math.round(bu * 1.5), 1, mix('#ffffff', P.sky[4], 0.18));
            g.globalAlpha = 1;
          }
          // Notched tail fluke surfacing as it dives
          if (u > 0.72 && u < 0.96) {
            const tu = (u - 0.72) / 0.24, th = Math.round(Math.sin(tu * Math.PI) * 4);
            if (th > 0) {
              const tx = x - d * 5;
              b.box(tx - 3, y - th, 3, 1, INK); b.box(tx + 1, y - th, 3, 1, INK); // notched twin blades
              if (th > 1) b.box(tx - 1, y - th + 1, 3, th - 1, INK);
              b.box(tx - 4, y, 9, 1, rim);
            }
          }
        } else if (q.kind === 'seal') {
          const shyFade = q.shy ? smooth(1 - q.shy / 0.25) : 1;
          const k = smooth(q.t / 0.35) * smooth((q.dur - q.t) / 0.38) * shyFade;
          const rows = Math.round(k * 6);
          const turned = q.t > q.dur * 0.45 && q.t < q.dur * 0.78;
          const nose = q.t > q.dur * 0.22 && q.t < q.dur * 0.38;
          if (rows > 0) drawSprite(b, SEAL_ART[nose ? 'nose' : 'seal'], x0, q.y, sp, turned ? q.dir < 0 : q.dir > 0, rows);
          g.globalAlpha = 0.6 * Math.sin(Math.PI * clamp(k)) + 0.45 * k;
          const wide = 5 + Math.round(2 * (1 - k) + Math.sin(q.t * 4 + x0));
          b.box(x0 - wide - 2, q.y + 1, 3, 1, rim);
          b.box(x0 + wide, q.y + 1, 3, 1, rim);
          if (k < 0.95) b.box(x0 - 2, q.y + 2, 5, 1, rim);
          g.globalAlpha = 1;
        } else if (q.kind === 'salmon') {
          // Clean silver salmon leap in Lake Union / Lake Washington / Fraser
          const lx = x0 + Math.round(q.dir * (u - 0.5) * 18);
          const ly = q.y - Math.round(Math.sin(u * Math.PI) * 10);
          const tilt = u < 0.42 ? -1 : u > 0.58 ? 1 : 0;
          b.box(lx - 2, ly, 4, 1, T('#eef6fc'));
          b.box(lx - 1, ly - 1, 3, 1, T('#607f99'));
          b.dot(lx - q.dir * 3, ly + tilt, T('#8aa8be'));
          b.dot(lx + q.dir * 2, ly - tilt, T('#eef6fc'));
          if (u < 0.18 || u > 0.82) {
            g.globalAlpha = 0.8;
            b.box(lx - 2, q.y, 5, 1, rim);
            b.dot(lx, q.y - 2, rim);
            g.globalAlpha = 1;
          }
        }
      }

      // 12. Exhaust from the Fraser tugboat
      const steamCol = mix(mix('#ffffff', P.sky[4], 0.15), P.glass[2], 0.45 * P.night);
      const drawPuffs = (list, oxFn, y0) => {
        for (const pf of list) {
          const x = oxFn(pf);
          if (!near(x, 30)) continue;
          for (let i = 0; i < 10; i++) {
            const a = pf.t - i * 0.035, life = 1.05 + h(i * 7 + pf.seed) * 0.45;
            if (a < 0 || a > life) continue;
            const px = x + (h(i * 3 + pf.seed) - 0.5) * (2 + a * 6) - a * 3;
            const py = y0 - 8 * (1 - Math.exp(-a * 3.2)) - a * 2;
            g.globalAlpha = 0.72 * smooth(a / 0.08) * clamp((life - a) / 0.55) * (1 - 0.3 * P.night);
            b.box(px, py, a > 0.2 ? 2 : 1, 1, steamCol);
          }
        }
        g.globalAlpha = 1;
      };
      if (day === 2 && tug.puffs.length) drawPuffs(tug.puffs, (pf) => midX(pf.wx), 93);
    },

    // ── Near layer (over near trees, before riders): lamp flickers, flushed fir needles & birds ──
    road(S) {
      const { b, g, W, P, T, day, ax, road } = S;
      const nearX = (rx) => ax + Math.round(rx - road);
      const near = (x, pad = 30) => x > -pad && x < W + pad;

      // Near waterfront streetlamps
      for (const lm of NEAR_LAMPS[day]) {
        const key = `n${day}_${lm}`, q = lamps.get(key);
        if (!q) continue;
        const x = nearX(pos(lm));
        if (!near(x, 24)) continue;
        const k = lampLevel(key, P.lamps);
        b.box(x - 1, 73, 3, 3, mix(T('#425163'), PEARL, clamp(k * 1.4)));
        if (k > P.lamps + 0.04) {
          const extra = k - P.lamps;
          b.glow(x, 75, 20, '#ff9f38', 0.42 * extra);
          b.glow(x, 75, 8, LAMP, 0.6 * extra);
        } else if (k < P.lamps * 0.55) {
          b.glow(x, 75, 18, P.sky[3], 0.78 * (1 - k / Math.max(0.01, P.lamps)));
          b.box(x - 2, 72, 5, 1, T('#2c3646'));
          b.box(x - 1, 73, 3, 3, T('#324154'));
        }
      }

      // Flushed pine needles / madrona leaves fluttering down
      for (const nd of needles) {
        if (nd.day !== day) continue;
        const x = nearX(nd.rx) + Math.round(Math.sin(nd.t * 5.5 + nd.rx) * 2);
        if (!near(x, 10)) continue;
        g.globalAlpha = smooth(nd.t / 0.08) * smooth((nd.dur - nd.t) / 0.35);
        b.box(x, Math.round(nd.y), nd.w, 1, T(nd.c));
      }
      g.globalAlpha = 1;

      // Flushed woodland birds (Steller's jay / songbird) bursting out of the firs
      for (const fb of firBirds) {
        if (fb.day !== day) continue;
        const x = nearX(fb.rx), y = Math.round(fb.y);
        if (!near(x, 20)) continue;
        const env = smooth(fb.t / 0.08) * smooth((fb.dur - fb.t) / 0.25);
        const flap = Math.sin(fb.t * 24 + fb.seed) > 0 ? -1 : 1;
        const body = T(fb.blue ? '#3b7ed6' : '#5e4c44');
        const head = T(fb.blue ? '#182438' : '#7a5a42');
        const dir = fb.vx >= 0 ? 1 : -1;
        g.globalAlpha = env;
        b.box(x - 1, y, 3, 2, body);
        b.dot(x + dir * 2, y, head);
        if (fb.blue) { b.dot(x + dir * 2, y - 1, head); b.dot(x, y, T('#9cc8ff')); } // Steller's jay crest + wing bar
        b.box(x - 2, y + flap, 2, 1, body);
        b.box(x + 1, y + flap, 2, 1, body);
        b.dot(x - dir * 2, y + 1, head); // tail
      }
      g.globalAlpha = 1;
    },

    // ── Foreground layer (in front of riders): landing dust bits ──
    front(S) {
      if (!dust.length) return;
      const { b, g, ax, road } = S;
      for (const q of dust) {
        const x = ax + Math.round(q.rx - road);
        g.globalAlpha = clamp((q.dur - q.t) / 0.18);
        b.box(x, Math.round(q.y), 1, 1, q.c);
      }
      g.globalAlpha = 1;
    },

    step(dt, S) {
      if (!dt || !S) return;
      // Cleanly drop stale effects if user sought/replayed far away
      if (lastRoad !== null && (Math.abs(S.road - lastRoad) > 180 || (lastDay !== null && S.day !== lastDay && !S.now.night))) {
        reset();
      }
      lastRoad = S.road; lastDay = S.day;

      sinceHop += dt;
      if (hop) {
        hop.t += dt;
        const n = (S.riders?.length ?? 3) - 1;
        if (hop.again && hop.t >= down(n)) startHop();
        else if (hop.t > UP + AIR + DOWN + n * 0.24 + 0.15) { hop = null; sinceHop = 0; }
      }
      for (const q of dust) { q.t += dt; q.rx += q.vx * dt; q.y += q.vy * dt; q.vy += 65 * dt; if (q.y > 119) { q.y = 119; q.vx *= 0.6; q.vy = 0; } }
      dust = dust.filter((q) => q.t < q.dur);

      for (const [id, q] of friendAct) { q.t += dt; if (q.t >= q.dur) { friendAct.delete(id); if (q.again) greet(id); } }
      if (cheer) { cheer.t += dt; if (cheer.t >= cheer.dur) cheer = null; }
      if (bikeGlow) { bikeGlow.t += dt; if (bikeGlow.t >= bikeGlow.dur + 0.5) bikeGlow = null; }

      // Balloons: smooth burner heat & buoyant rise/settle
      for (let i = 0; i < balloons.length; i++) {
        const q = balloons[i], maxLift = i === 0 ? 10 : 7.5;
        if (q.burn > 0) {
          q.burn = Math.max(0, q.burn - dt);
          q.heat += (1 - q.heat) * Math.min(1, dt * 8);
          q.vy += (12 - q.vy) * Math.min(1, dt * 4.5);
        } else {
          q.heat *= Math.exp(-dt * 2.4);
          q.vy += (-q.lift * 1.4 - q.vy * 2.4) * dt;
        }
        q.lift = clamp(q.lift + q.vy * dt, 0, maxLift);
        if (q.burn <= 0 && q.heat < 0.01 && q.lift < 0.05 && Math.abs(q.vy) < 0.05) { q.heat = q.lift = q.vy = 0; }
      }

      for (const [k, q] of sails) {
        if (q.hold > 0) { q.hold -= dt; q.heel += (1 - q.heel) * Math.min(1, dt * 8); }
        else { q.heel *= Math.exp(-dt * 2.1); if (q.heel < 0.01) sails.delete(k); }
      }
      for (const [k, q] of flocks) { q.t += dt; if (q.t >= q.dur) flocks.delete(k); }

      // Rowing crew integrated phase (never jumps when cadence speeds up/down)
      if (crew.hold > 0) { crew.hold -= dt; crew.power += (1 - crew.power) * Math.min(1, dt * 7); }
      else { crew.power *= Math.exp(-dt * 2.2); if (crew.power < 0.008) crew.power = 0; }
      crew.phase += dt * (2.6 + 2.8 * crew.power);
      crew.surge += (crew.power * 7 - crew.surge) * Math.min(1, dt * 4);

      if (seaplane.active) { seaplane.t += dt; if (seaplane.t >= 2.2) seaplane.active = false; }

      if (train.hold > 0) { train.hold -= dt; train.lamp += (1 - train.lamp) * Math.min(1, dt * 10); }
      else { train.lamp *= Math.exp(-dt * 2.2); if (train.lamp < 0.01) train.lamp = 0; }

      if (anchor.hold > 0) { anchor.hold -= dt; anchor.glow += (1 - anchor.glow) * Math.min(1, dt * 8); anchor.rock += dt; }
      else { anchor.glow *= Math.exp(-dt * 1.8); if (anchor.glow < 0.01) anchor.glow = 0; }

      if (heron.mode) { heron.t += dt; if (heron.t >= heron.dur) heron.mode = null; }

      // Peace Arch flags integrated phase
      if (flags.hold > 0) { flags.hold -= dt; flags.gust += (1 - flags.gust) * Math.min(1, dt * 8); }
      else { flags.gust *= Math.exp(-dt * 2.0); if (flags.gust < 0.008) flags.gust = 0; }
      flags.phase += dt * (3 + 5.5 * flags.gust);
      for (const pt of flags.petals) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt + Math.sin(pt.t * 6 + pt.seed) * 4 * dt; pt.vy += 8 * dt; }
      flags.petals = flags.petals.filter((pt) => pt.t < pt.dur && pt.y < 107);

      // SkyTrain integrated speed surge + optional return train
      if (sky.hold > 0) { sky.hold -= dt; sky.boost += (1 - sky.boost) * Math.min(1, dt * 7); }
      else { sky.boost *= Math.exp(-dt * 2.4); if (sky.boost < 0.008) sky.boost = 0; }
      sky.extra += sky.boost * 34 * dt;
      if (sky.returnTrain) { sky.returnTrain.t += dt; if (sky.returnTrain.t >= sky.returnTrain.dur) sky.returnTrain = null; }

      if (tug.active) { tug.t += dt; if (tug.t >= 2.1) tug.active = false; }
      for (const pf of tug.puffs) pf.t += dt;
      tug.puffs = tug.puffs.filter((pf) => pf.t < 1.6);

      for (const q of ferries) {
        if (q.active) { q.t += dt; if (q.t >= 2.2) q.active = false; }
      }
      if (vplane.active) { vplane.t += dt; if (vplane.t >= 1.8) vplane.active = false; }

      for (const [k, q] of herds) { q.t += dt; if (q.t >= q.dur + 0.5) { if (q.again) herds.set(k, { t: 0, dur: 2.1 }); else herds.delete(k); } }
      for (const [k, q] of barns) {
        if (q.hold > 0) { q.hold -= dt; q.lit += (1 - q.lit) * Math.min(1, dt * 8); }
        else q.lit *= Math.exp(-dt * 2.0);
        for (const sw of q.swallows) sw.t += dt;
        q.swallows = q.swallows.filter((sw) => sw.t < sw.dur);
        if (q.lit < 0.01 && !q.swallows.length) barns.delete(k);
      }
      for (const [k, q] of lamps) { q.t += dt; if (q.t >= q.dur) lamps.delete(k); }
      for (const [k, q] of windows) { q.t += dt; if (q.t >= q.dur) windows.delete(k); }
      for (const q of pierGulls) if (q.lift) { q.lift.t += dt; if (q.lift.t >= q.lift.dur) q.lift = null; }

      for (const q of [needle, steeple, cityHall, vanTowers, bcPlace, sciWorld]) burn(q, dt);

      for (const q of rings) q.t += dt;
      rings = rings.filter((q) => q.t < q.dur);
      for (const q of marine) {
        q.t += dt;
        if (q.shy) q.shy += dt;
        // Entry splash rings for leaping salmon
        if (q.kind === 'salmon' && !q.splashed && q.t >= q.dur * 0.92) {
          q.splashed = true;
          addRing(q.day, q.wx + q.dir * 9, q.y);
        }
      }
      marine = marine.filter((q) => q.t < q.dur && (!q.shy || q.shy < 0.25));

      for (const s of stars) s.t += dt;
      stars = stars.filter((s) => s.t < s.dur);
      for (const fb of firBirds) { fb.t += dt; fb.rx += fb.vx * dt; fb.y += fb.vy * dt; fb.vy += 12 * dt; }
      firBirds = firBirds.filter((fb) => fb.t < fb.dur);
      for (const nd of needles) {
        nd.t += dt;
        if (nd.y < nd.floor) { nd.rx += nd.vx * dt; nd.y = Math.min(nd.floor, nd.y + nd.vy * dt); nd.vx *= 0.96; }
      }
      needles = needles.filter((nd) => nd.t < nd.dur);
    },

    // ── Hit testing: riders first ('go' while riding, true at finish/asleep), then specific objects, then water, else null ──
    tap(x, y, S) {
      if (!S) return null;
      const { W, P, phone, day, cx, ax, road, m, sx, spots = {}, riders = [], asleep = 0, atEnd = false } = S;
      const pad = (base) => (phone ? Math.max(base, 22) : base);
      dabs++;

      // 1. Riders (or parked bikes at night in Bellingham)
      let bestRider = null, bestDist = Infinity;
      const rTop = hop ? 74 : asleep > 0.5 ? 95 : 92, rRad = phone ? 20 : 14;
      for (const r of riders) {
        const d = Math.abs(x - r.x);
        if (d <= rRad && y >= rTop && y <= 124 && d < bestDist) { bestDist = d; bestRider = r; }
      }
      if (bestRider) {
        if (asleep > 0.5) {
          bikeGlow = { t: 0, dur: 2.0, origin: bestRider.id };
          return true;
        }
        if (atEnd) {
          if (cheer && cheer.t < cheer.dur - 0.35) cheer.dur = Math.max(cheer.dur, cheer.t + 1.8);
          else cheer = { t: 0, dur: 2.4 };
          return true;
        }
        if (bestRider.me) {
          const n = riders.length - 1;
          if (hop && hop.t < down(n)) hop.again = true;
          else startHop();
        } else {
          const now = friendAct.get(bestRider.id);
          if (now) now.again = true; else greet(bestRider.id);
        }
        return 'go';
      }

      // Leave the asphalt road open for play/pause once riders are checked
      if (y >= 115) return null;

      // 2. Hot air balloons over Snohomish
      for (const bl of spots.balloons ?? []) {
        if (Math.hypot(x - bl.x, y - bl.y) <= pad(bl.s + 11)) {
          const q = balloons[bl.i];
          q.burn = Math.max(q.burn, 1.15);
          return true;
        }
      }

      // 3. Flying bird flocks (scatter & return)
      for (const fl of spots.flocks ?? []) {
        if (Math.abs(x - fl.x) <= pad(20) && Math.abs(y - fl.y) <= pad(14)) {
          const prev = flocks.get(fl.id);
          flocks.set(fl.id, { t: prev ? Math.min(prev.t, prev.dur - prev.t) : 0, dur: 2.4, amp: 1 });
          return true;
        }
      }

      // 4. Peace Arch flags & monument (Day 2)
      if (spots.flags) {
        const a = spots.flags.x;
        if (Math.abs(x - (a + 6)) <= pad(22) && y >= 34 && y <= 96) {
          flags.hold = 1.3;
          const cols = ['#e14b4b', '#ffffff', '#f0a63c', '#ffd45e'];
          for (let i = 0; i < 8 && flags.petals.length < 18; i++) {
            const side = i % 2 ? 1 : -1;
            flags.petals.push({
              x: side * (17 + h(i * 7 + dabs) * 24), y: 100,
              vx: 10 + h(i * 3 + dabs) * 14, vy: -(9 + h(i * 5 + dabs) * 10),
              c: cols[i % cols.length], t: 0, dur: 1.5 + h(i) * 0.6, seed: i * 4.1,
            });
          }
          return true;
        }
      }

      // 5. Drayton Harbor Heron (Day 2)
      if (spots.heron && Math.abs(x - spots.heron.x) <= pad(14) && y >= 86 && y <= 112) {
        if (!heron.mode) {
          heron.count++;
          if (heron.count % 2 === 1) {
            heron.mode = 'strike'; heron.t = 0; heron.dur = 1.6;
            addRing(2, pos(142) * MID + 7, 105);
          } else {
            heron.mode = 'fly'; heron.t = 0; heron.dur = 2.6;
          }
        }
        return true;
      }

      // 6. White Rock pier & boulder gulls (Day 2)
      if (day === 2 && m > 148 && m < 167) {
        const hitG = pierGulls.find((q) => !q.lift && Math.abs(x - (sx(q.mile) + q.dx)) <= pad(14) && Math.abs(y - q.y) <= pad(12));
        if (hitG) {
          const hx = sx(hitG.mile) + hitG.dx;
          for (const q of pierGulls) {
            const dist = Math.abs((sx(q.mile) + q.dx) - hx);
            if (!q.lift && dist < 80) q.lift = { t: -dist / 220, dur: 2.3 + h(q.id * 9) * 0.4, dir: q.id % 2 ? -1 : 1 };
          }
          return true;
        }
      }

      // 7. Moving water/rail/air guests: ferries, tug, SkyTrain, train, rowing crew, seaplane, floatplane, sailboats, anchored boat
      for (const fe of spots.ferries ?? []) {
        if (Math.abs(x - fe.x) <= pad(18) && Math.abs(y - (fe.y - 3)) <= pad(12)) {
          const q = ferries[fe.i];
          back(q, 2.2);
          addRing(2, (fe.x - cx) + road * MID, fe.y + 4);
          return true;
        }
      }
      if (spots.tug && x >= spots.tug.x - pad(38) && x <= spots.tug.x + pad(16) && y >= 88 && y <= 110) {
        back(tug, 2.1);
        tug.puffs.push({ t: 0, wx: (spots.tug.x + 3 - cx) + road * MID, seed: dabs * 11 });
        tug.puffs.push({ t: -0.28, wx: (spots.tug.x + 3 - cx) + road * MID, seed: dabs * 13 + 3 });
        addRing(2, (spots.tug.x + 13 - cx) + road * MID, 102);
        return true;
      }
      if (spots.skytrain) {
        const st = spots.skytrain;
        if (x >= st.L - 8 && x <= st.R + 8 && y >= 64 && y <= 84) {
          if (st.visible) { sky.hold = 1.5; }
          else if (!sky.returnTrain) { sky.returnTrain = { t: 0, dur: 2.8 }; }
          return true;
        }
      }
      if (spots.train && x >= spots.train.l - 6 && x <= spots.train.r + 6 && y >= 98 && y <= 108) {
        train.hold = 1.8;
        return true;
      }
      if (spots.crew && Math.abs(x - spots.crew.x) <= pad(28) && Math.abs(y - spots.crew.y) <= pad(12)) {
        crew.hold = 1.4;
        addRing(1, (spots.crew.x - cx) + road * MID, 99);
        return true;
      }
      if (spots.seaplane && Math.abs(x - spots.seaplane.x) <= pad(18) && Math.abs(y - (spots.seaplane.y - 4)) <= pad(12)) {
        back(seaplane, 2.2);
        addRing(1, (spots.seaplane.x - cx) + road * MID, 98);
        return true;
      }
      if (spots.vplane && Math.abs(x - spots.vplane.x) <= pad(14) && Math.abs(y - spots.vplane.y) <= pad(12)) {
        back(vplane, 1.8);
        return true;
      }
      if (spots.anchor && Math.abs(x - spots.anchor.x) <= pad(16) && y >= 78 && y <= 108) {
        anchor.hold = 2.6;
        addRing(1, (spots.anchor.x - cx) + road * MID, 104);
        return true;
      }
      for (const sl of spots.sails ?? []) {
        if (Math.abs(x - sl.x) <= pad(12) && y >= sl.y - sl.t - 6 && y <= sl.y + 6) {
          const prev = sails.get(sl.key);
          sails.set(sl.key, { heel: prev ? prev.heel : 0, hold: 1.25 });
          return true;
        }
      }

      // 8. Near waterfront streetlamps & Bellingham pier lamps
      for (const lm of NEAR_LAMPS[day]) {
        const lx = ax + Math.round(pos(lm) - road);
        if (lx < -10 || lx > W + 10) continue;
        if (Math.abs(x - lx) <= (y < 92 ? pad(12) : pad(8)) && y >= 66 && y <= 112) {
          const key = `n${day}_${lm}`;
          if (!lamps.has(key)) lamps.set(key, { t: 0, dur: P.lamps > 0.35 ? 1.9 : 3.0, lit: P.lamps > 0.35 });
          return true;
        }
      }
      if (day === 1 && m > 95) {
        const p = sx(105) + 42;
        for (let i = 0; i < 15; i++) {
          const lx = p + 6 + i * 27;
          if (lx < -10 || lx > W + 10) continue;
          if (Math.abs(x - lx) <= pad(10) && y >= 74 && y <= 98) {
            const key = `p${i}`;
            if (!lamps.has(key)) lamps.set(key, { t: 0, dur: P.lamps > 0.35 ? 1.9 : 3.0, lit: P.lamps > 0.35 });
            return true;
          }
        }
      }

      // 9. Cows & horses in Skagit & Whatcom pastures
      for (const herd of HERDS) {
        if (herd.day !== day) continue;
        const hit = herd.animals.some((an) => Math.abs(x - sx(an.mile)) <= pad(12) && y >= an.y - 10 && y <= an.y + 6);
        if (hit) {
          const q = herds.get(herd.id);
          if (!q) herds.set(herd.id, { t: 0, dur: 2.1 });
          else if (q.t < q.dur - 0.35) q.dur = Math.max(q.dur, q.t + 1.75);
          else q.again = true;
          return true;
        }
      }

      // 10. Barns (lights + barn swallows)
      for (const bn of BARNS) {
        if (bn.day !== day) continue;
        const bx = sx(bn.mile) + bn.dx, w = Math.round(17 * bn.big), t = Math.round(8 * bn.big);
        if (x >= bx - pad(6) && x <= bx + w + pad(6) && y >= bn.base - t - 8 && y <= bn.base + 5) {
          const prev = barns.get(bn.id);
          const swallows = prev?.swallows ?? [];
          if (swallows.length < 2) {
            swallows.push(
              { t: 0, dur: 1.9, dir: 1, rx: 16, ry: 12, seed: dabs * 3 },
              { t: -0.18, dur: 2.0, dir: -1, rx: 14, ry: 10, seed: dabs * 5 + 2 },
            );
          }
          barns.set(bn.id, { lit: prev ? prev.lit : 0, hold: 3.8, swallows });
          return true;
        }
      }

      // 11. City & town landmarks: Space Needle, Seattle houseboats, Snohomish steeple, Bellingham Old City Hall & windows, Vancouver towers/BC Place/Science World
      if (day === 1 && m < 14) {
        const n = sx(0) - 44;
        if (Math.abs(x - n) <= pad(14) && y >= 30 && y <= 90) { light(needle, 2.4, 0.4); return true; }
        // Seattle houseboats
        const z = sx(0);
        if (x >= z - 108 && x <= z - 24 && y >= 84 && y <= 95) {
          const i = clamp(Math.round((x - (z - 104)) / 9), 0, 8);
          toggle(`hb${i}`, { day: 1, mile: 0, dx: -104 + i * 9 + 2, y: 90, w: 3, h: 1, dur: 4.5, on: true });
          return true;
        }
      }
      if (day === 1 && m > 22 && m < 39) {
        const s = sx(30);
        if (Math.abs(x - (s + 35)) <= pad(10) && y >= 68 && y <= 96) {
          // The doves finish their circle before they set off on another
          if (steeple.active && steeple.t < steeple.dur - 0.35 && steeple.t - (steeple.flown ?? 0) > 2.3) steeple.flown = steeple.t;
          else if (!steeple.active) steeple.flown = 0;
          light(steeple, 2.4, 0.35); return true;
        }
        if (x >= s - 34 && x <= s + 30 && y >= 82 && y <= 96) {
          const wx = Math.round(x - s);
          toggle(`sn${Math.floor(wx / 8)}`, { day: 1, mile: 30, dx: wx, y: 89, w: 2, h: 2, dur: 4.2, on: true });
          return true;
        }
      }
      if (day === 1 && m > 95) {
        const o = sx(101.5);
        if (Math.abs(x - o) <= pad(15) && y >= 48 && y <= 98) { light(cityHall, 2.6, 0.45); return true; }
        // Bellingham brick storefronts & hillside houses (toggle warm windows at dusk/night)
        const w0 = sx(98.4);
        if (x >= w0 + 4 && x <= sx(105) - 6 && y >= 80 && y <= 98) {
          const key = `bh${Math.round((x - w0) / 8)}_${Math.round(y / 5)}`;
          const wasOn = P.lamps > 0.35 && h(Math.round(x) * 7 + Math.round(y)) < 0.45;
          toggle(key, {
            day: 1, mile: 98.4, dx: Math.round(x - w0), y: clamp(Math.round(y), 84, 95),
            w: 2, h: 2, dur: 5.5, on: !wasOn,
          });
          return true;
        }
      }
      if (day === 2 && m > 174) {
        const v = sx(184);
        if (Math.abs(x - (v + 70)) <= pad(26) && y >= 58 && y <= 92) { light(bcPlace, 2.4, 0.45); return true; }
        if (Math.abs(x - (v + 158)) <= pad(16) && y >= 64 && y <= 92) { light(sciWorld, 2.1, 0.4); return true; }
        if (x >= v - 72 && x <= v + 42 && y >= 46 && y <= 92) { light(vanTowers, 1.8, 1.8); return true; }
        if (x >= v + 98 && x <= v + 128 && y >= 60 && y <= 92) { light(vanTowers, 1.8, 1.8); return true; }
      }

      // 12. Near firs, leafy trees & Chuckanut madronas (flush a woodland bird + fluttering needles)
      for (let i = NEAR_TREES.length - 1; i >= 0; i--) {
        const tr = NEAR_TREES[i];
        if (tr.day !== day) continue;
        const tx = ax + Math.round(tr.rx - road);
        if (tx < -20 || tx > W + 20) continue;
        const top = 112 - tr.tall;
        if (y < top - 4 || y > 112) continue;
        const frac = clamp((y - top) / Math.max(1, tr.tall));
        const halfW = tr.kind === 'fir' ? Math.max(6, tr.tall * 0.25 * frac + 3) : 14;
        if (Math.abs(x - tx) <= (phone ? Math.max(halfW, 16) : halfW)) {
          // Spawn a woodland bird (Steller's jay in firs) and drifting needles/leaves
          if (firBirds.length < 4) {
            const dir = h(dabs * 17 + tr.rx) < 0.5 ? 1 : -1;
            firBirds.push({
              day, rx: tr.rx, y: clamp(y, top + 6, 98),
              vx: dir * (28 + h(dabs * 7) * 18), vy: -(18 + h(dabs * 11) * 12),
              t: 0, dur: 1.7, blue: tr.kind === 'fir', seed: dabs * 5,
            });
          }
          const cols = tr.kind === 'madrona' ? ['#b4553a', '#6f9a4c', '#e09a6c'] : (m > 34 && m < 47 ? ['#ffeaa0', '#3a7a55', '#689e64'] : ['#2a6646', '#4c8f58', '#86b45c']);
          for (let k = 0; k < 9 && needles.length < 40; k++) {
            needles.push({
              day, rx: tr.rx + (h(k * 7 + dabs) - 0.5) * halfW * 1.4,
              y: clamp(y + (h(k * 13 + dabs) - 0.5) * 12, top + 4, 106),
              vx: (h(k * 3 + dabs) - 0.5) * 14, vy: 11 + h(k * 11 + dabs) * 12,
              c: cols[k % cols.length], w: k % 3 === 0 ? 2 : 1,
              t: 0, dur: 1.3 + h(k) * 0.6, floor: 110 + Math.floor(h(k * 5) * 4),
            });
          }
          return true;
        }
      }

      // 13. Water taps -> crisp ripples + location-authentic marine life (NO orcas/seals in freshwater lakes!)
      const midWx = Math.round(x - cx + road * MID);
      if (y >= 89 && y <= 111 && wetAt(midWx, Math.round(y), day)) {
        addRing(day, midWx, y);
        // If tapping an active seal, it ducks shyly under
        const hitSeal = marine.find((q) => q.day === day && q.kind === 'seal' && !q.shy && Math.abs(midWx - q.wx) < 16);
        if (hitSeal) { hitSeal.shy = 0.01; return true; }
        // Spawn a creature appropriate to this exact body of water if none is right here
        const nearby = marine.some((q) => q.day === day && Math.abs(midWx - q.wx) < 42);
        if (!nearby && marine.length < 3) {
          const dir = h(dabs * 19) < 0.5 ? 1 : -1;
          const wy = clamp(Math.round(y), 93, 105);
          // The water that was touched, which may be another one than where the riders are
          const there = mileAt(midWx / MID);
          if (day === 1 && there < 22) {
            // Freshwater Lake Union / Lake Washington: leaping silver salmon
            marine.push({ day, kind: 'salmon', wx: midWx, y: wy, t: 0, dur: 0.78, dir, splashed: false });
          } else if (day === 1 && there < 98.5) {
            // Chuckanut / Salish Sea: orca (or harbour seal every 3rd tap)
            const kind = dabs % 3 === 0 ? 'seal' : 'orca';
            marine.push({ day, kind, wx: midWx, y: kind === 'orca' ? clamp(wy, 95, 103) : wy, t: 0, dur: kind === 'orca' ? 2.6 : 3.2, dir });
          } else if (day === 1) {
            // Bellingham Bay harbor: harbour seal
            marine.push({ day, kind: 'seal', wx: midWx, y: wy, t: 0, dur: 3.2, dir });
          } else if (there < 148) {
            // Drayton Harbor: harbour seal
            marine.push({ day, kind: 'seal', wx: midWx, y: wy, t: 0, dur: 3.2, dir });
          } else if (there < 163) {
            // Semiahmoo Bay / White Rock: orca in outer water, seal nearer shore
            const kind = wy < 99 ? 'orca' : 'seal';
            marine.push({ day, kind, wx: midWx, y: kind === 'orca' ? clamp(wy, 95, 101) : wy, t: 0, dur: kind === 'orca' ? 2.6 : 3.2, dir });
          } else if (there < 178) {
            // Fraser River estuary: harbour seal or leaping salmon
            const kind = dabs % 2 === 0 ? 'salmon' : 'seal';
            marine.push({ day, kind, wx: midWx, y: wy, t: 0, dur: kind === 'salmon' ? 0.78 : 3.2, dir, splashed: false });
          } else {
            // Vancouver False Creek / Burrard Inlet: harbour seal (orca out near Lions Gate)
            const kind = x < sx(184) - 44 ? 'orca' : 'seal';
            marine.push({ day, kind, wx: midWx, y: kind === 'orca' ? clamp(wy, 95, 101) : wy, t: 0, dur: kind === 'orca' ? 2.6 : 3.2, dir });
          }
        }
        return true;
      }

      // 14. Night sky in Bellingham: tap the moon or a bright 4-point star for a shooting star (open sky stays null!)
      if (P.night > 0.35 && y < 74) {
        let hitStar = false;
        if (S.moon && Math.hypot(x - S.moon.x, y - S.moon.y) <= pad(16)) hitStar = true;
        if (!hitStar) {
          for (let n = 7; n < W / 2.6; n += 41) {
            const sx2 = Math.floor(h(n * 3) * W), sy2 = 10 + Math.floor(h(n * 3 + 1) * 58);
            if (Math.hypot(x - sx2, y - sy2) <= (phone ? 18 : 13)) { hitStar = true; break; }
          }
        }
        if (hitStar) {
          if (stars.length >= 3) return true;
          const dir = x > W * 0.5 ? -1 : 1;
          const sx2 = clamp(x + dir * 26, 28, W - 28);
          stars.push({ x: sx2, y: clamp(y - 10, 12, 32), vx: dir * 68, vy: 26, t: 0, dur: 0.9 });
          return true;
        }
      }

      return null;
    },

    busy() {
      return Boolean(
        hop || dust.length || friendAct.size || cheer || bikeGlow ||
        balloons.some((q) => q.burn > 0 || q.heat > 0.01 || q.lift > 0.05) ||
        sails.size || flocks.size || crew.power > 0.01 || seaplane.active ||
        // What was just tapped hasn't moved yet, and still has to start on a paused picture
        [train, sky, crew, anchor].some((q) => q.hold > 0) || train.lamp > 0.01 || anchor.glow > 0.01 ||
        heron.mode || flags.gust > 0.01 || flags.petals.length ||
        sky.boost > 0.01 || sky.returnTrain || tug.active || tug.puffs.length ||
        ferries.some((q) => q.active) || vplane.active ||
        herds.size || barns.size || lamps.size || windows.size ||
        pierGulls.some((q) => q.lift) || needle.active || steeple.active ||
        cityHall.active || vanTowers.active || bcPlace.active || sciWorld.active ||
        rings.length || marine.length || stars.length || firBirds.length || needles.length
      );
    },
  };
}
