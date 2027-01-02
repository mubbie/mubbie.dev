// ─── A sticker you can peel ───
//
// Vinyl: it lifts from a corner, rolls back over itself, comes away in your hand and drops. What's on the
// floor can be picked up and put back anywhere, as crooked as you like.
// Nothing here moves until someone touches it.

import { COLS, ROWS } from './paper.js';
import { project, unproject } from './shape.js';
import { breath, reducedMotion } from '../util.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (v) => clamp(v, 0, 1) ** 2 * (3 - 2 * clamp(v, 0, 1));
const { PI, sin, cos, hypot } = Math;
const TAU = PI * 2;
const LAID = PI * 0.36; // and how far it stands up
const LIP = 25; // how much of the corner is always up, in its own units

// What's on it, on a canvas `scale` times its own size
async function printed(look, scale) {
  const [w, h] = [look.wide + look.room * 2, look.high + look.room * 2];
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) });
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-w / 2} ${-h / 2} ${w} ${h}" width="${canvas.width}" height="${canvas.height}">${look.picture}</svg>`)}`;
  const [news, sans] = ['--news', '--sans'].map((name) => getComputedStyle(document.documentElement).getPropertyValue(name) || 'serif');
  const font = (face, text) => text && document.fonts.load(`${face}`, text).catch(() => {});
  await Promise.all([
    img.decode().catch(
      () =>
        new Promise((r) => {
          if (img.complete) r();
          else img.onload = img.onerror = r;
        }),
    ),
    font(`500 34px ${news}`, look.says),
    font(`600 12px ${sans}`, look.sans),
  ]);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  await breath();
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  g.scale(scale, scale);
  g.translate(w / 2, h / 2);
  look.words?.(g, news, sans);
  await breath();
  return canvas;
}

// Something small stuck flat under a sticker, that stays when the sticker goes
function mountLabel(scene, look) {
  const mesh = scene.mesh(24, 8),
    art = scene.art();
  return {
    sheet: { mesh, art, vinyl: true, stuck: true, loose: false, shade: 0.5 },
    size(m, s, { x, y, rot }, done) {
      const c = cos(rot),
        n = sin(rot),
        { data } = mesh;
      for (let j = 0, o = 0; j <= 8; j++)
        for (let i = 0; i <= 24; i++, o += 8) {
          const lx = look.at[0] + (i / 24 - 0.5) * (look.wide + look.room * 2),
            ly = look.at[1] + (j / 8 - 0.5) * (look.high + look.room * 2);
          data[o] = x * m.W + (lx * c - ly * n) * s;
          data[o + 1] = y * m.H + (lx * n + ly * c) * s;
          data[o + 2] = m.Z + 0.4;
        }
      mesh.finish();
      printed(look, Math.min(6, s * 1.6 * Math.min(3, devicePixelRatio || 1))).then((canvas) => {
        art.print(canvas);
        done();
      });
    },
  };
}

