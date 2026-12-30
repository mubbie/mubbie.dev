// ─── The photo keeps the season ───
//
// Snow, cherry petals, swallowtails and dandelion seeds, or maple leaves settle on the photo, by
// Seattle's date.
// They come on and thin out over weeks, with a bare photo in between, drift with the wind Seattle
// has right now. When it's really snowing there, in any month, there's a lot more snow. A cursor
// or a finger brushes them off, and more come down.
//
// There are two canvases. What has settled is on the print's own canvas, and goes where the print goes.
// What's in the air is on the wall's (.air), which stays put when the print swings, and goes on when the print
// has been taken down. Then the photo behind it is out in the open, and is dressed the same way: it starts out
// clean and dry, since it was covered, and what was already in the air comes down on it. They take no clicks and screen
// readers skip them. Nothing runs while the photo is off screen, the tab is hidden, motion is paused, or the visitor
// asked for less of it (then what settled just lies there).

import { motion, reducedMotion } from './util.js';
import { weatherNow } from './weather.js';
import { whileOpen } from './while-open.js';
import { live, read } from './climate.js';
import { hang } from './photo-swing.js';
import { photoWeather } from './photo-weather.js';
import { under } from './photo-under.js';
import { photoFloor } from './photo-floor.js';

// Each season's own code comes when that season does
const leafing = async () => { ({ photoLeaves } = await import('./photo-leaves.js')); };
const BRING = {
  winter: async () => { ({ photoWinter } = await import('./photo-winter.js')); },
  spring: leafing,
  summer: async () => { [{ photoSummer }, { photoButterflies }] = await Promise.all([import('./photo-summer.js'), import('./photo-butterflies.js')]); },
  fall: leafing,
};
let photoWinter, photoLeaves, photoSummer, photoButterflies;
const here = { winter: () => photoWinter, spring: () => photoLeaves, summer: () => photoSummer, fall: () => photoLeaves };

// When each season starts to show, is all there, starts to go, and is gone. Month and day, in Seattle
const CALENDAR = [
  ['winter', '12-01', '12-14', '02-08', '02-26'],
  ['spring', '03-12', '03-24', '04-14', '05-06'],
  ['summer', '05-26', '05-27', '09-05', '09-06'],
  ['fall', '09-22', '10-14', '11-08', '11-26'],
];
const LEAST = 0.3; // how much there is on a season's first and last day
const dayOf = (md) => Date.UTC(2027, md.slice(0, 2) - 1, md.slice(3)) / 864e5 - Date.UTC(2027, 0, 1) / 864e5;

// What's on the photo on a date ('2027-10-20'): { kind, amount } or null. Snow outside wins, and
// brings much more of it
export function seasonOn(iso, snowing = false) {
  if (snowing) return { kind: 'winter', amount: 1, much: 1 };
  const md = iso.slice(5) === '02-29' ? '02-28' : iso.slice(5);
  for (const [kind, ...edges] of CALENDAR) {
    const [from, full, wane, gone] = edges.map(dayOf);
    // Counted from the first day, so winter runs through New Year
    const since = (x) => (x - from + 365) % 365;
    const at = since(dayOf(md));
    if (at >= since(gone)) continue;
    const share = Math.min(1, at / since(full), (since(gone) - at) / (since(gone) - since(wane)));
    // phase: how far through its weeks the season is, 0 to 1 (the leaves turn, the petals give way to leaves)
    return { kind, amount: Math.round((LEAST + (1 - LEAST) * Math.max(0, share)) * 100) / 100, phase: Math.round((at / since(gone)) * 100) / 100 };
  }
  return null;
}

