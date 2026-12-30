// ─── Petals in spring, maple leaves in fall ───
//
// They come down the way the real ones do (photo-leaves-fall.js), through air that a cursor or a finger
// stirs and a gust crosses (photo-leaves-air.js). They pile up along the print's top edge, on each other
// and on the tape, and lie around the edges of the picture. From there:
//
//   a cursor moving past drags the air along, and what's near lifts and swirls in its wake
//   a quick swipe knocks them off; a slow one only pushes them along
//   a tap on a pile puffs it up, and it settles differently
//   a press on a falling one catches it: it hangs from the finger, and leaves with the throw's own speed
//   a press that stays winds the air into a slow eddy that draws them in
//   a shake of the print drops most of what's resting on it
//
// Rain soaks them: darker, glossy, heavy, flat, and stuck. Dry fall leaves curl. A hard frost rimes
// them. The weeks show too: buds' scales and a few pink petals, then full bloom, then the first small
// leaves; green and gold leaves, then scarlet, then brown ones, and the odd maple key spinning down.
//
// Drawn on the photo's own canvas by photo-season.js, in the print's own space: its top left is 0, 0.

import { WAYS, fall, keySeen, lieAs, seen, spinDown } from './photo-leaves-fall.js';
import { airOver, gusts } from './photo-leaves-air.js';
import { keySprite, leafSprites, leafletSprites, petalSprites, scaleSprites } from './season-art.js';

const AIR = 0; // falling, or thrown
const PILE = 1; // resting along the top edge
const FACE = 2; // lying on the print
const HAND = 3; // caught

