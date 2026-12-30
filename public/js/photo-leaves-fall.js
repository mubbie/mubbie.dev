// ─── How a flat thing falls ───
//
// A leaf or a petal is a small plate. Air slips easily along it and hardly at all through it, so it
// glides towards its lower edge, the air under the leading edge tips it up, it stalls, and it slides
// back the other way. Give it less weight for its size and it turns right over, again and again. A
// maple key is the third way down: one heavy end, one wing, and it spins.
//
// The plate lives in three dimensions: th is how far it is tipped, az is which way its glide points
// (0 is across the screen, a quarter turn is towards the viewer), psi turns it in its own plane.
// Everything here is plain arithmetic on the piece it is given. Nothing is drawn, and nothing is made.

// Each kind: g is its weight, along and through are the drag each way, lift is how hard a glide
// pulls, tip is how hard the air turns it, calm is how fast a turn dies away, stir is how much the
// small restlessness of real air reaches it
export const WAYS = {
  // A big maple leaf: wide swings, a pause at each end
  leaf: { g: 150, along: 0.55, through: 6.2, lift: 0.021, tip: 0.0052, calm: 2.1, stir: 0.5, swirl: 0.25 },
  // A small one of vine maple: quicker, and it sometimes goes over
  leaflet: { g: 132, along: 0.6, through: 6.6, lift: 0.024, tip: 0.0092, calm: 1.7, stir: 0.7, swirl: 0.4 },
  // A cherry petal: next to no weight, so it tumbles and wanders
  petal: { g: 96, along: 0.7, through: 6.4, lift: 0.03, tip: 0.016, calm: 1.25, stir: 1.1, swirl: 0.7 },
  // A bud scale or a seed husk: a crumb, straight down with a wobble
  crumb: { g: 170, along: 2.2, through: 5.2, lift: 0.008, tip: 0.012, calm: 3, stir: 0.6, swirl: 0.3 },
};

// One step of a falling plate: its speed and its turning, not its place. q has vx, vy, vz, th, om, az,
// psi, yaw, spin and way (one of WAYS). ax, ay is the air's own speed where it is. heavy is 1, or more
// when it's wet. Written out longhand because it runs for every piece on every frame
export function fall(q, dt, ax, ay, heavy) {
  const k = q.way;
  const st = Math.sin(q.th);
  const ct = Math.cos(q.th);
  const sa = Math.sin(q.az);
  const ca = Math.cos(q.az);
  // The plate's own three directions: T runs down its slope, N stands on it, A is the line it turns about
  const tx = ct * ca;
  const tz = ct * sa;
  const nx = -st * ca;
  const nz = -st * sa;
  const wx = q.vx - ax;
  const wy = q.vy - ay;
  const wz = q.vz;
  const wt = wx * tx + wy * st + wz * tz;
  const wn = wx * nx + wy * ct + wz * nz;
  const wa = -wx * sa + wz * ca;
  const speed = Math.sqrt(wt * wt + wn * wn) + 1e-6;
  // Drag is worked out exactly over the step, so a long frame can't make it overshoot
  const keepT = Math.exp((-k.along * dt) / heavy);
  const keepN = Math.exp((-k.through * (0.55 + Math.abs(wn) / 34) * dt) / heavy);
  // Lift is square to the way it's going, and strongest half way between flat on and edge on
  const pull = (((-k.lift * wn * wt) / speed) * dt) / heavy;
  const t2 = wt * keepT - pull * wn;
  const n2 = wn * keepN + pull * wt;
  const a2 = wa * keepT;
  q.vx = ax + t2 * tx + n2 * nx - a2 * sa;
  q.vy = ay + t2 * st + n2 * ct + k.g * dt;
  q.vz = t2 * tz + n2 * nz + a2 * ca;
  // The air turns it flat on to the way it falls, and it overshoots
  q.om = (q.om - (k.tip * wn * wt * dt) / heavy) * Math.exp(-k.calm * dt);
  q.th += q.om * dt;
  // A glide slowly carries its own heading round, and the leaf turns in its own plane as it goes
  q.az += (q.yaw + q.om * k.swirl * 0.3) * dt;
  q.psi += q.spin * dt;
}

