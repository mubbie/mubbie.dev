// ─── The greeting above the name: rotates through hellos; "What’s poppin’" pops popcorn ───

import { q, reducedMotion, canRotate } from './util.js';
import { popPopcorn } from './popcorn.js';

const HANDS = ['👋🏾', '💪🏾', '✌🏾', '🤟🏾', '🤙🏾'];
const ROTATE_MS = 6600;
const POPPIN = 'What’s poppin’';

// The visitor's own time of day
function greetings(hour = new Date().getHours()) {
  if (hour < 12) return [POPPIN, 'Good morning', 'Rise and shine', 'Top of the morning', 'Morning'];
  if (hour < 18) return [POPPIN, 'Good afternoon', 'Hey there', 'What’s good', 'Afternoon'];
  return [POPPIN, 'Good evening', 'Evening', 'Twilight greetings'];
}

let index = 0;
let hand = 0;
let shownAt = Date.now();
let els = null;

// Size the greeting to the column: as large as fits on one line with the hand beside it
export function fitGreeting() {
  if (!els) return;
  const { root, text, wave } = els;
  const width = root.clientWidth;
  if (!width) return;
  // Phones stack the hero in one column, so the greeting follows the screen, not its (now full) row
  const compact = innerWidth <= 710;
  let size = compact ? Math.min(34, innerWidth * 0.082) : width * 0.097;
  const apply = () => {
    text.style.fontSize = `${size}px`;
    wave.style.fontSize = `${Math.max(19, size * 0.71)}px`;
  };
  apply();
  const measure = () => text.scrollWidth + wave.offsetWidth + (parseFloat(getComputedStyle(wave).marginLeft) || 0) + 6;
  let used = measure();
  for (let i = 0; i < 4 && used > width - 6; i++) {
    size *= (width - 6) / used;
    apply();
    used = measure();
  }
}

function show(next = true) {
  const list = greetings();
  index = (index + Number(next)) % list.length;
  const label = list[index];
  els.text.textContent = label;
  els.text.className = label.length > 16 ? 'longest longer' : label.length > 14 ? 'longer' : '';
  els.text.setAttribute('aria-label', `${label} · ${index ? 'next greeting' : 'pop some popcorn'}`);
  shownAt = Date.now();
  fitGreeting();
}

function sayHello() {
  if (index) {
    show();
    return;
  }
  shownAt = Date.now();
  if (reducedMotion.matches) {
    els.wave.textContent = '🍿';
    setTimeout(() => { els.wave.textContent = HANDS[hand]; }, 1400);
  } else {
    popPopcorn(els.text);
  }
}

function cycleHand() {
  hand = (hand + 1) % HANDS.length;
  els.wave.textContent = HANDS[hand];
  show();
}

export function initGreeting() {
  const root = q('.greetings');
  const text = q('#helloText');
  const wave = q('.greetings .wave');
  if (!root || !text || !wave) return;
  els = { root, text, wave };
  text.addEventListener('click', sayHello);
  wave.addEventListener('click', cycleHand);
  show(false);
  document.fonts?.ready.then(fitGreeting).catch(() => {});
  addEventListener('resize', fitGreeting);
}

export function tickGreeting() {
  if (els && Date.now() - shownAt > ROTATE_MS && canRotate(els.root)) show();
}
