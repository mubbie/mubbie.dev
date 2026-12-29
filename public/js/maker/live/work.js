// Switch the large study beside the project list, with arrow keys and instant reduced motion.
export function work(doc) {
  const pad = (n) => String(n + 1).padStart(2, '0');

  const stage = () => {
    doc.querySelectorAll('.board').forEach((board) => {
      if (board.dataset.staged) return;
      board.dataset.staged = '1';
    });
  };

  const show = (board, index) => {
    const picks = [...board.querySelectorAll('.pick')];
    const studies = [...board.querySelectorAll('.study')];
    if (!picks.length) return;
    const at = Math.max(0, Math.min(index, picks.length - 1));
    picks.forEach((p, i) => {
      if (i === at) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });
    studies.forEach((s, i) => s.classList.toggle('is-on', i === at));
    // Collapsing the preceding study can take the chosen title off the screen.
    const pick = picks[at], box = pick.getBoundingClientRect();
    if (box.top < 0 || box.bottom > doc.defaultView.innerHeight) pick.scrollIntoView({ block: 'nearest' });
    const count = board.querySelector('.count');
    if (count) count.textContent = `${pad(at)} / ${pad(picks.length - 1)}`;
  };

  stage();
  doc.addEventListener('redraw', stage);

  doc.addEventListener('click', (e) => {
    const pick = e.target.closest('.board[data-staged] .pick');
    if (!pick) return;
    e.preventDefault();
    show(pick.closest('.board'), Number(pick.dataset.pick));
  });

  doc.addEventListener('keydown', (e) => {
    const pick = e.target.closest('.board[data-staged] .pick');
    if (!pick) return;
    const board = pick.closest('.board'), picks = [...board.querySelectorAll('.pick')];
    const i = picks.indexOf(pick);
    const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: picks.length - 1 }[e.key];
    if (next == null) return;
    e.preventDefault();
    const clamped = (next + picks.length) % picks.length;
    picks[clamped].focus();
    show(board, clamped);
  });
}
