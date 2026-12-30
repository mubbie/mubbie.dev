// ─── The butterflies' wings and bodies, painted once ───
//
// Each kind is set down the way a plate in a field guide shows it: the right forewing and hindwing spread
// flat, seen from above, each with its upper side and its underside. photo-butterfly-form.js hinges them
// on a body and turns them in space. Everything is in centimeters of the real insect, so the kinds keep
// their true sizes beside each other. x runs out along the wing, y back towards the tail, and a wing's
// own root is at 0, 0.

const TAU = Math.PI * 2;

// 'C 1,2 3,4 5,6 Q 1,2 3,4 L 1,2' from a starting point, as a list of points along it
function trace(from, d, out = [from.slice()]) {
  let [x, y] = from;
  const parts = d.trim().split(/(?=[CQL])/);
  for (const part of parts) {
    const n = part.slice(1).trim().split(/[\s,]+/).map(Number);
    const kind = part[0];
    const steps = kind === 'L' ? 1 : 14;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      if (kind === 'C') out.push([u * u * u * x + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t * t * t * n[4], u * u * u * y + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t * t * t * n[5]]);
      else if (kind === 'Q') out.push([u * u * x + 2 * u * t * n[0] + t * t * n[2], u * u * y + 2 * u * t * n[1] + t * t * n[3]]);
      else out.push([n[0], n[1]]);
    }
    [x, y] = n.slice(-2);
  }
  return out;
}
const lengthOf = (pts) => { let sum = 0; for (let i = 1; i < pts.length; i++) sum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return sum; };
// The point a share of the way along, with the direction it runs in there
function along(pts, share) {
  let left = lengthOf(pts) * Math.max(0, Math.min(1, share));
  for (let i = 1; i < pts.length; i++) {
    const [dx, dy] = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]];
    const d = Math.hypot(dx, dy);
    if (left <= d || i === pts.length - 1) { const k = d ? Math.min(1, left / d) : 0; return [pts[i - 1][0] + dx * k, pts[i - 1][1] + dy * k, dx / (d || 1), dy / (d || 1)]; }
    left -= d;
  }
  return [...pts[0], 1, 0];
}

