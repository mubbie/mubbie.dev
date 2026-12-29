// Buttons and typed commands use the same prompt. Nothing leaves the page.
export function terminal(doc) {
  const win = doc.defaultView;
  let history = [], at = 0, draft = '';
  function scanIn() {
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cells = doc.querySelectorAll('.banner [data-col], .matrix [data-col]');
    for (const cell of cells) {
      const col = Number(cell.dataset.col || 0);
      cell.animate({ opacity: [0, 1] }, { duration: 110, delay: Math.min(col * 9, 360), fill: 'backwards', easing: 'steps(2, end)' });
    }
  }
  function enable(event) {
    const prompt = doc.querySelector('.console');
    if (!prompt || !prompt.hidden) return;
    prompt.hidden = false;
    const hello = doc.querySelector('[data-hellos]');
    if (hello) hello.hidden = true;
    doc.querySelectorAll('[data-command]').forEach((section) => { section.hidden = true; });
    history = [];
    at = 0;
    if (!event) scanIn();
  }
  function run(value) {
    const typed = value.trim();
    if (!typed) return;
    const main = doc.querySelector('main'), input = doc.querySelector('#cmd');
    const echo = doc.querySelector('.echo'), answer = doc.querySelector('.answer');
    const commands = [...doc.querySelectorAll('[data-run]')];
    const key = typed.toLowerCase();
    const cmd = new Map([['ls', 'help'], ['?', 'help'], ['about', 'whoami'], ['cls', 'clear'], ['deck', 'notes']]).get(key) || key;
    history.push(typed);
    at = history.length;
    input.value = draft = '';
    echo.hidden = cmd === 'clear';
    echo.textContent = '~ $ ' + typed;
    answer.textContent = '';
    const sections = [...doc.querySelectorAll('[data-command]')];
    const selected = sections.find((section) => section.dataset.command === cmd);
    sections.forEach((section) => { section.hidden = section !== selected; });
    commands.forEach((button) => button.setAttribute('aria-pressed', button.dataset.run === cmd));
    let result = selected;
    const addresses = doc.querySelector('.addresses'), hello = doc.querySelector('[data-hellos]');
    addresses.replaceChildren();
    if (cmd === 'links' && doc.querySelector('.find')) {
      for (const link of doc.querySelectorAll('.find a')) {
        const address = link.cloneNode();
        address.textContent = link.getAttribute('href');
        addresses.append(address);
      }
      result = addresses;
    } else if (cmd === 'hello' && hello) {
      const ways = JSON.parse(hello.dataset.hellos);
      const index = Number(hello.dataset.index || 0);
      answer.textContent = ways[index];
      hello.dataset.index = (index + 1) % ways.length;
    } else if (cmd === 'whoami') answer.textContent = doc.querySelector('h1').textContent.trim();
    else if (cmd === 'time' && doc.querySelector('.clock')) answer.textContent = doc.querySelector('.clock').textContent;
    else if (cmd === 'theme') {
      const root = doc.documentElement;
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      answer.textContent = root.dataset.theme;
    } else if (!selected && cmd !== 'clear') {
      if (main.dataset.secret.toLowerCase() === key && main.dataset.says) answer.textContent = main.dataset.says;
      else {
        const words = ['whoami', ...commands.map((b) => b.dataset.run), doc.querySelector('.clock') && 'time', 'theme', 'clear'];
        answer.textContent = (cmd === 'help' ? '' : '? ') + words.filter(Boolean).join('  ');
      }
    }
    answer.hidden = !answer.textContent;
    result ||= answer;
    if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      result.getAnimations().forEach((a) => a.cancel());
      result.animate({ opacity: [.15, 1], translate: ['0 .4rem', '0 0'] }, { duration: 170, easing: 'ease-out' });
    }
  }
  enable();
  doc.addEventListener('redraw', enable);
  doc.addEventListener('submit', (e) => {
    e.preventDefault();
    run(doc.querySelector('#cmd').value);
  });
  doc.addEventListener('click', (e) => {
    const button = e.target.closest('[data-run]');
    if (button) run(button.dataset.run);
  });
  doc.addEventListener('keydown', (e) => {
    if (!e.target.matches('#cmd') || e.isComposing) return;
    if (e.key === 'Escape') e.target.value = '';
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    if (at === history.length) draft = e.target.value;
    at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    e.target.value = history[at] ?? draft;
  });
}
