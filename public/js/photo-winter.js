import { snowball } from './photo-snowball.js';

// The ledge, the tape and the picture all use the same measure, a print 272 across.
const W = 272;
const turn = Math.PI * 2;
const smooth = (x) => x * x * (3 - 2 * x);
const circle = (g, x, y, r) => {
  g.beginPath();
  g.arc(x, y, r, 0, turn);
  g.fill();
};

// A permanent impression of the frost. Wipe the whole impression, shade and all,
// so the grains come back together and never leave a string of pearls.
function frost({ S, H, box, layer, dpr, small, by, amount, rnd, between, clamp }, cold) {
  const [original, paint] = layer(W * S, H);
  const [visible, g] = layer(W * S, H);
  const pad = box.x / S, right = W - pad, foot = (box.y + box.h) / S;
  const deep = by(1, 1.48) * (0.45 + 0.55 * amount);
  paint.scale(S, S);
  g.scale(S, S);
  const copy = (c, x) => x.drawImage(c, 0, 0, c.width / (dpr * S), c.height / (dpr * S));
  const bank = new Path2D();
  paint.fillStyle = '#fff';
  // Short connected banks taper off before the tape and the signature.
  function rim(x, y, dx, dy, length, width, spread, side = 1) {
    const p = between(0, turn);
    for (let u = 0; u < length; u += 0.8) {
      const b = smooth(clamp((length - u) / (length * 0.58)));
      const w = deep * (width * Math.exp(-u / spread) + 0.9 + 0.45 * Math.sin(p + u * 0.14)) * b;
      const r = w * between(0.45, 0.56);
      const along = u + 0.32 * w;
      const a = x + along * dx - dy * w * 0.36 * side, v = y + along * dy + dx * w * 0.36 * side;
      bank.moveTo(a + r, v);
      bank.arc(a, v, r, 0, turn);
      // Clusters, with a much finer spray stretching past them
      for (let k = 0; k < 3; k++) {
        const d = w * (0.38 + rnd() ** 2 * 2.96) + rnd() ** 3 * 11;
        paint.globalAlpha = b * between(0.18, 0.74);
        circle(paint, a - dy * d * side, v + dx * d * side, between(0.27, 0.91) * (small ? 1.28 : 1));
      }
    }
  }
  rim(pad, pad, 0, 1, 173, 7, 34, -1);
  rim(pad, pad, 1, 0, 63, 6, 32);
  rim(right, pad, 0, 1, 230, 8, 34);
  rim(right, pad, -1, 0, 58, 5, 25, -1);
  rim(pad, foot, 0, -1, 190, 11, 26);
  rim(pad, foot, 1, 0, 103, 11, 48, -1);
  paint.globalAlpha = 1;
  paint.shadowColor = '#213d6566';
  paint.shadowOffsetY = 2 * S * dpr;
  paint.shadowBlur = 3.6 * S * dpr;
  paint.fillStyle = '#b1c8e0';
  paint.fill(bank);
  paint.shadowColor = 'transparent';
  paint.translate(0, -1.25);
  paint.fillStyle = '#fff';
  paint.fill(bank);
  paint.translate(0, 1.25);

  // Secondary branches start only once the ice reaches their junction.
  const fronts = Array.from({ length: cold ? 48 : 0 }, () => new Path2D());
  function fern(x, y, angle, length, start, level = 0) {
    const steps = Math.ceil(length / 2);
    const fork = between(0.7, 1.08);
    for (let j = 0; j < steps; j++) {
      const line = fronts[Math.min(47, j + start)];
      line.moveTo(x, y);
      angle += between(-0.07, 0.07);
      x += Math.cos(angle) * 2;
      y += Math.sin(angle) * 2;
      line.lineTo(x, y);
      if (j > 1 && j % 2 && level < 2) {
        const side = (1 - j / steps) * length * 0.48;
        for (const sign of [-1, 1]) fern(x, y, angle + sign * fork, side * between(0.6, 1), start + j + 1, level + 1);
      }
    }
  }
  if (cold) {
    for (const [x, y, a, sign] of [[pad, pad, 0, 1], [right, pad, Math.PI, -1], [pad, foot, 0, -1]]) {
      for (const slope of [0.24, 0.68, 1.19, 1.45]) fern(x, y, a + sign * slope, between(36, 62), Math.floor(rnd() * 13));
    }
    paint.beginPath();
    paint.rect(pad, pad, right - pad, foot - pad);
    paint.clip();
    paint.globalCompositeOperation = 'destination-over';
    paint.strokeStyle = '#effaffc9';
    paint.lineWidth = small ? 1.15 : 0.77;
    paint.lineCap = 'round';
  }
  let grown = 0;
  const marks = [];
  let dirty = true, next = Infinity;
  function wipe(x, y, radius, now) {
    if (x < -radius || x > W + radius || y < -radius || y > foot + radius) return false;
    const side = Math.min(x - pad, right - x);
    const reach = radius + (cold ? 54 : 32);
    if (side > reach && (x > 116 || foot - y > reach)) return false;
    if (x > 121 && y > foot - 49) return false;
    // Keep the most recent pass through a spot. Repeated strokes along
    // one edge need only one set of holes when the frost grows back.
    const last = marks.at(-1);
    if (last && Math.hypot(last.x - x, last.y - y) < 2) {
      last.r = Math.max(last.r, radius);
      last.at = now;
    } else {
      const old = marks.findIndex((m) => (m.x - x) ** 2 + (m.y - y) ** 2 < 36 && m.r <= radius + 3);
      if (old >= 0) marks.splice(old, 1);
      if (marks.length >= 96) marks.shift();
      marks.push({ x, y, r: radius, at: now });
    }
    // The newest stroke is cheap. Only replay older strokes when they
    // actually start to close, or a newly grown fern reaches them.
    g.globalCompositeOperation = 'destination-out';
    circle(g, x, y, radius);
    g.globalCompositeOperation = 'source-over';
    next = Math.min(next, now + 4);
    return true;
  }
  function draw(ctx, now, still) {
    const count = still ? fronts.length : Math.min(fronts.length, 16 + Math.floor(now * 4.5));
    while (grown < count) { paint.stroke(fronts[grown++]); dirty = true; }
    if (dirty || now >= next) {
      g.clearRect(0, 0, W, H / S);
      copy(original, g);
      g.globalCompositeOperation = 'destination-out';
      let alive = 0;
      g.beginPath();
      for (const m of marks) {
        const r = m.r * (1 - smooth(clamp((now - m.at - 4) / 18)));
        if (r < 0.15) continue;
        g.moveTo(m.x + r, m.y);
        g.arc(m.x, m.y, r, 0, turn);
        marks[alive++] = m;
      }
      g.fill();
      marks.length = alive;
      g.globalCompositeOperation = 'source-over';
      dirty = false;
      next = alive ? Math.max(marks[0].at + 4, now + 0.18) : Infinity;
    }
    copy(visible, ctx);
  }
  return { wipe, draw };
}

