// ─── The suitcase itself ───
//
// One real solid, lit like a photograph in a studio, and the only drawing of it there is: the still picture
// is this at rest, so nothing has to be swapped when it turns. Drawn once and left alone until it moves.
// The camera is placed so the side facing you comes out exactly the size of the page's own box. That way
// the stickers can stay ordinary elements, laid on it with the same perspective in CSS.
// Pixels throughout, from the middle of the case: x right, y down, z toward you.

import { detail, draws } from './detail.js';

const SHADE = `#version 300 es
precision highp float;
in vec3 vP, vN, vQ; out vec4 ink;
uniform vec3 uSize, uEye; uniform vec4 uSign; uniform sampler2D uName; uniform float uR, uB, uG, uRibs, uDark, uTurn, uPx, uKind, uBar;
float H1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(H1(i), H1(i + vec2(1,0)), f.x), mix(H1(i + vec2(0,1)), H1(i + vec2(1,1)), f.x), f.y); }
float uWide;
float soft(float a, float b, float x){ return smoothstep(a, b, x); }

// The metal corner plates: how far inside one a point is
float plate(vec3 p){
  vec2 q = vec2(abs(p.x) - (uSize.x - uG), abs(p.y) - (uSize.y - uG));
  float r = uG * .82;
  float d = (q.x < r && q.y < r) ? r - length(r - q) : min(q.x, q.y);
  return min(d, abs(p.z) - uSize.z * .1 - 5.);
}
float rivet(vec2 d, float r){ float l = dot(d, d) / (r * r); return l < 1. ? r * .55 * sqrt(1. - l) : 0.; }
// A row of raised ribs with round ends
float ribs(float u, float v, float half_, float n, float len){
  float w = 2. * half_ / n, k = u / w + n * .5, i = floor(k);
  if (i < 0. || i >= n) return 0.;
  float x = (fract(k) - .5) * w, hw = w * .36;
  float d = length(vec2(x, max(abs(v) - len + hw, 0.))) / hw;
  return d < 1. ? w * .085 * (1. - d * d) * (1. - d * d) * 1.7 : 0.;
}
// The outer ribs stop short of the corner plates
float reach(float x, float full){
  float w = 2. * (uSize.x - uB * 1.9) / uRibs, k = floor(abs(x) / w + (mod(uRibs, 2.) > .5 ? .5 : 0.)) + (mod(uRibs, 2.) > .5 ? 0. : .5);
  float q = k * w + w * .36 - (uSize.x - uG), r = uG * .82; if (q < 0.) return full;
  return min(full, uSize.y - uG + r - sqrt(max(r * r - (r - min(q, r)) * (r - min(q, r)), 0.)) - uG * .1);
}
// How far the metal stands up at a point on the shell
float relief(vec3 p, vec3 n){
  float h = 0., g = plate(p), s = uSize.x / 480.;
  float up = 2.4 * clamp(uB / 13., .55, 1.);
  float free = 1. - soft(-5., -1.5, g);
  vec3 a = abs(n);
  if (a.z > .97) {
    h += ribs(p.x, p.y, uSize.x - uB * 1.9, uRibs, reach(p.x, uSize.y - uB * 2.2));
    float in_ = min(uSize.x - abs(p.x), uSize.y - abs(p.y)) - uB * 1.25;
    h -= 1.1 * exp(-in_ * in_ / 2.2) * free;
    vec2 c = vec2(uSize.x, uSize.y) - abs(p.xy);
    h += rivet(c - vec2(uG * .27, uG * .76), uB * .27) + rivet(c - vec2(uG * .76, uG * .27), uB * .27);
  } else if (a.x > .97 || a.y > .97) {
    float z = abs(p.z) - uSize.z * .54, hz = uSize.z * .32;
    h += a.x > .97 ? ribs(z, p.y, hz, 4., uSize.y - uG * 1.12) * free : ribs(p.x, z, uSize.x - uB * 1.9, uRibs, hz) * free;
    if (a.x > .97) h += rivet(vec2(abs(p.y) - uSize.y + uG * .52, z), uB * .27);
  }
  h += up * soft(-.6, 2.2, g);
  // The two rails round the middle, with a dark gasket between them
  float m = abs(p.z), rail = uSize.z * .1;
  // Seen at a slant, a pixel covers more of the metal than these are wide, so they spread to fit it
  float w = uWide;
  h += 2.6 * soft(rail + 1.4 + w, rail - .8 - w, m) * (1. / (1. + w * .35));
  h -= 4.5 * soft(rail * .24 + .8 + w, rail * .24 - .8 - w, m) * (1. / (1. + w));
  return h;
}

// The studio: a big soft light up on the left, a strip on the right, dark cards between them so the metal
// has something to be bright against. Blurred by how rough the surface is.
float lamp(vec3 d, vec2 at, vec2 size, float r){
  vec2 a = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.))) - at;
  a.x = mod(a.x + 3.14159, 6.28318) - 3.14159;
  vec2 e = soft_(size, a, r); return e.x * e.y;
}
float studio(vec3 d, float r){
  float s = mix(.13, .5, soft(-.5 - r, .55 + r, d.y));
  s += 1.5 * lamp(d, vec2(-.74, .5), vec2(.56, .5), .13 + r);
  s += 1.15 * lamp(d, vec2(1.0, .1), vec2(.13, 1.), .08 + r);
  s += .55 * lamp(d, vec2(.1, 1.2), vec2(1.4, .28), .2 + r);
  s += .62 * lamp(d, vec2(2.75, .3), vec2(.4, .8), .2 + r);
  s -= .3 * lamp(d, vec2(.44, -.05), vec2(.2, .95), .16 + r);
  s -= .22 * lamp(d, vec2(-1.72, 0.), vec2(.26, 1.), .18 + r);
  return max(s, .025);
}
// A name in marker on the plain side. Going over the ribs, the pen slid a little and pressed less on the slopes.
float marker(vec3 p, vec3 g){
  if (uSign.w <= 0.) return 0.;
  vec2 q = p.xy - uSign.xy + vec2(0., g.x * 1.3); float c = cos(uSign.z), s = sin(uSign.z);
  q = vec2(c * q.x + s * q.y, c * q.y - s * q.x) / vec2(uSign.w, uSign.w * .52) + .5;
  float ink = texture(uName, q).a;
  float dry = noise(p.xy * vec2(1.6, .5)) * .07 + clamp(abs(g.x) - .2, 0., 1.) * .16;
  return q == clamp(q, 0., 1.) ? smoothstep(.06, .5, ink) * (1. - dry) : 0.;
}
void main(){
  vec3 n = normalize(vN), v = normalize(uEye - vQ);
  float c = cos(uTurn), t = sin(uTurn), rough = .3, ao = 1., shine = 1.; vec3 tint = mix(vec3(.905, .922, .945), vec3(.052, .058, .068), uDark); float coat = 0., sealed = 0.;
  if (uKind < .5) {
    uWide = min(fwidth(vP.z), 12.);
    float e = max(.35, .6 * uPx), h = relief(vP, n);
    vec3 g = vec3(relief(vP + vec3(e,0,0), n) - relief(vP - vec3(e,0,0), n), relief(vP + vec3(0,e,0), n) - relief(vP - vec3(0,e,0), n), relief(vP + vec3(0,0,e), n) - relief(vP - vec3(0,0,e), n)) / (2. * e);
    g -= n * dot(g, n);
    float slant = abs(dot(v, vec3(c * n.x + t * n.z, n.y, c * n.z - t * n.x))); g *= soft(.02, .22, slant);
    float name = vN.z > .97 ? marker(vP, g) : 0.;
    float pl = plate(vP), on = soft(-.2, .8, pl);
    // Dark where things meet: at the foot of a rib, round a plate, along the rails
    float gap = exp(-max(-pl, 0.) * .38) * (1. - on);
    float m = abs(vP.z), rail = uSize.z * .1;
    ao = 1. - .42 * gap - .5 * exp(-max(m - rail, 0.) * .3) * step(rail, m);
    ao *= 1. - .16 * clamp(length(g) * 1.6, 0., 1.);
    ao *= mix(1., .72, soft(.55, 1., vP.y / uSize.y) * step(.5, n.y));
    // Fine satin grain, along the metal's length
    float grain = noise(vec2((vP.x + vP.z) * 1.7, vP.y * .035)) - .5;
    grain += .5 * (noise(vec2((vP.x + vP.z) * 3.9, vP.y * .09 + 7.)) - .5);
    n = normalize(n - g + vec3(c, 0, 0) * 0. + vec3(grain * .035 * abs(n.z), 0, grain * .035 * abs(n.x)));
    tint *= 1. + grain * .055;
    rough = mix(.3, .19, on);
    tint *= mix(1., 1.06, on);
    if (m < rail) { rough = .13; tint *= 1.05; }
    float half_ = rail * .24, gasket = clamp((half_ + uWide * .5 - m) / max(uWide, .8), 0., 1.) * min(1., half_ * 2. / max(uWide, .8));
    tint = mix(tint, vec3(.03), gasket); rough = mix(rough, .5, gasket); ao = mix(ao, .8, gasket); sealed = gasket;
    // Ink sits on the metal and doesn't mirror anything: black on the silver case, silver-white on the black one
    tint = mix(tint, mix(vec3(.012, .014, .02), vec3(.95, .95, .94), uDark), name * .985); rough = mix(rough, .55, name); sealed = max(sealed, name);
  } else if (uKind < 1.5) { tint = mix(vec3(.05, .053, .058), vec3(.045, .048, .054), uDark); rough = .34; coat = .055; float r = sin(vP.x * 2.1); n = normalize(n + vec3(r * .1 * step(vP.y, -uSize.y) * smoothstep(4., 0., abs(vP.x) - uBar), 0, 0)); }
  else { rough = .17; }
  n = vec3(c * n.x + t * n.z, n.y, c * n.z - t * n.x);
  vec3 r = reflect(-v, n);
  // The lights are near, so the reflection drifts across even a flat side
  r = normalize(r * 2.3 + vec3(vQ.x, vQ.y, 0.) / uSize.x * vec3(.36, .3, 0.)); r.y = -r.y; vec3 m = n; m.y = -m.y;
  float face = max(dot(n, v), 0.), f = pow(1. - face, 5.) * (1. - sealed);
  float spec = studio(r, rough), wide = studio(normalize(m + vec3(0, .15, 0)), .75);
  vec3 col = tint * (spec * .74 + wide * .42) * ao + f * .3 * spec * ao + coat * spec;
  // The black case is anodized: a dark metal under a clear skin that takes the light whole
  col += uDark * step(uKind, .5) * vec3(.93, .97, 1.05) * pow(studio(r, rough * .7), 1.7) * .085 * ao * (1. - sealed);
  col = col / (1. + max(col - .72, 0.) * .55);
  // The brightest reflections roll off short of white, so the case keeps its edge against a white page
  vec3 over = max(col - .8, 0.); col = min(col, vec3(.8)) + .17 * (1. - exp(-over / .17));
  ink = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.05)), 1.);
}`.replace(
  'float lamp(',
  'vec2 soft_(vec2 size, vec2 a, float r){ return vec2(smoothstep(size.x + r, size.x - r, abs(a.x)), smoothstep(size.y + r, size.y - r, abs(a.y))); }\nfloat lamp(',
);

