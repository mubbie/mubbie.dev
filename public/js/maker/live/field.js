export function field(doc) {
  doc.addEventListener('click',event=>{
    const button = event.target.closest('.field button');
    if (!button) return;
    button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
  });
}
