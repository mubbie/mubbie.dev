// Re-order the Swiss directory by year or kind, and filter by category while keeping clean numbering.
export function index(doc) {
  const KIND_ORDER = ['work', 'made', 'writing', 'jobs', 'links'];

  const activate = () => {
    doc.querySelectorAll('[data-controls]').forEach((bar) => { bar.dataset.live = '1'; });
  };

  const render = (archive) => {
    const dir = archive.querySelector('.dir');
    if (!dir) return;
    const sort = archive.querySelector('[data-sort][aria-pressed="true"]')?.dataset.sort || 'year';
    const filter = archive.querySelector('[data-filter][aria-pressed="true"]')?.dataset.filter || 'all';
    const width = Number(dir.dataset.width) || 2;
    const rows = [...dir.querySelectorAll('.row')];

    rows.sort((a, b) => {
      if (sort === 'kind') {
        const ka = KIND_ORDER.indexOf(a.dataset.kind), kb = KIND_ORDER.indexOf(b.dataset.kind);
        if (ka !== kb) return ka - kb;
      }
      return Number(a.dataset.order) - Number(b.dataset.order);
    });

    let seen = '', n = 0;
    for (const row of rows) {
      const show = filter === 'all' || row.dataset.kind === filter;
      row.hidden = !show;
      const bar = row.querySelector('.group-bar');
      if (show && sort === 'kind' && filter === 'all' && row.dataset.kind !== seen) {
        seen = row.dataset.kind;
        row.dataset.groupHead = '1';
        if (bar) bar.textContent = row.dataset.label || '';
      } else {
        delete row.dataset.groupHead;
        if (bar) bar.textContent = '';
      }
      if (show) {
        n += 1;
        const num = row.querySelector('.num');
        if (num) num.textContent = String(n).padStart(width, '0');
      }
      dir.appendChild(row);
    }
    const tally = doc.querySelector('[data-tally]');
    if (tally) tally.textContent = String(n).padStart(width, '0');
  };

  activate();
  doc.addEventListener('redraw', activate);

  doc.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-controls] button');
    if (!btn) return;
    const group = btn.closest('[role="group"]');
    if (!group) return;
    group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const archive = btn.closest('.archive');
    if (archive) render(archive);
  });
}