// A wing, from its three edges: the front one out to the tip, the outer one, and the one back to the root
function wing(spec) {
  const costa = trace([0, 0], spec.costa);
  const margin = trace(costa.at(-1), spec.margin);
  const inner = trace(margin.at(-1), spec.inner);
  const all = [...costa, ...margin.slice(1), ...inner.slice(1)];
  const shape = new Path2D(`M0,0 ${spec.costa} ${spec.margin} ${spec.inner} Z`);
  if (spec.tail) shape.addPath(new Path2D(spec.tail));
  const extra = spec.tail ? trace(spec.tailFrom, spec.tail.replace(/^M[^CQL]+/, '').replace(/Z$/, '')) : [];
  const xs = [...all, ...extra].map((p) => p[0]);
  const ys = [...all, ...extra].map((p) => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  // Which side of the outer edge the wing is on
  const mid = along(margin, 0.5);
  const cx = (box[0] + box[2]) / 2;
  const cy = (box[1] + box[3]) / 2;
  const inward = Math.sign((cx - mid[0]) * -mid[3] + (cy - mid[1]) * mid[2]) || 1;
  // A place a share of the way down the outer edge, set in from it
  const inset = (share, depth) => { const [x, y, dx, dy] = along(margin, share); return [x - dy * depth * inward, y + dx * depth * inward, Math.atan2(dy, dx)]; };
  return { ...spec, costa, margin, shape, box, inset, tip: costa.at(-1), middle: [cx, cy], outline: all, tailLine: extra };
}

// The veins: a long cell from the root, and veins from its end and its lower side out to the edge
function veins(w) {
  if (!w.cell) return [];
  const [ux, uy, lx, ly] = w.cell;
  const list = [];
  const ends = w.ends ?? [];
  // The cell's own sides, and the bar that closes it
  list.push([0, 0, ux * 0.5, uy * 0.5 - 0.05, ux, uy], [0, 0, lx * 0.5, ly * 0.5 + 0.06, lx, ly], [ux, uy, (ux + lx) / 2 + 0.03, (uy + ly) / 2, lx, ly]);
  ends.forEach((share, i) => {
    const k = ends.length > 1 ? i / (ends.length - 1) : 0;
    // The first ones leave the cell's end, the last ones its lower side, further and further back
    const s = Math.min(1, k * 1.7);
    const back = Math.max(0, k * 1.7 - 1) * 0.75;
    const from = back > 0 ? [lx * (1 - back), ly * (1 - back)] : [ux + (lx - ux) * s, uy + (ly - uy) * s];
    const to = along(w.margin, share);
    list.push([from[0], from[1], (from[0] + to[0]) / 2 + (w.bow ?? 0) * (0.5 - k), (from[1] + to[1]) / 2, to[0], to[1]]);
  });
  // Two along the front edge, and one along the back
  for (const share of w.fore ?? [0.62, 0.86]) { const to = along(w.costa, share); list.push([0, 0, to[0] * 0.5 + 0.04, to[1] * 0.5 + 0.1, to[0], to[1]]); }
  const last = along(w.margin, w.anal ?? 0.97);
  list.push([0, 0, last[0] * 0.5, last[1] * 0.5 + (w.hind ? -0.05 : 0.12), last[0], last[1]]);
  return list;
}

// What the painters draw with. All of it stays inside the wing
function brush(x, w, seed) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const path = (pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); };
  const b = {
    w, rnd,
    all(color) { x.fillStyle = color; x.fillRect(w.box[0] - 1, w.box[1] - 1, w.box[2] - w.box[0] + 2, w.box[3] - w.box[1] + 2); },
    // A wash from one place to another
    wash(x0, y0, x1, y1, ...stops) {
      const g = x.createLinearGradient(x0, y0, x1, y1);
      stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
      b.all(g);
    },
    // A soft round cloud of color
    cloud(cx, cy, r, color, alpha = 1, squash = 1, turn = 0) {
      x.save();
      x.translate(cx, cy);
      x.rotate(turn);
      x.scale(1, squash);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, r);
      // It fades to the same color with nothing of it left, so it doesn't turn gray on the way
      g.addColorStop(0, color);
      g.addColorStop(0.45, color + 'd0');
      g.addColorStop(1, color + '00');
      x.globalAlpha = alpha;
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, r, 0, TAU);
      x.fill();
      x.restore();
    },
    oval(cx, cy, rx, ry, turn, color, alpha = 1) { x.globalAlpha = alpha; x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy, rx, ry, turn, 0, TAU); x.fill(); x.globalAlpha = 1; },
    // A stroke that tapers from one width to another, bent through a middle point if there is one
    taper(x0, y0, w0, x1, y1, w1, color, bend = 0) {
      const [dx, dy] = [x1 - x0, y1 - y0];
      const d = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / d, dx / d];
      const [mx, my] = [(x0 + x1) / 2 + nx * bend, (y0 + y1) / 2 + ny * bend];
      const wm = (w0 + w1) / 2;
      x.fillStyle = color;
      x.beginPath();
      x.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2);
      x.quadraticCurveTo(mx + nx * wm / 2, my + ny * wm / 2, x1 + nx * w1 / 2, y1 + ny * w1 / 2);
      x.arc(x1, y1, w1 / 2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
      x.quadraticCurveTo(mx - nx * wm / 2, my - ny * wm / 2, x0 - nx * w0 / 2, y0 - ny * w0 / 2);
      x.arc(x0, y0, w0 / 2, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true);
      x.fill();
    },
    line(pts, width, color, alpha = 1) { x.globalAlpha = alpha; x.strokeStyle = color; x.lineWidth = width; x.lineCap = x.lineJoin = 'round'; path(pts); x.stroke(); x.globalAlpha = 1; },
    blob(pts, color, alpha = 1) { x.globalAlpha = alpha; x.fillStyle = color; path(pts); x.closePath(); x.fill(); x.globalAlpha = 1; },
    // A band along the outer edge, so wide, between two shares of the way down it
    border(width, color, from = 0, to = 1, alpha = 1) {
      const pts = [];
      for (let i = 0; i <= 40; i++) pts.push(along(w.margin, from + (to - from) * (i / 40)));
      x.lineCap = 'butt';
      x.globalAlpha = alpha;
      x.strokeStyle = color;
      x.lineWidth = width * 2;
      x.lineJoin = 'round';
      path(pts);
      x.stroke();
      x.globalAlpha = 1;
    },
    // The same band's inner side, as points, to draw a wavy or toothed one from
    edge(depth, from = 0, to = 1, n = 40) { const pts = []; for (let i = 0; i <= n; i++) pts.push(w.inset(from + (to - from) * (i / n), depth)); return pts; },
    // One mark for each gap between veins along the outer edge
    row(depth, shares, each) { shares.forEach((share, i) => { const [px, py, a] = w.inset(share, depth); each(px, py, a, i); }); },
    // The middles of the gaps between the veins that reach the outer edge
    gaps() { const e = [0, ...(w.ends ?? []), 1]; return e.slice(1).map((v, i) => (v + e[i]) / 2); },
    // Loose scales: a scatter of tiny flecks
    dust(n, color, alpha, size, where) {
      x.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const px = w.box[0] + rnd() * (w.box[2] - w.box[0]);
        const py = w.box[1] + rnd() * (w.box[3] - w.box[1]);
        const k = where ? where(px, py) : 1;
        if (k <= 0) continue;
        x.globalAlpha = alpha * k * (0.4 + 0.6 * rnd());
        const r = size * (0.6 + 0.8 * rnd());
        x.fillRect(px - r / 2, py - r / 2, r, r);
      }
      x.globalAlpha = 1;
    },
    // Short fine strokes across the wing, as on bark
    scratch(n, color, alpha, len, turn, where) {
      x.strokeStyle = color;
      x.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const px = w.box[0] + rnd() * (w.box[2] - w.box[0]);
        const py = w.box[1] + rnd() * (w.box[3] - w.box[1]);
        const k = where ? where(px, py) : 1;
        if (k <= 0) continue;
        const a = (typeof turn === 'function' ? turn(px, py) : turn) + (rnd() - 0.5) * 0.5;
        const l = len * (0.5 + rnd());
        x.globalAlpha = alpha * k * (0.4 + 0.6 * rnd());
        x.lineWidth = 0.02 + rnd() * 0.03;
        x.beginPath();
        x.moveTo(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2);
        x.quadraticCurveTo(px + Math.sin(a) * l * 0.15, py - Math.cos(a) * l * 0.15, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2);
        x.stroke();
      }
      x.globalAlpha = 1;
    },
    veins(width, color, alpha = 1) {
      x.globalAlpha = alpha;
      x.strokeStyle = color;
      x.lineWidth = width;
      x.lineCap = 'round';
      for (const v of w.veinList) { x.beginPath(); x.moveTo(v[0], v[1]); x.quadraticCurveTo(v[2], v[3], v[4], v[5]); x.stroke(); }
      x.globalAlpha = 1;
    },
    // The hairs along the outer edge: a fine line of one color, with the vein ends picked out in another
    fringe(color, width = 0.05, checks, alpha = 1) {
      b.line(w.margin, width * 2, color, alpha);
      if (!checks) return;
      for (const share of w.ends ?? []) { const [px, py, a] = w.inset(share, 0); b.oval(px, py, width * 1.5, width * 1.9, a, checks, alpha); }
    },
    // Darker and hairier towards the body
    root(color, r, alpha) { b.cloud(0, 0, r, color, alpha); },
    ctx: x,
  };
  return b;
}

// ── The kinds ──
const K = {};

