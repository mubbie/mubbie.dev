export function work(doc) {
  function show(main,index) {
    const pages = [...main.querySelectorAll('article')];
    pages.forEach((page,i)=>page.classList.toggle('current',i===index));
    main.querySelectorAll('[data-step]').forEach(button=>{
      const next = (index+Number(button.dataset.step)+pages.length)%pages.length;
      button.setAttribute('aria-label',pages[next].querySelector('h3').textContent);
    });
    const output = main.querySelector('output');
    if (output) output.value = `${index+1} / ${pages.length}`;
    main.classList.add('ready');
  }
  function start() {
    const main = doc.querySelector('main.work');
    if (main) show(main,0);
  }
  start();
  doc.addEventListener('redraw',start);
  doc.addEventListener('click',event=>{
    const button = event.target.closest('.work [data-step]');
    if (!button) return;
    const main = button.closest('main');
    const pages = [...main.querySelectorAll('article')];
    const step = Number(button.dataset.step);
    const index = pages.indexOf(main.querySelector('.current'));
    const next = (index+step+pages.length)%pages.length;
    show(main,next);
    if (!doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const sign = main.matches(':dir(rtl)') ? -step : step;
      pages[next].animate({translate:[`${sign*1.5}rem 0`,'0 0'],opacity:[.3,1]},{duration:280,easing:'ease-out'});
    }
  });
}
