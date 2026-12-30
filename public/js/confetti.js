// ─── `confetti`: two cannons, one in each bottom corner, over the whole page ───
//
// Every piece is aimed at a spot on the screen, so it fills a phone and a big monitor alike. It
// goes up fast, runs out of push, and flutters down. Nothing it covers stops working, running it
// again adds more, and the canvas goes away with the last piece.

import { reducedMotion } from './util.js';

const COLORS = ['#ff5a5f', '#ffb400', '#22c55e', '#2f9bff', '#a45cff', '#ff7ac6'];
const BACKS = ['#c93b41', '#cc8a00', '#17913f', '#1f74c4', '#7a3cc7', '#d2529b']; // the shaded side
const DRAG = 2.6;
const MOST = 900;

const between = (a, b) => a + Math.random() * (b - a);

let sky = null; // { canvas, ctx, w, h, scale }
let pieces = [];
let frame = 0;
let last = 0;

// What's on screen, which on a phone is the part above the keyboard
function fit() {
  const vv = window.visualViewport;
  const w = vv?.width ?? innerWidth;
  const h = vv?.height ?? innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const { canvas } = sky;
  Object.assign(canvas.style, { left: `${vv?.offsetLeft ?? 0}px`, top: `${vv?.offsetTop ?? 0}px`, width: `${w}px`, height: `${h}px` });
  if (w === sky.w && h === sky.h && dpr === sky.dpr) return;
  Object.assign(sky, { w, h, dpr });
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
}

function open() {
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', zIndex: 10000, pointerEvents: 'none' });
  document.body.append(canvas);
  sky = { canvas, ctx: canvas.getContext('2d') };
  fit();
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
}

function close() {
  cancelAnimationFrame(frame);
  frame = 0;
  pieces = [];
  window.visualViewport?.removeEventListener('resize', fit);
  window.visualViewport?.removeEventListener('scroll', fit);
  sky?.canvas.remove();
  sky = null;
}
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) close(); });

// One cannon. `side` is 1 from the left corner and -1 from the right
function fire(side, count) {
  const { w, h } = sky;
  const gravity = 820 * Math.min(1.7, Math.max(0.75, h / 900));
  for (let i = 0; i < count; i++) {
    const across = between(0.02, 0.68) * w;
    const up = h * (1 - 0.72 * Math.random() ** 1.6);
    // The push that takes it that high, with the air slowing it all the way
    let vy = up * DRAG;
    for (let n = 0; n < 4; n++) vy = DRAG * (up + (gravity / DRAG ** 2) * Math.log(1 + (DRAG * vy) / gravity));
    const color = Math.floor(Math.random() * COLORS.length);
    const kind = Math.random();
    pieces.push({
      x: side > 0 ? -8 : w + 8,
      y: h + 8,
      vx: side * across * DRAG,
      vy: -vy,
      gravity: gravity * between(0.75, 1.25),
      wait: between(0, 0.22),
      color,
      shape: kind < 0.68 ? 'paper' : kind < 0.88 ? 'dot' : 'ribbon',
      wide: between(7, 11),
      long: between(10, 17),
      turn: between(0, 7),
      spin: between(-5, 5),
      tip: between(0, 7),
      tumble: between(5, 12),
      sway: between(12, 46),
      beat: between(1.6, 3.4),
      phase: between(0, 7),
      age: 0,
    });
  }
}

function draw(now) {
  const dt = Math.min(0.034, (now - last) / 1000);
  last = now;
  const { ctx, w, h, dpr } = sky;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const slow = Math.exp(-DRAG * dt);
  pieces = pieces.filter((p) => {
    p.age += dt;
    if (p.age < p.wait) return true;
    p.vx *= slow;
    p.vy = p.vy * slow + (p.gravity / DRAG) * (1 - slow);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.turn += p.spin * dt;
    p.tip += p.tumble * dt;
    if (p.vy > 0 && p.y > h + 24) return false;
    // It only sways once it's falling
    const drift = Math.sin(p.age * p.beat + p.phase) * p.sway * Math.min(1, p.age / 1.6);
    const face = Math.cos(p.tip);
    ctx.setTransform(dpr, 0, 0, dpr, (p.x + drift) * dpr, p.y * dpr);
    ctx.rotate(p.turn);
    const fill = (face > 0 ? COLORS : BACKS)[p.color];
    if (p.shape === 'ribbon') {
      ctx.strokeStyle = fill;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let s = 0; s <= 8; s++) ctx.lineTo((s - 4) * 3, Math.sin(s * 1.25 + p.tip) * 4);
      ctx.stroke();
      return true;
    }
    ctx.scale(1, Math.max(0.12, Math.abs(face)));
    ctx.fillStyle = fill;
    if (p.shape === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 0, p.wide / 2, 0, 7);
      ctx.fill();
    } else ctx.fillRect(-p.wide / 2, -p.long / 2, p.wide, p.long);
    return true;
  });
  if (pieces.length) frame = requestAnimationFrame(draw);
  else close();
}

export function throwConfetti() {
  if (reducedMotion.matches) return false;
  if (!sky) open();
  const { w, h } = sky;
  const each = Math.round(Math.min(210, Math.max(75, (w * h) / 6000)));
  const room = Math.max(0, Math.floor((MOST - pieces.length) / 2));
  fire(1, Math.min(each, room));
  fire(-1, Math.min(each, room));
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }
  return true;
}
