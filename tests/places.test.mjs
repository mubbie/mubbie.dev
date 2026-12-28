// The places to go (/places): every place is complete, so adding one is just a line in places.json.
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('../public/data/places.json', import.meta.url), 'utf8');
const { home, groups, places } = JSON.parse(text);
const towns = places.flatMap((p) => p.towns || []);
const coords = (p) => p.lat >= -90 && p.lat <= 90 && p.lng >= -180 && p.lng <= 180;

test('places: every place has a unique id, a name and a known group', () => {
  const ids = new Set();
  const groupIds = groups.map((g) => g.id);
  assert.equal(new Set(groupIds).size, groupIds.length, 'group ids are unique');
  for (const g of groups) assert.ok(g.id && g.label && g.title, g.id);
  for (const p of [...places, ...towns]) {
    assert.match(p.id, /^[a-z0-9-]+$/, p.id);
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`);
    ids.add(p.id);
    assert.ok(typeof p.name === 'string' && p.name.trim(), p.id);
  }
  for (const p of places) assert.ok(groupIds.includes(p.group), `${p.id} group ${p.group}`);
  for (const g of groups) assert.ok(places.some((p) => p.group === g.id), `${g.id} has places`);
});

test('places: coordinates are real and airport codes look like codes', () => {
  assert.ok(home.city && coords(home), 'home');
  for (const p of [...places, ...towns]) {
    if (p.lat != null || p.lng != null) assert.ok(coords(p), p.id);
    if (p.code) assert.match(p.code, /^[A-Z]{3}$/, p.id);
  }
  for (const p of places) assert.ok(p.lat != null || p.towns?.every(coords) || p.id === 'europe', `${p.id} has somewhere to point`);
});

test('places: visits are a list, and a round two already holds the first trip', () => {
  for (const p of [...places, ...towns]) {
    assert.ok(Array.isArray(p.visits), p.id);
    for (const v of p.visits) assert.ok(v.when === undefined || (typeof v.when === 'string' && v.when.trim()), p.id);
    if (p.again) assert.ok(p.visits.length >= 1, `${p.id} is a round two`);
  }
});

test('places: everywhere in Been there has a trip behind it, and is off the list to go', () => {
  const been = places.filter((p) => p.group === 'been');
  assert.ok(been.length > 0);
  for (const p of been) {
    assert.ok(p.visits.length >= 1, `${p.id} has a visit`);
    assert.ok(!p.again && !p.code && !p.towns && !p.stops, `${p.id} is a plain visited place`);
  }
});

test('places: every song is a Spotify track, and the Bahamas and Vienna play mine', () => {
  const withSongs = places.filter((p) => p.song);
  for (const { id, song } of withSongs) {
    assert.ok(song.title && song.artist, `${id} names its song`);
    const track = song.url.match(/^https:\/\/open\.spotify\.com\/track\/(\w+)$/)?.[1];
    assert.ok(track, `${id} links a Spotify track`);
    assert.equal(song.embed, `https://open.spotify.com/embed/track/${track}`, `${id} embeds the same track`);
  }
  const song = (id) => places.find((p) => p.id === id).song;
  assert.deepEqual([song('bahamas').title, song('bahamas').artist], ['Bahamas', 'Young Jonn']);
  assert.deepEqual([song('vienna').title, song('vienna').artist], ['Vienna', 'Billy Joel']);
  assert.equal(song('bahamas').url, 'https://open.spotify.com/track/75c5cm8y5Fzb6aTZM3MOpN');
  assert.equal(song('vienna').url, 'https://open.spotify.com/track/7gREIuHognJFspylIDJ94p');
});

test('places: no em dashes', () => {
  assert.ok(!text.includes('—'));
});

test('stamps: night comes when the sun is down at that place, not here', async () => {
  const { isDark } = await import('../public/js/stamp-night.js');
  const by = (id) => places.find((p) => p.id === id);
  const noon = new Date('2027-01-15T20:00:00Z'); // noon in Seattle
  const dark = (id, at = noon) => isDark(by(id), at);
  assert.deepEqual(['vancouver', 'new-york', 'japan', 'australia', 'london', 'kenya'].map((id) => dark(id)), [false, false, true, false, true, true]);
  // Places without a point of their own go by Paris or Seattle
  assert.equal(dark('europe'), true);
  assert.equal(dark('theme-towns'), false);
  assert.equal(dark('boston-seattle', new Date('2027-01-15T23:30:00Z')), false, 'dark in Boston, still light in Seattle');
  // The sun never sets in summer this far north, and never rises in winter
  assert.equal(isDark({ id: 'x', lat: 78, lng: 15 }, new Date('2027-06-21T00:00:00Z')), false);
  assert.equal(isDark({ id: 'x', lat: 78, lng: 15 }, new Date('2027-12-21T11:00:00Z')), true);
  for (const place of [undefined, {}, { id: 'x' }, { id: 'x', lat: 'n', lng: 2 }]) assert.equal(isDark(place, noon), false);
});

test('stamps: every place has a drawing for day and for night', async () => {
  const { ART } = await import('../public/js/stamp-art.js');
  const drawn = new Map(ART.map(([id, palette, art]) => [id, { palette, art }]));
  assert.equal(drawn.size, ART.length, 'one each');
  for (const { id } of places) assert.ok(drawn.has(id), `${id} has a stamp`);
  for (const [id, { palette, art }] of drawn) {
    assert.ok(['green', 'blue', 'orange', 'teal', 'slate'].includes(palette), id);
    for (const part of ['day', 'night']) assert.ok(art.includes(`data-when="${part}"`), `${id} has a ${part}`);
    assert.equal(art.match(/<g\b/g).length, art.match(/<\/g>/g).length, `${id} closes its groups`);
    // The page’s security policy blocks inline styles, and a repeated id would point at the wrong stamp
    assert.doesNotMatch(art, /<(script|style|image|text|use)\b|\s(id|class|style|on\w+)=|url\(/i, id);
    assert.ok(art.length <= 3100, `${id} is ${art.length} bytes`);
  }
});
