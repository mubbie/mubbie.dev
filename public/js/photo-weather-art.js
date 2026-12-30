// Water features are painted once, then sized to the individual drop.
export function glass(layer, ice = false) {
  const [image, g] = layer(36, 36);
  const c = 18;
  const shadow = g.createRadialGradient(18.5, 20, 5, 18.5, 20, 13);
  shadow.addColorStop(0, 'rgba(15,31,43,.24)');
  shadow.addColorStop(.68, 'rgba(13,30,45,.17)');
  shadow.addColorStop(1, 'rgba(13,30,45,0)');
  g.fillStyle = shadow;
  g.fillRect(0, 0, 36, 36);
  g.beginPath();
  if (ice) {
    g.moveTo(14, 7);
    g.lineTo(22, 7);
    g.lineTo(28, 13);
    g.lineTo(29, 20);
    g.lineTo(23, 28);
    g.lineTo(14, 29);
    g.lineTo(8, 23);
    g.lineTo(7, 15);
    g.closePath();
  } else {
    g.ellipse(c, c, 11.3, 10.8, 0, 0, Math.PI * 2);
  }
  const body = g.createLinearGradient(14, 7, 20, 29);
  body.addColorStop(0, ice ? 'rgba(245,253,255,.76)' : 'rgba(15,32,43,.22)');
  body.addColorStop(.35, ice ? 'rgba(187,216,235,.32)' : 'rgba(10,26,37,.07)');
  body.addColorStop(.69, ice ? 'rgba(146,178,203,.24)' : 'rgba(224,242,248,.05)');
  body.addColorStop(.92, ice ? 'rgba(226,245,255,.68)' : 'rgba(225,247,255,.45)');
  body.addColorStop(1, 'rgba(28,46,61,.29)');
  g.fillStyle = body;
  g.fill();
  g.strokeStyle = ice ? 'rgba(91,125,151,.48)' : 'rgba(19,43,58,.19)';
  g.lineWidth = .85;
  g.stroke();
  if (ice) {
    g.beginPath();
    g.moveTo(10, 15);
    g.lineTo(17, 13);
    g.lineTo(23, 18);
    g.lineTo(21, 25);
    g.moveTo(17, 13);
    g.lineTo(19, 8);
    g.moveTo(23, 18);
    g.lineTo(27, 16);
    g.strokeStyle = 'rgba(251,254,255,.68)';
    g.lineWidth = .7;
    g.stroke();
  }
  // One reflection from above. The bright lower lip is light gathering through the water.
  g.beginPath();
  g.ellipse(14.4, 12.1, ice ? 2.3 : 4, 1.25, -.46, 0, Math.PI * 2);
  g.fillStyle = ice ? '#f4fdff' : 'rgba(250,254,255,.95)';
  g.fill();
  return image;
}

// The camera image through a drop, flipped and reduced to postage-stamp samples.
// The mask and the inversion are baked together. Nothing other than the drop can sample these.
export function lenses(layer, photo, box, S, clear) {
  const pitch = 10 * S;
  const cols = Math.ceil(box.w / pitch);
  const rows = Math.ceil(box.h / pitch);
  const stamp = 16;
  const [image, g] = layer(cols * stamp, rows * stamp);
  const pixels = image.width / (cols * stamp);
  const ready = new Uint8Array(cols * rows);
  let source = '';
  function fill() {
    if (!photo?.complete || !photo.naturalWidth || source === photo.currentSrc) return;
    source = photo.currentSrc;
    ready.fill(0);
    g.clearRect(0, 0, cols * stamp, rows * stamp);
    const sx = photo.naturalWidth / box.w;
    const sy = photo.naturalHeight / box.h;
    const radius = 7 * S;
    for (let row = 1; row < rows - 1; row++) {
      for (let col = 1; col < cols - 1; col++) {
        const x = (col + .5) * pitch;
        const y = (row + .5) * pitch;
        if (x + radius > box.w || y + radius > box.h || !clear(box.x + x, box.y + y, radius)) continue;
        ready[row * cols + col] = 1;
        g.save();
        g.translate((col + .5) * stamp, (row + .5) * stamp);
        g.beginPath();
        g.ellipse(0, 0, 7.7, 7.5, 0, 0, Math.PI * 2);
        g.clip();
        g.rotate(Math.PI);
        g.drawImage(photo, (x - radius) * sx, (y - radius) * sy, 2 * radius * sx, 2 * radius * sy, -8, -8, 16, 16);
        g.restore();
      }
    }
  }
  function draw(g, x, y, rx, ry) {
    const col = Math.floor((x - box.x) / pitch);
    const row = Math.floor((y - box.y) / pitch);
    if (col <= 0 || col >= cols - 1 || row <= 0 || row >= rows - 1 || !ready[row * cols + col]) return;
    const d = stamp * pixels;
    g.drawImage(image, col * d, row * d, d, d, x - rx, y - ry, 2 * rx, 2 * ry);
  }
  return { fill, draw };
}

