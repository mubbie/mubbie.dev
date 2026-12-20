// ─── Me and Officecat: sixteen scenes that rotate, swipe, and play a little trick on tap ───

import { q, reducedMotion, autoRotate } from './util.js';
import { bell, notes } from './sound.js';

const SCENES = [
  { file: 'running', alt: 'running a marathon with Officecat', doing: 'running one more mile', quip: 'Officecat wins by a whisker.' },
  { file: 'cycling', alt: 'cycling with Officecat in a basket', doing: 'taking Officecat for a ride', quip: 'He’s taking credit on Strava.' },
  { file: 'soccer', alt: 'trying to get the ball past Officecat', doing: 'trying to get the ball back', quip: 'Pretty sure that’s a handball.' },
  { file: 'basketball', alt: 'dribbling past Officecat', doing: 'working on my jumper', quip: 'I can’t get past this guy.' },
  { file: 'frisbee', alt: 'jumping for a disc alongside Officecat', doing: 'chasing a flying disc', quip: 'He thinks we’re playing fetch.' },
  { file: 'coding', alt: 'sharing a laptop with Officecat', doing: 'fixing a bug I wrote', quip: 'He just pushed to main.' },
  { file: 'writing', alt: 'taking notes beside Officecat', doing: 'rewriting the first sentence', quip: 'That was my good draft.' },
  { file: 'woodworking', alt: 'planing a board with Officecat nearby', doing: 'making a lot of sawdust', quip: 'He’s here for the shavings.' },
  { file: 'lifting', alt: 'curling dumbbells with Officecat', doing: 'squeezing in one more rep', quip: 'He’s spotting me. Apparently.' },
  { file: 'calisthenics', alt: 'holding an L-sit over Officecat', doing: 'holding an L-sit, barely', quip: 'Please don’t tickle me.' },
  { file: 'dancing', alt: 'learning to dance with Officecat', doing: 'learning to dance', quip: 'One, two… my other left.' },
  { file: 'reading', alt: 'reading with Officecat', doing: 'reading one more chapter', quip: 'He’s been asleep since page two.' },
  { file: 'gaming', alt: 'playing video games with Officecat', doing: 'playing one last round', quip: 'Unplugging me doesn’t count.' },
  { file: 'karting', alt: 'driving a go-kart with Officecat', doing: 'looking for the racing line', quip: 'I brake for absolutely nothing.' },
  { file: 'flying', alt: 'learning to fly with Officecat as co-pilot', doing: 'learning to fly', quip: 'My co-pilot has nine lives.' },
  { file: 'karaoke', alt: 'singing a karaoke duet with Officecat on his shoulder', doing: 'singing karaoke', quip: 'He was supposed to sing backup.' },
];

// Running first, then karaoke, then the rest
const ROTATION = [0, 15, ...SCENES.map((_, i) => i).slice(1, -1)];
const ROTATE_MS = 8200;
const QUIP_MS = 3900;
// The next picture starts loading this long before it's due, and only while this one is on screen
const PRELOAD_MS = 3000;

// Images are cached for a month. Keep the version in sync with the two initial images in index.html.
export const sceneSrc = (index, width = 900) => `/img/scenes/${SCENES[index].file}-${width}.webp?v=2`;
export const sceneSrcset = (index) =>
  `${sceneSrc(index, 480)} 480w, ${sceneSrc(index)} 900w`;

// Officecat's face, shared with the race trail
export const CAT_SVG = '<svg viewBox="0 0 44 40"><path d="M5 16 4 2l12 8q6-2 12 0L40 2l-1 16q8 19-17 19T5 16" stroke="var(--ink)" stroke-width="2" fill="var(--ink)"/><path d="M11 26l11-8 11 8q-10 17-22 0" fill="var(--bg)"/><g fill="var(--bg)"><ellipse cx="13" cy="18" rx="2" ry="3"/><ellipse cx="31" cy="18" rx="2" ry="3"/></g><path d="M18 24h8l-4 4Z" fill="#fa8449"/></svg>';

