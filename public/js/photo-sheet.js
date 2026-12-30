// Loaded on the first pull. The figure itself remains the hit target, carries
// the live season and keeps the page in place while the paper flexes.
// If there's no GPU the same perspective and motion work on the figure alone.
function print(fig, w, h) {
  const img = fig.querySelector('picture img');
  const ink = fig.querySelector('.autograph');
  if (!img.naturalWidth || !ink.naturalWidth) return;
  const page = getComputedStyle(fig);
  const pad = parseFloat(page.paddingLeft);
  const photo = getComputedStyle(img);
  const signature = getComputedStyle(ink);
  const dpr = Math.min(3, Math.max(2, devicePixelRatio));
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  if (!g) return;
  g.scale(c.width / w, c.height / h);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.save();
  const width = parseFloat(photo.width), height = parseFloat(photo.height);
  g.beginPath();
  g.roundRect(pad, pad, width, height, parseFloat(photo.borderRadius));
  g.clip();
  g.drawImage(img, pad, pad, width, height);
  g.restore();
  const sw = parseFloat(signature.width), sh = parseFloat(signature.height);
  g.translate(parseFloat(signature.left) + sw / 2, parseFloat(signature.top) + sh / 2);
  const m = new DOMMatrix(signature.transform);
  g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = Number(signature.opacity);
  g.drawImage(ink, -sw / 2, -sh / 2, sw, sh);
  return c;
}

