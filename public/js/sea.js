// ─── Water and ground: wind-driven bay, ferry swell, wet puddles, railing drips, lying snow, and frost ───
import { FRIENDS, INK, LAMP, ME, PEARL, clamp, h, light, mix, pens, seeded, smooth } from './pixels.js';

const make = (w, height) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height });
const q = (v, n = 24) => Math.round(v * n);

// Deterministic roof spans matching paintLand() in waterfront.js so snow sits pixel-perfectly on every roof
export const TOWERS = [
  [311, 61, 9, 1], [322, 52, 11, 2], [335, 46, 12, 1], [345, 35, 9, 3],
  [353, 39, 6, 3], [363, 49, 11, 2], [379, 59, 10, 1], [396, 64, 9, 2],
];
export const EXTRA_BLDG = [[334, 64, 9, 2], [357, 57, 9, 1], [374, 73, 7, 1]];

function buildRoofs() {
  const out = [];
  const city = seeded(418);
  for (let x = 0; x < 520;) {
    const w = 4 + Math.floor(city() * 9);
    const y = 85 - Math.floor(city() * 9) - Math.round(25 * Math.exp(-(((x - 348) / 45) ** 2)) * city());
    if (x < 160 || x > 273) out.push({ x: x + 1, y: y - 1, w: Math.max(2, w - 3), kind: 0 });
    x += w + 1;
  }
  for (const [x, y, w, kind] of [...TOWERS, ...EXTRA_BLDG]) {
    if (x === 322) {
      for (let i = 0; i < 9; i++) out.push({ x: 323 + i, y: 49 - Math.floor(i / 2), w: 1, kind: 1 });
    } else if (x === 345) {
      out.push({ x: 347, y: 31, w: 5, kind: 1 });
    } else if (x === 374) {
      out.push({ x: 377, y: 61, w: 2, kind: 1 }, { x: 376, y: 64, w: 1, kind: 1 }, { x: 379, y: 64, w: 1, kind: 1 }, { x: 375, y: 67, w: 1, kind: 1 }, { x: 380, y: 67, w: 1, kind: 1 });
    } else {
      out.push({ x: x + 1, y: y - 3, w: Math.max(2, w - 3), kind: 1 });
    }
  }
  out.push({ x: 291, y: 35, w: 17, kind: 2 }); // Space Needle saucer rim
  const docks = seeded(854);
  for (let x = 34; x < 478; x += 8) {
    const t = Math.floor(docks() * 5) + 3;
    if (x > 166 && x < 281) continue;
    out.push({ x, y: 87 - t, w: 7, kind: 3 });
  }
  return out;
}
const ROOFS = buildRoofs();

function noise1(x, seed = 0) {
  const i = Math.floor(x), f = smooth(x - i);
  const a = h(i * 17 + seed * 131), b = h((i + 1) * 17 + seed * 131);
  return a + (b - a) * f;
}
function fbm1(x, seed = 0) {
  return noise1(x, seed) * 0.62 + noise1(x * 2.3 + 7.1, seed + 19) * 0.38;
}
function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
  const g = (a, b) => h(a * 37 + b * 197 + seed * 131);
  const top = g(ix, iy) + (g(ix + 1, iy) - g(ix, iy)) * fx;
  const bot = g(ix, iy + 1) + (g(ix + 1, iy + 1) - g(ix, iy + 1)) * fx;
  return top + (bot - top) * fy;
}
function fbm2(x, y, seed = 0) {
  return noise2(x, y, seed) * 0.64 + noise2(x * 2.1 + 5.3, y * 2.1 + 3.7, seed + 29) * 0.36;
}

function edgePines(L, R, narrow) {
  const out = [];
  for (let x = 9 * Math.floor(L / 9) - 9; x < R + 10; x += 9) {
    if (x < 89 || x > 431) out.push([x, Math.floor(28 + 15 * (1 + Math.sin(x * 1.5)))]);
  }
  if (narrow) {
    out.push([L - 7, 86], [R - 6, 90], [R - 17, 50], [R - 24, 35]);
  } else {
    for (const [x, t] of [[1, 84], [19, 67], [34, 89], [56, 55], [68, 71], [83, 46], [425, 40], [457, 66], [470, 83], [482, 60], [503, 72], [518, 91]]) {
      out.push([x, t]);
    }
  }
  return out.filter(([x, t]) => x + t * 0.3 > L && x - t * 0.3 < R);
}

const CITY_LIGHTS = [
  [155, 4, 11, 'lamp'], [298, 4, 16, 'pearl', 299], [319, 6, 20, 'wheel'], [328, 2, 13, 'lamp', 322],
  [343, 5, 26, '#ff9656', 335], [354, 3, 18, 'lamp', 353], [367, 5, 23, '#88d5ff', 363], [388, 3, 13, 'lamp', 379],
];

