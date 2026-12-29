// The line lifted out of the interview. Each press swaps in another of their answers.
export function interview(doc) {
  const win = doc.defaultView;

  doc.addEventListener('click', (e) => {
    const pull = e.target.closest('[data-pulls]');
    if (!pull || pull.classList.contains('leaving')) return;
    // data-at counts which answer is showing, so two answers that read the same can't trap it
    const all = JSON.parse(pull.dataset.pulls), at = (Number(pull.dataset.at ?? 0) + 1) % all.length;
    const swap = () => {
      pull.dataset.at = at;
      pull.querySelector('.said').textContent = all[at][0];
      pull.querySelector('.about').textContent = all[at][1];
      pull.classList.remove('leaving');
    };
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
    // Out, then in: the old line fades and drops a little, and the new one rises into its place
    pull.classList.add('leaving');
    win.setTimeout(swap, 200);
  });
}
