// ─── What lives along the drive from Boston to Seattle, and what answers a tap ───
//
// road-signs.js draws the road and calls these. Every one gets the scene: { W, t (place, 0 Boston to 124
// Seattle), s (the film's clock), clock (seconds, which keep going while the drive is paused), p (light),
// rest (0 to 1 overnight), hold (0 to 1 while bison cross), P, T, car (the wagon's middle column), sx, vx }.
//
// The wagon flashes its lights and Mubbie waves. In Yellowstone a bull, cows and a calf cross in front of it.
// Along the way: birds scatter and come back, boats come about, turbines spin up, the falls are lit, towers
// light floor by floor, Old Faithful goes off, an osprey fishes, and a tree lets a bird out. What is there is
// worked out from the place and the film's clock, so a still frame repeats; only what a tap started is kept.
import { INK, LAMP, PEARL, alpha, clamp, h, mix, pens, smooth } from './pixels.js';
import { iceTop, thinned } from './drive-seasons.js';

// The same numbers road-signs.js lays the land out with
const M = 32, N = 67, ROAD = 86, RATE = 1.35, TAU = Math.PI * 2;
const STOPS = [0, 14, 24, 35, 44, 66, 74, 85, 96, 105, 112, 124];
const WATER = [[-10, 4.9], [11.3, 16.9], [18.4, 29.3], [29.9, 40.3], [41.3, 46.85], [58.7, 60.5], [102.4, 107.1], [107.4, 115.9], [116.6, 117.9], [118.7, 120], [120.1, 135]];
const range = (t, a, z, w = 1) => smooth((t - a) / w) * smooth((z - t) / w);
const bank = (y) => Math.round((y - 83) * 1.18 + Math.sin(y * .48) * 7 + h(y) * 5);
const wet = (x, y) => WATER.some(([a, z]) => x > -Math.round(z * M) + bank(y) && x < -Math.round(a * M) - bank(y));
const frozen = (x, y) => WATER.some(([a, z]) => a <= 116 && x >= -Math.round(z * M) && x < -Math.round(a * M) && y >= iceTop(x, -Math.round(z * M), -Math.round(a * M)));
const hero = (t) => Math.min(...STOPS.map((v) => Math.abs(t - v)));
const forest = (t) => range(t, 2, 12) + range(t, 16, 21) + range(t, 39, 47) + range(t, 69, 77) + range(t, 90, 115) + range(t, 118, 122);
const FARMS = [7.4, 10, 50.1, 55.4, 61.9, 90.2, 101], BOATS = [1.3, 22.4, 25, 33.6, 36.8, 111.2, 112.9, 122.7, 125.3];
const MILLS = [49.8, 50.8, 51.9, 52.6, 54.1, 54.7], FLOCKS = [0, 8, 24, 44, 57, 66, 80, 93, 112, 124], LAMPS = [0, 24, 35, 105, 124];
// The towers of Chicago and Seattle as road-signs.js stacks them: left edge, width, height. Then which stand together
const TOWERS = { 35: [[-45, 17, 48], [-42, 13, 61], [-33, 7, 40], [-8, 10, 39], [-6, 8, 49], [-4, 5, 53], [42, 14, 46], [16, 7, 43], [20, 9, 36], [29, 7, 30]], 124: [[-40, 12, 45], [-30, 9, 36], [-53, 10, 35], [-12, 9, 37], [0, 10, 34]] };
const BLOCKS = { 35: [[0, 1, 2], [3, 4, 5], [6], [7, 8, 9]], 124: [[0, 1, 2], [3, 4]] };
const MASTS = { 35: [[[-40, 10], [-33, 10]], [[-2, 22]], [[44, 27], [53, 27]], []], 124: [[], []] };
// An osprey or an eagle from in front, wings up and down, and folded to dive
const RAPTOR = { up: ['d.........d', '.dd.....dd.', '...wwhww...', '....wtw....'], down: ['...wwhww...', '.ddwwtwwdd.', 'd.........d'], stoop: ['.h.', 'dwd', 'dwd', 'dwd', '.t.'] };

