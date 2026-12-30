// ─── What settles on the photo: cherry petals and maple leaves ───
//
// Each is drawn once into a small canvas of its own. layer(w, h) gives one, sharp for the screen.

function sprite(layer, size, draw) {
  const [picture, x] = layer(size * 2, size * 2);
  x.translate(size, size);
  draw(x);
  return { picture, size };
}

// Two colours mixed, k of the way from a to b
const blend = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
// How far through its weeks the season is, 0 to 1, read off three colours: early, at its height, late
const through = ([early, full, late], phase) => (phase < 0.5 ? blend(early, full, Math.max(0, (phase - 0.08) / 0.42)) : blend(full, late, Math.min(1, (phase - 0.5) / 0.4)));

// ── Petals: Yoshino cherry, almost white, pinker where they joined ──
// Pinkest just out of the bud, and creamy with a browned edge once the tree is nearly bare
const PINKS = [['#fdeaf0', '#f2b4c8'], ['#fbe0e9', '#eea6bd'], ['#fff3f6', '#f5c6d4']];
function petalPath(x, r) {
  x.beginPath();
  x.moveTo(0, r);
  x.bezierCurveTo(-r * 0.34, r * 0.72, -r * 0.7, r * 0.1, -r * 0.56, -r * 0.42);
  x.bezierCurveTo(-r * 0.48, -r * 0.78, -r * 0.26, -r * 0.96, -r * 0.09, -r * 0.98);
  x.lineTo(r * 0.02, -r * 0.8);
  x.lineTo(r * 0.13, -r * 0.97);
  x.bezierCurveTo(r * 0.3, -r * 0.92, r * 0.5, -r * 0.74, r * 0.57, -r * 0.4);
  x.bezierCurveTo(r * 0.7, r * 0.12, r * 0.32, r * 0.74, 0, r);
  x.closePath();
}
function petal(x, r, [body, base], { under = false, spent = 0 } = {}) {
  const fill = x.createLinearGradient(0, r, 0, -r);
  fill.addColorStop(0, under ? blend(base, '#d9a3b6', 0.4) : base);
  fill.addColorStop(0.36, under ? blend(body, '#efd3dc', 0.6) : body);
  fill.addColorStop(1, under ? '#f8eaee' : '#fffbfc');
  petalPath(x, r);
  x.fillStyle = fill;
  x.fill();
  x.save();
  petalPath(x, r);
  x.clip();
  // The underside shows its veins, fanning out from where it was joined
  if (under) {
    x.strokeStyle = 'rgba(200,120,150,.17)';
    x.lineWidth = Math.max(0.3, r * 0.035);
    for (const k of [-0.42, -0.2, 0, 0.2, 0.42]) { x.beginPath(); x.moveTo(0, r * 0.95); x.quadraticCurveTo(k * r * 0.5, r * 0.1, k * r * 1.2, -r * 0.82); x.stroke(); }
  }
  // An old petal browns from the notch inwards
  if (spent) {
    const brown = x.createRadialGradient(0, -r * 0.95, 0, 0, -r * 0.95, r * 0.9);
    brown.addColorStop(0, `rgba(150,96,60,${0.55 * spent})`);
    brown.addColorStop(1, 'rgba(150,96,60,0)');
    x.fillStyle = brown;
    x.fillRect(-r, -r, 2 * r, 2 * r);
  }
  x.restore();
  petalPath(x, r);
  x.strokeStyle = 'rgba(190,92,124,.16)';
  x.lineWidth = Math.max(0.35, r * 0.05);
  x.stroke();
}
// phase: 0 on the first day of spring, 1 on the last
export function petalSprites(layer, scale, phase = 0.4) {
  const early = Math.max(0, 1 - phase / 0.3);
  const late = Math.max(0, Math.min(1, (phase - 0.62) / 0.3));
  return PINKS.flatMap(([body, base], i) => [6.2, 7.4].map((r, j) => {
    const pink = [blend(blend(body, '#f9cddb', early * 0.55), '#fbf3e6', late * 0.6), blend(blend(base, '#e98fb0', early * 0.5), '#e3b9a8', late * 0.5)];
    const spent = (i + j) % 2 ? late : late * 0.35;
    const top = sprite(layer, r * scale * 1.5, (x) => petal(x, r * scale, pink, { spent }));
    return { ...top, under: sprite(layer, r * scale * 1.5, (x) => petal(x, r * scale, pink, { under: true, spent })).picture, way: 'petal', thick: 1.3 };
  }));
}

