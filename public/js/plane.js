// ─── The plane on the luggage tag ───
//
// A real airliner, very small, seen from straight above. The case is the ground it flies over, the tag is
// home and each sticker is somewhere to land. Its height changes how big it looks, and how far off and how
// soft its shadow is. The light is the case's own, above and to the left.

import { pick, q, qa, reducedMotion } from './util.js';

const RAD = Math.PI / 180;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// From 0 to 1, starting and ending gently
const ease = (v) => clamp(v, 0, 1) ** 2 * (3 - 2 * clamp(v, 0, 1));

// ── The drawing ──
// Nose to the right, 100 long on a 120 box. One side is drawn, and turned over for the other.
const FUSE = 'M50 0C50-2.4 47-5.1 40-5.1H-19C-31-5.1-42-2.7-50-.9V.9C-42 2.7-31 5.1-19 5.1H40C47 5.1 50 2.4 50 0Z';
const WING = 'M19.5 4-10.6 46.5Q-13.3 50.8-18.4 52.3L-19.5 51.8Q-17.6 48.6-16.2 45.2L-3.8 18-7 4Z';
const STAB = 'M-31.5 2.5-44 16.6Q-45.5 18-47.9 17.7L-48.3 16.9-43.8 2Z';
const POD = 'M20.2 14.5C21.5 16 21.5 19 20.2 20.5 16 21.5 11 20.7 7 19.3V15.7C11 14.3 16 13.5 20.2 14.5Z';
const OUTLINE = `<path d="${FUSE}"/><path d="${WING}${STAB}${POD}"/><path transform="scale(1 -1)" d="${WING}${STAB}${POD}"/>`;

const svg = (cls, inside) => `<svg class="${cls}" viewBox="-60 -60 120 120" aria-hidden="true">${inside}</svg>`;

// Its place on the tag, printed there, so the tag still says whose it is when it's away
export const PLANE_MARK = svg('mark', OUTLINE);

// Light on a round body: bright where it faces the sun, shaded either side. It slides across as the plane turns.
const round = (y, deep) => `<g class="roll">${['shade', 'shine'].map((id) => `<rect x="-52" y="${y - deep / 2}" width="104" height="${deep}" fill="url(#pl-${id})"/>`).join('')}</g>`;
const TAIL = 'M-23-6Q-29.5 0-23 6H-52V-6Z';
const PANES = '<path class="pl-pane" d="M39-4.35H17M13.5-4.35H-22M39 4.35H17M13.5 4.35H-22"/>';

const HALF = `
  <path class="pl-under" d="M-2 10.3h-5.6q-2.6.7 0 1.4H-2zM-3.5 23.3h-5.2q-2.6.7 0 1.4h5.2zM-8 33.4h-4.8q-2.4.6 0 1.2H-8z"/>
  <path class="pl-green" d="${POD}"/>
  <g clip-path="url(#pl-pod)"><path class="pl-lip" d="M22 14h-3q1.3 3.5 0 7h3z"/><g class="pl-dim">${round(17.5, 15)}</g></g>
  <path class="pl-under" d="M15 17h-9v1h9z"/>
  <path class="pl-wing" d="${WING}${STAB}"/>
  <path class="pl-lit" d="${WING}${STAB}"/>
  <g clip-path="url(#pl-wing)">
    <path class="pl-edge" d="M21 3-10 48h-2.4L17.8 3Z"/>
    <path class="pl-gloss" d="M6 0h7L-12 56h-9Z"/>
    <path class="pl-green" d="M-27 47H3v9h-30Z"/>
    <rect x="-9" y="3" width="30" height="7" fill="url(#pl-root)"/>
  </g>
  <path class="pl-line" d="M-.6 5 .2 18.2-15 44M.2 18.2-3.8 18M-7.6 31.6-9.8 32.5M-9.3 34.4-11.5 35.4M-44.6 14.4-41.2 3"/>
  <path class="pl-edge" d="M-31.5 2.5-44 16.6l-1 .2 12.4-14.3Z"/>
  <g class="pl-lamp"><circle cx="-18.8" cy="52" r="4.6"/><path d="M-18.8 52h0"/></g>`;

