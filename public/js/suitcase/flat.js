// ─── Without WebGL ───
//
// Some browsers have it off, and on some machines it draws nothing. The case is a still of itself then, the tag
// and the stickers are filled in dot by dot, and turning the case over is a fade. Everything else works the same.

import { thin } from './case3d.js';
import { project, turned } from './shape.js';

// Drawn by the processor, not the graphics chip, which may be what went wrong
const PLAIN = { willReadFrequently: true };

// Room round the case in the stills, as shares of its width
export const STILL = { side: 0.09, above: 0.17, below: 0.12 };

export function flatCase(canvas, stills) {
  const g = canvas.getContext('2d', PLAIN);
  const loaded = {};
  let m, view, last, pen, drawn;
  function draw(turn, dark, lean = 0, foot = [0, 0]) {
    last = [turn, dark, lean, foot];
    // Pushed, the picture of it tips. It's only drawn again when there's something new to see.
    canvas.style.transformOrigin = `${view.w / 2 + view.x + foot[0]}px ${view.h / 2 + view.y + foot[1]}px`;
    canvas.style.transform = lean ? `rotate(${lean}rad)` : '';
    const name = `${m.tall ? 'tall' : 'wide'}-${dark ? 'dark' : 'light'}`;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const now = [
      name,
      Math.cos(turn) < 0,
      dpr,
      view.w,
      view.h,
      view.x,
      view.y,
      m.W,
      m.H,
      Boolean(loaded[name]?.naturalWidth),
      Boolean(pen),
    ].join();
    if (now === drawn) return;
    drawn = now;
    canvas.width = Math.round(view.w * dpr);
    canvas.height = Math.round(view.h * dpr);
    let img = loaded[name];
    if (!img) {
      img = loaded[name] = new Image();
      img.onload = img.onerror = () => draw(...last);
      img.src = stills[name];
    }
    g.setTransform(dpr, 0, 0, dpr, dpr * (view.w / 2 + view.x), dpr * (view.h / 2 + view.y));
    // Until the still is here, or if it never comes
    if (!img.naturalWidth) simply(dark);
    else
      g.drawImage(
        img,
        -m.X - STILL.side * m.W,
        -m.Y - STILL.above * m.W,
        m.W * (1 + STILL.side * 2),
        m.H + (STILL.above + STILL.below) * m.W,
      );
    if (!pen || Math.cos(turn) < 0) return;
    const { x, y, wide, roll } = m.sign;
    g.translate(x * m.W, y * m.H);
    g.rotate(roll);
    g.globalAlpha = 0.9;
    g.drawImage(tint(pen, dark ? '#e6e5e2' : '#1b1e23'), (wide * m.W) / -2, wide * m.W * -0.26, wide * m.W, wide * m.W * 0.52);
    g.globalAlpha = 1;
  }
  // The shape of the case in a few strokes
  function simply(dark) {
    const box = (x, y, w, h, r) => {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r);
      else g.rect(x, y, w, h);
    };
    const fill = (from, to) => {
      const c = g.createLinearGradient(-m.X, -m.Y, m.X, m.Y);
      c.addColorStop(0, from);
      c.addColorStop(1, to);
      return c;
    };
    g.strokeStyle = dark ? '#303238' : '#33363b';
    g.lineWidth = thin(m)[0] * 1.8;
    box(m.grip / -2, -m.Y - m.rise, m.grip, m.rise + 20, 16);
    g.stroke();
    g.fillStyle = dark ? fill('#4a4c53', '#26272c') : fill('#e2e3e5', '#a9abaf');
    box(-m.X, -m.Y, m.W, m.H, m.r);
    g.fill();
    const wide = (2 * (m.X - m.b * 1.9)) / m.ribs;
    g.fillStyle = dark ? '#ffffff14' : '#ffffff66';
    for (let i = 0; i < m.ribs; i++) {
      const short = i === 0 || i === m.ribs - 1 ? m.guard * 0.9 : m.b * 2.2;
      box((i - (m.ribs - 1) / 2) * wide - wide * 0.28, -m.Y + short, wide * 0.56, m.H - short * 2, wide * 0.28);
      g.fill();
    }
  }
  async function sign(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    pen = Object.assign(document.createElement('canvas'), { width: 1024, height: 532 });
    pen.getContext('2d', PLAIN).drawImage(img, 0, 0, 1024, 532);
  }
  return {
    flat: true,
    build: (size) => {
      m = size;
    },
    draw,
    sign,
    see: (v) => {
      view = v;
    },
  };
}

