export function letter(doc) {
  const view = doc.defaultView;
  doc.addEventListener('click', event => {
    const button = event.target.closest('.letter h1 button');
    if (!button || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const paths = [...button.querySelectorAll('path')];
    button.getAnimations({subtree:true}).forEach(a => a.cancel());

    if (paths.length) {
      const lengths = paths.map(p=>p.getTotalLength());
      const speed = 1450 / Math.max(1,lengths.reduce((a,b)=>a+b,0));
      let delay = 0;

      paths.forEach((path,i)=>{
        const length = lengths[i];
        const duration = speed*length;
        path.animate(
          {
            strokeDasharray:[length,length],
            strokeDashoffset:[length,0]
          },
          {duration,delay,fill:'backwards'}
        );
        delay += duration;
      });
    } else {
      const target = button.querySelector('span');
      const edge = view.getComputedStyle(target).direction === 'rtl'
        ? '0 0 0 100%'
        : '0 100% 0 0';

      target.animate(
        {clipPath:[`inset(${edge})`,'inset(-20%)']},
        {duration:1100,easing:'ease-in-out'}
      );
    }
  });
}