// Paint that fades: each stop is how far along, then how solid
const stops = (color, ...list) => list.map(([at, solid]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${solid}"/>`).join('');
const fade = (id, color, ...list) => `<linearGradient id="pl-${id}" x2="0" y2="1">${stops(color, ...list)}</linearGradient>`;
const glow = (id, color) => `<radialGradient id="pl-${id}">${stops(color, [0, 1], [1, 0])}</radialGradient>`;
const cut = (id, d) => `<clipPath id="pl-${id}"><path d="${d}"/></clipPath>`;

export const planeSvg = () => svg('jet', `
  <defs>
    ${fade('shade', '#3f5068', [0, 0.62], [0.2, 0.54], [0.31, 0.34], [0.4, 0.08], [0.46, 0], [0.54, 0], [0.6, 0.08], [0.69, 0.34], [0.8, 0.54], [1, 0.62])}
    ${fade('shine', '#fff', [0.41, 0], [0.5, 1], [0.59, 0])}
    ${fade('root', '#243247', [0, 0.34], [1, 0])}
    ${glow('red', '#ff5a4d')}${glow('go', '#3df07c')}${glow('white', '#fff')}
    ${cut('tail', TAIL)}${cut('body', FUSE)}${cut('pod', POD)}${cut('wing', WING)}
  </defs>
  <g class="pl-port">${HALF}</g>
  <g class="pl-star">${HALF}</g>
  <path class="pl-skin" d="${FUSE}"/>
  <g clip-path="url(#pl-body)">
    ${round(0, 24)}
    <path class="pl-green" d="${TAIL}"/>
    <path class="pl-pin" d="M-20.4-6Q-26.9 0-20.4 6"/>
    <g class="pl-dim" clip-path="url(#pl-tail)">${round(0, 24)}</g>
  </g>
  ${PANES}
  <path class="pl-glass" d="M47.3-1.3Q47.8 0 47.3 1.3L44.4 3.9Q46.1 0 44.4-3.9Z"/>
  <path class="pl-fin" d="M-27 0-41.5-17h-7.7L-46.5 0Z"/>
  <path class="pl-ridge" d="M-27 0C-32-.8-42-.6-49.5-.3V.3C-42 .6-32 .8-27 0Z"/>
  <g class="pl-dusk">${OUTLINE}</g>
  <g class="pl-lamp">${PANES}<circle cx="-50" r="4" fill="url(#pl-white)"/><path d="M-50 0h0"/></g>`);

// Its shadow: the same outline close to the ground, and a softer one for when it's high
export const castSvg = (cls) => svg(cls, cls === 'cast' ? OUTLINE : `
  <defs><radialGradient id="pl-haze">${stops('#0a1322', [0, 0.8], [0.55, 0.42], [1, 0])}</radialGradient></defs>
  <g fill="url(#pl-haze)"><ellipse rx="56" ry="11"/><ellipse cx="-3" cy="27" rx="11" ry="33" transform="rotate(32 -3 27)"/><ellipse cx="-3" cy="-27" rx="11" ry="33" transform="rotate(-32 -3 -27)"/><ellipse cx="-42" rx="8" ry="20"/></g>`);

// The sun, as a direction from the plane toward it: up and to the left of the page, and well overhead
const SUN = [-0.371, -0.645, 0.668];
const DIHEDRAL = 6 * RAD;

// Lights the drawing for where it points (degrees clockwise from the page's right) and how far it's rolled
// (degrees, right wing down). Returns how much of each wing's span still shows from above.
export function shine(jet, heading, bank = 0) {
  const parts = jet.parts ??= { rolls: qa('.roll', jet), lit: qa('.pl-lit', jet), halves: qa('.pl-port, .pl-star', jet), fin: q('.pl-fin', jet) };
  const a = heading * RAD;
  const across = SUN[1] * Math.cos(a) - SUN[0] * Math.sin(a);
  const side = Math.sin(Math.atan2(across, SUN[2])); // where round the body the light lands
  const roll = bank * RAD;
  // The left wing rises to the left and the right one to the right, so each faces the sun differently
  const span = [-1, 1].map((way, i) => {
    const tilt = roll - way * DIHEDRAL;
    parts.lit[i].style.opacity = clamp((Math.sin(tilt) * across + Math.cos(tilt) * SUN[2] - 0.12) / 0.74, 0, 1).toFixed(3);
    const shows = Math.cos(tilt) / Math.cos(DIHEDRAL);
    parts.halves[i].style.transform = `scaleY(${(way * shows).toFixed(4)})`;
    return shows;
  });
  // The left engine is drawn turned over, so its light slides the other way
  [-2.5, 2.5, 4.1, 4.1].forEach((far, i) => { parts.rolls[i].style.transform = `translateY(${(far * side).toFixed(2)}px)`; });
  // Leaning over, the fin shows its side
  parts.fin.style.transform = `scaleY(${(-Math.sin(roll)).toFixed(4)})`;
  return span;
}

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
const LOW = 0.08;
// Parked on a sticker, its nose points up a little, and it's this share of the sticker's width
const SLANT = 28;
export const PARKED = 0.45;

// The plane lives on the tag (`.stand`). `trips` are the stickers it can fly to, as suitcase.js keeps them:
// where each is (`cx`, `cy`, `w`, `turn`, in its `box`), which `side` of the case, where on it to `stand`.
export function mountPlane(luggage, { trips, tell, showing, turnTo, swing, busy }) {
  const tag = q('.tag', luggage);
  const stand = q('.stand', tag);
  const fly = q('.fly', tag);
  const code = q('b', tag);
  stand.insertAdjacentHTML('beforeend', castSvg('haze') + castSvg('cast') + planeSvg());
  const all = qa('.haze, .cast, .jet', stand);
  const [haze, cast, jet] = all;
  // Where it stands on a sticker, with a button big enough for a finger. It goes wherever the sticker goes.
  const perch = document.createElement('span');
  perch.className = 'perch';
  perch.innerHTML = '<span><button type="button" class="parked" aria-label="Fly the plane home"></button></span>';
  const seat = perch.firstChild;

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
  const dusk = () => jet.classList.toggle('night', Boolean(flight ? flight.there.night : away?.night));
  park(stand, -90, 4);
  if (!trips.length) return { settle() {}, after() {}, home() {}, dusk, flying: () => false };

  // Where the stand on the tag is, in the luggage, and the way the tag points
  function home() {
    const out = tag.offsetLeft + tag.offsetWidth / 2;
    const down = stand.offsetTop + stand.offsetHeight / 2;
    const x = luggage.classList.contains('turned') ? luggage.clientWidth - out : out;
    return { x, y: tag.offsetTop, down, takeoff: down - tag.offsetHeight * 0.13, landing: tag.offsetHeight * 0.87 - down, wordAt: down - code.offsetTop - code.offsetHeight / 2 };
  }
  function atHome({ x, y, down }, roll) {
    const turn = swing();
    const [sin, cos] = [Math.sin(turn * RAD), Math.cos(turn * RAD)];
    return { x: x - sin * down, y: y + cos * down, dir: [sin, -cos], turn: turn - 90, roll, size: stand.offsetWidth };
  }
  // Where it stands on a sticker, rolling toward the sticker's right (1) or its left (-1)
  const corner = ({ box }) => [box.offsetLeft + box.offsetParent.offsetLeft, box.offsetTop + box.offsetParent.offsetTop];
  function atPlace(p, way, [left, top], roll) {
    const [sin, cos] = [Math.sin(p.turn * RAD), Math.cos(p.turn * RAD)];
    const x = (p.stand[0] - 0.5) * 1.08 * p.w;
    const y = (p.stand[1] - 0.5) * 0.94 * p.w;
    const nose = way > 0 ? -SLANT : 180 + SLANT;
    const turn = p.turn + nose;
    return { x: left + p.cx + x * cos - y * sin, y: top + p.cy + x * sin + y * cos, dir: [Math.cos(turn * RAD), Math.sin(turn * RAD)], turn, way, nose, roll: roll * p.w, size: PARKED * p.w };
  }

  // Somewhere on the side that's showing, on the screen if it can be, and not the last one again
  function choose() {
    const here = trips.filter((p) => p.side === showing());
    const pool = here.length ? here : trips;
    const seen = pool.filter((p) => {
      const b = p.el.getBoundingClientRect();
      return b.top > 0 && b.bottom < innerHeight;
    });
    return pick((seen.length > 1 ? seen : pool).filter((p) => p !== before || pool.length === 1));
  }

  function arrive() {
    const { there, back } = flight;
    cancelAnimationFrame(flight.frame);
    flight = null;
    code.style.opacity = '';
    code.textContent = back ? 'SEA' : there.sticker.place.code;
    if (back) park(stand, -90, swing());
    else {
      there.el.after(perch);
      there.rider = perch;
      perch.style.setProperty('--x', `${there.stand[0] * 100}%`);
      perch.style.setProperty('--y', `${there.stand[1] * 100}%`);
      there.seat();
      park(seat, there.nose, there.turn);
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
    // The case turns to the side the plane is on, or is going to
    if (there.side !== showing()) return turnTo(there.side, go);
    flight = { there, back };
    dusk();
    if (reducedMotion.matches) {
      // No flight: it goes from one place and comes to the other
      if (!back) Object.assign(there, { way: 1, nose: -SLANT });
      const dim = (from, to) => [cast, jet].map((el) => el.animate({ opacity: [from, to] }, 160));
      dim(1, 0)[0].finished.then(() => {
        if (!flight) return;
        arrive();
        dim(0, 1);
      });
      return;
    }

    const wide = luggage.clientWidth;
    const big = clamp(wide * 0.15, 96, 140);
    const base = home();
    const sides = corner(there);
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

    if (back) {
      if (perch.contains(document.activeElement)) fly.focus({ preventScroll: true });
      there.rider = null;
    }
    luggage.style.setProperty('--aloft', `${big}px`);
    for (const el of all) {
      el.classList.add('aloft');
      luggage.append(el);
    }
    perch.remove();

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

      const [left, right] = shine(jet, heading, bank);
      const size = from.size + (to.size - from.size) * pull;
      const scale = (size + (big - size) * high) / big;
      jet.style.transform = `translate(${x}px, ${y}px) rotate(${heading}deg) scale(${scale})`;
      // The shadow stays the size the plane is on the ground. It only falls further off, and softens.
      const off = high * big * 0.36 + size * LOW;
      const soft = clamp(high * 3.2, 0, 1);
      const shadow = (el, grow, show) => {
        const k = size / big * grow;
        el.style.transform = `translate(${x + GROUND[0] * off}px, ${y + GROUND[1] * off}px) rotate(${heading}deg) scale(${k}, ${k * (left + right) / 2})`;
        el.style.opacity = show;
      };
      shadow(cast, 1 + 0.15 * high, 0.6 * (1 - soft));
      shadow(haze, 1.12 + 0.5 * high, soft * (0.6 - 0.3 * high));
      // The tag is reprinted as the plane goes over the word
      code.style.opacity = clamp(Math.abs(s - word) / 12, 0, 1);
      if (s >= word) code.textContent = back ? 'SEA' : there.sticker.place.code;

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
    after: (then) => { next = then; },
    // Whatever it was doing, it's there now: for when the page changes shape under it
    settle: () => { if (flight) arrive(); },
  };
}
