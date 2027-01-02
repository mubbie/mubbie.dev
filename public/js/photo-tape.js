// The tape sticks a little, rolls back around the peel line and lets go.
// The print stays where it falls until someone picks it up.
import { paper } from './photo-motion.js';

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const px = (v) => v.toFixed(3) + 'px';
const turned = (css) => {
  const m = new DOMMatrix(css.transform);
  return Math.atan2(m.b, m.a);
};

// A strip viewed along its length. From the last bit of glue the paper
// follows a circular arc and leaves it on the tangent. Draw the near side
// last, with the light catching the pale adhesive just over the bend.
function washi(fig, css, end) {
  const w = parseFloat(css.width), h = parseFloat(css.height);
  const top = parseFloat(css.top) + h / 2;
  const a = turned(css);
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  const dpr = Math.min(3, Math.max(2, devicePixelRatio));
  canvas.width = Math.ceil(w * 4 * dpr);
  canvas.height = Math.ceil(w * 2 * dpr);
  canvas.className = 'tape';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { width: px(4 * w), height: px(2 * w), left: px(fig.offsetWidth / 2 - 2 * w), top: px(top - w) });
  const green = css.backgroundColor;
  fig.append(canvas);
  fig.classList.add('untaped');

  function panel(x, y, to, dy, alpha, tear, light = 0, bend = 0) {
    if (Math.abs(x - to) < 0.01) return;
    g.save();
    g.translate(x, y);
    g.transform(to - x, dy - y, 0, h, 0, 0);
    g.beginPath();
    g.moveTo(0, -0.5);
    g.quadraticCurveTo(0.52, -0.5 + bend, 1, -0.5);
    for (let i = 1; i <= 23; i++) {
      const fibre = tear ? (Math.sin(7 * i) + Math.cos(23 * i)) * 0.45 / Math.max(1, Math.abs(to - x)) : 0;
      g.lineTo(1 + fibre, i / 23 - 0.5);
    }
    g.quadraticCurveTo(0.52, 0.5 + bend, 0, 0.5);
    g.closePath();
    g.globalAlpha = alpha;
    g.fillStyle = green;
    g.fill();
    if (light) {
      const fibre = g.createLinearGradient(0, 0, 1, 0);
      fibre.addColorStop(0, '#eef2e9');
      fibre.addColorStop(0.32, '#8caf94');
      fibre.addColorStop(1, '#fffef6');
      g.fillStyle = fibre;
      g.globalAlpha = light;
      g.fill();
      g.clip();
      g.fillStyle = '#fff';
      g.globalAlpha = 0.09;
      for (let i = 1; i < 26; i++) g.fillRect(0.5 + Math.sin(i * 12) * 0.48, 0.5 * Math.cos(i * 9), 0.06, 0.018);
    }
    g.restore();
  }
  function roll(free, rise = 0, press = 1) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 4 * w, 2 * w);
    g.translate(2 * w, w);
    g.rotate(a);
    g.scale(end, 1);
    const root = w * (0.5 - free);
    const length = free * w;
    panel(root, 0, -w / 2 + (1 - press) * w, 0, 0.7, true);
    if (!length) return;
    const radius = 0.071 * w;
    const arc = Math.min(length / radius, 2.91);
    const tail = Math.max(0, length - arc * radius);
    const tip = root + radius * Math.sin(arc) + tail * Math.cos(arc);
    const height = radius * (1 - Math.cos(arc)) + tail * Math.sin(arc);
    const y = rise - height * 0.22;
    const edge = root + radius * Math.sin(Math.min(arc, Math.PI / 2));
    // A short umbra at the glue, diffusing as the free end rises.
    if (tip < root && free < 1) {
      g.save();
      g.translate(0, h / 2);
      const shade = g.createLinearGradient(0, 0, 0, height * 0.44 + 2);
      shade.addColorStop(0, 'rgba(0,0,0,.23)');
      shade.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = shade;
      g.transform(root - tip, -y, 0, 1, tip, y);
      g.fillRect(0, -2, 1, height * 0.44 + 4);
      g.restore();
    }
    panel(root, 0, edge, 0, 0.78, false);
    if (arc > Math.PI / 2) panel(edge, 0, tip, y, 0.88, true, 0.43, 0.18 * free);
    const gloss = g.createLinearGradient(edge - radius, 0, edge, 0);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.55, 'rgba(255,255,255,.38)');
    gloss.addColorStop(1, 'rgba(0,30,9,.22)');
    g.fillStyle = gloss;
    g.fillRect(Math.max(edge - radius, Math.min(tip, root)), -h / 2, Math.min(radius, edge - Math.min(tip, root)), h);
  }
  // The loose ends bank at different times. Even edge-on there's a
  // curved lip and a sliver of the underside. On the floor the lifted
  // end turns towards the light while the other end touches its shadow.
  function loose(phase, flat, rise) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 4 * w, 2 * w);
    g.translate((2 - end * 0.86) * w, w);
    g.scale(end, 1);
    const air = 1 - flat;
    const twist = 0.55 * Math.sin(phase);
    const left = -0.41 * w, right = 0.43 * w;
    const width = (t) => h * (0.16 * flat + air * (0.045 + 0.455 * Math.abs(Math.cos(phase + t * twist))));
    const l = width(-1), m = width(0), r = width(1);
    const y = air * (rise * Math.exp(-phase) + twist * w * 0.19);
    const bow = air * Math.sin(phase * 0.73) * w * 0.12;
    const lip = w * (0.14 * flat - air * 0.07);
    if (flat) {
      g.save();
      g.translate(-0.07 * w, -h * 0.11);
      g.scale(0.53 * w, 0.32 * h);
      const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, 'rgba(0,0,0,.38)');
      shadow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = shadow;
      g.globalAlpha = flat ** 3;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    g.beginPath();
    g.moveTo(left, y - l);
    g.bezierCurveTo(-w * 0.13, bow - m, w * 0.34, -m, right, lip - r);
    g.quadraticCurveTo(right + w * 0.024, lip, right, lip + r);
    g.bezierCurveTo(w * 0.34, m, -w * 0.13, bow + m, left, y + l);
    for (let i = 1; i <= 13; i++) g.lineTo(left + Math.sin(i * 4) * 0.45, y + l - 2 * l * i / 13);
    g.closePath();
    g.globalAlpha = 0.86;
    g.fillStyle = green;
    g.fill();
    const sheen = g.createLinearGradient(left, 0, right, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,.17)');
    sheen.addColorStop(0.54, 'rgba(255,255,255,.02)');
    sheen.addColorStop(0.8, 'rgba(0,35,12,.16)');
    sheen.addColorStop(0.96, 'rgba(245,255,240,.5)');
    sheen.addColorStop(1, 'rgba(255,255,255,.18)');
    g.fillStyle = sheen;
    g.fill();
    g.globalAlpha = 1;
  }
  roll(0);
  return { canvas, roll, loose, w, h, top, end, free: 0, rise: 0 };
}