// Western tiger swallowtail, Papilio rutulus: lemon yellow with black tiger stripes, a tail on each hindwing
K.swallowtail = {
  name: 'western tiger swallowtail',
  length: 4.6,
  shade: '#5a3c08', thin: 0.8,
  fw: {
    costa: 'C 0.5,-0.95 1.7,-2.62 2.82,-3.42 C 3.08,-3.6 3.42,-3.78 3.56,-3.56',
    margin: 'C 3.6,-2.8 3.4,-1.6 3.22,-0.6 C 3.17,-0.28 3.12,0.0 2.98,0.2',
    inner: 'C 2.2,0.36 1.0,0.34 0,0.16',
    cell: [1.72, -1.72, 1.9, -1.02], ends: [0.1, 0.24, 0.38, 0.53, 0.68, 0.83], bow: 0.12,
  },
  hw: {
    costa: 'C 0.8,-0.5 1.9,-0.62 2.6,-0.3',
    margin: 'C 2.92,-0.14 3.1,0.2 3.02,0.56 Q 2.86,0.66 3.02,1.12 Q 2.78,1.2 2.84,1.7 Q 2.56,1.74 2.52,2.22 Q 2.24,2.24 2.12,2.68 Q 1.9,2.74 1.82,3.0 L 1.3,3.02 Q 1.16,2.76 0.92,2.86',
    inner: 'C 0.62,2.5 0.52,1.7 0.36,1.0 C 0.26,0.55 0.12,0.2 0,0',
    tail: 'M 1.82,2.96 C 1.84,3.3 1.8,3.66 1.7,3.92 C 1.6,4.12 1.42,4.08 1.4,3.88 C 1.38,3.6 1.4,3.3 1.3,2.98 Z', tailFrom: [1.84, 2.96],
    cell: [1.5, 0.52, 1.28, 1.2], ends: [0.07, 0.2, 0.34, 0.5, 0.66, 0.79, 0.93], hind: true, fore: [0.9],
  },
  body: { long: 2.7, wide: 0.72, top: '#16120e', side: '#ecd15a', hair: '#2a241b', belly: '#e9d66e', stripe: '#ecd15a', club: '#16120e', legs: 6 },
  paint(b, part, under) {
    const ink = under ? '#2c241c' : '#15110d';
    const gold = under ? ['#f3e493', '#f6e9a2', '#efdc85'] : ['#f2d13a', '#f8e055', '#f4d641'];
    if (part === 'fw') {
      b.wash(0, 0, 3.4, -3.2, ...gold);
      // Four tiger stripes down from the front edge, the second the longest
      b.taper(0.28, -0.62, 0.66, 0.42, 0.3, 0.5, ink, 0.05);
      b.taper(1.0, -1.72, 0.46, 1.32, 0.3, 0.2, ink, -0.06);
      b.taper(1.62, -2.42, 0.42, 1.98, -0.92, 0.07, ink, -0.05);
      b.taper(2.14, -2.98, 0.34, 2.36, -1.92, 0.07, ink);
      b.taper(2.56, -3.3, 0.26, 2.66, -2.72, 0.08, ink);
      // The front edge itself
      b.line(b.w.costa, 0.2, ink);
      b.veins(0.05, ink, 0.92);
      // A broad black edge with a row of yellow spots in it
      b.border(0.74, ink);
      if (under) { b.line(b.edge(0.4, 0.03, 0.97), 0.2, '#f1e08c'); b.veins(0.05, ink, 0.9); }
      else b.row(0.4, b.gaps(), (px, py, a, i) => b.oval(px, py, i ? 0.19 : 0.12, 0.105, a, '#f7dc4c'));
      b.row(0.085, b.gaps(), (px, py, a) => b.oval(px, py, 0.14, 0.04, a, '#f3df7a', 0.9));
      b.line(b.w.trace(b.w.margin.at(-1), b.w.inner), 0.1, ink);
    } else {
      b.wash(0, 0, 2.4, 2.6, ...gold);
      // The stripe that carries on from the forewing, and the dark fold beside the body
      b.taper(0.96, -0.5, 0.26, 1.2, 2.5, 0.09, ink, 0.05);
      b.taper(0.1, 0.1, 0.34, 0.74, 2.5, 0.2, ink, -0.12);
      b.taper(1.52, 0.5, 0.07, 1.3, 1.2, 0.07, ink);
      b.veins(0.05, ink, 0.92);
      b.border(0.86, ink, 0.02, 1);
      b.ctx.fillStyle = ink;
      b.ctx.fill(new Path2D(K.swallowtail.hw.tail));
      // Blue dusted through the black, stronger towards the tail
      const gaps = b.gaps();
      b.row(0.56, gaps, (px, py, a, i) => { if (i < (under ? 0 : 2)) return; b.cloud(px, py, 0.26, under ? '#86b7e6' : '#5f9be0', (under ? 0.95 : 0.5 + i * 0.09), 0.5, a); });
      if (under) b.line(b.edge(0.72, 0.06, 0.8), 0.08, '#efdf8e', 0.85);
      // Yellow crescents along the edge
      b.row(0.2, gaps, (px, py, a, i) => {
        if (i >= gaps.length - 1) return;
        b.oval(px, py, 0.24, 0.12, a, under && (i === 1 || i === 4 || i === 5) ? '#f0b458' : '#f6dc50');
        b.oval(px + Math.sin(a) * 0.1 * -1, py - Math.cos(a) * 0.1 * -1, 0.25, 0.085, a, ink);
      });
      // Orange by the tail, with blue over it
      b.oval(1.08, 2.62, 0.17, 0.11, -0.5, '#e8702a');
      b.oval(1.5, 2.8, 0.15, 0.085, 0.1, '#ee8a34');
      b.cloud(1.02, 2.36, 0.2, '#6ea6e6', 0.95, 0.55, -0.5);
      b.line(b.w.margin, 0.07, ink);
    }
    b.dust(under ? 500 : 260, '#3a2c10', 0.05, 0.05);
    b.root(under ? '#5c5330' : '#201a12', part === 'fw' ? 0.75 : 0.6, under ? 0.5 : 0.75);
  },
};

