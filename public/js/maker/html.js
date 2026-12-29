// Every template is written with html`…`. Whatever goes into the gaps is escaped, lists are joined, and
// empty answers leave nothing behind, so what people type can never turn into code.
const SAFE = Symbol('safe');
export const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const raw = (text) => ({ [SAFE]: String(text) });
const put = (v) => (v == null || v === false || v === '' ? '' : Array.isArray(v) ? v.map(put).join('') : v[SAFE] ?? esc(v));
export const html = (parts, ...values) => raw(parts.reduce((out, part, i) => out + put(values[i - 1]) + part));

// Tidy enough to read in a text editor: one step in per level, no holes where an answer was left out
const VOID = /^<(area|br|col|hr|img|input|link|meta|source|wbr|path|circle|rect|line|polyline|polygon|ellipse|use)\b|\/>$/;
export function tidy(markup, depth = 0) {
  const out = [];
  let keep = false;
  for (const line of put(markup).split('\n')) {
    if (keep) { out.push(line); keep = !line.includes('</pre>'); continue; }
    const text = line.trim();
    if (!text) continue;
    const tags = text.match(/<!--.*?-->|<\/?[a-z][^>]*>/gi) ?? [];
    const step = tags.reduce((n, t) => n + (t.startsWith('</') ? -1 : t.startsWith('<!--') || VOID.test(t) ? 0 : 1), 0);
    const first = text.startsWith('</') ? 1 : 0;
    out.push('  '.repeat(Math.max(0, depth - first)) + text);
    depth = Math.max(0, depth + step);
    keep = text.includes('<pre') && !text.includes('</pre>');
  }
  return out.join('\n');
}
