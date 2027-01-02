// ─── The plane on the luggage tag ───
//
// A real airliner, very small, seen from slightly off vertical. The case is the ground it flies over, the tag is
// home and each sticker is somewhere to land. Its height changes how big it looks, and how far off and how
// soft its shadow is. The light is the case's own, above and to the left.

import { renderer } from './airframe.js';
import { breath, pick, q, qa, reducedMotion } from '../util.js';

const RAD = Math.PI / 180;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// From 0 to 1, starting and ending gently
const ease = (v) => clamp(v, 0, 1) ** 2 * (3 - 2 * clamp(v, 0, 1));

// The tag's printed registration and the two soft shadow layers have no moving parts.
const FUSE = 'M53 0Q52.5 5.5 40 5.5H-20Q-37 5.4-53 .6V-.6Q-37-5.4-20-5.5H40Q52.5-5.5 53 0Z';
const WING = 'M16 4-9.3 47.5-15.6 50-18 50-16 47-6.2 17-11 4Z';
const STAB = 'M-30 1-45 18-49.3 18-46 1Z';
const POD = 'M21 13Q23 16 21 20Q13 21 6 18V15Q13 12 21 13Z';
export const SHAPES = [FUSE, WING+STAB+POD];
const OUTLINE = `<path d="${FUSE}"/><path d="${SHAPES[1]}"/><path transform="scale(1 -1)" d="${SHAPES[1]}"/>`;
const svg = (cls,inside) => `<svg class="${cls}" viewBox="-60 -60 120 120" aria-hidden="true">${inside}</svg>`;
export const PLANE_MARK = svg('mark',OUTLINE);

const castSvg = cls => svg(cls, cls === 'cast' ? `
  <defs>
    <filter id="pl-low" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.1"/></filter>
    <filter id="pl-foot" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <g opacity=".61" filter="url(#pl-low)">${OUTLINE}</g>
  <g opacity=".73" filter="url(#pl-foot)"><ellipse rx="36" ry="5"/><ellipse cx="11" cy="-16" rx="8" ry="3"/><ellipse cx="11" cy="16" rx="8" ry="3"/></g>`
  : `<defs><radialGradient id="pl-haze"><stop stop-color="#071225"/><stop offset="1" stop-color="#071225" stop-opacity="0"/></radialGradient></defs>
    <g fill="url(#pl-haze)"><ellipse rx="56" ry="16"/><ellipse rx="15" ry="48"/></g>`);

// CSS handles translation and yaw. The frame is lit in page coordinates.
export function shine(jet, heading, bank = 0, pitch = 0, tip = 0) {
  jet.render ??= renderer(jet);
  const night = jet.classList.contains('night') || document.documentElement.dataset.theme === 'dark';
  const pose = jet.pose;
  if (!pose || pose[0] !== heading || pose[1] !== bank || pose[2] !== pitch || pose[3] !== tip || jet.litAtNight !== night) {
    jet.pose = [heading, bank, pitch, tip];
    jet.litAtNight = night;
    jet.render(heading, bank, pitch, night, tip);
  }
  return [Math.cos((bank+6)*RAD), Math.cos((bank-6)*RAD)];
}

// Tipped back, the ground it flies over is foreshortened, so the nose needs a wider heading to still point
// along its path on the page
export const steer = (heading, tip) => {
  const a = heading * RAD;
  const h = Math.atan2(Math.sin(a) / Math.max(0.35, Math.cos(tip * RAD)), Math.cos(a)) / RAD;
  return h + 360 * Math.round((heading - h) / 360);
};

