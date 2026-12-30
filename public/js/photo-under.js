// ─── There's another photo behind the photo ───
//
// Pull the print far enough to one side and its edge shows; pull the tape off and there it is. Which one
// depends on the day and on Seattle's weather. It's only fetched once someone reaches for the print.
const seattle = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });

// 'rain', 'winter', 'spring', 'summer', 'fall' or 'christmas', for a day ('2027-10-20') and a climate (climate.js)
export function pick(iso, climate) {
  const md = iso.slice(5);
  if (md >= '12-24' && md <= '12-26') return 'christmas';
  if (climate?.snow > 0) return 'winter';
  if (climate?.rain > 0.2) return 'rain';
  return ['winter', 'spring', 'summer', 'fall'][Math.floor((Number(iso.slice(5, 7)) % 12) / 3)];
}

// Where the face is in each, on a print 272 across: its middle, then how far around it is kept clear. The fall one
// has its back to us
const PEOPLE = { rain: [131, 146, 34, 38], winter: [82, 180, 50, 44], spring: [174, 140, 38, 40], summer: [120, 118, 66, 76], fall: [-900, -900, 9, 9], christmas: [102, 130, 36, 42] };

export function under(fig, climate, ready = () => {}) {
  let el = null;
  let which = '';
  let shown = '';
  function place() {
    if (el) Object.assign(el.style, { left: `${fig.offsetLeft}px`, top: `${fig.offsetTop}px`, width: `${fig.offsetWidth}px`, height: `${fig.offsetHeight}px` });
  }
  async function fetchIt() {
    const want = pick(seattle(), climate());
    // The one that's there stays while the print is off the wall
    if (want === which || fig.classList.contains('loose')) return;
    which = want;
    const img = Object.assign(new Image(480, 600), { alt: '', src: `/img/under/${want}.webp`, draggable: false });
    try { await img.decode(); } catch { which = ''; return; }
    if (which !== want) return;
    el?.remove();
    el = document.createElement('div');
    el.className = 'under';
    el.setAttribute('aria-hidden', 'true');
    el.append(document.createElement('span'));
    el.firstChild.append(img);
    place();
    fig.before(el);
    shown = want;
    ready();
  }
  for (const type of ['pointerenter', 'pointerdown', 'focusin', 'click']) fig.addEventListener(type, fetchIt, { passive: true, capture: true });
  window.addEventListener('resize', place, { passive: true });
  return { get card() { return el?.firstChild; }, get person() { return PEOPLE[shown]; } };
}