// ── Bison, drawn facing right ──
// Column by column from the tail: the row of the back and the row of the belly. The hump stands over the forelegs
// deno-fmt-ignore
const KIND = {
  bull: { top: [10, 8, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4, 5, 7, 9], low: [12, 14, 15, 16, 16, 16, 16, 16, 15, 14, 14, 14, 14, 14, 15, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 16, 15, 14, 13, 11],
    cape: 11, tall: 27, hind: 5, fore: 20, step: 4, thick: [3, 4], thin: 2, tail: 7, at: [23, 6], faceAt: [21, 5],
    side: ['...mmmmm....', '..mmMMMMM...', '.mMMMNMMMM..', 'MMMMNNMMMMM.', 'MMMNNMMMeMM.', 'MMMMMMMMMMMM', 'MMMMMMMMMMMM', '.MMMMMMMMMnn', '.KMMMMMMMnnn', '.KKMMMMMMnnK', '..KKKMMMM...', '..KKKK......', '...KKK......', '....K.......'],
    face: ['N...........N', 'N..MMMMMMM..N', 'NN.MMMMMMM.NN', '.NNMMMMMMMNN.', '..MMMMMMMMM..', '..MeMMMMMeM..', '..MMMMMMMMM..', '...MMMMMMM...', '...MMnnnMM...', '...MMnnnMM...', '....KKKKK....', '.....KKK.....', '......K......'] },
  cow: { top: [8, 6, 5, 5, 4, 4, 4, 4, 3, 3, 3, 2, 2, 1, 1, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5, 7], low: [10, 12, 13, 14, 14, 14, 14, 13, 12, 12, 12, 12, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 13, 12, 11, 9],
    cape: 11, tall: 23, hind: 4, fore: 17, step: 3.5, thick: [2, 3], thin: 2, tail: 6, at: [20, 5], faceAt: [19, 5],
    side: ['...mmmm...', '.mmMNMMM..', 'MMMNNMMMM.', 'MMMNMMeMM.', 'MMMMMMMMMM', 'MMMMMMMMnn', '.MMMMMMMnn', '.KMMMMMMnK', '..KKKM....', '...KK.....'],
    face: ['N.........N', 'NN.MMMMM.NN', '.NMMMMMMMN.', '..MMMMMMM..', '..eMMMMMe..', '..MMMMMMM..', '...MMnMM...', '...MnnnM...', '....KKK....', '.....K.....'] },
  calf: { top: [4, 3, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 2, 3], low: [6, 7, 8, 8, 8, 7, 7, 7, 7, 8, 8, 8, 7, 6],
    cape: 99, tall: 14, hind: 2, fore: 10, step: 2.5, thick: [2, 2], thin: 1, tail: 4, at: [11, -1], nose: [7, 6],
    side: ['.KM...', 'MMMM..', 'MMeMM.', 'MMMMMn', '.MMMn.', '..M...'] },
};
// Where the coat is lit, mid or in shade, kept as runs of one tone so a bison is a few dozen squares
for (const K of Object.values(KIND)) {
  const runs = (rows, tone) => rows.flatMap((row, j) => { const out = []; for (let i = 0; i < row.length; i++) { const c = tone(i, j), last = out.at(-1); if (c === null) continue; if (last && last[3] === c && last[0] + last[2] === i) last[2]++; else out.push([i, j, 1, c]); } return out; });
  K.wide = K.top.length; K.stride = 2 * K.step / .65;
  K.coat = runs(Array.from({ length: 19 }, () => K.top), (i, j) => {
    if (j < K.top[i] || j > K.low[i]) return null;
    const wool = i >= K.cape + j * .3, n = h(i * 7 + j * 13 + K.wide);
    return (wool ? 3 : 0) + (j - K.top[i] < 2 ? (wool && n > .7 ? 1 : 0) : K.low[i] - j < 2 || i < 1 ? 2 : wool ? (n > .8 ? 2 : 1) : n > .9 ? 0 : 1);
  });
  for (const k of ['side', 'face']) if (K[k]) K[k] = runs(K[k], (i, j) => (K[k][j][i] === '.' ? null : K[k][j][i]));
}
// In seconds from the moment the wagon stops: when each reaches the road, and how far to the side of the bull's
// way it keeps, in columns. On a wide picture they spread out (wide), on a phone they keep to the little road
// there is ahead (tight). The calf comes last, stops in the road, and then trots after its mother
const PACE = 13, HERD = [
  { kind: 'bull', lead: -.4, wide: 0, tight: 0, from: 105 },
  { kind: 'cow', lead: .9, wide: -50, tight: -6, from: 104 },
  { kind: 'cow', lead: 2.2, wide: -22, tight: 0, from: 105 },
  { kind: 'calf', lead: 4, wide: -30, tight: -4, from: 107, low: 2, wait: [16, 6.8, 26, 99] },
  { kind: 'cow', lead: 1.9, wide: -118, tight: -118, from: 104 },
];
function along(q, tau, room) {
  let d = (tau - q.lead) * PACE, still = 0, trot = 0, rest = -1;
  if (q.wait) {
    const [at, till, fast, far] = q.wait, t0 = q.lead + at / PACE, t1 = till + (far - at) / fast;
    if (tau > t0) {
      rest = tau - t0;
      d = tau < till ? at : tau < t1 ? at + (tau - till) * fast : far + (tau - t1) * PACE;
      still = smooth((tau - t0) / .35) * (1 - smooth((tau - till + .2) / .2));
      trot = far > at ? smooth((tau - till) / .12) * smooth((t1 - tau) / .25) : 0;
    }
  }
  const off = q.tight + (q.wide - q.tight) * room, low = q.low ?? 0, [from, to] = d < 0 ? [[-330, q.from], [-88, 107 + low]] : [[-88, 107 + low], [-32, 158 + low]], len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { x: off - 88 + (to[0] - from[0]) / len * d, y: 107 + low + (to[1] - from[1]) / len * d, walk: d, still, trot, rest };
}
const limb = (box, x0, y0, x1, y1, w, c) => { const n = Math.max(1, Math.round(y1 - y0)); for (let k = 0; k <= n; k++) box(Math.round(x0 + (x1 - x0) * k / n - (w - 1) / 2), Math.round(y0) + k, w, 1, c); };
// q: where its feet are (x in the middle), how far it has walked, and how it holds itself
function bison(pen, K, tone, q) {
  const { box, line } = pen, ph = q.walk / K.stride, go = 1 - q.still, trot = q.trot, gy = Math.round(q.y);
  const bounce = Math.abs(Math.sin(ph * TAU)) * 1.7 * trot, air = Math.round(q.hop + bounce * .5);
  // The forequarters sink a pixel as each front foot takes the weight, and the head nods with it
  const sink = go > .5 && !trot && Math.sin(ph * 2 * TAU + 1) > .72 ? 1 : 0, nod = go > .5 && !trot && Math.sin(ph * 2 * TAU + 2.4) > .2 ? 1 : 0;
  const ox = Math.round(q.x) - (K.wide >> 1), oy = gy - K.tall - Math.round(q.hop + bounce) + sink;
  // A foot stays where it was put down while the body passes over it, then swings forward. Walking, each lands in turn
  const leg = (hx, off, fore, far) => {
    const p = (((ph + off) % 1) + 1) % 1, share = trot > .5 ? .5 : .65, on = p < share, u = on ? p / share : (p - share) / (1 - share);
    const fx = hx + K.step * go * (1 + .5 * trot) * (on ? 1 - 2 * u : 2 * smooth(u) - 1), up = on ? 0 : Math.sin(u * Math.PI) * go, hy = oy + K.low[hx - (far ? 2 : 0)] - 2, fy = gy - air - up * (2 + trot);
    const kx = (hx + fx) / 2 + (fore ? 1.3 * up : -1 - up), ky = hy + (fy - hy) * (fore ? .55 : .5) - up, c = far ? tone.far : fore ? tone.fore : tone.hind;
    limb(box, ox + hx, hy, ox + kx, ky, K.thick[+fore], c); limb(box, ox + kx, ky, ox + fx, fy - 1, K.thin, far ? tone.far : tone.shin);
    box(ox + Math.round(fx - (K.thin - 1) / 2), Math.round(fy), K.thin, 1, tone.hoof);
  };
  const gait = trot > .5 ? [0, .5, .5, 0] : [0, .25, .5, .75];
  if (gy > 108 && gy < 129) box(ox + 1, gy, K.wide + 3, 1, tone.shadow);
  leg(K.hind + 3, gait[2], false, true); leg(K.fore + 3, gait[3], true, true);
  // The tail hangs and swings a little, and goes up when something is the matter
  const tx = ox, ty = oy + K.top[0] + 1, up = q.tail, sway = Math.round(Math.sin(ph * TAU) * go);
  const ex = tx - 1 - Math.round(2 * up) + sway * (1 - up), ey = ty + Math.round(K.tail * (1 - 1.7 * up));
  line(tx, ty, tx - 1 - Math.round(up), ty + Math.round(K.tail * .5 * (1 - 2 * up)), tone.coat[2]); line(tx - 1 - Math.round(up), ty + Math.round(K.tail * .5 * (1 - 2 * up)), ex, ey, tone.coat[2]);
  box(ex, ey - (up > .5 ? 1 : 0), 1, 2, tone.hoof);
  for (const [i, j, w, c] of K.coat) box(ox + i, oy + j, w, 1, tone.coat[c]);
  if (tone.frost) for (let i = 2; i < K.wide - 2; i++) if (h(i * 3 + K.wide) > .42) box(ox + i, oy + K.top[i], 1, 1, tone.frost);
  leg(K.hind, gait[0], false, false); leg(K.fore, gait[1], true, false);
  const face = q.front && K.face, [ax, ay] = face ? K.faceAt : K.at, hx = ox + ax, hy = oy + ay + (face ? 0 : nod) - Math.round(q.lift);
  for (const [i, j, w, c] of face ? K.face : K.side) box(hx + i, hy + j, w, 1, tone[c]);
  if (tone.frost) for (let i = 3; i < 8; i += 2) box(hx + i, hy, 1, 1, tone.frost);
  // Where its breath leaves it
  const [nx, ny] = face ? [6, 9] : K.nose ?? [K.side.at(-1)[0] + 8, 7];
  return [hx + nx, hy + ny];
}

