// A .zip with nothing squeezed, which every computer opens. Names and dates go in as the format wants them
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (bytes) => { let c = ~0; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };

export function zip(files, now = new Date()) {
  const text = new TextEncoder(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  const parts = [], index = [];
  let at = 0;
  for (const [name, content] of Object.entries(files)) {
    const path = text.encode(name), body = typeof content === 'string' ? text.encode(content) : content, sum = crc(body);
    const head = (sign, size, more) => { const v = new DataView(new ArrayBuffer(size)); v.setUint32(0, sign, true); let o = 4; for (const [n, bytes] of more) { bytes === 2 ? v.setUint16(o, n, true) : v.setUint32(o, n, true); o += bytes; } return new Uint8Array(v.buffer); };
    const shared = [[20, 2], [0x800, 2], [0, 2], [time, 2], [day, 2], [sum, 4], [body.length, 4], [body.length, 4], [path.length, 2], [0, 2]];
    parts.push(head(0x04034b50, 30, shared), path, body);
    index.push(head(0x02014b50, 46, [[20, 2], ...shared, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), path);
    at += 30 + path.length + body.length;
  }
  const size = index.reduce((n, p) => n + p.length, 0), end = new DataView(new ArrayBuffer(22)), count = Object.keys(files).length;
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, count, true); end.setUint16(10, count, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...index, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

// And back again, also when the computer has squeezed it since. Only what the maker reads is opened
export async function unzip(blob) {
  const v = new DataView(await blob.arrayBuffer()), text = new TextDecoder(), files = {};
  let end = v.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) return files;
  for (let n = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true); n > 0; n--) {
    const method = v.getUint16(at + 10, true), size = v.getUint32(at + 24, true), name = v.getUint16(at + 28, true), head = v.getUint32(at + 42, true);
    const start = head + 30 + v.getUint16(head + 26, true) + v.getUint16(head + 28, true);
    const path = text.decode(new Uint8Array(v.buffer, at + 46, name)), wanted = /\.(md|txt|html?|jpe?g|png|webp)$/i.test(path) && !/(^|\/)(__MACOSX|\.claude|\.agents)\//.test(path) && size < 4e7;
    if (wanted && method === 0) files[path] = new Uint8Array(v.buffer, start, size);
    if (wanted && method === 8) files[path] = new Uint8Array(await new Response(new Blob([new Uint8Array(v.buffer, start, v.getUint32(at + 20, true))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    at += 46 + name + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return files;
}
