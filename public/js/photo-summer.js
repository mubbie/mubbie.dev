// ─── Summer on the photo: a dandelion clock, moving air and low-sun motes ───
//
// Seeds that landed on the print are on its own canvas; the rest is on the wall's (photo-season.js). Both
// count from the print's top left (0, 0; W wide, H high, with P of margin around it). Sprites are drawn once; no canvases or shadowBlur per frame.

import SunCalc from './vendor/suncalc.js';

const SEATTLE = [47.6062, -122.3321];
const TAU = Math.PI * 2;
const GOLDEN = 2.399963229728653;

export function photoSummer(env) {
  const {
    W, H, S, P, small, phone, dpr, box, layer, ledge, off, onWall,
    tapeTop, tapeH, tapeHalf, face, edge,
    rnd, between, clamp, by, amount, now, sky, push, dark, still, idle, fresh, plain,
  } = env;

  // ── Time of day and weather snapshot (refreshed once a second) ──
  let envAt = -9;
  let isNight = false;
  let lowSun = 0;
  let rain = 0;
  let tempF = 72;
  let cover = 0.2;
  let gust = 0;
  let windPush = 0;
  let windMag = 0;
  let sunny = true;
  let damp = 0;

  function senseWeather() {
    envAt = now();
    const pos = SunCalc.getPosition(new Date(), ...SEATTLE);
    const altDeg = (pos.altitude * 180) / Math.PI;
    const s = sky();
    rain = s?.rain ?? 0;
    tempF = s?.f ?? 72;
    cover = s?.cover ?? 0.2;
    gust = s?.gust ?? 0;
    const dir = s?.dir ?? (push() >= 0 ? 1 : -1);
    windPush = clamp(push() + gust * dir * 0.55, -1.35, 1.35);
    windMag = Math.abs(windPush);
    isNight = altDeg < -5;
    const sunBand = altDeg > -3.5 && altDeg < 25 ? clamp(1 - Math.abs(altDeg - 7.5) / 16.5) : 0;
    lowSun = isNight ? 0 : sunBand * (1 - cover * 0.72) * (1 - clamp(rain * 3));
    sunny = !isNight && rain < 0.05 && cover < 0.45 && tempF >= 64;
  }
  senseWeather();

  // ── Pre-rendered sprites (drawn once) ──
  // 1. Free dandelion seed: fine parachute hairs, slender stalk, warm tan achene
  function makeSeedSprite(hairColor, acheneColor, haloColor) {
    const z = 11 * S * (small ? 1.2 : 1);
    const [picture, x] = layer(2 * z, 2 * z);
    x.translate(z, z);
    x.scale(z / 11, z / 11);
    x.lineCap = 'round';

    // Soft airy tuft halo behind the pappus hairs
    const halo = x.createRadialGradient(0, -3.5, 0.5, 0, -3.5, 6.2);
    halo.addColorStop(0, haloColor);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = halo;
    x.beginPath();
    x.arc(0, -3.5, 6.2, 0, TAU);
    x.fill();

    // Fine radial pappus filaments
    x.strokeStyle = hairColor;
    x.lineWidth = 0.5;
    for (let i = -6; i <= 6; i++) {
      const w = i * 0.24;
      x.globalAlpha = 0.72 + 0.25 * (1 - Math.abs(i) / 7);
      x.beginPath();
      x.moveTo(0, 0.6);
      x.quadraticCurveTo(Math.sin(w) * 2.9, 0.4 - Math.cos(w) * 3.1, Math.sin(w) * 6.4, -Math.cos(w) * 5.6);
      x.stroke();
    }
    // Stalk
    x.globalAlpha = 0.92;
    x.lineWidth = 0.55;
    x.beginPath();
    x.moveTo(0, 0.6);
    x.lineTo(0, 6.4);
    x.stroke();
    // Achene (seed body)
    x.globalAlpha = 1;
    x.fillStyle = acheneColor;
    x.beginPath();
    x.ellipse(0, 7.2, 0.75, 1.65, 0, 0, TAU);
    x.fill();
    return { picture, size: z };
  }
  const seedSprites = {
    light: makeSeedSprite('#74838f', '#755c40', 'rgba(148,162,172,.2)'),
    dark: makeSeedSprite('#fbfaf4', '#c7ae84', 'rgba(255,252,240,.22)'),
    shadow: makeSeedSprite('rgba(32,26,18,.28)', 'rgba(32,26,18,.32)', 'rgba(32,26,18,.08)'),
  };

  // 2. Attached clock floret: oriented pointing UP (-y) from base (0, 0) to fluffy tip (0, -len)
  function makeFloretSprite(hairColor, stalkColor, acheneColor, crownGlow) {
    const w = 16 * S;
    const h = 28 * S;
    const [picture, x] = layer(w, h);
    x.translate(w / 2, h - 3 * S);
    x.scale(S, S);
    x.lineCap = 'round';

    // Soft crown puff at tip
    const crown = x.createRadialGradient(0, -18.5, 0.6, 0, -18.5, 6.5);
    crown.addColorStop(0, crownGlow);
    crown.addColorStop(0.65, crownGlow);
    crown.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = crown;
    x.beginPath();
    x.arc(0, -18.5, 6.5, 0, TAU);
    x.fill();

    // Fine stalk from receptacle to crown
    x.strokeStyle = stalkColor;
    x.lineWidth = 0.55;
    x.globalAlpha = 0.85;
    x.beginPath();
    x.moveTo(0, -1.5);
    x.lineTo(0, -15.2);
    x.stroke();

    // Fan of delicate pappus hairs at top
    x.strokeStyle = hairColor;
    x.lineWidth = 0.48;
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.27;
      x.globalAlpha = 0.72 + 0.24 * (1 - Math.abs(i) / 5);
      x.beginPath();
      x.moveTo(0, -15.2);
      x.quadraticCurveTo(Math.sin(a) * 2.4, -17.5, Math.sin(a) * 5.2, -15.2 - Math.cos(a) * 5.1);
      x.stroke();
    }

    // Tiny tan achene at the receptacle base
    x.globalAlpha = 0.95;
    x.fillStyle = acheneColor;
    x.beginPath();
    x.ellipse(0, -1.4, 0.75, 1.5, 0, 0, TAU);
    x.fill();

    return { picture, w, h, anchorX: w / 2, anchorY: h - 3 * S, refLen: 19 * S };
  }
  const floretSprites = {
    light: makeFloretSprite('#758590', '#96a2aa', '#785e40', 'rgba(196,204,210,.26)'),
    dark: makeFloretSprite('#f5f3ea', '#d6d2c4', '#b89c74', 'rgba(235,232,222,.22)'),
  };

  // 3. Soft evening pollen mote sprites (warm gold on dark/photo, delicate honey-amber on light)
  function makeMoteSprite(inner, outer) {
    const r = 4.5 * S;
    const [picture, x] = layer(2 * r, 2 * r);
    const gr = x.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.45, outer);
    gr.addColorStop(1, 'rgba(255,230,150,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 2 * r, 2 * r);
    return { picture, size: r };
  }
  const moteSprites = {
    dark: makeMoteSprite('rgba(255,244,196,.95)', 'rgba(255,214,118,.32)'),
    light: makeMoteSprite('rgba(218,164,58,.85)', 'rgba(218,164,58,.2)'),
  };

  // ── Air field: cursor wake eddies, press-and-hold updraft, tap puff ──
  const eddies = [];
  const MAX_EDDIES = 14;
  let eddyCursor = 0;
  let lastEddyX = 0;
  let lastEddyY = 0;
  let hasLastEddy = false;
  let updraft = { x: 0, y: 0, strength: 0, active: false };
  let tapPuff = { x: 0, y: 0, age: 9, life: 0.45, strength: 0 };

  function addEddy(x, y, vx, vy) {
    const speed = Math.hypot(vx, vy);
    if (speed < 18) return;
    const e = { x, y, vx: clamp(vx * 0.42, -260, 260), vy: clamp(vy * 0.42, -260, 260), r: (42 + Math.min(34, speed * 0.06)) * S, age: 0, life: 0.72 };
    if (eddies.length < MAX_EDDIES) eddies.push(e);
    else { eddies[eddyCursor] = e; eddyCursor = (eddyCursor + 1) % MAX_EDDIES; }
  }

  function airAt(x, y, out) {
    let ax = 0;
    let ay = 0;
    for (let i = 0; i < eddies.length; i++) {
      const e = eddies[i];
      if (e.age >= e.life) continue;
      const dx = x - e.x;
      const dy = y - e.y;
      const d2 = dx * dx + dy * dy;
      const r2 = e.r * e.r;
      if (d2 >= r2) continue;
      const k = (1 - d2 / r2) ** 1.6 * (1 - e.age / e.life);
      ax += e.vx * k;
      ay += e.vy * k;
    }
    if (updraft.strength > 0.02) {
      const dx = x - updraft.x;
      const dy = y - updraft.y;
      const rx = 58 * S;
      const ry = 82 * S;
      const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (norm < 1) {
        const k = (1 - norm) ** 1.5 * updraft.strength;
        // Soft thermal column: pulls gently inward near the base and lifts smoothly upward
        const swirl = dy > -10 * S ? -dx * 0.55 : dx * 0.25;
        ax += swirl * k;
        ay -= (66 * S) * k;
      }
    }
    if (tapPuff.age < tapPuff.life) {
      const dx = x - tapPuff.x;
      const dy = y - tapPuff.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = (24 + (tapPuff.age / tapPuff.life) * 62) * S;
      if (d < reach) {
        const k = (1 - d / reach) * (1 - tapPuff.age / tapPuff.life) * tapPuff.strength;
        ax += (dx / d) * 145 * k;
        ay += ((dy / d) * 125 - 38) * k;
      }
    }
    out.x = ax;
    out.y = ay;
  }
  const airScratch = { x: 0, y: 0 };

  // ── Dandelion clock growing beside the print's lower-left edge ──
  const clock = {
    baseX: (phone ? 8 : 9) * S,
    baseY: H + (phone ? 8 : 11) * S,
    restX: (phone ? -4 : -19) * S,
    restY: H - (phone ? 21 : 31) * S,
    headX: 0,
    headY: 0,
    r: (phone ? 18.5 : 21.5) * S,
    bend: 0,
    bendVel: 0,
    droop: 0,
    lastTouch: -99,
    holdPick: 0,
    gustPick: 0,
    florets: [],
  };
  clock.headX = clock.restX;
  clock.headY = clock.restY;

  const FLORET_COUNT = small ? 34 : 44;
  for (let i = 0; i < FLORET_COUNT; i++) {
    // Golden-angle Fibonacci distribution over a sphere for organic 3D spherical fullness
    const y3 = 1 - ((i + 0.5) / FLORET_COUNT) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y3 * y3));
    const phi = i * GOLDEN + between(-0.08, 0.08);
    const nx = Math.cos(phi) * rad;
    const ny = y3;
    const nz = Math.sin(phi) * rad;
    const projLen = Math.hypot(nx, ny);
    const ang = Math.atan2(ny, nx);
    clock.florets.push({
      nx, ny, nz,
      ang,
      lenFrac: 0.42 + 0.58 * projLen,
      attached: true,
      regrow: 1,
      offAt: -99,
      phase: between(0, TAU),
      size: between(0.88, 1.08),
    });
  }
  // Draw back-to-front by z-depth once
  clock.florets.sort((a, b) => a.nz - b.nz);
  if (plain) clock.florets.length = 0;

  function floretTip(fl) {
    const r = clock.r * fl.lenFrac * (1 - damp * 0.22) * (0.35 + 0.65 * fl.regrow);
    const a = fl.ang + clock.bend * 0.35;
    return { x: clock.headX + Math.cos(a) * r, y: clock.headY + Math.sin(a) * r, a };
  }

  // ── Free-flying and clinging dandelion seeds ──
  const seeds = [];
  const MAX_SEEDS = small ? 38 : 58;
  const MAX_CLING = small ? 6 : 11;
  let seedDue = 0;

  function isValidClingSpot(x, y) {
    // Only on the green tape or the photo's white border / outer corners, never on face or signature
    const onTape = Math.abs(x - W / 2) < tapeHalf * 0.92 && y > ledge(x) + 1 && y < ledge(x) + tapeH * 0.95;
    if (off()) return null;
    if (onTape) return 'tape';
    if (x < 3 * S || x > W - 3 * S || y < 3 * S || y > H - 4 * S) return null;
    if (face(x, y) < 0.92) return null;
    // Keep Mubarak's signature completely clear (bottom-right)
    if (x > W * 0.42 && y > H * 0.76) return null;
    // Prefer the polaroid white border and very outer edges of the photo
    const inInner = x > box.x + 8 * S && x < box.x + box.w - 8 * S && y > box.y + 8 * S && y < box.y + box.h - 10 * S;
    if (inInner) return null;
    return 'print';
  }

  function spawnSeed(opts) {
    if (seeds.length >= MAX_SEEDS) {
      // Recycle the oldest free-flying seed furthest from the print
      let drop = -1;
      for (let i = 0; i < seeds.length; i++) if (seeds[i].state === 'air') { drop = i; break; }
      if (drop >= 0) seeds.splice(drop, 1);
      else return;
    }
    seeds.push({
      x: 0, y: 0, vx: 0, vy: between(9, 15),
      a: between(-0.35, 0.35), va: 0,
      size: between(0.68, 1.05),
      p: between(0, TAU),
      life: 1,
      age: 0,
      state: 'air',
      clingOn: null,
      clingAt: 0,
      clingHold: 0,
      wobble: 0,
      ...opts,
    });
  }

  function releaseFloret(fl, vx, vy, spread = 1) {
    if (!fl.attached) return;
    const tip = floretTip(fl);
    fl.attached = false;
    fl.regrow = 0;
    fl.offAt = now();
    if (still()) return;
    const outX = Math.cos(tip.a) * between(14, 34) * spread;
    const outY = Math.sin(tip.a) * between(12, 28) * spread - between(6, 18);
    spawnSeed({
      x: tip.x,
      y: tip.y,
      vx: vx + outX,
      vy: vy + outY,
      a: clamp((vx + outX) * 0.012, -0.65, 0.65),
      size: fl.size * between(0.82, 1.02),
      life: 1,
      age: 0,
    });
  }

  function detachNear(px, py, radius, maxCount, vx, vy, spread = 1) {
    if (damp > 0.72 && Math.hypot(vx, vy) < 120) return 0;
    const candidates = [];
    for (const fl of clock.florets) {
      if (!fl.attached || fl.regrow < 0.55) continue;
      const tip = floretTip(fl);
      const d = Math.hypot(tip.x - px, tip.y - py);
      if (d <= radius) candidates.push({ fl, d });
    }
    candidates.sort((a, b) => a.d - b.d);
    const limit = Math.min(candidates.length, maxCount);
    let freed = 0;
    for (let i = 0; i < limit; i++) {
      // Wet florets cling harder
      if (damp > 0.35 && rnd() < damp * 0.65) continue;
      releaseFloret(candidates[i].fl, vx * between(0.18, 0.34), vy * between(0.16, 0.3), spread);
      freed++;
    }
    if (freed > 0) clock.lastTouch = now();
    return freed;
  }

  // The print was taken down. What sat on its tape is left in the air, and the rest goes with it
  function unhung() {
    for (const q of seeds) if (q.state === 'cling' && (q.clingOn === 'tape' || rnd() < 0.6)) { fly(q); q.vx = between(-26, 26); q.vy = -between(4, 24); }
  }
  // A seed leaves the print, and from then on it belongs to the wall
  function fly(q) {
    q.state = 'air';
    q.age = 0;
    if (off()) [q.x, q.y] = onWall(q.x, q.y);
  }

  function liftClinging(px, py, radius, vx, vy) {
    if (off()) return;
    for (const q of seeds) {
      if (q.state !== 'cling') continue;
      const d = Math.hypot(q.x - px, q.y - py);
      if (d > radius) continue;
      const k = 1 - d / radius;
      fly(q);
      q.vx = vx * (0.18 + 0.25 * k) + between(-16, 16) + windPush * 26;
      q.vy = vy * (0.14 + 0.22 * k) - between(16, 36) * (0.5 + 0.5 * k);
    }
  }

  function stepClock(dt) {
    const t = now();
    damp += (clamp(rain * 1.5) - damp) * Math.min(1, dt * 1.8);
    // Spring-damper stem physics driven by wind, gusts, and cursor wake
    airAt(clock.headX, clock.headY, airScratch);
    const windTarget = clamp(windPush * 0.42 + Math.sin(t * 1.45) * (0.04 + windMag * 0.08) + airScratch.x * 0.0028, -0.78, 0.78);
    const spring = (windTarget - clock.bend) * 24 - clock.bendVel * 4.4;
    clock.bendVel += spring * dt;
    clock.bend = clamp(clock.bend + clock.bendVel * dt, -0.95, 0.95);
    clock.droop += (damp * 7.5 * S - clock.droop) * Math.min(1, dt * 2.5);

    const dx = clock.restX - clock.baseX;
    const dy = clock.restY - clock.baseY;
    const len = Math.hypot(dx, dy);
    const baseAng = Math.atan2(dy, dx);
    const curAng = baseAng + clock.bend * 0.34;
    clock.headX = clock.baseX + Math.cos(curAng) * len;
    clock.headY = clock.baseY + Math.sin(curAng) * len + clock.droop;

    // Gusts naturally detach 1 to 2 windward seeds from the clock
    if (!still() && damp < 0.45 && (gust > 0.42 || windMag > 0.62) && t - clock.gustPick > (windMag > 0.8 ? 0.65 : 1.5)) {
      const sideX = clock.headX - Math.sign(windPush || 1) * clock.r * 0.75;
      if (detachNear(sideX, clock.headY - clock.r * 0.25, clock.r * 1.25, windMag > 0.85 ? 2 : 1, windPush * 75, -18, 0.75) > 0) {
        clock.gustPick = t;
      }
    }

    // Hold updraft gently lifts loose seeds from the clock one by one
    if (updraft.active && updraft.strength > 0.3 && Math.hypot(updraft.x - clock.headX, updraft.y - clock.headY) < 76 * S) {
      clock.holdPick += dt;
      if (clock.holdPick > 0.24) {
        clock.holdPick = 0;
        detachNear(clock.headX, clock.headY - clock.r * 0.4, clock.r * 1.6, 2, between(-14, 14), -52, 0.55);
      }
    } else {
      clock.holdPick = 0;
    }

    // Quiet self-regrowth: missing seeds bud back gradually after calm settles
    const calmPause = t - clock.lastTouch > 3.5;
    for (const fl of clock.florets) {
      if (fl.attached) {
        if (fl.regrow < 1) fl.regrow = Math.min(1, fl.regrow + dt * 0.42);
      } else if (calmPause && t - fl.offAt > 7.5 && rnd() < dt * 0.14) {
        fl.attached = true;
        fl.regrow = 0.04;
      }
    }
  }

  function stepSeeds(dt) {
    const t = now();
    const clingingCount = seeds.reduce((n, q) => n + (q.state === 'cling' ? 1 : 0), 0);

    // Ambient background seeds drifting in from upwind (less in heavy rain or night)
    const ambientTarget = (small ? by(4, 7) : by(7, 13)) * (0.55 + 0.45 * amount) * (isNight ? 0.35 : 1) * (1 - damp * 0.65);
    const upwind = clamp(windPush * 34 * 26, -180, 180);
    if (!idle()) seedDue += (dt * ambientTarget * (1 + Math.abs(upwind) / (W + 2 * P))) / 28;
    for (; seedDue >= 1; seedDue--) {
      spawnSeed({
        x: between(-P - 20 - Math.max(0, upwind), W + P + 20 - Math.min(0, upwind)),
        y: -P + 2,
        vx: between(-4, 6) + windPush * 16,
        vy: between(9, 14.5),
        size: between(0.62, 1.02),
        life: 1,
        age: 1,
      });
    }

    let clingNow = clingingCount;
    for (let i = seeds.length - 1; i >= 0; i--) {
      const q = seeds[i];
      q.age += dt;
      if (q.state === 'cling') {
        if (off()) continue;
        airAt(q.x, q.y, airScratch);
        const airMag = Math.hypot(airScratch.x, airScratch.y);
        q.wobble = Math.sin(t * (3.2 + windMag * 5) + q.p) * (0.04 + windMag * 0.14 + Math.min(0.24, airMag * 0.003));
        // Lift off again on a gust, wake sweep, updraft, or after sitting for a while
        const blown = (gust > 0.56 || windMag > 0.72) && rnd() < dt * (0.4 + windMag * 0.8);
        const stirred = airMag > 36 || (updraft.active && Math.hypot(q.x - updraft.x, q.y - updraft.y) < 46 * S && updraft.strength > 0.45);
        const tired = t - q.clingAt > q.clingHold && windMag > 0.08 && rnd() < dt * 0.35;
        if (blown || stirred || tired) {
          fly(q);
          q.vx = airScratch.x * 0.5 + windPush * 34 + between(-14, 14);
          q.vy = Math.min(-12, airScratch.y * 0.5 - between(14, 28));
          clingNow--;
        }
        continue;
      }

      // Airborne parachute physics: high drag, soft float, wind + wake eddies + updraft
      airAt(q.x, q.y, airScratch);
      const drag = Math.exp(-dt * 2.5);
      const targetVx = windPush * 36 + Math.sin(t * 0.85 + q.p) * 14 + airScratch.x;
      const targetVy = (10.5 + 4 * (1 - q.size * 0.3) + damp * 14) + Math.cos(t * 0.65 + q.p * 1.3) * 3.5 + airScratch.y;
      q.vx = q.vx * drag + targetVx * (1 - drag);
      q.vy = q.vy * drag + targetVy * (1 - drag);
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      const targetA = clamp(q.vx / 52, -0.78, 0.78) + Math.sin(t * 1.4 + q.p) * 0.16;
      q.a += (targetA - q.a) * Math.min(1, dt * 4.5);

      // Chance to gently land and cling on the print border or green tape
      if (q.age > 0.65 && clingNow < MAX_CLING && Math.hypot(q.vx, q.vy) < 46 && q.vy > 0) {
        const spot = isValidClingSpot(q.x, q.y);
        if (spot && rnd() < dt * (spot === 'tape' ? 1.4 : 0.65)) {
          q.state = 'cling';
          q.clingOn = spot;
          q.clingAt = t;
          q.clingHold = between(14, 30);
          q.a = clamp(q.a + between(-0.4, 0.4), -1.15, 1.15);
          clingNow++;
          continue;
        }
      }

      if (q.y > H + P + 24 || q.y < -P - 48 || q.x < -P - 220 || q.x > W + P + 220) {
        seeds.splice(i, 1);
      }
    }
  }

  // ── Golden evening sun pollen motes (very faint) ──
  const MOTE_COUNT = small ? 10 : 18;
  const motes = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    motes.push({
      x: between(-P * 0.7, W + env.right * 0.7),
      y: between(-P * 0.5, H + P * 0.6),
      vx: between(-4, 4),
      vy: between(-3, 2),
      scale: between(0.45, 1.05),
      p: between(0, TAU),
      phase: between(0, TAU),
    });
  }

  function stepMotes(dt) {
    const moteVis = isNight || rain > 0.1 ? 0 : Math.max(lowSun, sunny ? 0.22 : 0);
    if (moteVis < 0.02) return;
    const t = now();
    for (const m of motes) {
      airAt(m.x, m.y, airScratch);
      const drag = Math.exp(-dt * 2.2);
      const tx = windPush * 16 + Math.sin(t * 0.55 + m.p) * 8 + airScratch.x * 0.65;
      const ty = -2.2 + Math.cos(t * 0.45 + m.p * 1.4) * 5 + airScratch.y * 0.65;
      m.vx = m.vx * drag + tx * (1 - drag);
      m.vy = m.vy * drag + ty * (1 - drag);
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -P) m.x = W + env.right;
      else if (m.x > W + env.right) m.x = -P;
      if (m.y < -P) m.y = H + P;
      else if (m.y > H + P) m.y = -P;
    }
  }

  // ── Drawing ──
  function drawClock(g) {
    const isDark = dark();
    const t = now();
    const bx = clock.baseX;
    const by0 = clock.baseY;
    const hx = clock.headX;
    const hy = clock.headY;
    // Control point creates a gentle botanical bow in the stem
    const ctrlX = (bx + hx) * 0.5 - (phone ? 2 : 8) * S + clock.bend * 6 * S;
    const ctrlY = (by0 + hy) * 0.5 + 4 * S;
    const alphaEdge = edge(hx, hy);
    if (alphaEdge < 0.02) return;

    g.save();
    g.globalAlpha = alphaEdge;

    // 1. Soft stem shadow (fades gently at the base tucked beneath the print)
    g.save();
    g.lineCap = 'round';
    const shGrad = g.createLinearGradient(bx, by0, hx, hy);
    shGrad.addColorStop(0, 'rgba(30,36,24,0)');
    shGrad.addColorStop(0.28, isDark ? 'rgba(0,0,0,.28)' : 'rgba(42,50,32,.13)');
    shGrad.addColorStop(1, isDark ? 'rgba(0,0,0,.24)' : 'rgba(42,50,32,.11)');
    g.strokeStyle = shGrad;
    g.lineWidth = 3.0 * S;
    g.beginPath();
    g.moveTo(bx + 1.4 * S, by0 + 1.6 * S);
    g.quadraticCurveTo(ctrlX + 1.6 * S, ctrlY + 1.8 * S, hx + 1.4 * S, hy + 2.2 * S);
    g.stroke();
    g.restore();

    // 2. Botanical stem with base softly dissolving into the print's lower shadow
    const stemGrad = g.createLinearGradient(bx, by0, hx, hy);
    stemGrad.addColorStop(0, isDark ? 'rgba(84,104,64,0)' : 'rgba(88,110,66,0)');
    stemGrad.addColorStop(0.22, isDark ? '#546840' : '#586e42');
    stemGrad.addColorStop(0.62, isDark ? '#6f8756' : '#738b59');
    stemGrad.addColorStop(1, isDark ? '#89a16c' : '#859c69');
    g.lineCap = 'round';
    g.strokeStyle = stemGrad;
    g.lineWidth = 2.3 * S;
    g.beginPath();
    g.moveTo(bx, by0);
    g.quadraticCurveTo(ctrlX, ctrlY, hx, hy);
    g.stroke();

    // Highlight rim on upper-left edge of stem
    const hiGrad = g.createLinearGradient(bx, by0, hx, hy);
    hiGrad.addColorStop(0, 'rgba(200,218,172,0)');
    hiGrad.addColorStop(0.3, isDark ? 'rgba(186,208,154,.32)' : 'rgba(210,224,184,.48)');
    hiGrad.addColorStop(1, isDark ? 'rgba(186,208,154,.35)' : 'rgba(210,224,184,.5)');
    g.strokeStyle = hiGrad;
    g.lineWidth = 0.65 * S;
    g.beginPath();
    g.moveTo(bx - 0.5 * S, by0);
    g.quadraticCurveTo(ctrlX - 0.6 * S, ctrlY, hx - 0.5 * S, hy);
    g.stroke();

    // 3. Reflexed green involucre bracts tucked beneath the seed head
    const stemAng = Math.atan2(hy - ctrlY, hx - ctrlX);
    g.save();
    g.translate(hx, hy);
    g.rotate(stemAng + Math.PI / 2);
    g.fillStyle = isDark ? '#607648' : '#617749';
    for (const [bxOff, rot, len] of [[-2.4, -0.75, 6.2], [-1.1, -0.32, 6.8], [0.2, 0.08, 6.6], [1.6, 0.48, 6.4], [2.6, 0.85, 5.8]]) {
      g.save();
      g.translate(bxOff * S, 1.5 * S);
      g.rotate(rot);
      g.beginPath();
      g.moveTo(-1.1 * S, 0);
      g.quadraticCurveTo(-0.3 * S, len * 0.6 * S, 0, len * S);
      g.quadraticCurveTo(0.8 * S, len * 0.55 * S, 1.1 * S, 0);
      g.closePath();
      g.fill();
      g.restore();
    }

    // 4. Spongy dotted receptacle dome (peeks through as seeds blow away!)
    const domeGrad = g.createRadialGradient(-0.8 * S, -1.2 * S, 0.4 * S, 0, 0, 4.2 * S);
    domeGrad.addColorStop(0, isDark ? '#c6bfa6' : '#b7af95');
    domeGrad.addColorStop(1, isDark ? '#787158' : '#777156');
    g.fillStyle = domeGrad;
    g.beginPath();
    g.ellipse(0, -0.4 * S, 3.8 * S, 3.0 * S, 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(58,48,34,.45)';
    for (const [dx, dy] of [[-1.6, -1], [0, -1.5], [1.6, -0.8], [-0.9, 0.3], [1.1, 0.4]]) {
      g.beginPath();
      g.arc(dx * S, dy * S, 0.42 * S, 0, TAU);
      g.fill();
    }
    g.restore();

    // 5. Individual attached florets (back-to-front by zDepth)
    const dampScale = 1 - damp * 0.22;
    for (let i = 0; i < clock.florets.length; i++) {
      const fl = clock.florets[i];
      if (!fl.attached) continue;
      const tipX = hx + Math.cos(fl.ang) * clock.r * fl.lenFrac * 0.78;
      const tipY = hy + Math.sin(fl.ang) * clock.r * fl.lenFrac * 0.78;
      const flSprite = overDarkSurface(tipX, tipY, isDark) ? floretSprites.dark : floretSprites.light;
      const grow = 0.25 + 0.75 * fl.regrow;
      const scaleLen = ((clock.r * fl.lenFrac * dampScale * grow) / flSprite.refLen) * fl.size;
      const scaleWid = (0.72 + 0.28 * (fl.nz * 0.5 + 0.5)) * grow * (1 - damp * 0.32) * fl.size;
      const shiver = Math.sin(t * (2.6 + windMag * 5.5) + fl.phase) * (0.018 + windMag * 0.05);
      const rot = fl.ang + Math.PI / 2 + clock.bend * 0.35 + shiver;
      // Slight depth shading so the sphere reads round and lush
      const depthAlpha = (0.64 + 0.36 * (fl.nz * 0.5 + 0.5)) * (0.3 + 0.7 * fl.regrow) * alphaEdge;
      g.save();
      g.globalAlpha = depthAlpha;
      g.translate(hx, hy);
      g.rotate(rot);
      g.scale(scaleWid, scaleLen);
      g.drawImage(flSprite.picture, -flSprite.anchorX, -flSprite.anchorY, flSprite.w, flSprite.h);
      g.restore();
    }

    g.restore();
  }

  // True when a point sits over a dark/colored surface (photo image, green tape, or dark-theme page),
  // and false over the white polaroid border or light-theme page so hairs stay crisp everywhere.
  function overDarkSurface(x, y, isDark) {
    const onTape = !off() && Math.abs(x - W / 2) < tapeHalf && y > ledge(x) && y < ledge(x) + tapeH;
    if (onTape) return true;
    const onPrint = x > -1 && x < W + 1 && y > -1 && y < H + 1;
    if (onPrint) {
      return x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
    }
    return isDark;
  }

  function drawSeeds(g, onPrint) {
    const isDark = dark();
    const t = now();
    for (let i = 0; i < seeds.length; i++) {
      const q = seeds[i];
      if ((q.state === 'cling') !== onPrint) continue;
      const e = edge(q.x, q.y);
      if (e < 0.01) continue;
      const f = face(q.x, q.y);
      const useLightInk = overDarkSurface(q.x, q.y, isDark);
      const sp = useLightInk ? seedSprites.dark : seedSprites.light;
      const z = sp.size * q.size;

      if (q.state === 'cling') {
        // Tiny contact shadow on print/tape
        g.save();
        g.globalAlpha = e * f * 0.2;
        g.translate(q.x + 0.8 * S, q.y + 1.5 * S);
        g.rotate(q.a + q.wobble);
        g.scale(1, 0.78);
        g.drawImage(seedSprites.shadow.picture, -z, -z, 2 * z, 2 * z);
        g.restore();

        g.save();
        g.globalAlpha = e * f * (useLightInk ? 0.92 : 0.88);
        g.translate(q.x, q.y);
        g.rotate(q.a + q.wobble);
        g.scale(1, 0.8);
        g.drawImage(sp.picture, -z, -z, 2 * z, 2 * z);
        g.restore();
        continue;
      }

      const alpha = clamp(q.life * 1.6) * e * f * (useLightInk ? 0.88 : 0.84);
      g.save();
      g.globalAlpha = alpha;
      g.translate(q.x, q.y);
      g.rotate(q.a + Math.sin(t * 0.9 + q.p) * 0.24);
      g.drawImage(sp.picture, -z, -z, 2 * z, 2 * z);
      g.restore();
    }
  }

  function drawMotes(g) {
    const moteVis = isNight || rain > 0.1 ? 0 : Math.max(lowSun, sunny ? 0.22 : 0);
    if (moteVis < 0.02) return;
    const isDark = dark();
    const t = now();
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const e = edge(m.x, m.y);
      const f = face(m.x, m.y);
      const shimmer = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.95 + m.phase));
      const useWarm = overDarkSurface(m.x, m.y, isDark);
      const sp = useWarm ? moteSprites.dark : moteSprites.light;
      const alpha = moteVis * shimmer * e * f * (useWarm ? 0.54 : 0.36);
      if (alpha < 0.015) continue;
      const z = sp.size * m.scale;
      g.save();
      g.globalAlpha = alpha;
      g.drawImage(sp.picture, m.x - z, m.y - z, 2 * z, 2 * z);
      g.restore();
    }
  }

  // g: the print's canvas, for seeds that landed on it. a: the wall's, for the rest (photo-season.js)
  function draw(g, a) {
    // There's one dandelion, and one lot of motes, whichever photo is out
    if (!plain) { drawMotes(a); drawClock(a); }
    drawSeeds(g, true);
    drawSeeds(a, false);
  }

  // ── Interaction handlers ──
  function pointer(pos, prev, secs) {
    const t = now();
    if (!pos) {
      hasLastEddy = false;
      return;
    }
    const vx = prev && secs ? clamp((pos.x - prev.x) / secs, -900, 900) : 0;
    const vy = prev && secs ? clamp((pos.y - prev.y) / secs, -900, 900) : 0;
    const speed = Math.hypot(vx, vy);

    // Wake eddies dropped along the pointer path
    if (prev && speed > 22) {
      if (!hasLastEddy || Math.hypot(pos.x - lastEddyX, pos.y - lastEddyY) > 13 * S) {
        addEddy(pos.x, pos.y, vx, vy);
        lastEddyX = pos.x;
        lastEddyY = pos.y;
        hasLastEddy = true;
      }
      // Brush across the dandelion clock: detach seeds right where touched
      const dClock = Math.hypot(pos.x - clock.headX, pos.y - clock.headY);
      if (dClock < clock.r + 18 * S) {
        clock.bendVel += clamp(vx * 0.008, -4.5, 4.5);
        const count = speed > 260 ? 5 : speed > 110 ? 3 : 2;
        detachNear(pos.x, pos.y, clock.r * 0.85 + 10 * S, count, vx, vy, 0.9);
      }
      // Sweep past clinging seeds on print/tape
      if (speed > 45) liftClinging(pos.x, pos.y, 26 * S, vx, vy);
    }

  }

  function leave() {
    updraft.active = false;
    hasLastEddy = false;
  }

  function tap(p) {
    if (!p) return;
    tapPuff = { x: p.x, y: p.y, age: 0, life: 0.46, strength: 1 };

    // Tapping near the dandelion clock flicks the stem and bursts seeds outward from where touched
    const dClock = Math.hypot(p.x - clock.headX, p.y - clock.headY);
    if (dClock < clock.r + 30 * S) {
      clock.bendVel += (p.x < clock.headX ? 3.8 : -3.8) + between(-1.2, 1.2);
      const vx = (clock.headX - p.x) * 2.4 + windPush * 30;
      const vy = (clock.headY - p.y) * 2.0 - 34;
      detachNear(p.x, p.y, clock.r * 1.4 + 14 * S, 9, vx, vy, 1.25);
    }

    // Lift clinging seeds near the tap
    liftClinging(p.x, p.y, 44 * S, between(-24, 24), -40);

  }

  function held(p, secs, dt) {
    if (!p) return;
    updraft.x = p.x;
    updraft.y = p.y;
    updraft.active = true;
    updraft.strength = Math.min(1, updraft.strength + dt * 2.4);
  }

  function shaken(power, dir) {
    // Jolt the dandelion stem and shed a flurry of seeds in the shake direction
    clock.bendVel += (dir || (rnd() < 0.5 ? -1 : 1)) * (4 + 6.5 * power);
    const shed = Math.round(5 + power * 13);
    detachNear(clock.headX - dir * clock.r * 0.5, clock.headY, clock.r * 2.2, shed, dir * (70 + 95 * power), -30 - 35 * power, 1.15);

    // Shake loose clinging seeds and kick airborne seeds
    for (const q of seeds) {
      if (q.state === 'cling') {
        fly(q);
        q.vx = dir * (40 + 70 * power) + between(-22, 22);
        q.vy = -between(22, 52) * (0.5 + 0.5 * power);
      } else {
        q.vx += dir * (55 + 75 * power);
        q.vy -= (18 + 26 * power);
      }
    }

  }

  // ── Main simulation step ──
  function step(dt) {
    if (now() - envAt > 1) senseWeather();

    // The stirred air calms down
    for (let i = 0; i < eddies.length; i++) {
      if (eddies[i].age < eddies[i].life) eddies[i].age += dt;
    }
    if (!updraft.active && updraft.strength > 0) {
      updraft.strength = Math.max(0, updraft.strength - dt * 2.8);
    }
    if (tapPuff.age < tapPuff.life) tapPuff.age += dt;

    stepClock(dt);
    stepSeeds(dt);
    stepMotes(dt);

    // Reset after simulation consumes it; HELD() re-arms it each frame while held
    updraft.active = false;
  }

  function quick() {
    if (updraft.strength > 0.04 || tapPuff.age < tapPuff.life) return true;
    for (let i = 0; i < eddies.length; i++) if (eddies[i].age < eddies[i].life) return true;
    if (Math.abs(clock.bendVel) > 0.08) return true;
    return false;
  }

  // Seed initial scene cleanly so even the first frame feels alive and composed
  const initialClings = fresh || plain ? [] : small
    ? [[W / 2 - tapeHalf * 0.45, ledge(W / 2) + tapeH * 0.45, 'tape'], [24 * S, 10 * S, 'print']]
    : [[W / 2 - tapeHalf * 0.42, ledge(W / 2) + tapeH * 0.48, 'tape'], [W / 2 + tapeHalf * 0.35, ledge(W / 2) + tapeH * 0.52, 'tape'], [22 * S, 12 * S, 'print'], [88 * S, H - 14 * S, 'print']];
  for (const [cx, cy, spot] of initialClings) {
    spawnSeed({ x: cx, y: cy, a: between(-0.85, 0.85), size: between(0.75, 0.95), state: 'cling', clingOn: spot, clingAt: 0, clingHold: between(16, 30) });
  }
  if (!still() && !plain) {
    const startAir = small ? 3 : 6;
    for (let i = 0; i < startAir; i++) {
      spawnSeed({
        x: between(-P * 0.5, W + env.right * 0.6),
        y: between(-P * 0.4, H * 0.85),
        vx: between(-5, 6) + windPush * 16,
        vy: between(9, 14),
        size: between(0.65, 1.02),
        age: 1,
      });
    }
  }

  return {
    step,
    draw,
    unhung,
    calm() { for (let i = seeds.length - 1; i >= 0; i--) if (seeds[i].state === 'air') seeds.splice(i, 1); },
    quick,
    pointer,
    leave,
    tap,
    held,
    shaken,
    stop() {},
  };
}
