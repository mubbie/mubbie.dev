// ─── Reactions that do something to the message they land on ───
//
// The turtle walks over it, the alarm rattles it and goes off again after the snooze, the rain falls
// on it. chat.js loads this the first time someone opens the emoji. Everything is drawn over the
// chat and out of the way of clicks, the words always end up where they were, and nothing moves
// for a visitor who asked for less motion or has the invite paused.
//
// A move is one timeline. Every part starts in the same moment with its own cues, so the props and
// the words can't drift apart, and stopping one stops it all.

import { q, qa, motion, reducedMotion } from './util.js';

const SPRING = 'cubic-bezier(0.3, 1.6, 0.5, 1)';
const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const between = (a, b) => a + Math.random() * (b - a);

// The message's words, each in its own box so one can move without the rest. Done once, and the
// words, their wrapping and what a screen reader hears stay the same
function wordsOf(li) {
  if (!q('.w', li)) {
    const holder = q('.words', li) ?? li;
    const text = [...holder.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
    if (!text) return [];
    const line = document.createElement('span');
    text.data.trim().split(/(\s+)/).forEach((part) => {
      if (!part.trim()) { line.append(' '); return; }
      line.append(Object.assign(document.createElement('span'), { className: 'w', textContent: part }));
    });
    text.replaceWith(line);
  }
  return [...li.querySelectorAll('.w')];
}

// How long Always Late lets it play before answering. An answer can scroll the message away, so the
// turtle gets to finish, but the alarm is answered between its two rings
const HOLD = {
  '👍🏾': 1150, '❤️': 1700, '😂': 2950, '😮': 1500, '😢': 3100, '🙏🏾': 2300, '🎉': 2400,
  '🔥': 2400, '💀': 2120, '👀': 2220, '⏰': 850, '🙄': 2100, '🍕': 1860, '🎲': 1000, '🍿': 2000,
  '😴': 3200, '☕': 2300, '🌧️': 2300, '🕺🏾': 2300, '🚗': 2700, '🏃🏾': 1500, '🔑': 2900,
  '📍': 2300, '🛸': 2100, '🚀': 2500, '🔍': 2240, '🃏': 1900,
};
const turtleTime = (li) => 3800 + li.offsetWidth * 11;

// `show` keeps the message out from under the fade at the top of the chat, and `paper` throws the
// confetti for 🎉
export function createMoves(chat, thread, { show, paper }) {
  let stop = null; // ends the one that's playing
  let until = 0;
  let last = null;

  function stage(li) {
    const el = document.createElement('span');
    el.className = 'stage';
    el.setAttribute('aria-hidden', 'true');
    chat.append(el);
    // Stays on its message while the chat slides or scrolls
    let frame = 0;
    const follow = () => {
      const [c, b, t] = [chat, li, thread].map((x) => x.getBoundingClientRect());
      el.style.translate = `${b.left - c.left}px ${b.top - c.top}px`;
      el.style.width = `${b.width}px`;
      el.style.height = `${b.height}px`;
      el.style.visibility = b.top > t.bottom - 8 || b.bottom < t.top + 8 ? 'hidden' : '';
      frame = requestAnimationFrame(follow);
    };
    follow();
    return { el, end: () => { cancelAnimationFrame(frame); el.remove(); } };
  }

  function play(li, emoji) {
    stop?.();
    const move = MOVES[emoji];
    if (!move || reducedMotion.matches || motion.held) return;
    until = performance.now() + (HOLD[emoji] ?? turtleTime(li));
    show(li);
    const { el, end } = stage(li);
    const running = new Set();
    let over = false;
    const tools = {
      li, el, paper, words: wordsOf(li), w: li.offsetWidth, h: li.offsetHeight,
      // From the message's left side to the edge of the page
      room: document.documentElement.clientWidth - li.getBoundingClientRect().left, over: () => over,
      put(text, className = '', style = {}) {
        const s = Object.assign(document.createElement('span'), { className, textContent: text });
        Object.assign(s.style, style);
        el.append(s);
        return s;
      },
      run(target, frames, options) {
        const a = target.animate(frames, typeof options === 'number' ? { duration: options } : options);
        running.add(a);
        const done = a.finished.catch(() => {}).then(() => running.delete(a));
        if (over) a.cancel();
        return done;
      },
    };
    stop = () => { over = true; stop = null; until = 0; for (const a of running) a.cancel(); end(); };
    const mine = stop;
    const met = MEET[(last?.li === li ? last.emoji : '') + emoji];
    last = { li, emoji };
    (async () => { if (emoji === '⏰') await met?.(tools); else met?.(tools); await move(tools); })().catch(() => {}).then(() => { if (!over) mine(); });
  }
  const quiet = () => { if (reducedMotion.matches || motion.held) stop?.(); };
  reducedMotion.addEventListener('change', quiet);
  document.addEventListener('motion:held', quiet);
  return { play, stop: () => stop?.(), left: () => Math.max(0, until - performance.now()) };
}

// A word sinks as something passes over it, and comes back up
const press = (t, word, delay, deep, long) => t.run(word, [
  { transform: 'none' }, { transform: `translateY(${deep}px)`, offset: 0.35, easing: SPRING }, { transform: 'none' },
], { duration: long, delay, easing: 'ease-in' });
// When something crossing right to left is over the middle of a word, 0 to 1
function crossing(t, word, from, to) {
  const b = word.getBoundingClientRect();
  const x = b.left + b.width / 2 - t.li.getBoundingClientRect().left;
  return (from - x) / (from - to);
}

// Write the cues in ms so the props and words can land on the same frame
function cue(t, node, duration, beats) {
  if (beats.at(-1)[0] < duration) beats.push([duration, ...beats.at(-1).slice(1)]);
  return t.run(node, beats.map(([ms, transform, easing = 'linear', opacity]) => ({
    offset: ms / duration, transform, easing, ...(opacity == null ? {} : { opacity }),
  })), { duration, fill: t.el.contains(node) ? 'both' : 'none' });
}
function detail(parent, style, text = '') {
  const part = document.createElement('span');
  part.textContent = text;
  Object.assign(part.style, { position: 'absolute' }, style);
  parent.append(part);
  return part;
}
// Where a word sits inside its message, from the left and the top, and its middle
function edges(t, word) {
  const b = word.getBoundingClientRect();
  const l = t.li.getBoundingClientRect();
  return { left: b.left - l.left, top: b.top - l.top, width: b.width, height: b.height, cx: b.left - l.left + b.width / 2, cy: b.top - l.top + b.height / 2 };
}
const IN = 'cubic-bezier(0.55, 0, 1, 0.45)';
// A word alone in its message has the time next to it to play with
const others = (t, word) => {
  const { top } = edges(t, word);
  const row = t.words.filter((w) => w !== word && Math.abs(edges(t, w).top - top) < 6);
  return row.length ? { row, side: -1 } : { row: [q('time', t.li)].filter(Boolean), side: 1 };
};
// The bubble's own shape, and everything but the reactions hanging off it, for what stays inside
function inside(t) {
  const l = t.li.getBoundingClientRect();
  let path = `M-9 -9H${t.w + 9}V${t.h + 40}H-9Z`;
  for (const pill of qa('.react', t.li)) {
    const b = pill.getBoundingClientRect();
    const [x, y, w, r] = [b.left - l.left - 2, b.top - l.top - 2, b.width + 4, b.height / 2 + 2];
    path += `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + 2 * r}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  }
  return { shape: getComputedStyle(t.li).borderRadius, holes: `path(evenodd, "${path}")` };
}
const draw = (t, className, svg, style) => { const el = t.put('', className, style); el.innerHTML = svg; return el; };
// Two that know each other: the second one, on the same message, finds what the first left behind
const MEET = {
  // Rain on a fire: one long hiss
  '🔥🌧️': async (t) => {
    const word = t.words.at(-1);
    const { left, width, top } = edges(t, word);
    for (let i = 0; i < 9; i++) {
      const steam = t.put('', 'puff', { left: `${left + width * between(0, 1)}px`, top: `${top - 2}px` });
      const at = 900 + i * 95;
      cue(t, steam, 2700, [[0, 'scale(0)', 'steps(1)', 0], [at, 'scale(0.4)', 'ease-out', 0.6], [at + 900, `translate(${between(-9, 9)}px, ${between(-30, -20)}px) scale(${between(1.8, 2.9)})`, 'linear', 0]]);
    }
  },
  // The alarm on a message that's asleep: bolt upright
  '😴⏰': async (t) => {
    await Promise.all(t.words.map((w, i) => cue(t, w, 760, [[0, 'translateY(2px) rotate(3deg)', OUT], [150, `translateY(-13px) scale(0.92, 1.25) rotate(${i % 2 ? 6 : -6}deg)`, 'ease-out'], [260, `translateY(-14px) rotate(${i % 2 ? -4 : 4}deg)`, 'ease-in'], [470, 'scale(1.1, 0.78)', SPRING], [760, 'none']])));
  },
};

const MOVES = {
  // Slow and steady. Always Late has answered long before it gets to the other side
  async '🐢'(t) {
    const size = 22;
    const [from, to] = [t.w - 4, -size + 4];
    const long = turtleTime(t.li);
    const turtle = t.put('🐢', 'walker');
    const steps = Math.round(long / 640);
    for (const word of t.words) {
      const at = crossing(t, word, from + size / 2, to + size / 2);
      if (at > 0 && at < 1) press(t, word, at * long - 420, 2, 1300);
    }
    t.run(turtle, Array.from({ length: steps * 2 + 1 }, (_, i) => ({ transform: i % 2 ? 'translateY(-1px) rotate(-5deg)' : 'rotate(3deg)' })), long);
    const along = (k, opacity) => ({ translate: `${from + (to - from) * k}px -19px`, opacity, offset: k });
    await t.run(turtle, [along(0, 0), along(0.05, 1), along(0.95, 1), along(1, 0)], { duration: long, fill: 'both' });
  },

  // Pulls up outside, and everyone lurches. Then off it goes
  async '🚗'(t) {
    const car = t.put('🚗', 'walker');
    const kerb = Math.max(14, t.w * 0.3);
    const y = -19;
    const start = Math.min(t.w + 26, t.room - 26);
    t.words.forEach((word, i) => t.run(word, [
      { transform: 'none' }, { transform: 'translateX(-5px) skewX(9deg)', offset: 0.3, easing: SPRING }, { transform: 'none' },
    ], { duration: 720, delay: 560 + i * 18, easing: 'ease-out' }));
    await t.run(car, [
      { transform: `translate(${start}px, ${y}px)`, opacity: 0 },
      { transform: `translate(${t.w}px, ${y}px)`, opacity: 1, offset: 0.14 },
      { transform: `translate(${kerb}px, ${y}px) rotate(-9deg)`, offset: 0.72, easing: SPRING },
      { transform: `translate(${kerb}px, ${y}px)` },
    ], { duration: 860, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' });
    // Two beeps
    for (let i = 0; i < 2 && !t.over(); i++) {
      const here = `translate(${kerb}px, ${y}px)`;
      await t.run(car, [{ transform: `${here} scale(1)` }, { transform: `${here} scale(1.14, 0.9)` }, { transform: `${here} scale(1)` }], { duration: 170, easing: 'ease-out' });
      await wait(90);
    }
    await wait(420);
    if (t.over()) return;
    for (let i = 0; i < 4; i++) {
      const puff = t.put('', 'puff', { left: `${kerb + 20}px`, top: '-7px' });
      t.run(puff, [{ transform: 'scale(0.3)', opacity: 0.55 }, { transform: `translate(${between(6, 18)}px, ${between(-9, -3)}px) scale(${between(1, 1.6)})`, opacity: 0 }], { duration: 620, delay: i * 70, fill: 'both', easing: 'ease-out' });
    }
    await t.run(car, [
      { transform: `translate(${kerb}px, ${y}px)`, opacity: 1 },
      { transform: `translate(${kerb + 3}px, ${y}px) rotate(6deg)`, opacity: 1, offset: 0.2 },
      { transform: `translate(-6px, ${y}px)`, opacity: 1, offset: 0.8 },
      { transform: `translate(-34px, ${y}px)`, opacity: 0 },
    ], { duration: 640, easing: 'ease-in', fill: 'forwards' });
  },

  // Rings, gets snoozed, rings again
  async '⏰'(t) {
    const ring = (long, hard) => {
      const n = Math.round(long / 44);
      const shake = (x, r) => Array.from({ length: n + 1 }, (_, i) => {
        const k = i === n ? 0 : Math.sin((Math.PI * (i + 1)) / (n + 1)) * (i % 2 ? -1 : 1);
        return { transform: `translateX(${x * k}px) rotate(${r * k}deg)` };
      });
      for (const word of t.words) t.run(word, shake(hard * 0.8, hard * 2.2), { duration: long, delay: between(0, 40) });
      return t.run(t.li, shake(hard, hard * 0.25), long);
    };
    await ring(780, 1.6);
    await wait(2600);
    if (!t.over()) await ring(1000, 2.1);
  },

  // A small cloud stops over it. Drops land on top of the bubble and run off
  async '🌧️'(t) {
    const cloud = t.put('☁️', 'cloud');
    const mid = t.w / 2 - 15;
    const drift = t.run(cloud, [
      { transform: `translate(${mid + 34}px, -31px)`, opacity: 0 },
      { transform: `translate(${mid + 8}px, -31px)`, opacity: 1, offset: 0.16 },
      { transform: `translate(${mid - 8}px, -31px)`, opacity: 1, offset: 0.84 },
      { transform: `translate(${mid - 34}px, -31px)`, opacity: 0 },
    ], { duration: 4200, fill: 'both', easing: 'linear' });
    for (let i = 0; i < 34; i++) {
      const x = mid + 16 - (i / 34) * 18 + between(-15, 15);
      const start = 520 + i * 86;
      const deep = between(0.3, 1) * t.h;
      const drop = t.put('', 'drop', { left: `${x}px` });
      t.run(drop, [{ transform: 'translateY(-10px)', opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { transform: 'translateY(0)', opacity: 0.9 }], { duration: 210, delay: start, fill: 'backwards', easing: 'ease-in' })
        .then(() => {
          if (t.over()) return;
          drop.classList.add('run');
          t.run(drop, [{ transform: 'translateY(0)', opacity: 0.75 }, { transform: `translateY(${deep * 0.3}px)`, opacity: 0.75, offset: 0.5 }, { transform: `translateY(${deep}px)`, opacity: 0 }], { duration: between(700, 1300), easing: 'ease-in', fill: 'forwards' });
        });
    }
    await drift;
    await wait(500);
  },

  // The message nods off: slow breaths, and the words sink a little
  async '😴'(t) {
    const long = 6600;
    t.words.forEach((word, i) => t.run(word, [
      { transform: 'none' }, { transform: `translateY(${1.5 + (i % 2)}px) rotate(${i % 2 ? 3 : -3}deg)`, offset: 0.2 },
      { transform: `translateY(${1.5 + (i % 2)}px) rotate(${i % 2 ? 3 : -3}deg)`, offset: 0.9, easing: SPRING }, { transform: 'none' },
    ], { duration: long, easing: 'ease-in-out' }));
    for (let i = 0; i < 3; i++) {
      const z = t.put('z', 'zzz', { left: `${t.w - 16}px`, fontSize: `${0.8 + i * 0.16}rem` });
      t.run(z, [{ transform: 'translate(0, 2px)', opacity: 0 }, { transform: 'translate(5px, -8px)', opacity: 0.9, offset: 0.35 }, { transform: 'translate(1px, -26px) rotate(-10deg)', opacity: 0 }], { duration: 2100, delay: 700 + i * 1850, fill: 'both', easing: 'ease-out' });
    }
    await t.run(t.li, Array.from({ length: 7 }, (_, i) => ({ scale: i % 2 ? '1.022 1.045' : '1' })), { duration: long, easing: 'ease-in-out' });
  },

  // The words pop, one here and one there, faster and then slower, like the real thing
  async '🍿'(t) {
    const pops = [];
    const order = [...t.words, ...t.words, ...t.words].sort(() => Math.random() - 0.5).slice(0, Math.max(6, t.words.length * 2));
    const free = new Map();
    order.forEach((word, i) => {
      const u = i / (order.length - 1);
      const at = Math.max(200 + 1900 * (0.5 + 4 * (u - 0.5) ** 3), (free.get(word) ?? 0) + 40);
      free.set(word, at + 420);
      const [up, turn] = [between(7, 13), between(-16, 16)];
      pops.push(t.run(word, [{ transform: 'none', easing: OUT }, { transform: `translateY(${-up}px) rotate(${turn}deg)`, offset: 0.4, easing: 'ease-in' }, { transform: 'scale(1.08, 0.86)', offset: 0.8 }, { transform: 'none' }], { duration: 420, delay: at }));
      const b = word.getBoundingClientRect();
      const l = t.li.getBoundingClientRect();
      const kernel = t.put('', 'kernel', { left: `${b.left - l.left + b.width / 2}px`, top: `${b.top - l.top}px` });
      const [x, y] = [between(-24, 24), between(-26, -14)];
      pops.push(t.run(kernel, [
        { transform: 'scale(0.2)', opacity: 0, easing: OUT }, { transform: `translate(${x * 0.6}px, ${y}px) rotate(${x * 6}deg)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
        { transform: `translate(${x}px, ${between(6, 16)}px) rotate(${x * 12}deg)`, opacity: 0 },
      ], { duration: 820, delay: at, fill: 'both' }));
    });
    await Promise.all(pops);
  },

  // Everybody up. Down on the beat, up on the clap, the next word half a beat behind, and a finish
  async '🕺🏾'(t) {
    const beat = 300;
    const long = beat * 9;
    const step = (k, i) => {
      const side = (k >> 1) % 2 === i % 2 ? 1 : -1;
      return k % 2 ? `translate(${side * 2}px, -5px) rotate(${side * 10}deg) scale(0.96, 1.08)` : `translate(${side * 1.5}px, 1.5px) rotate(${side * 3}deg) scale(1.06, 0.84)`;
    };
    cue(t, t.li, long, [[0, 'none', 'ease-in-out'], ...Array.from({ length: 7 }, (_, k) => [(k + 1) * beat, k % 2 ? 'rotate(0.7deg)' : 'translateY(1.5px) rotate(-0.7deg)', 'ease-in-out']), [long, 'none']]);
    await Promise.all(t.words.map((word, i) => cue(t, word, long + 160, [
      [0, 'none', 'ease-in-out'], ...Array.from({ length: 7 }, (_, k) => [(k + 1) * beat + (i % 2) * 110, step(k, i), k % 2 ? 'ease-in' : 'ease-out']),
      [8 * beat, `translateY(-9px) rotate(${i % 2 ? 360 : -360}deg)`, 'ease-in'], [8 * beat + 150, `translateY(1px) rotate(${i % 2 ? 360 : -360}deg) scale(1.08, 0.86)`, SPRING], [long + 100, `rotate(${i % 2 ? 360 : -360}deg)`],
    ])));
  },

  // Rolled: each word turns over a few times and lands
  async '🎲'(t) {
    await Promise.all(t.words.map((word, i) => {
      const turns = 360 * (1 + (i % 2)) * (i % 3 === 1 ? -1 : 1);
      return t.run(word, [
        { transform: 'none', easing: OUT }, { transform: `translateY(-10px) rotate(${turns * 0.5}deg)`, offset: 0.38, easing: 'ease-in' },
        { transform: `translateY(1px) rotate(${turns * 0.93}deg)`, offset: 0.72, easing: SPRING }, { transform: `rotate(${turns}deg)` },
      ], { duration: 880, delay: i * 95 });
    }));
  },

  // The time turns into a pair of eyes. The last word tries to sneak off
  async '👀'(t) {
    const time = t.li.querySelector('time');
    const word = t.words.at(-1);
    if (!time || !word) return;
    const { cx: x, cy: y } = edges(t, time);
    const d = 2220;
    const eyes = t.put('', '', { left: `${x - 16}px`, top: `${y - 11}px`, width: '32px', height: '20px' });
    for (const side of [0, 1]) {
      const white = detail(eyes, {
        top: '0', left: `${side * 15}px`, width: '16px', height: '20px', borderRadius: '50%',
        background: 'white', border: '1.2px solid #263334', boxSizing: 'border-box',
      });
      const pupil = detail(white, { top: '4px', left: '3px', width: '8px', height: '10px',
        background: '#16272b', borderRadius: '50%' });
      detail(pupil, { top: '1px', right: '1px', width: '3px', height: '3px', borderRadius: '50%', background: 'white' });
      cue(t, pupil, d, [
        [0, 'none'], [280, 'none', OUT], [390, 'translateX(3px)'], [970, 'translateX(3px)', OUT],
        [1050, 'translateX(-3px)'], [1530, 'translateX(-3px)', OUT], [1700, 'translate(-3px, -2px)'],
        [d, 'translate(-3px, -2px)'],
      ]);
    }
    const shut = 'scaleY(.07)';
    cue(t, eyes, d, [
      [0, shut, 'linear', 0], [130, shut, SPRING, 1], [340, 'none'], [760, 'none', 'ease-in'],
      [840, shut], [935, shut, SPRING], [1090, 'none'], [1500, 'none', OUT],
      [1670, 'scaleY(.65)'], [1880, 'scaleY(.65)', 'ease-in'], [2020, shut, 'linear', 1], [2060, shut, 'linear', 0],
    ]);
    cue(t, time, d, [[0, 'none', 'ease-in', 1], [125, shut, 'linear', 0], [2020, shut, SPRING, 0], [d, 'none', 'linear', 1]]);
    await cue(t, word, d, [
      [0, 'none'], [420, 'none', 'ease-in-out'], [680, 'translateX(3px) rotate(-5deg)', 'ease-in'],
      [920, 'translate(10px, -2px) rotate(6deg)'], [1080, 'translate(10px, -2px) rotate(6deg)', OUT],
      [1210, 'translateX(-2px) skewX(-9deg)', SPRING], [1470, 'none'], [d, 'none'],
    ]);
  },

  // The last bite comes away with three strings of cheese. The middle one holds out
  async '🍕'(t) {
    const word = t.words.at(-1);
    if (!word) return;
    const { cx: x, cy: y, width: w } = edges(t, word);
    const name = t.li.querySelector('b');
    const d = 1860;
    const above = t.words.filter((other) => edges(t, other).cy < y - 5);
    const lift = name || above.length ? 11 : 17;
    const up = `translateY(-${lift}px)`;
    if (name) above.push(name);
    for (const node of above) cue(t, node, d, [[0, 'none'], [200, 'none', OUT], [620, 'translateY(-5px)'], [1280, 'translateY(-5px)', SPRING], [d, 'none']]);
    const width = Math.min(52, w);
    const gold = 'linear-gradient(90deg,#e88b16,#ffcf48 24%,#ffeb86 58%,#e99513)';
    const base = t.put('', '', { left: `${x - width / 2}px`, top: `${y + 6}px`, width: `${width}px`, height: '4px',
      background: 'linear-gradient(#ffe77b,#ffbb28 60%,#d67c19)', borderRadius: '50%' });
    cue(t, base, d, [[0, 'scaleX(0)'], [150, 'scaleX(0)', OUT], [420, 'none'], [1410, 'none', 'ease-in'], [1620, 'scaleX(0)']]);
    for (const [place, thick, snap] of [[.18, 5, 830], [.8, 6, 1060], [.48, 7, 1310]]) {
      const strand = t.put('', '', {
        left: `${x + width * (place - .5) - thick / 2}px`, top: `${y + 5 - lift}px`,
        width: `${thick}px`, height: `${lift + 3}px`, transformOrigin: '50% 100%', background: gold,
        clipPath: 'polygon(0 0,100% 0,73% 20%,62% 58%,70% 80%,100% 100%,0 100%,28% 80%,38% 45%,28% 17%)',
      });
      cue(t, strand, d, [
        [0, 'scaleY(0)'], [200, 'scaleY(0)', 'ease-in-out'], [740, 'none'],
        [snap, 'none', 'ease-in'], [snap + 90, 'scaleY(.13)', OUT], [snap + 210, 'scaleY(0)'],
      ]);
    }
    await cue(t, word, d, [
      [0, 'none', 'ease-in'], [200, 'translateY(2px) scale(1.04,.91)', 'ease-in-out'],
      [740, `${up} rotate(-4deg)`, 'ease-out'], [920, `${up} rotate(4deg)`, 'ease-in-out'],
      [1200, `${up} rotate(-5deg)`, 'ease-out'], [1310, `${up} rotate(-2deg)`, 'ease-in'],
      [1470, 'translateY(2px) scale(1.06,.83)', SPRING], [1740, 'none'], [d, 'none'],
    ]);
  },

  // Its spirit leaves the last word. After a moment the word takes it back
  async '💀'(t) {
    const word = t.words.at(-1);
    if (!word) return;
    const { cx: x, cy: y, height: h } = edges(t, word);
    const d = 2120;
    // Emerge from behind the top edge without painting over the sender or other lines
    const sky = t.put('', '', { width: '100%', height: '100%', clipPath: 'inset(-70px -20px 99% -20px)' });
    const spirit = detail(sky, { left: `${x}px`, top: `${y}px`, font: getComputedStyle(word).font }, word.textContent);
    spirit.className = 'spirit';
    const halo = detail(spirit, { top: '-6px', left: '50%', marginLeft: '-10px', width: '20px', height: '6px',
      borderRadius: '50%', boxSizing: 'border-box', border: '1.7px solid #ffbb16', boxShadow: '0 1px 0 #b67c12' });
    const rise = y + Math.min(12, h * .48);
    const float = (dx, dy, turn) => `translate(-50%, -50%) translate(${dx}px, ${-dy}px) rotate(${turn}deg)`;
    cue(t, word, d, [
      [0, 'none', 'ease-in', 1], [160, 'scale(.94,1.08)', 'ease-in', 1], [300, 'translateY(4px) scaleY(.67)', OUT, .48],
      [470, 'translateY(3px) scaleY(.82)', 'linear', .48], [1470, 'translateY(3px) scaleY(.82)', 'ease-in', .48],
      [1620, 'translateY(5px) scaleY(.7)', SPRING, 1], [1950, 'none', 'linear', 1],
    ]);
    cue(t, halo, d, [[0, 'scale(0)'], [410, 'scale(0)', SPRING], [710, 'rotate(-12deg)'],
      [1380, 'rotate(10deg)', 'ease-in'], [1640, 'translateY(7px) rotate(22deg)', OUT], [1790, 'scale(0)']]);
    await cue(t, spirit, d, [
      [0, float(0,y-11,0), 'linear', 0], [300, float(0,y-11,0), OUT, 0], [760, float(-4,rise-3,-5), 'ease-in-out', .8],
      [1170, float(3,rise,4), 'ease-in-out', .8], [1360, float(2,rise+2,0), 'ease-in', .9],
      [1610, float(0,y-11,0), 'linear', .9], [1660, float(0,y-11,0), 'linear', 0], [d, float(0,y-11,0), 'linear', 0],
    ]);
  },

  // The last word turns out to have some very small print
  async '🔍'(t) {
    const word = t.words.at(-1);
    if (!word) return;
    const { cx: x, cy: y, width: w } = edges(t, word);
    const d = 2240;
    const r = Math.max(27, Math.min(39, w * .56 + 7));
    const clock = t.li.querySelector('time');
    const header = t.li.querySelector('b');
    // Leave room for the rim. The word under the lens is always the end of the last line
    const nudge = (node, transform) => cue(t, node, d, [
      [0, 'none', OUT], [400, transform], [1830, transform, SPRING], [2200, 'none'],
    ]);
    const gap = Math.max(3, r * 1.06 - w / 2);
    for (const other of t.words) {
      if (other === word) continue;
      nudge(other, edges(t, other).cy < y - 5 ? 'translateY(-12px)' : `translateX(-${Math.min(9, gap - 3)}px)`);
    }
    if (clock) nudge(clock, 'translateX(7px)');
    if (header) nudge(header, 'translateY(-12px)');
    const lens = t.put('', '', { top: `${y - r}px`, left: `${x - r + 3}px`, width: `${2*r}px`, height: `${2*r}px` });
    detail(lens, { left: '50%', top: '50%', width: '8px', height: `${r + 21}px`, marginLeft: '-4px',
      transform: 'rotate(-48deg)', transformOrigin: '50% 0', borderRadius: '6px', background: 'linear-gradient(90deg,#1d343b,#516269,#1d343b)' });
    const glass = detail(lens, { inset: '0', background: '#edfbfb', borderRadius: '50%', border: '3px solid #32494e',
      boxShadow: 'inset 1px 2px 0 #a1cecf, 0 1px 3px #00131740', overflow: 'hidden', color: '#122b30' });
    const print = detail(glass, { top: '50%', left: '50%', font: getComputedStyle(word).font, whiteSpace: 'nowrap' }, word.textContent);
    const fine = detail(glass, { top: '50%', left: '50%' }, '-ish');
    fine.className = 'fine-print';
    const center = 'translate(-50%, -50%)';
    const scale = Math.min(1.16,(2*r - 11)/w);
    cue(t, print, d, [[0, center], [510, center, OUT], [800, `${center} translateY(-6px) scale(${scale})`],
      [1630, `${center} translateY(-6px) scale(${scale})`, 'ease-in'], [1830, center]]);
    cue(t, fine, d, [[0, `${center} scale(0)`], [620, `${center} scale(0)`, SPRING],
      [950, `${center} translateY(10px) rotate(-9deg)`], [1570, `${center} translateY(10px) rotate(-9deg)`, 'ease-in'],
      [1770, `${center} scale(0)`]]);
    cue(t, word, d, [[0, 'none'], [200, 'none', 'ease-in'], [460, 'scale(.84)'], [1750, 'scale(.84)', SPRING], [d, 'none']]);
    await cue(t, lens, d, [[0, 'scale(0)', 'linear', 0], [80, 'scale(.1)', OUT, 0],
      [240, 'translate(0,1px) rotate(-8deg) scale(.78)', OUT, 1], [510, 'none', SPRING, 1],
      [840, 'scale(1.06)', 'ease-in-out', 1], [1600, 'scale(1.06)', 'ease-in-out', 1], [1840, 'none', 'ease-in', 1],
      [2110, 'rotate(-14deg) scale(.15)', 'linear', 0], [d, 'scale(0)', 'linear', 0]]);
  },

  // Sits down on the last word, shakes the whole message, and goes. The word nearly goes with it
  async '🚀'(t) {
    const word = t.words.at(-1);
    if (!word) return;
    const { cx, top } = edges(t, word);
    const long = 3300;
    const [lands, fire, off, gone] = [300, 760, 1500, 2200];
    const x = Math.min(Math.max(cx, 15), t.w - 15);
    const rocket = t.put('', 'rocket', { left: `${x - 13}px`, top: `${top - 23}px` });
    const flame = detail(rocket, { left: '8px', top: '19px', width: '7px', height: '18px', transformOrigin: '50% 0',
      borderRadius: '45% 45% 50% 50% / 22% 22% 78% 78%', background: 'linear-gradient(#fff3b0,#ffb52e 40%,#f0542d 80%,#f0542d00)' });
    // The emoji flies up and to the right, so this stands it on its tail, with its own fire tucked away until it's lit
    const hull = detail(rocket, { inset: '0' });
    detail(hull, { inset: '0', rotate: '-45deg', textAlign: 'center' }, '🚀');
    t.run(hull, [{ clipPath: 'inset(-9px -9px 7px)', easing: 'steps(1, end)' }, { clipPath: 'inset(-9px)', offset: fire / long }, { clipPath: 'inset(-9px)' }], { duration: long, fill: 'both' });
    const shiver = Array.from({ length: 14 }, (_, i) => [fire + 40 + i * 50, `translate(${(i % 2 ? 1 : -1) * (0.3 + i * 0.07)}px, ${sink(i)}px)`]);
    function sink(i) { return 3 - (i % 3) * 0.4; }
    cue(t, flame, long, [[0, 'scale(0)', 'steps(1)'], [fire, 'scale(0.2)', OUT],
      ...Array.from({ length: 24 }, (_, i) => [fire + 60 + i * 55, `scale(${i % 2 ? 1 : 0.82}, ${(i % 2 ? 0.75 : 0.5) + Math.min(1, i / 16)})`])]);
    cue(t, rocket, long, [
      [0, 'translateY(-26px)', IN, 0], [90, 'translateY(-20px)', IN, 1], [lands, 'translateY(3px)', SPRING, 1], [lands + 240, 'translateY(3px)', 'linear', 1],
      ...shiver.map(([ms, at]) => [ms, at, 'linear', 1]),
      [off, 'translateY(1px)', 'ease-in', 1], [off + 230, 'translate(-1px, -9px) rotate(-2deg)', 'ease-in', 1],
      [gone - 170, 'translate(1px, -84px) rotate(1deg)', 'linear', 1], [gone, 'translate(3px, -142px) rotate(2deg)', 'linear', 0],
    ]);
    // Smoke rolls out both ways along the top of the message, and a little of it follows the rocket up
    for (let i = 0; i < 20; i++) {
      const way = i % 2 ? 1 : -1;
      const at = fire + 30 + i * 45;
      const far = way * between(16, 24 + i * 1.7);
      const puff = t.put('', 'puff smoke', { left: `${x - 6}px`, top: `${top - 4}px` });
      cue(t, puff, long, [[0, 'scale(0)', 'steps(1)', 0], [at, `translateX(${way * 3}px) scale(0.5)`, OUT, 0.62],
        [at + 420, `translate(${far * 0.75}px, ${between(-3, 2)}px) scale(${between(1.3, 1.9)})`, 'linear', 0.42], [at + 1000, `translate(${far}px, ${between(-12, -5)}px) scale(${between(1.9, 2.6)})`, 'linear', 0]]);
    }
    for (let i = 0; i < 13; i++) {
      const at = off + 270 + i * 34;
      const up = i * 9;
      const puff = t.put('', 'puff smoke', { left: `${x - 6}px`, top: `${top - 8}px` });
      cue(t, puff, long, [[0, 'scale(0)', 'steps(1)', 0], [at, `translateY(${-up}px) scale(1)`, 'ease-out', 0.55], [at + 850, `translate(${between(-6, 6)}px, ${-up + 5}px) scale(${between(1.3, 1.9)})`, 'linear', 0]]);
    }
    await Promise.all([...t.words, q('time', t.li)].filter(Boolean).map((w) => {
      const near = edges(t, w);
      const away = Math.abs(near.cx - x);
      const how = Math.max(0.35, 1 - away / 260);
      const side = near.cx < x ? -1 : 1;
      const hum = Array.from({ length: 14 }, (_, i) => [fire + 60 + i * 50, `translate(${((i % 2 ? 1 : -1) * how * (0.3 + i * 0.09)).toFixed(2)}px, ${((i % 3) - 1) * how * 0.6}px)`]);
      if (w === word) {
        return cue(t, w, long, [[0, 'none'], [lands - 30, 'none', OUT], [lands + 40, 'translateY(4px) scale(1.07, 0.8)', SPRING], [lands + 240, 'translateY(3px) scale(1.03, 0.92)'],
          ...hum.map(([ms, at]) => [ms, `${at} translateY(3px) scale(1.03, 0.92)`]),
          [off + 60, 'translateY(5px) scale(1.12, 0.66)', OUT], [off + 420, 'translateY(-15px) scale(0.9, 1.26)', 'ease-in-out'], [off + 640, 'translateY(-13px) rotate(-5deg)', IN],
          [off + 860, 'translateY(3px) scale(1.1, 0.8)', SPRING], [off + 1120, 'none']]);
      }
      const hit = off + 40 + away * 0.9;
      return cue(t, w, long, [[0, 'none'], [lands, 'none', OUT], [lands + 90, `translateY(${-2 * how}px)`, 'ease-in'], [lands + 220, 'none'], ...hum,
        [hit, 'none', OUT], [hit + 150, `translateX(${side * 5 * how}px) skewX(${-side * 15 * how}deg) scaleY(${1 - 0.2 * how})`, SPRING], [hit + 560, 'none']]);
    }));
  },

  // Takes a word up to have a look at it, and puts it back
  async '🛸'(t) {
    const mine = t.li.classList.contains('mine');
    const dir = mine ? -1 : 1; // enter and exit on the open side of the chat
    const boxes = t.words.map((word) => ({ word, ...edges(t, word) }));
    const minTop = Math.min(...boxes.map((b) => b.top));
    const topRow = boxes.filter((b) => b.top <= minTop + 6);
    const pickIdx = Math.floor(topRow.length / 2);
    const target = topRow[pickIdx];
    if (!target) return;

    const tx = Math.min(Math.max(target.cx, 20), Math.max(20, t.w - 20));
    const beamH = Math.round(target.top + target.height + 18);
    const beam = t.put('', 'beam', {
      left: `${Math.round(tx - 24)}px`, top: '-15px', width: '48px', height: `${beamH}px`,
    });
    const saucer = t.put('🛸', 'saucer', { left: `${Math.round(tx - 12)}px`, top: '-31px' });

    const done = [];
    // In, hover, and gone
    done.push(t.run(saucer, [
      { transform: `translate(${dir * 42}px, -8px) rotate(${dir * -12}deg) scale(0.75)`, opacity: 0, offset: 0 },
      { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1, offset: 0.17, easing: OUT },
      { transform: 'translate(0, -2px) rotate(-3deg) scale(1)', opacity: 1, offset: 0.36, easing: 'ease-in-out' },
      { transform: 'translate(0, 1px) rotate(3deg) scale(1)', opacity: 1, offset: 0.56, easing: 'ease-in-out' },
      { transform: 'translate(0, -1px) rotate(0deg) scale(1)', opacity: 1, offset: 0.7, easing: 'ease-in-out' },
      { transform: `translate(${dir * -4}px, -2px) rotate(${dir * 10}deg) scale(1.04)`, opacity: 1, offset: 0.78, easing: 'ease-in' },
      { transform: `translate(${dir * 48}px, -12px) rotate(${dir * 18}deg) scale(0.65)`, opacity: 0, offset: 0.98, easing: 'ease-in' },
      { transform: `translate(${dir * 48}px, -12px) scale(0.65)`, opacity: 0, offset: 1 },
    ], { duration: 2400, fill: 'both' }));

    // The beam opens downward, flickers, and cuts out
    const CLOSED = 'polygon(36% 0%, 64% 0%, 64% 0%, 36% 0%)';
    const OPEN = 'polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)';
    done.push(t.run(beam, [
      { clipPath: CLOSED, opacity: 0, offset: 0 },
      { clipPath: CLOSED, opacity: 0, offset: 0.17 },
      { clipPath: OPEN, opacity: 1, offset: 0.25, easing: OUT },
      { clipPath: OPEN, opacity: 0.72, offset: 0.42 },
      { clipPath: OPEN, opacity: 1, offset: 0.56 },
      { clipPath: OPEN, opacity: 0.9, offset: 0.63 },
      { clipPath: CLOSED, opacity: 0, offset: 0.70, easing: 'ease-in' },
      { clipPath: CLOSED, opacity: 0, offset: 1 },
    ], { duration: 2400, fill: 'both' }));

    // The word floats up into it, and gets dropped
    done.push(t.run(target.word, [
      { transform: 'none', offset: 0 },
      { transform: 'none', offset: 0.22 },
      { transform: 'translateY(-10px) rotate(-5deg) scale(1.04)', offset: 0.36, easing: OUT },
      { transform: 'translateY(-11.5px) rotate(5deg) scale(1.04)', offset: 0.50, easing: 'ease-in-out' },
      { transform: 'translateY(-9.5px) rotate(-4deg) scale(1.03)', offset: 0.64, easing: 'ease-in-out' },
      { transform: 'translateY(1.5px) scale(1.1, 0.86)', offset: 0.75, easing: 'ease-in' },
      { transform: 'translateY(-2px) scale(0.97, 1.04)', offset: 0.82, easing: SPRING },
      { transform: 'none', offset: 0.92, easing: OUT },
      { transform: 'none', offset: 1 },
    ], { duration: 2400 }));

    // The two beside it lean over to look
    const leftNeighbor = topRow[pickIdx - 1]?.word;
    const rightNeighbor = topRow[pickIdx + 1]?.word;
    if (leftNeighbor) {
      done.push(t.run(leftNeighbor, [
        { transform: 'none', offset: 0 },
        { transform: 'none', offset: 0.26 },
        { transform: 'translateY(-1px) rotate(5deg)', offset: 0.38, easing: OUT },
        { transform: 'translateY(-1px) rotate(4deg)', offset: 0.68 },
        { transform: 'none', offset: 0.80, easing: SPRING },
        { transform: 'none', offset: 1 },
      ], { duration: 2400 }));
    }
    if (rightNeighbor) {
      done.push(t.run(rightNeighbor, [
        { transform: 'none', offset: 0 },
        { transform: 'none', offset: 0.26 },
        { transform: 'translateY(-1px) rotate(-5deg)', offset: 0.38, easing: OUT },
        { transform: 'translateY(-1px) rotate(-4deg)', offset: 0.68 },
        { transform: 'none', offset: 0.80, easing: SPRING },
        { transform: 'none', offset: 1 },
      ], { duration: 2400 }));
    }

    // And the bubble feels it land
    done.push(t.run(t.li, [
      { transform: 'none' },
      { transform: 'translateY(1.5px) scale(1.01, 0.988)', offset: 0.3, easing: SPRING },
      { transform: 'none' },
    ], { duration: 360, delay: 1770 }));

    await Promise.all(done);
  },

  // A stamp of approval. The last word takes it flat, and the rest jump
  async '👍🏾'(t) {
    const word = t.words.at(-1);
    const { cx, top } = edges(t, word);
    const long = 1700;
    const thumb = t.put('👍🏾', 'stamp', { left: `${cx - 15}px`, top: `${top - 24}px` });
    t.words.slice(0, -1).reverse().forEach((w, i) => cue(t, w, long, [
      [0, 'none'], [400 + i * 28, 'none', OUT], [510 + i * 28, `translateY(${-6 + Math.min(i, 3)}px) rotate(${i % 2 ? 4 : -4}deg)`, 'ease-in'],
      [640 + i * 28, 'scaleY(0.92)', SPRING], [800 + i * 28, 'none'],
    ]));
    cue(t, t.li, long, [[0, 'none'], [395, 'none', OUT], [440, 'translateY(2.5px)', SPRING], [720, 'none']]);
    cue(t, word, long, [
      [0, 'none'], [395, 'none', OUT], [430, 'translateY(7px) scale(1.16, 0.34)'], [900, 'translateY(7px) scale(1.16, 0.34)', OUT],
      [1050, 'translateY(-4px) scale(0.93, 1.16)', 'ease-in-out'], [1190, 'scale(1.05, 0.93)', 'ease-out'], [1320, 'none'],
    ]);
    await cue(t, thumb, long, [
      [0, 'translateY(4px) scale(0.5)', OUT, 0], [230, 'translateY(-15px) rotate(-14deg)', IN, 1], [400, 'translateY(11px) rotate(0deg) scale(1.08, 0.9)', OUT, 1],
      [520, 'translateY(9px)', 'linear', 1], [860, 'translateY(9px)', 'ease-in-out', 1], [1080, 'translateY(-14px) rotate(-10deg)', 'ease-in', 1], [1330, 'translateY(-20px) rotate(-14deg) scale(0.7)', 'linear', 0],
    ]);
  },

  // Foreheads together, two by two. Whoever is left over hugs the time
  async '❤️'(t) {
    const long = 2200;
    const all = [...t.words];
    const pairs = [];
    while (all.length) {
      const a = all.shift();
      const next = all[0];
      const same = next && Math.abs(edges(t, next).top - edges(t, a).top) < 6;
      const time = q('time', t.li);
      if (same) pairs.push([a, all.shift()]);
      else if (time && Math.abs(edges(t, time).top + edges(t, time).height / 2 - edges(t, a).top - edges(t, a).height / 2) < 14) pairs.push([a, time]);
      else pairs.push([a]);
    }
    const gap = Math.min(150, 560 / pairs.length);
    await Promise.all(pairs.map(([a, b], i) => {
      const at = i * gap;
      const [l, r] = [edges(t, a), b && edges(t, b)];
      const reach = b ? Math.max(2, (r.left - l.left - l.width) / 2 + 0.5) : 0;
      const hug = (el, dir) => cue(t, el, long, [
        [0, 'none'], [120 + at, 'none', 'ease-in-out'], [430 + at, `translateX(${dir * reach}px) rotate(${dir * 7}deg)`, 'ease-in-out'],
        [620 + at, `translateX(${dir * (reach + 1.2)}px) rotate(${dir * 9}deg) scaleX(0.95)`, 'ease-in-out'], [1250 + at, `translateX(${dir * (reach + 1.2)}px) rotate(${dir * 8}deg) scaleX(0.95)`, OUT],
        [1600 + at, 'none'],
      ]);
      hug(a, 1);
      if (!b) return null;
      hug(b, -1);
      const x = l.left + l.width + reach;
      const heart = draw(t, 'tiny-heart', '<svg viewBox="0 0 16 15"><path fill="#e5374f" d="M8 14.4 1.6 8.1A4.1 4.1 0 0 1 7.4 2.3L8 2.9l.6-.6a4.1 4.1 0 0 1 5.8 5.8Z"/></svg>', { left: `${x - 5.5}px`, top: `${l.top - 4}px` });
      return cue(t, heart, long, [
        [0, 'translateY(9px) scale(0)', 'steps(1)', 0], [560 + at, 'translateY(9px) scale(0.2, 0.5)', SPRING, 1], [860 + at, 'translateY(-4px)', 'ease-in-out', 1],
        [1200 + at, 'translateY(-7px) rotate(7deg)', 'ease-in', 1], [1580 + at, 'translateY(-17px) rotate(-6deg) scale(0.8)', 'linear', 0],
      ]);
    }));
  },

  // It starts beside the 😂 and spreads. Everyone laughs, everyone stops, and after the quiet the
  // last word to catch it gets the joke, late
  async '😂'(t) {
    const mine = t.li.matches('.mine');
    const order = mine ? [...t.words].reverse() : t.words;
    const n = order.length;
    const step = n > 1 ? Math.min(110, 420 / (n - 1)) : 0;
    const first = 60 + step * (n - 1) + 330; // the first real burst, once the last one has caught it
    const second = first + 820;
    const quiet = second + 750;
    const late = quiet + 520;
    const long = late + 470;
    // One "ha": up fast, down faster
    const ha = (ms, high, lean) => [
      [ms, 'none', OUT], [ms + 58, `translateY(${-high}px) rotate(${lean}deg)`, 'ease-in'], [ms + 132, 'none'],
    ];
    const back = mine ? 1 : -1; // heads go back, away from the middle of the chat
    order.forEach((word, i) => {
      const [big, off] = [between(0.85, 1.15), between(0, 22)];
      const rows = [[0, 'none']];
      // Giggling, a little more each time, until everyone has it
      for (let ms = 60 + step * i, k = 0; ms < first - 140; ms += 150, k++) rows.push(...ha(ms, 1.3 + k * 0.5, back * 2));
      [4.6, 3.9, 3.2, 2.6].forEach((high, k) => rows.push(...ha(first + off + k * 150, high * big, back * 5)));
      // A breath in
      rows.push([first + 640, 'none', 'ease-out'], [second - 40, 'translateY(-1px) scale(1, 1.05)', 'ease-in']);
      [5.2, 4.4, 3.5, 2.5, 1.5].forEach((high, k) => rows.push(...ha(second + off + k * 150, high * big, back * 6)));
      if (i === n - 1) [4.2, 3.4, 2.1].forEach((high, k) => rows.push(...ha(late + k * 150, high, back * 8)));
      rows.push([long, 'none']);
      cue(t, word, long, rows);
    });
    // The bubble throws its head back for the two big ones, a wide one by less
    const tip = back * Math.min(1, 130 / t.w);
    cue(t, t.li, long, [
      [0, 'none'], [first, 'none', OUT], [first + 150, `rotate(${tip * 1.6}deg) translateY(-1px)`, 'ease-in-out'],
      [first + 600, 'none'], [second - 40, 'none', OUT], [second + 150, `rotate(${tip * 2.2}deg) translateY(-1.5px)`, 'ease-in-out'],
      [second + 740, 'none'], [long, 'none'],
    ]);
    // Laughing that hard, it cries: one tear off each top corner
    [[5, -1, 90], [t.w - 9, 1, 250], [5, -1, 420]].forEach(([x, way, ms]) => {
      const tear = t.put('', 'tear', { left: `${x}px`, top: '1px' });
      t.run(tear, [
        { transform: 'scale(0.3)', opacity: 0, easing: OUT },
        { transform: `translate(${way * 9}px, -10px) rotate(${way * -30}deg)`, opacity: 0.9, offset: 0.36, easing: 'ease-in' },
        { transform: `translate(${way * 17}px, 9px) rotate(${way * -150}deg)`, opacity: 0 },
      ], { duration: 560, delay: second + ms, fill: 'both' });
    });
    await wait(long);
  },

  // A gasp: everything is sucked in, hangs there with its mouth open, and remembers to breathe
  async '😮'(t) {
    const long = 2000;
    const mid = t.w / 2;
    const gap = Math.min(25, 180 / t.words.length);
    t.words.forEach((w, i) => {
      const { cx } = edges(t, w);
      const pull = (mid - cx) * 0.09;
      cue(t, w, long, [
        [0, 'none', IN], [210, `translateX(${pull}px) scale(0.86, 0.94)`, OUT], [330, `translate(${-pull * 0.5}px, -4px) scaleY(1.2)`, 'ease-out'],
        [420, `translate(${-pull * 0.4}px, -3px) scaleY(1.15)`], [1250, `translate(${-pull * 0.4}px, -3px) scaleY(1.15)`, 'ease-in-out'],
        [1480 + i * gap, 'translateY(1.5px) scaleY(0.92)', 'ease-in-out'], [1800 + i * gap, 'none'],
      ]);
    });
    const time = q('time', t.li);
    if (time) cue(t, time, long, [[0, 'none'], [330, 'none', IN], [470, 'translateY(4px) rotate(9deg)', SPRING], [620, 'translateY(3px) rotate(7deg)'], [1300, 'translateY(3px) rotate(7deg)', OUT], [1540, 'none']]);
    await cue(t, t.li, long, [[0, 'none', IN], [210, 'scale(0.965, 0.94)', OUT], [340, 'scale(1.02, 1.12)', 'ease-out'], [430, 'scale(1.01, 1.09)'], [1250, 'scale(1.01, 1.09)', 'ease-in-out'], [1500, 'scale(1, 0.97)', 'ease-in-out'], [1820, 'none']]);
  },

  // Cries enough to float everybody
  async '😢'(t) {
    const long = 3900;
    const { shape, holes } = inside(t);
    const tank = detail(t.put('', '', { width: `${t.w}px`, height: `${t.h}px`, clipPath: holes }), { inset: '0', overflow: 'hidden', borderRadius: shape });
    const first = edges(t, t.words[0]);
    const base = first.top + first.height * 0.86;
    [0, 260, 500].forEach((at, i) => {
      const drop = detail(tank, { left: `${first.left + 5 + i * 4}px`, top: `${base - 6}px`, width: '5px', height: '7px', borderRadius: '50% 50% 50% 50% / 65% 65% 38% 38%', background: '#5aa9e6' });
      cue(t, drop, long, [[0, 'scale(0)', 'steps(1)', 0], [at + 40, 'scale(0)', SPRING, 1], [at + 230, 'none', IN, 1], [at + 430, `translateY(${t.h - base + 6}px)`, 'linear', 1], [at + 440, `translateY(${t.h - base + 6}px)`, 'linear', 0]]);
    });
    // Two layers of water, their waves going opposite ways
    const level = Math.max(0, first.top + first.height * 0.42);
    const wave = 'polygon(' + Array.from({ length: 49 }, (_, i) => `${((i / 48) * 100).toFixed(2)}% ${(3 + Math.sin((i / 48) * Math.PI * 2 * 6) * 2).toFixed(2)}px`).join(',') + ',100% 100%,0 100%)';
    for (const [color, dir, lag] of [['rgb(90 169 230 / 0.32)', 1, 0], ['rgb(72 150 220 / 0.42)', -1, 1.6]]) {
      const water = detail(tank, { left: '-50%', top: '0', width: '200%', height: `${t.h + 8}px`, background: color, clipPath: wave });
      const at = (y, x) => `translate(${dir * x}%, ${y + lag}px)`;
      cue(t, water, long, [[0, at(t.h + 2, 0), 'linear'], [420, at(t.h + 2, 0), 'ease-in-out'], [1500, at(level - 3, 6), 'ease-in-out'], [2000, at(level + 1, 9), 'ease-in-out'], [2600, at(level - 2, 13), 'ease-in'], [3350, at(t.h + 4, 18)]]);
    }
    await Promise.all(t.words.map((w, i) => {
      const up = -4 - (i % 2);
      const tip = i % 2 ? 6 : -6;
      return cue(t, w, long, [
        [0, 'none'], [1050 + i * 30, 'none', 'ease-in-out'], [1450 + i * 30, `translateY(${up}px) rotate(${tip}deg)`, 'ease-in-out'], [1850 + i * 30, `translateY(${up + 3}px) rotate(${-tip * 0.8}deg)`, 'ease-in-out'],
        [2250 + i * 30, `translateY(${up}px) rotate(${tip * 0.7}deg)`, 'ease-in-out'], [2650 + i * 30, `translateY(${up + 2}px) rotate(${-tip * 0.5}deg)`, IN], [3020 + i * 30, 'translateY(1.5px) scale(1.04, 0.9)', SPRING], [3300 + i * 30, 'none'],
      ]);
    }));
  },

  // Everybody bows. The last one looks up to see if it's working, and goes lower
  async '🙏🏾'(t) {
    const long = 2700;
    const last = t.words.at(-1);
    const bow = (deep) => `translateY(${deep * 4}px) scaleY(${1 - 0.42 * deep}) skewX(${-10 * deep}deg)`;
    const gap = Math.min(70, 420 / t.words.length);
    t.words.forEach((w, i) => {
      const at = i * gap;
      if (w !== last) cue(t, w, long, [[0, 'none'], [80 + at, 'none', 'ease-in-out'], [430 + at, bow(1), 'ease-in-out'], [1950 + at * 0.5, bow(1), OUT], [2300 + at * 0.5, 'none']]);
      else cue(t, w, long, [
        [0, 'none'], [80 + at, 'none', 'ease-in-out'], [430 + at, bow(1), 'ease-in-out'], [900, bow(1), SPRING], [1090, 'translateY(1px) scaleY(0.92) rotate(-7deg)'],
        [1420, 'translateY(1px) scaleY(0.92) rotate(-7deg)', IN], [1570, bow(1.35), 'ease-in-out'], [2050, bow(1.35), OUT], [2400, 'none'],
      ]);
    });
    const { cx, top } = edges(t, last);
    const pls = t.put('pls', 'pls', { left: `${cx}px`, top: `${top - 12}px` });
    await cue(t, pls, long, [[0, 'translate(-50%, 14px) scale(0)', 'steps(1)', 0], [1540, 'translate(-50%, 14px) scale(0.4)', SPRING, 1], [1820, 'translate(-50%, 3px) rotate(-6deg)', 'linear', 1], [2180, 'translate(-50%, 2px) rotate(-6deg)', 'ease-in', 1], [2400, 'translate(-50%, 0) rotate(-6deg)', 'linear', 0]]);
  },

  // The last word catches fire. The rest take a breath and blow it out. It comes back
  async '🔥'(t) {
    const long = 3000;
    const word = t.words.at(-1);
    const { left, width, top } = edges(t, word);
    const { row, side } = others(t, word);
    const x = left + (side < 0 ? width - 7 : 6);
    const away = -side; // the way the flame leans when they blow
    const flame = draw(t, 'flame', '<svg viewBox="0 0 20 26"><path fill="#f4511e" d="M10 0c1 5 8 8 8 16a8 9 0 0 1-16 0C2 11 6 11 6 6c2 1 3 3 3 5 1-3 2-7 1-11Z"/><path fill="#ffb300" d="M10 10c1 3 5 5 5 9a5 6 0 0 1-10 0c0-3 2-4 3-6 0 1 1 2 1 3 1-2 1-4 1-6Z"/><path fill="#fff3b0" d="M10 17c1 2 2.6 2.6 2.6 4.6a2.6 3 0 0 1-5.2 0c0-2 2-2.6 2.6-4.600Z"/></svg>', { left: `${x - 7}px`, top: `${top - 14}px` });
    const burn = (from, to) => Array.from({ length: Math.round((to - from) / 90) }, (_, i) => [from + i * 90, `scale(${i % 2 ? 0.92 : 1.05}, ${i % 2 ? 1.12 : 0.93}) skewX(${i % 2 ? 4 : -5}deg)`, 'ease-in-out', 1]);
    const [blown1, blown2] = [1210, 2230];
    cue(t, flame, long, [
      [0, 'scale(0)', 'steps(1)', 0], [150, 'scale(0.2)', SPRING, 1], [400, 'scale(1.1, 1.2)', 'ease-in-out', 1], ...burn(480, 1000), [1010, 'none', 'ease-out', 1],
      [1090, `skewX(${-away * 34}deg) scaleY(0.72)`, 'ease-in-out', 1], [1160, `skewX(${-away * 26}deg) scaleY(0.8)`, 'ease-in', 1], [blown1, `translateX(${away * 5}px) skewX(${-away * 44}deg) scale(0.2)`, 'linear', 0],
      [1560, 'scale(0)', 'steps(1)', 0], [1570, 'scale(0.1)', SPRING, 1], [1760, 'scale(0.7, 0.78)', 'ease-in-out', 1], [1850, 'scale(0.62, 0.86)', 'ease-in-out', 1], [1990, 'scale(0.72, 0.72)', 'ease-out', 1],
      [2090, `skewX(${-away * 42}deg) scale(0.7, 0.5)`, 'ease-in', 1], [blown2, `translateX(${away * 9}px) skewX(${-away * 50}deg) scale(0.1)`, 'linear', 0],
    ]);
    // It's hot, so it dances a little
    cue(t, word, long, [[0, 'none'], [260, 'none', 'ease-out'], [380, 'translateY(-3px) rotate(3deg)', 'ease-in'], [500, 'none', 'ease-out'], [640, 'translateY(-3px) rotate(-3deg)', 'ease-in'], [780, 'none'],
      [1020, 'none', OUT], [1120, `translateX(${away * 2}px) skewX(${-away * 6}deg)`, SPRING], [1400, 'none'], [1570, 'none', 'ease-out'], [1650, 'translateY(-4px)', 'ease-in'], [1760, 'none'], [2020, 'none', OUT], [2130, `translateX(${away * 4}px) skewX(${-away * 12}deg)`, SPRING], [2500, 'none']]);
    row.forEach((w, i) => {
      const near = side < 0 ? row.length - 1 - i : i;
      const k = Math.max(0.4, 1 - near * 0.2);
      const puff = (at, hard) => [[at - 270, 'none', 'ease-in-out'], [at - 60, `translateX(${-away * 3 * k * hard}px) rotate(${-away * 5 * k * hard}deg) scale(1.03, 1.08)`, IN], [at + 50, `translateX(${away * 3 * k * hard}px) rotate(${away * 7 * k * hard}deg) scale(1.04, 0.92)`, 'ease-out'], [at + 210, `translateX(${away * 2 * k * hard}px) rotate(${away * 5 * k * hard}deg)`, OUT], [at + 420, 'none']];
      cue(t, w, long, [[0, 'none'], ...puff(1030, 1), ...puff(2050, 1.5)]);
    });
    await Promise.all([[blown1, 0.8], [blown2, 1.3]].flatMap(([at, big]) => [0, 1].map((i) => {
      const smoke = t.put('', 'puff', { left: `${x - 3 + away * 4}px`, top: `${top - 6}px` });
      return cue(t, smoke, long, [[0, 'scale(0)', 'steps(1)', 0], [at - 10 + i * 90, 'scale(0.3)', 'ease-out', 0.6], [Math.min(long - 20, at + 620 + i * 90), `translate(${away * (6 + i * 5)}px, ${-13 - i * 5}px) scale(${big + i * 0.3})`, 'linear', 0]]);
    })));
  },

  // The whole line rolls its eyes, slowly, and lets out a breath
  async '🙄'(t) {
    const long = 2500;
    await Promise.all([...t.words.map((w, i) => {
      const at = 90 + i * Math.min(55, 340 / t.words.length);
      const arc = [[Math.PI * 1.05, 0], [Math.PI * 1.25, 230], [Math.PI * 1.5, 470], [Math.PI * 1.72, 720], [Math.PI * 1.9, 950]];
      return cue(t, w, long, [
        [0, 'none'], [at, 'none', 'ease-in-out'],
        ...arc.map(([a, ms]) => [at + 220 + ms, `translate(${(Math.cos(a) * 5).toFixed(1)}px, ${(Math.sin(a) * 8).toFixed(1)}px) rotate(${(Math.cos(a) * 9).toFixed(1)}deg)`, 'linear']),
        [at + 1480, 'translate(5px, -1px) rotate(8deg)', 'ease-in-out'], [at + 1720, 'translateY(2px) scaleY(0.88)', 'ease-out'], [at + 2050, 'none'],
      ]);
    }), cue(t, t.li, long, [[0, 'none', 'ease-in-out'], [650, 'rotate(-1.4deg)', 'ease-in-out'], [1500, 'rotate(-1.4deg)', 'ease-in-out'], [1900, 'translateY(1px)', OUT], [2300, 'none']])]);
  },

  // Slumped, until the first sip. Then wide awake, one after another, and a bit too awake
  async '☕'(t) {
    const long = 3300;
    const first = t.words[0];
    const { left, top } = edges(t, first);
    const cup = t.put('☕', 'mug', { left: `${left + 4}px`, top: `${top - 25}px` });
    const sip = t.put('', 'sip', { left: `${left + 5}px`, top: `${top - 4}px` });
    cue(t, cup, long, [
      [0, 'translate(16px, -4px) scale(0.6)', OUT, 0], [260, 'translate(16px, -2px)', 'linear', 1], [620, 'translate(12px, -2px)', 'ease-in-out', 1], [860, 'translate(5px, -4px) rotate(-38deg)', 'linear', 1],
      [1130, 'translate(5px, -4px) rotate(-42deg)', OUT, 1], [1330, 'translate(12px, -2px)', 'linear', 1], [1650, 'translate(14px, -2px)', 'ease-in', 1], [1860, 'translate(18px, -7px) scale(0.6)', 'linear', 0],
    ]);
    cue(t, sip, long, [[0, 'scaleY(0)', 'steps(1)', 0], [830, 'scaleY(0)', IN, 1], [950, 'none', 'linear', 1], [1110, 'none', IN, 1], [1210, 'translateY(6px) scaleY(0)', 'linear', 0]]);
    await Promise.all(t.words.map((w, i) => {
      const up = 1000 + i * 95;
      const n = Math.floor((2750 - up - 330) / 46);
      const jitter = Array.from({ length: n }, (_, k) => { const f = Math.sin((Math.PI * (k + 1)) / (n + 1)); return [up + 300 + k * 46, `translate(${((k % 2 ? 1 : -1) * 1.1 * f).toFixed(2)}px, ${((k % 3) - 1) * 0.7 * f}px) rotate(${((k % 2 ? -1 : 1) * 1.8 * f).toFixed(2)}deg)`]; });
      return cue(t, w, long, [
        [0, 'none', 'ease-in-out'], [480, `translateY(2.5px) rotate(${i % 2 ? 6 : -5}deg) scaleY(0.88)`, 'linear'], [up, `translateY(2.5px) rotate(${i % 2 ? 6 : -5}deg) scaleY(0.88)`, OUT],
        [up + 130, 'translateY(-6px) scale(0.94, 1.22)', 'ease-in'], [up + 270, 'scale(1.03, 0.96)', 'linear'], ...jitter, [2800, 'none'],
      ]);
    }));
  },

  // Three-card monte: the words turn over, the cards change places too fast to follow, and there they are again
  async '🃏'(t) {
    const long = 3100;
    const spots = t.words.map((w) => { const e = edges(t, w); return { x: e.cx, y: e.top + e.height / 2 }; });
    const n = spots.length;
    // Who swaps with whom. Every swap is undone later, so each card ends up back over its own word
    const swaps = n === 1 ? [] : n === 2 ? [[0, 1], [0, 1], [0, 1], [0, 1]] : [[0, n - 1], [1, n - 2 || 2], [0, n - 1], [1, n - 2 || 2]].map(([a, b]) => (a === b ? [a, a - 1] : [a, b]));
    const place = spots.map((_, k) => k);
    const paths = spots.map((o) => [[0, 'translate(-50%, -50%) scaleX(0)', 'steps(1)', 0]]);
    const at = (k, spot, up = 0, more = '') => `translate(-50%, -50%) translate(${(spots[spot].x - spots[k].x).toFixed(1)}px, ${(spots[spot].y - spots[k].y + up).toFixed(1)}px)${more}`;
    const gap = Math.min(60, 360 / n);
    const flip = (k) => 90 + k * gap;
    spots.forEach((_, k) => paths[k].push([flip(k) + 130, at(k, k, -2, ' scaleX(0)'), 'ease-out', 1], [flip(k) + 260, at(k, k), 'linear', 1]));
    swaps.forEach(([a, b], round) => {
      const from = 760 + round * 340;
      const [ka, kb] = [place.indexOf(a), place.indexOf(b)];
      for (const [k, here, there, up] of [[ka, a, b, -11], [kb, b, a, 9]]) {
        const half = `translate(-50%, -50%) translate(${((spots[here].x + spots[there].x) / 2 - spots[k].x).toFixed(1)}px, ${((spots[here].y + spots[there].y) / 2 - spots[k].y + up).toFixed(1)}px) rotate(${up > 0 ? -7 : 7}deg)`;
        paths[k].push([from, at(k, here), 'ease-in', 1], [from + 150, half, 'ease-out', 1], [from + 300, at(k, there), 'linear', 1]);
      }
      [place[ka], place[kb]] = [b, a];
    });
    if (n === 1) paths[0].push([700, at(0, 0), 'ease-in-out', 1], [850, at(0, 0, -3, ' rotate(-9deg)'), 'ease-in-out', 1], [1010, at(0, 0, -3, ' rotate(9deg)'), 'ease-in-out', 1], [1160, at(0, 0), 'linear', 1]);
    const back = (n === 1 ? 1500 : 2280);
    await Promise.all(t.words.map((w, k) => {
      const card = t.put('', 'card-back', { left: `${spots[k].x}px`, top: `${spots[k].y}px` });
      const open = back + k * gap;
      paths[k].push([open, at(k, k), 'ease-in', 1], [open + 130, at(k, k, -2, ' scaleX(0)'), 'linear', 1], [open + 131, at(k, k, 0, ' scaleX(0)'), 'linear', 0]);
      cue(t, card, long, paths[k]);
      return cue(t, w, long, [[0, 'none'], [flip(k), 'none', 'ease-in'], [flip(k) + 130, 'translateY(-2px) scaleX(0)', 'steps(1)'], [open + 130, 'translateY(-2px) scaleX(0)', 'ease-out'], [open + 260, 'translateY(-2px) scaleX(1.06)', SPRING], [open + 460, 'none']]);
    }));
  },

  // Pinned at home. It says it's on its way, twice, and hasn't moved
  async '📍'(t) {
    const long = 2700;
    const word = t.words.at(-1);
    const { cx, top } = edges(t, word);
    const pin = t.put('📍', 'pin', { left: `${cx - 11}px`, top: `${top - 17}px` });
    const try1 = [860, 1060, 1180];
    const try2 = [1420, 1660, 1790];
    cue(t, pin, long, [[0, 'translateY(-16px)', IN, 0], [90, 'translateY(-14px)', IN, 1], [330, 'translateY(3px) scaleY(0.88)', SPRING, 1], [560, 'none', 'linear', 1],
      [try1[0], 'none', 'ease-out', 1], [try1[1], 'rotate(13deg)', IN, 1], [try1[2], 'rotate(-7deg)', SPRING, 1], [try1[2] + 180, 'none', 'linear', 1],
      [try2[0], 'none', 'ease-out', 1], [try2[1], 'rotate(22deg)', IN, 1], [try2[2], 'rotate(-12deg)', SPRING, 1], [try2[2] + 260, 'none', 'linear', 1], [2230, 'none', OUT, 1], [2480, 'translateY(-15px)', 'linear', 0]]);
    await cue(t, word, long, [[0, 'none'], [320, 'none', OUT], [370, 'translateY(3px) scale(1.08, 0.8)', SPRING], [600, 'none'],
      [try1[0], 'none', 'ease-out'], [try1[1], 'translateX(7px) skewX(-13deg)', IN], [try1[2], 'translateX(-3px) skewX(7deg)', SPRING], [try1[2] + 180, 'none'],
      [try2[0], 'none', 'ease-out'], [try2[1], 'translateX(12px) skewX(-21deg)', IN], [try2[2], 'translateX(-5px) skewX(11deg)', SPRING], [try2[2] + 280, 'none']]);
  },

  // On his way at last, straight through the middle, and every word goes round like a turnstile
  async '🏃🏾'(t) {
    const long = 2300;
    const [from, to, sets, run] = [Math.min(t.w + 2, t.room - 28), -26, 120, 1050];
    const { top, height } = edges(t, t.words[0]);
    const y = top + height / 2 - 12;
    const runner = t.put('🏃🏾', 'walker');
    const along = (k, opacity) => ({ translate: `${from + (to - from) * k}px ${y}px`, opacity, offset: k });
    t.run(runner, Array.from({ length: 13 }, (_, i) => ({ transform: i % 2 ? 'translateY(-4px) rotate(-7deg)' : 'rotate(4deg)' })), { duration: run, delay: sets });
    t.run(runner, [along(0, 1), along(0.94, 1), along(1, 0)], { duration: run, delay: sets, fill: 'both' });
    await Promise.all([...t.words, q('time', t.li)].filter(Boolean).map((w) => {
      const hit = sets + run * Math.max(0.02, Math.min(0.96, crossing(t, w, from + 11, to + 11))) - 30;
      const turn = (deg, x = 0) => `perspective(160px) translateX(${x}px) rotateY(${deg}deg)`;
      return cue(t, w, long, [[0, turn(0)], [hit, turn(0), 'cubic-bezier(0.15, 0.6, 0.35, 1)'], [hit + 900, turn(-738, -1), 'ease-in-out'], [hit + 1080, turn(-720)]]);
    }));
  },

  // Looks under every word, and then under the time. It was in the reaction all along
  async '🔑'(t) {
    const cushions = [...t.words, q('time', t.li)].filter(Boolean);
    const gap = Math.min(300, 1300 / cushions.length);
    const found = 200 + gap * (cushions.length - 1) + 760;
    const long = found + 1150;
    const pill = qa('.react', t.li).find((b) => b.textContent.includes('🔑'));
    const nod = Math.min(25, 300 / cushions.length);
    const swing = pill ? Math.min(1, 34 / pill.offsetWidth) : 1; // a wide one swings less
    cushions.forEach((w, i) => {
      const { width, height } = edges(t, w);
      // Hinged at the bottom left, the way a cushion comes up
      const lift = (deg, y = 0) => `translate(${-width / 2}px, ${height / 2 + y}px) rotate(${deg}deg) translate(${width / 2}px, ${-height / 2}px)`;
      const up = -Math.min(30, 1300 / width);
      const at = 120 + gap * i;
      cue(t, w, long, [
        [0, lift(0)], [at, lift(0), OUT], [at + 170, lift(up), 'ease-in-out'], [at + 290, lift(up * 0.86), 'ease-in-out'], [at + 380, lift(up), IN], [at + 520, lift(0, 2), SPRING], [at + 680, lift(0)],
        // Oh.
        [found + 330 + i * nod, lift(0), 'ease-in-out'], [found + 560 + i * nod, lift(0, 3), 'ease-in-out'], [found + 900, lift(0)],
      ]);
    });
    if (pill) cue(t, pill, long, [[0, 'none'], [found, 'none', OUT], ...Array.from({ length: 6 }, (_, k) => [found + 90 + k * 85, `translateY(${-4 + k * 0.5}px) rotate(${(k % 2 ? 1 : -1) * (15 - k * 2) * swing}deg) scale(${1 + 0.18 * swing})`, 'ease-in-out']), [found + 720, 'none']]);
    await wait(long);
  },

  // A surprise party. Everyone hides, everyone jumps out, and the last one is late for it
  async '🎉'(t) {
    const long = 2900;
    const n = t.words.length;
    const boo = 1080;
    wait(boo + 60).then(() => { if (!t.over()) t.paper(t.li); });
    await Promise.all(t.words.map((w, i) => {
      const { cx, top } = edges(t, w);
      const late = n > 1 && i === n - 1 ? 420 : 0;
      const at = boo + late;
      const lean = i % 2 ? 5 : -5;
      const hat = draw(t, 'party-hat', `<svg viewBox="0 0 14 16"><path fill="${['#e5374f', '#2f7fd6', '#e8a020', '#16a34a', '#8b5cf6'][i % 5]}" d="M7 2.5 12.5 15q-5.5 1.6-11 0Z"/><path fill="none" stroke="#fff" stroke-width="1.3" d="m4.7 8 4.9 1.300M3 11.900l8.5 1.7"/><circle cx="7" cy="2.3" r="1.9" fill="#ffe08a"/></svg>`, { left: `${cx - 6}px`, top: `${top - 12}px` });
      cue(t, hat, long, [
        [0, 'translateY(16px) scale(0)', 'steps(1)', 0], [at + 40, 'translateY(8px) scale(0.5)', OUT, 1], [at + 190, `translateY(-15px) rotate(${lean * 3}deg)`, 'ease-in', 1], [at + 350, `translateY(2px) rotate(${lean}deg)`, SPRING, 1],
        [at + 520, `rotate(${lean}deg)`, 'linear', 1], [2380, `rotate(${lean}deg)`, 'ease-in', 1], [2620, `translateY(-9px) rotate(${lean * 3}deg)`, 'linear', 0],
      ]);
      return cue(t, w, long, [
        [0, 'none', 'ease-in-out'], [170 + i * 45, 'translateY(-2px)', IN], [360 + i * 45, 'translateY(8px) scaleY(0.14)'],
        // One of them peeks
        ...(i === (n > 2 ? 1 : 0) ? [[620, 'translateY(8px) scaleY(0.14)', OUT], [740, 'translateY(5px) scaleY(0.45)'], [860, 'translateY(5px) scaleY(0.45)', IN], [930, 'translateY(8px) scaleY(0.14)']] : []),
        [at, 'translateY(8px) scaleY(0.14)', OUT], [at + 170, `translateY(-11px) rotate(${lean}deg) scale(0.96, 1.16)`, 'ease-in'], [at + 330, 'translateY(1px) scale(1.06, 0.86)', SPRING], [at + 520, 'none', 'ease-out'],
        [at + 640, `translateY(-4px) rotate(${-lean * 0.6}deg)`, 'ease-in'], [at + 780, 'none'],
      ]);
    }));
  },
};
