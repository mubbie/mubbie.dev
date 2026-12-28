// ─── What settles on the photo: cherry petals, maple leaves and a swallowtail ───
//
// Each is drawn once into a small canvas of its own. layer(w, h) gives one, sharp for the screen.

function sprite(layer, size, draw) {
  const [picture, x] = layer(size * 2, size * 2);
  x.translate(size, size);
  draw(x);
  return { picture, size };
}

// ── Petals: Yoshino cherry, almost white, pinker where they joined ──
const PINKS = [['#fdeaf0', '#f2b4c8'], ['#fbe0e9', '#eea6bd'], ['#fff3f6', '#f5c6d4']];
function petal(x, r, [body, base]) {
  const fill = x.createLinearGradient(0, r, 0, -r);
  fill.addColorStop(0, base);
  fill.addColorStop(0.36, body);
  fill.addColorStop(1, '#fffbfc');
  x.beginPath();
  x.moveTo(0, r);
  x.bezierCurveTo(-r * 0.34, r * 0.72, -r * 0.7, r * 0.1, -r * 0.56, -r * 0.42);
  x.bezierCurveTo(-r * 0.48, -r * 0.78, -r * 0.26, -r * 0.96, -r * 0.09, -r * 0.98);
  x.lineTo(r * 0.02, -r * 0.8);
  x.lineTo(r * 0.13, -r * 0.97);
  x.bezierCurveTo(r * 0.3, -r * 0.92, r * 0.5, -r * 0.74, r * 0.57, -r * 0.4);
  x.bezierCurveTo(r * 0.7, r * 0.12, r * 0.32, r * 0.74, 0, r);
  x.closePath();
  x.fillStyle = fill;
  x.fill();
  x.strokeStyle = 'rgba(190,92,124,.16)';
  x.lineWidth = Math.max(0.35, r * 0.05);
  x.stroke();
}
export const petalSprites = (layer, scale) => PINKS.flatMap((pink) => [6.2, 7.4].map((r) => sprite(layer, r * scale * 1.5, (x) => petal(x, r * scale, pink))));

// ── Leaves, from the two maples that color Seattle ──
// lobes: [angle, length]. notch: how far in the cuts between them go. wide: half a lobe, in degrees
const BIGLEAF = { lobes: [[-124, 0.56], [-63, 0.9], [-3, 1], [57, 0.95], [116, 0.6]], notch: 0.36, wide: 21, teeth: true };
const VINE = { lobes: [[-150, 0.6], [-112, 0.78], [-74, 0.91], [-37, 0.98], [0, 1], [37, 0.98], [74, 0.91], [112, 0.78], [150, 0.6]], notch: 0.66, wide: 14 };
const LEAVES = [
  [28, BIGLEAF, '#dd9a2b', '#efc050', '#7d4a14', 11],
  [25, BIGLEAF, '#c97f27', '#e0a544', '#6d3d12', 47],
  [14.5, VINE, '#b9391f', '#d8622f', '#5c160f', 5],
  [13, VINE, '#cf5a26', '#e58a3d', '#722413', 83],
  [15.5, VINE, '#a22c20', '#c64a2b', '#4d120f', 29],
];
function leaf(layer, size, { lobes, notch, wide, teeth }, color, tip, vein, seed) {
  return sprite(layer, size * 1.3, (x) => {
    let s = seed;
    const vary = (n) => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * n;
    const at = (angle, l) => { const q = ((angle - 90) * Math.PI) / 180; return [Math.cos(q) * l * size, Math.sin(q) * l * size]; };
    const own = lobes.map(([a, l]) => [a + vary(teeth ? 9 : 5), l * (1 + vary(teeth ? 0.14 : 0.08))]);
    const points = [at(182, 0.12)];
    own.forEach(([a, l], i) => {
      const w = wide * (1 + vary(0.3));
      if (teeth) points.push(at(a - w * 1.12, l * (0.68 + vary(0.08))), at(a - w * 0.68, l * 0.62));
      points.push(at(a - w * 0.52, l * (0.87 + vary(0.05))), at(a - w * 0.26, l * (teeth ? 0.8 : 0.86)), at(a + vary(4), l * 1.04), at(a + w * 0.28, l * (teeth ? 0.79 : 0.86)), at(a + w * 0.56, l * (0.86 + vary(0.05))));
      if (teeth) points.push(at(a + w * 0.7, l * 0.61), at(a + w * 1.12, l * (0.66 + vary(0.08))));
      if (own[i + 1]) points.push(at((a + own[i + 1][0]) / 2, notch * (1 + vary(teeth ? 0.2 : 0.1))));
    });
    // Tips and teeth stay sharp; the edges between them bow a little
    const outline = () => {
      x.beginPath();
      x.moveTo(...points[0]);
      for (let i = 1; i <= points.length; i++) {
        const [a, b] = points[i - 1];
        const [c, d] = points[i % points.length];
        x.quadraticCurveTo(((a + c) / 2) * 0.955, ((b + d) / 2) * 0.955, c, d);
      }
      x.closePath();
    };
    x.lineCap = 'round';
    x.strokeStyle = vein;
    x.lineWidth = size * 0.045;
    x.beginPath();
    x.moveTo(0, size * 0.05);
    x.quadraticCurveTo(size * vary(0.3), size * 0.5, size * (0.1 + vary(0.3)), size * 0.86);
    x.stroke();
    const fill = x.createLinearGradient(-size * 0.5, -size, size * 0.4, size * 0.5);
    fill.addColorStop(0, tip);
    fill.addColorStop(0.45, color);
    fill.addColorStop(1, color);
    outline();
    x.fillStyle = fill;
    x.fill();
    x.save();
    outline();
    x.clip();
    // One half lies in its own shade, and a few tips have dried
    const [mx, my] = at(own[(own.length - 1) / 2][0], 1.2);
    x.globalAlpha = 0.13;
    x.fillStyle = vein;
    x.beginPath();
    x.moveTo(0, size);
    x.lineTo(mx, my);
    x.lineTo(size * 1.3, my);
    x.lineTo(size * 1.3, size);
    x.fill();
    x.globalAlpha = 0.32;
    for (let i = 0; i < 4; i++) {
      const [a, l] = own[Math.floor((vary(1) + 0.5) * own.length)];
      const [ex, ey] = at(a + vary(30), l);
      const dry = x.createRadialGradient(ex, ey, 0, ex, ey, size * 0.3);
      dry.addColorStop(0, vein);
      dry.addColorStop(1, `${vein}00`);
      x.fillStyle = dry;
      x.fillRect(-2 * size, -2 * size, 4 * size, 4 * size);
    }
    x.globalAlpha = 0.42;
    for (const [a, l] of own) {
      const [ex, ey] = at(a, l * 0.86);
      x.lineWidth = size * 0.022;
      x.beginPath();
      x.moveTo(0, size * 0.05);
      x.quadraticCurveTo(ex * 0.4 + vary(3), ey * 0.4, ex, ey);
      x.stroke();
      if (!teeth) continue;
      x.lineWidth = size * 0.012;
      for (const side of [-1, 1]) {
        x.beginPath();
        x.moveTo(...at(a, l * 0.42));
        x.lineTo(...at(a + side * wide * 0.62, l * 0.66));
        x.stroke();
      }
    }
    x.restore();
  });
}
export const leafSprites = (layer, scale) => LEAVES.map(([size, ...rest]) => leaf(layer, size * scale, ...rest));

