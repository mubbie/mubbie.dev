// Water in the cut edges of the print. The glossy picture and the ink never wick.
import { paperBrim, paperEdge, paperShadow, paperTongue } from './photo-weather-art.js';

// A new season redraws the canvas on the same print, which can still be damp.
const prints = new WeakMap();

export function photoPaper({ fig, W, H, S, box, layer, between, clamp }, restore = false) {
  let paper = prints.get(fig);
  if (!paper) {
    if (restore) return;
    paper = { corners: Array.from({ length: 2 }, () => ({ wet: 0, dryFrom: 0, lift: 0, pressed: false })), top: 0 };
    prints.set(fig, paper);
  }
  const css = getComputedStyle(fig, '::before');
  // The photo behind has no tape
  const half = parseFloat(css.width) / 2 || 0;
  const halfHeight = parseFloat(css.height) / 2 || 0;
  const middle = (parseFloat(css.top) || 0) + halfHeight;
  const matrix = new DOMMatrix(css.transform === 'none' ? undefined : css.transform);
  const cos = matrix.a, sin = matrix.b;
  const center = W / 2;
  const tapeBottom = middle + Math.abs(half * sin) + halfHeight * cos;
  const tape = new Path2D();
  const outside = new Path2D();
  outside.rect(0, 0, W, box.y);
  for (const [u, v] of [[-half, -halfHeight], [half, -halfHeight], [half, halfHeight], [-half, halfHeight]]) {
    const x = center + u * cos - v * sin, y = middle + u * sin + v * cos;
    if (u === -half && v === -halfHeight) tape.moveTo(x, y);
    else tape.lineTo(x, y);
  }
  tape.closePath();
  outside.addPath(tape);

  const outline = new Path2D();
  outline.roundRect(0, 0, W, H, parseFloat(getComputedStyle(fig).borderBottomLeftRadius) || 0);
  // The rotated autograph reaches into the bottom margin. Use its quadrilateral to keep even
  // the edge of the damp paper and the curl's shadow away from the ink.
  const ink = new Path2D();
  ink.rect(-W, 0, W * 3, H + 12 * S);
  const signature = fig.querySelector('.autograph');
  if (signature) {
    const style = getComputedStyle(signature);
    const rotation = new DOMMatrix(style.transform === 'none' ? undefined : style.transform);
    const w = parseFloat(style.width), h = parseFloat(style.height);
    const x = W - parseFloat(style.right) - w / 2;
    const y = H - parseFloat(style.bottom) - h / 2;
    const shape = new Path2D();
    shape.rect(-w / 2 - S, -h / 2 - S, w + 2 * S, h + 2 * S);
    ink.addPath(shape, new DOMMatrix().translate(x, y).multiply(rotation));
  }

  const { corners } = paper;
  let brim, edges, shadow, tongue;
  let strip = 0;
  let tipX = 0, tipY = 0, tipAngle = 0, tipWater = 0;
  let open = false;
  let stuck = false;

  const along = (x, y) => (x - center) * cos + (y - middle) * sin;
  const across = (x, y) => (y - middle) * cos - (x - center) * sin;
  const inTape = (x, y) => Math.abs(along(x, y)) <= half && Math.abs(across(x, y)) <= halfHeight;
  function covered(x, y) {
    if (!inTape(x, y)) return false;
    if (!open) return true;
    return stuck; // until the print is off, most of it is still stuck down
  }

  function begin() {
    open = fig.classList.contains('untaped');
    stuck = open && !fig.classList.contains('loose');
    if (!open) strip = tipWater = 0;
  }

  function contact(x, y, r) {
    if (y < 0 || y > box.y + r * .5) return;
    const amount = Math.min(.32, (r / S) ** 2 * .068);
    if (!inTape(x, y)) {
      paper.top = clamp(paper.top + amount * (1 - .48 * paper.top));
      return;
    }
    if (!open || covered(x, y)) return;
    if (!tipWater && strip < paper.top - .025) {
      // Start at the nearest exposed edge of the tape's footprint, following the bead inward.
      const u = along(x, y), v = across(x, y);
      const end = half - Math.abs(u);
      const bottom = halfHeight - v;
      if (end < Math.min(y, bottom)) {
        const side = Math.sign(u);
        tipX = x + side * end * cos;
        tipY = y + side * end * sin;
        tipAngle = Math.atan2(-side * sin, -side * cos);
      } else if (bottom < y) {
        tipX = x - bottom * sin;
        tipY = y + bottom * cos;
        tipAngle = Math.atan2(-cos, sin);
      } else {
        tipX = x;
        tipY = 0;
        tipAngle = Math.PI / 2;
      }
      tipWater = 1;
    }
    strip = Math.min(paper.top, strip + amount * .24);
  }

  function absorb(x, volume) {
    const q = corners[x < center ? 0 : 1];
    if (!q.wet || volume > 1) q.pressed = false;
    q.wet = clamp(q.wet + volume * .038 * (1 - .68 * q.wet));
    q.dryFrom = Math.max(q.wet, q.dryFrom);
  }

  function step(dt, rain, frozen, flat) {
    if (frozen) return;
    // Free water on the gloss can leave much sooner than water in the fibres.
    paper.top = Math.max(0, paper.top - dt * (rain ? .025 : .12));
    const { top } = paper;
    if (open) {
      // Damp fibres either side of the exposed strip share moisture.
      strip += (top - strip) * Math.min(1, dt * (tipWater ? 1.16 : .53));
      if (Math.abs(top - strip) < .012) strip = top;
      if (tipWater) tipWater += dt * 2.6;
    }
    for (const q of corners) {
      q.wet = Math.max(0, q.wet - dt * (rain ? .015 : q.dryFrom / 18));
      if (rain || !q.wet) q.dryFrom = q.wet;
      // Differential shrinkage is greatest partway through drying. The spring back is small.
      const lift = !flat && !rain && !q.pressed && q.wet ?
        Math.sin(Math.PI * q.wet / q.dryFrom) ** 2 * Math.min(1, q.dryFrom * 2.3) : 0;
      q.lift += (lift - q.lift) * Math.min(1, dt * (q.pressed || flat ? 22 : 2.8));
    }
  }

  function tap(x, y) {
    const q = corners[x < center ? 0 : 1];
    if (q.lift <= .006 || y <= H - 22 * S || Math.min(x, W - x) >= 31 * S) return false;
    q.pressed = true;
    return true;
  }

  function drawTop(g, frozen) {
    const { top } = paper;
    if (top < .003 && strip < .003) return;
    brim ??= paperBrim(layer, W, box.y, S, between);
    const height = box.y;
    g.save();
    g.clip(outline);
    g.beginPath();
    g.rect(0, 0, W, height);
    g.clip();
    g.save();
    g.clip(outside, 'evenodd');
    g.globalAlpha = top * (frozen ? .76 : 1);
    g.drawImage(brim, 0, 0, W, height);
    g.restore();
    if (open && (strip > .003 || tipWater)) {
      g.clip(tape);
      g.globalAlpha = strip * (frozen ? .76 : 1);
      g.drawImage(brim, 0, 0, W, height);
      const dry = Math.max(0, top - strip);
      if (tipWater && dry > .02) {
        tongue ??= paperTongue(layer);
        const length = (4 + Math.min(10, tipWater * 4)) * S;
        const width = (2.7 + Math.min(5, tipWater)) * S;
        g.translate(tipX, tipY);
        g.rotate(tipAngle);
        g.globalAlpha = dry * (frozen ? .075 : .13);
        g.drawImage(tongue, 0, -width / 2, length, width);
      }
    }
    g.restore();
  }

  function draw(g, frozen, flat) {
    drawTop(g, frozen);
    for (let i = 0; i < corners.length; i++) {
      const q = corners[i];
      const lift = flat || frozen ? 0 : q.lift;
      if (q.wet < .004 && lift < .006) continue;
      g.save();
      g.clip(ink, 'evenodd');
      if (lift >= .006) {
        shadow ??= paperShadow(layer);
        g.save();
        g.translate(i ? W : 0, H);
        if (i) g.scale(-1, 1);
        const depth = (.9 + 4.6 * lift) * S;
        g.globalAlpha = .69 * lift;
        g.drawImage(shadow, -6 * S, -depth * .44, 38 * S, depth);
        g.restore();
      }
      if (q.wet >= .004) {
        edges ??= paperEdge(layer, between);
        g.clip(outline);
        g.translate(i ? W : 0, H);
        if (i) g.scale(-1, 1);
        const wide = (12 + 26 * q.wet) * S;
        const high = (4 + 15 * q.wet) * S;
        g.globalAlpha = Math.min(1, .24 + q.wet * 1.17) * Math.min(1, q.wet * 14);
        g.drawImage(frozen ? edges.ice : edges.wet, 0, -high, wide, high);
      }
      g.restore();
    }
  }

  const crossed = (x, y, toX, toY) => open && !inTape(x, y) && inTape(toX, toY);
  return {
    tapeBottom, begin, covered, crossed, contact, absorb, step, tap, draw,
    damp: () => paper.top > 0 || corners.some((q) => q.wet > 0 || q.lift > .006),
  };
}
