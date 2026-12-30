// ─── On repeat: the photo of me listening ───
//
// The print has weight. When a song starts it lifts off the page and sways. Now and then a cover
// on the shelves next to it can't help joining in. A new song makes the print hop, and the
// shelves feel it land. Tap the print and they feel that too.
//
// The page can't hear the music, so nothing here pretends to keep the beat. A visitor can, though:
// tap the print in time and it takes the beat from the finger, and the shelves fall in with it.
//
// It can be picked up and tugged about too, and flicked over: on the back is the cover of the song,
// with a button in the middle that plays and pauses it.

const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const spring = (x = 0) => ({ x, v: 0 });
const pull = (s, to, k, c, h) => {
  s.v += (-k * (s.x - to) - c * s.v) * h;
  s.x += s.v * h;
};
const still = (s, to, e) => Math.abs(s.x - to) < e && Math.abs(s.v) < e * 8;
const ease = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Three ways to sway, all smooth, all four counts long: a plain sway, one that lingers at each
// side, and one with a small second dip on the way over
const HALF = Math.PI / 2;
const SWAYS = [
  (p) => Math.sin(p * HALF),
  (p) => Math.tanh(1.5 * Math.sin(p * HALF)) / 0.905,
  (p) => 0.9 * Math.sin(p * HALF) + 0.27 * Math.sin(3 * p * HALF),
];

const REST = 3; // degrees: how the print lies when nothing plays (favorites.css)
const MID = 0.5; // degrees: what it sways around
const TILT = 7; // degrees: how far it turns to each side as it sways
const LEAD = 0.075; // seconds: a nod starts this early, so it lands on the count
// Pulled further, it gives less
const rubber = (d, most) => Math.sign(d) * most * (1 - Math.exp(-Math.abs(d) / most));
const NOW = () => performance.now() / 1000;

