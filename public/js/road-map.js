// Seattle to San Diego on /places: a map of the coast with the road on it, and a car that drives it.
// The stops and their miles come from places.json. The road and the state lines come from
// /data/pch-map.json (scripts/pch-map.mjs builds it), fetched once the map is about to scroll in.
// Each stop is a button that drives the car there. The car pauses and replays the whole drive.
import { fetchJSON } from './dom.js';
import { textScale } from './util.js';

export const CAR_SVG = `<svg viewBox="0 0 36 20" aria-hidden="true">
  <rect x="7" y="0.4" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="7" y="16.2" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="23.6" y="0.4" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="23.6" y="16.2" width="6.4" height="3.4" rx="1.2" fill="#1c1c1e"/>
  <rect x="1.2" y="2.4" width="33.6" height="15.2" rx="5.6" fill="currentColor" stroke="var(--bg)" stroke-width="1.2" paint-order="stroke"/>
  <path d="M28.6 5.4q1.6 4.6 0 9.2" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".9"/>
  <path d="M20.6 4.4h3.2c1.9 1.3 2.8 3.4 2.8 5.6s-.9 4.3-2.8 5.6h-3.2c.7-1.8 1.1-3.7 1.1-5.6s-.4-3.8-1.1-5.6Z" fill="#1f2a36"/>
  <rect x="11.6" y="5" width="8.6" height="10" rx="2" fill="#fff" fill-opacity=".2"/>
  <path d="M8.4 5.2h2.6c-.5 1.5-.8 3.1-.8 4.8s.3 3.3.8 4.8H8.4c-.6-1.5-.9-3.1-.9-4.8s.3-3.3.9-4.8Z" fill="#1f2a36" fill-opacity=".85"/>
  <rect x="32.7" y="4" width="1.7" height="3.2" rx=".85" fill="#ffe08a"/>
  <rect x="32.7" y="12.8" width="1.7" height="3.2" rx=".85" fill="#ffe08a"/>
  <rect x="1.5" y="4.4" width="1.2" height="2.8" rx=".6" fill="#7a1b0c"/>
  <rect x="1.5" y="12.8" width="1.2" height="2.8" rx=".6" fill="#7a1b0c"/>
</svg>`;

// Where each stop's name sits, by hand so none of them collide. Phone, then wide screens
const LABELS = {
  phone: [[182, 32], [112, 74], [176, 106], [110, 146], [188, 182], [97, 214], [134, 326], [196, 352], [146, 378], [202, 398], [176, 418], [200, 446], [200, 476], [200, 506], [264, 430], [236, 536], [236, 564], [236, 592]],
  wide: [[268, 36], [178, 84], [258, 112], [174, 161], [272, 198], [175, 236], [216, 352], [284, 384], [228, 402], [284, 432], [262, 452], [288, 486], [304, 520], [318, 554], [372, 466], [392, 504], [392, 538], [392, 572]],
};
const PHONE = { width: 350, height: 612, scale: 31, x: 160, y: 32, pin: 3 };
const WIDE = { width: 540, height: 600, scale: 34, x: 242, y: 36, pin: 4.2 };
const SEATTLE = [-122.33, 47.606];
// The whole drive takes about this long, and a hop between stops at most about a second
const DRIVE_MS = 16000;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pathOf = (pts) => 'M' + pts.map(([x, y]) => `${+x.toFixed(1)},${+y.toFixed(1)}`).join('L');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let maps = 0;