// Lorquin's admiral, Limenitis lorquini: black-brown with a white band and orange forewing tips
K.admiral = {
  name: 'Lorquin’s admiral',
  length: 3.1,
  fw: {
    costa: 'C 0.42,-0.78 1.15,-1.82 1.92,-2.36 C 2.12,-2.5 2.42,-2.54 2.5,-2.32',
    margin: 'C 2.52,-1.9 2.26,-1.4 2.2,-0.9 C 2.16,-0.52 2.2,-0.16 2.06,0.12',
    inner: 'C 1.4,0.22 0.6,0.22 0,0.1',
    cell: [1.08, -1.12, 1.2, -0.66], ends: [0.12, 0.27, 0.42, 0.57, 0.72, 0.87], bow: 0.08,
  },
  hw: {
    costa: 'C 0.6,-0.34 1.3,-0.44 1.86,-0.22',
    margin: 'C 2.2,-0.02 2.34,0.5 2.2,1.0 C 2.04,1.6 1.6,2.12 1.02,2.22 C 0.86,2.25 0.74,2.2 0.66,2.1',
    inner: 'C 0.5,1.7 0.38,1.1 0.26,0.6 C 0.18,0.3 0.08,0.1 0,0',
    cell: [0.98, 0.34, 0.84, 0.82], ends: [0.08, 0.22, 0.37, 0.52, 0.67, 0.81, 0.93], hind: true, fore: [0.9],
  },
  body: { long: 2.0, wide: 0.5, top: '#17120f', side: '#221a15', hair: '#2b221c', belly: '#e9e4d8', club: '#b5571e', legs: 4, spots: '#efeae0' },
  paint(b, part, under) {
    const white = under ? '#f3efe4' : '#f7f4ea';
    if (!under) {
      b.wash(0, 0, 2.3, part === 'fw' ? -2.2 : 2.0, '#1d1612', '#2a201a', '#31251d');
      if (part === 'fw') {
        // The tip is burnt orange
        b.cloud(2.3, -2.2, 0.62, '#c9632a', 1, 0.8, -0.9);
        b.cloud(2.36, -2.28, 0.4, '#d8742f', 1, 0.8, -0.9);
        b.oval(2.42, -1.76, 0.1, 0.26, 0.2, '#bf5f2a', 0.85);
        // The band: three large spots up from the back edge, then smaller ones stepping out to the front
        b.blob([[1.06, 0.16], [1.0, -0.3], [1.44, -0.36], [1.52, 0.14]], white);
        b.blob([[1.06, -0.32], [1.18, -0.8], [1.64, -0.78], [1.5, -0.36]], white);
        b.blob([[1.24, -0.84], [1.46, -1.22], [1.82, -1.12], [1.68, -0.8]], white);
        b.oval(1.86, -1.44, 0.13, 0.18, 0.5, white);
        b.oval(1.74, -1.76, 0.1, 0.15, 0.6, white);
        b.oval(1.56, -1.98, 0.075, 0.12, 0.7, white);
        // One in the cell
        b.oval(0.82, -0.84, 0.12, 0.17, 0.5, white, 0.95);
      } else {
        b.blob([[1.0, -0.36], [1.5, -0.32], [1.58, 0.3], [1.5, 0.8], [1.3, 1.26], [1.0, 1.62], [0.66, 1.84], [0.56, 1.62], [0.84, 1.3], [1.02, 0.86], [1.08, 0.36]], white);
        b.oval(0.82, 2.06, 0.12, 0.07, -0.3, '#b9602c', 0.9);
        b.row(0.3, b.gaps().slice(1, 6), (px, py, a) => b.oval(px, py, 0.06, 0.04, a, '#8a5a3c', 0.55));
      }
      b.veins(0.045, '#1a1410', 0.95);
      b.border(0.1, '#15100d');
      b.fringe('#1a1410', 0.04, '#e9e2d2');
      b.dust(300, '#f5e6c8', 0.035, 0.05);
      b.root('#120d0a', 0.6, 0.7);
      return;
    }
    // Underneath: rust red, white and a pale blue gray
    const rust = '#b4552a';
    const gray = '#c9d0d6';
    if (part === 'fw') {
      b.wash(0, 0, 2.3, -2.2, '#a85028', rust, '#c0622c');
      b.cloud(0.3, -0.2, 0.7, gray, 0.8);
      b.oval(0.82, -0.84, 0.13, 0.19, 0.5, white);
      b.oval(0.5, -0.5, 0.1, 0.15, 0.5, gray);
      b.blob([[1.06, 0.16], [1.0, -0.3], [1.44, -0.36], [1.52, 0.14]], white);
      b.blob([[1.06, -0.32], [1.18, -0.8], [1.64, -0.78], [1.5, -0.36]], white);
      b.blob([[1.24, -0.84], [1.46, -1.22], [1.82, -1.12], [1.68, -0.8]], white);
      b.oval(1.86, -1.44, 0.13, 0.18, 0.5, white);
      b.oval(1.74, -1.76, 0.1, 0.15, 0.6, white);
      b.oval(1.56, -1.98, 0.075, 0.12, 0.7, white);
      b.row(0.2, b.gaps(), (px, py, a) => b.oval(px, py, 0.13, 0.06, a, gray, 0.95));
    } else {
      b.wash(0, 0, 2.0, 2.0, '#c2cad0', '#b9c1c8', rust);
      // Rust bars over gray near the body
      b.taper(0.3, -0.12, 0.16, 0.5, 0.9, 0.12, rust);
      b.taper(0.66, -0.3, 0.16, 0.78, 0.5, 0.1, rust);
      b.blob([[1.0, -0.36], [1.5, -0.32], [1.58, 0.3], [1.5, 0.8], [1.3, 1.26], [1.0, 1.62], [0.66, 1.84], [0.56, 1.62], [0.84, 1.3], [1.02, 0.86], [1.08, 0.36]], white);
      // Then a rust band, and a row of pale crescents inside the edge
      b.border(0.62, rust, 0.04, 1);
      b.row(0.44, b.gaps(), (px, py, a) => b.oval(px, py, 0.05, 0.05, a, '#3a2218', 0.8));
      b.row(0.2, b.gaps(), (px, py, a) => b.oval(px, py, 0.15, 0.07, a, gray, 0.95));
    }
    b.veins(0.045, '#3a2218', 0.9);
    b.border(0.07, '#2a1c14');
    b.fringe('#2a1c14', 0.04, '#efe9dc');
    b.dust(400, '#4a2a18', 0.05, 0.05);
    b.root('#6f6258', 0.5, 0.5);
  },
};

