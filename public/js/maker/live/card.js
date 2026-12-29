export function card(doc) {
  const win = doc.defaultView;
  const show = () => doc.querySelectorAll('[data-address]').forEach((button) => { button.hidden = false; });
  show();
  doc.addEventListener('redraw', show);
  doc.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-address]');
    if (!button || button.hasAttribute('aria-disabled')) return;
    const label = button.querySelector('span'), original = label.textContent;
    button.setAttribute('aria-disabled', 'true');
    try {
      await win.navigator.clipboard.writeText(button.dataset.address);
      button.classList.add('copied');
      label.textContent = button.dataset.done;
    } catch {
      // If the browser won't copy, leave the address selected for a manual copy.
      if (!button.isConnected) return;
      const range = doc.createRange();
      range.selectNodeContents(doc.querySelector('a[href^="mailto:"]'));
      win.getSelection().removeAllRanges();
      win.getSelection().addRange(range);
    }
    win.setTimeout(() => {
      button.removeAttribute('aria-disabled');
      label.textContent = original;
      button.classList.remove('copied');
    }, 1600);
  });
}
