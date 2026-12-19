// Bahamas: a record slides out of the sleeve, spins, and plays my favorite song.
// Mounts into any [data-place="bahamas"] .bahamas-slot, now or when it appears later.
(function () {
  const TRACK = '75c5cm8y5Fzb6aTZM3MOpN';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NOTES = ['♪', '♫', '♩', '♬'];

  const record = `
    <svg class="bh-disc" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="58" class="bh-vinyl"/>
      <circle cx="60" cy="60" r="50" class="bh-groove"/><circle cx="60" cy="60" r="43" class="bh-groove"/>
      <circle cx="60" cy="60" r="36" class="bh-groove"/><circle cx="60" cy="60" r="29" class="bh-groove"/>
      <path d="M60 2a58 58 0 0 1 41 17" class="bh-shine"/>
      <circle cx="60" cy="60" r="21" class="bh-label"/>
      <path d="M48 66q12-10 24 0" class="bh-wave"/><path d="M50 58c2-8 6-11 10-11" class="bh-palm"/>
      <circle cx="60" cy="60" r="2.6" class="bh-hole"/>
    </svg>`;

  function mount(slot) {
    if (slot.dataset.bhMounted) return;
    slot.dataset.bhMounted = '1';
    const row = slot.closest('[data-place="bahamas"]') || slot.parentElement;
    slot.innerHTML = `
      <button class="bh-sleeve" type="button" aria-pressed="false" aria-label="Play Bahamas by Young Jonn, my favorite song ever">
        <span class="bh-record">${record}</span>
        <span class="bh-cover"><b>Bahamas</b><small>Young Jonn</small></span>
      </button>
      <span class="bh-scribble" aria-hidden="true">my favorite song ever<svg viewBox="0 0 60 30"><path d="M4 6q26 2 44 18m0 0-9-1m9 1-2-9"/></svg></span>
      <span class="bh-notes" aria-hidden="true"></span>`;

    const sleeve = slot.querySelector('.bh-sleeve');
    const notes = slot.querySelector('.bh-notes');
    let timer = 0;

    function burst() {
      if (calm) return;
      const n = document.createElement('i');
      n.textContent = NOTES[(Math.random() * NOTES.length) | 0];
      n.style.setProperty('--x', `${Math.round(Math.random() * 70 - 20)}px`);
      n.style.setProperty('--r', `${Math.round(Math.random() * 50 - 25)}deg`);
      n.style.setProperty('--s', (0.8 + Math.random() * 0.7).toFixed(2));
      notes.append(n);
      n.addEventListener('animationend', () => n.remove());
    }

    function play(on) {
      sleeve.setAttribute('aria-pressed', String(on));
      row.classList.toggle('bh-playing', on);
      document.documentElement.classList.toggle('bh-island', on);
      clearInterval(timer);
      if (on) { for (let i = 0; i < 5; i++) setTimeout(burst, i * 90); timer = setInterval(burst, 650); }
      ticket(on);
    }
    sleeve.addEventListener('click', () => play(sleeve.getAttribute('aria-pressed') !== 'true'));
    document.addEventListener('bh:stop', () => play(false));
  }

  // "Now boarding" ticket that docks at the bottom with the Spotify player
  function ticket(on) {
    let t = document.querySelector('.bh-ticket');
    if (!t) {
      t = document.createElement('aside');
      t.className = 'bh-ticket';
      t.setAttribute('aria-label', 'Now playing');
      t.innerHTML = `
        <div class="bh-stub"><small>SEA</small><span class="bh-plane">✈</span><small>NAS</small></div>
        <div class="bh-body">
          <p class="bh-board">Now boarding</p>
          <iframe title="Bahamas by Young Jonn on Spotify" src="about:blank" data-src="https://open.spotify.com/embed/track/${TRACK}" allow="autoplay; clipboard-write; encrypted-media; fullscreen"></iframe>
        </div>
        <button class="bh-close" type="button" aria-label="Close the player">×</button>`;
      t.querySelector('.bh-close').addEventListener('click', () => document.dispatchEvent(new Event('bh:stop')));
      document.body.append(t);
    }
    const f = t.querySelector('iframe');
    if (on && f.getAttribute('src') === 'about:blank') f.src = f.dataset.src;
    requestAnimationFrame(() => t.classList.toggle('open', on));
  }

  function scan(root) { (root.querySelectorAll ? root : document).querySelectorAll('[data-place="bahamas"] .bahamas-slot, .bahamas-slot').forEach(mount); }

  function start() {
    scan(document);
    new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('.bahamas-slot')) mount(n); else scan(n); } })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.Bahamas = { mount };
})();
