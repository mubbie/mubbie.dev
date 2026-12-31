// ─── The paper: the tag over the handle and the sticker ───
//
// Drawn on its own canvas above the case, so a swinging tag doesn't redraw the metal. The case is in here
// too, unseen, only to hide what's behind it. Same camera, same light.

import { back, block, gripPath, thin, tube } from './case3d.js';

import { detail, draws } from './detail.js';

const VS = `#version 300 es
in vec3 aP, aN; in vec2 aT; out vec3 vN, vQ, vP; out vec2 vT;
uniform float uTurn, uZ, uBack, uLean, uCast, uNear; uniform vec3 uEye; uniform vec2 uView, uMid, uFoot; uniform vec3 uDrop; uniform vec2 uLay;
void main(){
  vec3 p = aP; vP = aP; vT = aT; float c = cos(uTurn), s = sin(uTurn);
  float high = 0.;
  if (uCast > .5 && uCast < 1.5) { high = max(p.z - uDrop.z, 0.) + uNear; p = vec3(p.xy + uDrop.xy * high, uDrop.z + .3); }
  vec3 q = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x - uBack);
  if (uCast > 1.5) { high = max(uDrop.y - q.y, 0.); q = vec3(q.x + uDrop.x * high, uDrop.y, q.z + uDrop.z * high); }
  vP = uCast > .5 ? vec3(p.xy, high) : aP; vQ = q; vN = vec3(c * aN.x + s * aN.z, aN.y, c * aN.z - s * aN.x);
  float w = (uEye.z - q.z) / uZ; vec2 o = uEye.xy * (w - 1.) + q.xy + uMid * w;
  float a = uLean, ca = cos(a), sa = sin(a); o -= uFoot * w; o = vec2(ca * o.x - sa * o.y, sa * o.x + ca * o.y) + uFoot * w;
  gl_Position = vec4(o * vec2(2., -2.) / uView, -q.z / 4000. * w, w);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vN, vQ, vP; in vec2 vT; out vec4 ink;
uniform sampler2D uArt; uniform float uCast, uDark, uRib, uRibs, uStuck, uLift, uBlur, uVinyl, uRoll; uniform vec3 uEye; uniform vec3 uSize;
float window(vec3 r, vec2 at, vec2 size, float soft){ vec2 a = vec2(atan(r.x, r.z), asin(clamp(-r.y, -1., 1.))) - at; vec2 e = smoothstep(size + soft, size - soft, abs(a)); return e.x * e.y; }
void main(){
  if (uCast > .5) {
    // The further off the case it is, the softer and the fainter its shadow
    float high = vP.z; float a = textureLod(uArt, vT, clamp(log2(1.6 + high * uBlur), 0., 6.5)).a;
    // Blurred, it would end in a straight line where the picture does
    vec2 rim_ = min(vT, 1. - vT) * vec2(textureSize(uArt, 0)); if (uVinyl > .5) a *= smoothstep(0., 1. + min(34., high * uBlur * 1.5), min(rim_.x, rim_.y));
    float in_ = 1.;
    if (uCast < 1.5) { vec2 e = uSize.xy - abs(vP.xy); float r = uSize.z; vec2 q = max(r - e, 0.); in_ = smoothstep(-.5, 1., r - length(q)) * step(0., min(e.x, e.y)); }
    // Edge on, it has next to none
    if (uCast < 1.5) in_ *= smoothstep(.06, .4, abs(normalize(vN).z));
    a *= in_ * (uCast < 1.5 ? mix(.5, .0, smoothstep(0., 190., high)) : mix(.36, .0, smoothstep(0., 260., high))) * mix(1., 1.35, uDark) * uLift;
    ink = vec4(mix(vec3(.02, .035, .07), vec3(0.), uDark) * a, a); return;
  }
  vec4 art = texture(uArt, vT); if (uVinyl > .5 && art.a < .004) discard; vec3 n = normalize(vN), v = normalize(uEye - vQ);
  bool front = gl_FrontFacing; if (!front) n = -n; if (dot(n, v) < 0.) n = reflect(n, v);
  // Pressed down it takes the shape of the ribs under it
  if (uStuck > .5) { float held = 1. - smoothstep(.4, 5., vP.z - uSize.z * 0. - uLift); float x = (fract(vP.x / uRib + uRibs * .5) - .5) / .36; n = normalize(n + vec3(1.25 * x * max(1. - x * x, 0.) * held * step(abs(vP.x), uRib * uRibs * .5), 0, 0)); }
  vec3 sun = normalize(vec3(-.42, -.62, .66)); float lit = dot(n, sun), wide = .5 + .5 * n.z * .4 - .3 * n.y;
  vec3 r = reflect(-v, n);
  float shine = window(r, vec2(-.74, .5), vec2(.4, .34), .22) + .6 * window(r, vec2(1., .1), vec2(.12, .9), .12), rim = pow(1. - max(dot(n, v), 0.), 4.);
  vec3 paint = front ? art.rgb / max(art.a, .001) : mix(vec3(.965, .957, .93), art.rgb / max(art.a, .001), .05 * uVinyl);
  float light = (front ? .58 : .7) + (front ? .52 : .42) * max(lit, 0.) + .1 * wide;
  // Paper round the handle falls off to dark at the top and underneath, and keeps a soft line of light between
  if (uVinyl < .5) { float up = abs(n.y); light *= 1. - .5 * smoothstep(.35, 1., up) * (1. - smoothstep(uRoll * .9, uRoll * 1.1, vT.y)); light += .16 * exp(-pow((n.y + .32) * 5., 2.)) * step(vT.y, uRoll); if (!front) light *= mix(.72, 1., smoothstep(uRoll * .1, uRoll * .55, vT.y)); }
  vec3 col = paint * paint * mix(light, 1., uStuck * .0) * mix(1., .9, uDark);
  col += (front ? uVinyl * .34 : .06 + uVinyl * .12) * shine + rim * .1;
  col = sqrt(clamp(col, 0., 1.)); 
  ink = vec4(col, 1.) * art.a;
}`;