export function createDriveLife({ date, season } = {}) {
  const month = (date ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' })).slice(5, 7) - 1, cold = season?.kind === 'winter', warm = month > 3 && month < 9;
  let now = 0, flash = -9, steam = 0, herd = [], flights = [], stars = [], jumps = [], falls = [];
  // What a tap started. Each eases in while it's held and out after, so a second tap carries on from where it is
  const levers = new Map(), spins = new Map(), tacks = new Map();
  function pull(key, hold, rise = .3, fall = .5) {
    let q = levers.get(key);
    if (!q) levers.set(key, q = { k: 0, at: now });
    return Object.assign(q, { until: now + hold, rise, fall });
  }
  const on = (key) => smooth(levers.get(key)?.k ?? 0), since = (key) => now - (levers.get(key)?.at ?? now);
  const reset = () => { for (const q of [levers, spins, tacks]) q.clear(); flash = -9; herd = []; flights = []; stars = []; jumps = []; falls = []; };
  const act = { arm: 0, swing: 0, flash: 0, brake: 0 };

  // Seconds since the wagon stopped for the bison. Before that, how long until it does, from how far it has to go
  const crossing = (S) => { const d = 96 - S.t; return S.hold ? S.hold * 10 : d >= 0 ? -(d > .57 ? (d - .57) / 1.139 + 1 : Math.sqrt(d / .57)) / RATE : 99; };
  function gather(S) {
    const tau = crossing(S);
    herd = [];
    if (tau < -2.2 || tau > 11) return;
    const heed = levers.get('heed'), poked = (i) => levers.get('bison' + i);
    HERD.forEach((q, i) => {
      const at = along(q, tau, clamp((S.car - 101) / 100)), K = KIND[q.kind], k = on('bison' + i), a = poked(i) ? now - poked(i).at : 0;
      // Before the wagon stops the land is still sliding past, the road faster than the verge
      const x = S.car + at.x + (S.t - 96) * (N + (ROAD - N) * smooth((at.y - 106) / 4));
      if (x < -30 || x > S.W + 30 || at.y - K.tall > 128) return;
      herd.push({ ...at, i, K, x, kind: q.kind, front: k > .4, lift: q.kind === 'calf' ? 2 * at.still : 0,
        tail: q.kind === 'calf' ? Math.max(at.trot, k) : k * (q.kind === 'cow' ? .5 + .5 * Math.sin(a * 11) : 1), hop: q.kind === 'calf' && k ? 4 * Math.abs(Math.sin(a * 6.4)) * k : 0 });
    });
    // The wagon's lights make one of them look up: the nearest grown one still on the road
    const near = heed && herd.filter((q) => q.kind !== 'calf' && q.y < 127).sort((a, b) => b.x - a.x)[0];
    if (near) near.lift = Math.max(near.lift, 3 * smooth(heed.k));
    herd.sort((a, b) => a.y - b.y);
  }
  function drove(g, S, ahead) {
    const { T, W } = S, pen = pens(g);
    if (!herd.length) return;
    const t = (c) => T(c), grown = { coat: ['#8c5e3f', '#6e4632', '#523328', '#644131', '#452b26', '#2e1c1e'].map(t), M: T('#2f1d1f'), m: T('#4b3029'), K: T('#1c1216'), N: T('#e9dcb6'), n: T('#5d4640'), e: T('#a58e78'), far: T('#2a1a1c'), fore: T('#2e1c1e'), hind: T('#523328'), shin: T('#3a2522'), hoof: T('#17100f'), shadow: alpha(INK, .3), frost: cold ? T('#eef3f8') : null };
    const red = cold ? ['#96684a', '#77503a', '#573a2c'] : ['#dc9150', '#bd6d34', '#8f4c28'], young = { ...grown, coat: [...red, ...red].map(t), M: T(red[1]), K: T(red[2]), n: T('#3a2420'), e: T('#2a1a18'), far: T(mix(red[2], INK, .3)), fore: T(red[2]), hind: T(red[2]), shin: T(red[2]) };
    for (const q of herd) {
      if ((q.y > 120) !== ahead) continue;
      // On the verge its feet are in the grass
      const deep = q.y < 109;
      if (deep) { g.save(); g.beginPath(); g.rect(0, 0, W, Math.round(q.y) - 1); g.clip(); }
      const [bx, by] = bison(pen, q.K, q.kind === 'calf' ? young : grown, q);
      if (deep) g.restore();
      if (cold && q.kind !== 'calf' && !q.front) { const a = (S.s / RATE + q.i * .9) % 2.6; if (a < 1) pen.disc(bx + a * 5, by - a * 2, Math.round(1 + a * 2), alpha(T('#f4f7fa'), .4 * (1 - a))); }
      // The calf lets out one small breath while it stands in the road
      if (cold && q.kind === 'calf') { const a = (q.rest - .3) / 1.1; if (a > 0 && a < 1) pen.disc(bx + a * 5, by + Math.round(q.hop) - a, a < .3 ? 1 : 2, alpha(T('#f4f7fa'), .8 * (1 - a))); }
    }
  }

  // The near trees, found the way verge() in road-signs.js plants them. x and y are on the verge's own strip
  function treeAt(wx, y) {
    let best = null;
    const see = (x, size, fir) => {
      const top = fir ? 107 - size : 107 - size * 2.3, half = fir ? 3 + (y - top) * .26 : size * 1.2;
      if (size >= (fir ? 16 : 5) && y >= top - 2 && y <= (fir ? 105 : 107 - size * .4) && Math.abs(wx - x) <= Math.max(11, half) && (!best || size > best.size)) best = { x, size, fir, top };
    };
    for (let x = Math.round((wx - 39) / 13) * 13; x <= wx + 39; x += 13) {
      const t = -x / N, deep = hero(t), wood = forest(t), size = Math.round(9 + smooth((deep - 1) / 1.3) * wood * 63 * h(x * 9));
      if (deep > 1.24 && wood > .12 && h(x + 2) > .23 && !(t < 39 && thinned(season, t, Math.round(size * .38), x + 15500))) see(x, t < 39 ? Math.round(size * .38) : size, t >= 39);
    }
    for (const v of STOPS) if (v !== 66 && v !== 85) for (const side of [-1, 1]) for (let j = 0; j < 10; j++) {
      const x = -Math.round(v * N) + side * (101 + Math.round(h(v) * 33)) + side * j * 5, fir = v > 40 && v < 124;
      if (Math.abs(x - wx) < 40 && (fir || !thinned(season, -x / N, Math.round(4 + 12 * h(v + j * 4)), j + 200 + v))) see(x, fir ? Math.round(23 + 55 * h(j + v)) : Math.round(4 + 12 * h(v + j * 4)), fir);
    }
    // The pair that frame a town are only there from fall to spring
    if (season && season.kind !== 'summer' && season.kind !== 'bare') for (const v of [0, 24, 35, 124]) if (!(cold && v === 124)) for (const side of [-1, 1]) see(side * 83 - Math.round(v * N), side < 0 ? 23 : 19, false);
    return best;
  }
  // Who lives in a tree depends on where it stands: cardinals and blue jays in the east, bluebirds in the
  // Black Hills and Idaho, ravens in Yellowstone, Steller's jays in the Cascades
  const tenant = (t, n) => (t < 48 ? (h(n) < .6 ? ['#d83a2e', '#8f2420'] : ['#4a86d8', '#eef2f8']) : t < 90 ? ['#58b0ee', '#3f86c8'] : t < 104 ? ['#141a2a', '#2a3144'] : t < 114 ? ['#58b0ee', '#3f86c8'] : ['#2c56a8', '#141a2c']);
  // Snow slides off a branch that's touched. In fall some of the leaves come down, and in spring a few petals
  function shake(S, tree, x, y) {
    const kind = season?.kind, t = -tree.x / N, base = tree.x + (tree.fir ? 15500 : 0);
    if (falls.length > 70) return;
    const snowy = cold && t < 121, petals = kind === 'spring' && !tree.fir && (t < 3 || t > 120), leaves = kind === 'fall' && !tree.fir;
    if (!snowy && !petals && !leaves) return;
    for (let i = 0; i < (snowy ? 22 : 11); i++) {
      const r = h(i * 7 + base + now), wide = tree.fir ? 2 + (y - tree.top) * .24 : tree.size * .7;
      falls.push({ x: snowy ? tree.x + (x < tree.x ? -1 : 1) * wide * (.15 + .85 * h(i * 3 + now)) : tree.x + (h(i * 3 + now) - .5) * 2 * wide, y: y - 3 + 6 * r, at: now + (snowy ? .16 * h(i * 5) : .5 * h(i * 5)), snowy, w: snowy && r > .4 ? 2 : 1,
        c: snowy ? (r > .3 ? '#fffdf8' : '#bdcfdf') : petals ? '#ffe0ef' : ['#ffbd28', '#f77321', '#d73519'][i % 3], n: i });
    }
  }
  // A small bird seen from the side, wings up, level or down
  function bird(box, x, y, way, wing, [body, dark]) {
    x = Math.round(x); y = Math.round(y);
    box(x - 2, y, 4, 1, body); box(x + (way > 0 ? 1 : -2), y, 1, 1, dark);
    if (wing === 1) box(x - 1, y - 1, 2, 1, dark);
    else { const d = wing ? 1 : -1; box(x - (way > 0 ? 1 : 0), y + d, 2, 1, dark); box(x - way, y + 2 * d, 1, 1, dark); }
  }
  // A bird far off, from in front: a body and two wings
  function far(box, x, y, upbeat, c, wide = 2) { x = Math.round(x); y = Math.round(y); box(x, y, 1, 1, c); box(x - wide, y - (upbeat ? 1 : -1), wide, 1, c); box(x + 1, y - (upbeat ? 1 : -1), wide, 1, c); }

  return {
    scene: null,
    // How the wagon is to be drawn: wagon() in road-signs.js reads it
    wagon: act,
    // Somewhere else on the road, or from the start: nothing carries over
    reset,
    // Behind the clouds and the land
    sky(g, S) {
      now = S.clock;
      const { P, t } = S, { dot } = pens(g), wave = levers.get('wave'), a = now - flash, blink = (v) => smooth(v / .04) * smooth((.15 - v) / .07);
      // First, how the wagon is, since the wet road shows its lights before it is drawn
      // A wave ends before the memorial at Little Bighorn
      const quiet = smooth((Math.abs(t - 85) - 2.7) / .5);
      act.arm = on('wave') * quiet; act.swing = wave ? Math.sin((now - wave.at) * 9.6) : 0;
      act.flash = a < .5 ? Math.max(blink(a), blink(a - .27)) * quiet : 0;
      // Its brake lights stay on while it waits for the bison
      act.brake = S.hold ? 1 - smooth((S.hold - .93) / .05) : t < 96 ? smooth((t - 95.45) / .2) : 0;
      // A star that's touched falls
      for (const q of stars) {
        const a = (now - q.at) / .8, e = 1 - (1 - clamp(a)) ** 2;
        for (let i = 0; i < 14; i++) { const f = e - i * .018; if (f > 0 && a < 1.25) dot(q.x - 74 * f * q.way, q.y + 30 * f, alpha(PEARL, P.night * (1 - i / 14) * (1 - smooth((a - .7) / .5)))); }
      }
    },
    // After the land's middle strip, before the lamps and the road
    country(g, S) {
      now = S.clock;
      const { W, t, P, T } = S, s = S.s / RATE, { box, dot, line, disc, glow } = pens(g), X = S.sx(0), at = (v) => X - Math.round(v * M), white = T('#fffaf0');
      // Furrows open up as they approach the verge: wheat in summer, shoots in spring, stubble after the harvest
      const crop = { winter: null, spring: ['#8fb85a', '#5f8f45', '#b9d67a'], fall: ['#d6c08a', '#9a7a45', '#e8d9a8'], bare: ['#a88f5f', '#7a6238', '#c4ae7c'], summer: ['#ecc15a', '#b08135', '#fff3a3'] }[season?.kind ?? 'summer'];
      for (const [a, z] of [[47.1, 55.7], [60.6, 63.5], [115.95, 116.6]]) {
        const left = at(z), right = at(a);
        if (right < 0 || left > W) continue;
        for (let y = 92; y < 106; y++) {
          const v = (y - 92) / 14, step = 9 + v * 18;
          for (let i = -30; i <= 30; i++) {
            const x = Math.round(W / 2 + ((t - a) * M / 9 + i) * step);
            if (x < left || x + step > right || x < -35 || x > W) continue;
            if (!crop) { if (h(i * 7 + y * 3) > .55) dot(x + step * .2, y, T('#a8946a')); continue; }
            box(x, y, step * .6, 1, T(crop[0])); box(x, y, step * .15, 1, T(crop[1]));
            if (i % 3 === 1) dot(x + step * .24, y, T(crop[2]));
          }
        }
      }
      // The Red Line over the Longfellow Bridge. Touched, the third rail arcs under the first car
      if (t < 6) {
        const x = at(0) - 13 - Math.round(7 * s), a = since('arc'), arc = levers.has('arc') && (a < .09 || (a > .2 && a < .32));
        for (let i = 0; i < 4; i++) { const k = x + 12 * i; box(k, 70, 11, 5, white); box(k, 73, 11, 2, T('#bd3135')); for (let j = 1; j < 10; j += 3) box(k + j, 71, 2, 2, LAMP); }
        if (arc) { glow(x + 2, 75, 9, '#bfe6ff', .9); box(x + 1, 75, 3, 1, '#ffffff'); dot(x + 4 + h(a * 90) * 4, 76, '#bfe6ff'); dot(x - 1, 74, '#bfe6ff'); }
      }
      // Sailboats on the Charles, the lakes and the Sound. One that's touched comes about: the sails empty, cross and fill
      for (const q of BOATS) {
        const x = at(q) + Math.round(4 * Math.sin(s * .4 + q)), y = 94 + Math.round(1.3 * Math.sin(q + s)), tack = tacks.get(q);
        if (x < -10 || x > W + 10 || (cold && q < 120)) continue;
        const f = tack ? tack.from + (tack.to - tack.from) * smooth((now - tack.at) / 1.3) : 1, side = f < 0 ? -1 : 1, full = Math.abs(f);
        for (let j = 0; j < 10; j++) {
          const main = Math.ceil(j * .54 * full), jib = Math.ceil(j * .4 * full), luff = full < .5 && j > 2 ? Math.round(Math.sin(now * 14 + j)) : 0;
          box(side > 0 ? x + 1 + luff : x - main + luff, y - 10 + j, j ? Math.max(1, main) : main, 1, white);
          if (jib) box(side > 0 ? x - jib : x + 1, y - 10 + j, jib, 1, T('#eddaba'));
        }
        box(x - 5 + Math.round(f), y, 11, 1, INK); box(x - 4 + Math.round(f), y + 1, 8, 1, T('#bd4736'));
        if (P.lamps > .23) dot(x, y - 11, PEARL);
        for (let j = 0; j < 3; j++) box(x - 2 + 2 * Math.sin(j + s * 2), y + 2 + j * 2, 4 - j, 1, alpha(white, .52));
        if (full < .8) for (let j = 0; j < 3; j++) box(x - 6 + j * 5 + side * 2, y + 2, 3, 1, alpha(white, .6 * (1 - full)));
      }
      // Old Faithful is going as you arrive, then drops back to a wisp of steam until it's touched. Grand Prismatic
      // steams beside it, and more when it's touched. In the cold both steam harder
      if (Math.abs(t - 96) < 8) {
        const x = at(96) - 12, puff = '#fffaf0', tau = S.hold * 10, due = S.hold ? 1 - smooth((tau - 1) / 2.8) : t <= 96 ? smooth((t - 92.6) / 1.4) : 0;
        const up = Math.max(due, on('geyser')), time = s + steam, tall = Math.round(4 + 42 * up + (1 + 4 * up) * Math.sin(time * 2.2 + .9)), fog = cold ? 1.5 : 1;
        for (let y = 0; y < tall; y++) {
          const k = y / tall, w = 1.6 + (1 + 3.6 * up) * k ** 1.5, lean = 5 * k * k * up;
          for (let i = -Math.ceil(w); i <= w; i++) if (h(i * 17 + Math.floor(y - time * 34) * 5) > .2 + .45 * k * (Math.abs(i) / w)) box(x + i + lean, 83 - y, 1, 1, mix(T(i < 0 ? '#ffffff' : '#dfe9ef'), puff, .35));
        }
        for (let i = 0; i < 12 + 42 * up; i++) {
          const f = (time * .2 + h(i * 7)) % 1;
          disc(x + 5 * up + (h(7 * i + 3) - .5) * (6 + 4 * up + 12 * f) + f * (12 + 18 * up), 82 - tall * (.72 + .4 * h(i * 5)) - f * 17 * fog, Math.round(1 + up + f * (3 + 4 * up) * fog), alpha(puff, (.1 + .07 * up) * fog * Math.sin(f * Math.PI)));
        }
        const more = on('spring');
        for (let i = 0; i < 16 + 30 * more; i++) {
          const f = (time * .16 + h(i * 9)) % 1;
          disc(at(96) - 66 + (h(i * 3) - .5) * 44 + f * (8 + 10 * more), 92 - f * (17 + 14 * more) * fog, Math.round(2 + f * (4 + 3 * more) * fog), alpha(puff, (.13 + .05 * more) * fog * Math.sin(f * Math.PI)));
        }
      }
      // Bison at pasture by the Old Faithful Inn and on the short grass of the Badlands. One that's touched looks up
      const hide = T('#53302b'), mane = T('#321f24'), horn = T('#efe1b3');
      for (const [v, list] of [[96, [[58, 97, -1], [79, 95, 1]]], [66, [[-51, 95, -1], [-24, 96, 1], [45, 94, 1], [67, 96, -1]]]]) {
        if (Math.abs(t - v) > 9) continue;
        for (const [off, y, face] of list) {
          const x = at(v) + off, up = on('graze' + v + off), dip = Math.round(1.5 * Math.sin(s * .68 + off) * (1 - up) - 5 * up), out = Math.round(2 * up);
          box(x - 7, y - 7, 14, 5, hide); disc(x + face * 3, y - 6, 4, mane); box(x - 5, y - 8, 8, 2, hide);
          box(x + face * 7 - 2 + face * out, y - 6 + dip, 5, 5, mane); box(x + face * 9 - 1 + face * out, y - 3 + dip, 3, 2, mane); dot(x + face * 7 + face * out, y - 6 + dip, horn);
          box(x - 5, y - 3, 2, 4, mane); box(x + 4, y - 4, 2, 5, mane);
          line(x - face * 7, y - 7, x - face * (8 + Math.round(2 * up * Math.abs(Math.sin(since('graze' + v + off) * 9)))), y - 3 - Math.round(3 * up), hide);
          box(x - 8, y + 1, 16, 1, alpha(mane, .33));
        }
        if (v === 66 && S.again) { const x = at(66) - 36; box(x - 4, 92, 8, 3, T('#ae5e32')); box(x - 6, 91, 4, 4, T('#86402a')); box(x - 3, 95, 1, 2, hide); box(x + 2, 95, 1, 2, hide); }
      }
      // Niagara is lit in colours after dark, and they change as you watch
      const show = levers.get('falls');
      if (show && Math.abs(t - 14) < 8) {
        const fx = at(14), k = smooth(show.k), a = now - show.at, hues = ['#ff5fa8', '#ffc24a', '#4fd6c8', '#7f8cff'];
        for (let i = -64; i <= 59; i++) {
          if (i > 33 && i < 40) continue;
          const y = Math.round(52 + 4 * Math.sin(i / 34) + h(i) * 2), turn = a / 1.7 + (i + 64) / 150, n = Math.floor(turn);
          box(fx + i, y + 2, 1, 87 - y, alpha(mix(hues[n % 4], hues[(n + 1) % 4], smooth((turn - n) * 2 - .5)), k * (.34 + .3 * h(i * 11))));
        }
      }
      // Wind turbines in Minnesota. A touch is a gust: they spin up and run down
      for (const q of MILLS) {
        const x = at(q), a = 31 + Math.round(h(q * 9) * 21);
        if (x < -30 || x > W + 30) continue;
        box(x, 86 - a, 2, a, white); box(x - 1, 86 - a, 1, a, T('#8a919e'));
        for (let j = 0; j < 3; j++) {
          const f = s * .88 + j * TAU / 3 + q + (spins.get(q)?.turn ?? 0);
          line(x, 86 - a, x + a * .41 * Math.cos(f), 86 - a + a * .41 * Math.sin(f), white);
          line(x + 1, 86 - a, x + a * .21 * Math.cos(f), 86 - a + a * .21 * Math.sin(f), white);
        }
        dot(x, 86 - a, P.lamps > .3 ? '#ff6555' : INK);
      }
      // Birds high up. Touched, they scatter, wheel and close up again
      if (P.night < .35 && P.seen > .75) for (const v of FLOCKS) {
        const x = at(v) + (v === 124 ? -12 : -71) + Math.round(10 * Math.sin(s * .4)), y = 12 + Math.round(h(v * 3) * 15), k = on('flock' + v), a = since('flock' + v);
        for (let i = 0; i < (v % 3 ? 3 : 5); i++) {
          const turn = h(v * 7 + i * 13) * TAU + (1 - k) * 2.2, far = k * (13 + 12 * h(i * 5 + v));
          const z = x + i * 6 + Math.round(far * Math.cos(turn)), j = y + Math.abs(i - 2) * 3 + Math.round(far * (.55 * Math.sin(turn) - .25)), up = Math.sin(k > .02 ? a * 17 + i * 2 : s * 3 + i * 3) > (k > .02 ? 0 : .4) ? 1 : -1;
          dot(z, j, INK); box(z - 2, j - up, 2, 1, INK); box(z + 1, j - up, 2, 1, INK);
        }
      }
      // The tour boat passes below the American Falls before the lights come on
      if (Math.abs(t - 14) < 8 && P.night < .42 && S.s < 17 && !cold) {
        const x = at(14) - 48 + Math.round((S.s - 12) * 3), y = 96 + Math.round(.65 * Math.sin(s * 2));
        g.globalAlpha = smooth((.42 - P.night) / .35);
        box(x - 14, y + 1, 24, 1, alpha(PEARL, .54)); box(x - 10, y, 23, 2, T('#265889'));
        box(x - 11, y - 2, 26, 2, white); box(x - 10, y - 6, 20, 4, white);
        box(x + 1, y - 9, 7, 3, white); box(x + 2, y - 8, 5, 1, INK); box(x - 9, y - 6, 20, 1, T('#235f94'));
        for (let i = -8; i < 11; i += 3) { box(x + i, y - 4, 2, 1, T('#2d6388')); dot(x + i, y - 7, T('#356fd8')); }
        for (let j = 0; j < 4; j++) box(x - 5 + h(j + Math.floor(s * 4)) * 6, y + 2 + j, 6, 1, alpha(white, .4));
        g.globalAlpha = 1;
      }
      // A floatplane over Lake Union on a return trip
      if (S.again && t > 119) {
        const x = at(124) + Math.round((162.5 - S.s) * 12 - 40);
        box(x, 39, 15, 3, white); box(x + 12, 36, 3, 4, T('#d45338')); box(x + 1, 39, 4, 2, INK); box(x + 2, 37, 10, 2, T('#db4926'));
        box(x + 4, 42, 1, 3, INK); box(x + 10, 42, 1, 3, INK); box(x + 1, 44, 13, 1, white);
      }
      // Towers in Chicago and Seattle light floor by floor from the street, their masts blinking, and go dark from the top
      for (const v of [35, 124]) {
        if (Math.abs(t - v) > 7) continue;
        const c = at(v), list = TOWERS[v];
        BLOCKS[v].forEach((group, n) => {
          const q = levers.get('city' + v + n);
          if (!q) return;
          for (const m of group) {
            const [x, w, tall] = list[m];
            for (let j = 86 - tall; j < 74; j += 3) for (let i = c + x + 1; i < c + x + w - 1; i += 3) {
              if (84 - j > q.k * 66 || list.some(([a, b, high], later) => later > m && i + 1 >= c + a && i < c + a + b && j >= 84 - high)) continue;
              box(i, j, 2, 1, h(i * 5 + j) < .75 ? LAMP : '#acf2fa');
            }
            if (v === 35 && m === 6) for (let j = 38; j < 68; j += 10) { line(c + 42, j, c + 55, j + 10, T('#645873')); line(c + 55, j, c + 42, j + 10, T('#645873')); }
          }
          for (const [x, y] of MASTS[v][n]) glow(c + x, y, 6, '#ff5a4a', smooth(q.k) * (.5 + .5 * Math.sin((now - q.at) * 7 + x)));
        });
      }
      // The Space Needle's light goes straight up, as it does on big nights
      const beam = on('needle');
      if (beam > .01 && t > 117) {
        const x = at(124) + 43, high = Math.round(22 * beam);
        for (let y = 0; y < high; y++) { box(x - 1, 21 - y, 3, 1, alpha('#bfe0ff', beam * .2 * (1 - y / 26))); box(x, 21 - y, 1, 1, alpha(PEARL, beam * (.95 - Math.floor(y / 4) * .12))); }
        glow(x, 22, 9, PEARL, .7 * beam);
      }
      // The M over Missoula is lit on big nights
      const lit = levers.get('M');
      if (lit && Math.abs(t - 105) < 6) {
        const m = at(105), k = smooth(lit.k), a = now - lit.at;
        glow(m - 11, 51, 15, LAMP, .45 * k);
        for (let i = 0; i < 2; i++) for (const [x0, y0, x1, y1] of [[-16, 55, -16, 47], [-16, 47, -11, 53], [-11, 53, -6, 47], [-6, 47, -6, 55]]) line(m + x0 + i, y0, m + x1 + i, y1, alpha('#fff9e0', k));
        for (let i = 0; i < 7; i++) if (Math.sin(a * 5 + i * 2.1) > .5) dot(m - 16 + i * 2 - (i > 3), 47 + (i % 2) * 4 + (i > 3 ? 1 : 0), alpha('#ffffff', k));
      }
      // Devils Tower at dusk: five lights over the top, low and high the way the five notes go
      const wink = levers.get('tower');
      if (wink && Math.abs(t - 79.7) < 6) {
        const x = at(79.7), a = now - wink.at, k = smooth(wink.k);
        [[2, '#ff7a5c'], [4, '#ffb648'], [0, '#d49cff'], [-6, '#ffe97a'], [-1, '#86e6ff']].forEach(([high, c], i) => {
          const b = (a - i * .42) % 2.6, shine = a < i * .42 ? 0 : k * (.35 + .65 * smooth(1 - b / 1.1));
          glow(x - 10 + i * 5, 14 - high, 5, c, .8 * shine); if (shine > .2) box(x - 10 + i * 5, 14 - high, 2, 1, mix(c, '#ffffff', .5 * shine));
        });
      }
      // Farms. By day swallows shoot out of the hayloft and back, or pigeons once the swallows have gone south.
      // After dark it's the barn owl
      for (const v of FARMS) {
        const x = at(v), out = levers.get('barn' + v);
        if (x < -80 || x > W + 80) continue;
        if (!out) continue;
        const a = now - out.at;
        if (out.night) {
          const u = clamp(a / 5.2), turn = smooth(u) * TAU, ox = x - 10 - 30 * (1 - Math.cos(turn)) / 2 * 1.6, oy = 79 + 7 * Math.sin(turn / 2) ** 2 - 3 * Math.sin(turn);
          box(x - 10, 79, 2, 2, alpha(LAMP, smooth(out.k * 4)));
          if (u > .02 && u < .98) far(box, ox, oy, Math.sin(a * 9) > .3, mix(T('#f1ead6'), '#f1ead6', .5), 3);
        } else for (let n = 0; n < 3; n++) {
          const u = clamp((a - n * .16) / (warm ? 2 : 2.6)), turn = smooth(u) * TAU, r = 15 + 6 * n;
          if (u > .02 && u < .98) far(box, x - 10 - r + r * Math.cos(turn), 79 - (8 + 3 * n) * Math.sin(turn) - 2 * Math.sin(turn / 2), Math.sin(a * (warm ? 30 : 16) + n) > 0, warm ? T('#1d2a4a') : T(n % 2 ? '#e8ecf0' : '#7d8799'));
        }
      }
      // An osprey over Lake Coeur d'Alene: it comes in, hangs on the wind, folds, and goes in after a fish.
      // In winter the bald eagles are there instead
      const hunt = levers.get('osprey');
      if (hunt) {
        const a = now - hunt.at, hx = at(hunt.v) + hunt.x, wy = hunt.y, hy = wy - 27, keep = (c) => mix(T(c), c, .45);
        const tone = { d: keep(cold ? '#2b2019' : '#4f3d31'), w: keep(cold ? '#3a2a20' : '#f6f2e6'), h: keep('#fbf8ee'), t: keep(cold ? '#fbf8ee' : '#cdbfa6'), f: T('#b9d0dc') }, beat = (rate) => (Math.sin(a * rate) > 0 ? RAPTOR.up : RAPTOR.down);
        const put = (rows, x, y) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') box(Math.round(x) - (row.length >> 1) + i, Math.round(y) + j, 1, 1, tone[row[i]]); });
        if (a < .9) { const e = 1 - (1 - a / .9) ** 2; put(beat(13), hx - 78 * (1 - e), hy - 22 * (1 - e) ** 2); }
        else if (a < 1.6) put(beat(24), hx, hy + Math.round(Math.sin(a * 9)));
        else if (a < 1.95) put(RAPTOR.stoop, hx, hy + (wy - 4 - hy) * ((a - 1.6) / .35) ** 2);
        else if (a > 2.3) { const e = ((a - 2.3) / 1.5) ** 1.5; put(beat(11), hx + 96 * e, wy - 8 - 30 * e); put(['fff'], hx + 96 * e, wy - 4 - 30 * e + (Math.sin(a * 11) > 0 ? 0 : -1)); }
        if (a > 1.9 && a < 2.8) for (let i = 0; i < 9; i++) { const f = (a - 1.9) / .9, way = (h(i * 7 + 2) - .5) * 18; box(hx + way * f, wy - 11 * Math.sin(f * Math.PI) * (.4 + h(i * 3)), 1 + (i % 3 === 0), 1, alpha('#ffffff', 1 - f)); }
        for (const r of [(a - 1.95) * 9, (a - 2.25) * 9]) if (r > 1 && a < 3.6) { const k = alpha('#ffffff', .75 * (1 - (a - 1.95) / 1.65)); box(hx - r - 2, wy, 3, 1, k); box(hx + r, wy, 3, 1, k); }
      }
      // A fish jumps where other water is touched, and leaves a ring
      for (const q of jumps) {
        const a = now - q.at, x = at(q.v) + q.x, f = a / .6, ring = '#ffffff';
        if (f < 1) {
          const fy = q.y - 7 * Math.sin(f * Math.PI), fx = x - 5 + 10 * f, tip = f < .5 ? -1 : 1;
          box(fx - 2, fy, 4, 2, T('#c5d8e4')); box(fx - 2, fy, 4, 1, T('#4f6878')); box(fx + 2, fy + tip, 1, 1, T('#c5d8e4')); box(fx - 3, fy - tip, 1, 2, T('#4f6878'));
        }
        for (const [from, sx] of [[0, x - 5], [.6, x + 5]]) {
          const b = a - from;
          if (b > 0 && b < .45) for (let i = 0; i < 4; i++) dot(sx + (i - 1.5) * 2.2 * (.4 + b * 3), q.y - 1 - 5 * Math.sin(b / .45 * Math.PI) * (.5 + h(i + q.x)), alpha(ring, 1 - b / .45));
          if (b > .1 && a < 2.2) { const r = (b - .1) * 8, k = alpha(ring, .7 * (1 - a / 2.2)); box(sx - r - 2, q.y, 3, 1, k); box(sx + r, q.y, 3, 1, k); if (r > 5) box(sx - r * .5, q.y + 1, r, 1, alpha(ring, .25 * (1 - a / 2.2))); }
        }
      }
    },
    // On the road, behind the wagon
    road(g, S) {
      now = S.clock;
      const { T, P, t } = S, { box, dot, glow } = pens(g), V = S.vx(0);
      // A street lamp comes on for a while by day. On a warm night a touch stirs up the moths
      for (const v of LAMPS) for (const side of [-1, 1]) {
        const q = levers.get('lamp' + v + side), x = S.vx(v) + side * (v === 124 ? 76 : 69);
        if (!q) continue;
        const age = now - q.at, k = smooth(q.k);
        if (q.night) for (let i = 0; i < 5; i++) { const turn = age * (3 + h(i) * 2) + i * 1.9, r = 4 + 5 * h(i * 3) * (.6 + .4 * Math.sin(age * 2.3 + i)); dot(x + r * Math.cos(turn), 73 + .6 * r * Math.sin(turn * 1.3) + Math.sin(age * 7 + i), alpha(PEARL, k * (.5 + .5 * Math.sin(age * 23 + i * 2)))); }
        else { const burn = k * (age < .12 ? .5 : age < .3 ? .1 : 1); box(x - 2, 71, 4, 6, mix(T('#f9e5ce'), LAMP, burn)); glow(x, 73, 20, '#ffad49', burn * .8); glow(x, 73, 8, PEARL, burn * .7); }
      }
      // What a tree let out: a bird that loops over it and goes back in, fireflies on a summer night in the
      // east, an owl after dark anywhere else
      for (const q of flights) {
        const age = now - q.at, x = V + q.x;
        if (q.kind === 'flies') {
          const k = smooth(age / .6) * smooth((6 - age) / 1.5);
          for (let i = 0; i < 9; i++) {
            const fx = x + (h(i * 5 + q.x) - .5) * 34 + 5 * Math.sin(age * .7 + i), fy = q.y - 4 + (h(i * 3 + q.x) - .5) * 22 + 3 * Math.sin(age * .9 + i * 2), b = Math.sin(age * 2.4 + i * 1.9);
            if (b > .2) { glow(fx, fy, 3, '#d6ff5c', .6 * k * b); dot(fx, fy, alpha('#f0ffa0', k * b)); }
          }
        } else if (q.kind === 'owl') {
          const u = age / 3.6, e = u * u;
          if (u < 1) { const ox = x + q.way * (6 + 90 * e), oy = q.y - 6 * Math.sin(u * 3) - 26 * e, c = mix(T('#efe6cf'), '#efe6cf', .5); far(box, ox, oy, Math.sin(age * 8) > .2, c, 3); box(Math.round(ox) - 1, Math.round(oy), 3, 2, c); }
        } else {
          const u = age / 2.8, turn = smooth(u) * TAU, way = q.way * Math.cos(turn) > 0 ? 1 : -1;
          if (u > .03 && u < .97) bird(box, x + q.way * 21 * Math.sin(turn), q.y - 11 * (1 - Math.cos(turn)), way, u > .38 && u < .6 ? 1 : Math.floor(age * 14) % 3, q.coat.map((c) => mix(T(c), c, .5)));
        }
      }
      for (const q of falls) {
        const a = now - q.at, y = q.y + (q.snowy ? 95 * a * a : 17 * a);
        if (a < 0 || a > (q.snowy ? .9 : 2.4)) continue;
        // It lands on the verge, and the snow leaves a little powder in the air
        const x = V + q.x + (q.snowy ? 0 : 4 * Math.sin(a * 4 + q.n)), low = 107 + q.n % 3, c = q.snowy ? mix(T(q.c), P.snowcap, .5) : T(q.c);
        g.globalAlpha = smooth(((q.snowy ? .9 : 2.4) - a) / .4);
        box(x, Math.min(low, y), q.w, 1, c);
        if (q.snowy && q.n % 3 === 0) { g.globalAlpha *= .35; dot(x + (h(q.n) - .5) * 9 * a, q.y + 12 * a, c); }
      }
      g.globalAlpha = 1;
      gather(S);
      drove(g, S, false);
    },
    // In front of everything
    front(g, S) { drove(g, S, true); },
    step(dt, S) {
      if (!S) return;
      now = S.clock;
      for (const [key, q] of levers) { q.k = clamp(q.k + (now < q.until ? dt / q.rise : -dt / q.fall)); if (q.k <= 0 && now >= q.until) levers.delete(key); }
      // A gust wears off slowly
      for (const q of spins.values()) { if (q.push > 0) { q.v = Math.min(9, q.v + 16 * dt); q.push -= dt; } else q.v *= Math.exp(-dt / 2.4); q.turn += q.v * dt; }
      if (levers.has('geyser') || levers.has('spring')) steam += dt;
      flights = flights.filter((q) => now - q.at < (q.kind === 'flies' ? 6 : q.kind === 'owl' ? 3.6 : 2.8));
      stars = stars.filter((q) => now - q.at < 1.1); jumps = jumps.filter((q) => now - q.at < 2.2); falls = falls.filter((q) => now - q.at < 2.4);
    },
    // What was there: 'go' for the wagon, true for anything else that answered, null for nothing
    tap(x, y, S) {
      if (!S) return null;
      now = S.clock;
      const { t, P, W, car } = S, X = S.sx(0), V = S.vx(0), at = (v) => X - Math.round(v * M), s = S.s / RATE, dusk = P.day < .4, near = (cx, cy, w, tall) => Math.abs(x - cx) <= w && Math.abs(y - cy) <= tall;
      // Nothing plays at Little Bighorn: there the wagon only drives on
      const solemn = Math.abs(t - 85) < 2.7;
      // Its body, and above that only as wide as its roof, so what stands behind the hood can be tapped
      if (near(car, 107, 37, 17) && (y >= 97 || x >= car - 14 && x < car + 29)) {
        if (!solemn) { pull('wave', 1.9, .28, .34); if (now - flash > .6) flash = now; if (S.hold || Math.abs(t - 96) < .001) pull('heed', 1.4, .35, .6); }
        return 'go';
      }
      if (solemn || Math.abs(x - at(85)) < 112) return null;
      // The bison in front first. The bull stares back, a cow tosses her head and tail, the calf bucks
      for (const q of [...herd].reverse()) if (near(q.x, q.y - q.K.tall / 2, Math.max(12, q.K.wide / 2 + 3), Math.max(11, q.K.tall / 2 + 2))) { pull('bison' + q.i, q.kind === 'bull' ? 1.7 : .9, .22, .35); return true; }
      for (const v of LAMPS) for (const side of [-1, 1]) if (near(S.vx(v) + side * (v === 124 ? 76 : 69), 86, 11, 23)) {
        const lit = P.lamps > .45;
        if (lit && !warm) return null;
        pull('lamp' + v + side, lit ? 4.5 : 3, lit ? .5 : .08, lit ? 1.2 : .5).night = lit; return true;
      }
      const tree = treeAt(x - V, y);
      if (tree && y < 107) {
        const tt = -tree.x / N, way = x - V < tree.x ? -1 : 1, mine = flights.filter((q) => q.tree === tree.x);
        if (P.night > .5) { if (!mine.length) flights.push({ kind: warm && tt < 64 ? 'flies' : 'owl', tree: tree.x, x: tree.x, y: clamp(y, tree.top + 6, 100), at: now, way }); }
        else if (S.rain >= .4) return null;
        else if (mine.length < 2 && flights.length < 6) flights.push({ kind: 'bird', tree: tree.x, x: clamp(x - V, tree.x - 6, tree.x + 6), y: clamp(y, tree.top + 5, 101), at: now, way, coat: tenant(tt, tree.x + mine.length) });
        shake(S, tree, x - V, y);
        return true;
      }
      if (Math.abs(t - 96) < 8) {
        if (near(at(96) - 12, 68, 13, 27)) { pull('geyser', 4.2, .9, 2.4); return true; }
        if (near(at(96) - 66, 91, 34, 11)) { pull('spring', 3.5, .8, 2.5); return true; }
      }
      for (const [v, list] of [[96, [[58, 97], [79, 95]]], [66, [[-51, 95], [-24, 96], [45, 94], [67, 96]]]]) for (const [off, by] of list) if (near(at(v) + off, by - 5, 12, 11)) { pull('graze' + v + off, 2.4, .35, .7); return true; }
      if (dusk && near(at(14), 70, 66, 21)) { pull('falls', 6.8, .8, 1.6); return true; }
      if (t < 6 && near(at(0) + 11 - Math.round(7 * s), 72, 28, 11)) { levers.delete('arc'); pull('arc', .4, .05, .05); return true; }
      for (const q of BOATS) if (!(cold && q < 120) && near(at(q) + Math.round(4 * Math.sin(s * .4 + q)), 90, 12, 12)) {
        const was = tacks.get(q), f = was ? was.from + (was.to - was.from) * smooth((now - was.at) / 1.3) : 1;
        tacks.set(q, { from: f, to: (was?.to ?? 1) > 0 ? -1 : 1, at: now }); pull('boat' + q, 1.3); return true;
      }
      for (const q of MILLS) { const tall = 31 + Math.round(h(q * 9) * 21); if (near(at(q), 86 - tall * .7, 12, tall * .72 + 3)) { const spin = spins.get(q) ?? { v: 0, turn: 0 }; spin.push = .45; spins.set(q, spin); return true; } }
      for (const v of [35, 124]) if (dusk && Math.abs(t - v) < 7) {
        if (v === 124 && near(at(124) + 43, 54, 12, 34)) { pull('needle', 4.5, .7, 1.6); return true; }
        const n = BLOCKS[v].findIndex((group) => group.some((m) => { const [a, w, tall] = TOWERS[v][m]; return near(at(v) + a + w / 2, 84 - tall / 2 - 4, Math.max(11, w / 2 + 2), tall / 2 + 2); }));
        if (n >= 0) { pull('city' + v + n, 2.6, 1.5, 2.2); return true; }
      }
      if (dusk && Math.abs(t - 105) < 6 && near(at(105) - 11, 51, 13, 11)) { pull('M', 4.5, .5, 1.3); return true; }
      if (Math.abs(t - 79.7) < 6 && P.day < .75 && near(at(79.7), 44, 17, 32)) { pull('tower', 4.4, .4, 1.2); return true; }
      for (const v of FARMS) if (near(at(v) - 5, 82, 13, 11)) { if (!levers.has('barn' + v)) pull('barn' + v, dusk ? 5.2 : 2.9, .2, .1).night = dusk; return true; }
      if (P.night < .35 && P.seen > .75) for (const v of FLOCKS) { const many = v % 3 ? 3 : 5; if (near(at(v) + (v === 124 ? -12 : -71) + Math.round(10 * Math.sin(s * .4)) + many * 3 - 3, 15 + Math.round(h(v * 3) * 15), many * 3 + 9, 12)) { pull('flock' + v, .8, .4, 2.8); return true; } }
      // The water. Not where it's frozen over in winter
      if (y >= 87 && y <= 106 && wet(x - X, y) && !(cold && (t < 100 || frozen(Math.round(x - X), y + 2)))) {
        const v = Math.round(t), spot = { v, x: Math.round(x) - at(v), y: clamp(Math.round(y), 89, 104), at: now };
        if (t > 107 && t < 116.5) { if (!levers.has('osprey')) Object.assign(pull('osprey', 3.8, .1, .1), spot); }
        else if (jumps.length < 3) jumps.push(spot);
        return true;
      }
      if (P.night > .3 && y < 44) for (let j = 4; j < W * .46; j += 27) if (near(h(j * 7) * W, h(j * 13) * 64, 11, 11)) { if (stars.length < 2) stars.push({ x: h(j * 7) * W, y: h(j * 13) * 64, at: now, way: h(j) < .5 ? -1 : 1 }); return true; }
      return null;
    },
    // Whether something is still moving, so a paused picture keeps drawing until it's done
    busy: () => levers.size > 0 || now - flash < .5 || flights.length > 0 || stars.length > 0 || jumps.length > 0 || falls.length > 0 || [...spins.values()].some((q) => q.v > .05 || q.push > 0),
  };
}
