// ─── The small button by my email address: copies it, for anyone without a mail app ───

export function initCopyMail(root = document) {
  const button = root.querySelector('.copy-mail');
  if (!button) return;
  const mail = button.parentElement.querySelector('a[href^="mailto:"]');
  const note = button.parentElement.querySelector('.mail-note');
  let timer = 0;
  button.addEventListener('click', async () => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(mail.textContent.trim());
    } catch {
      // No clipboard here (an old browser, or no permission), so the address is picked out to copy by hand
      copied = false;
      getSelection().selectAllChildren(mail);
    }
    button.classList.toggle('done', copied);
    note.textContent = copied ? 'copied' : 'selected';
    note.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.classList.remove('done');
      note.classList.remove('on');
      // The words go once they have faded
      timer = setTimeout(() => { note.textContent = ''; }, 250);
    }, 1800);
  });
  button.hidden = false;
}
