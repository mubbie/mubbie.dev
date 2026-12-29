export function loom(doc) {
  doc.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const cloth = button.querySelector('.cloth');
    const next = (+cloth.getAttribute('fill').match(/\d/)[0] + 1) % 3;
    const old = cloth.cloneNode();
    cloth.parentNode.querySelectorAll('.previous').forEach((layer) => layer.remove());
    old.setAttribute('class', 'previous');
    cloth.setAttribute('fill', 'url(#cloth-' + next + ')');
    if (doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cloth.after(old);
    old.animate({ clipPath: ['inset(0)', 'inset(100% 0 0)'] }, { duration: 620, easing: 'steps(36)', fill: 'forwards' })
      .finished.then(() => old.remove());
  });
}
