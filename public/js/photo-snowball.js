// A handful taken from the ledge. Distances here are on a print 272 across.
const W = 272;
const flight = 0.16;

// One light, above and a little to the left. Only the grains turn with the hand.
function pictures({ layer, S, between }) {
  const [ball, g] = layer(40 * S, 40 * S);
  const [grains, dust] = layer(40 * S, 40 * S);
  const [clump, stuck] = layer(40 * S, 40 * S);
  const [shade, shadow] = layer(40 * S, 40 * S);
  for (const ctx of [g, dust, stuck, shadow]) {
    ctx.scale(S, S);
    ctx.translate(20, 20);
  }
  const dot = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.29);
    ctx.fill();
  };
  const light = g.createRadialGradient(-5, -7, 2, 0, 0, 16);
  light.addColorStop(0, '#fff');
  light.addColorStop(0.54, '#f5faff');
  light.addColorStop(0.84, '#c3d8ee');
  light.addColorStop(1, '#89a6c6');
  g.fillStyle = light;
  dot(g, 0, 0, 14);
  const packed = stuck.createLinearGradient(0, -10, 1, 14);
  packed.addColorStop(0, '#fff');
  packed.addColorStop(0.64, '#e7f2ff');
  packed.addColorStop(1, '#8ca8ca');
  stuck.fillStyle = packed;
  dot(stuck, 0, 0, 10);
  for (let i = 0; i < 96; i++) {
    const a = i * 2.4 + between(-0.29, 0.29), x = Math.cos(a), y = Math.sin(a);
    if (i < 36) {
      dot(g, x * 12.8, y * 12.8, between(1.4, 2.9));
      const d = between(7, 15) * (x > 0 ? 1.08 : 0.92);
      dot(stuck, d * x, d * y * 0.81, between(0.65, 4.3));
    }
    const d = between(2, 14);
    dust.fillStyle = i % 3 ? '#ffffff8c' : '#7291ae27';
    dot(dust, x * d, y * d, between(0.18, 0.93));
  }
  const penumbra = shadow.createRadialGradient(0, 0, 1, 0, 0, 20);
  penumbra.addColorStop(0, '#1b344e94');
  penumbra.addColorStop(1, '#172f4a00');
  shadow.fillStyle = penumbra;
  shadow.fillRect(-20, -20, 40, 40);
  return { ball, grains, clump, shade };
}