export function createSea() {
  let W = 0, L = 0, R = 0, narrow = false;
  let refKey = '', roofKey = '', pathKey = '', railKey = '';
  let refCanvas = null, roofCanvas = null, pathCanvas = null, railCanvas = null, pathShown = null, settling = 0, pathLamps = '', snowField = null;

  let puddleDepth = null;
  let dampField = null;

  const TRACK_OFF = 200, TRACK_LEN = 960;
  const track = new Float32Array(TRACK_LEN);
  let trackReady = false, lastRide = null;

  function initSize(c) {
    if (W === c.W && L === c.L && narrow === c.narrow) return;
    W = c.W; L = c.L; R = c.R; narrow = c.narrow;
    refKey = ''; roofKey = ''; pathKey = ''; railKey = '';
    refCanvas = make(W, 32);
    roofCanvas = make(W, 90);
    pathCanvas = make(W, 10); // y = 118..127
    pathShown = make(W, 10);
    railCanvas = make(W, 48); // y = 70..117
    buildPuddles(c.lamps);
    snowField = null;
  }
  // Where snow drifts and melts first. It only depends on the place, so it's worked out once, at the first snow
  function driftField() {
    const f = new Float32Array(W * 10 * 3);
    for (let py = 0, n = 0; py < 10; py++) {
      for (let px = 0; px < W; px++) {
        const wx = L + px;
        f[n++] = Math.max(0, fbm2(wx * 0.036, py * 0.24, 677) - 0.52) * 1.45;
        f[n++] = fbm2(wx * 0.048, py * 0.28, 613) * 0.52 + fbm2(wx * 0.13, py * 0.55, 631) * 0.18;
        f[n++] = fbm2(wx * 0.055, py * 0.42, 653);
      }
    }
    return f;
  }

  // How brightly lamp i burns right now. One that was tapped goes dark for a moment
  const glowOf = (c, i) => c.lampLight?.[i] ?? c.P.lamps;
  function buildPuddles(lamps) {
    const H = 9; // y = 119..127
    puddleDepth = new Float32Array(W * H);
    dampField = new Float32Array(W * H);

    const basins = [];
    for (const lx of lamps) {
      basins.push({ cx: lx + (lx < 260 ? 5 : -5), cy: 3.7, rx: 25, ry: 3.1, boost: 0.24 });
    }
    const fixed = [202, 256, 308, 168, 348, 86, 424, 38, 474];
    for (let i = 0; i < fixed.length; i++) {
      const cx = fixed[i];
      if (cx < L - 25 || cx > R + 25) continue;
      const main = cx === 256;
      basins.push({
        cx: cx + (main ? 0 : (h(i * 19 + 7) - 0.5) * 14),
        cy: main ? 3.8 : 3.2 + h(i * 31 + 3) * 2.2,
        rx: main ? 26 : 14 + h(i * 11 + 5) * 15,
        ry: main ? 3.2 : 2.2 + h(i * 23 + 9) * 1.3,
        boost: main ? 0.24 : 0.10 + h(i * 29 + 13) * 0.14,
      });
    }
    for (let x = Math.floor(L / 54) * 54; x < R + 40; x += 54) {
      if (x > 20 && x < 495) continue;
      const s0 = Math.abs(x * 7 + 13);
      basins.push({
        cx: x + (h(s0) - 0.5) * 22,
        cy: 3.2 + h(s0 + 3) * 2.4,
        rx: 12 + h(s0 + 7) * 15,
        ry: 2.1 + h(s0 + 11) * 1.3,
        boost: 0.06 + h(s0 + 17) * 0.15,
      });
    }

    for (const b of basins) {
      const x0 = Math.max(0, Math.floor(b.cx - b.rx - 4 - L));
      const x1 = Math.min(W - 1, Math.ceil(b.cx + b.rx + 4 - L));
      for (let py = 1; py < H; py++) {
        for (let px = x0; px <= x1; px++) {
          const wx = L + px;
          const warp = (fbm2(wx * 0.11, py * 0.55, 41) - 0.5) * 0.42;
          const dx = (wx - b.cx) / b.rx, dy = (py - b.cy) / b.ry;
          const d = Math.hypot(dx, dy) + warp;
          if (d < 1.0) {
            const val = clamp((1 - d) * 1.15 + b.boost, 0, 1);
            const idx = py * W + px;
            if (val > puddleDepth[idx]) puddleDepth[idx] = val;
          }
        }
      }
    }

    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const wx = L + px;
        const n = fbm2(wx * 0.055, py * 0.38, 83);
        const edge = py <= 1 ? 0.12 : 0;
        dampField[py * W + px] = clamp(n * 0.75 + puddleDepth[py * W + px] * 0.55 + edge);
      }
    }
  }

  // ── Cached reflection canvas (sky + mountain + city + grove + bank pines, pre-flipped) ──
  function updateRef(c) {
    const { s, P, layers } = c;
    const key = [W, layers.windows, q(s.p, 48), q(s.cover, 32), q(s.snow, 8), q(s.fog, 16), q(s.rain, 8), q(s.moon, 256), q(s.moonUp, 16), Math.round(s.day), q(s.lying ?? 0, 8)].join();
    if (key === refKey) return;
    refKey = key;

    const g = refCanvas.getContext('2d');
    g.clearRect(0, 0, W, 32);

    for (let d = 0; d < 32; d++) {
      const from = Math.round(85 - d * 1.85);
      if (from > 2) g.drawImage(layers.mirror, 0, from, W, 1, 0, d, W, 1);
    }

    g.globalAlpha = 0.6;
    for (let d = 0; d < 28; d++) {
      const from = Math.round(86 - d * 1.55);
      if (from > 28) g.drawImage(layers.grove, 0, from, W, 1, 0, d, W, 1);
    }
    g.globalAlpha = 1;

    const pines = edgePines(L, R, narrow);
    g.fillStyle = mix(INK, P.water[3], 0.34 + 0.14 * P.day);
    g.globalAlpha = 0.4;
    for (const [px, tall] of pines) {
      const rTall = Math.min(28, Math.round(tall * 0.34));
      for (let d = 0; d < rTall; d++) {
        const w = Math.max(1, Math.round((1 - d / rTall) * tall * 0.14));
        const sx = Math.round(px - L) - w;
        if (sx + w * 2 < 0 || sx >= W) continue;
        g.fillRect(sx, d, w * 2 + 1, 1);
      }
    }
    g.globalAlpha = 1;
  }

  // ── Cached roof snow canvas (buildings, Needle rim, docks) ──
  function updateRoofs(c) {
    const { s, P } = c;
    const lying = s.lying ?? 0;
    const key = [W, q(lying, 20), s.snow > 0.05 ? 1 : 0, q(s.p, 32), q(s.cover, 16), q(s.fog, 16)].join();
    if (key === roofKey) return;
    roofKey = key;

    const g = roofCanvas.getContext('2d');
    g.clearRect(0, 0, W, 90);
    if (lying <= 0.04) return;

    g.setTransform(1, 0, 0, 1, -L, 0);
    const { box } = pens(g);
    const dusk = P.w.sunset + P.w.sunrise;
    const topCol = mix(P.snowcap, P.sky[5], 0.16 * dusk);
    const shadeCol = mix(topCol, P.peak[2], 0.38);
    const melting = s.snow < 0.05;

    for (let i = 0; i < ROOFS.length; i++) {
      const r = ROOFS[i];
      if (r.x + r.w < L || r.x > R) continue;
      const baseBias = r.kind === 2 ? -0.08 : r.kind === 3 ? -0.04 : 0;
      for (let dx = 0; dx < r.w; dx++) {
        const wx = r.x + dx;
        const sunMelt = melting ? (1 - dx / Math.max(1, r.w)) * 0.22 : 0;
        const patch = fbm1(wx * 0.18 + i * 3.7, 211) * 0.58 + baseBias + sunMelt;
        if (lying < 0.08 + patch * 0.72) continue;
        const depth = clamp((lying - (0.08 + patch * 0.72)) / 0.42);
        box(wx, r.y, 1, 1, depth > 0.35 ? topCol : shadeCol);
        if (depth > 0.78 && r.w >= 6 && dx > 0 && dx < r.w - 1 && h(wx * 13 + i) > 0.45) {
          box(wx, r.y - 1, 1, 1, topCol);
        }
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ── Cached static rail + lamp snow & frost canvas (y = 70..117) ──
  function updateRail(c) {
    const { s, P, lamps } = c;
    const lying = s.lying ?? 0, frost = s.frost ?? 0;
    const key = [W, q(lying, 20), q(frost, 16), s.snow > 0.05 ? 1 : 0, q(s.p, 32), q(s.cover, 16), q(P.lamps, 16)].join();
    if (key === railKey) return;
    railKey = key;

    const g = railCanvas.getContext('2d');
    g.clearRect(0, 0, W, 48);
    if (lying <= 0.04 && frost <= 0.04) return;

    g.setTransform(1, 0, 0, 1, -L, -70);
    const { box, dot } = pens(g);
    const dusk = P.w.sunset + P.w.sunrise;
    const snowTop = mix(mix(P.snowcap, P.sky[5], 0.18 * dusk), P.peak[2], 0.5 * P.night);
    const snowMid = mix(snowTop, P.peak[1], 0.34);
    const snowLamp = mix(snowTop, LAMP, 0.36 * P.lamps);
    const frostHi = mix(P.sky[5], '#eef8ff', 0.74 - 0.18 * P.night);
    const frostLo = mix(P.glass[2], '#cde7ff', 0.56 - 0.16 * P.night);
    const melting = s.snow < 0.05;

    if (frost > 0.04) {
      for (let x = Math.floor(L); x < R; x++) {
        const n = fbm1(x * 0.22, 307);
        const postMod = ((x - 5) % 15 + 15) % 15;
        const onPost = postMod < 2;
        if (frost > n * 0.74 - (onPost ? 0.14 : 0)) {
          dot(x, 108, h(x * 19 + 5) < frost * 0.68 ? frostHi : frostLo);
          if (lying < 0.25 && frost > 0.36 && h(x * 31 + 2) < frost * 0.48) dot(x, 107, frostLo);
          if (onPost && frost > 0.24) {
            const len = Math.min(6, Math.floor(1 + frost * 5 * h(x * 7 + 3)));
            for (let dy = 1; dy <= len; dy++) {
              if (h(x * 11 + dy * 23) < frost * 0.76) dot(x, 108 + dy, dy < 2 ? frostHi : frostLo);
            }
          }
        }
      }
      for (const lx of lamps) {
        if (frost > 0.18) {
          for (let dx = -4; dx <= 3; dx++) {
            if (h((lx + dx) * 13) < frost * 0.78) dot(lx + dx, 73, dx === -4 || dx === 3 ? frostLo : frostHi);
          }
        }
      }
    }

    if (lying > 0.04) {
      for (let x = Math.floor(L); x < R; x++) {
        if (lamps.some((lx) => x === lx || x === lx - 1)) continue; // the lamp posts stand in front
        const postDist = Math.abs((((x - 5.5) % 15) + 15) % 15 - 7.5);
        const postBonus = postDist > 5.5 ? -0.08 : 0;
        let lampMelt = 0;
        for (const lx of lamps) {
          const d = Math.abs(x - lx);
          if (d < 18) lampMelt = Math.max(lampMelt, (1 - d / 18) * (melting ? 0.36 : 0.06) * (0.45 + 0.55 * P.lamps));
        }
        const sunPatch = melting ? Math.max(0, fbm1(x * 0.052, 461) - 0.40) * 0.74 : 0;
        const patch = fbm1(x * 0.075, 409) * 0.5 + fbm1(x * 0.28, 421) * 0.16 + postBonus + lampMelt + sunPatch;
        if (lying < 0.07 + patch * 0.84) continue;

        const amt = clamp((lying - (0.07 + patch * 0.84)) / 0.44);
        const minLamp = lamps.length ? Math.min(...lamps.map((lx) => Math.abs(x - lx))) : 99;
        const col = minLamp < 22 && P.lamps > 0.2 ? mix(snowTop, snowLamp, clamp(1 - minLamp / 22)) : snowTop;
        box(x, 107, 1, 1, amt > 0.26 ? col : snowMid);
        if (amt > 0.48 && h(x * 29 + 1) > 0.38) dot(x, 108, snowMid);
        if (amt > 0.72 && fbm1(x * 0.14, 439) > 0.44) dot(x, 106, col);
      }

      for (const lx of lamps) {
        const capW = Math.round(clamp(lying * 1.25) * 5);
        for (let dx = -capW; dx < capW; dx++) {
          const edge = Math.abs(dx + 0.5) / Math.max(1, capW);
          if (melting && Math.abs(dx) < 2 && P.lamps > 0.5 && lying < 0.65) continue;
          dot(lx + dx, 73, edge > 0.75 ? snowMid : snowTop);
          if (lying > 0.52 && Math.abs(dx) <= 2) dot(lx + dx, 72, snowTop);
        }
        if (lying > 0.25) box(lx - 2, 71, 4, 1, snowTop);
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // Snow and wet are painted in steps, so what shows eases from one to the next
  function easePath(dt) {
    const g = pathShown.getContext('2d'), k = dt > 0 && settling > 0 ? 1 - 0.76 ** dt : 1;
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = k;
    g.fillRect(0, 0, W, 10);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(pathCanvas, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    settling = k < 1 ? settling - dt : 0;
  }

  // ── Cached static path canvas (y = 118..127): wet darkening, puddles, reflections, snow blanket + melt patches ──
  function updatePath(c) {
    const { s, P, lamps } = c, lit = lamps.map((_, i) => glowOf(c, i));
    const wet = s.wet ?? 0, lying = s.lying ?? 0, frost = s.frost ?? 0;
    const key = [W, q(wet, 24), q(lying, 24), q(frost, 16), s.snow > 0.05 ? 1 : 0, q(s.p, 36), q(s.cover, 16), q(P.lamps, 16)].join();
    const lampKey = lit.map((v) => q(v, 8)).join();
    if (key === pathKey && lampKey === pathLamps) return;
    // Weather eases in. A lamp that was tapped shows at once
    if (key !== pathKey) settling = pathKey ? 24 : 0;
    pathKey = key;
    pathLamps = lampKey;

    const g = pathCanvas.getContext('2d');
    g.clearRect(0, 0, W, 10);
    if (wet <= 0.04 && lying <= 0.04 && frost <= 0.04) return;

    const { dot } = pens(g);
    const dusk = P.w.sunset + P.w.sunrise;
    const melting = s.snow < 0.05;

    // ── A. Wet path & puddles (also revealed as damp/meltwater inside snow melt patches) ──
    const effWet = Math.max(wet, melting && lying > 0.05 && lying < 0.90 ? 0.48 * smooth((0.94 - lying) * 2.2) : 0);
    if (effWet > 0.04) {
      const darkDry = '#050b16';
      const wetCurb = mix(P.glass[1], INK, clamp(effWet * 0.65));
      // Mirror gradient inside puddles: darker railing reflection at top (py=1), brightest sky mirror mid-puddle (py=2..4), deeper sky below
      const skyTop = mix(INK, P.sky[2], 0.20 + 0.08 * P.day + 0.08 * dusk);
      const skyHi = mix(INK, P.sky[4], 0.34 + 0.14 * P.day + 0.12 * dusk);
      const skyMid = mix(INK, P.sky[3], 0.27 + 0.11 * P.day + 0.10 * dusk);
      const skyLo = mix(INK, P.sky[2], 0.20 + 0.07 * P.day + 0.07 * dusk);
      const dampSheen = mix(darkDry, P.sky[3], 0.11 + 0.08 * effWet);
      const puddleThresh = clamp(1.02 - effWet * 0.92, 0.08, 0.98);

      for (let px = 0; px < W; px++) {
        const d0 = dampField[px];
        if (effWet > (1 - d0) * 0.85) {
          dot(px, 1, effWet > 0.55 && d0 > 0.55 ? mix(wetCurb, skyHi, 0.34) : wetCurb);
        }
      }

      for (let py = 1; py < 9; py++) {
        const rowOff = py * W;
        const skyRow = py === 1 ? skyTop : py < 4 ? skyHi : py < 6 ? skyMid : skyLo;
        for (let px = 0; px < W; px++) {
          const depth = puddleDepth[rowOff + px];
          const damp = dampField[rowOff + px];
          const isPuddle = effWet > 0.16 && depth > puddleThresh;

          if (isPuddle) {
            const edge = depth - puddleThresh;
            let col = edge < 0.06 ? darkDry : skyRow;
            if (edge >= 0.06) {
              const wx = L + px;
              const onPost = ((wx - 5) % 15 + 15) % 15 < 2;
              if (onPost && py < 6) col = mix(col, INK, 0.42 * (1 - py / 7));
              // Subtle sky-band glint across puddle water
              if ((py === 2 || py === 4) && h(wx * 7 + py * 31) > 0.55) col = mix(col, P.sky[5], 0.18);
              for (const [i, lx] of lamps.entries()) {
                if (lit[i] < 0.08) continue;
                const dx = Math.abs(wx - lx);
                const spread = 3.6 + (py - 1) * 1.45;
                if (dx < spread * 2.2) {
                  const k = clamp(1 - dx / (spread * 1.65)) * clamp(1 - (py - 1) * 0.11) * lit[i];
                  const core = dx < 2.2 + (py - 1) * 0.35 && py < 6;
                  const lampCol = core ? mix(LAMP, PEARL, 0.5 * (1 - py / 7)) : mix('#b86832', LAMP, 0.55);
                  col = mix(col, lampCol, clamp(k * 0.92));
                }
              }
            }
            dot(px, py + 1, col);
          } else if (effWet > (1 - damp) * 0.72) {
            let col = damp > 0.62 && effWet > 0.4 ? dampSheen : darkDry;
            if (lit.some((v) => v > 0.08)) {
              const wx = L + px;
              for (const [i, lx] of lamps.entries()) {
                const dx = Math.abs(wx - lx);
                if (dx < 26) {
                  const k = clamp(1 - dx / 26) * clamp(1 - (py - 1) * 0.14) * effWet * lit[i] * 0.34;
                  col = mix(col, '#c47a38', k);
                }
              }
            }
            dot(px, py + 1, col);
          }
        }
      }
    }

    // ── B. Frost glaze along the cold curb (y = 119 -> row 1) ──
    if (frost > 0.08 && lying < 0.45) {
      const frostCurb = mix(P.glass[1], '#e6f4ff', 0.64 * frost * (1 - lying * 1.6));
      for (let px = 0; px < W; px++) {
        const wx = L + px;
        if (fbm1(wx * 0.19, 503) < frost * 0.84) dot(px, 1, frostCurb);
      }
    }

    // ── C. Lying snow blanket on the path (y = 118..127 -> rows 0..9), melting organically in patches ──
    if (lying > 0.04) {
      const snowTop = mix(mix(P.snowcap, P.sky[5], 0.16 * dusk), P.peak[2], 0.5 * P.night);
      const snowShade = mix(snowTop, P.peak[1], 0.30);
      const snowDeep = mix(snowTop, P.glass[2], 0.52);
      const snowLamp = mix(snowTop, LAMP, 0.34 * P.lamps);

      snowField ??= driftField();
      for (let py = 0; py < 10; py++) {
        for (let px = 0; px < W; px++) {
          const wx = L + px, at = (py * W + px) * 3;
          const shelter = py <= 1 ? -0.14 : py >= 8 ? -0.06 : 0.04;
          let lampMelt = 0, lampGlow = 0;
          for (const [i, lx] of lamps.entries()) {
            const dx = Math.abs(wx - lx), d = Math.hypot(dx * 0.48, (py - 3.5) * 1.4);
            if (d < 19) {
              const near = clamp(1 - d / 19);
              lampGlow = Math.max(lampGlow, near * (P.lamps > 0.15 ? clamp(lit[i] / P.lamps) : 0));
              if (melting) lampMelt = Math.max(lampMelt, near * 0.58 * (0.45 + 0.55 * P.lamps));
            }
          }
          // Sun-exposed horizontal melt basins open organically into damp dark patches when not snowing
          const sunMelt = melting && py >= 2 && py <= 8 ? snowField[at] : 0;
          const patch = snowField[at + 1] + shelter + lampMelt + sunMelt;
          const thresh = 0.06 + patch * 0.78;
          if (lying < thresh) continue;

          const cov = clamp((lying - thresh) / 0.22);
          const driftWave = snowField[at + 2];
          let col = py === 0 ? snowShade
            : py === 1 ? snowTop
            : cov < 0.32 ? snowDeep
            : driftWave < 0.42 ? snowShade
            : snowTop;
          if (py === 2 && driftWave < 0.55) col = mix(col, snowShade, 0.42);
          if (lampGlow > 0.05 && P.lamps > 0.15) col = mix(col, snowLamp, lampGlow * 0.72);
          dot(px, py, col);
        }
      }
    }
  }

  // ── Helper: crisp rider reflection mirrored inside puddles ──
  function drawRiderReflection(g, x, kit, c, effWet, up) {
    const { s, P } = c;
    const puddleThresh = clamp(1.02 - effWet * 0.92, 0.08, 0.98);
    const put = (wx, wy, col, a) => {
      const px = Math.round(wx - L), py = Math.round(wy - 119);
      if (px < 0 || px >= W || py < 1 || py >= 9) return;
      const depth = puddleDepth[py * W + px];
      const inPuddle = depth > puddleThresh + 0.04;
      const alphaK = inPuddle ? a : dampField[py * W + px] > 0.62 ? a * 0.30 : 0;
      if (alphaK < 0.04) return;
      g.globalAlpha = clamp(alphaK);
      g.fillStyle = col;
      g.fillRect(Math.round(wx), Math.round(wy), 1, 1);
    };

    // A hop lifts the reflection out of the puddle, and landing brings it back
    const k = clamp((effWet - 0.14) / 0.55) * clamp(1 - up / 5), run = s.outing?.sport === 'run';
    if (k <= 0) return;
    const rippleShift = s.rain > 0.05 ? Math.round(Math.sin(c.t * 0.4 + x * 0.3) * s.rain) : 0;
    const wheelCol = mix(P.glass[2], INK, 0.36);
    const frameCol = mix(kit.frame, P.sky[4], 0.16);
    const topCol = mix(kit.top[1], P.sky[4], 0.14);
    const topHi = mix(kit.top[0], P.sky[4], 0.18);
    const hatCol = mix(kit.hat, P.sky[5], 0.22);

    for (const wx of run ? [] : [x - 9, x + 9]) {
      for (let dx = -3; dx <= 3; dx++) put(wx + dx, 120, wheelCol, 0.62 * k);
      for (let dx = -2; dx <= 2; dx++) put(wx + dx + rippleShift, 121, wheelCol, 0.45 * k);
    }
    if (run) for (const dx of [-3, -2, 2, 3]) for (const y of [120, 121]) put(x + dx, y, wheelCol, 0.6 * k);
    for (let dx = run ? -2 : -6; dx <= (run ? 2 : 6); dx++) put(x + dx + rippleShift, 122, run ? wheelCol : frameCol, 0.64 * k);
    for (let dx = -4; dx <= 3; dx++) put(x + dx, 123, dx < 0 ? topHi : topCol, 0.74 * k);
    for (let dx = -3; dx <= 4; dx++) put(x + dx - rippleShift, 124, topCol, 0.64 * k);
    for (let dx = 1; dx <= 5; dx++) put(x + dx, 125, hatCol, 0.48 * k);
    if (P.lamps > 0.12 && !run) {
      const pulse = 0.55 + 0.45 * Math.sin(c.t / 7);
      for (let dy = 0; dy < 4; dy++) {
        put(x + 10 + dy, 120 + dy, PEARL, (0.86 - dy * 0.18) * P.lamps * k);
        put(x + 11 + dy, 120 + dy, LAMP, (0.64 - dy * 0.13) * P.lamps * k);
        put(x - 7, 120 + dy, '#ff4936', (0.84 - dy * 0.16) * P.lamps * pulse * k);
        put(x - 8, 120 + dy, '#ff4936', (0.50 - dy * 0.11) * P.lamps * pulse * k);
      }
    }
    g.globalAlpha = 1;
  }

  return {
    step(dt, c) {
      initSize(c);
      const { s } = c;
      const lying = s.lying ?? 0;
      if (lying <= 0.08) {
        if (trackReady) { track.fill(0); trackReady = false; lastRide = null; }
        return;
      }

      if (!trackReady) {
        trackReady = true;
        const rX = c.ride ?? 254;
        const from = Math.max(0, Math.floor(L + TRACK_OFF));
        const to = Math.min(TRACK_LEN - 1, Math.ceil((s.snow > 0.1 ? rX - 2 : R) + TRACK_OFF));
        for (let i = from; i <= to; i++) {
          const wx = i - TRACK_OFF;
          const behindRider = wx <= rX;
          if (!behindRider && s.snow > 0.1) continue;
          const ageFade = s.snow > 0.1 ? clamp(1 - (rX - wx) / 280) : 1;
          // Distinctly deeper/fresher track behind the rider vs fainter older track ahead on clear snowy days
          const wear = behindRider ? (0.72 + 0.28 * ageFade) : 0.34;
          track[i] = clamp(wear * (0.82 + 0.18 * fbm1(wx * 0.09, 701)));
        }
        lastRide = c.ride;
        return;
      }

      if (dt <= 0) return;

      if (s.snow > 0.04) {
        const fill = 0.0015 * s.snow * dt;
        const i0 = Math.max(0, Math.floor(L + TRACK_OFF));
        const i1 = Math.min(TRACK_LEN - 1, Math.ceil(R + TRACK_OFF));
        for (let i = i0; i <= i1; i++) {
          if (track[i] > 0) track[i] = Math.max(0, track[i] - fill);
        }
      }

      if (c.ride !== null && c.ride !== undefined) {
        const a = lastRide !== null && Math.abs(c.ride - lastRide) < 40 ? Math.min(lastRide, c.ride) : c.ride - 8;
        const b = lastRide !== null && Math.abs(c.ride - lastRide) < 40 ? Math.max(lastRide, c.ride) : c.ride + 8;
        for (let x = Math.floor(a - 9); x <= Math.ceil(b + 9); x++) {
          const idx = x + TRACK_OFF;
          if (idx >= 0 && idx < TRACK_LEN) track[idx] = Math.min(1, track[idx] + 0.32 * dt);
        }
      }
      lastRide = c.ride;
    },

    // ── Snow on distant skyline roofs, Space Needle saucer, and docks ──
    behind(g, c) {
      initSize(c);
      updateRoofs(c);
      if ((c.s.lying ?? 0) > 0.04) g.drawImage(roofCanvas, L, 0);
    },

    // ── Living Elliott Bay: glassy mirror -> calm ripples -> chop -> whitecaps & streaks, rain rings, ferry swell ──
    water(g, c) {
      initSize(c);
      updateRef(c);
      const { s, P, t, flow, FLOOR, layers, ferry, sun, moon } = c;
      const { box, dot } = pens(g);
      const [shine, bay, sea, deep] = P.water;
      const wall = P.glass[0];
      const wind = s.wind, gust = s.gust ?? 0, dir = s.dir ?? 1;
      const effWind = clamp(wind + gust * 0.34);
      const deadGlass = 1 - smooth((effWind - 0.08) / 0.18);
      const chop = smooth((effWind - 0.16) / 0.62);
      const calm = 1 - chop;
      const storm = smooth((effWind - 0.56) / 0.40);

      // 1. Base water gradient + deeper slate tone in windstorm
      g.drawImage(layers.base, L, FLOOR);
      if (storm > 0.05) {
        g.globalAlpha = 0.24 * storm;
        box(L, FLOOR + 2, W, 30, deep);
        g.globalAlpha = 1;
      }

      // 2. Reflections of mountain, skyline, docks, and shoreline trees
      for (let d = 0; d < 32; d++) {
        const y = FLOOR + d;
        g.globalAlpha = clamp((0.66 - 0.38 * chop) - d * (0.011 - 0.004 * chop)) * (1 - 0.65 * s.fog);
        const gentleRipple = (1 - deadGlass) * Math.sin(t * 0.05 + flow.eff * 0.16 - d * 0.58 * dir) * (0.45 + d * 0.045);
        const chopDisp = chop > 0.02
          ? (Math.sin(t * 0.14 + flow.eff * 0.2 + d * 1.65 * dir) * (1.3 + d * 0.12) +
             (h(d * 7 + Math.floor(t * 0.3 + flow.eff * 0.65)) - 0.5) * (1.8 + d * 0.24)) * chop
          : 0;
        const dx = Math.round(gentleRipple + chopDisp);
        const srcD = chop > 0.16
          ? clamp(d + Math.round(Math.sin(t * 0.18 + d * 2.1) * chop * 1.6), 0, 31)
          : d;
        g.drawImage(refCanvas, 0, srcD, W, 1, L + dx, y, W, 1);
      }
      g.globalAlpha = 1;

      // 3a. Delicate horizontal water-sheen lines in calm/overcast (pewter-silver PNW water feel)
      if (calm > 0.15) {
        const overcastBoost = s.cover * 0.06;
        const nRib = Math.round(W * (0.06 + 0.10 * (1 - deadGlass) + overcastBoost));
        const hiCol = mix(shine, P.sky[5], 0.38);
        const loCol = mix(bay, wall, 0.26);
        for (let i = 0; i < nRib; i++) {
          const d = 1 + Math.floor(h(i * 13 + 7) * 29);
          const rawX = h(i * 19 + 3) * W + (0.04 * flow.way + 0.14 * flow.gale) * (0.5 + d * 0.03) + Math.sin(t * 0.03 + i) * 2;
          const x = L + ((rawX % W) + W) % W;
          const len = 4 + Math.floor(h(i * 23) * (8 + d * 0.42));
          const pulse = 0.5 + 0.5 * Math.sin(t * 0.05 + i * 2.3);
          g.globalAlpha = calm * (0.08 + (0.14 + overcastBoost) * (1 - deadGlass * 0.6) * pulse) * (0.6 + 0.4 * (d / 30));
          box(x, FLOOR + d, len, 1, i % 3 === 0 ? hiCol : loCol);
        }
        g.globalAlpha = 1;
      }

      // 3b. Directional wind chop (rhythmic wavelets with dark trough + sky-catching crest)
      if (chop > 0.05) {
        const nChop = Math.round(W * (0.12 + 0.34 * chop));
        const crestHi = mix(shine, P.sky[5], 0.50 - 0.18 * P.night);
        const crestMid = mix(bay, shine, 0.45);
        const troughLo = mix(deep, INK, 0.48 + 0.20 * storm);
        for (let i = 0; i < nChop; i++) {
          const d = 1 + Math.floor(h(i * 17 + 11) * 29);
          const persp = 0.42 + d / 24;
          const rawX = h(i * 29 + 5) * W + (0.14 * flow.way + 0.65 * flow.gale) * persp;
          const x = L + ((rawX % W) + W) % W;
          const w = Math.max(2, Math.round((2 + h(i * 7) * 5.2) * persp));
          const phase = 0.5 + 0.5 * Math.sin(t * 0.14 + flow.eff * 0.18 + i * 3.1);
          if (d < 30 && (i % 2 === 0 || storm > 0.3)) {
            g.globalAlpha = chop * (0.28 + 0.30 * phase + 0.16 * storm);
            box(x + (dir > 0 ? -1 : 1), FLOOR + d + 1, w + 1, 1, troughLo);
          }
          g.globalAlpha = chop * (0.28 + 0.36 * phase);
          box(x, FLOOR + d, w, 1, i % 4 === 0 ? crestHi : crestMid);
        }
        g.globalAlpha = 1;
      }

      // 3c. Tapered breaking whitecaps (shadowed trough + soft foam base + crisp white lip + downwind spray fleck)
      if (effWind > 0.42) {
        const capK = smooth((effWind - 0.42) / 0.44);
        const nCaps = Math.round(W * (0.07 + 0.1 * storm) * capK);
        const foam = mix(shine, '#ffffff', 0.66 - 0.22 * P.night);
        const foamMid = mix(shine, '#ffffff', 0.48 - 0.16 * P.night);
        const trough = mix(deep, INK, 0.60);
        for (let i = 0; i < nCaps; i++) {
          const period = 16 + (i % 7) * 4;
          const cycle = (t / period + h(i * 31 + 19)) % 1;
          const beat = Math.floor(t / period + h(i * 31 + 19));
          const env = Math.sin(Math.PI * cycle);
          if (env < 0.08) continue;
          const d = 2 + Math.floor(h(i * 11 + beat * 37) * 26);
          const persp = 0.45 + d / 24;
          const x = Math.round(L + h(i * 13 + beat * 53) * W + cycle * (5 + effWind * 12) * persp * dir);
          const w = Math.max(2, Math.round((2.6 + h(i * 5 + beat) * 5.6) * persp));
          // Shadowed trough right beneath the breaking wave
          g.globalAlpha = (0.48 + 0.24 * storm) * capK * env;
          box(x - 1, FLOOR + d + 1, w + 2, 1, trough);
          // Softer foam shoulder
          g.globalAlpha = (0.45 + 0.26 * storm) * capK * env;
          box(x - dir, FLOOR + d, w + 1, 1, foamMid);
          // Tapered bright white crest lip
          const coreW = Math.max(1, Math.round(w * 0.65));
          const coreX = dir > 0 ? x + w - coreW : x;
          g.globalAlpha = (0.72 + 0.26 * storm) * capK * env;
          box(coreX, FLOOR + d, coreW, 1, foam);
        }
        g.globalAlpha = 1;
      }

      // 4. Light reflections (city skyline, sun, moon) — banded ripples in calm, dancing glints in chop
      const shimmer = (x, wide, len, col, power, id, isCelestial = false) => {
        if (power <= 0.03) return;
        for (let i = 0; i < len; i++) {
          const u = i / len;
          const sway = Math.sin(t * 0.055 + flow.eff * 0.16 - i * 0.55 * dir + id) * (0.35 + chop * (1.2 + i * 0.14));
          if (isCelestial && chop < 0.28) {
            const env = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.75 + 0.35) * (1 - 0.55 * u);
            const band = 0.5 + 0.5 * Math.sin(i * 1.65 - t * 0.08 + id);
            if (i > 4 && band < 0.26 && h(id * 29 + i) < 0.5) continue;
            const w = Math.max(2, Math.round(wide * env * (0.55 + 0.45 * band)));
            g.globalAlpha = clamp(power * (0.55 + 0.4 * band) * (1 - 0.55 * u));
            box(x - w * 0.5 + sway, FLOOR + i, w, 1, col);
            if (band > 0.62 && h(id * 53 + i) > 0.42) {
              const side = (i + id) % 2 ? 1 : -1;
              g.globalAlpha = clamp(power * 0.36 * (1 - 0.6 * u));
              box(x + side * (w * 0.5 + 2 + h(id * 17 + i) * 3) + sway, FLOOR + i, 2, 1, col);
            }
          } else if (chop < 0.22) {
            const breath = 0.72 + 0.28 * Math.sin(t * 0.07 + i * 0.9 + id * 3);
            if (i > 3 && h(id * 43 + i) < 0.18) continue;
            g.globalAlpha = clamp(power * breath * (1 - 0.52 * u) * 0.85);
            const w = Math.max(1, Math.round(wide * (0.55 + 0.45 * (1 - u * 0.4)) * (0.65 + 0.35 * h(id * 37 + i))));
            box(x - w * 0.5 + sway, FLOOR + i, w, 1, col);
          } else {
            const spread = wide * (0.55 + chop * 1.05);
            const wRow = spread * (0.35 + u * 0.95);
            const beat = Math.floor(t * 0.07 + flow.eff * 0.26 + h(id * 41 + i) * 9);
            const a = id * 97 + i * 13 + beat * 131;
            g.globalAlpha = clamp(power * (0.95 - h(a) * 0.42) * (1 - 0.5 * u));
            box(x - wRow * h(a + 1) + sway, FLOOR + i, 1 + wRow * h(a + 2), 1, col);
            if (h(a + 3) > 0.36) box(x + wRow * h(a + 4) + sway, FLOOR + i, 1 + h(a + 5) * wRow * 0.5, 1, col);
          }
        }
        g.globalAlpha = 1;
      };

      const wetter = 1 + 0.32 * s.rain;
      if (P.lamps > 0.1) {
        const cityPow = 0.84 * P.lamps * (1 - 0.55 * s.fog);
        for (let i = 0; i < CITY_LIGHTS.length; i++) {
          const [cx, cw, cl, ck, building] = CITY_LIGHTS[i];
          const col = ck === '#88d5ff' ? mix(ck, LAMP, 0.7 * (P.w.sunset + P.w.sunrise)) : ck === 'lamp' ? LAMP : ck === 'pearl' ? PEARL : ck === 'wheel' ? P.wheel : ck;
          const change = building === 299 ? c.deck : c.homes.get(building)?.shine ?? 0;
          shimmer(cx, cw, Math.round(cl * wetter), col, cityPow * (1 + .8 * change), i + 1, false);
        }
        // A few longer splinters of warm light under the windows that just came on
        for (const [x, q] of c.homes) {
          if (q.shine > 0) shimmer(x + q.w / 2, q.w * .58, Math.round((88 - q.y) * .52 * wetter), LAMP, cityPow * q.shine * .84, x);
        }
      }
      const full = Math.sin(Math.PI * s.moon);
      if (sun) {
        const k = P.seen * (0.3 + 0.7 * P.disc) * clamp((80 - sun.y) / 14) * (1 - 0.34 * P.day);
        shimmer(sun.x, 18, 26, mix('#ffa048', '#c1f7ff', P.day), k, 21, true);
        shimmer(sun.x + 1, 9, 22, P.sun, k, 22, true);
      }
      if (moon && P.night > 0.3) {
        const k = 0.68 * P.disc * full * smooth(P.night) * clamp((86 - moon.y) / 20);
        shimmer(moon.x, 17, 25, '#60bafe', k, 23, true);
        shimmer(moon.x + 1, 9, 21, light.night.sun, k, 24, true);
      }

      // 5. Rain rings on Elliott Bay — hollow foreshortened elliptical pixel rings, sized by s.rain
      if (s.rain > 0.03) {
        const bright = P.day + P.w.sunrise * 0.8;
        const ringHi = mix(shine, bright > 0.45 ? '#f6fcff' : '#c8e0f8', 0.74);
        const ringLo = mix(deep, INK, 0.38);
        const nRings = Math.round(W * (0.045 + 0.12 * s.rain));
        const maxR = 2.4 + s.rain * 4.8;
        const fallen = t * 0.068 + flow.rain * 0.05;
        for (let i = 0; i < nRings; i++) {
          const cycle = (fallen + h(i * 23 + 7) * 11) % 1;
          const beat = Math.floor(fallen + h(i * 23 + 7) * 11);
          const seed = i * 43 + beat * 97;
          const x = Math.round(L + h(seed) * W);
          const d = 2 + Math.floor(h(seed + 11) * 26);
          const y = FLOOR + d;
          if (y === 108 || y === 109) continue;
          const persp = 0.48 + d / 24;
          const rx = Math.max(1, Math.round(cycle * maxR * persp));
          const fade = Math.sin(Math.PI * Math.sqrt(cycle)) * (0.48 + 0.42 * s.rain);
          if (fade < 0.08) continue;

          if (cycle < 0.15 && s.rain > 0.32) {
            g.globalAlpha = clamp(fade * 1.2);
            dot(x, y - 1, ringHi);
            dot(x, y, ringHi);
          } else if (rx === 1) {
            g.globalAlpha = clamp(fade * 0.85);
            dot(x - 1, y, ringHi);
            dot(x + 1, y, ringHi);
          } else if (rx === 2) {
            g.globalAlpha = clamp(fade);
            dot(x - 2, y, ringHi);
            dot(x + 2, y, ringHi);
            g.globalAlpha = clamp(fade * 0.56);
            box(x - 1, y - 1, 3, 1, ringHi);
            if (y + 1 < 118) {
              g.globalAlpha = clamp(fade * 0.46);
              box(x - 1, y + 1, 3, 1, ringLo);
            }
          } else {
            const arcW = Math.max(2, rx * 2 - 3);
            const arcX = x - Math.floor(arcW / 2);
            g.globalAlpha = clamp(fade);
            dot(x - rx, y, ringHi);
            dot(x + rx, y, ringHi);
            if (rx >= 5) {
              dot(x - rx + 1, y, ringHi);
              dot(x + rx - 1, y, ringHi);
            }
            g.globalAlpha = clamp(fade * 0.68);
            box(arcX, y - 1, arcW, 1, ringHi);
            if (y + 1 < 118) {
              g.globalAlpha = clamp(fade * 0.56);
              box(arcX, y + 1, arcW, 1, ringHi);
            }
            if (y + 2 < 118 && rx >= 4) {
              g.globalAlpha = clamp(fade * 0.36);
              box(arcX + 1, y + 2, Math.max(1, arcW - 2), 1, ringLo);
            }
          }
        }
        g.globalAlpha = 1;
      }

      // 6. Swell, bow wave, delicate Kelvin V-wake, and hull reflection under the ferry
      const fx = Math.round(ferry.x), go = ferry.go, back = -go;
      if (fx > L - 72 && fx < R + 72) {
        const swellPhase = t / 28 + fx * 0.03;
        const swellAmp = 0.45 + 0.55 * effWind;
        const bob = Math.round(0.5 + swellAmp * Math.sin(swellPhase));
        const waterline = 101 + bob;
        const foam = mix(P.peak[2], '#ffffff', 0.55 - 0.2 * P.night);
        const wakeHi = mix(shine, P.peak[2], 0.52);
        const wakeLo = mix(deep, INK, 0.48);

        // 6a. Ferry hull & cabin reflection directly beneath waterline
        const hullRefAlpha = 0.44 - 0.2 * chop;
        for (let r = 0; r < 7; r++) {
          const ry = waterline + 1 + r;
          const wobble = Math.round(Math.sin(t * 0.1 + flow.eff * 0.2 + r * 1.4) * (0.35 + chop * 1.6));
          const rw = Math.max(8, 31 - r * 3);
          g.globalAlpha = hullRefAlpha * (1 - r / 8);
          const col = r < 2 ? wall : r === 2 ? '#18605f' : mix(P.snowcap, bay, 0.52);
          box(fx - Math.floor(rw / 2) + wobble, ry, rw, 1, col);
        }
        if (P.lamps > 0.2) {
          for (let i = -12; i <= 12; i += 4) {
            const q0 = h(i + 40 + Math.floor(t / 7));
            g.globalAlpha = (0.50 - 0.14 * chop) * P.lamps * (0.55 + 0.45 * q0);
            box(fx + i + Math.round((q0 - 0.5) * (1 + chop * 2)), waterline + 2 + Math.floor(q0 * 3), 2, 1, LAMP);
          }
        }
        g.globalAlpha = 1;

        // 6b. Rolling swell trough & crest surging along the hull waterline
        for (let dx = -15; dx <= 15; dx += 5) {
          const waveY = Math.round(Math.sin(swellPhase + dx * 0.16) * (0.55 + 0.45 * effWind));
          const sy = waterline + (waveY > 0 ? 1 : 0);
          g.globalAlpha = 0.38 + 0.22 * swellAmp;
          box(fx + dx - 1, sy + 1, 4, 1, wakeLo);
          g.globalAlpha = 0.44 + 0.24 * swellAmp;
          box(fx + dx, sy, 3, 1, dx * go > 8 ? foam : wakeHi);
        }

        // 6c. Bow wave curl & prow spray
        const bowX = fx + go * 17;
        const surge = 0.5 + 0.5 * Math.sin(swellPhase * 1.5);
        g.globalAlpha = 0.80 + 0.18 * surge;
        box(bowX - (go > 0 ? 1 : 3), waterline, 5, 1, foam);
        dot(bowX + go * 2, waterline - 1, foam);
        if (effWind > 0.35 && surge > 0.55) dot(bowX + go * 3, waterline - 2, foam);
        g.globalAlpha = 0.50;
        box(bowX + go * 1, waterline + 1, 4, 1, wakeLo);

        // 6d. Churned stern prop wash + sleek, broken Kelvin V-wake ripples
        for (let i = 0; i < 24; i++) {
          const wx = fx + back * (16 + i * 1.8);
          const flick = h(i * 3 + Math.floor(t / 5 + i / 3));
          if (flick > 0.24) {
            g.globalAlpha = (1 - i / 24) * 0.65;
            box(wx, waterline + (i % 5 === 2 ? 1 : 0), 2 + (flick > 0.6 ? 1 : 0), 1, foam);
          }
        }
        // Sleek perspective-foreshortened wake wavelets fanning softly behind the ferry
        for (let i = 0; i < 14; i++) {
          const dist = 17 + i * 4.0;
          const wx = Math.round(fx + back * dist);
          const fade = 1 - i / 14;
          const pulse = 0.68 + 0.32 * Math.sin(t * 0.14 - i * 0.85);
          const nearY = Math.round(waterline + 1 + i * 0.30);
          if (nearY < 107) {
            g.globalAlpha = fade * (0.48 + 0.20 * calm) * pulse;
            box(wx, nearY, 3, 1, i < 4 ? foam : wakeHi);
            if (nearY + 1 < 108) {
              g.globalAlpha = fade * 0.34 * pulse;
              box(wx + back, nearY + 1, 3, 1, wakeLo);
            }
          }
          const farY = Math.round(waterline - 1 - i * 0.16);
          if (farY > 95 && i % 2 === 0) {
            g.globalAlpha = fade * 0.32 * pulse;
            box(wx, farY, 2, 1, wakeHi);
          }
        }
        g.globalAlpha = 1;
      }
    },

    // ── Ground: wet path, puddles, reflections, ripples, drips, snow blanket, worn track, frost ──
    ground(g, c) {
      initSize(c);
      updateRail(c);
      updatePath(c);
      easePath(c.dt);
      const { s, P, t, lamps } = c;
      const { box, dot } = pens(g);
      const wet = s.wet ?? 0, lying = s.lying ?? 0, frost = s.frost ?? 0;
      const melting = s.snow < 0.05;
      const effWet = Math.max(wet, melting && lying > 0.05 && lying < 0.90 ? 0.48 * smooth((0.94 - lying) * 2.2) : 0);

      if (lying > 0.04 || frost > 0.04) g.drawImage(railCanvas, L, 70);
      if (effWet > 0.04 || lying > 0.04 || frost > 0.04 || settling > 0) g.drawImage(pathShown, L, 118);

      // Subtle frost crystal glints on the railing
      if (frost > 0.2) {
        const glintPow = clamp(P.day * 0.9 + P.w.sunrise * 0.85 + P.w.sunset * 0.65 + P.lamps * 0.48) * (1 - s.cover * 0.45);
        if (glintPow > 0.14) {
          const nGlint = Math.round(W * 0.05 * frost);
          for (let i = 0; i < nGlint; i++) {
            const a = Math.sin(t / (18 + (i % 5) * 5) + i * 3.7);
            if (a < 0.70) continue;
            const x = Math.round(L + h(i * 47 + 19) * W);
            g.globalAlpha = clamp((a - 0.70) / 0.30 * glintPow * frost);
            dot(x, lying > 0.35 ? 107 : 108, '#ffffff');
          }
          g.globalAlpha = 1;
        }
      }

      // Dynamic wet path: animated lamp shimmer in rain, rider reflection, puddle rain ripples
      if (effWet > 0.16 && lying < 0.68) {
        const puddleThresh = clamp(1.02 - effWet * 0.92, 0.08, 0.98);

        if (s.rain > 0.05 && lamps.some((_, i) => glowOf(c, i) > 0.08)) {
          for (const [i, lx] of lamps.entries()) {
            for (let py = 2; py < 7; py++) {
              const j = h(py * 13 + Math.floor(t / 4) * 7 + lx);
              const px = Math.round(lx + (j - 0.5) * (4 + py) - L);
              if (px >= 0 && px < W && puddleDepth[py * W + px] > puddleThresh + 0.05) {
                g.globalAlpha = clamp(s.rain * glowOf(c, i) * (0.68 - py * 0.08));
                box(L + px - 1, 119 + py, 3, 1, py < 4 ? PEARL : LAMP);
              }
            }
          }
          g.globalAlpha = 1;
        }

        if (c.ride !== null && c.ride !== undefined) {
          const crew = s.outing?.friends ?? 0;
          const gap = s.outing?.sport === 'run' ? 15 : 35;
          for (let i = crew; i >= 0; i--) {
            const rx = Math.round(c.ride - i * gap + (i ? 2.4 * Math.sin(t / 47 + i * 2.1) : 0));
            if (rx < L - 20 || rx > R + 20) continue;
            drawRiderReflection(g, rx, i ? FRIENDS[i - 1] : ME, c, effWet, c.offGround?.(i) ?? 0);
          }
        }

        if (s.rain > 0.04) {
          const ringCol = mix(P.sky[5], PEARL, 0.44);
          const nRip = Math.round(W * (0.035 + 0.08 * s.rain));
          const maxR = 2.0 + s.rain * 3.4;
          for (let i = 0; i < nRip; i++) {
            const cycle = (t * 0.09 + c.flow.rain * 0.055 + h(i * 19 + 3) * 9) % 1;
            const beat = Math.floor(t * 0.09 + c.flow.rain * 0.055 + h(i * 19 + 3) * 9);
            const seed = i * 53 + beat * 71;
            const px = Math.floor(h(seed) * W);
            const py = 2 + Math.floor(h(seed + 7) * 6);
            if (puddleDepth[py * W + px] <= puddleThresh + 0.05) continue;
            const rx = Math.max(1, Math.round(cycle * maxR));
            const fade = Math.sin(Math.PI * Math.sqrt(cycle)) * (0.52 + 0.36 * s.rain);
            if (fade < 0.08) continue;
            const wx = L + px, wy = 119 + py;
            g.globalAlpha = clamp(fade);
            if (px - rx >= 0 && puddleDepth[py * W + (px - rx)] > puddleThresh) dot(wx - rx, wy, ringCol);
            if (px + rx < W && puddleDepth[py * W + (px + rx)] > puddleThresh) dot(wx + rx, wy, ringCol);
            if (rx >= 2 && py > 1 && puddleDepth[(py - 1) * W + px] > puddleThresh) {
              g.globalAlpha = clamp(fade * 0.55);
              box(wx - rx + 1, wy - 1, rx * 2 - 1, 1, ringCol);
            }
            if (cycle < 0.18) { g.globalAlpha = clamp(fade); dot(wx, wy, ringCol); }
          }
          g.globalAlpha = 1;
        }
      }

      // Drips from the railing (y = 110..118, behind the rider) — active in rain AND after rain
      if (wet > 0.14 && lying < 0.35) {
        const dripAmt = clamp((wet - 0.12) / 0.60);
        const nDrips = Math.round(W * (0.025 + 0.045 * Math.max(s.rain, dripAmt * 0.55)));
        const dropCold = mix(P.sky[5], '#eaf6ff', 0.58);
        for (let i = 0; i < nDrips; i++) {
          const rawX = Math.floor(L + h(i * 61 + 11) * W);
          const inPost = ((rawX - 5) % 15 + 15) % 15 < 2;
          const x = inPost ? rawX + 2 : rawX;
          const period = 26 + Math.round(h(i * 37 + 5) * (s.rain > 0.1 ? 24 : 50));
          const phase = (t / period + h(i * 43 + 17)) % 1;
          const nearLamp = lamps.some((lx) => Math.abs(x - lx) < 22) && P.lamps > 0.2;
          const col = nearLamp ? mix(dropCold, LAMP, 0.62 * P.lamps) : dropCold;

          if (phase < 0.46) {
            const swell = smooth(phase / 0.46);
            g.globalAlpha = (0.35 + 0.58 * swell) * dripAmt;
            dot(x, 110, col);
          } else if (phase < 0.80) {
            const u = (phase - 0.46) / 0.34;
            const y = Math.round(110 + 8 * u * u);
            g.globalAlpha = 0.84 * dripAmt;
            dot(x, y, col);
            if (y > 110) {
              g.globalAlpha = 0.38 * dripAmt;
              dot(x, y - 1, col);
            }
          } else {
            const u = (phase - 0.80) / 0.20;
            const px = Math.round(x - L);
            const inPuddle = px >= 0 && px < W && puddleDepth[2 * W + px] > clamp(1.02 - effWet * 0.92, 0.08, 0.98);
            g.globalAlpha = (1 - u) * 0.65 * dripAmt;
            if (inPuddle) {
              const r = 1 + Math.round(u * 2);
              dot(x - r, 121, col);
              dot(x + r, 121, col);
            } else {
              dot(x - (u > 0.4 ? 1 : 0), 118, col);
              dot(x + (u > 0.4 ? 1 : 0), 118, col);
            }
          }
        }
        g.globalAlpha = 1;
      }

      // Worn bicycle tire track in lying snow (y = 118..121)
      if (lying > 0.12) {
        const dusk = P.w.sunset + P.w.sunrise;
        const snowTop = mix(mix(P.snowcap, P.sky[5], 0.16 * dusk), P.peak[2], 0.5 * P.night);
        const rutEdge = mix(snowTop, P.peak[1], 0.54);
        const trackCore = mix(snowTop, INK, 0.72);
        const trackSlush = mix(snowTop, P.glass[1], 0.62);
        const x0 = Math.floor(L), x1 = Math.ceil(R);
        for (let x = x0; x < x1; x++) {
          const idx = x + TRACK_OFF;
          if (idx < 0 || idx >= TRACK_LEN) continue;
          const w = track[idx];
          if (w < 0.08) continue;
          const n = fbm1(x * 0.21, 733);
          const alphaK = clamp(w * smooth((lying - 0.1) / 0.32));
          g.globalAlpha = alphaK * 0.92;
          dot(x, 119, n > 0.22 ? trackCore : trackSlush);
          if (w > 0.35 && n > 0.35) {
            g.globalAlpha = alphaK * 0.62;
            dot(x, 120, trackSlush);
          }
          if (w > 0.22) {
            g.globalAlpha = alphaK * 0.78;
            dot(x, 118, rutEdge);
            if (n > 0.28) dot(x, 121, rutEdge);
          }
        }
        g.globalAlpha = 1;
      }
    },
  };
}
