// ─── Small HTTP helpers shared by every route ───

// Worker responses aren't static files, so public/_headers doesn't reach them. API answers
// are data: never sniffed as HTML, never framed, never allowed to load anything.
export const API_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// A JSON response. Errors are never cacheable; successes default to no-store unless the
// caller sets Cache-Control (only public, idempotent reads should).
/** @param {unknown} data @param {number} status @param {Record<string, string>} headers */
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...API_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

/** @param {string} allow */
export function methodNotAllowed(allow) {
  return json({ error: 'method-not-allowed' }, 405, { Allow: allow });
}

/** @param {string} body @param {number} status */
export function text(body, status) {
  return new Response(body, { status, headers: { ...API_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// Constant-time check of "Authorization: Bearer <secret>". False when the secret isn't set.
/** @param {Request} request @param {string | undefined} secret */
export function bearerMatches(request, secret) {
  if (!secret) return false;
  const enc = new TextEncoder();
  const given = enc.encode(request.headers.get('Authorization') || '');
  const expected = enc.encode(`Bearer ${secret}`);
  return given.byteLength === expected.byteLength && crypto.subtle.timingSafeEqual(given, expected);
}
