// Builds public/data/pch-map.json, the Seattle to LA map on /places: the road from OSRM and the
// state outlines from Natural Earth, cut to the part of the coast the map shows.
//
//   node scripts/pch-map.mjs <states.geojson> [osrm.json]
//
// <states.geojson> is Natural Earth's admin 1 states and provinces, for example
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_1_states_provinces.geojson
// [osrm.json] is a saved answer from the OSRM demo server for the anchors below. Leave it out and the
// script prints the URL to save it from (with a plain user agent, it is a shared free service).
// The script prints each stop's mile, to copy into the pch stops in places.json.
import fs from 'node:fs';

// The road goes through every anchor. Named ones are stops, the rest keep it on the coast
const ANCHORS = [
  [-122.3321, 47.6062, 'Seattle'], [-123.8157, 46.9754], [-123.8313, 46.1879], [-123.9615, 45.8918, 'Cannon Beach'],
  [-122.6765, 45.5231, 'Portland'], [-124.0179, 44.9582], [-124.0534, 44.6368], [-124.1069, 43.9301, 'Oregon Dunes'],
  [-122.1685, 42.9098, 'Crater Lake'], [-124.087, 41.796, 'Redwoods'], [-124.1637, 40.8021], [-122.4194, 37.7749, 'San Francisco'],
  [-122.4286, 37.4636], [-122.0308, 36.9741, 'Santa Cruz'], [-121.8947, 36.6002, 'Monterey'], [-121.7835, 36.2704, 'Big Sur'],
  [-121.1008, 35.5641], [-120.6596, 35.2828, 'San Luis Obispo'], [-119.6982, 34.4208, 'Santa Barbara'], [-118.6776, 34.0378, 'Malibu'],
  [-118.4912, 34.0195, 'Santa Monica'], [-118.2437, 34.0522, 'Los Angeles'], [-118, 33.6595], [-117.7831, 33.5427, 'Laguna Beach'],
  [-117.6981, 33.4672, 'Dana Point'], [-117.1611, 32.7157, 'San Diego'],
];
// Everything the map can show on a phone or a wide screen, with room to spare
const BOX = { west: -134, east: -108, south: 26, north: 51 };

const [statesFile, osrmFile] = process.argv.slice(2);
const url = 'https://router.project-osrm.org/route/v1/driving/' + ANCHORS.map((a) => a.slice(0, 2).join(',')).join(';') + '?steps=false&overview=full&geometries=geojson';
if (!statesFile || !osrmFile) {
  console.log('Usage: node scripts/pch-map.mjs <states.geojson> <osrm.json>\nSave the route from:\n' + url);
  process.exit(1);
}

const round = (p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];

// Douglas-Peucker, in degrees
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const len = Math.hypot(x2 - x1, y2 - y1);
    let far = -1, worst = tol;
    for (let i = a + 1; i < b; i++) {
      // A closed ring starts and ends on the same point, so measure from that point
      const d = len ? Math.abs((x2 - x1) * (y1 - pts[i][1]) - (x1 - pts[i][0]) * (y2 - y1)) / len : Math.hypot(pts[i][0] - x1, pts[i][1] - y1);
      if (d > worst) { worst = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// Cuts a closed ring to the box, one edge at a time
function clip(ring) {
  const edges = [
    [(p) => p[0] >= BOX.west, (a, b) => cross(a, b, 0, BOX.west)],
    [(p) => p[0] <= BOX.east, (a, b) => cross(a, b, 0, BOX.east)],
    [(p) => p[1] >= BOX.south, (a, b) => cross(a, b, 1, BOX.south)],
    [(p) => p[1] <= BOX.north, (a, b) => cross(a, b, 1, BOX.north)],
  ];
  let out = ring;
  for (const [inside, at] of edges) {
    const pts = out;
    out = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i], prev = pts[(i + pts.length - 1) % pts.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(at(prev, cur));
        out.push(cur);
      } else if (inside(prev)) out.push(at(prev, cur));
    }
    if (!out.length) return [];
  }
  return out;
}
function cross(a, b, axis, v) {
  const t = (v - a[axis]) / (b[axis] - a[axis]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Outer rings of every state, from GeoJSON or from a list of { rings }
const states = JSON.parse(fs.readFileSync(statesFile, 'utf8'));
const rings = Array.isArray(states)
  ? states.flatMap((s) => s.rings)
  : states.features.filter((f) => f.properties.iso_a2 === 'US').flatMap((f) => {
    const g = f.geometry;
    return g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]);
  });
const land = rings
  .map((r) => simplify(clip(r), 0.02).map(round))
  .filter((r) => r.length > 3);

// The road, split at each named stop
const data = JSON.parse(fs.readFileSync(osrmFile, 'utf8'));
const { legs, geometry: { coordinates: coords } } = data.routes[0];
let dist = 0, idx = 0;
const stops = [];
ANCHORS.forEach(([lng, lat, name], i) => {
  dist += i ? legs[i - 1].distance / 1609.344 : 0;
  if (!name) return;
  const [x, y] = data.waypoints[i].location;
  let best = Infinity, pos = idx;
  for (let j = idx; j < coords.length; j++) {
    const d = (coords[j][0] - x) ** 2 + (coords[j][1] - y) ** 2;
    if (d < best) { best = d; pos = j; }
  }
  idx = pos;
  stops.push({ name, mile: Math.round(dist / 5) * 5, idx });
});
const road = stops.slice(1).map((s, i) => simplify(coords.slice(stops[i].idx, s.idx + 1), 0.004).map(round));

const out = { legs: road, land };
fs.writeFileSync('public/data/pch-map.json', JSON.stringify(out) + '\n');
console.log(JSON.stringify(stops.map(({ name, mile }) => ({ name, mile }))));
console.log(`public/data/pch-map.json: ${fs.statSync('public/data/pch-map.json').size} bytes`);
