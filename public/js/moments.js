// ─── The waterfront's rare moments: New Year's Eve and race days ───

const MINUTE = 60000;

// Midnight in Seattle (in ms) from 21:58 on New Year's Eve, when the lights are about to start, to 00:10, any
// year. null the rest of the time
export function newYear(now = new Date()) {
  const [date, time] = now.toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }).split(' ');
  const [h, m, s] = time.split(':').map(Number);
  // To the millisecond, or a countdown runs late by however far into a second the page was opened
  const into = ((h * 60 + m) * 60 + s) * 1000 + now.getMilliseconds();
  if (date.endsWith('-12-31') && into >= 1318 * MINUTE) return +now + 1440 * MINUTE - into;
  if (date.endsWith('-01-01') && into < 10 * MINUTE) return +now - into;
  return null;
}

// How big the fireworks are, 0 to 1, by minutes from midnight. A few at first, none while the drones are up,
// everything at midnight, then easing off until a last burst
export function showSize(minutes) {
  if (!(minutes >= -10 && minutes < 10)) return 0;
  if (minutes < -7) return 0.25 + 0.02 * (minutes + 10);
  if (minutes < 0) return 0;
  if (minutes < 1.5) return 1;
  if (minutes < 8.75) return 0.7 - 0.045 * (minutes - 1.5);
  return 0.9;
}

// What's on at the Needle: the four light shows, the first fireworks, the drones, then the rest. '' for nothing.
// The same order as the real night, see needle.js
export function showing(minutes) {
  if (minutes === null || minutes < -120 || minutes >= 10) return '';
  if (minutes < -20) return (minutes + 120) % 30 < 10 ? 'light show' : '';
  return minutes < -10 ? '' : minutes >= -7 && minutes < 0 ? 'drones' : 'fireworks';
}

// Both, for a picture drawn now
export function eve(midnight, now = Date.now()) {
  const m = midnight ? (now - midnight) / MINUTE : null;
  return { party: m === null ? 0 : showSize(m), show: showing(m) ? m : null };
}

// Who's out on the waterfront: { sport, friends, race }. Most days it's a ride alone. A running race
// brings four friends and a bike race three. On any other Sunday it's a run with two, like the real
// Sunday runs. Until the races have loaded a Sunday waits, in case it turns out to be a bike race.
export function outing(day, seasons, loaded = true) {
  const race = raceOn(day, seasons);
  if (race) return { sport: race, friends: race === 'run' ? 4 : 3, race: true };
  const sunday = new Date(`${day}T12:00:00Z`).getUTCDay() === 0;
  return sunday && loaded ? { sport: 'run', friends: 2, race: false } : { sport: 'ride', friends: 0, race: false };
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