// Cabbage white, Pieris rapae: white with a charcoal tip and one or two black spots
K.white = {
  name: 'cabbage white',
  length: 2.4,
  shade: '#4a4a3c', thin: 0.85,
  fw: {
    costa: 'C 0.36,-0.62 0.96,-1.5 1.58,-1.9 C 1.76,-2.02 1.98,-2.02 2.02,-1.8',
    margin: 'C 2.04,-1.24 1.92,-0.6 1.84,-0.14 C 1.82,-0.02 1.78,0.1 1.68,0.15',
    inner: 'C 1.1,0.22 0.5,0.2 0,0.08',
    cell: [0.98, -1.0, 1.06, -0.6], ends: [0.14, 0.3, 0.46, 0.62, 0.78, 0.92], bow: 0.06,
  },
  hw: {
    costa: 'C 0.5,-0.3 1.1,-0.4 1.6,-0.2',
    margin: 'C 1.96,0.02 2.04,0.7 1.82,1.26 C 1.62,1.74 1.16,1.98 0.76,1.92',
    inner: 'C 0.5,1.86 0.32,1.3 0.22,0.8 C 0.15,0.45 0.08,0.2 0,0',
    cell: [0.88, 0.3, 0.74, 0.72], ends: [0.1, 0.26, 0.42, 0.58, 0.74, 0.9], hind: true, fore: [0.9],
  },
  body: { long: 1.7, wide: 0.38, top: '#2a2a2b', side: '#b9bab2', hair: '#c9cbc4', belly: '#eeeee6', club: '#d9d6c4', legs: 6, ringed: true },
  paint(b, part, under) {
    const coal = under ? '#55554f' : '#33332f';
    if (part === 'fw') {
      b.wash(0, 0, 1.9, -1.8, '#f2f1e8', '#fbfaf3', '#f8f7ee');
      if (under) b.cloud(1.9, -1.86, 0.7, '#e6df8e', 0.95, 0.8, -0.8);
      else {
        // The dark tip runs a little way down the outer edge
        b.cloud(1.96, -1.9, 0.62, coal, 1, 0.72, -0.85);
        b.cloud(1.98, -1.9, 0.4, coal, 1, 0.8, -0.85);
      }
      b.cloud(1.36, -0.82, 0.17, coal, 1);
      b.oval(1.36, -0.82, 0.085, 0.095, 0, coal, 0.9);
      if (under) { b.cloud(1.42, -0.3, 0.14, coal, 0.9); b.oval(1.42, -0.3, 0.06, 0.07, 0, coal, 0.8); }
      b.line(b.w.costa, 0.1, '#77776f', 0.55);
      b.veins(0.035, '#8a8a80', under ? 0.3 : 0.22);
    } else {
      if (under) b.wash(0, 0, 1.7, 1.7, '#ebe6a0', '#efeaad', '#ece6a2');
      else b.wash(0, 0, 1.7, 1.7, '#f2f1e8', '#fbfaf3', '#f8f7ee');
      // One dark mark on the front edge
      if (!under) b.cloud(1.5, -0.18, 0.2, coal, 0.95, 0.6, 0.2);
      b.veins(0.035, '#8a8a80', under ? 0.28 : 0.18);
      if (under) b.dust(1400, '#4a4a40', 0.16, 0.035);
    }
    b.dust(300, '#77776a', 0.04, 0.05);
    b.fringe(under ? '#dcd8a8' : '#e9e8de', 0.035);
    b.root('#4a4a46', part === 'fw' ? 0.46 : 0.36, under ? 0.25 : 0.5);
  },
};

