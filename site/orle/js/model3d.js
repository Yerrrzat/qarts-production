/* ÖRLE: настоящие 3D-модели героев. Файл m/<герой>.bin: заголовок, нормали, развёртка, вершины, треугольники, картинка WebP.
   Нет модели в списке — экран показывает прежний рисунок. Новую модель: положить файл в m/ и дописать имя сюда. */
(function () {
  const HAVE = new Set(['y_arlan']), files = {};
  const key = (u) => { const m = /a\/([cty]_\w+)\.webp$/.exec(u || ''); return m && HAVE.has(m[1]) ? m[1] : ''; };
  const get = (k) => files[k] || (files[k] = fetch('m/' + k + '.bin').then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(async (b) => {
    const h = new DataView(b), n = h.getUint32(4, true), t = h.getUint32(8, true), z = h.getUint32(12, true), f = (o) => [0, 1, 2].map((i) => h.getFloat32(o + i * 4, true)); if (h.getUint32(0, true) !== 0x334c524f) throw Error('format');
    let o = 40; const nor = new Int8Array(b, o, n * 4); o += n * 4; const uv = new Uint16Array(b, o, n * 2); o += n * 4; const pos = new Uint16Array(b, o, n * 3); o += n * 6; const ix = new Uint16Array(b, o, t); o += t * 2;
    const url = URL.createObjectURL(new Blob([new Uint8Array(b, o, z)], { type: 'image/webp' })), im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url); return { nor, uv, pos, ix, lo: f(16), hi: f(28), im };
  }).catch((e) => { delete files[k]; throw e; }));
  /* t — «живость»: дыхание и лёгкий поворот головы */
  const VS = 'attribute vec3 p;attribute vec3 n;attribute vec2 u;uniform vec3 lo,sz;uniform mat4 M;uniform vec2 R;uniform float t;varying vec2 v;varying vec3 N;void main(){vec3 q=lo+p*sz;float y=p.y;float a=smoothstep(.74,.86,y)*sin(t*.7)*.22+smoothstep(.3,.8,y)*sin(t*.45)*.03;float c=cos(a),s=sin(a);q.xz=vec2(c*q.x+s*q.z,c*q.z-s*q.x);vec3 m=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x);float b=smoothstep(.45,.6,y)*(1.-smoothstep(.72,.82,y))*sin(t*1.9)*.012;q.xz*=1.+b;q.y+=smoothstep(.3,.7,y)*sin(t*1.9)*.003;v=u;N=vec3(R.x*m.x+R.y*m.z,m.y,R.x*m.z-R.y*m.x);gl_Position=M*vec4(q,1.);}';
  const FS = 'precision mediump float;uniform sampler2D T;varying vec2 v;varying vec3 N;void main(){vec3 n=normalize(N),c=texture2D(T,v).rgb;float k=max(dot(n,normalize(vec3(.45,.6,.75))),0.),h=.5+.5*n.y,r=pow(1.-max(n.z,0.),2.5);vec3 o=c*(.66+.2*h+.5*k)+vec3(1.,.9,.68)*r*.14;gl_FragColor=vec4(min(o,1.),1.);}';
  function Renderer(g) {
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); ['p', 'n', 'u'].forEach((a, i) => g.bindAttribLocation(P, i, a)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null;
    const U = {}; ['lo', 'sz', 'M', 'R', 't', 'T'].forEach((x) => { U[x] = g.getUniformLocation(P, x); }); const up = {};
    const buf = (t, d) => { const b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); return b; };
    return {
      load: (k) => get(k).then((d) => { if (up[k] || g.isContextLost()) return; const m = { n: buf(g.ARRAY_BUFFER, d.nor), u: buf(g.ARRAY_BUFFER, d.uv), p: buf(g.ARRAY_BUFFER, d.pos), i: buf(g.ELEMENT_ARRAY_BUFFER, d.ix), c: d.ix.length, lo: d.lo, sz: d.hi.map((x, i) => x - d.lo[i]), t: g.createTexture() };
        g.bindTexture(g.TEXTURE_2D, m.t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, d.im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); up[k] = m; }),
      ready: (k) => !!up[k],
      /* yaw и pitch в градусах; fill — доля высоты холста, foot — где стоят ноги (0 — низ) */
      draw(k, yaw, pitch, t, fill, foot) { const m = up[k]; if (!m) return false; const W = g.drawingBufferWidth, H = g.drawingBufferHeight, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), f = 1 / Math.tan(.22), A = W / H, z = m.sz[1] * f / 2 / fill, mid = m.lo[1] + m.sz[1] / 2, n = z * .3, r = z * 2, a = -(r + n) / (r - n), b = -2 * r * n / (r - n), dy = -(1 - fill - 2 * foot);
        const X = [cy, sp * sy, -cp * sy], Y = [0, cp, sp], Z = [sy, -sp * cy, cp * cy], M = new Float32Array(16); [X, Y, Z].forEach((c, i) => { M[i * 4] = f / A * c[0]; M[i * 4 + 1] = f * c[1] - dy * c[2]; M[i * 4 + 2] = a * c[2]; M[i * 4 + 3] = -c[2]; }); M[12] = -f / A * Y[0] * mid; M[13] = -(f * Y[1] - dy * Y[2]) * mid + dy * z; M[14] = -a * Y[2] * mid - a * z + b; M[15] = Y[2] * mid + z;
        g.useProgram(P); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.disable(g.CULL_FACE); const at = (i, b, s, ty, st) => { g.bindBuffer(g.ARRAY_BUFFER, b); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, ty, true, st, 0); }; at(0, m.p, 3, g.UNSIGNED_SHORT, 6); at(1, m.n, 3, g.BYTE, 4); at(2, m.u, 2, g.UNSIGNED_SHORT, 4);
        g.uniform3fv(U.lo, m.lo); g.uniform3fv(U.sz, m.sz); g.uniformMatrix4fv(U.M, false, M); g.uniform2f(U.R, cy, sy); g.uniform1f(U.t, t); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, m.t); g.uniform1i(U.T, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.i); g.drawElements(g.TRIANGLES, m.c, g.UNSIGNED_SHORT, 0); g.disableVertexAttribArray(1); g.disableVertexAttribArray(2); return true; }
    };
  }
  /* для экранов с обычным холстом: рисуем в сторонке и переносим картинку */
  let off = null;
  function paint(ctx, u, w, h, yaw, t, fill, foot) { const k = key(u); if (!k || off === 0) return false; if (!off) { const c = document.createElement('canvas'), g = c.getContext('webgl', { alpha: true, antialias: true }), r = g && Renderer(g); if (!r) { off = 0; return false; } off = { c, g, r, ask: {} }; }
    if (off.g.isContextLost()) { off = null; return false; } if (!off.r.ready(k)) { if (!off.ask[k]) { off.ask[k] = 1; off.r.load(k).catch(() => {}); } return false; } const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (off.c.width !== W || off.c.height !== H) { off.c.width = W; off.c.height = H; } off.g.viewport(0, 0, W, H); off.g.clearColor(0, 0, 0, 0); off.g.clear(off.g.COLOR_BUFFER_BIT | off.g.DEPTH_BUFFER_BIT); off.r.draw(k, yaw, 0, t, fill, foot); ctx.drawImage(off.c, 0, 0, w, h); return true; }
  window.OrleModel = { key, Renderer, paint };
})();
