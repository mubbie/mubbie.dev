import { esc, html, raw } from '../html.js';
import { clock, deck, find, hello, named, photo } from '../parts.js';

const fnv = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
};

const mulberry = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const f = (v) => Number(v.toFixed(2));
const pad = (n) => String(n + 1).padStart(2, '0');

// Annular arc path between inner radius r1 and outer radius r2, angles in radians
function arcBand(cx, cy, r1, r2, a0, a1) {
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  const x0 = cx + Math.cos(a0) * r2, y0 = cy + Math.sin(a0) * r2;
  const x1 = cx + Math.cos(a1) * r2, y1 = cy + Math.sin(a1) * r2;
  const x2 = cx + Math.cos(a1) * r1, y2 = cy + Math.sin(a1) * r1;
  const x3 = cx + Math.cos(a0) * r1, y3 = cy + Math.sin(a0) * r1;
  return `M${f(x0)} ${f(y0)} A${f(r2)} ${f(r2)} 0 ${large} 1 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${f(r1)} ${f(r1)} 0 ${large} 0 ${f(x3)} ${f(y3)} Z`;
}

// Six modernist printmaking compositions on a true 512x512 square plate, chosen and shaped deterministically.
function artPlate(h, rand, seedText) {
  const X = 44, Y = 32, S = 512;
  const kind = h % 6;
  const parts = [];

  if (kind === 0) {
    // Musica Viva concentric acoustic arcs (Josef Müller-Brockmann)
    const cx = rand() > 0.5 ? X + 116 + rand() * 52 : X + S - 116 - rand() * 52;
    const cy = rand() > 0.5 ? Y + 116 + rand() * 52 : Y + S - 116 - rand() * 52;
    const baseAngle = rand() * Math.PI * 2;
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-tint)"/>`);
    const tones = ['var(--s-ink)', 'var(--s-paper)', 'var(--s-mid)', 'var(--s-ink)', 'var(--s-accent)', 'var(--s-paper)', 'var(--s-deep)', 'var(--s-ink)', 'var(--s-mid)'];
    let r = 34;
    for (let i = 0; i < 9; i++) {
      const w = 22 + Math.floor(rand() * 24);
      const span = Math.PI * (0.72 + rand() * 0.92);
      const start = baseAngle + i * 0.36 + rand() * 0.35;
      parts.push(`<path d="${arcBand(cx, cy, r, r + w, start, start + span)}" fill="${tones[i % tones.length]}"/>`);
      r += w + 8 + Math.floor(rand() * 8);
    }
    for (let i = 0; i < 10; i++) {
      const a = baseAngle + (i * Math.PI) / 5;
      parts.push(`<line x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx + Math.cos(a) * 680)}" y2="${f(cy + Math.sin(a) * 680)}" stroke="var(--s-line)" stroke-width="0.9"/>`);
    }
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="16" fill="var(--s-accent)"/>`);
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="5" fill="var(--s-paper)"/>`);
  } else if (kind === 1) {
    // ECM celestial horizon & perspective water lines
    const horizon = Y + 264 + Math.floor(rand() * 34);
    const sunX = X + 152 + rand() * 208;
    const sunY = horizon - 92 - rand() * 32;
    const sunR = 84 + Math.floor(rand() * 26);
    const shift = (rand() > 0.5 ? 1 : -1) * (36 + rand() * 26);
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${horizon - Y}" fill="var(--s-tint)"/>`);
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${Math.floor((horizon - Y) * 0.32)}" fill="var(--s-bg)" opacity="0.45"/>`);
    parts.push(`<rect x="${X}" y="${Y + Math.floor((horizon - Y) * 0.32)}" width="${S}" height="${Math.floor((horizon - Y) * 0.24)}" fill="var(--s-bg)" opacity="0.22"/>`);
    for (let i = 1; i <= 4; i++) {
      parts.push(`<circle cx="${f(sunX)}" cy="${f(sunY)}" r="${f(sunR + i * 36)}" fill="none" stroke="var(--s-line)" stroke-width="0.85"/>`);
    }
    parts.push(`<circle cx="${f(sunX)}" cy="${f(sunY)}" r="${sunR}" fill="var(--s-ink)"/>`);
    parts.push(`<circle cx="${f(sunX + shift)}" cy="${f(sunY - 12)}" r="${f(sunR * 0.84)}" fill="var(--s-accent)"/>`);
    parts.push(`<rect x="${X}" y="${horizon}" width="${S}" height="${Y + S - horizon}" fill="var(--s-bg)"/>`);
    parts.push(`<line x1="${X}" y1="${horizon}" x2="${X + S}" y2="${horizon}" stroke="var(--s-ink)" stroke-width="2"/>`);
    const lines = 26;
    for (let i = 1; i <= lines; i++) {
      const t = i / lines;
      const ly = horizon + Math.pow(t, 1.85) * (Y + S - horizon - 6);
      const sw = f(0.9 + t * 2.1);
      const gap = (1 - t * 0.55) * (sunR * 0.72);
      const leftEnd = Math.max(X, sunX - gap);
      const rightStart = Math.min(X + S, sunX + gap);
      parts.push(`<line x1="${X}" y1="${f(ly)}" x2="${f(leftEnd)}" y2="${f(ly)}" stroke="var(--s-ink)" stroke-width="${sw}"/>`);
      parts.push(`<line x1="${f(rightStart)}" y1="${f(ly)}" x2="${X + S}" y2="${f(ly)}" stroke="var(--s-ink)" stroke-width="${sw}"/>`);
      if (i % 3 === 0) {
        parts.push(`<line x1="${f(leftEnd + 6)}" y1="${f(ly)}" x2="${f(rightStart - 6)}" y2="${f(ly)}" stroke="var(--s-accent)" stroke-width="${sw}"/>`);
      }
    }
  } else if (kind === 2) {
    // Bauhaus modular 4x4 square acoustic tile matrix (exact 128x128 tiles)
    const n = 4, cell = S / n;
    // Place 3 balanced accent tiles on distinct rows so accents never clump
    const accRows = [0, 1, 2, 3].sort(() => rand() - 0.5).slice(0, 3);
    const accents = new Set(accRows.map((ry) => ry * n + Math.floor(rand() * n)));
    for (let gy = 0; gy < n; gy++) {
      for (let gx = 0; gx < n; gx++) {
        const idx = gy * n + gx;
        const tx = X + gx * cell, ty = Y + gy * cell;
        const type = Math.floor(rand() * 6);
        const rot = Math.floor(rand() * 4);
        const isAcc = accents.has(idx);
        const bg = isAcc ? 'var(--s-tint)' : idx % 3 === 0 ? 'var(--s-bg)' : 'var(--s-paper)';
        const fg = isAcc ? 'var(--s-accent)' : rand() > 0.25 ? 'var(--s-ink)' : 'var(--s-deep)';
        parts.push(`<rect x="${f(tx)}" y="${f(ty)}" width="${f(cell)}" height="${f(cell)}" fill="${bg}" stroke="var(--s-line)" stroke-width="0.75"/>`);
        const cx = tx + cell / 2, cy = ty + cell / 2;
        const g = [];
        if (type === 0) {
          g.push(`<path d="M${f(tx)} ${f(ty)} L${f(tx + cell)} ${f(ty)} A${f(cell)} ${f(cell)} 0 0 1 ${f(tx)} ${f(ty + cell)} Z" fill="${fg}"/>`);
        } else if (type === 1) {
          g.push(`<path d="M${f(tx)} ${f(ty)} L${f(tx + cell)} ${f(ty)} L${f(tx)} ${f(ty + cell)} Z" fill="${fg}"/>`);
          g.push(`<circle cx="${f(tx + cell * 0.72)}" cy="${f(ty + cell * 0.72)}" r="${f(cell * 0.14)}" fill="var(--s-accent)"/>`);
        } else if (type === 2) {
          g.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cell * 0.37)}" fill="${fg}"/>`);
          g.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cell * 0.17)}" fill="${bg}"/>`);
        } else if (type === 3) {
          for (let b = 0; b < 5; b++) {
            const bx = tx + 16 + b * ((cell - 32) / 4);
            g.push(`<line x1="${f(bx)}" y1="${f(ty + 16)}" x2="${f(bx)}" y2="${f(ty + cell - 16)}" stroke="${fg}" stroke-width="4.5"/>`);
          }
        } else if (type === 4) {
          g.push(`<path d="M${f(tx)} ${f(ty + cell)} A${f(cell / 2)} ${f(cell / 2)} 0 0 1 ${f(tx + cell)} ${f(ty + cell)} Z" fill="${fg}"/>`);
          g.push(`<path d="M${f(tx)} ${f(ty)} A${f(cell / 2)} ${f(cell / 2)} 0 0 0 ${f(tx + cell)} ${f(ty)} Z" fill="var(--s-mid)"/>`);
        } else {
          g.push(`<rect x="${f(tx + cell * 0.22)}" y="${f(ty + cell * 0.22)}" width="${f(cell * 0.56)}" height="${f(cell * 0.56)}" fill="${fg}"/>`);
        }
        parts.push(`<g transform="rotate(${rot * 90} ${f(cx)} ${f(cy)})">${g.join('')}</g>`);
      }
    }
  } else if (kind === 3) {
    // Engraved harmonic sound ridges (cartographic hidden-line waveforms)
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-bg)"/>`);
    for (let i = 1; i < 6; i++) {
      const gx = X + (S * i) / 6;
      parts.push(`<line x1="${f(gx)}" y1="${Y}" x2="${f(gx)}" y2="${Y + S}" stroke="var(--s-line)" stroke-width="0.7" stroke-dasharray="2 5"/>`);
    }
    const f1 = 1.6 + (seedText.charCodeAt(0) % 5) * 0.45;
    const f2 = 3.1 + rand() * 2.4;
    const f3 = 5.4 + rand() * 3.2;
    const p1 = rand() * 6.28, p2 = rand() * 6.28, p3 = rand() * 6.28;
    const accentRow = 9 + Math.floor(rand() * 8);
    const ridges = 26;
    const steps = 64;
    for (let row = 0; row < ridges; row++) {
      const baseY = Y + 92 + (row * (S - 120)) / (ridges - 1);
      const rowEnv = Math.sin(((row + 1) / (ridges + 1)) * Math.PI);
      const pts = [];
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = X + 18 + u * (S - 36);
        const bell = Math.pow(Math.sin(u * Math.PI), 2.1);
        const wave = Math.sin(u * Math.PI * f1 + p1 + row * 0.24) * 0.52
          + Math.sin(u * Math.PI * f2 + p2 - row * 0.31) * 0.31
          + Math.cos(u * Math.PI * f3 + p3 + row * 0.17) * 0.17;
        const amp = (32 + 44 * rowEnv) * bell * Math.max(0, 0.48 + wave * 0.65);
        pts.push(`${f(x)},${f(baseY - amp)}`);
      }
      const d = `M${X + 18},${f(baseY + 26)} L${pts.join(' L')} L${X + S - 18},${f(baseY + 26)} Z`;
      const isAcc = row === accentRow || row === accentRow + 1;
      parts.push(`<path d="${d}" fill="var(--s-bg)" stroke="none"/>`);
      parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${isAcc ? 'var(--s-accent)' : 'var(--s-ink)'}" stroke-width="${isAcc ? '2.2' : '1.35'}" stroke-linejoin="round"/>`);
    }
    const orbX = X + 86 + rand() * (S - 172);
    parts.push(`<circle cx="${f(orbX)}" cy="${Y + 46}" r="14" fill="var(--s-accent)"/>`);
  } else if (kind === 4) {
    // Constructivist split monolith (Reid Miles / Swiss poster)
    const flipX = rand() > 0.5;
    const flipY = rand() > 0.5;
    const vx = X + Math.round(S * (flipX ? 0.382 : 0.618));
    const hy = Y + Math.round(S * (flipY ? 0.382 : 0.618));
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-paper)"/>`);
    parts.push(`<rect x="${flipX ? X : vx}" y="${Y}" width="${flipX ? vx - X : X + S - vx}" height="${S}" fill="var(--s-tint)"/>`);
    const mx = flipX ? vx : X;
    const mw = flipX ? X + S - vx : vx - X;
    parts.push(`<rect x="${mx}" y="${flipY ? hy : Y}" width="${mw}" height="${flipY ? Y + S - hy : hy - Y}" fill="var(--s-ink)"/>`);
    const sr = 148 + Math.floor(rand() * 30);
    parts.push(`<path d="M${vx} ${hy - sr} A${sr} ${sr} 0 0 ${flipX ? 0 : 1} ${vx} ${hy + sr} Z" fill="var(--s-accent)"/>`);
    const sx = flipX ? X + 24 : vx + 24;
    const sy = flipY ? Y + 28 : hy + 28;
    const sw = (flipX ? vx - X : X + S - vx) - 48;
    for (let i = 0; i < 9; i++) {
      const ly = sy + i * 16;
      parts.push(`<line x1="${f(sx)}" y1="${f(ly)}" x2="${f(sx + sw)}" y2="${f(ly)}" stroke="var(--s-ink)" stroke-width="${i % 3 === 0 ? '3' : '1.2'}"/>`);
    }
    parts.push(`<circle cx="${vx}" cy="${hy}" r="54" fill="none" stroke="var(--s-paper)" stroke-width="2"/>`);
    parts.push(`<circle cx="${vx}" cy="${hy}" r="18" fill="var(--s-paper)"/>`);
    parts.push(`<line x1="${vx}" y1="${Y}" x2="${vx}" y2="${Y + S}" stroke="var(--s-line)" stroke-width="1"/>`);
    parts.push(`<line x1="${X}" y1="${hy}" x2="${X + S}" y2="${hy}" stroke="var(--s-line)" stroke-width="1"/>`);
  } else {
    // Lathe orbital astrolabe (Impulse! / Hi-Fi precision)
    const cx = X + S / 2 + (rand() - 0.5) * 20;
    const cy = Y + S / 2 + (rand() - 0.5) * 20;
    const quadA = rand() * Math.PI * 2;
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-paper)"/>`);
    parts.push(`<path d="${arcBand(cx, cy, 0, 232, quadA, quadA + Math.PI * 0.62)}" fill="var(--s-tint)"/>`);
    for (let i = 1; i <= 11; i++) {
      const r = 24 + i * 19;
      parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" fill="none" stroke="${i === 6 ? 'var(--s-ink)' : 'var(--s-line)'}" stroke-width="${i === 6 ? '1.6' : '0.9'}"/>`);
    }
    for (let i = 0; i < 8; i++) {
      const a = quadA + (i * Math.PI) / 8;
      parts.push(`<line x1="${f(cx - Math.cos(a) * 234)}" y1="${f(cy - Math.sin(a) * 234)}" x2="${f(cx + Math.cos(a) * 234)}" y2="${f(cy + Math.sin(a) * 234)}" stroke="var(--s-line)" stroke-width="0.8"/>`);
    }
    const nodes = [];
    for (let i = 0; i < 12; i++) {
      const a = quadA + i * 2.39996;
      const r = 42 + i * 15.5;
      nodes.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, i]);
    }
    for (let i = 0; i < 6; i++) {
      const [x1, y1] = nodes[i * 2], [x2, y2] = nodes[(i * 2 + 3) % nodes.length];
      parts.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="var(--s-ink)" stroke-width="1.15"/>`);
    }
    for (const [nx, ny, i] of nodes) {
      if (i === 4 || i === 9) {
        parts.push(`<circle cx="${f(nx)}" cy="${f(ny)}" r="${i === 9 ? 16 : 11}" fill="var(--s-accent)"/>`);
      } else if (i % 3 === 0) {
        parts.push(`<circle cx="${f(nx)}" cy="${f(ny)}" r="9" fill="var(--s-paper)" stroke="var(--s-ink)" stroke-width="2.2"/>`);
      } else {
        parts.push(`<circle cx="${f(nx)}" cy="${f(ny)}" r="${4 + (i % 4) * 2}" fill="var(--s-ink)"/>`);
      }
    }
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="10" fill="var(--s-ink)"/>`);
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="3.5" fill="var(--s-paper)"/>`);
  }

  return parts.join('\n');
}

function sleeveSvg(me, h, catalog) {
  const rand = mulberry(h);
  const clipId = `plate-${h}`;
  const art = artPlate(h, rand, me.full || me.name || 'LP');
  const bars = Array.from({ length: 7 }, (_, i) => {
    const bw = 2 + ((h >> (i * 3)) & 3) * 2;
    const bx = 44 + i * 11;
    return `<rect x="${bx}" y="562" width="${bw}" height="12" fill="${i === 2 ? 'var(--s-accent)' : 'var(--s-ink)'}"/>`;
  }).join('');

  return raw(`<svg class="art" viewBox="0 0 600 600" direction="ltr" role="img" aria-label="${esc(`${me.full || me.name}, ${catalog}`)}">