// Seattle's wind as a push across the photo, -1 to 1: a west wind blows to the right
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export function pushOf(weather) {
  const from = POINTS.indexOf(String(weather?.wind ?? '').split(' ')[0]);
  if (from < 0) return 0;
  return -Math.sin((from / 16) * 2 * Math.PI) * Math.min(1, (weather.windMph || 0) / 25);
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Room for the canvas to the right of the print. It stops at the edge of the screen, tilt and all,
// since going past it would make the whole page wider
const around = (fig) => (fig.offsetWidth >= 200 ? 104 : innerWidth < 900 ? 46 : 88);
function roomRight(fig, most = around(fig)) {
  if (fig.style.rotate) return clamp(fig.seasonRoom ?? 0, -8, most); // as it was when it hung still
  const r = fig.getBoundingClientRect();
  const corner = (fig.offsetHeight / 2 + most) * 0.08;
  return fig.seasonRoom = Math.floor(clamp(document.documentElement.clientWidth - (r.left + r.right) / 2 - corner - fig.offsetWidth / 2 - 1, -8, most));
}

// front: for the photo behind, the print that hangs in front of it. behind(): for that print, how the photo behind
// it is dressed, once it's been uncovered. fresh: nothing has settled on it yet. falling: things are already in the air
export function dress(fig, { kind, amount = 1, much = 0, phase = 0.5, seed = 1, wind = () => 0, still = () => false, climate = () => null, hit, front = null, behind = () => null, fresh = false, falling = !fresh, person }) {
  let s = (seed % 2147483646) + 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + rnd() * (b - a);
  const by = (usual, most) => usual + (most - usual) * much; // much: 0 is a usual day, 1 is a lot
  for (let i = 0; i < 5; i++) rnd(); // seeds a day apart start out alike

  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return null;
  const W = fig.offsetWidth;
  const H = fig.offsetHeight;
  const S = W / 272; // everything was drawn on a print 272 wide
  const small = W < 200;
  const ratio = devicePixelRatio || 1;
  const dpr = ratio < 2 ? ratio * 1.5 : Math.min(3, ratio);
  // Room around the print. Both have the same stretch of wall
  const P = front ? around(front) + Math.round((front.offsetWidth - W) / 2) : around(fig);
  const right = roomRight(fig, P);
  const across = W + P + right;
  canvas.className = 'season';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(across * dpr);
  canvas.height = Math.round((H + 2 * P) * dpr);
  Object.assign(canvas.style, { left: `${-P}px`, top: `${-P}px`, width: `${across}px`, height: `${H + 2 * P}px` });
  fig.append(canvas);
  // The wall's canvas covers the same place, tilted as the print hangs when nobody touches it
  const sky2 = Object.assign(canvas.cloneNode(), { className: 'air' });
  const a = sky2.getContext('2d');
  if (front) sky2.style.setProperty('--tilt', '0deg'); // that one hangs straight
  // Its place inside the hero
  const spotIn = () => { let [x, y] = [0, 0]; for (let e = fig; e && e !== sky2.offsetParent; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
  let at = [0, 0];
  const hangs = () => { at = spotIn(); Object.assign(sky2.style, { left: `${at[0] - P}px`, top: `${at[1] - P}px`, transformOrigin: `${P + W / 2}px ${P + H / 2}px` }); };
  (front ?? fig).after(sky2);
  hangs();

  const layer = (w, h, scale = dpr) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) });
    const x = c.getContext('2d');
    x.scale(scale, scale);
    return [c, x];
  };

  // The tape sticks up past the print's top edge, at an angle. All of it is read from the page's
  // own styles, so the two always agree
  const angle = (style) => { const m = new DOMMatrix(style.transform === 'none' ? undefined : style.transform); return Math.atan2(m.b, m.a); };
  const tape = getComputedStyle(fig, '::before');
  const [tapeW, tapeH, tapeTop, tapeTilt] = [parseFloat(tape.width) || 0, parseFloat(tape.height) || 0, parseFloat(tape.top) || 0, angle(tape)];
  const tapeHalf = (tapeW / 2) * Math.cos(tapeTilt);
  // How high things rest at x along the top: 0 is the print's edge, less is higher
  const ledge = (x) => {
    const c = x - W / 2;
    if (Math.abs(c) > tapeHalf + 0.5) return 0;
    return Math.min(0, tapeTop + tapeH / 2 - tapeH / 2 / Math.cos(tapeTilt) + c * Math.tan(tapeTilt));
  };

  // Fades out towards the canvas's edges, and in front of the face
  // (on a phone the name is right beside it, so hardly past its left side)
  const phone = P < 80;
  const edge = (x, y) => clamp(Math.min(x + (phone ? 14 : P), W + right - x, y + P, H + P - y) / (phone ? 18 : 54));
  const [faceX, faceY, faceW, faceH] = person ?? [133, 158, 84, 104];
  const face = (x, y) => {
    const d = Math.hypot((x - faceX * S) / (faceW * S), (y - faceY * S) / (faceH * S));
    return d >= 1.12 ? 1 : d <= 0.8 ? 0.12 : 0.12 + (0.88 * (d - 0.8)) / 0.32;
  };

  // ── Where the print is, over the wall ──
  // Places on the print are counted from its top left corner, in its own pixels. Places on the wall are the same,
  // for a print that hangs still. pose is what takes one to the other while it swings or straightens up
  const DEG = Math.PI / 180;
  const rest = angle(getComputedStyle(sky2));
  const off = () => fig.classList.contains('loose'); // taken down
  const pose = { c: 1, s: 0, x: 0, y: 0 };
  let css = [rest, 0, 0]; // the figure's own CSS transform: its turn and its shift
  let turning = false; // while it straightens up under a cursor, or goes back
  function readCss() {
    if (off()) return;
    const m = new DOMMatrix(getComputedStyle(fig).transform.replace('none', ''));
    css = [Math.atan2(m.b, m.a), m.e, m.f];
  }
  const swung = () => (parseFloat(fig.style.rotate) || 0) * DEG; // how far it has swung, in radians
  const tilt = () => css[0] + swung();
  const flat = () => fig.classList.contains('flat');
  function place() {
    if (turning) readCss();
    const e = swung();
    const [x = 0, y = 0] = (fig.style.translate || '0').split(' ').map((v) => parseFloat(v) || 0);
    const [tx, ty] = [x + css[1] * Math.cos(e) - css[2] * Math.sin(e), y + css[1] * Math.sin(e) + css[2] * Math.cos(e)];
    const by = e + css[0] - rest;
    pose.c = Math.cos(by);
    pose.s = Math.sin(by);
    pose.x = tx * Math.cos(rest) + ty * Math.sin(rest) + W / 2;
    pose.y = ty * Math.cos(rest) - tx * Math.sin(rest) + H / 2;
  }
  // The middle of the print's place on the wall, on the page
  function middle() {
    const r = (sky2.offsetParent ?? document.body).getBoundingClientRect();
    return [r.left + scrollX + at[0] + W / 2, r.top + scrollY + at[1] + H / 2];
  }
  function pageToWall(x, y, to = [], [mx, my] = middle()) {
    const [dx, dy, c, s] = [x - mx, y - my, Math.cos(rest), Math.sin(rest)];
    to[0] = dx * c + dy * s + W / 2;
    to[1] = dy * c - dx * s + H / 2;
    return to;
  }
  function wallToPage(x, y, [mx, my]) {
    const [dx, dy, c, s] = [x - W / 2, y - H / 2, Math.cos(rest), Math.sin(rest)];
    return [mx + dx * c - dy * s, my + dx * s + dy * c];
  }
  const spot = [0, 0];
  // A place on the print, as a place on the wall. Off the wall, the paper itself says where it is (photo-tape.js).
  // Both of these hand back the same array every time, so read it straight away
  function onWall(x, y) {
    const page = off() && fig.sheet?.at(x, y);
    if (page) return pageToWall(page[0], page[1], spot);
    const [dx, dy] = [x - W / 2, y - H / 2];
    spot[0] = dx * pose.c - dy * pose.s + pose.x;
    spot[1] = dx * pose.s + dy * pose.c + pose.y;
    return spot;
  }
  function offWall(x, y) {
    const [dx, dy] = [x - pose.x, y - pose.y];
    spot[0] = dx * pose.c + dy * pose.s + W / 2;
    spot[1] = dy * pose.c - dx * pose.s + H / 2;
    return spot;
  }
  // Sets the wall's canvas up for things kept as places on the print, which move with it until it's taken down
  function withPrint(g) {
    if (off()) return;
    g.translate(pose.x, pose.y);
    g.transform(pose.c, pose.s, -pose.s, pose.c, 0, 0);
    g.translate(-W / 2, -H / 2);
  }
  // The photo that's out in the open brings in what falls. The other one only sees out what's on its way
  let second = null;
  const idle = () => (front ? !front.classList.contains('loose') : !!second);
  const print = front ?? fig;
  let center;
  const wall = { off, onWall, offWall, withPrint, rest: () => rest, turned: () => Math.atan2(pose.s, pose.c), idle, fresh, plain: !!front, faceAt: [faceX * S, faceY * S],
    // What falls can cross the moving portrait as well as the one on the wall.
    overPrint(x, y) {
      if (!print.sheet) return 1;
      const page = wallToPage(x, y, center ??= middle());
      return print.photo?.clear?.(...print.sheet.local(...page)) ?? 1;
    },
    // A leaf already in flight when the tape came off can land here too.
    caught(q) {
      if (q.missed || !print.classList.contains('flat')) return false;
      const [x, y] = wallToPage(q.x, q.y, center ??= middle());
      return !!print.photo?.floor?.(x, y, q);
    },
  };
  let dark = false;
  let t = 0;
  let asked = -9;
  let push = 0;
  let air = [];
  // Seattle's weather at this moment, gusts and showers included (climate.js), or null when it isn't known
  let sky = null;
  // The theme, the print's tilt and the wind, looked up once a second
  function look() {
    asked = t;
    dark = document.documentElement.dataset.theme === 'dark';
    if (!turning) readCss();
    push = clamp(wind(), -1, 1);
    const now = climate();
    sky = now && live(now, performance.now() * 0.015);
    // The rain blows the way the leaves and the snow do
    if (sky && Math.abs(push) > 0.04) sky.dir = Math.sign(push) * Math.abs(sky.dir);
  }

  const pad = parseFloat(getComputedStyle(fig).paddingLeft) || 0;
  const box = { x: pad, y: pad, w: W - 2 * pad, h: (W - 2 * pad) * 1.25 }; // the picture inside the print
  let snow = null;
  function winter() {
    snow = photoWinter({ ...wall, fig, hit, H, S, P, small, box, dpr, layer, ledge, tapeHalf, tapeH, face, edge,
      amount, by, rnd, between, clamp, still, sky: () => sky, push: () => push, dark: () => dark });
  }

  // ── Spring and fall: petals and maple leaves, which see to themselves (photo-leaves.js) ──
  let leaves = null;
  const spring = () => { leaves = photoLeaves({ ...wall, kind, W, H, S, P, small, dpr, box, across, right, layer, ledge, face, edge, rnd, between, by, clamp, amount, phase, sky: () => sky, push: () => push, dark: () => dark, swung, flat, still }, front?.photo?.sprites); };
  const fall = spring;

  // ── Summer: a dandelion clock, moving air and evening motes (photo-summer.js), and butterflies (photo-butterflies.js) ──
  let summerSim = null;
  let flies = null;
  function summer() {
    const env = { ...wall, fig, W, H, S, P, small, phone, dpr, box, across, right, layer, ledge, tapeTop, tapeH, tapeHalf, tapeTilt, face, edge, rnd, between, clamp, by, amount, now: () => t, sky: () => sky, push: () => push, dark: () => dark, still, tilt, flat };
    summerSim = photoSummer(env);
    if (!front) flies = photoButterflies(env); // they fly past both
  }

  // ── The air ──
  // How many are falling at once (around a small print, by the room there is), and how long one takes to come down
  const IN_AIR = {
    winter: { most: small ? P * by(2.6, 5) : by(190, 400), secs: 23, make: flake },
  }[kind] ?? { most: 0, secs: 1 }; // the other seasons keep their own, and weather alone brings none
  let due = 0;
  // They start further upwind the harder it blows, so that side of the photo isn't left bare
  const FAR = 220;
  const upwind = () => clamp(push * 34 * IN_AIR.secs, -FAR, FAR);
  const start = () => { const u = upwind(); return between(-P - 30 - Math.max(0, u), W + P + 30 - Math.min(0, u)); };
  // Far ones are small, slow and faint; a few near ones are big and quick
  function flake() {
    const near = rnd() ** 1.6;
    return { snow: true, x: start(), r: (0.55 + near * 1.95) * (small ? 0.85 : 1), dim: 0.62 + 0.38 * Math.min(1, near * 2.2), vy: 15 + near * 24 + between(-2, 2), vx: between(-3, 3), p: between(0, 6) };
  }
  function moreToCome(dt) {
    if (summerSim) { summerSim.step(dt); flies?.step(dt); return; }
    if (idle()) return;
    due += (dt * IN_AIR.most * (0.5 + 0.5 * amount) * (1 + Math.abs(upwind()) / (W + 2 * P))) / IN_AIR.secs;
    for (; due > 1; due--) air.push({ passing: true, y: -P, life: 1, ...IN_AIR.make() });
  }
  // true once the piece is done
  function move(q, dt, warming) {
    if (q.flung) {
      const drag = Math.exp(-dt * (q.snow ? 2.6 : 2));
      q.vx = q.vx * drag + push * 40 * dt;
      q.vy = q.vy * drag + 150 * dt;
      q.x += (q.vx + (q.snow ? 0 : Math.sin(t * 2.4 + q.p) * 14)) * dt;
      q.y += q.vy * dt;
      q.a += (q.va ?? 0) * dt * 2.4;
      q.life -= dt * (q.snow ? 1.05 : 0.34);
    } else {
      q.y += q.vy * dt;
      q.x += (q.vx + push * (q.snow ? 44 : 30) + Math.sin(t * 0.9 + q.p) * (q.snow ? 5 : 17)) * dt;
      if (q.va) q.a += q.va * dt;
      if (q.snow && !off() && !(warming && fresh)) { const p = offWall(q.x, q.y); if (snow.land(p[0], p[1], q.r)) return true; }
      if (q.snow && front && !warming && wall.caught(q)) return true;
    }
    return !(q.life > 0 && q.y < H + P && q.x > -P - FAR - 40 && q.x < W + P + FAR + 40);
  }
  function give() {
    if (!air.length) return [];
    const origin = middle();
    return air.splice(0).map((q) => Object.assign(q, { at: wallToPage(q.x, q.y, origin) }));
  }
  function take(list) {
    if (!snow || !list.length) return;
    const origin = middle();
    for (const q of list) { [q.x, q.y] = pageToWall(...q.at, spot, origin); air.push(q); }
  }
  // ── On the floor (photo-floor.js) ──
  const floor = front ? null : photoFloor({ W, H, S, layer, face, rnd, between, clamp, flat });
  // Something at a place on the page, falling. true when it came down on the print. Each comes down at its own distance
  // from the wall, and those that miss go on past
  function onFloor(x, y, q) {
    if (q.missed || !flat() || !fig.sheet) return false;
    q.deep ??= between(0.05, 0.95);
    const depth = H * q.deep;
    const [lx, ly] = fig.sheet.at(0, depth);
    if (y < ly - 0.1 * H) return false;
    const [rx] = fig.sheet.at(W, depth);
    const u = (x - lx) / (rx - lx);
    // The two corners are at different heights. Meet the paper under this flake.
    const [, surface] = fig.sheet.at(clamp(u) * W, depth);
    if (y < surface) return false;
    q.missed = true;
    if (u < 0.02 || u > 0.98 || y > surface + 24) return false;
    if (!q.art) return floor.snow(u * W, depth, q.r);
    return floor.leaf(u * W, depth, q.art, q.size, between(0, 6.28));
  }
  let down = false;
  // The print has come down, or has gone back up
  function handOver() {
    if (off() !== down) { down = !down; if (down) for (const one of [snow, leaves, summerSim, flies]) one?.unhung?.(); }
    // What's in the air goes on falling, past whichever photo is there now
    const now = down ? behind() : null;
    if (now !== second) { (now ?? { take }).take((now ? { give } : second).give()); second = now; }
  }
  // warming: the season's head start before the first picture, which the weather sits out
  function step(dt, warming = false) {
    t += dt;
    center = null;
    place();
    handOver();
    floor?.step(dt, (sky?.f ?? 30) > 34 && !sky?.snow);
    moreToCome(dt);
    if (held && performance.now() - held.since >= 350) { const secs = (performance.now() - held.since) / 1000; HELD(held.p, secs, dt); if (!off()) weather?.held(held.p, secs, dt); }
    if (!warming) weather?.step(dt);
    leaves?.step(dt);
    air = air.filter((q) => !move(q, dt, warming));
    snow?.step(dt);
  }

  // ── The picture ──
  function draw() {
    if (t - asked > 1) look();
    place();
    for (const c of [g, a]) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = 1;
      c.clearRect(0, 0, across, H + 2 * P);
      c.translate(P, P);
    }
    snow?.draw(g, a);
    leaves?.draw(g, a);
    const away = off();
    for (const q of air) {
      const alpha = clamp(q.life * 1.6) * edge(q.x, q.y);
      if (!alpha) continue;
      // White over the photo and at night. On a white page a flake is only a pale blue-gray
      const p = away ? [q.x, q.y] : offWall(q.x, q.y);
      const over = p[0] > 0 && p[0] < W && p[1] < H && p[1] > (away ? 0 : ledge(p[0]));
      const white = dark || over;
      const clear = Math.min(over ? face(p[0], p[1]) : 1, wall.overPrint(q.x, q.y));
      a.globalAlpha = alpha * (q.dim ?? 1) * clear * (white ? 0.9 : 0.6);
      a.fillStyle = white ? '#fff' : '#c3d2e4';
      a.beginPath();
      a.arc(q.x, q.y, q.r, 0, 7);
      a.fill();
    }
    a.globalAlpha = 1;
    summerSim?.draw(g, a);
    weather?.draw(g, a);
    flies?.draw(g, a);
    floor?.draw(g);
  }

  // ── The brush ──
  let was = null;
  // The pointer as a place on the print, or on the wall once the print is off it. null when it's nowhere near
  function where(e) {
    let [x, y] = pageToWall(e.clientX + scrollX, e.clientY + scrollY);
    if (!off()) [x, y] = offWall(x, y);
    if (x < -70 || x > W + 70 || y < -70 || y > H + 70) return null;
    return { x, y, at: e.timeStamp };
  }
  const covered = () => front && idle();
  function brush(e) {
    if (motion.held || covered()) return;
    const now = where(e);
    const from = was;
    was = now;
    if (snow && !still() && (fig.classList.contains('untaped') || snow.pointer(e, now))) return;
    if (!now) { leaves?.lift(); summerSim?.pointer(null, from, 0); flies?.pointer(null, from, 0); return; }
    // A slow computer reports the pointer only a few times a second, and that is still one movement
    const valid = from && now.at - from.at <= 400;
    const secs = valid ? Math.max(0.008, (now.at - from.at) / 1000) : 0;
    summerSim?.pointer(now, valid ? from : null, secs);
    flies?.pointer(now, valid ? from : null, secs);
    if (!valid) { if (still() && summerSim) draw(); return; }
    const vx = clamp((now.x - from.x) / secs, -900, 900);
    const vy = clamp((now.y - from.y) / secs, -900, 900);
    if (!off()) weather?.brush(from, now, vx, vy);
    const steps = Math.max(1, Math.ceil(Math.hypot(now.x - from.x, now.y - from.y) / 6));
    for (let i = 1; snow && !off() && i <= steps; i++) snow.brush(from.x + ((now.x - from.x) * i) / steps, from.y + ((now.y - from.y) * i) / steps, vx, vy, !e.buttons && !still());
    leaves?.brush(now, from, vx, vy, secs);
    if (still()) { air = []; leaves?.calm(); draw(); }
  }
  const lift = (e) => { was = null; held = null; leaves?.lift(); if (e?.pointerType === 'touch' || e?.type === 'pointercancel') { summerSim?.leave(); flies?.leave(); } };

  // ── Taps, holds and shakes ──
  // Every season answers in its own way. p is a place in the print's own space (its top left is 0, 0)
  const TAPPED = { winter(p) { if (!still() && !off()) snow.tap(p, air); }, summer(p) { summerSim.tap(p); flies?.tap(p); } }[kind] ?? ((p) => leaves?.tap(p));
  // Called on every frame while a finger or the button stays down in one place. secs is how long so far
  const HELD = { winter(p, secs, dt) { if (!off()) snow.held(p, secs, dt); }, summer(p, secs, dt) { summerSim.held(p, secs, dt); flies?.held(p, secs, dt); } }[kind] ?? ((p, secs, dt) => leaves?.held(p, secs, dt));
  // The print was jolted: power 0 to 1, dir -1 (to the left) to 1
  const SHAKEN = { winter(power, dir) { snow.shaken(power, dir); }, summer(power, dir) { summerSim.shaken(power, dir); flies?.shaken(power, dir); } }[kind] ?? ((power, dir) => leaves?.shaken(power, dir));
  let held = null;
  function press(e) {
    if (motion.held || covered() || (snow && (!e.isPrimary || fig.classList.contains('untaped')))) { held = null; return; }
    const p = where(e);
    held = p && { p, since: performance.now(), moved: 0 };
    if (p) leaves?.press(p);
  }
  function stray(e) {
    const p = held && where(e);
    if (p && Math.hypot(p.x - held.p.x, p.y - held.p.y) > 8) held = null;
  }
  function release(e) {
    if (snow?.release(e)) held = null;
    if (held && performance.now() - held.since < 350) { TAPPED(held.p); if (!off()) weather?.tap(held.p); }
    held = null;
  }
  function jolt(power, dir = 0) { if (!still()) { SHAKEN(clamp(power), clamp(dir, -1, 1)); weather?.shaken(clamp(power), clamp(dir, -1, 1)); } }

  // ── Running ──
  let frame = 0;
  let last = 0;
  let onScreen = true;
  let seenAt = 0;
  const running = () => onScreen && !document.hidden && !still() && !motion.held;
  function tick(now) {
    // Covered up again, it stops once what was falling in front of it has gone
    if (!covered()) seenAt = now;
    if (now - seenAt > 26_000) { frame = 0; return; }
    frame = running() ? requestAnimationFrame(tick) : 0;
    // Thirty a second is plenty for things that drift; what was just brushed, or a wingbeat, gets every frame
    const quick = snow?.quick() || weather?.quick() || summerSim?.quick() || flies?.quick() || leaves?.quick() || air.some((q) => q.flung);
    if (!quick && now - last < 30) return;
    step(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
  }
  const play = () => {
    if (snow && !running()) { snow.cancel(); lift(); }
    if (!frame && running()) { last = seenAt = performance.now(); frame = requestAnimationFrame(tick); }
    if (still()) calm();
  };
  // With no motion, whatever was in the air is gone, and what has settled stays
  function calm() {
    place();
    handOver();
    air = [];
    for (const one of [snow, leaves, summerSim, flies]) one?.calm?.();
    draw();
  }

  // Real weather over any season: rain on the print, fog, frost and so on (photo-weather.js)
  let weather = null;
  look();
  // Under frost a finger also wipes the soft mist. One sample per CSS pixel suffices for that mask.
  const wetLayer = (w, h) => layer(w, h, kind === 'winter' && w === W && h === H ? 1 : dpr);
  weather = photoWeather({ ...wall, fig, kind, W, H, S, P, small, dpr, box, across, right, layer: wetLayer, ledge, face, edge, rnd, between, clamp, now: () => t, sky: () => sky, push: () => push, tilt, swung, flat, dark: () => dark, still });
  ({ winter, spring, summer, fall })[kind]?.();
  // Start with them already falling, all the way down
  const HEAD = { winter: 23, spring: 24, fall: 18 }[kind] ?? 0; // seconds
  if (!still() && falling) for (let i = 0; i < HEAD * 14; i++) step(0.07, true);
  draw();
  const seen = new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; play(); });
  seen.observe(fig);
  const listeners = [
    [window, 'pointermove', brush], [window, 'pointerdown', brush], [window, 'pointerdown', press], [window, 'pointermove', stray], [window, 'pointerup', release], [window, 'pointerup', lift], [window, 'pointercancel', lift],
    [fig, 'transitionrun', () => { turning = true; }], [fig, 'transitionend', () => { readCss(); turning = false; }], [fig, 'transitioncancel', () => { turning = false; }],
    [window, 'resize', hangs], [document, 'visibilitychange', play], [document, 'motion:held', play], [reducedMotion, 'change', play],
  ];
  if (snow) for (const type of ['resize', 'pointercancel', 'blur']) listeners.push([window, type, () => { snow.cancel(); lift(); }]);
  for (const [el, type, fn] of listeners) el.addEventListener(type, fn, { passive: true });
  play();

  return {
    kind,
    jolt,
    snowAt: (e) => snow?.canPack(where(e)),
    damp: () => !!weather?.damp(),
    // true while a caught petal or leaf is in the visitor's hand, so a drag isn't taken for a pull on the print
    holding: () => !!leaves?.holding(),
    floor: onFloor,
    clear(u, v) {
      if (Math.abs(u) >= W / 2 || Math.abs(v) >= H / 2) return 1;
      const x = u + W / 2, y = v + H / 2;
      const ink = clamp(Math.max(W * 0.42 - x, H - 80 * S - y) / (16 * S));
      return Math.min(face(x, y), ink);
    },
    sprites: leaves?.sprites,
    give,
    take,
    wake: play,
    // The print was taken down or put back, and nothing's running that would notice
    moved() { if (still() || motion.held) calm(); },
    leaves: () => leaves?.count(),
    stop() {
      snow?.stop();
      leaves?.stop();
      summerSim?.stop();
      flies?.stop();
      sky2.remove();
      onScreen = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      for (const [el, type, fn] of listeners) el.removeEventListener(type, fn);
      canvas.remove();
    },
  };
}

