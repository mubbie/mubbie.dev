// ─── The two sides of the suitcase ───
//
// It opens on the plain side, with a plane parked on it. Tap the plane and it goes round behind the case, takes
// the case round with it, and comes in to land on the tag on the other side, which is where all the places are.
// The handle turns it back.
// All of it stands still until someone touches it, and nothing's drawn while it does.

import { case3d } from './case3d.js';
import { BEEN } from './been-art.js';
import { DARTMOUTH } from './dartmouth-art.js';
import { flatCase, flatPaper } from './flat.js';
import { mountPaper3d } from './paper.js';
import { SHAPES, shine, steer } from './plane.js';
import { mountPush } from './push.js';
import { draws } from './detail.js';
import { back, detail, project, shapeOf, turned } from './shape.js';
import { drawn } from './steps.js';
import { mountSticker } from './sticker.js';
import { mountTag } from './tag.js';
import { breath, reducedMotion } from '../util.js';

const DEG = Math.PI / 180;
// Turned in perspective, Chrome and Firefox draw an element at one dot to a pixel, however fine the screen is.
// So there the side with the places is drawn twice as large, and made smaller again. Safari draws it fine as it is.
const FINE = CSS.supports('font', '-apple-system-body') || devicePixelRatio < 1.5 ? 1 : 2;
const MS = 3200;
// Where the plane's parked on the plain side, as a share of the case from its middle, and how it's turned
const PARKING = { wide: { x: 0.1, y: -0.25, roll: -14 }, tall: { x: 0.12, y: -0.3, roll: -14 } };
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => (t = clamp(t), t * t * (3 - 2 * t));
const range = (t, a, b) => clamp((t - a) / (b - a));

// Each knot carries screen velocity (per normalized trip). Matching velocities
// across the joins prevents yaw snaps and gives both docks a straight roll.
function flightPath(t, m, side, from, to) {
  const W=m.W, sign=side?-1:1, up=m.tall ? .69 : 1;
  const knot=(u,x,y,v,w)=>[u,(side?1-x:x)*W,y,v*W*sign,w];
  const dock=(u,d,offset,speed)=>{
    const x=Math.sin(d.roll*DEG), y=-Math.cos(d.roll*DEG);
    return [u,d.x+x*offset,d.y+y*offset,x*speed,y*speed];
  };
  const start=side?16:26, end=side?29:20;
  const knots=[
    dock(0,from,0,0),
    dock(.065,from,start,2*start/.065),
    knot(.197,.204,-47*up,-2.05,-320*up),
    knot(.235,.132,-55*up,-1.45,0),
    knot(.292,.077,-14*up,0,1140*up),
    knot(.362,.19,22,2.4,280),
    knot(.486,.493,38,2.65,-50),
    knot(.646,.854,-51*up,1.7,0),
    knot(.733,.916,47,.0,1500),
    knot(.812,side ? .691 : .766,to.y+(side?112:83),side?-3.5:-2.78,280),
    dock(.927,to,-end,2*end/.073),
    dock(1,to,0,0)
  ];
  function sample(time) {
    const k=knots.findIndex((p,i)=>i>0&&p[0]>=time);
    const a=knots[k-1], b=knots[k], dt=b[0]-a[0], u=(time-a[0])/dt,v=1-u;
    const at=i=>a[i]*v*v*(1+2*u)+b[i]*u*u*(1+2*v)+dt*u*v*(v*a[i+2]-u*b[i+2]);

    return [at(1),at(2)];
  }
  // A small symmetric low-pass filter rounds the acceleration discontinuities
  // at the knots. Differentiate the *filtered* path so the nose follows it.
  function point(u) {
    let x=0, y=0;
    for(let i=-5;i<=5;i++) {
      const [px,py]=sample(clamp(u+i*.008));
      x+=px*(6-Math.abs(i)); y+=py*(6-Math.abs(i));
    }
    return [x/36,y/36];
  }
  const heading=u=>{
    if(u<=.02)return from.roll-90;
    if(u>=.97)return to.roll-90;
    const a=point(u-.012),b=point(u+.012);
    return Math.atan2(b[1]-a[1],b[0]-a[0])/DEG;
  };
  const weight=smooth(range(t,0,.045))*(1-smooth(range(t,.953,1)));
  const raw=sample(t);
  const now=point(t).map((v,i)=>mix(raw[i],v,weight));
  const before=heading(t-.034),after=heading(t+.055);
  const yaw=((after-before+540)%360)-180;
  const bank=40*Math.tanh(yaw/62)*smooth(range(t,.04,.121))*(1-smooth(range(t,.869,.954)));
  return [...now,heading(t),bank];
}