export function sheet(fig, w, h, onLost) {
  const texture = print(fig, w, h);
  if (!texture) return;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, depth: false, antialias: devicePixelRatio < 2 });
  if (!gl) return;
  const leave = () => {
    canvas.remove();
    fig.classList.remove('meshed');
    fig.style.boxShadow = '';
  };
  const lost = () => { leave(); onLost(); };
  const stop = () => {
    canvas.removeEventListener('webglcontextlost', lost);
    leave();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  const program = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\n' + source);
    gl.compileShader(s);
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER, `
    in vec3 pos;
    in vec2 uv;
    in vec2 slope;
    uniform vec3 angles;
    uniform bool shadow;
    uniform vec2 extent;
    out vec2 point;
    out vec3 normal;
    void main() {
      if (shadow) {
        vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
        point = p * extent;
        gl_Position = vec4(p, 0., 1.);
      } else {
        point = uv;
        // Rotate the local normal through the same angles as the paper.
        vec3 c = cos(angles), s = sin(angles);
        vec3 n = vec3(-slope, 1.);
        n.xy = mat2(c.x, s.x, -s.x, c.x) * n.xy;
        n.yz = mat2(c.y, s.y, -s.y, c.y) * n.yz;
        n.xz = mat2(c.z, -s.z, s.z, c.z) * n.xz;
        normal = n;
        gl_Position = vec4(pos.xy * pos.z, 0., pos.z);
      }
    }`);
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform sampler2D picture;
    uniform sampler2D season;
    uniform bool dressed;
    uniform vec2 size;
    uniform float tilt;
    uniform bool shadow;
    uniform vec4 side[4];
    uniform vec4 corner;
    uniform float gap;
    uniform float transfer;
    uniform float margin;
    in vec2 point;
    in vec3 normal;
    out vec4 color;

    void main() {
      if (shadow) {
        // A blurred rectangle is the product of four soft edges. Follow
        // each edge's bow and let the raised corners cast softer shadows.
        vec3 p = vec3(point, 1.);
        vec4 d = vec4(dot(side[0].xyz, p), dot(side[1].xyz, p), dot(side[2].xyz, p), dot(side[3].xyz, p));
        vec2 t = clamp(d.wx / max(vec2(1.), d.wx + d.yz), 0., 1.);
        vec4 sag = vec4(side[0].w, side[1].w, side[2].w, side[3].w);
        d -= sag * 4. * t.xyxy * (1. - t.xyxy);
        float lift = max(0., mix(mix(corner.x, corner.y, t.x), mix(corner.w, corner.z, t.x), t.y));
        float scale = size.x / 272.;
        float down = smoothstep(.86, 1., tilt);
        float contact = (1. - smoothstep(0., size.y * .095, gap)) * smoothstep(.74, 1., t.y);
        float close = max(contact, down);
        float wide = 17. + (tilt * 10. + lift * .14) * scale;
        float sigma = mix(wide, 1.7 * scale + lift * .43, close);
        float drop = mix(14. + tilt * 5., 1.7 * scale + lift * .23, close);
        vec4 offset = vec4(side[0].y, side[1].y, side[2].y, side[3].y) * drop;
        vec4 soft = smoothstep(vec4(-2.22 * sigma), vec4(2.22 * sigma), d - offset);
        float weight = mix(.18 - tilt * .066, .21 + .095 * t.y, close);
        float edge = min(min(d.x, d.y), min(d.z, d.w));
        float rim = .05 * (1. - close) * smoothstep(-1.4, -.6, edge);
        color = vec4(0., 0., 0., transfer * (weight * soft.x * soft.y * soft.z * soft.w + rim));
        return;
      }

      vec2 edge = min(point, 1. - point) * size;
      float r = min(4., size.x * .023);
      float coverage = 1. - smoothstep(r - .35, r + .35, length(max(vec2(0.), r - edge)));
      vec3 image = gl_FrontFacing ? texture(picture, point).rgb : vec3(.985);
      // A large light above and to the left. A broad reflection travels
      // over the stock and weakens over the portrait.
      vec3 n = normalize(normal);
      vec3 light = normalize(vec3(-.4, -1.12, .84));
      vec3 halfway = normalize(light + vec3(0., -.19, 1.));
      float diffuse = clamp(dot(n, light) - light.z, -.65, .33);
      float reflection = pow(max(0., dot(n, halfway)), 15.);
      float face = smoothstep(.2, .49, length((point - vec2(.48, .45)) * vec2(.94, 1.15)));
      float shine = (.027 + .155 * face) * reflection * transfer;
      image = mix(image * (1. + diffuse * (.17 + .40 * face) - .105 * tilt), vec3(1.), shine);
      color = vec4(image * coverage, coverage);
      if (dressed) {
        vec4 wet = texture(season, (point * size + margin) / (size + 2. * margin));
        color = wet + color * (1. - wet.a);
      }
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { stop(); return; }
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  const tilt = gl.getUniformLocation(program, 'tilt');
  const angles = gl.getUniformLocation(program, 'angles');
  const transfer = gl.getUniformLocation(program, 'transfer');
  const corner = gl.getUniformLocation(program, 'corner');
  const dressed = gl.getUniformLocation(program, 'dressed');
  // Keep the coat in its own texture across frames and layout changes.
  let margin = Math.round(w * 0.22);
  const coat = document.createElement('canvas');
  const density = w > 200 ? 1.4 : 2;
  coat.width = Math.round((w + 2 * margin) * density);
  coat.height = Math.round((h + 2 * margin) * density);
  const g = coat.getContext('2d');
  gl.uniform1i(gl.getUniformLocation(program, 'season'), 1);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, coat.width, coat.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  let coated, previous = null;
  const read = () => new Uint32Array(g.getImageData(0, 0, coat.width, coat.height).data.buffer);
  function dress(check) {
    const layer = fig.querySelector('.season');
    if (!layer) {
      gl.uniform1i(dressed, 0);
      previous = null;
      const changed = coated;
      coated = false;
      return changed;
    }
    // On the first check at rest the canvas still holds the last upload.
    if (check && coated) previous ??= read();
    const pad = -parseFloat(layer.style.left);
    const scale = layer.width / parseFloat(layer.style.width);
    // The season canvas may still be at the old size just after rotation.
    const ratio = (parseFloat(layer.style.height) - pad * 2) / h;
    const from = (pad - margin * ratio) * scale;
    g.clearRect(0, 0, coat.width, coat.height);
    g.drawImage(layer, from, from, (w + 2 * margin) * ratio * scale, (h + 2 * margin) * ratio * scale, 0, 0, coat.width, coat.height);
    // Air can be busy with nothing moving on the print. On the floor
    // compare the cropped pixels before waking the GPU to draw it again.
    if (check) {
      const pixels = read();
      if (previous) {
        let i = 0;
        while (i < pixels.length && pixels[i] === previous[i]) i++;
        if (i === pixels.length) return false;
      }
      previous = pixels;
    } else {
      previous = null;
    }
    coated = true;
    gl.uniform1i(dressed, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, coat);
    return true;
  }
  function refresh(b, translation) {
    if (gl.isContextLost()) return false;
    return !dress(true) || draw(b, translation, 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [name, offset] of [['pos', 0], ['uv', 12], ['slope', 20]]) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, offset ? 2 : 3, gl.FLOAT, false, 28, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  // Room for the paper to bend and turn, and on a small print for the whole of its shadow
  const nodes = [];
  let width, height, vertices, corners, mids;
  function resize(nextW, nextH) {
    w = nextW;
    h = nextH;
    margin = Math.round(w * 0.22);
    vertices = null;
    nodes.length = 0;
    width = Math.ceil(Math.max(1.6 * w, w + 130));
    height = Math.ceil(Math.max(1.4 * h, h + 150));
    const dpr = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(gl.getUniformLocation(program, 'extent'), width / 2, -height / 2);
    gl.uniform2f(gl.getUniformLocation(program, 'size'), w, h);
    gl.uniform1f(gl.getUniformLocation(program, 'margin'), margin);
    Object.assign(canvas.style, { width: width + 'px', height: height + 'px', left: fig.offsetLeft + (w - width) / 2 + 'px', top: fig.offsetTop + (h - height) / 2 + 'px' });
  }
  resize(w, h);
  canvas.className = 'sheet';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.addEventListener('webglcontextlost', lost);
  const shadow = gl.getUniformLocation(program, 'shadow');
  const sides = gl.getUniformLocation(program, 'side[0]');
  const gap = gl.getUniformLocation(program, 'gap');
  const lines = new Float32Array(16);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  function draw(b, translation, weight, refresh) {
    if (gl.isContextLost()) return;
    const stride = b.cols + 1;
    if (!vertices) {
      const last = b.grid.length - 1;
      corners = [b.grid[0], b.grid[b.cols], b.grid[last], b.grid[last - b.cols]];
      mids = [b.grid[b.cols / 2], b.grid[last / 2 + b.cols / 2], b.grid[last - b.cols / 2], b.grid[last / 2 - b.cols / 2]];
      const indices = [];
      vertices = new Float32Array((b.cols + 3) * (b.rows + 3) * 7);
      // One extra cell on every side carries the transparent overhang.
      for (let y = -1; y <= b.rows + 1; y++) for (let x = -1; x <= b.cols + 1; x++) {
        const u = Math.max(0, Math.min(x, b.cols)), v = Math.max(0, Math.min(y, b.rows));
        const i = nodes.length, j = i + b.cols + 3;
        const k = v * stride + u;
        const p = b.grid[k], dx = (x - u) * margin, dy = (y - v) * margin;
        nodes.push({ p, dx, dy, l: b.grid[u > 0 ? k - 1 : k], r: b.grid[u < b.cols ? k + 1 : k],
          t: b.grid[v > 0 ? k - stride : k], b: b.grid[v < b.rows ? k + stride : k] });
        vertices[7 * i + 3] = p.u + 0.5 + dx / w;
        vertices[7 * i + 4] = p.v + 0.5 + dy / h;
        if (x <= b.cols && y <= b.rows) indices.push(i, j, i + 1, j, j + 1, i + 1);
      }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
      if (!canvas.isConnected) fig.before(canvas);
      fig.classList.add('meshed');
    }
    if (coated === undefined || refresh) dress();
    canvas.style.translate = translation;
    for (let i = 0; i < nodes.length; i++) {
      const q = nodes[i], p = q.p;
      const k = p.depth;
      const depth = k + b.zx * q.dx + b.zy * q.dy;
      vertices[7 * i] = 2 * (k * p.sx + b.xx * q.dx + b.xy * q.dy) / (width * depth);
      vertices[7 * i + 1] = -2 * (k * p.sy + b.yx * q.dx + b.yy * q.dy) / (height * depth);
      vertices[7 * i + 2] = depth;
      vertices[7 * i + 5] = (q.r.z - q.l.z) / (q.r.x - q.l.x + q.r.dx - q.l.dx);
      vertices[7 * i + 6] = (q.b.z - q.t.z) / (q.b.y - q.t.y + q.b.dy - q.t.dy);
    }
    gl.uniform3f(angles, b.a, b.pitch, b.yaw);
    gl.uniform1f(transfer, weight);
    gl.uniform4f(corner, corners[0].z, corners[1].z, corners[2].z, corners[3].z);
    gl.uniform1f(tilt, Math.sin(b.pitch));
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < 4; i++) {
      const a = corners[i], c = corners[(i + 1) % 4];
      const x = a.sy - c.sy, y = c.sx - a.sx;
      const length = Math.hypot(x, y);
      lines[i * 4] = x / length;
      lines[i * 4 + 1] = y / length;
      lines[i * 4 + 2] = -(a.sx * x + a.sy * y) / length;
      lines[i * 4 + 3] = ((mids[i].sx - a.sx) * x + (mids[i].sy - a.sy) * y) / length;
    }
    gl.uniform4fv(sides, lines);
    gl.uniform1f(gap, b.gap);
    gl.uniform1i(shadow, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.uniform1i(shadow, 0);
    gl.drawElements(gl.TRIANGLES, (b.cols + 2) * (b.rows + 2) * 6, gl.UNSIGNED_SHORT, 0);
    return true;
  }
  return { draw, refresh, resize, stop };
}