<defs>
<clipPath id="${clipId}"><rect x="44" y="32" width="512" height="512"/></clipPath>
</defs>
<rect width="600" height="600" fill="var(--s-bg)"/>
<g clip-path="url(#${clipId})">
${art}
</g>
<rect x="44" y="32" width="512" height="512" fill="none" stroke="var(--s-line)" stroke-width="1"/>
<line x1="16" y1="0" x2="16" y2="600" stroke="var(--s-line)" stroke-width="1"/>
<line x1="18" y1="0" x2="18" y2="600" stroke="var(--s-paper)" stroke-width="1" opacity="0.5"/>
<path d="M34 32h6M44 22v6M566 32h-6M556 22v6M34 544h6M44 554v-6M566 544h-6M556 554v-6" stroke="var(--s-ink)" stroke-width="0.9" fill="none"/>
${bars}
<text x="556" y="572" text-anchor="end" direction="ltr" unicode-bidi="isolate" font-family="ui-monospace, Consolas, monospace" font-size="11" letter-spacing="2" fill="var(--s-ink)">CAT. ${esc(catalog)} · 33⅓ RPM</text>
</svg>`);
}

function discSvg(me, catalog) {
  const [seg] = new Intl.Segmenter(me.lang, { granularity: 'grapheme' }).segment(me.name || 'A');
  const mark = (seg?.segment ?? 'A').toLocaleUpperCase(me.lang);
  const grooves = Array.from({ length: 16 }, (_, i) => {
    const r = 82 + i * 7;
    const op = i % 4 === 0 ? 0.24 : 0.13;
    return `<circle cx="200" cy="200" r="${r}" fill="none" stroke="var(--paper)" stroke-width="0.8" opacity="${op}"/>`;
  }).join('');

  return raw(`<svg class="disc-svg" viewBox="0 0 400 400" direction="ltr" aria-hidden="true" focusable="false">
