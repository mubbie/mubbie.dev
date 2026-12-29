// The ribbon in the margin keeps your place. It slides to the piece of writing you open, and it's
// still there when you come back another day.
export function notebook(doc) {
  const win = doc.defaultView;
  const kept = () => { try { return win.localStorage.getItem('place'); } catch { return null; } };
  const keep = (id) => { try { win.localStorage.setItem('place', id); } catch { /* it lasts until the page closes */ } };
  let at = kept();

  // Lay the ribbon beside the piece it's keeping, or the first one
  const lay = () => {
    const main = doc.querySelector('main'), piece = (at && doc.getElementById(at)) || doc.querySelector('.writing article');
    if (main && piece) main.style.setProperty('--place', `${piece.offsetTop}px`);
  };
  // Pieces opening and closing move everything under them, and the ribbon has to follow
  const follow = new win.ResizeObserver(lay);
  const arrive = () => {
    const piece = at && doc.getElementById(at)?.querySelector('details');
    if (piece) piece.open = true;
    follow.disconnect();
    if (doc.querySelector('main')) follow.observe(doc.querySelector('main'));
    lay();
  };
  arrive();
  doc.addEventListener('redraw', arrive);

  doc.addEventListener('click', (e) => {
    const piece = e.target.closest('.writing summary')?.closest('article');
    if (!piece || piece.querySelector('details').open) return;
    at = piece.id;
    keep(at);
    lay();
  });

  // Paper can't be pressed, so every piece is opened for the printer and closed again after
  win.addEventListener('beforeprint', () => doc.querySelectorAll('.writing details:not([open])').forEach((d) => { d.open = true; d.dataset.shut = ''; }));
  win.addEventListener('afterprint', () => doc.querySelectorAll('.writing details[data-shut]').forEach((d) => { d.open = false; delete d.dataset.shut; }));
}