// The bits a cherry sheds before and after its petals: the russet scales its buds were wrapped in, and
// the first small leaves, bronze going green
export function scaleSprites(layer, scale) {
  return [['#9a5634', '#c98a5a'], ['#7d4129', '#b06c44']].map(([dark, light], i) => {
    const r = (2.6 + i * 0.5) * scale;
    const draw = (under) => (x) => {
      const fill = x.createLinearGradient(-r, -r, r, r);
      fill.addColorStop(0, under ? blend(light, '#e8cfb0', 0.5) : light);
      fill.addColorStop(1, under ? light : dark);
      x.beginPath();
      x.moveTo(0, -r * 1.25);
      x.bezierCurveTo(r * 0.95, -r * 0.5, r * 0.8, r * 0.9, 0, r * 1.1);
      x.bezierCurveTo(-r * 0.8, r * 0.9, -r * 0.95, -r * 0.5, 0, -r * 1.25);
      x.fillStyle = fill;
      x.fill();
    };
    return { ...sprite(layer, r * 1.6, draw(false)), under: sprite(layer, r * 1.6, draw(true)).picture, way: 'crumb', thick: 0.7 };
  });
}
export function leafletSprites(layer, scale) {
  return [['#8fae45', '#b9c765', '#5f7d2c'], ['#a39a48', '#c9b96a', '#7a6a2c']].map(([color, tip, vein], i) => {
    const r = (7.4 + i) * scale;
    const outline = (x) => {
      // Pointed at the tip, round at the stalk, with a finely toothed edge
      x.beginPath();
      x.moveTo(0, -r * 1.15);
      for (const side of [1, -1]) {
        for (let k = 1; k <= 9; k++) {
          const u = side > 0 ? k / 9 : 1 - k / 9;
          const wide = Math.sin(Math.PI * u ** 0.72) * r * 0.56;
          const y = -r * 1.15 + u * r * 2.05;
          x.lineTo(side * (wide + (k % 2 ? r * 0.035 : 0)), y);
        }
      }
      x.closePath();
    };
    const draw = (under) => (x) => {
      const fill = x.createLinearGradient(-r * 0.5, -r, r * 0.5, r);
      fill.addColorStop(0, under ? blend(tip, '#e6ecc8', 0.55) : tip);
      fill.addColorStop(1, under ? blend(color, '#dfe6bf', 0.5) : color);
      x.strokeStyle = vein;
      x.lineCap = 'round';
      x.lineWidth = r * 0.07;
      x.beginPath();
      x.moveTo(0, r * 0.85);
      x.lineTo(r * 0.06, r * 1.3);
      x.stroke();
      outline(x);
      x.fillStyle = fill;
      x.fill();
      x.save();
      outline(x);
      x.clip();
      if (!under) { x.globalAlpha = 0.14; x.fillStyle = vein; x.fillRect(0, -2 * r, 2 * r, 4 * r); }
      x.globalAlpha = under ? 0.5 : 0.4;
      x.strokeStyle = under ? blend(vein, '#f2f4dc', 0.6) : vein;
      x.lineWidth = r * 0.05;
      x.beginPath();
      x.moveTo(0, r * 0.9);
      x.lineTo(0, -r * 1.1);
      x.stroke();
      x.lineWidth = r * 0.03;
      for (let k = 0; k < 5; k++) for (const side of [1, -1]) { x.beginPath(); x.moveTo(0, r * (0.6 - k * 0.32)); x.lineTo(side * r * 0.5, r * (0.34 - k * 0.32)); x.stroke(); }
      x.restore();
    };
    return { ...sprite(layer, r * 1.4, draw(false)), under: sprite(layer, r * 1.4, draw(true)).picture, way: 'leaflet', thick: 1.6 };
  });
}

