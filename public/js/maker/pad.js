// A pad to sign on. The strokes are kept as one SVG path in a box 144 wide and 64 tall.
const W = 144, H = 64;
export function mountPad(root, path, done) {
  root.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${path ? 'Your signature' : 'Empty signature pad'}"><line x1="8" x2="${W - 8}" y1="52" y2="52"/><path d="${/^[MLQ\d\s.,-]*$/.test(path ?? '') ? path ?? '' : ''}"/></svg><button type="button" class="st-link"${path ? '' : ' hidden'}>Clear it</button>`;
  const svg = root.querySelector('svg'), ink = root.querySelector('path'), clear = root.querySelector('button');
  let strokes = ink.getAttribute('d'), points = null;
  const at = (e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H].map((n, i) => +Math.max(1, Math.min([W, H][i] - 1, n)).toFixed(1)); };
  svg.addEventListener('pointerdown', (e) => { e.preventDefault(); svg.setPointerCapture(e.pointerId); points = [at(e)]; });
  svg.addEventListener('pointermove', (e) => {
    if (!points) return;
    for (const p of (e.getCoalescedEvents?.() ?? [e]).concat(e).map(at)) { const [x, y] = points.at(-1); if (Math.hypot(p[0] - x, p[1] - y) > 0.9) points.push(p); }
    ink.setAttribute('d', strokes + draw(points));
  });
  const end = () => { if (points?.length > 1) { strokes += draw(points); svg.setAttribute('aria-label', 'Your signature'); clear.hidden = false; done(strokes); } points = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  clear.addEventListener('click', () => { strokes = ''; ink.setAttribute('d', ''); clear.hidden = true; svg.setAttribute('aria-label', 'Empty signature pad'); done(''); });
}
// Smoothed through the middle of each pair of points, the way ink runs
const draw = (p) => (p.length < 2 ? '' : `M${p[0].join(',')}${p.slice(1, -1).map(([x, y], i) => `Q${x},${y} ${((x + p[i + 2][0]) / 2).toFixed(1)},${((y + p[i + 2][1]) / 2).toFixed(1)}`).join('')}L${p.at(-1).join(',')}`);
