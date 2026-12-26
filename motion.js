/* Mythos motion: bends the finished painting with a light mesh. No new art.
   One hidden WebGL canvas draws every creature, then each is copied to its own small 2D canvas.
   Every pose is a pure function of time, so it can be recorded and tested frame by frame. */
(function (root) {
  'use strict';
  var N = 28, PAD = 0.22, TAU = Math.PI * 2;      // N x N squares; PAD = spare room round the painting for swings
  var SPEED = 1.25;                               // how quick every movement is, menus too
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ss(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  // keyed curve: [[time, value], ...] with smooth steps between keys
  function key(k, t) {
    if (t <= k[0][0]) return k[0][1];
    for (var i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ss(k[i - 1][0], k[i][0], t);
    return k[k.length - 1][1];
  }

  /* ---------- rig: where the parts are, as fractions of the picture ---------- */
  // No rig file entry: read the outline and give it breathing, a sway from the feet and soft outer edges.
  function autoRig(px, w, h) {
    var n = 0, sx = 0, sy = 0, top = h, bot = 0, x, y, rows = [];
    for (y = 0; y < h; y++) { var c = 0; for (x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 100) { c++; sx += x; sy += y; n++; } rows[y] = c; if (c > w * 0.03) { if (y < top) top = y; bot = y; } }
    n = n || 1;
    return { auto: 1, ground: bot / h, chest: [sx / n / w, sy / n / h - 0.03, 0.2, 0.2], legs: 0.18, face: 1, parts: [], edge: 1 };
  }

  function build(rig) {
    var g = rig.ground, M = (N + 1) * (N + 1), rest = new Float32Array(M * 2), flow = new Float32Array(M), chest = new Float32Array(M), i = 0, r, c;
    for (r = 0; r <= N; r++) for (c = 0; c <= N; c++) { rest[i++] = -PAD + (1 + 2 * PAD) * c / N; rest[i++] = -PAD + (1 + 2 * PAD) * r / N; }
    var C = rig.chest;
    for (i = 0; i < M; i++) {
      var x = rest[i * 2], y = rest[i * 2 + 1], dx = (x - C[0]) / C[2], dy = (y - C[1]) / C[3];
      chest[i] = Math.exp(-(dx * dx + dy * dy));
      var f = 0;
      (rig.flow || []).forEach(function (q) { var d = Math.hypot(x - q[0], y - q[1]) / q[2]; f = Math.max(f, (q[3] || 1) * (1 - ss(0.45, 1, d))); });
      if (rig.edge) f = Math.max(f, 0.5 * ss(0.26, 0.5, Math.hypot(x - C[0], (y - C[1]))) * ss(0.02, 0.2, g - y));
      flow[i] = f;
    }
    var parts = (rig.parts || []).map(function (p) {
      var P = p.pts, len = [0], tot = 0, k;
      for (k = 1; k < P.length; k++) { tot += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); len.push(tot); }
      var J = p.joints || 3, W = [], piv = [], j;
      for (j = 0; j < J; j++) {
        var s = j / J * tot; for (k = 1; k < P.length - 1 && len[k] < s; k++);
        var u = (s - len[k - 1]) / (len[k] - len[k - 1] || 1);
        piv.push([P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u]); W.push(new Float32Array(M));
      }
      for (i = 0; i < M; i++) {
        var X = rest[i * 2], Y = rest[i * 2 + 1], best = 9, at = 0;
        for (k = 1; k < P.length; k++) {
          var ax = P[k - 1][0], ay = P[k - 1][1], bx = P[k][0] - ax, by = P[k][1] - ay, L = bx * bx + by * by;
          var q = clamp(((X - ax) * bx + (Y - ay) * by) / L, 0, 1), d = Math.hypot(X - ax - q * bx, Y - ay - q * by);
          // before the root of the part, distance counts double, so the body next to it stays put
          if (d < best) { best = d; at = len[k - 1] + q * Math.sqrt(L); }
        }
        var side = 1 - ss(p.r * 0.55, p.r * (p.soft || 1.25), best);
        for (j = 0; j < J; j++) W[j][i] = side * ss(-0.02, 1 / J, at / tot - j / J);
      }
      var tip = P[P.length - 1], up = p.up || (tip[0] < P[0][0] ? 1 : -1);
      var L = W.map(function (w) { var o = []; for (var z = 0; z < M; z++) if (w[z] >= .004) o.push(z); return new Uint16Array(o); });
      return { n: p.n, L: L, W: W, piv: piv, J: J, up: up, amp: p.amp == null ? 1 : p.amp, ph: p.ph || 0, sp: p.sp || 1 };
    });
    return { rig: rig, rest: rest, flow: flow, chest: chest, parts: parts, M: M, out: new Float32Array(M * 2) };
  }

  /* ---------- movements. "raise" is in radians: + lifts the part, whatever way the creature faces ---------- */
  var DUR = { attack: 0.95, hit: 0.6, cast: 1.5, faint: 1.6, rise: 0.8 };
  // where in a movement the blow lands (seconds), so the fight can time its damage number to it
  var CONTACT = { attack: 0.42, cast: 0.85 };

  function idle(p, t, calm, float) {
    var sp = calm ? 0.62 : 1, a = calm ? 0.75 : 1, b = Math.sin(t * TAU / 2.6 * sp);
    p.breath += 0.016 * a * b; p.chest += 0.05 * a * (0.5 + 0.5 * b);
    p.shear += 0.012 * a * Math.sin(t * TAU / 5.2 * sp + 1);
    if (float) p.ty += -0.018 * a * Math.sin(t * TAU / 3.1 * sp);
    p.part.head = function (u) { return a * (0.045 * Math.sin((t - u * 0.25) * TAU / 2.6 * sp - 0.7) + (calm ? 0.05 * Math.sin(t * TAU / 7.3) : 0.02 * Math.sin(t * TAU / 4.1))); };
    p.part.jaw = function () { return -0.05 - 0.05 * b; };
    p.part.tail = function (u) { return a * 0.34 * Math.sin((t - u * 0.45) * TAU / 2.1 * sp); };
    p.part.wing = function (u) { return a * 0.15 * Math.sin((t - u * 0.3) * TAU / (float ? 1.9 : 2.8) * sp); };
    p.part.spine = function (u) { return a * 0.2 * Math.sin((t - u * 0.9) * TAU / 3.0 * sp); };
    p.part.arm = function (u) { return a * 0.05 * Math.sin((t - u * 0.2) * TAU / 2.6 * sp + 1); };
    p.part.leg = function () { return 0; };
  }
  function add(p, n, f) { var o = p.part[n]; p.part[n] = function (u) { return (o ? o(u) : 0) + f(u); }; }
  var ACT = {
    attack: function (p, t) {
      var L = function (k, u) { return key(k, t - (u || 0) * 0.09); };
      p.crouch += key([[0, 0], [.2, .22], [.34, 0], [.42, 0], [.55, .1], [.95, 0]], t);
      p.lean += key([[0, 0], [.22, -.09], [.4, .13], [.52, .1], [.95, 0]], t);
      p.sx += key([[0, 0], [.22, -.05], [.38, .09], [.55, 0]], t);
      p.go = key([[0, 0], [.2, -.1], [.42, 1], [.52, .96], [.92, 0]], t);
      p.ty += key([[0, 0], [.22, 0], [.33, -.07], [.44, 0]], t);
      add(p, 'head', function (u) { return L([[0, 0], [.22, .2], [.4, -.26], [.55, -.1], [.95, 0]], u); });
      add(p, 'jaw', function () { return key([[0, 0], [.2, 0], [.34, -.45], [.43, .22], [.6, 0]], t); });
      add(p, 'tail', function (u) { return L([[0, 0], [.22, -.35], [.42, .55], [.95, 0]], u); });
      add(p, 'wing', function (u) { return L([[0, 0], [.24, .5], [.42, -.45], [.95, 0]], u); });
      add(p, 'spine', function (u) { return L([[0, 0], [.22, .34], [.42, -.42], [.95, 0]], u); });
      add(p, 'arm', function (u) { return L([[0, 0], [.22, .3], [.42, -.3], [.95, 0]], u); });
      add(p, 'leg', function (u) { return L([[0, 0], [.22, 0], [.36, .28], [.46, 0]], u); });
    },
    hit: function (p, t) {
      var env = key([[0, 0], [.07, 1], [.2, .8], [.6, 0]], t), sh = Math.sin(t * 70) * Math.max(0, 1 - t / .35);
      p.lean += -.13 * env; p.crouch += .16 * env; p.tx += -.05 * env + .012 * sh; p.sx += -.05 * env;
      p.flash = key([[0, 0], [.03, .85], [.17, 0]], t);
      add(p, 'head', function (u) { return key([[0, 0], [.09, .34], [.24, .1], [.6, 0]], t - u * .05); });
      add(p, 'jaw', function () { return -.3 * env; });
      add(p, 'tail', function (u) { return key([[0, 0], [.13, -.5], [.35, .2], [.6, 0]], t - u * .06); });
      add(p, 'wing', function (u) { return key([[0, 0], [.1, .4], [.3, -.12], [.6, 0]], t - u * .05); });
      add(p, 'spine', function (u) { return key([[0, 0], [.1, .3], [.3, -.1], [.6, 0]], t - u * .07); });
      add(p, 'arm', function (u) { return key([[0, 0], [.1, .25], [.6, 0]], t); });
    },
    cast: function (p, t) {
      var c = key([[0, 0], [.55, 1], [.78, 1], [.9, 0]], t), rel = key([[.72, 0], [.86, 1], [1.02, .8], [1.5, 0]], t);
      p.breath += .07 * c - .03 * rel; p.chest += .2 * c; p.lean += -.05 * c + .07 * rel; p.crouch += .1 * rel;
      p.tx += .004 * Math.sin(t * 90) * c; p.glow = key([[0, 0], [.6, .2], [.8, .26], [.9, .4], [1.4, 0]], t);
      add(p, 'head', function (u) { return .3 * c - .22 * rel; });
      add(p, 'jaw', function () { return .1 * c - .5 * rel; });
      add(p, 'tail', function (u) { return .5 * c * (1 - .3 * u) - .3 * rel; });
      add(p, 'wing', function (u) { return .5 * c - .4 * rel; });
      add(p, 'spine', function (u) { return .3 * c - .3 * rel; });
      add(p, 'arm', function (u) { return .35 * c - .2 * rel; });
    },
    faint: function (p, t) {
      var d = key([[0, 0], [.25, .25], [.4, .2], [.85, 1], [.97, .93], [1.08, 1]], t);
      p.crouch += .74 * d; p.lean += -.05 * key([[0, 0], [.2, 1], [.5, 0]], t); p.breath -= .06 * d; p.shear += .1 * d;
      p.sat = 1 - .75 * key([[.5, 0], [1.2, 1]], t); p.dark = .35 * key([[.5, 0], [1.2, 1]], t); p.alpha = 1 - key([[1.15, 0], [1.6, 1]], t);
      p.still = 1 - ss(.1, .7, t); p.drop = d;
      add(p, 'head', function (u) { return -.42 * d; });
      add(p, 'jaw', function () { return .12 * d; });
      add(p, 'tail', function (u) { return -.7 * d; });
      add(p, 'wing', function (u) { return -.6 * d; });
      add(p, 'spine', function (u) { return -.6 * d; });
      add(p, 'arm', function (u) { return -.4 * d; });
    }
  };

  function pose(rig, t, act, at, calm) {
    var p = { breath: 0, chest: 0, shear: 0, lean: 0, crouch: 0, sx: 0, tx: 0, ty: 0, go: 0, flash: 0, glow: 0, sat: 1, dark: 0, alpha: 1, drop: 0, part: {} };
    idle(p, t, calm, rig.float);
    if (act && ACT[act]) ACT[act](p, at);
    return p;
  }

  function deform(m, p, face) {
    var R = m.rest, O = m.out, i, j, k, M = m.M, g = m.rig.ground, C = m.rig.chest;
    O.set(R);
    for (k = 0; k < m.parts.length; k++) {              // children come first in the list, then what carries them
      var q = m.parts[k], f = p.part[q.n]; if (!f) continue;
      for (j = q.J - 1; j >= 0; j--) {
        var a = f((j + q.ph) / q.J) * q.up * q.amp / q.J * (q.n === 'spine' ? 1.4 : 1); if (Math.abs(a) < 1e-4) continue;
        var W = q.W[j], px = q.piv[j][0], py = q.piv[j][1];
        var Li = q.L[j]; for (var z = 0; z < Li.length; z++) { i = Li[z]; var A = a * W[i], co = Math.cos(A), si = Math.sin(A), x = O[i * 2] - px, y = O[i * 2 + 1] - py; O[i * 2] = px + x * co - y * si; O[i * 2 + 1] = py + x * si + y * co; }
      }
    }
    var legs = m.rig.legs || .001, squash = clamp(1 - p.crouch, .1, 1.2), cl = Math.cos(p.lean * face), sl = Math.sin(p.lean * face), cx = C[0], fl = m.rig.float;
    for (i = 0; i < M; i++) {
      var X = O[i * 2], Y = O[i * 2 + 1], cw = m.chest[i] * p.chest;
      X += (X - C[0]) * cw; Y += (Y - C[1]) * cw * .7;
      var H = g - Y;
      if (H > 0) {
        H *= 1 + p.breath;
        // legs fold first, the body above them keeps most of its shape
        var body = Math.max(0, H - legs), leg = Math.min(H, legs);
        if (fl) H *= 1 - p.crouch * .18; else H = leg * squash + body * (1 - p.crouch * .26);
        X += p.shear * face * H * H * 1.6;
        var lift = ss(0, .5, H), xx = X - cx;         // feet stay planted while the body leans
        X = X + (xx * (cl - 1) + H * sl) * (fl ? 1 : lift); H = H + (-xx * sl) * (fl ? 1 : lift);
      }
      O[i * 2] = cx + (X - cx) * (1 + p.sx + (p.drop && !fl ? p.drop * .06 : 0)) + p.tx * face;
      O[i * 2 + 1] = g - H + p.ty + (fl ? p.drop * .1 : 0);
    }
    return O;
  }

  /* ---------- drawing ---------- */
  var gl, cv, prog, U = {}, bPos, bUv, bFlow, bIdx, count, SIZE = 0;
  var VS = 'attribute vec2 p,u;attribute float f;varying vec2 v;varying float w;uniform float pad;void main(){v=u;w=f;vec2 q=(p+pad)/(1.+2.*pad)*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}';
  var FS = 'precision mediump float;varying vec2 v;varying float w;uniform sampler2D s;uniform float t,fl,al,sa,dk;uniform vec4 gw;' +
    'void main(){vec2 u=v;if(w>.01){u+=w*vec2(.007*sin(v.y*38.+t*4.2)+.004*sin(v.y*71.-t*6.1),.008*sin(v.x*33.+v.y*20.+t*5.3));}' +
    'vec4 c=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0.):texture2D(s,u);' +
    'float l=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(vec3(l),c.rgb,sa)*(1.-dk);c.rgb+=gw.rgb*gw.a*(c.a*.35+l*.9);c.rgb=min(c.rgb,vec3(c.a));c.rgb=mix(c.rgb,vec3(c.a),fl);gl_FragColor=c*al;}';
  function init(size) {
    cv = document.createElement('canvas'); cv.width = cv.height = SIZE = size;
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return false;
    function sh(ty, src) { var s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    ['pad', 't', 'fl', 'al', 'sa', 'dk', 'gw'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var idx = [], r, c; for (r = 0; r < N; r++) for (c = 0; c < N; c++) { var a = r * (N + 1) + c, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    count = idx.length; bIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    bPos = gl.createBuffer(); bUv = gl.createBuffer(); bFlow = gl.createBuffer();
    ['p', 'u', 'f'].forEach(function (n) { U['a' + n] = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(U['a' + n]); });
    gl.uniform1f(U.pad, PAD); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    var mine = cv; mine.addEventListener('webglcontextlost', function () { if (mine === cv) LOST = true; });
    return true;
  }

  var POOL = {}, LOST = false;           // one texture and one outline per picture, shared by every place that shows it
  function upload(e) {
    e.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e.img);
    ['MIN', 'MAG'].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + f + '_FILTER'], gl.LINEAR); });
    ['S', 'T'].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + f], gl.CLAMP_TO_EDGE); });
  }
  function ready(size) {
    if (gl && !LOST && gl.isContextLost()) LOST = true;
    if (!gl || LOST) { gl = null; LOST = false; for (var k in POOL) POOL[k].tex = null; if (!init(Math.max(512, SIZE, size))) return false; }
    if (size > SIZE) cv.width = cv.height = SIZE = size;
    return true;
  }
  function tidy() { var ks = Object.keys(POOL).filter(function (k) { return !POOL[k].n; }); while (ks.length > 12) { var e = POOL[ks.shift()]; if (gl && e.tex) gl.deleteTexture(e.tex); delete POOL[e.key]; } }

  /* A living picture. opts: rig (or null), key (picture name), size (device pixels), calm, seed, glow [r,g,b], dir (1 opponent to the right, -1 to the left) */
  function Mythos(img, opts) {
    this.o = opts = opts || {}; var px = opts.size || 320, key = opts.key || img.src;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = Math.round(px * (1 + 2 * PAD));
    this.ctx = this.canvas.getContext('2d');
    if (!ready(this.canvas.width)) throw Error('no webgl');
    var e = POOL[key];
    if (!e) {
      var rig = opts.rig;
      if (!rig) { var c = document.createElement('canvas'); c.width = c.height = 80; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 80, 80); rig = autoRig(x.getImageData(0, 0, 80, 80).data, 80, 80); }
      e = { key: key, img: img, rig: rig, m: build(rig), n: 0 }; upload(e); POOL[key] = e; tidy();
    }
    e.n++; this.e = e; this.m = e.m; this.rig = e.rig; this.seed = opts.seed || 0; this.dir = opts.dir || 1; this.act = null; this.t0 = 0; this.go = 0;
  }
  Mythos.prototype.play = function (name, now, secs) { this.act = name; this.t0 = now; this.rate = secs ? DUR[name] / secs : SPEED; return DUR[name] / this.rate; };
  Mythos.prototype.reset = function () { this.act = null; };
  Mythos.prototype.draw = function (now) {
    if (!ready(this.canvas.width)) return false; if (!this.e.tex) upload(this.e);
    var at = (now - this.t0) * (this.rate || SPEED); now *= SPEED; var act = this.act;
    if (act && at >= DUR[act] && act !== 'faint') act = this.act = null;
    var p = pose(this.rig, now + this.seed, act, at, this.o.calm), m = this.m, W = this.canvas.width, O = deform(m, p, this.dir || 1);
    this.go = p.go;                                     // 0 to 1: how far along the way to the target
    gl.viewport(0, 0, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.e.tex);
    function buf(b, d, loc, n, dyn) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); }
    buf(bPos, O, U.ap, 2); buf(bUv, m.rest, U.au, 2); buf(bFlow, m.flow, U.af, 1);
    var g = this.o.glow || [.6, .85, 1];
    gl.uniform1f(U.t, (now + this.seed) * (this.o.calm ? .7 : 1)); gl.uniform1f(U.fl, p.flash); gl.uniform1f(U.al, p.alpha); gl.uniform1f(U.sa, p.sat); gl.uniform1f(U.dk, p.dark); gl.uniform4f(U.gw, g[0], g[1], g[2], p.glow);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    this.ctx.clearRect(0, 0, W, W); this.ctx.drawImage(cv, 0, SIZE - W, W, W, 0, 0, W, W);
    return true;
  };
  Mythos.prototype.free = function () { if (this.e) { this.e.n--; this.e = null; tidy(); } };
  function real(o) { var r = {}; for (var k in o) r[k] = o[k] / SPEED; return r; }   // in real seconds
  root.MOTION = { Mythos: Mythos, DUR: real(DUR), CONTACT: real(CONTACT), SPEED: SPEED, PAD: PAD };
})(window);
