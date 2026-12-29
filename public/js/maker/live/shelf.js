// Each row has its own reading space. With the script off all the notes stay in the page.
export function shelf(doc) {
  function open(book, toggle = false) {
    const row = book.closest('section');
    const selected = toggle && book.getAttribute('aria-expanded') === 'true' ? null : book;
    row.querySelectorAll('button').forEach((button) => button.setAttribute('aria-expanded', button === selected));
    row.querySelectorAll('article').forEach((note) => note.classList.toggle('open', note.id === selected?.getAttribute('aria-controls')));
    row.classList.add('ready');
  }
  const arrange = () => doc.querySelectorAll('.books [aria-expanded=true]').forEach((book) => open(book));
  arrange();
  doc.addEventListener('redraw', arrange);
  doc.addEventListener('click', (event) => {
    const book = event.target.closest('.books button');
    if (book) open(book, true);
  });
}