// The tag and the stickers, filled in dot by dot. In its hand or falling it's drawn at the size of the page,
// or a bit coarser on a slow machine, and once it's still it's drawn again finer, a sheet at a time.
const BEHIND = [220, 217, 207];
const LATE = 24; // frames further apart than this, in milliseconds, and the next is coarser
const LONG = 45; // and so is everything after a first drawing that takes this long
const SLOW = 0.55;
const FINER = 1.6;

const blank = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// A picture at about the size it's seen, with its color already dimmed by how clear it is, so its edge stays clean
function texture(from, w, h) {
  const c = blank(Math.max(2, Math.min(from.width, w)), Math.max(2, Math.min(from.height, h)));
  const g = c.getContext('2d', PLAIN);
  g.imageSmoothingQuality = 'high';
  g.drawImage(from, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    data[i] *= a;
    data[i + 1] *= a;
    data[i + 2] *= a;
  }
  return { data, w: c.width, h: c.height };
}

// One triangle of it. Each corner is where it is on the page, where that is on the picture, and how lit it is.
function fill(out, W, H, tex, a, b, c, at) {
  const [ax, ay, bx, by, cx, cy] = [at[a], at[a + 1], at[b], at[b + 1], at[c], at[c + 1]];
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-4) return;
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
    x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
  const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
    y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
  const behind = area < 0,
    { data, w, h } = tex;
  const [bdx, bdy, cdx, cdy] = [(cy - ay) / area, -(cx - ax) / area, -(by - ay) / area, (bx - ax) / area];
  const [au, av, al] = [at[a + 2], at[a + 3], at[a + 4]];
  const [bu, bv, bl, cu, cv, cl] = [at[b + 2] - au, at[b + 3] - av, at[b + 4] - al, at[c + 2] - au, at[c + 3] - av, at[c + 4] - al];
  for (let y = y0; y <= y1; y++) {
    let q = (x0 + 0.5 - ax) * bdx + (y + 0.5 - ay) * bdy,
      r = (x0 + 0.5 - ax) * cdx + (y + 0.5 - ay) * cdy;
    for (let x = x0, o = (y * W + x0) * 4; x <= x1; x++, o += 4, q += bdx, r += cdx) {
      if (q < 0 || r < 0 || q + r > 1) continue;
      // Between the four dots nearest to it
      let u = (au + q * bu + r * cu) * w - 0.5,
        v = (av + q * bv + r * cv) * h - 0.5;
      u = u < 0 ? 0 : u > w - 1.001 ? w - 1.001 : u;
      v = v < 0 ? 0 : v > h - 1.001 ? h - 1.001 : v;
      const ui = u | 0,
        vi = v | 0,
        fu = u - ui,
        fv = v - vi,
        i = (vi * w + ui) * 4,
        j = i + w * 4;
      const k0 = (1 - fu) * (1 - fv),
        k1 = fu * (1 - fv),
        k2 = (1 - fu) * fv,
        k3 = fu * fv;
      const alpha = data[i + 3] * k0 + data[i + 7] * k1 + data[j + 3] * k2 + data[j + 7] * k3;
      if (alpha < 1) continue;
      const lit = al + q * bl + r * cl,
        left = 1 - alpha / 255;
      for (let n = 0; n < 3; n++)
        out[o + n] =
          (behind ? (BEHIND[n] * alpha) / 255 : data[i + n] * k0 + data[i + 4 + n] * k1 + data[j + n] * k2 + data[j + 4 + n] * k3) * lit +
          out[o + n] * left;
      out[o + 3] = alpha + out[o + 3] * left;
    }
  }
}

