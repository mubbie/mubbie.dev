// The line lifted out of the interview. Each press swaps in another of their answers.
export function interview(doc) {
  const win = doc.defaultView;

  doc.addEventListener('click', (e) => {
    const pull = e.target.closest('[data-pulls]');
    if (!pull || pull.classList.contains('leaving')) return;
    const all = JSON.parse(pull.dataset.pulls), said = pull.querySelector('.said'), about = pull.querySelector('.about');
    const [answer, label] = all[(all.findIndex(([a]) => a === said.textContent) + 1) % all.length];
    const swap = () => { said.textContent = answer; about.textContent = label; pull.classList.remove('leaving'); };
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
    // Out, then in: the old line fades and drops a little, and the new one rises into its place
    pull.classList.add('leaving');
    win.setTimeout(swap, 200);
  });
}
