// Pictures are drawn again on a canvas before they're used. That makes them small, and it leaves behind
// where and when they were taken. They never leave the browser.
export async function smaller(file, most = 1000) {
  const img = new Image();
  img.src = await new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = fail; r.readAsDataURL(file); });
  await img.decode();
  // A drawing with no size of its own has to be given one
  const w = img.naturalWidth || most, h = img.naturalHeight || most, k = Math.min(1, most / Math.max(w, h));
  const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  const out = c.toDataURL('image/jpeg', 0.82);
  if (out.length < 200) throw new Error('empty');
  return out;
}
