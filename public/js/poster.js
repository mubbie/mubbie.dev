// ─── "Share my year": draws a race poster on a canvas to save, copy or share ───
//
// The calendar is re-fetched (uncached) before the preview and again before every save or
// copy, so a poster never goes out with stale dates. If the data changed in between, the
// preview is redrawn and the visitor is asked to check it first. Copy hands the clipboard a
// promise so the browser still sees the click; Share can't wait, so it sends right away only
// when the calendar was checked in the last minute, and otherwise checks first.

import { q } from './util.js';
import { SEASONS, dateLabel, currentYear, cleanRaces } from './races.js';

const FETCH_TIMEOUT_MS = 10500;
const FRESH_MS = 60_000;

let dialog = null;
let request = null;
let serial = 0;
let clickId = 0;
let file = null;
let url = null;
let seen = '';
let prepared = '';
let checkedAt = 0;
let busy = false;

const msg = (text) => { q('.msg', dialog).textContent = text; };
const selected = () => ['yr', 'format', 'tone'].map((id) => q(`#${id}`, dialog).value).join('-');
const stale = (id) => id !== serial || !dialog.open;

// A season straight from the server, or an error if it's unreachable or malformed
async function latest(y) {
  request?.abort();
  const ctrl = new AbortController();
  request = ctrl;
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${SEASONS[y].file}?v=${Date.now()}-${++clickId}`, {
      cache: 'no-store',
      credentials: 'omit',
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error('unavailable');
    // The same rows the page shows, so the two never disagree
    const events = cleanRaces(await res.json(), y).map(({ order, ...x }) => x);
    if (!events.length) throw new Error('bad data');
    return events;
  } finally {
    clearTimeout(timer);
  }
}

// Buttons stay focusable while they wait, so keyboard focus never falls out of the dialog
function setReady(ready) {
  busy = !ready;
  ['#save', '#copy', '#send'].forEach((sel) => {
    const el = q(sel, dialog);
    if (ready) el.removeAttribute('aria-disabled');
    else el.setAttribute('aria-disabled', 'true');
  });
}

function invalidate() {
  file = null;
  checkedAt = 0;
  setReady(false);
}

const usable = () => Boolean(file) && !busy && dialog.open;

function showError(id) {
  if (stale(id)) return;
  invalidate();
  q('canvas', dialog).hidden = true;
  msg('Couldn’t check the latest calendar. Check your connection and try again.');
  q('#retry', dialog).hidden = false;
}

// One real photo per sport, cropped to 4:5
const PHOTOS = { run: '/img/races/run.jpg', ride: '/img/races/ride.jpg' };
const photos = {};

// A photo that fails to load leaves the poster without one
function photo(kind) {
  photos[kind] ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = PHOTOS[kind];
  });
  return photos[kind];
}

// The photo as a tilted print with a strip of tape
function drawSticker(g, img, cx, cy, w, h, tilt, accent) {
  const pad = 14;
  g.save();
  g.translate(cx, cy);
  g.rotate(tilt);
  g.shadowColor = 'rgba(0, 0, 0, 0.22)';
  g.shadowBlur = 28;
  g.shadowOffsetY = 10;
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, 16);
  g.fill();
  g.shadowColor = 'transparent';
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 8);
  g.save();
  g.clip();
  g.drawImage(img, -w / 2, -h / 2, w, h);
  g.restore();
  g.rotate(-tilt * 2.4);
  g.globalAlpha = 0.7;
  g.fillStyle = accent;
  g.fillRect(-62, -h / 2 - pad - 16, 124, 34);
  g.restore();
}

async function renderRows(events, y, id) {
  const tall = q('#format', dialog).value === '1920';
  const black = q('#tone', dialog).value === 'dark';
  const season = SEASONS[y];
  const ride = season.plan;
  const h = tall ? 1920 : 1350;
  const canvas = q('canvas', dialog);
  const g = canvas.getContext('2d');
  if (!g) throw new Error('no canvas');
  const ink = black ? '#e8e8ed' : '#1a1a1a';
  const bg = black ? '#000' : '#fff';
  const muted = black ? '#aaaab5' : '#5c5c5c';
  const accent = black ? '#22c55e' : '#137a38';
  const line = black ? '#343438' : '#dedee1';
  const orange = black ? '#fb9044' : '#b84608';

  const fonts = ['500 110px "Source Serif 4"', 'italic 500 110px "Source Serif 4"', '600 32px "IBM Plex Sans"', '500 26px "IBM Plex Mono"'];
  const [img] = await Promise.all([
    photo(ride ? 'ride' : 'run'),
    ...fonts.map((f) => document.fonts?.load(f).catch(() => {})),
  ]);
  if (stale(id)) return;

  canvas.width = 1080;
  canvas.height = h;
  g.fillStyle = bg;
  g.fillRect(0, 0, canvas.width, h);
  // Text that runs long gets a smaller font, never squeezed letters
  const say = (t, x, top, font, color = ink, max = 980, side = 'left') => {
    g.fillStyle = color;
    g.font = font;
    const wide = g.measureText(t).width;
    if (wide > max) g.font = font.replace(/(\d+(?:\.\d+)?)px/, (_, px) => `${Math.floor(px * max / wide)}px`);
    g.textAlign = side;
    g.fillText(t, x, top, max);
    return Math.min(wide, max);
  };
  const rule = (at, color = line) => {
    g.fillStyle = color;
    g.fillRect(60, at, 960, 2);
  };
  const mono = '500 26px "IBM Plex Mono"';
  const small = '500 23px "IBM Plex Mono"';
  const head = '500 107px "Source Serif 4"';
  const o = tall ? 146 : 0;
  say('>_ mubbie.dev', 60, 62 + o, mono, accent);
  say(`${y}  /  ${ride ? 'My race plans' : 'My running year'}`, 1020, 62 + o, mono, muted, 650, 'right');
  rule(86 + o, accent);

  const dy = tall ? 64 : 0;
  const goal = events.find((x) => x.goal);
  const destination = String(goal?.location ?? '').split(/\s+to\s+/)[1]?.trim();
  const marathon = !ride && Boolean(goal?.completed) && String(goal?.name ?? '').toLowerCase().includes('marathon');
  const headline = destination ? ['Riding to', destination] : marathon ? ['My first', 'marathon'] : [`My ${y}`, ride ? 'race plans' : 'race recap'];
  say(headline[0], 56, 211 + o + dy, head, ink, 580);
  say(headline[1], 57, 315 + o + dy, `italic ${head}`, accent, 579);
  say(goal ? [goal.location, dateLabel(goal), goal.distance || (marathon ? '26.2 mi' : '')].filter(Boolean).join('  /  ') : `${events.length} events`, 61, 365 + o + dy, mono, ink, 574);

  if (img) {
    const w = tall ? 290 : 228;
    drawSticker(g, img, 868, tall ? 460 : 272, w, w * 1.25, ride ? -0.06 : 0.06, accent);
  }

  const top = o + (tall ? 530 : 438);
  const bottom = h - (tall ? 250 : 107);
  const row = (bottom - top) / events.length;
  events.forEach((x, i) => {
    const ty = top + row * i;
    const col = x.goal ? accent : x.completed === false ? muted : ink;
    if (x.goal) {
      g.fillStyle = black ? '#0d2616' : '#eaf7ed';
      g.fillRect(45, ty, 990, row);
    }
    rule(ty);
    const base = ty + row / 2 + 10;
    say(dateLabel(x), 60, base, mono, x.goal ? accent : muted, 166);
    const named = say(x.name, 239, base, `600 ${tall ? 35 : 32}px "IBM Plex Sans"`, col, 560);
    const status = x.completed === false
      ? 'Missed'
      : x.goal
        ? [x.distance || (marathon ? '26.2 mi' : ''), x.pr ? 'PR' : x.completed ? '✓' : 'goal'].filter(Boolean).join(' · ')
        : x.completed ? `✓${x.pr ? ' PR' : ''}` : (x.distance || '');
    // The distance can use whatever room the name leaves
    say(status, 1020, base, mono, x.pr || x.goal ? accent : x.completed === false ? orange : muted, Math.max(204, 1020 - 239 - named - 32), 'right');
  });
  rule(bottom, accent);
  say('Mubbie Idoko', 60, bottom + 58, '600 31px "IBM Plex Sans"', ink, 290);
  const count = (fn) => events.filter(fn).length;
  const summary = ride
    ? `${events.length} events · ${count((x) => x.tba)} dates to confirm`
    : `${count((x) => x.completed)} finishes · ${count((x) => x.pr)} PRs · ${count((x) => x.completed === false)} missed`;
  say(summary, 1020, bottom + 58, small, accent, 630, 'right');

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (stale(id)) return;
  if (!blob) throw new Error('no image');
  const old = url;
  const name = `Mubbie-${y}-${tall ? 'story' : 'feed'}-${black ? 'dark' : 'light'}.png`;
  file = new File([blob], name, { type: 'image/png' });
  url = URL.createObjectURL(blob);
  if (old) URL.revokeObjectURL(old);
  const save = q('#save', dialog);
  save.download = name;
  save.href = url;
  q('#copy', dialog).hidden = !navigator.clipboard?.write || !window.ClipboardItem;
  q('#send', dialog).hidden = !(navigator.share && navigator.canShare?.({ files: [file] }));
  setReady(true);
  msg(`1080 × ${h} px · PNG`);
}

async function drawPoster() {
  const id = ++serial;
  const y = Number(q('#yr', dialog).value);
  const config = selected();
  const retry = q('#retry', dialog);
  if (document.activeElement === retry) q('#yr', dialog).focus();
  invalidate();
  q('canvas', dialog).hidden = true;
  retry.hidden = true;
  msg('Checking the latest calendar…');
  try {
    const events = await latest(y);
    if (stale(id)) return;
    await renderRows(events, y, id);
    if (stale(id)) return;
    seen = JSON.stringify(events);
    prepared = config;
    checkedAt = Date.now();
    q('canvas', dialog).hidden = false;
  } catch {
    showError(id);
  }
}

// Re-check the calendar and redraw. True when the poster on screen was already current.
async function refresh() {
  const id = ++serial;
  const y = Number(q('#yr', dialog).value);
  const config = selected();
  const previous = seen;
  setReady(false);
  msg('Checking the latest calendar…');
  try {
    const events = await latest(y);
    if (stale(id)) return false;
    await renderRows(events, y, id);
    if (stale(id)) return false;
    seen = JSON.stringify(events);
    checkedAt = Date.now();
    if (prepared !== config || previous !== seen) {
      prepared = config;
      msg('Calendar updated. Check the new image, then tap Save, Copy or Share again.');
      return false;
    }
    return true;
  } catch {
    showError(id);
    return false;
  }
}

async function savePicture() {
  if (!usable() || !(await refresh())) return;
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
}

function copyPicture() {
  if (!usable()) return;
  // clipboard.write has to start inside the click; the image it gets can arrive later
  const image = refresh().then((ok) => {
    if (!ok) throw new Error('changed');
    return file;
  });
  let write;
  try {
    write = navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
  } catch (e) {
    write = Promise.reject(e);
  }
  write.then(
    () => msg('Copied. Paste it into your post.'),
    () => image.then(() => msg('Clipboard unavailable. Save the PNG instead.'), () => {}),
  );
}

async function sharePicture() {
  if (!usable()) return;
  if (Date.now() - checkedAt > FRESH_MS) {
    if (await refresh()) msg('That’s the latest calendar. Tap Share again to send it.');
    return;
  }
  try {
    await navigator.share({ files: [file] });
  } catch (e) {
    if (e?.name !== 'AbortError') msg('Sharing unavailable. Save the PNG instead.');
  }
}

export function sharePoster() {
  dialog ??= q('#poster');
  if (!dialog || dialog.open) return;
  const years = Object.keys(SEASONS).map(Number).sort((a, b) => b - a)
    .filter((y) => !q(`#y${y}`)?.hidden);
  dialog.innerHTML = `<div class="posterhead"><strong>Share my year</strong><button type="button" aria-label="Close" data-close>×</button></div>
  <div class="posterset"><select id="yr" aria-label="Poster year">${years.map((y) => `<option value="${y}">${y} · ${SEASONS[y].plan ? 'Cycling' : 'Running'}</option>`).join('')}</select>
  <select id="format" aria-label="Image shape"><option value="1350">Feed · 4:5</option><option value="1920">Story · 9:16</option></select>
  <select id="tone" aria-label="Image color"><option value="light">Light</option><option value="dark">Dark</option></select></div>
  <canvas role="img" aria-label="Poster preview" hidden></canvas>
  <div class="exports"><a id="save" role="button" tabindex="0" aria-disabled="true">Save PNG ↓</a><button type="button" id="copy" aria-disabled="true">Copy image</button><button type="button" id="send" hidden aria-disabled="true">Share…</button></div><button type="button" hidden id="retry">Retry</button><div class="msg" role="status"></div>`;
  const year = currentYear();
  if (years.includes(year)) q('#yr', dialog).value = String(year);
  q('#tone', dialog).value = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  dialog.querySelectorAll('select').forEach((s) => s.addEventListener('change', drawPoster));
  q('[data-close]', dialog).addEventListener('click', () => dialog.close());
  q('#retry', dialog).addEventListener('click', drawPoster);
  const save = q('#save', dialog);
  save.addEventListener('click', (e) => { e.preventDefault(); savePicture(); });
  save.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      savePicture();
    }
  });
  q('#copy', dialog).addEventListener('click', copyPicture);
  q('#send', dialog).addEventListener('click', sharePicture);
  dialog.showModal();
  drawPoster();
}

export function initPoster() {
  dialog = q('#poster');
  const button = q('#races .share');
  if (!dialog || !button) return;
  if (typeof dialog.showModal !== 'function') {
    button.hidden = true;
    return;
  }
  button.addEventListener('click', sharePoster);
  dialog.addEventListener('close', () => {
    request?.abort();
    if (url) URL.revokeObjectURL(url);
    url = null;
    file = null;
    busy = false;
    serial++;
    // Safari doesn't hand focus back to the button on its own
    if (!button.hidden) button.focus({ preventScroll: true });
  });
}