const PAW = '<path d="M4 17Q12 3 20 17C24 26 13 20 12 21C10 20 0 26 4 17"/><ellipse cx="3" cy="10" rx="2.5" ry="3.4"/><ellipse cx="9" cy="5" rx="2.6" ry="3.7"/><ellipse cx="15.5" cy="5" rx="2.6" ry="3.7"/><ellipse cx="21" cy="10" rx="2.5" ry="3.4"/>';

let pose = 0;
let shownAt = Date.now();
let quipTimer = null;
let els = null;

// Paw prints across an element, with Officecat in the lead
export function prints(el) {
  if (reducedMotion.matches || !el) return;
  el.querySelector('.prints')?.remove();
  const track = document.createElement('span');
  track.className = 'prints';
  track.setAttribute('aria-hidden', 'true');
  for (let n = 0; n < 11; n++) {
    const paw = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    paw.setAttribute('viewBox', '0 0 24 24');
    paw.innerHTML = PAW;
    paw.style.cssText = `left:${n * 8.4 + 4}%;top:${n % 2 ? 43 : 64}%;transform:rotate(${n % 2 ? 104 : 68}deg);animation-delay:${n * 73}ms`;
    track.append(paw);
  }
  track.insertAdjacentHTML('beforeend', CAT_SVG);
  track.lastElementChild.classList.add('lead');
  el.append(track);
  setTimeout(() => track.remove(), 1900);
}

function caption() {
  const { doing } = SCENES[pose];
  els.probably.textContent = 'probably ';
  els.doing.textContent = doing;
  els.pose.setAttribute('aria-label', `Probably ${doing}. Show another activity`);
}

