export function resume(doc) {
  function start() {
    const button = doc.querySelector('.resume [data-print]');
    if (button) button.hidden = false;
  }
  start();
  doc.addEventListener('redraw',start);
  doc.addEventListener('click',event=>{
    if (event.target.closest('.resume [data-print]')) doc.defaultView.print();
  });
}