// Painted lady, Vanessa cardui: orange and black with white marks in the black forewing tip
K.lady = {
  name: 'painted lady',
  length: 3.0,
  shade: '#3a1c08', thin: 0.6,
  fw: {
    costa: 'C 0.44,-0.8 1.14,-1.78 1.9,-2.3 C 2.12,-2.46 2.44,-2.5 2.48,-2.26',
    margin: 'C 2.44,-1.86 2.2,-1.5 2.2,-1.04 C 2.22,-0.62 2.2,-0.16 2.04,0.12',
    inner: 'C 1.4,0.22 0.6,0.22 0,0.1',
    cell: [1.02, -1.08, 1.14, -0.62], ends: [0.12, 0.27, 0.42, 0.57, 0.72, 0.87], bow: 0.08,
  },
  hw: {
    costa: 'C 0.6,-0.34 1.3,-0.44 1.84,-0.22',
    margin: 'C 2.16,-0.04 2.26,0.5 2.14,0.98 C 2.0,1.52 1.58,1.98 1.04,2.08 C 0.9,2.1 0.78,2.06 0.7,1.98',
    inner: 'C 0.52,1.62 0.38,1.08 0.26,0.6 C 0.18,0.3 0.08,0.1 0,0',
    cell: [0.94, 0.32, 0.8, 0.78], ends: [0.08, 0.22, 0.37, 0.52, 0.67, 0.81, 0.93], hind: true, fore: [0.9],
  },
  body: { long: 2.0, wide: 0.54, top: '#3a2c1f', side: '#6b5236', hair: '#7a6040', belly: '#e6dccb', club: '#e9e3d0', legs: 4 },
  paint(b, part, under) {
    const ink = '#1a1512';
    const white = '#f6f2e8';
    if (part === 'fw') {
      if (under) b.wash(0, 0, 2.3, -2.2, '#e88a7a', '#ee9a86', '#b9a37a');
      else b.wash(0, 0, 2.3, -2.2, '#b9703a', '#ea8f47', '#e98a42');
      // The outer third is black, from the front edge down
      b.blob([[1.2, -1.5], [1.52, -1.34], [1.74, -1.04], [2.0, -1.0], [2.3, -1.0], [2.6, -1.6], [2.6, -2.7], [1.6, -2.4]], under ? '#6b5a44' : ink);
      // A black bar in the cell, and the broken band below it
      b.taper(0.84, -1.0, 0.2, 0.98, -0.66, 0.16, ink);
      b.blob([[1.2, -1.5], [1.46, -1.1], [1.36, -0.78], [1.6, -0.62], [1.52, -0.3], [1.3, -0.4], [1.2, -0.7], [1.06, -0.9]], ink);
      b.oval(1.02, -0.16, 0.2, 0.14, 0.3, ink);
      b.border(0.2, under ? '#6b5a44' : ink);
      b.row(0.36, b.gaps().slice(3), (px, py, a) => b.oval(px, py, 0.11, 0.09, a, ink));
      // White: a bar from the front edge, then an arc of small spots
      b.blob([[1.44, -1.94], [1.58, -2.0], [1.9, -1.62], [1.76, -1.54]], white);
      b.oval(2.06, -2.06, 0.07, 0.1, 0.6, white);
      b.oval(2.2, -1.9, 0.065, 0.085, 0.4, white);
      b.oval(2.24, -1.7, 0.05, 0.06, 0.2, white);
      b.oval(2.2, -1.5, 0.045, 0.05, 0, white);
      b.veins(0.035, under ? '#5a4a36' : '#2a1c12', 0.6);
      b.fringe(ink, 0.04, white);
      b.root(under ? '#a08a66' : '#5a4630', 0.8, 0.85);
    } else if (!under) {
      b.wash(0, 0, 2.0, 2.0, '#8a6038', '#e98c44', '#e68740');
      b.blob([[0, 0], [1.9, -0.3], [2.1, 0.1], [1.2, 0.1], [0.5, 0.3]], '#5a4630', 0.75);
      // A row of round black spots, then black marks along the edge
      b.row(0.5, b.gaps().slice(1, 6), (px, py, a) => b.oval(px, py, 0.1, 0.1, a, ink));
      b.row(0.24, b.gaps(), (px, py, a) => b.oval(px, py, 0.13, 0.05, a, ink));
      b.row(0.06, b.gaps(), (px, py, a) => b.oval(px, py, 0.12, 0.05, a, ink));
      b.veins(0.04, '#2a1c12', 0.75);
      b.fringe(ink, 0.04, white);
      b.root('#5a4630', 1.0, 0.9);
      b.scratch(140, '#8a7250', 0.5, 0.34, (px, py) => Math.atan2(py, px), (px, py) => 1 - Math.hypot(px, py) / 1.0);
    } else {
      // Underneath the hindwing is marbled olive, tan and white, with pale veins and a row of small eyes
      b.wash(0, 0, 2.0, 2.0, '#8d7a55', '#a8946a', '#9a875e');
      for (let i = 0; i < 26; i++) b.cloud(b.rnd() * 2.2, -0.3 + b.rnd() * 2.4, 0.16 + b.rnd() * 0.22, ['#e9e2cf', '#6e5c3c', '#c9b98f', '#574731'][i % 4], 0.75, 0.6, b.rnd() * 3);
      b.blob([[0.9, -0.3], [1.16, -0.3], [1.1, 0.3], [1.3, 0.62], [1.44, 0.96], [1.2, 0.92], [1.0, 0.8], [0.94, 0.4]], '#ece6d6', 0.6);
      b.line(b.edge(0.22, 0.03, 0.97), 0.05, '#7f93a8', 0.9);
      b.row(0.46, b.gaps().slice(1, 6), (px, py, a, i) => {
        const r = [0.1, 0.075, 0.075, 0.11, 0.09][i];
        b.oval(px, py, r * 1.5, r * 1.5, 0, '#c9a45c');
        b.oval(px, py, r, r, 0, '#221a14');
        b.oval(px, py, r * 0.5, r * 0.5, 0, '#5f86a8');
      });
      b.veins(0.035, '#efe8d6', 0.7);
      b.fringe('#5a4a36', 0.04, white);
      b.root('#8d7a55', 0.5, 0.6);
    }
    b.dust(360, '#2a1c10', 0.05, 0.05);
  },
};

// Mourning cloak, Nymphalis antiopa: maroon, a row of blue spots, and a ragged straw yellow edge
K.cloak = {
  name: 'mourning cloak',
  length: 3.9,
  fw: {
    costa: 'C 0.5,-1.1 1.4,-2.34 2.4,-2.94 C 2.56,-3.04 2.74,-3.08 2.86,-3.0',
    margin: 'Q 2.92,-2.8 3.12,-2.56 Q 2.9,-2.3 2.84,-1.9 Q 2.72,-1.74 2.76,-1.42 Q 2.66,-1.2 2.74,-0.9 Q 2.66,-0.66 2.76,-0.4 Q 2.7,-0.1 2.56,0.16',
    inner: 'C 1.8,0.28 0.8,0.28 0,0.12',
    cell: [1.3, -1.36, 1.44, -0.8], ends: [0.14, 0.3, 0.44, 0.58, 0.72, 0.86], bow: 0.1,
  },
  hw: {
    costa: 'C 0.8,-0.44 1.7,-0.56 2.36,-0.3',
    margin: 'Q 2.66,-0.12 2.7,0.3 Q 2.6,0.5 2.72,0.78 Q 2.56,1.0 2.62,1.3 Q 2.46,1.5 2.56,1.86 Q 2.3,1.9 2.16,2.14 Q 1.94,2.24 1.84,2.46 Q 1.5,2.5 1.34,2.74 Q 1.08,2.76 0.9,2.64',
    inner: 'C 0.64,2.2 0.5,1.5 0.34,0.8 C 0.24,0.4 0.1,0.14 0,0',
    cell: [1.22, 0.42, 1.04, 1.0], ends: [0.08, 0.22, 0.37, 0.52, 0.66, 0.8, 0.93], hind: true, fore: [0.9],
  },
  body: { long: 2.5, wide: 0.66, top: '#231512', side: '#3a221c', hair: '#4a2c22', belly: '#2a1f1b', club: '#d9c98a', legs: 4 },
  paint(b, part, under) {
    const straw = under ? '#cfc9b6' : '#ecdc92';
    const far = part === 'fw' ? [2.8, -2.6] : [2.4, 2.2];
    if (!under) {
      b.wash(0, 0, ...far, '#3d1416', '#5a1c1e', '#4c181b');
      b.cloud(far[0] * 0.5, far[1] * 0.5, 1.5, '#7a2a26', 0.5);
      b.border(0.84, '#120c0c');
      b.veins(0.04, '#1c0c0c', 0.6);
      // Blue spots in the black, then the pale edge, flecked with brown
      b.row(0.58, b.gaps(), (px, py, a) => { b.oval(px, py, 0.16, 0.085, a, '#4c7fd6'); b.oval(px, py, 0.1, 0.045, a, '#8fb6f2', 0.9); });
      b.border(0.38, straw);
      b.dust(1300, '#5a4418', 0.5, 0.035, (px, py) => 1);
      b.border(0.38, straw, 0, 1, 0.45);
      if (part === 'fw') {
        // Two cream bars on the front edge
        b.taper(1.86, -2.5, 0.16, 2.08, -2.2, 0.1, straw);
        b.taper(2.36, -2.84, 0.14, 2.5, -2.56, 0.08, straw);
      }
      b.root('#2a100e', 1.0, 0.7);
      b.scratch(120, '#6a3a2a', 0.5, 0.4, (px, py) => Math.atan2(py, px), (px, py) => 1 - Math.hypot(px, py) / 1.1);
      return;
    }
    // Underneath it is charred bark: nearly black, finely lined, with a dull pale edge
    b.wash(0, 0, ...far, '#1c1715', '#262019', '#1f1a16');
    b.scratch(1500, '#5a5148', 0.55, 0.3, (px, py) => Math.atan2(py, px) + Math.PI / 2);
    b.scratch(700, '#0c0a09', 0.7, 0.36, (px, py) => Math.atan2(py, px) + Math.PI / 2);
    b.veins(0.04, '#0c0a09', 0.7);
    b.border(0.36, straw);
    b.dust(1700, '#2a241c', 0.6, 0.035);
    b.border(0.36, straw, 0, 1, 0.3);
    b.root('#14100e', 0.6, 0.6);
  },
};

