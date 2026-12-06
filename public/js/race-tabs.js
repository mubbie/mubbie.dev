// ─── Race tabs: one panel per yearly challenge ───
// Opens on the current year's challenge (falls back to the first tab). Once that
// challenge is finished, the next year's takes over, so December already looks ahead.

let chosen = false; // the visitor (or the terminal) picked a tab; leave it alone

function show(year) {
  const tab = document.querySelector(`.race-tab[data-year="${year}"]`);
  if (!tab) return false;
  document.querySelectorAll('.race-tab').forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  const label = document.getElementById('races-label');
  if (label) label.textContent = tab.dataset.label;
  return true;
}

export function selectRaceTab(year) {
  chosen = true;
  return show(year);
}

// Called once a season's data has rendered: if the open tab's challenge is over and a
// later one exists, open that instead, unless the visitor already chose a tab.
export function moveOnFromFinishedSeason() {
  if (chosen) return;
  const tabs = [...document.querySelectorAll('.race-tab')];
  const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  const panel = i >= 0 && document.getElementById(tabs[i].getAttribute('aria-controls'));
  if (panel?.hasAttribute('data-done') && tabs[i + 1]) show(tabs[i + 1].dataset.year);
}

export function initRaceTabs() {
  const tabs = [...document.querySelectorAll('.race-tab')];
  if (!tabs.length) return;

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectRaceTab(tab.dataset.year));
    // Arrow keys move between tabs, per the ARIA tabs pattern
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      selectRaceTab(next.dataset.year);
      next.focus();
    });
  });

  if (!show(String(new Date().getFullYear()))) show(tabs[0].dataset.year);
}
