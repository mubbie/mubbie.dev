// ─── Seattle Hangouters invite: "for the next {activity}", typed out every few seconds,
//     beside a group chat that plays once when it comes into view ───

import { q, qa, ICONS, motion, reducedMotion, autoRotate } from './util.js';
import { initReactions } from './chat.js';

// Ideas pulled from past Hangouters outings (the terminal's `hangout` rolls from these too)
export const ACTIVITIES = [
  'game night', 'watch party', 'soccer game', 'lifting session', 'bowling hangout', 'corn maze',
  'whirlyball', 'movie night', 'arcade night', 'minigolf', 'basketball game', 'brunch', 'dinner',
  'group run', 'road trip', 'race', 'swim meet', 'laser tag', 'bubble soccer', 'flag football',
  'potluck', 'simulation golf', 'topgolf', 'hiking trip', 'skiing trip', 'karting trip',
  'dance class', 'cooking class', 'skydive', 'soccer clinic', 'trivia night', 'karaoke',
  'cocktail class', 'Christmas party', 'Afro dance class', 'escape room', 'pickleball',
  'run club 5K', 'El Clásico watch party', 'friendsgiving', 'oktoberfest', 'yoga session',
  'costume party', 'gingerbread house night', 'candlelight concert', 'aquarium day',
  'snowboard trip', 'jollof wars', 'volunteer day', 'New Year’s Eve party', 'Afrobeats party',
];

// How they read after "for the next"
const PHRASING = {
  whirlyball: 'WhirlyBall game', karaoke: 'karaoke night', 'corn maze': 'corn maze outing', minigolf: 'minigolf night',
  'laser tag': 'laser tag night', 'bubble soccer': 'bubble soccer game', 'flag football': 'flag football game',
  'simulation golf': 'golf simulator night', topgolf: 'Topgolf night', pickleball: 'pickleball game',
  'jollof wars': 'jollof cook-off', 'escape room': 'escape room night', 'bowling hangout': 'bowling night',
  oktoberfest: 'Oktoberfest outing', friendsgiving: 'Friendsgiving dinner',
};
const FIRST = ['game night', 'movie night', 'karaoke night', 'snow weekend', 'watch party', 'skate jam', 'field day',
  'road trip', 'corn maze', 'potluck', 'escape room'];
export const IDEAS = [...new Set([...FIRST, ...ACTIVITIES].map((s) => PHRASING[s] || s))];

// Game night first, to match the chat; the rest in a new order each visit, since the whole list takes minutes
function shuffled([first, ...rest]) {
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [first, ...rest];
}
const order = shuffled(IDEAS);

const ROTATE_MS = 2500;
const TYPE_MS = 40;

let idea = 0;
let shownAt = Date.now();
let typing = null;
let held = false;
let els = null;

function nextIdea() {
  clearInterval(typing);
  idea = (idea + 1) % order.length;
  const { word } = els;
  const from = word.textContent;
  const to = order[idea];
  shownAt = Date.now();
  // Backspace the old idea, then type the new one
  let n = 0;
  typing = setInterval(() => {
    if (document.hidden || held) return;
    n++;
    word.textContent = n < from.length ? from.slice(0, -n) : to.slice(0, n - from.length + 1);
    if (word.textContent === to) clearInterval(typing);
  }, TYPE_MS);
}

// The messages are in the page; hold them back, then let them land one at a time
function initChat() {
  const chat = q('#connect .chat ul');
  if (!chat) return;
  const box = chat.closest('.chat');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    initReactions(box);
    return;
  }
  const lines = qa('li', chat);
  for (const line of lines) line.classList.add('waiting');
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const play = async () => {
    for (const line of lines) {
      if (!line.matches('.mine')) {
        line.insertAdjacentHTML('beforeend', '<span class="dots"><i></i><i></i><i></i></span>');
        await wait(900);
        line.querySelector('.dots').remove();
      }
      line.classList.replace('waiting', 'arrived');
      await wait(600);
    }
    // Then it's your turn: the cursor in the reply blinks a few times, and the messages take reactions
    box.classList.add('played');
    initReactions(box);
  };
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    play();
  }, { threshold: 0.4 }).observe(chat);
}

// Ideas wrap to different line counts; reserve the tallest so nothing below jumps. Every idea
// is set in one hidden box as wide as the word, in its type, and measured in a single layout.
function reserveHeight() {
  const { word } = els;
  const width = word.getBoundingClientRect().width;
  const type = getComputedStyle(word);
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  Object.assign(box.style, {
    position: 'absolute', top: '0', left: '0', visibility: 'hidden', width: `${width}px`,
    fontFamily: type.fontFamily, fontSize: type.fontSize, fontWeight: type.fontWeight, fontStyle: type.fontStyle,
    lineHeight: type.lineHeight, letterSpacing: type.letterSpacing, wordSpacing: type.wordSpacing, textTransform: type.textTransform,
  });
  for (const idea of IDEAS) box.append(Object.assign(document.createElement('div'), { textContent: idea }));
  document.body.append(box);
  const tallest = Math.max(...[...box.children].map((line) => line.offsetHeight));
  box.remove();
  word.style.minHeight = `${tallest}px`;
}

export function initHangout() {
  initChat();
  const word = q('#activity');
  const pitch = word?.closest('.invite');
  if (!word || !pitch) return;
  els = { word, pitch };
  word.textContent = order[0];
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
  const check = autoRotate(pitch, { ms: ROTATE_MS, shownAt: () => shownAt, change: nextIdea, held: () => held });
  // The ideas never stop on their own, so there's a button that stops them
  const hold = document.createElement('button');
  hold.type = 'button';
  hold.className = 'hold';
  const label = () => {
    hold.setAttribute('aria-label', held ? 'Start the motion again' : 'Pause the motion here');
    hold.innerHTML = held ? ICONS.play : ICONS.pause;
  };
  hold.addEventListener('click', () => {
    held = !held;
    shownAt = Date.now();
    label();
    check();
    // The rain or snow over the waterfront stops with them
    motion.held = held;
    document.dispatchEvent(new CustomEvent('motion:held'));
  });
  label();
  word.before(hold);
}
