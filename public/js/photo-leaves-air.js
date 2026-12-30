// ─── The air in front of the photo ───
//
// A small grid of moving air, a couple of fingers wide to a square. A cursor or a finger drags the air
// along with it, and the air keeps going after it has gone: it rolls up into the two eddies of a wake,
// carries them on, and dies away in a second or two. Petals and leaves ride in it (photo-leaves.js).
//
// It's the textbook way of doing it: carry the flow along itself, then take out whatever would squeeze
// the air, which is what makes it curl. Nothing is worked out while the air is at rest.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// wide, high: the space it covers, with its top left at left, top. cell: the size of one square
export function airOver(left, top, wide, high, cell) {
  const nx = Math.max(6, Math.ceil(wide / cell) + 2);
  const ny = Math.max(6, Math.ceil(high / cell) + 2);
  const n = nx * ny;
  let u = new Float32Array(n);
  let v = new Float32Array(n);
  let u0 = new Float32Array(n);
  let v0 = new Float32Array(n);
  const p = new Float32Array(n);
  const squeeze = new Float32Array(n);
  let moving = 0; // the fastest it's going anywhere, a rough figure
  let quiet = 9; // seconds since anything stirred it

  const gx = (x) => clamp((x - left) / cell + 0.5, 1, nx - 2.001);
  const gy = (y) => clamp((y - top) / cell + 0.5, 1, ny - 2.001);

  // Every square within r of a place: fn(index, how near 0 to 1, dx, dy)
  function near(x, y, r, fn) {
    const [cx, cy, cr] = [(x - left) / cell + 0.5, (y - top) / cell + 0.5, Math.max(1, r / cell)];
    for (let j = Math.max(1, Math.floor(cy - cr)); j <= Math.min(ny - 2, Math.ceil(cy + cr)); j++) {
      for (let i = Math.max(1, Math.floor(cx - cr)); i <= Math.min(nx - 2, Math.ceil(cx + cr)); i++) {
        const [dx, dy] = [(i - cx) / cr, (j - cy) / cr];
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) fn(j * nx + i, (1 - d2) * (1 - d2), dx, dy);
      }
    }
    quiet = 0;
  }

  // Carries the flow along itself: each square takes what the air upstream of it was doing
  function carry(dt) {
    [u, u0] = [u0, u];
    [v, v0] = [v0, v];
    const k = dt / cell;
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const at = j * nx + i;
        const x = clamp(i - u0[at] * k, 0.5, nx - 1.5);
        const y = clamp(j - v0[at] * k, 0.5, ny - 1.5);
        const [i0, j0] = [x | 0, y | 0];
        const [fx, fy] = [x - i0, y - j0];
        const a = j0 * nx + i0;
        const [w00, w10, w01, w11] = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
        u[at] = u0[a] * w00 + u0[a + 1] * w10 + u0[a + nx] * w01 + u0[a + nx + 1] * w11;
        v[at] = v0[a] * w00 + v0[a + 1] * w10 + v0[a + nx] * w01 + v0[a + nx + 1] * w11;
      }
    }
  }
  // Air can't pile up: whatever flows into a square has to leave it. Fixing that is what turns
  // a shove into a pair of eddies
  function settle() {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const at = j * nx + i;
        squeeze[at] = 0.5 * (u[at + 1] - u[at - 1] + v[at + nx] - v[at - nx]);
        p[at] *= 0.6; // last time's answer is a good first guess
      }
    }
    for (let round = 0; round < 10; round++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const at = j * nx + i;
          p[at] += 1.6 * ((p[at - 1] + p[at + 1] + p[at - nx] + p[at + nx] - squeeze[at]) * 0.25 - p[at]);
        }
      }
    }
    let most = 0;
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const at = j * nx + i;
        u[at] -= 0.5 * (p[at + 1] - p[at - 1]);
        v[at] -= 0.5 * (p[at + nx] - p[at - nx]);
        const s = Math.abs(u[at]) + Math.abs(v[at]);
        if (s > most) most = s;
      }
    }
    moving = most;
  }

  return {
    // true while there's anything to work out
    get awake() { return moving > 1.5 || quiet < 0.2; },
    get moving() { return moving; },
    // Something moved through at vx, vy and took the air within r along, more of it the nearer
    drag(x, y, vx, vy, r, grip = 0.5) {
      near(x, y, r, (at, w) => { u[at] += (vx - u[at]) * w * grip; v[at] += (vy - v[at]) * w * grip; });
      moving = Math.max(moving, Math.abs(vx) + Math.abs(vy));
    },
    // A push, added to whatever the air was doing
    push(x, y, vx, vy, r) {
      near(x, y, r, (at, w) => { u[at] += vx * w; v[at] += vy * w; });
      moving = Math.max(moving, Math.abs(vx) + Math.abs(vy));
    },
    // Turns the air about a place: fastest part of the way out, still in the middle and at the rim.
    // speed is how fast it should end up going, and it gets there by degrees
    whirl(x, y, speed, r, dt) {
      near(x, y, r, (at, w, dx, dy) => {
        const d = Math.hypot(dx, dy);
        const want = speed * Math.min(1, d * 3.2) * (1 - d);
        const k = Math.min(1, dt * 5);
        u[at] += (-dy / (d || 1) * want * 1.9 - u[at]) * k * (0.3 + 0.7 * w);
        v[at] += (dx / (d || 1) * want * 1.9 - v[at]) * k * (0.3 + 0.7 * w);
      });
      moving = Math.max(moving, Math.abs(speed));
    },
    step(dt) {
      quiet += dt;
      if (moving <= 1.5 && quiet >= 0.2) { if (moving) { u.fill(0); v.fill(0); p.fill(0); moving = 0; } return; }
      carry(dt);
      settle();
      // It runs down by itself, quicker once it's slow
      const keep = Math.exp(-dt * (moving < 14 ? 2.4 : 0.9));
      for (let i = 0; i < n; i++) { u[i] *= keep; v[i] *= keep; }
    },
    // The air's speed at a place, written into out[0], out[1]
    at(x, y, out) {
      if (moving <= 1.5) { out[0] = out[1] = 0; return out; }
      const [fx0, fy0] = [gx(x), gy(y)];
      const [i0, j0] = [fx0 | 0, fy0 | 0];
      const [fx, fy] = [fx0 - i0, fy0 - j0];
      const a = j0 * nx + i0;
      const [w00, w10, w01, w11] = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
      out[0] = u[a] * w00 + u[a + 1] * w10 + u[a + nx] * w01 + u[a + nx + 1] * w11;
      out[1] = v[a] * w00 + v[a + 1] * w10 + v[a + nx] * w01 + v[a + nx + 1] * w11;
      return out;
    },
    still() { u.fill(0); v.fill(0); p.fill(0); moving = 0; },
    size: [nx, ny],
  };
}

// ─── Gusts ───
//
// A gust doesn't arrive everywhere at once: it comes in from the windward side and crosses the photo in
// about a second, so what it lifts goes over in a wave. level() is how hard it blows there and then,
// 0 to 1, out of the last three seconds of readings.
export function gusts(span) {
  const KEPT = 40; // readings, ten a second
  const past = new Float32Array(KEPT);
  let head = 0;
  let since = 0;
  let now = 0;
  return {
    // strength: the reading at this moment, 0 to 1
    step(dt, strength) {
      now += (strength - now) * Math.min(1, dt * 2.2);
      since += dt;
      while (since >= 0.1) { since -= 0.1; head = (head + 1) % KEPT; past[head] = now; }
    },
    // x: how far from the windward side, 0 to span
    level(x) {
      const back = clamp((x / span) * 11 - since * 10, 0, KEPT - 2); // a crossing takes about 1.1 seconds
      const i = Math.floor(back);
      const a = past[(head - i + KEPT * 2) % KEPT];
      const b = past[(head - i - 1 + KEPT * 2) % KEPT];
      return a + (b - a) * (back - i);
    },
    get now() { return now; },
  };
}