// ── Leaves, from the two maples that color Seattle ──
// lobes: [angle, length]. notch: how far in the cuts between them go. wide: half a lobe, in degrees
const BIGLEAF = { lobes: [[-124, 0.56], [-63, 0.9], [-3, 1], [57, 0.95], [116, 0.6]], notch: 0.36, wide: 21, teeth: true };
const VINE = { lobes: [[-150, 0.6], [-112, 0.78], [-74, 0.91], [-37, 0.98], [0, 1], [37, 0.98], [74, 0.91], [112, 0.78], [150, 0.6]], notch: 0.66, wide: 14 };
// Size, shape, then three colours each for the blade, its lit tips and its veins: when the leaves
// first turn, at the height of fall, and at the end. Bigleaf maple goes from green through gold to
// brown; vine maple from a blushed green through scarlet to a dull russet. `early` shifts one leaf
// ahead of the calendar or behind it, since no two turn on the same day
const LEAVES = [
  [28, BIGLEAF, ['#a9b440', '#dd9a2b', '#a06c2c'], ['#cdd165', '#efc050', '#bf8d44'], ['#5f6a1e', '#7d4a14', '#55330f'], 11, 0],
  [25, BIGLEAF, ['#c4b638', '#c97f27', '#8c5c2a'], ['#e0d468', '#e0a544', '#a9793c'], ['#6e641a', '#6d3d12', '#472a10'], 47, 0.12],
  [14.5, VINE, ['#c9682a', '#b9391f', '#8a3521'], ['#e3a03c', '#d8622f', '#a8532f'], ['#6a2a12', '#5c160f', '#45140e'], 5, 0.1],
  [13, VINE, ['#a9a83a', '#cf5a26', '#99522a'], ['#d6c653', '#e58a3d', '#b87a40'], ['#5c5c1c', '#722413', '#4f2812'], 83, -0.14],
  [15.5, VINE, ['#b8802c', '#a22c20', '#7a2e20'], ['#dcb04a', '#c64a2b', '#96462c'], ['#62401a', '#4d120f', '#3d110d'], 29, 0.04],
];
// curl: a dry leaf cups, and one or two of its tips fold right over to show the underside
function leaf(layer, size, { lobes, notch, wide, teeth }, color, tip, vein, seed, { under = false, curl = false } = {}) {
  const pale = blend(color, '#d8c69c', 0.4);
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
    // A cupped leaf is seen narrower than it is
    if (curl) x.scale(0.88, 1);
    x.lineCap = 'round';
    x.strokeStyle = under ? blend(vein, pale, 0.35) : vein;
    x.lineWidth = size * 0.045;
    x.beginPath();
    x.moveTo(0, size * 0.05);
    x.quadraticCurveTo(size * vary(0.3), size * 0.5, size * (0.1 + vary(0.3)), size * 0.86);
    x.stroke();
    const fill = x.createLinearGradient(-size * 0.5, -size, size * 0.4, size * 0.5);
    fill.addColorStop(0, under ? blend(tip, '#f1e6c8', 0.55) : tip);
    fill.addColorStop(0.45, under ? pale : color);
    fill.addColorStop(1, under ? pale : color);
    outline();
    x.fillStyle = fill;
    x.fill();
    x.save();
    outline();
    x.clip();
    // One half lies in its own shade, and a few tips have dried
    const [mx, my] = at(own[(own.length - 1) / 2][0], 1.2);
    x.globalAlpha = under ? 0.07 : 0.13;
    x.fillStyle = vein;
    x.beginPath();
    x.moveTo(0, size);
    x.lineTo(mx, my);
    x.lineTo(size * 1.3, my);
    x.lineTo(size * 1.3, size);
    x.fill();
    x.globalAlpha = under ? 0.1 : 0.32;
    for (let i = 0; i < 4; i++) {
      const [a, l] = own[Math.floor((vary(1) + 0.5) * own.length)];
      const [ex, ey] = at(a + vary(30), l);
      const dry = x.createRadialGradient(ex, ey, 0, ex, ey, size * 0.3);
      dry.addColorStop(0, vein);
      dry.addColorStop(1, `${vein}00`);
      x.fillStyle = dry;
      x.fillRect(-2 * size, -2 * size, 4 * size, 4 * size);
    }
    // Cupped: the rim on one side catches the light, the hollow on the other is in shade
    if (curl) {
      const cup = x.createLinearGradient(-size * 0.9, 0, size * 0.9, 0);
      cup.addColorStop(0, 'rgba(255,240,200,.3)');
      cup.addColorStop(0.3, 'rgba(255,240,200,0)');
      cup.addColorStop(0.62, 'rgba(40,18,6,0)');
      cup.addColorStop(1, 'rgba(40,18,6,.34)');
      x.globalAlpha = 1;
      x.fillStyle = cup;
      x.fillRect(-2 * size, -2 * size, 4 * size, 4 * size);
    }
    // Underneath, the veins stand proud and pale
    x.globalAlpha = under ? 0.7 : 0.42;
    if (under) x.strokeStyle = blend(pale, '#fff6dc', 0.6);
    for (const [a, l] of own) {
      const [ex, ey] = at(a, l * 0.86);
      x.lineWidth = size * (under ? 0.03 : 0.022);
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
    if (!curl) return;
    // The folded tips: what lay past the crease is cut away and laid back over the lobe, underside up
    const folds = teeth ? [[1, 0.7], [3, 0.76], [2, 0.86]] : [[2, 0.7], [5, 0.78], [7, 0.72]];
    for (const [which, far] of folds) {
      const [a, l] = own[which];
      const q = ((a - 90) * Math.PI) / 180;
      const lean = q + vary(0.5); // creases are never quite square to the lobe
      const [cx, cy] = [Math.cos(q) * l * far * size, Math.sin(q) * l * far * size];
      const half = l * size * Math.tan((wide * 1.5 * Math.PI) / 180);
      // Only this lobe's own tip: a strip along it, from the crease outwards
      const tipOnly = (side) => { x.translate(cx, cy); x.rotate(lean); x.scale(side, 1); x.beginPath(); x.rect(0, -half, 2 * size, 2 * half); x.rotate(-lean); x.translate(-cx, -cy); };
      x.save();
      tipOnly(1);
      x.clip();
      x.globalCompositeOperation = 'destination-out';
      outline();
      x.fill();
      x.lineWidth = 2;
      x.stroke();
      x.restore();
      // Mirrored in the crease, so only the part on the near side is ever drawn. First its shadow, then the flap
      for (const [shift, paint, alpha] of [[0.05, '#2a1608', 0.28], [0, under ? color : blend(pale, '#f4e6c4', 0.25), 1]]) {
        x.save();
        x.translate(cx, cy + shift * size);
        x.rotate(lean);
        x.scale(-1, 1);
        x.beginPath();
        x.rect(0, -half, 2 * size, 2 * half);
        x.clip();
        x.rotate(-lean);
        x.translate(-cx, -cy);
        outline();
        // The shadow only where there is leaf for it to fall on
        if (shift) x.globalCompositeOperation = 'source-atop';
        x.globalAlpha = alpha;
        x.fillStyle = paint;
        x.fill();
        x.restore();
      }
    }
  });
}
// phase: 0 on the first day of fall, 1 on the last. Each leaf comes flat and curled, top and underside
export function leafSprites(layer, scale, phase = 0.5) {
  return LEAVES.map(([size, shape, colors, tips, veins, seed, early]) => {
    const when = Math.max(0, Math.min(1, phase + early * (0.4 + phase)));
    const ink = [through(colors, when), through(tips, when), through(veins, when), seed];
    const make = (o) => leaf(layer, size * scale, shape, ...ink, o);
    const flat = make();
    return {
      ...flat,
      under: make({ under: true }).picture,
      curled: { picture: make({ curl: true }).picture, under: make({ under: true, curl: true }).picture },
      way: shape === BIGLEAF ? 'leaf' : 'leaflet',
      thick: shape === BIGLEAF ? 3.4 : 2.4,
    };
  });
}

