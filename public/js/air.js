// Wind over Elliott Bay. All the long strips meet again at 672.
import { clamp, h, mix, pens, seeded, smooth } from './pixels.js';

const N = 672;
const mod = (x, n) => x - n * Math.floor(x / n);
const make = (w, height) => Object.assign(document.createElement('canvas'), { width: w, height });
function strip(g, { L, R }, c, shift, y, a) {
  if (a < .005) return;
  g.globalAlpha = clamp(a);
  for (let x = L - mod(L - Math.round(shift), c.width); x < R; x += c.width) g.drawImage(c, x, y);
  g.globalAlpha = 1;
}

// A low shelf of colour, a lit shoulder, then smaller billows in its lee.
function cumulus(x, y, w, height, seed) {
  const r = seeded(seed), rows = [];
  function run(x, y, w, height, tone) {
    if (!w || !height) return;
    const prev = rows.at(-1);
    if (prev && prev[0] + prev[2] === x && prev[1] === y && prev[3] === height && prev[4] === tone) prev[2] += w;
    else rows.push([x, y, w, height, tone]);
  }
  const n = 4 + Math.floor(w / 20), crown = .27 + h(seed) * .46;
  const lumps = [];
  for (let i = 0; i < n; i++) {
    const q = (i + .15 + .55 * r()) / n, u = w * q;
    const tall = height * (.17 + .83 * Math.exp(-((q - crown) ** 2) * 17)) * (.67 + r() * .42);
    const radius = w / n * (.66 + .54 * r());
    lumps.push([u, radius, tall, r()]);
    if (tall > 8) lumps.push([u - radius * .68, radius * .61, tall * .78, h(seed + i)]);
  }
  const columns = [];
  for (let j = -2; j < w + 2; j++) {
    let top = 0, side = 0, base = 0;
    for (const [u, radius, tall, a] of lumps) {
      const d = (j - u) / radius;
      if (Math.abs(d) <= 1) top = Math.max(top, tall * Math.sqrt(1 - d * d));
      side = Math.max(side, tall * (.53 + .41 * a) * (1 - (d - .36) ** 2));
      base = Math.max(base, tall * (.19 + .41 * a) * (1 - (d + .33) ** 2));
    }
    const v = Math.round(top), u = x + j;
    if (!v) continue;
    const edge = Math.min(v - 1, Math.round(side)), foot = Math.min(v - 1, Math.round(base));
    columns.push([u, v, v - 1, edge, foot]);
  }
  for (let i = 1; i <= 4; i++) for (const col of columns) run(col[0], y - col[i], 1, col[i], i);
  run(x - 3, y, w + 5, 1, 4);
  run(x + w * .18, y, w * .6, 1, 5);
  run(x + 4, y + 1, w * .63, 1, 6);
  for (let i = 0; i < 7; i++) {
    const left = i < 3, yy = y + Math.floor(r() * 6) - 2;
    run((left ? x - 14 : x + w - 18) + r() * 13, yy, 4 + r() * 18, 1, i % 2 ? 3 : 2);
  }
  return rows;
}

function cloudField(P, list) {
  const c = make(N, 62), { box } = pens(c.getContext('2d'));
  const [shade, milk, light] = P.cloud;
  const colors = [mix(milk, light, .55), milk, mix(shade, milk, .48), shade, mix(shade, P.sky[1], .2), mix(light, shade, P.day * .43 + .26)];
  for (const rows of list) for (const [x, y, w, height, tone] of rows) box(x, y, w, height, colors[tone - 1]);
  return c;
}

// Periodic hills. Long flat stretches separate ragged edges.
function noise(x, cells, seed) {
  const f = x * cells / N, i = Math.floor(f), a = h(seed + mod(i, cells));
  return a + (h(seed + mod(i + 1, cells)) - a) * smooth(f - i);
}
// The outlines never change with the light. Reuse them as stencils.
function tint(stencil, color) {
  const c = make(N, stencil.height), g = c.getContext('2d');
  g.drawImage(stencil, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, N, c.height);
  return c;
}