// Woodland skipper, Ochlodes sylvanoides: small and tawny, with toothed brown edges
K.skipper = {
  name: 'woodland skipper',
  length: 1.35,
  shade: '#3a2206', thin: 0.6,
  fw: {
    costa: 'C 0.26,-0.36 0.72,-0.94 1.1,-1.3 C 1.16,-1.36 1.24,-1.4 1.27,-1.34',
    margin: 'C 1.3,-1.0 1.22,-0.5 1.08,-0.04',
    inner: 'C 0.7,0.1 0.3,0.1 0,0.05',
    cell: [0.62, -0.62, 0.66, -0.36], ends: [0.14, 0.3, 0.46, 0.62, 0.78, 0.92], bow: 0.03,
  },
  hw: {
    costa: 'C 0.3,-0.16 0.7,-0.26 0.96,-0.12',
    margin: 'C 1.16,0.06 1.14,0.56 0.94,0.88 C 0.8,1.08 0.56,1.12 0.42,1.02',
    inner: 'C 0.28,0.84 0.14,0.44 0,0',
    cell: [0.5, 0.2, 0.42, 0.44], ends: [0.1, 0.26, 0.42, 0.58, 0.74, 0.9], hind: true, fore: [0.9],
  },
  body: { long: 1.45, wide: 0.5, top: '#4a3a22', side: '#8a6a34', hair: '#a8843e', belly: '#e9dcb4', club: '#1c1612', legs: 6, stout: true },
  paint(b, part, under) {
    const brown = under ? '#a07a3c' : '#4a321c';
    const tawny = under ? ['#d9a54e', '#e0ae58', '#d59c48'] : ['#d07f22', '#e39530', '#dc8a2a'];
    if (part === 'fw') {
      b.wash(0, 0, 1.2, -1.2, ...tawny);
      // A toothed brown edge
      b.border(under ? 0.1 : 0.22, brown);
      if (!under) {
        b.row(0.22, b.w.ends, (px, py, a) => b.taper(px, py, 0.13, px - Math.sin(a) * -0.16, py + Math.cos(a) * -0.16, 0.03, brown));
        // The male's black scent streak, and the dark patch that runs on from it
        b.taper(0.46, -0.3, 0.1, 0.78, -0.62, 0.07, '#17110c');
        b.cloud(0.94, -0.78, 0.2, brown, 0.95, 0.7, -0.8);
        b.blob([[0.9, -1.08], [1.2, -1.34], [1.3, -1.0], [1.06, -0.9]], brown, 0.9);
      } else b.cloud(0.3, 0.0, 0.5, '#3a2a1a', 0.8, 0.5, 0.1);
      // Pale spots near the tip
      b.oval(0.92, -1.0, 0.05, 0.09, 0.7, under ? '#f1dd9a' : '#eeb04a');
      b.oval(1.0, -0.92, 0.045, 0.08, 0.7, under ? '#f1dd9a' : '#eeb04a');
      b.veins(0.03, brown, under ? 0.4 : 0.8);
    } else if (!under) {
      b.all(brown);
      // A tawny patch in a brown frame, cut by the veins
      b.blob([[0.3, 0.14], [0.74, 0.06], [0.92, 0.34], [0.84, 0.7], [0.6, 0.86], [0.42, 0.6]], tawny[1]);
      b.cloud(0.5, 0.3, 0.4, tawny[0], 0.6);
      b.veins(0.035, brown, 0.9);
    } else {
      // Underneath: ochre, with a curved row of paler squares
      b.wash(0, 0, 1.0, 1.0, '#c9a052', '#d2aa5a', '#c49a4c');
      b.row(0.3, b.gaps().slice(1, 6), (px, py, a) => b.oval(px, py, 0.075, 0.055, a + 1.57, '#f0e2aa', 0.9));
      b.oval(0.42, 0.3, 0.06, 0.05, 0, '#f0e2aa', 0.8);
      b.veins(0.03, '#8a6a34', 0.4);
    }
    b.dust(260, '#3a2a12', 0.07, 0.035);
    b.fringe(under ? '#e9d9a8' : '#c9a468', 0.035);
    b.root(under ? '#8a7440' : '#6a5a2a', part === 'fw' ? 0.5 : 0.46, 0.8);
  },
};

