// ─── The places on the suitcase ───
//
// A small sticker for everywhere with a visit, none of them touching. Click one and it opens, and the rest
// shuffle over to make room. Drag one and the ones in its way step aside. A finger scrolls the page as
// ever, and picks one up by pulling it sideways or resting on it. Where they end up lasts until you leave.
// room.js says where they all go. A new place needs nothing here. reveal.js has the other side, and the turn.

import { standOn, stickerLook, stickerSvg } from './stickers.js';
import { ACROSS, DOWN, around, aside, homes } from './room.js';
import { PARKED, PLANE_MARK, mountPlane } from './plane.js';
import { mountReveal } from './reveal.js';
import { shapeOf } from './shape.js';
import { breath, reducedMotion } from '../util.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const STILLS = Object.fromEntries(['wide-light', 'wide-dark', 'tall-light', 'tall-dark'].map((n) => [n, `/img/suitcase/${n}.webp`]));
const SIGNATURE = '/img/signature.svg';

export async function mountCase(luggage, stickers) {
  // Out of sight until it's whole
  luggage.classList.add('arriving');
  await breath();
  luggage.querySelector('.stand').innerHTML = PLANE_MARK;
  const box = luggage.querySelector('.case');
  const tag = luggage.querySelector('.tag');
  const say = luggage.querySelector('[role="status"]');
  const buttons = [...box.querySelectorAll('.stick')];
  const axis = () => ({ v: 0, to: 0, speed: 0 });
  const pieces = stickers.map((sticker, i) => ({
    i, sticker, box, side: 0, el: buttons[i], stand: standOn(sticker), rest: sticker.turn,
    x: axis(), y: axis(), w: axis(), turn: axis(), up: axis(),
    goal: {},
    open: () => open(pieces[i]),
    close: () => { if (opened === pieces[i]) shut(); },
  }));
  const byEl = new Map(pieces.map((p) => [p.el, p]));

  let room;
  let spots; // everyone's own place, before anyone is opened or carried
  let opened = null;
  let held = null;
  let plane = null;
  let top = 1;
  let frame = 0;
  let last = 0;

  // ── Where everyone is headed ──
  const bigger = () => Math.min(room.W * (room.W < 640 ? 0.56 : 0.34), 330);
  // An open one stays inside and clear of the tag. It's either right by an edge or far enough off it for the
  // others to fit in between, never so close that they'd be squeezed.
  function clear(x, y, w) {
    const small = w === bigger() && !held?.dragging ? spots.reduce((sum, s) => sum + s.w, 0) / spots.length * 0.8 : 0;
    const along = (v, size, half) => {
      const near = half + room.edge;
      const off = near + small * 1.15;
      const to = clamp(v, near, size - near);
      const snug = (d) => (d < off ? (d - near < (off - near) / 2 ? near : off) : d);
      return to < size / 2 ? snug(to) : size - snug(size - to);
    };
    const hy = w * DOWN / 2;
    const to = { x: along(x, room.W, w * ACROSS / 2), y: along(y, room.H, hy) };
    if (Math.abs(to.x - room.tag.x) < w * ACROSS / 2 + room.tag.half) to.y = Math.max(to.y, room.tag.reach + hy + 4);
    return to;
  }
  function aim(now = false) {
    let all = spots;
    if (opened) all = around(spots, { i: opened.i, ...clear(spots[opened.i].x, spots[opened.i].y, bigger()), w: bigger() }, room);
    else if (held?.up) all = aside(spots, { i: held.p.i, ...held.at, w: spots[held.p.i].w * 1.14 }, room);
    pieces.forEach((p, i) => {
      const { x, y, w } = all[i];
      p.goal = { x, y, w, turn: p === opened ? p.rest * 0.35 : p.rest };
      p.x.to = x;
      p.y.to = y;
      p.w.to = w;
      p.turn.to = p.goal.turn;
      p.up.to = p === opened || (held?.up && held.p === p) ? 1 : 0;
      if (now) for (const a of [p.x, p.y, p.w, p.turn, p.up]) { a.v = a.to; a.speed = 0; }
    });
    if (now) pieces.forEach(put);
    else wake();
  }

  // Each is drawn at the size it's going to, so an open one is sharp, and scaled from there on the way
  function put(p) {
    const w = p.goal.w;
    if (p.drawn !== w) {
      p.drawn = w;
      p.el.style.width = `${ACROSS * w}px`;
      p.el.style.height = `${DOWN * w}px`;
      p.rider?.style.setProperty('--plane', `${PARKED * w}px`);
    }
    const { style } = p.el;
    style.transform = `translate(${p.x.v}px, ${p.y.v}px) translate(-50%, -50%) rotate(${p.turn.v}deg) scale(${p.w.v / w})`;
    if (p.rider) Object.assign(p.rider.style, { width: style.width, height: style.height, transform: style.transform, zIndex: style.zIndex });
    if (p.shade) {
      const u = clamp(p.up.v, 0, 1.1);
      p.shade.style.transform = `translate(${u * 2.2}%, ${u * 4.6}%) scale(${1 + u * 0.035})`;
      p.shade.style.opacity = u * 0.36;
    }
  }
  for (const p of pieces) p.seat = () => { p.drawn = 0; put(p); };

  function layout() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (!W || (room && W === room.W && H === room.H)) return;
    if (room && Math.abs(W - room.W) < 1) return;
    const was = room;
    const m = shapeOf(W, H);
    room = { W, H, edge: W * 0.034 + 5, guard: m.guard * 0.78, tag: reveal.tag() };
    held = null;
    // Turned from upright to sideways it's a new case. Otherwise everyone keeps the place they were given.
    const same = was && (was.W < was.H) === (W < H);
    spots = same ? spots.map((s) => ({ x: s.x * W / was.W, y: s.y * H / was.H, w: s.w * W / was.W })) : homes(pieces.length, room);
    aim(true);
  }

  // ── The springs ──
  const step = (a, dt, pull, drag, near) => {
    a.speed += ((a.to - a.v) * pull - a.speed * drag) * dt;
    a.v += a.speed * dt;
    if (Math.abs(a.v - a.to) > near || Math.abs(a.speed) > near * 10) return true;
    a.v = a.to;
    a.speed = 0;
    return false;
  };
  function draw(now) {
    frame = 0;
    const gone = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    const n = Math.max(1, Math.ceil(gone * 120));
    let live = false;
    for (const p of pieces) {
      const mine = p === opened || p === held?.p;
      const [pull, drag] = mine ? [300, 27] : [170, 22];
      let busy = false;
      if (held?.dragging && held.p === p) p.turn.to = p.goal.turn + clamp((p.x.to - p.x.v) * 0.2, -7, 7);
      for (let k = 0; k < n; k++) {
        const dt = gone / n;
        const quick = held?.dragging && held.p === p;
        busy = [
          step(p.x, dt, quick ? 620 : pull, quick ? 44 : drag, 0.05),
          step(p.y, dt, quick ? 620 : pull, quick ? 44 : drag, 0.05),
          step(p.w, dt, pull, drag, 0.05),
          step(p.turn, dt, 220, 24, 0.02),
          step(p.up, dt, 260, 26, 0.003),
        ].some(Boolean);
      }
      if (busy || p.moving) put(p);
      if (busy !== p.moving) p.el.classList.toggle('moving', p.moving = busy);
      live ||= busy;
    }
    last = now;
    if (live) frame = requestAnimationFrame(draw);
    else last = 0;
  }
  function wake() {
    if (reducedMotion.matches) {
      for (const p of pieces) {
        for (const a of [p.x, p.y, p.w, p.turn, p.up]) { a.v = a.to; a.speed = 0; }
        put(p);
      }
    } else frame ||= requestAnimationFrame(draw);
  }

  // ── Opening one ──
  function raise(p) {
    p.el.style.zIndex = ++top;
    if (p.rider) p.rider.style.zIndex = top;
    box.querySelector('.stick[tabindex="0"]').tabIndex = -1;
    p.el.tabIndex = 0;
  }
  function open(p) {
    if (opened === p) return;
    opened?.el.setAttribute('aria-pressed', 'false');
    opened = p;
    p.el.setAttribute('aria-pressed', 'true');
    raise(p);
    aim();
  }
  function shut() {
    if (!opened) return;
    opened.el.setAttribute('aria-pressed', 'false');
    const { i } = opened;
    opened = null;
    spots = aside(spots, { ...spots[i], i }, room).map(({ x, y }, i) => ({ x, y, w: spots[i].w }));
    aim();
  }

  // ── The hand ──
  function touch(p, x, y) {
    held = { p, x, y, from: { x: p.goal.x, y: p.goal.y }, at: { x: p.goal.x, y: p.goal.y }, before: spots };
    return held;
  }
  function lift() {
    held.up = true;
    raise(held.p);
    if (opened && opened !== held.p) {
      const keep = held;
      shut();
      held = keep;
    }
    box.classList.add('carrying');
    aim();
  }
  function drag(x, y) {
    if (!held.up) lift();
    held.dragging = true;
    move(held.p, held.from.x + x - held.x, held.from.y + y - held.y);
  }
  function move(p, x, y) {
    const at = clear(x, y, p === opened ? bigger() : spots[p.i].w);
    if (held) held.at = at;
    if (p === opened) spots = spots.map((s, i) => (i === p.i ? { ...s, ...at } : s));
    aim();
  }
  function drop(keep = true) {
    const { p, up, dragging, at, before, timer } = held;
    clearTimeout(timer);
    box.classList.remove('carrying');
    if (up && p !== opened) {
      // Whoever stepped aside for it stays there
      if (keep && dragging) spots = aside(spots, { ...at, i: p.i, w: spots[p.i].w }, room).map(({ x, y }, i) => ({ x, y, w: spots[i].w }));
      else spots = before;
    }
    if (keep && dragging) say.textContent = `${p.sticker.place.name} moved.`;
    held = null;
    if (up) aim();
  }

  const riderAt = (e) => e.target.closest?.('.perch');
  const pieceAt = (e) => byEl.get(e.target.closest?.('.stick')) ?? (riderAt(e) && pieces.find((p) => p.rider === riderAt(e)));
  let clicked = false; // the click that ends a drag isn't a click on the sticker

  // A mouse or a pen drags straight away
  box.addEventListener('pointerdown', (e) => {
    clicked = false;
    const p = pieceAt(e);
    if (e.pointerType === 'touch' || e.button || !p || held) return;
    touch(p, e.clientX, e.clientY).id = e.pointerId;
    (riderAt(e) ? e.target : p.el).setPointerCapture(e.pointerId);
  });
  const follow = (e) => {
    if (held.dragging || Math.hypot(e.clientX - held.x, e.clientY - held.y) > 3) drag(e.clientX, e.clientY);
  };
  box.addEventListener('pointermove', (e) => { if (held?.id === e.pointerId) follow(e); });
  for (const type of ['pointerup', 'pointercancel']) {
    box.addEventListener(type, (e) => {
      if (!held || held.id !== e.pointerId) return;
      if (type === 'pointerup') follow(e); // a busy browser can leave out the moves in between
      clicked = Boolean(held.dragging);
      drop(type === 'pointerup');
    });
  }

  // A finger scrolls the page. Pulling a sticker sideways, or resting on it, picks it up.
  box.addEventListener('touchstart', (e) => {
    clicked = false;
    if (e.touches.length > 1) return held?.finger !== undefined && drop(false);
    const p = pieceAt(e);
    const t = e.changedTouches[0];
    if (!p || held) return;
    touch(p, t.clientX, t.clientY).finger = t.identifier;
    held.timer = setTimeout(lift, 220);
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (held?.finger !== t.identifier) return;
    const dx = Math.abs(t.clientX - held.x);
    const dy = Math.abs(t.clientY - held.y);
    if ((!held.up && dy >= 7 && dy >= dx * 0.8) || !e.cancelable) return drop(false);
    if (!held.up && dx < 7) return;
    clearTimeout(held.timer);
    e.preventDefault();
    drag(t.clientX, t.clientY);
  }, { passive: false });
  for (const type of ['touchend', 'touchcancel']) {
    box.addEventListener(type, (e) => {
      if (!held || held.finger !== e.changedTouches[0].identifier) return;
      clicked = Boolean(held.up);
      drop(type === 'touchend');
    });
  }
  box.addEventListener('contextmenu', (e) => { if (held) e.preventDefault(); });

  // The plane is only a thing to press while the sticker under it is open. Until then the tap is the sticker's.
  box.addEventListener('click', (e) => {
    if (clicked) {
      clicked = false;
      return;
    }
    const p = pieceAt(e);
    if (riderAt(e) && (p === opened || !e.detail)) return plane.home();
    if (!p || p === opened) return shut();
    open(p);
  });
  document.addEventListener('pointerdown', (e) => { if (opened && !luggage.contains(e.target)) shut(); });

  box.addEventListener('keydown', (e) => {
    const p = byEl.get(e.target.closest?.('.stick'));
    if (e.key === 'Escape') return held ? drop(false) : shut();
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!p || !dir) return;
    e.preventDefault();
    const [dx, dy] = dir;
    if (p === opened) return move(p, p.goal.x + dx * 18, p.goal.y + dy * 18);
    const far = (o) => {
      const x = o.goal.x - p.goal.x;
      const y = o.goal.y - p.goal.y;
      const along = x * dx + y * dy;
      return along > 6 ? along + 2.5 * Math.abs(x * dy + y * dx) : Infinity;
    };
    const next = pieces.reduce((a, o) => (far(o) < far(a) ? o : a), p);
    p.el.tabIndex = -1;
    next.el.tabIndex = 0;
    next.el.focus();
  });

  // ── The drawings ──
  async function drawAll() {
    for (const p of pieces) {
      if (p.i % 4 === 0) await breath();
      p.night = stickerLook(p.sticker).night;
      p.el.innerHTML = stickerSvg(p.sticker);
      p.face = p.el.querySelector('.vinyl');
      p.shade = p.el.querySelector('.lifted');
    }
    document.fonts.ready.then(() => {
      for (const text of box.querySelectorAll('text')) {
        if (text.getComputedTextLength() <= +text.dataset.fit) continue;
        text.setAttribute('textLength', text.dataset.fit);
        text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    });
  }

  const say_ = (text) => { say.textContent = text; };
  const reveal = await mountReveal(luggage, { tell: say_, busy: () => held !== null || opened !== null, shut, stills: STILLS, signature: SIGNATURE });
  await breath();
  plane = await mountPlane(luggage, {
    trips: pieces.filter((p) => p.sticker.place.code),
    tell: say_,
    corner: reveal.corner,
    print: reveal.print,
    swing: reveal.swing,
    busy: () => held !== null,
  });
  await breath();
  await reveal.build(plane);
  await breath();
  layout();
  await drawAll();
  // It reports in once straight away, when nothing has changed
  let first = true;
  new ResizeObserver(() => {
    const same = first && reveal.fits();
    first = false;
    if (same) return;
    plane.settle();
    reveal.fit();
    layout();
  }).observe(box);
  luggage.classList.remove('arriving');
  // A link to one place opens it
  const visit = (id) => { const p = pieces.find((o) => o.sticker.place.id === id); if (p) { reveal.show(1); open(p); p.el.focus({ preventScroll: true }); } };

  return {
    visit,
    dusk(now = new Date()) {
      for (const p of pieces) {
        const { night, style, picture } = stickerLook(p.sticker, now);
        if (night === p.night) continue;
        p.night = night;
        p.face.style.cssText = style;
        p.face.querySelector('.scene').innerHTML = picture;
      }
      plane.dusk();
    },
  };
}
