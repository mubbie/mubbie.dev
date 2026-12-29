export function card(doc) {
  function turn(main,back) {
    main.querySelector('.face').inert = back;
    main.querySelector('.reverse').inert = !back;
    main.querySelector('.turn').setAttribute('aria-pressed',String(back));
    main.classList.toggle('flipped',back);
  }
  function start() {
    const main = doc.querySelector('main.card');
    if (!main) return;
    turn(main,false);
    main.classList.add('ready');
  }
  start();
  doc.addEventListener('redraw',start);
  doc.addEventListener('click',event=>{
    const button = event.target.closest('.card .turn');
    if (!button) return;
    const main = button.closest('main');
    main.classList.add('turned');
    turn(main,button.getAttribute('aria-pressed')!=='true');
  });
}
