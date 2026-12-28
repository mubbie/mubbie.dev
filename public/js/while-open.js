// ─── A page left open catches up ───
//
// Checked each minute, and when you come back to the tab. Nothing runs while it's hidden.

const checks = [];
export function whileOpen(check) {
  if (!checks.length) {
    const all = () => { if (!document.hidden) checks.forEach((fn) => fn()); };
    setInterval(all, 60000);
    document.addEventListener('visibilitychange', all);
  }
  checks.push(check);
}

// Once for each new day, Seattle's or the visitor's own
export function onNewDay(fn) {
  const dates = () => `${new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })} ${new Date().toDateString()}`;
  let day = dates();
  whileOpen(() => {
    if (dates() === day) return;
    day = dates();
    fn();
  });
}
