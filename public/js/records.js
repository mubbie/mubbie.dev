// Records: a place with a song gets a record. It slides out of the sleeve, spins,
// and plays the song in a "now boarding" ticket docked at the bottom.
// mountRecords(root) mounts one into every .record-slot inside root. The slot carries the song:
// data-record (place id), data-title, data-artist, data-track (Spotify id), data-note, data-code.
// Off /places a slot can say what the ticket reads (data-board) and name its own place (data-place).
// A song with no airport code gets a ticket with no stub.
import { externalLinks } from './util.js';

export const mountRecords = (function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const NOTES = ['♪', '♫', '♩', '♬'];

  // Art for each sleeve and record label. A place without its own art gets plain rings.
  const wheel = `<svg class="rec-art" viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="26"/><circle cx="30" cy="30" r="17" opacity=".6"/><circle cx="30" cy="30" r="4"/>
      ${[0, 30, 60, 90, 120, 150].map((a) => { const r = (a * Math.PI) / 180; return `<path d="M${(30 - 26 * Math.cos(r)).toFixed(1)} ${(30 - 26 * Math.sin(r)).toFixed(1)}L${(30 + 26 * Math.cos(r)).toFixed(1)} ${(30 + 26 * Math.sin(r)).toFixed(1)}"/>`; }).join('')}
      ${Array.from({ length: 12 }, (_, k) => { const r = (k * Math.PI) / 6; return `<rect x="${(27.5 + 26 * Math.cos(r)).toFixed(1)}" y="${(28 + 26 * Math.sin(r)).toFixed(1)}" width="5" height="4.5" rx="1"/>`; }).join('')}
    </svg>`;
  const steps = `<svg class="rec-art rec-steps" viewBox="0 0 60 60" aria-hidden="true">
      <ellipse cx="18" cy="38" rx="5" ry="9" transform="rotate(-14 18 38)"/><ellipse cx="31" cy="30" rx="5" ry="9" transform="rotate(10 31 30)"/>
      <ellipse cx="40" cy="20" rx="5" ry="9" transform="rotate(-14 40 20)"/><circle cx="50" cy="12" r="3.4"/>
    </svg>`;
  const ART = {
    bahamas: { cover: '', label: '<path d="M48 66q12-10 24 0" class="rec-line"/><path d="M50 58c2-8 6-11 10-11" class="rec-line"/>' },
    vienna: { cover: wheel, label: '<circle cx="60" cy="60" r="12" class="rec-ring"/><circle cx="60" cy="60" r="16" class="rec-ring"/>' },
    // Bachata on /connect: three steps and a tap, like the basic
    bachata: { cover: steps, label: '<path d="M50 60h20M55 54v12M65 54v12" class="rec-line"/>' },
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
    const { record: id, title, artist, track, note = '', code = '', board = 'Now boarding' } = slot.dataset;
    const art = ART[id] || plain;
    const row = slot.closest('[data-place]') || slot.parentElement;
    slot.innerHTML = `
      <button class="rec-sleeve" type="button" aria-pressed="false">
        <span class="rec-record" aria-hidden="true">${disc(art.label)}</span>
        <span class="rec-cover">${art.cover}<i class="sr-only">Play </i><b>${esc(title)}</b><i class="sr-only"> by </i><small>${esc(artist)}</small>${note ? `<i class="sr-only">, ${esc(note)}</i>` : ''}</span>
      </button>
      ${note ? `<span class="rec-scribble${note.length > 22 ? ' rec-long' : ''}" aria-hidden="true">${esc(note)}<svg viewBox="0 0 60 30"><path d="M57 5Q40 28 4 15M15 9 4 15l8 9"/></svg></span>` : ''}
      <span class="rec-notes" aria-hidden="true"></span>`;

    const sleeve = slot.querySelector('.rec-sleeve');
    const notes = slot.querySelector('.rec-notes');
    let timer = 0;
    // Without motion a note never drifts off, so clear any already in the air
    calm.addEventListener('change', () => notes.replaceChildren());

    function burst() {
      // Nothing floats where the notes are hidden, like in the dance card
      if (calm.matches || document.hidden || !notes.getClientRects().length) return;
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
      if (!on) audible(false);
    }
    // Notes rise only while the song can be heard, so pausing the player stops them too
    let heard = false;
    function audible(on) {
      if (on === heard) return;
      heard = on;
      clearInterval(timer);
      if (on) { burst(); timer = setInterval(burst, 650); }
    }
    document.addEventListener('rec:audible', (e) => audible(e.detail.track === track && e.detail.playing && opener === sleeve));
    sleeve.addEventListener('click', (e) => {
      const on = sleeve.getAttribute('aria-pressed') !== 'true';
      // Everything else stops. Tapped off, so does anything following this song
      document.dispatchEvent(new CustomEvent('rec:stop', { detail: on ? { except: sleeve } : {} }));
      if (on) opener = sleeve;
      play(on);
      const place = slot.dataset.place || row.querySelector('h3')?.textContent.trim() || '';
      ticket(on, { title, artist, track, code, place, board });
      // Opened from the keyboard, focus goes to the ticket's close button, a Tab away from the player
      if (on && e.detail === 0) requestAnimationFrame(() => pass.querySelector('.rec-close').focus({ preventScroll: true }));
    });
    document.addEventListener('rec:stop', (e) => { if (e.detail?.except !== sleeve) play(false); });
  }

  // One "now boarding" pass, shared by every record, with Spotify's player inside.
  // A song's player frame is made on its first tap and starts playing once it loads.
  // The page talks to the frames with postMessage, the same messages Spotify's own
  // iFrame API sends, so none of Spotify's code runs on this page.
  const SPOTIFY = 'https://open.spotify.com';
  const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 22v-7L2 18v-2l9-6V4q1-5 2 0v6l9 6v2l-9-3v7l3 1h-8z"/></svg>';
  const frames = new Map(); // track id -> { el, ready, pending, started }
  let pass, active = '', nudge = 0, stuck = 0;

  let opener = null; // the record whose song is playing

  function build() {
    if (pass) return pass;
    pass = document.createElement('aside');
    pass.className = 'rec-ticket';
    pass.setAttribute('aria-label', 'Now playing');
    pass.innerHTML = `
      <div class="rec-stub"><b>SEA</b><span class="rec-plane">${PLANE}</span><b class="rec-to"></b></div>
      <div class="rec-body">
        <p class="rec-board"><span class="rec-says">Now boarding</span><span class="rec-route"> · SEA → <b class="rec-to"></b></span></p>
        <p class="rec-where"></p>
        <div class="rec-player" data-state="loading">
          <div class="rec-embed"></div>
          <div class="rec-wait" aria-hidden="true"><span class="rec-mini"></span><i></i><i></i><i></i></div>
          <a class="rec-out" target="_blank" rel="noopener noreferrer"><span class="rec-out-says">Open in Spotify</span><i class="arrow" aria-hidden="true"></i></a>
        </div>
      </div>
      <button class="rec-close" type="button" aria-label="Close the player">×</button>`;
    // Closed, by × or Escape, focus goes back to the record that opened it
    const close = () => {
      document.dispatchEvent(new CustomEvent('rec:stop'));
      ticket(false);
      opener?.focus();
    };
    pass.querySelector('.rec-close').addEventListener('click', close);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && pass.classList.contains('open') && !e.defaultPrevented) close();
    });
    // Off screen, nothing in it can be reached with Tab
    pass.inert = true;
    document.body.append(pass);
    // Settle it in its closed place first, so the first open slides in like the rest
    getComputedStyle(pass).transform;
    addEventListener('message', heard);
    return pass;
  }
  const player = () => pass.querySelector('.rec-player');
  const state = (s) => {
    player().dataset.state = s;
    // A player that isn't showing can't be reached with Tab
    pass.querySelector('.rec-embed').inert = !['ready', 'playing', 'tap'].includes(s);
    pass.querySelector('.rec-out-says').textContent = s === 'done' ? 'Hear the whole song on Spotify' : 'Open in Spotify';
  };

  // Spotify only plays a preview here, and once it ends its player turns into an ad for
  // the app. So the song ends on our side too. The record stops, the ad never shows, and
  // a fresh player next time starts the song from the top
  function done(track) {
    frames.get(track)?.el.remove();
    frames.delete(track);
    state('done');
    document.dispatchEvent(new CustomEvent('rec:stop'));
  }
  const send = (f, command) => f.el.contentWindow?.postMessage({ command }, SPOTIFY);

  function frameFor(track) {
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
        // A slow player that missed its moment still plays, if its song is still the one picked
        if (f.pending || (track === active && player().dataset.state === 'stuck')) { f.pending = false; clearTimeout(stuck); cue(track, f); }
      }
      if (type !== 'playback_update' || !payload || track !== active) continue;
      if (payload.duration > 0 && payload.position >= payload.duration - 100) { done(track); continue; }
      // Anything on the page can follow along with where the song is
      document.dispatchEvent(new CustomEvent('rec:time', { detail: { ...payload, track } }));
      document.dispatchEvent(new CustomEvent('rec:audible', { detail: { track, playing: !payload.isPaused } }));
      if (!payload.isPaused) {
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
      pass.querySelector('.rec-says').textContent = song.board;
      pass.classList.toggle('rec-nocode', !song.code);
      pass.querySelector('.rec-out').href = `${SPOTIFY}/track/${song.track}`;
      externalLinks(pass);
      const f = frameFor(song.track);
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
    // Closed, a player that wakes up late has no song to play
    else active = '';
    pass.inert = !on;
    // While it's up, Tab scrolls the page so the focused link stays above the ticket
    document.documentElement.style.scrollPaddingBottom = on ? `${pass.offsetHeight + 16}px` : '';
    // and the page can scroll its last lines up past it
    document.body.style.paddingBottom = on ? `${pass.offsetHeight + 24}px` : '';
    requestAnimationFrame(() => pass.classList.toggle('open', on));
  }

  return (root = document) => root.querySelectorAll('.record-slot').forEach(mount);
})();
