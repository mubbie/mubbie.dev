// Miniature twin jet. Body axes are forward, starboard, up. 106 units long,
// 100 across the tips, cabin diameter 11. Build once, including the paint.
const rad = Math.PI / 180;
const white = [245, 247, 250],
  silver = [188, 199, 211],
  steel = [102, 118, 139],
  green = [10, 126, 76],
  pine = [5, 82, 62],
  mint = [93, 213, 151],
  glass = [20, 37, 55],
  seam = [93, 106, 121],
  cabin = [48, 70, 87],
  bright = [252, 255, 255];
const vertices = [],
  triangles = [];
function vertex([x, y, z], [u, v, w], color, ao = 1, gloss = 0.22) {
  const k = 1 / Math.hypot(u, v, w);
  vertices.push({ x, y, z, u: u * k, v: v * k, w: w * k, color, ao, gloss });
  return vertices.length - 1;
}
function panel(a, b, c, d) {
  triangles.push(a, b, c, a, c, d);
}
function patch(points, normal, color, ao, gloss) {
  panel(...points.map((p) => vertex(p, normal, color, ao, gloss)));
}

// Sections of revolution with a separate radius, axis height and paint per station.
// The aft taper rises toward the APU. Swept paint follows the top of the tube.
function tube(y, sections, count) {
  for (let j = 1; j < sections.length; j++) {
    const ring = (i, color, gloss) => {
      const [x, r, z, , , slope, sweep = 0, occlusion = 1] = sections[i];
      return Array.from({ length: count }, (_, k) => {
        const a = (2 * Math.PI * k) / count,
          c = Math.cos(a),
          s = Math.sin(a);
        return vertex([x + sweep * s, y + c * r, z + s * r], [slope, c, s], color, occlusion, gloss);
      });
    };
    const [, , , paint, shine] = sections[j];
    const a = ring(j - 1, paint, shine),
      b = ring(j, paint, shine);
    for (let k = 0; k < count; k++) {
      const n = (k + 1) % count;
      panel(a[k], b[k], b[n], a[n]);
    }
  }
}
tube(
  0,
  [
    [-53, 0.08, 2.5, null, 0, -1],
    [-52.4, 1, 2.5, steel, 0.25, -0.4],
    [-47, 2.35, 1.65, pine, 0.25, -0.23],
    [-36, 4.44, 0.7, green, 0.34, -0.15],
    [-27, 5.28, 0.15, green, 0.34, -0.08, -4],
    [-25.6, 5.36, 0.1, mint, 0.28, -0.04, -4],
    [-24.2, 5.42, 0.04, white, 0.3, -0.04, -4],
    [-23.3, 5.46, 0.02, green, 0.3, -0.03, -4],
    [-18, 5.55, 0, white, 0.3, 0],
    [36, 5.55, 0, white, 0.3, 0],
    [41, 5.38, -0.1, white, 0.32, 0.09],
    [44, 5.05, -0.3, white, 0.3, 0.18],
    [47, 4.35, -0.62, white, 0.26, 0.35],
    [50, 3.23, -1.03, white, 0.32, 0.55],
    [52, 1.99, -1.15, white, 0.3, 0.97],
    [52.8, 0.99, -1.15, white, 0.3, 1.8],
    [53, 0, -1.15, white, 0.3, 4],
  ],
  24,
);

