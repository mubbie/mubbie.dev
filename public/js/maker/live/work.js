// Switch the full-page project study with clicks or arrow keys, keeping the study in view even with many projects.
export function work(doc) {
  const win = doc.defaultView;

  const stage = () => {
    doc.querySelectorAll('.board').forEach((board) => {
      if (board.dataset.staged) return;
      board.dataset.staged = '1';
    });
  };

  const show = (board, index, fromUser) => {
    const picks = [...board.querySelectorAll('.pick')];
    const studies = [...board.querySelectorAll('.study')];
    if (!picks.length) return;
    const at = Math.max(0, Math.min(index, picks.length - 1));
    picks.forEach((p, i) => {
      if (i === at) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });
    studies.forEach((s, i) => s.classList.toggle('is-on', i === at));
    if (fromUser) {
      const box = board.querySelector('.stage')?.getBoundingClientRect();
      if (box && (box.top < 0 || box.top > win.innerHeight * 0.65)) {
        const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
        board.querySelector('.stage').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
      }
    }
  };

  stage();
  doc.addEventListener('redraw', stage);

  doc.addEventListener('click', (e) => {
    const pick = e.target.closest('.board[data-staged] .pick');
    if (!pick) return;
    e.preventDefault();
    show(pick.closest('.board'), Number(pick.dataset.pick), true);
  });

  doc.addEventListener('keydown', (e) => {
    const pick = e.target.closest('.board[data-staged] .pick');
    if (!pick) return;
    const board = pick.closest('.board'), picks = [...board.querySelectorAll('.pick')];
    const i = picks.indexOf(pick), rtl = doc.documentElement.dir === 'rtl';
    const next = {
      ArrowRight: i + (rtl ? -1 : 1),
      ArrowLeft: i + (rtl ? 1 : -1),
      ArrowDown: i + 1,
      ArrowUp: i - 1,
      Home: 0,
      End: picks.length - 1,
    }[e.key];
    if (next == null) return;
    e.preventDefault();
    const clamped = (next + picks.length) % picks.length;
    picks[clamped].focus();
    show(board, clamped, true);
  });
}
