// ─── Fetch helper shared by the page and the terminal ───

export function fetchJSON(url) {
  return fetch(url).then((res) => {
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('json')) throw new Error(`${url}: unexpected content-type ${type}`);
    return res.json();
  });
}