for (const s of [-1, 1]) {
  // Wraparound flight deck glazing, including the two quarter lights.
  const side = (p) => p.map(([x, y, z]) => [x, y * s, z]);
  const pane = (p, n) => patch(side(p.map(([x, y, z]) => [x + 0.15, y * 1.036, z + 0.26])), n, glass, 1, 0.13);
  pane(
    [
      [49.2, 0.07, 2.57],
      [48.4, 2.4, 2.47],
      [45.3, 2.9, 3.76],
      [46.3, 0.07, 4.36],
    ],
    [0.7, 0.32 * s, 1],
  );
  pane(
    [
      [48.19, 2.57, 2.44],
      [46.3, 4.07, 1.38],
      [43.35, 4.24, 2.93],
      [45.12, 3.01, 3.7],
    ],
    [0.48, 0.73 * s, 0.65],
  );
  pane(
    [
      [46.1, 4.14, 1.36],
      [42.6, 5.1, 1.12],
      [41.1, 4.66, 2.75],
      [43.14, 4.36, 2.88],
    ],
    [0.17, s, 0.44],
  );
  for (let k = 0; k < 30; k++) {
    if (k === 11 || k === 14) continue;
    const x = 34 - k * 1.99;
    patch(
      side([
        [x, 5.51, 1],
        [x + 0.92, 5.51, 1],
        [x + 0.92, 5.06, 2.52],
        [x, 5.06, 2.52],
      ]),
      [0, s, 0.36],
      cabin,
      1,
      0,
    );
  }

  // A recessed fan, rolled metal inlet, painted cowl and two exhaust stages.
  tube(
    s * 16.6,
    [
      [3, 0.08, -5.6, null, 0, -1],
      [5, 1.25, -5.6, seam, 0.4, -0.4],
      [7, 1.72, -5.6, steel, 0.64, -0.2],
      [8, 2.65, -5.6, glass, 0.1, -0.4],
      [10, 3.12, -5.6, silver, 0.5, -0.25],
      [11, 3.4, -5.6, pine, 0.2, -0.21],
      [16, 3.95, -5.6, green, 0.4, -0.03],
      [20.1, 3.88, -5.6, green, 0.4, 0.06],
      [21.35, 3.55, -5.6, bright, 0.5, 0.58],
      [21.48, 3.08, -5.6, silver, 0.6, 2],
      [20.35, 2.92, -5.6, steel, 0.2, 0.2],
      [20.35, 0, -5.6, glass, 0, 4],
    ],
    16,
  );
  patch(
    side([
      [5, 15.6, -0.9],
      [15, 16, -2.1],
      [15, 17.2, -2.1],
      [5, 17.6, -0.9],
    ]),
    [0, 0, 1],
    silver,
    0.79,
  );

  // Span, leading and trailing edges, height, camber. Dihedral increases at
  // the tip and then blends into a swept, upturned winglet.
  const wing = [
    [2, 17, -12, -2.9, 1.55],
    [6, 15, -10.5, -2.65, 1.4],
    [10, 12.7, -9, -2.2, 1.13],
    [17, 8.6, -6.2, -1.55, 0.96],
    [29, 1.7, -10.1, -0.45, 0.69],
    [42, -5.8, -14.35, 1.2, 0.45],
    [47.5, -9.3, -16, 2.25, 0.3],
    [49, -11.2, -16.6, 3.56, 0.25],
    [50.1, -15.6, -18.25, 8.6, 0.12],
  ];
  const tail = [
    [1, -30, -46, 1.1, 0.68],
    [5, -33.5, -46.5, 1.64, 0.58],
    [16, -42.8, -49, 3.24, 0.32],
    [18.1, -45, -49.3, 3.7, 0.2],
  ];
  function foil(rows, tailplane) {
    const chord = [0, 0.074, 0.103, 0.18, 0.59, 0.74, 0.779, 1];
    const paints = [silver, bright, white, [211, 221, 231], [191, 202, 214], seam, [224, 231, 237]];
    for (let j = 1; j < rows.length; j++) {
      const up = (rows[j][3] - rows[j - 1][3]) / (rows[j][0] - rows[j - 1][0]);
      const node = (i, k, color) => {
        const [y, x, b, z, h] = rows[i],
          u = chord[k];
        const slope = [1, 0.42, 0.25, 0.1, -0.07, -0.12, -0.12, -0.15][k];
        const height = [0, 0.61, 0.78, 0.93, 0.76, 0.49, 0.44, 0][k];
        const ao = i === 0 ? 0.36 : i === 1 ? 0.71 : i === 2 && !tailplane ? 0.96 : 1;
        return vertex([x + (b - x) * u, y * s, z + height * h], [slope, (slope * 0.5 - up) * s, 1], color, ao, k < 3 ? 0.69 : 0.13);
      };
      for (let k = 0; k < paints.length; k++) {
        const color = j === 8 ? (k < 3 ? mint : green) : j === 7 ? green : paints[k];
        panel(node(j - 1, k, color), node(j, k, color), node(j, k + 1, color), node(j - 1, k + 1, color));
      }
    }
  }
  foil(wing, false);
  foil(tail, true);
  for (const [x, y, z] of [
    [-7.5, 12, -2.3],
    [-8, 22, -1.6],
    [-11.6, 33, -0.45],
    [-14.35, 41, 0.66],
  ]) {
    patch(
      side([
        [x + 3, y - 0.85, z],
        [x - 2.78, y - 0.55, z],
        [x - 3.03, y + 0.4, z],
        [x + 3, y + 0.84, z],
      ]),
      [0, s * 0.13, 1],
      silver,
      0.74,
    );
  }
  // Swept vertical stabilizer with a pale cap and a narrow rudder joint.
  const rows = [
    [3, -25, -49, 0.97],
    [6, -31, -49.4, 0.85],
    [14, -37.6, -50.4, 0.55],
    [21, -43, -51.3, 0.21],
    [22, -43.95, -51.4, 0.13],
  ];
  const chord = [0, 0.08, 0.68, 0.718, 1];
  for (let i = 1; i < rows.length; i++)
    for (let k = 1; k < chord.length; k++) {
      const at = (j, t) => {
        const [z, a, b, w] = rows[j];
        return [a + (b - a) * chord[t], s * w * [0.08, 0.8, 0.86, 0.76, 0.06][t], z];
      };
      patch(
        [at(i - 1, k - 1), at(i, k - 1), at(i, k), at(i - 1, k)],
        [k === 1 ? 0.55 : k === 4 ? -0.28 : 0, s, 0.15],
        i === 4 ? mint : k === 3 ? pine : k === 1 ? mint : green,
      );
    }
}

