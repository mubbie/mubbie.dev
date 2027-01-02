// ─── Building the suitcase without holding up the page ───
//
// There's a lot to make, and someone is scrolling toward it. So it's made a piece at a time, with room for the
// page to move in between, and the graphics chip is never waited on while it works.

import { breath } from '../util.js';

const later = (ms) => new Promise((done) => { setTimeout(done, ms); });

// Asks for a program. The browser makes it on the side, as long as nobody asks how it's going.
export function program(gl, vs, fs, names) {
  const p = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return s;
  });
  names.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  const at = {};
  return { p, shaders, at: (name) => (at[name] ??= gl.getUniformLocation(p, name)) };
}
// Did it work? This waits until it's made.
export function check(gl, { p, shaders }) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([...shaders.map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)].filter(Boolean).join('\n') || 'no program');
}
// Until they're all made, where the browser can say so without waiting
export async function made(gl, programs) {
  const { COMPLETION_STATUS_KHR: DONE } = gl.getExtension('KHR_parallel_shader_compile') ?? {};
  const start = performance.now();
  while (DONE && performance.now() - start < 4000 && !programs.every(({ p }) => gl.getProgramParameter(p, DONE))) await later(16);
  await breath();
}

// Until each has drawn all it was asked to
export async function drawn(all) {
  const marks = all.map((gl) => {
    const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return [gl, mark];
  }).filter(([, mark]) => mark);
  const start = performance.now();
  while (performance.now() - start < 1500 && marks.some(([gl, mark]) => gl.getSyncParameter(mark, gl.SYNC_STATUS) === gl.UNSIGNALED)) await later(16);
  for (const [gl, mark] of marks) gl.deleteSync(mark);
}
