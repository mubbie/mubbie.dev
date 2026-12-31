// ─── The plane on the luggage tag ───
//
// It flies to a place on the suitcase that has an airport code in places.json, and the next press brings
// it home. The tag says where it is.

import { reducedMotion } from './util.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (t) => t * t * (3 - 2 * t);

const WING = 'M53 0Q51-8 36-8H14L-16-47H-24L-11-8L-33-5L-45-19H-51L-46-3Q-55 0-46 3L-51 19H-45L-33 5L-11 8L-24 47H-16L14 8H36Q51 8 53 0Z';
const view = (cls, inside) => `<svg class="${cls}" viewBox="-56 -56 112 112" aria-hidden="true">${inside}</svg>`;
export const PLANE_PRINT = view('print', `<path d="${WING}"/>`);
const SHADOW = view('jet shadow', `<path d="${WING}"/>`);
const JET = view('jet', `<path d="${WING}"/>
  <path class="wing-shade" d="M-21-41L-2-7h-9ZM-21 41L-2 7h-9Z"/>
  <path class="livery" d="M-24-47h8l5 7h-11zM-24 47h8l5-7h-11zM-51-19h6l13 15v8l-13 15h-6l5-19Z"/>
  <path class="engine" d="M-9-25q18-3 16 3t-16 3ZM-9 25q18 3 16-3t-16-3Z"/>
  <path d="M53 0Q51-8 36-8H-9Q-87 0-9 8H36Q51 8 53 0Z"/>
  <path class="livery" d="M-47 0l23-6 12 7H39L33 6H-9Z"/>
  <path class="windows" d="M-9-3H35"/>
  <path class="cockpit" d="M41-4l4 2v4l-4 2 1-4Z"/>`);

export function mountPlane(luggage, pieces, tell) {
  const fly = luggage.querySelector('.fly');
  const print = fly.querySelector('.print');
  const code = luggage.querySelector('.tag b');
  const trips = pieces.filter((p) => p.sticker.place.code);
  if (!trips.length) return;
  let away = null; // where it is, when it isn't home
  let before = null;
  let flying = false;

  const middle = (el) => {
    const a = el.getBoundingClientRect();
    const b = luggage.getBoundingClientRect();
    return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top];
  };
  // Somewhere on the screen, and not the last one again
  function choose() {
    const seen = trips.filter((p) => {
      const b = p.el.getBoundingClientRect();
      return b.top > 0 && b.bottom < innerHeight;
    });
    const some = (seen.length > 1 ? seen : trips).filter((p) => p !== before || trips.length === 1);
    return some[Math.floor(Math.random() * some.length)];
  }

  fly.addEventListener('click', () => {
    if (flying) return;
    const back = away !== null;
    const there = back ? away : choose();
    const { name } = there.sticker.place;
    const text = back ? 'SEA' : there.sticker.place.code;
    away = back ? null : there;
    before = there;
    fly.ariaLabel = back ? 'Fly the plane' : 'Fly the plane home';
    tell(back ? 'The plane is home.' : `The plane is in ${name}.`);
    if (reducedMotion.matches) {
      code.textContent = text;
      print.style.opacity = back ? '' : 0;
      return;
    }

    // Off the tag, round over the case, and down into the picture. Home is the same way in reverse.
    const from = middle(print);
    const to = middle(there.el);
    to[1] -= there.w * 0.12; // the picture, not the name under it
    const W = luggage.clientWidth;
    const side = to[0] < from[0] ? -1 : 1;
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const out = clamp(W * 0.36, 130, 340);
    const p1 = [clamp(from[0] - side * out * 0.9, 40, W - 40), from[1] + out * 0.5];
    const p2 = [clamp(to[0] - side * out * 0.7, 40, W - 40), to[1] + out * 0.95];
    const big = clamp(W * 0.17, 92, 148);
    const small = print.getBoundingClientRect().height;
    const ms = clamp(1700 + far * 0.7, 1800, 2400);

    luggage.insertAdjacentHTML('beforeend', SHADOW + JET);
    const [shadow, jet] = [...luggage.children].slice(-2);
    flying = true;
    print.style.opacity = 0;
    let start;
    let seen;
    let heading;
    let bank = 0;
    const draw = (now) => {
      start ??= now;
      const t = clamp((now - start) / ms, 0, 1);
      const u = back ? 1 - smooth(t) : smooth(t);
      const v = 1 - u;
      const at = (k) => v * v * v * from[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u * u * u * to[k];
      const go = (k) => (v * v * (p1[k] - from[k]) + 2 * v * u * (p2[k] - p1[k]) + u * u * (to[k] - p2[k])) * (back ? -1 : 1);
      const point = Math.atan2(go(1), go(0)) * 57.3;
      const dt = (now - (seen ?? now)) / 1000 || 0.016;
      const turn = (point - (heading ?? point) + 540) % 360 - 180;
      bank += (clamp(turn / dt / 200, -1, 1) - bank) * Math.min(1, dt * 8);
      heading = point;
      seen = now;
      const up = smooth(clamp(u / 0.28, 0, 1)) * smooth(clamp((1 - u) / 0.34, 0, 1));
      const size = (small + (big - small) * up) / 112;
      // From above, a banked wing looks shorter
      const pose = `rotate(${point}deg) scale(${size}, ${size * Math.cos(bank)})`;
      jet.style.transform = `translate(${at(0)}px, ${at(1)}px) ${pose}`;
      jet.style.opacity = clamp((1 - u) * 12, 0, 1);
      shadow.style.transform = `translate(${at(0) + up * 17}px, ${at(1) + up * 30}px) ${pose}`;
      shadow.style.opacity = 0.34 * up;
      code.style.opacity = clamp(Math.abs(t * 8 - 1), 0, 1);
      if (t > 0.125) code.textContent = text;
      if (t < 1) return requestAnimationFrame(draw);
      flying = false;
      jet.remove();
      shadow.remove();
      if (back) print.style.opacity = '';
    };
    requestAnimationFrame(draw);
  });
}
