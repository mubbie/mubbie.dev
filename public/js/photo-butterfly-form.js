// ─── A butterfly in space ───
//
// Four flat wings hinged on a body, turned any way and looked at straight on, as the wall is. A flat thing
// seen from far off is only slanted and squeezed, so each wing is its painted picture (photo-butterfly-art.js)
// drawn once with the right slant: no mesh, and nothing made per frame. The upper side shows when the wing's
// back faces the viewer and the underside when it doesn't. The light is above and a little to the left, in
// front of the wall; wings turned from it darken, and the shadow is the same four wings laid on the wall
// along the light, so it thins when they close and spreads and softens as the butterfly rises.
//
// Directions are [x, y, z]: x to the right, y down, z out of the wall towards the viewer.

const LIGHT = [-0.25, -0.6, 0.76]; // towards the light
const CAST = [-LIGHT[0] / LIGHT[2], -LIGHT[1] / LIGHT[2]]; // how far a shadow lands from under a thing, for each pixel of height
const TAU = Math.PI * 2;
// Where the hairs on the thorax point, in the body's own directions (forward, right, up)
const HAIRS = [];
for (let i = 0; i < 26; i++) {
  const up = 1 - (i + 0.5) / 26 * 1.7;
  const round = i * 2.39996;
  const flat = Math.sqrt(Math.max(0, 1 - up * up));
  HAIRS.push([Math.cos(round) * flat, Math.sin(round) * flat, up]);
}