// ── The western tiger swallowtail: half of one, drawn once and mirrored ──
const INK = '#1c1611';
const HALF = 52;
export function butterfly(layer, scale, dpr) {
  const wing = sprite(layer, HALF * scale, (x) => {
    x.scale(scale, scale);
    x.lineJoin = x.lineCap = 'round';
    const path = (from, ...curves) => () => {
      x.beginPath();
      x.moveTo(...from);
      for (const c of curves) c.length === 6 ? x.bezierCurveTo(...c) : x.quadraticCurveTo(...c);
      x.closePath();
    };
    const fore = path([1, -9], [10, -27, 28, -41, 44, -42], [49, -40, 47, -34, 44, -28], [40, -17, 34, -6, 26, 0], [18, 4, 8, 3, 1, 0]);
    const hind = path([1, -3], [10, 0, 22, -1, 28, 3], [33, 10, 32, 18, 28, 25], [25, 28, 25.5, 32], [26, 38, 29, 43, 26, 46], [22, 46, 21, 39, 19, 32], [14, 34, 8, 28, 5, 20], [3, 14, 1, 8, 1, 2]);
    const gold = (y0, y1) => {
      const fill = x.createLinearGradient(0, y0, 26, y1);
      fill.addColorStop(0, '#f6c12c');
      fill.addColorStop(0.5, '#ffdf57');
      fill.addColorStop(1, '#fbd044');
      return fill;
    };
    const line = (width, from, ...to) => {
      x.lineWidth = width;
      x.beginPath();
      x.moveTo(...from);
      for (const c of to) c.length === 6 ? x.bezierCurveTo(...c) : c.length === 4 ? x.quadraticCurveTo(...c) : x.lineTo(...c);
      x.stroke();
    };
    const dots = (color, list, rx, ry, turn) => {
      x.fillStyle = color;
      for (const [a, b, k = 1] of list) { x.beginPath(); x.ellipse(a, b, rx * k, ry * k, turn, 0, 7); x.fill(); }
    };
    const wingOf = (shape, fill, marks) => {
      shape();
      x.fillStyle = fill;
      x.fill();
      x.save();
      shape();
      x.clip();
      x.strokeStyle = INK;
      marks();
      x.restore();
      shape();
      x.strokeStyle = INK;
      x.lineWidth = 0.7;
      x.stroke();
    };
    wingOf(hind, gold(-4, 30), () => {
      line(2.4, [2, -2], [7, 12, 13, 27]);
      line(10, [33, 3], [35, 14, 32, 24, 20, 33]);
      line(8.5, [23, 30], [26, 46]);
      dots('#6fa8e8', [[26.4, 17, 0.9], [23.4, 23], [18.4, 27, 0.9]], 1.8, 2.4, 0.6);
      dots('#ffd34a', [[30, 9], [30.3, 14.5], [28.6, 20]], 1, 1.8, 0.2);
      dots('#e8642c', [[13.5, 28.5]], 2.1, 1.5, 0.5);
    });
    wingOf(fore, gold(-42, 0), () => {
      line(9.5, [48, -43], [47, -26, 38, -8, 25, 4]);
      line(3.2, [0, -8], [10, -27, 28, -42, 46, -43]);
      x.fillStyle = INK;
      for (const [a, b, c, d, w] of [[9, -23, 8.5, 2, 3.2], [17, -31, 16.5, -9, 3.1], [25, -37, 24.5, -20, 2.8], [32, -41, 32, -28, 2.5]]) {
        x.beginPath();
        x.moveTo(a - w / 2, b);
        x.lineTo(a + w / 2, b);
        x.quadraticCurveTo(c + w * 0.5, (b + d) / 2, c, d);
        x.quadraticCurveTo(c - w * 0.5, (b + d) / 2, a - w / 2, b);
        x.fill();
      }
      dots('#ffd94f', [[43.4, -33], [41.4, -27], [38.4, -20.5], [34.9, -14], [30.9, -7.5]], 1, 1.9, 0.45);
    });
  });
  // Its shadow: the same shape in one color, blurred by drawing only the shadow (canvas filters are missing in older Safari)
  const [shadow, x] = layer(wing.size * 2, wing.size * 2);
  x.shadowColor = '#201a10';
  x.shadowBlur = 2.5 * dpr;
  x.drawImage(wing.picture, 0, 0, wing.size * 2, wing.size * 2);
  x.globalCompositeOperation = 'source-in';
  x.shadowColor = 'transparent';
  x.fillStyle = '#201a10';
  x.fillRect(0, 0, wing.size * 2, wing.size * 2);
  return { ...wing, shadow, scale };
}