export function snowball(env, { depth, floor, left, right, cut, disturb, shed, spill }) {
  const { S, small, edge, between, clamp, sky, hit } = env;
  const art = pictures(env);
  let hand, ball;
  const close = (x, y) => ball?.state === 'parked' && Math.hypot(ball.x - x, ball.y - y) < ball.r + 9;
  function canPack(p) {
    if (!p || (ball && ball.state !== 'parked')) return false;
    const x = p.x / S, y = p.y / S, k = Math.floor(x);
    if (close(x, y)) return true;
    return (k < left || k >= right) && depth[k] > 1 && y >= -depth[k] - 7 && y < (small ? 9 : 4);
  }
  function cancel() {
    hand = ball = null;
  }
  function pointer(e, p) {
    if (e.type === 'pointerdown') {
      if (!e.isPrimary) { cancel(); return true; }
      if (e.button || !canPack(p)) return true;
      const x = p.x / S, y = p.y / S;
      hand = { id: e.pointerId, x, y, from: x, top: y, at: e.timeStamp, vx: 0, vy: 0, took: false, parked: close(x, y) };
      return true;
    }
    if (!hand) return false;
    if (hand.id !== e.pointerId) return true;
    if (!p) { cancel(); return true; }
    const x = p.x / S, y = p.y / S;
    const dx = x - hand.x, dy = y - hand.y;
    const dt = Math.max(8, e.timeStamp - hand.at);
    const across = Math.abs(x - hand.from), down = Math.abs(y - hand.top);
    if (e.pointerType === 'touch' && down > Math.max(6, across)) { cancel(); return true; }
    if (!hand.took) {
      if (Math.max(across, down) < 3) return true;
      // A quick first pass scatters powder. Once packed, a quick pass throws it.
      if (!hand.parked && (down > across || across * 1000 / dt > 440)) { hand = null; return false; }
      if (!hand.parked) {
        if (ball) bury();
        ball = { state: 'held', x: hand.x, y: hand.y, area: 0, r: 0, turn: 0 };
      }
      hand.took = true;
      ball.state = 'held';
    }
    const weight = clamp(dt / 38, 0.45, 1);
    hand.vx += (dx * 1000 / dt - hand.vx) * weight;
    hand.vy += (dy * 1000 / dt - hand.vy) * weight;
    hand.x = x;
    hand.y = y;
    hand.at = e.timeStamp;
    const b = ball;
    if (y < 14 && (x < left || x >= right) && Math.abs(hand.vx) < 470) {
      const f = sky()?.f ?? 31;
      const share = f < 28 ? 0.41 : f > 35 ? 0.54 : 0.71;
      b.area += cut(x, y, (540 - b.area) / share) * share;
      b.r = Math.sqrt(b.area / Math.PI);
    }
    b.turn += dx / Math.max(4, b.r);
    b.x = x;
    b.y = Math.min(y - b.r * 0.36, -b.r * 0.86) + Math.max(0, y - 2);
    return true;
  }

  // On the print, this is the curved edge of the cap above the forehead.
  const brim = (x) => x < 90 ? 68 + (90 - x) ** 2 * 0.012 : 68 + (x - 90) * 0.19;
  function release(e) {
    if (!hand || hand.id !== e.pointerId) return false;
    const { took, vx, vy, at, parked } = hand;
    hand = null;
    if (!took) return parked && drop(between(-42, 42));
    const b = ball;
    if (b.r < 3) { cancel(); return true; }
    const speed = Math.hypot(vx, vy);
    b.age = 0;
    if (speed < 290 || e.timeStamp - at > 92) {
      const k = clamp(Math.floor(b.x), 0, W - 1);
      if (b.x < 0 || b.x >= W || b.y > 15) return drop(0);
      b.state = 'parked';
      b.y = floor[k] - depth[k] - b.r * 0.78;
      return true;
    }
    // A level throw carries farther across the top edge.
    const level = clamp(1 - Math.abs(vy) * 3 / speed);
    const travel = Math.min(0.108 + 0.045 * level, (112 + 47 * level) / speed);
    b.state = 'flying';
    b.power = clamp(0.36 + speed / 1750, 0.5, 1) * Math.min(1, b.r / 10);
    b.dir = vx / speed;
    b.from = b.x;
    b.top = b.y;
    b.to = b.x + vx * travel;
    b.bottom = b.y + vy * travel + 17;
    // Only catch a throw within a ball's width of the paper or the brim.
    const x = b.to, y = b.bottom;
    if (x >= 0 && x < W) {
      if (y > -b.r && y < 13 + b.r && (x < left + b.r || x > right - b.r)) {
        if (!env.plain) b.to = x < 136 ? Math.min(left - 5, x) : Math.max(right + 5, x);
        b.bottom = 6;
      } else if (x > 31 && x < 185 + b.r && Math.abs(y - brim(x)) < 12 + b.r) {
        b.to = Math.min(183, x);
        b.bottom = brim(b.to) - 5;
      } else if (y > 0 && y < 258 && Math.min(x, W - x) < 12 + b.r) b.to = x < 136 ? 6 : W - 6;
      else return true;
      b.lands = true;
    }
    return true;
  }
  function bury() {
    const { x, area } = ball;
    const lo = x < left ? 0 : x < right ? left : right;
    const hi = x < left ? left : x < right ? right : W;
    for (let i = lo; i < hi; i++) depth[i] += area / 41 * Math.exp(-((i - x) ** 2) / 144);
    disturb();
    ball = null;
  }
  function drop(vx) {
    spill(ball.x, ball.y, ball.area, vx, 10);
    cancel();
    return true;
  }
  function shaken(power, dir) {
    if (ball?.state === 'parked') drop(dir * power * 120);
  }
  function step(dt, wind) {
    const b = ball;
    if (!b || b.state === 'held') return;
    b.age += dt;
    if (b.state === 'parked') {
      if (b.age > 3 && !hand) bury();
    } else if (b.state === 'flying') {
      const u = Math.min(b.age / flight, b.lands ? 1 : 1.6);
      b.x = b.from + (b.to - b.from) * u + 5 * wind * u * (1 - u);
      b.y = b.top + (b.bottom - b.top) * u - 63 * u * (1 - u);
      b.turn += b.dir * dt * 13;
      if (u < 1) return;
      if (!b.lands) { if (u >= 1.6) cancel(); return; }
      b.state = 'stuck';
      b.age = 0;
      b.delay = between(0.23, 0.42);
      hit?.((b.x - 136) / 136, b.power, b.dir);
    } else {
      if (b.age >= 0.075 && b.age - dt < 0.075) shed(b.x, b.power, b.dir);
      const slide = Math.max(0, b.age - b.delay);
      b.y = b.bottom + slide * slide * 178;
      b.x = b.to + slide * slide * (b.dir * 22 + wind * 12);
      if (slide > 0.57) cancel();
    }
  }
  // Thrown, it's in the air in front of the wall. Until then, and once it has hit, it's on the print
  function draw(g, a) {
    const b = ball;
    if (!b) return;
    const thrown = b.state === 'flying';
    if (thrown) { g = a; g.save(); env.withPrint(g); g.scale(S, S); }
    paint(g, b);
    if (thrown) g.restore();
  }
  function paint(g, b) {
    const { x, y, state, turn, age } = b;
    const stuck = state === 'stuck';
    const u = stuck ? 1 : state === 'flying' ? clamp(age / flight) : 0;
    const size = b.r * (1 - u * 0.36);
    const h = state === 'parked' ? 0 : (1 - u) * (1 + 2 * u);
    const slide = stuck ? clamp((age - b.delay) / 0.57) : 0;
    const miss = state === 'flying' && !b.lands ? clamp((1.6 - age / flight) / 0.6) : 1;
    // A miss can pass the face or the ink, but never leave snow on either.
    const clear = x > 28 && x < 241 ? clamp((brim(clamp(x, 34, 188)) + 6 - y) / 10) : clamp((env.H / S - 89 - y) / 21);
    const alpha = edge(x * S, y * S) * clear * miss * (1 - slide ** 3);
    if (!alpha) return;
    g.save();
    g.translate(x, y);
    g.globalAlpha = alpha * (1 - h * 0.42);
    const shadow = size * (1.55 + h * 0.7);
    g.drawImage(art.shade, -shadow + h * 3, 2 + h * 18 - shadow * 0.52, shadow * 2, shadow * 1.35);
    g.globalAlpha = alpha;
    const r = size * (stuck ? 1.73 - 0.23 * clamp(age * 10) : 1.36);
    if (stuck) g.scale(1, 0.74 + slide * 0.58);
    g.drawImage(stuck ? art.clump : art.ball, -r, -r, 2 * r, 2 * r);
    g.rotate(turn);
    g.drawImage(art.grains, -r, -r, 2 * r, 2 * r);
    g.restore();
  }
  return { canPack, pointer, release, cancel, step, draw, shaken, quick: () => !!ball };
}
