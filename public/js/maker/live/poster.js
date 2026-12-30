export function poster(doc) {
  doc.addEventListener('click', event => {
    const button = event.target.closest('.poster button');
    if (!button || doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mark = button.querySelector('svg');
    mark.getAnimations().forEach(a => a.cancel());
    mark.animate(
      {transform:['rotate(0)','rotate(1turn)']},
      {duration:1150,easing:'cubic-bezier(.22,.78,.2,1)'}
    );
  });
}