function ceiling(seed, y, deep) {
  return [0, 1, 2, 3].map((j) => {
    const edges = [];
    let start = 0, last = 0;
    for (let x = 0; x < N; x++) {
      const v = seed + j * 77, a = noise(x, 7, seed) * .68 + noise(x, 18, v) * .24 + noise(x, 56, v + 33) * .12;
      const end = y + (a - .5) * deep + noise(x, 135, v + 41) * 1.6 - j * 3.5;
      if (Math.round(end) === last) continue;
      if (x > start) edges.push([start, x - start, last]);
      start = x;
      last = Math.round(end);
    }
    edges.push([start, N - start, last]);
    return edges;
  });
}
function ceilingColor(P, shapes, dark) {
  const base = mix(P.sky[2], P.glass[0], dark), edge = mix(P.cloud[2], P.sky[3], .42);
  const c = make(N, 60), g = c.getContext('2d');
  shapes.forEach((edges, i) => {
    g.fillStyle = mix(base, edge, [.83, .51, .24, 0][i]);
    for (const [x, w, height] of edges) g.fillRect(x, 0, w, height);
  });
  return c;
}

// Banks lift in some places and settle into the hollows in others.
function bank(seed, deep) {
  const c = make(N, deep * 2), g = c.getContext('2d');
  for (let x = 0; x < N; x++) {
    const lift = noise(x, 6, seed), swell = noise(x, 15, seed + 33), split = noise(x, 31, seed + 55);
    const b = .39 + lift * .58 + swell * .23 + split * .11;
    const w = (.38 + .59 * swell + .26 * noise(x, 8, seed + 81)) * deep;
    for (let i = 0; i < 5; i++) {
      const top = Math.round(b * deep - w * (.61 - i * .083) + noise(x, 39, seed + i * 7) * 2);
      g.globalAlpha = .18 + i * .065;
      g.fillRect(x, top, 1, Math.round(w * (1.26 - i * .19)));
    }
  }
  return c;
}

function tatters(P, seed, count, color, thickness) {
  const c = make(N, 32), g = c.getContext('2d'), r = seeded(seed), { box } = pens(g);
  for (let i = 0; i < count; i++) {
    const x = r() * N, y = Math.floor(r() * 15), w = 20 + r() * 85;
    const tone = mix(color, P.sky[4], r() * .38);
    for (let j = 0; j < 12; j++) {
      const u = r(), v = Math.sin(u * Math.PI);
      const a = x + w * u, b = y + (r() - .28) * thickness * v, len = 2 + w * (.08 + .25 * r());
      const height = 1 + r() * thickness * v * .55;
      for (const o of [0, -N]) box(a + o, b, len, height, tone);
    }
  }
  return c;
}

// Light falls in broken bands across the slopes and continues over the Sound.
function tracks(light) {
  const c = make(N, 72), g = c.getContext('2d');
  for (const [x, w] of light ? [[136, 50], [347, 22], [521, 36]] : [[35, 98], [294, 131], [519, 69]]) {
    for (let y = 0; y < 72; y++) {
      const d = y > 42 ? 8 : 2, u = x - y * .39 + h(y + x) * d, width = w + y * .32;
      g.globalAlpha = .32 * smooth(y / 15);
      g.fillRect(Math.round(u - 4), y, Math.round(width + 13), 1);
      g.globalAlpha = .65 * smooth(y / 15);
      g.fillRect(Math.round(u + 3), y, Math.round(width * .71), 1);
      g.fillRect(Math.round(u + width * .78), y, Math.round(width * .15), 1);
    }
  }
  return c;
}