export function flatPaper(canvas) {
  const page = canvas.getContext('2d', PLAIN);
  const kept = new WeakMap();
  let m,
    view,
    last,
    timer,
    before = 0,
    late = 0,
    pace = 1,
    spent = 0;
  function mesh(cols, rows) {
    const data = new Float32Array((cols + 1) * (rows + 1) * 8);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) data.set([i / cols, j / rows], (j * (cols + 1) + i) * 8 + 6);
    return { data, cols, rows, finish() {} };
  }
  const art = () => ({
    print(from) {
      this.from = from;
    },
  });
  function build(size, seen) {
    m = size;
    view = seen;
    last = null;
    clearTimeout(timer);
  }
  const dots = () => Math.min(2, devicePixelRatio || 1);
  function size(scale) {
    const w = Math.round(view.w * scale),
      h = Math.round(view.h * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  // Where every point of a sheet is: across and down the page, on the picture, how lit, and how near
  function points(s, turn, lean, foot, strip) {
    const { data, cols, rows } = s.mesh,
      w = cols + 1,
      count = w * (rows + 1);
    const at = new Float32Array(count * 5),
      room = new Float32Array(count * 3);
    for (let k = 0; k < count; k++) {
      const p = [data[k * 8], data[k * 8 + 1], data[k * 8 + 2]],
        q = s.loose ? p : turned(m, turn + (s.half ? Math.PI : 0), p);
      let [x, y] = project(m, q);
      if (!s.loose && lean) {
        const [dx, dy] = [x - foot[0], y - foot[1]];
        [x, y] = [foot[0] + dx * Math.cos(lean) - dy * Math.sin(lean), foot[1] + dx * Math.sin(lean) + dy * Math.cos(lean)];
      }
      at.set([x + view.x + view.w / 2, y + view.y + view.h / 2, data[k * 8 + 6], data[k * 8 + 7], 1], k * 5);
      room.set(q, k * 3);
    }
    // Lit from above, over your left shoulder: what's flat to you is as bright as it was printed
    if (!strip)
      for (let k = 0; k < count; k++) {
        const i = k % w,
          a = (i ? k - 1 : k) * 3,
          b = (i < cols ? k + 1 : k) * 3,
          c = (k >= w ? k - w : k) * 3,
          d = (k + w < count ? k + w : k) * 3;
        const [ux, uy, uz, vx, vy, vz] = [
          room[b] - room[a],
          room[b + 1] - room[a + 1],
          room[b + 2] - room[a + 2],
          room[d] - room[c],
          room[d + 1] - room[c + 1],
          room[d + 2] - room[c + 2],
        ];
        let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const l = Math.hypot(nx, ny, nz) * (nz < 0 ? -1 : 1) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        at[k * 5 + 4] = Math.max(0.78, Math.min(1, 0.76 + 0.24 * nz - 0.07 * nx - 0.14 * ny));
      }
    return { at, room };
  }
  // A sheet on a canvas of its own, with its shadow, kept until it moves
  function sheetOf(...what) {
    const steps = making(...what);
    for (;;) {
      const { done, value } = steps.next();
      if (done) return value;
    }
  }
  // The same in parts, for when there's time
  function* making(s, page, fine, { turn, lean, foot }) {
    const strip = s.mesh.cols === 6,
      side = Math.cos(turn) > 0 ? 0 : 1;
    const { cols, rows, data } = s.mesh,
      { from } = s.art,
      before = kept.get(s.mesh);
    const size = fine || strip ? page * FINER : page; // the tag's small, and all straight edges
    const pose = [page, side, s.over, s.loose, s.half, turn, lean, ...foot, view.x, view.y].join();
    if (before && before.from === from && before.pose === pose && (before.fine || !fine) && before.shape.every((v, i) => v === data[i]))
      return before;
    const shape = data.slice(); // as it was when this began
    const { at, room } = points(s, turn, lean, foot, strip);
    let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < at.length; k += 5) {
      l = Math.min(l, at[k]);
      r = Math.max(r, at[k]);
      t = Math.min(t, at[k + 1]);
      b = Math.max(b, at[k + 1]);
    }
    l = Math.floor(Math.max(0, l));
    t = Math.floor(Math.max(0, t));
    r = Math.ceil(Math.min(view.w, r));
    b = Math.ceil(Math.min(view.h, b));
    if (r <= l || b <= t) return null;
    const W = Math.ceil((r - l) * size),
      H = Math.ceil((b - t) * size),
      w = cols + 1;
    // How long it is along its first row and column, which bending doesn't change
    const long = (step, n) => {
      let d = 0;
      for (let i = 0; i < n; i++) {
        const [p, q] = [i * step * 3, (i + 1) * step * 3];
        d += Math.hypot(room[p] - room[q], room[p + 1] - room[q + 1], room[p + 2] - room[q + 2]);
      }
      return d;
    };
    const wide = Math.ceil(long(1, cols) * size),
      high = Math.ceil(long(w, rows) * size);
    const pictures = before?.from === from ? before.pictures : [];
    const near = pictures.find((p) => Math.abs(p.wide / wide - 1) < 0.1) ?? { wide, ...texture(from, wide, high) };
    if (!pictures.includes(near)) {
      pictures.unshift(near);
      pictures.length = Math.min(pictures.length, 2);
    }
    yield;
    const put = at.slice();
    for (let k = 0; k < put.length; k += 5) {
      put[k] = (put[k] - l) * size;
      put[k + 1] = (put[k + 1] - t) * size;
    }
    const cells = [];
    // Of the tag, only what shows: from the plain side, the loop and the bit that goes over the top
    for (let j = strip && side ? 13 : 0; j < (strip && !side ? 25 : rows); j++) for (let i = 0; i < cols; i++) cells.push(j * w + i);
    cells.sort((p, q) => room[p * 3 + 2] - room[q * 3 + 2]);
    const out = new Float32Array(W * H * 4);
    for (const [n, k] of cells.entries()) {
      if (n && n % 500 === 0) yield;
      const [p, q, u, v] = [k * 5, (k + 1) * 5, (k + w) * 5, (k + w + 1) * 5];
      fill(out, W, H, near, p, q, u, put);
      fill(out, W, H, near, q, v, u, put);
    }
    yield;
    const sheet = blank(W, H),
      g = sheet.getContext('2d', PLAIN),
      image = g.createImageData(W, H),
      rgba = image.data;
    for (let i = 0; i < out.length; i += 4) {
      const a = out[i + 3];
      if (a < 0.5) continue;
      const k = 255 / a;
      rgba[i] = out[i] * k;
      rgba[i + 1] = out[i + 1] * k;
      rgba[i + 2] = out[i + 2] * k;
      rgba[i + 3] = a;
    }
    g.putImageData(image, 0, 0);
    yield;
    // Its shadow, drawn small and stretched: it's a blur either way, and this is a fraction of the work
    const up = s.loose && s.over ? 9 : 1.5,
      dot = up > 2 ? 3 : 1 / page,
      pad = Math.ceil(up * 3 + 6),
      far = 4000;
    const under = blank(Math.ceil((r - l + pad * 2) / dot), Math.ceil((b - t + pad * 2) / dot)),
      to = under.getContext('2d', PLAIN);
    Object.assign(to, {
      shadowColor: '#0006',
      shadowBlur: (up + 1.5) / dot,
      shadowOffsetX: far + (up * 0.6) / dot,
      shadowOffsetY: up / dot,
    });
    to.drawImage(sheet, pad / dot - far, pad / dot, (r - l) / dot, (b - t) / dot);
    const shadow = [under, ...[l - pad, t - pad, under.width * dot, under.height * dot].map((v) => v * page)];
    const it = {
      from,
      pose,
      fine,
      pictures,
      shape,
      layers: [shadow, strip ? [sheet, l * page, t * page, W / FINER, H / FINER] : [sheet, Math.round(l * page), Math.round(t * page)]],
    };
    if (fine) {
      // It'll be there a while, so it's put together once, at the size it's seen
      const x = Math.floor((l - pad) * page),
        y = Math.floor((t - pad) * page),
        whole = blank(Math.ceil((r - l + pad * 2) * page) + 1, Math.ceil((b - t + pad * 2) * page) + 1),
        done = whole.getContext('2d', PLAIN);
      done.imageSmoothingQuality = 'high';
      done.translate(-x, -y);
      done.drawImage(...shadow);
      done.drawImage(sheet, l * page, t * page, W / FINER, H / FINER);
      it.layers = [[whole, x, y]];
    }
    kept.set(s.mesh, it);
    return it;
  }
  const showing = ({ turn, sheets }) => sheets.filter((s) => s.art.from && (s.mesh.cols === 6 || s.loose || Math.cos(turn) > 0));
  function lay(what, scale, fine) {
    size(scale);
    page.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of showing(what)) for (const layer of sheetOf(s, scale, fine, what)?.layers ?? []) page.drawImage(...layer);
  }
  // What the first drawing needs, made one at a time
  function* ahead(what) {
    for (const s of showing(what)) {
      const steps = making(s, dots() * pace, false, what);
      for (let done = false; !done;) {
        const start = performance.now();
        ({ done } = steps.next());
        spent += performance.now() - start;
        yield;
      }
    }
  }
  function draw(what) {
    const start = performance.now(),
      first = !last;
    last = what;
    // Three late ones in a row
    late = start - before > LATE && start - before < 400 ? late + 1 : 0;
    before = start;
    if (late > 2) pace = SLOW;
    lay(what, dots() * pace, false);
    if (first && performance.now() - start + spent > LONG) pace = SLOW;
    spent = 0;
    clearTimeout(timer);
    timer = setTimeout(refine, 160, 0);
  }
  // One at a time and in parts, with room between for anything you do. The page only changes once they're all ready.
  function refine(n, steps) {
    const s = showing(last)[n];
    if (!s) return lay(last, dots(), true);
    steps ??= making(s, dots(), true, last);
    const { done } = steps.next();
    timer = done ? setTimeout(refine, 16, n + 1) : setTimeout(refine, 16, n, steps);
  }
  return { mesh, art, build, ahead, draw };
}

function tint(from, color) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [from.width, from.height];
  const g = c.getContext('2d', PLAIN);
  g.drawImage(from, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
