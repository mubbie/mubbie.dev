// ─── The two cards on /connect that answer a tap: leg day's boxes and the draft's red pen ───

const say = (card, words) => {
  let pen = card.querySelector('.pen');
  if (!pen) {
    pen = Object.assign(document.createElement('span'), { className: 'pen' });
    pen.setAttribute('role', 'status');
    card.append(pen);
  }
  pen.textContent = words;
};

// Untick a lift and you hear about it. Tick them all again and off you go.
export function legDay(card) {
  if (!card) return;
  const boxes = [...card.querySelectorAll('[role="checkbox"]')];
  say(card, '');
  boxes.forEach((box) => {
    box.disabled = false;
    const row = box.closest('li');
    box.addEventListener('click', (e) => {
      // Tapped while it still looks empty, on its way to being ticked: tick it now
      if (e.detail > 0 && document.documentElement.classList.contains('animate')) {
        card.classList.add('played');
        const coming = row.classList.contains('again') ? [] : row.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
        if (coming.some((a) => a.effect.target === row.querySelector('i'))) {
          coming.forEach((a) => a.finish());
          return;
        }
      }
      const on = box.getAttribute('aria-checked') !== 'true';
      box.setAttribute('aria-checked', on);
      row.classList.toggle('off', !on);
      row.classList.toggle('again', on);
      say(card, boxes.every((b) => b.getAttribute('aria-checked') === 'true') ? 'good luck with the stairs' : 'nice try. no skipping leg day');
    });
  });
  // Out of sight the card starts over, with every set done
  card.addEventListener('startover', () => {
    say(card, '');
    boxes.forEach((box) => {
      box.setAttribute('aria-checked', 'true');
      box.closest('li').classList.remove('off', 'again');
    });
  });
}

// Tap a word with a line through it and it comes out, and the sentence closes up
export function redPen(paper) {
  if (!paper) return;
  const cuts = [...paper.querySelectorAll('s')];
  const text = cuts[0]?.closest('p');
  if (!text) return;
  const note = paper.querySelector('.pen.one');
  text.tabIndex = -1;
  const cut = (word, byKey) => {
    if (word.classList.contains('cut')) return;
    // The paper stays the size it was
    if (!text.style.minHeight) text.style.minHeight = `${text.offsetHeight}px`;
    word.classList.add('cut');
    word.setAttribute('aria-hidden', 'true');
    word.tabIndex = -1;
    const left = cuts.filter((c) => !c.classList.contains('cut'));
    if (!left.length) note?.classList.add('done');
    if (byKey) (left[0] ?? text).focus({ preventScroll: true });
    else word.blur();
  };
  const reset = () => {
    text.style.minHeight = '';
    note?.classList.remove('done');
    cuts.forEach((word) => {
      word.classList.remove('cut');
      word.removeAttribute('aria-hidden');
      word.tabIndex = 0;
    });
  };
  cuts.forEach((word) => {
    word.setAttribute('role', 'button');
    word.setAttribute('aria-label', `Cut “${word.textContent}”`);
    word.addEventListener('click', () => cut(word));
    word.addEventListener('keydown', (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
      e.preventDefault();
      cut(word, true);
    });
  });
  reset();
  addEventListener('resize', () => { text.style.minHeight = ''; });
  paper.addEventListener('startover', reset);
}
