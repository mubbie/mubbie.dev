// How finely the 3D is drawn: 1 is every dot the screen has. It comes down on a machine that can't keep up.
export const detail = { at: 1 };

// Some graphics drivers take every order, report no error and still put nothing on the page.
// So paint a small square in 3D, copy it onto an ordinary canvas and look at it.
// Others have no graphics chip and work the 3D out on the processor, which is far slower than drawing it flat.
// They're meant to turn this down when asked. The ones that don't still give the name of what's drawing.
const BY_HAND = /swiftshader|llvmpipe|softpipe|software|basic render/i;
function drawnBy(gl) {
  const name = gl.getParameter(gl.RENDERER);
  const more = /webkit/i.test(name) && gl.getExtension('WEBGL_debug_renderer_info');
  return more ? gl.getParameter(more.UNMASKED_RENDERER_WEBGL) : name;
}

let seen;
export function draws() {
  if (seen !== undefined) return seen;
  seen = true;
  const [test, page] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 8, height: 8 }));
  const gl = test.getContext('webgl2', { failIfMajorPerformanceCaveat: true }), g = page.getContext('2d');
  if (!gl || !g || BY_HAND.test(drawnBy(gl))) return (seen = false);
  // Blue on the left the ordinary way, green on the right in 3D
  gl.clearColor(0.2, 0.6, 0.2, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  g.fillStyle = '#3264c8';
  g.fillRect(0, 0, 4, 8);
  g.drawImage(test, 4, 0, 4, 8);
  const { data } = g.getImageData(0, 4, 8, 1);
  const near = (x, ...want) => want.every((v, i) => Math.abs(v - data[x * 4 + i]) < 24);
  // A browser that scrambles what pages read back can't answer, so take its word for it
  seen = near(6, 51, 153, 51) || !near(1, 50, 100, 200);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return seen;
}
