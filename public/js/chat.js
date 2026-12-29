// ─── The game night chat, once its four messages have landed: put a reaction on any of them,
//     and Always Late answers. Nothing is stored or sent, so a refresh starts it over ───

import { q, qa, icon, motion, reducedMotion, textScale } from './util.js';

const FIRST = [['👍🏾', 'thumbs up'], ['❤️', 'heart'], ['😂', 'laughing'], ['😮', 'surprised'], ['😢', 'sad'],
  ['🙏🏾', 'please'], ['🎉', 'party']];
const REST = [['🔥', 'fire'], ['💀', 'dead'], ['👀', 'eyes'], ['⏰', 'alarm clock'], ['🙄', 'eye roll'], ['🐢', 'turtle'],
  ['🍕', 'pizza'], ['🎲', 'dice'], ['🍿', 'popcorn'], ['😴', 'asleep'], ['☕', 'coffee'], ['🌧️', 'rain'],
  ['🕺🏾', 'dancing'], ['🚗', 'car'], ['🏃🏾', 'running'], ['🔑', 'key'], ['📍', 'pin'], ['🛸', 'flying saucer'],
  ['🚀', 'rocket'], ['🔍', 'magnifying glass'], ['🃏', 'playing card']];
const NAMES = new Map([...FIRST, ...REST]);
// Where the first row doesn't fit, these wait behind the + (which shows every emoji)
const FIRST_TO_GO = ['😢', '😮', '🙏🏾', '👍🏾', '❤️', '🎉'];

export const ANSWERS = {
  '👍🏾': ['great, see you at 8', '*9'],
  '❤️': ['love you too', 'still 9pm'],
  '😂': ['hey i made 8:45 last time'],
  '😮': ['ok fine. 8:55'],
  '😢': ['don’t cry', 'i’m bringing snacks'],
  '🙏🏾': ['fine, i’ll start getting ready at 7'],
  '🎉': ['wait which friday'],
  '🔥': ['i’ll bring the speaker', 'if i find it'],
  '💀': ['traffic is always crazy', 'i live next door'],
  '👀': ['don’t check my location'],
  '⏰': ['i snoozed it'],
  '🙄': ['i saw that'],
  '🐢': ['slow and steady'],
  '🍕': ['there’s pizza??', '6:45'],
  '🎲': ['start without me', 'actually don’t'],
  '🍿': ['save me a seat'],
  '😴': ['how did you know'],
  '☕': ['need one to make it by 9'],
  '🌧️': ['it’s raining', 'so 9:30'],
  '🕺🏾': ['ok for that i’ll be on time'],
  '🚗': ['can you pick me up'],
  '🏃🏾': ['omw', '(putting shoes on)'],
  '🔑': ['can’t find my keys', 'they were in my hand'],
  '📍': ['still says home? weird'],
  '🛸': ['beam me past i-5'],
  '🚀': ['slight launch delay', 't-minus 45 min'],
  '🔍': ['who showed you the fine print'],
  '🃏': ['you picked 10pm'],
};
// The same emoji again, or another one taken back, gets one more line each and then nothing
const TAKEN_BACK = [['wow ok'], ['make up your mind']];
const AGAIN = [['you said that already']];
const GOODBYE = ['phone on 1%', 'see you frid'];
const MAX_ANSWERS = 6;
const RECEIPTS = ['read by Always Late at 19:04', 'already running late at 19:05'];

const SMILE = icon('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 14q4 4.5 8 0M9 9.5v.5M15 9.5v.5');
const SMILE_PLUS = icon('M20.5 11.5A9 9 0 1 1 12.5 3.5M8 14.5q4 4 8 0M9 10v.4M15 10v.4M19 2v6M16 5h6', 24, 1.9);
const PLUS = icon('M12 5v14M5 12h14', 24, 2.2);
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const rem = () => 16 * textScale();
const quietly = { preventScroll: true };

