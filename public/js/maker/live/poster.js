export function poster(doc) {
  doc.addEventListener('click', (event) => {
    const emblem = event.target.closest('.emblem');
    if (!emblem) return;
    const wheel = emblem.querySelector('.turn');
    wheel.style.rotate = (parseFloat(wheel.style.rotate || '0') + 495) + 'deg';
  });
}