export function changePose(step) {
  clearTimeout(quipTimer);
  const n = ROTATION.length;
  pose = ROTATION[(((ROTATION.indexOf(pose) + step) % n) + n) % n];
  const { img, drawing } = els;
  img.srcset = sceneSrcset(pose);
  img.src = sceneSrc(pose);
  img.alt = `Mubbie ${SCENES[pose].alt}`;
  drawing.dataset.frame = pose;
  if (!reducedMotion.matches) {
    img.animate?.([{ opacity: 0.18, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'ease-out' });
  }
  caption();
  drawing.querySelector('.trick')?.remove();
  drawing.querySelector('.prints')?.remove();
  shownAt = Date.now();
}

// Warm the next picture so the swap doesn't flash. Each is fetched once.
const preloaded = new Set([0]);
const nextIndex = () => ROTATION[(ROTATION.indexOf(pose) + 1) % ROTATION.length];
function preload(index) {
  if (preloaded.has(index)) return;
  preloaded.add(index);
  const next = new Image();
  next.sizes = els.img.sizes;
  next.srcset = sceneSrcset(index);
  next.src = sceneSrc(index);
}

function playScene() {
  const area = els.drawing;
  shownAt = Date.now();
  clearTimeout(quipTimer);
  const { file, quip } = SCENES[pose];
  els.probably.textContent = '';
  els.doing.textContent = quip;
  els.pose.setAttribute('aria-label', `${quip} Show another activity`);
  quipTimer = setTimeout(caption, QUIP_MS);
  area.querySelector('.trick')?.remove();
  if (file === 'running') {
    prints(area);
    return;
  }
  if (file === 'cycling') bell();
  if (reducedMotion.matches) return;

  const layer = document.createElement('div');
  layer.className = 'trick';
  layer.setAttribute('aria-hidden', 'true');
  area.append(layer);
  const ink = 'var(--accent)';
  function fly(content, width, points, ms = 1100, delay = 0, color = ink) {
    const bit = document.createElement('div');
    bit.className = 'bit';
    bit.style.cssText = `color:${color};width:${width}%;`;
    bit.innerHTML = content;
    layer.append(bit);
    bit.animate?.(points.map(([x, y, turn = 0, s = 1], i) => ({
      left: `${x}%`,
      top: `${y}%`,
      opacity: !i || i === points.length - 1 ? 0 : 1,
      transform: `translate(-50%,-50%) rotate(${turn}deg) scale(${s})`,
    })), { fill: 'both', duration: ms, delay, easing: 'ease-out' });
  }
  const stamp = (v, size = 10) => `<svg viewBox="0 0 44 44"><text x="22" y="30" font-size="${size}" fill="currentColor" stroke="none" text-anchor="middle" font-family="IBM Plex Mono" font-weight="600">${v}</text></svg>`;
  const svg = (d) => `<svg viewBox="0 0 40 40" fill="var(--bg)" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
  const toss = (v, x, y, w = 10, delay = 0) => fly(v, w, [[x, y, 0, 0.2], [x - 2, y - 6, -8], [x + 2, y - 13, 7], [x - 1, y - 20, -4]], 1150, delay);
  const dash = (x, y, delay) => fly(svg('<path d="M2 12h33M14 19h25M4 26h23"/>'), 15, [[x, y, 0, 0.2], [x - 8, y], [x - 16, y], [x - 19, y, 0, 0.7]], 660, delay);

  // Coordinates are percentages of the square portrait, from its top left.
  switch (file) {
    case 'cycling':
      for (let j = 0; j < 2; j++) toss(svg('<path d="M8 22Q23 21 22 7M8 32Q33 30 32 7" fill="none"/>'), 67 + j * 6, 38, 10, j * 170);
      break;
    case 'soccer':
      fly(svg('<circle cx="20" cy="20" r="17"/><path d="M20 12l8 6-3 9H15l-3-9Z" fill="currentColor"/><path d="M20 12V3M28 18l8-4M25 27l5 6M15 27l-5 6M12 18l-8-4"/>'), 10, [[62, 85], [72, 57, 80], [78, 41, 150], [85, 51, 225], [90, 77, 290], [90, 62, 350]], 1100);
      notes([[170, 55, 0, 0.14], [120, 45, 0.72, 0.12]]);
      break;
    case 'basketball':
      fly(svg('<circle cx="20" cy="20" r="17"/><path d="M20 4v32M4 20h32M9 8q14 12 0 24M31 8Q17 20 31 32" fill="none"/>'), 10, [[12, 70], [37, 92, 70], [47, 73, 140], [63, 93, 210], [73, 58, 285], [70, 69, 340]], 1280, 0, 'var(--hot)');
      notes([[170, 45, 0.15, 0.17], [135, 45, 0.55, 0.14], [123, 55, 0.96, 0.14]]);
      break;
    case 'frisbee':
      fly(svg('<ellipse cx="20" cy="20" rx="18" ry="6"/><path d="M4 18q16 5 32 0"/>'), 16, [[86, 9, -16], [61, 7, 4], [26, 11, -9], [10, 31, -20], [28, 10, 7], [62, 7, 3], [86, 9, -16]], 1450);
      notes([[390, 830, 0, 0.3], [820, 230, 0.41, 0.41]]);
      break;
    case 'coding':
      for (let i = 0; i < 3; i++) toss(stamp(['&gt;_', '{}', '✓'][i], 25), 11 + i * 8, 23 - i * 2, 12, i * 140);
      notes([[490, 240, 0, 0.06], [690, 330, 0.14, 0.06], [874, 439, 0.28, 0.09]], 'triangle');
      break;
    case 'writing':
      fly(svg('<path d="M3 4l19 3 7 8-2 22-24-4Z"/><path d="m8 11 10 2m-10 5 14 2m-14 5 10 2" fill="none"/>'), 13, [[94, 86, 0, 0.3], [91, 58, 22], [83, 37, -16], [74, 21, 24], [89, 9, 65]], 1280);
      break;
    case 'woodworking':
      for (let j = 0; j < 7; j++) fly(svg('<path d="M4 20q6-17 18-5t-4 15q-10-3-3-9" fill="none"/>'), 6 + (j % 3), [[43, 72], [58 + j * 2, 53 - j * 2, 85], [72 + j * 2, 48 - j * 2, 180], [78 + j, 62, 310]], 930, j * 72, 'var(--hot)');
      break;
    case 'lifting':
      for (let i = 0; i < 3; i++) toss(stamp(`+${i + 1}`, 22), 68, 29, 15, i * 300);
      notes([[280, 280, 0, 0.12], [330, 330, 0.3, 0.12], [440, 440, 0.6, 0.2]]);
      break;
    case 'calisthenics':
      for (let i = 0; i < 3; i++) toss(stamp(['1s', '2s', '3s'][i], 22), 80, 47, 15, i * 780);
      break;
    case 'dancing':
      for (let i = 0; i < 5; i++) toss(stamp(i % 2 ? '♫' : '♪', 30), 12 + 6 * i, 64 - 9 * (i % 2), 12, i * 117);
      notes([392, 490, 587, 493, 660].map((v, i) => [v, v, i * 0.128, 0.21]), 'triangle');
      break;
    case 'reading':
      // Start just above Officecat’s ears on the right armrest, drifting away from the chair.
      for (let i = 0; i < 3; i++) {
        fly(stamp('z', 26), 12, [[78, 43, 0, 0.35], [81, 37, -8, 0.72], [86, 29, 8], [91, 20, -5, 1.2]], 1250, i * 280);
      }
      break;
    case 'gaming':
      toss(stamp('1UP', 19), 83, 35, 18);
      notes([330, 415, 494, 660].map((v, i) => [v, v, i * 0.073, 0.15]), 'triangle');
      break;
    case 'karting':
      for (let j = 0; j < 5; j++) dash(25 + (j % 2) * 4, 37 + j * 5, j * 107);
      notes([[100, 360, 0, 0.65], [150, 280, 0.57, 0.3]], 'triangle');
      break;
    case 'flying':
      fly(svg('<path d="M2 18l14-3 9-13 4 1-4 12 11 1 3-4 1 1-1 14-2 1-3-5-10 1 4 13-4 1-9-14-13-3Z" fill="currentColor"/>'), 11, [[6, 34, -63, 0.5], [7, 23, -54], [13, 15, -40], [21, 9, -32], [29, 6, -21, 0.7], [37, 4, -12, 0.3]], 1560);
      break;
    case 'karaoke': {
      const solo = svg('<ellipse cx="13" cy="30" rx="7" ry="5" fill="currentColor" transform="rotate(-20 13 30)"/><path d="M19 29V4q2 6 12 7l-1 5q-8-1-11-5Z" fill="currentColor"/>');
      for (let j = 0; j < 3; j++) {
        toss(solo, 24 - 7 * j, 34 + j * 2, 9, 140 * j);
        toss(solo, 77 + 7 * j, 29 - j * 2, 7 + j, 610 + 130 * j);
      }
      notes([[330, 330, 0, 0.2], [392, 392, 0.14, 0.22], [494, 494, 0.28, 0.34], [660, 680, 0.61, 0.17], [784, 788, 0.74, 0.18], [988, 1050, 0.87, 0.36]], 'triangle');
      break;
    }
    default:
  }
  setTimeout(() => layer.remove(), 2900);
}

export function initScenes() {
  const drawing = q('.character .drawing');
  const img = q('.character .portrait');
  const probably = q('#probably');
  const doing = q('#doing');
  const poseButton = q('#pose');
  if (!drawing || !img || !probably || !doing || !poseButton) return;
  els = { drawing, img, probably, doing, pose: poseButton };
  let swipedAt = 0;
  drawing.addEventListener('click', (e) => { if (Date.now() - swipedAt > 500) playScene(e); });
  poseButton.addEventListener('click', () => changePose(1));

  // A sideways swipe changes the scene; a scroll that starts on the picture doesn't
  let start = null;
  drawing.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    start = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, scroll: window.scrollY } : null;
  }, { passive: true });
  drawing.addEventListener('touchcancel', () => { start = null; });
  drawing.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const scrolled = Math.abs(window.scrollY - start.scroll) > 4;
    start = null;
    if (scrolled || Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (e.cancelable) e.preventDefault();
    swipedAt = Date.now();
    changePose(dx > 0 ? -1 : 1);
  });
  caption();
  // The next picture loads just before it's due, or as soon as someone reaches for the drawing
  const warmNext = () => preload(nextIndex());
  q('.character').addEventListener('pointerenter', warmNext);
  q('.character').addEventListener('focusin', warmNext);
  autoRotate(drawing, { ms: ROTATE_MS, shownAt: () => shownAt, change: () => changePose(1), soon: warmNext, lead: PRELOAD_MS });
}

export const sceneCount = SCENES.length;