export function photoLeaves(env, sprites) {
  const { kind, W, H, S, P, small, dpr, box, across, right, layer, ledge, face, edge, rnd, between, by, clamp, amount, phase, off, onWall, offWall, idle, fresh, caught } = env;
  const petals = kind === 'spring';
  const high = H + 2 * P;
  let t = 0;

  // ── What they look like ──
  // Blurring a shadow is slow on some computers, so each piece has its two drawn once: one for when it's
  // lying down, and a softer one for the air. `dim` is its own shape in one dark colour, laid over it for
  // the side that's turned from the light and for the wet; `shine` is the gloss of a wet one
  const [LYING, FLYING, DIM] = petals ? ['rgba(96,40,62,.26)', 'rgba(96,40,62,.14)', '#7a3550'] : ['rgba(48,28,12,.34)', 'rgba(48,28,12,.16)', '#2c1408'];
  function tinted(picture, size, paint) {
    const [c, x] = layer(2 * size, 2 * size);
    x.drawImage(picture, 0, 0, 2 * size, 2 * size);
    x.globalCompositeOperation = 'source-in';
    paint(x, size);
    x.fillRect(0, 0, 2 * size, 2 * size);
    return c;
  }
  function shaded(art) {
    const { picture, size } = art;
    const shade = (colour, blur) => {
      const z = size + 2 * blur * S;
      const [c, x] = layer(2 * z, 2 * z);
      x.shadowColor = colour;
      x.shadowBlur = blur * dpr * S;
      // Only the shadow lands here: the piece itself is drawn far off to the side
      x.shadowOffsetX = 1000 * dpr;
      x.drawImage(picture, z - size - 1000, z - size, 2 * size, 2 * size);
      return { picture: c, size: z };
    };
    const flat = (x) => { x.fillStyle = DIM; };
    const gloss = (x, z) => {
      const band = x.createLinearGradient(z * 0.2, 0, z * 1.5, z * 1.6);
      for (const [at, a] of [[0, 0], [0.2, 0.5], [0.34, 0.06], [0.52, 0], [0.68, 0.32], [0.8, 0]]) band.addColorStop(at, `rgba(255,255,255,${a})`);
      x.fillStyle = band;
    };
    const o = { ...art, lying: shade(LYING, 2.4), flying: shade(FLYING, 5), dim: tinted(picture, size, flat), shine: tinted(picture, size, gloss), name: art.way, way: WAYS[art.way] };
    if (art.curled) o.curled = { ...art.curled, size, dim: tinted(art.curled.picture, size, flat) };
    return o;
  }
  const scale = S * (small ? (petals ? 1.5 : 1.2) : petals ? 1.12 : 1);
  // What there is to fall, and how much of each: [art, share]
  const early = clamp(1 - phase / 0.26);
  const late = clamp((phase - 0.6) / 0.3);
  // Both prints share the same air. Draw the leaves and their shadows just once.
  if (sprites?.kind !== kind || sprites.phase !== phase) {
    const kinds = [];
    if (petals) {
      for (const a of petalSprites(layer, scale, phase)) kinds.push([shaded(a), 1]);
      if (early > 0.05) for (const a of scaleSprites(layer, scale * 1.15)) kinds.push([shaded(a), early * 5]);
      if (late > 0.05) for (const a of leafletSprites(layer, scale)) kinds.push([shaded(a), late * 1.6]);
    } else {
      for (const a of leafSprites(layer, scale, phase)) kinds.push([shaded(a), 1]);
    }
    sprites = { kind, phase, kinds, key: petals ? null : shaded(keySprite(layer, scale)) };
  }
  const { kinds, key } = sprites;
  const shares = kinds.reduce((sum, [, n]) => sum + n, 0);
  function any() {
    let k = rnd() * shares;
    for (const [a, n] of kinds) if ((k -= n) <= 0) return a;
    return kinds[0][0];
  }

  // ── The weather they're in ──
  let damp = 0; // how wet everything is, 0 to 1
  let rime = 0; // frost
  let warm = 0.5; // 0 at 40 degrees, 1 at 80: dry air curls a fallen leaf
  let blow = 0; // the steady wind, in the print's own pixels a second
  let side = 1; // which way gusts go: 1 is to the right
  const gust = gusts(1);
  const air = airOver(-P, -P, across, high, small ? 9 : 15);
  const around = [0, 0]; // the air's speed somewhere, as airAt() leaves it
  function weather(dt) {
    const sky = env.sky();
    const push = env.push();
    damp += ((sky ? sky.wet : 0) - damp) * Math.min(1, dt / (sky && sky.wet > damp ? 5 : 40));
    rime += ((sky ? sky.frost : 0) - rime) * Math.min(1, dt / 8);
    warm = sky ? clamp((sky.f - 40) / 40) : 0.5;
    blow = push * 40 * S;
    side = Math.abs(push) > 0.04 ? Math.sign(push) : sky ? Math.sign(sky.dir) || 1 : 1;
    gust.step(dt, sky ? sky.gust : 0);
  }
  // The wind and the stirred air together, at a place
  function airAt(x, y) {
    air.at(x, y, around);
    const g = gust.level(clamp(side > 0 ? (x + P) / across : 1 - (x + P) / across));
    if (g > 0.01 || blow) {
      // A gust isn't even: it comes in streaks, and it lifts as it arrives
      const streak = 0.78 + 0.22 * Math.sin(y * 0.031 / S + t * 1.7) * Math.sin(x * 0.012 / S - t * 0.9 * side);
      const speed = 150 * S * g ** 1.5 * streak;
      around[0] += blow + side * speed;
      around[1] -= speed * (0.1 + 0.16 * Math.sin(x * 0.045 / S - t * 2.6 * side));
    }
    return around;
  }

  // ── Where they rest ──
  const pile = []; // along the top edge, bottom first
  const lying = []; // on the print
  let flying = []; // in the air
  const N = Math.ceil(W) + 1;
  const top = new Float32Array(N); // how high the pile stands over the print's edge at each pixel along it
  const [cache, cacheX] = layer(across, high);
  let cacheStale = true;
  // Pieces that have just come to rest join the kept picture together a moment later, not one repaint each
  let joinAt = -1;
  let cachedDamp = 0;
  const reach = (q) => q.art.size * q.size * 0.5; // half of what it covers
  // The pile's surface under a piece at x: the highest thing it would touch
  function under(x, half) {
    let most = -1e3;
    for (let k = Math.max(0, Math.round(x - half * 0.7)); k <= Math.min(N - 1, Math.round(x + half * 0.7)); k++) if (top[k] > most) most = top[k];
    return most;
  }
  const levelAt = (x) => (x < 0 || x > N - 1 ? -1e3 : top[Math.round(x)]);
  // Where a piece's middle would be if it came to rest at x
  const restOn = (x, q) => -Math.max(0, under(x, reach(q))) + 1.5 * S - q.art.thick * S * q.size * 0.5;
  // Sets a piece down on what's there. It slides off anything too steep, a step at a time, and off the
  // ends. false when it has nowhere to stay
  function setDown(q) {
    const half = reach(q);
    const thick = q.art.thick * S * q.size;
    for (let tries = 0; tries < 9; tries++) {
      if (q.tx < 1 || q.tx > W - 1) return false;
      const [l, r] = [levelAt(q.tx - half * 0.8), levelAt(q.tx + half * 0.8)];
      const steep = Math.max(thick * 2.4, half * 0.85);
      // Over the print's corner it hangs; anywhere else a drop that big tips it off
      if (l > -900 && r > -900 && Math.abs(l - r) > steep) { q.tx += (l > r ? 1 : -1) * half * 0.55; continue; }
      break;
    }
    if (q.tx < 1 || q.tx > W - 1) return false;
    const base = Math.max(0, under(q.tx, half));
    q.ty = -base + 1.5 * S - thick * 0.5; // a little over the front of the edge, as restOn() has it
    q.base = base;
    for (let k = Math.max(0, Math.round(q.tx - half)); k <= Math.min(N - 1, Math.round(q.tx + half)); k++) {
      const d = (k - q.tx) / half;
      top[k] = Math.max(top[k], base + thick * (1 - d * d * 0.7));
    }
    return true;
  }
  // The whole pile again from the bottom, after something left it: what was resting on that comes down
  function restack() {
    for (let k = 0; k < N; k++) top[k] = -ledge(k);
    for (let i = 0; i < pile.length; i++) {
      const q = pile[i];
      const [x0, y0] = [q.tx, q.ty];
      if (!setDown(q)) { pile.splice(i--, 1); slipOff(q); continue; }
      if (Math.abs(q.tx - x0) > 0.5 || Math.abs(q.ty - y0) > 0.5) wake(q, 0.6);
    }
    // Buried ones are out of the wind
    for (const q of pile) q.buried = levelAt(q.tx) - q.base > q.art.thick * S * q.size * 2.2;
  }
  function slipOff(q) {
    takeOff(q);
    q.vx = (q.x < W / 2 ? -1 : 1) * between(8, 22);
    q.vy = between(4, 14);
    q.haste = 1.6;
    q.near = false;
    freeSlot(q);
  }
  // Around the picture's edges, where a piece can lie: thick in the corners, thin along the sides, and
  // clear of the face and the signature. In the units of a print 272 wide
  const foot = (box.y + box.h) / S;
  function shelf(x, y) {
    const [u, v] = [x / S, y / S];
    if (u < 5 || u > 267 || v < 6 || v > H / S - 5 || face(x, y) < 0.999) return false;
    if (v > foot - 18 && u < 106) return true;
    if (v < 112 && (u < 54 || u > 218)) return true;
    return (u < 21 || u > 252) && v < foot - 40;
  }

  // ── Places kept for them ──
  // The picture is composed: so many along the top, so many at the foot. A slot is one place in that
  // composition. When its piece is gone for good, another comes down for it
  const slots = [];
  function freeSlot(q) {
    if (!q.slot) return;
    q.slot.q = null;
    q.slot.off = t;
    q.slot = null;
  }
  function piece(art, size, o) {
    const curl = !!art.curled && !o?.flat && rnd() < (1 - damp) * (0.16 + 0.5 * late) * (0.5 + 0.7 * warm);
    return {
      art, size, curl, mode: AIR, x: 0, y: 0, vx: 0, vy: 0, vz: 0, th: 0, om: 0, az: 0, psi: 0, yaw: between(-0.35, 0.35), spin: between(-0.5, 0.5),
      a: 0, sq: 1, side: 1, tx: 0, ty: 0, sv: 0, base: 0, buried: false, way: art.way, turn: between(0, 6.28), rev: 0,
      m: new Float32Array(6), from: new Float32Array(6), mix: 1, mixFor: 0.25, alpha: 1, fade: 0, up: 1, free: 1, depth: 1, haste: 1, near: false, slot: null, home: null, stick: 0,
      grip: 0.62 + 1.1 * rnd() ** 1.3, soak: between(0.8, 1), loose: 0, touched: -9, live: 0, shiver: 0, p: between(0, 6.28), born: t, ...o,
    };
  }
  // A place: on the top edge when y is null (then it goes wherever the pile puts it), or lying at x, y
  function place(x, y, o = {}) {
    const art = o.art ?? any();
    const slot = { x: x * S, y: y === null ? null : y * S, art, size: o.size ?? 1, a: o.a ?? between(0, 6.28), sq: o.sq ?? between(0.62, 1), q: null, off: -99 };
    slots.push(slot);
    return slot;
  }
  function fill(slot) {
    const q = piece(slot.art, slot.size, { a: slot.a, sq: slot.sq, side: rnd() < (petals ? 0.3 : 0.1) ? -1 : 1, slot, up: 0, near: true });
    slot.q = q;
    q.x = q.tx = slot.x;
    if (slot.y === null) {
      q.mode = PILE;
      if (!setDown(q)) { slot.q = null; return; }
      q.x = q.tx;
      q.y = q.ty;
      pile.push(q);
    } else {
      q.mode = FACE;
      q.y = q.ty = slot.y;
      lying.push(q);
    }
  }
  function spring() {
    // Heaped along the top, more towards the left, a few on the tape
    const heap = Math.round(small ? by(20, 34) : by(44, 84));
    for (let i = 0; i < heap; i++) {
      const left = rnd() < 0.62;
      place(left ? 4 + 92 * rnd() ** 1.35 : 268 - 78 * rnd() ** 1.2, null, { sq: between(0.58, 0.95), size: between(0.78, 1.12) });
    }
    for (let i = 0; i < (small ? 2 : by(4, 8)); i++) place(between(86, 184), null, { sq: between(0.5, 0.8) });
    // Blown into the corners and along the sides of the picture, and heaped at its foot
    scatter(Math.round(small ? by(15, 28) : by(36, 74)), 0.74, 1.12);
  }
  function scatter(n, from, to) {
    for (let i = 0; i < n; i++) {
      const at = rnd();
      const far = rnd() ** 1.7;
      const inn = rnd() ** 1.6;
      let x;
      let y;
      if (at < 0.46) [x, y] = [10 + 92 * far, foot + 24 - 40 * inn * (1 - far * 0.6)]; // the foot, on the left
      else if (at < 0.64) [x, y] = [12 + 40 * inn * (1 - far * 0.5), 14 + 90 * far]; // top left
      else if (at < 0.82) [x, y] = [260 - 40 * inn * (1 - far * 0.5), 14 + 96 * far]; // top right
      else if (at < 0.91) [x, y] = [13 + 7 * inn, between(100, foot - 40)];
      else [x, y] = [260 - 7 * inn, between(100, foot - 60)];
      place(x, y, { size: between(from, to) });
    }
  }
  function autumn() {
    const art = kinds.map(([a]) => a);
    // Placed by hand, the ones that matter most first
    const spots = [[30, null, -0.62, 0, 0.86], [58, null, 1.9, 2, 0.8], [238, null, 0.5, 1, 0.84], [24, 340, 0.9, 4, 0.95], [259, null, 2.6, 4, 0.8], [78, null, -2.5, 3, 0.66], [47, 353, -0.5, 3, 0.92]];
    for (const [x, y, a, i, sq] of spots) place(x + between(-3, 3), y, { a: a + between(-0.3, 0.3), sq, art: art[i] });
    for (let i = 0; i < (small ? by(4, 9) : by(9, 20)); i++) place(rnd() < 0.6 ? between(6, 96) : between(192, 268), null, { sq: between(0.6, 0.95), size: between(0.62, 1) });
    if (!small) place(between(110, 160), null, { sq: 0.66, size: 0.7 });
    scatter(Math.round(small ? by(7, 14) : by(12, 28)), 0.6, 1.02);
    // One key that came down earlier, on the print's edge
    if (phase > 0.2 && phase < 0.9 && !small) place(between(150, 200), null, { art: key, sq: 0.8, size: 0.9 });
  }

  // ── Into the air and out of it ──
  const copy = (to, m) => { for (let i = 0; i < 6; i++) to[i] = m[i]; };
  // How a resting piece is seen: turned by a, squashed by how it lies, underside up when side is -1
  function lain(q, m, turn = 0) {
    const [c, s] = [Math.cos(q.a + turn), Math.sin(q.a + turn)];
    m[0] = c;
    m[1] = s;
    m[2] = -s * q.sq * q.side;
    m[3] = c * q.sq * q.side;
    m[4] = q.side;
    m[5] = 1;
    return m;
  }
  function wake(q, secs) {
    if (q.kept) { q.kept = false; cacheStale = true; }
    q.live = Math.max(q.live, secs);
  }
  // From a place on the print to one on the wall. While the print hangs, a piece that has just left it, or is
  // nearly down, still goes by the print; free is how far it has gone over to the wall, 0 to 1
  function drawnAt(q) {
    if (off() || q.free >= 1) return [q.x, q.y];
    const p = onWall(q.x, q.y);
    return [p[0] + (q.x - p[0]) * q.free, p[1] + (q.y - p[1]) * q.free];
  }
  function loosen(q) {
    if (q.free < 1) { const p = onWall(q.x, q.y); q.x = p[0] + (q.x - p[0]) * q.free; q.y = p[1] + (q.y - p[1]) * q.free; }
    q.free = 1;
  }
  // The print was taken down. What stood along its top edge is left in the air, and so is some of the rest
  function unhung() {
    for (const q of flying) { loosen(q); q.home = null; q.near = false; q.stick = 0; freeSlot(q); }
    for (const list of [pile, lying]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i];
        if (q.mode === FACE && rnd() < 0.55 + 0.4 * damp * q.soak) continue;
        takeOff(q);
        // The rush of air behind the print draws them down after it, some at once and some a moment later
        q.vx = between(-34, 34);
        q.vy = between(12, 120) * rnd();
        q.haste = between(2.2, 4.4);
        q.near = false;
        freeSlot(q);
      }
    }
    restack();
  }
  // A resting piece leaves its place. Its flight starts out looking the way it lay
  function takeOff(q) {
    const from = q.mode === PILE ? pile : lying;
    const i = from.indexOf(q);
    if (i >= 0) from.splice(i, 1);
    const wasPile = q.mode === PILE;
    lain(q, q.from);
    q.mix = 0;
    q.mixFor = 0.3;
    q.mode = AIR;
    q.free = 0;
    if (off()) loosen(q);
    lieAs(q, q.a, q.sq, q.side);
    q.om = between(-1.6, 1.6);
    q.vz = 0;
    q.live = 0;
    q.up = 0;
    q.home = null;
    q.stick = 0;
    q.alpha = 1;
    q.fade = 0;
    flying.push(q);
    if (q.kept) { q.kept = false; cacheStale = true; }
    if (wasPile) restack();
  }
  // A flying piece comes to rest. It turns from how it flew to how it lies over a moment
  const turned = (q, m) => (q.art.name === 'key' ? keySeen(q, m) : seen(q, m));
  function land(q, onPile) {
    copy(q.from, turned(q, q.m));
    q.mix = 0;
    q.mixFor = 0.32;
    q.a = Math.atan2(q.m[1], q.m[0]);
    q.side = q.m[4];
    q.sq = damp > 0.5 ? between(0.86, 1) : between(0.6, 0.96);
    q.loose = 0;
    q.home = null;
    q.near = true;
    q.sv = Math.max(0, q.vy * S * 0.4);
    if (onPile) {
      q.tx = q.x;
      if (!setDown(q)) { q.vx = (q.x < W / 2 ? -1 : 1) * 14; q.near = false; freeSlot(q); return false; }
      q.mode = PILE;
      pile.push(q);
      for (const o of pile) o.buried = levelAt(o.tx) - o.base > o.art.thick * S * o.size * 2.2;
    } else {
      q.tx = q.x;
      q.ty = q.y;
      q.mode = FACE;
      lying.push(q);
    }
    wake(q, 0.5);
    return true;
  }

  // ── More to come ──
  // How many are falling at once (around a small print, by the room there is), and how long one takes
  const most = petals ? (small ? P * by(0.13, 0.24) : by(16, 34)) : small ? P * by(0.07, 0.12) : by(8, 17);
  const SECS = petals ? 24 : 18;
  let due = 0;
  let keyDue = between(20, 70);
  // How fast the wind is carrying things across at this moment, in the print's pixels a second
  const drift = () => blow + side * 60 * S * gust.now;
  function launch(q, x, y) {
    q.x = x;
    q.y = y;
    q.th = between(-1.2, 1.2);
    q.az = between(0, 6.28);
    q.psi = between(0, 6.28);
    q.om = between(-1.5, 1.5);
    q.vy = between(18, 34);
    q.vx = drift() / S;
    q.mix = 1;
    q.free = 1;
    flying.push(q);
    return q;
  }
  function moreToCome(dt) {
    if (idle()) return; // they're coming down past the other photo
    // In still air everything comes in over the top. In a wind most of it comes in from the windward
    // side, and more of it, because it's across and gone so much sooner
    const w = drift();
    const overTop = 30 * S * (across + 60);
    const fromSide = Math.abs(w) * high * 0.75;
    due += (dt * most * (0.5 + 0.5 * amount) * (1 + fromSide / overTop)) / SECS;
    for (; due > 1; due--) {
      // Far ones are small and slow, near ones big
      const near = rnd();
      const q = piece(any(), petals ? 0.55 + 0.6 * near : 0.55 + 0.45 * near, { depth: 0.72 + 0.4 * near });
      if (rnd() < fromSide / (fromSide + overTop)) launch(q, w > 0 ? -P - 14 : W + right + 14, between(-P, H * 0.7));
      else launch(q, between(-P - 30, W + P + 30) - clamp(w * 3, -90, 90), -P - 12);
    }
    if (key && (keyDue -= dt * (0.4 + 0.6 * amount)) < 0 && phase > 0.12) {
      keyDue = between(45, 110);
      launch(piece(key, between(0.85, 1.05)), between(-P * 0.5, W + P * 0.5) - clamp(w * 4, -120, 120), -P - 12);
    }
    // One at a time for the places that stand empty
    let free = 0;
    for (const slot of slots) if (!slot.q && t - slot.off > 2) free++;
    if (off() || !free || rnd() > dt * (petals ? 4 : 2.4) * (fresh ? 0.4 : 1) * (0.5 + Math.min(1.5, free / 12))) return;
    let pick = Math.floor(rnd() * free);
    for (const slot of slots) {
      if (slot.q || t - slot.off <= 2 || pick-- > 0) continue;
      const q = piece(slot.art, slot.size, { slot, near: true, home: slot });
      slot.q = q;
      launch(q, slot.x + between(-34, 34) * S - w * 2.4, -P - 10);
      return;
    }
  }

  // ── A finger in it ──
  let hand = null; // { q, x, y, vx, vy }: the piece that's caught, where the finger is and how fast it's going
  let eddy = null; // { x, y, turn, strength, until }
  const HOMING = 34; // from this far above its place, a piece is brought in to land on it

  // One piece through one step. true once it's done with.
  // Everything here drifts in slow motion, which is right for a photo and wrong for a leaf that was just
  // hit: that one moves at something like its real pace (haste) and eases back into the drift
  function fly(q, real) {
    const dt = real * q.haste;
    if (q.haste > 1) q.haste = Math.max(1, q.haste - (q.haste - 0.9) * real * 0.9);
    const k = S * q.depth;
    const here = airAt(q.x, q.y);
    let ax = here[0] / k;
    let ay = here[1] / k;
    const heavy = 1 + 1.3 * damp * q.soak;
    if (q.mix < 1) q.mix = Math.min(1, q.mix + real / q.mixFor);
    if (q.up < 1) q.up = Math.min(1, q.up + real * 2.2);
    if (q.mode === HAND) {
      // It hangs from the finger and swings behind it
      const pull = 1 - Math.exp(-dt * 26);
      q.x += (hand.x - q.x) * pull;
      q.y += (hand.y - q.y) * pull;
      q.sv += ((clamp(hand.vx * 0.0026, -1.1, 1.1) - q.a + q.a0) * 60 - q.sv * 7) * dt;
      q.a += q.sv * dt;
      hand.vx *= Math.exp(-dt * 9);
      hand.vy *= Math.exp(-dt * 9);
      return false;
    }
    if (eddy) {
      // An eddy draws air in along the print and sends it up its middle. What's in it is carried to a ring
      // part of the way out, where the pull in and the fling out are even, and held up there as it goes round
      const dx = eddy.x - q.x;
      const dy = eddy.y - q.y;
      const d = Math.sqrt(dx * dx + dy * dy) + 1;
      const far = clamp(1.7 - d / (88 * S));
      const pullIn = eddy.strength * 78 * clamp((d - 34 * S) / (38 * S), -0.7, 1) * far;
      ax += (dx / d) * pullIn;
      ay += (dy / d) * pullIn - eddy.strength * 38 * far;
    }
    const home = q.home;
    let goal = 0;
    if (home) {
      // Carried towards its place as if by a breath of air, more surely the nearer it gets
      goal = home.y === null ? restOn(home.x, q) : home.y;
      const left = goal - q.y;
      const secs = Math.max(0.7, left / (30 * S));
      ax += clamp((home.x - q.x) / secs / k - q.vx * 0.2, -46, 46) * clamp(1.4 - left / (H * 0.9), 0.35, 1);
    }
    if (q.art.name === 'key') spinDown(q, dt, ax, ay);
    else fall(q, dt, ax, ay, heavy);
    const y0 = q.y;
    q.x += q.vx * k * dt;
    q.y += q.vy * k * dt;
    if (home) {
      const left = goal - q.y;
      if (left < HOMING * S) {
        // The last of the way down it's set down gently where it belongs
        const close = clamp(1 - left / (HOMING * S));
        q.x += (home.x - q.x) * Math.min(1, dt * (1 + 7 * close));
        q.y -= q.vy * k * dt * 0.55 * close;
        q.om *= Math.exp(-dt * 3 * close);
        q.up = Math.min(q.up, 1 - close);
        if (left <= 0.5) { if (land(q, home.y === null)) return true; }
      }
    } else if (!q.near && q.mode === AIR && caught(q)) {
      return true;
    } else if (q.near) {
      // Whatever comes down on the top edge stays on it
      if (q.vy > 0 && q.x > 2 && q.x < W - 2) {
        const surface = restOn(q.x, q);
        if (y0 <= surface + 4 * S && q.y >= surface - 1) { q.y = Math.min(q.y, surface); if (land(q, true)) return true; }
      }
      // And one that was only tossed settles back on the print, if it's over a place where things lie
      if (q.stick > 0 && (q.stick -= real) <= 0) {
        if (shelf(q.x, q.y)) { if (land(q, false)) return true; } else { q.near = false; freeSlot(q); }
      }
    }
    if (q.fade) { q.alpha -= real * q.fade; if (q.alpha <= 0) { freeSlot(q); return true; } }
    if (q.y < high - P + 20 && q.y > -P - 60 && q.x > -P - 60 && q.x < W + right + 60) return false;
    freeSlot(q);
    return true;
  }

  // What each kind takes to shift: the air's speed in pixels a second on a print 272 wide
  const HOLD = { petal: 84, crumb: 90, leaflet: 116, leaf: 150, key: 120 };
  const holdOf = (q) => HOLD[q.art.name] * q.grip * (1 + 3.2 * damp * q.soak + 1.2 * rime) * (q.mode === FACE ? 1.5 : 1) * (q.buried ? 1.8 : 1);
  // The air over the resting ones: enough of it and they shiver, more and they go
  function windOver(list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      const here = airAt(q.x, q.y);
      const speed = Math.hypot(here[0], here[1]) / S;
      const hold = holdOf(q);
      if (speed < hold * 0.42) continue;
      if (speed < hold) { q.shiver = (speed / hold - 0.42) / 0.58; wake(q, 0.35); continue; }
      const [vx, vy] = [here[0] / S, here[1] / S];
      takeOff(q);
      q.vx = vx * between(0.45, 0.7);
      q.vy = vy * between(0.3, 0.6) - between(14, 46);
      q.om = between(-4, 4);
      q.haste = 1.8;
      // A light lift lets it come down again close by. A hard one carries it off
      q.near = speed < hold * 1.7;
      q.stick = q.near ? between(0.5, 1.1) : 0;
      if (!q.near) freeSlot(q);
    }
  }
  function settle(q, dt) {
    q.live -= dt;
    if (q.mix < 1) q.mix = Math.min(1, q.mix + dt / q.mixFor);
    if (q.up > 0) q.up = Math.max(0, q.up - dt * 4);
    q.shiver *= Math.exp(-dt * 5);
    q.x += (q.tx - q.x) * Math.min(1, dt * 7);
    if (q.y < q.ty) { q.sv += 420 * S * dt; q.y = Math.min(q.ty, q.y + q.sv * dt); q.live = Math.max(q.live, 0.1); } else { q.y += (q.ty - q.y) * Math.min(1, dt * 12); q.sv = 0; }
    if (q.live <= 0) { q.live = 0; q.x = q.tx; q.y = q.ty; }
  }

  function one(dt) {
    t += dt;
    weather(dt);
    moreToCome(dt);
    air.step(dt);
    if (eddy && t > eddy.until) { eddy.strength -= dt * 1.4; if (eddy.strength <= 0) eddy = null; }
    let kept = 0;
    for (let i = 0; i < flying.length; i++) { const q = flying[i]; if (!fly(q, dt)) flying[kept++] = q; }
    flying.length = kept;
    for (const q of pile) if (q.live > 0) settle(q, dt);
    for (const q of lying) if (q.live > 0) settle(q, dt);
    if (!off() && (air.awake || gust.now > 0.1 || Math.abs(blow) > 22 * S)) { windOver(pile); windOver(lying); }
    if (Math.abs(damp - cachedDamp) > 0.05) cacheStale = true;
    // With too many in the air, the oldest that are only passing fade out
    if (flying.length > most + 64) for (const q of flying) if (!q.near && !q.fade && q.mode === AIR) { q.fade = 1.5; break; }
  }
  function step(dt) {
    if (dt > 0.036) { one(dt / 2); one(dt / 2); } else one(dt);
  }

  // ── The picture ──
  const M = new Float32Array(6);
  // What put() draws with: the canvas, the piece's turn and its place
  let pen = null;
  let [pa, pb, pc, pd, px, py] = [1, 0, 0, 1, 0, 0];
  function put(picture, size, dx, dy, opacity) {
    if (opacity < 0.035) return;
    pen.globalAlpha = opacity;
    pen.setTransform(pa, pb, pc, pd, px + dx * dpr, py + dy * dpr);
    pen.drawImage(picture, -size, -size, 2 * size, 2 * size);
  }
  function show(g, q, alpha) {
    const inAir = q.mode === AIR;
    // How it's turned: flying, lying, in the hand, or part way from one to the other
    if (inAir) turned(q, M); else lain(q, M, q.mode === HAND ? 0 : Math.sin(t * 17 + q.p) * 0.07 * q.shiver);
    if (q.mix < 1) {
      const k = q.mix * q.mix * (3 - 2 * q.mix);
      for (let i = 0; i < 4; i++) M[i] = q.from[i] + (M[i] - q.from[i]) * k;
      if (k < 0.5) M[4] = q.from[4];
      M[5] = q.from[5] + (M[5] - q.from[5]) * k;
    }
    const z = q.art.size * q.size * (inAir || q.mode === HAND ? 0.86 + 0.14 * q.depth : 1);
    pen = g;
    pa = M[0] * dpr;
    pb = M[1] * dpr;
    pc = M[2] * dpr;
    pd = M[3] * dpr;
    px = (q.x + P) * dpr;
    py = (q.y + P) * dpr;
    // The shadow falls straight down whichever way the piece is turned: close and sharp when it lies,
    // further off and soft when it's out in the air. Black on black shows nothing, so that's left out
    const up = q.up;
    if (!dark || (q.x > -4 && q.x < W + 4 && q.y > -8 && q.y < H + 4)) {
      const grow = z / q.art.size;
      if (up < 0.98) put(q.art.lying.picture, q.art.lying.size * grow, 0.5 * S, 1.6 * S, alpha * (1 - up));
      if (up > 0.02) put(q.art.flying.picture, q.art.flying.size * grow, 0.5 * S, (1.6 + 3.4 * up * q.depth) * S, alpha * up);
    }
    const look = q.curl ? q.art.curled : q.art;
    put(M[4] < 0 && look.under ? look.under : look.picture, z, 0, 0, alpha);
    const wet = damp * q.soak;
    put(look.dim, z, 0, 0, alpha * Math.min(0.6, (1 - M[5]) * (petals ? 0.16 : 0.3) + wet * (petals ? 0.2 : 0.3)));
    if (wet > 0.08 && !q.curl) put(q.art.shine, z, 0, 0, alpha * wet * (0.5 + 0.5 * M[5]));
    if (rime > 0.08 && !inAir && frost) put(frost.get(look), z, 0, 0, alpha * rime);
  }
  // Rime: a hard frost leaves white along the edges of whatever is lying out. Made the first time it's wanted
  const frost = petals ? null : {
    made: new Map(),
    get(look) {
      let c = this.made.get(look);
      if (c) return c;
      const size = look.size;
      const [canvas, x] = layer(2 * size, 2 * size);
      x.drawImage(look.picture, 0, 0, 2 * size, 2 * size);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#f4f9ff';
      x.fillRect(0, 0, 2 * size, 2 * size);
      // Thinned towards the middle, so it's a rim, and broken into crystals
      x.globalCompositeOperation = 'destination-out';
      const middle = x.createRadialGradient(size, size, 0, size, size, size * 0.82);
      middle.addColorStop(0, 'rgba(0,0,0,.95)');
      middle.addColorStop(0.3, 'rgba(0,0,0,.82)');
      middle.addColorStop(0.74, 'rgba(0,0,0,.08)');
      middle.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = middle;
      x.fillRect(0, 0, 2 * size, 2 * size);
      let s = 77;
      x.fillStyle = '#000';
      for (let i = 0; i < size * size * 0.5; i++) { s = (s * 16807) % 2147483647; const u = (s % 4096) / 4096; s = (s * 16807) % 2147483647; x.globalAlpha = 0.5; x.fillRect(u * 2 * size, ((s % 4096) / 4096) * 2 * size, 0.7, 0.7); }
      this.made.set(look, c = canvas);
      return c;
    },
  };
  let dark = false;
  function paintCache() {
    cacheX.setTransform(dpr, 0, 0, dpr, 0, 0);
    cacheX.clearRect(0, 0, across, high);
    for (const q of lying) if ((q.kept = q.live <= 0)) show(cacheX, q, 1);
    for (const q of pile) if ((q.kept = q.live <= 0)) show(cacheX, q, 1);
    cacheStale = false;
    joinAt = -1;
    cachedDamp = damp;
  }
  function draw(g, a) {
    if (dark !== env.dark()) { dark = env.dark(); cacheStale = true; }
    if (cacheStale || (joinAt >= 0 && t >= joinAt)) paintCache();
    g.globalAlpha = 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.drawImage(cache, 0, 0, across, high);
    let waiting = false;
    for (const q of lying) if (!q.kept) { show(g, q, 1); waiting ||= q.live <= 0; }
    for (const q of pile) if (!q.kept) { show(g, q, 1); waiting ||= q.live <= 0; }
    if (waiting && joinAt < 0) joinAt = t + 0.3;
    // The print can swing, and what's in the air doesn't swing with it. A piece that was just knocked off, or
    // is nearly down, goes over from one to the other bit by bit
    const away = off();
    for (const q of flying) {
      q.free += ((q.home || q.mode === HAND ? 0 : 1) - q.free) * 0.08;
      if (q.free > 0.995 || away) q.free = 1;
      const [x, y] = [q.x, q.y];
      [q.x, q.y] = drawnAt(q);
      // Faint in front of the face, and gone before the canvas ends. One on its way to a place by the
      // face still has to be seen arriving
      const clear = q.mode === HAND ? Math.max(0.55, face(q.x, q.y)) : q.home || q.near ? Math.max(0.3, face(q.x, q.y)) : face(q.x, q.y);
      show(a, q, q.alpha * edge(q.x, q.y) * Math.min(clear, env.overPrint(q.x, q.y)));
      q.x = x;
      q.y = y;
    }
    // The rain and the snow are drawn after them
    for (const c of [g, a]) {
      c.globalAlpha = 1;
      c.setTransform(dpr, 0, 0, dpr, P * dpr, P * dpr);
    }
  }

  // ── The brush ──
  const touch = small ? 15 : 21;
  // How far a place is from the line the pointer just drew
  function fromStroke(x, y, a, b) {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const along = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1));
    return Math.hypot(x - a.x - dx * along, y - a.y - dy * along);
  }
  function knock(q, vx, vy) {
    takeOff(q);
    q.vx = (vx * between(0.1, 0.26) + between(-18, 18)) / S;
    q.vy = (vy * between(0.14, 0.3) + between(-34, 4)) / S;
    q.om = between(-7, 7) * (1 - 0.6 * damp);
    q.spin = between(-1.6, 1.6);
    q.haste = 2.6;
    q.near = false;
    freeSlot(q);
  }
  function strokeOver(list, from, now, vx, vy, secs) {
    const speed = Math.hypot(vx, vy);
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      if (fromStroke(q.x, q.y, from, now) > touch + q.art.size * q.size * 0.3) continue;
      if (env.still()) { takeOff(q); flying.pop(); freeSlot(q); continue; }
      const wet = damp * q.soak;
      if (speed >= 140 * S ** 0.5) {
        // Dry, one pass takes it. Soaked or frozen on, it smears along and takes a few
        if (t - q.touched > 0.25) { q.touched = t; q.loose += 1 - 0.72 * wet - 0.4 * rime * (1 - wet); }
        if (q.loose >= 0.999) { knock(q, vx, vy); continue; }
        q.tx += clamp(vx * 0.006, -4, 4) * S;
        if (q.mode === FACE) q.ty += clamp(vy * 0.006, -4, 4) * S;
        q.a += clamp(vx * 0.0004, -0.3, 0.3);
        wake(q, 0.4);
        continue;
      }
      // A slow touch only pushes it along, until it has gone far enough to come away
      q.tx += vx * secs * 0.5;
      q.a += vx * 0.0006;
      q.nudged = (q.nudged ?? 0) + Math.abs(vx * secs * 0.5);
      wake(q, 0.3);
      if (q.nudged > 10 * S) { q.nudged = 0; knock(q, vx, vy); } else if (q.mode === PILE) q.restack = true;
    }
  }
  function brush(now, from, vx, vy, secs) {
    if (hand) {
      hand.x = now.x;
      hand.y = now.y;
      hand.vx += (vx - hand.vx) * 0.5;
      hand.vy += (vy - hand.vy) * 0.5;
    }
    if (!env.still()) {
      // The air goes along with whatever moves through it, a little way to each side
      const speed = Math.hypot(vx, vy);
      const steps = Math.max(1, Math.min(6, Math.ceil(Math.hypot(now.x - from.x, now.y - from.y) / (small ? 9 : 15))));
      const grip = clamp(speed / 500, 0.12, 0.62) / Math.sqrt(steps);
      for (let i = 1; i <= steps; i++) air.drag(from.x + ((now.x - from.x) * i) / steps, from.y + ((now.y - from.y) * i) / steps, vx * 0.4, vy * 0.4, (small ? 20 : 30), grip);
    }
    if (hand || off()) return;
    strokeOver(pile, from, now, vx, vy, secs);
    strokeOver(lying, from, now, vx, vy, secs);
    let again = false;
    for (const q of pile) if (q.restack) { q.restack = false; again = true; }
    if (again) restack();
    if (env.still()) cacheStale = true;
  }

  // ── Taps, holds and shakes ──
  // A press on a falling piece catches it. true when it did
  function press(p) {
    if (env.still()) return false;
    let best = null;
    let nearest = Math.max(20, 30 * S);
    for (const q of flying) {
      if (q.mode !== AIR) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y) - q.art.size * q.size * 0.4;
      if (d < nearest) { nearest = d; best = q; }
    }
    if (!best) return false;
    const q = best;
    copy(q.from, turned(q, q.m));
    q.mix = 0;
    q.mixFor = 0.16;
    q.mode = HAND;
    q.a = q.a0 = Math.atan2(q.m[1], q.m[0]);
    q.side = q.m[4];
    q.sq = 0.94;
    q.sv = 0;
    q.home = null;
    freeSlot(q);
    hand = { q, x: p.x, y: p.y, vx: 0, vy: 0, since: t };
    // On top of the rest
    flying.splice(flying.indexOf(q), 1);
    flying.push(q);
    return true;
  }
  // The finger lets go, and the piece leaves at the speed the hand was going
  function lift() {
    if (!hand) return;
    const q = hand.q;
    lain(q, q.from);
    q.mix = 0;
    q.mixFor = 0.3;
    q.mode = AIR;
    lieAs(q, q.a, q.sq, q.side);
    q.om = clamp(q.sv, -5, 5) + between(-1, 1);
    q.vx = clamp(hand.vx, -700, 700) / S;
    q.vy = clamp(hand.vy, -700, 700) / S;
    q.vz = 0;
    q.near = true;
    q.stick = 0;
    q.up = 1;
    q.haste = 2.2;
    hand = null;
  }
  function tap(p) {
    if (hand || env.still()) return;
    const R = (small ? 30 : 40) * S ** 0.5;
    let n = 0;
    for (const list of off() ? [] : [pile, lying]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i];
        const [dx, dy] = [q.x - p.x, q.y - p.y];
        const d = Math.hypot(dx, dy);
        if (d > R) continue;
        // Up and outwards, hardest in the middle. The wet ones only shift
        const hard = (1 - d / R) ** 0.6 * (1 - 0.75 * damp * q.soak);
        if (hard < 0.3) { q.a += between(-0.5, 0.5) * hard; q.tx += (dx / (d || 1)) * 5 * hard * S; wake(q, 0.4); if (q.mode === PILE) n++; continue; }
        const onPile = q.mode === PILE;
        takeOff(q);
        q.vx = (dx / (d || 1)) * between(20, 70) * hard + between(-16, 16);
        q.vy = -between(60, 150) * hard + (onPile ? 0 : between(20, 50));
        q.om = between(-9, 9);
        q.spin = between(-2.5, 2.5);
        q.haste = 2.4;
        q.near = true;
        q.stick = onPile ? 0 : between(0.45, 0.9);
        n++;
      }
    }
    if (n) restack();
    air.push(p.x, p.y - 8 * S, 0, -150 * S, (small ? 24 : 34));
  }
  function held(p, secs, dt) {
    if (hand || env.still()) return;
    const strength = clamp((secs - 0.35) / 2.2);
    const turn = p.x < W / 2 ? 1 : -1;
    air.whirl(p.x, p.y, turn * (30 + 52 * strength) * S, (small ? 52 : 86), dt);
    if (!eddy) eddy = { x: p.x, y: p.y, turn, strength: 0, until: 0, next: 0 };
    eddy.x = p.x;
    eddy.y = p.y;
    eddy.strength = Math.max(strength, eddy.strength);
    eddy.until = t + 0.15;
    // It picks up what's resting nearby a piece at a time, the nearest and the lightest first
    if (off() || t < eddy.next || strength < 0.12) return;
    let best = null;
    let least = (small ? 46 : 64) * S ** 0.5 * (0.5 + 0.5 * strength);
    for (const list of [pile, lying]) {
      for (const q of list) {
        const d = Math.hypot(q.x - p.x, q.y - p.y) * (0.6 + holdOf(q) / 160);
        if (d < least) { least = d; best = q; }
      }
    }
    if (!best) return;
    eddy.next = t + between(0.16, 0.34);
    takeOff(best);
    best.vx = between(-10, 10);
    best.vy = -between(18, 40);
    best.near = true;
    best.haste = 1.5;
    best.om = between(-3, 3);
  }
  function shaken(power, dir) {
    if (env.still() || power < 0.04) return;
    for (const list of [pile, lying]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i];
        const stuck = damp * q.soak * 0.7 + rime * 0.4 + (q.mode === FACE ? 0.12 : 0) + (q.buried ? 0.1 : 0);
        if (rnd() > power * 1.08 - stuck * (1.2 - power)) { if (power > 0.15) { q.a += between(-0.3, 0.3) * power; q.tx += between(-5, 5) * power * S; wake(q, 0.5); } continue; }
        takeOff(q);
        // The print goes one way; what was on it is left behind for a moment
        q.vx = -dir * power * between(30, 110) + between(-20, 20) * power;
        q.vy = -between(6, 50) * power;
        q.om = between(-6, 6) * power;
        q.haste = 1.4 + 1.2 * power;
        q.near = false;
        freeSlot(q);
      }
    }
    restack();
    air.push(W / 2, 0, -dir * power * 120 * S, 0, W * 0.7);
  }

  // With a leaf in the hand, dragging is carrying it: not selecting the page, and not dragging the picture off
  const carrying = (e) => { if (hand) e.preventDefault(); };
  document.addEventListener('selectstart', carrying);
  document.addEventListener('dragstart', carrying);

  // ── Starting out ──
  weather(0);
  const sky = env.sky();
  damp = sky ? sky.wet : 0;
  rime = sky ? sky.frost : 0;
  for (let k = 0; k < N; k++) top[k] = -ledge(k);
  (petals ? spring : autumn)();
  // Early and late in a season there are fewer places in use, and at least two
  const kept = Math.ceil(slots.length * amount);
  for (let i = slots.length - 1; i >= 2; i--) if (petals ? rnd() >= amount : i >= kept) slots.splice(i, 1);
  if (!fresh) for (const slot of slots) fill(slot);
  for (const q of pile) q.buried = levelAt(q.tx) - q.base > q.art.thick * S * q.size * 2.2;

  return {
    sprites,
    step,
    draw,
    brush,
    press,
    lift,
    tap,
    held,
    shaken,
    unhung,
    // true while something needs every frame: stirred air, a piece in the hand, or one that was just sent flying
    quick: () => air.awake || !!hand || !!eddy || pile.some((q) => q.live > 0) || lying.some((q) => q.live > 0) || flying.some((q) => q.near && !q.home),
    holding: () => !!hand,
    stop() { document.removeEventListener('selectstart', carrying); document.removeEventListener('dragstart', carrying); },
    // Without motion nothing is in the air
    calm() { flying = []; hand = null; eddy = null; air.still(); },
    // For the tests and the practice page: how many are where
    // For tests: how many rest and fly, and where the ones coming down are
    count: () => ({ pile: pile.length, lying: lying.length, flying: flying.length, air: Math.round(air.moving), damp, gust: gust.now, falling: () => flying.filter((q) => q.mode === AIR && q.alpha >= 1).map((q) => [Math.round(q.x), Math.round(q.y)]) }),
  };
}