// ── The way there ──
// Between two places on the ground, each with the way it must face there: a roll, one long curve, and a roll
// to a stop, so it never backs up or turns on the spot. Each point comes with how far along it is and where
// the nose points.
function route(from, to, wide, margin) {
  const lift = [0, 1].map((k) => (k ? from.y : from.x) + from.dir[k] * from.roll);
  const down = [0, 1].map((k) => (k ? to.y : to.x) - to.dir[k] * to.roll);
  const far = Math.hypot(down[0] - lift[0], down[1] - lift[1]);
  let line;
  // If the curve would swing off the side of the page, it's pulled in
  for (const reach of [1, 0.7, 0.45, 0.25]) {
    const out = clamp(far * 0.34, 60, 150) * reach;
    const back = clamp(far * 0.55, 80, 250) * reach;
    line = [[from.x, from.y]];
    for (let i = 0; i <= 72; i++) {
      const u = i / 72;
      const v = 1 - u;
      line.push([0, 1].map((k) => v * v * v * lift[k] + 3 * v * v * u * (lift[k] + from.dir[k] * out) + 3 * v * u * u * (down[k] - to.dir[k] * back) + u * u * u * down[k]));
    }
    line.push([to.x, to.y]);
    if (line.slice(10, -10).every(([x]) => x > margin && x < wide - margin)) break;
  }
  let length = 0;
  let heading = Math.atan2(from.dir[1], from.dir[0]) / RAD;
  const points = line.map(([x, y], i) => {
    const step = i ? Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0;
    length += step;
    if (step > 0.01) {
      const turn = Math.atan2(y - line[i - 1][1], x - line[i - 1][0]) / RAD - heading;
      heading += ((turn % 360) + 540) % 360 - 180;
    }
    return [x, y, length, heading];
  });
  return { points, length };
}

// Which way a shadow falls on the case, as under a lifted sticker, and how far off it is with the plane on
// its wheels, as a share of the plane's size
const GROUND = [0.5, 0.87];
const LOW = 0.045;
// Parked on a sticker, its nose points up a little, and it's this share of the sticker's width
const SLANT = 28;
export const PARKED = 0.45;

