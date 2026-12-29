// A photo from a phone says where and when it was taken. This keeps the picture and drops the rest, without
// drawing it again, so it works outside a browser too. Anything that isn't a JPEG, PNG or WebP gives null.
const word = (b, at, n = 4) => String.fromCharCode(...b.subarray(at, at + n));
const join = (parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

export function strip(b) {
  try {
    if (b[0] === 0xff && b[1] === 0xd8) return jpeg(b);
    if (word(b, 1, 3) === 'PNG') return png(b);
    if (word(b, 0) === 'RIFF' && word(b, 8) === 'WEBP') return webp(b);
  } catch { /* cut short, so not a picture anyone can use */ }
  return null;
}

function jpeg(b) {
  const v = view(b), out = [b.subarray(0, 2)];
  let turned = 1, at = 2;
  for (;;) {
    while (b[at] === 0xff && b[at + 1] === 0xff) at++;
    const kind = b[at + 1];
    if (b[at] !== 0xff) return null;
    // Some phones hide a second picture after the end, with its own location in it
    if (kind === 0xd9) { out.push(b.subarray(at, at + 2)); break; }
    let end = at + 2 + v.getUint16(at + 2);
    if (kind === 0xe1 && word(b, at + 4) === 'Exif') turned = way(v, at + 10) || turned;
    if (kind === 0xda) while (!(b[end] === 0xff && b[end + 1] && (b[end + 1] < 0xd0 || b[end + 1] > 0xd7))) if (++end >= b.length) return null;
    // 0xe2 can hold the colors, and 0xee says how they're mixed. The other notes go
    const note = kind === 0xfe || (kind > 0xe0 && kind < 0xf0 && kind !== 0xee && !(kind === 0xe2 && word(b, at + 4, 11) === 'ICC_PROFILE'));
    if (!note) out.push(b.subarray(at, end));
    at = end;
  }
  // Which way up it goes is the one thing worth keeping
  if (turned > 1) out.splice(1, 0, Uint8Array.of(0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, turned, 0, 0, 0, 0, 0, 0));
  return join(out);
}
function way(v, at) {
  const little = v.getUint16(at) === 0x4949, first = at + v.getUint32(at + 4, little);
  for (let i = 0, n = v.getUint16(first, little); i < n; i++) { const tag = first + 2 + i * 12; if (v.getUint16(tag, little) === 0x0112) { const to = v.getUint16(tag + 8, little); return to <= 8 ? to : 1; } }
  return 0;
}

function png(b) {
  const v = view(b), out = [b.subarray(0, 8)];
  for (let at = 8; at < b.length;) {
    const kind = word(b, at + 4), end = at + 12 + v.getUint32(at);
    if (end > b.length) return null;
    if (!['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'].includes(kind)) out.push(b.subarray(at, end));
    if (kind === 'IEND') return join(out);
    at = end;
  }
  return null;
}

function webp(b) {
  const v = view(b), out = [b.slice(0, 12)];
  for (let at = 12, last = Math.min(b.length, 8 + v.getUint32(4, true)); at + 8 <= last;) {
    const kind = word(b, at), size = v.getUint32(at + 4, true), end = Math.min(b.length, at + 8 + size + (size & 1));
    if (kind !== 'EXIF' && kind !== 'XMP ') { const part = b.slice(at, end); if (kind === 'VP8X') part[8] &= ~0x0c; out.push(part); }
    at = end;
  }
  const all = join(out);
  view(all).setUint32(4, all.length - 8, true);
  return all;
}
