// A pen lifts between strokes. Longer strokes take more of the time.
export function letter(doc) {
  const win = doc.defaultView;
  doc.addEventListener('click', (event) => {
    const signature = event.target.closest('.signature');
    if (!signature || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const paths = [...signature.querySelectorAll('path')];
    const lengths = paths.map((path) => path.getTotalLength());
    const total = lengths.reduce((sum, length) => sum + length, 0);
    if (!total) return;
    let delay = 0;
    paths.forEach((path, i) => {
      const duration = 950 * lengths[i] / total;
      path.getAnimations().forEach((a) => a.cancel());
      path.animate({ strokeDasharray: ['1', '1'], strokeDashoffset: [1, 0] }, { duration, delay, fill: 'backwards' });
      delay += duration;
    });
  });
}