// The plane lives on the tag (`.stand`). `trips` are the stickers it can fly to, as case.js keeps them:
// where each is (`cx`, `cy`, `w`, `turn`, in its `box`), which `side` of the case, where on it to `stand`.
export async function mountPlane(luggage, { trips, tell, swing, busy, corner, print }) {
  const tag = q('.tag', luggage);
  const stand = q('.stand', tag);
  const fly = q('.fly', tag);
  const code = q('b', tag);
  stand.insertAdjacentHTML('beforeend', castSvg('haze') + castSvg('cast') + '<canvas class="jet" aria-hidden="true"></canvas>');
  const all = qa('.haze, .cast, .jet', stand);
  const [haze, cast, jet] = all;
  // Where it stands on a sticker, with a button big enough for a finger. It goes wherever the sticker goes.
  const perch = document.createElement('span');
  perch.className = 'perch';
  perch.innerHTML = '<span><button type="button" class="parked" aria-label="Fly the plane home"></button></span>';
  const seat = perch.firstChild;

  let word_ = 'SEA'; // what's printed on the tag
  let away = null; // the sticker it's on, when it isn't home
  let before = null;
  let flight = null;
  let next = null; // something waiting for it to land

  // Standing still, facing `heading` on whatever holds it, which is itself turned `turned` on the page
  function park(holder, heading, turned) {
    for (const el of all) {
      el.classList.remove('aloft');
      el.style.opacity = '';
      holder.insertBefore(el, q('button', holder));
    }
    // The shadow falls down the page whichever way the holder is turned
    const t = turned * RAD;
    const [x, y] = GROUND.map((g) => g * 100 * LOW);
    const ground = `translate(${x * Math.cos(t) + y * Math.sin(t)}%, ${y * Math.cos(t) - x * Math.sin(t)}%) rotate(${heading}deg)`;
    cast.style.transform = ground;
    haze.style.transform = '';
    jet.style.transform = `rotate(${heading}deg)`;
    shine(jet, heading + turned);
  }
  const dusk = () => {
    jet.classList.toggle('night', Boolean(flight ? flight.there.night : away?.night));
    shine(jet, ...jet.pose);
  };
  await breath();
  park(stand, -90, swing());
  new MutationObserver(() => {
    if (jet.pose) shine(jet, ...jet.pose);
  }).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
  if (!trips.length) return { settle() {}, after() {}, home() {}, dusk, flying: () => false, home_: () => true, parts: all, park: () => park(stand, -90, swing()) };

  // Where the stand on the tag is, in the luggage, and the way the tag points
  function home() {
    const [left, top] = corner();
    const down = stand.offsetTop;
    return { x: left + tag.offsetLeft + tag.offsetWidth / 2, y: top + tag.offsetTop, down, takeoff: down - tag.offsetHeight * 0.13, landing: tag.offsetHeight * 0.87 - down, wordAt: down - code.offsetTop - code.offsetHeight / 2 };
  }
  function atHome({ x, y, down }, roll) {
    const turn = swing();
    const [sin, cos] = [Math.sin(turn * RAD), Math.cos(turn * RAD)];
    return { x: x - sin * down, y: y + cos * down, dir: [sin, -cos], turn: turn - 90, roll, size: stand.offsetWidth };
  }
  // Where it stands on a sticker, rolling toward the sticker's right (1) or its left (-1)
  function atPlace(piece, way, [left, top], roll) {
    const p = { ...piece.goal, stand: piece.stand };
    const [sin, cos] = [Math.sin(p.turn * RAD), Math.cos(p.turn * RAD)];
    const x = (p.stand[0] - 0.5) * 1.08 * p.w;
    const y = (p.stand[1] - 0.5) * 0.94 * p.w;
    const nose = way > 0 ? -SLANT : 180 + SLANT;
    const turn = p.turn + nose;
    return { x: left + p.x + x * cos - y * sin, y: top + p.y + x * sin + y * cos, dir: [Math.cos(turn * RAD), Math.sin(turn * RAD)], turn, way, nose, roll: roll * p.w, size: PARKED * p.w };
  }

  // Somewhere on the side that's showing, on the screen if it can be, and not the last one again
  function choose() {
    const pool = trips;
    const seen = pool.filter((p) => {
      const b = p.el.getBoundingClientRect();
      return b.top > 0 && b.bottom < innerHeight;
    });
    return pick((seen.length > 1 ? seen : pool).filter((p) => p !== before || pool.length === 1));
  }

  // Off the sticker, with the button that was there
  function leave(there) {
    if (perch.contains(document.activeElement)) fly.focus({ preventScroll: true });
    there.rider = null;
    perch.remove();
  }

  function arrive() {
    const { there, back } = flight;
    cancelAnimationFrame(flight.frame);
    flight = null;
    word_ = back ? 'SEA' : there.sticker.place.code;
    print(word_, 1);
    if (back) {
      leave(there);
      park(stand, -90, swing());
    } else {
      there.el.after(perch);
      there.rider = perch;
      perch.style.setProperty('--x', `${there.stand[0] * 100}%`);
      perch.style.setProperty('--y', `${there.stand[1] * 100}%`);
      there.seat();
      park(seat, there.nose, there.goal.turn);
    }
    away = back ? null : there;
    before = there;
    dusk();
    fly.ariaLabel = back ? 'Fly the plane' : 'Call the plane home';
    tell(back ? 'The plane is home.' : `The plane is in ${there.sticker.place.name}.`);
    const then = next;
    next = null;
    then?.();
  }

  function go() {
    if (flight || busy()) return;
    const back = away !== null;
    const there = back ? away : choose();
    flight = { there, back };
    dusk();
    if (reducedMotion.matches) {
      // No flight: it goes from one place and comes to the other
      if (!back) Object.assign(there, { way: 1, nose: -SLANT }).open();
      else there.close();
      const dim = (from, to) => [cast, jet].map((el) => el.animate({ opacity: [from, to] }, 160));
      dim(1, 0)[0].finished.then(() => {
        if (!flight) return;
        arrive();
        dim(0, 1);
      });
      return;
    }

    if (!back) there.open();
    else setTimeout(() => there.close(), 420);
    const wide = luggage.clientWidth;
    const big = clamp(wide * 0.15, 96, 140);
    const base = home();
    const sides = corner();
    const from = back ? atPlace(there, there.way, sides, 0.3) : atHome(base, base.takeoff);
    // It comes in along the sticker, from whichever end makes the shorter trip
    const [to, { points, length }] = (back ? [atHome(base, base.landing)] : [1, -1].map((way) => atPlace(there, way, sides, 0.2)))
      .map((end) => [end, route(from, end, wide, big * 0.55)])
      .sort((a, b) => a[1].length - b[1].length)[0];
    if (!back) Object.assign(there, { way: to.way, nose: to.nose });
    const air = length - from.roll - to.roll;
    const top = clamp(air / 380, 0.65, 1);
    const ms = clamp(1500 + length, 2000, 2550);
    const word = back ? from.roll : base.wordAt;

    luggage.style.setProperty('--aloft', `${big}px`);
    for (const el of all) {
      el.classList.add('aloft');
      luggage.append(el);
    }
    if (back) leave(there);

    let start;
    let seen;
    let was;
    let bank = 0;
    let at = 0;
    const draw = (now) => {
      start ??= now;
      const t = clamp((now - start) / ms, 0, 1);
      const s = length * ease(t);
      while (at < points.length - 2 && points[at + 1][2] < s) at++;
      const [a, b] = [points[at], points[at + 1]];
      const k = b[2] > a[2] ? clamp((s - a[2]) / (b[2] - a[2]), 0, 1) : 1;
      // If where it's going has moved since it left, it comes round to where that is now
      const end = back ? atHome(base) : atPlace(there, there.way, sides);
      const pull = ease(t);
      const x = a[0] + (b[0] - a[0]) * k + (end.x - to.x) * pull;
      const y = a[1] + (b[1] - a[1]) * k + (end.y - to.y) * pull;
      const heading = a[3] + (b[3] - a[3]) * k + (end.turn - to.turn) * pull;

      // Up off the roll, level, and down with the sink easing off to nothing: the flare
      const high = top * Math.min(ease((s - from.roll) / (air * 0.38)), ease((length - to.roll - s) / (air * 0.5)));
      // It leans into a turn by how fast it's turning, and not at all on the ground
      const dt = clamp((now - (seen ?? now - 16)) / 1000, 0.004, 0.05);
      bank += (clamp((heading - (was ?? heading)) / dt * 0.16, -34, 34) * clamp(high * 5, 0, 1) - bank) * Math.min(1, dt * 7);
      seen = now;
      was = heading;

      const tip = 26 * high;
      const nose = steer(heading, tip);
      const [left, right] = shine(jet, nose, bank, high * (10 - 14 * ease(t)), tip);
      const size = from.size + (end.size - from.size) * pull;
      const scale = (size + (big - size) * high) / big;
      jet.style.transform = `translate(${x}px, ${y}px) rotate(${nose}deg) scale(${scale})`;
      // The shadow stays the size the plane is on the ground. It only falls further off, and softens.
      const off = high * big * 0.36 + size * LOW;
      const soft = clamp(high * 3.2, 0, 1);
      const shadow = (el, grow, show) => {
        const k = size / big * grow;
        el.style.transform = `translate(${x + GROUND[0] * off}px, ${y + GROUND[1] * off}px) rotate(${heading}deg) scale(${k}, ${k * (left + right) / 2})`;
        el.style.opacity = show;
      };
      shadow(cast, 1 + 0.15 * high, 0.72 * (1 - soft));
      shadow(haze, 1.12 + 0.5 * high, soft * (0.6 - 0.3 * high));
      // The tag is reprinted as the plane goes over the word
      if (s >= word) word_ = back ? 'SEA' : there.sticker.place.code;
      print(word_, Math.round(clamp(Math.abs(s - word) / 12, 0, 1) * 10) / 10);

      if (t < 1) flight.frame = requestAnimationFrame(draw);
      else arrive();
    };
    flight.frame = requestAnimationFrame(draw);
  }

  fly.addEventListener('click', go);
  return {
    dusk,
    home: go,
    flying: () => flight !== null,
    home_: () => away === null && !flight,
    parts: all,
    park: () => park(stand, -90, swing()),
    after: (then) => { next = then; },
    // Whatever it was doing, it's there now: for when the page changes shape under it
    settle: () => { if (flight) arrive(); },
  };
}
