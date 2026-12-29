// Both filter controls follow the same choice as the page changes width.
export function index(doc) {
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
    let n = 0;
    for (const row of rows) {
      row.hidden = kind !== 'all' && kind !== row.dataset.kind;
      if (!row.hidden) row.querySelector('.num').textContent = String(++n).padStart(2, '0');
      list.append(row);
    }
  }
  enable();
  doc.addEventListener('redraw', enable);
  doc.addEventListener('change', (e) => { if (e.target.matches('.tools select')) arrange(); });
  doc.addEventListener('click', (e) => {
    const button = e.target.closest('.tools button');
    if (!button) return;
    if (button.dataset.filter) doc.querySelector('select').value = button.dataset.filter;
    else doc.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b === button));
    arrange();
  });
}