// ── A maple key: half of the pair a bigleaf maple lets go of in October ──
// Drawn with the point it spins about in the middle: the seed on one side, the wing reaching out on the other
export function keySprite(layer, scale) {
  const r = 19 * scale;
  return {
    ...sprite(layer, r * 1.12, (x) => {
      const wing = () => {
        x.beginPath();
        x.moveTo(-r * 0.2, -r * 0.07);
        x.quadraticCurveTo(r * 0.4, -r * 0.2, r * 0.92, -r * 0.16);
        x.quadraticCurveTo(r * 1.08, -r * 0.02, r * 0.94, r * 0.16);
        x.quadraticCurveTo(r * 0.5, r * 0.3, -r * 0.1, r * 0.1);
        x.closePath();
      };
      const paper = x.createLinearGradient(0, -r * 0.2, r * 0.2, r * 0.3);
      paper.addColorStop(0, '#c7a468');
      paper.addColorStop(0.45, '#e3cb98');
      paper.addColorStop(1, '#d6b87e');
      wing();
      x.fillStyle = paper;
      x.fill();
      x.save();
      wing();
      x.clip();
      // The veins run out along the stiff front edge and sweep back from it
      x.strokeStyle = 'rgba(146,110,58,.3)';
      x.lineWidth = Math.max(0.3, r * 0.012);
      for (let k = 0; k < 13; k++) {
        const u = -0.05 + k * 0.075;
        x.beginPath();
        x.moveTo(r * u, -r * (0.1 + u * 0.08));
        x.bezierCurveTo(r * (u + 0.16), -r * 0.1, r * (u + 0.26), r * 0.02, r * (u + 0.3), r * 0.34);
        x.stroke();
      }
      x.restore();
      x.strokeStyle = '#9a7440';
      x.lineCap = 'round';
      x.lineWidth = r * 0.04;
      x.beginPath();
      x.moveTo(-r * 0.2, -r * 0.07);
      x.quadraticCurveTo(r * 0.4, -r * 0.2, r * 0.92, -r * 0.16);
      x.stroke();
      // The seed, with the short bristles bigleaf maple has
      const nut = x.createRadialGradient(-r * 0.34, -r * 0.06, 0, -r * 0.3, 0, r * 0.24);
      nut.addColorStop(0, '#b08a54');
      nut.addColorStop(1, '#6f4c26');
      x.fillStyle = nut;
      x.beginPath();
      x.ellipse(-r * 0.3, r * 0.02, r * 0.2, r * 0.145, -0.2, 0, 7);
      x.fill();
      x.strokeStyle = 'rgba(96,66,32,.6)';
      x.lineWidth = Math.max(0.3, r * 0.012);
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * 6.283;
        x.beginPath();
        x.moveTo(-r * 0.3 + Math.cos(a) * r * 0.18, r * 0.02 + Math.sin(a) * r * 0.13);
        x.lineTo(-r * 0.3 + Math.cos(a) * r * 0.235, r * 0.02 + Math.sin(a) * r * 0.175);
        x.stroke();
      }
    }),
    way: 'key',
    thick: 2,
    reach: r,
  };
}
