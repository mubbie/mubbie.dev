// ─── Pushing the suitcase ───
//
// Push the case and it tips onto one foot, falls back, and rocks once the other way. The tag is light, so
// it goes on swinging.
// Nothing here moves until someone touches it.

import { reducedMotion } from './util.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Degrees and seconds. Its own weight holds the case down until the push wins.
const WEIGHT = 15;
const SHOVE = 35;

export function mountPush(luggage, box, busy) {
  const tag = luggage.querySelector('.tag');
  const grip = luggage.querySelector('.grip');
  const sheens = luggage.querySelectorAll('.sheen');
  let lean = 0;
  let speed = 0;
  let most = 0; // how far it can tip here
  let shove = 0; // seconds of pushing left, and which way
  let swing = 0;
  let swingSpeed = 0;
  let hand = null;
  let frame = 0;
  let last = 0;
  let way = 1;

  function tick(now) {
    frame = 0;
    const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016) / 4;
    const pull = hand?.lean;
    let live = false;
    last = now;
    for (let i = 0; i < 4; i++) {
      const was = speed;
      const force = (pull === undefined ? 0 : (pull - lean) * 120 - speed * 18) + Math.sign(shove) * SHOVE;
      shove -= clamp(shove, -dt, dt);
      if (lean || speed || Math.abs(force) > WEIGHT) speed += (force - Math.sign(lean || speed || force) * WEIGHT) * dt;
      let next = clamp(lean + speed * dt, -most, most);
      if (next !== lean + speed * dt) speed = 0;
      if (lean * next < 0) { // the other foot lands
        next = 0;
        speed *= 0.5;
        if (Math.abs(speed) < 2.2 && Math.abs(force) <= WEIGHT) speed = 0;
      }
      lean = next;
      swingSpeed += (speed - was) * 18 + ((-lean - swing) * 300 - swingSpeed * 6) * dt;
      swing += swingSpeed * dt;
      live = lean || speed || shove || pull !== undefined || Math.abs(swing) > 0.15 || Math.abs(swingSpeed) > 2;
    }
    luggage.classList.toggle('tipping', Boolean(live));
    luggage.style.transformOrigin = live ? `${lean < 0 ? 19 : 81}% calc(100% + 10px)` : '';
    luggage.style.transform = lean ? `rotate(${lean}deg)` : '';
    tag.style.transform = live ? `rotate(${4 + clamp(swing, -13, 13)}deg)` : '';
    for (const sheen of sheens) {
      sheen.style.transform = live ? `translateX(${lean * 30}%)` : '';
      sheen.style.opacity = live ? Math.min(1, Math.abs(lean)) : '';
    }
    if (live) wake();
    else last = swing = swingSpeed = 0;
  }
  const wake = () => { frame ||= requestAnimationFrame(tick); };

  // The further out and the higher up, the harder it tips
  function strength(out, height) {
    const b = box.getBoundingClientRect();
    most = clamp((Math.min(b.left, document.documentElement.clientWidth - b.right) - 4) / luggage.offsetHeight * 57, 0.8, 1.8);
    return Math.sqrt(most * (0.35 + 0.65 * out) * clamp(1 - 0.7 * height, 0.3, 1) / 23.3);
  }
  luggage.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary || hand || busy() || reducedMotion.matches || e.target.closest('.stick, .fly, .perch')) return;
    const b = box.getBoundingClientRect();
    const off = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1);
    hand = { id: e.pointerId, x: e.clientX, shove: (off > 0 ? -1 : 1) * strength(Math.abs(off), (e.clientY - b.top) / b.height) };
    if (e.pointerType === 'touch') return; // a finger might be scrolling, so it pushes as it lifts
    luggage.setPointerCapture(e.pointerId);
    shove = hand.shove;
    wake();
  });
  luggage.addEventListener('pointermove', (e) => {
    if (hand?.id !== e.pointerId) return;
    const far = e.clientX - hand.x;
    if (hand.lean === undefined && Math.abs(far) < 7) return;
    hand.lean = (most + 0.28) * Math.tanh(far / 90); // pulled, it leans with the hand
    wake();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    luggage.addEventListener(type, (e) => {
      if (hand?.id !== e.pointerId) return;
      if (type === 'pointerup' && e.pointerType === 'touch' && hand.lean === undefined) shove = hand.shove;
      hand = null;
      wake();
    });
  }
  grip.addEventListener('click', (e) => {
    if (e.detail || reducedMotion.matches) return; // a mouse has pushed it already
    way = -way;
    shove = way * strength(0.8, 0);
    wake();
  });
  // How far the tag is turned just now, for whoever is landing on it
  return { swing: () => 4 + clamp(swing, -13, 13) };
}