// Pale beauty, Campaea perlata: a moth the color of the inside of a lime, with two fine lines
K.moth = {
  name: 'pale beauty',
  length: 2.0,
  shade: '#3c4a30', thin: 0.85,
  moth: true,
  fw: {
    costa: 'C 0.4,-0.52 1.0,-1.16 1.6,-1.46 C 1.72,-1.52 1.86,-1.54 1.88,-1.4',
    margin: 'C 1.86,-1.06 1.84,-0.74 1.74,-0.5 C 1.66,-0.3 1.58,-0.08 1.46,0.1',
    inner: 'C 1.0,0.2 0.5,0.16 0,0.06',
    cell: [0.84, -0.7, 0.88, -0.4], ends: [0.14, 0.3, 0.46, 0.62, 0.78, 0.92], bow: 0.04,
  },
  hw: {
    costa: 'C 0.4,-0.2 0.9,-0.3 1.34,-0.16',
    margin: 'C 1.6,-0.02 1.66,0.4 1.6,0.66 Q 1.66,0.8 1.48,1.0 C 1.3,1.32 0.94,1.5 0.62,1.44',
    inner: 'C 0.42,1.36 0.26,0.9 0.16,0.5 C 0.1,0.26 0.04,0.1 0,0',
    cell: [0.7, 0.24, 0.6, 0.56], ends: [0.1, 0.26, 0.42, 0.58, 0.74, 0.9], hind: true, fore: [0.9],
  },
  body: { long: 1.3, wide: 0.3, top: '#dfe5cf', side: '#cfd6bd', hair: '#eef1e2', belly: '#e9ecdc', club: null, legs: 6, leg: '#b3b196', feeler: '#8d8568', eye: '#3a3a2c' },
  paint(b, part, under) {
    b.wash(0, 0, part === 'fw' ? 1.7 : 1.4, part === 'fw' ? -1.3 : 1.2, '#dde6cb', '#e9f0da', '#e2ead0');
    // Each line is gray green with a white one just outside it
    const stripe = (x0, y0, x1, y1, bend) => {
      b.taper(x0 + 0.045, y0, 0.06, x1 + 0.045, y1, 0.06, '#fbfdf4', bend);
      b.taper(x0, y0, 0.045, x1, y1, 0.045, under ? '#b4c0a0' : '#93a27e', bend);
    };
    if (part === 'fw') { stripe(0.5, -0.7, 0.62, 0.14, -0.04); stripe(1.24, -1.32, 1.1, 0.16, 0.05); }
    else stripe(1.0, -0.3, 0.84, 1.42, 0.06);
    b.veins(0.025, '#a9b596', 0.4);
    b.dust(700, '#8a966e', 0.1, 0.03);
    b.fringe('#f3f6e8', 0.04);
    b.root('#c3cdae', 0.4, 0.6);
  },
};

export const KINDS = Object.keys(K);
export const about = (kind) => K[kind];

// The four wing pictures of a kind, at px pixels to the centimeter. layer(w, h, scale) is photo-season's
// A closed line with the points it doesn't need left out
function loop(pts) {
  const kept = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [kept.at(-1), pts[i], pts[i + 1]];
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / long > 0.008 || Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5) kept.push(b);
  }
  if (Math.hypot(pts.at(-1)[0] - kept[0][0], pts.at(-1)[1] - kept[0][1]) > 0.004) kept.push(pts.at(-1));
  let area = 0;
  kept.forEach((a, i) => { const b = kept[(i + 1) % kept.length]; area += a[0] * b[1] - a[1] * b[0]; });
  if (area < 0) kept.reverse();
  return new Float32Array(kept.flat());
}

export function plates(kind, layer, px, dpr) {
  const spec = K[kind];
  const made = { kind, spec, px, body: spec.body };
  let seed = 7 + KINDS.indexOf(kind) * 101;
  for (const part of ['fw', 'hw']) {
    const w = wing(spec[part]);
    w.trace = trace;
    w.veinList = veins(w);
    const pad = 0.1;
    const [x0, y0] = [w.box[0] - pad, w.box[1] - pad];
    const [wide, high] = [w.box[2] - w.box[0] + 2 * pad, w.box[3] - w.box[1] + 2 * pad];
    const scale = px * dpr * 1.2;
    const picture = (under) => {
      // Painted at twice the size and brought down, which is what gives the edges of the marks their softness
      const [big, x] = layer(wide, high, scale * 2);
      x.translate(-x0, -y0);
      x.save();
      x.clip(w.shape);
      spec.paint(brush(x, w, seed += 13), part, under);
      x.restore();
      const [c, y] = layer(wide, high, scale);
      y.imageSmoothingQuality = 'high';
      y.drawImage(big, 0, 0, wide, high);
      big.width = big.height = 0;
      return c;
    };
    const top = picture(false);
    const under = picture(true);
    // The wing's outline filled in, for its shade and for the shadow it casts
    const [dark, d] = layer(wide, high, scale);
    d.drawImage(top, 0, 0, wide, high);
    d.globalCompositeOperation = 'source-in';
    d.fillStyle = '#17120b';
    d.fillRect(0, 0, wide, high);
    // And blurred, twice over, for the shadow of one that is off the wall
    const soft = (cm) => {
      const pad = cm * 3;
      const [c, x] = layer(wide + 2 * pad, high + 2 * pad, scale / 2);
      x.shadowColor = '#17120b';
      x.shadowBlur = cm * scale;
      x.shadowOffsetX = 20000;
      x.drawImage(dark, pad - 40000 / scale, pad, wide, high);
      return { c, pad };
    };
    const blurs = [{ c: dark, pad: 0 }, soft(1.7 / px), soft(5 / px)];
    // The same in the color its own shade has: a yellow wing in shade is a deeper yellow, not gray
    const [dim, m] = layer(wide, high, scale);
    m.drawImage(top, 0, 0, wide, high);
    m.globalCompositeOperation = 'source-in';
    m.fillStyle = spec.shade ?? '#2a1d0c';
    m.fillRect(0, 0, wide, high);
    // Its outline as plain numbers, all going round the same way, for the sharp shadow of one that is sitting
    const loops = [w.outline, w.tailLine].filter((line) => line.length > 2).map(loop);
    made[part] = { top, under, dark, dim, blurs, loops, x0, y0, wide, high, mx: w.middle[0], my: w.middle[1], tip: w.tip };
  }
  // The real wing is this long, root to tip: everything is drawn to that
  made.size = spec.length / Math.hypot(...made.fw.tip);
  return made;
}