// look(id) finds a song's { title, cover }. first is what the back shows until a song has played:
// { title, art }, the art as SVG. press(play) starts or pauses the music, and turned() hears that
// someone has turned the photo over, so may want to
export function mount(section, { look, first, press, turned }) {
  const fig = section.querySelector('figure.me');
  if (!fig || fig.classList.contains('pl')) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Two shadows that stay on the page, and the print itself: a front and a back
  const make = (name, parent, tag = 'span') => {
    const el = document.createElement(tag);
    el.className = name;
    parent.append(el);
    return el;
  };
  const img = fig.querySelector('img');
  img.draggable = false;
  const far = make('pl-s pl-far', fig);
  const cast = make('pl-s pl-cast', fig);
  const turn = make('sr-only pl-turn', fig, 'button');
  turn.type = 'button';
  const card = make('pl-card', fig);
  const front = make('pl-side pl-front', card);
  front.append(img);
  const sheen = make('pl-sheen', front);
  const back = make('pl-side pl-back', card);
  const art = make('pl-art', back);
  const play = make('pl-play', back, 'button');
  play.type = 'button';
  play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl-on" d="M8 5.2v13.6L19 12z"/><path class="pl-off" d="M7.5 5.5h3.2v13H7.5zM13.3 5.5h3.2v13h-3.2z"/></svg>';
  const foot = make('pl-foot', back);
  const name = make('pl-name', foot);
  const bar = make('pl-bar', make('pl-track', foot));
  art.innerHTML = first.art;
  name.textContent = first.title;
  for (const el of [far, cast, sheen]) el.setAttribute('aria-hidden', 'true');
  fig.classList.add('pl');

  let playing = false;
  let song = null;
  let count = 0.65; // seconds per count of the sway: a quarter of a full one
  let depth = 3; // degrees of sway
  let swayA = SWAYS[0];
  let swayB = SWAYS[0];
  let blend = 1; // from swayA to swayB after a song change
  let rand = Math.random;
  let phi = 0; // counts since the music started
  let amp = 0; // 0 lying still, 1 dancing
  let on = 0; // seconds of music since it last started
  let soloAt = 0;
  let moveAt = 8;
  let lean = 0;
  let leanUntil = 0;
  let shimmy = -9; // when the last little shake began
  let ends = Infinity; // when this song runs out, on our clock
  let wind = 1; // 1 in full swing, less as the song runs out
  let airborne = false;
  let beat = null; // { every, next, left, n } once a visitor has tapped a beat
  let held = 0; // 0 swaying freely, 1 keeping the tapped beat
  let side = 1;
  let lastNod = -9;
  let taps = [];
  let poses = 0;
  let raf = 0;
  let last = 0;
  let seen = true;
  let stale = true;
  let near = false; // a mouse is over the print
  let unit = 1; // the print's size next to its largest, so a small print moves less
  const R = spring(REST);
  const X = spring();
  const Y = spring();
  const L = spring();
  const S = spring();
  const TX = spring(); // tipped towards you or away
  const TY = spring(); // turned to one side
  const F = spring(); // turned over: 0 the photo, 180 the cover
  let over = false;
  let goal = 0;
  let hx = 0; // where the mouse is on it, -1 to 1
  let hy = 0;
  let box = null;
  let dragged = false; // the last press turned into a pull, so it isn't a click
  let hold = null; // a hand on it: { id, x, y, dx, dy, vx, vy, t, moved }
  let lengthMs = 0;
  let shown = ''; // whose cover is on the back
  let covers = [];
  const known = new Map();

  // ── Where things are. Only ever read from an event, never from the frame loop ──
  function measure() {
    stale = false;
    unit = clamp(fig.offsetWidth / 280, 0.5, 1);
    const f = fig.getBoundingClientRect();
    const fx = f.left + f.width / 2;
    const fy = f.top + f.height / 2;
    const found = [];
    for (const shelf of [section.previousElementSibling, section.nextElementSibling]) {
      if (!shelf) continue;
      for (const el of shelf.querySelectorAll('.cover > .art')) {
        const r = el.getBoundingClientRect();
        if (!r.width || r.right < 0 || r.left > innerWidth || r.bottom < -80 || r.top > innerHeight + 80) continue;
        const d = Math.hypot(r.left + r.width / 2 - fx, r.top + r.height / 2 - fy);
        found.push({ el, d });
      }
    }
    found.sort((a, b) => a.d - b.d);
    found.length = Math.min(found.length, 16);
    const next = found.map(({ el, d }, i) => {
      const c = known.get(el) || { el, r: spring(), y: spring(), q: [], solo: null, live: false };
      c.d = d;
      c.gain = clamp(1.05 - d / 1500, 0.45, 1);
      c.turn = i % 2 ? 1 : -1;
      return c;
    });
    for (const c of covers) if (!next.includes(c)) rest(c);
    known.clear();
    for (const c of next) known.set(c.el, c);
    covers = next;
  }
  function wake(c) {
    if (!c.live) {
      c.live = true;
      c.el.classList.add('pl-go');
    }
  }
  function rest(c) {
    c.live = false;
    c.solo = null;
    c.q.length = 0;
    c.r.x = c.r.v = c.y.x = c.y.v = 0;
    c.el.classList.remove('pl-go');
    c.el.style.rotate = c.el.style.translate = '';
  }

  // ── What the shelves feel ──
  // A knock travels out from the print, so the near covers jump first
  function knock(strength, t) {
    const first = covers[0] ? covers[0].d : 0;
    for (const c of covers) {
      wake(c);
      const g = strength * c.gain;
      c.q.push({ t: t + 0.05 + (c.d - first) / 2000, r: c.turn * (24 + 22 * Math.random()) * g, y: -165 * g });
    }
  }
  // One count of a tapped beat: the print nods to the other side, and so do the shelves
  function nod(t, strength) {
    side = -side;
    lastNod = t;
    Y.v += 95 * unit * strength;
    TX.v -= 70 * strength;
    for (const c of covers) {
      wake(c);
      c.y.v += 84 * c.gain * strength;
    }
  }
  function solo() {
    const free = covers.filter((c) => !c.solo);
    if (!free.length) return;
    // Nearer covers hear it first
    const c = free[Math.floor(rand() ** 1.7 * free.length)];
    wake(c);
    c.solo = { from: Math.ceil(phi / 2) * 2, counts: rand() < 0.5 ? 4 : 8, turn: rand() < 0.5 ? 1 : -1, size: 1.3 + rand() * 0.9 };
  }

  // ── The back ──
  // Asked for as the song starts, so it's there by the time anyone turns the print over
  async function dress() {
    if (!look || !song || shown === song) return;
    const id = (shown = song);
    const it = await look(id).catch(() => null);
    if (id !== song) return;
    if (!it) { // no answer: back to what it showed before any song
      shown = '';
      name.textContent = first.title;
      art.innerHTML = first.art;
      return;
    }
    const pic = it.cover ? Object.assign(new Image(), { src: it.cover, alt: `The cover of ${it.title}`, draggable: false }) : null;
    await pic?.decode().catch(() => {});
    if (id !== song) return;
    name.textContent = it.title;
    const old = [...art.children];
    if (pic) {
      art.append(pic);
      if (old.length && over && !calm.matches) await pic.animate({ opacity: [0, 1] }, 350).finished.catch(() => {});
    }
    for (const el of old) el.remove();
  }
  function flip(dir = 1, push = 0) {
    over = !over;
    if (over) turned();
    label();
    if (calm.matches) {
      F.x = goal = over ? 180 : 0;
      posed = '';
      return pose();
    }
    goal = (Math.round(F.x / 180) + (dir < 0 ? -1 : 1)) * 180;
    F.v += dir * (420 + push);
    Y.v -= 190 * unit;
    airborne = true;
    kick();
  }
  function label() {
    turn.textContent = over ? 'Turn the photo back' : 'Turn the photo over';
    front.toggleAttribute('inert', over);
    back.setAttribute('aria-hidden', String(!over));
  }
  label();

  // ── The button ──
  // It changes as it's pressed. If the music hasn't followed a few seconds later, it changes back
  let asked = null;
  let waiting = 0;
  function dial() {
    const go = asked ?? playing;
    play.classList.toggle('pl-playing', go);
    play.setAttribute('aria-label', go ? 'Pause' : 'Play');
  }
  dial();
  play.addEventListener('click', (e) => {
    if (dragged && e.detail) return;
    asked = !(asked ?? playing);
    dial();
    clearTimeout(waiting);
    waiting = setTimeout(() => { asked = null; dial(); }, 6000);
    press(asked);
  });

  // ── A visitor's finger ──
  function tap(ax = 0, ay = 0) {
    if (stale) measure();
    const t = NOW();
    if (calm.matches) {
      if (playing) {
        poses++;
        pose();
      }
      return;
    }
    S.v += 1.5;
    // It gives where it was pressed
    TY.v += ax * 95;
    TX.v -= ay * 80;
    kick();
    if (!playing) {
      R.v += (R.x > REST ? -1 : 1) * 26;
      knock(0.5, t);
      return;
    }
    const gap = t - (taps[taps.length - 1] ?? -9);
    if (gap < 0.25 || gap > 1.7) taps = [];
    taps.push(t);
    if (taps.length > 6) taps.shift();
    if (taps.length < 2) {
      // One tap is a knock on the table. If a beat is running, it carries on
      Y.v += 60 * unit;
      knock(1, t);
      return;
    }
    // The best straight line through the taps: its slope is the beat, and it says when the next one is due
    const n = taps.length;
    const mt = taps.reduce((x, y) => x + y, 0) / n;
    const mi = (n - 1) / 2;
    let num = 0;
    let den = 0;
    taps.forEach((x, i) => {
      num += (i - mi) * (x - mt);
      den += (i - mi) ** 2;
    });
    const every = num / den;
    // A finger drifts, so a tapped beat is kept for a while and then let go, before it can slip.
    // More taps make a truer beat, which is kept longer
    const due = clamp(mt + every * (n - mi), t + every * 0.8, t + every * 1.2);
    beat = { every, next: due - LEAD, left: 4 * n, n: 0 };
    if (t - lastNod > every * 0.45) nod(t, 1);
    else lastNod = t;
  }

  // ── Songs ──
  // Each has an easy pace of its own, and its own way of swaying
  function tune(id) {
    song = id;
    rand = dice(hash(String(id)));
    count = (2.3 + rand() * 0.8) / 4;
    depth = 2.5 + rand() * 0.9;
    // Sway into the new song's way of moving, from wherever the old one had got to
    const a = swayA;
    const b = swayB;
    const m = blend;
    swayA = m >= 1 ? b : (p) => a(p) + (b(p) - a(p)) * m;
    swayB = SWAYS[Math.floor(rand() * SWAYS.length)];
    blend = 0;
    beat = null;
    taps = [];
  }

  function update(d) {
    if (!d) return;
    lengthMs = d.duration > 0 ? d.duration : 0;
    const was = playing;
    const changed = d.song !== song;
    const fresh = changed && !song; // the first song we hear of is not a change of song
    if (changed) tune(d.song);
    playing = !!d.playing;
    if (asked === playing) { asked = null; clearTimeout(waiting); }
    dial();
    if (playing) dress();
    // The line along the bottom runs on by itself between Spotify's updates
    if (lengthMs) {
      at = clamp(d.position / lengthMs, 0, 1);
      if (over || changed) line();
    }
    if (stale || (playing && !was)) measure();
    // The song is known to run out at a certain moment, so the sway can ease off just before it does
    ends = playing && d.duration > 8000 && d.position >= 0 ? NOW() + (d.duration - d.position) / 1000 : Infinity;
    if (playing && !was) {
      // From lying still, start at the top of a sway, which is about how the print lies anyway,
      // so the first thing it does is swing across
      if (amp < 0.05) phi = Math.ceil(phi / 4) * 4 + 1;
      on = 0;
      soloAt = 2.4;
      moveAt = Math.ceil(phi / 8) * 8 + 8;
    }
    if (!playing && was) {
      beat = null;
      taps = [];
      lean = 0;
      shimmy = -9;
      for (const c of covers) {
        c.solo = null;
        c.q.length = 0;
      }
    }
    if (calm.matches) return pose();
    // Paused where nobody can see: just lie down
    if (!playing && (!seen || document.hidden)) {
      cancelAnimationFrame(raf);
      raf = 0;
      return settle();
    }
    if (changed && !fresh && playing && was) {
      // A new song: a small hop, and the shelves feel it land
      Y.v -= 150 * unit;
      R.v += (R.x > MID ? -1 : 1) * 16;
      airborne = true;
      soloAt = on + 2.5;
    }
    kick();
  }

  let at = 0;
  function line() {
    for (const a of bar.getAnimations()) a.cancel();
    const from = { transform: `scaleX(${at})` };
    bar.style.transform = from.transform;
    if (playing && lengthMs && !calm.matches) bar.animate([from, { transform: 'scaleX(1)' }], { duration: (1 - at) * lengthMs, fill: 'forwards' });
  }

  // ── The frame loop ──
  function kick() {
    if (raf || !seen || calm.matches || document.hidden) return;
    last = performance.now();
    fig.classList.add('pl-go');
    raf = requestAnimationFrame(frame);
  }
  function frame() {
    raf = 0;
    const ms = performance.now();
    const dt = clamp((ms - last) / 1000, 0.001, 0.05);
    last = ms;
    const t = ms / 1000;

    amp = ease(amp, playing && on > 0.22 ? 1 : 0, dt, playing ? 0.55 : 0.14);
    blend = Math.min(1, blend + dt / 1.2);
    if (playing) {
      phi += dt / count;
      on += dt;
      if (beat) {
        // Back from a hidden tab or from off screen: the counts that went by are simply gone
        const missed = Math.floor((t - beat.next) / beat.every);
        if (missed > 0) {
          beat.next += missed * beat.every;
          beat.left -= missed;
          beat.n += missed;
        }
        while (beat && t >= beat.next) {
          if (--beat.left < 0) beat = null;
          else {
            nod(t + LEAD, Math.min(1, beat.left / 4 + 0.25));
            // Every eighth count, a hop instead of a nod
            if (++beat.n % 8 === 0 && beat.left > 4) {
              Y.v -= 260 * unit;
              airborne = true;
            }
            beat.next += beat.every;
          }
        }
      } else {
        if (on >= soloAt) {
          solo();
          // Sparse at first. The longer it plays, the more of the shelf is in on it
          soloAt = on + clamp(4.6 - on / 40, 2.2, 4.6) * (0.7 + 0.6 * rand());
        }
        if (phi >= moveAt) {
          moveAt += 8;
          const r = rand();
          if (r < 0.26) Y.v -= 105 * unit;
          else if (r < 0.5) {
            lean = (rand() < 0.5 ? 1 : -1) * 1.6;
            leanUntil = phi + 2;
          } else if (r < 0.68) shimmy = t;
        }
      }
      if (lean && phi >= leanUntil) lean = 0;
    }
    held = ease(held, beat ? 1 : 0, dt, beat ? 0.12 : 0.45);

    const a = swayA(phi);
    const sway = (a + (swayB(phi) - a) * blend) * (0.86 + 0.14 * Math.sin(phi * 0.196));
    const free = 1 - held;
    const left = clamp((ends - t) / 2.6, 0, 1);
    wind = ease(wind, 0.4 + 0.6 * left * left * (3 - 2 * left), dt, 0.5);
    // A little shake of the shoulders: three quick ones that die away
    const sh = t - shimmy;
    const shake = sh < 0.75 ? 1.3 * Math.sin(sh * 26) * (1 - sh / 0.75) ** 2 : 0;
    let toR = REST + amp * (MID - REST + free * ((depth * sway + lean) * wind + shake) + held * side * 2.8);
    let toX = amp * (unit * (free * 5 * sway * wind + held * side * 4) + (1 - unit) * 4);
    // Lowest in the middle of each sway, the way weight shifts from one foot to the other
    let toY = amp * unit * free * 1.8 * (0.5 + 0.5 * Math.cos(phi * Math.PI));
    // Turned a little to the side it sways to, like something held in the hand
    let toTY = amp * (-free * TILT * sway * wind - held * side * 6);
    let toTX = amp * (2.2 + 1.6 * free * Math.cos(phi * Math.PI));
    if (hold?.moved) {
      const slow = 1 - Math.exp(-dt / 0.09);
      if (t - hold.t > 0.05) { hold.vx -= hold.vx * slow; hold.vy -= hold.vy * slow; }
      toX = rubber(hold.dx, 70 * unit + 20);
      toY = rubber(hold.dy, 46 * unit + 12);
      toR = MID + clamp(toX * 0.1 + hold.vx * 0.01, -13, 13);
      toTY = clamp(toX * 0.2 + hold.vx * 0.02, -26, 26);
      toTX = clamp(-toY * 0.18 - hold.vy * 0.015, -18, 18);
    } else if (near) {
      toTY += hx * 9;
      toTX -= hy * 8;
    }

    const steps = Math.ceil(dt * 120);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const grip = hold?.moved ? 1 : held;
      pull(R, toR, 120 + grip * 140, 14 + grip * 6, h);
      pull(X, toX, 120 + grip * 140, 15 + grip * 8, h);
      pull(Y, toY, 210 + (hold?.moved ? 50 : 0), hold?.moved ? 24 : 14, h);
      pull(L, hold?.moved ? 2 : playing ? (near ? 1.4 : 1) : 0, playing ? 74 : 44, playing ? 10.5 : 11.5, h);
      pull(S, 0, 620, 30, h);
      pull(TX, toTX, 110 + grip * 120, 13 + grip * 6, h);
      pull(TY, toTY, 110 + grip * 120, 13 + grip * 6, h);
      pull(F, goal, 86, 14, h);
    }
    if (airborne && !hold?.moved && Y.x > -1 && Y.v > 0) {
      // Landed: the paper gives a little, and the shelves feel it
      airborne = false;
      S.v += 0.55;
      knock(0.55, t);
    }

    let busy = playing || !!hold?.moved || !still(TX, 0, 0.03) || !still(TY, 0, 0.03) || !still(F, goal, 0.1) || !still(R, REST, 0.02) || !still(X, 0, 0.02) || !still(Y, 0, 0.02) || !still(L, 0, 0.004) || !still(S, 0, 0.001);
    for (const c of covers) {
      if (!c.live) continue;
      while (c.q.length && c.q[0].t <= t) {
        const k = c.q.shift();
        c.r.v += k.r;
        c.y.v += k.y;
      }
      let toR2 = held * side * c.turn * 1.6 * c.gain;
      let toY2 = 0;
      if (c.solo) {
        const k = (phi - c.solo.from) / c.solo.counts;
        if (k >= 1 || beat || !playing) c.solo = null;
        else if (k > 0) {
          const w = clamp(Math.min(k, 1 - k) * c.solo.counts / 2, 0, 1);
          const win = w * w * (3 - 2 * w);
          toR2 += c.solo.turn * c.solo.size * win * sway * free;
          toY2 -= 2 * win * free;
        }
      }
      for (let i = 0; i < steps; i++) {
        pull(c.r, toR2, 150 + held * 110, 15 + held * 4, h);
        pull(c.y, toY2, 230, 16, h);
      }
      if (!c.solo && !c.q.length && held < 0.01 && still(c.r, 0, 0.015) && still(c.y, 0, 0.02)) rest(c);
      else {
        busy = true;
        c.el.style.rotate = `${c.r.x.toFixed(2)}deg`;
        c.el.style.translate = `0 ${c.y.x.toFixed(2)}px`;
      }
    }

    if (!busy) return settle();
    draw();
    if (seen) raf = requestAnimationFrame(frame);
  }

  function draw() {
    const turned = ((TY.x + F.x) * Math.PI) / 180;
    const face = Math.abs(Math.cos(turned));
    fig.classList.toggle('pl-seen-back', Math.cos(turned) < 0);
    const s = (1 + 0.028 * L.x + 0.05 * (1 - face)) * (1 - S.x);
    const y = Y.x - 7 * unit * L.x;
    card.style.transform = `perspective(900px) translate3d(${X.x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${R.x.toFixed(3)}deg) rotateX(${TX.x.toFixed(2)}deg) rotateY(${(TY.x + F.x).toFixed(2)}deg) scale(${s.toFixed(4)})`;
    // The shadows stay on the page: the higher the paper, the further off and softer they fall
    const up = Math.max(0, -y);
    const lift = up / (7 * unit);
    cast.style.transform = far.style.transform = `translate3d(${(X.x + 0.5 * Math.min(up, 30)).toFixed(2)}px,${(1.2 * Math.min(up, 30) + Math.max(0, y)).toFixed(2)}px,0) rotate(${R.x.toFixed(3)}deg) scaleX(${Math.max(0.1, face).toFixed(3)})`;
    cast.style.opacity = (1 - 0.6 * Math.min(1, lift)).toFixed(3);
    far.style.opacity = Math.min(1, lift).toFixed(3);
    // Light slides across the glossy side as it turns
    sheen.style.transform = `translate3d(${clamp(TY.x * 3.2, -60, 60).toFixed(1)}%,0,0)`;
    sheen.style.opacity = clamp((Math.abs(TY.x) + Math.abs(TX.x) - 5) / 22, 0, 0.55).toFixed(3);
  }
  // Back exactly as the page had it, with nothing left running
  function settle() {
    R.x = REST;
    R.v = X.x = X.v = Y.x = Y.v = L.x = L.v = S.x = S.v = TX.x = TX.v = TY.x = TY.v = F.v = amp = held = 0;
    F.x = goal = over ? 180 : 0;
    airborne = false;
    for (const el of [card, cast, far, sheen]) el.style.transform = el.style.opacity = '';
    fig.classList.remove('pl-go');
    fig.classList.toggle('pl-over', over);
    fig.classList.toggle('pl-seen-back', over);
    for (const c of covers) if (c.live) rest(c);
  }

  // ── Reduced motion: nothing moves by itself. A song on is a held pose, a new song or a tap a new one ──
  let posed = '';
  function pose() {
    line();
    const key = playing ? `${song} ${poses} ${covers.length} ${over}` : `${over}`;
    if (key === posed) return;
    posed = key;
    cancelAnimationFrame(raf);
    raf = 0;
    settle();
    if (!playing) return;
    const seed = hash(String(song));
    const r = dice(seed + poses * 7919);
    R.x = [-2.4, 0.4, 5.4, -1][(seed + poses) % 4];
    L.x = 1;
    draw();
    // Three covers caught mid-move
    const from = Math.floor(r() * covers.length);
    for (let i = 0; i < Math.min(3, covers.length); i++) {
      const c = covers[(from + i * 3) % covers.length];
      c.live = true;
      c.el.style.rotate = `${(((i + poses) % 2 ? -1 : 1) * (0.9 + 0.6 * r())).toFixed(2)}deg`;
      c.el.style.translate = '0 -3px';
    }
  }

  // ── Wiring ──
  section.addEventListener('songs:update', (e) => update(e.detail));
  const spot = (e) => {
    box ||= fig.getBoundingClientRect();
    return [clamp(((e.clientX - box.left) / box.width) * 2 - 1, -1, 1), clamp(((e.clientY - box.top) / box.height) * 2 - 1, -1, 1)];
  };
  fig.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    box = null;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, dx: 0, dy: 0, vx: 0, vy: 0, t: NOW(), moved: false };
    dragged = false;
    if (!e.target.closest('.pl-play')) tap(...spot(e));
  });
  fig.addEventListener('pointermove', (e) => {
    if (near && !hold) {
      [hx, hy] = spot(e);
      kick();
    }
    if (!hold || e.pointerId !== hold.id) return;
    hold.dx = e.clientX - hold.x;
    hold.dy = e.clientY - hold.y;
    if (!hold.moved) {
      // On a phone, only a sideways pull is for the print. Up and down is for the page
      if (e.pointerType === 'mouse' ? Math.hypot(hold.dx, hold.dy) < 5 : Math.abs(hold.dx) < 9) return;
      hold.moved = dragged = true;
      taps.pop(); // that was a grab, not a count
      fig.setPointerCapture(e.pointerId);
      if (calm.matches) return;
      fig.classList.add('pl-held');
    }
    const t = NOW();
    const dt = Math.max(t - hold.t, 0.004);
    hold.vx += ((e.clientX - hold.lx) / dt - hold.vx) * 0.45;
    hold.vy += ((e.clientY - hold.ly) / dt - hold.vy) * 0.45;
    hold.lx = e.clientX;
    hold.ly = e.clientY;
    hold.t = t;
    kick();
  });
  const drop = (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    const { moved, dx, vx, vy, t } = hold;
    hold = null;
    fig.classList.remove('pl-held');
    if (!moved) return;
    if (stale) measure();
    const quick = NOW() - t < 0.08;
    const flicked = e.type === 'pointerup' && (calm.matches ? Math.abs(dx) > 24 : (quick && Math.abs(vx) > 320) || Math.abs(dx) > fig.offsetWidth * 0.6);
    if (flicked) flip(Math.sign(quick && vx ? vx : dx), clamp(Math.abs(vx) * 0.25, 0, 260));
    else if (!calm.matches) {
      if (quick) { X.v += clamp(vx * 0.2, -300, 300); Y.v += clamp(vy * 0.2, -300, 300); }
      knock(clamp(Math.hypot(X.x, Y.x) / 45, 0.3, 1.1), NOW());
      kick();
    }
  };
  fig.addEventListener('pointerup', drop);
  fig.addEventListener('pointercancel', drop);
  // Under a mouse it rises a little further, the way the covers do, and leans towards it
  fig.addEventListener('pointerenter', (e) => {
    near = e.pointerType === 'mouse';
    box = null;
  });
  fig.addEventListener('pointerleave', () => {
    near = false;
    hx = hy = 0;
    kick();
  });
  turn.addEventListener('click', () => {
    if (stale) measure();
    flip();
  });
  const dirty = () => {
    stale = true;
  };
  addEventListener('resize', dirty, { passive: true });
  addEventListener('scroll', dirty, { passive: true, capture: true });
  calm.addEventListener('change', () => {
    posed = '';
    if (calm.matches) pose();
    else {
      settle();
      if (playing) kick();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (playing || card.style.transform)) kick();
  });
  new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting;
      if (!seen && !playing && !calm.matches) {
        cancelAnimationFrame(raf);
        raf = 0;
        settle();
      } else if (seen && (playing || card.style.transform) && !calm.matches) kick();
    },
    { rootMargin: '320px 0px' },
  ).observe(section);
}
