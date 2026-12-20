// Records: a place with a song gets a record. It slides out of the sleeve, spins,
// and plays the song in a "now boarding" ticket docked at the bottom.
// Mounts into any .record-slot, now or when it appears later. The slot carries the song:
// data-record (place id), data-title, data-artist, data-track (Spotify id), data-note, data-code.
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NOTES = ['♪', '♫', '♩', '♬'];

  // Art for each sleeve and record label. A place without its own art gets plain rings.
  const wheel = `<svg class="rec-art" viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="26"/><circle cx="30" cy="30" r="17" opacity=".6"/><circle cx="30" cy="30" r="4"/>
      ${[0, 30, 60, 90, 120, 150].map((a) => { const r = (a * Math.PI) / 180; return `<path d="M${(30 - 26 * Math.cos(r)).toFixed(1)} ${(30 - 26 * Math.sin(r)).toFixed(1)}L${(30 + 26 * Math.cos(r)).toFixed(1)} ${(30 + 26 * Math.sin(r)).toFixed(1)}"/>`; }).join('')}
      ${Array.from({ length: 12 }, (_, k) => { const r = (k * Math.PI) / 6; return `<rect x="${(27.5 + 26 * Math.cos(r)).toFixed(1)}" y="${(28 + 26 * Math.sin(r)).toFixed(1)}" width="5" height="4.5" rx="1"/>`; }).join('')}
    </svg>`;
  const ART = {
    bahamas: { cover: '', label: '<path d="M48 66q12-10 24 0" class="rec-line"/><path d="M50 58c2-8 6-11 10-11" class="rec-line"/>' },
    vienna: { cover: wheel, label: '<circle cx="60" cy="60" r="12" class="rec-ring"/><circle cx="60" cy="60" r="16" class="rec-ring"/>' },
  };
  const plain = { cover: '', label: '<circle cx="60" cy="60" r="14" class="rec-ring"/>' };

  const disc = (label) => `
    <svg class="rec-disc" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="58" class="rec-vinyl"/>
      <circle cx="60" cy="60" r="50" class="rec-groove"/><circle cx="60" cy="60" r="43" class="rec-groove"/>
      <circle cx="60" cy="60" r="36" class="rec-groove"/><circle cx="60" cy="60" r="29" class="rec-groove"/>
      <path d="M60 2a58 58 0 0 1 41 17" class="rec-shine"/>
      <circle cx="60" cy="60" r="21" class="rec-label"/>${label}
      <circle cx="60" cy="60" r="2.6" class="rec-hole"/>
    </svg>`;

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function mount(slot) {
    if (slot.dataset.recMounted) return;
    slot.dataset.recMounted = '1';
    const { record: id, title, artist, track, note = '', code = '' } = slot.dataset;
    const art = ART[id] || plain;
    const row = slot.closest('[data-place]') || slot.parentElement;
    slot.innerHTML = `
      <button class="rec-sleeve" type="button" aria-pressed="false" aria-label="Play ${esc(title)} by ${esc(artist)}${note ? `, ${esc(note)}` : ''}">
        <span class="rec-record">${disc(art.label)}</span>
        <span class="rec-cover">${art.cover}<b>${esc(title)}</b><small>${esc(artist)}</small></span>
      </button>
      ${note ? `<span class="rec-scribble${note.length > 22 ? ' rec-long' : ''}" aria-hidden="true">${esc(note)}<svg viewBox="0 0 60 30"><path d="M4 6q26 2 44 18m0 0-9-1m9 1-2-9"/></svg></span>` : ''}
      <span class="rec-notes" aria-hidden="true"></span>`;

    const sleeve = slot.querySelector('.rec-sleeve');
    const notes = slot.querySelector('.rec-notes');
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
      row.classList.toggle('rec-playing', on);
      clearInterval(timer);
      if (on) { for (let i = 0; i < 5; i++) setTimeout(burst, i * 90); timer = setInterval(burst, 650); }
    }
    sleeve.addEventListener('click', () => {
      const on = sleeve.getAttribute('aria-pressed') !== 'true';
      if (on) document.dispatchEvent(new CustomEvent('rec:stop', { detail: { except: sleeve } }));
      play(on);
      ticket(on, { title, artist, track, code });
    });
    document.addEventListener('rec:stop', (e) => { if (e.detail?.except !== sleeve) play(false); });
  }

  // One "now boarding" ticket, shared by every record, with the Spotify player inside
  function ticket(on, song) {
    let t = document.querySelector('.rec-ticket');
    if (!t) {
      t = document.createElement('aside');
      t.className = 'rec-ticket';
      t.setAttribute('aria-label', 'Now playing');
      t.innerHTML = `
        <div class="rec-stub"><small>SEA</small><span class="rec-plane">✈</span><small class="rec-to"></small></div>
        <div class="rec-body">
          <p class="rec-board">Now boarding</p>
          <iframe src="about:blank" allow="autoplay; clipboard-write; encrypted-media; fullscreen"></iframe>
        </div>
        <button class="rec-close" type="button" aria-label="Close the player">×</button>`;
      t.querySelector('.rec-close').addEventListener('click', () => { document.dispatchEvent(new CustomEvent('rec:stop')); ticket(false); });
      document.body.append(t);
    }
    if (on) {
      const f = t.querySelector('iframe');
      const src = `https://open.spotify.com/embed/track/${song.track}`;
      t.querySelector('.rec-to').textContent = song.code;
      f.title = `${song.title} by ${song.artist} on Spotify`;
      if (f.getAttribute('src') !== src) f.src = src;
    }
    requestAnimationFrame(() => t.classList.toggle('open', on));
  }

  function scan(root) { root.querySelectorAll('.record-slot').forEach(mount); }

  function start() {
    scan(document);
    new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('.record-slot')) mount(n); else scan(n); } })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
