export function trail(doc) {
  function choose(stop, toggle = false) {
    const stage = stop.closest('.stage');
    const stops = [...stage.querySelectorAll('button')];
    const previous = stops.findIndex((button) => button.getAttribute('aria-expanded') === 'true');
    const index = toggle && stops[previous] === stop ? -1 : stops.indexOf(stop);
    stops.forEach((button, i) => button.setAttribute('aria-expanded', i === index));
    stage.querySelectorAll('.pin').forEach((pin, i) => pin.classList.toggle('on', i === index));

    // Trace one stretch at a time, working backwards when retracing the route.
    const duration = 550 / Math.max(1, Math.abs(index - previous));
    stage.querySelectorAll('.track').forEach((leg, i) => {
      const order = index > previous ? i - Math.max(0, previous) : previous - 1 - i;
      leg.style.transitionDuration = duration + 'ms';
      leg.style.transitionDelay = Math.max(0, order) * duration + 'ms';
      leg.classList.toggle('on', i < index);
    });
    stage.classList.add('ready');
  }
  const draw = () => doc.querySelectorAll('.stage [aria-expanded=true]').forEach((stop) => choose(stop));
  draw();
  doc.addEventListener('redraw', draw);
  doc.addEventListener('click', (event) => {
    const stop = event.target.closest('.stage button');
    if (stop) choose(stop, true);
  });
}
