// Move the original drawing so every reference to a leaf stays unique.
export function field(doc) {
  const win = doc.defaultView;
  win.addEventListener('beforeprint', () => doc.querySelector('dialog[open]')?.close());
  doc.addEventListener('click', (e) => {
    if (e.target.matches('dialog, dialog img, dialog svg')) e.target.closest('dialog').close();
    const button = e.target.closest('[aria-haspopup=dialog]');
    if (!button) return;
    const dialog = doc.querySelector('dialog'), picture = button.firstElementChild;
    const place = picture.getBoundingClientRect();
    const caption = button.nextElementSibling;
    const figure = dialog.querySelector('figure');
    button.style.blockSize = button.offsetHeight + 'px';
    figure.replaceChildren(picture);
    if (caption) figure.append(caption.cloneNode(true));
    dialog.addEventListener('close', () => {
      button.append(picture);
      button.style.removeProperty('block-size');
    }, { once: true });
    dialog.showModal();
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const large = picture.getBoundingClientRect();
    const x = place.x + place.width / 2 - large.x - large.width / 2;
    const y = place.y + place.height / 2 - large.y - large.height / 2;
    picture.animate({ transform: ['translate(' + x + 'px,' + y + 'px) scale(' + place.height / large.height + ')', 'none'] },
      { duration: 320, easing: 'cubic-bezier(.18,.72,.23,1)' });
  });
}
