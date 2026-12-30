// The pendulum and the loose print. Distances in CSS pixels, times in seconds.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// One moment of the pendulum. a: degrees from rest, v: degrees a second, lean: where the wind holds it
export function swing({ a, v }, dt, lean = 0) {
  const acc = -52 * (a - lean) - 1.35 * v - 0.012 * v * Math.abs(v);
  v += acc * dt;
  return { a: a + v * dt, v };
}

// Keep the large movements separate from the flex of the paper. A thin plate can
// turn freely but it's very hard to stretch. Its grid moves along the normal,
// then the edges and both diagonals of each cell pull it back to length.
const cols = 8;
const rows = 12;
const stride = cols + 1;
const level = Math.PI / 2;

export function paper({ w, h, x, y, angle, floor, left, right, top, end, pin, speed, start = { x, y, angle } }) {
  const grid = [];
  const links = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols - 0.5, v = j / rows - 0.5;
    const p = { u, v, x: u * w, y: v * h, z: 0, vz: 0, dx: 0, dy: 0, sx: 0, sy: 0 };
    const corner = (u * end + 0.5) * (0.5 - v);
    p.peel = 0.132 * corner ** 3.1;
    p.rest = (0.004 + 0.024 * corner ** 3) * 4 * u * u;
    p.midX = j * stride + cols / 2;
    p.midY = rows / 2 * stride + i;
    const link = (q) => links.push({ p, q, x: p.x - q.x, y: p.y - q.y });
    const n = grid.length;
    if (i) link(grid[n - 1]);
    if (j) {
      link(grid[n - stride]);
      if (i) link(grid[n - stride - 1]);
      if (i < cols) link(grid[n - stride + 1]);
    }
    grid.push(p);
  }
  const b = { w, h, grid, cols, rows, x: start.x, y: start.y, a: start.angle, pitch: 0, yaw: 0,
    vx: 0, vy: 0, va: 0, vp: 0, vr: 0, time: 0, quiet: 0, pinned: true, floor };
  let gravity = h * 5.1;
  let inertia = (w * w + h * h) / 12;
  let tiltInertia = h * h / 12;
  let kick = 0, wave = 0, impactSide = 0;
  let curl = 0, trail = 0;
  let grip = 0;
  let released = false;

  // The near edge slides along the line. Look down a little, with a long
  // lens. This homography is also the transform of the real figure.
  function project() {
    const ca = Math.cos(b.a), sa = Math.sin(b.a);
    const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch);
    const cr = Math.cos(b.yaw), sr = Math.sin(b.yaw);
    const depth = 0.15 / h;
    const foot = (h * ca + w * Math.abs(sa)) / 2;
    const z = foot * sp;
    const offset = foot * cp - (foot * cp + 0.19 * z) / (1 - depth * z);
    b.xx = ca * cr + sa * sp * sr;
    b.xy = -sa * cr + ca * sp * sr;
    b.xz = cp * sr;
    b.yx = sa * (cp + 0.19 * sp);
    b.yy = ca * (cp + 0.19 * sp);
    b.yz = 0.19 * cp - sp;
    b.zx = depth * (ca * sr - sa * sp * cr);
    b.zy = depth * (-sa * sr - ca * sp * cr);
    b.zz = -depth * cp * cr;
    b.cy = b.y + offset;
    let min = Infinity, max = -Infinity, low = -Infinity;
    for (const p of grid) {
      const u = p.x + p.dx, v = p.y + p.dy;
      const k = 1 + b.zx * u + b.zy * v + b.zz * p.z;
      p.depth = k;
      p.sx = (b.xx * u + b.xy * v + b.xz * p.z) / k;
      p.sy = (b.yx * u + b.yy * v + b.yz * p.z) / k;
      min = Math.min(min, p.sx);
      max = Math.max(max, p.sx);
      low = Math.max(low, p.sy);
    }
    // The margins are hard stops, even in a very narrow column.
    if (b.x + min < left) { b.x = left - min; b.vx = Math.max(0, -b.vx * 0.22); }
    const limit = right - Math.min(0.075 * w, 0.32 * Math.max(0, right - left - w)) * sp * sp;
    if (b.x + max > limit) { b.x = limit - max; b.vx = Math.min(0, -b.vx * 0.22); }
    b.cy = Math.min(b.cy, floor - low);
    b.gap = Math.max(0, floor - b.y - foot * cp);
  }

  // Bilinear interpolation also lets the weather leave a curved edge.
  function at(x, y) {
    const u = x * cols / w, v = y * rows / h;
    const i = clamp(Math.floor(u), 0, cols - 1), j = clamp(Math.floor(v), 0, rows - 1);
    const n = j * stride + i;
    const mix = (a, d) => a + (d - a) * (v - j);
    const along = (k, key) => grid[k][key] + (grid[k + 1][key] - grid[k][key]) * (u - i);
    return [b.x + mix(along(n, 'sx'), along(n + stride, 'sx')), b.cy + mix(along(n, 'sy'), along(n + stride, 'sy'))];
  }
  function local(x, y) {
    x -= b.x;
    y -= b.cy;
    const a = b.xx - x * b.zx, d = b.xy - x * b.zy;
    const e = b.yx - y * b.zx, f = b.yy - y * b.zy;
    const det = a * f - d * e;
    return [clamp((x * f - y * d) / det, -w / 2, w / 2), clamp((a * y - e * x) / det, -h / 2, h / 2)];
  }

  // Test the two triangles drawn in each cell. A raised corner can sit
  // outside the flat figure. Use the same perspective for the grip as the GPU.
  function hit(x, y) {
    x -= b.x;
    y -= b.cy;
    function inside(a, c, d) {
      const cx = c.sx - a.sx, cy = c.sy - a.sy;
      const dx = d.sx - a.sx, dy = d.sy - a.sy;
      const det = cx * dy - cy * dx;
      if (!det) return;
      const u = ((x - a.sx) * dy - (y - a.sy) * dx) / det;
      const v = ((y - a.sy) * cx - (x - a.sx) * cy) / det;
      if (u < 0 || v < 0 || u + v > 1) return;
      const i = (1 - u - v) / a.depth, j = u / c.depth, k = v / d.depth;
      return [w * (i * a.u + j * c.u + k * d.u) / (i + j + k), h * (i * a.v + j * c.v + k * d.v) / (i + j + k)];
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const n = j * stride + i;
      const a = grid[n + 1], c = grid[n + stride];
      const point = inside(grid[n], a, c) || inside(grid[n + stride + 1], a, c);
      if (point) return point;
    }
  }

  // Keep the wave, curl and angular momentum when the layout changes.
  function resize(next) {
    const sx = next.w / w, sy = next.h / h;
    start.x = next.x + (start.x - x) * sx;
    start.y = next.y + (start.y - y) * sy;
    b.x = next.x + (b.x - x) * sx;
    b.y = next.floor + (b.y - floor) * sy;
    b.vx *= sx;
    b.vy *= sy;
    for (const p of grid) {
      p.x *= sx;
      p.y *= sy;
      p.dx *= sx;
      p.dy *= sy;
      p.z *= sy;
      p.vz *= sy;
    }
    for (const link of links) { link.x *= sx; link.y *= sy; }
    ({ w, h, x, y, angle, floor, left, right, top, pin } = next);
    Object.assign(b, { w, h, floor });
    gravity = h * 5.1;
    inertia = (w * w + h * h) / 12;
    tiltInertia = h * h / 12;
    project();
  }

  // No simulation or intermediate frames while motion is held.
  function settle() {
    b.pinned = false;
    b.time = Math.max(1, b.time);
    b.pitch = level;
    b.a = b.yaw = 0;
    b.x = x;
    b.y = floor;
    b.vx = b.vy = b.va = b.vp = b.vr = 0;
    kick = curl = grip = trail = 0;
    for (const p of grid) {
      p.z = h * p.rest;
      p.dx = p.dy = p.vz = 0;
    }
    project();
  }

  // Work in the moving plane. Normal air pressure at the cells produces
  // both drag and a moment, strongest as the broad side meets the air.
  function flex(dt, hand, returning, wind) {
    const sp = Math.sin(b.pitch), cp = Math.cos(b.pitch);
    const normal = -b.vy * sp - wind * w * Math.sin(b.yaw);
    let lift = 0, torque = 0, bend = 0;
    const near = Math.max(0, 1 - (floor - b.y) / (h * 0.16));
    // The peeled corner unrolls slowly. Air trapped behind the paper
    // supports a bow until the gap closes and it can escape sideways.
    curl += ((b.pinned ? 1 : 0) - curl) * dt * (b.pinned ? 18 : 4.8);
    const moving = clamp((b.vp + b.vy / h) * 0.35, -1, 1);
    const bow = (returning ? 0.035 : 0.057) * moving * (1 - near);
    trail += (clamp(b.vx / w, -1, 1) - trail) * dt * 12;
    wave += dt;
    grip += ((hand ? 1 : 0) - grip) * dt * 19;
    for (let n = 0; n < grid.length; n++) {
      const p = grid[n];
      const air = normal + b.vp * p.y - b.vr * p.x + p.vz;
      const force = -air * Math.abs(air) * 1.42 / h;
      lift -= force * sp;
      torque += force * p.y;
      // Compression starts at the foot. A broad pulse travels up the
      // stock, arriving a little earlier on the side that took the blow.
      const across = p.u * end + 0.5;
      const fromFoot = 0.5 - p.v;
      const phase = (fromFoot - wave * 3.3 - p.u * impactSide * 0.11) * 2.35;
      const pulse = wave < 0.65 ? kick * Math.exp(-phase * phase) * (1 - 0.55 * fromFoot) : 0;
      let hold = 0;
      if (hand) {
        const dx = p.u - hand.u / w, dy = p.v - hand.v / h;
        hold = 0.068 * Math.exp(-6 * (dx * dx + dy * dy)) - 0.034 * dy - trail * dx * 0.06;
      }
      const target = h * (
        curl * p.peel
        + grip * hold + pulse
        + bow * (1 - 4 * p.v * p.v) * (1 - 0.25 * across)
        + 0.072 * sp * cp * (p.u * p.u * 4 - 0.2)
        + near * p.rest);
      let curvature = 0;
      if (p.u > -0.5 && p.u < 0.5) curvature += grid[n - 1].z + grid[n + 1].z - 2 * p.z;
      if (p.v > -0.5 && p.v < 0.5) curvature += grid[n - stride].z + grid[n + stride].z - 2 * p.z;
      p.vz += ((target - p.z) * 970 + curvature * 1380 - p.vz * 36 + force * 0.08) * dt;
    }
    for (const p of grid) {
      p.z = clamp(p.z + p.vz * dt, -0.07 * h, 0.135 * h);
      if (near > 0) p.z = Math.max(p.z, b.y + p.y * cp - floor);
      bend = Math.max(bend, Math.abs(p.z));
      p.dx = p.dy = 0;
    }
    // Integrate the length taken up by each bend, then centre it.
    for (let i = 0; i < grid.length; i++) {
      const p = grid[i];
      if (p.u !== 0.5) {
        const q = grid[i + 1];
        q.dx = p.dx - 0.5 * (p.z - q.z) ** 2 * cols / w;
      }
      if (p.v !== 0.5) {
        const q = grid[i + stride];
        q.dy = p.dy - 0.5 * (p.z - q.z) ** 2 * rows / h;
      }
    }
    for (let i = 0; i < grid.length; i++) {
      const p = grid[i];
      if (p.u !== 0) p.dx -= grid[p.midX].dx;
      if (p.v !== 0) p.dy -= grid[p.midY].dy;
    }
    for (const { p, q, x, y } of links) {
      const dx = x + p.dx - q.dx, dy = y + p.dy - q.dy, dz = p.z - q.z;
      const loss = 0.25 * (dx * dx + dy * dy + dz * dz - x * x - y * y) / (x * x + y * y);
      p.dx -= dx * loss;
      p.dy -= dy * loss;
      q.dx += dx * loss;
      q.dy += dy * loss;
    }
    kick *= Math.exp(-dt * 1.2);
    b.bend = bend;
    if (!hand && !returning && !b.pinned) {
      b.vy += lift * dt / grid.length;
      b.vp += torque * dt / (tiltInertia * grid.length);
    }
  }

  function step(dt, hand, returning, wind) {
    b.time += dt;
    let hit = 0;
    flex(dt, hand, returning, wind);
    const ca = Math.cos(b.a), sa = Math.sin(b.a);
    const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch);
    if (b.pinned) {
      // The last bit of glue carries the weight off centre until it tears.
      const r = -pin * end;
      b.va += (gravity * (-r * ca - h * sa / 2) / (inertia + h * h / 4) - 3 * b.va) * dt;
      b.a += b.va * dt;
      b.x = start.x + r * (Math.cos(start.angle) - Math.cos(b.a)) + h * (Math.sin(start.angle) - Math.sin(b.a)) / 2;
      b.y = start.y + r * (Math.sin(start.angle) - Math.sin(b.a)) - h * (Math.cos(start.angle) - Math.cos(b.a)) / 2;
      b.yaw -= end * dt * 0.38;
      b.pitch += dt * 0.26;
      if (b.time > 0.19 - speed * 0.057) {
        b.pinned = false;
        b.vx = -b.va * h / 2;
        b.vy = -r * b.va;
        b.vp = 0.45 + 0.48 * speed;
        b.vr = -end * 0.45;
      }
    } else {
      if (returning) {
        // A damped grip carries it to the wall and presses it flat.
        b.vx += ((x - b.x) * 98 - b.vx * 19) * dt;
        b.vy += ((y - b.y) * 98 - b.vy * 19) * dt;
        b.va += ((angle - b.a) * 90 - b.va * 17) * dt;
        b.vp += (-b.pitch * 80 - b.vp * 17) * dt;
        b.vr += (-b.yaw * 100 - b.vr * 18) * dt;
      } else if (hand) {
        const [px, py] = at(hand.u + w / 2, hand.v + h / 2);
        const dx = hand.x - px, dy = hand.y - py;
        // A grip near the foot cannot stand it up through the floor.
        const room = (floor - hand.y) / Math.max(1, h / 2 - hand.v);
        const lean = Math.acos(clamp((room - 0.15) / 0.85, 0.06, 1));
        b.vp += ((lean - b.pitch) * 148 - b.vp * 21) * dt;
        b.vx += (dx * 720 - b.vx * 46) * dt;
        b.vy += (dy * 720 - b.vy * 46) * dt;
        b.va += ((clamp((hand.u * dy - hand.v * dx) / inertia, -1, 1) * 24 - hand.u / w * 6) - b.a * 38 - b.va * 7) * dt;
        b.vr += (clamp(dx / w, -0.4, 0.4) * 24 - b.yaw * 55 - b.vr * 9) * dt;
      } else {
        // Squeeze-film damping. The last air leaves the narrow gap
        // slowly, letting the print glide before friction takes over.
        const cushion = 1 / (1 + ((floor - b.y) / (0.089 * h)) ** 2);
        b.vy += (gravity - (0.55 + 14 * cushion) * b.vy) * dt;
        b.vp -= 5 * cushion * b.vp * dt;
        b.vx += ((wind * 0.46 + b.yaw * sp * 9) * w - 1.3 * b.vx) * dt;
        b.va -= b.va * 1.4 * dt;
        b.vr -= (b.yaw * 13 * cp + b.vr * 4) * dt;
        b.vp += (0.65 * cp - b.vp * 0.75) * dt;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a = clamp(b.a + b.va * dt, -0.32, 0.32);
      b.yaw = clamp(b.yaw + b.vr * dt, -0.24, 0.24);
      b.pitch += b.vp * dt;
      if (b.pitch < 0) { b.pitch = 0; b.vp = Math.max(0, -0.12 * b.vp); }
      if (b.y < top) { b.y = top; b.vy = Math.max(0, -b.vy * 0.28); }
      if (b.pitch >= level) {
        b.pitch = level;
        if (b.vp > 1.1 && !hand && b.y > floor - 0.04 * h) {
          hit = b.vp * h * 0.35;
          b.vy = -hit * 0.23;
          b.vr += end * 0.19;
          b.vp *= -0.17;
          kick = 0.014;
          wave = 0;
        } else b.vp = 0;
      }
      // Normal impulse at the lowest corner. Its two moment arms are
      // different: one rocks it onto the edge, the other kicks the foot out.
      const side = Math.sign(b.a);
      const arm = (h * ca + w * Math.abs(sa)) / 2;
      const turn = (side * w * ca - h * sa) * cp / 2;
      const tip = b.pitch > level - 0.001 ? 0 : arm * sp;
      const deep = b.y + arm * cp - floor;
      if (deep >= 0 && !returning) {
        b.y -= deep;
        const into = b.vy + b.va * turn - b.vp * tip;
        if (into > 0) {
          const j = into * (into > h * 0.43 ? 1.23 : 1) / (1 + turn * turn / inertia + tip * tip / tiltInertia);
          b.vy -= j;
          b.va -= j * turn / inertia;
          b.vp += j * tip / tiltInertia;
          const friction = b.pitch < 0.75 || b.pitch > 1.55 ? 0.32 : 0.016;
          b.vx -= clamp(b.vx - arm * b.va * cp, -friction * j, friction * j);
          if (into > h * 0.48) {
            if (wave > 0.26) {
              wave = 0;
              impactSide = side;
              kick = Math.min(0.1, into * 0.105 / h) * cp;
            }
            hit = Math.max(hit, into);
            if (!released) { b.vp += 0.31 + speed * 0.32; released = true; }
          }
        }
        if (Math.abs(b.a) < 0.018 && Math.abs(b.va) < 0.38) b.va *= 0.45;
        if (b.pitch > 1.48 && !hand) {
          b.va *= 0.89;
          b.vx *= 0.8;
          b.vr *= 0.87;
        }
      }
      b.quiet = !hand && !returning && b.pitch > level - 0.005 && floor - b.y < 0.004 * h && Math.abs(b.vx) < 3 && Math.abs(b.vy) < h * 0.065 ? b.quiet + dt : 0;
    }
    project();
    return hit;
  }
  project();
  return Object.assign(b, { at, local, hit, resize, settle, step });
}