export function mountRoadMap(el, place) {
  const stops = place.stops;
  const last = stops.length - 1;
  const total = stops[last].mile;
  const id = `map${++maps}`;
  el.innerHTML = `<div class="diagram"><div class="canvas"><svg class="plot" aria-hidden="true"></svg><ol class="targets" aria-label="Stops from ${stops[0].name} to ${stops[last].name}"></ol>
    <button type="button" class="road-car" aria-label="Drive it" hidden>${CAR_SVG}</button></div></div><div class="readout"><div class="focus"><strong></strong><small></small></div></div>`;
  const box = el.querySelector('.diagram');
  const canvas = el.querySelector('.canvas');
  const svg = el.querySelector('.plot');
  const list = el.querySelector('.targets');
  const car = el.querySelector('.road-car');
  const [here, ahead] = el.querySelectorAll('.focus > *');

  let data = null;
  let layout = null;
  let paths = [];
  let lengths = [];
  let points = [];
  let mile = reducedMotion.matches ? total : 0;
  let running = false;
  let driven = reducedMotion.matches;
  let parked = false, visible = false, timer = 0, destination = total, touring = true;
  let frame = 0;

  const targets = stops.map((s, i) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'target';
    btn.textContent = s.name;
    btn.setAttribute('aria-label', `${s.name}, mile ${fmt(s.mile)}`);
    btn.tabIndex = -1;
    btn.addEventListener('click', () => drive(s.mile, false));
    li.append(btn);
    list.append(li);
    return btn;
  });
  // One Tab stop for every stop. The arrows, Home and End move between them and drive there
  list.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const n = targets.indexOf(e.target);
    if (n < 0 || !(e.key in keys || e.key === 'Home' || e.key === 'End')) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? last : Math.max(0, Math.min(last, n + keys[e.key]));
    targets[next].focus();
    drive(stops[next].mile, false);
  });
  car.addEventListener('click', () => {
    parked = false;
    if (running) stop();
    // Without motion the car goes back to the start, or straight to the end
    else if (reducedMotion.matches && mile >= total) drive(0, false);
    else drive(total, true);
  });
  svg.addEventListener('click', (e) => {
    const r = svg.getBoundingClientRect();
    const k = r.width / layout.width;
    const near = points.map(([x, y], i) => ({ i, d: Math.hypot(x * k + r.left - e.clientX, y * k + r.top - e.clientY) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 20) drive(stops[near.i].mile, false);
  });

  // The map's shape for this width. Phones get their own layout, scaled down a little on small ones
  function shape() {
    // Measured in the design's own pixels, and set in rem, so the map grows with the reader's text size
    const w = el.clientWidth / textScale();
    const phone = w < WIDE.width;
    const L = phone ? PHONE : WIDE;
    const k = phone ? Math.min(1, w / L.width) : 1;
    el.classList.toggle('is-phone', phone);
    el.classList.toggle('is-beside', !phone && w >= 860);
    box.style.height = `${L.height * k / 16}rem`;
    return { w, phone, L, k };
  }
  function draw() {
    const { w, phone, L, k } = shape();
    if (!w || !data) return;
    const W = phone ? Math.max(L.width, w / k) : L.width;
    layout = { ...L, width: W };
    // The stop names have their places now; until here they'd all sit in one corner
    el.classList.add('drawn');
    canvas.style.width = `${W / 16}rem`;
    canvas.style.height = `${L.height / 16}rem`;
    canvas.style.transform = k < 1 ? `scale(${k})` : '';
    const cos = Math.cos(41 * Math.PI / 180);
    const project = ([lng, lat]) => [L.x + (lng - SEATTLE[0]) * L.scale * cos, L.y + (SEATTLE[1] - lat) * L.scale];
    const land = data.land.map((r) => r.map(project)).filter((r) => r.some(([x, y]) => x > -10 && x < W + 10 && y > -10 && y < L.height + 10));
    const lines = data.legs.map((l) => l.map(project));
    points = [lines[0][0], ...lines.map((l) => l.at(-1))];
    // The land fades out at every edge
    const fade = (axis, inset) => `<linearGradient id="${id}-f${axis}"${axis === 'y' ? ' x2="0" y2="1"' : ''}><stop stop-color="white" stop-opacity="0"/><stop offset="${inset}" stop-color="white"/><stop offset="${1 - inset}" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="${id}-m${axis}"><rect width="${W}" height="${L.height}" fill="url(#${id}-f${axis})"/></mask>`;
    let links = '';
    const at = LABELS[phone ? 'phone' : 'wide'];
    points.forEach(([x, y], i) => {
      const [lx, ly] = at[i];
      const right = lx > x;
      const d = right ? 1 : -1;
      links += `<path class="link" data-i="${i}" d="${pathOf([[x, y], [lx - 10 * d, ly], [lx - 3 * d, ly]])}"/>`;
      const t = targets[i];
      t.className = `target ${right ? 'right' : 'left'}`;
      t.style.left = `${lx / 16}rem`;
      t.style.top = `${ly / 16}rem`;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${L.height}`);
    svg.innerHTML = `<defs>${fade('x', 0.085)}${fade('y', 0.17)}</defs>`
      + `<g mask="url(#${id}-my)"><g mask="url(#${id}-mx)"><path class="land" d="${land.map((r) => pathOf(r) + 'Z').join('')}"/></g></g>`
      + links
      + lines.map((l) => `<path class="base" d="${pathOf(l)}"/><path class="past" d="${pathOf(l)}"/>`).join('')
      + points.map(([x, y]) => `<circle class="stop-pin" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${L.pin}"/>`).join('');
    paths = [...svg.querySelectorAll('.past')];
    lengths = paths.map((p) => p.getTotalLength());
    paths.forEach((p, i) => { p.style.strokeDasharray = lengths[i]; });
    active = -1;
    car.hidden = false;
    paint(mile);
  }

  let active = -1;
  function paint(m) {
    mile = m;
    if (!paths.length) return;
    const i = Math.max(0, stops.findLastIndex((s) => s.mile <= m));
    const j = Math.min(i, last - 1);
    const t = (m - stops[j].mile) / (stops[j + 1].mile - stops[j].mile);
    const len = t * lengths[j];
    const pt = paths[j].getPointAtLength(len);
    const a = paths[j].getPointAtLength(Math.max(0, len - 15));
    const b = paths[j].getPointAtLength(Math.min(lengths[j], len + 15));
    const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    car.style.transform = `translate(${(pt.x / 16).toFixed(3)}rem, ${(pt.y / 16).toFixed(3)}rem) rotate(${angle.toFixed(1)}deg)`;
    paths.forEach((p, n) => { p.style.strokeDashoffset = n < j ? 0 : n === j ? lengths[n] - len : lengths[n]; });
    car.setAttribute('aria-label', running ? 'Pause the drive' : m >= total ? (reducedMotion.matches ? `Back to ${stops[0].name}` : 'Drive it again') : m > 0 ? 'Keep driving' : 'Drive it');
    car.classList.toggle('is-driving', running);
    const next = stops[i + 1];
    ahead.textContent = next ? `${next.mile - m < 0.5 ? '<1' : fmt(next.mile - m)} mi to ${next.name}` : 'End of the road';
    if (active === i) return;
    active = i;
    svg.querySelectorAll('.stop-pin').forEach((p, n) => p.classList.toggle('passed', n <= i));
    svg.querySelectorAll('.link').forEach((p) => p.classList.toggle('active', Number(p.dataset.i) === i));
    targets.forEach((btn, n) => {
      btn.setAttribute('aria-pressed', String(n === i));
      btn.tabIndex = n === i ? 0 : -1;
    });
    here.textContent = stops[i].name;
  }

  // The whole drive goes at a steady pace. A hop to one stop eases in and out
  function drive(to, all) {
    cancelAnimationFrame(frame);
    driven = true; parked = false; destination = to; touring = all;
    if (all && mile >= total) paint(0);
    const from = mile;
    if (reducedMotion.matches || from === to) {
      running = false;
      return paint(to);
    }
    const ms = all ? DRIVE_MS * Math.abs(to - from) / total : Math.min(950, 320 + Math.abs(to - from) * 0.3);
    const start = performance.now();
    running = true;
    const step = (now) => {
      // The first frame's time can be a little before start
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      running = t < 1;
      paint(t === 1 ? to : from + (to - from) * (all ? t : t * t * (3 - 2 * t)));
      if (running) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(frame);
    running = false;
    paint(mile);
  }

  // Fetch the map when it gets close, drive once when it's on screen, and pause while it's away
  // One request however many observers ask, and one place that handles its failure
  let loading = null;
  const load = () => {
    loading ??= fetchJSON('/data/pch-map.json')
      .then((d) => { data = d;
        draw();
        let width=el.clientWidth/textScale();
        new ResizeObserver(() => {
          const next=el.clientWidth/textScale();
          if (width===next) return;
          width=next;
          requestAnimationFrame(draw);
        }).observe(el); })
      .catch((err) => {
        box.hidden = true;
        const route = document.createElement('ol');
        route.className = 'coast-stops';
        route.setAttribute('aria-label','Coast stops');
        for(const {name,mile} of stops) {
          const li = document.createElement('li'), distance = document.createElement('span');
          distance.textContent = fmt(mile)+' mi';
          li.append(name,distance);
          route.append(li);
        }
        el.replaceChildren(route);
        throw err;
      });
    return loading;
  };
  // Its room is held until the map is in, with a line of text in the readout, so nothing below it moves
  shape();
  here.textContent = stops[0].name;
  ahead.textContent = '\u00a0';
  if (!('IntersectionObserver' in window)) {
    load().catch(() => {});
    return;
  }
  const near = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { near.disconnect(); load().catch(() => {}); }
  }, { rootMargin: '600px 0px' });
  near.observe(el);
  function sync() {
    clearTimeout(timer);
    if (!visible || document.hidden) {
      if (running) { stop(); parked = true; }
      return;
    }
    if (parked) drive(destination, touring);
    else if (!driven && !reducedMotion.matches) timer = setTimeout(() => {
      load().then(() => {
        if (visible && !document.hidden && !driven && !reducedMotion.matches) drive(total,true);
      }, () => {});
    },350);
  }
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { stop(); driven = true; parked = false; paint(total); }
  });
  document.addEventListener('visibilitychange',sync);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .35;
    sync();
  }, {threshold:[0,.35]});
  seen.observe(box);
}