export function drawButterfly(g, wing, fly, t, S, alpha) {
  const resting = fly.mode === 'rest';
  // At rest the wings open and close now and then. In the air it beats a few times and glides
  const now = Math.max(0, Math.min(1, (Math.sin((t * 0.5 + fly.p) * 1.65) + Math.sin((t * 0.5 + fly.p) * 0.94 + 1)) * 0.9));
  const slow = 0.5 + 0.5 * Math.sin(t * 1.15 + fly.p);
  const beat = 0.24 + 0.72 * Math.abs(Math.sin(t * 10 + fly.p));
  const glide = Math.max(0, Math.min(1, (Math.sin(t * 1.3 + fly.p) - 0.45) * 5));
  const open = resting ? 0.97 - 0.62 * slow ** 1.6 * now : beat + (0.92 - beat) * glide;
  const z = wing.size;
  for (const shadow of [true, false]) {
    const lift = shadow ? (resting ? 3 : 9) * S : 0;
    g.save();
    g.globalAlpha = alpha * (shadow ? 0.2 : 1);
    g.translate(fly.x + lift * 0.4, fly.y + lift);
    g.rotate(fly.a);
    for (const side of [1, -1]) {
      g.save();
      g.scale(side * Math.max(0.1, open - (side > 0 ? 0 : 0.07)), 1);
      g.drawImage(shadow ? wing.shadow : wing.picture, -z, -z, 2 * z, 2 * z);
      g.restore();
    }
    if (!shadow) body(g, wing.scale);
    g.restore();
  }
}
function body(g, scale) {
  const oval = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  g.scale(scale, scale);
  g.fillStyle = g.strokeStyle = '#241b13';
  g.lineWidth = 0.9;
  g.lineCap = 'round';
  oval(0, 2, 2.3, 14);
  oval(0, -9.5, 2.9, 5);
  for (const side of [1, -1]) {
    g.beginPath();
    g.moveTo(side, -13);
    g.quadraticCurveTo(side * 3, -21, side * 8, -27);
    g.stroke();
    oval(side * 8, -27, 1.1, 1.1);
  }
  g.strokeStyle = '#e9bd3a';
  for (const side of [1, -1]) { g.beginPath(); g.moveTo(side * 1.5, -4); g.lineTo(side * 1.3, 13); g.stroke(); }
}
