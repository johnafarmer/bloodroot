// Carries out what stage/ asks of the graphics card. Nothing here knows what is being drawn.

const [F32, F16, U8N, I8N, I16N, U16N, U32, U16, U8, TENS] = Array(10).keys();
const [SMOOTH, SIZES, REPEAT, COMPARE, SLANT, AROUND] = [1, 2, 4, 8, 16, 32];
const [TEST, WRITE, SAME, OVER, ADD, TIMES, FRONTS, BACKS, BLIND, PUSHED, COVER] = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
const DEPTH = 10;

/** `heap` answers wasm's memory as it is now, `size` the canvas. Answers null when the browser cannot do it. */
export function carrier(canvas, heap) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  // Phones may draw on half floats only. Then the smaller colors of 11 bits become half floats too.
  const all = gl?.getExtension('EXT_color_buffer_float'), half = gl?.getExtension('EXT_color_buffer_half_float');
  if (!all && !half) return null;
  gl.getExtension('OES_texture_float_linear'); gl.getExtension('KHR_parallel_shader_compile');
  const slant = gl.getExtension('EXT_texture_filter_anisotropic'), clock = gl.getExtension('EXT_disjoint_timer_query_webgl2'), side = gl.getExtension('KHR_parallel_shader_compile');
  // Whatever is asked of the card waits for everything it has been told before, so it is asked here, once.
  const slanted = slant && Math.min(8, gl.getParameter(slant.MAX_TEXTURE_MAX_ANISOTROPY_EXT)), most = gl.getParameter(gl.MAX_SAMPLES), SPARE = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) - 1;
  const names = [], programs = new Map(), buffers = new Map(), meshes = new Map(), pictures = new Map(), targets = new Map(), making = new Set(), unsure = [], problems = [];
  const text = (at, long) => new TextDecoder().decode(new Uint8Array(heap(), at >>> 0, long).slice());
  const ints = (at, long) => new Uint32Array(heap(), at >>> 0, long);

  // Kinds of numbers in a vertex: how the card names them, whether they are stretched to 0..1, and whether a program gets them whole.
  const KINDS = { [F32]: [gl.FLOAT, 0, 0], [F16]: [gl.HALF_FLOAT, 0, 0], [U8N]: [gl.UNSIGNED_BYTE, 1, 0], [I8N]: [gl.BYTE, 1, 0], [I16N]: [gl.SHORT, 1, 0], [U16N]: [gl.UNSIGNED_SHORT, 1, 0],
    [U32]: [gl.UNSIGNED_INT, 0, 1], [U16]: [gl.UNSIGNED_SHORT, 0, 1], [U8]: [gl.UNSIGNED_BYTE, 0, 1], [TENS]: [gl.INT_2_10_10_10_REV, 1, 0] };
  const POINTS = [[gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE], [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], all ? [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV] : [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
    [gl.R8, gl.RED, gl.UNSIGNED_BYTE], [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], [gl.R16F, gl.RED, gl.HALF_FLOAT], [gl.RG16F, gl.RG, gl.HALF_FLOAT], [gl.R32F, gl.RED, gl.FLOAT], [gl.RGBA32F, gl.RGBA, gl.FLOAT],
    [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT], [gl.RG32F, gl.RG, gl.FLOAT], [gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT]];
  const ROLES = [gl.ARRAY_BUFFER, gl.ELEMENT_ARRAY_BUFFER, gl.UNIFORM_BUFFER];

  function shader(kind, source) { const it = gl.createShader(kind); gl.shaderSource(it, source); gl.compileShader(it); return it; }
  function buffer(id, kind, data) {
    const old = buffers.get(id), it = old?.it ?? gl.createBuffer(), role = ROLES[kind];
    gl.bindVertexArray(null); state.mesh = null; gl.bindBuffer(role, it); gl.bufferData(role, data, typeof data === 'number' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    buffers.set(id, { it, role });
  }
  /** Points one part of a vertex at its numbers, `from` things in. */
  function point([place, id, many, kind, stride, at], from) {
    const [type, normal, whole] = KINDS[kind], spot = place & 65535, skip = at + from * stride;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.get(id).it);
    if (whole) gl.vertexAttribIPointer(spot, many, type, stride, skip); else gl.vertexAttribPointer(spot, many, type, !!normal, stride, skip);
  }
  function hold(p) { gl.activeTexture(gl.TEXTURE0 + SPARE); gl.bindTexture(p.role, p.it); }
  function attach(as, id, layer, size) {
    const p = pictures.get(id);
    if (p.role === gl.TEXTURE_2D_ARRAY) gl.framebufferTextureLayer(gl.FRAMEBUFFER, as, p.it, size, layer); else gl.framebufferTexture2D(gl.FRAMEBUFFER, as, p.role, p.it, size);
    return [Math.max(1, p.width >> size), Math.max(1, p.height >> size)];
  }
  function drop(id) { const t = targets.get(id); if (t) { gl.deleteFramebuffer(t.it); t.own?.forEach((b) => gl.deleteRenderbuffer(b)); } targets.delete(id); }

  /** Asked on first use or when everybody waits, so all programs can be made side by side. */
  function settle(p) {
    if (p.ready) return p.fine;
    p.ready = true; making.delete(p);
    if (!(p.fine = gl.getProgramParameter(p.it, gl.LINK_STATUS))) {
      const says = p.parts.map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p.it);
      // `ERROR: 3:12` is line 12 of piece 3.
      const lines = [...says.matchAll(/ERROR: (\d+):(\d+): ([^\n]*)/g)].map(([, n, line, what]) => ({ program: p.name, piece: names[n], line: +line, what }));
      problems.push(...(lines.length ? lines : [{ program: p.name, piece: '', line: 0, what: says }]));
      console.error(problems.slice(-Math.max(1, lines.length)).map((l) => `${l.program}: ${l.piece}:${l.line}: ${l.what}`).join('\n'));
      return false;
    }
    gl.useProgram(p.it); state.program = p;
    for (let i = gl.getProgramParameter(p.it, gl.ACTIVE_UNIFORMS); i--;) {
      const { name } = gl.getActiveUniform(p.it, i), [, place] = name.match(/^t(\d+)_/) ?? [];
      if (place) gl.uniform1i(gl.getUniformLocation(p.it, name), +place);
    }
    for (let i = gl.getProgramParameter(p.it, gl.ACTIVE_UNIFORM_BLOCKS); i--;) gl.uniformBlockBinding(p.it, i, +(gl.getActiveUniformBlockName(p.it, i).match(/^B(\d+)_/)?.[1] ?? 0));
    p.push = gl.getUniformLocation(p.it, 'push');
    p.parts.forEach((s) => gl.deleteShader(s));
    return true;
  }

  // One mark at the end of every list, to know which of them the card has finished.
  const line = [];
  function behind() { while (line.length && gl.clientWaitSync(line[0], gl.SYNC_FLUSH_COMMANDS_BIT, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(line.shift()); return line.length; }
  const state = { how: -1, program: null, mesh: null, target: null, end: null, drawn: 0, corners: 0 };
  function how(h) {
    const was = state.how, now = state.how = h, off = was ^ now, all = was === -1;
    const flip = (bit, what) => { if (all || off & bit) gl[now & bit ? 'enable' : 'disable'](what); };
    if (all || off & (TEST | WRITE | SAME)) { gl[now & (TEST | WRITE) ? 'enable' : 'disable'](gl.DEPTH_TEST); gl.depthFunc(now & SAME ? gl.EQUAL : now & TEST ? gl.LEQUAL : gl.ALWAYS); gl.depthMask(!!(now & WRITE)); }
    if (all || off & (OVER | ADD | TIMES)) {
      if (now & (OVER | ADD | TIMES)) { gl.enable(gl.BLEND); gl.blendFuncSeparate(now & TIMES ? gl.ZERO : gl.ONE, now & TIMES ? gl.SRC_COLOR : now & ADD ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); } else gl.disable(gl.BLEND);
    }
    if (all || off & (FRONTS | BACKS)) { if (now & (FRONTS | BACKS)) { gl.enable(gl.CULL_FACE); gl.cullFace(now & FRONTS ? gl.BACK : gl.FRONT); } else gl.disable(gl.CULL_FACE); }
    if (all || off & BLIND) { const c = !(now & BLIND); gl.colorMask(c, c, c, c); }
    flip(PUSHED, gl.POLYGON_OFFSET_FILL); if (now & PUSHED) gl.polygonOffset(1.5, 2);
    flip(COVER, gl.SAMPLE_ALPHA_TO_COVERAGE);
  }

  // How long the card took for each numbered part, when somebody measures. Answers come some frames later.
  const times = { on: false, open: null, waiting: [], done: [] };
  function time(n) {
    if (!times.on || !clock) return;
    if (times.open) gl.endQuery(clock.TIME_ELAPSED_EXT);
    times.open = null;
    if (n) { const q = gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT, q); times.waiting.push([n, q]); times.open = q; }
    while (times.waiting.length && times.waiting[0][1] !== times.open && gl.getQueryParameter(times.waiting[0][1], gl.QUERY_RESULT_AVAILABLE)) {
      const [m, q] = times.waiting.shift();
      if (!gl.getParameter(clock.GPU_DISJOINT_EXT)) times.done.push([m, gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6]);
      gl.deleteQuery(q);
    }
  }

  function run(at, long) {
    const u = ints(at, long), f = new Float32Array(heap(), at >>> 0, long);
    let i = 0;
    while (i < long) {
      switch (u[i]) {
        case 1: { // pass
          const t = state.target = targets.get(u[i + 1]) ?? null, empty = u[i + 2];
          gl.bindFramebuffer(gl.FRAMEBUFFER, t?.it ?? null); gl.viewport(0, 0, t?.width ?? canvas.width, t?.height ?? canvas.height); gl.depthRange(0, 1);
          state.how = -1;
          if (empty) {
            gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
            gl.clear((empty & 1 ? gl.COLOR_BUFFER_BIT : 0) | (empty & 2 ? gl.DEPTH_BUFFER_BIT : 0));
          }
          i += 3; break;
        }
        case 2: gl.viewport(u[i + 1], u[i + 2], u[i + 3], u[i + 4]); i += 5; break;
        case 3: how(u[i + 1]); i += 2; break;
        case 4: { const p = pictures.get(u[i + 2]); gl.activeTexture(gl.TEXTURE0 + u[i + 1]); gl.bindTexture(p.role, p.it); i += 3; break; }
        case 5: { // draw
          const p = programs.get(u[i + 1]), m = meshes.get(u[i + 2]), first = u[i + 3], count = u[i + 4], from = u[i + 5], many = u[i + 6], n = u[i + 7];
          if (settle(p)) {
            if (state.program !== p) { gl.useProgram(p.it); state.program = p; }
            if (state.mesh !== m) { gl.bindVertexArray(m.it); state.mesh = m; }
            if (m.from !== from && m.each.length) { m.from = from; for (const part of m.each) point(part, from); }
            if (n && p.push) gl.uniform4fv(p.push, f, i + 8, n);
            if (m.faces) { if (many) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, many); else gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4); }
            else if (many) gl.drawArraysInstanced(gl.TRIANGLES, first, count, many); else gl.drawArrays(gl.TRIANGLES, first, count);
            p.warm = true; state.drawn++; state.corners += count * (many || 1);
          }
          i += 8 + n; break;
        }
        case 6: { // fill
          const b = buffers.get(u[i + 1]), n = u[i + 3];
          gl.bindBuffer(b.role === gl.ELEMENT_ARRAY_BUFFER ? gl.COPY_WRITE_BUFFER : b.role, b.it); gl.bufferSubData(b.role === gl.ELEMENT_ARRAY_BUFFER ? gl.COPY_WRITE_BUFFER : b.role, u[i + 2], u, i + 4, n);
          i += 4 + n; break;
        }
        case 7: { // settle
          const a = targets.get(u[i + 1]), b = targets.get(u[i + 2]), what = u[i + 3];
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.it); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.it);
          // What nobody asks for need not be written to memory at all.
          if (!(what & 2)) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
          for (let c = 0; c < (what & 1 ? a.colors : 0); c++) {
            gl.readBuffer(gl.COLOR_ATTACHMENT0 + c); gl.drawBuffers(Array.from({ length: a.colors }, (_, k) => (k === c ? gl.COLOR_ATTACHMENT0 + k : gl.NONE)));
            gl.blitFramebuffer(0, 0, a.width, a.height, 0, 0, b.width, b.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
          }
          if (what & 1) gl.drawBuffers(Array.from({ length: b.colors }, (_, k) => gl.COLOR_ATTACHMENT0 + k));
          if (what & 2) gl.blitFramebuffer(0, 0, a.width, a.height, 0, 0, b.width, b.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
          gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT, ...Array.from({ length: a.colors }, (_, k) => gl.COLOR_ATTACHMENT0 + k)]);
          gl.bindFramebuffer(gl.FRAMEBUFFER, state.target?.it ?? null);
          i += 4; break;
        }
        case 8: { const p = pictures.get(u[i + 1]); hold(p); gl.generateMipmap(p.role); i += 2; break; }
        case 9: time(u[i + 1]); i += 2; break;
        case 10: gl.bindBufferBase(gl.UNIFORM_BUFFER, u[i + 1], buffers.get(u[i + 2]).it); i += 3; break;
        case 11: gl.depthRange(f[i + 1], f[i + 2]); i += 3; break;
        default: throw new Error(`No command ${u[i]} at ${i}.`);
      }
    }
    behind();
    const end = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (end) line.push(end);
    gl.flush();
  }

  const hands = {
    card_piece: (number, at, long) => { names[number] = text(at, long); },
    card_program(id, at, long, va, vl, fa, fl) {
      const it = gl.createProgram(), parts = [shader(gl.VERTEX_SHADER, text(va, vl)), shader(gl.FRAGMENT_SHADER, text(fa, fl))];
      parts.forEach((s) => gl.attachShader(it, s)); gl.linkProgram(it);
      const p = { it, parts, name: text(at, long), ready: false, fine: false };
      programs.set(id, p); making.add(p);
    },
    card_making() {
      if (gl.isContextLost()) return 1;
      for (const p of making) if (!side || gl.getProgramParameter(p.it, side.COMPLETION_STATUS_KHR)) settle(p);
      return making.size;
    },
    /** How much is still being made: programs, and then whatever the card has been told to draw. */
    card_waiting() {
      const many = hands.card_making(); if (many) return many;
      if (!state.end) { state.end = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return 1; }
      if (gl.clientWaitSync(state.end, gl.SYNC_FLUSH_COMMANDS_BIT, 0) === gl.TIMEOUT_EXPIRED) return 1;
      gl.deleteSync(state.end); state.end = null;
      for (const id of unsure.splice(0)) {
        const t = targets.get(id); if (!t) continue;
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.it);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) problems.push({ program: `target ${id}`, piece: '', line: 0, what: 'cannot be drawn on' });
        gl.bindFramebuffer(gl.FRAMEBUFFER, state.target?.it ?? null);
      }
      return 0;
    },
    card_behind: behind,
    card_ready(id) {
      const p = programs.get(id);
      return p && !gl.isContextLost() && (p.ready || !side || gl.getProgramParameter(p.it, side.COMPLETION_STATUS_KHR)) && settle(p) ? 1 : 0;
    },
    card_buffer: (id, kind, at, long) => buffer(id, kind, ints(at, long)),
    card_buffer_floats: (id, kind, at, long) => buffer(id, kind, ints(at, long)),
    card_room: (id, kind, bytes) => buffer(id, kind, bytes),
    card_mesh(id, at, long, faces) {
      const u = ints(at, long).slice(), each = [];
      // How a mesh lies can be said before its numbers are there.
      for (let i = 0; i < long; i += 6) if (!buffers.has(u[i + 1])) buffer(u[i + 1], 0, 4096);
      if (faces && !buffers.has(faces)) buffer(faces, 1, 4096);
      const it = gl.createVertexArray();
      if (meshes.has(id)) gl.deleteVertexArray(meshes.get(id).it);
      gl.bindVertexArray(it); state.mesh = null;
      for (let i = 0; i < long; i += 6) {
        const part = [...u.subarray(i, i + 6)], place = part[0] & 65535;
        gl.enableVertexAttribArray(place); point(part, 0);
        if (part[0] >= 65536) { gl.vertexAttribDivisor(place, 1); each.push(part); }
      }
      if (faces) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.get(faces).it);
      gl.bindVertexArray(null);
      meshes.set(id, { it, each, faces, from: 0 });
    },
    card_picture(id, kind, how, width, height, layers, sizes) {
      const old = pictures.get(id), role = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, p = { it: gl.createTexture(), role, kind, width, height, layers }, set = (k, v) => gl.texParameteri(role, k, v);
      if (old) gl.deleteTexture(old.it);
      pictures.set(id, p); hold(p);
      const deep = how & SIZES ? sizes || Math.floor(Math.log2(Math.max(width, height))) + 1 : 1;
      if (layers) gl.texStorage3D(role, deep, POINTS[kind][0], width, height, layers); else gl.texStorage2D(role, deep, POINTS[kind][0], width, height);
      set(gl.TEXTURE_MIN_FILTER, how & SMOOTH ? (how & SIZES ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR) : how & SIZES ? gl.NEAREST_MIPMAP_NEAREST : gl.NEAREST); set(gl.TEXTURE_MAG_FILTER, how & SMOOTH ? gl.LINEAR : gl.NEAREST);
      set(gl.TEXTURE_WRAP_S, how & (REPEAT | AROUND) ? gl.REPEAT : gl.CLAMP_TO_EDGE); set(gl.TEXTURE_WRAP_T, how & REPEAT ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      if (how & COMPARE) set(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      if (how & SLANT && slant) gl.texParameterf(role, slant.TEXTURE_MAX_ANISOTROPY_EXT, slanted);
    },
    card_texels(id, size, layer, width, height, at, long) {
      const p = pictures.get(id), [, format, type] = POINTS[p.kind], View = { [gl.UNSIGNED_BYTE]: Uint8Array, [gl.HALF_FLOAT]: Uint16Array, [gl.FLOAT]: Float32Array }[type] ?? Uint32Array;
      const data = new View(heap(), at >>> 0, long * 4 / View.BYTES_PER_ELEMENT);
      hold(p); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (p.layers) gl.texSubImage3D(p.role, size, 0, 0, layer, width, height, 1, format, type, data); else gl.texSubImage2D(p.role, size, 0, 0, width, height, format, type, data);
    },
    card_target(id, at, long, dat, dlong) {
      const c = [...ints(at, long)], d = [...ints(dat, dlong)], it = gl.createFramebuffer(), colors = c.length / 3, fresh = !targets.has(id);
      drop(id); gl.bindFramebuffer(gl.FRAMEBUFFER, it);
      let size;
      for (let i = 0; i < colors; i++) size = attach(gl.COLOR_ATTACHMENT0 + i, c[i * 3], c[i * 3 + 1], c[i * 3 + 2]);
      if (d[0]) size = attach(gl.DEPTH_ATTACHMENT, d[0], d[1], d[2]) ?? size;
      gl.drawBuffers(colors ? Array.from({ length: colors }, (_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]);
      if (!colors) gl.readBuffer(gl.NONE);
      // Asked once, and when the card has nothing to do: the answer waits for everything that is still being drawn.
      if (fresh) unsure.push(id);
      targets.set(id, { it, width: size[0], height: size[1], colors });
      gl.bindFramebuffer(gl.FRAMEBUFFER, state.target?.it ?? null);
    },
    card_smooth(id, width, height, at, long, depth, times) {
      const kinds = [...ints(at, long)], it = gl.createFramebuffer(), own = [];
      drop(id); gl.bindFramebuffer(gl.FRAMEBUFFER, it);
      for (const [as, kind] of [...kinds.map((k, i) => [gl.COLOR_ATTACHMENT0 + i, k]), ...(depth ? [[gl.DEPTH_ATTACHMENT, DEPTH]] : [])]) {
        const b = gl.createRenderbuffer(); own.push(b); gl.bindRenderbuffer(gl.RENDERBUFFER, b);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, times > 1 ? Math.min(times, most) : 0, POINTS[kind][0], width, height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, as, gl.RENDERBUFFER, b);
      }
      gl.drawBuffers(kinds.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
      targets.set(id, { it, own, width, height, colors: kinds.length });
      gl.bindFramebuffer(gl.FRAMEBUFFER, state.target?.it ?? null);
    },
    card_forget(id, what) {
      const [all, end] = [[meshes, 'deleteVertexArray'], [pictures, 'deleteTexture'], [targets, null], [buffers, 'deleteBuffer'], [programs, 'deleteProgram']][what];
      if (what === 2) return drop(id);
      const it = all.get(id); if (it) gl[end](it.it); all.delete(id);
    },
    card_run: run,
  };
  /** Frees everything there is on the card, for whoever begins anew on the same canvas. */
  function wipe() {
    for (const id of [...targets.keys()]) drop(id);
    for (const [all, what] of [[meshes, 0], [pictures, 1], [buffers, 3], [programs, 4]]) for (const id of [...all.keys()]) hands.card_forget(id, what);
    making.clear(); Object.assign(state, { how: -1, program: null, mesh: null, target: null });
  }
  /** The programs nobody has drawn with yet. A browser finishes making one only then, and the picture it happens in comes late. */
  const cold = () => [...programs.values()].filter((p) => !p.warm).map((p) => p.name);
  return { gl, hands, problems, times, state, wipe, cold };
}