const PLACE = `#version 300 es
in vec3 aP, aN; out vec3 vP, vN, vQ; uniform float uTurn, uZ, uBack, uLean; uniform vec2 uFoot; uniform vec3 uEye; uniform vec2 uView, uMid;
void main(){ vP = aP; vN = aN; float c = cos(uTurn), s = sin(uTurn);
  vec3 q = vec3(c * aP.x + s * aP.z, aP.y, c * aP.z - s * aP.x - uBack); vQ = q;
  float w = (uEye.z - q.z) / uZ; vec2 p = uEye.xy * (w - 1.) + q.xy;
  // Pushed, it tips about one of its feet. The floor doesn't.
  float ca = cos(uLean), sa = sin(uLean); p -= uFoot * w; p = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y) + uFoot * w;
  // w is 1 on the side facing you when it's at rest
  gl_Position = vec4((p + uMid * w) * vec2(2., -2.) / uView, -q.z / 4000. * w, w); }`;

const GROUND = `#version 300 es
precision highp float; in vec3 vP; out vec4 ink; uniform vec2 uCut; uniform vec3 uSize; uniform float uSpin, uDark;
vec2 erf(vec2 x){ vec2 s = sign(x), a = abs(x); x = 1. + (.278393 + (.230389 + .078108 * a * a) * a) * a; x *= x; return s - s / (x * x); }
float box(vec2 p, vec2 b, float s){ vec2 q = erf((p + b) / s) - erf((p - b) / s); return q.x * q.y * .25; }
void main(){ float c = cos(uSpin), s = sin(uSpin); vec2 p = vec2(c * vP.x - s * vP.z, s * vP.x + c * vP.z);
  float k = uSize.x / 480.; float a = .5 * box(p, uSize.xz * vec2(.97, .9), 13. + 9. * k) + .34 * box(p - vec2(0., 0.), uSize.xz * vec2(1., 1.1), 36. + 34. * k);
  vec2 q = gl_FragCoord.xy / uCut; a *= smoothstep(0., .1, q.x) * smoothstep(1., .9, q.x) * smoothstep(0., .06, q.y);
  ink = vec4(vec3(.02, .035, .07) * a, a);
  // On a black page a shadow needs some floor to fall on, so a little light reaches it there
  float pool = exp(-dot(vP.xz / (uSize.x * vec2(.95, .5) + vec2(20., 60.)), vP.xz / (uSize.x * vec2(.95, .5) + vec2(20., 60.))) * 1.5) * smoothstep(0., .12, q.x) * smoothstep(1., .88, q.x) * smoothstep(0., .1, q.y);
  if (uDark > .5) ink = vec4(vec3(.15, .165, .19) * pool * (1. - min(a * 1.7, 1.)), pool); }`;

