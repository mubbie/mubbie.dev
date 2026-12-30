// ─── Butterflies ───
//
// The kinds that fly in Seattle in summer, each in its own weeks: usually one at a time, sometimes two of
// different kinds, and at night one pale moth by the tape. One comes in from outside the picture, looks
// about, lands on the print's top edge or flat on a corner of it, basks, walks a little, and goes again.
//
// Flight comes from the wingbeat. Each downstroke lifts the body and each upstroke pushes it on, so the
// path bobs by itself; what the butterfly decides is only how hard to beat and which way to turn. Large
// kinds stop beating and glide. Wind carries them, rain and cold send them under the tape with their
// wings shut.
//
// One in the air is on the wall's canvas, in the wall's places. One that has landed on the print is on the
// print's canvas, in the print's places, and swings with it. Wings and bodies are in photo-butterfly-art.js
// and photo-butterfly-form.js.

import SunCalc from './vendor/suncalc.js';
import { plates, about } from './photo-butterfly-art.js';
import { form } from './photo-butterfly-form.js';

const SEATTLE = [47.6062, -122.3321];
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

// How each kind flies and sits. beat: wingbeats a second. cruise: pixels a second on a print 272 wide.
// glide: how readily it stops beating. vee: how high it holds its wings in a glide. jink: how erratic.
// sits: flat (wings open on the print's face) or edge (upright on the top edge), and how likely flat is.
const WAYS = {
  swallowtail: { from: '05-20', to: '08-12', often: 1, beat: 7, cruise: 118, glide: 0.8, long: 1.5, vee: 20, turn: 3.2, jink: 0.22, flat: 0.75, stay: [14, 30], calls: [2, 3] },
  admiral: { from: '06-10', to: '08-25', often: 0.8, beat: 10, cruise: 150, glide: 0.7, long: 0.9, vee: 3, turn: 5, jink: 0.3, flat: 0.35, stay: [9, 18], calls: [3, 4], home: true },
  white: { from: '05-01', to: '09-30', often: 0.9, beat: 11.5, cruise: 104, glide: 0, long: 0, vee: 30, turn: 7.5, jink: 1, flat: 0.4, stay: [5, 11], calls: [2, 4], shut: true },
  lady: { from: '06-20', to: '09-30', often: 0.5, beat: 13, cruise: 168, glide: 0.25, long: 0.5, vee: 12, turn: 6, jink: 0.45, flat: 0.85, stay: [10, 22], calls: [2, 3] },
  cloak: { from: '06-12', to: '07-31', often: 0.4, beat: 8, cruise: 124, glide: 0.75, long: 1.2, vee: 10, turn: 3.6, jink: 0.25, flat: 0.85, stay: [14, 28], calls: [1, 2], headDown: true },
  skipper: { from: '07-20', to: '09-30', often: 1, beat: 21, cruise: 190, glide: 0, long: 0, vee: 40, turn: 11, jink: 0.75, flat: 0.25, stay: [6, 14], calls: [3, 5], jet: true },
  moth: { beat: 14, cruise: 76, glide: 0, long: 0, vee: 30, turn: 6, jink: 0.9, flat: 1, stay: [40, 90], calls: [9, 9] },
};

// The stroke: down for a little under half of each beat, up for the rest. These say how much of the beat's
// lift and of its push comes at each moment, and both average 1 over a whole beat
const DOWN = 0.46;
const lift = (p) => (p < DOWN ? ((1 + 0.06 * (1 - DOWN)) * 2 / DOWN) * Math.sin(Math.PI * p / DOWN) ** 2 : -0.12 * Math.sin(Math.PI * (p - DOWN) / (1 - DOWN)) ** 2);
const thrust = (p) => (p < DOWN ? (0.7 / DOWN) * Math.sin(Math.PI * p / DOWN) ** 2 : (1.3 / (1 - DOWN)) * Math.sin(Math.PI * (p - DOWN) / (1 - DOWN)) ** 2);
const ease = (x) => x * x * (3 - 2 * x);