function curtains(dir) {
  const c = make(N, 52), g = c.getContext('2d'), img = g.createImageData(N, 52);
  for (const [x, w] of [[64, 96], [286, 68], [427, 111], [615, 40]]) {
    for (let i = 0; i < w; i++) {
      const v = Math.sin(Math.PI * i / w) * (.29 + noise(i, 54, x) * .64 + h(i + x) * .19);
      for (let y = 0; y < 47; y++) {
        const at = x + i + dir * Math.round(y * .38);
        img.data[(y * N + at) * 4 + 3] = 255 * clamp(v) * smooth(y / 9) * smooth((47 - y) / 24);
      }
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function stencils() {
  return {
    high: ceiling(341, 46, 21), low: ceiling(779, 39, 28),
    far: far.map((v) => cumulus(...v)), near: near.map((v) => cumulus(...v)),
    haze: bank(941, 22), steam: bank(201, 9),
    shade: tracks(false), sun: tracks(true),
  };
}

const far = [[40, 41, 77, 13, 211], [126, 49, 29, 4, 921], [231, 55, 27, 3, 144], [373, 43, 89, 16, 4112], [460, 48, 42, 6, 111], [574, 38, 65, 11, 176]];
const near = [[25, 34, 88, 11, 373], [120, 40, 105, 20, 1017], [259, 32, 51, 8, 902], [390, 36, 99, 20, 438], [515, 46, 72, 12, 852], [604, 38, 48, 9, 31]];
const heads = [[69, 50, 165, 35, 702], [280, 49, 173, 42, 901], [536, 45, 91, 31, 551]];
function paint(P, shapes) {
  const mist = mix(P.sky[4], P.snowcap, .23);
  return {
    far: cloudField(P, shapes.far), near: cloudField(P, shapes.near),
    scud: tatters(P, 671, 15, P.land[1], 7),
    haze: tint(shapes.haze, mist),
    steam: tint(shapes.steam, mist),
    stream: tatters(P, 391, 13, mist, 3),
    rain: mix(P.land[1], P.glass[0], .23),
    shade: tint(shapes.shade, P.land[2]), sun: tint(shapes.sun, mix('#ff8a3a', P.sun, P.day)),
    mist, drop: mix('#eefaff', '#aacbea', P.night),
  };
}

// Only the bottom of a distant bow catches the last of the light.
function bow(g, strength) {
  const colors = ['#ff8670', '#ffc468', '#f6ee8d', '#89dbbe', '#70cbee', '#b79ce0'];
  for (let i = 0; i < colors.length; i++) {
    g.fillStyle = colors[i];
    for (let y = 27; y < 76; y++) {
      const edge = (r) => Math.round(Math.sqrt(r * r - (99 - y) ** 2));
      const dx = edge(112 - i);
      g.globalAlpha = .32 * strength * smooth((y - 27) / 20) * smooth((76 - y) / 16);
      g.fillRect(300 + dx, y, edge(111 - i) - dx, 1);
    }
  }
  g.globalAlpha = 1;
}

function thunder(g, { t, s, L, W }, drift) {
  const cycle = Math.floor(t / 310), age = t - 310 * cycle - 45 - h(67 + cycle) * 140;
  if (age < 0 || age > 32) return;
  const target = L + W * (.3 + .4 * h(cycle + 901)), k = s.thunder * Math.sin(age * Math.PI / 32) ** 2;
  const travel = age * (.052 + s.wind * .29) * s.dir * .8;
  let x, best = Infinity;
  for (const [start, , w] of heads) {
    const center = start + w / 2 + drift * .8 - travel;
    const dx = mod(center - target + N / 2, N) - N / 2;
    if (Math.abs(dx) < best) { x = Math.round(target + dx + travel); best = Math.abs(dx); }
  }
  const { glow, line } = pens(g);
  glow(x, 32, 48, '#e3dbff', k * .7);
  glow(x + 7, 38, 19, '#f5efff', k * .6);
  if (h(cycle + 124) > .72) {
    g.globalAlpha = k ** 4 * .68;
    let a = x, b = 40;
    for (const [u, v] of [[-5, 48], [-1, 46], [-8, 56], [-5, 55], [-10, 64]]) {
      line(a, b, x + u, v, '#fcf6ff');
      a = x + u; b = v;
    }
    line(x - 8, 56, x - 15, 58, '#dedfff');
    g.globalAlpha = 1;
  }
}

function falls(g, { s, t, L, W, P }, a, drift) {
  const span = W + 24, lean = s.dir * (.08 + s.wind * .51 + s.gust * .42);
  if (s.rain > .01) {
    const pass = mod(drift * 2.8, N);
    g.fillStyle = a.drop;
    for (let i = 0; i < W * .8; i++) {
      const near = i % 5 === 0, speed = near ? 5.9 : 3.3 + h(i) * 1.8;
      const y = Math.floor(mod(h(i + 1000) * 136 + t * speed, 136)) - 7;
      if (y > 118) continue;
      const x = L - 12 + mod(h(i + 2000) * span + drift * speed * 1.8, span);
      const shower = smooth((noise(x - pass, 4, 116) - .29) * 2);
      const density = s.rain * (.2 + shower * 1.31 + s.rain * .44);
      const k = smooth((density - h(i + 1500)) * 15) * smooth(y / 32);
      if (k < .01) continue;
      const len = Math.round((near ? 3 : 1) + s.rain * (near ? 4 : 3) + h(i + 697) - .5);
      g.globalAlpha = (near ? .69 : .4) * (.73 + s.rain * .3) * k;
      for (let j = 0; j < len && y + j < 119; j++) g.fillRect(Math.round(x + j * lean), y + j, 1, 1);
    }
  }
  if (s.snow > .01) {
    g.fillStyle = P.snowcap;
    for (let i = 0; i < W * .69; i++) {
      const depth = i % 7 === 0 ? 2 : i % 3 ? 0 : 1, v = .24 + depth * .22 + h(i) * .18;
      const y = Math.floor(mod(h(i + 300) * 131 + t * v, 131));
      if (y > 118 || h(i + 1200) > s.snow) continue;
      const x = L - 12 + mod(h(i + 1900) * span + drift * (1.5 + v * 2) + Math.sin(t / (16 + h(i) * 13) + i) * (2 + depth * 1.5), span);
      const d = depth === 2 ? 2 : 1;
      g.globalAlpha = (.49 + depth * .25) * smooth(y / 27) * smooth((s.snow - h(i + 1200)) * 10);
      g.fillRect(Math.round(x), y, d, d);
    }
  }
  g.globalAlpha = 1;
}

export function createAir() {
  let a, last, shapes, drift, shadow = 0, gap = 0, mask;
  function shafts(g, c, strength) {
    const { rain, dir } = c.s;
    if (rain < .01) return;
    const right = smooth(dir + .5);
    if (right < 1) {
      a.left ??= tint(shapes.left ??= curtains(-1), a.rain);
      strip(g, c, a.left, drift * 1.55, 36, rain * strength * (1 - right));
    }
    if (right > 0) {
      a.right ??= tint(shapes.right ??= curtains(1), a.rain);
      strip(g, c, a.right, drift * 1.55, 36, rain * strength * right);
    }
  }
  function project(g, c) {
    if (shadow + gap < .005) return;
    const { L, W, layers } = c;
    if (!mask || mask.width !== W) mask = make(W, 72);
    const m = mask.getContext('2d');
    m.setTransform(1, 0, 0, 1, -L, 0);
    for (const [cast, k, blend] of [[a.shade, shadow, 'source-over'], [a.sun, gap, 'screen']]) {
      if (k < .005) continue;
      m.clearRect(L, 0, W, 72);
      strip(m, c, cast, drift, 0, k);
      m.globalCompositeOperation = 'destination-in';
      m.drawImage(layers.land, L, -46);
      m.globalCompositeOperation = 'source-over';
      g.globalCompositeOperation = blend;
      g.drawImage(mask, L, 46);
    }
    g.globalCompositeOperation = 'source-over';
  }
  return {
    step(dt, { s, P, flow }) {
      if (P !== last) {
        shapes ??= stencils();
        a = paint(P, shapes);
        last = P;
      }
      drift = .052 * flow.way + .29 * flow.push;
      shadow = .29 * smooth(s.cover * 4) * (1 - P.night) * (1 - s.fog);
      gap = .38 * s.sunbreak * smooth(s.cover * 7) * (1 - P.night) * clamp(1 - s.fog - .5 * s.rain);
    },
    sky(g, c) {
      const { s, P, sun, t } = c;
      const deck = smooth((s.cover + .19 * s.rain + .25 * s.snow - .3) / .37), storm = clamp(s.rain * .89 + s.thunder);
      strip(g, c, a.far, drift * .4, 0, (1 - deck * .84) * (1 - P.night * .5));
      strip(g, c, a.near, drift, 0, smooth((s.cover - .04) * 4) * (1 - deck * .64));
      if (deck > .005) {
        a.high ??= ceilingColor(P, shapes.high, .28);
        a.low ??= ceilingColor(P, shapes.low, .64);
        strip(g, c, a.high, drift * .7, 0, deck);
        strip(g, c, a.low, drift * 1.18, 0, deck * (.53 + storm * .42));
      }
      if (s.fog > .01) {
        g.fillStyle = a.mist;
        g.globalAlpha = .65 * s.fog;
        g.fillRect(c.L, 0, c.W, 88);
        g.globalAlpha = 1;
      }
      if (s.thunder) {
        a.tower ??= cloudField({ ...P, cloud: [P.land[1], P.sky[2], P.cloud[1]] }, shapes.heads ??= heads.map((v) => cumulus(...v)));
        strip(g, c, a.tower, drift * .8, 0, s.thunder * .95);
      }
      shafts(g, c, .7);
      if (s.thunder) thunder(g, c, drift);
      strip(g, c, a.scud, drift * 1.55, 36, storm * .76 + deck * .21);
      if (sun && gap > 0) {
        const { glow } = pens(g);
        glow(sun.x, sun.y, 61, P.sun, gap * 1.4);
        glow(sun.x, sun.y, 22, P.cloud[2], gap * 1.25);
      }
      if (s.rainbow > .45) {
        const arc = smooth((s.rainbow - .45) * 3) * smooth(1 - Math.abs(mod(t + 246, 1700) - 900) / 115);
        if (arc > 0) bow(g, arc);
      }
    },
    behind(g, c) {
      const { s } = c;
      project(g, c);
      shafts(g, c, .26);
      strip(g, c, a.haze, drift * .6, 42, .51 * s.snow + .31 * s.rain + .82 * s.fog);
      strip(g, c, a.haze, drift * 1.4 + 143, 18, s.fog);
      strip(g, c, a.haze, drift + 231, 27, s.fog * .68);
      strip(g, c, a.stream, drift * 1.7, 37, s.fog * .29);
    },
    water(g, c) {
      const { s, P } = c;
      if (shadow + gap > .005) {
        g.save();
        g.beginPath();
        g.rect(c.L, 88, c.W, 30);
        g.clip();
        strip(g, c, a.shade, drift, 46, shadow * .9);
        g.globalCompositeOperation = 'screen';
        strip(g, c, a.sun, drift, 46, gap * .85);
        g.restore();
      }
      const chill = s.frost * P.w.sunrise * (1 - s.cover);
      strip(g, c, a.steam, drift + 240, 80, s.fog * .75 + chill * .59);
      strip(g, c, a.stream, drift * 1.7, 81, s.fog * .37 + chill * .31);
    },
    front(g, c) { falls(g, c, a, drift); },
  };
}
