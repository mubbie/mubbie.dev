// Interactive terminal prompt and command runner. Everything stays reachable by plain links and buttons too.
export function terminal(doc) {
  const win = doc.defaultView;

  const enable = () => {
    doc.querySelectorAll('.shell').forEach((s) => { s.dataset.live = '1'; });
  };

  const linesFrom = (shell, key) => {
    const sec = shell.querySelector(`[data-sec="${key}"]`);
    if (!sec) return null;
    if (key === 'made' || key === 'work') {
      return [...sec.querySelectorAll('.line')].map((li) => {
        const yr = li.querySelector('.yr')?.textContent?.trim() || '';
        const h = li.querySelector('h3')?.textContent?.trim() || '';
        const p = li.querySelector('p')?.textContent?.trim() || '';
        return [yr && yr !== '····' ? `[${yr}]` : '', h, p ? `· ${p}` : ''].filter(Boolean).join(' ');
      });
    }
    if (key === 'lately') return [...sec.querySelectorAll('li')].map((li) => `- ${li.textContent.trim()}`);
    if (key === 'notes') return [...sec.querySelectorAll('.deck > div')].map((d) => `${d.querySelector('dt')?.textContent?.trim()}: ${d.querySelector('dd')?.textContent?.trim()}`);
    if (key === 'ask') return [sec.querySelector('.ask')?.textContent?.trim()].filter(Boolean);
    if (key === 'links') return [...sec.querySelectorAll('.find a')].map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')}`);
    return null;
  };

  const append = (shell, typed, lines, secret = false) => {
    const log = shell.querySelector('.log');
    if (!log) return;
    const entry = doc.createElement('div');
    entry.className = 'out-entry';

    const head = doc.createElement('div');
    head.className = 'out-cmd';
    const ps = doc.createElement('strong');
    ps.textContent = '$ ';
    head.appendChild(ps);
    head.appendChild(doc.createTextNode(typed));
    entry.appendChild(head);

    const body = doc.createElement('div');
    body.className = secret ? 'out-lines out-secret' : 'out-lines';
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    lines.forEach((text, i) => {
      const p = doc.createElement('p');
      p.className = 'out-line';
      if (!still) p.style.animationDelay = `${Math.min(i * 18, 180)}ms`;
      p.textContent = text;
      body.appendChild(p);
    });
    entry.appendChild(body);
    log.appendChild(entry);
    while (log.children.length > 6) log.firstElementChild.remove();
  };

  const run = (shell, raw) => {
    const typed = raw.trim();
    if (!typed) return;
    const cmd = typed.toLowerCase();
    const secret = (shell.dataset.secret || '').trim();
    const says = (shell.dataset.says || '').trim();

    if (cmd === 'clear' || cmd === 'cls') {
      const log = shell.querySelector('.log');
      if (log) log.textContent = '';
      return;
    }

    if (secret && cmd === secret.toLowerCase()) {
      append(shell, typed, [says || secret], true);
      return;
    }

    const available = ['whoami', ...[...shell.querySelectorAll('[data-sec]')].map((s) => s.dataset.sec), 'time', 'theme', 'clear'];

    if (cmd === 'help' || cmd === '?') {
      append(shell, typed, [`commands: ${[...new Set(available)].join(', ')}`]);
      return;
    }

    if (cmd === 'whoami' || cmd === 'about') {
      const name = shell.querySelector('h1')?.textContent?.trim();
      const days = shell.querySelector('.days')?.textContent?.trim();
      const own = shell.querySelector('.own')?.textContent?.trim();
      append(shell, typed, [name, days, own].filter(Boolean));
      return;
    }

    if (cmd === 'hello' || cmd === 'hi') {
      const btn = shell.querySelector('.hello');
      if (btn && btn.tagName === 'BUTTON') btn.click();
      const greeting = shell.querySelector('.hello')?.textContent?.trim() || shell.querySelector('h1')?.textContent?.trim();
      append(shell, typed, [greeting]);
      return;
    }

    if (cmd === 'time' || cmd === 'clock' || cmd === 'date') {
      const clock = shell.querySelector('.clock')?.textContent?.trim() || new Date().toLocaleTimeString();
      append(shell, typed, [clock]);
      return;
    }

    if (cmd === 'theme' || cmd === 'dark' || cmd === 'light') {
      const root = doc.documentElement;
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = cmd === 'theme' ? (dark ? 'light' : 'dark') : cmd;
      append(shell, typed, [`theme: ${root.dataset.theme}`]);
      return;
    }

    const alias = { deck: 'notes', contact: 'links', find: 'links', ls: 'help' }[cmd] || cmd;
    const found = linesFrom(shell, alias);
    if (found && found.length) {
      append(shell, typed, found);
      return;
    }

    append(shell, typed, [`command not found: ${typed}. Try help.`]);
  };

  enable();
  doc.addEventListener('redraw', enable);

  doc.addEventListener('submit', (e) => {
    const form = e.target.closest('.shell .prompt');
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector('input');
    const shell = form.closest('.shell');
    if (!input || !shell) return;
    run(shell, input.value);
    input.value = '';
  });

  doc.addEventListener('click', (e) => {
    const btn = e.target.closest('.shell [data-run]');
    if (!btn) return;
    const shell = btn.closest('.shell');
    if (shell) run(shell, btn.dataset.run);
  });
}
