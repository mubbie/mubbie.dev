// Split-flap letters that settle once on arrival and again when a departure row opens.
// Real text stays untouched in the DOM so screen readers and text selection always work.
export function departures(doc) {
  const win = doc.defaultView;
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const DIGITS = '0123456789';
  const JOINING = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u097F]/;
  let active = [];

  const still = () => win.matchMedia('(prefers-reduced-motion: reduce)').matches || win.matchMedia('print').matches;
  const clearAll = () => {
    for (const stop of active) stop();
    active = [];
  };

  const flapOne = (el, delay = 0, duration = 320) => {
    const txt = el.querySelector('.txt');
    if (!txt || still()) return;
    const target = txt.textContent || '';
    if (!target.trim()) return;

    // For joining scripts (such as Arabic) or very long text, use a clean mechanical plate shutter
    // rather than splitting characters, so cursive letterforms stay intact.
    if (JOINING.test(target) || doc.documentElement.dir === 'rtl' || target.length > 72) {
      let t1 = 0, t2 = 0;
      t1 = win.setTimeout(() => {
        el.classList.add('is-shutter');
        t2 = win.setTimeout(() => el.classList.remove('is-shutter'), 240);
      }, delay);
      active.push(() => { win.clearTimeout(t1); win.clearTimeout(t2); el.classList.remove('is-shutter'); });
      return;
    }

    const vis = doc.createElement('span');
    vis.className = 'flap-vis';
    vis.setAttribute('aria-hidden', 'true');
    el.appendChild(vis);
    el.classList.add('is-flapping');

    const chars = [...target];
    let raf = 0, start = 0, lastStep = -1, done = false;

    const finish = () => {
      if (done) return;
      done = true;
      win.cancelAnimationFrame(raf);
      el.classList.remove('is-flapping');
      vis.remove();
    };

    const tick = (now) => {
      if (!start) start = now + delay;
      if (now < start) { raf = win.requestAnimationFrame(tick); return; }
      const p = Math.min(1, (now - start) / duration);
      if (p >= 1) { finish(); return; }
      const step = Math.floor((now - start) / 44);
      if (step !== lastStep) {
        lastStep = step;
        const locked = Math.floor(p * chars.length);
        let out = '';
        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          if (i < locked || !/[A-Za-z0-9]/.test(ch)) { out += ch; continue; }
          if (ch >= '0' && ch <= '9') {
            out += DIGITS[(i * 3 + step * 3 + ch.charCodeAt(0)) % 10];
          } else {
            const g = LETTERS[(i * 5 + step * 4 + ch.charCodeAt(0)) % 26];
            out += ch >= 'a' && ch <= 'z' ? g.toLowerCase() : g;
          }
        }
        vis.textContent = out;
      }
      raf = win.requestAnimationFrame(tick);
    };

    raf = win.requestAnimationFrame(tick);
    active.push(finish);
  };

  const arrive = () => {
    clearAll();
    if (still()) return;
    const rows = [...doc.querySelectorAll('.board .rows > li')].slice(0, 14);
    rows.forEach((li, i) => {
      li.querySelectorAll('.row .flap').forEach((el) => flapOne(el, i * 20, 260));
    });
  };

  arrive();
  doc.addEventListener('redraw', arrive);

  // Settle any active flap immediately and open details drawers for clean printing.
  win.addEventListener('beforeprint', () => {
    clearAll();
    doc.querySelectorAll('details.entry:not([open])').forEach((d) => { d.dataset.printOpen = '1'; d.open = true; });
  });
  win.addEventListener('afterprint', () => {
    doc.querySelectorAll('details.entry[data-print-open]').forEach((d) => { d.open = false; delete d.dataset.printOpen; });
  });

  // Opening a row flaps its title/status and newly revealed note into place once.
  doc.addEventListener('toggle', (e) => {
    const details = e.target;
    if (!(details instanceof win.HTMLDetailsElement) || !details.classList.contains('entry') || !details.open || details.dataset.printOpen) return;
    details.querySelectorAll('.flap').forEach((el, i) => flapOne(el, i * 35, 280));
  }, true);
}
