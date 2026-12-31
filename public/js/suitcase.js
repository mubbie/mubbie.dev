// ─── The suitcase on /places ───
//
// A sticker for everywhere with a visit, on a case you can rearrange. A mouse drags one straight away. A
// finger scrolls the page as ever, and picks one up by pulling it sideways or resting on it. A click or a
// tap picks one up too, and the next one puts it down there. Where they end up lasts until you leave.
// There is only ever one case. When the front is full the rest go on its back, and a button turns it over.
// `arrange` in stickers.js says which stickers go where.

import { standOn, stickerLook, stickerSvg } from './stickers.js';
import { PARKED, PLANE_MARK, mountPlane } from './plane.js';
import { mountPush } from './push.js';
import { esc, reducedMotion } from './util.js';

const RIBS = 19;
const TURN = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a8.5 8.5 0 0 1 15.5-2M20 15a8.5 8.5 0 0 1-15.5 2M19.8 3v4.2h-4.2M4.2 21v-4.2h4.2"/></svg>';

function sideHtml({ stickers }, n) {
  const buttons = stickers.map(({ place }, i) => (
    `<button type="button" class="stick"${place.group === 'been' ? ` data-place="${esc(place.id)}"` : ''} tabindex="${i ? -1 : 0}" aria-label="${esc(place.name)}" aria-pressed="false"></button>`
  )).join('');
  return `<div class="case${n ? ' back' : ''}" role="toolbar" aria-label="${n ? 'More places I’ve been' : 'Places I’ve been'}" aria-describedby="case-keys"${n ? ' inert' : ''}>
      <div class="flutes" aria-hidden="true">${'<i></i>'.repeat(RIBS)}<b class="sheen"></b></div>
      <svg class="scuff" viewBox="0 0 960 667" preserveAspectRatio="none" aria-hidden="true"><path d="${n ? 'M951 300l-8-22m6 34-3-9M250 655l-52-4m17 3-11-1M19 139l-7-19' : 'M7 395l9-19m-7 31 4-8M670 651l48-5m-15 4 10-1M942 124l6-17'}"/></svg>
      <i class="guard"></i><i class="guard b"></i><i class="guard c"></i><i class="guard d"></i>
      ${buttons}
    </div>`;
}

export function suitcaseHtml(sides) {
  const { size } = sides[0];
  return `<div class="luggage" style="--wide:${size.wide.join('/')};--tall:${size.tall.join('/')}">
    <button type="button" class="grip" aria-label="Push the suitcase"><i></i><i></i></button>
    <div class="tag"><b aria-hidden="true">SEA</b><i class="stand">${PLANE_MARK}</i><button type="button" class="fly" aria-label="Fly the plane"></button></div>
    <div class="sides">${sides.map(sideHtml).join('')}${sides.length > 1 ? '<i class="spine"></i>' : ''}</div>
    <p class="sr-only" role="status"></p>
  </div>
  <p class="sr-only" id="case-keys">Arrow keys go from sticker to sticker. Space picks one up and puts it down, and the arrows move it. Escape puts it back.</p>`;
}