export function untape(fig, { still, running, jolt, back, taken, wind }) {
  let mode = 'up';
  let strip = null, peelHand = null, pull = null;
  let b = null, home = null, mesh = null;
  let frame = 0, last = 0, elapsed = 0, refresh = 0;
  let carry = 0;
  let lastHit = -1, coatAt = Infinity;
  let scrap = null;

  const take = 'Take the photo down';
  const action = Object.assign(document.createElement('button'), { type: 'button', className: 'sr-only', textContent: take });
  fig.append(action);
  action.addEventListener('click', () => {
    if (b) putBack();
    else if (mode === 'up' || mode === 'gust') {
      begin(getComputedStyle(fig, '::before'), 1);
      letGo();
    }
  });

  function clearStrip() {
    strip?.canvas.remove();
    strip = null;
    fig.classList.remove('untaped');
  }
  // Once everything has come to rest only the wet surface can change.
  // Let it update slowly without stepping the paper or replaying the fall.
  const asleep = () => mode === 'floor' && !pull && scrap?.rested;
  function rest() {
    if (refresh || !running() || !mesh || !fig.photo) return;
    refresh = setTimeout(() => {
      refresh = 0;
      if (running() && asleep() && mesh?.refresh(b, fig.style.translate)) rest();
    }, 300);
  }
  function wake() {
    clearTimeout(refresh);
    refresh = 0;
    if (!running()) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (still() && mode !== 'up' && !asleep()) finish();
      return;
    }
    if (asleep()) { rest(); return; }
    if (!frame && mode !== 'up' && mode !== 'peel') {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function flap(push) {
    if (mode !== 'up' || !running()) return;
    strip = washi(fig, getComputedStyle(fig, '::before'), -Math.sign(push));
    strip.gust = 0.15 + Math.min(1, Math.abs(push)) * 0.07;
    mode = 'gust';
    elapsed = 0;
    wake();
  }

  function peel(e) {
    const css = getComputedStyle(fig, '::before');
    const r = fig.getBoundingClientRect();
    const a = turned(getComputedStyle(fig)) + (parseFloat(fig.style.rotate) || 0) * DEG;
    const dx = e.clientX - (r.left + r.right) / 2, dy = e.clientY - (r.top + r.bottom) / 2;
    const x = dx * Math.cos(a) + dy * Math.sin(a);
    const y = dy * Math.cos(a) - dx * Math.sin(a) + fig.offsetHeight / 2;
    const near = e.pointerType === 'mouse' ? 4 : 12;
    if (Math.abs(x) > parseFloat(css.width) / 2 + near || Math.abs(y - parseFloat(css.top) - parseFloat(css.height) / 2) > parseFloat(css.height) / 2 + near) return false;
    begin(css, Math.sign(x) || 1);
    peelHand = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, start: performance.now(), touch: e.pointerType === 'touch' };
    return true;
  }
  function begin(css, end) {
    clearStrip();
    strip = washi(fig, css, end);
    mode = 'peel';
    const first = strip;
    import('./photo-sheet.js').then(({ sheet }) => {
      if ((strip !== first && scrap?.canvas !== first.canvas) || (!b && mode !== 'peel')) return;
      mesh = sheet(fig, fig.offsetWidth, fig.offsetHeight, () => {
        mesh = null;
        if (b) show();
      });
      if (asleep()) show();
    }).catch(() => {}); // The figure works on its own too.
  }
  function peelTo(e) {
    const x = e.clientX - peelHand.x, y = e.clientY - peelHand.y;
    peelHand.dx = x;
    peelHand.dy = y;
    if (peelHand.touch && !peelHand.sideways) {
      if (Math.abs(x) < 5 || Math.abs(x) < Math.abs(y)) return;
      peelHand.sideways = true;
    }
    const distance = Math.max(0, Math.hypot(x, y) - 4);
    const target = Math.min(0.83, distance / (1.76 * strip.w));
    // The glue catches for a few pixels and then slips. The changing
    // radius takes up the small movements between slips.
    const gap = target - strip.free;
    if (gap > 0.035 || gap < -0.012) strip.free = target;
    strip.rise = clamp(y * 0.47, -strip.free * strip.w * 0.5, strip.free * strip.w * 0.5);
    strip.roll(strip.free + (target - strip.free) * 0.32, strip.rise);
    if (!peelHand.shook && target > 0.28) { peelHand.shook = true; jolt(0.35, -strip.end); }
    if (target > 0.71) letGo();
  }

  // Read the untransformed position only on release or a layout change.
  function measure() {
    const w = fig.offsetWidth, h = fig.offsetHeight;
    const r = fig.getBoundingClientRect();
    const x = scrollX + (r.left + r.right) / 2, y = scrollY + (r.top + r.bottom) / 2;
    const below = [...document.querySelectorAll('.hero .punch, .hero .starter, .pair > section')].map(el => el.getBoundingClientRect());
    const next = Math.min(...below.filter(q => q.right > r.left && q.left < r.right && q.top > r.bottom - 24).map(q => q.top + scrollY));
    const words = [...document.querySelectorAll('.hero h1, .hero .punch, .hero .starter')].map(el => el.getBoundingClientRect());
    const left = Math.max(2, ...words.filter(q => q.right < x - w * 0.45 && q.bottom > r.top).map(q => q.right + 3));
    const clear = Math.max(0, ...words.filter(q => q.bottom < r.bottom + 16).map(q => q.bottom + scrollY + 4));
    const floor = Math.max(y + h / 2 + 6, Math.min(next - 3, y + h * 0.75));
    return { x, y, w, h, floor, left, clear, right: document.documentElement.clientWidth - 3, top: h * 0.55, angle: turned(getComputedStyle(fig)) };
  }
  function letGo() {
    taken();
    const r = fig.getBoundingClientRect();
    const angle = turned(getComputedStyle(fig)) + (parseFloat(fig.style.rotate) || 0) * DEG;
    const speed = peelHand ? clamp(180 / Math.max(1, performance.now() - peelHand.start), 0, 1) : 0.65;
    peelHand = null;
    mode = 'fall';
    action.textContent = 'Put the photo back up';
    carry = elapsed = 0;
    lastHit = -1;
    coatAt = Infinity;
    fig.classList.add('loose');
    fig.style.rotate = fig.style.translate = '';
    home = { ...measure(), width: innerWidth, end: strip.end, speed };
    const start = { x: (r.left + r.right) / 2 + scrollX, y: (r.top + r.bottom) / 2 + scrollY, angle };
    b = paper({ ...home, pin: strip.w * 0.43, start });
    fig.sheet = { at: b.at, local: b.local };
    if (!still()) {
      show();
      jolt(0.68, strip.end);
    }
    wake();
  }
  // The loose strip stays behind the print. There is more room for
  // it below the last line of text, particularly on a phone.
  function room(s) {
    const { left, clear, floor, right } = home;
    s.clip.style.height = px(floor);
    const pivot = (2 - s.end * 0.86) * s.w;
    Object.assign(s.canvas.style, { width: px(4 * s.w), height: px(2 * s.w), left: px(-pivot), top: px(-s.w), transformOrigin: px(pivot) + ' 50%' });
    s.words = [left + s.w * 0.5, clear]; // beside the words it's nudged back, and it's never cut off at them
    const free = Math.max(0, floor - clear);
    const low = free > s.w * 0.26 ? 3 : left;
    s.min = low + s.w * 0.46;
    s.max = right - s.w * 0.46;
    s.ground = floor - clamp(free * 0.47, s.w * 0.14, s.w * 0.29);
  }
  function drop() {
    const { canvas, w, top, end } = strip;
    const [x, y] = b.at(b.w / 2 - end * w * 0.86, top);
    const clip = document.createElement('div');
    clip.className = 'scrap';
    clip.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    clip.append(canvas);
    document.body.append(clip);

    scrap = { canvas, clip, w, end, draw: strip.loose, rise: strip.rise, x, y, vx: -end * w * 2.16,
      vy: -0.28 * w, a: b.a, spin: -end * 4, phase: 0, bounce: 0 };
    room(scrap);
    strip = null;
  }
  function flutter(dt) {
    const s = scrap;
    if (s.rested) return;
    if (!s.bounce) s.target = clamp(b.x - s.end * b.w * 0.55, s.min, s.max);
    const remaining = Math.max(0, (s.ground - s.y) / s.w);
    const close = clamp(1 - remaining / 1.7, 0, 1);
    s.phase += dt * 9 * (1 - close);
    const broad = Math.abs(Math.cos(s.phase));
    s.vy += (s.w * 11 - s.vy * (1 + 3.2 * broad)) * dt;
    s.vx += ((wind() * 0.25 + Math.sin(s.phase)) * (1 - close) * s.w * 1.4 - s.vx * 1.7) * dt;
    // The strip goes broadside as the air cushions it. Its rolled
    // end still stands a little above the floor after the last bounce.
    const level = -s.end * (Math.PI - 0.075);
    s.spin += (Math.cos(s.phase) * 13 * (1 - close) - 1.3 * s.spin) * dt;
    s.spin += ((level - s.a) * 94 - 16 * s.spin) * close * dt;
    s.vx += ((s.target - s.x) * 105 - 18 * s.vx) * close * dt;
    if (s.y < s.words[1] && s.x < s.words[0]) s.vx += (s.words[0] - s.x) * 150 * dt;
    s.x = clamp(s.x + s.vx * dt, s.min, s.max);
    s.y += s.vy * dt;
    s.a += s.spin * dt;
    if (s.y >= s.ground) {
      s.y = s.ground;
      s.vy = s.bounce ? 0 : -0.21 * s.vy;
      s.bounce++;
    }
    const flat = clamp(1 - remaining / 0.8, 0, 1);
    if (flat < 1 || !s.drawnFlat) s.draw(s.phase, flat, s.rise);
    s.drawnFlat = flat === 1;
    if (s.phase > 2) s.clip.style.zIndex = '3';
    s.canvas.style.transform = `translate(${px(s.x)},${px(s.y)}) rotate(${s.a}rad)`;
    if (s.bounce > 4 && Math.abs(s.spin) < 0.035 && Math.abs(s.vx) < 0.8) s.rested = true;
  }

  function show(refreshCoat = false) {
    const style = fig.style;
    const angle = b.a - home.angle;
    style.translate = px(b.x - home.x) + ' ' + px(b.cy - home.y);
    style.rotate = (angle / DEG).toFixed(3) + 'deg';
    style.transform = `rotate(${-angle}rad) matrix3d(${b.xx},${b.yx},0,${b.zx},${b.xy},${b.yy},0,${b.zy},0,0,1,0,0,0,0,1)`;
    const weight = clamp(b.pitch * 16, 0, 1);
    if (mesh && b.time > 0 && mesh.draw(b, style.translate, weight, refreshCoat)) {
      // Hand the native shadow over continuously as the print tips away.
      style.boxShadow = weight === 1 ? 'none' : `0 14px 34px rgba(0,0,0,${0.18 * (1 - weight)}), 0 0 0 1px rgba(0,0,0,${0.05 * (1 - weight)})`;
      return;
    }
    const air = clamp((home.floor - b.y) / (b.h / 2), 0, 1);
    const contact = clamp(1 - (home.floor - b.y - Math.cos(b.pitch) * b.h / 2) / (b.h * 0.15), 0, 1);
    style.boxShadow = `0 ${px(4 + 10 * air)} ${px(10 + 24 * air)} rgba(0,0,0,.18), 0 4px 5px -2px rgba(0,0,0,${0.19 * contact}), 0 0 0 1px rgba(0,0,0,${0.05 * air})`;
  }
  function clearPaper() {
    clearTimeout(refresh);
    refresh = 0;
    mesh?.stop();
    scrap?.clip.remove();
    mesh = scrap = b = pull = null;
    fig.sheet = null;
    action.textContent = take;
    fig.style.rotate = fig.style.translate = fig.style.transform = fig.style.boxShadow = '';
    fig.classList.remove('loose', 'flat');
  }
  function putBack() {
    pull = null;
    mode = 'return';
    coatAt = b.time + 0.05;
    fig.classList.remove('flat');
    wake();
  }
  // Pausing is different from hiding the tab. Complete the current action
  // now so neither piece hangs in the air until motion is enabled again.
  function finish() {
    peelHand = null;
    // Pressed where it lies, it's still waiting to be let go: that's a tap
    if (mode !== 'floor') pull = null;
    if (!b || mode === 'return') {
      clearStrip();
      clearPaper();
      mode = 'up';
      back(0);
      return;
    }
    if (mode !== 'floor') b.settle();
    mode = 'floor';
    fig.classList.add('flat');
    if (strip) drop();
    landScrap();
    show(true);
  }
  function landScrap() {
    const s = scrap;
    s.x = s.target = clamp(b.x - s.end * b.w * 0.55, s.min, s.max);
    s.y = s.ground;
    s.a = -s.end * (Math.PI - 0.075);
    s.phase = 3 * Math.PI;
    s.vx = s.vy = s.spin = 0;
    s.rested = false;
    flutter(0);
    s.rested = true;
  }
  function press() {
    clearPaper();
    mode = 'press';
    strip = washi(fig, getComputedStyle(fig, '::before'), 1);
    strip.roll(0, 0, 0);
    elapsed = 0;
  }
  function tick(now) {
    frame = 0;
    if (!running()) return;
    // A slow computer shows fewer frames of the fall, not a slower fall
    const dt = clamp((now - last) / 1000, 0, 0.25);
    last = now;
    elapsed += dt;
    if (mode === 'gust' || mode === 'press' || mode === 'smooth') {
      const gust = mode === 'gust';
      const t = Math.min(1, elapsed / (gust ? 0.6 : 0.18));
      if (gust) {
        const k = Math.min(1, t * 5, (1 - t) * 7) * (0.91 + 0.09 * Math.sin(elapsed * 46));
        strip.roll(strip.gust * k, -strip.h * 0.19 * k);
      } else strip.roll(strip.free * (1 - t) ** 2, strip.rise * (1 - t) ** 2, mode === 'press' ? t : 1);
      if (t >= 1) {
        const pressed = mode === 'press';
        clearStrip();
        mode = 'up';
        if (pressed || gust) jolt(pressed ? 0.2 : 0.12, 1);
        if (!gust) back(pressed ? 5 : 0);
      }
    } else if (b) {
      if (pull && !pull.active && now - pull.start > 180) pickup();
      if (mode !== 'floor') {
        let hit = 0;
        const breeze = wind();
        carry += dt;
        while (carry >= 1 / 120) {
          hit = Math.max(hit, b.step(1 / 120, pull?.active ? pull : null, mode === 'return', breeze));
          carry -= 1 / 120;
        }
        if (strip) {
          if (b.pinned) strip.roll(strip.free + (1 - strip.free) * Math.min(1, b.time / 0.16), strip.rise);
          else drop();
        }
        if (hit > b.h * 0.4 && b.time - lastHit > 0.13) {
          jolt(clamp(hit / (b.h * 2.2), 0.16, 1), Math.sign(b.va));
          lastHit = b.time;
          coatAt = b.time + 0.05;
        }
        // Wait for the next weather frame after a knock. Between knocks
        // nothing new lands on the loose print.
        const refreshCoat = b.time >= coatAt;
        show(refreshCoat);
        if (refreshCoat) coatAt = mode === 'return' || pull?.active ? b.time + 0.12 : Infinity;
        if (mode === 'return' && Math.abs(b.y - home.y) < 0.4 && Math.abs(b.x - home.x) < 0.4 && b.pitch < 0.002 && Math.abs(b.a - home.angle) < 0.003) press();
        else if (mode === 'fall' && b.quiet > 0.23 && !pull) {
          mode = 'floor';
          fig.classList.add('flat');
          b.vx = b.vy = b.va = b.vr = b.vp = 0;
        }
      }
      if (scrap) for (let left = dt; left > 0; left -= 0.05) flutter(Math.min(left, 0.05));
    }
    if (asleep()) rest();
    else if (mode !== 'up' && mode !== 'peel') frame = requestAnimationFrame(tick);
  }

  function pickup() {
    pull.active = true;
    coatAt = b.time + 0.05;
    mode = 'fall';
    b.quiet = 0;
    fig.classList.remove('flat');
  }
  function down(e) {
    if (!b || b.pinned || mode === 'return' || e.button || !e.isPrimary) return;
    const point = fig.classList.contains('meshed') ? b.hit(e.pageX, e.pageY)
      : fig.contains(e.target) && b.local(e.pageX, e.pageY);
    if (!point) return;
    const [u, v] = point;
    pull = { id: e.pointerId, touch: e.pointerType === 'touch', u, v, x: e.pageX, y: e.pageY, fromX: e.pageX, fromY: e.pageY, start: performance.now(), at: e.timeStamp, vx: 0, vy: 0, lay: mode === 'floor' };
    if (!still()) wake();
  }
  function move(e) {
    if (!running()) {
      if (pull?.id === e.pointerId && Math.hypot(e.pageX - pull.fromX, e.pageY - pull.fromY) > 5) pull = null;
      return;
    }
    if (peelHand?.id === e.pointerId) peelTo(e);
    else if (pull?.id === e.pointerId) {
      const x = e.pageX - pull.fromX, y = e.pageY - pull.fromY;
      if (Math.hypot(x, y) > 5) pull.moved = true;
      if (!pull.active && pull.moved) {
        if (pull.touch && Math.abs(y) > Math.abs(x)) { pull = null; return; }
        pickup();
      }
      // A flick can start and finish between two display frames.
      const dt = Math.max(0.012, (e.timeStamp - pull.at) / 1000);
      pull.vx = (e.pageX - pull.x) / dt;
      pull.vy = (e.pageY - pull.y) / dt;
      pull.at = e.timeStamp;
      pull.x = e.pageX;
      pull.y = e.pageY;
    }
  }
  function lift(e) {
    if (peelHand?.id === e.pointerId) {
      peelHand = null;
      mesh?.stop();
      mesh = null;
      mode = 'smooth';
      elapsed = 0;
      wake();
    } else if (pull?.id === e.pointerId) {
      // A slow press on the print where it lies is still a tap. Caught in the air, a long one lets it fall again
      const tap = !pull.moved && (pull.lay || performance.now() - pull.start < 350);
      if (pull.moved && e.type === 'pointerup' && e.timeStamp - pull.at < 45) {
        b.vx += (pull.vx - b.vx) * 0.34;
        b.vy += (pull.vy - b.vy) * 0.34;
      }
      pull = null;
      const speed = Math.hypot(b.vx, b.vy);
      const near = Math.hypot(b.x - home.x, b.y - home.y) < b.w * 0.21 && b.pitch < 0.56;
      if (e.type === 'pointerup' && (tap || (near && speed < 1.8 * b.w))) {
        putBack();
        return;
      } else if (speed > b.h * 4) { b.vx *= b.h * 4 / speed; b.vy *= b.h * 4 / speed; }
      wake();
    }
  }
  function touch(e) {
    if (pull?.active && e.cancelable && e.touches.length === 1) e.preventDefault();
  }
  function resize() {
    if (strip && (peelHand || b?.pinned)) {
      const css = getComputedStyle(fig, '::before');
      const scale = parseFloat(css.width) / strip.w;
      // Keep the same fraction peeled and the same grip through a turn.
      if (peelHand) {
        peelHand.x += peelHand.dx * (1 - scale);
        peelHand.y += peelHand.dy * (1 - scale);
        peelHand.dx *= scale;
        peelHand.dy *= scale;
        mesh?.resize(fig.offsetWidth, fig.offsetHeight);
      }
      strip.canvas.remove();
      const { free, rise } = strip;
      Object.assign(strip, washi(fig, css, strip.end), { free, rise: rise * scale });
      strip.roll(free, strip.rise);
    }
    if (!b || (innerWidth === home.width && b.w === fig.offsetWidth)) return;
    const old = home;
    const { end, speed } = home;
    fig.style.rotate = fig.style.translate = fig.style.transform = '';
    home = { ...measure(), width: innerWidth, end, speed };
    const w = parseFloat(getComputedStyle(fig, '::before').width);
    const sx = home.w / old.w, sy = home.h / old.h;
    b.resize({ ...home, pin: w * 0.43 });
    mesh?.resize(home.w, home.h);
    if (pull) { pull.u *= sx; pull.v *= sy; }
    if (scrap) {
      const gap = scrap.ground - scrap.y;
      scrap.w = w;
      room(scrap);
      if (scrap.rested) landScrap();
      else {
        scrap.x = home.x + (scrap.x - old.x) * sx;
        scrap.y = scrap.ground - gap * sy;
        scrap.target = clamp(b.x - end * b.w * 0.55, scrap.min, scrap.max);
        scrap.vx *= sx;
        scrap.vy *= sy;
        flutter(0);
      }
    }
    show();
  }
  const lost = () => {
    if (peelHand || pull) lift({ pointerId: (peelHand || pull).id });
  };
  const on = [[window, 'blur', lost], [window, 'pointerdown', down], [window, 'pointermove', move], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'resize', resize]];
  for (const [el, type, fn] of on) el.addEventListener(type, fn, { passive: true });
  fig.addEventListener('touchmove', touch, { passive: false });
  // Otherwise the browser takes a pull for selecting text, and Safari scrolls the page toward the cursor
  const mine = (e) => { if (peelHand || pull) e.preventDefault(); };
  document.addEventListener('mousedown', mine);
  return {
    get on() { return mode !== 'up' && mode !== 'gust'; },
    peel, flap, wake,
    stop() {
      for (const [el, type, fn] of on) el.removeEventListener(type, fn);
      fig.removeEventListener('touchmove', touch);
      document.removeEventListener('mousedown', mine);
      cancelAnimationFrame(frame);
      action.remove();
      clearStrip();
      clearPaper();
    },
  };
}
