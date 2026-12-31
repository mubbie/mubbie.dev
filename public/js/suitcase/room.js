// ─── Room on the suitcase ───
//
// Where every sticker goes. None of them ever touch. The number of places sets their size, so nobody has
// to find a spot for a new one. When one is opened the rest move over and get smaller, and when one is
// carried across, they step aside for it. Everything here is in pixels on the case as it's drawn.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (v) => clamp(v, 0, 1) ** 2 * (3 - 2 * clamp(v, 0, 1));
// A sticker's box is this much of its width across and down, white edge and all
export const ACROSS = 1.08;
export const DOWN = 0.94;
// The same scatter every time
const scatter = (i, k) => (((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1 - 0.5;

// Pushes apart whatever overlaps, for as long as it takes. `fixed` ones stay where they are.
function part(items, { W, H, edge, gap, tag, guard }, rounds, shrink) {
  // Inside the case, clear of the tag and off the metal corners
  const inside = (a) => {
    const hx = a.w * ACROSS / 2;
    const hy = a.w * DOWN / 2;
    a.x = clamp(a.x, hx + edge, W - hx - edge);
    const under = Math.abs(a.x - tag.x) < hx + tag.half + gap;
    a.y = clamp(a.y, hy + (under ? tag.reach + gap : edge), H - hy - edge);
    const [left, high] = [a.x < W / 2, a.y < H / 2];
    const inX = guard - ((left ? a.x : W - a.x) - hx);
    const inY = guard - ((high ? a.y : H - a.y) - hy);
    if (inX <= 0 || inY <= 0) return;
    if (inX < inY) a.x += left ? inX : -inX;
    else a.y += high ? inY : -inY;
  };
  // Out of the way of one that won't move, by the shortest way that has room. Too thin a strip between it
  // and the edge has room for nobody.
  const yieldTo = (b, a) => {
    const hx = b.w * ACROSS / 2;
    const hy = b.w * DOWN / 2;
    const ax = a.w * ACROSS / 2 + gap + hx;
    const ay = a.w * DOWN / 2 + gap + hy;
    const ways = [];
    if (a.x - ax >= hx + edge - 1) ways.push(['x', a.x - ax - b.x]);
    if (a.x + ax <= W - hx - edge + 1) ways.push(['x', a.x + ax - b.x]);
    if (a.y - ay >= hy + (Math.abs(b.x - tag.x) < hx + tag.half ? tag.reach : edge) - 1) ways.push(['y', a.y - ay - b.y]);
    if (a.y + ay <= H - hy - edge + 1) ways.push(['y', a.y + ay - b.y]);
    if (!ways.length) return;
    const [along, by] = ways.reduce((m, way) => (Math.abs(way[1]) < Math.abs(m[1]) ? way : m));
    b[along] += by * 0.9;
  };
  for (let round = 1; round <= rounds; round++) {
    let most = 0;
    for (const a of items) {
      a.tight = false;
      if (!a.fixed) inside(a);
    }
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overX = (a.w + b.w) * ACROSS / 2 + gap - Math.abs(dx);
        const overY = (a.w + b.w) * DOWN / 2 + gap - Math.abs(dy);
        if (overX <= 0 || overY <= 0) continue;
        most = Math.max(most, Math.min(overX, overY));
        a.tight = b.tight = true;
        if (a.fixed) { yieldTo(b, a); continue; }
        if (b.fixed) { yieldTo(a, b); continue; }
        const along = overX < overY ? 'x' : 'y';
        const push = along === 'x' ? overX * (dx < 0 ? -1 : 1) : overY * (dy < 0 ? -1 : 1);
        a[along] -= push * 0.35;
        b[along] += push * 0.35;
      }
    }
    if (most < 0.5) break;
    if (shrink && round % 16 === 0) for (const a of items) if (!a.fixed && (a.tight || shrink === 'all')) a.w *= 0.965;
  }
  for (const a of items) if (!a.fixed) inside(a);
  return items;
}

// Everyone's own spot: loose rows, no two of them lined up
export function homes(n, room) {
  const { W, H, edge } = room;
  const wide = W - 2 * edge;
  const deep = H - 2 * edge;
  const pitch = Math.sqrt(wide * deep / n);
  const rows = Math.max(1, Math.round(deep / (pitch * 0.96)));
  const items = [];
  for (let r = 0, i = 0; r < rows; r++) {
    const count = Math.round(n * (r + 1) / rows) - Math.round(n * r / rows);
    for (let k = 0; k < count; k++, i++) {
      items.push({
        x: edge + wide * (k + 0.5 + (r % 2 ? 0.17 : -0.17) + scatter(i, 1) * 0.16) / count,
        y: edge + deep * (r + 0.5 + scatter(i, 2) * 0.24) / rows,
        w: pitch * 0.75 * (1 + scatter(i, 3) * 0.14),
      });
    }
  }
  return part(items, { ...room, gap: pitch * 0.07 }, 500, 'all');
}

// The rest, once `one` (its place in the list, where it is and how wide) is open. Everyone keeps their
// bearing from it: the ground opens like a hole, so whoever was beside it is still beside it, further out.
export function around(all, one, room) {
  const { W, H, edge } = room;
  const hx = one.w * ACROSS / 2;
  const hy = one.w * DOWN / 2;
  const gap = Math.max(3, W * 0.008);
  const items = all.map((a, i) => {
    if (i === one.i) return { ...one, fixed: true };
    const dx = a.x - one.x || 0.01;
    const dy = a.y - one.y || 0.01;
    const far = Math.hypot(dx, dy);
    const [ux, uy] = [dx / far, dy / far];
    const reach = (l, r, t, b) => Math.min(ux > 0 ? r / ux : l / -ux, uy > 0 ? b / uy : t / -uy);
    const out = Math.hypot(Math.max(0, Math.abs(dx) - hx), Math.max(0, Math.abs(dy) - hy));
    const w = a.w * (0.62 + 0.34 * ease(out / (W * 0.42)));
    const hole = reach(hx, hx, hy, hy) + w * 0.62;
    const end = Math.max(hole, reach(one.x - edge, W - edge - one.x, one.y - edge, H - edge - one.y) - w * 0.5);
    // As if the metal itself were stretched: everyone keeps the same share of what's left
    const to = Math.sqrt(hole * hole + Math.min(far, end) ** 2 * (1 - (hole / end) ** 2));
    return { x: one.x + ux * to, y: one.y + uy * to, w };
  });
  return part(items, { ...room, gap }, 400, true);
}

// The rest while a small one is carried over them, and where they stay once it's put down
export function aside(all, one, room) {
  const items = all.map((a, i) => (i === one.i ? { ...one, fixed: true } : { ...a }));
  return part(items, { ...room, gap: Math.max(2, all[0].w * 0.05) }, all.length < 60 ? 320 : 140, false);
}