<circle cx="200" cy="200" r="196" fill="var(--ink)"/>
<path d="M200 200 L358 84 A196 196 0 0 1 384 150 Z M200 200 L42 316 A196 196 0 0 1 16 250 Z" fill="var(--paper)" opacity="0.09"/>
${grooves}
<circle cx="200" cy="200" r="70" fill="var(--accent)"/>
<circle cx="200" cy="200" r="63" fill="none" stroke="var(--paper)" stroke-width="1" opacity="0.7"/>
<text x="200" y="166" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10" letter-spacing="2" fill="var(--paper)">${esc(catalog)}</text>
<text x="200" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="16" fill="var(--paper)">${esc(mark)}</text>
<circle cx="200" cy="200" r="9" fill="var(--paper)"/>
</svg>`);
}

function trackBlock(sideLabel, heading, rows, offset, field) {
  return html`<section class="side">
<div class="side-head">
<span class="side-tag">${sideLabel}</span>
<h2>${heading}</h2>
</div>
<ol class="tracks">
${rows.map((r, i) => html`<li>
<div class="track" data-track="${offset + i}">
<button class="track-num" type="button" data-play="${offset + i}" aria-pressed="false">${pad(offset + i)}</button>
<div class="track-body">
<p class="track-name">${named(r)}</p>
${r[field] && html`<p class="track-note">${r[field]}</p>`}
</div>
${r.year && html`<span class="track-yr">${r.year}</span>`}
</div>
</li>
`)}
</ol>
</section>`;
}

export default {
  id: 'sleeve', name: 'Sleeve', says: 'A record sleeve drawn from your answers, with a sliding disc and liner notes.',
  asks: ['made', 'loves', 'hellos', 'photo', 'deck'],
  style: { palette: 'bindery', type: 'almanac', shape: 'cut', space: 'regular', paper: 'fleck' },
  live: ['sleeve'],
  page: (me) => {
    const seedText = [me.full, me.days, me.own, me.city, ...me.made.map((r) => r.name), ...me.loves.map((r) => r.name)].join('|');
    const h = fnv(seedText);
    const catalog = `LP-${100 + (h % 899)}`;
    const long = me.name.length > 22;

    const sideA = me.made.length ? { rows: me.made, heading: me.words.made, field: 'about' }
      : me.loves.length ? { rows: me.loves, heading: me.words.loves, field: 'why' }
        : me.work.length ? { rows: me.work, heading: me.words.work, field: 'about' }
          : null;
    const sideB = me.made.length && me.loves.length ? { rows: me.loves, heading: me.words.loves, field: 'why' } : null;

    return html`
