// ─── Fetch helper shared by the page and the terminal ───

// look(res) sees the answer's headers first
export function fetchJSON(url, look) {
  return fetch(url).then((res) => {
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('json')) throw new Error(`${url}: unexpected content-type ${type}`);
    look?.(res);
    return res.json();
  });
}
