// ─── The tag ───
//
// One strip of paper, round the handle and stuck to itself, hanging down the side with the places. From the
// other side only the loop shows. It's a real strip all the way round, so it's there from every angle.

import { thin } from './case3d.js';
import { project, turned } from './shape.js';

// Points round the handle, and then down to the end
const ROUND = 18;
const STEPS = 40;

// Rounded corners, where the browser can
const box = (g, x, y, w, h, r) => (g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));

export function mountTag(scene) {
  const halves = [1].map((side) => ({
    side,
    half: true,
    mesh: scene.mesh(6, STEPS),
    art: scene.art(),
    canvas: document.createElement('canvas'),
  }));
  let m, t;

  // Along the strip: from the top of the handle, over the edge, and down the front
  function path(flare) {
    // Round the handle first
    const [up, out] = thin(m).map((v) => v + 1.6),
      mid = -m.Y - m.rise,
      edge = [-m.Y - 1.5, m.Z - m.b * 0.55];
    const pts = Array.from({ length: ROUND }, (_, i) => 1.05 - 0.35 * (ROUND - 1 - i)).map((a) => [
      mid - up * Math.cos(a),
      out * Math.sin(a),
    ]);
    const [y0, z0] = pts[ROUND - 1];
    // Then it sags a little between there and the edge
    for (let i = 1; i <= 7; i++) {
      const u = i / 7;
      pts.push([
        y0 + (edge[0] - y0) * (u * 0.62 + u * u * 0.38) + Math.sin(Math.PI * u) * 3.2 * (m.tall ? 0.6 : 1),
        z0 + (edge[1] - z0) * u,
      ]);
    }
    const r = m.b * 0.55 + 2.5;
    for (let i = 1; i <= 5; i++) {
      const a = (i / 5) * (Math.PI / 2 - flare);
      pts.push([edge[0] + r * (1 - Math.cos(a)), edge[1] + r * Math.sin(a)]);
    }
    const [y, z] = pts.at(-1);
    for (let i = 1; i <= STEPS - ROUND - 11; i++) {
      const d = (i / (STEPS - ROUND - 11)) * t.leaf,
        curl = ((0.0016 * d * d) / t.leaf) * 6;
      pts.push([y + Math.cos(flare) * d, z + Math.sin(flare) * d + curl * 0.35]);
    }
    let far = 0;
    return pts.map((p, i) => {
      if (i) far += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      return [...p, far];
    });
  }
  // The middle of the strip as it hangs, `roll` degrees off straight down and lifted `flare` off the case
  function line(side, roll, flare = 0) {
    const way = side ? -1 : 1,
      pts = path(flare),
      a = (roll * Math.PI) / 180;
    let x = -t.out * way,
      up = 0;
    return pts.map(([y, z, far], j) => {
      const k = Math.min(1, Math.max(0, (j - ROUND - 4) / 6)),
        f = a * k * k * (3 - 2 * k),
        d = j ? far - pts[j - 1][2] : 0;
      x -= Math.sin(f) * d;
      if (j > ROUND + 6) up += (1 - Math.cos(f)) * d;
      return [x, y - up, z + 1.2, far, f];
    });
  }
  function hang(roll, flare = 0) {
    for (const h of halves) {
      const pts = line(h.side, roll[h.side], flare),
        end = pts.at(-1)[3],
        { data, cols } = h.mesh;
      pts.forEach(([x, y, z, far, f], j) => {
        for (let i = 0; i <= cols; i++) {
          const u = (i / cols - 0.5) * t.wide,
            o = (j * (cols + 1) + i) * 8;
          data[o] = x + Math.cos(f) * u;
          data[o + 1] = y + Math.sin(f) * u;
          data[o + 2] = z;
          data[o + 6] = i / cols;
          data[o + 7] = far / end;
        }
      });
      h.end = end;
      h.over = pts[ROUND - 4][3];
      h.roll = h.over / end;
      h.mesh.finish();
    }
  }
  const says = [null, { text: 'SEA', show: 1 }];
  function print(only) {
    const sans = getComputedStyle(document.documentElement).getPropertyValue('--sans');
    for (const h of halves) {
      if (only !== undefined && h.side !== only) continue;
      const s = Math.min(6, 2.6 * (devicePixelRatio || 1)),
        w = t.wide,
        l = h.end,
        top = l - t.leaf,
        g = h.canvas.getContext('2d');
      h.canvas.width = Math.round(w * s);
      h.canvas.height = Math.round(l * s);
      g.scale(s, s);
      const paper = g.createLinearGradient(0, 0, w, 0);
      paper.addColorStop(0, '#fff');
      paper.addColorStop(1, '#f4f2ec');
      g.fillStyle = paper;
      g.beginPath();
      box(g, 0, -8, w, l + 8, 3.5);
      g.fill();
      g.fillStyle = '#137a38';
      g.fillRect(0, 0, w, h.over + (top - h.over) * 0.3);
      // Its cut edges, so white paper still has a shape on a white page
      g.strokeStyle = '#26323f38';
      g.lineWidth = 0.7;
      g.beginPath();
      box(g, 0.35, -8, w - 0.7, l + 7.65, 3.2);
      g.stroke();
      // The fold where it went over the edge
      const fold = g.createLinearGradient(0, top - 7, 0, top + 5);
      fold.addColorStop(0, '#0000');
      fold.addColorStop(0.5, '#2b3a4a16');
      fold.addColorStop(1, '#0000');
      g.fillStyle = fold;
      g.fillRect(0, top - 7, w, 12);
      g.fillStyle = '#14171c';
      g.textAlign = 'center';
      if (says[h.side]) {
        g.globalAlpha = says[h.side].show;
        g.font = `600 ${t.word}px ${sans}`;
        g.letterSpacing = '.05em';
        g.fillText(says[h.side].text, w / 2 + t.word * 0.025, top + t.pad + t.word * 0.82);
        g.globalAlpha = 1;
      }
      // Where the plane belongs
      g.save();
      g.translate(w / 2, top + t.stand[h.side]);
      g.rotate(-Math.PI / 2);
      g.scale(t.plane / 120, t.plane / 120);
      g.fillStyle = '#137a38';
      g.globalAlpha = 0.16;
      for (const d of t.mark) g.fill(d);
      g.restore();
      let x = w * 0.1;
      const bars = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1, 1, 3, 1, 2],
        sum = bars.reduce((a, b) => a + b) + bars.length,
        unit = (w * 0.8) / sum;
      g.fillStyle = '#14171c';
      for (const b of bars) {
        g.fillRect(x, top + t.leaf - t.pad - t.bars, b * unit, t.bars);
        x += (b + 1) * unit;
      }
      h.art.print(h.canvas);
    }
  }
  return {
    sheets: halves,
    size(shape, plane, mark) {
      m = shape;
      const word = Math.max(11.5, plane * 0.31),
        pad = m.tall ? 5 : 6,
        bars = Math.max(7, plane * 0.19),
        wide = plane + 6.5;
      t = {
        plane,
        mark,
        wide,
        out: Math.min((m.tall ? 23 : 55) * m.k, m.grip / 2 - 20 - wide / 2),
        word,
        pad,
        bars,
        leaf: pad + word + 3 + plane + 3 + bars + pad,
      };
      const mid = pad + word + 3 + plane / 2;
      t.stand = [mid - word * 0.5, mid];
      t.hinge = m.b * 0.55 + 1;
      hang([4, 4]);
      print();
      return t;
    },
    hang,
    print,
    say(text, show) {
      if (says[1].text === text && says[1].show === show) return;
      Object.assign(says[1], { text, show });
      print(1);
    },
    // Where on the page the plane stands on it, once the case has turned: right on its printed outline
    dock(side, turn, roll) {
      const pts = line(side, roll),
        far = pts.at(-1)[3] - t.leaf + t.stand[side],
        j = pts.findIndex((p) => p[3] >= far),
        [p, q] = [pts[j - 1], pts[j]];
      const u = (far - p[3]) / (q[3] - p[3]),
        [x, y, z] = [0, 1, 2].map((c) => p[c] + (q[c] - p[c]) * u),
        w = side ? -1 : 1;
      const [X, Y] = project(m, turned(m, turn, [w * x, y, w * z]));
      return { x: X, y: Y, roll };
    },
  };
}
