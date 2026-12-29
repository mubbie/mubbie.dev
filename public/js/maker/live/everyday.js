// The small things every site can do. Each looks for its own part of the page and leaves the rest alone.
export function everyday(doc) {
  const win = doc.defaultView, root = doc.documentElement;

  // The time where you are. Set data-clock to a time zone such as Europe/Lisbon
  const clock = () => doc.querySelectorAll('time[data-clock]').forEach((el) => {
    const say = (timeZone) => new Date().toLocaleTimeString(root.lang || [], { hour: 'numeric', minute: '2-digit', timeZone });
    try { el.textContent = say(el.dataset.clock || undefined); } catch { el.textContent = say(); }
  });
  clock();
  win.setInterval(clock, 5000);
  doc.addEventListener('redraw', clock);

  // A name as big as the page is sized by a guess at its letters. Some phones have wider ones, so a name
  // that breaks inside a word comes down until it doesn't. Where the design has a smallest size, it goes
  // under it. One that never fits is left as it was
  const broken = (el) => {
    const walk = doc.createTreeWalker(el, 4), range = doc.createRange();
    while (walk.nextNode()) for (const word of walk.currentNode.data.matchAll(/[^\s-]+/g)) {
      range.setStart(walk.currentNode, word.index);
      range.setEnd(walk.currentNode, word.index + word[0].length);
      const [first, ...rest] = [...range.getClientRects()].filter((r) => r.width > 1);
      if (rest.some((r) => Math.abs(r.top - first.top) > first.height / 2)) return true;
    }
    return false;
  };
  const fit = () => doc.querySelectorAll('[style*="--wide"]').forEach((el) => {
    const guess = el.dataset.wide ??= el.style.getPropertyValue('--wide');
    const size = () => parseFloat(win.getComputedStyle(el).fontSize);
    el.style.setProperty('--wide', guess);
    el.style.fontSize = '';
    for (let more = 1.04; more < 1.6 && broken(el); more += 0.04) el.style.setProperty('--wide', (guess * more).toFixed(2));
    for (let px = size() * 0.96; px > 20 && broken(el); px *= 0.96) el.style.fontSize = `${px.toFixed(1)}px`;
    if (broken(el)) { el.style.setProperty('--wide', guess); el.style.fontSize = ''; }
  });
  fit();
  doc.fonts?.ready.then(fit);
  doc.addEventListener('redraw', fit);
  win.addEventListener('resize', fit);

  // Light or dark. It follows the computer until someone picks
  const saved = () => { try { return win.localStorage.getItem('theme'); } catch { return null; } };
  if (doc.querySelector('[data-light]') && saved()) root.dataset.theme = saved();

  doc.addEventListener('click', async (e) => {
    // Your hello. Each press says it another way
    const hello = e.target.closest('[data-ways]');
    if (hello) { const ways = JSON.parse(hello.dataset.ways); hello.textContent = ways[(ways.indexOf(hello.textContent) + 1) % ways.length]; }

    if (e.target.closest('[data-light]')) {
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      try { win.localStorage.setItem('theme', root.dataset.theme); } catch { /* it lasts until the page closes */ }
      doc.dispatchEvent(new win.Event('redraw'));
    }

    // Copy an email address, and say so on the button for a moment
    const copy = e.target.closest('[data-copy]');
    if (copy && !copy.dataset.was) {
      copy.dataset.was = copy.textContent;
      try { await win.navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = copy.dataset.done; } catch { copy.textContent = copy.dataset.copy; }
      win.setTimeout(() => { copy.textContent = copy.dataset.was; delete copy.dataset.was; }, 1600);
    }
  });
}
