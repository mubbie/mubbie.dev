export function departures(doc) {
  const win = doc.defaultView;
  function flip(row) {
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const tile of row.querySelectorAll('.tile')) {
      const glyph = tile.querySelector('.glyph');
      const face = glyph ? glyph.textContent : tile.textContent;
      tile.dataset.face = face;
      const leaf = doc.createElement('span');
      leaf.className = 'leaf';
      leaf.setAttribute('aria-hidden', 'true');
      leaf.dataset.face = face;
      tile.append(leaf);
    }
    row.classList.add('flip');
    win.setTimeout(() => {
      row.classList.remove('flip');
      row.querySelectorAll('.tile').forEach((tile) => { delete tile.dataset.face; });
      row.querySelectorAll('.leaf').forEach((leaf) => leaf.remove());
    }, 560);
  }
  function arrange(event) {
    const letters = new Intl.Segmenter(doc.documentElement.lang);
    let count = 0;
    for (const line of doc.querySelectorAll('.split')) {
      const text = line.textContent;
      if (text.length > 80 || line.querySelector('.tile') || count > 1400) continue;
      const isHero = line.matches('h1');
      const parts = text.split(' ').map((word) => {
        const group = doc.createElement('span');
        group.className = 'word';
        if (isHero || line.matches('.year')) group.setAttribute('aria-hidden', 'true');
        const split = !line.matches('.dest') && /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{M}\p{N}\p{P}]+$/u.test(word);
        const faces = split ? [...letters.segment(word)].map((s) => s.segment) : [word];
        for (const face of faces) {
          const tile = doc.createElement('span');
          tile.className = 'tile';
          const glyph = doc.createElement('span');
          glyph.className = 'glyph';
          glyph.textContent = isHero && split ? face.toLocaleUpperCase(doc.documentElement.lang) : face;
          tile.append(glyph);
          tile.style.setProperty('--wait', (count++ % 14) * 18 + 'ms');
          group.append(tile);
        }
        return group;
      });
      // Keep the real text readable in one breath for screen readers, never spelled out letter by letter.
      const nodes = parts.flatMap((word, i) => (i ? [' ', word] : [word]));
      if (isHero) {
        const hidden = doc.createElement('span');
        hidden.className = 'sr-only';
        hidden.textContent = text;
        line.replaceChildren(hidden, ...nodes);
      } else if (line.matches('.year')) {
        line.setAttribute('role', 'group');
        line.setAttribute('aria-label', text);
        line.replaceChildren(...nodes);
      } else {
        line.replaceChildren(...nodes);
      }
      if (!event && count < 140) flip(line);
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