// For the section's heading, so the top of the case is still in view when it turns
export const turnHtml = (sides) => (sides.length > 1 ? `<button type="button" class="turn">${TURN}Turn over</button>` : '');

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The case, its sides, the push, the plane, and the button that turns it over
export function mountSuitcases(root, sides) {
  const luggage = root.querySelector('.luggage');
  const say = luggage.querySelector('[role="status"]');
  const boxes = [...luggage.querySelectorAll('.case')];
  const hand = { held: null }; // one hand for both sides
  const faces = sides.map((side, i) => mountSide(boxes[i], side, i, hand, say));
  const pieces = faces.flatMap((f) => f.pieces);
  let showing = 0;
  let turning = 0;
  let plane = null;

  // ── Turning it over ──
  // The case turns about its middle, a hand's depth behind its face, so its side comes round toward you
  // and the tag, which hangs from the handle, crosses to the other side.
  const tag = luggage.querySelector('.tag');
  const grip = luggage.querySelector('.grip');
  const spine = luggage.querySelector('.spine');
  const button = root.querySelector('.turn');
  function settle() {
    cancelAnimationFrame(turning);
    turning = 0;
    luggage.classList.remove('turning');
    luggage.classList.toggle('turned', showing === 1);
    boxes.forEach((box, i) => {
      box.inert = i !== showing;
      box.style.transform = box.style.opacity = '';
    });
    if (spine) spine.style.transform = '';
    tag.style.translate = grip.style.scale = '';
  }
  function turnTo(side, then, now = reducedMotion.matches) {
    if (turning) settle();
    if (side === showing || !faces[side]) return then?.();
    if (hand.held) faces[showing].drop();
    faces[side].drawAll();
    const [from, to] = [boxes[showing], boxes[side]];
    const way = showing ? -1 : 1; // the tag's side of the handle now
    showing = side;
    say.textContent = side ? 'The back of the suitcase.' : 'The front of the suitcase.';
    if (now) {
      settle();
      return then?.();
    }
    const W = from.clientWidth;
    const deep = spine.offsetWidth;
    const tagOut = tag.offsetLeft + tag.offsetWidth / 2 - luggage.clientWidth / 2;
    luggage.classList.add('turning');
    to.inert = from.inert = true;
    let start;
    const step = (time) => {
      start ??= time;
      const t = Math.min(1, (time - start) / 760);
      const a = 180 * (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
      const about = (deg, out) => `translateZ(${-deep / 2}px) rotateY(${deg}deg) translateZ(${out}px)`;
      from.style.transform = about(a, deep / 2);
      to.style.transform = about(a + 180, deep / 2);
      from.style.opacity = a < 90 ? 1 : 0;
      to.style.opacity = a < 90 ? 0 : 1;
      spine.style.transform = `translateX(-50%) ${about(a - 90, W / 2)}`;
      const across = Math.cos(a * Math.PI / 180);
      tag.style.translate = `${(way * across - 1) * tagOut}px 0`;
      grip.style.scale = `${Math.max(0.16, Math.abs(across))} 1`;
      if (t < 1) turning = requestAnimationFrame(step);
      else {
        settle();
        then?.();
      }
    };
    turning = requestAnimationFrame(step);
  }
  const busy = () => hand.held !== null || turning !== 0;
  button?.addEventListener('click', () => {
    if (plane?.flying()) return plane.after(() => turnTo(1 - showing));
    turnTo(1 - showing);
  });
  new ResizeObserver(() => {
    if (turning) settle();
    plane?.settle();
  }).observe(luggage);

  const push = mountPush(luggage, boxes[0], busy);
  plane = mountPlane(luggage, {
    trips: pieces.filter((p) => p.sticker.place.code),
    tell: (text) => { say.textContent = text; },
    showing: () => showing,
    turnTo,
    swing: push.swing,
    busy: () => turning !== 0,
  });
  faces.forEach((f) => { f.plane = plane; });

  return {
    turnOver: (now) => {
      faces.forEach((f) => f.turnOver(now));
      plane.dusk();
    },
    // A link to a place that's only here (/places#austin) lands on its sticker, on top of the rest
    show(el) {
      const side = faces.findIndex((f) => f.has(el));
      if (side < 0) return;
      turnTo(side, null, true);
      faces[side].show(el);
    },
  };
}

function mountSide(box, { size, stickers }, side, hand, say) {
  // Each piece knows where it sits on the wide case and on the tall one, as a share of the case
  const share = ([x, y, w], [W, H]) => ({ x: x / W, y: y / H, w: w / W });
  const buttons = [...box.querySelectorAll('.stick')];
  const pieces = stickers.map((sticker, i) => ({
    sticker,
    el: buttons[i],
    box,
    side,
    turn: sticker.turn,
    stand: standOn(sticker),
    wide: share(sticker.wide, size.wide),
    tall: share(sticker.tall, size.tall),
  }));
  const byEl = new Map(pieces.map((p) => [p.el, p]));
  const face = { pieces, plane: null };

  let W = 0;
  let H = 0;
  let shape;
  let top = 1; // the last one put down goes on top
  let moving = null; // the piece on a spring
  let held = null; // the piece in someone's hand
  let frame = 0;
  let last = 0;

  // The plane, when it's parked on a piece, is in `p.rider`: it sits over the sticker and does as it does
  const put = (p, x, y, lean = 0) => {
    p.cx = x;
    p.cy = y;
    p.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${p.turn + lean}deg)`;
    if (p.rider) p.rider.style.transform = p.el.style.transform;
  };
  const tilt = (p, transform) => {
    p.face.style.transform = transform;
    if (p.rider) Object.assign(p.rider.firstChild.style, { transform, transformOrigin: p.face.style.transformOrigin });
  };
  const hold = (next) => { held = hand.held = next; };
  function rest(p) {
    put(p, p.x, p.y);
    if (!p.face) return;
    tilt(p, '');
    p.shade.style.transform = p.shade.style.opacity = '';
  }
  for (const p of pieces) {
    p.seat = () => {
      Object.assign(p.rider.style, { width: p.el.style.width, height: p.el.style.height, zIndex: p.el.style.zIndex, transform: p.el.style.transform });
      p.rider.style.setProperty('--plane', `${PARKED * p.w}px`);
    };
  }
  function layout() {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || (w === W && h === H)) return;
    if (held) drop(false);
    if (moving) settle();
    W = w;
    H = h;
    shape = w < 640 ? 'tall' : 'wide'; // as in suitcase.css
    for (const p of pieces) {
      const at = p[shape];
      p.w = at.w * W;
      p.x = at.x * W;
      p.y = at.y * H;
      p.el.style.width = `${1.08 * p.w}px`;
      p.el.style.height = `${0.94 * p.w}px`;
      rest(p);
      if (p.rider) p.seat();
    }
  }
  layout();
  new ResizeObserver(layout).observe(box);

  // ── The drawings ──
  // Thirty-odd pictures are a lot of SVG, so they're drawn once the case comes near the screen
  const fit = (p) => {
    for (const text of p.el.querySelectorAll('text')) {
      if (text.getComputedTextLength() <= +text.dataset.fit) continue;
      text.setAttribute('textLength', text.dataset.fit);
      text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
  };
  let drawnYet = false;
  function drawAll() {
    if (drawnYet) return;
    drawnYet = true;
    for (const p of pieces) {
      p.night = stickerLook(p.sticker).night;
      p.el.innerHTML = stickerSvg(p.sticker);
      p.face = p.el.querySelector('.vinyl');
      p.shade = p.el.querySelector('.lifted');
    }
    document.fonts.ready.then(() => pieces.forEach(fit));
  }
  // The back is drawn when the case is first turned over
  if (side === 0) {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) drawAll();
    else {
      const near = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        drawAll();
      }, { rootMargin: '900px 0px' });
      near.observe(box);
      addEventListener('beforeprint', drawAll);
    }
  }

  // Day and night come to each sticker with its own place's sun
  function turnOver(now = new Date()) {
    if (!drawnYet) return;
    for (const p of pieces) {
      const { night, style, picture } = stickerLook(p.sticker, now);
      if (night === p.night) continue;
      p.night = night;
      const { transform, transformOrigin } = p.face.style;
      p.face.style.cssText = style;
      Object.assign(p.face.style, { transform, transformOrigin });
      p.face.querySelector('.scene').innerHTML = picture;
    }
  }

  // ── The spring ──
  // One piece moves at a time, in short even steps, so a dropped frame never makes it jump
  const axis = (v) => ({ v, to: v, speed: 0 });
  function step(a, dt, pull, drag, near) {
    a.speed += ((a.to - a.v) * pull - a.speed * drag) * dt;
    a.v += a.speed * dt;
    if (Math.abs(a.v - a.to) > near || Math.abs(a.speed) > near * 12) return true;
    a.v = a.to;
    a.speed = 0;
    return false;
  }
  function draw(now) {
    frame = 0;
    const { p, x, y, up, lean, tiltX, tiltY, grow } = moving;
    const still = reducedMotion.matches;
    let busy = false;
    if (still) {
      for (const a of [x, y, up, lean]) { a.v = a.to; a.speed = 0; }
    } else {
      const gone = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
      const n = Math.max(1, Math.ceil(gone * 120));
      for (let i = 0; i < n; i++) {
        lean.to = held?.dragging ? clamp((x.to - x.v) * 0.22, -6, 6) : 0;
        busy = [
          step(x, gone / n, 490, 37, 0.08),
          step(y, gone / n, 490, 37, 0.08),
          step(lean, gone / n, 240, 24, 0.02),
          step(up, gone / n, 285, 21, 0.002),
        ].some(Boolean);
      }
    }
    const u = clamp(up.v, -0.06, 1.06);
    const off = Math.max(0, u);
    put(p, x.v, y.v, still ? 0 : lean.v);
    if (still) tilt(p, u ? `scale(${1 + grow})` : '');
    else tilt(p, `perspective(420px) rotateX(${u * tiltX}deg) rotateY(${u * tiltY}deg) scale(${1 + u * grow})`);
    p.shade.style.transform = `translate(${off * 5}%, ${off * 9}%) scale(${1 + off * 0.06})`;
    p.shade.style.opacity = off * 0.42;
    last = now;
    if (busy) return wake();
    last = 0;
    if (!held) settle();
  }
  function wake() {
    if (reducedMotion.matches) draw(performance.now());
    else frame ||= requestAnimationFrame(draw);
  }
  function settle() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    moving.p.el.classList.remove('moving');
    rest(moving.p);
    moving = null;
  }

  // ── The hand ──
  // The corner nearest the hand lifts first
  function touch(p, x, y) {
    drawAll();
    if (moving) settle();
    const b = p.el.getBoundingClientRect();
    const left = x < b.left + b.width / 2;
    const upper = y < b.top + b.height / 2;
    p.face.style.transformOrigin = `${left ? 80 : 20}% ${upper ? 82 : 18}%`;
    p.el.classList.add('moving');
    moving = { p, x: axis(p.x), y: axis(p.y), up: axis(0), lean: axis(0), grow: 0.1, tiltX: upper ? -12 : 12, tiltY: left ? 9 : -9 };
    hold({ p, x, y });
    return held;
  }
  // Tapped, it comes closer for a look. Dragged, it stays out of the way.
  function lift() {
    const { p } = held;
    held.up = true;
    if (!held.dragging && held.timer === undefined) moving.grow = shape === 'tall' ? 0.5 : 0.3;
    box.querySelector('[tabindex="0"]').tabIndex = -1;
    p.el.tabIndex = 0;
    p.el.style.zIndex = ++top;
    if (p.rider) p.rider.style.zIndex = top;
    p.el.setAttribute('aria-pressed', 'true');
    moving.up.to = 1;
    wake();
  }
  function aim(x, y) {
    const { p } = held;
    moving.x.to = clamp(x, 0.6 * p.w, W - 0.6 * p.w);
    moving.y.to = clamp(y, 0.56 * p.w, H - 0.56 * p.w);
    wake();
  }
  function drag(x, y) {
    held.dragging = true;
    if (!held.up) lift();
    aim(held.p.x + x - held.x, held.p.y + y - held.y);
  }
  function drop(keep = true) {
    const { p, up, timer } = held;
    clearTimeout(timer);
    hold(null);
    p.el.setAttribute('aria-pressed', 'false');
    if (keep && up) {
      const moved = Math.hypot(moving.x.to - p.x, moving.y.to - p.y) > 2;
      p.x = moving.x.to;
      p.y = moving.y.to;
      p[shape] = { ...p[shape], x: p.x / W, y: p.y / H };
      if (moved) say.textContent = `${p.sticker.place.name} moved.`;
    }
    moving.x.to = p.x;
    moving.y.to = p.y;
    moving.up.to = 0;
    wake();
  }
  // A press on the parked plane is a press on the sticker under it, so the two never fight: dragged or
  // rested on, the sticker comes up as it always does, and the plane goes with it. Only a plain tap or
  // click is the plane's.
  const riderAt = (e) => e.target.closest?.('.perch');
  const pieceAt = (e) => byEl.get(e.target.closest?.('.stick')) ?? (riderAt(e) && pieces.find((p) => p.rider === riderAt(e)));

  // A mouse or a pen drags straight away
  let clicked = false; // the click that ends a drag isn't a click on the sticker
  box.addEventListener('pointerdown', (e) => {
    clicked = false;
    const p = pieceAt(e);
    if (e.pointerType === 'touch' || e.button || !p || held) return;
    touch(p, e.clientX, e.clientY).id = e.pointerId;
    (riderAt(e) ? e.target : p.el).setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    if (held.dragging || Math.hypot(e.clientX - held.x, e.clientY - held.y) > 3) drag(e.clientX, e.clientY);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    box.addEventListener(type, (e) => {
      if (held?.id !== e.pointerId) return;
      if (held.dragging) {
        drop(type === 'pointerup');
        clicked = true;
      } else if (type === 'pointerup') {
        held.id = undefined;
        held.fresh = true; // the click after this one picks it up
      } else drop(false);
    });
  }

  // A finger scrolls the page. Pulling a piece sideways, or resting on it, picks it up.
  box.addEventListener('touchstart', (e) => {
    clicked = false;
    if (e.touches.length > 1) {
      if (held?.finger !== undefined && (!held.up || held.dragging)) drop(false);
      return;
    }
    const p = pieceAt(e);
    const t = e.changedTouches[0];
    if (!p || held) return;
    touch(p, t.clientX, t.clientY).finger = t.identifier;
    moving.up.to = 0.2;
    held.timer = setTimeout(lift, 190);
    wake();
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
      if (held?.finger !== e.changedTouches[0].identifier) return;
      clearTimeout(held.timer);
      if (held.dragging || type === 'touchcancel') {
        drop(type === 'touchend');
        clicked = true;
      } else if (held.up) {
        held.finger = undefined; // rested on, then let go: it waits to be put somewhere
        clicked = true;
      } else {
        held.finger = held.timer = undefined;
        held.fresh = true;
      }
    });
  }
  box.addEventListener('contextmenu', (e) => { if (held) e.preventDefault(); });

  // A click picks a piece up and the next one puts it down there, so nothing needs dragging
  box.addEventListener('click', (e) => {
    if (clicked) {
      clicked = false;
      return;
    }
    const p = pieceAt(e);
    if (riderAt(e) && (!held || held.fresh)) {
      if (held) drop(false);
      return face.plane.home();
    }
    if (!held) {
      if (!p) return;
      const b = p.el.getBoundingClientRect();
      touch(p, b.left, b.top);
      return lift();
    }
    if (held.fresh) {
      held.fresh = false;
      return lift();
    }
    if (e.detail && p !== held.p) {
      const b = box.getBoundingClientRect();
      aim(e.clientX - b.left - box.clientLeft, e.clientY - b.top - box.clientTop);
    }
    drop();
  });

  box.addEventListener('keydown', (e) => {
    const p = byEl.get(e.target.closest?.('.stick'));
    if (!p) return;
    if (held && (e.key === 'Escape' || e.key === 'Tab')) return drop(e.key === 'Tab');
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const [dx, dy] = dir;
    if (held) return aim(moving.x.to + dx * 14, moving.y.to + dy * 14);
    // On to the nearest one that way
    const far = (o) => {
      const x = o.x - p.x;
      const y = o.y - p.y;
      const along = x * dx + y * dy;
      return along > 6 ? along + 2.5 * Math.abs(x * dy + y * dx) : Infinity;
    };
    choose(pieces.reduce((a, o) => (far(o) < far(a) ? o : a), p));
  });
  function choose(p, options) {
    box.querySelector('[tabindex="0"]').tabIndex = -1;
    p.el.tabIndex = 0;
    p.el.focus(options);
  }
  document.addEventListener('pointerdown', (e) => { if (held && !box.contains(e.target)) drop(); });
  addEventListener('blur', () => { if (held) drop(); });

  return Object.assign(face, {
    drawAll,
    turnOver,
    drop: () => drop(),
    has: (el) => byEl.has(el),
    show(el) {
      const p = byEl.get(el);
      drawAll();
      p.el.style.zIndex = ++top;
      if (p.rider) p.rider.style.zIndex = top;
      choose(p, { preventScroll: true });
    },
  });
}
