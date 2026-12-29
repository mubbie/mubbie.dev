export function departures(doc) {
  const win = doc.defaultView;
  function flip(row) {
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const tile of row.querySelectorAll('.tile')) {
      const leaf = doc.createElement('span');
      leaf.className = 'leaf';
      leaf.setAttribute('aria-hidden', 'true');
      leaf.dataset.face = tile.textContent;
      tile.replaceChildren(tile.textContent, leaf);
    }
    row.classList.add('flip');
    win.setTimeout(() => {
      row.classList.remove('flip');
      row.querySelectorAll('.leaf').forEach((leaf) => leaf.remove());
    }, 475);
  }
  function arrange(event) {
    const letters = new Intl.Segmenter(doc.documentElement.lang);
    let count = 0;
    for (const line of doc.querySelectorAll('.split')) {
      const text = line.textContent;
      // Keep joining scripts on one plate per word, and long passages in ordinary type.
      if (text.length > 80 || line.querySelector('.tile') || count > 1400) continue;
      const parts = text.split(' ').map((word) => {
        const group = doc.createElement('span');
        group.className = 'word';
        const split = !line.matches('.destination') && /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{M}\p{N}\p{P}]+$/u.test(word);
        const faces = split ? [...letters.segment(word)].map((s) => s.segment) : [word];
        for (const face of faces) {
          const tile = doc.createElement('span');
          tile.className = 'tile';
          tile.textContent = face;
          tile.style.setProperty('--wait', (count++ % 12) * 16 + 'ms');
          group.append(tile);
        }
        return group;
      });
      // A name or a year should be read in one breath, not spelled out.
      if (line.matches('h1')) line.setAttribute('aria-label', text);
      if (line.matches('.year')) {
        line.setAttribute('role', 'group');
        line.setAttribute('aria-label', text);
        parts.forEach((word) => word.setAttribute('aria-hidden', 'true'));
      }
      line.replaceChildren(...parts.flatMap((word, i) => i ? [' ', word] : [word]));
      if (!event && count < 125) flip(line);
    }
  }
  arrange();
  doc.addEventListener('redraw', arrange);
  doc.addEventListener('toggle', (e) => {
    if (e.target.matches('details[open]:not([data-print])')) flip(e.target.querySelector('summary'));
  }, true);
  win.addEventListener('beforeprint', () => {
    for (const row of doc.querySelectorAll('details:not([open])')) { row.dataset.print = ''; row.open = true; }
  });
  win.addEventListener('afterprint', () => {
    for (const row of doc.querySelectorAll('details[data-print]')) { row.open = false; delete row.dataset.print; }
  });
}
