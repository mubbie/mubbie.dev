// The list can be cut down to one kind of thing, and sorted by year or by kind. Both ways of choosing a kind
// (the buttons on a wide page, the menu on a narrow one) follow the same choice.
export function index(doc) {
  const win = doc.defaultView;
  function enable() {
    const tools = doc.querySelector('.tools');
    if (tools) tools.hidden = false;
  }
  function arrange() {
    const kind = doc.querySelector('select').value;
    const list = doc.querySelector('ol'), rows = [...list.children];
    const sort = doc.querySelector('[data-sort][aria-pressed=true]').dataset.sort;
    doc.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === kind));
    const order = ['work', 'made', 'writing', 'jobs'];
    rows.sort((a, b) => {
      const group = order.indexOf(a.dataset.kind) - order.indexOf(b.dataset.kind);
      return (sort === 'kind' && group) || a.dataset.order - b.dataset.order;
    });
    // A year is printed once, so each row has to know whether the row above it already said it
    let above;
    for (const row of rows) {
      row.hidden = kind !== 'all' && kind !== row.dataset.kind;
      if (!row.hidden) {
        row.classList.toggle('same', above?.dataset.year === row.dataset.year && (sort === 'year' || above.dataset.kind === row.dataset.kind));
        above = row;
      }
      list.append(row);
    }
  }
  // Where the browser can, the rows slide to their new places
  const slide = () => (doc.startViewTransition && !win.matchMedia('(prefers-reduced-motion: reduce)').matches ? doc.startViewTransition(arrange) : arrange());

  enable();
  doc.addEventListener('redraw', enable);
  doc.addEventListener('change', (e) => { if (e.target.matches('.tools select')) slide(); });
  doc.addEventListener('click', (e) => {
    const button = e.target.closest('.tools button');
    if (!button) return;
    if (button.dataset.filter) doc.querySelector('select').value = button.dataset.filter;
    else doc.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b === button));
    slide();
  });
}
