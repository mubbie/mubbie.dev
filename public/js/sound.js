// ─── Tiny sounds: a bike bell and a few notes. Only ever played on a tap or click. ───

let audio = null;

function context() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  audio ??= new Context();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  return audio;
}

export function bell() {
  try {
    const ctx = context();
    if (!ctx) return;
    for (let i = 0; i < 2; i++) {
      for (const harmonic of [1, 2.64]) {
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        const t = ctx.currentTime + 0.105 * i;
        osc.frequency.value = (1110 + i * 35) * harmonic;
        osc.connect(amp);
        amp.connect(ctx.destination);
        amp.gain.setValueAtTime(0.0001, t);
        amp.gain.exponentialRampToValueAtTime(0.045 / harmonic, t + 0.005);
        amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.55 / harmonic);
        osc.start(t);
        osc.stop(t + 0.6);
      }
    }
  } catch { /* no sound is fine */ }
}

// tones: [startHz, endHz, offsetSeconds, lengthSeconds]
export function notes(tones, wave = 'sine') {
  try {
    const ctx = context();
    if (!ctx) return;
    for (const [from, to, offset, length] of tones) {
      const t = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + length);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.038, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length + 0.01);
    }
  } catch { /* no sound is fine */ }
}