// A soft dash with liquid collecting at the leading end. Its angle is set by the fall.
export function rainStreak(layer, light) {
  const [image, g] = layer(4, 28);
  const [red, green, blue] = light ? [240, 250, 255] : [92, 117, 139];
  const colour = (a) => `rgba(${red},${green},${blue},${a})`;
  const gradient = g.createLinearGradient(0, 0, 0, 28);
  gradient.addColorStop(0, colour(0));
  gradient.addColorStop(.46, colour(.37));
  gradient.addColorStop(.82, colour(.94));
  gradient.addColorStop(1, colour(0));
  g.fillStyle = gradient;
  g.beginPath();
  g.moveTo(1.77, 0);
  g.quadraticCurveTo(1.45, 14, 1.06, 24);
  g.quadraticCurveTo(1, 27.5, 1.96, 27.5);
  g.quadraticCurveTo(3, 27.5, 2.94, 24);
  g.quadraticCurveTo(2.5, 14, 2.23, 0);
  g.fill();
  return image;
}

function glow(g, x, y, rx, ry, colour, alpha) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const ink = (a) => `rgba(${colour},${a})`;
  const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  fade.addColorStop(0, ink(alpha));
  fade.addColorStop(.46, ink(alpha * .63));
  fade.addColorStop(1, ink(0));
  g.fillStyle = fade;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

