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
      ${note ? `<span class="rec-scribble${note.length > 22 ? ' rec-long' : ''}" aria-hidden="true">${esc(note)}<svg viewBox="0 0 60 30"><path d="M57 5Q40 28 4 15M15 9 4 15l8 9"/></svg></span>` : ''}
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
      const place = row.querySelector('h3')?.textContent.trim() || '';
      ticket(on, { title, artist, track, code, place });
    });
    document.addEventListener('rec:stop', (e) => { if (e.detail?.except !== sleeve) play(false); });
  }

  // One "now boarding" pass, shared by every record, with Spotify's player inside.
  // Each song's player frame is made before anyone taps (warm), so one tap starts it.
  // The page talks to the frames with postMessage, the same messages Spotify's own
  // iFrame API sends, so none of Spotify's code runs on this page.
  const SPOTIFY = 'https://open.spotify.com';
  const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 22v-7L2 18v-2l9-6V4q1-5 2 0v6l9 6v2l-9-3v7l3 1h-8z"/></svg>';
  const frames = new Map(); // track id -> { el, ready, pending, started }
  let pass, active = '', nudge = 0, stuck = 0;

  function build() {
    if (pass) return pass;
    pass = document.createElement('aside');
    pass.className = 'rec-ticket';
    pass.setAttribute('aria-label', 'Now playing');
    pass.innerHTML = `
      <div class="rec-stub"><b>SEA</b><span class="rec-plane">${PLANE}</span><b class="rec-to"></b></div>
      <div class="rec-body">
        <p class="rec-board">Now boarding<span class="rec-route"> · SEA → <b class="rec-to"></b></span></p>
        <p class="rec-where"></p>
        <div class="rec-player" data-state="loading">
          <div class="rec-embed"></div>
          <div class="rec-wait" aria-hidden="true"><span class="rec-mini"></span><i></i><i></i><i></i></div>
          <a class="rec-out" target="_blank" rel="noopener">Open in Spotify ↗</a>
        </div>
      </div>
      <button class="rec-close" type="button" aria-label="Close the player">×</button>`;
    pass.querySelector('.rec-close').addEventListener('click', () => { document.dispatchEvent(new CustomEvent('rec:stop')); ticket(false); });
    document.body.append(pass);
    addEventListener('message', heard);
    return pass;
  }
  const player = () => pass.querySelector('.rec-player');
  const state = (s) => { player().dataset.state = s; };
  const send = (f, command) => f.el.contentWindow?.postMessage({ command }, SPOTIFY);

  function warm(track) {
    if (!track) return null;
    if (frames.has(track)) return frames.get(track);
    build();
    const el = document.createElement('iframe');
    el.src = `${SPOTIFY}/embed/track/${track}?utm_source=iframe-api`;
    el.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    el.title = 'Spotify player';
    el.hidden = true;
    pass.querySelector('.rec-embed').append(el);
    const f = { el, ready: false, pending: false, started: false };
    frames.set(track, f);
    return f;
  }

  function cue(track, f) {
    f.started = true;
    send(f, 'play');
    state('ready');
    // If the browser kept it quiet, point at Spotify's own play button
    clearTimeout(nudge);
    nudge = setTimeout(() => { if (active === track && player().dataset.state === 'ready') state('tap'); }, 4000);
  }

  function heard(e) {
    if (e.origin !== SPOTIFY) return;
    for (const [track, f] of frames) {
      if (e.source !== f.el.contentWindow) continue;
      const { type, payload } = e.data || {};
      if (type === 'ready') {
        f.ready = true;
        send(f, 'load_complete_ack');
        if (f.pending) { f.pending = false; clearTimeout(stuck); cue(track, f); }
      }
      if (type === 'playback_update' && track === active && payload && !payload.isPaused) {
        clearTimeout(nudge);
        state('playing');
      }
    }
  }

  function ticket(on, song) {
    build();
    clearTimeout(nudge);
    clearTimeout(stuck);
    for (const f of frames.values()) { f.pending = false; if (f.started) send(f, 'pause'); }
    if (on) {
      pass.querySelectorAll('.rec-to').forEach((n) => { n.textContent = song.code; });
      pass.querySelector('.rec-where').textContent = song.place;
      pass.querySelector('.rec-out').href = `${SPOTIFY}/track/${song.track}`;
      const f = warm(song.track);
      for (const g of frames.values()) g.el.hidden = g !== f;
      f.el.title = `${song.title} by ${song.artist} on Spotify`;
      active = song.track;
      // Start inside the tap, since browsers only let sound start from one
      if (f.ready) cue(song.track, f);
      else {
        f.pending = true;
        state('loading');
        stuck = setTimeout(() => { if (!f.ready) { f.pending = false; state('stuck'); } }, 8000);
      }
    }
    requestAnimationFrame(() => pass.classList.toggle('open', on));
  }

  // Warm the player up before anyone taps, so one tap is enough to start the song
  const near = 'IntersectionObserver' in window ? new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); warm(e.target.dataset.track); }
  }, { rootMargin: '600px 0px' }) : null;
  function scan(root) { root.querySelectorAll('.record-slot').forEach((s) => { mount(s); near?.observe(s); }); }

  function start() {
    scan(document);
    new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('.record-slot')) { mount(n); near?.observe(n); } else scan(n); } })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
