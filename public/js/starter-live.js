// What moves on your site. start(document) runs once, when the page has loaded.
export function start(doc, { still = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const body = doc.body, win = doc.defaultView;

  // ── The time where you are ──
  const zone = () => body.dataset.zone || undefined;
  const clock = () => {
    const el = doc.querySelector('time');
    if (el) el.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: zone() });
  };
  // Hours since midnight there, 13.5 for half past one
  const hourThere = () => {
    const [h, m] = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone() }).split(':');
    return +h + m / 60;
  };

  // ── Your hello. Each press says it another way ──
  doc.addEventListener('click', (e) => {
    const hello = e.target.closest?.('.hello');
    if (!hello) return;
    const ways = hello.dataset.ways.split('|');
    hello.textContent = ways[(ways.indexOf(hello.textContent) + 1) % ways.length];
  });

  // ── The view at the bottom, drawn one square at a time ──
  // The sky at each hour, from the top down to the horizon. The hours between are a mix
  const SKY = [
    [0, '#0b1030', '#161f4a', '#2b3768'], [5, '#10163c', '#2b3064', '#5b4f82'], [6.5, '#48589a', '#d58fa0', '#ffd6a3'], [8.5, '#58a6e4', '#93cdf4', '#e3f3fb'],
    [16.5, '#4d9ade', '#92c8ee', '#f3ecd6'], [18.8, '#4a3f86', '#dd6f7c', '#ffb768'], [20.5, '#141a42', '#2d3166', '#59497c'], [24, '#0b1030', '#161f4a', '#2b3768'],
  ];
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
  // The same "random" number for the same n, so trees and windows stay where they are
  const rand = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  // A rolling line, for hills and ridges
  const roll = (x, size, seed) => { const i = Math.floor(x / size), t = smooth(x / size - i); return rand(i + seed) * (1 - t) + rand(i + 1 + seed) * t; };
  const H = 96;

  function paint(canvas, hour, t) {
    const scale = win.innerWidth < 700 ? 3 : 4, W = Math.ceil(win.innerWidth / scale);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    canvas.style.width = `${W * scale}px`;
    const g = canvas.getContext('2d'), mid = W >> 1;
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    g.clearRect(0, 0, W, H);

    const next = SKY.findIndex(([at]) => at > hour), a = SKY[next - 1], b = SKY[next], k = (hour - a[0]) / (b[0] - a[0]);
    const [top, middle, low] = [1, 2, 3].map((i) => mix(a[i], b[i], k));
    const night = hour < 12 ? 1 - smooth((hour - 5) / 2.5) : smooth((hour - 17.8) / 2.6);
    // Things on the ground go dark at night, and pale with distance
    const lit = (c, far = 0) => mix(mix(c, low, far), '#0c1230', night * 0.74);
    const LAMP = '#ffd98a', horizon = 66;

    // Sky in soft bands. The top dissolves into the page
    for (let y = 0; y < H; y++) {
      const v = Math.min(1, y / horizon), band = Math.floor(v * 22), at = v * 22 - band;
      const tone = (n) => (n < 12 ? mix(top, middle, n / 12) : mix(middle, low, Math.min(1, (n - 12) / 10)));
      box(0, y, W, 1, tone(band));
      if (at > 0.5) for (let x = y % 2; x < W; x += 2) box(x, y, 1, 1, tone(band + 1));
    }
    for (let i = 0; i < W / 4; i++) {
      const glow = night * (0.35 + 0.65 * rand(i * 3)) * (Math.sin(t / 900 + i * 7) > -0.92 ? 1 : 0.3);
      if (glow > 0.3) box(rand(i) * W, 8 + rand(i + 500) * 44, 1, 1, mix(middle, '#ffffff', glow * 0.9));
    }
    // The sun crosses by day and the moon by night
    const day = (hour - 6) / 13.4, dark = ((hour + 24 - 19.4) % 24) / 10.6;
    const orb = (p, r, c, halo) => {
      const x = mid + (p - 0.5) * Math.min(W, 340) * 0.86, y = horizon + 6 - Math.sin(p * Math.PI) * 50;
      for (const [grow, amount] of [[5, 0.16], [2, 0.34], [0, 1]]) {
        for (let j = -r - grow; j <= r + grow; j++) {
          const half = Math.floor(Math.sqrt((r + grow + 0.4) ** 2 - j * j));
          g.globalAlpha = amount * (grow ? halo : 1); box(x - half, y + j, half * 2 + 1, 1, c);
        }
      }
      g.globalAlpha = 1;
      return x;
    };
    let light = null;
    if (day > 0 && day < 1) light = orb(day, 6, mix('#ffcf7a', '#fff7d6', smooth(Math.sin(day * Math.PI) * 1.4)), 0.8);
    else if (dark > 0 && dark < 1) light = orb(dark, 4, '#f3efdd', 0.35);
    for (let i = 0; i < Math.ceil(W / 90) + 1; i++) {
      const wide = 18 + Math.round(rand(i + 40) * 22), x = ((i * 97 + rand(i) * 60 + t / 2600) % (W + 80)) - 60, y = 16 + rand(i + 9) * 24, c = mix(middle, night > 0.5 ? '#5a6496' : '#ffffff', night > 0.5 ? 0.22 : 0.72);
      box(x, y, wide, 2, c); box(x + 4, y - 2, wide * 0.5 | 0, 2, c); box(x + wide * 0.3, y - 3, wide * 0.3 | 0, 1, c); box(x - 5, y + 2, wide + 3, 1, mix(c, middle, 0.45));
    }

    const fir = (x, y, h, c) => { for (let j = 0; j < h; j++) { const half = Math.floor((j % 4) * 0.5 + j * 0.24); box(x - half, y - h + j, half * 2 + 1, 1, c); } box(x, y, 1, 2, lit('#4a3327')); };
    const tree = (x, y, r, c) => { for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j) + rand(x + j) * 1.4); box(x - half, y - r + j, half * 2, 1, j < -r * 0.2 ? mix(c, low, 0.22) : c); } box(x, y, 1, 4, lit('#5a3d2b')); };
    const ground = (height, colour) => { for (let x = 0; x < W; x++) { const y = Math.round(height(x)); box(x, y, 1, H - y, typeof colour === 'function' ? colour(x) : colour); } };
    const house = (x, y, wall, roof, i) => { box(x, y - 5, 8, 5, lit(wall)); for (let j = 0; j < 4; j++) box(x - 1 + j, y - 6 - j, 10 - j * 2, 1, lit(roof)); box(x + 2, y - 4, 2, 2, night > 0.25 && rand(i) > 0.2 ? LAMP : lit('#51606e')); box(x + 5, y - 3, 2, 3, lit('#5b4333')); };

    const scenes = {
      mountains() {
        ground((x) => 62 - roll(x, 26, 3) * 14 - roll(x, 9, 7) * 4, lit('#6f86a3', 0.42));
        const peak = (cx, tall, wide, far) => {
          for (let x = cx - wide; x <= cx + wide; x++) {
            const y = Math.round(70 - tall * (1 - Math.abs(x - cx) / wide) ** 1.15 - roll(x, 5, cx) * 3), snow = Math.round(tall * 0.36 - Math.abs(x - cx) * 0.34 + roll(x, 3, 60) * 7);
            box(x, y, 1, H - y, lit(x < cx + roll(x, 4, 9) * 5 ? '#7489a4' : '#4f627f', far));
            if (snow > 0) box(x, y, 1, snow, lit(x < cx + roll(x, 3, 2) * 4 ? '#ffffff' : '#c3d2e6', far * 0.4));
          }
        };
        peak(mid - 74, 30, 54, 0.26); peak(mid + 92, 26, 50, 0.3); peak(mid + 8, 48, 78, 0.08);
        ground((x) => 76 - roll(x, 30, 21) * 6, lit('#4d7a5c', 0.12));
        for (let i = 0; i < W / 5; i++) fir(i * 5 + rand(i) * 4, 82 + rand(i + 3) * 3, 9 + (rand(i + 70) * 8 | 0), lit('#2f6150', 0.06));
        ground((x) => 87 - roll(x, 40, 33) * 3, lit('#3c5f43'));
        for (let i = 0; i < W / 9; i++) if (Math.abs(i * 9 - mid) > 34) fir(i * 9 + rand(i + 20) * 7, 93, 15 + (rand(i + 7) * 16 | 0), lit('#1f4238'));
      },
      city() {
        const block = (x, w, h, c, far, i) => {
          const y = 82 - h; box(x, y, w, h + 14, lit(c, far)); box(x + w - 2, y, 2, h + 14, lit(mix(c, '#1b2340', 0.35), far));
          if (rand(i + 5) > 0.6) box(x + (w >> 1), y - 5, 1, 5, lit('#4b5872', far));
          for (let wy = y + 3; wy < 80; wy += 4) for (let wx = x + 2; wx < x + w - 3; wx += 3) if (rand(wx * 3.1 + wy * 7 + i) < 0.25 + night * 0.34) box(wx, wy, 1, 2, night > 0.2 ? mix(lit(c, far), LAMP, 0.35 + 0.65 * night) : lit('#dcebf5', far));
        };
        for (let i = 0, x = -4; x < W; i++) { const w = 9 + (rand(i) * 9 | 0); block(x, w, 14 + rand(i + 30) * 26 + 10 * Math.max(0, 1 - Math.abs(x - mid) / 80), '#8ea2bd', 0.46, i); x += w + 1; }
        for (let i = 0, x = -9; x < W; i++) { const w = 12 + (rand(i + 90) * 12 | 0), tall = 14 + rand(i + 130) * 22 + 22 * Math.max(0, 1 - Math.abs(x + 6 - mid) / 70); block(x, w, tall, ['#5f7391', '#7d6f7f', '#4c617f', '#8a7468'][i % 4], 0.08, i + 400); x += w + (rand(i + 8) * 9 | 0); }
        box(0, 84, W, 12, lit('#49525f')); box(0, 84, W, 1, lit('#8d95a0'));
        for (let i = 0; i < W / 26 + 1; i++) { tree(i * 26 + 7, 83, 4, lit('#3f7350')); box(i * 26 + 18, 75, 1, 10, lit('#2a303c')); box(i * 26 + 17, 74, 3, 1, night > 0.2 ? LAMP : lit('#c9ced6')); }
        for (let x = 0; x < W; x += 12) box(x, 90, 6, 1, lit('#c9c3a4'));
      },
      sea() {
        ground((x) => 68 - (x > mid + 30 ? roll(x, 30, 5) * 12 * smooth((x - mid - 30) / 60) : 0) - (x < mid - 70 ? roll(x, 24, 8) * 8 * smooth((mid - 70 - x) / 50) : 0), lit('#6f8a97', 0.4));
        for (let y = 67; y < H; y++) box(0, y, W, 1, mix(mix(low, '#2e6f97', 0.42 + (y - 67) / 60), '#0c1a3c', night * 0.62));
        for (let i = 0; i < W * 1.1; i++) { const y = 68 + rand(i + 800) ** 1.5 * 27; box((rand(i) * (W + 20) + t / 1800 * (0.4 + y / 90)) % (W + 10) - 5, y, 2 + ((y - 66) / 7 | 0), 1, mix(low, night > 0.5 ? '#33538a' : '#ffffff', 0.28)); }
        if (light !== null) for (let y = 67; y < H; y++) { const w = 1 + rand(y * 3 + (t / 700 | 0)) * (2 + (y - 66) / 3); if (rand(y * 5 + (t / 900 | 0)) > 0.25) box(light - w + (rand(y + (t / 800 | 0)) - 0.5) * 5, y, w * 2 | 0 || 1, 1, night > 0.5 ? '#cfd6ea' : '#fff0c4'); }
        const boat = ((t / 900) % (W + 60)) - 30, bob = Math.sin(t / 1100) > 0 ? 1 : 0;
        for (let j = 0; j < 13; j++) { box(boat + 1, 63 + j + bob, 1 + (j * 0.55 | 0), 1, lit('#fbf6ea')); if (j > 3) box(boat - (j * 0.34 | 0), 63 + j + bob, j * 0.34 | 0, 1, lit('#e2684a')); }
        box(boat - 6, 77 + bob, 15, 1, lit('#7b4a30')); box(boat - 5, 78 + bob, 12, 1, lit('#5b3423'));
        const lx = mid + Math.min(96, (W >> 1) - 20);
        for (let x = lx - 26; x < W; x++) { const y = 82 - Math.round(8 * smooth((x - lx + 26) / 20) + roll(x, 6, 4) * 3); box(x, y, 1, H - y, lit('#64594f')); box(x, y, 1, 2, lit('#6d9360')); }
        for (let j = 0; j < 27; j++) box(lx - 2 - (j / 9 | 0) * 0.5, 45 + j, 5 + (j / 13 | 0), 1, lit((j / 6 | 0) % 2 ? '#d4503f' : '#f7f1e4'));
        box(lx - 3, 44, 7, 1, lit('#2c3342')); box(lx - 1, 40, 3, 4, night > 0.2 ? '#fff0b8' : lit('#b9cbd6')); box(lx - 2, 39, 5, 1, lit('#c0402f'));
        if (night > 0.2) { const turn = Math.cos(t / 2600); g.globalAlpha = 0.17 * night; for (let i = 3; i < 90; i++) { const w = 1 + i * 0.13; box(lx + i * Math.sign(turn) * Math.abs(turn), 42 - w / 2, 1, w, '#fff0b8'); } g.globalAlpha = 1; }
      },
      fields() {
        ground((x) => 65 - roll(x, 40, 2) * 6, lit('#7f9a86', 0.36));
        for (let i = 0; i < W / 7; i++) if (rand(i + 60) > 0.35) tree(i * 7 + rand(i) * 5, 66, 2 + (rand(i + 4) * 3 | 0), lit('#5c8a63', 0.22));
        ground((x) => 69 + roll(x, 60, 12) * 2, lit('#d6ae55'));
        for (let i = -40; i < 40; i++) for (let y = 71; y < H; y++) box(mid + i * (3 + (y - 66) * 0.52), y, 1 + ((y - 66) / 10 | 0), 1, lit(i % 2 ? '#b98a3b' : '#ecca78'));
        const bx = mid - 46;
        box(bx, 58, 18, 13, lit('#ad3a2f')); for (let j = 0; j < 7; j++) box(bx - 1 + j, 57 - j, 20 - j * 2, 1, lit(j > 3 ? '#54404a' : '#6b5058')); box(bx + 6, 64, 6, 7, lit('#5c2420')); box(bx + 7, 54, 4, 3, night > 0.25 ? LAMP : lit('#f5ead6')); box(bx + 21, 51, 6, 20, lit('#d3dade')); box(bx + 25, 51, 2, 20, lit('#98a5b0')); box(bx + 22, 49, 4, 2, lit('#6d7c8c'));
        house(mid + 52, 71, '#f3ead8', '#5b6b80', 3); tree(mid + 66, 68, 6, lit('#4a7d4e')); tree(mid + 44, 69, 4, lit('#568b55'));
        for (let i = 0; i < W / 3; i++) { const x = i * 3 + rand(i) * 2, h = 5 + rand(i + 50) * 7 | 0; box(x, H - h, 1, h, lit('#5f8f4a')); if (rand(i + 80) > 0.72) box(x - 1, H - h - 1, 3, 2, lit(['#f2c230', '#e2574c', '#f6f0e2'][i % 3])); }
      },
      desert() {
        ground((x) => 64 - roll(x, 34, 6) * 5, lit('#b98a8d', 0.42));
        const mesa = (x, w, h, far) => { for (let j = 0; j < h + 12; j++) { const slope = j > h * 0.5 ? (j - h * 0.5) * 0.9 : 0, c = (j / 4 | 0) % 2 ? '#c06a45' : '#a95638'; box(x - slope, 72 - h + j, w + slope * 2 | 0, 1, lit(c, far)); box(x + w * 0.66 + slope * 0.5, 72 - h + j, w * 0.34 + slope * 0.5 | 0, 1, lit(mix(c, '#5c2c30', 0.36), far)); } };
        mesa(mid - 100, 38, 24, 0.24); mesa(mid + 46, 26, 31, 0.16); mesa(mid + 82, 11, 22, 0.16); mesa(mid - 34, 13, 16, 0.3);
        ground((x) => 75 - roll(x, 50, 14) * 5, lit('#dc9c63')); ground((x) => 85 - roll(x, 44, 24) * 6, lit('#e8b277'));
        const cactus = (x, y, h) => { const c = lit('#3f7d57'), s = lit('#2c5f45'); box(x, y - h, 3, h, c); box(x + 2, y - h, 1, h, s); box(x - 4, y - h * 0.6, 4, 2, c); box(x - 4, y - h * 0.85, 2, h * 0.27 | 0, c); box(x + 3, y - h * 0.46, 4, 2, c); box(x + 5, y - h * 0.75, 2, h * 0.3 | 0, s); };
        cactus(mid - 62, 90, 24); cactus(mid + 22, 84, 13); cactus(mid + 112, 92, 28); cactus(mid - 128, 85, 15);
        for (let i = 0; i < W / 11; i++) { const x = rand(i + 31) * W, y = 84 + rand(i + 77) * 11; box(x, y, 3, 1, lit('#7f8f56')); box(x + 1, y - 1, 1, 1, lit('#a3ac6a')); }
      },
      hills() {
        ground((x) => 64 - roll(x, 44, 9) * 12, lit('#83a48f', 0.4)); ground((x) => 73 - roll(x, 52, 19) * 13, lit('#6d9f68', 0.18));
        const near = (x) => 84 - roll(x, 60, 28) * 13;
        for (let i = 0; i < W / 9; i++) if (rand(i + 14) > 0.4) tree(i * 9 + 3, 72 - roll(i * 9 + 3, 52, 19) * 13, 3 + (rand(i) * 2 | 0), lit('#4b8056', 0.12));
        ground(near, lit('#5c9450'));
        for (let i = 0; i < W / 34; i++) { const x = i * 34 + 6 + (rand(i + 2) * 14 | 0), y = Math.round(Math.max(near(x), near(x + 8))); house(x, y + 1, ['#f4ead7', '#e9c9a8', '#dfe5e6', '#f0d9c8'][i % 4], ['#b5523c', '#56697f', '#8a4a3a'][i % 3], i + 9); if (i % 3 === 0) for (let j = 0; j < 6; j++) { g.globalAlpha = 0.5 - j * 0.07; box(x + 7 + Math.round(Math.sin(t / 1300 + j) + j * 0.7), y - 11 - j * 2, 2, 1, mix(low, '#ffffff', 0.5)); } g.globalAlpha = 1; }
        ground((x) => 92 - roll(x, 30, 44) * 3, lit('#44773f'));
        for (let i = 0; i < W / 22; i++) if (rand(i + 41) > 0.25) tree(i * 22 + 12, 90, 6 + (rand(i + 6) * 3 | 0), lit('#35663f'));
      },
    };
    (scenes[body.dataset.view] ?? scenes.hills)();

    // The first rows thin out, so the sky starts softly
    for (let y = 0; y < 24; y++) for (let x = 0; x < W; x++) if (rand(x * 1.7 + y * 31.3) > smooth(y / 24)) g.clearRect(x, y, 1, 1);
  }

  // Press the view and a whole day goes by, then it's now again
  let run = null, last = -1e9;
  doc.addEventListener('click', (e) => { if (e.target.closest?.('.view')) run ??= { from: null, step: still ? 6 : 0 }; });
  const DAY = 9000;
  function frame(now) {
    const canvas = doc.querySelector('.view');
    if (canvas) {
      let hour = hourThere();
      if (run && !still) {
        run.from ??= now;
        const p = (now - run.from) / DAY;
        if (p >= 1) run = null; else hour = (hour + 24 * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)) % 24;
      }
      if (run && still) { hour = (hour + run.step) % 24; run = null; paint(canvas, hour, 0); setTimeout(() => paint(canvas, hourThere(), 0), 4000); last = now + 4000; }
      else if (now - last > (run ? 30 : still ? 30000 : 120)) { last = now; paint(canvas, hour, still ? 0 : now); }
    }
    win.requestAnimationFrame(frame);
  }
  clock();
  setInterval(clock, 5000);
  win.requestAnimationFrame(frame);
  return { repaint: () => { last = -1e9; clock(); } };
}
