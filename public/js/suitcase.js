// ─── The suitcase on /places ───
//
// It opens on a plain side, with a plane parked on it and two stickers that peel. The other side has a sticker
// for everywhere I've been. This part is on the page from the start. The rest (js/suitcase/) is a lot of
// drawing, so it comes once you're near. If it can't, the stickers go on the page in rows.

import { stickerSvg } from './suitcase/stickers.js';
import { esc } from './util.js';

export function suitcaseHtml(stickers) {
  const buttons = stickers.map(({ place }, i) => (
    `<button type="button" class="stick" data-place="${esc(place.id)}" tabindex="${i ? -1 : 0}" aria-label="${esc(place.name)}" aria-pressed="false"></button>`
  )).join('');
  return `<div class="luggage" data-side="plain">
    <div class="body">
      <canvas class="metal" aria-hidden="true"></canvas>
      <button type="button" class="grip" aria-label="Push the suitcase"></button>
      <div class="sides"><div class="leaf"><div class="case" role="toolbar" aria-label="Places I’ve been" aria-describedby="case-keys" inert>${buttons}</div></div></div>
    </div>
    <canvas class="papers" aria-hidden="true"></canvas>
    <div class="over"><div class="tag"><b aria-hidden="true">SEA</b><i class="stand"></i><button type="button" class="fly" aria-label="Fly the plane to the other side, with the places"></button></div></div>
    <canvas class="papers vinyls" aria-hidden="true"></canvas>
    ${'<button type="button" class="peel" hidden><i></i></button>'.repeat(2)}
    <p class="sr-only" role="status"></p>
    <p class="sr-only" id="case-keys">Arrow keys go from sticker to sticker. Space opens one and closes it, and the arrows move it while it’s open. Escape closes it.</p>
  </div>`;
}

const NEAR = '1200px 0px';

export function mountSuitcase(root, stickers) {
  const luggage = root.querySelector('.luggage');
  let kit = null;
  let coming = null;
  const load = () => (coming ??= import('./suitcase/case.js').then(async ({ mountCase }) => { kit = await mountCase(luggage, stickers); }).catch((error) => {
    console.error(error);
    luggage.outerHTML = `<ul class="stickers-plain">${stickers.map((s) => `<li data-place="${esc(s.place.id)}">${stickerSvg(s)}<span class="sr-only">${esc(s.place.name)}</span></li>`).join('')}</ul>`;
  }));
  if (!luggage || !stickers.length) return { visit() {}, dusk() {} };
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      watch.disconnect();
      load();
    }, { rootMargin: NEAR });
    watch.observe(luggage);
  } else load();
  return {
    // Shows one place, open, on whichever side it is
    visit: (id) => load().then(() => kit?.visit(id)),
    dusk: () => kit?.dusk(),
  };
}
