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
