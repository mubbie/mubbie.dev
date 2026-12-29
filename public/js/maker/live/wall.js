// The browser looks after Escape, keeping focus inside and returning it to the print.
export function wall(doc) {
  doc.addEventListener('click', (event) => {
    const print = event.target.closest('.prints button');
    if (print) {
      const frame = doc.querySelector('dialog');
      const image = print.querySelector('img').cloneNode();
      image.removeAttribute('loading');
      frame.querySelector('figure').replaceChildren(image, print.nextElementSibling.cloneNode(true));
      frame.showModal();
      if (!doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        frame.animate({ transform: ['scale(.91)', 'scale(1)'] }, { duration: 240, easing: 'ease-out' });
      }
    } else if (event.target.matches('dialog, dialog img')) {
      event.target.closest('dialog').close();
    }
  });
}
