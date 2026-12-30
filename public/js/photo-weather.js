// ─── Seattle's weather on the photo, over whatever season is there ───
//
// Both canvases come from photo-season.js. Water on the print is kept as places on the print, and drawn
// on it. Rain and drops in the air are kept as places on the wall, whatever the print does.
import { lightAt } from './sky.js';
import { photoPaper } from './photo-paper.js';
import { borderLight, glass, horizonGlow, lenses, mist, rainStreak } from './photo-weather-art.js';

export function photoWeather(env) {
  const { fig, W, H, S, P, small, box, right, layer, ledge, face, edge, rnd, between, clamp, now, sky, push, dark, still } = env;
  const tilt = env.tilt ?? (() => 0);
  const { off, onWall, offWall, turned, rest, idle, fresh, plain, faceAt } = env;
  const cap = small ? 96 : 184;
  const airCap = small ? 96 : 176;
  const reach = (small ? 24 : 21) * S;
  const radiusCap = 7.4 * S;
  const half = W / 2;
  const cell = 18 * S;
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  const heads = new Int16Array(cols * rows);
  const next = new Int16Array(cap);
  const water = [];
  const air = [];
  const wipes = [];
  const photo = fig.querySelector('img');
  let wetArt;
  let fogArt;
  let sunArt;
  let lightningArt;
  let border;
  let paper = photoPaper(env, true);
  let fogDirty = true;
  let fogPainted = -1;
  let seeded = fresh; // a photo that was covered starts out dry
  let mistIn = fresh ? 0 : 1; // and fog and frost come on by themselves
  let rime = 0;
  let heldPoint;
  let handful;
  let gatherNext = 0;
  let handUntil = -1;
  let wet = 0;
  let due = 0;
  let falling = 0;
  let collideAt = -1;
  let sunAt = -1;
  let daylight = false;
  let flashAt = Infinity;
  let flash = -1;
  let flashX = 0;
  let cornerWater = 0;
  let cornerNext = 0;
  let cornerX = W - 3 * S;
  let cornerY = H;
  let cornerDX = 0;
  let cornerDY = 1;

  const inside = (x, y, m = 0) => x >= m && x <= W - m && y >= m && y <= H - m;
  const ink = (x, y, r = 0) => plain ? 1 : clamp(Math.max((W * .411 - x - r) / (11 * S), (H - 92 * S - y - r) / (11 * S)));
  function portraitClear(x, y, r) {
    const [cx, cy] = faceAt;
    return face(x + clamp(cx - x, -r, r), y + clamp(cy - y, -r, r)) === 1;
  }
  function clear(x, y, r) {
    return ink(x, y, r) === 1 && portraitClear(x, y, r);
  }

  function bead(x, y, r, contact = 0, cold = false) {
    if (water.length >= cap || !inside(x, y, Math.min(r, 2 * S)) || ink(x, y, r) < .12) return;
    if (y <= (paper?.tapeBottom ?? 2 * box.y)) {
      if (!paper) {
        paper = photoPaper(env);
        paper.begin();
      }
      if (paper.covered(x, y)) return;
      if (!cold) paper.contact(x, y, r);
    }
    const q = {
      x, y, r, mass: r ** 3, vx: 0, vy: 0, slide: false, ice: cold ? 1 : 0, pin: between(3.12, 5.25) * S,
      trace: 0, shape: between(.81, 1.12), life: contact ? .38 : 1, wear: between(.72, 1.35), p: between(0, 6.28),
    };
    water.push(q);
    return q;
  }

  function wetSpot(r, cold, rim = false) {
    const side = rnd();
    let x = between(3 * S, W - 3 * S);
    let y = between(3 * S, H - 4 * S);
    const margin = (3 + 35 * rnd() ** 1.8) * S;
    if (side < .3) x = margin;
    else if (side < .57) x = W - margin;
    else if (side < .7 || rim) y = margin;
    // The person is small in the photo behind, so there the rain reaches all of it
    if (plain && !rim && side < .72) { x = between(3 * S, W - 3 * S); y = between(3 * S, H - 4 * S); }
    if (rim && side < .57) x = side < .3 ? margin : W - margin;
    if (clear(x, y, r * 1.2)) bead(x, y, r, 0, cold);
  }

  function seed(c) {
    if (!c || seeded) return;
    seeded = true;
    wet = c.wet;
    const frost = c.f <= 32 ? c.frost * (1 - .8 * c.snow) : 0;
    const incoming = c.rain && c.rain < .41 ? .68 : 1;
    const n = Math.round((small ? 76 : 127) * Math.max(c.wet ** .9 * incoming, frost * .36));
    for (let i = 0; i < n; i++) {
      const r = (.68 + rnd() ** 2 * (c.rain > .5 || !c.rain ? 3.38 : 2.15)) * S;
      wetSpot(r, c.f <= 32, frost > c.wet);
    }
    if (c.thunder) flashAt = now() + between(7, 17);
  }

  // A drop leaves a place on the print
  function airDrop(x, y, turn, vx, vy, r, life, settle = false) {
    if (air.length >= airCap) return;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const at = onWall(x, y);
    air.push({ x: at[0], y: at[1], vx: vx * cos - vy * sin, vy: vx * sin + vy * cos, r, life, left: life, settle, rain: false, hit: false });
  }

  function castRain(slant, downpour, turn) {
    const near = rnd() ** 1.5;
    const speed = (245 + near * 345 + downpour * 125) * (small ? .72 : 1);
    const vx = speed * (slant + between(-.063, .063) + (near - .5) * .13);
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const cx = half - H / 2 * sin;
    const cy = H / 2 * cos;
    if (air.length >= airCap) return;
    const rx = half * Math.abs(cos) + H / 2 * Math.abs(sin);
    const ry = half * Math.abs(sin) + H / 2 * Math.abs(cos);
    const xmin = cx - rx - P - 35, xmax = cx + rx + right + 35;
    const drift = vx * (2 * ry + P) / speed * .7;
    const x = between(xmin - Math.max(0, drift), xmax - Math.min(0, drift));
    const life = (2 * ry + 2 * P + 55) / speed;
    air.push({ x, y: cy - ry - P - 20, vx, vy: speed, r: (.41 + near * .94) * (small ? .84 : 1), life, left: life, settle: false, rain: true, hit: false });
  }

  function splash(x, y, turn, force, nx, ny) {
    const n = force > .55 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const out = between(31, 68) * S, sideways = between(-45, 45) * S;
      airDrop(x + ny * between(-1.5, 1.5) * S, y, turn, nx * out + ny * sideways, ny * out - nx * sideways,
        between(.53, 1.18) * S, between(.15, .29), true);
    }
  }

  function land(q, x, y, prevX, prevY, turn, c, untaped) {
    const top = !untaped || paper?.covered(x, 0) ? ledge(x) : 0;
    const beforeTop = !untaped || paper?.covered(prevX, 0) ? ledge(prevX) : 0;
    if (x < 0 || x > W || y < top || y > H || (prevX >= 0 && prevX <= W && prevY >= beforeTop && prevY <= H)) return;
    q.hit = true;
    if (rnd() >= .11 + .22 * c.rain) return;
    const nx = prevX < 0 ? -1 : prevX > W ? 1 : 0;
    const ny = nx ? 0 : prevY < beforeTop ? -1 : 1;
    const hitX = nx < 0 ? 0 : nx > 0 ? W : x;
    const hitY = ny < 0 ? top : ny > 0 ? H : y;
    if (c.f > 32 && q.r > .6 && rnd() < .56) splash(hitX, hitY, turn, c.rain, nx, ny);
    const bx = clamp(hitX - nx * 2.5 * S, 2.5 * S, W - 2.5 * S);
    const by = clamp(hitY - ny * 2.5 * S, 2.5 * S, H - 2.5 * S);
    if (hitY >= -2 * S && clear(bx, by, 3 * S)) bead(bx, by, (.68 + q.r) * S, 1, c.f <= 32);
    q.left = 0;
  }

  function fallAir(dt, c, turn, gravity) {
    const away = off();
    const breeze = c.dir * (12 + 30 * c.gust);
    const untaped = fig.classList.contains('untaped');
    for (let i = air.length - 1; i >= 0; i--) {
      const q = air[i];
      let [prevX, prevY] = [q.x, q.y];
      if (!away) [prevX, prevY] = offWall(q.x, q.y);
      if (!q.rain) {
        q.vx += (breeze - q.vx * 1.7 + gravity * 245) * dt;
        q.vy += 365 * S * dt;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.left -= dt;
      let [x, y] = [q.x, q.y];
      if (!away) [x, y] = offWall(q.x, q.y);
      if (!away && q.rain && !q.hit) land(q, x, y, prevX, prevY, turn, c, untaped);
      if (q.left > 0) continue;
      if (!away && q.settle && clear(x, y, 2 * S)) bead(x, y, q.r * .88, 1, c.f <= 32);
      air.splice(i, 1);
    }
  }

  function catchWater(q, gx, gy, nx, ny) {
    if (cornerWater < (1.2 * S) ** 3) {
      const side = Math.abs(gx) > .012 ? gx : q.x - half;
      const vertical = Math.abs(gy) > .012 ? gy : q.y - H / 2;
      cornerX = nx ? (nx < 0 ? 0 : W) : side < 0 ? 3 * S : W - 3 * S;
      cornerY = ny ? (ny < 0 ? 0 : H) : vertical < 0 ? 3 * S : H - 3 * S;
      cornerDX = nx;
      cornerDY = ny;
      cornerNext = now() + .35 + (nx ? Math.abs(q.y - cornerY) / H : Math.abs(q.x - cornerX) / W) * .7;
    }
    cornerWater = Math.min(radiusCap ** 3, cornerWater + q.mass * .59);
  }

  function drip(turn, gx, gy) {
    if (now() < cornerNext || cornerWater < (2.35 * S) ** 3 || air.length >= airCap) return;
    const r = clamp(Math.cbrt(cornerWater) * .66, 1.4 * S, 4.6 * S);
    const v = between(11, 27) * S;
    airDrop(cornerX, cornerY, turn, gx * v + cornerDX * 4 * S, gy * v + cornerDY * 4 * S, r, .55);
    cornerWater = 0;
  }

  function roll(dt, c, gx, gy, turn, sun) {
    const t = now();
    const frozen = c.f <= 32;
    const drying = (.83 + sun * .34 + clamp((c.f - 58) / 32) * .55 + c.wind * .19) * S ** 2;
    for (let i = water.length - 1; i >= 0; i--) {
      const q = water[i];
      if (q.mass <= 0) { water.splice(i, 1); continue; }
      q.ice = clamp(q.ice + dt * (frozen ? .69 : -.36));
      q.life = Math.min(1, q.life + dt * 3);
      if (q === handful && t < handUntil) continue;
      if (q === handful) handful = null;

      if (!c.rain && q.ice < .7) {
        q.r = Math.sqrt(Math.max(0, q.r ** 2 - drying * q.wear * dt));
        q.mass = q.r ** 3;
      } else if (c.rain && !frozen && q.ice === 0) {
        // A broad bead intercepts more of the fine rain than a small one.
        q.mass += c.rain ** 2 * q.r ** 2 * S * dt * .39;
        q.r = Math.cbrt(q.mass);
      }
      if (q.r < .39 * S) { water.splice(i, 1); continue; }
      if (q.ice > .66) {
        q.slide = false;
        q.vx = q.vy = 0;
        continue;
      }
      if (q.r > q.pin && !frozen) q.slide = true;
      if (!q.slide) continue;

      const drag = Math.exp(-dt * (2.3 + q.ice * 7));
      const slip = clamp((q.r / S - 1.55) / 4.7, .12, 1.22);
      const meander = Math.sin((q.x * gx + q.y * gy) / (22 * S) + q.p) * 12;
      q.vx = q.vx * drag + (gx * 202 * slip + meander * gy) * S * dt;
      q.vy = q.vy * drag + (gy * 202 * slip - meander * gx) * S * dt;
      const x = q.x, y = q.y;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (!frozen && paper && q.y <= paper.tapeBottom && q.y >= 0) {
        if (paper.covered(q.x, q.y)) {
          // The tape keeps water on its surface from wetting the fibres below it.
          q.x = x;
          q.y = y;
          q.vx *= -.24;
          q.vy *= -.24;
        } else if (y > box.y || paper.crossed(x, y, q.x, q.y)) {
          paper.contact(q.x, q.y, q.r);
        }
      }
      const speed = Math.hypot(q.vx, q.vy);
      q.trace += speed * dt;
      if (q.trace > 13 * S) {
        q.trace -= 13 * S;
        if (q.r > 1.8 * S && water.length < cap - 6) {
          const tail = Math.min(1.6 * S, q.r * between(.20, .32));
          const gap = q.r * 2.2 / Math.max(1, speed);
          const x = q.x - q.vx * gap + between(-.8, .8) * S;
          const y = q.y - q.vy * gap;
          if (clear(x, y, tail)) {
            if (bead(x, y, tail, 1)) {
              q.mass -= tail ** 3;
              q.r = Math.cbrt(q.mass);
            }
          }
        }
      }
      const nx = q.x < q.r * .35 ? -1 : q.x > W - q.r * .35 ? 1 : 0;
      const ny = q.y < q.r * .35 ? -1 : q.y > H - q.r * .35 ? 1 : 0;
      if (!nx && !ny) continue;
      if (nx * gx + ny * gy > .23) catchWater(q, gx, gy, nx, ny);
      else airDrop(q.x, q.y, turn, q.vx, q.vy, q.r * .77, .42);
      water.splice(i, 1);
    }
    if (frozen) return;
    // Once the runoff has had time to reach the tip, some of the held bead soaks into it.
    if (cornerWater && cornerY >= H - 3 * S && t >= cornerNext - .34) {
      const volume = Math.min(cornerWater, Math.cbrt(cornerWater / S ** 3) * 9 * S ** 3 * dt);
      paper ??= photoPaper(env);
      paper.absorb(cornerX, volume / S ** 3);
      cornerWater -= volume;
    }
    drip(turn, gx, gy);
    const amount = Math.cbrt(cornerWater) - dt * S * (c.rain ? .1 : .9);
    cornerWater = Math.max(0, amount) ** 3;
  }

  const gridX = (x) => clamp(Math.floor(x / cell), 0, cols - 1);
  const gridY = (y) => clamp(Math.floor(y / cell), 0, rows - 1);
  function merge() {
    heads.fill(-1);
    for (let i = 0; i < water.length; i++) {
      const q = water[i];
      const k = gridX(q.x) + gridY(q.y) * cols;
      next[i] = heads[k];
      heads[k] = i;
    }
    for (let i = 0; i < water.length; i++) {
      const q = water[i];
      if (!q.mass || q.ice > .5) continue;
      const gx = gridX(q.x), gy = gridY(q.y);
      for (let y = Math.max(0, gy - 1); y <= Math.min(rows - 1, gy + 1); y++) {
        for (let x = Math.max(0, gx - 1); x <= Math.min(cols - 1, gx + 1); x++) {
          for (let j = heads[y * cols + x]; j !== -1 && q.mass; j = next[j]) {
            if (j <= i) break; // links run backwards in insertion order
            const p = water[j];
            if (!p.mass || p.ice > .5 || (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > ((q.r + p.r) * .88) ** 2) continue;
            const keep = q === handful || (p !== handful && (q.slide || (!p.slide && q.mass >= p.mass))) ? q : p;
            const lose = keep === q ? p : q;
            const sum = keep.mass + lose.mass;
            const part = lose.mass / sum;
            if (!keep.slide && keep !== handful) {
              keep.x += (lose.x - keep.x) * part * .64;
              keep.y += (lose.y - keep.y) * part * .64;
            }
            keep.vx += (lose.vx - keep.vx) * part * .52;
            keep.vy += (lose.vy - keep.vy) * part * .52;
            keep.slide ||= lose.slide;
            keep.mass = Math.min(radiusCap ** 3, sum);
            keep.r = Math.cbrt(keep.mass);
            lose.mass = 0;
          }
        }
      }
    }
  }

  function seeingSun(c) {
    if (now() >= sunAt) {
      daylight = lightAt().phase !== 'night';
      sunAt = now() + 30;
    }
    if (!daylight) return 0;
    return Math.max(c.sunbreak, clamp((.25 - c.cover) * 2.8));
  }

  function step(dt) {
    const c = sky();
    if (!c || still()) return;
    paper?.begin();
    seed(c);
    const away = off();
    const t = now(), turn = away ? 0 : turned();
    const angle = tilt(), gravity = Math.sin(angle);
    const flat = env.flat?.();
    const sun = water.length ? seeingSun(c) : 0;
    wet = Math.max(c.wet, wet - dt * .048);
    if (c.rain) {
      const heavy = clamp((c.rain - .32) / .52);
      const slant = Math.sin(rest()) + c.dir * c.wind * .36 + c.dir * c.gust * .30 + push() * .06;
      const size = small ? .65 : 1;
      due += c.rain * (12 + 46 * heavy + 17 * c.gust) * dt * size;
      falling += c.rain * (19 + heavy * 185 + c.gust * 21) * dt * size;
      // The rain falls where there's a photo out in the open, and on a print that lies on the floor
      if ((away || idle()) && !flat) due = 0;
      if (idle()) falling = 0;
      for (; due >= 1; due--) wetSpot((.67 + rnd() ** 1.65 * (1.49 + 2.74 * heavy)) * S, c.f <= 32);
      for (; falling >= 1; falling--) castRain(slant, heavy, turn);
    }
    if (mistIn < 1 && !idle()) {
      mistIn = Math.min(1, mistIn + dt / 7);
      if (c.f <= 32) rime += (small ? 27 : 46) * c.frost * (1 - .8 * c.snow) * dt / 7;
      for (; rime >= 1; rime--) wetSpot((.68 + rnd() ** 2 * 2.15) * S, true, true);
    }
    fallAir(dt, c, turn, Math.sin(rest()));
    roll(dt, c, flat ? 0 : gravity, flat ? 0 : Math.cos(angle), away ? angle - rest() : turn, sun);
    paper?.step(dt, c.rain, c.f <= 32, flat);
    if (water.length > 1 && t >= collideAt) {
      merge();
      collideAt = t + .048;
    }
    if (c.thunder) {
      if (flashAt === Infinity) flashAt = t + between(7, 17);
      if (t >= flashAt) {
        flash = t;
        flashX = rnd() < .5 ? W * .16 : W * .83;
        flashAt = t + between(23, 37);
      }
    } else {
      flashAt = Infinity;
      flash = -1;
    }
    while (wipes.length && t - wipes[0].at > 10) {
      wipes.shift();
      fogDirty = true;
    }
  }

  function wetPictures() {
    return {
      water: glass(layer), ice: glass(layer, true), light: rainStreak(layer, true), shade: rainStreak(layer, false),
      lenses: lenses(layer, photo, box, S, clear),
    };
  }

  function drawBeads(g, sun, stop) {
    for (const q of water) {
      if (q.mass <= 0) continue;
      const r = q.r;
      if (paper && q.y <= paper.tapeBottom && paper.covered(q.x, q.y)) continue;
      const faceAlpha = face(q.x, q.y);
      const overPortrait = faceAlpha < 1;
      const alpha = q.life * faceAlpha * (overPortrait && (stop || !q.slide) ? .46 : 1) * ink(q.x, q.y, r);
      if (alpha < .018) continue;
      const stretch = q.slide && !stop ? clamp(Math.hypot(q.vx, q.vy) / (130 * S), 0, .5) : 0;
      const along = Math.abs(q.vx) > Math.abs(q.vy);
      const rx = r * (1 + stretch * (along ? 1 : -.22));
      const ry = r * (q.shape + stretch * (along ? -.22 : 1));
      if (rx > 1.75 * S && q.ice < .5 && clear(q.x, q.y, r * 1.6)) {
        g.globalAlpha = alpha * (.43 + .10 * sun);
        wetArt.lenses.draw(g, q.x, q.y, rx, ry);
      }
      g.globalAlpha = alpha * (q.ice < .5 ? .88 + sun * .12 : .74 + .26 * q.ice);
      const z = 1.58;
      g.drawImage(q.ice >= .5 ? wetArt.ice : wetArt.water, q.x - rx * z, q.y - ry * z, 2 * rx * z, 2 * ry * z);
    }
  }

  function drawAir(g) {
    const away = off();
    const nightPage = dark();
    g.save();
    for (const q of air) {
      let [x, y] = [q.x, q.y];
      if (!away) [x, y] = offWall(x, y);
      const shade = inside(x, y);
      const f = Math.min(face(x, y), env.overPrint(q.x, q.y));
      const label = away ? 1 : ink(x, y, q.r * 3);
      const fade = edge(x, y) * f * f * (shade ? .13 + .87 * label : 1);
      if (fade < .012) continue;
      if (!q.rain && q.r >= 1.3 * S) {
        g.globalAlpha = fade * clamp(q.left * 5);
        const r = q.r * 1.48;
        g.drawImage(wetArt.water, q.x - r, q.y - r * 1.19, 2 * r, 2.38 * r);
        continue;
      }
      const z = q.r * (q.rain ? 2.12 : 2.4);
      const length = q.rain ? (5 + q.r * 17) * (small ? .79 : 1) : 3 + q.r * 3.6;
      g.globalAlpha = fade * (q.rain ? (nightPage || shade ? .56 : .6) : clamp(q.left * 5) * .74);
      g.save();
      g.translate(q.x, q.y);
      g.rotate(Math.atan2(-q.vx, q.vy));
      g.drawImage(nightPage || shade ? wetArt.light : wetArt.shade, -z, -length * .9, z * 2, length);
      g.restore();
    }
    g.restore();
  }

  function borderPath() {
    const p = new Path2D();
    const right = box.x + box.w, foot = box.y + box.h;
    p.rect(1, 1, W - 2, Math.max(0, box.y - 1));
    p.rect(1, box.y, Math.max(0, box.x - 1), foot - box.y);
    p.rect(right, box.y, Math.max(0, W - right - 1), Math.min(foot, H - 90 * S) - box.y);
    p.rect(1, foot, .395 * W, Math.max(0, H - foot - 1));
    return p;
  }

  function drawSun(g, c, sun, stop) {
    if (!sun || c.rain > .34 || c.fog > .28 || c.snow > .4) return;
    sunArt ??= borderLight(layer, rnd, between);
    border ??= borderPath();
    const t = stop ? 0 : now();
    const bend = Math.sin(t * .46) * (7 + c.gust * 14 + c.wind * 17);
    const traverse = Math.sin(t * .19) + Math.sin(t * .47) * .24;
    g.save();
    g.clip(border);
    g.globalAlpha = clamp(sun * (1 - c.rain * 2.7)) * (.55 + .12 * Math.sin(t * .62));
    g.drawImage(sunArt, W * .47 + (bend + traverse * 59) * S - 112 * S, -37 * S, 224 * S, 96 * S);
    g.drawImage(sunArt, W * .24 - (bend + traverse * 37) * S - 93 * S, H - 65 * S, 186 * S, 86 * S);
    g.restore();
  }

  function drawFog(g, c, stop) {
    if (c.fog < .025) return;
    fogArt ??= mist(layer, W, H, S, clear, rnd, between, plain ? 1.8 : 1);
    const t = now();
    if (fogDirty || (!stop && wipes.length && t - fogPainted >= .135)) {
      fogArt.paint(wipes, t, reach * 1.15);
      fogDirty = false;
      fogPainted = t;
    }
    g.globalAlpha = mistIn * c.fog * (stop ? .63 : .66 + Math.sin(t * .53) * .11);
    g.drawImage(fogArt.image, 0, 0, W, H);
  }

  function draw(g, a) {
    const c = sky();
    if (!c) return;
    seed(c);
    const stop = still();
    const sun = seeingSun(c);
    paper?.draw(g, c.f <= 32, env.flat?.());
    drawSun(g, c, sun, stop);
    drawFog(g, c, stop);
    if (water.length || (!stop && (air.length || cornerWater))) {
      wetArt ??= wetPictures();
      wetArt.lenses.fill();
      drawBeads(g, sun, stop);
      if (!stop && cornerWater > (.68 * S) ** 3) {
        const r = Math.min(3.6 * S, Math.cbrt(cornerWater) * .77);
        g.globalAlpha = .85;
        const sideways = cornerDX !== 0;
        const rx = sideways ? 1.55 * r : r, ry = sideways ? r : 1.55 * r;
        g.drawImage(wetArt.water, cornerX - rx, cornerY - ry, 2 * rx, 2 * ry);
      }
      if (air.length && !stop) drawAir(a);
    }
    const flashAge = now() - flash;
    if (!stop && flash >= 0 && flashAge < .83) {
      lightningArt ??= horizonGlow(layer);
      border ??= borderPath();
      g.save();
      g.clip(border);
      g.globalAlpha = Math.sin(Math.PI * flashAge / .83) ** 2 * .32;
      g.drawImage(lightningArt, flashX - 80 * S, -16 * S, 160 * S, 54 * S);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  function blendHand(p, dt, c, secs) {
    if (heldPoint !== p) {
      heldPoint = p;
      handful = null;
      gatherNext = 0;
    }
    if (secs < gatherNext || !inside(p.x, p.y, 6 * S) || !clear(p.x, p.y, 6 * S)) return;
    let q = handful;
    if (!q?.mass) {
      if (!c.rain) {
        let nearby = 0;
        for (const item of water) if (item.mass && item.ice < .5 && (p.x - item.x) ** 2 + (p.y - item.y) ** 2 < (25 * S) ** 2) nearby += item.mass;
        if (nearby < (1.5 * S) ** 3) return;
      }
      q = handful = bead(p.x, p.y, 1.05 * S, 1);
      if (!q) return;
    }
    handUntil = now() + .09;
    q.mass += dt * c.rain * 110 * S ** 3;
    const r2 = ((16 + clamp(secs / 2) * 19) * S) ** 2;
    for (const item of water) {
      if (item !== q && item.mass && item.ice < .5 && (p.x - item.x) ** 2 + (p.y - item.y) ** 2 < r2) {
        item.x += (p.x - item.x) * Math.min(1, dt * 4.6);
        item.y += (p.y - item.y) * Math.min(1, dt * 4.6);
        if ((p.x - item.x) ** 2 + (p.y - item.y) ** 2 <= ((q.r + item.r) * .94) ** 2) {
          q.mass += item.mass;
          item.mass = 0;
        }
      }
    }
    q.r = Math.min(radiusCap, Math.cbrt(q.mass));
    if (q.r > 5.05 * S) {
      q.slide = true;
      q.vy = 15 * S;
      handful = null;
      gatherNext = secs + .36;
    }
  }

  function wipe(x, y, c) {
    if (c.fog < .025 || !inside(x, y, -reach)) return;
    const last = wipes.at(-1);
    if (last && (last.x - x) ** 2 + (last.y - y) ** 2 < (reach * .30) ** 2) {
      last.at = now();
    } else {
      if (wipes.length === 80) wipes.shift();
      wipes.push({ x, y, at: now() });
    }
    fogDirty = true;
  }

  function brush(from, to, vx, vy) {
    const c = sky();
    if (!c) return;
    const dx = to.x - from.x, dy = to.y - from.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < .01) return;
    if (c.fog >= .025) {
      const steps = Math.min(32, Math.ceil(Math.sqrt(d2) / (5 * S)));
      for (let i = 1; i <= steps; i++) wipe(from.x + (dx * i) / steps, from.y + (dy * i) / steps, c);
    }
    if (!water.length) return;
    const stop = still();
    const swiped = 0.78 * reach;
    let got;
    for (const q of water) {
      if (q.mass <= 0 || q.ice >= .5 || q === handful) continue;
      const part = clamp(((q.x - from.x) * dx + (q.y - from.y) * dy) / d2);
      const x = from.x + part * dx, y = from.y + part * dy;
      if ((q.x - x) ** 2 + (q.y - y) ** 2 > (swiped + q.r * .65) ** 2) continue;
      if (stop) { q.mass = 0; continue; }
      const nudge = .21 + .39 * clamp(Math.sqrt(d2) / (27 * S));
      q.x += (x - q.x) * nudge + clamp(dx * .27, -9 * S, 9 * S);
      q.y += (y - q.y) * nudge + clamp(dy * .27, -8 * S, 9 * S);
      q.vx = clamp(vx * .14, -125 * S, 125 * S);
      q.vy = clamp(vy * .125 + 16 * S, -49 * S, 125 * S);
      q.slide = true;
      if (!got || q.mass > got.mass) got = q;
    }
    if (got) {
      // The leading bead picks up at the stroke's end, then gravity takes over.
      got.x += (clamp(to.x, got.r, W - got.r) - got.x) * .23;
      got.y += (clamp(to.y, got.r, H - got.r) - got.y) * .23;
    }
  }

  function tap(p) {
    const c = sky();
    if (!c || !inside(p.x, p.y)) return;
    wipe(p.x, p.y, c);
    if (still() || c.f <= 32) return;
    if (paper?.tap(p.x, p.y)) return;
    const r2 = (22 * S) ** 2;
    let volume = 0;
    for (const q of water) {
      if (!q.mass || q.ice > .5 || (p.x - q.x) ** 2 + (p.y - q.y) ** 2 >= r2) continue;
      const loosened = q.mass * .32;
      q.mass -= loosened;
      q.r = Math.cbrt(q.mass);
      volume += loosened;
    }
    if (volume < (.6 * S) ** 3 && c.rain < .15) return;
    const turn = turned(), n = small ? 8 : 12;
    const from = between(0, 6.28);
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * Math.PI * 2 + between(-.19, .19);
      const r = clamp(Math.cbrt(volume / n) * between(.77, 1.1), .65 * S, 1.85 * S);
      const v = between(52, 106) * S;
      airDrop(p.x + Math.cos(a) * 2 * S, p.y + Math.sin(a) * 2 * S, turn, Math.cos(a) * v,
        Math.sin(a) * v - 22 * S, r, between(.16, .33), i % 3 === 0);
    }
  }

  function held(p, secs, dt) {
    const c = sky();
    if (!c || still()) return;
    if (c.fog > .025) wipe(p.x, p.y, c);
    if (c.f > 32 && (wet > .04 || water.length)) blendHand(p, dt, c, secs);
  }

  function shaken(power, dir) {
    if (still() || power < .12) return;
    const turn = off() ? tilt() - rest() : turned();
    let flung = 0;
    for (let i = water.length - 1; i >= 0; i--) {
      const q = water[i];
      if (!q.mass || q.ice >= .5 || q.r < S * (.8 - power * .25) || rnd() > power * (.32 + q.r / (7 * S))) continue;
      const v = between(85, 220) * power * S;
      const vx = (Math.abs(dir) > .1 ? dir : Math.sign(q.x - half) * .55) * v;
      if (flung < 35 && air.length < airCap) {
        airDrop(q.x, q.y, turn, vx, (-.55 * v + between(-25, 18) * S), q.r * .77, between(.27, .58));
        water.splice(i, 1);
        if (q === handful) handful = null;
        flung++;
      } else {
        q.vx += vx * .7;
        q.vy += 26 * power * S;
        q.slide = true;
      }
    }
  }

  return {
    step, draw, tap, held, shaken, brush,
    quick() {
      if (still()) return false;
      return air.length > 0 || water.some((q) => q.slide) || (flash >= 0 && now() - flash < .83);
    },
    damp: () => water.length > 0 || !!paper?.damp(),
  };
}