<main class="spread">
<div class="object">
<div class="stage" data-stage>
<div class="disc">${discSvg(me, catalog)}</div>
<button class="jacket" type="button" data-pull aria-expanded="false" aria-label="${me.words.pull}">
${sleeveSvg(me, h, catalog)}
</button>
</div>
<p class="edition" aria-hidden="true">${catalog} · ${me.city || '33⅓ RPM'}</p>
</div>

<div class="liner">
<header class="mast${!sideA && !me.photo && !me.deck.length && !me.ask && !me.links.length ? ' solo' : ''}">
${hello(me)}
<h1${long && raw(' class="long"')}>${me.name}</h1>
${me.days && html`<p class="days">${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
</header>

${sideA && trackBlock(me.words.sideA, sideA.heading, sideA.rows, 0, sideA.field)}
${sideB && trackBlock(me.words.sideB, sideB.heading, sideB.rows, sideA.rows.length, sideB.field)}

${(me.photo || me.deck.length > 0 || me.ask || me.links.length > 0 || me.city) && html`<footer class="credits">
${me.photo && html`<figure class="insert">${photo(me, 'me')}${me.alt && html`<figcaption>${me.alt}</figcaption>`}</figure>`}
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</div>
</main>`;
  },
  css: `
:root {
  --s-bg: color-mix(in srgb, var(--ink) 5%, var(--paper));
  --s-ink: var(--ink);
  --s-accent: var(--accent);
  --s-mid: color-mix(in srgb, var(--ink) 26%, var(--paper));
  --s-tint: color-mix(in srgb, var(--accent) 18%, var(--paper));
  --s-deep: color-mix(in srgb, var(--accent) 44%, var(--ink));
  --s-paper: var(--paper);
  --s-line: var(--line);
}

main.spread { inline-size: min(100% - 2 * var(--gutter), 76rem); margin-inline: auto; padding-block: clamp(1.75rem, 5vw, 4.5rem) clamp(3rem, 7vw, 5rem); display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; }
@media (min-width: 58rem) {
  main.spread { grid-template-columns: minmax(21rem, 33rem) minmax(0, 1fr); }
  .object { position: sticky; inset-block-start: 2.5rem; }
}

.object { min-inline-size: 0; }
/* Reserve slide-out room inside the stage so the emerging vinyl disc reveals its center label cleanly */
.stage { --dir: 1; position: relative; inline-size: 100%; max-inline-size: 33rem; padding-inline-end: 30%; }
[dir="rtl"] .stage { --dir: -1; }

.jacket { position: relative; z-index: 2; display: block; inline-size: 100%; padding: 0; border: var(--rule) solid var(--line); border-radius: var(--corner); overflow: hidden; box-shadow: 0 1.25rem 2.5rem -1.25rem rgb(0 0 0 / 0.38); transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1); }
.jacket .art { display: block; inline-size: 100%; block-size: auto; }
@media (hover: hover) {
  .jacket:hover { transform: translateY(-2px); }
  .stage:not(.is-open):has(.jacket:hover) .disc { transform: translateX(calc(var(--dir) * 20%)) rotate(calc(var(--dir) * 6deg)); }
}

