// ─── What lives on the waterfront, and what answers a tap ───
//
// The rider hops. A tree lets go of what it carries that day, a lamp goes off and on, the ferry sounds its
// horn, the Great Wheel runs its lights, the water rings where it's touched, and the gulls lift and settle.
// Left alone there are gulls on the rail and over the bay, a heron at dawn, fall geese, winter ducks
// and sometimes a seal. Who is there is worked out from the climate and t alone, so a still frame is
// always the same picture; only how they come and go, and what a tap started, is remembered.
import { INK, LAMP, PEARL, clamp, h, mix, pens, rgb, smooth } from './pixels.js';

const make = (w, height) => Object.assign(document.createElement('canvas'), { width: w, height });

// ── The animals, each drawn facing right with its feet on the bottom row ──
// deno-fmt-ignore
const ART = {
  // A glaucous-winged gull: standing, looking back over its shoulder, sitting it out, and three beats of the wing
  stand: ['.....WW.', '.....WWY', '.GGGGWW.', 'DGGGGGW.', '.DWWWW..', '....P...'],
  look: ['....WW..', '...YWW..', '.GGGGWW.', 'DGGGGGW.', '.DWWWW..', '....P...'],
  sit: ['....WW..', '.GGGGWWY', 'DGGGGGW.', '.DWWWW..'],
  up: ['...D.....', '...WW....', '....WW...', '.WWWWWWY.', '..WWWW...', '.........'],
  mid: ['.DGG.....', '...GGG...', '.WWWWWWY.', '..WWWW...', '.........'],
  down: ['.WWWWWWY.', '..WGGW...', '...GG....', '...D.....'],
  // A great blue heron: tall, hunched, and in the air with its neck folded and legs trailing
  tall: ['....KK...', '....NNYYY', '....N....', '...N.....', '...N.....', '....N....', '..BBN....', '.BBBB....', '.BBBB....', 'FBBB.....', 'FF.L.....', '...L.....', '...L.....', '...L.....'],
  hunch: ['...KK....', '...NNYYY.', '..BBN....', '.BBBB....', '.BBBB....', 'FBBB.....', 'FF.L.....', '...L.....', '...L.....', '...L.....'],
  soar: ['.....FF......', '....BBBF.....', '....BBBB.....', 'LLLBBBBBNNYY.', '....BBB......', '.............', '.............'],
  beat: ['LLLBBBBBNNYY.', '....BBBB.....', '....BBBF.....', '.....FF......', '.............'],
  // Buffleheads: a white bonnet on the drake, a little white cheek on the hen
  drake: ['......QEE....', '.....QQEEE...', '.....QQQEE...', '.....QQEEEDD.', '......EEE....', 'E.EEEEQQQ....', '.EEQQQQQQQ...', '..GQQQQQQ....'],
  hen: ['......EEE....', '.....EEEEE...', '.....EQQEEDD.', '..HHHHEEE....', 'EESSSSSSSS...', '..HDDDDDH....'],
  drakeDip: ['...EEEE......', '..EEQQQEEE...', '.EEQQQQQQEE..', '.EQQQQQQQQQE.', '...QQQQQQQQEE'],
  henDip: ['...HHHH......', '..HSSSHHEE...', '.EHHHHHHHHE..', '...GGGGGWWEE.'],
  drakeTail: ['...E.........', '...EE........', '...EEQQ......', '...EEQQQ.....'],
  henTail: ['...E.........', '...EE........', '...ESS.......', '...ESSHH.....'],
  // A harbour seal, as much of it as shows: its round head and pale muzzle in profile, and a low length of back behind
  seal: ['.....HHHH...', '....HSSSSS..', '....SSSESSS.', '....SDSSMMME', '....SSDSMMM.', 'HHH.SSSSSS..'],
  nose: ['........ME..', '.....HHSMMM.', '....HSSESMM.', '....SSSSSS..', '....SDSSSS..', 'HHH.SSSSS...'],
};
const KEYS = Object.keys(ART), CW = 13, CH = 14;
// A gull far off, wingtip to wingtip: how many rows each column sits above or below its body
const FAR = { glide: [0, -1, 0, 0, 0, -1, 0], beat: [-2, -1, 0, 0, 0, -1, -2], bank: [-2, -1, 0, 0, 0, 0, 1] };

