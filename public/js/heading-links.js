// A small # after each section heading on home. It puts the section in the address bar
// (mubbie.dev/#races) and copies the link, so a section can be shared.
// The heading's own words, without the # link and its "Copied" note
const headingName = (h2) => [...h2.childNodes]
  .filter((n) => !n.classList?.contains('hlink') && !n.classList?.contains('hcopied'))
  .map((n) => n.textContent).join('').replace(/^\/\/\s*/, '').trim();

// The heading's own name, so screen readers don't read the link's name as part of it.
// Run again for a heading whose words change, like the races title when the season switches.
export function relabelHeadingLink(h2) {
  const name = headingName(h2);
  h2.setAttribute('aria-label', name);
  h2.querySelector('.hlink')?.setAttribute('aria-label', `Copy a link to ${name}`);
}

export function addHeadingLink(h2, id = h2.closest('section[id]')?.id) {
  if (!id || h2.querySelector('.hlink')) return;
  const link = document.createElement('a');
  link.className = 'hlink';
  link.href = `#${id}`;
  link.textContent = '#';
  const note = document.createElement('span');
  note.className = 'hcopied';
  note.setAttribute('role', 'status');
  h2.append(link, note);
  relabelHeadingLink(h2);
}

// Each section's first heading gets one
export function initHeadingLinks(sections) {
  document.querySelectorAll(sections).forEach((s) => {
    const h2 = s.matches('h2') ? s : s.querySelector('h2');
    if (h2) addHeadingLink(h2, s.id);
  });
  let timer = 0;
  document.addEventListener('click', async (e) => {
    const link = e.target.closest?.('.hlink');
    if (!link) return;
    e.preventDefault();
    history.replaceState(null, '', link.getAttribute('href'));
    const note = link.nextElementSibling;
    let copied = false;
    try {
      await navigator.clipboard.writeText(location.href);
      copied = true;
    } catch {
      // No clipboard here (an old browser, or no permission). The link is still in the address bar.
    }
    document.querySelectorAll('.hcopied').forEach((n) => { n.textContent = ''; });
    note.textContent = copied ? 'link copied' : 'link is in the address bar';
    clearTimeout(timer);
    timer = setTimeout(() => { note.textContent = ''; }, 1800);
  });
}

// Older links used #writing and #currently, so they land on the new names
const RENAMED = { writing: 'notebook', currently: 'lately' };
export function followRenamedHash() {
  const go = () => {
    const id = RENAMED[location.hash.slice(1)];
    if (!id) return;
    history.replaceState(null, '', `#${id}`);
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  };
  go();
  addEventListener('hashchange', go);
}