// `look` is what's printed on it, how it's cut and where it goes. `lift` says it's been picked up, so it goes on top.
export function mountSticker(scene, look, { button, place, wake, tell, nudge, turning, side, lift }) {
  const { edge: EDGE, high: HIGH, room: ROOM, wide: WIDE, loose: REST } = look;
  // Where it can be taken by: a little past its edge
  const GRAB = look.grab ?? EDGE.map(([x, y]) => [x, y].map((v) => v * (1 + 9 / Math.hypot(x, y))));
  const hit = button.firstElementChild;
  const mesh = scene.mesh(COLS, ROWS),
    art = scene.art(),
    under = look.under && mountLabel(scene, look.under);
  const sheet = { mesh, art, vinyl: true, stuck: true, loose: false, over: true, shade: 1, level: 0 };
  let m,
    s = 1,
    room;
  // Where it's stuck, as a share of the case, and how it's turned
  const first = () => {
    const { x, y, rot } = look.spots[m.tall ? 'tall' : 'wide'];
    return { x, y, rot: (rot * PI) / 180 };
  };
  let spot;
  let mode = 'stuck';
  // While it's coming off: which way it's pulled (in its own frame), how far back it's rolled, and how fast
  let dir = REST,
    rolled = LIP,
    rolling = 0,
    goal = LIP,
    over = LAID,
    want = LAID;
  // While it's free: where it's held or what it turns about, and how it lies in the room
  const free = {
    at: [0, 0, 0],
    v: [0, 0, 0],
    g: [0, 0],
    flip: 0,
    spin: 0,
    bend: 0,
    bending: 0,
    pitch: 0,
    tipping: 0,
    rot: 0,
    turning: 0,
    age: 0,
  };
  let to = null;
  let hand = null,
    lip = LIP,
    since = 0;
  const morph = { from: new Float32Array((COLS + 1) * (ROWS + 1) * 3), left: 0, time: 0.2 };

  // Which points of the sheet have sticker on them, not the clear film round it
  const inked = new Uint8Array((COLS + 1) * (ROWS + 1));
  for (let j = 0, k = 0; j <= ROWS; j++) {
    // Where the edge crosses this row, once for the whole row
    const y = (j / ROWS - 0.5) * (HIGH + ROOM * 2),
      cuts = [];
    for (let a = 0, b = EDGE.length - 1; a < EDGE.length; b = a++) {
      const [x0, y0] = EDGE[a],
        [x1, y1] = EDGE[b];
      if (y0 > y !== y1 > y) cuts.push(((x1 - x0) * (y - y0)) / (y1 - y0) + x0);
    }
    for (let i = 0; i <= COLS; i++, k++) {
      const x = (i / COLS - 0.5) * (WIDE + ROOM * 2);
      let on = false;
      for (const cut of cuts) if (x < cut) on = !on;
      inked[k] = on;
    }
  }
  const reach = (d) => {
    let a = Infinity,
      b = -Infinity;
    for (const [x, y] of EDGE) {
      const v = x * d[0] + y * d[1];
      a = Math.min(a, v);
      b = Math.max(b, v);
    }
    return [a, b];
  };
  const home = () => ({ x: spot.x * m.W, y: spot.y * m.H });

  // ── The shape of it ──
  function each(put) {
    const { data } = mesh;
    let k = 0;
    for (let j = 0; j <= ROWS; j++)
      for (let i = 0; i <= COLS; i++) {
        const q = put((i / COLS - 0.5) * (WIDE + ROOM * 2), (j / ROWS - 0.5) * (HIGH + ROOM * 2)),
          o = k * 8;
        if (morph.left > 0) {
          const u = smooth(1 - morph.left / morph.time),
            f = k * 3;
          for (let c = 0; c < 3; c++) q[c] = morph.from[f + c] + (q[c] - morph.from[f + c]) * u;
        }
        data[o] = q[0];
        data[o + 1] = q[1];
        data[o + 2] = q[2];
        k++;
      }
    if (sheet.loose) inside();
    mesh.finish(true);
  }
  // Loose, all of it stays on the page, however it's bent
  function inside() {
    const { data } = mesh;
    let by = 0;
    for (let k = 0; k < inked.length; k++) {
      if (!inked[k]) continue;
      const o = k * 8,
        near = (m.far + m.Z - data[o + 2]) / m.far,
        x = data[o] / near;
      if (x < room.left + 5) by = Math.max(by, (room.left + 5 - x) * near);
      else if (x > room.right - 5) by = Math.min(by, (room.right - 5 - x) * near);
    }
    if (!by) return;
    for (let k = 0; k < morph.from.length / 3; k++) {
      data[k * 8] += by;
      morph.from[k * 3] += by;
    }
    free.at[0] += by;
    if (free.v[0] * by < 0) free.v[0] *= -0.3;
  }
  // Rolled over a radius of R by `turn`, and past that still curling a little, as vinyl does: how far along and
  // how high it is, `rest` on from the end of the roll
  function curl(R, turn, rest) {
    const k = 0.8 / (R * 5 + rest),
      a = turn + k * rest;
    return [R * sin(turn) + (sin(a) - sin(turn)) / k, R * (1 - cos(turn)) + (cos(turn) - cos(a)) / k, a];
  }
  const keep = (time) => {
    for (let k = 0; k < morph.from.length / 3; k++) for (let c = 0; c < 3; c++) morph.from[k * 3 + c] = mesh.data[k * 8 + c];
    morph.left = morph.time = time;
  };
  function pressed() {
    const { x, y } = home(),
      c = cos(spot.rot),
      n = sin(spot.rot),
      [a0] = reach(dir),
      line = a0 + rolled;
    const R = clamp(rolled * 0.42, 15, 30),
      turn = Math.min(over, 0.35 + rolled / R);
    each((lx, ly) => {
      const far = line - (lx * dir[0] + ly * dir[1]);
      let z = 0;
      if (far > 0) {
        const rest = far - R * turn,
          [along, high] = rest > 0 ? curl(R, turn, rest) : [R * sin(far / R), R * (1 - cos(far / R))];
        z = high * s;
        lx += dir[0] * (far - along);
        ly += dir[1] * (far - along);
      }
      return [x + (lx * c - ly * n) * s, y + (lx * n + ly * c) * s, m.Z + 0.7 + sheet.level * 0.8 + z];
    });
  }
  function hanging() {
    const { at, g, flip, bend, pitch, rot } = free,
      c = cos(rot),
      n = sin(rot),
      cp = cos(pitch),
      sp = sin(pitch),
      b = Math.abs(bend) < 1e-5 ? 1e-5 : bend;
    // In front of the case, no part of it goes through the metal
    const front = at[2] > m.Z,
      over_ = (X, Y) => front && Math.abs(X) < m.X && Math.abs(Y) < m.Y;
    each((lx, ly) => {
      const px = lx - g[0],
        py = ly - g[1],
        a = px * dir[0] + py * dir[1],
        t = -px * dir[1] + py * dir[0];
      const u = (sin(flip + b * a) - sin(flip)) / b,
        z = (-(cos(flip + b * a) - cos(flip)) / b) * s;
      const x = (u * dir[0] - t * dir[1]) * s,
        y = (u * dir[1] + t * dir[0]) * s;
      const X = x * c - y * n,
        Y = x * n + y * c;
      const p = [at[0] + X, at[1] + Y * cp - z * sp, at[2] + Y * sp + z * cp];
      if (p[2] < m.Z + 0.8 && over_(p[0], p[1])) p[2] = m.Z + 0.8;
      return p;
    });
  }
  const lowest = () => {
    let y = -1e9;
    for (let k = 0; k < morph.from.length / 3; k++) if (inked[k]) y = Math.max(y, mesh.data[k * 8 + 1]);
    return y;
  };
  function shape() {
    const stuck = mode === 'stuck' || mode === 'peeling' || mode === 'rolling back' || mode === 'coming off' || mode === 'pressing';
    sheet.stuck = stuck;
    sheet.loose = !stuck;
    sheet.over = !stuck && free.at[2] > m.Z - 5;
    if (stuck) pressed();
    else hanging();
  }
  // Where it is on the page, for a hand or a keyboard to find
  function aim() {
    let l = 1e9,
      r = -1e9,
      t = 1e9,
      b = -1e9;
    for (let k = 0; k < morph.from.length / 3; k++) {
      if (!inked[k]) continue;
      const o = k * 8;
      const [x, y] = project(m, [mesh.data[o], mesh.data[o + 1], mesh.data[o + 2]]);
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
    const tall = Math.max(44, b - t);
    Object.assign(button.style, {
      left: `${(l + r) / 2 + m.X}px`,
      top: `${(t + b) / 2 + m.Y}px`,
      width: `${r - l}px`,
      height: `${tall}px`,
    });
    button.ariaLabel = mode === 'floor' ? `${look.name}, on the floor. Put it back.` : `${look.name}. Peel it off.`;
    button.hidden = side() === 1 && mode !== 'floor';
    // Only the sticker itself can be pressed, not the metal round it
    const flat = mode === 'stuck',
      h = home(),
      c = cos(spot.rot),
      n = sin(spot.rot),
      left = (l + r) / 2 - (r - l) / 2,
      top = (t + b) / 2 - tall / 2;
    hit.style.clipPath = flat
      ? `polygon(${GRAB.map(([x, y]) => `${(h.x + (x * c - y * n) * s - left).toFixed(1)}px ${(h.y + (x * n + y * c) * s - top).toFixed(1)}px`).join(',')})`
      : '';
  }

  // ── Coming off ──
  // Which corner or edge it's taken by, and so which way it rolls
  function pull(dx, dy) {
    const c = cos(-spot.rot),
      n = sin(-spot.rot),
      x = (dx * c - dy * n) / s,
      y = (dx * n + dy * c) / s,
      far = hypot(x, y);
    if (far < 3) return;
    let [ix, iy] = [(-hand.g[0] * HIGH) / WIDE, -hand.g[1]];
    const il = hypot(ix, iy) || 1,
      edgy = smooth((il - 26) / 40);
    ix /= il;
    iy /= il;
    // Pulled outward by its corner, it still starts at that corner, and stands up off the case
    const inward = (x * ix + y * iy) / far,
      out = edgy * smooth(-inward + 0.15);
    let d = [x / far + ix * edgy * 0.8, y / far + iy * edgy * 0.8];
    if (out) d = [d[0] * (1 - out) + ix * out, d[1] * (1 - out) + iy * out];
    const l = hypot(...d) || 1;
    d = [d[0] / l, d[1] / l];
    const ease = rolled < LIP + 14 ? 0.5 : 0.16;
    const e = [dir[0] + (d[0] - dir[0]) * ease, dir[1] + (d[1] - dir[1]) * ease],
      el = hypot(...e) || 1;
    dir = [e[0] / el, e[1] / el];
    want = PI * (0.93 - 0.4 * out);
    const R = clamp(rolled * 0.42, 15, 30),
      along = Math.max(0, x * dir[0] + y * dir[1]) * (1 - out) + far * 0.8 * out;
    goal = LIP * 0.6 + ((along + R * want - R * sin(want)) / 2) * (1 + out * 0.5);
  }
  function loosen() {
    // it's off, and in the hand or on its way down
    const [a0, a1] = reach(dir),
      { x, y } = home(),
      c = cos(spot.rot),
      n = sin(spot.rot);
    let tip = EDGE[0];
    for (const e of EDGE) if (e[0] * dir[0] + e[1] * dir[1] < tip[0] * dir[0] + tip[1] * dir[1]) tip = e;
    const R = clamp(rolled * 0.42, 15, 30),
      turn = Math.min(over, 0.35 + rolled / R),
      [along, high, last] = curl(R, turn, Math.max(0.1, rolled - R * turn));
    const lx = tip[0] + dir[0] * (rolled - along),
      ly = tip[1] + dir[1] * (rolled - along);
    Object.assign(free, {
      at: [x + (lx * c - ly * n) * s, y + (lx * n + ly * c) * s, m.Z + high * s],
      g: [tip[0], tip[1]],
      flip: -last,
      spin: -3,
      bend: 0.0095 * (240 / (a1 - a0)),
      bending: 0,
      rot: spot.rot,
      turning: 0,
      pitch: 0,
      tipping: 0,
      v: [0, 0, 0],
      age: 0,
    });
    keep(0.12);
    lip = Math.min(30, lip + 4); // it never sticks quite as well again
  }
  // Hold it by its middle instead, without moving it
  function regrip(gx, gy) {
    const { at, g, flip, bend, pitch, rot } = free,
      c = cos(rot),
      n = sin(rot),
      b = Math.abs(bend) < 1e-5 ? 1e-5 : bend;
    const px = gx - g[0],
      py = gy - g[1],
      a = px * dir[0] + py * dir[1],
      t = -px * dir[1] + py * dir[0];
    const u = (sin(flip + b * a) - sin(flip)) / b,
      z = (-(cos(flip + b * a) - cos(flip)) / b) * s,
      x = (u * dir[0] - t * dir[1]) * s,
      y = (u * dir[1] + t * dir[0]) * s,
      X = x * c - y * n,
      Y = x * n + y * c;
    free.at = [at[0] + X, at[1] + Y * cos(pitch) - z * sin(pitch), at[2] + Y * sin(pitch) + z * cos(pitch)];
    free.g = [gx, gy];
    free.flip = flip + b * a;
  }
  function fall(vx = 0, vy = 0) {
    regrip(0, 0);
    const v = hypot(vx, vy),
      k = v > 900 ? 900 / v : 1;
    free.v = [vx * k, vy * k, 60];
    free.tipping = clamp(vy * 0.002, -2, 2) + 0.6;
    free.turning = clamp(vx * 0.0022, -2.2, 2.2) + (vx < 0 ? -0.5 : 0.5);
    free.age = 0;
    free.sway = vx < 0 ? -1 : 1;
    free.down = false;
    mode = 'falling';
    tell(`The sticker fell off.${look.under ? ` Under it, ${look.under.says} ${look.under.sans}.` : ''}`);
  }
  // How far out from the case its middle has to be to lie clear of it
  const deep_ = (rot) => (Math.abs(sin(rot)) * WIDE + Math.abs(cos(rot)) * HIGH) * s * 0.5;
  // Facing you again, the nearest way round
  const upright = (a) => Math.round(a / TAU) * TAU;

  function back(x, y, rot) {
    const at = clampSpot(x, y);
    to = { x: at.x, y: at.y, rot: clamp(rot, -0.6, 0.6) };
    mode = 'returning';
    free.age = 0;
  }
  function clampSpot(x, y) {
    const w = WIDE * s * 0.5 + m.b * 1.4,
      h = HIGH * s * 0.5 + m.b * 1.4;
    return { x: clamp(x, -m.X + w, m.X - w), y: clamp(y, -m.Y + h, m.Y - h) };
  }
  function press() {
    spot = { x: to.x / m.W, y: to.y / m.H, rot: to.rot };
    keep(0.11);
    dir = REST;
    rolled = 78;
    rolling = 0;
    over = want = LAID;
    mode = 'pressing';
    since = 0;
    to = null;
  }

  // ── Every frame it's moving ──
  const spring = (o, v, a, to_, k, c, dt) => {
    o[v] += ((to_ - o[a]) * k - o[v] * c) * dt;
    o[a] += o[v] * dt;
  };
  function step(dt) {
    if (morph.left > 0) morph.left = Math.max(0, morph.left - dt);
    const [a0, a1] = reach(dir),
      long = a1 - a0;
    since += dt;
    let live = true;
    if (mode === 'peeling') {
      // The glue holds, gives, and holds again, once for every rib or so
      const pitch = (2 * (m.X - m.b * 1.9)) / m.ribs / s,
        grip = 3 + 3.5 * (0.5 + 0.5 * sin((rolled / pitch) * TAU));
      const far = goal - rolled,
        pulls = Math.abs(far) > grip ? far - Math.sign(far) * grip : 0;
      rolling += (pulls * 420 - rolling * 32) * dt;
      rolled = Math.max(4, rolled + rolling * dt);
      over += (want - over) * Math.min(1, dt * 14);
      if (rolled > long * 0.72) {
        loosen();
        mode = 'held';
        hand.fresh = true;
        nudge(-Math.sign(dir[0]) * 0.3);
      }
    } else if (mode === 'coming off') {
      const u = clamp(since / 0.62, 0, 1),
        pitch = (2 * (m.X - m.b * 1.9)) / m.ribs / s;
      rolled = Math.max(
        rolled,
        LIP + (long * (look.off?.(m) ?? 0.92) - LIP) * u * u * (1.6 - 0.6 * u) + 2.4 * sin((rolled / pitch) * TAU) * (1 - u),
      );
      over += (PI * 0.8 - over) * Math.min(1, dt * 9);
      if (u === 1) {
        loosen();
        free.spin = -7;
        fall(dir[0] * (home().x * dir[0] > 0 ? -190 : 110) * s, -90);
        nudge(0.25);
      }
    } else if (mode === 'rolling back' || mode === 'pressing') {
      const rest = lip;
      rolling += ((rest - rolled) * 190 - rolling * 24) * dt;
      rolled = Math.max(3, rolled + rolling * dt);
      over += (LAID - over) * Math.min(1, dt * 8);
      if (rolled < 60) {
        const e = [dir[0] + (REST[0] - dir[0]) * Math.min(1, dt * 9), dir[1] + (REST[1] - dir[1]) * Math.min(1, dt * 9)],
          l = hypot(...e) || 1;
        dir = [e[0] / l, e[1] / l];
      }
      if (Math.abs(rolled - rest) < 0.15 && Math.abs(rolling) < 2 && Math.abs(over - LAID) < 0.02 && morph.left <= 0) {
        rolled = rest;
        mode = 'stuck';
        live = false;
      }
    } else if (mode === 'held') {
      const was = [...free.at],
        c0 = cos(free.rot),
        n0 = sin(free.rot),
        mx = -(free.g[0] * c0 - free.g[1] * n0) * s,
        my = -(free.g[0] * n0 + free.g[1] * c0) * s,
        hw = WIDE * s * 0.5 + 6,
        hh = HIGH * s * 0.5 + 6;
      const aimAt = unproject(
        m,
        clamp(hand.at[0], room.left + hw - mx, room.right - hw - mx),
        clamp(hand.at[1], room.top + hh - my, room.bottom - hh * 0.4 - my),
        free.at[2],
      );
      for (const c of [0, 1]) {
        free.v[c] += ((aimAt[c] - free.at[c]) * 900 - free.v[c] * 52) * dt;
        free.at[c] += free.v[c] * dt;
      }
      free.at[2] += (m.Z + 74 * s + 26 - free.at[2]) * Math.min(1, dt * 9);
      const [vx, vy] = [(free.at[0] - was[0]) / dt, (free.at[1] - was[1]) / dt],
        along = (vx * dir[0] + vy * dir[1]) / s;
      // Off the case it swings over in the hand, toward you, until it shows its face again
      const face = hand.fresh ? -TAU : upright(free.flip);
      if (Math.abs(free.flip - face) < 0.3) hand.shown = true;
      // Let go as it comes off, it falls. Carried long enough to see its face again, it can be put back.
      if (hand.shown) hand.fresh = false;
      spring(free, 'spin', 'flip', face + clamp(along * 0.0007, -0.5, 0.5), 95, 13, dt);
      spring(free, 'bending', 'bend', clamp(free.spin * -0.0011 + along * 0.000004, -0.011, 0.011) + 0.0009, 260, 20, dt);
      spring(free, 'tipping', 'pitch', clamp(-vy * 0.00035, -0.35, 0.35), 120, 16, dt);
      const level = hand.rot ?? spot.rot;
      spring(free, 'turning', 'rot', level + clamp(vx * 0.0004, -0.35, 0.35), 70, 10, dt);
    } else if (mode === 'falling') {
      free.age += dt;
      const flat = Math.abs(sin(free.pitch) * cos(free.flip)),
        v = free.v,
        floor = m.Y + m.foot - 0.6;
      if (!free.down) {
        // Edge on it drops. Flat, it rides the air, and slips off to one side and then the other.
        v[1] += (2300 - v[1] * (1.1 + 5.2 * flat)) * dt;
        const beat = free.age * 7.4;
        v[0] += (free.sway * cos(beat) * 620 * flat - v[0] * 1.5) * dt;
        v[2] += ((m.Z + deep_(free.rot) + 34 - free.at[2]) * 14 - v[2] * 5) * dt;
        const near = smooth(1 - (floor - free.at[1]) / (150 * s + 30));
        spring(free, 'tipping', 'pitch', PI / 2 + sin(beat) * 0.62 * (1 - near * 0.85), 26 + near * 60, 5 + near * 8, dt);
        spring(free, 'spin', 'flip', upright(free.flip), 34, 7, dt);
        free.rot += free.turning * dt;
        free.turning *= 1 - dt * 1.2;
        spring(free, 'bending', 'bend', sin(beat + 0.6) * 0.0042, 160, 9, dt);
      } else {
        v[1] = Math.min(v[1] + 2300 * dt, 400);
        v[0] *= 1 - Math.min(1, dt * 7);
        v[2] *= 1 - Math.min(1, dt * 7);
        free.turning *= 1 - Math.min(1, dt * 7);
        free.rot += free.turning * dt;
        spring(free, 'tipping', 'pitch', PI / 2, 260, 24, dt);
        spring(free, 'spin', 'flip', upright(free.flip), 260, 26, dt);
        spring(free, 'bending', 'bend', 0.0005, 420, 15, dt);
      }
      for (const c of [0, 1, 2]) free.at[c] += v[c] * dt;
      const side_ = room.right - WIDE * s * 0.5,
        left = room.left + WIDE * s * 0.5;
      if (free.at[0] > side_ || free.at[0] < left) {
        free.at[0] = clamp(free.at[0], left, side_);
        v[0] *= -0.3;
      }
      hanging();
      const deep = lowest() - floor;
      if (deep > 0) {
        free.at[1] -= deep;
        if (!free.down) {
          free.down = true;
          v[1] = -Math.min(90, v[1] * 0.12);
          free.bending += 0.05;
        } else v[1] = Math.min(v[1], 0);
      }
      if (
        free.down &&
        Math.abs(free.tipping) + Math.abs(free.spin) < 0.02 &&
        Math.abs(free.bending) < 0.0006 &&
        hypot(v[0], v[2]) < 2 &&
        deep > -0.5
      ) {
        mode = 'floor';
        live = false;
      }
    } else if (mode === 'returning') {
      free.age += dt;
      const near = free.age,
        z = near > 0.2 ? m.Z + 2 : m.Z + 46 * s;
      const k = 150,
        c = 23;
      free.v[0] += ((to.x - free.at[0]) * k - free.v[0] * c) * dt;
      free.v[1] += ((to.y - free.at[1]) * k - free.v[1] * c) * dt;
      free.at[0] += free.v[0] * dt;
      free.at[1] += free.v[1] * dt;
      free.at[2] += ((hypot(to.x - free.at[0], to.y - free.at[1]) < 26 ? z : m.Z + 60 * s) - free.at[2]) * Math.min(1, dt * 12);
      spring(free, 'spin', 'flip', upright(free.flip), 190, 25, dt);
      spring(free, 'bending', 'bend', 0, 200, 22, dt);
      spring(free, 'tipping', 'pitch', 0, 170, 24, dt);
      spring(free, 'turning', 'rot', to.rot, 170, 24, dt);
      if (hypot(to.x - free.at[0], to.y - free.at[1]) < 1.2 && Math.abs(free.pitch) < 0.04 && free.at[2] < m.Z + 14) press();
    } else if (mode === 'stuck') {
      rolling += ((lip + (hover ? 9 : 0) - rolled) * 180 - rolling * 17) * dt;
      rolled += rolling * dt;
      if (Math.abs(rolling) < 0.5 && Math.abs(lip + (hover ? 9 : 0) - rolled) < 0.1) {
        rolled = lip + (hover ? 9 : 0);
        live = false;
      }
    } else live = false;
    shape();
    if (!live || mode === 'stuck') aim();
    return live;
  }

  // ── The hand ──
  let hover = false,
    clicked = false,
    wait = 0;
  const local = (x, y) => {
    const h = home(),
      dx = (x - h.x) / s,
      dy = (y - h.y) / s,
      c = cos(spot.rot),
      n = sin(spot.rot);
    return [dx * c + dy * n, dy * c - dx * n];
  };
  const point = (e) => {
    const b = place.getBoundingClientRect();
    return [clamp(e.clientX - b.left - m.X, room.left + 6, room.right - 6), clamp(e.clientY - b.top - m.Y, room.top + 10, room.bottom - 8)];
  };
  function take(e) {
    const at = point(e);
    hand = { id: e.pointerId, from: at, at, g: mode === 'stuck' ? local(...at) : null, was: [[at, performance.now()]] };
  }
  function carry() {
    if (mode === 'stuck' || mode === 'rolling back' || mode === 'pressing') {
      if (side() === 1) return;
      mode = 'peeling';
      rolling = 0;
      hand.g ??= local(...hand.from);
    } else if (mode === 'floor' || mode === 'falling') {
      regrip(0, 0);
      free.flip = upright(free.flip);
      const [x, y] = project(m, free.at);
      hand.rot = clamp(((((free.rot + PI) % TAU) + TAU) % TAU) - PI, -0.5, 0.5);
      free.rot = ((((free.rot + PI) % TAU) + TAU) % TAU) - PI;
      mode = 'held';
      hand.off = [x - hand.from[0], (y - hand.from[1]) * 0.3];
      free.v = [0, 0, 0];
    }
    hand.on = true;
    button.classList.add('held');
    lift();
    wake();
  }
  function drag(e) {
    const at = point(e),
      now = performance.now();
    hand.was.push([at, now]);
    while (now - hand.was[0][1] > 90 && hand.was.length > 2) hand.was.shift();
    if (!hand.on) carry();
    hand.at = hand.off ? [at[0] + hand.off[0], at[1] + hand.off[1]] : at;
    if (mode === 'peeling') pull(at[0] - hand.from[0], at[1] - hand.from[1]);
    wake();
  }
  function drop() {
    const h = hand;
    hand = null;
    clearTimeout(wait);
    button.classList.remove('held');
    if (!h?.on) return;
    clicked = true;
    if (mode === 'peeling') {
      const [a, b] = reach(dir);
      if (rolled > (b - a) * 0.5) {
        mode = 'coming off';
        since = 0.62 * (rolled / (b - a)) ** 0.6;
      } else mode = 'rolling back';
      return wake();
    }
    if (mode !== 'held') return;
    const [[a, t0], [b, t1]] = [h.was[0], h.was.at(-1)],
      dt = Math.max(16, t1 - t0) / 1000,
      quiet = performance.now() - t1 > 80,
      vx = quiet ? 0 : (b[0] - a[0]) / dt,
      vy = quiet ? 0 : (b[1] - a[1]) / dt;
    const over_ = Math.abs(free.at[0]) < m.X * 0.98 && Math.abs(free.at[1]) < m.Y * 0.98;
    if (!h.fresh && side() === 0 && !turning() && over_ && hypot(vx, vy) < 900) {
      regrip(0, 0);
      back(free.at[0], free.at[1], free.rot);
      tell('Stuck back on.');
    } else fall(vx, vy);
    wake();
  }
  button.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && mode === 'stuck') {
      hover = true;
      wake();
    }
  });
  button.addEventListener('pointerleave', () => {
    if (hover) {
      hover = false;
      wake();
    }
  });
  button.addEventListener('pointerdown', (e) => {
    clicked = false;
    if (e.button || hand || turning()) return;
    take(e);
    if (e.pointerType !== 'touch') button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', (e) => {
    if (hand?.id === e.pointerId && e.pointerType !== 'touch' && (hand.on || hypot(...point(e).map((v, i) => v - hand.from[i])) > 4))
      drag(e);
  });
  for (const type of ['pointerup', 'pointercancel'])
    button.addEventListener(type, (e) => {
      if (hand?.id === e.pointerId && e.pointerType !== 'touch') drop();
    });
  // A finger scrolls the page, unless it takes the loose corner, pulls sideways, or rests a moment first
  button.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length > 1) return drop();
      if (!hand) return;
      const [x, y] = hand.g ?? [0, 0];
      hand.corner = mode === 'floor' || (mode === 'stuck' && look.corner(x, y));
      wait = setTimeout(() => {
        if (hand && !hand.on) {
          hand.rested = true;
        }
      }, 200);
    },
    { passive: true },
  );
  button.addEventListener(
    'touchmove',
    (e) => {
      if (!hand) return;
      const t = e.touches[0],
        [x, y] = point(t),
        dx = Math.abs(x - hand.from[0]),
        dy = Math.abs(y - hand.from[1]);
      if (!hand.on) {
        if (!hand.corner && !hand.rested && dy >= 7 && dy > dx * 0.8) {
          clearTimeout(wait);
          hand = null;
          return;
        }
        if (hypot(dx, dy) < (hand.corner || hand.rested ? 3 : 7)) {
          if (hand.corner || hand.rested) e.preventDefault();
          return;
        }
      }
      if (!e.cancelable) return drop();
      e.preventDefault();
      drag(t);
    },
    { passive: false },
  );
  for (const type of ['touchend', 'touchcancel'])
    button.addEventListener(type, () => {
      if (hand) {
        if (hand.on) drop();
        else {
          clearTimeout(wait);
          hand = null;
        }
      }
    });
  button.addEventListener('contextmenu', (e) => {
    if (hand) e.preventDefault();
  });
  button.addEventListener('click', () => {
    if (clicked) {
      clicked = false;
      return;
    }
    if (turning()) return;
    if (reducedMotion.matches) {
      if (mode === 'floor') {
        mode = 'stuck';
        rolled = lip;
        dir = REST;
        tell('Stuck back on.');
      } else {
        regripFloor();
        tell('The sticker fell off.');
      }
      shape();
      aim();
      return wake();
    }
    if (mode === 'floor' && side() === 0) {
      regrip(0, 0);
      free.v = [0, 0, 0];
      const rot = (Math.random() - 0.5) * 0.3 + 0.03;
      const h = home();
      back(h.x, h.y, rot);
      tell('Stuck back on.');
    } else if (mode === 'floor') {
      free.v = [0, -430, 0];
      free.down = false;
      free.age = 0;
      free.sway = Math.random() < 0.5 ? -1 : 1;
      free.turning = free.sway * 1.4;
      free.tipping = -5;
      mode = 'falling';
    } else if (mode === 'stuck') {
      mode = 'coming off';
      since = 0;
      hover = false;
    }
    lift();
    wake();
  });
  function regripFloor() {
    const h = home();
    Object.assign(free, {
      at: [clamp(h.x + 40 * s, room.left + WIDE * s * 0.54, room.right - WIDE * s * 0.54), m.Y + m.foot - 2, m.Z + deep_(0.1) + 34],
      g: [0, 0],
      flip: 0,
      bend: 0.0005,
      pitch: PI / 2,
      rot: 0.1,
      v: [0, 0, 0],
      down: true,
    });
    mode = 'floor';
  }

  return {
    sheet,
    under: under?.sheet,
    step,
    aim,
    size(shape_, bounds) {
      const was = m;
      m = shape_;
      room = bounds;
      s = look.size(m) / WIDE;
      if (!was || was.tall !== m.tall) spot = first();
      if (hand) hand = null;
      if (was && mode !== 'stuck') {
        if (['falling', 'held', 'floor'].includes(mode)) regripFloor();
        else {
          mode = 'stuck';
          rolled = lip;
          dir = REST;
        }
      }
      if (mode === 'stuck') {
        const h = clampSpot(spot.x * m.W, spot.y * m.H);
        spot.x = h.x / m.W;
        spot.y = h.y / m.H;
      }
      printed(look, Math.min(4.2, s * 1.35 * Math.min(3, devicePixelRatio || 1))).then((c) => {
        art.print(c);
        wake(true);
      });
      if (under) {
        const f = first(),
          h = clampSpot(f.x * m.W, f.y * m.H);
        under.size(m, s, { x: h.x / m.W, y: h.y / m.H, rot: f.rot }, () => wake(true));
      }
      shape();
      aim();
    },
    // In the air, and so in front of everything
    flying: () => ['held', 'falling', 'returning'].includes(mode),
    held: () => hand?.on ?? false,
    mode: () => mode,
  };
}