export function photoButterflies(env) {
  const { W, H, S, P, right, small, phone, dpr, layer, ledge, tapeTop, tapeH, tapeHalf, tapeTilt, edge, rnd, between, clamp, amount, now, sky, push, still, onWall, offWall, turned, off, flat: lying } = env;
  const PX = small ? 5.8 : 9 * S; // pixels to a centimeter of butterfly
  const Z = PX / 9; // and how that compares with the print everything was first drawn on
  const G = 981 * PX * 0.5; // gravity, eased: a butterfly's body really does drop that fast between strokes

  // ── What the day is like, looked at once a second ──
  const day = { at: -9, night: false, dusk: false, wet: false, cold: false, wind: 0, blown: false, hot: false, fine: true, air: 0 };
  function sense() {
    day.at = now();
    const alt = SunCalc.getPosition(new Date(), ...SEATTLE).altitude / DEG;
    const s = sky();
    day.night = alt < -4;
    day.dusk = !day.night && alt < 3;
    day.wet = (s?.rain ?? 0) > 0.04;
    day.cold = (s?.f ?? 70) < 52;
    day.hot = (s?.f ?? 70) > 86;
    day.wind = Math.abs(push()) + (s?.gust ?? 0) * 0.5;
    day.blown = day.wind > 0.75;
    // The air's own speed across the wall, gusts included
    day.air = (push() + (s?.gust ?? 0) * (s?.dir ?? Math.sign(push()) ?? 0) * 0.5) * 150 * Z;
    day.fine = !day.night && !day.dusk && !day.wet && !day.cold;
  }
  sense();

  // ── Which kinds are about today ──
  const today = (() => { const d = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }).slice(5); return d; })();
  const cast = Object.keys(WAYS).filter((k) => WAYS[k].from && today >= WAYS[k].from && today <= WAYS[k].to)
    .map((k) => [k, rnd() ** (1 / WAYS[k].often)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map((k) => k[0]);
  if (!cast.length) cast.push('white');
  const kits = new Map();
  function kitOf(kind) {
    if (!kits.has(kind)) { const kit = plates(kind, layer, PX, dpr); kits.set(kind, { kit, shape: form(kit, layer) }); }
    return kits.get(kind);
  }

  // ── Where one can land ──
  // Places on the print count from its top left corner. edge: standing on the top edge or the tape, seen from
  // the side. flat: on the print's face, seen from above. The face in the photo and the signature stay clear
  const spots = [];
  const tapeLow = (x) => tapeTop + tapeH + (x - W / 2) * Math.tan(tapeTilt);
  for (const share of [0.1, 0.24, 0.5, 0.78, 0.92]) spots.push({ sort: 'edge', print: true, x: W * share, y: 0 });
  spots.push({ sort: 'flat', print: true, x: 27 * S, y: 31 * S }, { sort: 'flat', print: true, x: W - 27 * S, y: 34 * S }, { sort: 'flat', print: true, x: (phone ? 66 : 44) * S, y: H - 31 * S }, { sort: 'flat', print: true, x: 15 * S, y: H * 0.36 });
  if (!phone) spots.push({ sort: 'flat', x: -34 * S, y: H * 0.16 });
  if (right > 64) spots.push({ sort: 'flat', x: W + 34, y: H * 0.42 });
  // The photo behind this one (home.css): a little smaller, hung straight, in the middle of the print's place.
  // Its top edge is somewhere to land when the print has been taken down, and nothing flies in front of its picture
  const lean = env.rest?.() ?? 0;
  const straight = (x, y) => [x * Math.cos(lean) + y * Math.sin(lean) + W / 2, y * Math.cos(lean) - x * Math.sin(lean) + H / 2];
  const bare = [0.16, 0.5, 0.84].map((share) => { const p = straight((share - 0.5) * 0.89 * W, -0.574 * W); return { sort: 'edge', down: true, x: p[0], y: p[1] }; });
  const behind = { x: straight(0, -0.03 * W)[0], y: straight(0, -0.03 * W)[1], rx: 0.37 * W, ry: 0.5 * W };
  // How far a place on the wall is from the face in the photo, or from that picture when the print is down:
  // under 1 is in front of it. room: that much kept clear around it. out: the way straight away from it
  const out = [0, 0];
  function faceAt(x, y, room) {
    let fx, fy, rx, ry;
    if (off()) { rx = behind.rx + room; ry = behind.ry + room; fx = (x - behind.x) / rx; fy = (y - behind.y) / ry; } else {
      const p = offWall(x, y);
      rx = 84 * S + room; ry = 104 * S + room; fx = (p[0] - 133 * S) / rx; fy = (p[1] - 158 * S) / ry;
    }
    const n = Math.hypot(fx / rx, fy / ry) || 1;
    out[0] = fx / rx / n; out[1] = fy / ry / n;
    return Math.hypot(fx, fy);
  }
  const shelter = { sort: 'hang', print: true, x: W / 2 + tapeHalf - 14 * S, y: 0 }; // the end that's clear of the cap's badge
  // The big ones would hang down over the cap in the photo, so in the wet they just don't come
  const fits = (kind) => about(kind).length <= 3.2;
  const byTape = [{ sort: 'flat', print: true, x: W / 2 + tapeHalf + 13 * S, y: 15 * S, moth: true }, { sort: 'flat', print: true, x: W / 2 - tapeHalf - 14 * S, y: 17 * S, moth: true }];

  const flies = [];
  const taken = (spot) => flies.some((b) => b.spot === spot);
  // Is the thing a spot is on there right now: the print when it hangs, the photo behind it when it doesn't
  const real = (spot) => (spot.print ? !off() : spot.down ? off() && !rising : true);
  let rising = false; // the print is on its way back up from the floor
  let wasLying = false;
  const far2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  // A spot's place on the wall right now
  const there = [0, 0];
  function onTheWall(spot) {
    if (spot.print) { const p = onWall(spot.x, spot.y); there[0] = p[0]; there[1] = p[1]; } else { there[0] = spot.x; there[1] = spot.y; }
    return there;
  }
  function pickSpot(b, near) {
    const way = b.way;
    let list = off() ? bare : b.kind === 'moth' ? byTape : spots;
    if ((day.wet || day.cold) && b.kind !== 'moth') return off() || taken(shelter) || !fits(b.kind) ? null : shelter;
    if (way.home && b.home && !taken(b.home) && !near && (!b.home.print || !off())) return b.home;
    list = list.filter((s) => !taken(s) && s !== b.last && (!day.blown || s.y > H * 0.5 || s.sort === 'edge'));
    if (near) {
      let best = null;
      let least = 96 * Z + 40;
      for (const s of list) { const p = onTheWall(s); const d = far2(p[0], p[1], near.x, near.y); if (d < least) { least = d; best = s; } }
      return best;
    }
    const wantFlat = rnd() < way.flat;
    const some = list.filter((s) => (s.sort === 'flat') === wantFlat);
    const from = some.length ? some : list;
    return from.length ? from[Math.floor(rnd() * from.length)] : null;
  }
  // Somewhere in the air round the print, clear of the face
  function somewhere(to, from) {
    for (let i = 0; i < 12; i++) {
      const a = between(0, TAU);
      const m = between(-6, 0.62 * P);
      const x = W / 2 + Math.cos(a) * (W / 2 + m);
      const y = Math.min(off() ? H * 0.6 : 1e9, H / 2 + Math.sin(a) * (H / 2 + m) * (day.blown ? 0.4 : 1) + (day.blown ? H * 0.32 : 0));
      if (edge(x, y) > 0.7 && faceAt(x, y, 16 * Z) >= 1.15 && (!from || i > 9 || far2(x, y, from.x, from.y) > 110 * Z)) { to.x = x; to.y = y; to.z = between(26, 64) * Z; return to; }
    }
    to.x = W * 0.3; to.y = -P * 0.4; to.z = 40 * Z;
    return to;
  }
  // Out of the picture: over the top, or off to a side where there's room
  function outside(to, from) {
    const ways = [[between(-0.1, 1.1) * W, -P - 50]];
    if (!phone) ways.push([-P - 60, between(-0.2, 0.6) * H]);
    if (right > 70) ways.push([W + right + 60, between(-0.2, 0.6) * H]);
    let pick = ways[Math.floor(rnd() * ways.length)];
    if (from) for (const w of ways) if (far2(w[0], w[1], from.x, from.y) < far2(pick[0], pick[1], from.x, from.y)) pick = w;
    to.x = pick[0]; to.y = pick[1]; to.z = 60 * Z;
    return to;
  }

  // ── The way one faces ──
  // f is where its head points and u where its back does, as [right, down, out of the wall]
  function facing(yaw, pitch, roll, f, u) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    f[0] = cp * cy; f[1] = -sp; f[2] = cp * sy;
    u[0] = -sr * sy - cr * sp * cy; u[1] = -cr * cp; u[2] = sr * cy - cr * sp * sy;
  }
  function turnTo(b, f, u, k) {
    for (let i = 0; i < 3; i++) { b.f[i] += (f[i] - b.f[i]) * k; b.u[i] += (u[i] - b.u[i]) * k; }
    let n = Math.hypot(b.f[0], b.f[1], b.f[2]);
    if (n < 0.05) { b.f[0] = f[0]; b.f[1] = f[1]; b.f[2] = f[2]; n = 1; }
    for (let i = 0; i < 3; i++) b.f[i] /= n;
    const d = b.u[0] * b.f[0] + b.u[1] * b.f[1] + b.u[2] * b.f[2];
    for (let i = 0; i < 3; i++) b.u[i] -= d * b.f[i];
    n = Math.hypot(b.u[0], b.u[1], b.u[2]);
    if (n < 0.05) { b.u[0] = u[0]; b.u[1] = u[1]; b.u[2] = u[2]; n = Math.hypot(u[0], u[1], u[2]) || 1; }
    for (let i = 0; i < 3; i++) b.u[i] /= n;
  }
  const wantF = [0, 0, 0];
  const wantU = [0, 0, 0];
  // How it sits on a spot, in the spot's own directions. turn: for flat, which way its head points, from straight up
  function sitting(b, spot) {
    if (spot.sort === 'flat') { wantF[0] = Math.sin(b.turn); wantF[1] = -Math.cos(b.turn); wantF[2] = 0; wantU[0] = 0; wantU[1] = 0; wantU[2] = 1; } else facing(b.side > 0 ? b.skew : Math.PI - b.skew, spot.sort === 'hang' ? -0.12 : 0.24, spot.sort === 'hang' ? Math.PI : 0, wantF, wantU);
  }
  // A direction on the print, as one on the wall, or back
  function swing(v, by) { const c = Math.cos(by), s = Math.sin(by), x = v[0], y = v[1]; v[0] = x * c - y * s; v[1] = x * s + y * c; }
  // Where its body is when it sits on a spot: its feet are on the spot, and its body a leg's length off it
  function seat(b, spot, to) {
    const tall = (b.shape.tr + b.kit.body.wide * 0.55) * PX;
    const y0 = spot.sort === 'edge' ? (spot.print ? ledge(spot.x + b.dx) : spot.y) : spot.sort === 'hang' ? tapeLow(spot.x + b.dx) : spot.y;
    to[0] = spot.x + b.dx;
    to[1] = y0 + b.dy + (spot.sort === 'edge' ? -tall : spot.sort === 'hang' ? tall : 0);
    return to;
  }

  // ── One butterfly ──
  function make(kind) {
    const { kit, shape } = kitOf(kind);
    return {
      kind, kit, shape, way: WAYS[kind], mode: 'air', t: 0, on: null, spot: null, last: null, home: null,
      x: 0, y: 0, z: 40 * Z, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0.4, roll: 0, f: [1, 0, 0], u: [0, -1, 0],
      aloft: 9, phase: rnd(), power: 1, gliding: false, glideFor: 0, sure: 1,
      goal: { x: 0, y: 0, z: 40 * Z }, hops: 1, calls: 2, leaving: false, landing: null, fright: 0, curious: false,
      jx: 0, jy: 0, jinkIn: 0, haste: 1, around: 0,
      open: 1, openTo: 1, openIn: 2, stay: 10, settle: 9, turn: 0, turnTo: 0, side: 1, skew: 0.2, dx: 0, dy: 0, walk: 0, walkTo: 0, gait: 0, crouch: 0, startled: false,
      from: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, T: 0.6 },
      o: { x: 0, y: 0, z: 0, f: [1, 0, 0], u: [0, -1, 0], fore: 0, hind: 0, sweep: 0, sweepHind: 0, twist: 0, legs: 0, tail: 0, feel: 1, alpha: 1, stand: undefined, gait: 0, was: undefined, wasHind: 0 },
    };
  }

  // The wings for a moment of the beat
  const raised = (q, top, low) => (q < DOWN ? top + (low - top) * ease(q / DOWN) : low + (top - low) * ease((q - DOWN) / (1 - DOWN)));
  function stroke(b, p, strength) {
    const o = b.o;
    const top = (22 + 57 * strength) * DEG, low = (22 - 60 * strength) * DEG;
    const x = p < DOWN ? p / DOWN : (p - DOWN) / (1 - DOWN);
    const bell = Math.sin(Math.PI * x);
    o.fore = raised(p, top, low);
    // The hindwings follow the forewings a moment later, and not quite as far
    o.hind = 4 * DEG + 0.9 * (raised((p + 0.94) % 1, top, low) - 4 * DEG);
    // A beat too quick for the eye is half a blur: where the wings were a moment before shows as well
    if (b.way.beat > 15) { const q = (p + 0.72) % 1; o.was = raised(q, top, low); o.wasHind = 4 * DEG + 0.9 * (raised((q + 0.94) % 1, top, low) - 4 * DEG); }
    o.sweep = (p < DOWN ? 0.04 - 0.16 * bell : 0.04 + 0.13 * bell);
    o.sweepHind = 0;
    o.twist = (p < DOWN ? 0.16 : -0.22) * bell * strength;
    // The antennae give a little with each stroke
    o.feel = 1 + 0.1 * bell * (p < DOWN ? 1 : -0.6);
    // The abdomen swings the other way, as it does
    o.tail = (p < DOWN ? 0.16 : -0.12) * bell;
  }

  const aim = { x: 0, y: 0, z: 0 };
  function nextGoal(b) {
    b.landing = null;
    b.curious = false;
    if (b.leaving) { outside(b.goal, b); return; }
    if (b.hops > 0 || rising) { if (b.hops > 0) b.hops--; somewhere(b.goal, b); return; }
    const spot = pickSpot(b);
    if (!spot) { b.leaving = true; outside(b.goal, b); return; }
    land(b, spot);
  }
  function land(b, spot) {
    b.landing = spot;
    b.t = 0;
    // Under the tape its wings hang clear of the cap. In a wind it stands head to it
    b.side = spot.sort === 'hang' ? 1 : day.blown ? -Math.sign(push() || 1) : rnd() < 0.5 ? 1 : -1;
    b.skew = between(-0.34, 0.34);
    b.turn = spot.moth ? between(-0.6, 0.6) : b.way.headDown && rnd() < 0.6 ? Math.PI + between(-0.3, 0.3) : between(-0.5, 0.5);
    b.dx = spot.sort === 'edge' ? between(-7, 7) * Z : 0;
    b.dy = 0;
  }

  // In the air
  function fly(b, dt) {
    const way = b.way;
    b.t += dt;
    b.aloft += dt;
    let goal = b.goal;
    if (b.landing) {
      // The place to land may be swinging
      const p = seat(b, b.landing, there);
      const q = b.landing.print ? onWall(p[0], p[1]) : p;
      aim.x = q[0]; aim.y = q[1]; aim.z = 16 * Z;
      goal = aim;
    }
    const gx = goal.x - b.x, gy = goal.y - b.y;
    const far = Math.hypot(gx, gy) || 1;
    if (b.fright > 0) b.fright -= dt;
    // Reached: the next place, or down onto the spot
    if (b.landing) {
      // The place is gone, or it can't get to it: somewhere else
      if (b.landing.print && off() || b.t > 10) { b.t = 0; b.hops = 1; nextGoal(b); return; }
      if (far < 40 * Z && b.fright <= 0 && b.aloft > 1.2) { touchDown(b, far); return; }
    } else if (far < 30 * Z || b.t > 9) {
      if (b.leaving && edge(b.x, b.y) <= 0.02) { b.mode = 'gone'; return; }
      if (!b.leaving || b.t > 9) { b.t = 0; nextGoal(b); }
    }
    if (b.leaving && edge(b.x, b.y) <= 0 && b.t > 0.6) { b.mode = 'gone'; return; }

    // Where it would like to be going. Erratic kinds change their mind several times a second
    b.jinkIn -= dt;
    if (b.jinkIn <= 0) { b.jinkIn = between(0.16, 0.5) / (0.5 + way.jink); b.jx = between(-1, 1) * way.jink; b.jy = between(-1, 1) * way.jink * 0.8; }
    const near = b.landing ? clamp(far / (110 * Z), 0.4, 1) : 1;
    const speed = way.cruise * Z * b.haste * near * (b.fright > 0 ? 1.7 : 1);
    let wx = (gx / far + b.jx * near) * speed;
    let wy = (gy / far * 0.85 + b.jy * near) * speed;
    let wz = clamp((goal.z - b.z) * 2.2, -70, 70) * Z;
    // Round the face, not over it: near it, it slides along the edge of that part of the photo, the shorter way
    {
      const d = faceAt(b.x, b.y, b.shape.reach * 0.7);
      if (d < 1.3) {
        const nx = out[0], ny = out[1];
        const heading = Math.hypot(wx, wy) || 1;
        // (with the print down on the floor, over the top: the print would be in front of it down there)
        if (!b.around) b.around = off() ? (nx > 0 ? -1 : 1) : (-ny * wx + nx * wy) >= 0 ? 1 : -1;
        const into = (wx * nx + wy * ny) / heading;
        if (into < 0.3) {
          const k = clamp((1.3 - d) / 0.16);
          const away = clamp((1.15 - d) * 6, -0.3, 2.5);
          wx += ((-ny * b.around + nx * away) * speed - wx) * k;
          wy += ((nx * b.around + ny * away) * speed - wy) * k;
        }
      } else b.around = 0;
    }
    if (off() && b.y > H * 0.66) wy -= (b.y - H * 0.66) * 5;
    // Over the signature it makes for the nearest way off it: out past the print's right edge or its foot
    if (!off() && !b.landing) {
      const p = offWall(b.x, b.y);
      if (p[0] > W * 0.36 && p[0] < W + 10 * Z && p[1] > H * 0.72 && p[1] < H + 10 * Z) { if (W - p[0] < H - p[1]) wx += speed * 0.9; else wy += speed * 0.9; }
    }
    // It keeps to where it can be seen, unless it's on its way out
    if (!b.leaving && b.fright <= 0) {
      const seen = edge(b.x, b.y);
      if (seen < 0.9) { const cx = W / 2 - b.x, cy = H * 0.3 - b.y, n = Math.hypot(cx, cy) || 1, k = (0.9 - seen) * 2.5 * speed; wx += cx / n * k; wy += cy / n * k; }
    }
    // Strong wind keeps it low
    if (day.blown && b.y < H * 0.4) wy += 40 * Z;

    // It turns towards that, banking as it does
    const turnTowards = Math.atan2(wz, wx);
    let d = turnTowards - b.yaw;
    d -= Math.round(d / TAU) * TAU;
    const rate = clamp(d * 7, -way.turn, way.turn);
    const sub = Math.max(1, Math.min(8, Math.ceil(dt * way.beat * 9)));
    const h = dt / sub;
    const along = Math.hypot(b.vx, b.vz);
    // How hard it has to beat to go where it wants. Gliding, the wings carry it only as well as it's moving
    const up = clamp(1 - clamp((wy - b.vy) * 5, -1.4 * G, 1.1 * G) / G, 0.1, 2.3);
    b.power += (up - b.power) * Math.min(1, dt * 9);
    if (b.gliding) {
      b.glideFor -= dt;
      if (b.glideFor <= 0 || along < way.cruise * Z * 0.5 || up > 1.5 || b.landing && far < 90 * Z || b.fright > 0) { b.gliding = false; b.phase = 0.02; }
    } else if (way.glide && !b.landing && b.fright <= 0 && along > way.cruise * Z * 0.72 && up < 1.25 && b.phase < 0.08 && rnd() < way.glide * 0.24) {
      b.gliding = true;
      b.glideFor = between(0.35, 1.1) * way.long;
    }
    for (let i = 0; i < sub; i++) {
      b.yaw += rate * h;
      const hx = Math.cos(b.yaw), hz = Math.sin(b.yaw);
      const wantAlong = clamp(((wx - b.vx) * hx + (wz - b.vz) * hz) * 5, -700 * Z, 700 * Z);
      const wantAcross = clamp((-(wx - b.vx) * hz + (wz - b.vz) * hx) * 3, -400 * Z, 400 * Z);
      let ay;
      let push = wantAlong;
      if (b.gliding) {
        const carried = Math.min(1.04, (Math.hypot(b.vx, b.vz) / (way.cruise * Z * 0.8)) ** 2);
        ay = G * (1 - carried) - b.vy * 7;
        push = Math.min(0, wantAlong) * 0.3;
      } else {
        const p = b.phase;
        ay = G * (1 - b.power * lift(p));
        if (push > 0) push *= thrust(p);
        b.phase = (p + way.beat * (0.82 + 0.2 * b.power) * h) % 1;
      }
      b.vx += (push * hx - wantAcross * hz) * h;
      b.vz += (push * hz + wantAcross * hx) * h;
      b.vy += ay * h;
      // The air drags on it, and carries it when it moves
      const drag = Math.exp(-h * (b.gliding ? 0.5 : 1.3));
      b.vx = day.air + (b.vx - day.air) * drag;
      b.vz *= drag;
      b.vy *= Math.exp(-h * 1.6);
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
    }
    // It never goes into the wall
    const least = b.shape.reach * 0.5;
    if (b.z < least) { b.z = least; if (b.vz < 0) b.vz *= -0.3; }
    b.roll += (clamp(rate * 0.16, -0.7, 0.7) - b.roll) * Math.min(1, dt * 8);
    const climb = clamp(-b.vy / (way.cruise * Z * 2.2), -0.35, 0.5);
    b.pitch += ((b.gliding ? 0.1 : 0.42) + climb * 0.5 - b.pitch) * Math.min(1, dt * 6);
    if (b.gliding) {
      // Wings held in a shallow V, rocking a little
      const o = b.o;
      const k = Math.min(1, dt * 14);
      o.fore += (way.vee * DEG + Math.sin(b.t * 3.1) * 0.05 - o.fore) * k;
      o.hind += (way.vee * 0.8 * DEG - o.hind) * k;
      o.sweep += (0.1 - o.sweep) * k;
      o.twist *= 1 - k;
      o.tail *= 1 - k;
    } else stroke(b, b.phase, clamp(0.55 + 0.45 * Math.sqrt(b.power), 0.5, 1.12));
    facing(b.yaw, b.pitch + (b.gliding ? 0 : 0.1 * Math.sin(TAU * b.phase + 1.2)), b.roll, wantF, wantU);
    turnTo(b, wantF, wantU, 1 - Math.exp(-dt * 16));
    b.o.legs = Math.max(0, b.o.legs - dt * 5);
  }

  // The last stretch: it slows, flares with its wings high, reaches with its legs, and touches
  function touchDown(b, far) {
    const from = b.from;
    Object.assign(from, { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, T: clamp(far / (84 * Z), 0.42, 0.75) });
    b.mode = 'land';
    b.t = 0;
    b.gliding = false;
    b.spot = b.landing;
  }
  function landing(b, dt) {
    const from = b.from;
    b.t += dt;
    if (b.spot.print && off()) { takeOff(b, true); return; }
    const s = Math.min(1, b.t / from.T);
    const p = seat(b, b.spot, there);
    const q = b.spot.print ? onWall(p[0], p[1]) : p;
    const stand = 3 * Z;
    const e = ease(s), lead = (s - 2 * s * s + s * s * s) * from.T;
    b.x = from.x + (q[0] - from.x) * e + from.vx * lead;
    b.y = from.y + (q[1] - from.y) * e + from.vy * lead;
    b.z = from.z + (stand - from.z) * e + from.vz * lead;
    // Shallow quick beats with the wings held high, which is what slows it
    b.phase = (b.phase + b.way.beat * 1.15 * dt) % 1;
    stroke(b, b.phase, 0.9 - 0.55 * s);
    b.o.fore += 0.3 * s;
    b.o.hind += 0.24 * s;
    b.o.legs = Math.min(1, s * 1.6);
    sitting(b, b.spot);
    if (b.spot.print) { swing(wantF, turned()); swing(wantU, turned()); }
    turnTo(b, wantF, wantU, 1 - Math.exp(-dt * (3 + 22 * s * s)));
    if (s < 1) return;
    // Down. From here it's kept as a place on whatever it stands on
    b.mode = 'sit';
    b.on = b.spot.print ? 'print' : 'wall';
    b.t = 0;
    b.settle = 0;
    b.x = p[0]; b.y = p[1]; b.z = stand;
    sitting(b, b.spot);
    turnTo(b, wantF, wantU, 1);
    b.vx = b.vy = b.vz = 0;
    b.stay = between(...b.way.stay) * (day.fine ? 1 : 3) * (b.curious ? 1.3 : 1);
    b.open = b.spot.sort === 'flat' ? 0.45 : 0.3;
    b.openTo = rest(b);
    b.openIn = between(1.2, 3);
    b.turnTo = b.turn;
    b.walk = b.walkTo = 0;
    b.last = b.spot;
    if (b.way.home && !b.home && b.spot !== shelter) b.home = b.spot;
  }
  // How far open it holds its wings at rest: 1 is flat out, 0 is shut over its back
  function rest(b) {
    if (b.kind === 'moth') return 1;
    if (b.spot.sort === 'hang' || day.dusk || day.blown) return 0;
    if (b.spot.sort === 'flat') return day.hot ? 0.5 : 1;
    return b.way.jet ? 0.5 : b.way.shut || day.hot ? 0 : 0.12;
  }

  // Sitting
  function sit(b, dt) {
    b.t += dt;
    b.settle += dt;
    b.stay -= dt;
    const o = b.o;
    const flat = b.spot.sort === 'flat';
    // Wings: open and shut slowly, and now and then fan a few times
    b.openIn -= dt;
    if (b.openIn <= 0) {
      const base = rest(b);
      const fan = rnd();
      b.openTo = flat ? (fan < 0.5 ? base : base * between(0.45, 0.8)) : (fan < 0.55 ? base : fan < 0.85 ? Math.max(base, between(0.4, 0.75)) : 1);
      if (b.spot.sort === 'hang' || b.kind === 'moth') b.openTo = base;
      b.openIn = b.openTo === base ? between(2.5, 7) : between(0.9, 2.2);
    }
    b.open += (b.openTo - b.open) * Math.min(1, dt * (b.openTo > b.open ? 2.2 : 3.2));
    // The few beats that settle it after landing
    const flutter = b.settle < 0.9 ? Math.exp(-b.settle * 4.5) * Math.sin(b.settle * TAU * 5.5) * 0.5 : 0;
    const open = clamp(b.open - flutter * (flat ? 0.5 : 0.9), 0, 1.05);
    const shut = 1 - open;
    o.was = undefined;
    o.fore = (b.way.jet && !flat ? 6 + 46 * Math.max(open, 0.9) + 34 * shut : 5 + 81 * shut) * DEG;
    o.hind = (b.way.jet && !flat ? 4 + 80 * shut * shut : 3 + 81 * shut) * DEG;
    o.sweep = (b.kind === 'moth' ? 0.02 : 0.24) + 0.36 * shut;
    o.sweepHind = -0.04 * open;
    o.twist = 0;
    o.tail = 0;
    o.legs = 1;
    o.feel = 1 + 0.12 * Math.sin(b.t * 1.7) + 0.05 * Math.sin(b.t * 4.3);
    // A few steps, or a turn towards the light
    if (b.walk !== b.walkTo) {
      const step = Math.sign(b.walkTo - b.walk) * Math.min(Math.abs(b.walkTo - b.walk), dt * 9 * Z);
      b.walk += step;
      b.gait += Math.abs(step) * 1.5 / Z;
      if (flat) { b.dx += Math.sin(b.turn) * step; b.dy -= Math.cos(b.turn) * step; } else b.dx += b.side * step;
    } else if (b.turn !== b.turnTo) {
      const step = Math.sign(b.turnTo - b.turn) * Math.min(Math.abs(b.turnTo - b.turn), dt * 1.3);
      b.turn += step;
      b.gait += Math.abs(step) * 9;
    } else if (b.settle > 1.5 && b.spot.sort !== 'hang' && rnd() < dt * 0.14) {
      if (flat && rnd() < 0.6) b.turnTo = b.kind === 'moth' ? b.turn : (b.way.headDown && Math.abs(b.turn) > 1.5 ? Math.PI : 0) - 0.32 + between(-0.4, 0.4);
      else { b.walk = 0; b.walkTo = between(3, 8) * Z * (flat || rnd() < 0.7 ? 1 : -1); if (!flat && Math.abs(b.dx + b.side * b.walkTo) > 14 * Z) b.walkTo = 0; if (flat && Math.hypot(b.dx, b.dy) > 6 * Z) b.walkTo = 0; }
    }
    o.gait = b.gait;
    const p = seat(b, b.spot, there);
    b.x = p[0]; b.y = p[1];
    sitting(b, b.spot);
    turnTo(b, wantF, wantU, 1);
    // Time to go: a spot it doesn't belong on in this weather, or it has been here long enough
    const wrong = (day.wet || day.cold) && b.spot !== shelter && b.kind !== 'moth' && b.settle > 2;
    const sheltered = b.spot === shelter && (day.wet || day.cold || day.night);
    if ((b.stay <= 0 && !sheltered && !(day.dusk || day.night && b.kind !== 'moth')) || wrong) takeOff(b, false);
    if (b.kind === 'moth' && !day.night && b.settle > 3) { b.leaving = true; takeOff(b, false); }
  }

  // Up: it crouches, raises its wings, and the first stroke throws it off
  function takeOff(b, startled, fromX = 0, fromY = 0) {
    if (b.mode === 'land') {
      // Not down yet: it simply flies on
      b.mode = 'air'; b.spot = null; b.landing = null; b.vx = b.vy = 0; b.vz = 60 * Z;
      b.hops = 1; b.t = 0;
      toFlight(b);
      nextGoal(b);
      return;
    }
    if (b.mode !== 'sit') return;
    b.mode = 'lift';
    b.t = 0;
    b.startled = startled;
    b.crouch = startled ? 0.05 : 0.2;
    b.awayX = fromX; b.awayY = fromY;
  }
  // Its heading, nose and lean worked out from the way it faces now, so nothing jumps
  function toFlight(b) {
    const f = b.f;
    const u = b.u;
    b.pitch = Math.asin(clamp(-f[1], -1, 1));
    const level = Math.hypot(f[0], f[2]);
    b.yaw = level > 0.3 ? Math.atan2(f[2], f[0]) : Math.atan2(-u[2] * Math.sign(-f[1] || 1), -u[0] * Math.sign(-f[1] || 1));
    b.roll = 0;
    b.gliding = false;
  }
  function lifting(b, dt) {
    b.t += dt;
    const o = b.o;
    const k = Math.min(1, b.t / b.crouch);
    o.fore += (84 * DEG - o.fore) * Math.min(1, dt * 30);
    o.hind += (80 * DEG - o.hind) * Math.min(1, dt * 30);
    o.stand = b.kit.body.wide * 0.55 * (1 - 0.45 * k);
    if (k < 1) return;
    // Off. From here it's a place on the wall again
    o.stand = undefined;
    if (b.on === 'print') {
      const q = onWall(b.x, b.y);
      b.x = q[0]; b.y = q[1];
      swing(b.f, turned()); swing(b.u, turned());
    }
    b.on = null;
    const flat = b.spot.sort === 'flat';
    const hung = b.spot.sort === 'hang';
    b.spot = null;
    b.landing = null;
    b.mode = 'air';
    b.t = 0;
    b.aloft = 0;
    toFlight(b);
    b.phase = 0;
    b.power = 1.9;
    const kick = (b.startled ? 1.5 : 1) * Z;
    let ax = b.awayX, ay = b.awayY;
    const an = Math.hypot(ax, ay);
    if (an > 0.01) { ax /= an; ay /= an; } else { ax = between(-0.6, 0.6); ay = 0; }
    b.vx = ax * 110 * kick;
    b.vy = (hung ? 60 : -120) * kick + ay * 50 * kick;
    b.vz = (flat ? 120 : 70) * kick;
    b.haste = b.startled ? 1.5 : 1;
    b.fright = b.startled ? between(1.6, 3) : 0;
    b.calls--;
    if (b.startled && rnd() < 0.45 || b.calls <= 0 || (day.night && b.kind !== 'moth')) b.leaving = true;
    if (b.kind === 'moth') b.leaving = !day.night;
    b.hops = b.startled ? 2 : Math.round(between(1, 2.4));
    if (b.fright > 0 && !b.leaving) {
      // Away from what scared it, then it looks for somewhere else
      b.goal.x = clamp(b.x + ax * 150 * Z, -P * 0.6, W + right - 20); b.goal.y = clamp(b.y - 60 * Z + ay * 120 * Z, -P * 0.7, H); b.goal.z = 60 * Z;
      if (faceAt(b.goal.x, b.goal.y, 16 * Z) < 1.15 || edge(b.goal.x, b.goal.y) < 0.6) somewhere(b.goal);
    } else nextGoal(b);
  }

  // ── Who is here ──
  let due = 0;
  let second = between(30, 80);
  // One comes in from outside
  function arrive(kind) {
    const b = make(kind);
    outside(b.goal);
    b.x = b.goal.x; b.y = b.goal.y; b.z = 55 * Z;
    b.yaw = b.x < W / 2 ? 0 : Math.PI;
    b.vx = Math.cos(b.yaw) * b.way.cruise * Z * 0.8;
    facing(b.yaw, b.pitch, 0, b.f, b.u);
    b.calls = Math.round(between(...b.way.calls));
    b.hops = 1;
    somewhere(b.goal);
    stroke(b, b.phase, 1);
    flies.push(b);
    return b;
  }
  // One that was here already when the page opened
  function already(kind, spot) {
    const b = make(kind);
    land(b, spot);
    b.spot = spot;
    b.mode = 'sit';
    b.on = spot.print ? 'print' : 'wall';
    b.settle = 9;
    b.calls = Math.round(between(...b.way.calls));
    b.stay = between(...b.way.stay) * 0.7 + 4;
    b.open = b.openTo = rest(b);
    b.turnTo = b.turn;
    const p = seat(b, spot, there);
    b.x = p[0]; b.y = p[1]; b.z = 3 * Z;
    sitting(b, spot);
    turnTo(b, wantF, wantU, 1);
    b.last = spot;
    if (b.way.home) b.home = spot;
    flies.push(b);
    sit(b, 0);
    return b;
  }
  const another = () => { const here = flies.map((b) => b.kind); const free = cast.filter((k) => !here.includes(k)); return free.length ? free[Math.floor(rnd() ** 1.5 * free.length)] : null; };
  // Built again while the print is on the floor (a phone turned over): only the photo behind is there to sit on
  if (off()) { if (day.fine && !day.blown && lying?.() && rnd() < 0.6) already(cast[0], bare[Math.floor(rnd() * bare.length)]); } else if (day.night) { if (!day.wet) already('moth', byTape[0]); } else if (day.fine && !day.blown) {
    const kind = cast[0];
    const way = WAYS[kind];
    const flatOnes = spots.filter((s) => s.print && s.sort === 'flat' && s.y < H * 0.3);
    const edges = spots.filter((s) => s.sort === 'edge');
    already(kind, rnd() < way.flat ? flatOnes[Math.floor(rnd() * flatOnes.length)] : edges[Math.floor(rnd() * edges.length)]);
  } else if (!day.dusk && !still() ? rnd() < 0.65 : true) { if (!day.night && (day.wet || day.cold || day.dusk || day.blown)) { const kind = day.wet || day.cold ? cast.find(fits) : cast[0]; if (kind) already(kind, day.wet || day.cold ? shelter : spots[0]); } }

  function comeAndGo(dt) {
    for (let i = flies.length - 1; i >= 0; i--) if (flies[i].mode === 'gone') { flies.splice(i, 1); due = between(4, 13) / amount; }
    if (day.night) {
      if (!flies.length && !day.wet && (due -= dt) <= 0) { arrive('moth'); due = 20; }
      return;
    }
    if (!day.fine) return;
    if (!flies.length) {
      if ((due -= dt * (day.blown ? 0.3 : 1)) <= 0) { arrive(cast[Math.floor(rnd() ** 1.6 * cast.length)]); second = between(25, 70) / amount; }
    } else if (flies.length === 1 && cast.length > 1 && !day.blown && (second -= dt) <= 0) {
      const kind = another();
      if (kind) arrive(kind);
      second = between(60, 140) / amount;
    }
  }

  // ── The visitor's hand ──
  const hand = { on: false, x: 0, y: 0, speed: 0, quiet: 0 };
  const spot2 = [0, 0];
  function place(at) { if (off()) { spot2[0] = at.x; spot2[1] = at.y; return spot2; } return onWall(at.x, at.y); }
  function wallPlace(b, to) {
    if (b.on === 'print' && !off()) { const q = onWall(b.x, b.y); to[0] = q[0]; to[1] = q[1]; } else { to[0] = b.x; to[1] = b.y; }
    return to;
  }
  const mine = [0, 0];
  // Something came at it: off it goes, away from that
  function scare(b, fromX, fromY, hard) {
    const p = wallPlace(b, mine);
    const ax = p[0] - fromX, ay = p[1] - fromY;
    if (b.mode === 'sit') takeOff(b, true, ax, ay - 20);
    else if (b.mode === 'land') { takeOff(b, true); b.fright = 2; }
    else if (b.mode === 'air' && b.fright <= 0.3) {
      const d = Math.hypot(ax, ay) || 1;
      b.vx += (ax / d) * 170 * Z * hard; b.vy += (ay / d) * 120 * Z * hard - 40 * Z;
      b.fright = between(1.2, 2.2); b.gliding = false; b.landing = null; b.curious = false;
      b.goal.x = clamp(b.x + (ax / d) * 140 * Z, -P * 0.6, W + right - 20); b.goal.y = clamp(b.y + (ay / d) * 120 * Z, -P * 0.7, H + P * 0.4); b.goal.z = 60 * Z;
      b.t = 0; b.hops = 1;
      if (rnd() < 0.3) b.leaving = true;
    }
  }
  // Where there's no usual place near the hand: a bare bit of wall or print beside it, clear of the face
  // and the signature
  const loose = { sort: 'flat', print: false, down: false, x: 0, y: 0 };
  function beside(b) {
    for (let i = 0; i < flies.length; i++) if (flies[i].spot === loose || flies[i].landing === loose || flies[i].want === loose) return null;
    const gap = 26 * Z + b.shape.reach * 0.7;
    for (let i = 0; i < 8; i++) {
      const turn = between(0, TAU);
      const x = hand.x + Math.cos(turn) * gap, y = hand.y + Math.sin(turn) * gap * 0.8;
      if (edge(x, y) < 0.9) continue;
      loose.print = false; loose.down = off(); loose.x = x; loose.y = y;
      // With the print down, anywhere clear of the picture behind
      if (off()) { if (faceAt(x, y, b.shape.reach * 0.7) < 1.2 || y > H * 0.6) continue; return loose; }
      const p = offWall(x, y);
      if (p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H) {
        const room = b.shape.reach * 0.7;
        if (Math.hypot((p[0] - 133 * S) / (84 * S + room), (p[1] - 158 * S) / (104 * S + room)) < 1.1) continue;
        if (p[0] > W * 0.36 - room && p[1] > H * 0.72 - room) continue;
        loose.print = true; loose.x = p[0]; loose.y = p[1];
      }
      return loose;
    }
    return null;
  }
  function people(dt) {
    hand.speed *= Math.exp(-dt * 6);
    if (!hand.on) { hand.quiet = 0; return; }
    hand.quiet = hand.speed < 45 ? hand.quiet + dt : 0;
    for (let i = 0; i < flies.length; i++) {
      const b = flies[i];
      const p = wallPlace(b, mine);
      const d = far2(p[0], p[1], hand.x, hand.y);
      // A slow hand right on top of it is still too close
      if (b.mode === 'sit' && d < 13 * Z + 5 && b.settle > 0.8 && !b.curious) { takeOff(b, false, p[0] - hand.x, p[1] - hand.y - 10); continue; }
      // A hand that stays still for a while is something to land beside
      if (hand.quiet > 2.4 && day.fine && !rising && b.kind !== 'moth' && !b.curious && b.fright <= 0 && !(flies.length > 1 && flies[1 - i].curious) && d > 30 * Z) {
        if (b.mode === 'air' && !b.leaving || b.mode === 'sit' && b.settle > 5 && d > 70 * Z) {
          const spot = pickSpot(b, hand) ?? beside(b);
          const q = spot && onTheWall(spot);
          if (spot && spot !== b.spot && far2(q[0], q[1], hand.x, hand.y) < d - 20) {
            if (b.mode === 'sit') { takeOff(b, false); b.crouch = 0.2; b.want = spot; } else land(b, spot);
            b.curious = true;
          }
        }
      }
    }
  }

  function step(dt) {
    if (now() - day.at > 1) sense();
    // The print is lifted off the floor, or it's back: whoever is on the photo behind, or about to be, is off
    // at once, before the print covers the place
    const lies = off() && !!lying?.();
    if (wasLying && !lies) rising = off();
    else if (lies || !off()) rising = false;
    wasLying = lies;
    if (rising || !off()) for (let i = 0; i < flies.length; i++) {
      const b = flies[i];
      if (b.mode === 'sit' && b.spot.down) { takeOff(b, true, between(-0.5, 0.5), -1); b.crouch = 0.01; } else if (b.mode === 'land' && b.spot?.down) takeOff(b, true);
      else if (b.landing?.down) { b.landing = null; b.t = 0; somewhere(b.goal, b); }
      if (b.want?.down) b.want = null;
    }
    comeAndGo(dt);
    people(dt);
    for (let i = 0; i < flies.length; i++) {
      const b = flies[i];
      if (b.mode === 'air') fly(b, dt);
      else if (b.mode === 'land') landing(b, dt);
      else if (b.mode === 'sit') sit(b, dt);
      else if (b.mode === 'lift') {
        lifting(b, dt);
        if (b.mode === 'air' && b.want) { if (!taken(b.want) && !b.leaving) { land(b, b.want); b.curious = true; } b.want = null; }
      }
    }
    // Two in the air close together circle each other for a moment, and the newcomer gives way
    if (flies.length === 2 && flies[0].mode === 'air' && flies[1].mode === 'air' && !flies[0].landing && !flies[1].landing) {
      const [a, b] = flies;
      const d = far2(a.x, a.y, b.x, b.y);
      if (d < 70 * Z && a.fright <= 0 && b.fright <= 0) { b.vx += (b.x - a.x) / (d || 1) * 30 * Z * dt * 8; b.vy -= 60 * Z * dt * 4; a.goal.x = b.x; a.goal.y = b.y; a.t = Math.min(a.t, 6); if (rnd() < dt * 0.5) { b.leaving = true; nextGoal(b); } }
    }
  }

  // ── The picture ──
  function draw(g, a) {
    for (let i = 0; i < flies.length; i++) {
      const b = flies[i];
      if (b.mode === 'gone' || b.mode === 'sit' && !real(b.spot)) continue;
      const o = b.o;
      const onPrint = b.on === 'print' && !off();
      const c = onPrint ? g : a;
      o.x = b.x; o.y = b.y; o.z = b.z;
      o.f[0] = b.f[0]; o.f[1] = b.f[1]; o.f[2] = b.f[2];
      o.u[0] = b.u[0]; o.u[1] = b.u[1]; o.u[2] = b.u[2];
      let alpha = edge(b.x, b.y);
      // In front of the face it would be faint, and it's the wing nearest the face that counts
      if (b.mode === 'air') {
        const d = faceAt(b.x, b.y, b.shape.reach * 0.5) * 1.12;
        if (d < 1.12) alpha *= d <= 0.8 ? 0.12 : 0.12 + (0.88 * (d - 0.8)) / 0.32;
      }
      if (alpha <= 0.01) continue;
      o.alpha = alpha;
      b.shape.shadow(c, o);
      b.shape.draw(c, o);
    }
  }

  return {
    step,
    draw,
    pointer(at, from, secs) {
      if (!at || still()) { hand.on = false; return; }
      const p = place(at);
      const x = p[0], y = p[1];
      if (from && secs > 0 && hand.on) hand.speed = Math.max(hand.speed * 0.5, far2(x, y, hand.x, hand.y) / secs);
      hand.on = true; hand.x = x; hand.y = y;
      // A quick hand sends it off
      if (hand.speed > 190 * Z + 60) for (const b of flies) { const q = wallPlace(b, mine); if (far2(q[0], q[1], x, y) < 46 * Z + hand.speed * 0.09) scare(b, x, y, clamp(hand.speed / 600, 0.5, 1.2)); }
    },
    leave() { hand.on = false; },
    tap(at) {
      if (still()) return;
      const p = place(at);
      const x = p[0], y = p[1];
      for (const b of flies) { const q = wallPlace(b, mine); if (far2(q[0], q[1], x, y) < 64 * Z + 16) scare(b, x, y, 1.1); }
    },
    held(at, secs) {
      if (still()) return;
      const p = place(at);
      hand.on = true; hand.x = p[0]; hand.y = p[1]; hand.speed = 0;
      hand.quiet = Math.max(hand.quiet, secs);
    },
    shaken(power, dir) { if (!still()) for (const b of flies) if (b.on === 'print' && (b.mode === 'sit' || b.mode === 'land') && power > 0.16) { const q = wallPlace(b, mine); scare(b, q[0] + dir * 30, q[1] + 30, 1); } },
    unhung() {
      // With reduced motion nothing flies: the one on the print is just not there once it's down
      if (still()) { for (let i = flies.length - 1; i >= 0; i--) if (flies[i].spot?.print) flies.splice(i, 1); return; }
      for (const b of flies) {
        if (b.spot?.print || b.landing?.print) {
          if (b.mode === 'sit') { b.mode = 'lift'; b.t = 0; b.startled = true; b.crouch = 0.01; b.awayX = between(-0.5, 0.5); b.awayY = -1; } else if (b.mode === 'land') takeOff(b, true); else b.landing = null;
          // In the wet there's nowhere else for it: it goes
          if (day.wet || day.cold) b.leaving = true;
        }
      }
    },
    // Everything settled at once, with no animation (reduced motion, or the page's pause): whoever sits on
    // something that's there stays sitting, wings at rest, and whoever is in the air is gone
    calm() {
      hand.on = false;
      rising = false;
      wasLying = off() && !!lying?.();
      for (let i = flies.length - 1; i >= 0; i--) {
        const b = flies[i];
        if (b.mode === 'sit' && real(b.spot)) {
          b.settle = Math.max(b.settle, 9);
          b.stay = Math.max(b.stay, 4);
          b.open = b.openTo = rest(b);
          b.walkTo = b.walk; b.turnTo = b.turn;
          b.o.stand = undefined;
          sit(b, 0);
        }
        if (b.mode !== 'sit' || !real(b.spot)) flies.splice(i, 1);
      }
    },
    quick() { for (let i = 0; i < flies.length; i++) if (flies[i].mode !== 'sit' || flies[i].settle < 1) return true; return false; },
    stop() { flies.length = 0; for (const { kit } of kits.values()) for (const part of [kit.fw, kit.hw]) for (const c of [part.top, part.under, part.dark, part.dim, part.blurs[1].c, part.blurs[2].c]) c.width = c.height = 0; kits.clear(); },
  };
}
