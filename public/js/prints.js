// ─── The prints under each pill on /connect: tap one and it lifts off the page ───
//
// It goes back when you tap it or anywhere else, press Escape, or scroll away.

import { q, reducedMotion } from './util.js';

let up = null; // { button, print, from }

// Where the lifted print lands: near its own spot, inside the screen and clear of the tabs
function spot(button) {
  const at = button.getBoundingClientRect();
  const view = document.documentElement;
  const bar = q('#jump')?.getBoundingClientRect();
  const top = Math.max(0, bar && bar.top < 8 ? bar.bottom : 0) + 14;
  const room = innerHeight - top - 20;
  const width = Math.min(352, view.clientWidth - 40, (room / 1.32));
  const height = width * 1.32;
  const clamp = (low, x, high) => Math.max(low, Math.min(high, x));
  return {
    width,
    left: scrollX + clamp(20, at.left + at.width / 2 - width / 2, view.clientWidth - width - 20),
    top: scrollY + clamp(top, at.top + at.height / 2 - height / 2, innerHeight - height - 20),
  };
}

// The same print, drawn small where it came from
function rest(button, print) {
  const a = button.offsetParent ? button.getBoundingClientRect() : null;
  if (!a) return;
  const width = print.offsetWidth;
  const x = a.left + a.width / 2 + scrollX - (print.offsetLeft + width / 2);
  const y = a.top + a.height / 2 + scrollY - (print.offsetTop + print.offsetHeight / 2);
  print.style.transform = `translate(${x}px, ${y}px) rotate(${button.matches(':first-child') ? -4 : 5}deg) scale(${button.offsetWidth / width})`;
}

function putBack({ focus = false } = {}) {
  if (!up) return;
  const { button, print } = up;
  up = null;
  button.setAttribute('aria-expanded', 'false');
  print.classList.remove('up');
  let gone = false;
  const done = () => {
    if (gone) return;
    gone = true;
    print.remove();
    // Unless it's been lifted again already
    if (up?.button !== button) button.classList.remove('lifted');
  };
  if (reducedMotion.matches) done();
  else {
    rest(button, print);
    print.addEventListener('transitionend', (e) => { if (e.propertyName === 'transform') done(); });
    setTimeout(done, 450);
  }
  if (focus) button.focus({ preventScroll: true });
}

function lift(button) {
  const small = q('img', button);
  const print = document.createElement('div');
  print.className = 'print';
  print.setAttribute('aria-hidden', 'true');
  const img = new Image(small.width, small.height);
  img.src = small.currentSrc || small.src;
  img.alt = '';
  print.append(img);
  const { width, left, top } = spot(button);
  Object.assign(print.style, { width: `${width}px`, left: `${left}px`, top: `${top}px` });
  document.body.append(print);
  const mine = { button, print, from: scrollY };
  up = mine;
  // The bigger copy takes over once it's ready. Without it, the small one stays
  if (button.dataset.big) {
    const big = new Image();
    big.src = button.dataset.big;
    big.decode().then(() => { if (print.isConnected) img.src = big.src; }, () => {});
  }
  button.setAttribute('aria-expanded', 'true');
  if (!reducedMotion.matches) rest(button, print);
  print.getBoundingClientRect(); // so it lifts from where it was
  button.classList.add('lifted');
  print.classList.add('up');
  print.style.transform = '';
}

export function initPrints() {
  const all = [...document.querySelectorAll('.snaps button')];
  if (!all.length) return;
  all.forEach((b) => { b.disabled = false; });
  document.addEventListener('click', (e) => {
    const button = e.target.closest?.('.snaps button');
    const was = up?.button;
    if (up) {
      // The tap that puts it back does nothing else. Enter on a link (detail 0) was meant for the link
      if (!button && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
      }
      putBack();
    }
    if (button && button !== was) lift(button);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!up) return;
    // Tab moves on, and the photo would cover what it moves to
    if (e.key === 'Tab') putBack();
    if (e.key !== 'Escape') return;
    e.preventDefault();
    putBack({ focus: true });
  }, true);
  addEventListener('scroll', () => { if (up && Math.abs(scrollY - up.from) > 90) putBack(); }, { passive: true });
  addEventListener('resize', () => putBack());
}