// A rounded block: `r` round the outline, `b` round the edges
export function block([X, Y, Z], r, b, [ox, oy, oz] = [0, 0, 0], arc = 14, roll = 9) {
  const P = [],
    N = [],
    I = [];
  const ring = [];
  for (let q = 0; q < 4; q++)
    for (let i = 0; i <= arc; i++) {
      const a = ((q + i / arc) * Math.PI) / 2;
      ring.push([Math.cos(a), Math.sin(a), q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1]);
    }
  const rows = [];
  for (let i = 0; i <= roll; i++) {
    const a = ((i / roll) * Math.PI) / 2;
    rows.push([b * (1 - Math.sin(a)), Z - b * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]);
  }
  rows.push(
    ...rows
      .slice()
      .reverse()
      .map(([inset, z, out, up]) => [inset, -z, out, -up]),
  );
  for (const [inset, z, out, up] of rows)
    for (const [cx, sy, sx, sg] of ring) {
      const k = r - inset;
      P.push(ox + sx * (X - r) + cx * k, oy + sg * (Y - r) + sy * k, oz + z);
      N.push(cx * out, sy * out, up);
    }
  const m = ring.length;
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < m; i++) {
      const a = j * m + i,
        d = j * m + ((i + 1) % m);
      I.push(a, d, a + m, d, d + m, a + m);
    }
  for (const [j, z] of [
    [0, 1],
    [rows.length - 1, -1],
  ]) {
    const c = P.length / 3;
    P.push(ox, oy, oz + z * Z);
    N.push(0, 0, z);
    const from = P.length / 3;
    for (let i = 0; i < m; i++) {
      P.push(...P.slice((j * m + i) * 3, (j * m + i) * 3 + 3));
      N.push(0, 0, z);
    }
    for (let i = 0; i < m; i++) I.push(c, from + i, from + ((i + 1) % m));
  }
  return { P, N, I };
}
// A grip bent from one mount to the other: thin seen from the front, broad from above
export function tube(path, thin, broad, sides = 18) {
  const P = [],
    N = [],
    I = [];
  path.forEach(([x, y], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (b[1] - a[1]) / l,
      ny = -(b[0] - a[0]) / l;
    for (let j = 0; j < sides; j++) {
      const t = (j / sides) * 2 * Math.PI,
        c = Math.cos(t),
        s = Math.sin(t);
      P.push(x + nx * c * thin, y + ny * c * thin, s * broad);
      const k = Math.hypot(c / thin, s / broad);
      N.push((nx * c) / thin / k, (ny * c) / thin / k, s / broad / k);
    }
  });
  for (let i = 0; i + 1 < path.length; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        d = i * sides + ((j + 1) % sides);
      I.push(a, d, a + sides, d, d + sides, a + sides);
    }
  return { P, N, I };
}

