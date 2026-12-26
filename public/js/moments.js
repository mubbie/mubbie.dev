// ─── The waterfront's rare moments: New Year's Eve and race days ───

const MINUTE = 60000;

// Midnight in Seattle (in ms) from 23:50 on New Year's Eve to 00:10, any year. null the rest of the time
export function newYear(now = new Date()) {
  const [date, time] = now.toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }).split(' ');
  const [h, m, s] = time.split(':').map(Number);
  const into = ((h * 60 + m) * 60 + s) * 1000;
  if (date.endsWith('-12-31') && into >= 1430 * MINUTE) return +now + 1440 * MINUTE - into;
  if (date.endsWith('-01-01') && into < 10 * MINUTE) return +now - into;
  return null;
}

// How big the show is, 0 to 1, by minutes from midnight. A few at first, a hush just before,
// everything at midnight, then easing off until a last burst
export function showSize(minutes) {
  if (!(minutes >= -10 && minutes < 10)) return 0;
  if (minutes < -0.25) return 0.25 + 0.02 * (minutes + 10);
  if (minutes < 0) return 0.08;
  if (minutes < 1.5) return 1;
  if (minutes < 8.75) return 0.7 - 0.045 * (minutes - 1.5);
  return 0.9;
}

// Is there a race today, and is it on a bike or on foot? 'ride', 'run' or ''.
// A race takes its season's sport unless it has its own. Missed races and dates still to confirm don't count
export function raceOn(day, seasons) {
  for (const { sport, races } of seasons) {
    const race = races.find((x) => x.date <= day && day <= (x.endDate || x.date) && !x.tba && x.completed !== false);
    if (race) return race.sport === 'run' || race.sport === 'ride' ? race.sport : sport;
  }
  return '';
}