// Lumps, from the same handful of snow, seen from different sides as they tumble.
function lump(layer, S, between) {
  const [sprite, g] = layer(24 * S, 24 * S);
  g.scale(S, S);
  const fill = g.createLinearGradient(10, 4, 14, 21);
  fill.addColorStop(0, '#fff');
  fill.addColorStop(0.55, '#f3f9ff');
  fill.addColorStop(1, '#96b2d2');
  g.fillStyle = fill;
  circle(g, 12, 12, 7.8);
  for (let i = 0; i < 15; i++) circle(g, 12 + Math.sin(i * 2.4) * 6, 12 + Math.cos(i * 2.4) * 6, between(2, 4.4));
  return sprite;
}

export function photoWinter(env) {
  const { S, H, P, layer, dpr, ledge, tapeHalf, tapeH, amount, by, small, face, edge, sky, push, dark, still, rnd, between, clamp, off, onWall, offWall, idle, fresh, plain } = env;
  const temperature = sky()?.f ?? 31;
  const dry = temperature < 28;
  const wet = clamp((temperature - 33) / 6);
  const packing = !dry && temperature <= 35;
  const glass = frost(env, dry);
  const lumps = Array.from({ length: 4 }, () => lump(layer, S, between));
  let now = 0, nextWind = 0, nextDrip = 2, nextPaint = 0, active = 0;
  let stale = true, growing = false;
  const falling = [];
  const crystals = [];
  const ice = [];
  let melt;
  const wind = () => {
    const air = sky();
    const cross = push() || (air ? air.wind * air.dir * 0.55 : 0);
    return cross + (air?.gust || 0) * Math.sign(cross) * 0.65;
  };

  // Three independent shelves. Nothing diffuses across a step in the tape. The photo behind has no tape, and one shelf.
  const left = plain ? W : clamp(Math.round(W / 2 - tapeHalf / S), 2, W / 2 - 2);
  const right = plain ? W : W - left;
  const shelves = plain ? [[0, W]] : [[0, left], [left, right], [right, W]];
  const depth = new Float32Array(W), goal = new Float32Array(W), floor = new Float32Array(W);
  const phase = between(0, turn);
  for (const [lo, hi] of shelves) {
    const taped = lo === left;
    const p = between(0, turn);
    for (let k = lo; k < hi; k++) {
      const end = Math.min(k - lo, hi - k - 1);
      const x = clamp(k + 0.5, left + 1.5, right - 1.5);
      floor[k] = taped ? ledge(x * S) / S : 0;
      const wave = 2.7 * Math.sin(k * 0.077 + p) + 1.3 * Math.sin(k * 0.154 + phase) + 0.32 * Math.sin(k * 0.36 + p);
      const size = (0.44 + 0.56 * amount) * (small ? 1.12 : 1) * (1 - wet * 0.14);
      const h = (by(16.7, 24.5) + wave) * (taped ? 0.66 : 1) * size;
      goal[k] = h * Math.sqrt(1 - Math.max(0, 1 - (end + 0.2) / (h * 1.52)) ** 2);
    }
  }

  if (fresh) growing = true; else depth.set(goal);

  // A single contour for each bank. The foot and the crown follow separate
  // curves. A thin, freshly landed dusting fades in rather than forming steps.
  const [drift, paint] = layer(292 * S, 80 * S);
  paint.scale(S, S);
  paint.translate(10, 60);
  const shape = new Float32Array(W);
  function paintSnow() {
    paint.clearRect(-10, -60, 292, 80);
    for (const [lo, hi] of shelves) {
      for (let i = lo; i < hi; i++) {
        let h = 0;
        for (let j = -5; j <= 5; j++) if (i + j >= lo && i + j < hi) h += (6 - Math.abs(j)) * depth[i + j];
        shape[i] = Math.max(0, h / 36 - 1.18);
      }
      for (let i = lo; i < hi; i++) {
        if (!shape[i]) continue;
        let end = i, peak = 0;
        while (end < hi && shape[end]) { peak = Math.max(peak, shape[end]); end++; }
        if (end - i < 7 || peak < 0.8) { i = end; continue; }
        const path = new Path2D();
        const foot = (k) => floor[k] + Math.min(shape[k] * 0.42, 1.65 + Math.sin(k * 0.11) * 0.62 + wet * Math.sin(k * 0.12 + phase) ** 8 * (0.73 + 0.7 * Math.sin(k * 0.17)));
        path.moveTo(i, floor[i]);
        for (let k = i; k < end; k++) path.lineTo(k + 0.5, floor[k] - shape[k]);
        path.quadraticCurveTo(end + 1, floor[end - 1], end - 1, foot(end - 1));
        for (let k = end - 2; k > i; k -= 2) path.lineTo(k + 0.5, foot(k));
        path.quadraticCurveTo(i - 0.5, foot(i), i, floor[i]);
        path.closePath();
        const opacity = smooth(clamp((peak - 0.8) / 2.65)) * clamp((end - i - 6) / 8);
        paint.save();
        paint.fillStyle = '#233c63';
        for (let z = 1; z <= 4; z++) {
          paint.translate(0, 1);
          paint.globalAlpha = opacity * (5 - z) * 0.028;
          paint.fill(path);
        }
        paint.restore();
        const slope = (floor[hi - 1] - floor[lo]) / (hi - lo - 1);
        const fill = paint.createLinearGradient(i + slope * peak, floor[i] - peak, i, floor[i] + 2);
        fill.addColorStop(0, '#f9fcff');
        fill.addColorStop(0.4, '#fff');
        fill.addColorStop(0.68, '#f4f9fe');
        fill.addColorStop(0.9, '#d6e4f3');
        fill.addColorStop(1, wet ? '#a9c3dd' : '#bfd3ea');
        paint.fillStyle = fill;
        paint.globalAlpha = opacity;
        paint.fill(path);
        paint.strokeStyle = '#b7ccdf5e';
        paint.lineWidth = 0.55;
        paint.stroke(path);
        paint.globalAlpha = 1;
        i = end;
      }
    }
    stale = false;
    nextPaint = now + 0.09;
  }

  // What comes off the print is kept as a place on it while it hangs, and as one on the wall once it's down
  function gone(q) {
    if (off()) { const p = onWall(q.x * S, q.y * S); q.x = p[0] / S; q.y = p[1] / S; }
    return q;
  }
  function scatter(x, y, vx, vy, r, chunk = false) {
    if (still() || falling.length >= (small ? 104 : 156)) return;
    falling.push(gone({ x, y, vx, vy, r, sprite: chunk ? lumps[Math.floor(rnd() * lumps.length)] : null,
      a: between(-1, 1), spin: between(-5, 5), age: 0, life: chunk ? 1.6 : between(0.45, 1.09),
      split: chunk && r > 5 ? between(0.13, 0.39) : Infinity }));
  }
  function spill(x, y, area, vx, vy) {
    if (still()) return;
    const r = Math.min(9, Math.sqrt(area * (dry ? 0.09 : 0.2)));
    if (r > 2.1) scatter(x, y, vx, vy, r, true);
    const n = Math.min(6, Math.ceil(area / (dry ? 17 : 24)));
    for (let j = 0; j < n; j++) scatter(x + between(-r, r), y, vx + between(-46, 46), vy + between(-69, 24), between(0.48, 1.66));
  }
  function disturb() {
    stale = growing = true;
    active = now + 0.65;
  }
  // Let material above the angle of repose run downhill. Alternate direction
  // on each pass so that the cut settles the same way from either side.
  function settle(passes) {
    let moved = false;
    const slope = dry ? 0.61 : wet ? 0.75 : 0.94;
    for (const [lo, hi] of shelves) {
      for (let pass = 0; pass < passes; pass++) {
        for (let i = lo; i < hi - 1; i++) {
          const k = pass % 2 ? hi - 2 - (i - lo) : i;
          const d = depth[k] - depth[k + 1] + floor[k + 1] - floor[k];
          if (Math.abs(d) <= slope) continue;
          const transfer = (d - Math.sign(d) * slope) * 0.49;
          if (Math.abs(transfer) > 0.015) moved = true;
          depth[k] -= transfer;
          depth[k + 1] += transfer;
        }
      }
    }
    return moved;
  }
  // Narrow pillars lose their footing. A bank cut close to an end falls outwards.
  function collapse(vx) {
    for (const [lo, hi] of shelves) {
      for (let i = lo; i < hi; i++) {
        if (depth[i] < 0.75) continue;
        let j = i, area = 0, peak = 0;
        while (j < hi && depth[j] >= 0.75) {
          area += depth[j];
          peak = Math.max(peak, depth[j++]);
        }
        if (j - i < Math.max(10, peak * 1.32)) {
          const k = (i + j) >> 1;
          const dir = i - lo < hi - j ? -1 : 1;
          spill(k, floor[k] - peak / 2, area, dir * 65 + vx * 0.05, -9);
          depth.fill(0, i, j);
        }
        i = j;
      }
    }
  }
  function land(x, y, r) {
    const k = Math.floor(x / S);
    if (k < 0 || k >= W || y / S < floor[k] - depth[k] || y / S > floor[k] + 3) return false;
    if (growing) {
      for (let i = Math.max(0, k - 7); i <= Math.min(W - 1, k + 7); i++) {
        if (depth[i] < goal[i]) depth[i] = Math.min(goal[i], depth[i] + r * 0.27 * Math.exp(-((i - k) ** 2) / 19));
      }
    }
    return true;
  }

  // Scoop only from the bank under the hand. A hollow is deepest in
  // the middle and takes no more than the hand can carry.
  function cut(x, y, room) {
    const lo = x < left ? 0 : right, hi = x < left ? left : W;
    let area = 0;
    const start = Math.max(lo, Math.floor(x - 15)), end = Math.min(hi, x + 15);
    for (let k = start; k < end; k++) {
      const half = Math.sqrt(Math.max(0, 225 - (k + 0.5 - x) ** 2));
      const take = Math.min(depth[k], Math.max(0, y + half + depth[k])) * half / 15;
      depth[k] -= take;
      area += take;
    }
    if (area > room + 6) spill(x, y, (area - room) * 0.18, between(-20, 20), -12);
    if (area) disturb();
    return Math.min(room, area);
  }
  function shed(x, power, dir) {
    // Find snow that still has a footing after the hand went by.
    let nearest = -1, distance = Infinity;
    for (let k = 0; k < W; k++) if (depth[k] > 2 && Math.abs(k - x) < distance) {
      nearest = k;
      distance = Math.abs(k - x);
    }
    if (nearest < 0) return;
    const [lo, hi] = shelves.find(([a, b]) => nearest >= a && nearest < b);
    for (let i = Math.max(lo, nearest - 26); i < Math.min(hi, nearest + 26); i += 12) {
      let area = 0;
      for (let k = i; k < Math.min(i + 12, hi); k++) {
        const take = depth[k] * power * clamp(1 - Math.abs(k - nearest) / 32);
        depth[k] -= take;
        area += take;
      }
      if (area > 2) spill(i, floor[i] - depth[i], area, dir * 43, between(-22, 4));
    }
    collapse(0);
    disturb();
  }
  const ball = snowball(env, { depth, floor, left, right, cut, shed, disturb, spill });
  // The banks overhang the paper. Extend its pan-y touch area just to their
  // tops so a horizontal push can start there too. The canvas stays inert.
  const banks = [];
  if (!plain && matchMedia('(pointer: coarse)').matches) for (const [lo, hi] of shelves) {
    if (lo === left) continue;
    const h = Math.max(...goal.subarray(lo, hi)) * S;
    const bank = document.createElement('span');
    bank.setAttribute('aria-hidden', 'true');
    Object.assign(bank.style, { position: 'absolute', left: `${lo * S}px`, width: `${(hi - lo) * S}px`, height: `${h}px`, top: `${-h}px` });
    env.fig.append(bank);
    banks.push(bank);
  }
  function brush(px, py, dx, dy, hover) {
    const x = px / S, y = py / S, vx = dx / S, vy = dy / S;
    const radius = small ? 18 : 14;
    // A grazing swipe takes the soft lip with it, even when the pointer
    // barely skims the top of the paper.
    const rim = env.box.y / S;
    const reach = y < rim && y > -6 ? Math.max(radius, rim + 8 - y) : radius;
    if (glass.wipe(x, y, reach, now) && rnd() < 0.36) {
      scatter(x, y, dx * 0.13 + between(-20, 20), dy * 0.1 - 22, between(0.6, 1.6));
    }
    if (y < -68 || y > 25) return;
    // A mouse coming in to pick up snow only dusts the surface.
    const graze = hover && (Math.abs(vx) < 370 || Math.abs(vx) <= Math.abs(vy));
    let area = 0, centre = 0, height = 0;
    for (let k = Math.max(0, Math.floor(x - 20)); k < Math.min(W, x + 20); k++) {
      if (depth[k] <= 0) continue;
      const half = Math.sqrt(Math.max(0, 400 - (k + 0.5 - x) ** 2));
      const top = floor[k] - depth[k];
      if (!half || y + half <= top || y - half >= floor[k] + 2) continue;
      const cut = Math.min(depth[k], y + half - top) * (graze ? 0.15 : 1);
      area += cut;
      centre += k * cut;
      height += (top + cut * 0.5) * cut;
      depth[k] -= cut;
    }
    if (!area) return;
    centre /= area;
    height /= area;
    spill(centre, height, area, vx * between(0.12, 0.27), Math.min(0, vy * 0.18) - between(10, 55));
    collapse(vx);
    settle(still() ? 45 : 4);
    disturb();
  }

  function shaken(power, dir) {
    if (power < 0.1) return;
    ball.shaken(power, dir);
    for (const [lo, hi] of shelves) {
      for (let i = lo; i < hi; i += 12) {
        let area = 0;
        const loose = clamp((power - 0.1) * between(0.82, 1.34) * (packing ? 0.88 : 1.1));
        for (let k = i; k < Math.min(i + 12, hi); k++) {
          area += depth[k] * loose;
          depth[k] *= 1 - loose;
        }
        if (area > 1) spill(i + 5, floor[i] - depth[i], power * area, power * (dir * 119 + between(-56, 56)), between(-88, 6) * power);
      }
    }
    for (const q of ice) if (power > q.fragile) snap(q);
    collapse(0);
    disturb();
  }

  // Branches repeat at sixty degrees, including all their smaller side shoots.
  function crystal(x, y) {
    const arms = new Path2D();
    const forks = Array.from({ length: 3 + Math.floor(rnd() * 3) }, (_, i) => ({
      at: 4 + 2.85 * i, length: between(2, 7), spread: between(0.63, 1.07),
    }));
    for (let j = 0; j < 6; j++) {
      const a = j * turn / 6;
      const point = (u, v) => arms.lineTo(u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a));
      arms.moveTo(0, 0);
      point(19, 0);
      for (const f of forks) for (const side of [-1, 1]) {
        const h = f.length * Math.cos(f.spread), w = f.length * Math.sin(f.spread) * side;
        arms.moveTo(f.at * Math.cos(a), f.at * Math.sin(a));
        point(f.at + h, w);
        if (f.length > 4) {
          point(f.at + h / 2, w / 2);
          point(f.at + h / 2 + 2.4, w / 2);
        }
      }
    }
    if (crystals.length === 4) crystals.shift();
    crystals.push({ arms, x, y, a: between(0, 1), born: now });
  }
  // Leave space for the crystal's tips and for the small drift as it melts.
  const safe = (x, y) => Math.hypot((x - 133) / 119, (y - 153) / 140) > 1 &&
    (x < 92 || x > W + 20 || y < H / S - 102 || y > H / S + 20);
  function tap(p, air) {
    const x = p.x / S, y = p.y / S;
    let nearest = null;
    for (const q of ice) {
      if (q.h < 2 || y < q.y - 6 || y > q.y + q.h + 10 || Math.abs(x - q.x) > 10) continue;
      if (!nearest || Math.abs(x - q.x) < Math.abs(x - nearest.x)) nearest = q;
    }
    if (nearest) return snap(nearest);
    let pick, at, best = small ? 29 : 25;
    for (const f of air) {
      const [fx, fy] = offWall(f.x, f.y);
      const d = Math.hypot(fx - p.x, fy - p.y) / S;
      if (d < best && f.life && edge(fx, fy) > 0.24 && safe(fx / S, fy / S)) { pick = f; at = [fx, fy]; best = d; }
    }
    if (pick) {
      pick.life = 0;
      crystal(at[0] / S, at[1] / S);
    } else if (safe(x, y) && x > -8 && x < W + 8 && y > -36 && y < H / S - 55) {
      crystal(x, y);
    } else shaken(0.24, x < W / 2 ? 1 : -1);
  }

  function held(p, secs, dt) {
    const x = p.x / S, y = p.y / S;
    if (!safe(x, y) || x < -8 || x > W + 8 || y < -49) return;
    const r = 24 * Math.sqrt(clamp((secs - 0.35) / 1.55));
    const k = clamp(Math.floor(x), 0, W - 1);
    const top = floor[k] - depth[k];
    const frosted = glass.wipe(x, y, r, now);
    if (!frosted && (y < top - 21 || y > floor[k] + 5)) return;
    melt = { x, y, r, at: now };
    for (let i = Math.max(0, k - 24); i < Math.min(W, k + 25); i++) {
      const half = Math.sqrt(Math.max(0, r * r - (i - x) ** 2));
      if (half > 0 && y - half < floor[i] && y + half > floor[i] - depth[i]) {
        depth[i] = Math.max(0, depth[i] - dt * half * 1.8);
        disturb();
      }
    }
  }

  // Water collects in the same low spots. A neck forms as a drop gets heavy.
  const water = [];
  function drip(x, y, r = 1) {
    if (water.length < 14) water.push(gone({ x, y, r, age: 0, vy: 0 }));
  }
  if (temperature <= 36) {
    for (const [u, size, tape] of [[97, 10, true], [104, 17, true], [173, 9, true], [15, 12], [22, 24], [27, 9], [231, 12], [250, 18]]) {
      if (tape && plain) continue;
      const x = u + between(-1.5, 1.5);
      const y = tape ? ledge(x * S) / S + tapeH / S - 1 : H / S - 1;
      const max = size * between(0.76, 1.18) * (dry ? 0.82 : 1) * amount;
      ice.push({ x, y, max, h: fresh ? 0 : max * between(0.6, 1), fragile: between(0.46, 0.93), until: 0 });
    }
  }
  function snap(q) {
    if (q.h < 2) return;
    falling.push(gone({ x: q.x, y: q.y, icicle: q.h, r: 2, vx: between(-32, 32), vy: 20, a: 0, spin: between(-3, 3), age: 0, life: 1.25, split: Infinity }));
    spill(q.x, q.y, 16, 0, -4);
    q.h = 0;
    q.until = now + 3;
  }
  function icicle(g, h) {
    const w = Math.min(3.32, h * 0.23);
    g.beginPath();
    g.moveTo(-w * 1.25, 0);
    g.quadraticCurveTo(-w * 0.54, h * 0.08, -w * 0.58, h * 0.35);
    g.lineTo(-0.4, h);
    g.lineTo(0.5, h);
    g.lineTo(w * 0.64, h * 0.29);
    g.quadraticCurveTo(w * 0.73, 1, w * 1.36, 0);
    g.closePath();
    g.fillStyle = '#b3d7f3ba';
    g.fill();
    g.strokeStyle = '#7ca2cc5e';
    g.lineWidth = 0.6;
    g.stroke();
    g.beginPath();
    g.moveTo(-w * 0.54, 1);
    g.lineTo(0, h - 1);
    g.lineTo(w * 0.16, 2);
    g.fillStyle = '#ffffffde';
    g.fill();
  }

  // The print was taken down. The banks and the icicles have nothing to stand on any more
  function unhung() {
    // Until now these were places on the print
    for (const list of [falling, water, crystals]) for (const q of list) gone(q);
    for (const q of ice) { snap(q); q.h = 0; }
    for (const [lo, hi] of shelves) {
      // In clods of every size, from all through the bank
      for (let i = lo; i < hi;) {
        const end = Math.min(hi, i + Math.round(between(5, 21)));
        let area = 0;
        for (let k = i; k < end; k++) area += depth[k];
        if (area > 1) spill(between(i, end), floor[i] - depth[i] * rnd(), area, between(-42, 42), between(-52, 26));
        i = end;
      }
    }
    depth.fill(0);
    ball.cancel();
    melt = null;
    stale = true;
  }

  let started = false;
  function step(dt) {
    if (!started) return; // the print is being dressed with flakes already in the air
    now += dt;
    const breeze = wind(), rain = sky()?.rain || 0;
    const away = off();
    if (away) { growing = true; active = now; } // it starts to gather again once the print is back up
    if (growing && !away && !(plain && idle())) {
      if (now < active) {
        if (settle(Math.ceil(170 * dt)) && now + 0.069 >= nextPaint) stale = true;
      } else {
        growing = false;
        const rate = dt * (1.02 + (sky()?.snow || 0) * 0.65);
        for (let i = 0; i < W; i++) {
          const d = goal[i] - depth[i];
          if (Math.abs(d) < 0.002) continue;
          depth[i] += clamp(d, -rate, rate * (0.49 + goal[i] / 26));
          growing = true;
        }
        if (now >= nextPaint || !growing) stale = true;
      }
    }
    ball.step(dt, breeze);
    if (!away && dry && now > nextWind && Math.abs(breeze) > 0.14) {
      const k = Math.floor(between(6, W - 6));
      nextWind = now + between(0.22, 1) / Math.abs(breeze);
      if (depth[k] > 4) {
        for (let i = k - 5; i <= k + 5; i++) {
          depth[i] = Math.max(0, depth[i] - 0.85 * (1 - Math.abs(i - k) / 6));
          scatter(i, floor[i] - depth[i], breeze * between(54, 166), between(-61, -19), between(0.45, 1.42));
        }
        growing = stale = true;
      }
    }
    for (const q of ice) if (!away && now > q.until) q.h = Math.min(q.max, q.h + dt * q.max * 0.055);
    if (!away && now > nextDrip && temperature > 28) {
      nextDrip = now + between(2.3, 5.5) / (0.53 + wet + rain * 2);
      if (ice.length) {
        const q = ice[Math.floor(rnd() * ice.length)];
        if (q.h > 3) { drip(q.x, q.y + q.h, 1.48); q.h *= 0.93; }
      } else {
        const k = Math.floor(between(7, W - 7));
        if (depth[k] > 3) {
          drip(k, floor[k] + 2, between(1.55, 2.55));
          for (let i = k - 6; i <= k + 6; i++) depth[i] *= 1 - 0.19 * (1 - Math.abs(i - k) / 7);
          growing = stale = true;
          if (rnd() < 0.28 + rain * 0.5) spill(k, floor[k], 54, breeze * 25, 9);
        }
      }
    }
    for (let i = water.length - 1; i >= 0; i--) {
      const q = water[i];
      q.age += dt;
      if (q.age > 0.9) { q.vy += dt * 806; q.y += q.vy * dt; }
      if (q.age > 2.15 || q.y > (H + P) / S) water.splice(i, 1);
    }
    for (let i = falling.length - 1; i >= 0; i--) {
      const q = falling[i];
      const heavy = q.sprite || q.icicle;
      const drag = Math.exp(-(heavy ? 0.88 : 2.8) * dt);
      q.age += dt;
      q.vx = q.vx * drag + breeze * dt * (heavy ? 45 : 129);
      q.vy = q.vy * drag + (heavy ? 762 : 139 + q.r * 66) * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.a += q.spin * dt;
      if (q.age > q.split) {
        q.split = Infinity;
        q.r *= 0.63;
        spill(q.x, q.y, q.r ** 2 * 3, q.vx + between(-55, 55), q.vy - 16);
      }
      if (q.age > q.life || q.y > (H + P) / S) falling.splice(i, 1);
    }
    if (melt && now - melt.at > 4.5) melt = null;
    if (crystals.length && now - crystals[0].born > 2.45) crystals.shift();
  }
  function draw(g, a) {
    started = true;
    g.save();
    g.scale(S, S);
    // Frost creeps over a photo that was covered
    g.globalAlpha = fresh && !still() ? smooth(clamp(now / 16)) : 1;
    glass.draw(g, now, still());
    g.globalAlpha = 1;
    if (stale) paintSnow();
    g.drawImage(drift, -10, -60, drift.width / (dpr * S), drift.height / (dpr * S));
    const hung = still() && !off();
    for (const q of ice) if (q.h > 1 || hung) {
      g.save();
      g.translate(q.x, q.y);
      icicle(g, hung ? q.max : q.h);
      g.restore();
    }
    if (still()) { g.restore(); return; }
    ball.draw(g, a);
    if (melt) {
      const { x, y, r, at } = melt;
      g.globalAlpha = clamp(1 - (now - at) / 4.5);
      // Only the glints that catch the light describe the rim.
      g.lineCap = 'round';
      g.lineWidth = 1.65;
      g.strokeStyle = '#4c739332';
      g.beginPath();
      g.arc(x, y, r, 0.52, 2.54);
      g.stroke();
      g.strokeStyle = '#f2fcffcb';
      g.lineWidth = 0.92;
      g.beginPath();
      g.arc(x, y, Math.max(0, r - 0.8), 0.63, 1.87);
      g.stroke();
      g.beginPath();
      g.arc(x, y, r + 0.4, 3.95, 4.72);
      g.stroke();
      g.fillStyle = '#a9cbde9a';
      circle(g, x + r * 0.21, y + r, r * 0.08);
      g.fillStyle = '#fff';
      circle(g, x + r * 0.18, y + r * 0.98, r * 0.031);
    }
    g.restore();
    g = a;
    g.save();
    env.withPrint(g);
    g.scale(S, S);
    for (const q of water) {
      const r = q.r * Math.sqrt(clamp(q.age / 0.9));
      g.globalAlpha = edge(q.x * S, q.y * S) * face(q.x * S, q.y * S);
      g.fillStyle = '#86abce94';
      g.beginPath();
      g.ellipse(q.x, q.y + r, r, r * (q.vy ? 1.75 : 1.25), 0, 0, turn);
      g.fill();
      g.fillStyle = '#fff';
      circle(g, q.x - r * 0.29, q.y + r * 0.62, r * 0.44);
    }
    for (const f of crystals) {
      const age = now - f.born;
      const z = smooth(clamp(age / 0.48)) * Math.sqrt(clamp((2.45 - age) / 0.75));
      g.save();
      g.translate(f.x + wind() * age * 3, f.y + age ** 2 * 3.4);
      g.rotate(f.a + age * 0.28);
      g.scale(z, z);
      g.globalAlpha = clamp((2.45 - age) / 0.54) * edge(f.x * S, f.y * S);
      g.lineCap = 'round';
      g.strokeStyle = '#7299bd8a';
      g.lineWidth = 1.87;
      g.stroke(f.arms);
      g.lineWidth = 1.06;
      g.strokeStyle = '#f9feff';
      g.stroke(f.arms);
      g.restore();
    }
    for (const q of falling) {
      const x = q.x * S, y = q.y * S;
      const fade = edge(x, y);
      if (!fade) continue;
      const signature = !off() && q.x > 109 && q.x < W && q.y > H / S - 85 && q.y < H / S;
      g.globalAlpha = fade * (signature ? 0.09 : face(x, y) ** 2) * clamp((q.life - q.age) * 3);
      if (q.sprite || q.icicle) {
        const r = q.r * 1.32;
        g.save();
        g.translate(q.x, q.y);
        g.rotate(q.a);
        if (q.icicle) icicle(g, q.icicle);
        else g.drawImage(q.sprite, -r, -r, r * 2, r * 2);
        g.restore();
      } else {
        g.fillStyle = dark() || (x > 0 && x < W * S && y > 0 && y < H) ? '#fff' : '#bfd3e8';
        circle(g, q.x, q.y, q.r);
      }
    }
    g.restore();
  }
  return {
    calm() { falling.length = crystals.length = 0; },
    step, draw, brush, land, unhung, tap, held, shaken,
    stop() { for (const bank of banks) bank.remove(); },
    canPack: ball.canPack, pointer: ball.pointer, release: ball.release, cancel: ball.cancel,
    quick: () => !!(falling.length || ball.quick() || crystals.length),
  };
}
