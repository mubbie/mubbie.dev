// ─── The photo hangs from its tape ───
//
// It's a small pendulum. Pull it and it follows the hand, stiffer the further it goes; let go and it
// swings, a little less each time, until it hangs as it did. A gust leans on it, a tap knocks it, and a
// quick scroll leaves it swaying. A hard turn of the hand jolts whatever lies on it (photo-season.js).
//
// It moves by the figure's own `translate` and `rotate`, so its CSS transform stays as it is. Nothing
// runs once it hangs still in calm air, off screen, in a hidden tab or with less motion.
import { motion, reducedMotion } from './util.js';
import { swing } from './photo-motion.js';
import { untape } from './photo-tape.js';

const DEG = Math.PI / 180;
const FAR = 15; // degrees, the most a hand can pull it
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// The hand feels the tape pull back: nearly free at first, and never past FAR
const give = (deg) => FAR * Math.tanh(deg / FAR);

// wind(): the push across the photo right now, -1 to 1, gusts and all. jolt(power, dir): shake what's on it
export function hang(fig, { wind = () => 0, jolt = () => {} } = {}) {
  let now = { a: 0, v: 0 };
  let hand = null;
  let frame = 0;
  let last = 0;
  let onScreen = true;
  let joltedAt = 0;
  let recoil = 0;
  const still = () => reducedMotion.matches || motion.held;
  // Off the wall, its tape pulled off: photo-tape.js has it until it's back
  const loose = untape(fig, { still, running: () => running(), wind, jolt, back(v) { now = { a: 0, v }; wake(); }, taken() { hand = null; cancelAnimationFrame(frame); frame = 0; } });
  const running = () => onScreen && !document.hidden && !still();

  function hangAt(a) {
    if (Math.abs(a) < 0.004 && recoil < 0.02) { fig.style.rotate = fig.style.translate = ''; return; }
    // Turned about the tape: turned about its middle, then moved back so the tape stays put
    const up = -fig.offsetHeight / 2;
    fig.style.rotate = `${a.toFixed(3)}deg`;
    fig.style.translate = `${(up * Math.sin(a * DEG)).toFixed(2)}px ${(up - up * Math.cos(a * DEG) - recoil).toFixed(2)}px`;
  }

  function shake(change) {
    const power = clamp((Math.abs(change) - 70) / 330, 0, 1);
    if (!power || performance.now() - joltedAt < 140) return;
    joltedAt = performance.now();
    jolt(power, Math.sign(change));
  }

  function tick(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    // The air leans on it, more in a gust. A light print moves about a degree and a half in a gale
    const lean = -wind() * 1.6;
    if (hand) {
      const before = now.v;
      const to = clamp(hand.to, -FAR, FAR);
      const a = now.a + (to - now.a) * Math.min(1, dt * 26);
      now = { a, v: now.v + ((a - now.a) / Math.max(dt, 0.004) - now.v) * 0.45 };
      hand.peak = Math.abs(now.v) > Math.abs(hand.peak) ? now.v : hand.peak;
      // Turned round quickly: that's a shake
      if (Math.sign(now.v) !== Math.sign(before) && Math.abs(hand.peak) > 40) { shake(hand.peak * 1.6); hand.peak = 0; }
    } else {
      for (let left = dt; left > 0; left -= 1 / 120) now = swing(now, Math.min(left, 1 / 120), lean);
    }
    recoil *= Math.exp(-dt * 24);
    hangAt(now.a);
    const asleep = !hand && Math.abs(now.v) < 0.05 && Math.abs(now.a - lean) < 0.02 && Math.abs(lean) < 0.03;
    if (asleep) { now = { a: 0, v: 0 }; hangAt(0); }
    frame = running() && !asleep ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    fig.classList.toggle('held', motion.held);
    loose.wake();
    if (loose.on) return;
    if (!running()) { recoil = 0; hand = null; now = { a: 0, v: 0 }; hangAt(0); return; }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  // ── The hand ──
  // Where the pointer is, as degrees around the tape. The nearer the tape, the less it turns
  const around = (e) => {
    const { x, top } = hand;
    return -Math.atan2(e.clientX - x, Math.max(90, e.clientY - top)) / DEG;
  };
  function grab(e) {
    if (e.button || !e.isPrimary || still() || loose.on || loose.peel(e) || fig.photo?.snowAt?.(e)) return;
    const r = fig.getBoundingClientRect();
    // A finger mostly brushes, so the print only follows it part of the way
    hand = { id: e.pointerId, x: (r.left + r.right) / 2, top: r.top, soft: e.pointerType === 'mouse' ? 1 : 0.4, peak: 0, moved: 0, at: performance.now(), from: 0, held: now.a, to: now.a, side: 0 };
    hand.from = around(e);
    hand.side = (e.clientX - hand.x) / r.width;
    wake();
  }
  function pull(e) {
    if (!hand || e.pointerId !== hand.id) return;
    // It caught a falling leaf, not the print
    if (fig.photo?.holding?.()) { hand = null; return; }
    const turned = around(e) - hand.from;
    hand.moved = Math.max(hand.moved, Math.abs(turned));
    hand.to = give(hand.held + turned * hand.soft);
    wake();
  }
  function letGo(e) {
    if (!hand || e.pointerId !== hand.id) return;
    const { moved, at, side } = hand;
    hand = null;
    // Barely moved, so it was a tap: a knock on the side that was touched
    if (e.type === 'pointerup' && moved < 1.2 && performance.now() - at < 350) now.v -= clamp(side * 2, -1, 1) * 16;
    else { now.v = clamp(now.v, -240, 240); shake(now.v); }
    wake();
  }

  // ── The page moving under it ──
  let scrolled = scrollY;
  let scrolledAt = 0;
  function onScroll() {
    const t = performance.now();
    const secs = (t - scrolledAt) / 1000;
    const by = scrollY - scrolled;
    scrolled = scrollY;
    scrolledAt = t;
    if (!onScreen || loose.on || hand || secs > 0.2 || still()) return;
    now.v = clamp(now.v + clamp(by, -60, 60) * 0.035, -9, 9);
    wake();
  }

  const seen = new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; wake(); });
  seen.observe(fig);
  // The wind can pick up while it hangs still
  let flapAt = 0;
  const airs = setInterval(() => {
    const air = wind();
    if (!frame && Math.abs(air) > 0.03) wake();
    if (Math.abs(air) < 0.6 || !running() || hand || loose.on || performance.now() < flapAt) return;
    flapAt = performance.now() + 9000 + Math.random() * 14000;
    loose.flap(air);
  }, 1000);
  const on = [
    [fig, 'pointerdown', grab], [window, 'pointermove', pull], [window, 'pointerup', letGo], [window, 'pointercancel', letGo],
    [window, 'scroll', onScroll], [document, 'visibilitychange', wake], [document, 'motion:held', wake], [reducedMotion, 'change', wake],
  ];
  for (const [el, type, fn] of on) el.addEventListener(type, fn, { passive: true });
  // The browser's own picture-dragging would take the pointer away
  const keep = (e) => e.preventDefault();
  fig.addEventListener('dragstart', keep);
  return {
    get angle() { return now.a; },
    hit(side, power, dir) {
      if (!running() || loose.on || hand) return;
      // The blow pushes the print back. Its distance from the tape sets the twist.
      recoil = power * fig.offsetHeight * 0.015;
      now.v = clamp(now.v + power * (Math.sign(side) || -dir) * (18 + 62 * Math.abs(side)), -100, 100);
      wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      clearInterval(airs);
      loose.stop();
      fig.classList.remove('held');
      seen.disconnect();
      for (const [el, type, fn] of on) el.removeEventListener(type, fn);
      fig.removeEventListener('dragstart', keep);
      fig.style.rotate = fig.style.translate = '';
    },
  };
}