export function createLife() {
  let hop = null, streak = 0, since = 999, bits = [], crew = 0;
  const buf = Object.assign(document.createElement('canvas'), { width: 60, height: 70 }), b = buf.getContext('2d');
  const UP = 4, AIR = 13, DOWN = 5; // ticks: gather, fly, land
  // Everyone is back on the ground by then. A tap before that is kept, and answered the moment they land
  const down = () => UP + AIR + 2 + crew * 4;
  function leap() { streak = hop || since < 24 ? Math.min(2, streak + 1) : 0; hop = { t: 0, high: 9 + 4 * streak, landed: false }; }
  // How high the wheels are, front and back, and how far the body dips
  function pose(at, high) {
    if (at < 0) return { front: 0, back: 0, dip: 0 };
    if (at < UP) return { front: 0, back: 0, dip: 2 * Math.sin(at / UP * Math.PI / 2) };
    const k = (at - UP) / AIR;
    if (k <= 1) { const arc = (u) => high * 4 * clamp(u) * (1 - clamp(u)); return { front: arc(k ** .78), back: arc(k ** 1.12), dip: k < .2 ? 2 - 10 * k : 0, air: true }; }
    const d = (at - UP - AIR) / DOWN; return d < 1 ? { front: 0, back: 0, dip: 2.4 * Math.sin(d * Math.PI) } : null;
  }

  // Where runner i is in their stride, 1 for a full one. The legs are widest a quarter and three quarters of the way
  const held = [0, 0, 0, 0, 0], stride = (t, i) => t / 15 + i * .37 - (held[i] ?? 0);

  // ── What a tap started ──
  const lampAt = [null, null]; // ticks since each lamp was touched, and whether it was lit then
  let puffs = [], rings = [], shakes = [], flecks = [], wheel = null, lift = null, risen = null, dabs = 0, shy = null;
  // ── Who is here: 1 on the rail, 0 away, in between on the wing ──
  const gulls = [0, 1, 2].map((i) => ({ i, on: 0, n: -1, x: 0, lift: null })), heron = { on: 0, lift: null, x: 0 };
  let aloft = 0, skein = 0, woke = false;
  const sheet = make(CW * KEYS.length, CH * 2), halo = make(64, 64), eye = make(104, 80).getContext('2d', { willReadFrequently: true });
  let inked = null, haloKey = '', tones = {};

  // Near things stand against the light: dark with a warm edge at dawn and dusk, nearly a silhouette at night
  function relight(c) {
    if (c.P === inked) return;
    inked = c.P;
    // Cloud and fog in the same steps the palette moves in, so the same light always gives the same colours
    const { P } = c, dusk = P.w.sunset + P.w.sunrise, cover = Math.round(c.s.cover * 32) / 32, fog = Math.round(c.s.fog * 16) / 16;
    const lit = (col, deep = .4) => mix(mix(mix(col, P.glass[0], dusk * deep + P.night * .1), P.glass[1], P.night * .55 + cover * .1), mix(P.glow, P.sky[3], fog), dusk * .14 + fog * .16);
    const wetSkin = mix(mix(INK, '#5d6a78', .62 - .3 * P.night), P.water[3], .22), [r, gr, bl] = rgb(P.water[2]), dim = smooth(((.3 * r + .59 * gr + .11 * bl) / 255 - .3) / .22);
    // The heron is grey enough to go either way: pale over dark water, dark over bright
    const grey = mix(mix('#a3b4c6', P.sky[4], .2), mix('#3c4a61', P.glass[0], .4), dim);
    tones = {
      Q: mix(lit('#ffffff', .22), PEARL, .4 * P.night),
      W: lit('#f6f9fc'), G: lit('#a9b6c4'), D: lit('#5e6a7c', .7), Y: lit('#f0b540', .2), P: lit('#c98f8a'),
      K: mix(INK, grey, .2), B: grey, N: mix(grey, '#f4f6f8', .5), L: mix(INK, grey, .3), F: mix(grey, INK, .42),
      // A wet seal is slate grey, and its back shines with whatever the water shines with
      S: wetSkin, H: mix(wetSkin, P.water[0], .3), E: mix(INK, '#000000', .3), M: mix(wetSkin, mix('#d9dfe4', P.water[0], .35), .72 - .2 * P.night),
      far: mix(P.glass[0], P.sky[2], .22 + .3 * cover + .3 * fog),
      rim: mix(P.water[0], '#ffffff', .72 - .3 * P.night), dip: mix(P.water[3], INK, .2),
      steam: mix(mix('#ffffff', P.sky[4], .12), P.glass[2], .55 * P.night),
    };
    const g = sheet.getContext('2d'), { box } = pens(g);
    g.clearRect(0, 0, sheet.width, sheet.height);
    KEYS.forEach((k, n) => {
      const rows = ART[k], wide = rows[0].length, left = Math.floor((CW - wide) / 2);
      rows.forEach((row, j) => { for (let i = 0; i < wide; i++) if (row[i] !== '.') { const y = CH - rows.length + j; box(n * CW + left + i, y, 1, 1, tones[row[i]]); box(n * CW + CW - 1 - left - i, CH + y, 1, 1, tones[row[i]]); } });
    });
  }
  // x is the middle of the animal, y the row its feet are on
  const stamp = (g, k, x, y, right = true) => g.drawImage(sheet, KEYS.indexOf(k) * CW, right ? 0 : CH, CW, CH, Math.round(x) - 6, Math.round(y) - CH + 1, CW, CH);

  // ── Weather that keeps things down, and who would be here now ──
  const grounded = (s) => s.wind > .78 || s.fog > .7;
  const rough = (c) => c.P.night > .5 || c.s.rain > .35 || c.s.snow > .3 || c.s.wind > .7 || c.s.fog > .6;
  // The rail between the lamps is shared out, so no two gulls want the same spot and the heron keeps its own
  function perch(q, c) {
    const { s, P, t, lamps, narrow } = c, slots = narrow ? 2 : 3;
    if (q.i >= slots) return null;
    const every = 2300 + 610 * q.i, at = (t + 900 * q.i + 1500) / every, n = Math.floor(at);
    const chance = (.8 - .5 * P.night) * (1 - .45 * s.rain) * (1 - .5 * s.snow) * (1 - .55 * smooth((s.wind - .55) / .3)) * (1 - .4 * s.fog);
    if (at - n > .64 || h(n * 13 + q.i * 7 + 5) > chance) return null;
    const lo = lamps[0] + 16, hi = lamps[1] - 52;
    return { n, x: Math.round(lo + (hi - lo) * (q.i + .12 + .76 * h(n * 29 + q.i * 3)) / slots) };
  }
  const heronHere = (c) => c.P.w.sunrise > .42 && c.s.wind < .6 && c.s.rain < .5 && c.s.snow < .3 && h(Math.round(c.s.day) * 3 + 11) < .72;
  const flying = (c) => clamp(1.5 - c.P.night * 3.4) * clamp(1.6 - c.s.rain * 2.6) * clamp(1.5 - c.s.snow * 3) * clamp(1.6 - c.s.fog * 2.8) * clamp((.76 - c.s.wind) * 6);
  // The nearer end of the picture. A bird flies in from there and out to there, unless the picture is still or new
  const edge = (x, c) => (x - c.L < c.R - x ? c.L - 10 : c.R + 10);
  function come(q, want, dt, c, pace) {
    if (!dt || !woke) { q.on = want ? 1 : 0; return; }
    if (q.lift) { q.lift.t += dt; if (q.lift.t > q.lift.T) q.lift = null; return; }
    // Bad weather keeps a perched bird put and an absent one away, but one in the air finishes its flight
    if (grounded(c.s) && (q.on <= 0 || q.on >= 1)) return;
    q.on = clamp(q.on + (want ? 1 : -1) * dt * pace / Math.max(40, Math.abs(q.x - edge(q.x, c))));
  }
  // Where a bird is: on its perch, on the way to or from the edge, or on a slow turn over the water after a tap
  function place(q, c, wide, tall) {
    if (q.lift && !q.lift.shrug && q.lift.t > 0) {
      const u = smooth(q.lift.t / q.lift.T), a = u * Math.PI * 2;
      return { x: q.x + q.lift.dir * wide * Math.sin(a), y: 107 - tall * (1 - Math.cos(a)), right: q.lift.dir * Math.cos(a) > 0, air: u > .02 && u < .98, glide: u > .34 && u < .62 };
    }
    if (q.on >= 1) return { x: q.x, y: 107, air: false };
    const from = edge(q.x, c), e = 1 - (1 - q.on) ** 1.7;
    return { x: from + (q.x - from) * e, y: 96 - 3 * Math.sin(Math.PI * e) + 11 * e ** 4, right: (q.x > from) === (q.goes !== true), air: true, glide: e > .2 && e < .78 };
  }

  // They feed on one side of the bay, then the other. One tips up and the other follows.
  const ducks = [{ kind: 'drake' }, { kind: 'hen' }];
  const interval = 460, surface = 38; // about half a minute between dives, two seconds under
  function swim(c) {
    const { t, s, flow } = c;
    for (const [i, q] of ducks.entries()) {
      q.here = s.day >= 305 || s.day <= 120;
      if (!q.here) { q.dive = null; continue; }
      const at = t - (q.dive?.start ?? (-115 + i * 12)), cycle = Math.floor(at / interval);
      q.age = at < 0 ? at : at - cycle * interval;
      // Stay at the takeoff point until the tail disappears, including when a tap cuts a swim short.
      if (q.dive && at < surface) {
        if (q.dive.under) q.age = surface - 1;
        continue;
      }
      const n = cycle + (q.dive?.next ?? 0) - (q.age < surface ? 1 : 0);
      const u = q.age < surface ? 1 : (q.age - surface) / (interval - surface), go = n % 2 ? -1 : 1;
      q.n = n;
      q.go = go;
      const gap = clamp(152 - c.L, 14, 18);
      const from = n === q.dive?.next ? q.dive.from : go > 0 ? Math.max(c.L + 91, 223) : 292;
      q.x = Math.round(from + go * (u * 26 - i * gap + 2 * Math.sin(t / 45 + i) + 5 * h(n * 29 + 11) - 3));
      q.y = (i ? 98 : 102) + Math.round((.65 + .65 * s.wind) * Math.sin(flow.quick + q.x * .15) + .35 * Math.sin(t / 27 + i));
    }
  }
  function dive(duck, c) {
    // Come up clear of the hull and where the rider will be in three seconds.
    const ride = c.ride === null ? -100 : c.ride + (c.s.outing.sport === 'run' ? 17 : 24);
    const room = (x) => Math.min(Math.abs(x - ride), Math.abs(x - c.ferry.x), Math.abs(x - duck.x));
    const spots = duck.go > 0 ? [266, 289, 319] : [211, 235, 257];
    const middle = spots.reduce((a, b) => room(b) > room(a) ? b : a);
    for (const q of ducks) {
      q.dive = { under: q.age >= 8 && q.age < surface + 5, start: c.t + (q === duck ? 0 : 9), next: duck.n + 1, from: middle - 9 * duck.go };
    }
  }
  function bufflehead(g, q, c) {
    const { x, y, age, kind, go } = q, { box } = pens(g), { t, s } = c;
    const tip = age >= 2 && age < 8;
    const pose = tip ? kind + (age < 5 ? 'Dip' : 'Tail') : kind;
    const height = ART[pose].length, rows = age >= 8 ? Math.round(height * smooth((age - surface) / 8)) : height;
    const left = x - 6 + (tip ? go * (age < 5 ? 1 : 3) : 0);
    const sx = KEYS.indexOf(pose) * CW, sy = (go > 0 ? CH : 2 * CH) - height;
    if (rows) {
      // A broken reflection, first the breast and then the white of the cheek
      for (let j = 0; j < rows; j += 2) {
        g.globalAlpha = (.48 - .05 * j) * (1 - .56 * s.wind);
        const dx = Math.round(Math.sin(t / 8 - j * .8 + x) * (.5 + s.wind + j * .18));
        g.drawImage(sheet, sx, sy + rows - j - 1, CW, 1, left + dx, y + 1 + j / 2, CW, 1);
      }
      g.globalAlpha = 1;
      g.drawImage(sheet, sx, sy, CW, rows, left, y - rows + 1, CW, rows);
      if (age >= surface + 8 || age < 2) {
        const wake = Math.round(6 + Math.sin(t / 8 + x));
        g.globalAlpha = .68;
        box(x + go * 5 - 1, y + 1, 3, 1, tones.rim);
        box(x - go * wake - 2, y + 1, 4, 1, tones.rim);
        g.globalAlpha = .4;
        box(x - go * (wake + 3) - 1, y + 2, 3, 1, tones.rim);
      }
    }
    const wave = age >= surface ? age - surface : age - 5;
    if (wave >= 0 && wave < 30) {
      const r = Math.round(3 + wave * .34), d = Math.round(r / 4);
      g.globalAlpha = .86 * (1 - wave / 30);
      if (wave < 5 && age < surface) {
        const spray = Math.round(3 * Math.sin((wave + 1) * .54));
        box(x - go * 2, y - spray, 1, 1, tones.rim);
        box(x + go * 4, y - spray - 1, 1, 1, tones.rim);
      }
      box(x - r, y, 2, 1, tones.rim);
      box(x + r, y, 2, 1, tones.rim);
      box(x - r / 2, y + d, r, 1, tones.rim);
      if (!rows) box(x - r / 2, y - d, r, 1, tones.rim);
    }
    g.globalAlpha = 1;
  }

  // ── What a tree carries, read off the picture so it always matches the tree ──
  // Where the leafy trees stand, generously, the one in front first
  const stand = (c) => c.narrow ? [{ x: c.L - 18, y: 50, w: 46, h: 46 }] : [{ x: 4, y: 68, w: 49, h: 36 }, { x: 52, y: 50, w: 84, h: 44 }, { x: 380, y: 80, w: 55, h: 30 }, { x: 406, y: 34, w: 76, h: 60 }];
  function carried(box, c) {
    const x0 = Math.max(c.L, box.x), w = Math.min(c.R, box.x + box.w) - x0;
    eye.clearRect(0, 0, 104, 80);
    eye.drawImage(c.layers.grove, x0 - c.L, box.y, w, box.h, 0, 0, w, box.h);
    const d = eye.getImageData(0, 0, w, box.h).data, wood = [], leaf = [], on = (i) => d[i + 3] > 200, [sr, sg, sb] = rgb(c.P.snowcap);
    let white = 0;
    // Wood is thin and foliage comes in clumps, so only what has tree on all four sides counts as carried
    for (let i = w * 4; i < d.length - w * 4; i += 4) {
      if (!on(i)) continue;
      if (d[i] === sr && d[i + 1] === sg && d[i + 2] === sb) white++;
      (on(i - 4) && on(i + 4) && on(i - w * 4) && on(i + w * 4) ? leaf : wood).push([.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2], i]);
    }
    const full = clamp((leaf.length / (w * box.h) - .06) / .14), from = full > .1 ? leaf : wood, spots = [];
    // The paler half is what faces the light, and what snow lies on
    from.sort((a, b) => a[0] - b[0]);
    const pale = from.slice(Math.floor(from.length * .5));
    for (let k = 0; k < 30 && pale.length; k++) {
      // Of two, the lower: what falls from the underside is seen soonest
      const pick = (n) => pale[Math.floor(h(k * 37 + box.x + dabs * 11 + n) * pale.length)][1], i = Math.max(pick(0), pick(500)), px = i / 4;
      spots.push({ x: x0 + px % w, y: box.y + Math.floor(px / w), c: '#' + [0, 1, 2].map((j) => d[i + j].toString(16).padStart(2, '0')).join('') });
    }
    return { there: wood.length + leaf.length > 40, snowy: white > 12, full, spots, x0, w };
  }
  // A quick shudder that dies away, in pixels
  const shudder = (a) => (a > 0 ? Math.sin(a * 1.25) * Math.exp(-a / 8) : 0);
  function shake(q, c, spots, kind, n) {
    const { s } = c, tired = c.t - (q.last ?? -999) < 240 ? .4 : 1;
    q.last = c.t;
    for (let i = 0; i < Math.ceil(n * tired) && flecks.length < 90; i++) {
      const at = spots[i % spots.length], r = h(i * 7 + at.x + dabs * 3);
      flecks.push({ kind, x: at.x, y: at.y, c: kind === 'snow' ? c.P.snowcap : kind === 'drop' ? mix(c.P.water[0], PEARL, .45) : at.c, t: -(1 + r * 9), seed: r * 40, floor: 119 + Math.floor(h(i * 3 + at.x) * 4),
        // Petals and leaves are thrown clear, then the air takes them. Snow and drops only fall
        v: kind === 'petal' || kind === 'leaf' ? .7 + .5 * r : kind === 'dust' ? .22 + .1 * r : .25, slow: kind === 'petal' ? .2 + .14 * r : kind === 'leaf' ? .3 + .2 * r : 0,
        side: (h(i * 11 + at.y) - .5) * (kind === 'drop' ? 0 : 1.1), pull: kind === 'snow' ? .05 : kind === 'drop' ? .11 : 0, lain: 0, blow: s.wind * s.dir });
    }
  }
  const wetTree = (s) => s.wet > .25 || s.rain > .1;

  return {
    // Only what moves fast needs every frame. Birds on the wing and lamps look the same at 15 a second
    busy: () => Boolean(hop) || bits.length > 0 || shakes.length > 0 || puffs.length > 0 || flecks.some((q) => !q.lain),
    // Anything a tap at x, y belongs to? true means the time of day stays as it is. The rider comes first
    // With the picture pulled apart, `only` is the layer the tap was on
    tap(x, y, c, only) {
      if (!c.P) return false;
      const { s, P, L, R, lamps } = c, on = (layer) => !only || only === layer;
      const distance = (q) => Math.hypot(x - q.x, y - q.y + 2);
      const duck = on('water') && ducks.filter((q) => q.here && q.age >= surface + 5 && distance(q) <= 17 && Math.abs(q.x - c.ferry.x) > 18)
        .sort((a, b) => distance(a) - distance(b))[0];
      // On a small phone a duck may be just clear of the back wheel.
      const reach = duck && distance(duck) <= 7 ? 14 : hop ? 26 : 21;
      if (on('path') && c.ride !== null && Math.abs(x - c.ride) <= reach && y >= (hop ? 70 : 84)) { crew = s.outing.friends; if (hop && hop.t < down()) hop.again = true; else leap(); return true; }
      const needle = y < 31 ? 1.5 : y < 34 ? 4 : y < 42 ? 10 : 2 + Math.abs(62 - y) / 5;
      if (on('land') && y >= 19 && y < 82 && Math.abs(x - 299.5) <= needle) {
        if (P.night <= .5) return false;
        lift = 0;
        return true;
      }
      if (duck) { dive(duck, c); return true; }
      dabs++;
      // Birds on the rail: the nearest goes first and the others follow it up
      const birds = [...gulls.filter((q) => q.on >= 1 && !q.lift), ...(heron.on >= 1 && !heron.lift ? [heron] : [])];
      // The ferry keeps its own deck when a gull sits in front of it
      const deck = Math.abs(x - c.ferry.x) <= 28;
      const near = on('path') && birds.find((q) => Math.abs(x - q.x) <= (q === heron ? 15 : 14) && y >= (q === heron ? 86 : deck ? 97 : 90) && y < 120);
      if (near) {
        for (const q of birds) { const far = Math.abs(q.x - near.x); if (far < 90) q.lift = grounded(s) ? { t: -far / 6, T: 12, shrug: true } : { t: -far / 5, T: q === heron ? 150 : 92 + 14 * h(q.x), dir: q.x < x ? -1 : 1 }; }
        return true;
      }
      const lamp = lamps.findIndex((lx) => on('path') && Math.abs(x - lx) <= (y < 96 ? 16 : 10) && y >= 60);
      if (lamp >= 0) { lampAt[lamp] ??= { t: 0, lit: P.lamps > .45 }; return true; }
      const leafy = on('trees') && stand(c).find((q) => x >= q.x - 3 && x <= q.x + q.w + 3 && y >= q.y - 3 && y <= q.y + q.h + 3 && q.x + q.w > L + 6 && q.x < R - 6);
      if (leafy) {
        const got = carried(leafy, c), key = 'g' + leafy.x, q = shakes.find((v) => v.key === key) ?? { key, grove: true, x0: got.x0, w: got.w, top: leafy.y, base: leafy.y + leafy.h + 8, amp: 2 };
        if (got.there) {
          if (!shakes.includes(q)) shakes.push(q);
          q.t = 0;
          const spring = s.day > 38 && s.day < 106, { full } = got;
          if (got.snowy) { shake(q, c, got.spots, 'snow', 9); shake(q, c, got.spots, 'dust', 8); }
          else if (full > .1) shake(q, c, got.spots, spring ? 'petal' : 'leaf', Math.round((spring ? 24 : s.day > 255 ? 14 : 6) * full));
          if (wetTree(s) && !got.snowy) shake(q, c, got.spots, 'drop', 6);
          return true;
        }
      }
      const fir = on('trees') && (c.trees ?? []).findLast((v) => y >= v.y - 3 && y < 112 && Math.abs(x - v.x - v.c.width / 2) <= 5 + (y - v.y) * .22);
      if (fir) {
        const key = 'f' + fir.x, q = shakes.find((v) => v.key === key) ?? { key, fir: fir.x, amp: 2.4 };
        if (!shakes.includes(q)) shakes.push(q);
        q.t = 0;
        const spots = Array.from({ length: 10 }, (_, i) => { const j = 8 + h(i * 5 + fir.x) * (fir.tall - 16); return { x: fir.x + fir.c.width / 2 + (h(i * 9 + fir.x) - .5) * j * .4, y: fir.y + j }; });
        if (fir.c !== fir.bare) { shake(q, c, spots, 'snow', 7); shake(q, c, spots, 'dust', 7); } else if (wetTree(s)) shake(q, c, spots, 'drop', 7);
        return true;
      }
      if (on('water') && y >= 84 && y < 112 && Math.abs(x - c.ferry.x) <= 28 && c.ferry.x > L + 8 && c.ferry.x < R - 8) { if (puffs.length < 2) puffs.push({ t: 0, x: c.ferry.x, go: c.ferry.go }); return true; }
      if (on('land') && Math.abs(x - 319) <= 17 && y >= 61 && y < 94) { wheel ??= { t: 0 }; return true; }
      if (on('water') && y >= 88 && y < 112) {
        const wy = clamp(Math.round(y), 91, 106);
        if (rings.length > 3) rings.shift();
        rings.push({ t: 0, x: Math.round(x), y: wy });
        // A seal that was up goes under. Now and then one comes up to see what touched the water
        const up = this.seal(c);
        if (up && Math.abs(x - up.x) < 12) { if (risen) risen.t = Math.max(risen.t, risen.T - 9); else shy = { n: up.n, t: 0 }; }
        else if (!risen && !up && s.wind < .7 && Math.abs(x - c.ferry.x) > 34 && (dabs % 4 === 2 || h(dabs * 13) < .16)) risen = { t: -16, T: 118, x: Math.round(x) + (h(dabs) < .5 ? -7 : 7), y: clamp(wy + 2, 94, 106) };
        return true;
      }
      return false;
    },
    step(dt, c) {
      since += dt;
      if (hop) {
        hop.t += dt;
        if (hop.again && hop.t >= down()) leap();
        if (hop.t > UP + AIR + DOWN + 12) { hop = null; since = 0; }
      }
      for (const q of bits) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; }
      bits = bits.filter((q) => q.t < q.life && q.y < 122);
      relight(c);
      swim(c);
      if (lift !== null && ((lift += dt) > 106 || c.P.night <= .5)) lift = null;
      c.deck = lift === null ? 0 : smooth((lift - 24) / 15) * smooth((86 - lift) / 14);
      const { s, P } = c;
      lampAt.forEach((q, i) => { if (q && (q.t += dt) > (q.lit ? 40 : 70)) lampAt[i] = null; });
      for (const q of puffs) q.t += dt; puffs = puffs.filter((q) => q.t < 64);
      for (const q of rings) q.t += dt; rings = rings.filter((q) => q.t < 56);
      for (const q of shakes) q.t += dt; shakes = shakes.filter((q) => q.t < 34);
      if (wheel && (wheel.t += dt) > 176) wheel = null;
      if (risen && (risen.t += dt) > risen.T) risen = null;
      if (shy) shy.t += dt;
      for (const q of flecks) {
        q.t += dt; if (q.t < 0 || !dt) continue;
        if (q.lain) { q.lain += dt; continue; }
        q.v = q.slow ? q.v + (q.slow - q.v) * Math.min(1, .1 * dt) : Math.min(1.5, q.v + q.pull * dt);
        q.side *= 1 - Math.min(1, .09 * dt); q.y += q.v * dt; q.x += (q.side + q.blow * (q.pull ? .12 : .4)) * dt;
        if (q.y >= q.floor) { q.y = q.floor; q.lain = dt; }
      }
      flecks = flecks.filter((q) => q.lain < (q.kind === 'petal' || q.kind === 'leaf' ? 80 : 3));
      // Who comes and goes. A still picture has everyone where they belong
      for (const q of gulls) {
        const want = perch(q, c);
        if (want && (q.on === 0 || !dt)) Object.assign(q, want);
        q.goes = !(want && want.n === q.n);
        come(q, !q.goes, dt, c, 1.15);
      }
      heron.x = c.narrow ? c.lamps[1] - 30 : 348;
      heron.goes = !heronHere(c);
      come(heron, !heron.goes, dt, c, .9);
      const sky = flying(c), fall = smooth((s.day - 255) / 12) * smooth((326 - s.day) / 12) * clamp(1.4 - P.night * 3) * clamp(1.5 - s.fog * 2.6) * clamp((.76 - s.wind) * 6) * clamp(1.6 - s.rain * 2);
      aloft = dt && woke ? aloft + clamp(sky - aloft, -dt / 150, dt / 150) : sky;
      skein = dt && woke ? skein + clamp(fall - skein, -dt / 60, dt / 60) : fall;
      woke = true;
      // The others can dim what a lamp lights by this
      c.lampLight = c.lamps.map((_, i) => this.lamp(i, P));
      // How high rider i is off the ground, for the puddles
      c.offGround = (i) => { const p = hop && pose(hop.t - i * 4, hop.high); return p ? (p.front + p.back) / 2 : 0; };
      // In the air a runner reaches full stride and holds it until they land. held is how far behind that leaves their legs
      if (hop && dt) held.forEach((lag, i) => {
        if (c.offGround(i) < 1.5) return;
        const at = ((stride(c.t, i) * 2) % 1 + 1) % 1;
        held[i] = lag + (at > .38 && at < .62 ? dt : -dt) / 15;
      });
      c.stride = stride;
    },
    // How brightly lamp i burns: off and back on with a catch when it was lit, a short while on when it wasn't
    lamp(i, P) {
      const q = lampAt[i], a = q?.t;
      if (!q) return P.lamps;
      if (q.lit) return P.lamps * (a < 1.5 ? 1 - a / 1.5 : a < 20 ? 0 : a < 22 ? .5 : a < 24.5 ? .06 : .45 + .55 * smooth((a - 24.5) / 13));
      return Math.max(P.lamps, .85 * (a < 2 ? .5 : a < 4 ? .08 : a < 14 ? .08 + .92 * smooth((a - 4) / 10) : 1 - smooth((a - 50) / 18)));
    },
    // The seal that comes up by itself, if it is up: where, and how far out of the water (0 to 1)
    seal(c) {
      const { s, t, L, W } = c, at = (t + 700) / 1500, n = Math.floor(at), a = (at - n) * 1500;
      if (a > 130 || h(n * 7 + 2) > .62 * clamp((.75 - s.wind) * 5) * (1 - .5 * s.snow)) return null;
      const x = Math.round(L + W * (.16 + .68 * h(n * 31 + 7))), y = 95 + Math.floor(h(n * 11 + 3) * 10);
      const k = smooth(a / 9) * smooth((130 - a) / 9) * smooth((Math.abs(x - c.ferry.x) - 26) / 10) * (shy?.n === n ? smooth(1 - shy.t / 6) : 1);
      return k > 0 ? { n, x, y, k, turned: a > 62 && a < 104, nose: a > 34 && a < 54 } : null;
    },
    // How far a shaken fir leans beyond what the wind does
    sway(x) { const q = shakes.find((v) => v.fir === x); return q ? q.amp * shudder(q.t) : 0; },
    // The leafy trees. A shaken one is drawn in thin bands, the crown moving most and the foot not at all
    grove(g, c) {
      const { L, R, layers } = c, moved = shakes.filter((q) => q.grove).sort((a, b) => a.x0 - b.x0);
      let x = L;
      for (const q of moved) {
        const x0 = Math.max(x, q.x0), w = q.x0 + q.w - x0;
        if (w <= 0) continue;
        if (x0 > x) g.drawImage(layers.grove, x - L, 0, x0 - x, 128, x, 0, x0 - x, 128);
        for (let y = 0; y < 128; y += 3) {
          const f = clamp((q.base - y) / (q.base - q.top)), dx = y < q.top - 12 ? 0 : Math.round(q.amp * f ** .8 * shudder(q.t - 1.6 * (1 - f)));
          g.drawImage(layers.grove, x0 - L, y, w, 3, x0 + dx, y, w, 3);
        }
        x = x0 + w;
      }
      if (x < R) g.drawImage(layers.grove, x - L, 0, R - x, 128, x, 0, R - x, 128);
    },
    // paint draws the rider on the ground at x. Friends follow, one after another
    rider(g, x, i, paint, c) {
      const p = hop && pose(hop.t - i * 4, hop.high); if (!hop || !p || (!p.front && !p.back && !p.dip)) { if (hop && !i && p === null) land(x, c); paint(g); return; }
      if (hop.t > UP + AIR && !i) land(x, c);
      b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, 60, 70); b.setTransform(1, 0, 0, 1, 30 - x, -60); paint(b);
      // The shadow stays on the ground and shrinks. The bike tips by whole columns, so every pixel stays whole
      const up = (p.front + p.back) / 2, half = Math.round(15 - up * .55); pens(g).box(x - half, 119, half * 2 + 2, 1, mix('#050e1b', INK, clamp(up / 16)));
      for (let q = 0; q < 60; q++) { const u = clamp((q - 30 + 9) / 18), lift = Math.round(p.back + (p.front - p.back) * u);
        // The legs and the bike take the dip less than the body does
        g.drawImage(buf, q, 41, 1, 18, x - 30 + q, 101 - lift, 1, 18); g.drawImage(buf, q, 0, 1, 41, x - 30 + q, 60 - lift + Math.round(p.dip), 1, 41); }
    },
    // Geese going south in a long uneven V, high and far off
    sky(g, c) {
      if (skein < .03) return;
      const { t, L, W } = c, { box } = pens(g), every = 5400, at = (t + 2100) / every, n = Math.floor(at), x = L - 60 + (at - n) * every * .3;
      if (x > L + W + 70 || h(n * 5 + 1) > .78) return;
      g.globalAlpha = skein;
      const y = 27 + Math.floor(h(n * 3) * 7);
      for (let j = 0; j < 9; j++) {
        const back = j < 6 ? j : j - 5, side = j < 6 ? -1 : 1, gx = Math.round(x - back * 5 - h(j * 7 + n)), gy = y + side * back * 2 + Math.round(Math.sin(t / 38 + back * .7) * .7);
        const upbeat = Math.floor((t + back * 3) / 4.5) % 2 === 0;
        box(gx, gy, 1, 1, tones.far);
        box(gx - 1, gy + (upbeat ? -1 : 1), 1, 1, tones.far);
        box(gx + 1, gy + (upbeat ? -1 : 1), 1, 1, tones.far);
      }
      g.globalAlpha = 1;
    },
    behind(g, c) {
      const { t, s, P, L, narrow } = c, { box, dot, glow } = pens(g);
      // Gulls turning over the bay, well clear of the mountain. In a breeze they hang on it, facing in
      if (aloft > .02) {
        const hang = smooth((s.wind - .3) / .3), cx = (narrow ? L + 30 : 128) - (1 - aloft) * 110, tight = 1 - .72 * hang;
        g.globalAlpha = smooth(aloft * 2.5);
        for (let i = 0; i < 2; i++) {
          const a = t / (46 + i * 9) + i * 2.3, x = Math.round(cx + (narrow ? 13 : 24) * tight * Math.cos(a) + i * 9 - 6 * hang * s.dir), y = Math.round(47 - i * 5 + (5 - i) * Math.sin(a) + hang * Math.sin(t / 8 + i));
          // A beat now and then, one wing high in the turn, wrists up on the glide
          const beat = Math.sin(t / 52 + i * 2) > .82 - .5 * hang && Math.sin(t / 2.6 + i) > 0, turn = hang > .5 ? 0 : Math.round(Math.cos(a) * 1.2);
          const wings = beat ? FAR.beat : turn ? FAR.bank : FAR.glide;
          box(x - 1, y, 3, 1, tones.far);
          for (const k of [0, 1, 5, 6]) box(x - 3 + k, y + wings[turn > 0 ? 6 - k : k], 1, 1, tones.far);
        }
        g.globalAlpha = 1;
      }
      // A light rides the lift to the observation deck, goes round, then comes back down
      if (lift !== null) {
        const y = 80 - Math.round(38 * smooth(Math.min(lift, 106 - lift) / 32));
        box(299, y, 2, 3, LAMP);
        dot(299, y, PEARL);
        glow(299, y, 5, LAMP, .38);
        if (c.deck) {
          glow(299, 38, 16, LAMP, .36 * c.deck);
          g.globalAlpha = c.deck;
          box(291, 35, 17, 1, LAMP);
          box(295, 41, 9, 1, PEARL);
          const at = Math.round(6 * Math.sin((lift - 28) * .13));
          box(298 + at, 38, 3, 2, PEARL);
          g.globalAlpha = 1;
        }
      }
      // The Great Wheel: gold runs round the rim, then rose, then its own colour comes back
      if (wheel) {
        const a = wheel.t, lap = 52, show = ['#ffd98a', '#ff9fb4', P.wheel], seenBy = (col) => mix(col, P.glass[3], .4 * P.day);
        for (let i = 0; i < 48; i++) {
          const round = (a - i * lap / 48) / lap, n = Math.floor(round), head = (round - n) * lap;
          if (round < 0 || n > 2) continue;
          const col = head < 2.2 ? PEARL : seenBy(show[n]);
          dot(319 + 8 * Math.sin(Math.PI - i * Math.PI / 24), 77 + 8 * Math.cos(Math.PI - i * Math.PI / 24), col);
        }
        for (let i = 0; i < 8; i++) { const sp = t / 260 + i * Math.PI / 4; dot(319 + 8 * Math.sin(sp), 77 + 8 * Math.cos(sp), PEARL); }
        const n = Math.min(2, Math.floor(a / lap)), env = smooth(a / 10) * smooth((176 - a) / 24);
        glow(319, 77, 14, show[n], .3 * P.lamps * env * (n < 2 ? 1 : smooth(1 - (a - 2 * lap) / lap)));
      }
    },
    water(g, c) {
      const { t, s, P } = c, { box } = pens(g);
      // The wheel's show lies on the water under it
      if (wheel && P.lamps > .1) {
        const a = wheel.t, n = Math.floor(a / 52), env = smooth(a / 10) * smooth((176 - a) / 24) * (n < 2 ? 1 : smooth(1 - (a - 104) / 52));
        for (let i = 0; i < 15 && n < 3; i++) {
          const beat = Math.floor(t / 7 + h(i * 41) * 9), k = i * 13 + beat * 131, j = 5 * (.35 + i / 15);
          g.globalAlpha = clamp(.8 * P.lamps * env * (.95 - h(k) * .4) * (1 - .5 * i / 15) * (1 - .55 * s.fog));
          box(319 - j * h(k + 1), 88 + i, 1 + j * h(k + 2), 1, ['#ffd98a', '#ff9fb4', P.wheel][Math.min(2, n)]);
        }
        g.globalAlpha = 1;
      }
      // Rings where the water was touched: two crests going out, flattened by distance, with a dark hollow
      // inside the near one so they show on bright water too
      for (const q of rings) {
        const fade = (1 - q.t / 56) ** .9;
        for (const r of [1.5 + q.t * .34, q.t * .34 - 3.5]) {
          if (r < 1) continue;
          const tall = Math.max(1, Math.round(r * .3));
          for (let j = -tall; j <= tall; j++) {
            const out = j ? r * Math.sqrt(1 - ((Math.abs(j) - .5) / tall) ** 2) : r, inn = r * Math.sqrt(Math.max(0, 1 - ((Math.abs(j) + .5) / tall) ** 2)), y = q.y + j;
            if (y < 89 || y > 107) continue;
            g.globalAlpha = fade * (j < 0 ? .6 : 1);
            if (Math.abs(j) === tall) { box(q.x - out, y, 2 * out + 1, 1, tones.rim); if (j > 0 && r > 3) { g.globalAlpha = fade * .45; box(q.x - out + 1, y - 1, 2 * out - 1, 1, tones.dip); } }
            else { box(q.x - out, y, Math.max(1, out - inn), 1, tones.rim); box(q.x + inn + 1, y, Math.max(1, out - inn), 1, tones.rim); }
          }
        }
        if (q.t < 6) { g.globalAlpha = 1 - q.t / 6; box(q.x, q.y - 1 - Math.round(Math.sin(q.t / 6 * Math.PI) * 2), 1, 2, tones.rim); }
      }
      g.globalAlpha = 1;
      for (const q of ducks) if (q.here) bufflehead(g, q, c);
      // The seal: the one that keeps its own hours, and the one a touch brought up
      const own = this.seal(c), seals = [];
      if (own) seals.push(own);
      if (risen && risen.t > 0) seals.push({ ...risen, k: smooth(risen.t / 9) * smooth((risen.T - risen.t) / 9), turned: risen.t > 58 && risen.t < 92, nose: risen.t > 28 && risen.t < 46 });
      for (const q of seals) {
        const rows = Math.round(q.k * 6), n = KEYS.indexOf(q.nose ? 'nose' : 'seal');
        if (rows > 0) g.drawImage(sheet, n * CW, (q.turned ? CH : 0) + CH - 6, CW, rows, q.x - 6, q.y - rows + 1, CW, rows);
        g.globalAlpha = .6 * Math.sin(Math.PI * clamp(q.k)) + .55 * q.k;
        const wide = 5 + Math.round(2 * (1 - q.k) + Math.sin(t / 9 + q.x));
        box(q.x - wide - 2, q.y + 1, 3, 1, tones.rim); box(q.x + wide, q.y + 1, 3, 1, tones.rim);
        if (q.k < 1) box(q.x - 2, q.y + 2, 5, 1, tones.rim);
        g.globalAlpha = 1;
      }
      // The ferry's horn: a loose plume of steam that goes up from the mast, leans with the wind and thins out
      for (const q of puffs) {
        for (let i = 0; i < 14; i++) {
          const born = i * .7, a = q.t - born, life = 30 + h(i + 5) * 18;
          if (a < 0 || a > life) continue;
          const x = q.x + .11 * q.go * born + (h(i) - .5) * (2 + a * .17) + s.wind * s.dir * a * .22, y = 86 - 8 * (1 - Math.exp(-a / 10)) - a * .05 + (h(i + 20) - .5) * (1 + a * .07);
          g.globalAlpha = .66 * smooth(a / 2) * clamp((life - a) / 16) * (1 - .3 * P.night);
          box(x, y, a > 4 ? 2 : 1, 1, tones.steam);
          if (a > 8 && h(i + 7) > .5) box(x + 1, y - 1, 1, 1, tones.steam);
        }
      }
      g.globalAlpha = 1;
    },
    ground(g, c) {
      const { t, s, P, lamps } = c, { box } = pens(g);
      // Lamp light, so a lamp can go dark. The same glow the path used to carry
      const fog = Math.round(s.fog * 16) / 16, rain = Math.round(s.rain * 8) / 8, key = fog + ',' + rain;
      if (key !== haloKey) {
        haloKey = key;
        const hg = halo.getContext('2d'), pen = pens(hg);
        hg.clearRect(0, 0, 64, 64);
        pen.glow(32, 32, Math.round(18 + 8 * fog + 4 * rain), '#ff9f38', .44 * (1 + .35 * rain + .5 * fog));
        pen.glow(32, 32, 8, LAMP, .61);
      }
      lamps.forEach((x, i) => {
        const k = c.lampLight[i];
        if (lampAt[i]) { box(x - 3, 76, 6, 3, mix(mix('#b5d1da', INK, .1 + .55 * P.night), PEARL, k * 1.3)); if (k > .5) box(x - 2, 76, 4, 2, PEARL); }
        if (k > .004) { g.globalAlpha = clamp(k); g.drawImage(halo, x - 32, 45); g.globalAlpha = 1; }
      });
      // What a shaken tree let go of: petals and leaves flutter and lie a while, snow and drops just fall
      for (const q of flecks) {
        if (q.t < 0) continue;
        const soft = q.kind === 'petal' || q.kind === 'leaf', swing = q.lain ? 0 : Math.sin(q.seed + q.t * (q.kind === 'leaf' ? .3 : .22));
        g.globalAlpha = (soft ? clamp((80 - q.lain) / 22) : q.kind === 'dust' ? .6 : 1) * smooth(q.t / 2);
        const x = q.x + (soft ? swing * (q.kind === 'leaf' ? 2.4 : 1.5) : q.kind === 'dust' ? swing : 0);
        box(x, q.y, q.kind === 'snow' || (q.kind === 'leaf' && (q.lain || swing > -.3)) ? 2 : 1, q.kind === 'drop' ? 2 : 1, q.c);
      }
      g.globalAlpha = 1;
      // Birds on the rail, and on their way to it or from it
      const calm = !rough(c), into = s.dir < 0;
      for (const q of [...gulls, heron]) {
        if (q.on <= 0) continue;
        const big = q === heron, at = place(q, c, big ? 24 : 15, big ? 6.5 : 5.5), i = q.i ?? 5;
        if (!at.air) {
          const right = s.wind > .5 ? into : h(q.n * 3 + i) < .5, shrug = q.lift?.shrug && q.lift.t > 0;
          if (big) stamp(g, shrug || Math.sin(t / 130 + 1) > .55 ? 'hunch' : 'tall', at.x, 107, q.lift?.dir ? q.lift.dir > 0 : true);
          else if (shrug) stamp(g, 'mid', at.x, 106, right);
          else stamp(g, !calm ? 'sit' : h(Math.floor((t + i * 40) / 85) * 7 + i) < .26 ? 'look' : 'stand', at.x, 107, right);
          continue;
        }
        const wing = Math.floor((t + i * 3) / (big ? 4.5 : 2.2)) % 4, k = big ? (at.glide || wing < 2 ? 'soar' : 'beat') : at.glide ? 'mid' : ['up', 'mid', 'down', 'mid'][wing];
        stamp(g, k, at.x, at.y + (k === 'down' || k === 'beat' ? 2 : 0), at.right);
      }
    },
    front(g) { const { box } = pens(g); for (const q of bits) { g.globalAlpha = clamp((q.life - q.t) / 6); box(Math.round(q.x), Math.round(q.y), q.w, 1, q.c); } g.globalAlpha = 1; },
  };
  // What the wheels throw up is what's on the path: water, snow or leaves
  function land(x, c) {
    if (hop.landed) return; hop.landed = true; const { s, P } = c, n = 5 + streak * 2;
    const kind = s.lying > .3 || s.snow > .5 ? 'snow' : s.wet > .15 || s.rain > .1 ? 'water' : c.litter ? 'leaf' : 'dust';
    for (let i = 0; i < n * (kind === 'water' ? 2 : 1); i++) { const side = i % 2 ? 1 : -1; bits.push({ t: 0, x: x + side * 9 + side * h(i + x) * 3, y: 118, vx: side * (.25 + h(i * 3 + x) * .75), vy: -(.35 + h(i * 7 + x)) * (kind === 'leaf' ? .8 : kind === 'dust' ? .35 : 1), g: kind === 'leaf' ? .045 : .11, life: kind === 'leaf' ? 34 : 14 + h(i) * 8, w: kind === 'leaf' && i % 3 ? 2 : 1, c: kind === 'snow' ? P.snowcap : kind === 'water' ? mix(P.water[0], PEARL, .4) : kind === 'leaf' ? c.litter : mix(INK, P.glass[1], .55) }); }
  }
}
