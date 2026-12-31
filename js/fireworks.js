/* Fireworks engine: lahat ng galaw ng spark ay kinukuwenta sa GPU, kaya kaya ang sampu-sampung libong spark. */
(function () {
  var STRIDE = 20;

  var VERT = [
    'attribute vec3 aVel; attribute vec4 aData; attribute vec3 aC1; attribute vec3 aC2; attribute vec4 aMisc;',
    'uniform float uTime, uScale, uMirror;',
    'varying vec3 vCol; varying float vA;',
    'float hash(float n){ return fract(sin(n)*43758.5453); }',
    'void main(){',
    '  float live = uTime - aData.x, t = live - aMisc.z, age = live / aData.y;',
    '  if (t < 0.0 || age > 1.0) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 0.0; vCol = vec3(0.0); vA = 0.0; return; }',
    '  float k = aData.w, e = (1.0 - exp(-k*t)) / k;',
    '  vec3 p = position + aVel*e; p.y -= aMisc.x*(t - e)/k;',
    '  float a = aMisc.w * (1.0 - smoothstep(0.55, 1.0, age));',
    '  float tw = aMisc.y;',
    '  a *= mix(1.0, step(0.45, hash(floor(uTime*22.0) + aVel.x*17.0 + aVel.y*31.0)) * 1.7, tw * smoothstep(0.35, 0.6, age));',
    '  vec3 c = mix(aC1, aC2, smoothstep(0.3, 0.75, age));',
    '  vCol = mix(vec3(1.25,1.2,1.1), c, smoothstep(0.0, 0.10, age + aMisc.z*0.6));',
    '  if (uMirror > 0.5) {',
    '    if (p.y < 0.0) { a = 0.0; }',
    '    float d = p.y; p.y = -p.y;',
    '    p.x += (sin(d*1.9 + uTime*1.6) * 0.22 + sin(d*4.7 - uTime*2.3) * 0.12) * (0.4 + d*0.05);',
    '    a *= 0.42;',
    '  }',
    '  vA = a;',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
    '  gl_Position = projectionMatrix * mv;',
    '  gl_PointSize = clamp(aData.z * uScale / -mv.z, 1.0, 90.0);',
    '}'
  ].join('\n');

  var FRAG = [
    'varying vec3 vCol; varying float vA;',
    'void main(){',
    '  float r = length(gl_PointCoord - 0.5) * 2.0;',
    '  if (r > 1.0) discard;',
    '  float g = pow(1.0 - r, 2.2);',
    '  float core = smoothstep(0.55, 0.0, r);',
    '  gl_FragColor = vec4((vCol*g*1.25 + mix(vCol, vec3(1.0), 0.55)*core*0.9) * vA, 1.0);',
    '}'
  ].join('\n');

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rgb(hex, k) {
    var n = parseInt(hex.slice(1), 16); k = k || 1.15;
    return [(n >> 16) / 255 * k, (n >> 8 & 255) / 255 * k, (n & 255) / 255 * k];
  }

  function Fireworks(max, quality) {
    this.max = max; this.q = quality; this.head = 0; this.time = 0;
    this.cues = []; this.flashes = []; this.flash = [0, 0, 0];
    this.buf = new Float32Array(max * STRIDE);
    for (var i = 0; i < max; i++) { this.buf[i * STRIDE + 6] = -1e4; this.buf[i * STRIDE + 7] = 1; this.buf[i * STRIDE + 9] = 1; }
    var ib = this.ib = new THREE.InterleavedBuffer(this.buf, STRIDE);
    ib.setUsage(THREE.DynamicDrawUsage);
    var g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute('aVel', new THREE.InterleavedBufferAttribute(ib, 3, 3));
    g.setAttribute('aData', new THREE.InterleavedBufferAttribute(ib, 4, 6));
    g.setAttribute('aC1', new THREE.InterleavedBufferAttribute(ib, 3, 10));
    g.setAttribute('aC2', new THREE.InterleavedBufferAttribute(ib, 3, 13));
    g.setAttribute('aMisc', new THREE.InterleavedBufferAttribute(ib, 4, 16));
    this.uTime = { value: 0 }; this.uScale = { value: 600 };
    this.lo = max; this.hi = 0;
  }

  Fireworks.prototype.makePoints = function (mirror) {
    var m = new THREE.ShaderMaterial({
      uniforms: { uTime: this.uTime, uScale: this.uScale, uMirror: { value: mirror ? 1 : 0 } },
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, depthTest: !mirror, blending: THREE.AdditiveBlending
    });
    var p = new THREE.Points(this.geo, m);
    p.frustumCulled = false; p.renderOrder = mirror ? 6 : 5;
    return p;
  };

  Fireworks.prototype.emit = function (p, v, birth, life, size, drag, c1, c2, grav, twk, lag, alpha) {
    if (this.head >= this.max) this.head = 0;
    var i = this.head++, b = this.buf, o = i * STRIDE;
    b[o] = p[0]; b[o + 1] = p[1]; b[o + 2] = p[2];
    b[o + 3] = v[0]; b[o + 4] = v[1]; b[o + 5] = v[2];
    b[o + 6] = birth; b[o + 7] = life; b[o + 8] = size; b[o + 9] = drag;
    b[o + 10] = c1[0]; b[o + 11] = c1[1]; b[o + 12] = c1[2];
    b[o + 13] = c2[0]; b[o + 14] = c2[1]; b[o + 15] = c2[2];
    b[o + 16] = grav; b[o + 17] = twk; b[o + 18] = lag; b[o + 19] = alpha;
    if (i < this.lo) this.lo = i;
    if (i > this.hi) this.hi = i;
  };

  // Isang bituin na may buntot
  Fireworks.prototype.star = function (p, v, birth, life, size, drag, c1, c2, grav, twk, ghosts, gap) {
    var n = Math.max(2, Math.round(ghosts * this.q));
    gap *= ghosts / n;
    for (var i = 0; i < n; i++) {
      var f = i / n;
      this.emit(p, v, birth, life, size * (1 - 0.55 * f), drag, c1, c2, grav, twk, i * gap, Math.pow(1 - f, 1.6) * (i ? 0.75 : 1));
    }
  };

  var at = function (p, v, k, g, t) {
    var e = (1 - Math.exp(-k * t)) / k;
    return [p[0] + v[0] * e, p[1] + v[1] * e - g * (t - e) / k, p[2] + v[2] * e];
  };
  function dir() {
    var u = Math.random() * 2 - 1, a = Math.random() * 6.2832, s = Math.sqrt(1 - u * u);
    return [Math.cos(a) * s, u, Math.sin(a) * s];
  }

  var GOLD = [1.35, 0.86, 0.32], EMBER = [0.75, 0.24, 0.05];

  Fireworks.prototype.burst = function (p, birth, type, opt) {
    opt = opt || {};
    var c1 = opt.c1 || rgb('#ff2e93'), c2 = opt.c2 || rgb('#7b5cff'), s = opt.size || 1, i, d, v, n, sp, self = this;

    if (SHAPES[type]) {
      var pts = SHAPES[type], k = 1.9;
      for (i = 0; i < pts.length; i++) {
        v = [pts[i][0] * 15 * s, pts[i][1] * 15 * s, rnd(-0.6, 0.6)];
        this.star(p, v, birth, rnd(2.3, 2.8), 0.62 * s, k, pts[i][2] ? c2 : c1, pts[i][2] ? c2 : c1, 0.7, 0.35, 4, 0.02);
      }
    } else if (type === 'willow') {
      n = Math.round(120 * s);
      for (i = 0; i < n; i++) {
        d = dir(); sp = rnd(9, 13) * s;
        this.star(p, [d[0] * sp, d[1] * sp + 2, d[2] * sp], birth, rnd(3.4, 4.8), 0.5 * s, 1.15, opt.c1 || GOLD, opt.c2 || EMBER, 4.2, 0.6, 30, 0.022);
      }
    } else if (type === 'palm') {
      n = 13;
      for (i = 0; i < n; i++) {
        var a = i / n * 6.2832 + rnd(-0.1, 0.1); sp = rnd(11, 14) * s;
        for (var j = 0; j < 3; j++) {
          this.star(p, [Math.cos(a) * sp + rnd(-.5, .5), rnd(5, 9) * s, Math.sin(a) * sp * 0.8 + rnd(-.5, .5)], birth, rnd(2.6, 3.2), 0.75 * s, 1.2, c1, GOLD, 6, 0, 24, 0.022);
        }
      }
    } else if (type === 'ring') {
      var tx = rnd(-0.9, 0.9), tz = rnd(-0.6, 0.6);
      n = 70;
      for (i = 0; i < n; i++) {
        var b = i / n * 6.2832, x = Math.cos(b), z = Math.sin(b), y = x * Math.sin(tz) + z * Math.sin(tx);
        this.star(p, [x * 15 * s, y * 15 * s, z * 15 * s], birth, 2.1, 0.6 * s, 1.8, c1, c1, 1.6, 0, 12, 0.013);
      }
      for (i = 0; i < 60; i++) {
        d = dir(); sp = rnd(5, 7) * s;
        this.star(p, [d[0] * sp, d[1] * sp, d[2] * sp], birth, 1.9, 0.5 * s, 1.8, c2, c2, 1.6, 0.4, 6, 0.02);
      }
    } else { // peony, at crackle (peony na may lagitik sa dulo)
      n = Math.round((type === 'crackle' ? 90 : 135) * Math.min(1.5, s));
      for (i = 0; i < n; i++) {
        d = dir(); sp = (i % 4 === 0 ? rnd(8, 10) : rnd(15.5, 17.5)) * s;
        v = [d[0] * sp, d[1] * sp, d[2] * sp];
        var life = rnd(1.9, 2.6);
        this.star(p, v, birth, life, 0.56 * s, 1.7, i % 4 === 0 ? c2 : c1, c2, 2.4, 0, 14, 0.014);
        if (type === 'crackle' && i % 2 === 0) {
          var q = at(p, v, 1.7, 2.4, life * 0.72);
          for (var m = 0; m < 5; m++) {
            d = dir();
            this.emit(q, [d[0] * 4, d[1] * 4, d[2] * 4], birth + life * 0.72 + rnd(0, 0.45), rnd(0.18, 0.4), 0.6, 3, [1.5, 1.4, 1.1], GOLD, 2, 1, 0, 1);
          }
        }
      }
    }
    // Silaw sa gitna
    for (i = 0; i < 3; i++) this.emit(p, [0, 0, 0], birth, 0.26, 7 * s, 1, [1.2, 1.1, 1], c1, 0, 0, 0, 0.34);
    var fc = type === 'willow' ? GOLD : c1;
    this.cue(birth, function () {
      self.flashes.push({ t: birth, c: fc, p: (opt.light === undefined ? 1 : opt.light) * s });
      if (opt.sound) window.Sound.boom(opt.sound, opt.soft);
      if (opt.sound && type === 'crackle') window.Sound.crackle(opt.sound * 0.5);
      if (opt.onBurst) opt.onBurst();
    });
  };

  // Kwitis na sasabog sa eksaktong oras
  Fireworks.prototype.launch = function (from, to, burstAt, type, opt) {
    opt = opt || {};
    var now = this.time, R = Math.max(0.3, burstAt - now), k = 0.9, f = k / (1 - Math.exp(-k * R));
    var v = [(to[0] - from[0]) * f, (to[1] - from[1]) * f, (to[2] - from[2]) * f];
    var tc = opt.trail || GOLD;
    this.star(from, v, now, R, 0.7 * (opt.size || 1), k, tc, tc, 0, 0, 44, 0.011);
    var n = Math.round(40 * this.q);
    for (var i = 0; i < n; i++) {
      var t = R * i / n, q = at(from, v, k, 0, t);
      this.emit(q, [rnd(-.8, .8), rnd(-2, 0), rnd(-.8, .8)], now + t, rnd(0.3, 0.75), 0.3, 1.5, tc, EMBER, 3, 0.6, 0, 0.9);
    }
    this.burst(to, burstAt, type, opt);
  };

  Fireworks.prototype.cue = function (t, fn) { this.cues.push({ t: t, fn: fn }); };

  Fireworks.prototype.update = function (dt) {
    this.time += dt; this.uTime.value = this.time;
    for (var i = this.cues.length - 1; i >= 0; i--) {
      if (this.cues[i].t <= this.time) { var c = this.cues.splice(i, 1)[0]; c.fn(); }
    }
    var f = this.flash; f[0] = f[1] = f[2] = 0;
    for (i = this.flashes.length - 1; i >= 0; i--) {
      var x = this.flashes[i], a = this.time - x.t;
      if (a > 1.6) { this.flashes.splice(i, 1); continue; }
      var w = Math.exp(-3.2 * a) * Math.min(1, a / 0.05) * x.p;
      f[0] += x.c[0] * w; f[1] += x.c[1] * w; f[2] += x.c[2] * w;
    }
    // Malambot na limitasyon para hindi nakakasilaw kahit sabay-sabay
    var mx = Math.max(f[0], f[1], f[2], 1e-4), lim = (1 - Math.exp(-mx * 0.8)) / mx;
    f[0] *= lim; f[1] *= lim; f[2] *= lim;
  };

  // Ipadala sa GPU ang mga bagong spark, isang beses bago mag-drawing
  Fireworks.prototype.commit = function () {
    if (this.hi >= this.lo) {
      this.ib.updateRange.offset = this.lo * STRIDE;
      this.ib.updateRange.count = (this.hi - this.lo + 1) * STRIDE;
      this.ib.needsUpdate = true;
      this.lo = this.max; this.hi = 0;
    }
  };

  Fireworks.prototype.clear = function () {
    for (var i = 0; i < this.max; i++) this.buf[i * STRIDE + 6] = -1e4;
    this.cues.length = 0; this.flashes.length = 0; this.head = 0;
    this.lo = 0; this.hi = this.max - 1;
  };

  /* Mga hugis: [x, y, gamitinAngPangalawangKulay] */
  function line(pts, n, alt, out) {
    var L = [0], i;
    for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (var j = 0; j < n; j++) {
      var d = L[L.length - 1] * j / Math.max(1, n - 1); i = 1;
      while (i < L.length - 1 && L[i] < d) i++;
      var f = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, alt]);
    }
  }
  function arc(cx, cy, r, a0, a1, n, alt, out, ry) {
    for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * (ry || r), alt]); }
  }
  var PI = Math.PI, SHAPES = {};
  (function () {
    var o = [], i, t;
    for (i = 0; i < 90; i++) {
      t = i / 90 * 2 * PI;
      o.push([0.062 * 16 * Math.pow(Math.sin(t), 3), 0.062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.1, i % 3 === 0]);
    }
    SHAPES.heart = o;

    // Mukhang tawang-tawa
    o = []; arc(0, 0, 1, 0, 2 * PI, 70, 0, o);
    arc(-0.38, 0.18, 0.2, 0, PI, 12, 1, o); arc(0.38, 0.18, 0.2, 0, PI, 12, 1, o);
    line([[-0.55, -0.15], [0.55, -0.15]], 18, 1, o); arc(0, -0.15, 0.55, PI, 2 * PI, 24, 1, o);
    SHAPES.smile = o;

    // Motor na naka-open pipe
    o = [];
    arc(-0.72, -0.35, 0.36, 0, 2 * PI, 34, 0, o); arc(0.78, -0.35, 0.36, 0, 2 * PI, 34, 0, o);
    line([[-1.15, 0.42], [-0.35, 0.22], [0.1, 0.12], [0.18, -0.1], [-0.3, 0.02], [-1.0, 0.25], [-1.15, 0.42]], 40, 1, o);
    line([[0.1, 0.0], [0.3, -0.15], [0.58, 0.3]], 14, 1, o);
    line([[0.42, 0.45], [0.58, 0.3], [0.78, -0.35]], 16, 0, o);
    line([[0.15, -0.35], [-0.1, -0.5], [-1.2, -0.3]], 20, 1, o);
    SHAPES.motor = o;

    o = [];
    var st = []; for (i = 0; i <= 10; i++) { t = PI / 2 + i * PI / 5; var r = i % 2 ? 0.42 : 1.05; st.push([Math.cos(t) * r, Math.sin(t) * r]); }
    line(st, 80, 0, o); SHAPES.star = o;
  })();

  Fireworks.rgb = rgb; Fireworks.rnd = rnd; Fireworks.GOLD = GOLD; Fireworks.EMBER = EMBER;
  window.Fireworks = Fireworks;
})();
