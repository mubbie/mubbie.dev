// The 404 page shows the path that was asked for, not a stand-in
let path = location.pathname;
try { path = decodeURIComponent(path); } catch { /* a malformed path shows as typed */ }
document.querySelectorAll('.path').forEach((el) => { el.textContent = path; });