// How far outside its edges a triangle still paints, so there are no seams between two
const EDGE = 0.00001;

// Orthographic projection, a small depth buffer and interpolated vertex lighting.
// Only the aircraft is rasterized. No context sharing with the case or screen reads.
export function renderer(canvas) {
  const out = canvas.getContext('2d');
  if (!out) return () => {};
  // The turn uses a 61px box on narrow screens. Keep extra detail for
  // the larger flights to a city while limiting work on the phone.
  const limit = matchMedia('(max-width: 679px)').matches ? 264 : 384;
  const size = (canvas.width = canvas.height = Math.min(limit, Math.round(120 * Math.max(1, devicePixelRatio || 1))));
  const buffer = document.createElement('canvas');
  const n = (buffer.width = buffer.height = size * 2);
  const g = buffer.getContext('2d'),
    frame = g.createImageData(n, n),
    rgba = frame.data;
  const depth = new Float32Array(n * n),
    points = new Float32Array(vertices.length * 6);
  function triangle(a, b, c) {
    const x = points[a],
      y = points[a + 1],
      u = points[b] - x,
      v = points[b + 1] - y,
      h = points[c] - x,
      k = points[c + 1] - y;
    const area = u * k - v * h;
    if (Math.abs(area) < 0.008) return;
    const l = Math.max(0, Math.ceil(x + Math.min(0, u, h))),
      r = Math.min(n - 1, Math.floor(x + Math.max(0, u, h))),
      t = Math.max(0, Math.ceil(y + Math.min(0, v, k))),
      d = Math.min(n - 1, Math.floor(y + Math.max(0, v, k)));
    // Along a row all of it changes by a steady step, so where the row enters and leaves the triangle is
    // worked out once, and only the points inside are visited
    const du = k / area,
      dv = -v / area,
      dw = -du - dv,
      iu = 1 / du,
      iv = 1 / dv,
      iw = 1 / dw;
    const [za, ra, ga, ba] = [points[a + 2], points[a + 3], points[a + 4], points[a + 5]],
      [zb, rb, gb, bb] = [points[b + 2] - za, points[b + 3] - ra, points[b + 4] - ga, points[b + 5] - ba],
      [zc, rc, gc, bc] = [points[c + 2] - za, points[c + 3] - ra, points[c + 4] - ga, points[c + 5] - ba];
    for (let j = t; j <= d; j++) {
      const p = ((l - x) * k - (j - y) * h) / area,
        q = ((j - y) * u - (l - x) * v) / area,
        w = 1 - p - q;
      let from = 0,
        to = r - l;
      if (du > 0) from = Math.max(from, (-EDGE - p) * iu);
      else if (du < 0) to = Math.min(to, (-EDGE - p) * iu);
      else if (p < -EDGE) continue;
      if (dv > 0) from = Math.max(from, (-EDGE - q) * iv);
      else if (dv < 0) to = Math.min(to, (-EDGE - q) * iv);
      else if (q < -EDGE) continue;
      if (dw > 0) from = Math.max(from, (-EDGE - w) * iw);
      else if (dw < 0) to = Math.min(to, (-EDGE - w) * iw);
      else if (w < -EDGE) continue;
      for (let i = Math.ceil(from), o = n * j + l + i; i <= to; i++, o++) {
        const e = p + i * du,
          f = q + i * dv,
          z = za + e * zb + f * zc;
        if (z < depth[o]) continue;
        depth[o] = z;
        rgba[4 * o] = ra + e * rb + f * rc;
        rgba[4 * o + 1] = ga + e * gb + f * gc;
        rgba[4 * o + 2] = ba + e * bb + f * bc;
        rgba[4 * o + 3] = 255;
      }
    }
  }
  // `tip` stands the sky up: 0 is seen from straight above, 90 from the side with its wheels toward the floor
  return (heading, bank, pitch, night, tip = 0) => {
    const a = heading * rad,
      c = Math.cos(a),
      s = Math.sin(a),
      b = bank * rad,
      cb = Math.cos(b),
      sb = Math.sin(b),
      p = pitch * rad,
      cp = Math.cos(p),
      sp = Math.sin(p),
      ct = Math.cos(tip * rad),
      st = Math.sin(tip * rad);
    // Tipped about the page's level line, which in the plane's own frame is (c, -s)
    const tipped = (x, y, z) => {
      const d = x * s + y * c,
        l = x * c - y * s,
        e = d * ct - z * st;
      return [l * c + e * s, e * c - l * s, z * ct + d * st];
    };
    const keyX = -0.42 * c - 0.62 * s,
      keyY = 0.42 * s - 0.62 * c,
      keyZ = 0.662;
    // Looking slightly down the case from its upper left, as with the handle.
    const vx = -0.185 * c - 0.173 * s,
      vy = 0.185 * s - 0.173 * c,
      vz = 0.9674;
    const scale = n / 120;
    for (let j = 0; j < vertices.length; j++) {
      const { x, y, z, u, v, w, color, ao, gloss } = vertices[j];
      let Y = y * cb + z * sb,
        Z = z * cb - y * sb,
        X = x * cp - Z * sp,
        H = Z * cp + x * sp;
      if (tip) [X, Y, H] = tipped(X, Y, H);
      const dist = vx * X + vy * Y + vz * H;
      const skew = H + (vx * X + vy * Y) / (1 + vz);
      const i = j * 6;
      points[i] = n * 0.5 - 0.5 + scale * (X - skew * vx);
      points[i + 1] = n * 0.5 - 0.5 + scale * (Y - skew * vy);
      points[i + 2] = dist;
      let V = v * cb + w * sb,
        W = w * cb - v * sb,
        U = u * cp - W * sp,
        T = W * cp + u * sp;
      if (tip) [U, V, T] = tipped(U, V, T);
      const key = U * keyX + V * keyY + T * keyZ,
        view = U * vx + V * vy + T * vz;
      const refl = Math.max(0, 2 * key * view - (keyX * vx + keyY * vy + keyZ * vz));
      const r2 = refl * refl,
        r4 = r2 * r2;
      const shine = gloss * 230 * r4 * r4 * r4;
      // The fuselage screens the inboard wing on the side away from the key.
      const root = Math.abs(y) < 14 && Math.abs(y) > 5.55 && x < 17 && x > -12 && z < 0;
      const shade = root ? 1 - Math.max(0, -keyY * Math.sign(y)) * (14 - Math.abs(y)) * 0.056 : 1;
      const light = (0.47 + 0.49 * Math.max(0, key) + 0.119 * T) * ao * shade * (night ? 0.88 : 1);
      const tint = night && color === cabin ? [255, 209, 126] : color;
      const intensity = night && color === cabin ? 1 : light;
      const rim = Math.max(0, 1 - Math.abs(view) * 4) * 0.12;
      points[i + 3] = tint[0] * intensity + shine + rim * 90;
      points[i + 4] = tint[1] * intensity + shine + rim * 110 + 3;
      points[i + 5] = tint[2] * intensity + shine + rim * 141 + 9;
    }
    rgba.fill(0);
    depth.fill(-100);
    for (let i = 0; i < triangles.length; i += 3) triangle(6 * triangles[i], 6 * triangles[i + 1], 6 * triangles[i + 2]);
    g.putImageData(frame, 0, 0);
    if (night)
      for (const sign of [-1, 1]) {
        const Z = 4 * cb - sign * 49.1 * sb,
          [x, y, h] = tipped(-13 * cp - Z * sp, sign * 49.1 * cb + 4 * sb, Z * cp - 13 * sp);
        const skew = h + (vx * x + vy * y) / (1 + vz);
        const px = n * 0.5 + scale * (x - skew * vx),
          py = n * 0.5 + scale * (y - skew * vy);
        const glow = g.createRadialGradient(px, py, 0, px, py, 4 * scale);
        glow.addColorStop(0, '#fff');
        glow.addColorStop(0.26, sign < 0 ? '#ff4739' : '#39fb83');
        glow.addColorStop(1, '#fff0');
        g.fillStyle = glow;
        g.fillRect(px - 4 * scale, py - 4 * scale, 8 * scale, 8 * scale);
      }
    out.globalCompositeOperation = 'copy';
    out.drawImage(buffer, 0, 0, size, size);
  };
}
