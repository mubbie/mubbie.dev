// ─── The suitcase's measurements, and where things on it come out on the page ───

import { back } from './case3d.js';
import { detail } from './detail.js';

// `still` is for a picture of the case, where everything keeps in proportion
export function shapeOf(W, H, still) {
  const tall = H > W;
  const k = W / (tall ? 350 : 952);
  const pick = (a, b) => (tall ? a : b) * k;
  return {
    W, H, tall, k,
    X: W / 2, Y: H / 2, Z: pick(66, 106),
    r: pick(30, 50), b: pick(10, 15), guard: pick(48, 84), ribs: tall ? 10 : 19,
    foot: (tall ? 7 : 9) * (still ? k : 1), grip: pick(126, 200), rise: (tall ? 30 : 36) * (still ? k : 1),
    // Where it's signed, as shares of the case from its middle
    sign: tall ? { x: -.205, y: -.262, wide: .31, roll: -.1 } : { x: -.262, y: .3, wide: .185, roll: -.1 },
    eye: -H / 2 * (tall ? 1.55 : 1.5), far: W * (tall ? 5.4 : 3.8),
  };
}

// From a point in the room to the page, from the middle of the case, and back again for a known depth
export const project = (m, [x, y, z]) => {
  const w = (m.far + m.Z - z) / m.far;
  return [x / w, (m.eye * (w - 1) + y) / w, w];
};
export const unproject = (m, x, y, z) => {
  const w = (m.far + m.Z - z) / m.far;
  return [x * w, y * w - m.eye * (w - 1), z];
};
// A point on the case, once it has turned
export const turned = (m, turn, [x, y, z]) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [c * x + s * z, y, c * z - s * x - back(m, turn)];
};
export { back, detail };
