// On arrival, the things being said no to are crossed out one after another, the way a pen would do it.
export function now(doc) {
  const win = doc.defaultView;
  let waiting = [];

  const cross = () => {
    waiting.forEach((timer) => win.clearTimeout(timer));
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lines = [...doc.querySelectorAll('.no li')];
    // Each line starts out clean, then loses that a little after the one before it
    lines.forEach((line) => line.classList.add('undrawn'));
    waiting = lines.map((line, i) => win.setTimeout(() => line.classList.remove('undrawn'), 500 + i * 380));
  };
  cross();
  doc.addEventListener('redraw', cross);
}
