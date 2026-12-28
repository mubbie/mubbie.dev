// ─── The greeting above the name: a random hello on each visit; "What’s poppin’" pops popcorn ───

import { q, reducedMotion, textScale } from './util.js';
import { popPopcorn } from './popcorn.js';

const HANDS = ['👋🏾', '💪🏾', '✌🏾', '🤟🏾', '🤙🏾'];
const POPPIN = 'What’s poppin’';

// Hellos from home, at any hour. Each has its language, so a screen reader says it right.
const LANG = {
  'How far': 'pcm', 'How you dey': 'pcm', 'Wetin dey happen': 'pcm', // Nigerian Pidgin
  'Báwo ni': 'yo', // Yoruba
  Abólè: 'idu', // Idoma
  Sannu: 'ha', // Hausa
  Kedu: 'ig', // Igbo
};
const HOME = Object.keys(LANG);

// The visitor's own time of day, then the hellos from home
function greetings(hour = new Date().getHours()) {
  if (hour < 12) return [POPPIN, 'Good morning', 'Rise and shine', 'Top of the morning', 'Morning', ...HOME];
  if (hour < 18) return [POPPIN, 'Good afternoon', 'Hey there', 'What’s good', 'Afternoon', ...HOME];
  return [POPPIN, 'Good evening', 'Evening', 'What’s good', ...HOME];
}

let hand = 0;
let els = null;

// Size the greeting to the column: as large as fits on one line with the hand beside it
export function fitGreeting() {
  if (!els) return;
  const { root, text, wave } = els;
  const width = root.clientWidth;
  if (!width) return;
  // Phones stack the hero in one column, so the greeting follows the screen, not its (now full) row
  const compact = matchMedia('(max-width: 44.375em)').matches;
  const scale = textScale();
  let size = compact ? Math.min(34 * scale, innerWidth * 0.082) : width * 0.097;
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

// Only "What’s poppin’" is a button. Any other hello is plain text, so a click on it does nothing.
function render(label) {
  let { text } = els;
  if (label !== POPPIN && text.tagName === 'BUTTON') {
    const span = document.createElement('span');
    span.id = text.id;
    text.replaceWith(span);
    text = els.text = span;
  }
  text.textContent = label;
  if (LANG[label]) text.lang = LANG[label];
  text.className = label.length > 16 ? 'longest longer' : label.length > 14 ? 'longer' : '';
  fitGreeting();
}

function popcorn() {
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
}

export function initGreeting() {
  const root = q('.greetings');
  const text = q('#helloText');
  const wave = q('.greetings .wave');
  if (!root || !text || !wave) return;
  els = { root, text, wave };
  const list = greetings();
  // One visit in five is "What’s poppin’", and the rest share the others. Tests can pin the hello
  // with window.__hello
  const r = Math.random();
  const pick = Number.isInteger(window.__hello) ? window.__hello : r < 0.2 ? 0 : 1 + Math.floor(((r - 0.2) / 0.8) * (list.length - 1));
  render(list[pick % list.length]);
  if (els.text.tagName === 'BUTTON') els.text.addEventListener('click', popcorn);
  wave.addEventListener('click', cycleHand);
  document.fonts?.ready.then(fitGreeting).catch(() => {});
  addEventListener('resize', fitGreeting);
}
