export function shelf(doc) {
  function set(book, open) {
    book.classList.toggle('out',open);
    book.querySelector('button').setAttribute('aria-expanded',String(open));
  }

  function setup() {
    const main = doc.querySelector('.shelf');
    if (!main) return;
    main.querySelectorAll('.book button').forEach(button => {
      set(button.closest('.book'),false);
    });
    main.classList.add('ready');
  }

  doc.addEventListener('redraw',setup);
  setup();

  doc.addEventListener('click',event => {
    const button = event.target.closest('.shelf .book button');
    if (!button) return;

    const book = button.closest('.book');
    const open = !book.classList.contains('out');
    doc.querySelectorAll('.shelf .out').forEach(other => set(other,false));
    set(book,open);

    if (open) book.querySelector('.note').scrollIntoView({block:'nearest'});
  });
}