// A maple key: it drops for a moment, catches, and then comes down slowly at a steady spin.
// q.turn is where the wing is in its circle, q.rev how fast it's going round (it winds up from 0)
const FULL = 15; // radians a second, once it's going
export function spinDown(q, dt, ax, ay) {
  // The spin feeds on the fall: the faster it drops, the faster it winds up
  q.rev += (Math.min(1.5, Math.max(0, q.vy - ay) / 34) * FULL - q.rev) * Math.min(1, dt * 1.6);
  const caught = Math.min(1, q.rev / FULL);
  // Not spinning it falls like a stone; spinning, the wing is a little parachute
  q.vy += (190 - (q.vy - ay) * (0.5 + 4.2 * caught * caught)) * dt;
  q.vx += (ax - q.vx) * Math.min(1, dt * (0.8 + 1.8 * caught));
  q.turn += q.rev * dt;
}
// The key as the screen sees it: the wing goes round a cone, a little above level, its blade pitched
export function keySeen(q, m) {
  const caught = Math.min(1, q.rev / FULL);
  const cone = 1.2 - 0.92 * caught; // it hangs wing up until the spin flings it out
  const pitch = 0.4;
  const c = Math.cos(q.turn);
  const s = Math.sin(q.turn);
  m[0] = Math.cos(cone) * c;
  m[1] = -Math.sin(cone);
  m[2] = -s * Math.cos(pitch) + Math.sin(cone) * c * Math.sin(pitch);
  m[3] = Math.sin(pitch) * Math.cos(cone) + 0.25;
  m[4] = 1;
  m[5] = 0.5 + 0.4 * s;
  thicken(m, 0.1);
  return m;
}

// The plate as the screen sees it, written into m: [a, b, c, d] for the canvas, then which side shows
// (1 the top, -1 the underside) and how much that side faces the light above (0 to 1).
// It's seen from a little above, as a visitor looks down at a photo: a leaf lying level on the air is
// an oval, not a line
const LOOK = 0.62; // how far down the eye looks, in radians
const [SL, CL] = [Math.sin(LOOK), Math.cos(LOOK)];
export function seen(q, m) {
  const st = Math.sin(q.th);
  const ct = Math.cos(q.th);
  const sa = Math.sin(q.az);
  const ca = Math.cos(q.az);
  const sp = Math.sin(q.psi);
  const cp = Math.cos(q.psi);
  // On screen: the line it turns about, and the slope across it
  const ay = -ca * SL;
  const tx = ct * ca;
  const ty = st * CL + ct * sa * SL;
  m[0] = cp * sa + sp * tx;
  m[1] = cp * ay + sp * ty;
  m[2] = -sp * sa + cp * tx;
  m[3] = -sp * ay + cp * ty;
  const facing = sa * st * CL + ct * SL; // how much of the top is turned to the eye, -1 to 1
  m[4] = facing >= 0 ? 1 : -1;
  // The side in view is lit when it's the one that looks up
  m[5] = 0.5 + 0.5 * (facing >= 0 ? ct : -ct);
  thicken(m, 0.13);
  return m;
}
// The other way about: tips a plate so that it's seen lying turned by a, squashed to sq, with that side up
export function lieAs(q, a, sq, side) {
  q.az = Math.PI / 2;
  q.th = side * Math.asin(Math.max(0.15, Math.min(0.99, sq))) - LOOK;
  q.psi = a;
}

// Nothing real is ever a perfect line: seen edge on, a leaf still has its curl. Keeps at least
// `least` of its width showing
export function thicken(m, least) {
  const det = m[0] * m[3] - m[1] * m[2];
  if (Math.abs(det) >= least) return;
  // Along the longer of its two sides, and out square from it
  const first = m[0] * m[0] + m[1] * m[1] >= m[2] * m[2] + m[3] * m[3];
  const lx = first ? m[0] : m[2];
  const ly = first ? m[1] : m[3];
  const long = Math.hypot(lx, ly) || 1;
  const add = ((least - Math.abs(det)) / long) * (det < 0 ? -1 : 1) * (first ? 1 : -1);
  if (first) { m[2] += (-ly / long) * add; m[3] += (lx / long) * add; } else { m[0] += (-ly / long) * add; m[1] += (lx / long) * add; }
}