.disc { position: absolute; z-index: 1; inset-block: 3%; inset-inline-start: 0; aspect-ratio: 1; block-size: 94%; transform: translateX(calc(var(--dir) * 14%)); transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1); pointer-events: none; }
.disc-svg { display: block; inline-size: 100%; block-size: 100%; filter: drop-shadow(0 0.75rem 1.25rem rgb(0 0 0 / 0.34)); }
.stage.is-open .disc { transform: translateX(calc(var(--dir) * 44%)) rotate(calc(var(--dir) * 32deg)); }

.edition { margin-block-start: 0.75rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--soft); font-variant-numeric: tabular-nums; }

.liner { min-inline-size: 0; display: grid; gap: var(--gap); }
.mast { padding-block-end: 1.5rem; border-block-end: var(--rule) solid var(--ink); }
.mast.solo { border-block-end: 0; padding-block-start: clamp(0.5rem, 3vw, 2rem); }
.mast .hello { display: inline-flex; align-items: center; max-inline-size: 100%; overflow-wrap: anywhere; margin-block-end: 0.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1 { font-size: min(var(--display-size), 4.75rem); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 2.75rem); line-height: 1.08; }
.days { margin-block-start: 0.875rem; max-inline-size: 38rem; font-size: 1.08em; }
.own { margin-block-start: 0.5rem; max-inline-size: 38rem; color: var(--soft); }

