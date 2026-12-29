// The browser looks after Escape, keeping focus inside and returning it to the print.
export function wall(doc) {
  const win = doc.defaultView;

  // A wide photo gets more of its row than a tall one, which is how they all end up the same height
  const fit = () => doc.querySelectorAll('.prints img').forEach((img) => {
    const shape = () => img.naturalHeight && img.closest('figure').style.setProperty('--shape', (img.naturalWidth / img.naturalHeight).toFixed(3));
    img.loading = 'eager';
    if (img.complete) shape(); else img.addEventListener('load', shape, { once: true });
  });
  fit();
  doc.addEventListener('redraw', fit);

  const prints = () => [...doc.querySelectorAll('.prints figure')];
  let at = 0;
  function hang(i) {
    at = (i + prints().length) % prints().length;
    const image = prints()[at].querySelector('img').cloneNode(), words = prints()[at].querySelector('figcaption');
    image.className = '';
    doc.querySelector('dialog figure').replaceChildren(image, ...(words ? [words.cloneNode(true)] : []));
  }
  doc.addEventListener('click', (event) => {
    const print = event.target.closest('.prints button'), frame = doc.querySelector('dialog');
    if (print) {
      hang(prints().indexOf(print.closest('figure')));
      frame.showModal();
      if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches) frame.animate({ opacity: [0, 1] }, { duration: 180, easing: 'ease-out' });
    } else if (event.target.closest('dialog figure')) frame.close();
  });
  // Left and right go along the wall, the way the page reads
  doc.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || !doc.querySelector('dialog')?.open) return;
    event.preventDefault();
    hang(at + (doc.documentElement.dir === 'rtl' ? -step : step));
  });
}