const TOO_SLOW = 100; // ms to draw it all once

export async function mountReveal(luggage, { tell, busy, shut, stills, signature }) {
  const find = (s) => luggage.querySelector(s);
  const [body, over, sides, leaf, places, tagBox, stand, fly, grip, metal] = ['.body', '.over', '.sides', '.leaf', '.case', '.tag', '.stand', '.fly', '.grip', '.metal'].map(find);
  const buttons = [...luggage.querySelectorAll('.peel')];
  const [tagCanvas, vinylCanvas] = luggage.querySelectorAll('.papers');
  // Each canvas is drawn in three dimensions where that works. Where it doesn't, or stops working, a flat
  // drawing takes over on a canvas of its own, from the same shapes.
  const layer = async (canvas, deep, flat, sketch) => {
    let gl = null;
    try { gl = await deep(canvas); } catch { /* no graphics, or not enough of them */ }
    const it = { gl, canvas, lost: !gl, spare: null };
    const own = () => {
      if (!it.spare) {
        const copy = canvas.cloneNode();
        canvas.after(copy);
        it.spare = Object.assign(flat(copy), { canvas: copy });
        sketch?.(it.spare);
      }
      it.spare.canvas.style.cssText = canvas.style.cssText;
      return it.spare;
    };
    it.now = () => { canvas.hidden = it.lost; if (!it.lost) { if (it.spare) it.spare.canvas.hidden = true; return gl; } const f = own(); f.canvas.hidden = false; return f; };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); it.lost = true; afresh(); });
    canvas.addEventListener('webglcontextrestored', () => {
      try { gl.revive(); it.lost = false; } catch { /* it stays flat */ }
      afresh();
    });
    return it;
  };
  const written = (it) => it.sign(signature).then(() => { dirty.case = true; ask(); }, () => {});
  let m, plane, side = 0, turn = 0, shot = null, waiting = false, skip = 0;
  let ready = false, again = false; // all there, and if something changed on the way
  const dirty = { case: true, tag: true, vinyl: true };
  // They're all on their way before the first is waited for
  const coming = [];
  draws();
  for (const [canvas, ...how] of [[metal, case3d, (c) => flatCase(c, stills), written], [tagCanvas, mountPaper3d, flatPaper], [vinylCanvas, mountPaper3d, flatPaper]]) {
    await breath();
    coming.push(layer(canvas, ...how));
  }
  const [shell, ...sheets] = await Promise.all(coming);
  if (shell.gl) written(shell.gl);
  await breath();
  // The shapes are made by whichever was there first, and either can draw them
  const papers = sheets.map((it) => it.gl ?? it.now());
  const plainly = () => shell.lost || sheets.some((it) => it.lost);
  const redraw = () => { if (ready) { dirty.case = dirty.tag = dirty.vinyl = true; ask(); } };
  // Drawn another way from here on, so it's measured again too
  function afresh() { if (!ready) again = true; else { if (shot) finish(); fit(); } }
  const tag = mountTag(papers[0]);
  let sizes = [0, 0];
  let lean = 0, foot = 0.5, swing = 0, flare = 0, rolls = [0, 4], parked = PARKING.wide;
  let frame = 0, last = 0, restless = false;
  let lag = 0, heavy = false; // how far behind the drawing runs, and if 3D is too much for it
  let tries = 0; // times it's been timed standing still, -1 when that's settled
  let pace = 1, rested = 0; // how finely it can be drawn while it moves. Standing still, it's always all of it.
  const dark = () => document.documentElement.dataset.theme === 'dark';

  // The last one touched is on top
  const peels = [];
  for (const [i, look] of [DARTMOUTH, BEEN].entries()) {
    await breath();
    const it = mountSticker(papers[1], look, {
      button: buttons[i], place: sides, tell, side: () => side, turning: () => Boolean(shot || waiting),
      nudge: (by) => push.nudge(by),
      wake(only) { dirty.vinyl = true; if (!only) restless = true; ask(); },
      lift() { pile.push(...pile.splice(pile.indexOf(it), 1)); pile.forEach((p, k) => { p.button.style.zIndex = 6 + k; p.sheet.level = k; }); },
    });
    peels.push(Object.assign(it, { button: buttons[i] }));
  }
  const pile = [...peels];
  const holding = () => peels.some((p) => p.held());
  const push = mountPush(luggage, sides, () => busy() || Boolean(shot) || holding(), (l, f, s) => {
    [lean, foot, swing] = [l, f, s];
    // The canvases tip what's on them themselves, so what lies on the floor stays there
    for (const el of [sides, over, grip]) {
      el.style.transformOrigin = lean ? `${el === grip ? (foot * m.W - grip.offsetLeft - (grip.offsetWidth / -2)) : foot * m.W}px ${el === grip ? m.H + 10 + grip.offsetHeight - 4 : m.H + 10}px` : '';
      el.style.transform = lean ? `rotate(${lean}deg)` : '';
    }
    dirty.case = true;
    if (!shot) hang();
    dirty.vinyl = true;
    ask();
  });

  // ── Drawing, only when something moved ──
  function ask() { if (ready) frame ||= requestAnimationFrame(draw); }
  function draw(now) {
    frame = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    if (last) keepUp(now - last);
    last = now;
    if (shot || restless || lean || swing) { clearTimeout(rested); finer(pace); }
    if (shot) paint(clamp((now - shot.start) / MS), dt);
    if (restless) {
      const n = Math.max(1, Math.ceil(dt * 240));
      restless = false;
      for (const p of peels) for (let i = 0; i < n; i++) restless = p.step(dt / n) || restless;
      over.classList.toggle('under', peels.some((p) => p.flying()));
      dirty.vinyl = true;
    }
    paintAll();
    if (shot?.hurry) shot.start -= dt * 2000;
    if (shot && now - shot.start >= MS) finish();
    if (shot || restless) return ask();
    if (lean || swing) return; // pushed, it's asked for on every frame
    last = 0;
    if (heavy && !holding()) {
      heavy = false;
      pace = detail.at = 1;
      for (const it of [shell, ...sheets]) it.lost = true;
      afresh();
    } else if (detail.at < 1) {
      clearTimeout(rested);
      rested = setTimeout(() => { finer(1); ask(); }, 160);
    } else if (tries >= 0) setTimeout(time, 60);
  }
  // Some browsers won't say there's no graphics chip, so time it standing still, before anyone touches it.
  // Slow twice running and it's drawn flat. Once can be anything.
  let timing = false;
  async function time() {
    if (tries < 0 || timing) return;
    if (!plainly()) {
      // What it's still busy with would count against it, and the page would stop for it
      timing = true;
      await drawn([shell, ...sheets].map((it) => it.canvas.getContext('webgl2')));
      timing = false;
    }
    if (plainly()) { tries = -1; return; }
    if (shot || restless || lean || swing || holding() || document.hidden) return; // the next time it's at rest
    dirty.case = dirty.tag = dirty.vinyl = true;
    tries += 1;
    const start = performance.now();
    paintAll();
    // Reading a dot back waits for the drawing to be done
    for (const it of [shell, ...sheets]) { const c = it.canvas.getContext('webgl2'); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(4)); }
    if (performance.now() - start < TOO_SLOW) tries = -1;
    else if (tries < 2) setTimeout(time, 60);
    else { tries = -1; heavy = true; ask(); }
  }
  const footing = () => [(foot - 0.5) * m.W, m.Y + 10];
  const posed = (i) => ({
    turn: turn * DEG, lean: lean * DEG, foot: footing(), dark: dark(),
    sheets: i ? [...peels.map((p) => p.under), ...pile.map((p) => p.sheet)].filter(Boolean) : tag.sheets,
  });
  function paintAll() {
    if (dirty.case) shell.now().draw(turn * DEG, dark(), lean * DEG, footing());
    if (dirty.tag) sheets[0].now().draw(posed(0));
    if (dirty.vinyl) sheets[1].now().draw(posed(1));
    dirty.case = dirty.tag = dirty.vinyl = false;
  }
  function finer(at) {
    if (detail.at === at) return;
    detail.at = at;
    see();
    dirty.case = dirty.tag = dirty.vinyl = true;
  }
  // A slow machine gets fewer dots first. If even that's behind, it's drawn flat once it's next at rest.
  function keepUp(ms) {
    if (document.hidden) return;
    lag += (Math.min(ms, 400) - lag) * 0.06;
    if (lag < 40) return;
    lag = 0;
    if (pace > 0.5) finer(pace = Math.max(0.5, pace * 0.7));
    else heavy = !plainly();
  }
  function hang() {
    const s = clamp(swing, -13, 13);
    rolls = side ? [0, 4 + s] : [0, 4];
    tag.hang(rolls, 0);
    seat();
    dirty.tag = true;
  }
  // The button on the tag, and the plane that stands on it
  function seat() {
    const roll = side ? rolls[1] : parked.roll, at = dock(side, side * Math.PI, roll), d = side ? tag.at.stand : 0, a = roll * DEG;
    tagBox.style.left = `${m.X + at.x + Math.sin(a) * d - tagBox.offsetWidth / 2}px`;
    tagBox.style.top = `${m.Y + at.y - Math.cos(a) * d}px`;
    tagBox.style.transform = `rotate(${roll}deg)`;
  }

  // ── The sides ──
  function rest(next) {
    side = next;
    turn = side * 180;
    luggage.dataset.side = side ? 'places' : 'plain';
    delete luggage.dataset.turning;
    places.inert = !side;
    places.style.visibility = places.style.opacity = '';
    flatten();
    // The button and the plane in it, on the tag or on the metal
    if (!side) luggage.style.setProperty('--plane', `${sizes[0]}px`); else luggage.style.removeProperty('--plane');
    tagBox.style.height = side ? `${tag.at.leaf}px` : '0';
    stand.style.top = side ? `${tag.at.stand}px` : '0';
    grip.ariaLabel = side ? 'See the other side' : 'Push the suitcase';
    fly.ariaLabel = side ? 'Fly the plane' : 'Fly the plane to the other side, with the places';
    flare = 0;
    hang();
    if (plane?.home_()) plane.park();
    for (const p of peels) p.aim();
    dirty.case = dirty.vinyl = true;
  }
  // Where the plane belongs on a side, from the middle of the case
  function dock(s, a, roll) {
    if (s) return tag.dock(s, a, roll);
    const [x, y] = project(m, turned(m, a, [parked.x * m.W, parked.y * m.H, m.Z]));
    return { x, y, roll: parked.roll };
  }
  function flatten() { leaf.style.transform = leaf.style.filter = places.style.transform = sides.style.perspective = ''; }
  function face(a) {
    const s = Math.sin(a), c = Math.cos(a), far = back(m, a);
    // All but flat it's drawn flat, so it's sharp before it stops
    const flat = Math.abs(s) < 0.0035 && c < 0;
    sides.style.perspective = flat ? '' : `${m.far}px`;
    places.style.visibility = 'visible';
    places.style.opacity = '';
    if (flat) return flatten();
    // The side with the places looks the other way
    const shows = -c * (m.far + m.Z + far) - m.Z > 0;
    // Too faint to see till then, but there: a browser only paints what isn't hidden, and would be a frame late
    if (!shows) places.style.opacity = 0.002;
    leaf.style.transform = `translateZ(${-m.Z - far}px) rotateY(${a / DEG + 180}deg) translateZ(${m.Z}px) scale(${1 / FINE})`;
    places.style.transform = `scale(${FINE})`;
    leaf.style.filter = `brightness(${(1 - 0.2 * Math.abs(s) + 0.08 * s).toFixed(3)})`;
  }
  function start(keyboard) {
    if (!ready || shot || holding()) return;
    shut();
    if (reducedMotion.matches || plainly()) return swap(keyboard);
    shot = { from: side, to: 1 - side, start: performance.now(), keyboard, roll: rolls[side], was: turn, speed: 0 };
    skip = shot.start + 380;
    luggage.dataset.turning = '';
    places.inert = true;
    for (const p of peels) p.button.hidden = p.mode() !== 'floor';
    sides.style.perspective = `${m.far}px`;
    sides.style.perspectiveOrigin = `50% ${m.Y + m.eye}px`;
    shot.big = clamp(m.W * 0.132, 78, 132);
    luggage.style.setProperty('--aloft', `${shot.big}px`);
    for (const el of plane.parts) { el.classList.add('aloft'); luggage.append(el); }
    ask();
  }
  async function swap(keyboard) {
    waiting = true;
    const to = 1 - side;
    await Promise.race([luggage.animate({ opacity: [1, 0] }, 160).finished.catch(() => {}), new Promise((r) => { setTimeout(r, 400); })]);
    waiting = false;
    rest(to);
    ask();
    luggage.animate({ opacity: [0, 1] }, 200);
    land(keyboard);
  }
  function finish() {
    const { to, keyboard } = shot;
    shot = null;
    swing = 0;
    for (const el of plane.parts) el.classList.remove('behind');
    rest(to);
    ask();
    land(keyboard);
  }
  function land(keyboard) {
    tell(side ? 'The side with the places. The plane is on the tag.' : 'The plain side.');
    if (keyboard) (side ? places.querySelector('.stick[tabindex="0"]') : fly).focus({ preventScroll: true });
  }

  function paint(t, dt) {
    const way = shot.from ? -1 : 1;
    const swept = 183.4 * smooth(range(t, 0.225, 0.73));
    const recoil = t > 0.73 ? 3.4 * (Math.cos((t - 0.73) * 34) * Math.exp(-(t - 0.73) * 17) * (1 - smooth(range(t, 0.9, 1))) - 1) : 0;
    turn = (shot.from ? 180 : 0) - way * (swept + recoil);
    const speed = (turn - shot.was) / Math.max(dt, 0.004);
    shot.was = turn;
    shot.speed += (speed - shot.speed) * Math.min(1, dt * 14);
    face(turn * DEG);
    dirty.case = dirty.tag = dirty.vinyl = true;

    // Paper flies out from what spins it, and is the last thing to settle
    const lag = range(t, 0.325, 0.99);
    const loose = 14 * Math.sin(lag * 14) * Math.exp(-lag * 3.2) * smooth(range(t, 0.325, 0.47)) * (1 - smooth(range(t, 0.86, 1)));
    flare += ((shot.speed / 230) ** 2 * 25 * DEG - flare) * Math.min(1, dt * 9);
    const settle = 1 - smooth(range(t, 0, 0.23));
    const rock = (1 - settle) * way * loose;
    rolls = [0, 4 + (shot.from ? (shot.roll - 4) * settle : 0) + rock];
    tag.hang(rolls, Math.max(0, flare) * (1 - smooth(range(t, 0.9, 1))));

    const at = (s, a, roll) => { const d = dock(s, a, roll); return { x: d.x + m.X, y: d.y + m.Y, roll: d.roll }; };
    const from = at(shot.from, shot.from * Math.PI, shot.roll);
    const end = at(shot.to, shot.to * Math.PI, 4);
    const live = at(shot.to, turn * DEG, rolls[shot.to]);
    const near = smooth(range(t, 0.84, 1));
    const to = { x: mix(end.x, live.x, near), y: mix(end.y, live.y, near), roll: mix(end.roll, live.roll, near) };
    const [x, y, heading, bank] = flightPath(t, m, shot.from, from, to);
    const [left, top] = corner();
    const air = smooth(range(t, 0.061, 0.214)) * (1 - smooth(range(t, 0.77, 0.951)));
    const behind = t >= 0.232 && t < 0.646;
    const distant = smooth(range(t, 0.14, 0.39)) * (1 - smooth(range(t, 0.56, 0.74)));
    const base = mix(sizes[shot.from], sizes[shot.to], smooth(range(t, 0.3, 0.7)));
    const size = mix(base, shot.big * mix(.98, .59, distant), air);
    const [haze, cast, jet] = plane.parts;
    // Off the metal the sky comes upright: it rolls out from flat on the case to level over the floor, and back
    const tip = 58 * smooth(range(t, 0.06, 0.18)) * (1 - smooth(range(t, 0.7, 0.87)));
    const nose = steer(heading, tip);
    const pose = (el, dx, dy, scale, opacity) => {
      el.classList.toggle('behind', behind);
      el.style.transform = `translate(${x + left + dx}px,${y + top + dy}px) rotate(${el === jet ? nose : heading}deg) scale(${scale})`;
      el.style.opacity = opacity;
    };
    pose(jet, 0, 0, size / shot.big, 1);
    const ground = 1 - smooth(range(t, 0.108, 0.192)) + smooth(range(t, 0.78, 0.95));
    pose(cast, base * .0225 + air * 11, base * .03915 + air * 18, base / shot.big, .72 * (1 - air) ** 2 * ground);
    pose(haze, 3 + air * 13, 5 + air * 19, base * 1.2 / shot.big, air * .42 * ground);
    const pitch = 13 * smooth(range(t,.042,.121)) * (1 - smooth(range(t,.145,.29)))
      - 6 * smooth(range(t,.62,.75)) * (1 - smooth(range(t,.8,.89)))
      + 5 * Math.sin(Math.PI * range(t,.87,.972));
    shine(jet, nose, bank * (1 - 0.0125 * tip), pitch, tip);
  }

  // ── Turning it back ──
  // If the plane is out, it's called home first
  function turnBack(keyboard) {
    if (waiting || shot) return;
    if (plane.home_()) return start(keyboard);
    waiting = true;
    const go = () => { waiting = false; start(keyboard); };
    plane.after(plane.flying() ? () => { if (plane.home_()) go(); else { plane.after(go); plane.home(); } } : go);
    if (!plane.flying()) plane.home();
  }
  luggage.addEventListener('click', (e) => {
    // A second tap while it's turning gets it there sooner
    if (shot && performance.now() > skip) shot.hurry = true;
    if (shot || performance.now() < skip) return e.stopImmediatePropagation();
    if (!side && fly.contains(e.target)) { e.stopImmediatePropagation(); start(e.detail === 0); }
    if (side && grip.contains(e.target)) { e.stopImmediatePropagation(); turnBack(e.detail === 0); }
  }, true);
  luggage.addEventListener('pointerdown', (e) => { if (shot || waiting || (side && grip.contains(e.target))) e.stopImmediatePropagation(); }, true);

  function corner() { return [body.offsetLeft, body.offsetTop]; }
  const through = (steps) => { while (!steps.next().done); };
  const fit = () => through(fitting());
  // In steps, so the first time there's room between them
  function* fitting() {
    const W = sides.clientWidth, H = sides.clientHeight;
    if (!W) return;
    if (shot) { shot = null; plane.park(); for (const el of plane.parts) el.classList.remove('behind'); side = 1 - side; }
    m = shapeOf(W, H, shell.lost);
    parked = PARKING[m.tall ? 'tall' : 'wide'];
    luggage.style.removeProperty('--plane');
    const size = stand.offsetWidth;
    sizes = [Math.round(m.tall ? size * 1.5 : Math.min(122, size * 1.95)), size];
    const spec = tag.size(m, size, SHAPES.flatMap((d, i) => (i ? [new Path2D(d), flip(d)] : [new Path2D(d)])));
    tag.at = { stand: spec.stand[1], hinge: spec.hinge, leaf: spec.leaf, out: spec.out, half: spec.wide / 2 };
    find('.tag b').style.top = `${spec.pad}px`;
    yield;
    // As much room round it as the page has
    const [left, top] = corner();
    const box = sides.getBoundingClientRect();
    const page = document.documentElement.clientWidth;
    const gap = Math.min(170, Math.max(0, Math.floor(Math.min(box.left, page - box.right))));
    const lay = (canvas, side_, above, below) => {
      const w = W + side_ * 2, h = H + above + below;
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-side_}px`, top: `${-above}px` });
      return { w, h, x: 0, y: above + m.Y - h / 2 };
    };
    views = [lay(metal, Math.min(gap, 90), 64, 84), lay(tagCanvas, Math.min(gap, 20), 70, 20), lay(vinylCanvas, gap, 150, 150)];
    for (const el of [tagCanvas, vinylCanvas]) { el.style.left = `${parseFloat(el.style.left) + left}px`; el.style.top = `${parseFloat(el.style.top) + top}px`; }
    for (const b of buttons) b.style.margin = `${top}px 0 0 ${left}px`;
    over.style.top = `${top}px`;
    over.style.height = `${H}px`;
    yield* seeing();
    for (const p of peels) {
      yield;
      p.size(m, { left: -m.X - gap, right: m.X + gap, top: -m.Y - 150, bottom: m.Y + 108 });
    }
    yield;
    rest(side);
    yield;
    if (!ready) for (const [i, it] of sheets.entries()) yield* it.now().ahead?.(posed(i)) ?? [];
    ready = true;
    draw(performance.now());
  }
  let views;
  const see = () => through(seeing());
  function* seeing() {
    const mine = shell.now();
    mine.see(views[0]);
    mine.build(m);
    for (const [i, it] of sheets.entries()) {
      yield;
      it.now().build(m, views[i + 1]);
    }
  }
  const fits = () => Boolean(m) && m.W === sides.clientWidth && m.H === sides.clientHeight;
  // The first time. If the page changed shape meanwhile, or the 3D went, it's all measured again.
  async function build(jet) {
    plane = jet;
    const steps = fitting();
    while (!steps.next().done) await breath();
    if (ready && (again || !fits())) fit();
  }
  const flip = (d) => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([1, 0, 0, -1, 0, 0])); return p; };

  new MutationObserver(() => { dirty.case = dirty.tag = dirty.vinyl = true; ask(); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', () => {
    if (shot && document.hidden) finish();
    if (!document.hidden) redraw(); // some browsers empty a canvas nobody's looking at
  });
  addEventListener('pageshow', (e) => { if (e.persisted) redraw(); });
  // Moved to a screen with finer or coarser dots
  let dots;
  const screen_ = () => { dots?.removeEventListener('change', moved); dots = matchMedia(`(resolution: ${devicePixelRatio}dppx)`); dots.addEventListener('change', moved); };
  const moved = () => { screen_(); if (!ready) again = true; else if (!shot) fit(); };
  screen_();
  document.fonts.ready.then(() => { if (ready) { tag.print(); dirty.tag = true; ask(); } else if (m) again = true; });

  return {
    build, fit, fits, corner, swing: () => (side ? push.swing() : parked.roll),
    // Where the tag hangs, so nothing's under it
    tag: () => ({ x: m.X + tag.at.out, half: tag.at.half, reach: tag.at.hinge + tag.at.leaf + 4 }),
    print: (text, show) => { tag.say(text, show); dirty.tag = true; ask(); },
    show(next) { if (shot) finish(); if (side !== next) { rest(next); ask(); } },
    turn: start,
    peels,
  };
}