// The way the handle goes
export function gripPath({ Y, grip, rise }) {
  const g = grip / 2,
    up = -Y - rise,
    bend = 17;
  const path = [[-g, -Y - 4]];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 16) * Math.PI;
    path.push([-g + bend * (1 - Math.cos(a)), up + bend * (1 - Math.sin(a))]);
  }
  for (let i = 1; i < 8; i++) path.push([-g + bend + ((2 * g - 2 * bend) * i) / 8, up]);
  path.push(
    ...path
      .slice(0, 10)
      .reverse()
      .map(([x, y]) => [-x, y]),
  );
  return path;
}
export const thin = ({ X }) => (X < 260 ? [7, 11] : [8, 14]);
// How far it steps back as it turns, so its near edge doesn't swing up at you
export const back = (m, turn) => m.X * Math.abs(Math.sin(turn)) * 0.92 - m.Z * (1 - Math.abs(Math.cos(turn)));

export function case3d(canvas) {
  if (!draws()) return null;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'aP');
    gl.bindAttribLocation(p, 1, 'aN');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    return { p, at: (name) => (at[name] ??= gl.getUniformLocation(p, name)) };
  };
  let metal, ground, name, pen;
  const setUp = () => {
    metal = program(PLACE, SHADE);
    ground = program(PLACE, GROUND);
    if (pen) write(pen);
  };
  function write(from) {
    pen = from;
    name = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, name);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  // The signature, from a drawing of it
  async function sign(src) {
    const img = new Image(),
      c = Object.assign(document.createElement('canvas'), { width: 1024, height: 532 });
    img.src = src;
    await img.decode();
    c.getContext('2d').drawImage(img, 0, 0, 1024, 532);
    write(c);
  }
  setUp();
  let parts = [],
    m,
    view;
  function build(size) {
    for (const { vb, ib } of parts) {
      gl.deleteBuffer(vb);
      gl.deleteBuffer(ib);
    }
    m = size;
    const { X, Y, Z, r, b } = m,
      k = X / 480,
      small = X < 260;
    const parts_ = [];
    const add = (kind, { P, N, I }) => {
      const v = new Float32Array(P.length * 2);
      for (let i = 0; i < P.length / 3; i++) {
        v.set(P.slice(i * 3, i * 3 + 3), i * 6);
        v.set(N.slice(i * 3, i * 3 + 3), i * 6 + 3);
      }
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      parts_.push({ kind, vb, ib, n: I.length });
    };
    add(9, {
      P: [-3 * X, Y + m.foot, -3 * X, 3 * X, Y + m.foot, -3 * X, 3 * X, Y + m.foot, 3 * X, -3 * X, Y + m.foot, 3 * X],
      N: Array(12).fill(0),
      I: [0, 1, 2, 0, 2, 3],
    });
    add(0, block([X, Y, Z], r, b, undefined, 18, 10));
    for (const x of [-0.66, 0.66])
      for (const z of [-0.56, 0.56]) add(1, block([X * 0.075, m.foot / 2 + 3, Z * 0.17], 3, 2.5, [x * X, Y + m.foot / 2 - 3, z * Z], 5, 4));
    const g = m.grip / 2,
      up = -Y - m.rise,
      bend = 17;
    const path = [[-g, -Y - 4]];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 16) * Math.PI;
      path.push([-g + bend * (1 - Math.cos(a)), up + bend * (1 - Math.sin(a))]);
    }
    for (let i = 1; i < 8; i++) path.push([-g + bend + ((2 * g - 2 * bend) * i) / 8, up]);
    path.push(
      ...path
        .slice(0, 10)
        .reverse()
        .map(([x, y]) => [-x, y]),
    );
    add(1, tube(gripPath(m), ...thin(m)));
    for (const s of [-1, 1]) add(2, block([small ? 13 : 16, 8, Z * (small ? 0.3 : 0.26)], 5, 4, [s * g, -Y - 5, 0], 6, 5));
    parts = parts_;
  }
  function draw(turn, dark, lean = 0, foot = [0, 0]) {
    const dpr = Math.min(3, devicePixelRatio || 1, Math.sqrt(5.2e6 / view.w / view.h)) * detail.at;
    const w = Math.round(view.w * dpr),
      h = Math.round(view.h * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    for (const { kind, vb, ib, n } of parts) {
      const { p, at } = kind === 9 ? ground : metal;
      gl.useProgram(p);
      gl.uniform3f(at('uSize'), m.X, m.Y, m.Z);
      gl.uniform1f(at('uTurn'), kind === 9 ? 0 : turn);
      gl.uniform1f(at('uDark'), dark ? 1 : 0);
      gl.uniform3f(at('uEye'), 0, m.eye, m.far + m.Z);
      gl.uniform1f(at('uZ'), m.far);
      gl.uniform1f(at('uBack'), back(m, turn));
      gl.uniform2f(at('uView'), view.w, view.h);
      gl.uniform2f(at('uMid'), view.x ?? 0, view.y ?? 0);
      if (kind === 9) {
        gl.uniform1f(at('uTurn'), 0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.uniform1f(gl.getUniformLocation(p, 'uTurn'), 0);
        gl.uniform1f(at('uSpin'), turn);
        gl.uniform2f(at('uCut'), w, h);
      } else {
        gl.disable(gl.BLEND);
        gl.depthMask(true);
        gl.uniform1f(at('uR'), m.r);
        gl.uniform1f(at('uB'), m.b);
        gl.uniform1f(at('uG'), m.guard);
        gl.uniform1f(at('uRibs'), m.ribs);
        gl.uniform1f(at('uPx'), 1 / dpr);
        gl.uniform1f(at('uKind'), kind);
        gl.uniform1f(at('uLean'), lean);
        gl.uniform2f(at('uFoot'), ...foot);
        gl.uniform1f(at('uBar'), m.grip / 2 - 24);
        gl.uniform4f(at('uSign'), m.sign.x * m.W, m.sign.y * m.H, m.sign.roll, name ? m.sign.wide * m.W : 0);
        gl.uniform1i(at('uName'), 0);
        gl.bindTexture(gl.TEXTURE_2D, name ?? null);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.enableVertexAttribArray(0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
    }
  }
  return {
    build,
    draw,
    sign,
    see: (v) => {
      view = v;
    },
    revive() {
      parts = [];
      setUp();
      if (m) build(m);
    },
  };
}
