// Prints turn over on their own, because each is a <details> and the style sheet animates it opening.
// A <details> shuts in an instant though, so turning a print back to its photo is done here.
export function scrapbook(doc) {
  const win = doc.defaultView;

  doc.addEventListener('click', (e) => {
    const print = e.target.closest('figure summary')?.closest('figure'), back = print?.querySelector('details');
    if (!back?.open || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    if (print.classList.contains('turning')) return;
    print.classList.add('turning');
    print.addEventListener('animationend', () => { back.open = false; print.classList.remove('turning'); }, { once: true });
  });
}
