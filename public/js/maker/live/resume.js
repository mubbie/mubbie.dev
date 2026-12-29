// The Print button. For a moment the page turns into the white sheet it's about to be, and then it prints.
export function resume(doc) {
  const win = doc.defaultView;

  // The button only makes sense where there's a script to press it, so it starts out hidden
  const show = () => doc.querySelectorAll('[data-print]').forEach((button) => { button.hidden = false; });
  show();
  doc.addEventListener('redraw', show);

  const back = () => doc.querySelector('main.sheet')?.classList.remove('sheet');
  win.addEventListener('afterprint', back);

  doc.addEventListener('click', (e) => {
    if (!e.target.closest('[data-print]')) return back();
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    doc.querySelector('main').classList.add('sheet');
    // Most browsers wait inside print() until the printing is over, so the sheet can be put away right after
    win.setTimeout(() => { win.print(); win.setTimeout(back, 400); }, still ? 0 : 650);
  });
}
