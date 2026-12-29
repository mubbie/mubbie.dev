// The Print button. One press lifts the page into a crisp sheet and prints; rapid presses never queue duplicates.
export function resume(doc) {
  const win = doc.defaultView;
  let busy = false;

  const show = () => doc.querySelectorAll('[data-print]').forEach((button) => { button.hidden = false; });
  show();
  doc.addEventListener('redraw', show);

  const back = () => {
    busy = false;
    doc.querySelector('main.sheet')?.classList.remove('sheet');
  };
  win.addEventListener('afterprint', back);

  doc.addEventListener('click', (e) => {
    if (!e.target.closest('[data-print]')) return back();
    if (busy) return;
    busy = true;
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    doc.querySelector('main')?.classList.add('sheet');
    win.setTimeout(() => { win.print(); win.setTimeout(back, 400); }, still ? 0 : 520);
  });
}
