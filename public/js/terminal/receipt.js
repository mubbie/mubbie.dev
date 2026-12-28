// ─── `receipt`: the visit as a paper receipt, printed a line at a time ───
//
// Everything on it comes from visit.js. "Save it" draws the same paper as a picture, right here
// in the browser: nothing is uploaded.

import { visitSoFar } from '../visit.js';
import { icon, reducedMotion } from '../util.js';

const SEATTLE = { timeZone: 'America/Los_Angeles' };
const ARROW = icon('M12 4v11.5m-4.5-4.5 4.5 4.5 4.5-4.5M5 20h14');
const WIDE = 30; // characters across the paper

export function clock(seconds) {
  const two = (n) => String(n).padStart(2, '0');
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

// A long title over as many lines as it needs, leaving room beside the last one for its value
export function wrap(text, value, wide = WIDE) {
  const room = wide - value.length - (value ? 3 : 0);
  const lines = [''];
  for (let word of text.split(/\s+/)) {
    while (word.length > wide) { if (lines.at(-1)) lines.push(''); lines[lines.length - 1] = word.slice(0, wide); word = word.slice(wide); lines.push(''); }
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (next.length <= wide) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  if (lines.at(-1).length > room) {
    // Move the last word down, or if it's one long word, give the value a line of its own
    const words = lines.at(-1).split(' ');
    const last = words.length > 1 ? words.pop() : '';
    if (last && last.length <= room) { lines[lines.length - 1] = words.join(' '); lines.push(last); } else lines.push('');
  }
  return lines;
}

// The paper, line by line: { text, value, center, big, cut, sign }
export function receiptLines({ pages, essays, total }, now = new Date()) {
  const date = now.toLocaleDateString('en-US', { ...SEATTLE, month: 'short', day: 'numeric', year: 'numeric' });
  const time = now.toLocaleTimeString('en-GB', { ...SEATTLE, hour: '2-digit', minute: '2-digit' });
  const row = (text, value) => wrap(text, value).map((line, i, all) => (i < all.length - 1 ? { text: line } : { text: line, value }));
  return [
    { text: 'mubbie.dev', center: true, title: true },
    { text: 'Seattle, WA', center: true },
    { text: `${date}, ${time}`, center: true },
    { cut: true },
    ...pages.flatMap(([name, seconds]) => row(name, clock(seconds))),
    { cut: true },
    ...(essays.length ? [{ text: 'Opened' }, ...essays.flatMap(([title, minutes]) => row(title, minutes ? `${minutes} min read` : '')), { cut: true }] : []),
    { text: 'Time here', value: clock(total), big: true },
    { text: 'Total', value: '$0.00' },
    { cut: true },
    { text: 'Thanks for stopping by.', center: true },
    { sign: true },
  ];
}

function paperFrom(lines) {
  const paper = document.createElement('div');
  paper.className = 'receipt-paper';
  for (const line of lines) {
    const el = document.createElement(line.sign ? 'img' : 'div');
    if (line.sign) Object.assign(el, { src: '/img/signature.svg', alt: 'Signed, Mubbie', width: 1612, height: 838, className: 'receipt-sign' });
    else if (line.cut) el.className = 'receipt-cut';
    else if (line.value) {
      el.className = `receipt-row${line.big ? ' big' : ''}`;
      const [name, dots, value] = ['span', 'i', 'b'].map((tag) => document.createElement(tag));
      name.textContent = line.text;
      dots.setAttribute('aria-hidden', 'true');
      value.textContent = line.value;
      // The space is for screen readers and copying: "Home 1:14"
      el.append(name, ' ', dots, value);
    } else {
      el.className = `${line.center ? 'receipt-center' : ''}${line.title ? ' receipt-title' : ''}`.trim();
      el.textContent = line.text;
    }
    paper.append(el);
  }
  return paper;
}

// The paper as a PNG, drawn from what's on screen, three pixels to one
async function picture(paper) {
  const SCALE = 3;
  const PAD = 28;
  const [w, h] = [paper.offsetWidth, paper.offsetHeight];
  const canvas = Object.assign(document.createElement('canvas'), { width: (w + PAD * 2) * SCALE, height: (h + PAD * 2) * SCALE });
  const x = canvas.getContext('2d');
  const { color, fontFamily } = getComputedStyle(paper);
  await Promise.all([400, 500, 600].map((weight) => document.fonts.load(`${weight} 13px ${fontFamily}`)));
  x.scale(SCALE, SCALE);
  x.translate(PAD, PAD);
  // White paper with a torn edge
  const teeth = Math.round(w / 10);
  const tooth = w / teeth;
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(w, 0);
  x.lineTo(w, h - 5);
  for (let i = teeth; i > 0; i--) { x.lineTo((i - 0.5) * tooth, h); x.lineTo((i - 1) * tooth, h - 5); }
  x.closePath();
  x.save();
  Object.assign(x, { shadowColor: '#00000038', shadowBlur: 14 * SCALE, shadowOffsetY: 5 * SCALE, fillStyle: '#fdfcf8' });
  x.fill();
  x.restore();

  const box = paper.getBoundingClientRect();
  const place = (el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { x: b.left - box.left, middle: b.top - box.top + b.height / 2 }; };
  const write = (el, text = el.textContent) => {
    const style = getComputedStyle(el);
    x.font = `${style.fontWeight} ${style.fontSize} ${fontFamily}`;
    const at = place(el);
    const m = x.measureText('Mg');
    x.fillText(text, at.x, at.middle + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  };
  x.fillStyle = x.strokeStyle = color;
  for (const el of paper.children) {
    const r = el.getBoundingClientRect();
    const [left, top] = [r.left - box.left, r.top - box.top];
    if (el.matches('.receipt-cut')) {
      x.save();
      x.globalAlpha = 0.4;
      x.setLineDash([3, 3]);
      x.beginPath();
      x.moveTo(left, top + 0.5);
      x.lineTo(left + r.width, top + 0.5);
      x.stroke();
      x.restore();
    } else if (el.matches('.receipt-row')) {
      const [name, dots, value] = el.children;
      if (name.textContent) write(name);
      write(value);
      const d = dots.getBoundingClientRect();
      x.save();
      x.globalAlpha = 0.35;
      x.beginPath();
      x.rect(d.left - box.left, top, d.width, r.height);
      x.clip();
      x.font = `400 ${getComputedStyle(el).fontSize} ${fontFamily}`;
      const m = x.measureText('Mg');
      x.fillText('.'.repeat(48), d.left - box.left, top + r.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      x.restore();
    } else if (el.matches('img')) {
      await el.decode();
      const [iw, ih] = [el.offsetWidth, el.offsetHeight];
      x.save();
      x.translate(el.offsetLeft + iw / 2, el.offsetTop + ih / 2);
      x.rotate((-3 * Math.PI) / 180);
      x.drawImage(el, -iw / 2, -ih / 2, iw, ih);
      x.restore();
    } else write(el);
  }
  return new Promise((done, failed) => { canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error('no picture'))), 'image/png'); });
}

// Phones get their own share sheet, where "Save Image" is. Everything else downloads it.
async function keep(paper) {
  const name = 'mubbie-dev-receipt.png';
  const blob = await picture(paper);
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function printReceipt(out, trimmed) {
  out.addLine('$', trimmed, null);
  const lines = receiptLines(visitSoFar());
  const text = lines.map((l) => (l.cut ? '-'.repeat(WIDE) : l.sign ? 'Mubbie' : l.value ? `${`${l.text} `.padEnd(WIDE - l.value.length - 1, '.')} ${l.value}` : l.text)).join('\n');
  if (!out.live) { out.addNode(null, text); return; }
  const paper = paperFrom(lines);
  const slot = document.createElement('div');
  slot.className = 'receipt-slip';
  const feed = document.createElement('div');
  feed.className = 'receipt-feed';
  feed.append(paper);
  const save = Object.assign(document.createElement('button'), { type: 'button', className: 'receipt-save', innerHTML: `${ARROW}<span>Save it</span>` });
  slot.append(feed, save);
  out.addNode(slot, text);
  // Not disabled while it works, since that would take the keyboard's place away
  let busy = false;
  save.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try { await keep(paper); } catch { out.addLine(null, null, 'the picture didn’t come out. a screenshot works too.', true); }
    busy = false;
  });

  if (reducedMotion.matches) return;
  // The printer pushes the paper out a line at a time, and waits a little at each cut.
  // Ctrl+C, or another command, and the rest comes out at once
  const steps = [...paper.children].map((el) => el.offsetTop + el.offsetHeight);
  steps[steps.length - 1] = paper.offsetHeight;
  slot.dataset.printing = '';
  let i = 0;
  const show = (h) => { feed.style.height = `${h + (h ? 8 : 0)}px`; paper.style.transform = `translateY(${h - paper.offsetHeight}px)`; };
  const done = () => { delete slot.dataset.printing; feed.style.height = paper.style.transform = ''; out.follow(); };
  show(0);
  const next = () => {
    if (i >= steps.length) { done(); return; }
    show(steps[i]);
    out.follow();
    const pause = lines[i].cut ? 170 : 80;
    i += 1;
    out.later(next, pause, done);
  };
  out.later(next, 250, done);
}
