// 3D-мир квеста «Путь к себе»: архипелаг и орёл ÖRLE на чистом WebGL, без библиотек.
// Рельефные острова (пляж, трава, скалы), мягкий свет с тональной компрессией, тени от солнца,
// прозрачная вода с пеной у берега, небо с солнцем, облака, птицы и лодки.
// Для каждого возраста — свой мир: 7–10 «Остров открытий», 11–14 «Архипелаг приключений»,
// 15–18 «Экспедиция Будущее» (закат, станции), родители — «Остров родителя» (тихое утро).
// API: World3D.create(canvas, { palette, count, names }) → { goTo(i), complete(i), overview(on), destroy() }
window.World3D = (() => {
  /* ---------- математика ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a, fb = [0, 1, 0]) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : fb; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const fract = x => x - Math.floor(x);
  const h2 = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); n += a; f *= 2.03; a *= .5; } return s / n; };
  const rngOf = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const segDist = (p, a, b) => { const abx = b[0] - a[0], abz = b[1] - a[1], t = clamp(((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / (abx * abx + abz * abz || 1)); return Math.hypot(p[0] - a[0] - abx * t, p[1] - a[1] - abz * t); };

  // матрицы 4×4 по столбцам
  const M = {
    mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    of: (...ms) => ms.reduce((a, b) => M.mul(a, b)),
    I: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    T: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    S: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    Rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    Ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    Rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), r = 1 / (n - fa); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) * r, -1, 0, 0, 2 * fa * n * r, 0]; },
    ortho: (l, r, b, t, n, f) => [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1],
    look(e, c, u) {
      const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
    },
    xf: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]],
  };

  /* ---------- цвета: [r,g,b,a]; a>0 — свечение, a<0 — двусторонняя тонкая поверхность (листья, ткань, перья) ---------- */
  const hexc = (h, e = 0) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, e];
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), a[3] || 0];
  const shd = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3] || 0];
  const lit = (c, e) => [c[0], c[1], c[2], e];
  const colAt = (col, p, n, u, v) => (typeof col === 'function' ? col(p, n, u, v) : col);

  /* ---------- геометрия ---------- */
  class Geo {
    constructor() { this.p = []; this.n = []; this.c = []; }
    vtx(p, n, c) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2], c.length > 3 ? c[3] : 0); }
    tri(a, b, c, col, out) {
      let n = norm(cross(sub(b, a), sub(c, a)));
      if (out && dot(n, out) < 0) n = mulS(n, -1);
      this.vtx(a, n, col); this.vtx(b, n, col); this.vtx(c, n, col); return this;
    }
    quad(a, b, c, d, col, out) { this.tri(a, b, c, col, out); this.tri(a, c, d, col, out); return this; }
    grid(G, flat, two) {
      const fix = c => (two && !(c[3] > 0) ? [c[0], c[1], c[2], -1] : c);
      const emit = (a, b, c) => {
        if (flat) {
          let n = norm(cross(sub(b.p, a.p), sub(c.p, a.p)));
          if (dot(n, add(add(a.n, b.n), c.n)) < 0) n = mulS(n, -1);
          const col = fix(a.c); this.vtx(a.p, n, col); this.vtx(b.p, n, col); this.vtx(c.p, n, col);
        } else { this.vtx(a.p, a.n, fix(a.c)); this.vtx(b.p, b.n, fix(b.c)); this.vtx(c.p, c.n, fix(c.c)); }
      };
      for (let j = 0; j < G.length - 1; j++) for (let i = 0; i < G[j].length - 1; i++) {
        const a = G[j][i], b = G[j][i + 1], c = G[j + 1][i + 1], d = G[j + 1][i];
        emit(a, b, c); emit(a, c, d);
      }
      return this;
    }
    // эллипсоид; basis — свои оси (для перьев, радужки), jit — неровность (камни, кроны)
    ellipsoid(c, r, col, o = {}) {
      const nu = o.nu || 14, nv = o.nv || 10, t0 = o.t0 || 0, t1 = o.t1 == null ? Math.PI : o.t1;
      const [e1, e2, e3] = o.basis || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], sd = o.seed || 0;
      const G = [];
      for (let j = 0; j <= nv; j++) {
        const th = t0 + (t1 - t0) * j / nv, row = [];
        for (let i = 0; i <= nu; i++) {
          const ph = i / nu * Math.PI * 2, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
          let k = 1;
          if (o.jit) k += o.jit * (vn(x * 1.9 + y * 2.3 + sd, z * 1.7 - y * 1.3 + sd * 2.1) - .5) * 2;
          let ly = y * r[1] * k;
          if (o.flatBottom != null) ly = Math.max(ly, -o.flatBottom);
          const lx = x * r[0] * k, lz = z * r[2] * k;
          const p = [c[0] + lx * e1[0] + ly * e2[0] + lz * e3[0], c[1] + lx * e1[1] + ly * e2[1] + lz * e3[1], c[2] + lx * e1[2] + ly * e2[2] + lz * e3[2]];
          const a = x / r[0], b = y / r[1], d = z / r[2];
          const n = norm([a * e1[0] + b * e2[0] + d * e3[0], a * e1[1] + b * e2[1] + d * e3[1], a * e1[2] + b * e2[2] + d * e3[2]]);
          row.push({ p, n, c: colAt(col, p, n, i / nu, j / nv) });
        }
        G.push(row);
      }
      return this.grid(G, o.flat, o.two);
    }
    // тело вращения по профилю [[r, y], ...] снизу вверх; повтор точки = острое ребро
    lathe(prof, col, o = {}) {
      const nu = o.nu || 12, at = o.at || [0, 0, 0], sd = o.seed || 0, L = prof.length, G = [];
      const nrm = k => {
        const same = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
        let A = prof[k - 1] || prof[k], Bp = prof[k + 1] || prof[k];
        if (same(prof[k], prof[k + 1])) Bp = prof[k]; if (same(prof[k], prof[k - 1])) A = prof[k];
        let dr = Bp[0] - A[0], dy = Bp[1] - A[1];
        if (Math.abs(dr) + Math.abs(dy) < 1e-9) { dr = 0; dy = 1; }
        const l = Math.hypot(dr, dy); return [dy / l, -dr / l];
      };
      for (let k = 0; k < L; k++) {
        const [r0, y] = prof[k], [nr, ny] = nrm(k), row = [];
        for (let i = 0; i <= nu; i++) {
          const ph = i / nu * Math.PI * 2 + (o.rot || 0), cs = Math.cos(ph), sn = Math.sin(ph);
          const r = o.jit ? r0 * (1 + o.jit * (vn(cs * 1.6 + sd, sn * 1.6 + y * 2.5 + sd) - .5) * 2) : r0;
          const p = [at[0] + r * cs, at[1] + y, at[2] + r * sn], n = norm([nr * cs, ny, nr * sn]);
          row.push({ p, n, c: colAt(col, p, n, i / nu, k / (L - 1)) });
        }
        G.push(row);
      }
      return this.grid(G, o.flat, o.two);
    }
    cyl(x, y, z, r0, r1, h, col, o = {}) { return this.lathe([[0, 0], [r0, 0], [r0, 0], [r1, h], [r1, h], [0, h]], col, Object.assign({ at: [x, y, z] }, o)); }
    // трубка по кривой (Catmull–Rom), радиус — число или функция от t∈[0,1]
    tube(pts, rad, col, o = {}) {
      const ns = o.ns || Math.max(3, (pts.length - 1) * 5), nu = o.nu || 8, S = [];
      const cr = (p0, p1, p2, p3, t) => p1.map((_, i) => .5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t * t * t));
      for (let k = 0; k <= ns; k++) {
        const g = k / ns * (pts.length - 1), s = Math.min(pts.length - 2, Math.floor(g)), t = g - s;
        S.push(cr(pts[Math.max(0, s - 1)], pts[s], pts[s + 1], pts[Math.min(pts.length - 1, s + 2)], t));
      }
      const T = S.map((_, k) => norm(sub(S[Math.min(ns, k + 1)], S[Math.max(0, k - 1)])));
      let N = norm(cross(T[0], Math.abs(T[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
      const G = [];
      for (let k = 0; k <= ns; k++) {
        if (k) N = norm(sub(N, mulS(T[k], dot(N, T[k]))), N);
        const Bv = cross(T[k], N), r = typeof rad === 'function' ? rad(k / ns) : rad, row = [];
        for (let i = 0; i <= nu; i++) {
          const a = i / nu * Math.PI * 2, d = add(mulS(N, Math.cos(a)), mulS(Bv, Math.sin(a))), p = add(S[k], mulS(d, r));
          row.push({ p, n: d, c: colAt(col, p, d, i / nu, k / ns) });
        }
        G.push(row);
      }
      if (o.cap !== false) { const e = S[ns], r = typeof rad === 'function' ? rad(1) : rad; if (r > .004) for (let i = 0; i < nu; i++) this.tri(G[ns][i].p, G[ns][i + 1].p, e, G[ns][i].c, T[ns]); }
      return this.grid(G, o.flat, o.two);
    }
    // параметрическая поверхность P(u,v); нормали считаются численно и разворачиваются от точки ref
    param(nu, nv, P, col, o = {}) {
      const e = 1e-3, G = [];
      for (let j = 0; j <= nv; j++) {
        const v = j / nv, row = [];
        for (let i = 0; i <= nu; i++) {
          const u = i / nu, p = P(u, v);
          const du = sub(P(Math.min(1, u + e), v), P(Math.max(0, u - e), v));
          let vv = v; if (vv < .01) vv = .01; if (vv > .99) vv = .99;
          const dv = sub(P(u, Math.min(1, vv + e)), P(u, Math.max(0, vv - e)));
          let n = norm(cross(du, dv), null);
          if (!n) { const du2 = sub(P(Math.min(1, u + e), vv), P(Math.max(0, u - e), vv)); n = norm(cross(du2, dv)); }
          if (o.ref) { const rp = typeof o.ref === 'function' ? o.ref(u, v) : o.ref; if (dot(n, sub(p, rp)) < 0) n = mulS(n, -1); }
          else if (o.up && dot(n, o.up) < 0) n = mulS(n, -1);
          row.push({ p, n, c: colAt(col, p, n, u, v) });
        }
        G.push(row);
      }
      return this.grid(G, o.flat, o.two);
    }
    // коробка (y — низ)
    box(x, y, z, w, h, d, col) {
      const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], P = (i, j, k) => [X[i], Y[j], Z[k]], c = [x, y + h / 2, z];
      const f = (a, b, cc, dd) => { const m = mulS(add(a, cc), .5), o = sub(m, c); this.quad(a, b, cc, dd, colAt(col, m, norm(o), 0, 0), o); };
      f(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)); f(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0));
      f(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1)); f(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0));
      f(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)); f(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1));
      return this;
    }
    // перенести чужую геометрию с поворотом (Y·X·Z) и масштабом
    put(src, at = [0, 0, 0], rot = [0, 0, 0], s = 1) {
      const S = Array.isArray(s) ? s : [s, s, s], R = M.of(M.Ry(rot[1]), M.Rx(rot[0]), M.Rz(rot[2]));
      const r = v => [R[0] * v[0] + R[4] * v[1] + R[8] * v[2], R[1] * v[0] + R[5] * v[1] + R[9] * v[2], R[2] * v[0] + R[6] * v[1] + R[10] * v[2]];
      for (let k = 0, n = src.p.length / 3; k < n; k++) {
        const p = r([src.p[k * 3] * S[0], src.p[k * 3 + 1] * S[1], src.p[k * 3 + 2] * S[2]]);
        const q = norm(r([src.n[k * 3] / S[0], src.n[k * 3 + 1] / S[1], src.n[k * 3 + 2] / S[2]]));
        this.p.push(p[0] + at[0], p[1] + at[1], p[2] + at[2]); this.n.push(q[0], q[1], q[2]);
        this.c.push(src.c[k * 4], src.c[k * 4 + 1], src.c[k * 4 + 2], src.c[k * 4 + 3]);
      }
      return this;
    }
    part(fn, at, rot, s) { const t = new Geo(); fn(t); return this.put(t, at, rot, s); }
  }

  // перо / лист: основание, направление длины, направление ширины; shape: 'round' | 'point'
  function feather(g, base, dl, ds, L, W, col, o = {}) {
    dl = norm(dl); ds = norm(sub(ds, mulS(dl, dot(ds, dl)))); const dn = cross(ds, dl);
    const bend = o.bend || 0, camber = o.camber == null ? .25 : o.camber, point = o.shape === 'point';
    const wf = v => (point ? Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, .12 + v * .9))), .7) * (1 - v * .15) : Math.sqrt(Math.max(0, 1 - Math.pow(v, 5))) * (.55 + .45 * Math.min(1, v * 3.5)));
    const P = (u, v) => { const w = W * wf(v), x = (u - .5) * 2 * w, k = camber * (1 - Math.pow(2 * u - 1, 2)) * w + bend * v * v * L; return add(add(add(base, mulS(dl, v * L)), mulS(ds, x)), mulS(dn, k)); };
    return g.param(o.nu || 4, o.nv || 7, P, col, { two: true, up: dn });
  }

  /* ---------- шейдеры ---------- */
  const VS = `attribute vec3 p;attribute vec3 n;attribute vec4 c;
uniform mat4 vp,m,lvp;uniform float t,mode;
varying vec3 vN,vW;varying vec4 vC,vL;
void main(){vec4 w=m*vec4(p,1.);
if(mode==1.||mode==3.||mode==4.){w.y+=sin(w.x*.35+t*1.1)*.06+cos(w.z*.42+t*.9)*.06+sin((w.x+w.z)*.8+t*1.7)*.025;}
vW=w.xyz;vN=mat3(m)*n;vC=c;vL=lvp*w;gl_Position=vp*w;}`;
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 eye,sunDir,sunC,skyA,gndA,fogC,zen,hor,deep,shal,foamC,glowC;
uniform float t,mode,dim,fogD,fogK,expo,stars,smOn,smTex,islN;
uniform vec4 isl[28];
uniform sampler2D sm;
varying vec3 vN,vW;varying vec4 vC,vL;
vec3 L(vec3 c){return pow(c,vec3(2.2));}
vec3 tm(vec3 x){x*=expo;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
float unpack(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shadowF(vec3 N){if(smOn<.5)return 1.;vec3 q=vL.xyz/vL.w*.5+.5;
if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
float b=.0007+.0022*(1.-clamp(dot(N,sunDir),0.,1.)),s=0.,o=1.2/smTex;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(q.z-b,unpack(texture2D(sm,q.xy+vec2(float(i),float(j))*o)));
return s/9.;}
vec3 skyCol(vec3 d){float y=max(d.y,0.);vec3 c=mix(L(hor),L(zen),pow(y,.5));float s=max(dot(d,sunDir),0.);
c+=L(sunC)*(pow(s,900.)*7.+pow(s,10.)*.28);return c;}
void main(){
if(mode==2.){vec3 d=normalize(vW-eye);vec3 c=skyCol(d);
if(stars>0.){vec3 g=floor(d*170.);float h=fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453);c+=vec3(step(.9972,h))*smoothstep(.08,.45,d.y)*stars;}
gl_FragColor=vec4(tm(c),1.);return;}
vec3 V=normalize(eye-vW);float dist=length(eye-vW);float fog=1.-exp(-pow(dist*fogD*fogK,1.6));
if(mode==3.){float a=vC.r,s=vC.g;float nz=sin(s*95.+t*1.5)*sin(s*41.-t*1.1+a*6.)*.5+.5;
float al=pow(1.-a,1.5)*(.3+.7*nz)*(.65+.35*sin(t*1.3+s*25.));
vec3 c=L(foamC)*(L(skyA)*.55+L(sunC)*.9);c=mix(c,L(fogC),fog);gl_FragColor=vec4(tm(c),clamp(al,0.,1.)*.8);return;}
if(mode==4.){float a=vC.r;float al=(1.-abs(a*2.-1.))*(.55+.45*sin(t*3.));gl_FragColor=vec4(tm(L(glowC)*2.2),al*.45);return;}
vec3 N=normalize(vN);float alpha=1.;vec3 col;
if(mode==1.){vec2 q=vW.xz;
float dx=.06*.35*cos(q.x*.35+t*1.1)+.025*.8*cos((q.x+q.y)*.8+t*1.7)+.014*2.3*cos(2.3*q.x+1.3*q.y+2.6*t)+.011*-1.7*cos(-1.7*q.x+2.5*q.y+2.1*t)+.006*4.1*cos(4.1*q.x-3.2*q.y+3.4*t);
float dz=-.06*.42*sin(q.y*.42+t*.9)+.025*.8*cos((q.x+q.y)*.8+t*1.7)+.014*1.3*cos(2.3*q.x+1.3*q.y+2.6*t)+.011*2.5*cos(-1.7*q.x+2.5*q.y+2.1*t)+.006*-3.2*cos(4.1*q.x-3.2*q.y+3.4*t);
N=normalize(vec3(-dx*1.6,1.,-dz*1.6));
float md=9.;for(int i=0;i<28;i++){if(float(i)>=islN)break;vec4 s=isl[i];md=min(md,length(q-s.xy)/s.z);}
float sh=1.-smoothstep(.9,2.,md);
float shw=shadowF(vec3(0.,1.,0.));
vec3 amb=L(skyA);
vec3 wc=mix(L(deep),L(shal),sh);
col=wc*(amb*.55+L(sunC)*max(dot(N,sunDir),0.)*.45*shw);
float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
vec3 R=reflect(-V,N);R.y=abs(R.y);
col=mix(col,skyCol(R)*.92,clamp(fr*.8,0.,1.));
vec3 H=normalize(sunDir+V);col+=L(sunC)*pow(max(dot(N,H),0.),320.)*mix(3.,1.2,clamp(dist/60.,0.,1.))*shw;
alpha=clamp(mix(.94,.5,sh)+fr*.4,0.,1.);
}else{
vec3 alb=L(vC.rgb);float em=max(vC.a,0.);
if(vC.a<0.&&dot(N,V)<0.)N=-N;
float sh=shadowF(N);
vec3 amb=mix(L(gndA),L(skyA),N.y*.5+.5);
float ndl=dot(N,sunDir);float dif=clamp(ndl,0.,1.)*sh;
float tr=vC.a<0.?clamp(-ndl,0.,1.)*.3*sh:0.;
col=alb*(amb*.62+L(sunC)*(dif+tr)*1.75);
float rim=pow(1.-clamp(dot(N,V),0.,1.),4.);col+=alb*L(skyA)*rim*.45;
col+=alb*em*3.5;}
float g=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(g)*.9,(1.-dim)*.8)*(.5+.5*dim);
col=mix(col,L(fogC),fog);
gl_FragColor=vec4(tm(col),alpha);}`;
  const SVS = `attribute vec3 p;uniform mat4 lvp,m;varying float z;void main(){vec4 q=lvp*m*vec4(p,1.);gl_Position=q;z=q.z/q.w*.5+.5;}`;
  const SFS = `precision highp float;varying float z;void main(){vec4 e=fract(vec4(1.,255.,65025.,16581375.)*z);e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;

  /* ---------- палитры миров ---------- */
  const PAL = {
    // 7–10: солнечный день, тропический остров
    sunny: { sun: [.55, .72, .42], expo: 1.0, stars: 0, fogD: 1 / 115, zen: '#3E86CF', hor: '#D3E9F1', sunC: '#FFF1DC', skyA: '#A7C8E6', gndA: '#A39272', fogC: '#D3E8F0', deep: '#0F5F86', shal: '#2FB7BC', foam: '#FFFFFF', glow: '#FFC24A', sand: '#E7D2A3', wet: '#BFA273', seabed: '#6FA996', grass: '#5C9634', grass2: '#88AE45', forest: '#2F6427', rock: '#8E8980', rock2: '#6C675F', dirt: '#A68056', moss: '#6E8E3A', bark: '#6B4A30', leaf: '#3F7A26', leaf2: '#6A9A34', palm: '#4A8429', pine: '#2F5E2E', wall: '#F0E7D4', wall2: '#E5D2B0', roof: '#B4472D', roof2: '#3D6EA5', roof3: '#C98A2B', wood: '#8E5F38', woodD: '#5A3A22', stone: '#ABA59C', metal: '#8E959E', cloth: '#EDE5D2', accent: '#F2B544', flag: '#FF6A3D', win: '#2D3E52', litw: '#FFD9A0', glass: '#9FD6E6', mount: '#7F9DB0', cloud: '#FFFFFF' },
    // 11–14: ветреный день, суровые скалистые острова и сосны
    adventure: { sun: [.68, .55, .3], expo: 1.0, stars: 0, fogD: 1 / 105, zen: '#3270B8', hor: '#C9DCE8', sunC: '#FFE7C4', skyA: '#9DB8D6', gndA: '#8E8670', fogC: '#C8DAE6', deep: '#0D4766', shal: '#2896A0', foam: '#FFFFFF', glow: '#FFB03B', sand: '#D6C08F', wet: '#AE9468', seabed: '#5E8F86', grass: '#4F8233', grass2: '#76963F', forest: '#284F2B', rock: '#7E7B76', rock2: '#5E5B57', dirt: '#8E6E4A', moss: '#5E7A35', bark: '#5B3E29', leaf: '#3F7A2C', leaf2: '#6A9238', palm: '#4F8A30', pine: '#244A2A', wall: '#DCCFB6', wall2: '#C9B791', roof: '#8E3A2C', roof2: '#3D5A7A', roof3: '#7A5A34', wood: '#7A5032', woodD: '#4E3220', stone: '#9E978C', metal: '#7C838C', cloth: '#E2D8C0', accent: '#E5484D', flag: '#E5484D', win: '#26323F', litw: '#FFD08A', glass: '#9CC9D9', mount: '#6E8798', cloud: '#FFFFFF' },
    // 15–18: золотой час и сумерки, исследовательские станции
    future: { sun: [-.78, .3, -.5], expo: 1.12, stars: .9, fogD: 1 / 100, zen: '#1C2B5E', hor: '#E9AE8E', sunC: '#FFC9A0', skyA: '#7484BE', gndA: '#5A5670', fogC: '#A99BB8', deep: '#0F2A50', shal: '#2D7FA0', foam: '#F2E6E0', glow: '#5CE1E6', sand: '#C7B497', wet: '#9C8A72', seabed: '#3E6A70', grass: '#5A8A5C', grass2: '#76996A', forest: '#2F5240', rock: '#80808A', rock2: '#62626C', dirt: '#8A7866', moss: '#5E7B52', bark: '#4E3A2E', leaf: '#3E6B46', leaf2: '#5C8455', palm: '#3E6B46', pine: '#264436', wall: '#E9EDF2', wall2: '#C9D1DC', roof: '#3A4350', roof2: '#FF6A3D', roof3: '#5CE1E6', wood: '#6E5642', woodD: '#433428', stone: '#9A9AA2', metal: '#AAB4C2', cloth: '#E6E9EE', accent: '#5CE1E6', flag: '#FF6A3D', win: '#1E2A3A', litw: '#FFD3A0', glass: '#7FDCEB', mount: '#3E4468', cloud: '#E8D2D2' },
    // родители: тихое утро, приглушённые тона
    calm: { sun: [.35, .6, -.7], expo: 1.0, stars: 0, fogD: 1 / 85, zen: '#8FB0C8', hor: '#EEE7DB', sunC: '#FFF3E2', skyA: '#B9CAD6', gndA: '#A89C86', fogC: '#E6E2D8', deep: '#3E7482', shal: '#7FB9B6', foam: '#FFFFFF', glow: '#E0A458', sand: '#E3D7BC', wet: '#BCAE8E', seabed: '#86ADA0', grass: '#7FA165', grass2: '#A2B97F', forest: '#4F6F48', rock: '#A29C92', rock2: '#7F7A72', dirt: '#A68B6A', moss: '#7E9461', bark: '#6A5444', leaf: '#6E9455', leaf2: '#9DB46E', palm: '#6E9455', pine: '#4A6A4A', wall: '#F4EFE5', wall2: '#E3D8C4', roof: '#8E5A4A', roof2: '#6C7F8E', roof3: '#A9845A', wood: '#8B6A4E', woodD: '#5E4634', stone: '#B4ADA2', metal: '#8E959E', cloth: '#F1EBDD', accent: '#C9785C', flag: '#C9785C', win: '#3A4652', litw: '#FFE2B0', glass: '#B7D3DA', mount: '#9FB2BD', cloud: '#FFFFFF' },
  };
  // рельеф островов по мирам: высота плато, неровность, где начинается спуск к пляжу
  const STYLE = {
    sunny: { top: .85, rough: .55, c0: .52, c1: .86, seed: 11, ring: 1.18 },
    adventure: { top: 1.3, rough: 1.0, c0: .66, c1: .78, seed: 23, ring: 1.0 },
    future: { top: .8, rough: .35, c0: .6, c1: .83, seed: 37, ring: 1.1 },
    calm: { top: .75, rough: .5, c0: .48, c1: .88, seed: 51, ring: 1.12 },
  };
  const palOf = name => { const s = PAL[name] || PAL.sunny, P = {}; for (const [k, v] of Object.entries(s)) P[k] = typeof v === 'string' ? hexc(v) : v; P.sun = norm(s.sun); P.name = PAL[name] ? name : 'sunny'; return P; };

  /* ---------- набор моделей ---------- */
  function kit(P) {
    const B = {};
    const leafy = (base, sd) => (p, n) => shd(base, (.6 + .48 * (n[1] * .5 + .5)) * (.84 + .3 * h2(Math.floor(p[0] * 11 + sd), Math.floor(p[1] * 11 + p[2] * 9))));
    const vary = (c, p, k = .12) => shd(c, 1 - k / 2 + k * h2(Math.floor(p[0] * 13), Math.floor(p[2] * 13 + p[1] * 7)));
    B.pine = (r, s = 1) => {
      const g = new Geo(), h = (1.5 + r() * .7) * s, sd = r() * 50;
      g.tube([[0, -.05, 0], [0, h * .45, 0]], t => .07 * s * (1 - t * .4), P.bark, { nu: 6 });
      for (let k = 0; k < 5; k++) {
        const y0 = h * (.17 + k * .15), rr = s * (.62 - k * .1) * (.9 + r() * .2), hh = s * (.62 - k * .06);
        const base = mixc(P.pine, P.leaf, k * .07);
        g.lathe([[0, y0 + .1 * s], [rr, y0 - .06 * s], [rr * .5, y0 + hh * .45], [0, y0 + hh]], (p, n) => shd(base, (.5 + .55 * clamp(n[1] * .5 + .5)) * (.85 + .3 * h2(Math.floor(p[0] * 15 + sd), Math.floor(p[2] * 15 + p[1] * 5)))), { nu: 11, jit: .16, seed: sd + k * 7 });
      }
      return g;
    };
    B.cypress = (r, s = 1) => {
      const g = new Geo(), h = (1.5 + r() * .5) * s, sd = r() * 40;
      g.cyl(0, -.05, 0, .05 * s, .04 * s, .3 * s, P.bark, { nu: 5 });
      g.lathe([[0, .15 * s], [.2 * s, .3 * s], [.26 * s, h * .45], [.16 * s, h * .8], [0, h]], leafy(P.pine, sd), { nu: 10, jit: .12, seed: sd });
      return g;
    };
    B.oak = (r, s = 1, leaf = P.leaf, leaf2 = P.leaf2) => {
      const g = new Geo(), sd = r() * 50;
      g.tube([[0, -.05, 0], [.04 * s, .45 * s, .02 * s], [-.03 * s, .85 * s, 0]], t => .11 * s * (1 - .45 * t), P.bark, { nu: 8 });
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(); g.tube([[0, .55 * s, 0], [Math.cos(a) * .25 * s, .85 * s, Math.sin(a) * .25 * s], [Math.cos(a) * .42 * s, 1.0 * s, Math.sin(a) * .42 * s]], t => .05 * s * (1 - .6 * t), P.bark, { nu: 5 }); }
      const n = 6 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const a = r() * 6.28, d = (k === 0 ? 0 : .3 + r() * .25) * s, y = (1.15 + (k === 0 ? .22 : r() * .35 - .1)) * s, rr = (.36 + r() * .16) * s;
        g.ellipsoid([Math.cos(a) * d, y, Math.sin(a) * d], [rr, rr * .85, rr], leafy(mixc(leaf, leaf2, r() * .6), sd + k), { nu: 11, nv: 8, jit: .2, seed: sd + k * 3 });
      }
      return g;
    };
    B.birch = (r, s = 1) => {
      const g = new Geo(), sd = r() * 50, h = (1.5 + r() * .4) * s, bend = (r() - .5) * .2 * s;
      g.tube([[0, -.05, 0], [bend, h * .5, 0], [bend * .5, h, 0]], t => .065 * s * (1 - .5 * t), (p) => (h2(Math.floor(p[1] * 16 + sd), Math.floor(Math.atan2(p[2], p[0] - bend) * 2)) > .78 ? hexc('#3A3530') : hexc('#EEEAE0')), { nu: 7, ns: 12 });
      for (let k = 0; k < 5; k++) { const a = r() * 6.28, d = r() * .22 * s; g.ellipsoid([bend * .6 + Math.cos(a) * d, h * (.7 + k * .08), Math.sin(a) * d], [.3 * s, .42 * s, .3 * s], leafy(mixc(P.leaf2, hexc('#C9C45A'), r() * .35), sd + k), { nu: 10, nv: 8, jit: .22, seed: sd + k }); }
      return g;
    };
    B.palm = (r, s = 1) => {
      const g = new Geo(), lean = (.15 + r() * .3) * s, dir = r() * 6.28, cx = Math.cos(dir), cz = Math.sin(dir), H = (1.7 + r() * .4) * s;
      const top = [cx * lean, H, cz * lean];
      g.tube([[0, -.05, 0], [cx * lean * .2, H * .5, cz * lean * .2], top], t => .075 * s * (1 - .35 * t), (p, n, u, v) => shd(P.bark, Math.sin(v * 70) > .3 ? .78 : 1.05), { nu: 7, ns: 14 });
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * 6.28 + r() * .3, d = [Math.cos(a), 0, Math.sin(a)], perp = [-Math.sin(a), 0, Math.cos(a)], L = (.85 + r() * .25) * s, up = .2 + r() * .2;
        g.param(3, 11, (u, v) => { const w = .17 * s * Math.sin(Math.PI * Math.min(1, v * 1.08)) * (.8 + .2 * Math.sin(v * 55)), x = v * L, y = up * v * s - .75 * v * v * s + Math.abs(u - .5) * w * .5; return [top[0] + d[0] * x + perp[0] * (u - .5) * 2 * w, top[1] + y, top[2] + d[2] * x + perp[2] * (u - .5) * 2 * w]; }, (p, n, u, v) => shd(mixc(P.palm, P.leaf2, v * .5), .75 + .3 * v), { two: true, up: [0, 1, 0] });
      }
      for (let k = 0; k < 3; k++) { const a = k * 2.1; g.ellipsoid([top[0] + Math.cos(a) * .07 * s, top[1] - .07 * s, top[2] + Math.sin(a) * .07 * s], [.06 * s, .07 * s, .06 * s], hexc('#5A3B1E'), { nu: 7, nv: 5 }); }
      return g;
    };
    B.bush = (r, s = 1, leaf = P.leaf) => { const g = new Geo(), sd = r() * 30; for (let k = 0; k < 4; k++) { const a = r() * 6.28, d = k ? .18 * s : 0; g.ellipsoid([Math.cos(a) * d, .14 * s, Math.sin(a) * d], [.24 * s, .2 * s, .24 * s], leafy(mixc(leaf, P.forest, r() * .4), sd + k), { nu: 9, nv: 6, jit: .22, seed: sd + k }); } return g; };
    B.rock = (r, s = 1, moss = true) => {
      const g = new Geo(), sd = r() * 90, base = mixc(P.rock, P.rock2, r());
      g.ellipsoid([0, .08 * s, 0], [(.45 + r() * .2) * s, (.3 + r() * .15) * s, (.4 + r() * .2) * s], (p, n) => { let c = vary(base, p, .18); if (moss && n[1] > .72) c = mixc(c, P.moss, .55); return c; }, { nu: 9, nv: 6, jit: .28, seed: sd, flat: true });
      return g;
    };
    B.tuft = (r, s = 1) => { const g = new Geo(); for (let k = 0; k < 6; k++) { const a = r() * 6.28, l = (.16 + r() * .12) * s, b = [Math.cos(a) * .05 * s, 0, Math.sin(a) * .05 * s], tip = [b[0] + Math.cos(a) * l * .5, l, b[2] + Math.sin(a) * l * .5], side = [-Math.sin(a) * .025 * s, 0, Math.cos(a) * .025 * s]; g.tri(sub(b, side), add(b, side), tip, lit(mixc(P.grass, P.grass2, r()), -1)); } return g; };
    B.flowers = (r, cols, s = 1) => { const g = new Geo(); for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = r() * .25 * s, x = Math.cos(a) * d, z = Math.sin(a) * d, h = (.12 + r() * .1) * s; g.tube([[x, 0, z], [x, h, z]], .008 * s, P.leaf, { nu: 3, ns: 1, cap: false }); g.ellipsoid([x, h, z], [.035 * s, .025 * s, .035 * s], cols[k % cols.length], { nu: 6, nv: 4 }); } return g; };
    B.mushroom = (s = 1) => { const g = new Geo(); g.cyl(0, 0, 0, .05 * s, .04 * s, .14 * s, hexc('#F3EBDD'), { nu: 8 }); g.ellipsoid([0, .14 * s, 0], [.12 * s, .08 * s, .12 * s], (p, n) => (h2(Math.floor(p[0] * 40), Math.floor(p[2] * 40)) > .82 && n[1] > .3 ? hexc('#FFFFFF') : hexc('#C8382A')), { nu: 12, nv: 6, t1: Math.PI * .55 }); return g; };
    B.stump = (s = 1) => new Geo().lathe([[0, .2 * s], [.14 * s, .2 * s], [.14 * s, .2 * s], [.16 * s, 0], [.2 * s, -.03 * s]], (p, n) => (n[1] > .9 ? hexc('#C9A877') : P.bark), { nu: 10 });
    B.log = (L, r0, col = P.bark) => new Geo().tube([[-L / 2, 0, 0], [L / 2, 0, 0]], r0, col, { nu: 8, ns: 2 });
    B.barrel = (s = 1) => new Geo().lathe([[0, 0], [.16, 0], [.16, 0], [.19, .2], [.16, .4], [.16, .4], [0, .4]].map(([a, b]) => [a * s, b * s]), (p, n, u, v) => { const y = p[1] / s; return (Math.abs(y - .07) < .02 || Math.abs(y - .33) < .02) ? hexc('#3B3A38') : shd(P.wood, .9 + .2 * h2(Math.floor(u * 14), 1)); }, { nu: 14 });
    B.crate = (s = 1) => { const g = new Geo(), w = .36 * s; g.box(0, 0, 0, w, w, w, shd(P.wood, 1.05)); for (const y of [.02, w - .07 * s]) g.box(0, y, 0, w + .02, .05 * s, w + .02, P.woodD); g.box(0, 0, 0, .06 * s, w + .01, w + .02, P.woodD); return g; };
    B.fence = (pts, h = .4) => { const g = new Geo(); for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .4)); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); g.box(x, -.05, z, .06, h + .05, .06, P.wood); } for (const y of [h * .4, h * .85]) g.tube([[a[0], y, a[1]], [b[0], y, b[1]]], .022, P.wood, { nu: 4, ns: 1 }); } return g; };
    B.lamp = (warm = P.litw) => { const g = new Geo(); g.cyl(0, 0, 0, .05, .03, .9, hexc('#2E3236'), { nu: 6 }); g.box(0, .9, 0, .14, .2, .14, hexc('#2E3236')); g.box(0, .92, 0, .11, .16, .15, lit(warm, 1.4)); g.box(0, .92, 0, .15, .16, .11, lit(warm, 1.4)); g.lathe([[.11, 1.1], [0, 1.18]], hexc('#2E3236'), { nu: 4, rot: Math.PI / 4 }); return g; };
    B.bench = () => { const g = new Geo(); for (const x of [-.32, .32]) g.box(x, 0, 0, .05, .22, .3, hexc('#3A3A3A')); for (const z of [-.08, 0, .08]) g.box(0, .22, z, .8, .035, .07, P.wood); for (const y of [.32, .42]) g.box(0, y, -.16, .8, .07, .03, P.wood); return g; };
    // дом: каменный цоколь, стены, черепичная крыша со свесами, дверь, окна, труба
    B.house = (o = {}) => {
      const g = new Geo(), w = o.w || 1, d = o.d || .8, h = o.h || .7, rh = o.rh || .45, ov = .1, wall = o.wall || P.wall, roof = o.roof || P.roof, litW = o.lit;
      g.box(0, -.25, 0, w + .08, .37, d + .08, P.stone);
      g.box(0, .12, 0, w, h, d, wall);
      const ye = .12 + h, yr = ye + rh;
      for (const s of [1, -1]) g.tri([-w / 2, ye, s * d / 2], [w / 2, ye, s * d / 2], [0, yr, s * d / 2], wall, [0, 0, s]);
      const tile = (p, n, u, v) => shd(roof, (fract(v * 7) < .2 ? .78 : 1) * (.92 + .16 * h2(Math.floor(u * 9), Math.floor(v * 7))));
      for (const s of [-1, 1]) g.param(6, 7, (u, v) => [s * (w / 2 + ov) * (1 - v), ye - .06 + (rh + .06) * v, (u - .5) * (d + 2 * ov)], tile, { two: true, ref: [0, ye - 1, 0] });
      g.tube([[0, yr + .01, -(d / 2 + ov)], [0, yr + .01, d / 2 + ov]], .035, shd(roof, .7), { nu: 6, ns: 1 });
      if (o.timber) { const tc = P.woodD; for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) g.box(x, .12, z, .06, h, .06, tc); for (const z of [-d / 2 - .005, d / 2 + .005]) g.box(0, .12 + h * .55, z, w, .05, .02, tc); }
      g.box(0, .12, d / 2 + .02, .24, .42, .04, P.woodD); g.box(0, .53, d / 2 + .03, .3, .05, .05, P.wall2);
      const win = (x, y, z, rot) => g.part(t => { t.box(0, 0, 0, .26, .26, .04, shd(P.wall2, .95)); t.box(0, .03, .015, .2, .2, .03, litW ? lit(P.litw, .9) : P.win); t.box(0, .03, .03, .02, .2, .01, P.wall2); t.box(0, .12, .03, .2, .02, .01, P.wall2); }, [x, y, z], [0, rot, 0]);
      for (const x of [-w * .3, w * .3]) win(x, .28, d / 2 + .01, 0);
      win(0, .28, -d / 2 - .01, Math.PI); win(w / 2 + .01, .28, 0, Math.PI / 2); win(-w / 2 - .01, .28, 0, -Math.PI / 2);
      if (o.chimney !== false) { g.box(w * .22, ye + rh * .2, -d * .15, .14, rh * .7, .14, P.stone); g.box(w * .22, ye + rh * .9, -d * .15, .18, .05, .18, shd(P.stone, .8)); }
      return g;
    };
    B.pier = (L = 2.2, w = .7) => {
      const g = new Geo(), y = .32;
      for (let z = 0; z < L; z += .13) g.box((h2(z * 9, 1) - .5) * .02, y, z + .06, w, .045, .11, shd(P.wood, .85 + .3 * h2(z * 7, 3)));
      for (const x of [-w / 2 + .08, w / 2 - .08]) g.box(x, y - .08, L / 2, .08, .08, L, P.woodD);
      for (let z = .3; z < L + .01; z += .75) for (const x of [-w / 2, w / 2]) g.cyl(x, -1.2, Math.min(z, L - .05), .05, .05, y + 1.4, shd(P.woodD, 1.1), { nu: 6 });
      g.tube([[-w / 2, y + .17, L - .05], [w / 2, y + .17, L - .05]], .02, hexc('#C9B48A'), { nu: 4, ns: 1 });
      return g;
    };
    B.rowboat = (col = P.roof2) => {
      const g = new Geo(), L = 1.0;
      g.param(10, 12, (u, v) => { const a = Math.PI + u * Math.PI, w = .24 * Math.pow(Math.sin(Math.PI * (.04 + .92 * v)), .6), h = .16 * (.7 + .3 * Math.pow(Math.sin(Math.PI * v), .5)); return [Math.cos(a) * w, Math.sin(a) * h + .1 + .05 * Math.pow(2 * v - 1, 2), (v - .5) * L]; }, (p, n, u, v) => (p[1] > .05 ? col : shd(P.wood, .9)), { two: true, ref: (u, v) => [0, .3, (v - .5) * L] });
      for (const z of [-.18, .18]) g.box(0, .05, z, .4, .03, .1, P.wood);
      g.tube([[-.2, .12, .05], [-.45, .0, .35]], .012, P.wood, { nu: 4, ns: 1 });
      return g;
    };
    B.sailboat = (sail = P.cloth, hull = P.wall) => {
      const g = new Geo(), L = 1.7;
      g.param(10, 14, (u, v) => { const a = Math.PI + u * Math.PI, w = .34 * Math.pow(Math.sin(Math.PI * (.02 + .96 * v)), .55) * (1 - .3 * v), h = .26; return [Math.cos(a) * w, Math.sin(a) * h + .12 + .08 * v * v, (v - .45) * L]; }, (p, n, u, v) => (p[1] > .02 ? hull : hexc('#2E3E52')), { two: true, ref: (u, v) => [0, .4, (v - .45) * L] });
      g.box(0, .1, -.05, .5, .04, 1.1, P.wood);
      g.cyl(0, .1, .05, .03, .025, 1.9, P.woodD, { nu: 6 });
      g.tube([[0, .38, .05], [0, .38, -.75]], .02, P.woodD, { nu: 5, ns: 1 });
      g.param(3, 8, (u, v) => { const y = .42 + v * 1.5, z = .03 - (1 - v) * .78 * u, bil = Math.sin(Math.PI * u) * (1 - v) * .12; return [bil, y, z]; }, (p, n, u, v) => shd(sail, .92 + .08 * Math.sin(v * 30)), { two: true, up: [1, 0, 0] });
      g.param(2, 6, (u, v) => [Math.sin(Math.PI * u) * (1 - v) * .06, .4 + v * 1.3, .1 + (1 - v) * .6 * u], sail, { two: true, up: [1, 0, 0] });
      g.param(1, 2, (u, v) => [0, 1.92 + u * .14, .05 - v * .3 + u * .1 * v], lit(P.flag, -1), { two: true, up: [1, 0, 0] });
      return g;
    };
    B.stall = (c1, c2) => {
      const g = new Geo();
      for (const x of [-.45, .45]) for (const z of [-.3, .3]) g.cyl(x, 0, z, .035, .03, z > 0 ? .95 : 1.1, P.wood, { nu: 5 });
      g.box(0, 0, .22, .92, .45, .2, P.wood); g.box(0, .45, .22, .96, .04, .26, shd(P.wood, 1.2));
      g.param(8, 4, (u, v) => [(u - .5) * 1.06, 1.12 - v * .2 - Math.sin(Math.PI * u) * .03, -.36 + v * .76], (p, n, u) => (Math.floor(u * 8) % 2 ? c1 : c2), { two: true, up: [0, 1, 0] });
      for (let k = 0; k < 8; k++) { const x0 = -.53 + k * .1325, x1 = x0 + .1325; g.tri([x0, .92, .4], [x1, .92, .4], [(x0 + x1) / 2, .84, .4], lit(k % 2 ? c1 : c2, -1)); }
      const fr = [hexc('#D9452B'), hexc('#F2B544'), hexc('#7DAE3C'), hexc('#E87A2A'), hexc('#8E3C7A')];
      for (let k = 0; k < 14; k++) g.ellipsoid([-.38 + (k % 7) * .125, .53, .17 + Math.floor(k / 7) * .1], [.045, .045, .045], fr[(k * 3) % 5], { nu: 6, nv: 4 });
      return g;
    };
    B.bunting = (a, b, cols, sag = .25) => { const g = new Geo(), N = 14, pt = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * sag, lerp(a[2], b[2], t)]; g.tube(Array.from({ length: 6 }, (_, k) => pt(k / 5)), .008, hexc('#E8E0D0'), { nu: 3 }); for (let k = 1; k < N; k++) { const t0 = (k - .35) / N, t1 = (k + .35) / N, p0 = pt(t0), p1 = pt(t1), m = pt(k / N); g.tri(p0, p1, [m[0], m[1] - .16, m[2]], lit(cols[k % cols.length], -1)); } return g; };
    B.lighthouse = (a, b) => {
      const g = new Geo(), H = 2.3;
      g.lathe([[0, 0], [.48, 0], [.48, 0], [.48, .2], [.48, .2], [.4, .2], [.29, H], [.29, H], [0, H]], (p, n, u, v) => (p[1] < .2 ? P.stone : Math.floor(p[1] / .42) % 2 ? b : a), { nu: 20 });
      g.cyl(0, H, 0, .45, .45, .06, hexc('#2E3236'), { nu: 20 });
      for (let k = 0; k < 14; k++) { const t = k / 14 * 6.28; g.cyl(Math.cos(t) * .42, H + .06, Math.sin(t) * .42, .012, .012, .22, hexc('#2E3236'), { nu: 4 }); }
      g.tube(Array.from({ length: 21 }, (_, k) => [Math.cos(k / 20 * 6.28) * .42, H + .28, Math.sin(k / 20 * 6.28) * .42]), .015, hexc('#2E3236'), { nu: 4, ns: 40 });
      g.cyl(0, H + .06, 0, .21, .21, .42, lit(hexc('#FFE7A8'), 1.6), { nu: 12 });
      for (let k = 0; k < 6; k++) { const t = k / 6 * 6.28; g.box(Math.cos(t) * .21, H + .06, Math.sin(t) * .21, .03, .42, .03, hexc('#2E3236')); }
      g.lathe([[.26, H + .48], [.24, H + .58], [.14, H + .7], [0, H + .76]], b, { nu: 16 });
      g.cyl(0, H + .74, 0, .02, .01, .18, hexc('#2E3236'), { nu: 4 });
      g.box(0, 0, .48, .26, .42, .08, P.woodD);
      return g;
    };
    B.tent = (col) => {
      const g = new Geo(), w = .55, L = .62, hgt = .62;
      for (const s of [-1, 1]) g.param(2, 4, (u, v) => [s * w * (1 - v), hgt * v - Math.sin(Math.PI * v) * .03, (u - .5) * 2 * L], (p, n, u, v) => shd(col, .9 + .1 * v), { two: true, ref: [0, -1, 0] });
      g.tri([-w, 0, -L], [w, 0, -L], [0, hgt, -L], lit(shd(col, .92), -1));
      g.tri([-w, 0, L], [-.05, 0, L], [0, hgt, L], lit(col, -1)); g.tri([w, 0, L], [.05, 0, L], [0, hgt, L], lit(col, -1));
      g.tri([-.05, 0, L - .02], [.05, 0, L - .02], [0, hgt * .85, L - .02], hexc('#2A2420'));
      for (const z of [-L, L]) g.cyl(0, 0, z, .015, .015, hgt + .08, P.woodD, { nu: 4 });
      return g;
    };
    B.campfire = () => {
      const g = new Geo(), r = rngOf(5);
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; g.ellipsoid([Math.cos(a) * .3, .03, Math.sin(a) * .3], [.08, .06, .07], vary(P.rock, [k, 0, 0], .3), { nu: 6, nv: 4, jit: .2, seed: k, flat: true }); }
      for (let k = 0; k < 3; k++) { const a = k * 2.1; g.tube([[Math.cos(a) * .25, .02, Math.sin(a) * .25], [0, .22, 0]], .035, P.bark, { nu: 5, ns: 1 }); }
      g.lathe([[.14, .05], [.1, .25], [0, .5]], lit(hexc('#FF7A1A'), 1.6), { nu: 7, jit: .3, seed: 3 });
      g.lathe([[.08, .05], [.05, .2], [0, .36]], lit(hexc('#FFD35A'), 2.2), { nu: 6, jit: .25, seed: 9 });
      for (const a of [.6, 2.3, 4.1]) g.put(B.log(.7, .07), [Math.cos(a) * .75, .07, Math.sin(a) * .75], [0, -a + Math.PI / 2, 0]);
      return g;
    };
    B.windmill = () => { const g = new Geo(); g.lathe([[0, 0], [.5, 0], [.5, 0], [.36, 1.6], [.36, 1.6], [0, 1.6]], (p) => vary(P.wall, p, .1), { nu: 16 }); g.lathe([[.42, 1.6], [.2, 1.95], [0, 2.05]], P.woodD, { nu: 16 }); g.box(0, 0, .48, .26, .44, .06, P.woodD); for (const y of [.75, 1.2]) g.box(0, y, .43, .18, .22, .05, P.win); return g; };
    B.rotor = (R = 1.1, n = 4, col = P.cloth) => { const g = new Geo(); g.ellipsoid([0, 0, 0], [.09, .09, .12], P.woodD, { nu: 8, nv: 5 }); for (let k = 0; k < n; k++) g.part(t => { t.box(0, .05, 0, .05, R, .04, P.woodD); t.param(1, 4, (u, v) => [.04 + u * .26, .25 + v * (R - .3), .01], (p, n2, u, v) => (Math.floor(v * 6) % 2 ? col : shd(col, .9)), { two: true, up: [0, 0, 1] }); for (let i = 0; i < 5; i++) t.box(.17, .25 + i * (R - .3) / 4, .015, .28, .02, .02, P.woodD); }, [0, 0, .08], [0, 0, k / n * 6.28]); return g; };
    B.well = () => { const g = new Geo(); g.lathe([[.22, .45], [.32, .45], [.32, .45], [.34, 0], [.34, 0], [0, 0]], (p) => vary(P.stone, p, .25), { nu: 14 }); g.cyl(0, .38, 0, .22, .22, .02, hexc('#1C2A3A'), { nu: 14 }); for (const x of [-.3, .3]) g.box(x, .4, 0, .06, .55, .06, P.wood); g.tube([[-.33, .85, 0], [.33, .85, 0]], .03, P.wood, { nu: 6, ns: 1 }); g.box(0, .9, 0, .75, .04, .62, P.roof); g.tube([[0, .85, 0], [0, .58, 0]], .006, hexc('#C9B48A'), { nu: 3, ns: 1 }); g.cyl(0, .5, 0, .06, .07, .1, P.wood, { nu: 8 }); return g; };
    B.gear = (R = .55, col = hexc('#A9773A')) => { const g = new Geo(), t = .1; g.cyl(0, -t / 2, 0, R * .82, R * .82, t, col, { nu: 24 }); g.cyl(0, -t / 2 - .02, 0, R * .22, R * .22, t + .04, shd(col, .7), { nu: 12 }); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; g.part(q => q.box(0, -t / 2, 0, R * .16, t, R * .2, col), [Math.cos(a) * R * .88, 0, Math.sin(a) * R * .88], [0, -a, 0]); } for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; g.part(q => q.box(0, -t / 2 - .01, R * .5, R * .12, t + .02, R * .6, shd(col, .85)), [0, 0, 0], [0, a, 0]); } return g; };
    B.tower = (o = {}) => { const g = new Geo(), H = o.h || 1.8, R = o.r || .5, st = o.col || P.stone; g.lathe([[0, 0], [R * 1.05, 0], [R * 1.05, 0], [R, H], [R, H], [0, H]], (p) => { const row = Math.floor(p[1] * 7), a = Math.atan2(p[2], p[0]) * R * 6 + row * .5; return shd(st, (fract(p[1] * 7) < .1 || fract(a) < .07 ? .72 : 1) * (.9 + .2 * h2(row, Math.floor(a)))); }, { nu: 18 }); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; g.part(t => t.box(0, 0, 0, .18, .2, .14, st), [Math.cos(a) * R * .93, H, Math.sin(a) * R * .93], [0, -a, 0]); } if (o.roof) g.lathe([[R * 1.1, H + .15], [0, H + .15 + R * 1.6]], o.roof, { nu: 14 }); g.box(0, 0, R * .98, .3, .5, .08, P.woodD); for (const y of [H * .45, H * .75]) g.box(0, y, R * .97, .12, .22, .06, P.win); return g; };
    B.banner = (col, h = 1.4) => { const g = new Geo(); g.cyl(0, 0, 0, .025, .02, h, hexc('#3A3A3A'), { nu: 5 }); g.param(4, 3, (u, v) => [.02 + u * .55, h - .05 - v * .32, Math.sin(u * 5) * .05 * u], (p, n, u) => shd(col, .9 + .1 * Math.sin(u * 5)), { two: true, up: [0, 0, 1] }); return g; };
    B.palisade = (pts, h = .85) => { const g = new Geo(); for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / .15); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n), hh = h * (.9 + .2 * h2(x * 9, z * 9)); g.lathe([[0, -.1], [.075, -.1], [.075, -.1], [.075, hh], [0, hh + .14]], shd(P.bark, .9 + .2 * h2(i, k)), { at: [x, 0, z], nu: 6 }); } } return g; };
    B.target = () => { const g = new Geo(); g.part(t => t.lathe([[0, 0], [.35, 0], [.35, 0], [.35, .06], [.35, .06], [0, .06]], (p, n) => { const r = Math.hypot(p[0], p[2]); return n[1] > .5 ? [hexc('#F2E9D8'), hexc('#C8382A'), hexc('#F2E9D8'), hexc('#2E5E9E'), hexc('#F2B544')][Math.min(4, Math.floor((.36 - r) / .072))] : hexc('#C9B48A'); }, { nu: 24 }), [0, .65, 0], [Math.PI / 2 - .15, 0, 0]); for (const x of [-.22, .22]) g.part(t => t.box(0, 0, 0, .05, .9, .05, P.wood), [x, 0, -.1], [-.2, 0, 0]); g.part(t => t.box(0, 0, 0, .05, .9, .05, P.wood), [0, 0, -.3], [.35, 0, 0]); return g; };
    B.dummy = () => { const g = new Geo(); g.cyl(0, 0, 0, .04, .04, 1.0, P.wood, { nu: 5 }); g.ellipsoid([0, .65, 0], [.17, .25, .15], hexc('#C9B48A'), { nu: 10, nv: 7 }); g.ellipsoid([0, 1.0, 0], [.11, .11, .11], hexc('#C9B48A'), { nu: 8, nv: 6 }); g.tube([[-.35, .78, 0], [.35, .78, 0]], .035, P.wood, { nu: 5, ns: 1 }); return g; };
    B.signpost = (cols) => { const g = new Geo(); g.cyl(0, 0, 0, .05, .045, 1.3, P.wood, { nu: 6 }); [.3, -1.2, 2.3].forEach((a, k) => g.part(t => { t.box(.3, 0, 0, .55, .14, .04, cols[k % cols.length]); t.tri([.57, -.01, .021], [.57, .15, .021], [.68, .07, .021], cols[k % cols.length], [0, 0, 1]); t.tri([.57, -.01, -.021], [.68, .07, -.021], [.57, .15, -.021], cols[k % cols.length], [0, 0, -1]); }, [0, 1.05 - k * .2, 0], [0, a, 0])); g.lathe([[.07, 1.3], [0, 1.4]], P.woodD, { nu: 6 }); return g; };
    B.observatory = (domeCol = hexc('#C9CFD6')) => { const g = new Geo(); g.lathe([[0, 0], [.62, 0], [.62, 0], [.6, .75], [.6, .75], [0, .75]], (p) => vary(P.wall, p, .08), { nu: 22 }); g.cyl(0, .75, 0, .66, .66, .06, shd(P.wall2, .8), { nu: 22 }); g.ellipsoid([0, .8, 0], [.6, .6, .6], (p) => (Math.abs(p[0]) < .07 && p[2] > 0 ? hexc('#22262C') : domeCol), { nu: 24, nv: 10, t1: Math.PI / 2 }); g.tube([[0, 1.05, .2], [0, 1.45, .75]], t => .09 - .02 * t, hexc('#E6E8EA'), { nu: 10, ns: 2 }); g.box(0, 0, .6, .3, .5, .06, P.woodD); for (const a of [-.8, .8]) g.box(Math.sin(a) * .6, .35, Math.cos(a) * .6, .14, .2, .04, P.win); return g; };
    B.telescope = () => { const g = new Geo(); for (let k = 0; k < 3; k++) { const a = k * 2.1; g.tube([[Math.cos(a) * .25, 0, Math.sin(a) * .25], [0, .6, 0]], .015, P.woodD, { nu: 4, ns: 1 }); } g.tube([[0, .6, -.25], [0, .82, .35]], t => .05 + .02 * t, hexc('#B08A4A'), { nu: 10, ns: 2 }); return g; };
    B.spire = (r) => { const g = new Geo(); let y = 0; const parts = [[.75, .55], [.6, .6], [.48, .55], [.36, .5], [.25, .35]]; parts.forEach(([rr, hh], k) => { g.ellipsoid([(r() - .5) * .12, y + hh * .5, (r() - .5) * .12], [rr, hh * .62, rr * .9], (p, n) => { let c = vary(mixc(P.rock, P.rock2, r() * .5), p, .22); if (n[1] > .75) c = mixc(c, P.moss, .5); return c; }, { nu: 10, nv: 7, jit: .25, seed: k * 13 + 3, flat: true }); y += hh * .82; }); g.tube([[.2, 0, .55], [.35, y * .3, .5], [.32, y * .6, .3], [.18, y * .9, .15], [.05, y + .1, .05]], .025, hexc('#D9C48F'), { nu: 5, ns: 30 }); g.put(B.banner(P.flag, .9), [0, y + .05, 0]); return { g, top: y }; };
    B.warehouse = () => { const g = B.house({ w: 1.7, d: 1.1, h: .95, rh: .5, wall: P.wood, roof: P.roof3, chimney: false }); for (let k = -6; k <= 6; k++) g.box(k * .13, .12, .56, .02, .95, .02, P.woodD); g.box(0, .12, .57, .6, .7, .03, shd(P.woodD, .9)); return g; };
    B.crane = () => { const g = new Geo(); g.box(0, 0, 0, .14, 2.0, .14, P.woodD); g.part(t => t.box(0, -.06, .5, .1, .1, 1.3, P.woodD), [0, 2.0, 0], [-.15, 0, 0]); g.tube([[0, 1.95, 1.05], [0, 1.0, 1.08]], .01, hexc('#C9B48A'), { nu: 3, ns: 1 }); g.put(B.crate(.8), [0, .72, 1.08]); for (const s of [-1, 1]) g.tube([[s * .07, 1.4, 0], [0, 2.0, .7]], .02, P.woodD, { nu: 4, ns: 1 }); return g; };
    B.roundTent = (c1, c2) => { const g = new Geo(); g.lathe([[.6, 0], [.6, .55], [.6, .55], [0, 1.2]], (p, n, u, v) => (Math.floor(u * 12) % 2 ? c1 : c2), { nu: 24 }); g.cyl(0, 1.15, 0, .015, .015, .35, P.woodD, { nu: 4 }); g.param(2, 2, (u, v) => [.02 + u * .25, 1.48 - v * .12, 0], lit(c1, -1), { two: true, up: [0, 0, 1] }); g.box(0, 0, .59, .3, .45, .03, hexc('#2A2420')); return g; };
    // современные постройки (15–18)
    B.module = (w = 1.3, d = .8, h = .55, o = {}) => {
      const g = new Geo(); g.box(0, -.15, 0, w + .06, .2, d + .06, hexc('#4A5260'));
      g.box(0, .05, 0, w, h, d, (p) => vary(P.wall, p, .04)); g.box(0, .05 + h * .38, 0, w + .015, h * .34, d + .015, lit(P.litw, o.dark ? .2 : .85));
      for (let x = -w / 2 + .14; x < w / 2; x += .18) for (const z of [-d / 2 - .012, d / 2 + .012]) g.box(x, .05 + h * .36, z, .025, h * .38, .015, P.wall2);
      g.box(0, .05 + h, 0, w + .04, .05, d + .04, shd(P.wall2, .8));
      if (o.solar !== false) for (let k = 0; k < Math.floor(w / .35); k++) g.part(t => t.box(0, 0, 0, .28, .02, .4, (p) => (fract(p[0] * 14) < .1 || fract(p[2] * 10) < .1 ? hexc('#7C8BA8') : hexc('#1E2E55'))), [-w / 2 + .22 + k * .35, .1 + h + .08, 0], [.45, 0, 0]);
      g.box(w * .3, .05, d / 2 + .02, .28, h * .7, .03, lit(hexc('#9FE8F0'), .35));
      return g;
    };
    B.dome = (R = .7) => { const g = new Geo(); g.cyl(0, 0, 0, R + .06, R + .06, .12, P.wall2, { nu: 24 }); g.ellipsoid([0, .12, 0], [R, R * .85, R], (p, n) => lit(mixc(P.glass, hexc('#FFFFFF'), clamp(n[1]) * .3), .35), { nu: 26, nv: 10, t1: Math.PI / 2 }); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.tube(Array.from({ length: 7 }, (_, i) => { const th = i / 6 * Math.PI / 2; return [Math.cos(a) * Math.sin(th) * R * 1.01, .12 + Math.cos(th) * R * .86, Math.sin(a) * Math.sin(th) * R * 1.01]; }), .015, P.wall, { nu: 4, ns: 12 }); } return g; };
    B.solar = (n = 3) => { const g = new Geo(); for (let k = 0; k < n; k++) { g.part(t => { t.box(0, 0, 0, 1.0, .025, .45, (p) => (fract(p[0] * 9) < .08 || fract(p[2] * 7 + .5) < .08 ? hexc('#8291AE') : hexc('#1B2A50'))); }, [0, .35, k * .62 - (n - 1) * .31], [.55, 0, 0]); for (const x of [-.4, .4]) g.box(x, 0, k * .62 - (n - 1) * .31, .04, .35, .04, P.metal); } return g; };
    B.turbineTower = () => { const g = new Geo(); g.lathe([[0, 0], [.4, 0], [.4, 0], [.4, .1], [.4, .1], [.11, .1], [.06, 3.0], [.06, 3.0], [0, 3.0]], P.wall, { nu: 12 }); g.ellipsoid([0, 3.05, .05], [.11, .11, .3], P.wall, { nu: 10, nv: 6 }); return g; };
    B.blades = () => { const g = new Geo(); g.ellipsoid([0, 0, 0], [.1, .1, .12], P.wall, { nu: 8, nv: 6 }); for (let k = 0; k < 3; k++) g.part(t => t.param(2, 8, (u, v) => [(u - .5) * .16 * (1 - v * .8) + .03 * Math.sin(v * 3), .08 + v * 1.4, (u - .5) * .03], (p, n, u, v) => (v > .88 ? hexc('#E5484D') : P.wall), { two: true, up: [0, 0, 1] }), [0, 0, .1], [0, 0, k / 3 * 6.28]); return g; };
    B.dish = () => { const g = new Geo(); g.cyl(0, 0, 0, .22, .16, .4, P.wall2, { nu: 10 }); g.part(t => { t.lathe(Array.from({ length: 7 }, (_, k) => { const r = k / 6 * .62; return [r, r * r * .7]; }), P.wall, { nu: 22, two: true }); t.tube([[0, 0, 0], [0, .42, 0]], .015, P.metal, { nu: 4, ns: 1 }); t.ellipsoid([0, .44, 0], [.04, .04, .04], P.metal, { nu: 6, nv: 4 }); }, [0, .5, 0], [-.7, 0, 0]); return g; };
    B.mast = (H = 2.6) => { const g = new Geo(), R = .16, pts = [0, 2.09, 4.19]; for (const a of pts) g.tube([[Math.cos(a) * R, 0, Math.sin(a) * R], [Math.cos(a) * R * .35, H, Math.sin(a) * R * .35]], .018, hexc('#D0D6DE'), { nu: 4, ns: 1 }); for (let k = 0; k < 8; k++) { const y0 = k * H / 8, y1 = y0 + H / 8, s0 = 1 - .65 * y0 / H, s1 = 1 - .65 * y1 / H; for (let i = 0; i < 3; i++) { const a = pts[i], b = pts[(i + 1) % 3]; g.tube([[Math.cos(a) * R * s0, y0, Math.sin(a) * R * s0], [Math.cos(b) * R * s1, y1, Math.sin(b) * R * s1]], .008, hexc('#D0D6DE'), { nu: 3, ns: 1, cap: false }); } } return g; };
    B.rocket = () => { const g = new Geo(); g.cyl(0, 0, 0, .75, .75, .12, hexc('#6E737C'), { nu: 20 }); g.lathe([[0, .12], [.2, .12], [.2, .12], [.22, .3], [.22, 1.7], [.16, 2.05], [0, 2.35]], (p) => (p[1] > 1.95 || Math.abs(p[1] - .9) < .06 || Math.abs(p[1] - .5) < .04 ? P.flag : P.wall), { at: [0, .12, 0], nu: 18 }); for (let k = 0; k < 4; k++) g.part(t => t.tri([0, 0, 0], [0, .55, 0], [.32, -.05, 0], P.flag, [0, 0, 1]).tri([0, 0, .01], [.32, -.05, .01], [0, .55, .01], P.flag, [0, 0, -1]), [0, .28, 0], [0, k * Math.PI / 2, 0], 1); g.cyl(0, .12, 0, .14, .2, .16, hexc('#3A3E45'), { nu: 10 }); g.put(B.mast(2.6), [.62, .12, 0]); for (const y of [1.2, 1.9]) g.box(.42, .12 + y, 0, .4, .04, .08, hexc('#D0D6DE')); return g; };
    B.helipad = () => { const g = new Geo(); g.cyl(0, 0, 0, .82, .82, .08, (p, n) => { if (n[1] < .5) return hexc('#3A3E45'); const r = Math.hypot(p[0], p[2]), x = Math.abs(p[0]), z = Math.abs(p[2]); const H = (x > .14 && x < .2 && z < .26) || (x < .2 && z < .03); return (r > .58 && r < .64) || H ? hexc('#F2F2EE') : hexc('#596069'); }, { nu: 32 }); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.ellipsoid([Math.cos(a) * .76, .1, Math.sin(a) * .76], [.03, .03, .03], lit(P.accent, 2), { nu: 5, nv: 3 }); } return g; };
    B.containers = () => { const g = new Geo(), cols = ['#C8553D', '#2E86AB', '#F2A541', '#3A7D44', '#7A5AA6'].map(c => hexc(c)); let k = 0; for (let y = 0; y < 2; y++) for (let i = 0; i < 3 - y; i++) { const c = cols[(k++ * 2) % 5], x = (i - (2 - y) / 2) * .36 * 1.05; g.box(x, y * .4, 0, .34, .38, 1.0, c); for (let r = 0; r < 9; r++) for (const s of [-1, 1]) g.box(x + s * .172, y * .4 + .02, -.45 + r * .113, .012, .34, .02, shd(c, .78)); } return g; };
    B.walkway = (a, b) => new Geo().tube([a, b], .13, lit(P.glass, .3), { nu: 10, ns: 2 });
    // родительские
    B.gazebo = () => { const g = new Geo(); g.cyl(0, 0, 0, .75, .75, .12, P.stone, { nu: 8, flat: true }); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + Math.PI / 8; g.cyl(Math.cos(a) * .66, .12, Math.sin(a) * .66, .035, .035, .85, P.wall, { nu: 6 }); if (k) g.part(t => t.box(0, .3, 0, .5, .05, .04, P.wall), [Math.cos(a + Math.PI / 8) * .62, .12, Math.sin(a + Math.PI / 8) * .62], [0, -(a + Math.PI / 8) + Math.PI / 2, 0]); } g.lathe([[.9, .95], [.9, .95], [.85, 1.0], [0, 1.55]], (p, n, u, v) => shd(P.roof, Math.floor(u * 16) % 2 ? .92 : 1.02), { at: [0, 0, 0], nu: 8, flat: true }); g.cyl(0, 1.52, 0, .03, 0, .18, P.metal, { nu: 5 }); return g; };
    B.bed = (r, cols) => { const g = new Geo(); g.box(0, -.05, 0, 1.0, .14, .4, hexc('#6B4E36')); for (let k = 0; k < 10; k++) g.put(B.flowers(r, cols, .55), [-.42 + k * .094, .08, (k % 2 - .5) * .12]); return g; };
    B.viewTower = () => { const g = new Geo(); for (const x of [-.32, .32]) for (const z of [-.32, .32]) g.part(t => t.box(0, 0, 0, .08, 1.5, .08, P.wood), [x, 0, z], [z > 0 ? .06 : -.06, 0, x > 0 ? -.06 : .06]); for (const y of [.5, 1.0]) for (const s of [-1, 1]) { g.box(0, y, s * .3, .65, .05, .04, P.wood); g.box(s * .3, y, 0, .04, .05, .65, P.wood); } g.box(0, 1.5, 0, .95, .07, .95, P.wood); for (const s of [-1, 1]) { g.box(0, 1.57, s * .46, .95, .3, .03, P.wood); g.box(s * .46, 1.57, 0, .03, .3, .95, P.wood); } for (const x of [-.44, .44]) for (const z of [-.44, .44]) g.box(x, 1.57, z, .05, .75, .05, P.wood); g.lathe([[.7, 2.32], [.7, 2.32], [0, 2.75]], P.roof, { nu: 4, rot: Math.PI / 4, flat: true }); for (let k = 0; k < 7; k++) g.box(0, .1 + k * .2, .55 + k * .06, .45, .04, .1, P.woodD); return g; };
    B.arch = () => { const g = new Geo(); for (const x of [-.55, .55]) g.box(x, 0, 0, .3, 1.0, .3, (p) => vary(P.stone, p, .2)); g.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI; return [Math.cos(a) * .55, 1.0 + Math.sin(a) * .45, 0]; }), .15, (p) => vary(P.stone, p, .2), { nu: 6, ns: 24, flat: true }); return g; };
    // камень-насест для орла (как на референсе)
    B.perch = (r) => { const g = new Geo(); g.ellipsoid([0, .02, 0], [.5, .3, .44], (p, n) => { let c = vary(mixc(P.rock, P.rock2, .3), p, .16); if (n[1] > .8) c = shd(c, 1.12); return c; }, { nu: 12, nv: 7, jit: .1, seed: r() * 40, flatBottom: .25 }); return g; };
    return B;
  }

  /* ---------- оформление островов по мирам ---------- */
  const FLOWERS = ['#F2E9D8', '#F2B544', '#D9452B', '#B07ACF', '#FF8FB1'].map(c => hexc(c));
  const DECOR = {
    sunny: [
      // 0 Пристань
      c => { const a = c.aNext, s = c.polar(a, .8); c.pier(a, 2.4); c.put(c.B.rowboat(c.P.roof2), ...c.offset(c.polar(a, 1.35), a, .75), a + .3, 1, { y: 0, occ: false }); c.put(c.B.house({ w: .9, d: .75, wall: c.P.wood, roof: c.P.roof3 }), ...c.offset(s, a, -1.0), c.faceTo(s, a) + .4); for (let k = 0; k < 3; k++) c.put(c.B.barrel(), ...c.offset(c.polar(a, .62), a + 1.57, .45 + k * .3), k, 1, { occ: .2 }); c.put(c.B.crate(), ...c.offset(c.polar(a, .58), a - 1.57, .55), .3, 1, { occ: .25 }); },
      // 1 Рынок чудес
      c => { const P = c.P, cols = [[P.roof, P.cloth], [P.roof2, P.cloth], [P.accent, P.cloth], [hexc('#6BAF59'), P.cloth]]; cols.forEach(([a, b], k) => { const t = c.a0 + k * 1.2 - 1.8, p = [Math.cos(t) * 1.55, Math.sin(t) * 1.55]; c.put(c.B.stall(a, b), ...p, c.face(...p), 1, { occ: .6 }); }); c.add(null, () => { const t1 = c.a0 - 1.8, t2 = c.a0 + 1.8; const A = [Math.cos(t1) * 1.1, Math.sin(t1) * 1.1], Bp = [Math.cos(t2) * 1.1, Math.sin(t2) * 1.1]; c.pole(...A, 1.6); c.pole(...Bp, 1.6); return c.B.bunting(c.w3(...A, 1.55), c.w3(...Bp, 1.55), [P.flag, P.accent, P.roof2, hexc('#6BAF59')]); }); for (let k = 0; k < 4; k++) c.put(k % 2 ? c.B.barrel() : c.B.crate(), ...c.ring(1.0 + k * .08, c.a0 + Math.PI + k * .5), k, 1, { occ: .22 }); },
      // 2 Мастерская
      c => { const a = c.a0, p = [Math.cos(a) * 1.5, Math.sin(a) * 1.5]; c.put(c.B.house({ w: 1.2, d: .85, timber: true, roof: c.P.roof }), ...p, c.face(...p), 1, { occ: .8 }); const q = [Math.cos(a + 2.4) * 1.55, Math.sin(a + 2.4) * 1.55], yaw = c.face(...q); c.put(c.B.windmill(), ...q, yaw, 1, { occ: .6 }); c.spin(c.B.rotor(1.05, 4), ...q, 1.35, yaw, .55, .5); const w = [Math.cos(a - 1.5) * 1.3, Math.sin(a - 1.5) * 1.3]; for (let k = 0; k < 4; k++) c.put(c.B.log(.7, .07), ...c.offset(w, a, k * .0), a, 1, { dy: .07 + k * .12 - (k > 2 ? .1 : 0), occ: .45 }); c.put(c.B.gear(.35), ...c.ring(1.0, a - .7), 0, 1, { dy: .3, rot: [Math.PI / 2 - .3, 0, 0], occ: .3 }); },
      // 3 Пещера механизмов
      c => { const a = c.a0, p = [Math.cos(a) * 1.55, Math.sin(a) * 1.55], yaw = c.face(...p); const g = new Geo(), r = c.r; for (let k = 0; k < 6; k++) { const t = k / 6 * 6.28; g.put(c.B.rock(r, 1.0 + r() * .5, false), [Math.cos(t) * .55, 0, Math.sin(t) * .45 - .2], [0, r() * 6, 0]); } g.put(c.B.rock(r, 1.9, false), [0, .25, -.25]); g.ellipsoid([0, .1, .35], [.42, .48, .3], hexc('#0E0D0C'), { nu: 12, nv: 7 }); for (const x of [-.4, .4]) g.box(x, 0, .55, .09, .75, .09, c.P.woodD); g.box(0, .72, .55, .95, .1, .12, c.P.woodD); g.put(c.B.lamp(), [.55, 0, .75], [0, 0, 0], .6); c.put(g, ...p, yaw, 1.25, { occ: 1.3 }); const rails = new Geo(); for (const x of [-.14, .14]) rails.box(x, .03, 1.2, .03, .04, 1.4, c.P.metal); for (let k = 0; k < 8; k++) rails.box(0, 0, .6 + k * .18, .45, .04, .07, c.P.woodD); c.put(rails, ...p, yaw, 1, { occ: false }); c.put(c.B.gear(.5), ...c.ring(1.15, a + 1.0), 0, 1, { dy: .45, rot: [Math.PI / 2 - .25, .5, 0], occ: .4 }); c.put(c.B.gear(.3), ...c.ring(1.25, a + 1.35), 0, 1, { dy: .28, rot: [Math.PI / 2 - .4, .9, 0], occ: .3 }); },
      // 4 Тихий лес
      c => { c.dense = 2.2; for (let k = 0; k < 7; k++) c.put(c.B.mushroom(.9 + c.r() * .8), ...c.ring(.95 + c.r() * .9, c.r() * 6.28), c.r() * 6, 1, { occ: .1 }); c.put(c.B.stump(1.2), ...c.ring(1.1, c.a0), 0); c.put(c.B.bench(), ...c.ring(1.05, c.a0 + 1), c.face(...c.ring(1.05, c.a0 + 1)), 1, { occ: .4 }); },
      // 5 Деревня друзей
      c => { const P = c.P, roofs = [P.roof, P.roof2, P.roof3, hexc('#6E8E3A')]; roofs.forEach((rf, k) => { const t = c.a0 + k * 1.55, p = [Math.cos(t) * 1.6, Math.sin(t) * 1.6]; c.put(c.B.house({ w: .85 + (k % 2) * .2, d: .7, roof: rf, timber: k % 2 === 0 }), ...p, c.face(...p), .95, { occ: .7 }); }); c.put(c.B.well(), ...c.ring(1.05, c.a0 + .78), 0, 1, { occ: .4 }); c.put(c.B.fence([[-.5, 0], [.5, 0]]), ...c.ring(1.25, c.a0 + 2.3), c.face(...c.ring(1.25, c.a0 + 2.3)) + 1.57); c.put(c.B.flowers(c.r, FLOWERS, 1.2), ...c.ring(.95, c.a0 + 3.9), 0, 1, { occ: .2 }); },
      // 6 Мост смелых — остров разрезан ущельем
      c => { c.bridge(); },
      // 7 Маяк мечты
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.lighthouse(hexc('#F4F1EA'), hexc('#C2402E')), ...p, c.face(...p), 1, { occ: .7 }); c.put(c.B.house({ w: .8, d: .65, roof: hexc('#C2402E') }), ...c.ring(1.4, c.a0 + 1.2), c.face(...c.ring(1.4, c.a0 + 1.2)), .9, { occ: .6 }); for (let k = 0; k < 4; k++) c.put(c.B.rock(c.r, .6 + c.r() * .4), ...c.ring(2.0 + c.r() * .3, c.a0 + (k - 1.5) * .35), c.r() * 6, 1, { occ: .3 }); },
      // 8 Лагерь
      c => { const P = c.P; [hexc('#D9773A'), hexc('#5E8A4A'), hexc('#3F6F95')].forEach((col, k) => { const p = c.ring(1.5, c.a0 + (k - 1) * .95); c.put(c.B.tent(col), ...p, c.face(...p), 1, { occ: .6 }); }); c.put(c.B.campfire(), ...c.ring(.95, c.a0), 0, 1, { occ: .6 }); c.put(c.B.banner(P.flag, 1.6), ...c.ring(1.3, c.a0 + 2.6), 0, 1, { occ: .2 }); },
    ],
    adventure: [
      // 0 Бухта старта
      c => { const a = c.aNext; c.pier(a, 2.6); c.put(c.B.sailboat(c.P.cloth, hexc('#3B4F66')), ...c.offset(c.polar(a, 1.45), a, .95), a + 1.57, 1, { y: 0, occ: false, boat: true }); c.put(c.B.house({ w: 1.0, d: .8, wall: c.P.wood, roof: c.P.roof, timber: true }), ...c.offset(c.polar(a, .62), a, -1.1), c.faceTo(c.polar(a, .62), a), 1, { occ: .7 }); for (let k = 0; k < 3; k++) c.put(c.B.barrel(), ...c.offset(c.polar(a, .6), a + 1.57, .5 + k * .28), k, 1, { occ: .2 }); },
      // 1 Ярмарка увлечений
      c => { const P = c.P; [[P.accent, P.cloth], [hexc('#2E5E9E'), P.cloth], [hexc('#E8A33A'), P.cloth]].forEach(([a, b], k) => { const p = c.ring(1.55, c.a0 + (k - 1) * 1.25); c.put(c.B.roundTent(a, b), ...p, c.face(...p), 1, { occ: .7 }); }); const p = c.ring(1.5, c.a0 + 2.6); c.put(c.B.stall(P.accent, P.cloth), ...p, c.face(...p), 1, { occ: .6 }); for (let k = 0; k < 2; k++) c.put(c.B.banner(k ? P.accent : hexc('#2E5E9E'), 1.7), ...c.ring(1.0, c.a0 + Math.PI + (k - .5) * .9), 0, 1, { occ: .15 }); },
      // 2 Арсенал талантов
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.tower({ h: 2.0, r: .55 }), ...p, c.face(...p), 1, { occ: .7 }); const w = new Geo(); w.box(0, 0, 0, 1.6, .7, .3, (q) => c.vary(c.P.stone, q)); for (let k = 0; k < 6; k++) w.box(-.7 + k * .28, .7, 0, .16, .18, .3, c.P.stone); const q = c.ring(1.6, c.a0 + 1.1); c.put(w, ...q, c.face(...q), 1, { occ: .8 }); c.put(c.B.banner(c.P.flag, 1.8), ...c.ring(1.1, c.a0 - .9), 0, 1, { occ: .2 }); for (let k = 0; k < 3; k++) c.put(c.B.crate(), ...c.ring(1.05, c.a0 + 2.4 + k * .25), k, 1, { occ: .2 }); },
      // 3 Тренировочный лагерь
      c => { const a = c.a0, pts = Array.from({ length: 6 }, (_, k) => { const t = a - 1.2 + k * .48; return [Math.cos(t) * 2.0, Math.sin(t) * 2.0]; }); c.put(c.B.palisade(pts.map(([x, z]) => [x, z])), 0, 0, 0, 1, { occ: false, abs: true }); for (let k = 0; k < 2; k++) { const p = c.ring(1.35, a + (k - .5) * .9); c.put(c.B.target(), ...p, c.face(...p), 1, { occ: .35 }); } c.put(c.B.dummy(), ...c.ring(1.1, a + 1.6), 0, 1, { occ: .3 }); c.put(c.B.tent(hexc('#7A6A4E')), ...c.ring(1.5, a + 2.6), c.face(...c.ring(1.5, a + 2.6)), 1, { occ: .6 }); c.put(c.B.campfire(), ...c.ring(1.05, a + 3.6), 0, .9, { occ: .55 }); },
      // 4 Скала уверенности
      c => { const p = c.ring(1.4, c.a0), s = c.B.spire(c.r); c.put(s.g, ...p, c.face(...p), 1.5, { occ: 1.1 }); c.labelY = s.top * 1.5 + .2; },
      // 5 Город голосов
      c => { const P = c.P; for (let k = 0; k < 4; k++) { const t = c.a0 + (k - 1.5) * .8, p = [Math.cos(t) * 1.65, Math.sin(t) * 1.65]; c.put(c.B.house({ w: .8, d: .7, h: .8 + (k % 2) * .25, wall: k % 2 ? P.stone : P.wall, roof: k % 2 ? P.roof2 : P.roof }), ...p, c.face(...p), .9, { occ: .6 }); } const p = c.ring(1.5, c.a0 + 2.9); c.put(c.B.tower({ h: 2.3, r: .38, roof: P.roof2 }), ...p, c.face(...p), 1, { occ: .55 }); c.put(c.B.well(), ...c.ring(1.0, c.a0 + Math.PI), 0, 1, { occ: .4 }); },
      // 6 Перекрёсток решений
      c => { const p = c.ring(.95, c.a0); c.put(c.B.signpost([c.P.wood, shd(c.P.wood, 1.2), c.P.woodD]), ...p, c.a0, 1, { occ: .3 }); for (const t of [c.a0 - 1.9, c.a0 + .2, c.a0 + 2.3]) c.paths.push([p, [Math.cos(t) * 2.6, Math.sin(t) * 2.6], .22]); for (const t of [c.a0 + 1.2, c.a0 - .9]) c.put(c.B.lamp(), ...c.ring(1.25, t), 0, 1, { occ: .2 }); },
      // 7 Обсерватория будущего
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.observatory(), ...p, c.face(...p), 1, { occ: .8 }); c.put(c.B.telescope(), ...c.ring(1.05, c.a0 + 1.4), c.a0, 1, { occ: .3 }); c.put(c.B.house({ w: .8, d: .65, wall: c.P.stone, roof: c.P.roof2 }), ...c.ring(1.5, c.a0 - 1.4), c.face(...c.ring(1.5, c.a0 - 1.4)), .9, { occ: .6 }); },
      // 8 База снабжения
      c => { const a = c.aNext; c.pier(a, 2.0); const p = c.ring(1.5, c.a0 === a ? a + 2 : c.a0); c.put(c.B.warehouse(), ...p, c.face(...p), 1, { occ: 1.0 }); c.put(c.B.crane(), ...c.offset(c.polar(a, .7), a, .7), a + Math.PI, 1, { occ: .3 }); for (let k = 0; k < 5; k++) c.put(k % 2 ? c.B.barrel() : c.B.crate(), ...c.ring(1.05, a - 1.2 - k * .22), k, 1, { occ: .2 }); },
    ],
    future: [
      // 0 Точка отсчёта
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.helipad(), ...p, 0, 1, { occ: .85 }); c.put(c.B.module(1.0, .7, .5), ...c.ring(1.5, c.a0 + 1.6), c.face(...c.ring(1.5, c.a0 + 1.6)), 1, { occ: .7 }); c.mast(...c.ring(1.4, c.a0 - 1.5), 2.4); },
      // 1 Лаборатория интересов
      c => { const p1 = c.ring(1.5, c.a0), p2 = c.ring(1.55, c.a0 + 1.5); c.put(c.B.module(1.3, .8, .55), ...p1, c.face(...p1), 1, { occ: .8 }); c.put(c.B.dome(.65), ...p2, 0, 1, { occ: .75 }); c.link(p1, p2); c.put(c.B.dish(), ...c.ring(1.4, c.a0 - 1.5), c.a0, .7, { occ: .35 }); },
      // 2 Центр компетенций
      c => { const p = c.ring(1.45, c.a0), y = c.face(...p); c.put(c.B.module(1.5, .9, .55, { solar: false }), ...p, y, 1, { occ: .95 }); c.put(c.B.module(1.0, .8, .5), ...p, y + .35, 1, { dy: .65, occ: false }); c.put(c.B.solar(3), ...c.ring(1.5, c.a0 + 1.7), c.sunYaw, 1, { occ: .7 }); },
      // 3 Штаб задач
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.module(1.3, .85, .55), ...p, c.face(...p), 1, { occ: .8 }); c.put(c.B.dish(), ...c.ring(1.55, c.a0 + 1.6), c.a0 + 2, 1.1, { occ: .55 }); c.mast(...c.ring(1.35, c.a0 - 1.5), 2.6); },
      // 4 Зал ценностей
      c => { const p = c.ring(1.4, c.a0); c.put(c.B.dome(.95), ...p, 0, 1, { occ: 1.0 }); for (let k = 0; k < 5; k++) c.put(c.B.cypress(c.r, .8), ...c.ring(1.25, c.a0 + 1.2 + k * .42), 0, 1, { occ: .25 }); for (const t of [c.a0 - 1.2, c.a0 + 3.4]) c.put(c.B.lamp(c.P.accent), ...c.ring(1.0, t), 0, 1, { occ: .2 }); },
      // 5 Стартовая площадка
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.rocket(), ...p, c.face(...p) + 1.57, 1, { occ: .9 }); c.labelY = 3.2; c.put(c.B.module(.9, .6, .45), ...c.ring(1.55, c.a0 + 1.8), c.face(...c.ring(1.55, c.a0 + 1.8)), 1, { occ: .6 }); },
      // 6 Порт самостоятельности
      c => { const a = c.aNext; c.pier(a, 2.2, 1.0); c.put(c.B.containers(), ...c.ring(1.45, a + 1.9), c.face(...c.ring(1.45, a + 1.9)) + 1.57, 1, { occ: .8 }); c.put(c.B.module(1.0, .7, .5), ...c.ring(1.45, a - 1.9), c.face(...c.ring(1.45, a - 1.9)), 1, { occ: .7 }); c.put(c.B.sailboat(c.P.cloth, c.P.wall), ...c.offset(c.polar(a, 1.4), a, -.95), a - 1.57, 1, { y: 0, occ: false, boat: true }); },
      // 7 Станция опоры
      c => { for (let k = 0; k < 2; k++) { const p = c.ring(1.55, c.a0 + (k - .5) * 1.5); c.put(c.B.turbineTower(), ...p, c.windYaw, 1, { occ: .45 }); c.spin(c.B.blades(), ...p, 3.05, c.windYaw, .35, 1.4); } c.put(c.B.solar(3), ...c.ring(1.5, c.a0 + 2.6), c.sunYaw, 1, { occ: .7 }); c.labelY = 3.6; },
      // 8 Карьерный хаб
      c => { const ps = [0, 1.3, -1.3].map(d => c.ring(1.55, c.a0 + d)); ps.forEach((p, k) => c.put(c.B.module(.9 + (k === 0) * .3, .7, .5 + (k === 0) * .2), ...p, c.face(...p), 1, { occ: .65 })); c.link(ps[0], ps[1]); c.link(ps[0], ps[2]); },
      // 9 Следующий этап
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.observatory(c.P.metal), ...p, c.face(...p), 1, { occ: .8 }); c.mast(...c.ring(1.4, c.a0 + 1.6), 2.8); c.put(c.B.helipad(), ...c.ring(1.4, c.a0 - 1.6), 0, .7, { occ: .6 }); },
    ],
    calm: [
      // 0 Остров личности — старый дуб и скамья
      c => { const p = c.ring(1.95, c.a0); c.put(c.B.oak(c.r, 1.45), ...p, 0, 1, { occ: 1.0 }); const q = c.ring(1.45, c.a0 + .45); c.put(c.B.bench(), ...q, c.face(...q), 1, { occ: .35 }); for (const t of [c.a0 - .9, c.a0 + 1.4]) c.put(c.B.lamp(), ...c.ring(1.2, t), 0, 1, { occ: .2 }); },
      // 1 Остров ожиданий — беседка и клумбы
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.gazebo(), ...p, 0, 1, { occ: .85 }); for (let k = 0; k < 3; k++) { const q = c.ring(1.2 + k * .05, c.a0 + 1.4 + k * .7); c.put(c.B.bed(c.r, FLOWERS), ...q, c.face(...q) + 1.57, 1, { occ: .45 }); } },
      // 2 Остров наблюдений — смотровая вышка
      c => { const p = c.ring(1.45, c.a0); c.put(c.B.viewTower(), ...p, c.face(...p), 1, { occ: .7 }); c.put(c.B.telescope(), ...c.ring(1.0, c.a0 + 1.3), c.a0, 1, { occ: .3 }); c.put(c.B.bench(), ...c.ring(1.15, c.a0 - 1.3), c.face(...c.ring(1.15, c.a0 - 1.3)), 1, { occ: .35 }); c.labelY = 3.1; },
      // 3 Остров близости — дом с садом
      c => { const p = c.ring(1.5, c.a0); c.put(c.B.house({ w: 1.15, d: .85, timber: true, lit: true }), ...p, c.face(...p), 1, { occ: .85 }); const f = c.ring(1.05, c.a0 + 1.2); c.put(c.B.fence([[-.6, 0], [.6, 0]]), ...f, c.face(...f) + 1.57, 1, { occ: .2 }); c.put(c.B.bed(c.r, FLOWERS), ...c.ring(1.2, c.a0 - 1.3), c.face(...c.ring(1.2, c.a0 - 1.3)) + 1.57, 1, { occ: .45 }); for (const t of [c.a0 + .7, c.a0 - .7]) c.put(c.B.lamp(), ...c.ring(1.0, t), 0, 1, { occ: .2 }); },
      // 4 Остров возраста — сад деревьев разного возраста
      c => { for (let k = 0; k < 5; k++) { const p = c.ring(1.5, c.a0 + (k - 2) * .62); c.put(c.B.oak(c.r, .45 + k * .22, c.P.leaf, c.P.leaf2), ...p, c.r() * 6, 1, { occ: .3 + k * .1 }); } c.dense = .4; },
      // 5 Остров шага — арка и дорожка из камней
      c => { const p = c.ring(1.25, c.a0); c.put(c.B.arch(), ...p, c.face(...p), 1, { occ: .5 }); const g = new Geo(); for (let k = 0; k < 6; k++) { const t = (k + 1) / 7; g.ellipsoid([0, 0, t * 1.4], [.17, .05, .14], c.vary(c.P.stone, [k, 0, 0]), { nu: 9, nv: 4, jit: .15, seed: k }); } c.put(g, ...c.ring(1.6, c.a0), c.a0 + Math.PI / 2 + Math.PI, 1, { occ: false, dy: .02 }); c.put(c.B.lighthouse(c.P.wall, c.P.roof2), ...c.ring(1.55, c.a0 + 1.9), c.face(...c.ring(1.55, c.a0 + 1.9)), .75, { occ: .6 }); },
    ],
  };
  // какие деревья растут в каждом мире
  const FLORA = {
    sunny: [['palm', 2, .1, .5], ['oak', 2, .35, 9], ['bush', 2, .25, 9], ['rock', 1, .15, 9], ['flowers', 2, .3, 9], ['tuft', 4, .2, 9]],
    adventure: [['pine', 6, .5, 9], ['rock', 3, .15, 9], ['bush', 1, .4, 9], ['tuft', 3, .3, 9]],
    future: [['cypress', 2, .3, 9], ['pine', 2, .4, 9], ['rock', 2, .15, 9], ['tuft', 4, .2, 9], ['bush', 1, .3, 9]],
    calm: [['birch', 4, .3, 9], ['oak', 1, .35, 9], ['bush', 2, .25, 9], ['flowers', 3, .3, 9], ['tuft', 3, .2, 9], ['rock', 1, .15, 9]],
  };

  /* ---------- остров: рельеф ---------- */
  function shapeOf(I, st) {
    const sd = I.seed, R = I.R;
    const rc = a => R * (1 + .4 * (fbm(Math.cos(a) * 1.3 + sd, Math.sin(a) * 1.3 + sd * 1.7, 3) - .5) + .05 * Math.sin(3 * a + sd));
    const H = (x, z) => {
      const r = Math.hypot(x, z), a = Math.atan2(z, x), d = r / rc(a);
      let h;
      if (d >= 1) h = -Math.min(1.7, (d - 1) * R * 1.1);
      else {
        const beach = .15 * Math.min(1, (1 - d) / .16), n = fbm(x * .42 + sd * 3, z * .42 - sd, 4) - .5;
        const top = st.top + n * st.rough * smooth(.15, .6, d);
        h = lerp(top, beach, smooth(st.c0, st.c1, d));
      }
      if (I.gorge) { const q = Math.abs(x * Math.cos(I.gorge.a) + z * Math.sin(I.gorge.a) - I.gorge.off); h = lerp(h, Math.min(h, -1.1), 1 - smooth(.32, .62, q)); }
      return h;
    };
    return { H, rc };
  }
  function terrain(I, S, P, paths) {
    const g = new Geo(), N = 52, ext = I.R * 1.45, st = 2 * ext / N, sd = I.seed, Hs = [];
    for (let j = 0; j <= N + 2; j++) { const row = []; for (let i = 0; i <= N + 2; i++) row.push(S.H(-ext + (i - 1) * st, -ext + (j - 1) * st)); Hs.push(row); }
    const V = [];
    for (let j = 0; j <= N; j++) {
      const row = [];
      for (let i = 0; i <= N; i++) {
        const x = -ext + i * st, z = -ext + j * st, h = Hs[j + 1][i + 1];
        const n = norm([-(Hs[j + 1][i + 2] - Hs[j + 1][i]) / (2 * st), 1, -(Hs[j + 2][i + 1] - Hs[j][i + 1]) / (2 * st)]);
        const nz = fbm(x * 1.6 + sd, z * 1.6 - sd, 3), slope = 1 - n[1];
        let c = h < 0 ? mixc(P.wet, P.seabed, smooth(0, 1.3, -h)) : mixc(P.wet, P.sand, smooth(0, .07 + nz * .05, h));
        let gr = mixc(P.grass, P.grass2, smooth(.35, .7, nz));
        gr = mixc(gr, P.forest, smooth(.6, .8, fbm(x * .7 - sd, z * .7 + sd, 2)) * .45);
        const gT = smooth(.17, .3, h + (nz - .5) * .14);
        c = mixc(c, gr, gT);
        c = mixc(c, mixc(P.rock, P.rock2, nz), smooth(.32, .55, slope + (nz - .5) * .22) * (h > .1 ? 1 : .25));
        for (const [a, b, w] of paths) { const k = 1 - smooth(w * .55, w, segDist([x, z], a, b) + (nz - .5) * .1); if (k > 0) c = mixc(c, P.dirt, k * gT * .9); }
        c = shd(c, .95 + .1 * h2(Math.floor(x * 8), Math.floor(z * 8)));
        row.push({ p: [I.x + x, h, I.z + z], n, c, h });
      }
      V.push(row);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];
      if (Math.max(a.h, b.h, c.h, d.h) < -1.55) continue;
      const v = (q) => g.vtx(q.p, q.n, q.c);
      if ((i + j) % 2) { v(a); v(c); v(b); v(a); v(d); v(c); } else { v(a); v(d); v(b); v(b); v(d); v(c); }
    }
    return g;
  }
  // пена вдоль настоящей береговой линии; r — 0 у берега, 1 снаружи; g — координата вдоль
  function shoreRing(I, S, w0, w1, step = 150) {
    const g = new Geo(), n0 = [0, 1, 0];
    for (let k = 0; k < step; k++) {
      const a0 = k / step * 6.2832, a1 = (k + 1) / step * 6.2832, r0 = S.rc(a0), r1 = S.rc(a1);
      const pi = (a, r, d) => [I.x + Math.cos(a) * (r + d), 0, I.z + Math.sin(a) * (r + d)];
      if (S.H(Math.cos(a0) * r0 * .9, Math.sin(a0) * r0 * .9) < -.05) continue;
      const wob = a => .08 * Math.sin(a * 9 + I.seed);
      const A = pi(a0, r0, w0), Bq = pi(a1, r1, w0), C = pi(a1, r1, w1 + wob(a1)), D = pi(a0, r0, w1 + wob(a0));
      g.vtx(A, n0, [0, k / step, 0, 0]); g.vtx(Bq, n0, [0, (k + 1) / step, 0, 0]); g.vtx(C, n0, [1, (k + 1) / step, 0, 0]);
      g.vtx(A, n0, [0, k / step, 0, 0]); g.vtx(C, n0, [1, (k + 1) / step, 0, 0]); g.vtx(D, n0, [1, k / step, 0, 0]);
    }
    return g;
  }

  /* ---------- орёл ÖRLE: белоголовый орлан ---------- */
  function buildEagle() {
    const E = { body: new Geo(), head: new Geo(), eyes: new Geo(), arm: new Geo(), hand: new Geo(), legs: new Geo() };
    const c = {
      brown: hexc('#7A3D1F'), browns: ['#6A3218', '#7C4021', '#8B4A27', '#9A5730', '#73391C'].map(h => hexc(h)), chest: hexc('#A1603A'),
      wing: hexc('#6A3519'), prim: hexc('#4A2814'), edge: hexc('#C08A58'),
      white: hexc('#F5F2EC'), shade: hexc('#D5D8DE'), blue: hexc('#9FB3C9'), lid: hexc('#C4CEDA'),
      beak: hexc('#F2A531'), beakL: hexc('#FFCB5C'), beakD: hexc('#D9822A'), mouth: hexc('#4A1A12'), tongue: hexc('#D46A5E'),
      eyeW: hexc('#FBFAF6'), iris: hexc('#7A4220'), irisIn: hexc('#B8732F'), irisD: hexc('#3A1F0E'), pupil: hexc('#0E0A08'),
      brow: hexc('#1A1817'), foot: hexc('#F28A2A'), talon: hexc('#1E1E21'),
    };
    const r = rngOf(17);
    const b = E.body;
    // туловище
    b.ellipsoid([0, .5, 0], [.31, .39, .29], (p, n) => mixc(c.brown, c.chest, smooth(-.1, .6, n[2]) * smooth(.2, .7, p[1]) * .6), { nu: 24, nv: 18 });
    // перья-«чешуйки» на груди и боках
    const bc = [0, .5, 0], br = [.31, .39, .29];
    for (let row = 0; row < 11; row++) {
      const th = .6 + row * .175, cnt = 24;
      for (let k = 0; k < cnt; k++) {
        const ph = k / cnt * 6.2832 + (row % 2) * Math.PI / cnt;
        const s = [bc[0] + Math.sin(th) * Math.cos(ph) * br[0], bc[1] + Math.cos(th) * br[1], bc[2] + Math.sin(th) * Math.sin(ph) * br[2]];
        const N = norm([Math.sin(th) * Math.cos(ph) / br[0], Math.cos(th) / br[1], Math.sin(th) * Math.sin(ph) / br[2]]);
        const Td = norm([Math.cos(th) * Math.cos(ph) * br[0], -Math.sin(th) * br[1], Math.cos(th) * Math.sin(ph) * br[2]]);
        const e2 = norm(add(Td, mulS(N, .3))), e1 = norm(cross(e2, N)), e3 = cross(e1, e2);
        const front = smooth(-.2, .7, N[2]) * smooth(.3, .75, s[1]);
        const base = mixc(c.browns[Math.floor(r() * 5)], c.chest, front * .55);
        b.ellipsoid(add(add(s, mulS(N, .008)), mulS(e2, .026)), [.054, .066, .013], (p, n, u, v) => shd(base, .86 + .22 * (1 - v)), { basis: [e1, e2, e3], nu: 7, nv: 5 });
      }
    }
    // белый хвост веером и кроющие перья
    for (let k = -3; k <= 3; k++) { const a = k * .17, dir = [Math.sin(a), -.5, -Math.cos(a)]; feather(b, [Math.sin(a) * .05, .27 + Math.abs(k) * .003, -.18], dir, [Math.cos(a), 0, Math.sin(a)], .36 - .025 * Math.abs(k), .075, (p, n, u, v) => mixc(c.white, c.shade, .15 + Math.abs(u - .5) * .5), { camber: .15 }); }
    b.ellipsoid([0, .32, -.2], [.16, .09, .14], c.brown, { nu: 12, nv: 7 });
    // голова
    const h = E.head, hc = [0, 1.07, .02];
    h.ellipsoid(hc, [.37, .33, .345], (p, n) => {
      let col = mixc(c.white, c.shade, smooth(.1, -.7, n[1]) * .55);
      for (const sx of [-1, 1]) { const d = Math.hypot(p[0] - sx * .14, (p[1] - 1.125) * 1.15, (p[2] - .27) * .9); col = mixc(col, c.blue, smooth(.2, .07, d) * .5); }
      return col;
    }, { nu: 32, nv: 24 });
    // хохолок и «грива» из перьев
    for (let k = 0; k < 7; k++) { const a = -.66 + k * .22, base = [Math.sin(a) * .2, 1.3 - Math.abs(a) * .05, -.12 + Math.cos(a) * .05]; feather(h, base, [Math.sin(a) * .25, .25, -1], [Math.cos(a), 0, -Math.sin(a)], .17 + r() * .05, .06, mixc(c.white, c.shade, r() * .3), { shape: 'point', camber: .3, bend: .04 }); }
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832, front = Math.sin(a); const base = [Math.cos(a) * .27, .86 + front * .02, .02 + Math.sin(a) * .25]; feather(h, base, [Math.cos(a) * .55, -1, Math.sin(a) * .55], [-Math.sin(a), 0, Math.cos(a)], .13 + r() * .06 - (front > .7 ? .03 : 0), .055, mixc(c.white, c.shade, .1 + r() * .3), { shape: 'point', camber: .2, bend: .03 }); }
    // пух на макушке и щеках — голова «малыша»
    for (let k = 0; k < 11; k++) { const a = -1.0 + k * .2, tilt = .35 + r() * .5, base = [Math.sin(a) * .17, 1.33 + Math.cos(a) * .03, .02 + Math.cos(a) * .06 - .05]; feather(h, base, [Math.sin(a) * .7, 1, -tilt], [Math.cos(a), 0, -Math.sin(a)], .11 + r() * .06, .055, mixc(c.white, c.shade, r() * .25), { shape: 'point', camber: .35, bend: -.03 }); }
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const y = 1.0 + k * .06, base = [sx * .33, y, -.02 - k * .03]; feather(h, base, [sx, -.35 + k * .1, -.3], [0, 1, 0], .1 + r() * .04, .05, mixc(c.white, c.shade, .15 + r() * .2), { shape: 'point', camber: .3 }); }
    // брови
    for (const sx of [-1, 1]) h.tube([[sx * .045, 1.3, .31], [sx * .14, 1.33, .292], [sx * .255, 1.29, .2]], t => .052 * (1 - t * .4), c.brow, { nu: 10, ns: 14 });
    // клюв: надклювье с крючком и подклювье, улыбка
    const C1 = v => [0, 1.05 + .04 * v - .17 * v * v * v, .26 + .22 * v - .04 * v * v];
    const beakP = (C, W, Hh, lowK) => (u, v) => { const cc = C(v), tg = norm(sub(C(Math.min(1, v + .002)), C(Math.max(0, v - .002)))), up = [0, tg[2], -tg[1]], w = W(v), hh = Hh(v), a = u * 6.2832, sy = Math.sin(a) > 0 ? Math.sin(a) * hh : Math.sin(a) * hh * lowK; return [cc[0] + Math.cos(a) * w, cc[1] + up[1] * sy, cc[2] + up[2] * sy]; };
    h.param(22, 16, beakP(C1, v => .17 * (1 - Math.pow(v, 2)) + .016, v => .11 * (1 - .55 * v) + .012, .35), (p, n, u, v) => mixc(mixc(c.beak, c.beakL, smooth(.2, .9, n[1]) * .7), c.beakD, smooth(.55, 1, v) * .45), { ref: (u, v) => C1(v) });
    const C2 = v => [0, .985 - .012 * v - .03 * v * v, .27 + .19 * v];
    h.param(18, 10, beakP(C2, v => .13 * (1 - Math.pow(v, 1.6)) + .01, v => .045 * (1 - .5 * v) + .006, .9), (p, n, u, v) => mixc(c.beakD, c.beak, smooth(-.3, .6, n[1]) * .6), { ref: (u, v) => C2(v) });
    h.tube([[-.23, 1.075, .262], [-.15, 1.0, .315], [0, .978, .35], [.15, 1.0, .315], [.23, 1.075, .262]], t => .012 + .008 * Math.sin(Math.PI * t), c.mouth, { nu: 6, ns: 28 });
    // глаза: белок, янтарная радужка со зрачком, блик, верхнее веко
    for (const sx of [-1, 1]) {
      const ec = [sx * .14, 1.135, .265], E3 = E.eyes;
      E3.ellipsoid(ec, [.106, .122, .09], c.eyeW, { nu: 20, nv: 14 });
      const gz = norm([sx * .08 + .14, -.04, 1]), e1 = norm(cross([0, 1, 0], gz)), e3 = cross(e1, gz);
      const ic = add(ec, mulS(gz, .074));
      E3.ellipsoid(ic, [.054, .026, .058], (p, n, u, v) => (v < .15 ? c.pupil : v < .31 ? mixc(c.irisIn, c.iris, (v - .15) / .16) : c.irisD), { basis: [e1, gz, e3], nu: 22, nv: 14 });
      E3.ellipsoid(add(add(ic, mulS(gz, .03)), [-.018, .024, 0]), [.016, .016, .01], lit(hexc('#FFFFFF'), 1.6), { nu: 8, nv: 5 });
      E3.ellipsoid(add(add(ic, mulS(gz, .031)), [.02, -.02, 0]), [.007, .007, .005], lit(hexc('#FFFFFF'), 1.2), { nu: 6, nv: 4 });
      const lu = norm([0, 1, .38]), l1 = norm(cross(lu, [0, 0, 1])), l3 = cross(l1, lu);
      E3.ellipsoid(ec, [.113, .13, .097], (p, n) => mixc(c.white, c.lid, .55), { basis: [l1, lu, l3], nu: 20, nv: 8, t1: .7 });
    }
    // крыло (правое, вдоль +x): плечо — кроющие и второстепенные маховые
    const A = E.arm, Hd = E.hand;
    const fcol = (base, edge) => (p, n, u, v) => { const e = Math.abs(u - .5) * 2; let col = mixc(base, edge, smooth(.65, 1, e) * .55); if (e < .08) col = shd(col, 1.25); return shd(col, .85 + .2 * v); };
    A.tube([[0, 0, 0], [.2, .025, .015], [.44, 0, .03]], t => .07 * (1 - .4 * t), c.brown, { nu: 10 });
    A.param(8, 3, (u, v) => [u * .44, .01 - v * .02 + Math.sin(Math.PI * u) * .015, .04 - v * .2], c.brown, { two: true, up: [0, 1, 0] });
    for (let k = 0; k < 8; k++) feather(A, [.02 + k * .055, -.012 - k * .002, -.06], [.1 + k * .03, -.03, -1], [1, 0, 0], .37, .07, fcol(c.wing, c.edge), { camber: .12 });
    for (let k = 0; k < 7; k++) feather(A, [.04 + k * .06, .022, .01], [.12, -.08, -1], [1, 0, 0], .17, .062, fcol(c.browns[k % 5], c.chest), { camber: .18 });
    for (let k = 0; k < 7; k++) feather(A, [.07 + k * .055, .034, .04], [.1, -.12, -1], [1, 0, 0], .1, .05, fcol(c.browns[(k + 2) % 5], c.chest), { camber: .2 });
    // кисть — первостепенные маховые веером
    Hd.tube([[0, 0, .03], [.2, 0, .02], [.38, -.01, -.02]], t => .045 * (1 - .45 * t), c.brown, { nu: 8 });
    for (let k = 0; k < 7; k++) { const ang = .22 + k * .2; feather(Hd, [.02 + k * .052, -.01 - k * .003, -.01], [Math.sin(ang), -.03, -Math.cos(ang)], [Math.cos(ang), 0, Math.sin(ang)], .44 + (k < 5 ? k * .025 : (6 - k) * .04), .062, fcol(c.prim, c.edge), { camber: .1, bend: .03 }); }
    for (let k = 0; k < 6; k++) feather(Hd, [.03 + k * .06, .025, .02], [.3 + k * .1, -.06, -1], [1, 0, 0], .15, .055, fcol(c.wing, c.edge), { camber: .18 });
    // лапы: «штаны», жёлтые цевки, пальцы с когтями
    const L = E.legs;
    for (const sx of [-1, 1]) {
      L.ellipsoid([sx * .12, .2, .04], [.11, .13, .1], c.brown, { nu: 12, nv: 8 });
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; feather(L, [sx * .12 + Math.cos(a) * .08, .16, .04 + Math.sin(a) * .07], [Math.cos(a) * .3, -1, Math.sin(a) * .3], [-Math.sin(a), 0, Math.cos(a)], .09, .05, c.browns[k % 5], { shape: 'point' }); }
      L.tube([[sx * .12, .13, .06], [sx * .125, .045, .075]], .033, c.foot, { nu: 8, ns: 2 });
      const an = [sx * .125, .04, .075];
      for (const ang of [-.5, 0, .5, Math.PI]) {
        const back = ang === Math.PI, d = [Math.sin(ang + sx * .08), 0, Math.cos(ang)], l = back ? .08 : .14;
        const tip = add(add(an, mulS(d, l)), [0, -.03, 0]);
        L.tube([an, add(add(an, mulS(d, l * .55)), [0, -.012, 0]), tip], t => .03 * (1 - .35 * t), (p, n, u, v) => shd(c.foot, Math.sin(v * 22) > .6 ? .88 : 1), { nu: 7, ns: 8 });
        L.tube([tip, add(add(tip, mulS(d, .035)), [0, -.006, 0]), add(add(tip, mulS(d, .05)), [0, -.045, 0])], t => .017 * (1 - t) + .002, c.talon, { nu: 6, ns: 6 });
      }
    }
    return E;
  }

  /* ---------- сцена ---------- */
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `.w3d-pins{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.w3d-pin{position:absolute;left:0;top:0;display:flex;align-items:center;gap:6px;padding:3px;border-radius:999px;background:rgba(255,255,255,.92);box-shadow:0 2px 10px rgba(15,25,45,.22);font:600 12px/1 'Golos',system-ui,sans-serif;color:#1B2B4B;white-space:nowrap;transition:opacity .25s;will-change:transform}
.w3d-pin::after{content:'';position:absolute;left:50%;bottom:-5px;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:rgba(255,255,255,.92)}
.w3d-pin b{display:grid;place-items:center;min-width:20px;height:20px;border-radius:50%;background:#1B2B4B;color:#fff;font-size:11px}
.w3d-pin span{display:none;padding-right:6px}
.w3d-pin.cur span,.w3d-pins.all .w3d-pin span{display:inline}
.w3d-pin.cur b{background:var(--o,#FF6A3D)} .w3d-pin.done b{background:#3E9B5C}
.w3d-pin.locked{opacity:.72} .w3d-pin.cur{z-index:2}
.quest.future .w3d-pin{background:rgba(20,30,62,.9);color:#E7ECFF} .quest.future .w3d-pin::after{border-top-color:rgba(20,30,62,.9)} .quest.future .w3d-pin b{background:#3A4A80}
.quest.future .w3d-pin.cur b{background:#5CE1E6;color:#0F1730}`;
    document.head.append(s);
  }

  function create(canvas, opts) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return null;
    const P = palOf(opts.palette), st = STYLE[P.name], N = Math.max(1, opts.count || 1), names = opts.names || [];
    const decorList = DECOR[P.name], flora = FLORA[P.name], B = kit(P), rnd = rngOf(st.seed * 97 + N);

    /* --- программы --- */
    const mk = (vs, fs) => { const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }; const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    const prog = mk(VS, FS), sprog = mk(SVS, SFS);
    const UC = {}, U = n => (n in UC ? UC[n] : (UC[n] = gl.getUniformLocation(prog, n)));
    const A = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n'), c: gl.getAttribLocation(prog, 'c') };
    const SA = gl.getAttribLocation(sprog, 'p'), SU = { lvp: gl.getUniformLocation(sprog, 'lvp'), m: gl.getUniformLocation(sprog, 'm') };
    const upload = g => { const mkb = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return b; }; return { p: mkb(g.p), n: mkb(g.n), c: mkb(g.c), count: g.p.length / 3 }; };

    // карта теней
    const maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE), SM = Math.min(maxT, Math.min(window.innerWidth, window.innerHeight) < 700 ? 1024 : 2048);
    const smT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smT, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    const smOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    /* --- раскладка архипелага: извилистый маршрут без пересечений --- */
    const isl = [];
    { let ang = rnd() * 6.28, turn = rnd() < .5 ? 1 : -1;
      for (let i = 0; i < N; i++) {
        const R = 2.6 + rnd() * .7 + ([1, 5].includes(i) ? .3 : 0);
        let x = 0, z = 0;
        if (i) { for (let tr = 0; tr < 60; tr++) { const a = ang + turn * (.35 + rnd() * .5) + (tr > 20 ? (rnd() - .5) * 3 : 0), step = isl[i - 1].R + R + 2.4 + rnd() * 1.4; x = isl[i - 1].x + Math.cos(a) * step; z = isl[i - 1].z + Math.sin(a) * step; if (isl.every(o => Math.hypot(o.x - x, o.z - z) > o.R + R + 2.0)) { ang = a; break; } } if (i % 3 === 2) turn = -turn; }
        isl.push({ x, z, R, seed: 3 + i * 7.31 + st.seed });
      }
      const cx = isl.reduce((s, o) => s + o.x, 0) / N, cz = isl.reduce((s, o) => s + o.z, 0) / N; isl.forEach(o => { o.x -= cx; o.z -= cz; });
    }
    const ext = Math.max(...isl.map(o => Math.hypot(o.x, o.z) + o.R)) + 1;
    // главная ось цепочки — чтобы на обзоре весь маршрут влезал в кадр
    const axis = (() => { let sxx = 0, szz = 0, sxz = 0; isl.forEach(o => { sxx += o.x * o.x; szz += o.z * o.z; sxz += o.x * o.z; }); const a = .5 * Math.atan2(2 * sxz, sxx - szz), ca = Math.cos(a), sa = Math.sin(a); return { a, along: Math.max(...isl.map(o => Math.abs(o.x * ca + o.z * sa) + o.R)) + 1.5, perp: Math.max(...isl.map(o => Math.abs(-o.x * sa + o.z * ca) + o.R)) + 1.5 }; })();

    /* --- острова с декором --- */
    const anims = [], islB = [];
    isl.forEach((I, i) => {
      const next = isl[i + 1] || isl[i - 1], prev = isl[i - 1] || isl[i + 1];
      const aNext = next ? Math.atan2(next.z - I.z, next.x - I.x) : 0, aPrev = prev ? Math.atan2(prev.z - I.z, prev.x - I.x) : aNext + Math.PI;
      const kind = i % decorList.length;
      if (P.name === 'sunny' && kind === 6) I.gorge = { a: aNext + Math.PI / 2, off: I.R * .55 };
      const S = shapeOf(I, st); I.H = S.H; I.rc = S.rc;
      const deco = new Geo(), r = rngOf(Math.floor(I.seed * 1000));
      // основная постройка смотрит в сторону, где нет причала и тропинки
      let a0 = aNext + Math.PI * (.55 + r() * .3) * (r() < .5 ? 1 : -1);
      I.a0 = a0;
      const c = {
        P, B, r, paths: [], occ: [[0, 0, 1.25]], aNext, aPrev, a0, labelY: null, dense: 1, vary: (col, p) => shd(col, .88 + .24 * h2(Math.floor(p[0] * 13), Math.floor(p[2] * 13 + p[1] * 7))),
        sunYaw: Math.atan2(P.sun[0], P.sun[2]), windYaw: aNext + 1,
        polar: (a, k) => [Math.cos(a) * S.rc(a) * k, Math.sin(a) * S.rc(a) * k],
        ring: (rad, a) => [Math.cos(a) * rad * st.ring, Math.sin(a) * rad * st.ring],
        offset: (p, a, d) => [p[0] - Math.sin(a) * d, p[1] + Math.cos(a) * d],
        face: (lx, lz) => Math.atan2(-lx, -lz),
        faceTo: (p, a) => Math.atan2(-p[0], -p[1]),
        w3: (lx, lz, dy) => [I.x + lx, S.H(lx, lz) + dy, I.z + lz],
        ground(lx, lz, f) { const h0 = S.H(lx, lz); let m = h0; if (f) for (let k = 0; k < 6; k++) m = Math.min(m, S.H(lx + Math.cos(k) * f, lz + Math.sin(k) * f)); return Math.max(m, h0 - .22); },
        put(geo, lx, lz, yaw = 0, s = 1, o = {}) {
          const y = o.abs ? 0 : o.y != null ? o.y : c.ground(lx, lz, typeof o.occ === 'number' ? o.occ * .6 : .2) + (o.dy || 0);
          const rot = o.rot || [0, 0, 0];
          if (o.abs) deco.put(geo, [I.x, 0, I.z], [0, 0, 0]);
          else if (o.rot) deco.part(t => t.put(geo, [0, 0, 0], rot, s), [I.x + lx, y, I.z + lz], [0, yaw, 0]);
          else deco.put(geo, [I.x + lx, y, I.z + lz], [0, yaw, 0], s);
          if (o.occ !== false) c.occ.push([lx, lz, typeof o.occ === 'number' ? o.occ : .5]);
          if (o.boat) c.boat = true;
        },
        add(_, fn) { deco.put(fn()); },
        pole(lx, lz, h) { deco.cyl(I.x + lx, S.H(lx, lz) - .05, I.z + lz, .03, .025, h + .05, P.woodD, { nu: 5 }); c.occ.push([lx, lz, .15]); },
        spin(geo, lx, lz, dy, yaw, zOff, speed) { anims.push({ buf: upload(geo), m: M.of(M.T(I.x + lx, S.H(lx, lz) + dy, I.z + lz), M.Ry(yaw), M.T(0, 0, zOff)), speed, island: i }); },
        mast(lx, lz, h) { c.put(B.mast(h), lx, lz, 0, 1, { occ: .3 }); const g = new Geo(); g.ellipsoid([0, 0, 0], [.06, .06, .06], lit(hexc('#FF3B30'), 2.5), { nu: 6, nv: 4 }); anims.push({ buf: upload(g), m: M.T(I.x + lx, S.H(lx, lz) + h + .05, I.z + lz), blink: true, island: i }); },
        link(a, b) { const ya = S.H(...a) + .4, yb = S.H(...b) + .4; deco.put(B.walkway([I.x + a[0], ya, I.z + a[1]], [I.x + b[0], yb, I.z + b[1]])); },
        pier(a, L, w = .7) { const s = c.polar(a, .78); deco.put(B.pier(L, w), [I.x + s[0], 0, I.z + s[1]], [0, Math.atan2(Math.cos(a), Math.sin(a)), 0]); c.paths.push([[0, 0], s, .24]); c.occ.push([s[0], s[1], .5]); },
        bridge() {
          const g = I.gorge, nx = Math.cos(g.a), nz = Math.sin(g.a), tx = -nz, tz = nx;
          const A0 = [nx * (g.off - .85), nz * (g.off - .85)], B0 = [nx * (g.off + .85), nz * (g.off + .85)];
          const ya = S.H(...A0) + .02, yb = S.H(...B0) + .02, bg = new Geo(), pt = (t, dy = 0) => [I.x + lerp(A0[0], B0[0], t), lerp(ya, yb, t) - Math.sin(Math.PI * t) * .22 + dy, I.z + lerp(A0[1], B0[1], t)];
          for (let k = 0; k <= 14; k++) { const t = k / 14, p = pt(t); bg.part(q => q.box(0, 0, 0, .55, .04, .1, shd(P.wood, .85 + .3 * h2(k, 2))), p, [0, Math.atan2(nx, nz), 0]); }
          for (const s of [-1, 1]) { bg.tube(Array.from({ length: 9 }, (_, k) => { const p = pt(k / 8, .45 - Math.sin(Math.PI * k / 8) * .05); return [p[0] + tx * s * .3, p[1], p[2] + tz * s * .3]; }), .018, hexc('#C9B48A'), { nu: 4, ns: 24 }); for (const t of [0, 1]) { const p = pt(t); bg.cyl(p[0] + tx * s * .3, p[1] - .1, p[2] + tz * s * .3, .045, .04, .62, P.woodD, { nu: 6 }); } }
          deco.put(bg); c.paths.push([A0, [nx * (g.off - 1.8), nz * (g.off - 1.8)], .2]); c.occ.push([A0[0], A0[1], .5], [B0[0], B0[1], .5]);
          for (let k = 0; k < 4; k++) c.put(B.rock(r, .5 + r() * .5), ...[nx * (g.off + (k % 2 ? .75 : -.75)) + tx * (k < 2 ? .9 : -.9), nz * (g.off + (k % 2 ? .75 : -.75)) + tz * (k < 2 ? .9 : -.9)], r() * 6, 1, { occ: .3 });
          I.bridgeFar = B0;
        },
      };
      // тропинка к основной постройке и к причалу, если он будет
      c.paths.push([[0, 0], c.ring(1.2, a0), .2]);
      decorList[kind](c);
      // растительность
      const fl = flora.map(([k, w, hmin]) => ({ k, w: w * (k === 'tuft' || k === 'flowers' ? 1 : c.dense), hmin })), tw = fl.reduce((s, f) => s + f.w, 0);
      const count = Math.round((8 + I.R * 2.4) * (c.dense > 1 ? 1.5 : 1));
      for (let k = 0, tries = 0; k < count && tries < count * 15; tries++) {
        const a = r() * 6.28, d = .32 + Math.sqrt(r()) * .58, lx = Math.cos(a) * S.rc(a) * d, lz = Math.sin(a) * S.rc(a) * d, hh = S.H(lx, lz);
        const gx = S.H(lx + .12, lz) - S.H(lx - .12, lz), gz = S.H(lx, lz + .12) - S.H(lx, lz - .12); if (Math.hypot(gx, gz) / .24 > .75) continue;
        let pick = r() * tw, f = fl[0]; for (const q of fl) { pick -= q.w; if (pick <= 0) { f = q; break; } }
        if (hh < f.hmin) continue;
        const small = f.k === 'tuft' || f.k === 'flowers' || f.k === 'rock', rad = small ? .18 : .42;
        if (!c.occ.every(o => Math.hypot(o[0] - lx, o[1] - lz) > o[2] + rad)) continue;
        if (!small && c.paths.some(([p0, p1, w]) => segDist([lx, lz], p0, p1) < w + .25)) continue;
        if (!small && Math.hypot(lx, lz) < 1.75) continue;
        const sc = .62 + r() * .35, geo = f.k === 'flowers' ? B.flowers(r, FLOWERS) : f.k === 'tuft' ? B.tuft(r) : B[f.k](r, f.k === 'rock' ? .35 + r() * .45 : sc);
        deco.put(geo, [I.x + lx, c.ground(lx, lz, small ? 0 : .15) - (small ? 0 : .02), I.z + lz], [0, r() * 6.28, 0]);
        c.occ.push([lx, lz, small ? .12 : .32 * sc]); k++;
      }
      // камень-насест для орла
      deco.put(B.perch(r), [I.x, S.H(0, 0), I.z]);
      I.top = S.H(0, 0) + .3;
      I.labelY = c.labelY || 2.6;
      const tg = terrain(I, S, P, c.paths);
      tg.p = tg.p.concat(deco.p); tg.n = tg.n.concat(deco.n); tg.c = tg.c.concat(deco.c);
      islB.push({ land: upload(tg), foam: upload(shoreRing(I, S, -.08, .55)), glow: upload(shoreRing(I, S, .7, 1.25, 90)) });
    });

    /* --- островки, камни в море, облака, горы на горизонте --- */
    const extra = new Geo(), shallow = isl.map(o => [o.x, o.z, o.R * 1.05]);
    { const r = rngOf(st.seed * 13);
      for (let k = 0, tries = 0; k < 16 && tries < 400; tries++) {
        const a = r() * 6.28, d = r() * (ext + 6), x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (!isl.every(o => Math.hypot(o.x - x, o.z - z) > o.R * 1.35 + 2.2) || !shallow.slice(N).every(o => Math.hypot(o[0] - x, o[1] - z) > 3)) continue;
        if (isl.some((o, i) => i < N - 1 && segDist([x, z], [o.x, o.z], [isl[i + 1].x, isl[i + 1].z]) < 1.4)) continue;
        const sandy = r() < .45 && P.name !== 'adventure';
        if (sandy) { extra.ellipsoid([x, -.12, z], [.9 + r() * .5, .22, .6 + r() * .4], (p, n) => mixc(P.wet, P.sand, smooth(-.05, .08, p[1])), { nu: 14, nv: 6, jit: .2, seed: k }); const tr = P.name === 'sunny' ? B.palm(r, .75) : P.name === 'calm' ? B.birch(r, .7) : B.cypress(r, .7); extra.put(tr, [x, .05, z], [0, r() * 6, 0]); shallow.push([x, z, 1.1]); }
        else { const n = 1 + Math.floor(r() * 3); for (let q = 0; q < n; q++) extra.put(B.rock(r, .7 + r() * .9, P.name !== 'future'), [x + (r() - .5) * .8, -.15, z + (r() - .5) * .8], [0, r() * 6, 0]); if (P.name === 'adventure' && r() < .5) extra.put(B.pine(r, .7), [x, .15, z]); shallow.push([x, z, .9]); }
        k++;
      }
    }
    const extraB = upload(extra);
    const clouds = new Geo();
    { const r = rngOf(st.seed * 31); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + r(), d = ext + 10 + r() * 30, cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = 13 + r() * 8; for (let q = 0; q < 6; q++) { const s = 1.4 + r() * 1.8; clouds.ellipsoid([cx + (r() - .5) * 6, cy + (q === 0 ? .6 : r()), cz + (r() - .5) * 3], [s * 1.4, s * .8, s], (p, n) => mixc(shd(P.cloud, .8), P.cloud, clamp(n[1] * .6 + .5)), { nu: 12, nv: 8, jit: .12, seed: k * 7 + q, flatBottom: s * .35 }); } } }
    const cloudB = upload(clouds);
    const mount = new Geo();
    { const n = 180, rows = 5, Rm = 150, G = [];
      for (let j = 0; j <= rows; j++) { const row = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, hgt = 4 + 22 * Math.pow(fbm(Math.cos(a) * 3 + st.seed, Math.sin(a) * 3, 4), 2.2) * (P.name === 'calm' ? .6 : 1), t = j / rows, rr = Rm + t * 8; row.push({ p: [Math.cos(a) * rr, -2 + hgt * Math.pow(1 - t, .8) * (1 - t * .2), Math.sin(a) * rr], n: norm([-Math.cos(a), .6, -Math.sin(a)]), c: shd(P.mount, .9 + .2 * t) }); } G.push(row); }
      mount.grid(G.reverse()); }
    const mountB = upload(mount);
    // небо и море
    const sky = new Geo(); sky.ellipsoid([0, 0, 0], [300, 300, 300], [1, 1, 1, 0], { nu: 16, nv: 10 }); const skyB = upload(sky);
    const sea = new Geo(); { const S2 = 70, step = 6, o = -S2 * step / 2; for (let i = 0; i < S2; i++) for (let j = 0; j < S2; j++) { const a = [o + i * step, 0, o + j * step], b = [o + (i + 1) * step, 0, o + j * step], c = [o + (i + 1) * step, 0, o + (j + 1) * step], d = [o + i * step, 0, o + (j + 1) * step]; sea.tri(a, c, b, [1, 1, 1, 0], [0, 1, 0]); sea.tri(a, d, c, [1, 1, 1, 0], [0, 1, 0]); } }
    const seaB = upload(sea);
    const bed = new Geo(); bed.quad([-220, -1.72, -220], [220, -1.72, -220], [220, -1.72, 220], [-220, -1.72, 220], mixc(P.seabed, P.deep, .55), [0, 1, 0]); const bedB = upload(bed);

    /* --- маршрут полёта: пунктир из светящихся точек между островами --- */
    const flightY = (a, b, k) => lerp(a.top, b.top, k) + Math.sin(Math.PI * k) * 3.2;
    const route = isl.slice(0, -1).map((a, i) => { const b = isl[i + 1], g = new Geo(), d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(d / .55); for (let k = 2; k < n - 1; k++) { const t = k / n; g.ellipsoid([lerp(a.x, b.x, t), flightY(a, b, t) + .6, lerp(a.z, b.z, t)], [.065, .065, .065], lit(P.glow, 1.4), { nu: 6, nv: 4 }); } return upload(g); });
    // флажок пройденного острова
    const flagG = new Geo(); flagG.cyl(0, 0, 0, .03, .025, 1.5, hexc('#3A3F48'), { nu: 6 }); flagG.ellipsoid([0, 1.52, 0], [.05, .05, .05], P.glow, { nu: 6, nv: 4 }); flagG.param(6, 3, (u, v) => [.02 + u * .7, 1.45 - v * .38 + Math.sin(u * 4) * .03, Math.sin(u * 5.5) * .07 * u], (p, n, u) => shd(P.flag, .88 + .14 * Math.sin(u * 5.5)), { two: true, up: [0, 0, 1] });
    const flag = upload(flagG);
    // орёл
    const EG = buildEagle(), eagle = {}; for (const k in EG) eagle[k] = upload(EG[k]);

    /* --- чайки и лодки --- */
    const gull = (() => { const body = new Geo(), wing = new Geo(); body.ellipsoid([0, 0, 0], [.05, .05, .16], hexc('#F2F2F0'), { nu: 8, nv: 5 }); body.lathe([[.02, 0], [0, .06]], P.accent, { at: [0, 0, .16], nu: 5 }); wing.param(2, 3, (u, v) => [v * .32, Math.sin(v * 2.4) * .04, .05 - u * .1 - v * .04], (p, n, u, v) => (v > .75 ? hexc('#2E2E2E') : hexc('#E9EAEC')), { two: true, up: [0, 1, 0] }); return { body: upload(body), wing: upload(wing) }; })();
    const gulls = Array.from({ length: 7 }, (_, k) => { const o = isl[k % N]; return { cx: o.x + (rnd() - .5) * 4, cz: o.z + (rnd() - .5) * 4, r: 3 + rnd() * 3, y: 4 + rnd() * 3, sp: (.25 + rnd() * .2) * (rnd() < .5 ? 1 : -1), ph: rnd() * 6.28 }; });
    const boatG = upload(B.sailboat(P.cloth, P.name === 'future' ? P.wall : P.name === 'adventure' ? hexc('#7A3A2C') : hexc('#F4EFE6')));
    const boats = []; for (let tr = 0; boats.length < 3 && tr < 300; tr++) { const a = rnd() * 6.28, d = rnd() * (ext + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, rr = 2.2 + rnd(); if (isl.every(o => Math.hypot(o.x - x, o.z - z) > o.R * 1.35 + rr + 1.2) && shallow.slice(N).every(o => Math.hypot(o[0] - x, o[1] - z) > rr + 2) && boats.every(b => Math.hypot(b.x - x, b.z - z) > 6)) boats.push({ x, z, r: rr, sp: (.06 + rnd() * .04) * (rnd() < .5 ? 1 : -1), ph: rnd() * 6.28 }); }

    /* --- подписи островов --- */
    css();
    const host = canvas.parentElement, pinsEl = document.createElement('div'); pinsEl.className = 'w3d-pins'; pinsEl.setAttribute('aria-hidden', 'true');
    const pins = isl.map((_, i) => { const e = document.createElement('div'); e.className = 'w3d-pin'; e.innerHTML = `<b>${i + 1}</b><span></span>`; e.querySelector('span').textContent = names[i] || ''; pinsEl.append(e); return e; });
    if (host) host.append(pinsEl);

    /* --- состояние и камера --- */
    const isl4 = new Float32Array(28 * 4); shallow.slice(0, 28).forEach((s, k) => isl4.set([s[0], s[1], s[2], 0], k * 4));
    const state = { cur: 0, done: new Set(), free: false, eye: { yaw: isl[0].a0 + Math.PI + .3, pitch: .5, dist: 9.5 }, drag: null, from: null, to: null, tFly: 1, t0: performance.now(), eaglePos: [isl[0].x, isl[0].top, isl[0].z], camTarget: [isl[0].x, isl[0].top + .7, isl[0].z], overview: false, face: 0, blinkAt: 2, ovBlend: 0 };
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LV = { yaw: 0 };

    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    const bindMain = (buf) => { for (const k of ['p', 'n', 'c']) { if (A[k] < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.enableVertexAttribArray(A[k]); gl.vertexAttribPointer(A[k], k === 'c' ? 4 : 3, gl.FLOAT, false, 0, 0); } };
    const draw = (buf, m, mode = 0, dim = 1, fogK = 1) => { if (!buf.count) return; gl.uniformMatrix4fv(U('m'), false, m); gl.uniform1f(U('mode'), mode); gl.uniform1f(U('dim'), dim); gl.uniform1f(U('fogK'), fogK); bindMain(buf); gl.drawArrays(gl.TRIANGLES, 0, buf.count); };
    const sdraw = (buf, m) => { if (!buf.count) return; gl.uniformMatrix4fv(SU.m, false, m); gl.bindBuffer(gl.ARRAY_BUFFER, buf.p); gl.vertexAttribPointer(SA, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, buf.count); };
    const I4 = M.I();

    // позы орла
    const eagleMats = (t, flying, k) => {
      const ep = state.eaglePos, s = .95, pitch = flying ? .55 * Math.sin(Math.PI * k) + .25 : 0;
      const base = M.of(M.T(ep[0], ep[1], ep[2]), M.Ry(state.face), M.S(s), M.T(0, .5, 0), M.Rx(pitch), M.T(0, -.5, 0));
      const breath = flying ? 0 : Math.sin(t * 2.1) * .012;
      const body = M.of(base, M.T(0, .1, 0), M.S(.92 + breath, .9 + breath * 1.4, .92 + breath), M.T(0, -.1, 0));
      const look = flying ? 0 : Math.sin(t * .55) * .22 + Math.sin(t * 1.3) * .05, tilt = flying ? -.4 : Math.sin(t * .8) * .08;
      const head = M.of(base, M.T(0, .8, 0), M.Ry(look), M.Rx(tilt), M.Rz(flying ? 0 : Math.sin(t * .7) * .08), M.S(1.2), M.T(0, -.84, 0));
      const bl = state.blink > 0 ? .12 : 1;
      const eyes = M.of(head, M.T(0, 1.13, 0), M.S(1, bl, 1), M.T(0, -1.13, 0));
      const flap = flying ? Math.sin(t * 8.5) : 0, armZ = flying ? flap * .75 + .1 : -1.12 + Math.sin(t * 2.1) * .03, armY = flying ? 0 : -.75, armX = flying ? 0 : .1;
      const handZ = flying ? Math.sin(t * 8.5 - .6) * .45 : -.25, handY = flying ? 0 : .25;
      const wings = [1, -1].map(sx => { const a = M.of(base, M.T(sx * .21, .72, -.03), M.S(sx * .8, .8, .8), M.Ry(armY), M.Rx(armX), M.Rz(armZ)); return [a, M.of(a, M.T(.43, 0, .02), M.Ry(handY), M.Rz(handZ))]; });
      const legs = M.of(base, M.T(0, .27, 0), M.Rx(flying ? -1.1 : 0), M.T(0, -.27, 0));
      return { body, head, eyes, wings, legs };
    };
    const drawEagle = (E, fn) => { fn(eagle.body, E.body); fn(eagle.head, E.head); fn(eagle.legs, E.legs); for (const [a, h] of E.wings) { fn(eagle.arm, a); fn(eagle.hand, h); } };

    let raf = 0, last = 0;
    // слабое устройство: если кадры идут реже 25 в секунду, рисуем сцену грубее
    let dprMax = 1.6, slowN = 0, slowT = 0, slowAt = 0;
    const tune = now => {
      const d = now - slowAt; slowAt = now;
      if (d > 500) return;
      slowT += d;
      if (++slowN < 60) return;
      if (slowT / slowN > 40 && dprMax > .7) dprMax = dprMax > 1 ? 1 : .7;
      slowN = slowT = 0;
    };
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      tune(now);
      const t = (now - state.t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(dprMax, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      // полёт
      let flying = false, kf = 0;
      if (state.tFly < 1 && !state.from) state.tFly = 1;
      if (state.tFly < 1) {
        state.tFly = Math.min(1, state.tFly + dt / 2.4); flying = state.tFly < 1;
        const tt = state.tFly; kf = tt < .5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
        const a = state.from, b = state.to;
        state.eaglePos = [lerp(a.x, b.x, kf), lerp(a.y, b.top, kf) + Math.sin(Math.PI * kf) * 3.2, lerp(a.z, b.z, kf)];
      }
      state.blinkAt -= dt; if (state.blinkAt < 0) { state.blink = .13; state.blinkAt = 2.5 + Math.random() * 3; } if (state.blink > 0) state.blink -= dt;
      state.ovBlend += ((state.overview ? 1 : 0) - state.ovBlend) * Math.min(1, dt * 2.5);
      const tgt = state.overview ? [0, 0, 0] : [state.eaglePos[0], state.eaglePos[1] + .7, state.eaglePos[2]];
      for (let i = 0; i < 3; i++) state.camTarget[i] += (tgt[i] - state.camTarget[i]) * Math.min(1, dt * (flying ? 4 : 2.5));
      // кадр: главная постройка острова — за орлом, камера чуть покачивается
      if (!state.drag && !state.overview) { if (state.free) { if (!reduce) state.eye.yaw += dt * .03; } else { const ty = isl[state.cur].a0 + Math.PI + (reduce ? .3 : .3 + Math.sin(t * .12) * .3); let d = ty - state.eye.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); state.eye.yaw += d * Math.min(1, dt * (flying ? .9 : .6)); } }
      const asp = w / h, opitch = 1.05, port = asp < 1.05;
      const vert = (port ? axis.along : axis.perp) * Math.sin(opitch) + 2, hor = port ? axis.perp : axis.along;
      const ovDist = Math.max(vert / Math.tan(.45), hor / (Math.tan(.45) * asp)) * 1.08;
      if (state.overview && !state.drag) { const oy = axis.a + (port ? 0 : Math.PI / 2); let d = oy - state.eye.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > Math.PI / 2) d = Math.atan2(Math.sin(d + Math.PI), Math.cos(d + Math.PI)); state.eye.yaw += d * Math.min(1, dt * 2.5); }
      const dist = lerp(state.eye.dist, ovDist, state.ovBlend), pitch = lerp(state.eye.pitch, opitch, state.ovBlend), e = state.eye, ct = state.camTarget;
      const eyeP = [ct[0] + Math.cos(e.yaw) * Math.cos(pitch) * dist, ct[1] + Math.sin(pitch) * dist, ct[2] + Math.sin(e.yaw) * Math.cos(pitch) * dist];
      const vp = M.mul(M.persp(.9, asp, .1, 500), M.look(eyeP, ct, [0, 1, 0]));
      // куда смотрит орёл
      const want = flying ? Math.atan2(state.to.x - state.from.x, state.to.z - state.from.z) : Math.atan2(eyeP[0] - state.eaglePos[0], eyeP[2] - state.eaglePos[2]);
      let df = want - state.face; df = Math.atan2(Math.sin(df), Math.cos(df)); state.face += df * Math.min(1, dt * (flying ? 6 : 3));
      const E = eagleMats(t, flying, kf);
      // тени
      const L = P.sun, half = lerp(9, ext * 1.05, state.ovBlend), sc = state.overview ? [0, 0, 0] : ct;
      const lvp = M.mul(M.ortho(-half, half, -half, half, 1, 120), M.look(add(sc, mulS(L, 60)), sc, Math.abs(L[1]) > .95 ? [0, 0, 1] : [0, 1, 0]));
      if (smOk) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(sprog); for (let k = 0; k < 4; k++) gl.disableVertexAttribArray(k); gl.enableVertexAttribArray(SA); gl.uniformMatrix4fv(SU.lvp, false, lvp);
        const near = (o, pad) => Math.hypot(o.x - sc[0], o.z - sc[2]) < half * 1.42 + pad;
        islB.forEach((b, i) => { if (near(isl[i], isl[i].R * 1.5)) sdraw(b.land, I4); }); if (state.ovBlend > .5) sdraw(extraB, I4);
        anims.forEach(a => { if (near(isl[a.island], 3)) sdraw(a.buf, a.blink ? a.m : M.mul(a.m, M.Rz(t * a.speed))); });
        drawEagle(E, sdraw);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog); for (let k = 0; k < 4; k++) gl.disableVertexAttribArray(k);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smT); gl.uniform1i(U('sm'), 0);
      gl.uniformMatrix4fv(U('vp'), false, vp); gl.uniformMatrix4fv(U('lvp'), false, lvp);
      gl.uniform1f(U('t'), t); gl.uniform3fv(U('eye'), eyeP); gl.uniform3fv(U('sunDir'), L);
      for (const k of ['sunC', 'skyA', 'gndA', 'fogC', 'zen', 'hor', 'deep']) gl.uniform3fv(U(k), P[k].slice(0, 3));
      gl.uniform3fv(U('shal'), P.shal.slice(0, 3)); gl.uniform3fv(U('foamC'), P.foam.slice(0, 3)); gl.uniform3fv(U('glowC'), P.glow.slice(0, 3));
      gl.uniform1f(U('fogD'), P.fogD * (1 - .72 * state.ovBlend)); gl.uniform1f(U('expo'), P.expo); gl.uniform1f(U('stars'), P.stars); gl.uniform1f(U('smOn'), smOk ? 1 : 0); gl.uniform1f(U('smTex'), SM);
      gl.uniform1f(U('islN'), Math.min(28, shallow.length)); gl.uniform4fv(U('isl'), isl4);
      // небо
      gl.depthMask(false); draw(skyB, M.T(eyeP[0], eyeP[1], eyeP[2]), 2); gl.depthMask(true);
      draw(mountB, I4, 0, 1, .42);
      draw(cloudB, M.T(Math.sin(t * .02) * 3, 0, 0), 0, 1, .55);
      // острова
      islB.forEach((b, i) => { const locked = i > state.cur && !state.done.has(i); draw(b.land, I4, 0, locked ? .62 : 1); });
      draw(extraB, I4); draw(bedB, I4);
      anims.forEach(a => { if (a.blink && Math.sin(t * 3.2) < .2) return; const locked = a.island > state.cur && !state.done.has(a.island); draw(a.buf, a.blink ? a.m : M.mul(a.m, M.Rz(reduce ? 0 : t * a.speed)), 0, locked ? .62 : 1); });
      state.done.forEach(i => { const I = isl[i]; draw(flag, M.of(M.T(I.x + Math.cos(I.R) * .55, I.top - .3, I.z + Math.sin(I.R) * .55), M.Ry(I.seed))); });
      // лодки и чайки
      boats.forEach(b => { const a = b.ph + t * b.sp, x = b.x + Math.cos(a) * b.r, z = b.z + Math.sin(a) * b.r; draw(boatG, M.of(M.T(x, Math.sin(t * 1.3 + b.ph) * .05 - .06, z), M.Ry(Math.atan2(-Math.sin(a) * Math.sign(b.sp), Math.cos(a) * Math.sign(b.sp))), M.Rz(Math.sin(t * 1.1 + b.ph) * .05), M.S(.8))); });
      gulls.forEach(g => { const a = g.ph + t * g.sp, x = g.cx + Math.cos(a) * g.r, z = g.cz + Math.sin(a) * g.r, y = g.y + Math.sin(t * .7 + g.ph) * .4; const m = M.of(M.T(x, y, z), M.Ry(Math.atan2(-Math.sin(a) * Math.sign(g.sp), Math.cos(a) * Math.sign(g.sp))), M.Rz(Math.sign(g.sp) * .25), M.S(1.3)); const f = Math.sin(t * 5 + g.ph) * .5; draw(gull.body, m); draw(gull.wing, M.mul(m, M.Rz(f))); draw(gull.wing, M.of(m, M.S(-1, 1, 1), M.Rz(f))); });
      // орёл
      drawEagle(E, (b, m) => draw(b, m));
      draw(eagle.eyes, E.eyes);
      // маршрут
      route.forEach((b, i) => draw(b, I4, 0, i < state.cur || state.done.has(i) ? 1 : .3));
      // вода, пена и подсветка текущего острова (с прозрачностью)
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      draw(seaB, I4, 1);
      gl.depthMask(false);
      islB.forEach(b => draw(b.foam, M.T(0, .015, 0), 3));
      if (!state.overview && !flying) draw(islB[state.cur].glow, M.T(0, .02, 0), 4);
      gl.depthMask(true); gl.disable(gl.BLEND);
      // подписи
      pinsEl.classList.toggle('all', state.ovBlend > .5);
      isl.forEach((I, i) => {
        const q = M.xf(vp, [I.x, I.top + I.labelY, I.z]), el = pins[i];
        if (q[3] <= 0) { el.style.opacity = 0; return; }
        const sx = (q[0] / q[3] * .5 + .5) * w, sy = (1 - (q[1] / q[3] * .5 + .5)) * h;
        const done = state.done.has(i), cur = i === state.cur && !state.overview;
        el.className = 'w3d-pin' + (cur ? ' cur' : '') + (done ? ' done' : '') + (!done && i > state.cur ? ' locked' : '');
        el.firstChild.textContent = done ? '✓' : String(i + 1);
        el.style.opacity = sx < -40 || sx > w + 40 || sy < -20 || sy > h + 20 ? 0 : 1;
        el.style.transform = `translate(${Math.round(sx)}px,${Math.round(sy)}px) translate(-50%,-100%)`;
      });
    }
    raf = requestAnimationFrame(frame);

    // вращение пальцем/мышью, приближение колесом и щипком
    const ptrs = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); if (ptrs.size === 1) state.free = true, state.drag = { x: e.clientX, y: e.clientY, yaw: state.eye.yaw, pitch: state.eye.pitch }; else { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); state.drag = null; } });
    canvas.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) state.eye.dist = clamp(state.eye.dist * pinch / d, 4.5, 18); pinch = d; return; }
      if (!state.drag) return; state.eye.yaw = state.drag.yaw + (e.clientX - state.drag.x) * .008; state.eye.pitch = clamp(state.drag.pitch + (e.clientY - state.drag.y) * .006, .12, 1.3);
    });
    const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size) state.drag = null; pinch = 0; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); state.eye.dist = clamp(state.eye.dist * (1 + e.deltaY * .0012), 4.5, 18); }, { passive: false });

    const api = {
      _state: state,
      goTo(i) {
        if (i === state.cur && state.tFly >= 1) return;
        state.from = { x: state.eaglePos[0], y: state.eaglePos[1], z: state.eaglePos[2] }; state.to = isl[i];
        state.tFly = reduce ? 1 : 0; if (reduce) state.eaglePos = [isl[i].x, isl[i].top, isl[i].z];
        state.cur = i; state.overview = false; state.free = false;
      },
      complete(i) { state.done.add(i); },
      overview(on) { state.overview = on; },
      destroy() { cancelAnimationFrame(raf); pinsEl.remove(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
    World3D._last = api;
    return api;
  }
  return { create };
})();
