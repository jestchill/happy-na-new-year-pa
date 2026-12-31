/* Cartoon (toon-shaded) na motor na naka open pipe, gawa lahat sa code. Harap = +x, taas = +y, kanan = +z. */
(function () {
  var V3 = THREE.Vector3;

  // Iisang ilaw at kulay para sa buong kalye
  var U = {
    uL: { value: new V3(-0.35, 0.85, 0.6).normalize() },
    uLight: { value: new THREE.Color(1.0, 0.95, 0.88) },
    uShadow: { value: new THREE.Color(0.36, 0.3, 0.5) },
    uFlash: { value: new V3() },
    uDim: { value: 1 },
    uRes: { value: new THREE.Vector2(1280, 720) }
  };

  var TOON_V = [
    'attribute vec3 color; attribute float aShine;',
    'varying vec3 vN, vC, vW; varying float vS;',
    'void main(){ vC = color; vS = aShine; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }'
  ].join('\n');
  var TOON_F = [
    'uniform vec3 uL, uLight, uShadow, uFlash; uniform float uDim;',
    'varying vec3 vN, vC, vW; varying float vS;',
    'void main(){',
    '  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);',
    '  float d = dot(N, uL)*0.5 + 0.5;',
    '  float b = smoothstep(0.42,0.44,d)*0.55 + smoothstep(0.74,0.76,d)*0.45;',
    '  vec3 c = vC * mix(uShadow, uLight, b) * uDim;',
    '  float up = smoothstep(0.52,0.56, dot(N, normalize(vec3(0.0,0.75,-0.65)))*0.5+0.5);',
    '  c += (vC*0.75 + 0.08) * uFlash * up;',
    '  float rim = smoothstep(0.66,0.70, 1.0 - max(dot(N,V),0.0));',
    '  c += rim * (vec3(0.16,0.12,0.26)*uDim + uFlash*0.3) * smoothstep(0.35,0.5,N.y*0.5+0.5);',
    '  vec3 H = normalize(uL + V);',
    '  c += smoothstep(0.955,0.965, dot(N,H)) * vS * 0.75 * uDim;',
    '  float chrome = smoothstep(0.02,0.05, sin(N.y*7.0 + N.x*2.0)) * step(0.75, vS);',
    '  c *= 1.0 - chrome*0.28;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');
  var OUT_V = [
    'attribute vec3 aSmooth; uniform vec2 uRes; uniform float uWidth;',
    'void main(){',
    '  vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);',
    '  vec3 n = normalize(normalMatrix * aSmooth);',
    '  vec2 d = normalize(vec2(projectionMatrix[0][0]*n.x, projectionMatrix[1][1]*n.y) + 1e-5);',
    '  float w = uWidth * clamp(5.0/p.w, 0.22, 1.25) * (uRes.y/900.0);',
    '  p.xy += d * w * 2.0 / uRes * p.w;',
    '  gl_Position = p;',
    '}'
  ].join('\n');

  var toonMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: TOON_V, fragmentShader: TOON_F });
  function outlineMat(w) {
    return new THREE.ShaderMaterial({
      uniforms: { uRes: U.uRes, uWidth: { value: w } }, vertexShader: OUT_V,
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.055,0.035,0.075,1.0); }', side: THREE.BackSide
    });
  }
  var outMat = outlineMat(3.2), outThin = outlineMat(1.8);

  // Anino: pipi na kopya ng motor. Min-blend para hindi dumodoble ang dilim.
  var shadowMat = new THREE.ShaderMaterial({
    uniforms: { uL: U.uL, uDim: U.uDim },
    vertexShader: 'uniform vec3 uL; void main(){ vec4 w = modelMatrix*vec4(position,1.0); w.xz -= uL.xz/uL.y*w.y; w.y = 0.012; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uDim; void main(){ gl_FragColor = vec4(vec3(0.17,0.135,0.21)*uDim,1.0); }',
    blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    transparent: true, depthWrite: false, side: THREE.DoubleSide
  });

  /* ---------- Taga-buo ng geometry ---------- */
  function Kit() { this.p = []; this.n = []; this.s = []; this.c = []; this.h = []; }
  var key = function (x, y, z) { return Math.round(x * 2e3) + ',' + Math.round(y * 2e3) + ',' + Math.round(z * 2e3); };

  Kit.prototype.add = function (geo, color, shine, matrix, crease) {
    var g = geo.index ? geo.toNonIndexed() : geo;
    var a = g.attributes.position.array, n = a.length / 3, fnc = typeof color === 'function', i, j;
    var cols = [], cc = new THREE.Color();
    for (i = 0; i < n; i++) {
      var col = fnc ? color(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) : color;
      cc.set(col); cols.push(cc.r, cc.g, cc.b);
    }
    var pos = new Float32Array(a);
    if (matrix) { var v = new V3(); for (i = 0; i < n; i++) { v.fromArray(pos, i * 3).applyMatrix4(matrix).toArray(pos, i * 3); } }
    var flip = matrix && matrix.determinant() < 0;
    var fn = [], A = new V3(), B = new V3(), C = new V3(), map = {};
    for (i = 0; i < n; i += 3) {
      A.fromArray(pos, i * 3); B.fromArray(pos, i * 3 + 3); C.fromArray(pos, i * 3 + 6);
      if (flip) { for (j = 0; j < 3; j++) { var t = pos[i * 3 + 3 + j]; pos[i * 3 + 3 + j] = pos[i * 3 + 6 + j]; pos[i * 3 + 6 + j] = t; t = cols[i * 3 + 3 + j]; cols[i * 3 + 3 + j] = cols[i * 3 + 6 + j]; cols[i * 3 + 6 + j] = t; } B.fromArray(pos, i * 3 + 3); C.fromArray(pos, i * 3 + 6); }
      var f = B.clone().sub(A).cross(C.clone().sub(A)), len = f.length(); if (len > 1e-12) f.divideScalar(len);
      fn.push(f);
      for (j = 0; j < 3; j++) { var k = key(pos[(i + j) * 3], pos[(i + j) * 3 + 1], pos[(i + j) * 3 + 2]); (map[k] = map[k] || []).push([f, len]); }
    }
    var cos = Math.cos((crease === undefined ? 45 : crease) * Math.PI / 180);
    for (i = 0; i < n; i++) {
      var me = fn[Math.floor(i / 3)], N = new V3(), S = new V3(), seen = [];
      map[key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])].forEach(function (e) {
        if (e[0].dot(me) > cos) N.addScaledVector(e[0], e[1]);
        for (var q = 0; q < seen.length; q++) if (seen[q].dot(e[0]) > 0.98) return;
        seen.push(e[0]); S.add(e[0]);
      });
      N.normalize(); if (S.lengthSq() < 1e-6) S.copy(me); S.normalize();
      this.p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); this.n.push(N.x, N.y, N.z); this.s.push(S.x, S.y, S.z);
      this.h.push(shine || 0);
    }
    for (i = 0; i < cols.length; i++) this.c.push(cols[i]);
    return this;
  };
  Kit.prototype.build = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aSmooth', new THREE.Float32BufferAttribute(this.s, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aShine', new THREE.Float32BufferAttribute(this.h, 1));
    return g;
  };
  function M(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new V3(sx || 1, sy || sx || 1, sz || sx || 1));
  }
  // Silindro mula a papuntang b
  Kit.prototype.rod = function (a, b, r1, r2, color, shine, seg) {
    var A = new V3().fromArray(a), B = new V3().fromArray(b), d = B.clone().sub(A), L = d.length();
    var q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize());
    var m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new V3(1, 1, 1));
    return this.add(new THREE.CylinderGeometry(r2, r1, L, seg || 10), color, shine, m);
  };
  Kit.prototype.tube = function (pts, r, color, shine, seg, rad) {
    var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new V3().fromArray(p); }));
    return this.add(new THREE.TubeGeometry(c, seg || 20, r, rad || 9, false), color, shine);
  };
  // Patag na hugis na pinakapal; ang w(x) ang nagpapanipis papuntang buntot
  Kit.prototype.plate = function (pts, depth, bevel, color, shine, w, matrix) {
    var s = new THREE.Shape(), i;
    s.moveTo(pts[0][0], pts[0][1]); for (i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -depth / 2);
    if (w) { var a = g.attributes.position.array; for (i = 0; i < a.length; i += 3) a[i + 2] *= w(a[i], a[i + 1]); }
    return this.add(g, color, shine, matrix, 50);
  };
  Kit.prototype.box = function (x, y, z, sx, sy, sz, color, shine, rz) {
    return this.add(new THREE.BoxGeometry(sx, sy, sz), color, shine, M(x, y, z, 0, 0, rz || 0));
  };

  var CHROME = '#c9ccd6', STEEL = '#8d909c', DARK = '#26232c', RUB = '#19171d', GOLD = '#e0a92c', RED = '#e0231f';

  function wheelGeo(front) {
    var k = new Kit(), R = 0.35, i;
    k.add(new THREE.TorusGeometry(R, 0.042, 8, 34), RUB, 0.15);
    k.add(new THREE.TorusGeometry(R - 0.052, 0.016, 6, 34), CHROME, 1);
    for (i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2, b = a + (i % 2 ? 0.5 : -0.5), z = i % 4 < 2 ? 0.04 : -0.04;
      k.rod([Math.cos(b) * 0.05, Math.sin(b) * 0.05, z], [Math.cos(a) * (R - 0.055), Math.sin(a) * (R - 0.055), 0], 0.0055, 0.0055, '#e6e8ef', 0, 4);
    }
    var disc = function (r, t, z, c, s, seg) { k.add(new THREE.CylinderGeometry(r, r, t, seg || 18), c, s, M(0, 0, z, Math.PI / 2, 0, 0)); };
    disc(front ? 0.05 : 0.082, 0.12, 0, CHROME, 1);
    if (front) { disc(0.135, 0.008, 0.055, STEEL, 0.6, 16); }
    else { disc(0.12, 0.012, -0.075, GOLD, 0.6, 14); disc(0.05, 0.15, 0, STEEL, 0.6); }
    return k.build();
  }

  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  var FLAT_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
  function flatTexMat(tex) {
    return new THREE.ShaderMaterial({
      uniforms: { t: { value: tex }, uDim: U.uDim, uFlash: U.uFlash }, vertexShader: FLAT_V,
      fragmentShader: 'uniform sampler2D t; uniform float uDim; uniform vec3 uFlash; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); if (c.a < 0.45) discard; gl_FragColor = vec4(c.rgb*(uDim*0.92 + uFlash*0.12), 1.0); }',
      side: THREE.DoubleSide
    });
  }
  function glowMat(color) {
    return new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 } },
      vertexShader: 'varying vec2 vUv; uniform float k; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(0.0,0.0,0.0,1.0); mv.xy += position.xy; mv.z += 0.12; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec2 vUv; void main(){ float r = length(vUv-0.5)*2.0; float g = pow(max(0.0,1.0-r),2.6); gl_FragColor = vec4(c*g*k,1.0); }',
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
    });
  }
  function litMat(color, k) {
    return new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
      vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalMatrix*normal; vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN, vV; void main(){ float f = max(dot(normalize(vN),normalize(vV)),0.0); vec3 x = mix(c*0.55, c, smoothstep(0.25,0.3,f)); x = mix(x, mix(c,vec3(1.0),0.72), smoothstep(0.72,0.76,f)); gl_FragColor = vec4(x*k,1.0); }'
    });
  }

  var wheelF, wheelR;

  function Motor(cfg) {
    if (!wheelF) { wheelF = wheelGeo(true); wheelR = wheelGeo(false); }
    var root = this.root = new THREE.Group(), lean = this.lean = new THREE.Group(), body = this.body = new THREE.Group(), self = this;
    this.shadowMeshes = [];
    lean.position.set(-0.64, 0, 0);          // dito umiikot kapag nag-wheelie
    var inner = new THREE.Group(); inner.position.set(0.64, 0, 0);
    root.add(lean); lean.add(inner); inner.add(body);
    this.inner = inner;

    function solid(geo, parent, thin) {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(geo, thin ? outThin : outMat), new THREE.Mesh(geo, toonMat));
      var sh = new THREE.Mesh(geo, shadowMat); sh.frustumCulled = false; sh.renderOrder = 1; g.add(sh);
      self.shadowMeshes.push(sh);
      parent.add(g); return g;
    }

    var k = new Kit();
    var taper = function (x) { var t = Math.max(0, Math.min(1, (x + 1.0) / 0.95)); return 0.34 + 0.66 * Math.pow(t, 0.7); };

    // Katawan: matulis at nakataas ang puwit, gaya ng nasa litrato
    k.plate([[0.10, 0.80], [-0.36, 0.86], [-0.98, 1.04], [-1.03, 0.965], [-0.80, 0.83], [-0.46, 0.70], [-0.10, 0.585], [0.07, 0.62]], 0.24, 0.035, cfg.body, 0.5, taper);
    k.plate([[0.06, 0.785], [-0.32, 0.825], [-0.90, 0.985], [-0.72, 0.865], [-0.42, 0.755], [-0.08, 0.655]], 0.285, 0.014, cfg.panel, 0.6, taper);
    // Upuan
    k.plate([[0.13, 0.80], [0.05, 0.875], [-0.18, 0.885], [-0.36, 0.905], [-0.50, 0.975], [-0.80, 1.045], [-0.86, 1.025], [-0.42, 0.855], [-0.1, 0.80]], 0.2, 0.03, DARK, 0.25, function (x) { return 0.55 + 0.5 * Math.max(0, Math.min(1, (x + 0.86) / 0.7)); });
    // Gulugod at harap
    k.tube([[-0.05, 0.68, 0], [0.16, 0.56, 0], [0.36, 0.66, 0], [0.50, 0.90, 0]], 0.05, cfg.body, 0.5, 16);
    k.plate([[0.10, 0.66], [0.22, 0.57], [0.42, 0.68], [0.55, 0.93], [0.44, 0.96], [0.30, 0.74]], 0.12, 0.02, cfg.panel, 0.6);
    // Pilak na frame papuntang makina, gaya ng pangalawang motor sa litrato
    [-1, 1].forEach(function (s) {
      k.rod([0.44, 0.84, 0.06 * s], [0.20, 0.34, 0.10 * s], 0.017, 0.017, CHROME, 1, 7);
      k.rod([-0.02, 0.62, 0.10 * s], [-0.03, 0.34, 0.10 * s], 0.022, 0.022, CHROME, 1, 7);
      // Swingarm
      k.rod([-0.03, 0.37, 0.10 * s], [-0.68, 0.35, 0.105 * s], 0.034, 0.024, CHROME, 1, 6);
      k.box(-0.66, 0.35, 0.105 * s, 0.10, 0.055, 0.03, STEEL, 0.8);
      // Pulang shock
      var h = []; for (var i = 0; i <= 44; i++) { var t = i / 44, a = t * Math.PI * 2 * 5.5; h.push([-0.36 - 0.13 * t + Math.cos(a) * 0.036, 0.74 - 0.30 * t, 0.135 * s + Math.sin(a) * 0.036]); }
      k.tube(h, 0.0125, RED, 0.7, 66, 5);
      k.rod([-0.355, 0.755, 0.135 * s], [-0.50, 0.40, 0.135 * s], 0.014, 0.014, CHROME, 1, 6);
      // Footpeg
      k.rod([0.02, 0.33, 0.11 * s], [0.02, 0.33, 0.25 * s], 0.017, 0.017, STEEL, 0.7, 7);
    });
    k.rod([-0.64, 0.35, -0.15], [-0.64, 0.35, 0.15], 0.018, 0.018, GOLD, 0.8, 8);

    // Makina
    k.add(new THREE.CylinderGeometry(0.125, 0.125, 0.20, 18), STEEL, 0.8, M(0.05, 0.37, 0, Math.PI / 2, 0, 0));
    k.add(new THREE.CylinderGeometry(0.095, 0.095, 0.25, 16), CHROME, 1, M(0.16, 0.36, 0, Math.PI / 2, 0, 0));
    k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.265, 12), GOLD, 0.8, M(0.05, 0.37, 0, Math.PI / 2, 0, 0));
    for (var i = 0; i < 6; i++) k.box(0.235 + i * 0.032, 0.445 + i * 0.022, 0, 0.018, 0.155, 0.165, i % 2 ? STEEL : CHROME, 0.6, 0.6);
    k.box(0.43, 0.575, 0, 0.05, 0.13, 0.13, cfg.led, 0.4, 0.6);

    // OPEN PIPE. Ito ang bida.
    k.tube([[0.36, 0.47, 0.04], [0.42, 0.33, 0.09], [0.30, 0.19, 0.14], [0.05, 0.175, 0.17], [-0.16, 0.225, 0.185]], 0.034,
      function (x) { return x > 0.3 ? '#c06a2c' : x > 0.12 ? '#8a5cb8' : x > -0.05 ? '#5d86c9' : CHROME; }, 0.9, 26);
    var prof = [[0.034, 0], [0.05, 0.05], [0.095, 0.30], [0.128, 0.60], [0.142, 0.66], [0.142, 0.685], [0.118, 0.685], [0.105, 0.62], [0.08, 0.40], [0.001, 0.38]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var pA = new V3(-0.14, 0.222, 0.185), pDir = new V3(-0.955, 0.27, 0.10).normalize();
    var pm = new THREE.Matrix4().compose(pA, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), pDir), new V3(1, 1, 1));
    k.add(new THREE.LatheGeometry(prof, 22), function (x, y, z) {
      var r = Math.hypot(x, z);
      if (y > 0.37 && r < 0.0815 + (y - 0.40) * 0.12) return '#3a1512';
      if (y > 0.655) return '#f3f0ea';
      return y < 0.07 ? '#c06a2c' : y < 0.32 ? CHROME : y < 0.61 ? '#aeb2bf' : RED;
    }, 1, pm, 35);
    k.rod([-0.40, 0.31, 0.20], [-0.42, 0.62, 0.10], 0.012, 0.012, STEEL, 0.5, 6);
    this.pipeLocal = pA.clone().addScaledVector(pDir, 0.70); this.pipeDir = pDir;

    // Plaka
    k.box(-0.965, 0.83, 0, 0.02, 0.16, 0.05, DARK, 0, 0.25);
    solid(k.build(), body);

    // Harapan: tinidor, manibela, ilaw (umiikot kapag lumiliko)
    var steer = this.steer = new THREE.Group(); steer.position.set(0.50, 0.92, 0);
    inner.add(steer);
    var f = new Kit();
    [-1, 1].forEach(function (s) {
      f.rod([0.0, 0.06, 0.075 * s], [0.115, -0.32, 0.075 * s], 0.021, 0.021, CHROME, 1, 8);
      f.rod([0.10, -0.27, 0.075 * s], [0.172, -0.57, 0.075 * s], 0.029, 0.031, GOLD, 0.9, 8);
      f.tube([[-0.01, 0.09, 0], [-0.015, 0.13, 0.10 * s], [-0.07, 0.15, 0.20 * s], [-0.11, 0.15, 0.31 * s]], 0.014, STEEL, 0.8, 10, 6);
      f.rod([-0.075, 0.15, 0.21 * s], [-0.115, 0.15, 0.335 * s], 0.023, 0.023, cfg.led, 0.3, 8);
      f.rod([-0.05, 0.15, 0.20 * s], [-0.03, 0.27, 0.27 * s], 0.008, 0.008, STEEL, 0.5, 5);
      f.add(new THREE.SphereGeometry(0.045, 10, 8), DARK, 0.6, M(-0.03, 0.29, 0.28 * s, 0, 0, 0, 0.35, 0.9, 1.3));
    });
    f.rod([-0.012, 0.05, -0.10], [-0.012, 0.05, 0.10], 0.02, 0.02, STEEL, 0.8, 8);
    f.rod([0.17, -0.57, -0.11], [0.17, -0.57, 0.11], 0.015, 0.015, GOLD, 0.8, 8);
    f.add(new THREE.SphereGeometry(0.105, 14, 10), cfg.panel, 0.7, M(0.05, 0.07, 0, 0, 0, -0.3, 1.05, 1.05, 1.0));
    solid(f.build(), steer);
    this.headMat = litMat('#fff1c4', 1.0);
    var hl = new THREE.Mesh(new THREE.SphereGeometry(0.083, 14, 10), this.headMat); hl.position.set(0.105, 0.05, 0); hl.scale.set(0.75, 1, 1); steer.add(hl);
    this.headGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), glowMat('#ffe2a0')); this.headGlow.position.set(0.2, 0.05, 0); steer.add(this.headGlow);

    // Gulong
    this.wF = solid(wheelF, steer, true); this.wF.position.set(0.17, -0.527, 0);
    this.wR = solid(wheelR, inner, true); this.wR.position.set(-0.64, 0.393, 0);

    // Ilaw sa likod
    this.tailMat = litMat(cfg.led, 1.0);
    [-1, 1].forEach(function (s) {
      var t = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), self.tailMat);
      t.position.set(-0.945, 0.962, 0.036 * s); t.scale.set(1.45, 0.72, 0.62); t.rotation.set(0, 0.28 * s, -0.32); body.add(t);
    });
    this.tailGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), glowMat(cfg.led)); this.tailGlow.position.set(-1.0, 0.96, 0); body.add(this.tailGlow);

    // Init sa loob ng tambutso
    this.pipeGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), glowMat('#ff6a1a')); this.pipeGlow.position.copy(this.pipeLocal); body.add(this.pipeGlow);

    // Sticker at plaka
    var decal = canvasTex(256, 72, function (c, w, h) {
      c.font = '58px Knewave'; c.textAlign = 'center'; c.textBaseline = 'middle';
      var tw = c.measureText(cfg.decal).width, s = Math.min(1, (w - 16) / tw);
      c.translate(w / 2, h / 2 + 2); c.scale(s, 1); c.transform(1, 0, -0.15, 1, 0, 0);
      c.fillStyle = cfg.decalColor || '#ffffff'; c.fillText(cfg.decal, 0, 0);
    });
    [-1, 1].forEach(function (s) {
      var d = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.115), flatTexMat(decal));
      var g = new THREE.Group(); g.position.set(-0.27, 0.755, 0.146 * s); g.rotation.set(0, s > 0 ? -0.082 : Math.PI + 0.082, 0); d.rotation.z = s > 0 ? -0.23 : 0.23; g.add(d); body.add(g);
    });
    var plate = canvasTex(192, 96, function (c, w, h) {
      c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#17131c'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#17131c'; c.font = '700 44px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cfg.plate, w / 2, h / 2 + 5, w - 36);
    });
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.125), flatTexMat(plate));
    pl.position.set(-0.985, 0.77, 0); pl.rotation.set(0, -Math.PI / 2, 0); body.add(pl);

    this.rev = 0; this.spin = 0; this.speed = 0; this.wheelie = 0; this.squash = 0;
    this.ph = Math.random() * 10;
  }

  Motor.prototype.place = function (x, z, ry) { this.home = new V3(x, 0, z); this.ry = ry; this.root.position.set(x, 0, z); this.root.rotation.y = ry; };
  Motor.prototype.pipeWorld = function (out) { return this.body.localToWorld(out.copy(this.pipeLocal)); };
  Motor.prototype.pipeDirWorld = function (out) { return out.copy(this.pipeDir).transformDirection(this.body.matrixWorld); };

  // rev: 0..1 lakas ng makina ngayon
  Motor.prototype.update = function (dt, time, rev, moving) {
    this.rev = rev;
    var j = 0.004 + rev * 0.012, p = this.ph;
    this.body.position.y = Math.sin(time * 71 + p) * j;
    this.body.position.x = Math.sin(time * 57 + p * 2) * j * 0.6;
    this.body.rotation.z = Math.sin(time * 63 + p) * j * 0.5 - rev * 0.012;
    this.speed = moving !== undefined ? moving : rev * 26;
    this.wR.rotation.z -= this.speed * dt;
    this.wF.rotation.z -= (moving !== undefined ? moving : 0) * dt;
    this.steer.rotation.y = Math.sin(time * 41 + p) * j * 1.2 + (this.steerTo || 0);
    this.lean.rotation.z = this.wheelie;
    this.tailMat.uniforms.k.value = 0.85 + rev * 0.6;
    this.tailGlow.material.uniforms.k.value = 0.45 + rev * 0.75;
    this.headGlow.material.uniforms.k.value = 0.35 + rev * 0.3;
    this.pipeGlow.material.uniforms.k.value = 0.15 + rev * rev * 1.5;
  };

  /* ---------- Cartoon na usok at apoy ---------- */
  function Puffs(max) {
    this.max = max; this.i = 0; this.d = [];
    for (var i = 0; i < max; i++) this.d.push({ a: 1, l: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, s: 0, t: 0 });
    var g = this.geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.att = new THREE.BufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('aD', this.att);
    this.scale = { value: 600 };
    var m = new THREE.ShaderMaterial({
      uniforms: { uScale: this.scale, uDim: U.uDim, uFlash: U.uFlash },
      vertexShader: 'attribute vec4 aD; uniform float uScale; varying vec4 vD; void main(){ vD = aD; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = aD.x <= 0.0 ? 0.0 : min(aD.x*uScale/-mv.z, 400.0); if (aD.x <= 0.0) gl_Position = vec4(2.0,2.0,2.0,1.0); }',
      fragmentShader: [
        'uniform float uDim; uniform vec3 uFlash; varying vec4 vD;',
        'void main(){',
        '  vec2 p = (gl_PointCoord - 0.5)*2.0; p.y = -p.y;',
        '  float a = atan(p.y,p.x) + vD.w, r = length(p);',
        '  float e = 0.86 + 0.10*sin(a*3.0) + 0.04*sin(a*5.0+1.0);',
        '  if (r > e) discard;',
        '  vec3 c;',
        '  if (vD.y > 0.5) { float k = vD.y - 1.0; c = k < 0.34 ? vec3(1.45,1.25,0.62) : k < 0.7 ? vec3(1.35,0.62,0.08) : vec3(1.2,0.24,0.04); }',
        '  else { float l = step(0.05, dot(normalize(vec3(p, sqrt(max(0.0,1.0-r*r)))), normalize(vec3(-0.4,0.7,0.45)))-0.25);',
        '    c = mix(vec3(0.42,0.38,0.52), vec3(0.80,0.77,0.80), l)*uDim + uFlash*0.35; if (r > e-0.10) c = vec3(0.10,0.07,0.14); }',
        '  gl_FragColor = vec4(c,1.0);',
        '}'].join('\n')
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false;
  }
  Puffs.prototype.add = function (p, v, size, life, flame, k) {
    var d = this.d[this.i = (this.i + 1) % this.max];
    d.x = p.x; d.y = p.y; d.z = p.z; d.vx = v.x; d.vy = v.y; d.vz = v.z; d.s = size; d.l = life; d.a = 0; d.t = flame ? 1 + (k || 0) : 0; d.r = Math.random() * 6.28;
  };
  Puffs.prototype.update = function (dt) {
    var P = this.pos.array, A = this.att.array;
    for (var i = 0; i < this.max; i++) {
      var d = this.d[i], s = 0;
      if (d.a < d.l) {
        d.a += dt; var f = Math.min(1, d.a / d.l), k = Math.exp(-2.2 * dt);
        d.vx *= k; d.vz *= k; d.vy = d.vy * k + (d.t ? 0 : 0.9 * dt);
        d.x += d.vx * dt; d.y = Math.max(0.05, d.y + d.vy * dt); d.z += d.vz * dt;
        s = d.s * (d.t ? 1 - f : Math.min(1, 0.35 + f * 2.2) * (f > 0.55 ? 1 - (f - 0.55) / 0.45 : 1));
        A[i * 4 + 2] = f;
      }
      P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z;
      A[i * 4] = s; A[i * 4 + 1] = d.t; A[i * 4 + 3] = d.r || 0;
    }
    this.pos.needsUpdate = this.att.needsUpdate = true;
  };

  window.Toon = { U: U, mat: toonMat, outline: outlineMat, Kit: Kit, M: M, canvasTex: canvasTex, flatTexMat: flatTexMat, glowMat: glowMat };
  window.Motor = Motor; window.Puffs = Puffs;
})();
