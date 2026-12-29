// Slide the vinyl record out of its sleeve on press, or when choosing a track from the liner notes.
export function sleeve(doc) {
  const toggle = (stage, force) => {
    const open = force ?? !stage.classList.contains('is-open');
    stage.classList.toggle('is-open', open);
    const btn = stage.querySelector('[data-pull]');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  };

  doc.addEventListener('click', (e) => {
    const pull = e.target.closest('[data-pull]');
    if (pull) {
      const stage = pull.closest('[data-stage]');
      if (stage) toggle(stage);
      return;
    }

    const play = e.target.closest('[data-play]');
    if (play) {
      const spread = play.closest('.spread');
      const track = play.closest('.track');
      if (!spread || !track) return;
      const already = track.classList.contains('is-playing');
      spread.querySelectorAll('.track').forEach((t) => {
        t.classList.remove('is-playing');
        t.querySelector('[data-play]')?.setAttribute('aria-pressed', 'false');
      });
      if (!already) {
        track.classList.add('is-playing');
        play.setAttribute('aria-pressed', 'true');
        const stage = spread.querySelector('[data-stage]');
        if (stage) toggle(stage, true);
      }
    }
  });
}