export function form(kit, layer) {
  const { spec, body } = kit;
  const px = kit.px; // pixels to the centimeter
  const unit = px * kit.size; // and to one unit of the wing pictures
  // The body, in centimeters
  const tl = body.long * (body.stout ? 0.23 : 0.19); // half the thorax's length
  const tr = body.wide / 2;
  const hr = body.wide * (body.stout ? 0.46 : 0.36);
  const al = body.long * (body.stout ? 0.5 : 0.56);
  const roots = { fw: [tl * 0.3, body.wide * 0.4, body.wide * 0.16], hw: [-tl * 0.45, body.wide * 0.38, body.wide * 0.12] };
  const reach = (spec.length * 1.25 + body.long * 0.5) * px;
  // A soft round patch, stretched into the body's shadow
  const [puff, pf] = layer(32, 32, 1);
  const fade = pf.createRadialGradient(16, 16, 0, 16, 16, 16);
  fade.addColorStop(0, '#17120b');
  fade.addColorStop(0.5, '#17120bc0');
  fade.addColorStop(1, '#17120b00');
  pf.fillStyle = fade;
  pf.fillRect(0, 0, 32, 32);

  const f = [0, -1, 0];
  const u = [0, 0, 1];
  const r = [1, 0, 0];
  // The four wings, worked out afresh for each picture
  const wings = ['fw', 'hw', 'fw', 'hw'].map((part, i) => ({ part, pic: kit[part], side: i < 2 ? 1 : -1, p: [0, 0, 0], q: [0, 0, 0], o: [0, 0, 0], nz: 0, lit: 1 }));
  // The hindwing's blurred outlines lose the part the forewing lies over, so their shadows can go down one
  // after the other without that part coming out darker
  if (!kit.hw.cut) {
    kit.hw.cut = true;
    const dx = (roots.fw[1] - roots.hw[1]) / kit.size, dy = -(roots.fw[0] - roots.hw[0]) / kit.size;
    for (const level of [1, 2]) {
      const mine = kit.hw.blurs[level], over = kit.fw.blurs[level];
      const x = mine.c.getContext('2d');
      x.shadowColor = 'transparent';
      x.shadowBlur = 0;
      x.shadowOffsetX = 0;
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(over.c, kit.fw.x0 - over.pad + dx - (kit.hw.x0 - mine.pad), kit.fw.y0 - over.pad + dy - (kit.hw.y0 - mine.pad), kit.fw.wide + 2 * over.pad, kit.fw.high + 2 * over.pad);
      x.globalCompositeOperation = 'source-over';
    }
  }
  let X = 0;
  let Y = 0;
  let K = px;
  // A place in the body's own directions (forward, right, up; in centimeters) as a place in the picture
  const at = [0, 0, 0];
  function place(a, b, c) {
    at[0] = X + (a * f[0] + b * r[0] + c * u[0]) * K;
    at[1] = Y + (a * f[1] + b * r[1] + c * u[1]) * K;
    at[2] = (a * f[2] + b * r[2] + c * u[2]) * K;
    return at;
  }

  function pose(o) {
    X = o.x; Y = o.y; K = px * (o.scale ?? 1);
    f[0] = o.f[0]; f[1] = o.f[1]; f[2] = o.f[2];
    u[0] = o.u[0]; u[1] = o.u[1]; u[2] = o.u[2];
    r[0] = u[1] * f[2] - u[2] * f[1];
    r[1] = u[2] * f[0] - u[0] * f[2];
    r[2] = u[0] * f[1] - u[1] * f[0];
    for (let n = 0; n < 4; n++) {
      const w = wings[n];
      const fore = w.part === 'fw';
      const lift = fore ? o.fore : o.hind;
      const sweep = fore ? o.sweep : o.sweepHind;
      const twist = (o.twist ?? 0) * (fore ? 1 : 0.6);
      const cl = Math.cos(lift), sl = Math.sin(lift), cs = Math.cos(sweep), ss = Math.sin(sweep), ct = Math.cos(twist), st = Math.sin(twist);
      for (let i = 0; i < 3; i++) {
        const out = cl * w.side * r[i] + sl * u[i]; // along the wing
        const back = -sl * w.side * r[i] + cl * u[i]; // out of its upper side
        const aft = -ct * f[i] + st * back; // towards its trailing edge
        w.p[i] = cs * out + ss * aft;
        w.q[i] = -ss * out + cs * aft;
        if (i === 2) w.nz = ct * back + st * f[2];
      }
      // How much light the side we see gets. A wing lit from behind glows through a little
      const nx = ct * (-sl * w.side * r[0] + cl * u[0]) + st * f[0];
      const ny = ct * (-sl * w.side * r[1] + cl * u[1]) + st * f[1];
      const facing = (nx * LIGHT[0] + ny * LIGHT[1] + w.nz * LIGHT[2]) * (w.nz < 0 ? -1 : 1);
      w.lit = Math.min(1, (0.72 + 0.28 * (facing > 0 ? facing : -facing * (spec.thin ?? 0.5))) / 0.93);
      const root = roots[w.part];
      const b = place(root[0], root[1] * w.side, root[2]);
      w.o[0] = b[0]; w.o[1] = b[1]; w.o[2] = b[2];
      w.depth = b[2] + (w.pic.mx * w.p[2] + w.pic.my * w.q[2]) * unit * (o.scale ?? 1);
    }
  }

  // How one wing's own across and down lie in the picture, into M. cast: as its shadow on the wall instead.
  // Gives which way round it has come out
  const M = [0, 0, 0, 0, 0];
  function slant(w, cast) {
    let a = w.p[0], b = w.p[1], cc = w.q[0], d = w.q[1];
    if (cast) { a += w.p[2] * CAST[0]; b += w.p[2] * CAST[1]; cc += w.q[2] * CAST[0]; d += w.q[2] * CAST[1]; }
    // Seen edge on, a wing still has some thickness
    const det = a * d - b * cc;
    const long = Math.hypot(a, b) || 1;
    const least = 0.07 * long * Math.hypot(cc, d) + 0.004;
    if (Math.abs(det) < least) {
      const grow = (least - Math.abs(det)) / long * (det < 0 ? -1 : 1);
      cc += (-b / long) * grow;
      d += (a / long) * grow;
    }
    M[0] = a; M[1] = b; M[2] = cc; M[3] = d;
    M[4] = Math.abs(det) / (long * (Math.hypot(cc, d) || 1)); // how much of it shows: 0 is edge on
    return det;
  }
  // One wing's picture, slanted into place
  function lay(c, w, picture) {
    const s = unit * (K / px);
    slant(w, false);
    c.transform(M[0] * s, M[1] * s, M[2] * s, M[3] * s, 0, 0);
    c.drawImage(picture, w.pic.x0, w.pic.y0, w.pic.wide, w.pic.high);
  }
  function wingOn(c, w, alpha) {
    c.save();
    c.translate(w.o[0], w.o[1]);
    c.globalAlpha = alpha;
    lay(c, w, w.nz >= 0 ? w.pic.top : w.pic.under);
    if (w.lit < 0.985) { c.globalAlpha = alpha * (1 - w.lit); c.drawImage(w.pic.dim, w.pic.x0, w.pic.y0, w.pic.wide, w.pic.high); }
    c.restore();
  }

  // A rounded shape from one disc to another
  function limb(c, ax, ay, ar, bx, by, br) {
    const dx = bx - ax, dy = by - ay;
    const d = Math.hypot(dx, dy);
    c.beginPath();
    if (d < 0.01) { c.arc(ax, ay, Math.max(ar, br), 0, TAU); c.fill(); return; }
    const turn = Math.atan2(dy, dx);
    c.arc(ax, ay, ar, turn + Math.PI / 2, turn - Math.PI / 2);
    c.arc(bx, by, br, turn - Math.PI / 2, turn + Math.PI / 2);
    c.closePath();
    c.fill();
  }
  const A = [0, 0, 0];
  const B = [0, 0, 0];
  const keep = (to, from) => { to[0] = from[0]; to[1] = from[1]; to[2] = from[2]; return to; };

  function legs(c, o, alpha) {
    const out = o.legs ?? 0;
    if (out <= 0.02) return;
    const stand = o.stand ?? body.wide * 0.55; // how far under the body its feet are
    c.globalAlpha = alpha;
    c.strokeStyle = body.leg ?? '#1c1712';
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = Math.max(0.5, 0.045 * K);
    c.beginPath();
    for (let i = body.legs === 4 ? 1 : 0; i < 3; i++) {
      for (let side = 1; side >= -1; side -= 2) {
        const along = [0.55, 0.05, -0.5][i];
        keep(A, place(tl * along * 0.9, side * tr * 0.45, -tr * 0.7));
        const reachOut = body.wide * [1.0, 1.25, 1.1][i] * (0.35 + 0.65 * out);
        // Walking, the legs go in threes: front and back on one side with the middle one on the other
        const footAlong = tl * [1.5, 0.15, -1.5][i] * (0.4 + 0.6 * out) + (o.gait ? Math.sin(o.gait + (i % 2 ? Math.PI : 0) + (side > 0 ? 0 : Math.PI)) * tl * 0.3 : 0);
        keep(B, place(footAlong, side * reachOut, -tr - stand * out));
        const knee = place((tl * along * 0.9 + footAlong) / 2, side * (tr * 0.45 + reachOut) * 0.62, -tr * 0.2 + stand * 0.1);
        c.moveTo(A[0], A[1]);
        c.lineTo(knee[0], knee[1]);
        c.lineTo(B[0], B[1]);
      }
    }
    c.stroke();
  }

  function feelers(c, o, alpha) {
    const spread = o.feel ?? 1;
    const long = spec.length * (body.stout ? 0.42 : spec.moth ? 0.5 : 0.48);
    c.lineCap = 'round';
    for (let side = 1; side >= -1; side -= 2) {
      const head = tl + hr * 0.9;
      keep(A, place(head + hr * 0.5, side * hr * 0.35, hr * 0.5));
      keep(B, place(head + long * 0.86, side * (hr * 0.5 + long * 0.34 * spread), hr * 0.5 + long * 0.3));
      const bend = place(head + long * 0.5, side * (hr * 0.4 + long * 0.1 * spread), hr * 0.5 + long * 0.26);
      c.globalAlpha = alpha * 0.95;
      c.strokeStyle = body.feeler ?? '#1c1712';
      c.lineWidth = Math.max(0.45, 0.035 * K);
      c.beginPath();
      c.moveTo(A[0], A[1]);
      c.quadraticCurveTo(bend[0], bend[1], B[0], B[1]);
      c.stroke();
      if (!body.club) continue;
      // The club at the end. A skipper's has a hooked point
      const tip = place(head + long * 0.98, side * (hr * 0.5 + long * (0.38 + (body.stout ? 0.06 : 0)) * spread), hr * 0.5 + long * 0.31);
      c.strokeStyle = body.club;
      c.lineWidth = Math.max(0.9, (body.stout ? 0.075 : 0.1) * K);
      c.beginPath();
      c.moveTo(B[0], B[1]);
      c.lineTo(tip[0], tip[1]);
      c.stroke();
    }
  }

  function trunk(c, o, alpha) {
    const above = u[2];
    c.globalAlpha = alpha;
    const tailFirst = f[2] >= 0;
    // Whichever end is further away is drawn first
    for (let n = 0; n < 3; n++) {
      const which = tailFirst ? n : 2 - n;
      if (which === 0) {
        // The abdomen, in three lengths that droop a little
        const from = -tl * 0.8;
        let wide = tr * 0.9, sag = 0;
        keep(A, place(from, 0, -tr * 0.08));
        for (let i = 1; i <= 3; i++) {
          const k = i / 3;
          const next = tr * (0.9 - 0.62 * k * k) * (body.stout ? 0.95 : 1);
          sag = -tr * (0.08 + 0.42 * k * k) + (o.tail ?? 0) * k * tl;
          keep(B, place(from - al * k, 0, sag));
          c.fillStyle = body.side;
          limb(c, A[0], A[1], wide * K, B[0], B[1], next * K);
          // Its back, or its belly, over the color of its sides
          const shift = above >= 0 ? 0.42 : -0.42;
          c.fillStyle = above >= -0.15 ? body.top : body.belly;
          limb(c, A[0] + u[0] * wide * K * shift, A[1] + u[1] * wide * K * shift, wide * K * 0.7, B[0] + u[0] * next * K * shift, B[1] + u[1] * next * K * shift, next * K * 0.7);
          keep(A, B);
          wide = next;
        }
      } else if (which === 1) {
        keep(A, place(tl - tr * 0.9, 0, 0));
        keep(B, place(-tl + tr * 0.9, 0, 0));
        c.fillStyle = body.top;
        limb(c, A[0], A[1], tr * K, B[0], B[1], tr * K * 0.96);
        if (body.stripe) {
          // A pale line down each shoulder
          c.strokeStyle = body.stripe;
          c.lineWidth = Math.max(0.5, tr * K * 0.26);
          c.lineCap = 'round';
          c.beginPath();
          for (let side = 1; side >= -1; side -= 2) {
            const a = place(tl * 0.8, side * tr * 0.62, tr * 0.5);
            c.moveTo(a[0], a[1]);
            const b = place(-tl * 0.7, side * tr * 0.7, tr * 0.45);
            c.lineTo(b[0], b[1]);
          }
          if (above > 0.1) c.stroke();
        }
        // Hair, standing off it all round
        c.strokeStyle = body.hair;
        c.lineWidth = Math.max(0.5, 0.05 * K);
        c.lineCap = 'round';
        c.globalAlpha = alpha * 0.85;
        c.beginPath();
        for (let n = 0; n < HAIRS.length; n++) {
          const h = HAIRS[n];
          const a = place(h[0] * tl * 0.9, h[1] * tr * 0.86, h[2] * tr * 0.86);
          if (a[2] < -tr * K * 0.5) continue;
          const ax = a[0], ay = a[1];
          const b = place(h[0] * tl * 0.9 - tl * 0.3, h[1] * tr * 1.28, h[2] * tr * 1.28);
          c.moveTo(ax, ay);
          c.lineTo(b[0], b[1]);
        }
        c.stroke();
        c.globalAlpha = alpha;
      } else {
        const head = place(tl + hr * 0.8, 0, -hr * 0.1);
        c.fillStyle = body.top;
        c.beginPath();
        c.arc(head[0], head[1], hr * K, 0, TAU);
        c.fill();
        // Two large eyes, and the pair of palps between them
        c.fillStyle = body.eye ?? '#0e0b09';
        for (let side = 1; side >= -1; side -= 2) {
          const eye = place(tl + hr * 0.95, side * hr * 0.72, 0);
          if (eye[2] < -hr * K * 0.6) continue;
          c.beginPath();
          c.arc(eye[0], eye[1], hr * K * 0.52, 0, TAU);
          c.fill();
        }
        c.fillStyle = body.hair;
        keep(A, place(tl + hr * 1.3, 0, -hr * 0.3));
        keep(B, place(tl + hr * 2.0, 0, -hr * 0.1));
        limb(c, A[0], A[1], hr * K * 0.36, B[0], B[1], hr * K * 0.16);
      }
    }
    // The light catches the upper left of the thorax
    const lit = place(0, 0, 0);
    c.globalAlpha = alpha * 0.2;
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(lit[0] - tr * K * 0.3, lit[1] - tr * K * 0.36, tr * K * 0.42, tr * K * 0.3, -0.6, 0, TAU);
    c.fill();
    c.globalAlpha = alpha;
  }

  // o: { x, y: where its thorax is, in pixels; f, u: the way it faces and the way its back faces;
  //      fore, hind: how far the wings are raised (0 is flat out, a quarter turn is straight up over its back);
  //      sweep, sweepHind: how far they are swept back; twist; legs: 0 tucked to 1 standing; alpha }
  function pair(c, fore, hind, alpha) { const over = fore.nz >= 0; wingOn(c, over ? hind : fore, alpha); wingOn(c, over ? fore : hind, alpha); }
  function draw(c, o) {
    const alpha = o.alpha ?? 1;
    // was, wasHind: where the wings were a moment ago, for a beat that is too quick to see clearly
    if (o.was !== undefined) {
      const fore = o.fore, hind = o.hind;
      o.fore = o.was; o.hind = o.wasHind;
      pose(o);
      for (let n = 0; n < 4; n++) wingOn(c, wings[n], alpha * 0.4);
      o.fore = fore; o.hind = hind;
    }
    pose(o);
    const ra = wings[0], rb = wings[1], la = wings[2], lb = wings[3];
    // The far side first, then the body unless the near wings stand in front of it, then the near side.
    // From above the forewing lies over the hindwing, and from below it's the other way round
    const rightNear = (ra.depth + rb.depth) >= (la.depth + lb.depth);
    const bodyLast = Math.abs(r[2]) < 0.32;
    if (u[2] > 0) legs(c, o, alpha);
    if (rightNear) pair(c, la, lb, alpha); else pair(c, ra, rb, alpha);
    if (!bodyLast) { trunk(c, o, alpha); feelers(c, o, alpha); }
    if (rightNear) pair(c, ra, rb, alpha); else pair(c, la, lb, alpha);
    if (bodyLast) { trunk(c, o, alpha); feelers(c, o, alpha); }
    if (u[2] <= 0) legs(c, o, alpha);
    c.globalAlpha = 1;
  }

  // Its shadow on whatever is behind it, o.z pixels back. Call it before draw
  function shadow(c, o) {
    pose(o);
    // No part of it is inside the wall: with a wing held towards the wall, it stands that far out
    let low = 0;
    for (let n = 0; n < 4; n++) { const w = wings[n]; low = Math.min(low, w.o[2] + (w.pic.tip[0] * w.p[2] + w.pic.tip[1] * w.q[2]) * unit * (K / px), w.o[2] + w.pic.mx * 1.6 * w.p[2] * unit * (K / px)); }
    const z = Math.max(o.z ?? 0, 1 - low);
    const soft = 0.6 + z * 0.16; // the blur, in pixels
    const strength = (o.alpha ?? 1) * (o.shade ?? 1) * 0.34 / (1 + (soft / 5) ** 1.5);
    if (strength < 0.012) return;
    const blur = soft < 1.3 ? 0 : soft < 3.6 ? 1 : 2;
    const s = unit * (K / px);
    keep(A, place(tl + hr, 0, 0));
    keep(B, place(-tl - al, 0, -tr * 0.4));
    const ax = A[0] + (A[2] + z) * CAST[0], ay = A[1] + (A[2] + z) * CAST[1], bx = B[0] + (B[2] + z) * CAST[0], by = B[1] + (B[2] + z) * CAST[1];
    const turn = Math.atan2(by - ay, bx - ax);
    c.fillStyle = '#17120b';
    c.imageSmoothingEnabled = true;
    if (!blur) {
      // Close to what it falls on, it is sharp: the four outlines and the body as one shape, so that where
      // they lie over each other it's no darker. For that they all have to go round the same way
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const w = wings[i];
        const forward = slant(w, true) > 0;
        const ox = w.o[0] + (w.o[2] + z) * CAST[0], oy = w.o[1] + (w.o[2] + z) * CAST[1];
        for (let l = 0; l < w.pic.loops.length; l++) {
          const line = w.pic.loops[l];
          const n = line.length / 2;
          for (let j = 0; j < n; j++) {
            const at = (forward ? j : n - 1 - j) * 2;
            const x = ox + (M[0] * line[at] + M[2] * line[at + 1]) * s, y = oy + (M[1] * line[at] + M[3] * line[at + 1]) * s;
            if (j) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.closePath();
        }
      }
      const ar = tr * K * 0.9, br = tr * K * 0.4;
      c.moveTo(ax - Math.sin(turn) * ar, ay + Math.cos(turn) * ar);
      c.arc(ax, ay, ar, turn + Math.PI / 2, turn - Math.PI / 2);
      c.arc(bx, by, br, turn - Math.PI / 2, turn + Math.PI / 2);
      c.closePath();
      c.globalAlpha = strength;
      c.fill();
      c.globalAlpha = 1;
      return;
    }
    // Further off it is soft: the wings' outlines were blurred beforehand, a little and a lot, and the
    // hindwing's has the part the forewing covers taken out of it. When the two sides' shadows fall
    // together, as with the wings shut, the smaller one is left out
    const one = slant(wings[0], true);
    const rx = M[0] * kit.fw.tip[0] + M[2] * kit.fw.tip[1], ry = M[1] * kit.fw.tip[0] + M[3] * kit.fw.tip[1];
    const other = slant(wings[2], true);
    const lx = M[0] * kit.fw.tip[0] + M[2] * kit.fw.tip[1], ly = M[1] * kit.fw.tip[0] + M[3] * kit.fw.tip[1];
    const apart = Math.min(1, Math.hypot(rx - lx, ry - ly) / (0.7 * Math.hypot(kit.fw.tip[0], kit.fw.tip[1])));
    const less = Math.abs(one) < Math.abs(other) ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const w = wings[i];
      c.save();
      c.translate(w.o[0] + (w.o[2] + z) * CAST[0], w.o[1] + (w.o[2] + z) * CAST[1]);
      slant(w, true);
      c.transform(M[0] * s, M[1] * s, M[2] * s, M[3] * s, 0, 0);
      // A wing edge on to the light throws next to nothing once it's blurred
      c.globalAlpha = strength * (w.side === less ? apart : 1) * Math.min(1, M[4] / 0.22);
      const dim = w.pic.blurs[blur];
      c.drawImage(dim.c, w.pic.x0 - dim.pad, w.pic.y0 - dim.pad, w.pic.wide + 2 * dim.pad, w.pic.high + 2 * dim.pad);
      c.restore();
    }
    // The body's own, which thins out as it spreads
    const wide = tr * K + soft * 1.5;
    const long = Math.hypot(bx - ax, by - ay) / 2 + wide;
    c.save();
    c.translate((ax + bx) / 2, (ay + by) / 2);
    c.rotate(turn);
    c.globalAlpha = strength * Math.min(1, 1.5 * tr * K / (tr * K + soft));
    c.drawImage(puff, -long * 1.3, -wide * 1.3, long * 2.6, wide * 2.6);
    c.restore();
    c.globalAlpha = 1;
  }

  return { draw, shadow, reach, tl, tr, hr, al };
}
