export function sleeve(doc) {
  doc.addEventListener('click',event=>{
    const button = event.target.closest('.sleeve button');
    if (button) button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
  });
}