function button(className, label, html) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.innerHTML = html;
  if (label) b.setAttribute('aria-label', label);
  return b;
}

export function initReactions(chat) {
  const thread = q('.thread', chat);
  const list = q('ul', chat);
  const opening = qa('li', list);
  if (!thread || opening.length < 4) return;
  const reactions = new Map(); // message → { counts, mine, add }
  const said = document.createElement('span');
  said.className = 'sr';
  said.setAttribute('role', 'status');
  chat.append(said);
  // Emptied first, so the same words twice in a row are still read out
  let saying;
  const say = (words) => {
    clearTimeout(saying);
    said.textContent = '';
    saying = setTimeout(() => { said.textContent = words; }, 60);
  };

  let picker = null; // { el, li, from }

  // ─── The chat keeps the height of its four opening messages, and scrolls once there are more ───
  let atEnd = true;
  // Not scrollHeight, which grows for a moment while the list slides
  const end = () => Math.max(0, list.offsetHeight - thread.clientHeight);
  function fit() {
    const style = getComputedStyle(list);
    const lines = opening.reduce((sum, li) => sum + li.offsetHeight - (q('.receipt', li)?.offsetHeight ?? 0), 0);
    const space = 3 * parseFloat(style.rowGap) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    thread.style.height = `${Math.ceil(lines + space)}px`;
  }
  // Where a message will be once the list has finished sliding
  function placeOf(li) {
    const { top, bottom } = li.getBoundingClientRect();
    const sliding = new DOMMatrixReadOnly(getComputedStyle(list).transform).m42;
    return { top: top - sliding, bottom: bottom - sliding };
  }
  function outOfView(li) {
    const { top, bottom } = thread.getBoundingClientRect();
    const box = placeOf(li);
    const middle = (box.top + box.bottom) / 2;
    return middle < top || middle > bottom;
  }
  // It fades wherever there's more to scroll to, and the emoji stay with their message
  function settle() {
    thread.classList.toggle('more-above', thread.scrollTop > 4);
    thread.classList.toggle('more-below', !atEnd);
    if (picker && outOfView(picker.li)) closePicker(picker.el.contains(document.activeElement));
    placePicker();
  }
  // After anything changes size: whoever was at the newest message stays there
  function keepUp() {
    if (atEnd) thread.scrollTop = end();
    settle();
  }
  thread.addEventListener('scroll', () => {
    atEnd = end() - thread.scrollTop < 8;
    settle();
  }, { passive: true });
  const newest = () => qa('.add', list).at(-1);
  // Always Late starting to type brings the chat down to them. After that, scrolling up is left alone
  function put(li, { replaced, alongside, follow } = {}) {
    const wasAtEnd = atEnd;
    const before = list.offsetHeight;
    if (replaced) replaced.replaceWith(li);
    else list.append(li);
    alongside?.();
    const grew = list.offsetHeight - before;
    if (!reducedMotion.matches) li.classList.add('arrived');
    if (wasAtEnd) {
      keepUp();
      if (!reducedMotion.matches) {
        list.animate([{ transform: `translateY(${grew}px)` }, { transform: 'none' }], { duration: 240, easing: EASE });
      }
    } else if (follow) {
      thread.scrollTo({ top: end(), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      // Focus on a message that's about to scroll away goes to the newest one instead
      if (list.contains(document.activeElement)) newest()?.focus(quietly);
    } else settle();
  }

  // ─── What a reaction does to its message ───
  // Fetched when the emoji first open, and never for someone who wants things still
  let moves = null;
  let loading = null;
  const still = () => reducedMotion.matches || motion.held;
  function loadMoves() {
    if (moves || still()) return Promise.resolve();
    loading ??= import('./chat-moves.js')
      .then((m) => { moves = m.createMoves(chat, thread, { show: uncover, paper: confetti }); })
      .catch(() => { loading = null; });
    return loading;
  }
  async function move(li, emoji) {
    await loadMoves();
    // They may have picked another by now
    if (reactions.get(li).mine === emoji) moves?.play(li, emoji);
  }
  // Out from under the fade at the top
  function uncover(li) {
    const under = thread.getBoundingClientRect().top + 38 - placeOf(li).top;
    if (under <= 0 || !thread.scrollTop) return;
    atEnd = false;
    thread.scrollTop -= under;
    settle();
  }

  // ─── Reactions ───
  function drawReactions(li, pop) {
    const { counts, mine, add } = reactions.get(li);
    const old = q('.reacts', li);
    const focused = old?.contains(document.activeElement) && (document.activeElement.matches('.add') ? '.add' : '.react:not(.add)');
    const all = { ...counts };
    if (mine) all[mine] = (all[mine] || 0) + 1;
    const emoji = Object.keys(all);
    old?.remove();
    if (emoji.length || add) {
      const row = document.createElement('span');
      row.className = 'reacts';
      if (emoji.length) {
        const total = emoji.reduce((sum, e) => sum + all[e], 0);
        const words = `${emoji.map((e) => NAMES.get(e)).join(' and ')}, ${total}. ${mine ? 'Take yours back' : 'Add yours'}`;
        const pill = button(`react${mine ? ' yours' : ''}${pop ? ' pop' : ''}`, words, '');
        pill.textContent = emoji.join('') + (total > 1 ? ` ${total}` : '');
        pill.addEventListener('click', () => {
          closePicker();
          react(li, reactions.get(li).mine || emoji[0]);
        });
        row.append(pill);
      }
      if (add) {
        const more = button('react add', 'Add a reaction', SMILE_PLUS);
        more.addEventListener('click', () => openPicker(li, more));
        row.append(more);
      }
      li.append(row);
    }
    if (focused) (q(focused, li) || q('.tap', li)).focus(quietly);
  }

  function react(li, emoji) {
    const state = reactions.get(li);
    const removed = state.mine === emoji;
    state.mine = removed ? null : emoji;
    drawReactions(li, true);
    keepUp();
    say(removed ? `Took back ${NAMES.get(emoji)}` : `You reacted with ${NAMES.get(emoji)}`);
    if (removed) moves?.stop();
    else move(li, emoji);
    answer(li, removed ? null : emoji);
  }

  // ─── Always Late ───
  // One answer at a time. Changing your mind before they start typing only changes what they answer
  const waiting = [];
  let answers = 0;
  let takenBack = 0;
  let again = 0;
  const answered = new Set();
  let talking = false;
  let clock = 19 * 60 + 5;

  function answer(li, emoji) {
    const same = waiting.find((w) => w.li === li);
    if (same && emoji) same.emoji = emoji;
    else if (same) waiting.splice(waiting.indexOf(same), 1);
    else waiting.push({ li, emoji });
    if (!talking) talk();
  }
  async function talk() {
    talking = true;
    while (waiting.length && answers < MAX_ANSWERS) {
      await wait(450);
      // Not while the message is still busy with it
      while (moves?.left()) await wait(moves.left());
      const next = waiting.shift();
      if (!next) break;
      const { emoji } = next;
      const words = !emoji ? TAKEN_BACK[takenBack++] : answered.has(emoji) ? AGAIN[again++] : ANSWERS[emoji];
      if (!words) continue;
      answered.add(emoji);
      answers++;
      clock += 17 + (answers * 5) % 7;
      const lines = answers === MAX_ANSWERS ? GOODBYE : words;
      for (const [i, line] of lines.entries()) {
        if (i) await wait(450);
        await message(line, i === 0);
      }
    }
    talking = false;
  }
  async function message(words, follow) {
    const typing = document.createElement('li');
    typing.className = 'typing';
    typing.setAttribute('aria-hidden', 'true');
    typing.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    put(typing, { follow });
    await wait(700 + words.length * 28);
    const li = document.createElement('li');
    const stamp = `${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, '0')}`;
    clock++;
    li.innerHTML = '<b>Always Late</b><span class="words"></span><time></time>';
    q('.words', li).textContent = words;
    q('time', li).textContent = stamp;
    // The smiley moves to the newest message, taking the focus along if it's there
    const last = [...reactions.keys()].find((m) => reactions.get(m).add);
    const focused = document.activeElement === q('.add', last);
    makeTappable(li, words, { add: true });
    put(li, {
      replaced: typing,
      alongside: () => {
        reactions.get(last).add = false;
        if (focused) newest().focus(quietly);
        if (picker?.from.matches('.add') && picker.li === last) picker.from = q('.tap', last);
        drawReactions(last);
      },
    });
    say(`Always Late: ${words}`);
  }

  // ─── The emoji ───
  function openPicker(li, from) {
    const again = picker?.li === li;
    closePicker();
    if (again) return;
    const el = document.createElement('div');
    el.className = 'picker';
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', 'React with');
    picker = { el, li, from };
    loadMoves();
    from.setAttribute('aria-expanded', 'true');
    thread.after(el);
    const fits = Math.floor((chat.clientWidth - 3.25 * rem()) / (2.75 * rem()));
    let first = FIRST;
    for (const e of FIRST_TO_GO) if (first.length > Math.max(fits, 1)) first = first.filter(([x]) => x !== e);
    fill(first, true);
  }
  function fill(emoji, more) {
    const { el, li } = picker;
    el.classList.toggle('every', !more);
    el.replaceChildren(...emoji.map(([e, name], i) => {
      const b = button('', name, e);
      b.style.setProperty('--n', i);
      b.setAttribute('aria-pressed', String(reactions.get(li).mine === e));
      b.addEventListener('click', () => {
        const { from } = picker;
        closePicker();
        // Back to where they were, or the message if that's gone. Then the reaction, which may move it again
        (from.isConnected ? from : q('.tap', li)).focus(quietly);
        react(li, e);
      });
      return b;
    }));
    if (more) {
      const plus = button('plus', 'More emoji', PLUS);
      plus.addEventListener('click', () => {
        fill([...FIRST, ...REST], false);
        // All of them on screen, even when the message has just gone off it
        el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      });
      el.append(plus);
    }
    qa('button', el).forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    placePicker();
    q('button', el).focus(quietly);
  }
  // Above its message, or below when there's no room, and never off the screen
  function placePicker() {
    if (!picker) return;
    const { el, li } = picker;
    const box = placeOf(li);
    const around = chat.getBoundingClientRect();
    const tall = el.offsetHeight;
    const below = box.bottom + (q('.reacts', li) ? 1.25 * rem() : 0) + 6;
    let top = box.top - tall - 6;
    if (top < 8) top = below;
    top = Math.max(8, Math.min(top, innerHeight - tall - 8));
    // Scrolled past, it stays with its message instead
    if (box.bottom < 0 || box.top > innerHeight) top = box.top - tall - 6;
    el.style.top = `${top - around.top}px`;
    el.classList.toggle('right', li.matches('.mine'));
  }
  function closePicker(back) {
    if (!picker) return;
    const { el, li, from } = picker;
    picker = null;
    el.remove();
    from.removeAttribute('aria-expanded');
    if (back) (from.isConnected ? from : q('.tap', li)).focus(quietly);
  }
  const STEPS = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 'row', ArrowUp: '-row', Home: 'first', End: 'last' };
  chat.addEventListener('keydown', (e) => {
    if (!picker) return;
    const all = qa('button', picker.el);
    const at = all.indexOf(document.activeElement);
    const step = STEPS[e.key];
    if (at < 0 || !step) return;
    e.preventDefault();
    const row = all.filter((b) => b.offsetTop === all[0].offsetTop).length;
    let to = { row: at + row, '-row': at - row, first: 0, last: all.length - 1 }[step] ?? (at + step + all.length) % all.length;
    if (to < 0 || to >= all.length) to = at;
    all[at].tabIndex = -1;
    all[to].tabIndex = 0;
    all[to].focus();
  });
  // Tabbing out closes it. A press on its own message is left to the click, which closes it too
  let pressed = null;
  chat.addEventListener('focusout', (e) => {
    const to = e.relatedTarget;
    if (!picker?.el.contains(e.target) || !to || picker.el.contains(to)) return;
    if (!(pressed && picker.li.contains(to))) closePicker();
  });
  document.addEventListener('keydown', (e) => {
    pressed = null;
    if (!picker || e.key !== 'Escape') return;
    e.stopPropagation();
    closePicker(true);
  }, true);
  document.addEventListener('pointerdown', (e) => {
    pressed = e.target;
    if (picker && !picker.el.contains(e.target) && !picker.li.contains(e.target)) closePicker();
  });

  // ─── A handful of paper for 🎉, free to fly past the chat but not off the page ───
  function confetti(li) {
    const from = q('.react', li);
    if (still() || !from) return;
    const sky = document.createElement('div');
    sky.className = 'paper-sky';
    sky.setAttribute('aria-hidden', 'true');
    const edge = chat.getBoundingClientRect();
    sky.style.left = `${-edge.left}px`;
    sky.style.right = `${edge.right - document.documentElement.clientWidth}px`;
    chat.append(sky);
    const around = sky.getBoundingClientRect();
    const start = from.getBoundingClientRect();
    const pieces = Array.from({ length: 26 }, (_, i) => {
      const piece = document.createElement('i');
      piece.dataset.color = i % 5;
      piece.style.left = `${start.left - around.left + start.width / 2}px`;
      piece.style.top = `${start.top - around.top}px`;
      sky.append(piece);
      const x = (Math.random() - 0.5) * 240;
      const up = 70 + Math.random() * 90;
      return piece.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x * 0.7}px, ${-up}px) rotate(${x * 2}deg)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
        { transform: `translate(${x}px, 60px) rotate(${x * 5}deg)`, opacity: 0 },
      ], { duration: 1300, easing: 'ease-out', fill: 'both' }).finished;
    });
    Promise.allSettled(pieces).then(() => sky.remove());
  }

  // ─── The two checks beside 7pm ───
  function receipts(li) {
    const time = q('time', li);
    const checks = button('seen', 'Who read this', '');
    checks.setAttribute('aria-expanded', 'false');
    checks.append(q('svg', time));
    time.append(checks);
    let shown = 0;
    checks.addEventListener('click', () => {
      q('.receipt', li)?.remove();
      const words = RECEIPTS[shown];
      shown = words ? shown + 1 : 0;
      checks.setAttribute('aria-expanded', String(Boolean(words)));
      if (words) {
        const line = document.createElement('span');
        line.className = 'receipt';
        line.textContent = words;
        li.append(line);
        say(words);
      }
      keepUp();
    });
  }

  function makeTappable(li, words, { counts = {}, add = false } = {}) {
    reactions.set(li, { counts, mine: null, add });
    const tap = button('tap', `React to “${words}”`, '');
    const smile = button('smile', '', SMILE);
    smile.tabIndex = -1;
    smile.setAttribute('aria-hidden', 'true');
    tap.addEventListener('click', () => openPicker(li, tap));
    smile.addEventListener('click', () => openPicker(li, tap));
    li.append(tap, smile);
    drawReactions(li);
  }

  for (const li of opening) {
    const words = [...li.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.data.trim()).join('');
    const last = li === opening.at(-1);
    makeTappable(li, words, last ? { counts: { '😂': 4 }, add: true } : {});
  }
  receipts(opening[2]);
  fit();
  keepUp();
  // Another width or text size changes how the messages wrap
  const resized = new ResizeObserver(() => { fit(); keepUp(); });
  for (const li of opening) resized.observe(li);
  resized.observe(chat);
  addEventListener('resize', placePicker);
}
