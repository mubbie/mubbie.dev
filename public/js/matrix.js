// ─── Matrix rain easter egg ───

let active = false;
let raf = null;
let resume = null;
let from = null; // where the typing was when it started
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function startMatrix() {
  const canvas = document.getElementById('matrix-canvas');
  if (active || !canvas) return;
  active = true;
  from = document.activeElement?.closest('.terminal-hidden-input') ?? null;
  canvas.classList.add('on');

  // Show tap-to-exit hint
  let hint = document.getElementById('matrix-exit-hint');
  if (!hint) {
    hint = document.createElement('div');
    hint.id = 'matrix-exit-hint';
    hint.textContent = 'tap anywhere to exit';
    document.body.appendChild(hint);
  }
  hint.classList.add('on');

  // Tap/click canvas to exit
  canvas.addEventListener('click', stopMatrix);

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const fontSize = 14;
  let cols = Math.floor(canvas.width / fontSize);
  let drops = Array(cols).fill(1);

  function step() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#22c55e';
    ctx.font = fontSize + 'px monospace';

    for (let i = 0; i < drops.length; i++) {
      const char = CHARS[Math.floor(Math.random() * CHARS.length)];
      ctx.fillText(char, i * fontSize, drops[i] * fontSize);

      if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  // It rains while the tab is in view. With reduced motion it's a still picture of the rain.
  function draw() {
    step();
    raf = requestAnimationFrame(draw);
  }
  const run = () => {
    cancelAnimationFrame(raf);
    raf = null;
    if (!active || document.hidden || calm.matches) return;
    raf = requestAnimationFrame(draw);
  };
  if (calm.matches) {
    for (let n = 0; n < 60; n++) step();
  } else draw();
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  resume = run;

  function onResize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const newCols = Math.floor(canvas.width / fontSize);
    if (newCols > cols) {
      drops = drops.concat(Array(newCols - cols).fill(1));
    } else if (newCols < cols) {
      drops = drops.slice(0, newCols);
    }
    cols = newCols;
    // Resizing clears the canvas, so a still picture is drawn again
    if (!raf) for (let n = 0; n < 60; n++) step();
  }
  window.addEventListener('resize', onResize);
  canvas._onResize = onResize;
}

export function stopMatrix() {
  if (!active) return;
  active = false;

  const canvas = document.getElementById('matrix-canvas');
  if (!canvas) return;
  canvas.classList.remove('on');

  if (raf) {
    cancelAnimationFrame(raf);
    raf = null;
  }
  if (resume) {
    document.removeEventListener('visibilitychange', resume);
    calm.removeEventListener('change', resume);
    resume = null;
  }
  if (canvas._onResize) {
    window.removeEventListener('resize', canvas._onResize);
    canvas._onResize = null;
  }

  canvas.removeEventListener('click', stopMatrix);

  const hint = document.getElementById('matrix-exit-hint');
  if (hint) hint.classList.remove('on');

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // A click on the rain leaves focus nowhere: put it back in the open terminal
  const shade = document.getElementById('shade');
  if (!shade?.hidden && (!document.activeElement || document.activeElement === document.body)) {
    const input = from?.isConnected ? from : document.getElementById('terminal-input');
    // On a phone that would bring the keyboard up. The 404 page's terminal has no shade around it
    if (matchMedia('(pointer: coarse)').matches) shade?.querySelector('.termTop button')?.focus({ preventScroll: true });
    else input?.focus({ preventScroll: true });
  }
}

export function isMatrixActive() {
  return active;
}
