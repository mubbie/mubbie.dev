// ─── What comes down on the print while it lies on the floor ───
//
// Leaves, petals and snow that were falling past the photo behind it (photo-season.js) and came down here
// instead. All of it is kept as places on the print, so it lies as flat as the print does. Pick the print
// up and it slides off.

export function photoFloor({ W, H, S, layer, face, rnd, between, clamp, flat }) {
  const lying = [];
  let powder = null; // [canvas, context], made for the first flake
  let snowed = 0; // how much of the snow is still there, 0 to 1
  let slid = 0;
  let speed = 0;
  // Never on the face or over the signature
  const clear = (x, y, r = 0) => (x + r > W * 0.4 && y + r > H - 92 * S ? 0 : face(x, y));

  function snow(x, y, r) {
    const open = clear(x, y);
    if (open < 0.2) return false;
    let landed = false;
    // A flake breaks up as it lands. It has some height, which a print seen from this low down doesn't
    for (let i = 0; i < 6; i++) {
      const px = x + between(-7, 7) * S, py = y + between(-26, 26) * S;
      const alpha = Math.min(open, clear(px, py, r * 3.1));
      if (alpha < 0.2) continue;
      powder ??= layer(W, H);
      const g = powder[1];
      landed = true;
      snowed = 1;
      g.fillStyle = '#fff';
      g.globalAlpha = alpha * between(0.5, 0.95);
      g.beginPath();
      g.ellipse(px, py, r * between(0.7, 1.35), r * between(1.6, 3.1), 0, 0, 7);
      g.fill();
    }
    return landed;
  }
  function leaf(x, y, art, size, a) {
    if (lying.length >= 16 || clear(x, y, art.size * size) < 0.95) return false;
    lying.push({ x, y, art, size, a, sq: between(0.8, 1), side: rnd() < 0.2 ? -1 : 1 });
    return true;
  }

  function step(dt, melting) {
    if (!lying.length && !snowed) return;
    if (flat()) {
      if (snowed && melting) snowed = Math.max(0, snowed - dt / 40);
    } else {
      // Tipped up, so it all goes down the slope
      speed += 620 * S * dt;
      slid += speed * dt;
      if (slid > H) lying.length = snowed = 0;
    }
    if (!snowed && powder) powder = null;
    if (!lying.length && !snowed) slid = speed = 0;
  }

  function draw(g) {
    if (!lying.length && !snowed) return;
    // Powder is off almost at once, before the face is upright again
    const fade = clamp(1.4 - (1.4 * slid) / H);
    const left = clamp(1 - slid / (0.07 * H));
    g.save();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    g.translate(0, slid);
    if (powder && snowed) {
      g.globalAlpha = left * snowed;
      g.drawImage(powder[0], 0, 0, W, H);
    }
    for (const q of lying) {
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.a);
      g.scale(q.size, q.size * q.sq * q.side);
      g.globalAlpha = fade * clear(q.x, q.y + slid, q.art.size * q.size);
      const { lying: shade, picture, under, size } = q.art;
      g.drawImage(shade.picture, -shade.size, -shade.size, 2 * shade.size, 2 * shade.size);
      g.drawImage(q.side < 0 && under ? under : picture, -size, -size, 2 * size, 2 * size);
      g.restore();
    }
    g.restore();
    g.globalAlpha = 1;
  }

  return { snow, leaf, step, draw };
}
