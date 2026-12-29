// Turn the duplex calling card over on press, and stamp a check when copying the email address.
export function card(doc) {
  const win = doc.defaultView;

  function sync(el) {
    const turned = el.classList.contains('turned');
    const front = el.querySelector('.front'), back = el.querySelector('.back');
    if (front) front.inert = turned;
    if (back) back.inert = !turned;
    el.querySelectorAll('[data-flip]').forEach((btn) => btn.setAttribute('aria-pressed', String(turned)));
  }

  function setup() {
    doc.querySelectorAll('[data-address], [data-flip]').forEach((btn) => { btn.hidden = false; });
    doc.querySelectorAll('.card').forEach((el) => {
      if (el.dataset.ready) return;
      el.dataset.ready = '1';
      sync(el);
    });
  }
  setup();
  doc.addEventListener('redraw', setup);

  doc.addEventListener('click', async (event) => {
    const copyBtn = event.target.closest('[data-address]');
    if (copyBtn) {
      if (copyBtn.hasAttribute('aria-disabled')) return;
      const label = copyBtn.querySelector('span'), original = label.textContent;
      copyBtn.setAttribute('aria-disabled', 'true');
      try {
        await win.navigator.clipboard.writeText(copyBtn.dataset.address);
        copyBtn.classList.add('copied');
        label.textContent = copyBtn.dataset.done;
      } catch {
        if (!copyBtn.isConnected) return;
        const link = doc.querySelector('a[href^="mailto:"]');
        if (link) {
          const range = doc.createRange();
          range.selectNodeContents(link);
          win.getSelection().removeAllRanges();
          win.getSelection().addRange(range);
        }
      }
      win.setTimeout(() => {
        copyBtn.removeAttribute('aria-disabled');
        label.textContent = original;
        copyBtn.classList.remove('copied');
      }, 1600);
      return;
    }

    const flipBtn = event.target.closest('[data-flip]');
    const face = event.target.closest('.card[data-ready] .face');
    if (!flipBtn && (!face || event.target.closest('a, button'))) return;
    const el = (flipBtn || face).closest('.card');
    if (!el) return;
    el.classList.toggle('turned');
    sync(el);
    if (flipBtn) {
      const next = el.querySelector(el.classList.contains('turned') ? '.back [data-flip]' : '.front [data-flip]');
      next?.focus();
    }
  });
}