export const COLS = 52,
  ROWS = 40;

export function mountPaper3d(canvas) {
  if (!draws()) return null;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true });
  if (!gl) return null;
  let p, spots;
  function setUp() {
    p = gl.createProgram();
    spots = {};
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, FS],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    ['aP', 'aN', 'aT'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
  }
  setUp();
  // What's on the graphics card, to make again if the browser takes it away
  const made = [];
  const at = (n) => (spots[n] ??= gl.getUniformLocation(p, n));
  let m,
    view,
    solid = [];

  function mesh(cols, rows) {
    const count = (cols + 1) * (rows + 1),
      data = new Float32Array(count * 8),
      order = new Uint16Array(cols * rows * 6);
    let k = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        order.set([a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2], k);
        k += 6;
      }
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) data.set([i / cols, j / rows], (j * (cols + 1) + i) * 8 + 6);
    const cells = Array.from({ length: cols * rows }, (_, i) => i),
      depth = new Float32Array(cols * rows),
      quads = order.slice();
    const out = {
      data,
      n: k,
      cols,
      rows,
      make() {
        out.vb = gl.createBuffer();
        out.ib = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, out.ib);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, out.vb);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      },
      // Which way each point faces, from its neighbors, and the far ones drawn first
      finish(sorted) {
        // Plain arithmetic, nothing made along the way: this runs two thousand times a frame while one peels
        const w = (cols + 1) * 8,
          d = data;
        for (let j = 0, o = 0; j <= rows; j++)
          for (let i = 0; i <= cols; i++, o += 8) {
            const r = i < cols ? o + 8 : o,
              l = i ? o - 8 : o,
              f = j < rows ? o + w : o,
              u = j ? o - w : o;
            const ax = d[r] - d[l],
              ay = d[r + 1] - d[l + 1],
              az = d[r + 2] - d[l + 2],
              bx = d[f] - d[u],
              by = d[f + 1] - d[u + 1],
              bz = d[f + 2] - d[u + 2];
            const x = ay * bz - az * by,
              y = az * bx - ax * bz,
              z = ax * by - ay * bx,
              n = Math.sqrt(x * x + y * y + z * z) || 1;
            d[o + 3] = x / n;
            d[o + 4] = y / n;
            d[o + 5] = z / n;
          }
        if (sorted) {
          for (const c of cells) {
            const v = quads[c * 6] * 8;
            depth[c] = data[v + 2] + data[quads[c * 6 + 5] * 8 + 2];
          }
          cells.sort((a, b) => depth[a] - depth[b]);
          cells.forEach((c, i) => {
            for (let j = 0; j < 6; j++) order[i * 6 + j] = quads[c * 6 + j];
          });
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, out.ib);
          gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, order);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, out.vb);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      },
    };
    out.make();
    made.push(out);
    return out;
  }
  function art() {
    const out = {
      make() {
        out.t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, out.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        if (out.from) out.print(out.from);
      },
      print(from) {
        out.from = from;
        const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
        gl.bindTexture(gl.TEXTURE_2D, out.t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      },
    };
    out.make();
    made.push(out);
    return out;
  }
  const bind = (vb, ib) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    for (const [i, n, o] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 2, 24],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  };

  function build(size, seen) {
    m = size;
    view = seen;
    for (const s of solid) {
      gl.deleteBuffer(s.vb);
      gl.deleteBuffer(s.ib);
    }
    solid = [
      block([m.X - 0.3, m.Y - 0.3, m.Z - 0.4], m.r, m.b, undefined, 10, 5),
      tube(gripPath(m), thin(m)[0] - 0.5, thin(m)[1] - 0.5, 10),
    ].map(({ P, I }) => {
      const v = new Float32Array((P.length / 3) * 8);
      for (let i = 0; i < P.length / 3; i++) v.set(P.slice(i * 3, i * 3 + 3), i * 8);
      const vb = gl.createBuffer(),
        ib = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      return { vb, ib, n: I.length };
    });
    const dpr = Math.min(3, devicePixelRatio || 1, Math.sqrt(5.2e6 / view.w / view.h)) * detail.at;
    canvas.width = Math.round(view.w * dpr);
    canvas.height = Math.round(view.h * dpr);
  }

  // `lean` is the tipping of the whole case, about `foot`. What lies loose doesn't tip with it.
  function draw({ turn, lean, foot, dark, sheets }) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(p);
    const f = (n, v) => gl.uniform1f(at(n), v);
    gl.uniform3f(at('uEye'), 0, m.eye, m.far + m.Z);
    f('uZ', m.far);
    gl.uniform2f(at('uView'), view.w, view.h);
    gl.uniform2f(at('uMid'), view.x, view.y);
    gl.uniform2f(at('uFoot'), foot[0] + view.x, foot[1] + view.y);
    gl.uniform3f(at('uSize'), m.X, m.Y, m.r);
    f('uDark', dark ? 1 : 0);
    f('uRibs', m.ribs);
    f('uRib', (2 * (m.X - m.b * 1.9)) / m.ribs);
    const pose = (t, tips) => {
      f('uTurn', t);
      f('uBack', t === null ? 0 : back(m, t));
      f('uLean', tips ? lean : 0);
    };
    gl.disable(gl.BLEND);
    gl.colorMask(false, false, false, false);
    f('uCast', 0);
    f('uVinyl', 0);
    pose(turn, true);
    for (const s of solid) {
      bind(s.vb, s.ib);
      gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0);
    }
    gl.colorMask(true, true, true, true);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    const put = (s) => {
      bind(s.mesh.vb, s.mesh.ib);
      gl.bindTexture(gl.TEXTURE_2D, s.art.t);
      if (s.loose) {
        f('uTurn', 0);
        f('uBack', 0);
        f('uLean', 0);
      } else pose(turn + (s.half ? Math.PI : 0), true);
    };
    // Shadows first. Where two overlap, the darker one shows, not both.
    gl.blendEquation(gl.MAX);
    for (const s of sheets) {
      f('uBlur', 0.22 / m.k ** 0.5);
      put(s);
      f('uLift', s.shade ?? 1);
      f('uVinyl', s.vinyl ? 1 : 0);
      if (!s.loose || s.over) {
        f('uCast', 1);
        gl.uniform3f(at('uDrop'), 0.34, 0.5, m.Z);
        gl.drawElements(gl.TRIANGLES, s.mesh.n, gl.UNSIGNED_SHORT, 0);
      }
      if (s.loose) {
        f('uCast', 2);
        gl.uniform3f(at('uDrop'), 0.1, m.Y + m.foot, 0.1);
        f('uBlur', 0.5);
        gl.drawElements(gl.TRIANGLES, s.mesh.n, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    f('uCast', 0);
    sheets.forEach((s, i) => {
      gl.enable(gl.STENCIL_TEST);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      // One sticker's shadow on another
      if (i && s.vinyl) {
        gl.stencilFunc(gl.EQUAL, 1, 255);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
        gl.stencilMask(255);
        put(s);
        f('uNear', 2.2);
        f('uCast', 1);
        f('uBlur', 0.22 / m.k ** 0.5);
        f('uLift', s.shade ?? 1);
        gl.uniform3f(at('uDrop'), 0.34, 0.5, m.Z);
        if (!s.loose || s.over) gl.drawElements(gl.TRIANGLES, s.mesh.n, gl.UNSIGNED_SHORT, 0);
        f('uCast', 0);
        f('uNear', 0);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      }
      gl.stencilFunc(gl.ALWAYS, 1, 255);
      gl.stencilMask(255);
      put(s);
      gl.depthMask(!s.vinyl);
      f('uVinyl', s.vinyl ? 1 : 0);
      f('uRoll', s.roll ?? 0);
      f('uStuck', s.stuck ? 1 : 0);
      f('uLift', m.Z);
      gl.drawElements(gl.TRIANGLES, s.mesh.n, gl.UNSIGNED_SHORT, 0);
    });
    gl.disable(gl.STENCIL_TEST);
    gl.depthMask(true);
  }
  return {
    mesh,
    art,
    build,
    draw,
    revive() {
      solid = [];
      setUp();
      for (const it of made) it.make();
      if (m) build(m, view);
    },
  };
}