.side { display: grid; gap: 0.75rem; }
.side-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.5rem 1rem; padding-block-end: 0.5rem; border-block-end: var(--rule) solid var(--line); }
.side-tag { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); text-transform: uppercase; color: var(--accent); }
.side-head h2 { color: var(--soft); }

.tracks > li { border-block-end: var(--rule) solid var(--line); }
.track { display: grid; grid-template-columns: 2.75rem minmax(0, 1fr) auto; align-items: start; gap: 0.25rem 0.75rem; padding-block: 0.375rem; transition: background-color 160ms ease; }
.track.is-playing { background: color-mix(in srgb, var(--accent) 7%, transparent); }
.track-num { display: inline-flex; align-items: center; justify-content: center; min-inline-size: 2.75rem; min-block-size: 2.75rem; font: var(--small-weight) var(--small-size)/1 var(--small); font-variant-numeric: tabular-nums; color: var(--soft); border-radius: var(--corner); }
.track.is-playing .track-num { color: var(--accent); font-weight: 700; }
.track-body { min-inline-size: 0; padding-block: 0.55rem; }
.track-name { font-weight: 500; }
.track-name a { display: inline; overflow-wrap: anywhere; }
.track-note { margin-block-start: 0.25rem; color: var(--soft); }
.track-yr { padding-block-start: 0.72rem; padding-inline-end: 0.25rem; font: var(--small-weight) var(--small-size)/1 var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

.credits { padding-block-start: 1.5rem; border-block-start: var(--rule) solid var(--line); display: grid; gap: 1.5rem; }
.insert { display: flex; flex-wrap: wrap; align-items: end; gap: 0.75rem 1.25rem; }
.insert .me { inline-size: clamp(5rem, 16vw, 7.5rem); aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }
.insert figcaption { flex: 1 1 12rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr)); gap: 1rem 1.5rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); margin-block-end: 0.25rem; }
.ask { max-inline-size: 38rem; font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }

@media print {
  main.spread { display: block; }
  .object { max-inline-size: 24rem; margin-block-end: 2rem; break-inside: avoid; }
  .jacket { box-shadow: none; }
  .disc { transform: translateX(calc(var(--dir) * 24%)); }
}`,
};
