// ─── The course of each 2027 race, for the hills on the /connect race card ───
//
// Heights from start to finish at even steps, as a percent of that course's own climb. `ft` is all
// the climbing on it. Most come from the organizers' courses on Ride with GPS, the 2027 one where
// it was out by December 2026. Older ones are McClinchy, Flying Wheels and Kitsap (2026), RAMROD
// (2024) and Ride the Hurricane (2023). RSVP's second day is a draft. Shamrock is read off the
// chart on its 2026 course map. The criterium is one real lap, five times over, and HYROX, which is
// indoors, is a bump for each of its eight stations. A race that isn't here gets a level road.

const COURSES = {
  'Chilly Hilly': { ft: 2181, hills: '16 31 32 34 44 51 49 39 22 13 1 10 52 49 62 59 24 35 42 21 12 21 35 32 23 17 23 39 29 12 8 16 53 53 27 47 39 42 47 48 41 16 8 23 26 36 43 52 47 33 13 39 94 66 12 1 0 6 10 9 3 4 6 16 25 9 21 28 7 8 20 26 28 52 36 10 1 13 38 23 11' },
  'Shamrock Half Marathon': { ft: 605, hills: '4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 4 8 11 14 20 25 29 31 37 44 48 51 54 56 60 61 68 79 88 93 100 95 89 84 77 77 79 82 77 70 64 57 50 45 38 32 35 36 39 41 45 47 44 40 34 27 23 18 16 14 10 6 0' },
  'McClinchy Camano Classic': { ft: 4721, hills: '1 6 8 4 5 6 4 3 3 1 4 8 18 31 37 35 31 27 1 7 35 51 54 64 56 58 73 83 100 80 67 63 66 59 55 43 54 40 26 25 4 1 14 17 20 4 16 28 32 11 24 33 13 26 26 41 21 24 24 23 25 28 36 59 57 37 29 25 26 16 3 15 8 6 25 4 4 12 12 1 0' },
  'Ride for Major Taylor': { ft: 3755, hills: '92 100 97 94 75 49 23 25 52 72 56 23 13 35 35 50 70 40 4 20 69 67 43 22 33 53 45 39 34 39 24 5 5 2 2 3 3 3 3 3 3 3 8 29 58 46 4 4 4 16 21 0 0 24 62 91 85 42 9 9 18 62 81 92 91 87 99 94 90 84 23 0 0 0 0 22 60 72 72 79 93' },
  'HYROX Portland': { hills: '0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0 3 10 20 27 30 27 20 10 3 0' },
  '7 Hills of Kirkland': { ft: 3320, hills: '9 36 5 3 20 49 20 1 35 90 65 12 0 1 8 7 11 59 100 63 39 32 50 76 89 72 71 49 5 4 10 53 86 52 12 2 1 0 2 2 4 7 10 15 28 24 16 20 14 7 32 24 9 4 6 8 6 5 9 9 6 5 4 7 7 6 6 5 3 4 38 79 83 76 55 52 25 6 6 1 0' },
  'Flying Wheels': { ft: 4386, hills: '2 5 5 20 58 64 48 23 81 91 100 97 86 59 19 29 41 44 46 61 79 69 63 38 11 2 11 23 22 7 8 3 5 6 7 4 5 5 6 4 6 6 7 5 6 7 9 9 21 28 60 74 71 73 74 74 72 74 70 75 46 26 11 15 28 45 75 79 80 74 69 70 63 24 14 8 5 6 5 2 0' },
  'Volunteer Park Criterium': { hills: '19 19 19 18 17 12 9 5 3 0 3 8 12 13 16 17 19 19 19 18 17 12 9 5 3 0 3 8 12 13 16 17 19 19 19 18 17 12 9 5 3 0 3 8 12 13 16 17 19 19 19 18 17 12 9 5 3 0 3 8 12 13 16 17 19 19 19 18 17 12 9 5 3 0 3 8 12 13 16 17 19' },
  'STP': { ft: 4976, hills: '13 15 19 3 11 9 5 4 4 5 6 13 16 14 14 12 8 22 94 96 87 82 76 74 78 80 73 74 76 80 91 97 81 76 65 63 62 53 48 41 37 40 43 44 55 100 100 81 57 45 43 33 20 39 14 23 10 4 3 0 7 18 14 3 4 8 13 22 23 11 10 10 11 13 9 14 19 34 38 40 27' },
  'Ride the Hurricane': { ft: 5625, hills: '0 1 2 4 6 9 11 16 19 23 27 31 33 34 34 36 40 40 41 43 45 48 50 52 53 55 59 61 64 67 70 74 76 80 83 85 89 92 95 98 100 98 95 92 88 85 83 80 76 73 70 66 64 61 59 55 53 52 50 48 45 43 41 40 40 35 34 34 33 31 26 22 19 15 11 9 7 4 2 0 0' },
  'RSVP': { ft: 6828, hills: '10 19 9 4 5 9 6 55 76 72 55 15 4 12 13 24 40 58 61 43 28 24 18 24 33 77 100 95 38 24 19 19 14 4 3 3 3 2 1 11 27 33 31 24 13 6 24 18 13 10 9 12 11 14 19 26 29 44 61 56 29 11 22 28 0 19 25 53 52 17 29 38 5 0 1 0 10 36 35 15 2' },
  'RAMROD': { ft: 9788, hills: '13 16 21 25 26 27 27 28 30 31 34 35 39 42 45 49 51 54 58 67 81 92 91 79 67 53 45 42 47 56 66 63 56 61 71 82 93 100 95 87 76 68 58 52 47 43 38 35 34 32 29 26 23 21 21 22 22 24 21 16 10 6 6 7 7 9 8 6 4 2 0 0 2 2 4 8 10 9 11 12 11' },
  'Kitsap Color Classic': { ft: 2968, hills: '0 23 19 18 24 44 71 89 100 74 59 63 82 82 54 29 7 8 37 20 13 16 10 22 18 27 37 23 18 13 24 68 89 68 32 12 15 15 11 15 19 9 13 14 17 19 40 24 24 17 24 41 46 44 36 25 20 11 5 10 7 2 3 36 70 84 83 92 87 95 100 81 60 17 10 16 20 12 10 5 6' },
};

export function courseOf(name) {
  const course = Object.hasOwn(COURSES, name) ? COURSES[name] : null;
  return course && { ft: course.ft, hills: course.hills.split(' ').map(Number) };
}

// The road across a card that wide and tall, with its two ends. Room is kept above the highest hill
// for the flag and below the lowest point for the ground to fade out.
const TOP = 20;
const GROUND = 18;
const SIDE = 6;
const FLAG = 11;
const round = (n) => Math.round(n * 10) / 10;
export function roadFor(hills, width, height) {
  // However tall the card, a hill is never higher than a third of the road's length
  const top = Math.max(TOP, height - GROUND - width / 3);
  const points = (hills ?? [40, 40]).map((h, i, all) => [
    round(SIDE + ((width - SIDE - FLAG) * i) / (all.length - 1)),
    round(top + (1 - h / 100) * (height - top - GROUND)),
  ]);
  // Level at every top and dip, and otherwise as steep as the ground on both sides
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    const [a, b] = [slope[i - 1] ?? slope[i], slope[i] ?? slope[i - 1]];
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  const d = points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [a, b] = points[i - 1];
    const third = (x - a) / 3;
    return `C${round(a + third)} ${round(b + lean[i - 1] * third)} ${round(x - third)} ${round(y - lean[i] * third)} ${x} ${y}`;
  }).join('');
  return { d, start: points[0], end: points.at(-1) };
}
