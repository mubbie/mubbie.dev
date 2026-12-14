// ─── Seattle Hangouters invite: "for the next {activity}", typed out every few seconds ───

import { q, reducedMotion, canRotate } from './util.js';

// Ideas pulled from past Hangouters outings (the terminal's `hangout` rolls from these too)
export const ACTIVITIES = [
  'game night', 'watch party', 'soccer game', 'lifting session', 'bowling hangout', 'corn maze',
  'whirlyball', 'movie night', 'arcade night', 'minigolf', 'basketball game', 'brunch', 'dinner',
  'group run', 'road trip', 'race', 'swim meet', 'laser tag', 'bubble soccer', 'flag football',
  'potluck', 'simulation golf', 'topgolf', 'hiking trip', 'skiing trip', 'karting trip',
  'dance class', 'cooking class', 'skydive', 'soccer clinic', 'trivia night', 'karaoke',
  'cocktail class', 'christmas party', 'afro dance class', 'escape room', 'pickleball',
  'run club 5k', 'el clásico watch party', 'friendsgiving', 'oktoberfest', 'yoga session',
  'costume party', 'gingerbread house night', 'candlelight concert', 'aquarium day',
  'snowboard trip', 'jollof wars', 'volunteer day', "new year's eve party", 'afrobeats party',
];

// How they read after "for the next"
const PHRASING = {
  whirlyball: 'whirlyball game', karaoke: 'karaoke night', 'corn maze': 'corn maze outing', minigolf: 'minigolf night',
  'laser tag': 'laser tag night', 'bubble soccer': 'bubble soccer game', 'flag football': 'flag football game',
  'simulation golf': 'golf simulator night', topgolf: 'Topgolf night', pickleball: 'pickleball game',
  'jollof wars': 'jollof cook-off', 'escape room': 'escape room night', 'bowling hangout': 'bowling night',
  oktoberfest: 'Oktoberfest outing', friendsgiving: 'Friendsgiving dinner',
};
const FIRST = ['movie night', 'karaoke night', 'game night', 'snow weekend', 'watch party', 'skate jam', 'field day',
  'road trip', 'corn maze', 'potluck', 'escape room', 'hike', 'indoor skydiving night'];
export const IDEAS = [...new Set([...FIRST, ...ACTIVITIES].map((s) => PHRASING[s] || s))];

const ROTATE_MS = 4800;
const TYPE_MS = 40;

let idea = 0;
let shownAt = Date.now();
let typing = null;
let els = null;

function nextIdea(auto = false) {
  clearInterval(typing);
  idea = (idea + 1) % IDEAS.length;
  const { word } = els;
  const from = word.textContent;
  const to = IDEAS[idea];
  shownAt = Date.now();
  if (!auto || reducedMotion.matches) {
    word.textContent = to;
    return;
  }
  // Backspace the old idea, then type the new one
  let n = 0;
  typing = setInterval(() => {
    if (document.hidden) return;
    n++;
    word.textContent = n < from.length ? from.slice(0, -n) : to.slice(0, n - from.length + 1);
    if (word.textContent === to) clearInterval(typing);
  }, TYPE_MS);
}

// Ideas wrap to different line counts; reserve the tallest so nothing below jumps
function reserveHeight() {
  const { word, pitch } = els;
  const shown = word.textContent;
  pitch.style.minHeight = '';
  let tallest = 0;
  for (const s of IDEAS) {
    word.textContent = s;
    tallest = Math.max(tallest, pitch.offsetHeight);
  }
  word.textContent = shown;
  pitch.style.minHeight = `${tallest}px`;
}

export function initHangout() {
  const word = q('#shuffle');
  const pitch = word?.closest('.idea');
  if (!word || !pitch) return;
  els = { word, pitch };
  word.textContent = IDEAS[0];
  word.addEventListener('click', () => nextIdea());
  reserveHeight();
  document.fonts?.ready.then(reserveHeight).catch(() => {});
  let lastWidth = innerWidth;
  let timer;
  addEventListener('resize', () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(reserveHeight, 150);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) shownAt = Date.now(); });
}

export function tickHangout() {
  if (els && Date.now() - shownAt > ROTATE_MS && canRotate(els.pitch)) nextIdea(true);
}
