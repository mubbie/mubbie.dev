// ─── The suitcase on /places ───
//
// A sticker for everywhere with a visit, on a case you can rearrange. A mouse drags one straight away. A
// finger scrolls the page as ever, and picks one up by pulling it sideways or resting on it. A click or a
// tap picks one up too, and the next one puts it down there. Where they end up lasts until you leave.
// One case holds 40. After that there's a second. `arrange` in stickers.js says which stickers go where.

import { stickerLook, stickerSvg } from './stickers.js';
import { PLANE_PRINT, mountPlay } from './case-play.js';
import { esc, reducedMotion } from './util.js';

const RIBS = 19;

function caseHtml({ size, stickers }, n) {
  const buttons = stickers.map(({ place }, i) => (
    `<button type="button" class="stick"${place.group === 'been' ? ` data-place="${esc(place.id)}"` : ''} tabindex="${i ? -1 : 0}" aria-label="${esc(place.name)}" aria-pressed="false"></button>`
  )).join('');
  return `<div class="luggage" style="--wide:${size.wide.join('/')};--tall:${size.tall.join('/')}">
    <button type="button" class="grip" aria-label="Push the suitcase"><i></i><i></i></button>
    <div class="tag"><b aria-hidden="true">SEA</b><button type="button" class="fly" aria-label="Fly the plane">${PLANE_PRINT}</button></div>
    <div class="case" role="toolbar" aria-label="${n ? 'More places I’ve been' : 'Places I’ve been'}" aria-describedby="case-keys">
      <div class="flutes" aria-hidden="true">${'<i></i>'.repeat(RIBS)}<b class="sheen"></b></div>
      <svg class="scuff" viewBox="0 0 960 667" preserveAspectRatio="none" aria-hidden="true"><path d="M7 395l9-19m-7 31 4-8M670 651l48-5m-15 4 10-1M942 124l6-17"/></svg>
      <i class="guard"></i><i class="guard b"></i><i class="guard c"></i><i class="guard d"></i>
      <button type="button" class="latch" aria-label="Left latch" aria-pressed="false"><i></i></button>
      <button type="button" class="latch right" aria-label="Right latch" aria-pressed="false"><i></i></button>
      ${buttons}
    </div>
    <p class="sr-only" role="status"></p>
  </div>`;
}

export function suitcaseHtml(cases) {
  return `${cases.map(caseHtml).join('')}
    <p class="sr-only" id="case-keys">Arrow keys go from sticker to sticker. Space picks one up and puts it down, and the arrows move it. Escape puts it back.</p>`;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Every case on the page, each with its own stickers to move
export function mountSuitcases(root, cases) {
  const all = root.querySelectorAll('.luggage');
  const mounted = cases.map((each, i) => mountCase(all[i], each));
  return {
    turnOver: (now) => mounted.forEach((c) => c.turnOver(now)),
    show: (el) => mounted.forEach((c) => c.show(el)),
  };
}

function mountCase(luggage, { size, stickers }) {
  const box = luggage.querySelector('.case');
  const say = luggage.querySelector('[role="status"]');

  // Each piece knows where it sits on the wide case and on the tall one, as a share of the case
  const share = ([x, y, w], [W, H]) => ({ x: x / W, y: y / H, w: w / W });
  const buttons = [...box.querySelectorAll('.stick')];
  const pieces = stickers.map((sticker, i) => ({
    sticker,
    el: buttons[i],
    turn: sticker.turn,
    wide: share(sticker.wide, size.wide),
    tall: share(sticker.tall, size.tall),
  }));
  const byEl = new Map(pieces.map((p) => [p.el, p]));

  let W = 0;
  let H = 0;
  let side;
  let top = 1; // the last one put down goes on top
  let moving = null; // the piece on a spring
  let held = null; // the piece in someone's hand
  let frame = 0;
  let last = 0;

  const put = (p, x, y, lean = 0) => {
    p.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${p.turn + lean}deg)`;
  };
  function rest(p) {
    put(p, p.x, p.y);
    if (p.face) p.face.style.transform = p.shade.style.transform = p.shade.style.opacity = '';
  }
  function layout() {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || (w === W && h === H)) return;
    if (held) drop(false);
    if (moving) settle();
    W = w;
    H = h;
    side = w < 640 ? 'tall' : 'wide'; // as in suitcase.css
    for (const p of pieces) {
      const at = p[side];
      p.w = at.w * W;
      p.x = at.x * W;
      p.y = at.y * H;
      p.el.style.width = `${1.08 * p.w}px`;
      p.el.style.height = `${0.94 * p.w}px`;
      rest(p);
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
  if (reducedMotion.matches || !('IntersectionObserver' in window)) drawAll();
  else {
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      drawAll();
    }, { rootMargin: '900px 0px' });
    near.observe(luggage);
    addEventListener('beforeprint', drawAll);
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
    if (still) p.face.style.transform = u ? `scale(${1 + grow})` : '';
    else p.face.style.transform = `perspective(420px) rotateX(${u * tiltX}deg) rotateY(${u * tiltY}deg) scale(${1 + u * grow})`;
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
    held = { p, x, y };
    return held;
  }
  // Tapped, it comes closer for a look. Dragged, it stays out of the way.
  function lift() {
    const { p } = held;
    held.up = true;
    if (!held.dragging && held.timer === undefined) moving.grow = side === 'tall' ? 0.5 : 0.3;
    box.querySelector('[tabindex="0"]').tabIndex = -1;
    p.el.tabIndex = 0;
    p.el.style.zIndex = ++top;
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
    held = null;
    p.el.setAttribute('aria-pressed', 'false');
    if (keep && up) {
      const moved = Math.hypot(moving.x.to - p.x, moving.y.to - p.y) > 2;
      p.x = moving.x.to;
      p.y = moving.y.to;
      p[side] = { ...p[side], x: p.x / W, y: p.y / H };
      if (moved) say.textContent = `${p.sticker.place.name} moved.`;
    }
    moving.x.to = p.x;
    moving.y.to = p.y;
    moving.up.to = 0;
    wake();
  }
  const pieceAt = (e) => byEl.get(e.target.closest?.('.stick'));

  // A mouse or a pen drags straight away
  let clicked = false; // the click that ends a drag isn't a click on the sticker
  box.addEventListener('pointerdown', (e) => {
    clicked = false;
    const p = pieceAt(e);
    if (e.pointerType === 'touch' || e.button || !p || held) return;
    touch(p, e.clientX, e.clientY).id = e.pointerId;
    p.el.setPointerCapture(e.pointerId);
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
    const p = pieceAt(e);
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

  mountPlay(luggage, { pieces, busy: () => held !== null, tell: (text) => { say.textContent = text; } });

  return {
    turnOver,
    // A link to a place that's only here (/places#austin) lands on its sticker, on top of the rest
    show(el) {
      const p = byEl.get(el);
      if (!p) return;
      drawAll();
      p.el.style.zIndex = ++top;
      choose(p, { preventScroll: true });
    },
  };
}