const seattleDate = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });

// Seattle's climate right now (climate.js), worked out once for each new reading
let feed;
let known = null;
function climateNow() {
  const w = weatherNow();
  if (w !== feed) { feed = w; known = w?.reading ? read(w.reading, w.sky) : null; }
  return known;
}
// Weather worth drawing on a photo that has no season on it
const shows = (c) => !!c && (c.rain > 0 || c.fog > 0.1 || c.wet > 0.05 || c.frost > 0.1 || c.lying > 0.05 || c.thunder > 0);

export function initPhotoSeason(fig) {
  if (!fig) return;
  let on = null;
  let wearing = '';
  let second = null; // { card, wearing, on }: the photo behind, once it's been out in the open
  let outside = null; // what it's like out there: how both are dressed
  let dressedAt = '';
  let coming = null; // a season's code on its way
  let later = false; // the print is dressed again once it's back up
  // The photo behind has nothing in front of it any more
  function open() {
    const { card, person } = back;
    if (!card || !outside) return null;
    if (second?.card !== card || second.wearing !== outside.wants) {
      const before = second;
      before?.on?.stop();
      const quiet = reducedMotion.matches || motion.held; // nothing would get to settle on it
      second = { card, wearing: outside.wants, on: dress(card, { ...outside, seed: outside.seed + 7, front: fig, person, fresh: !quiet, falling: before?.card === card && !quiet }) };
    }
    second.on?.wake();
    return second.on;
  }
  // Dressed again only when something changed: the day, snow outside, the size of the print or the zoom. The rest of
  // the weather changes on the print as it is, so rain that stops leaves its drops behind to dry
  function sync() {
    // Measured first: on a slow connection the season's own code comes in once the print is already swinging
    const room = roomRight(fig);
    const today = seattleDate();
    const now = seasonOn(today, weatherNow()?.sky === 'snow') ?? (shows(climateNow()) || (on?.kind === 'bare' && on.damp()) ? { kind: 'bare', amount: 1 } : null);
    if (now && here[now.kind]?.() === undefined && BRING[now.kind]) {
      coming ??= BRING[now.kind]().then(() => { coming = null; sync(); }, () => { coming = null; }); // no connection: the next change asks again
      return;
    }
    const wants = now && fig.offsetWidth > 60 ? [today, now.kind, now.amount, now.much, now.phase, fig.offsetWidth, room, devicePixelRatio].join() : '';
    // Off the wall, the print keeps what it went down with, and the change shows on the photo behind it
    const size = [fig.offsetWidth, devicePixelRatio].join();
    outside = wants && { ...now, seed: Number(today.replaceAll('-', '')), wind: () => pushOf(weatherNow()), still: () => reducedMotion.matches, climate: climateNow, wants };
    if (wants === wearing) { later = false; return; }
    if (on && fig.classList.contains('loose') && size === dressedAt) { later = true; return; }
    later = false;
    dressedAt = size;
    wearing = wants;
    on?.stop();
    on = wants ? dress(fig, { ...outside, hit: swing.hit, behind: open, fresh: fig.classList.contains('loose') }) : null;
    fig.photo = on; // the swing uses this
    if (wants) fig.dataset.season = now.kind;
    else delete fig.dataset.season;
  }
  // Gusts and all, for the swing
  const gale = () => { const c = climateNow(); return pushOf(weatherNow()) * (0.35 + (c ? live(c, performance.now() * 0.015).gust : 0)); };
  const back = under(fig, climateNow, () => on?.moved());
  let loose = false;
  new MutationObserver(() => {
    if (loose === fig.classList.contains('loose')) return;
    loose = !loose;
    if (later && !loose) sync();
    on?.moved();
  }).observe(fig, { attributeFilter: ['class'] });
  const swing = hang(fig, { wind: gale, jolt: (power, dir) => on?.jolt(power, dir) });
  sync();
  let wait;
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(sync, 150); }).observe(fig);
  document.addEventListener('weather:now', sync);
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(sync, 150); });
  whileOpen(sync);
}