export function mist(layer, W, H, S, safe, rnd, between, deep = 1) {
  const [haze, x] = layer(W, H);
  const [wiped, g] = layer(W, H);
  const [eraser, e] = layer(48, 48);
  glow(e, 24, 24, 24, 24, '0,0,0', 1);
  // Low, irregular banks follow the edges. The middle of the print stays clear.
  for (let i = 0; i < 44; i++) {
    const side = i % 4;
    const horiz = side < 2;
    const at = rnd();
    const px = horiz ? at * W : side === 2 ? between(3, 15) * S : W - between(2, 12) * S;
    const py = horiz ? side === 0 ? 6 * S : H - 36 * S : at * H;
    const thin = between(17, 35) * S * deep;
    const wide = between(19, 56) * S * deep;
    const rx = horiz ? wide : thin;
    const ry = horiz ? thin : wide;
    if (!safe(px, py, thin + 1)) continue;
    glow(x, px, py, rx, ry, '171,193,208', between(.12, .31));
    glow(x, px, py + 1.5 * S, rx * .89, ry * .82, '233,242,249', between(.24, .47));
  }
  function paint(wipes, t, reach) {
    g.globalCompositeOperation = 'copy';
    g.globalAlpha = 1;
    g.drawImage(haze, 0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    for (const p of wipes) {
      const age = Math.max(0, t - p.at);
      g.globalAlpha = Math.max(0, 1 - age / 10) ** 2 * .98;
      const r = reach * (1 + .19 * age);
      g.drawImage(eraser, p.x - r, p.y - r, 2 * r, 2 * r);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  return { image: wiped, paint };
}

export function borderLight(layer, rnd, between) {
  const [image, g] = layer(176, 92);
  for (let i = 0; i < 15; i++) {
    const x = 29 + (i % 5) * 29 + between(-6, 6);
    const y = 22 + Math.floor(i / 5) * 23 + between(-6, 6);
    const r = between(7, 22);
    g.save();
    g.translate(x, y);
    g.rotate(between(-.9, .9));
    glow(g, 0, 0, r, r * between(.4, .78), '117,105,74', between(.08, .17));
    if (rnd() < .74) glow(g, 7, -4, r * .84, r * .66, '255,218,151', between(.31, .54));
    g.restore();
  }
  return image;
}

export function horizonGlow(layer) {
  const [image, g] = layer(160, 54);
  glow(g, 80, 27, 80, 27, '229,240,255', .9);
  return image;
}

export function paperBrim(layer, w, h, S, between) {
  const [c, g] = layer(w, h);
  const base = g.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, 'rgba(67,77,84,.102)');
  base.addColorStop(.5, 'rgba(67,77,84,.054)');
  base.addColorStop(1, 'rgba(67,77,84,.014)');
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let x = 0; x <= w; x += between(6, 19) * S) {
    glow(g, x, h * between(.05, .36), between(7, 19) * S, h * between(.25, .87), '67,77,84', between(.021, .065));
  }
  return c;
}

// A little uneven wash along the cut edge, more concentrated at the very tip. The two
// washes use the same fibres, so freezing changes their finish without moving the water.
export function paperEdge(layer, between) {
  const w = 46, h = 26;
  const edge = new Path2D();
  edge.moveTo(0, 0);
  edge.bezierCurveTo(3, 3, 3.1, 10, 10, 15);
  edge.bezierCurveTo(16.1, 19.5, 24, 19.1, 30, 22.5);
  edge.bezierCurveTo(38, 22.8, 40.7, 25.4, w, h);
  edge.lineTo(0, h);
  edge.closePath();
  const flecks = [];
  for (let i = 0; i < 110; i++) flecks.push([between(0, w), between(0, h), between(.13, .64), between(.08, .29)]);
  function wash(dark, pale, fibre) {
    const [c, g] = layer(w, h);
    g.clip(edge);
    const fill = g.createRadialGradient(1, h, 1, 1, h, w);
    fill.addColorStop(0, dark);
    fill.addColorStop(.51, pale);
    fill.addColorStop(1, 'transparent');
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    for (const [x, y, r, a] of flecks) {
      g.globalAlpha = a * (1 - x / w);
      g.fillStyle = fibre;
      g.fillRect(x, y, r * 1.9, r);
    }
    return c;
  }
  return {
    wet: wash('rgba(49,57,65,.28)', 'rgba(70,78,84,.15)', '#969aa0'),
    ice: wash('rgba(95,109,119,.21)', 'rgba(120,132,141,.11)', '#bac0c4'),
  };
}

export function paperShadow(layer) {
  const [c, g] = layer(38, 12);
  g.save();
  g.translate(11, 5.2);
  g.scale(14, 4.8);
  const colour = g.createRadialGradient(.16, 0, 0, .16, 0, 1.15);
  colour.addColorStop(0, 'rgba(21,23,26,.49)');
  colour.addColorStop(.42, 'rgba(21,23,26,.22)');
  colour.addColorStop(1, 'rgba(21,23,26,0)');
  g.fillStyle = colour;
  g.fillRect(-.79, -1.1, 2.72, 2.5);
  g.restore();
  return c;
}

export function paperTongue(layer) {
  const [c, g] = layer(24, 12);
  g.fillStyle = '#48525b';
  g.beginPath();
  g.moveTo(0, .8);
  g.bezierCurveTo(6, 1.1, 9, .8, 13, 3.7);
  g.bezierCurveTo(16, 5.4, 21, 4.8, 24, 7.1);
  g.bezierCurveTo(21, 10, 15, 9, 11, 10.1);
  g.bezierCurveTo(8, 11.4, 4, 9.5, 0, 11.4);
  g.fill();
  return c;
}
