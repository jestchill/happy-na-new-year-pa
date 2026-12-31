/* Dalawang lugar: ang kalye (nakakatawa) at ang tahimik na dagat (ending). */
(function () {
  var V3 = THREE.Vector3, U = Toon.U, Kit = Toon.Kit;

  var SKY_F = [
    'uniform vec3 uTop, uMid, uHor, uFlash; uniform float uTime, uStars; varying vec3 vP;',
    'float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }',
    'void main(){',
    '  vec3 d = normalize(vP); float y = d.y;',
    '  vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.22, y)); c = mix(c, uTop, smoothstep(0.18, 0.75, y));',
    '  c += uFlash * 0.20 * (1.0 - smoothstep(0.0, 0.8, y));',
    '  vec3 g = floor(d*170.0); float s = h(g); vec3 f = fract(d*170.0) - 0.5;',
    '  float tw = 0.6 + 0.4*sin(uTime*(1.0+3.0*h(g+1.0)) + s*40.0);',
    '  c += step(0.9965, s) * smoothstep(0.38, 0.0, length(f)) * tw * uStars * smoothstep(0.02,0.2,y);',
    '  gl_FragColor = vec4(c,1.0);',
    '}'
  ].join('\n');
  function sky(top, mid, hor, stars, uTime) {
    var m = new THREE.ShaderMaterial({
      uniforms: { uTop: { value: new THREE.Color(top) }, uMid: { value: new THREE.Color(mid) }, uHor: { value: new THREE.Color(hor) }, uFlash: U.uFlash, uTime: uTime, uStars: { value: stars } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false
    });
    var s = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), m); s.renderOrder = -10; return s;
  }

  /* ================= KALYE ================= */
  function Street(fw) {
    var S = this.scene = new THREE.Scene(), self = this;
    this.sky = sky('#0b0820', '#1d1440', '#4a2a5c', 0.8, fw.uTime);
    S.add(this.sky);

    this.gU = { uPool: { value: 1 }, uFlash: U.uFlash, uDim: U.uDim };
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.ShaderMaterial({
      uniforms: this.gU,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [
        'uniform float uPool, uDim; uniform vec3 uFlash; varying vec3 vW;',
        'float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }',
        'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
        'float ln(float x, float w){ float a = fwidth(x); return 1.0 - smoothstep(w*0.5, w+a*2.2, abs(x)); }',
        'void main(){',
        '  vec2 p = vW.xz; float r = length((p - vec2(0.0,0.8))*vec2(0.8,1.15));',
        '  vec3 c = vec3(0.66,0.62,0.55);',
        '  float m = n(p*0.7) * 0.6 + n(p*2.6)*0.4; c *= mix(0.86, 1.0, smoothstep(0.46,0.5,m));',
        '  float oil = smoothstep(0.80,0.815, n(p*1.3+7.0)); c = mix(c, vec3(0.30,0.26,0.30), oil*0.8);',
        '  float far = 1.0 - smoothstep(9.0, 16.0, length(p));',
        '  float seam = max(ln(mod(p.x+2.0,4.0)-2.0-1.0, 0.012), ln(mod(p.y+2.0,4.0)-2.0, 0.012)); c *= 1.0 - 0.35*seam*far;',
        '  float park = ln(p.x + p.y*0.75 - 3.4, 0.075) + ln(p.x + p.y*0.75 + 4.4, 0.075); park *= step(-3.6,p.y)*step(p.y,4.8)*step(0.28, n(p*6.0));',
        '  c = mix(c, vec3(0.90,0.88,0.84), clamp(park,0.0,1.0));',
        '  float l = 0.30 + 0.24*(1.0-smoothstep(7.5,15.0,r)) + 0.40*(1.0-smoothstep(6.0,6.3,r));',
        '  vec3 tint = mix(vec3(0.44,0.36,0.62), vec3(1.0,0.95,0.86), clamp((l-0.3)*1.7,0.0,1.0)*uPool);',
        '  c *= tint * mix(0.42, l+0.06, uPool) * uDim;',
        '  c += vec3(0.5,0.47,0.45)*uFlash*0.55;',
        '  float fog = smoothstep(14.0, 60.0, length(p)); c = mix(c, vec3(0.13,0.08,0.20)*uDim + uFlash*0.12, fog);',
        '  gl_FragColor = vec4(c,1.0);',
        '}'].join('\n'),
      extensions: { derivatives: true }
    }));
    ground.rotation.x = -Math.PI / 2; ground.renderOrder = -5; S.add(ground);

    // --- Mga bahay ---
    var k = new Kit(), wins = [], signs = [];
    var houses = [
      { x: -21, w: 6.2, h: 5.6, c: '#8fb7a8', r: '#7a3b34' }, { x: -14.4, w: 5.8, h: 7.4, c: '#c98a86', r: '#4a4f63' },
      { x: -8.4, w: 5.2, h: 5.0, c: '#d9b778', r: '#7a3b34' }, { x: -2.4, w: 5.8, h: 7.0, c: '#7f9fc4', r: '#5a4650' },
      { x: 3.8, w: 5.6, h: 5.2, c: '#c9828e', r: '#3f5a55', store: 1 }, { x: 9.9, w: 5.4, h: 7.8, c: '#a7b77c', r: '#6b3a3a' },
      { x: 15.9, w: 5.6, h: 5.4, c: '#c39bc0', r: '#4a4f63' }, { x: 22, w: 6, h: 7, c: '#d0a07a', r: '#7a3b34' }
    ];
    var Z = -9.5;
    houses.forEach(function (H, i) {
      k.box(H.x, H.h / 2, Z - 2.5, H.w, H.h, 5, H.c, 0);
      k.box(H.x, 0.35, Z + 0.03, H.w + 0.04, 0.7, 0.1, '#6d6474', 0);
      // Yerong bubong
      k.plate([[-H.w / 2 - 0.4, 0], [H.w / 2 + 0.4, 0], [H.w / 2 + 0.4, 0.14], [0.15, 1.15], [-0.15, 1.15], [-H.w / 2 - 0.4, 0.14]].map(function (p) { return [p[0] + H.x, p[1] + H.h]; }), 6.2, 0, H.r, 0, null, Toon.M(0, 0, Z - 2.6));
      var floors = H.h > 6 ? 2 : 1;
      if (floors === 2) k.box(H.x, 3.55, Z + 0.12, H.w + 0.1, 0.14, 0.4, '#e6ddcf', 0);
      for (var f = 0; f < floors; f++) {
        var y = f ? 5.0 : 2.15;
        if (H.store && !f) continue;
        [-1, 1].forEach(function (s) {
          if (!f && s < 0) return;
          wins.push([H.x + s * H.w * 0.23, y, Z + 0.06, 1.5, 1.25]);
          k.box(H.x + s * H.w * 0.23, y - 0.72, Z + 0.12, 1.8, 0.1, 0.26, '#efe7da', 0);
          k.box(H.x + s * H.w * 0.23, y + 0.72, Z + 0.10, 1.8, 0.1, 0.2, '#efe7da', 0);
        });
      }
      if (!H.store) {
        k.box(H.x - H.w * 0.23, 1.2, Z + 0.05, 1.15, 2.4, 0.12, '#4b3a3f', 0);
        k.box(H.x - H.w * 0.23, 1.2, Z + 0.10, 0.95, 2.2, 0.12, i % 2 ? '#8c5a3c' : '#5f7d8c', 0);
      }
    });
    // Sari-sari store
    var sx = 3.8;
    k.box(sx, 1.9, Z + 0.06, 3.6, 1.5, 0.1, '#241a28', 0);
    k.box(sx, 1.05, Z + 0.35, 4.0, 0.14, 0.8, '#b98a4e', 0);
    for (var a = 0; a < 8; a++) k.box(sx - 2.0 + a * 0.572, 2.98, Z + 0.62, 0.572, 0.07, 1.3, a % 2 ? '#f4efe4' : '#e0312e', 0);
    for (a = 0; a < 9; a++) k.box(sx - 1.6 + a * 0.4, 1.9, Z + 0.14, 0.035, 1.5, 0.03, '#d8d2dc', 0);
    var chips = ['#ffcf33', '#ff4f8b', '#4fc3ff', '#8ee04e', '#ff8a2b'];
    for (a = 0; a < 11; a++) k.box(sx - 1.55 + a * 0.31, 2.36, Z + 0.24, 0.23, 0.32, 0.04, chips[a % 5], 0.2);
    for (a = 0; a < 9; a++) k.box(sx - 1.45 + a * 0.36, 1.32, Z + 0.24, 0.2, 0.36, 0.14, chips[(a * 2 + 1) % 5], 0.2);
    wins.push([sx, 4.62, Z + 0.06, 1.7, 0.85]);

    // Poste at kable
    [-11.5, 6.9, 18.8].forEach(function (x) {
      k.rod([x, 0, Z + 2.1], [x, 8.6, Z + 2.1], 0.13, 0.09, '#6b5b56', 0, 8);
      k.box(x, 8.0, Z + 2.1, 1.9, 0.12, 0.12, '#5a4b48', 0); k.box(x, 7.4, Z + 2.1, 1.4, 0.1, 0.1, '#5a4b48', 0);
      k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.7, 10), '#8b8f9c', 0.3, Toon.M(x + 0.36, 6.8, Z + 2.1));
    });
    var wire = function (a, b, sag, z) { var p = []; for (var i = 0; i <= 8; i++) { var t = i / 8; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, z]); } k.tube(p, 0.018, '#17111d', 0, 14, 4); };
    [[-0.8, 8.05, .9], [-0.3, 8.05, 1.3], [0.5, 8.05, 1.1], [0.8, 8.05, 0.8], [0.5, 7.45, 1.0], [-0.5, 7.45, 1.4]].forEach(function (o) {
      wire([-26, o[1]], [-11.5 + o[0], o[1]], o[2], Z + 2.1); wire([-11.5 + o[0], o[1]], [6.9 + o[0], o[1]], o[2] * 1.2, Z + 2.1); wire([6.9 + o[0], o[1]], [18.8 + o[0], o[1]], o[2], Z + 2.1);
    });
    // Sampayan
    wire([-10.8, 3.3], [-5.9, 3.3], 0.18, Z + 0.7);
    ['#f4f0e8', '#ff5a8a', '#4fb4ff', '#ffd24a', '#f4f0e8', '#7bd66a'].forEach(function (c, i) {
      var x = -10.2 + i * 0.78, y = 2.78 - Math.sin((i + 0.6) / 6 * Math.PI) * 0.16;
      if (i % 3 === 1) { k.box(x, y + 0.05, Z + 0.7, 0.36, 0.3, 0.04, c, 0); } else { k.box(x, y - 0.06, Z + 0.7, 0.42, 0.55, 0.05, c, 0); k.box(x, y + 0.12, Z + 0.7, 0.68, 0.17, 0.05, c, 0); }
    });
    var hg = k.build();
    S.add(new THREE.Mesh(hg, Toon.outline(2.6)), new THREE.Mesh(hg, Toon.mat));

    // --- Banderitas ---
    var bp = [], bc = [], cols = ['#ff2e7e', '#ffd21f', '#1fb6ff', '#7be04a', '#ff7a1f', '#f6f1e6'], col = new THREE.Color();
    var strings = [[[-17, 7.1, -7.3], [-1, 6.7, -5.6]], [[-1, 6.7, -5.6], [15, 7.1, -7.3]], [[-24, 6.0, -5.6], [-7, 6.7, -7.6]], [[7, 6.7, -7.6], [24, 6.0, -5.6]]];
    var sk = new Kit();
    strings.forEach(function (s) {
      var A = new V3().fromArray(s[0]), B = new V3().fromArray(s[1]), n = 30, P = [];
      for (var i = 0; i <= n; i++) { var t = i / n, p = A.clone().lerp(B, t); p.y -= Math.sin(t * Math.PI) * 1.1; P.push(p.toArray()); }
      sk.tube(P, 0.013, '#efe7da', 0, 40, 4);
      for (i = 0; i < n; i++) {
        var a = P[i], b = P[i + 1]; col.set(cols[i % cols.length]);
        var u = i * 3.1;
        [[a, 0], [b, 0], [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.62, (a[2] + b[2]) / 2], 1]].forEach(function (v) { bp.push(v[0][0], v[0][1], v[0][2]); bc.push(col.r, col.g, col.b, v[1] ? u : -1); });
      }
    });
    S.add(new THREE.Mesh(sk.build(), Toon.mat));
    var bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('aC', new THREE.Float32BufferAttribute(bc, 4));
    var flags = new THREE.Mesh(bg, new THREE.ShaderMaterial({
      uniforms: { uTime: fw.uTime, uFlash: U.uFlash, uDim: U.uDim }, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 aC; uniform float uTime; varying vec3 c; varying float s; void main(){ c = aC.rgb; vec3 p = position; s = 0.8; if (aC.a >= 0.0) { float w = sin(uTime*2.6 + aC.a); p.z += w*0.22; p.x += cos(uTime*1.9+aC.a)*0.06; s = 0.8 + w*0.18; } gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
      fragmentShader: 'uniform vec3 uFlash; uniform float uDim; varying vec3 c; varying float s; void main(){ gl_FragColor = vec4(c*(s*0.72*uDim + uFlash*0.5),1.0); }'
    }));
    flags.frustumCulled = false; S.add(flags);

    // --- Bintana: umiilaw kapag nagising ang kapitbahay ---
    this.uAwake = { value: 0 }; this.uParty = { value: 0 }; this.uBeat = { value: 0 };
    var order = [4, 9, 1, 6, 12, 3, 10, 0, 7, 5, 11, 2, 8, 13, 14, 15, 16], wp = [], wu = [], wi = [], wa = [];
    this.windows = wins;
    wins.forEach(function (w, i) {
      var rank = (order.indexOf(i) < 0 ? i : order.indexOf(i)) + 1; w.rank = rank;
      var b = wp.length / 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { wp.push(w[0] + c[0] * w[3] / 2, w[1] + c[1] * w[4] / 2, w[2]); wu.push(c[0] * 0.5 + 0.5, c[1] * 0.5 + 0.5); wa.push(rank, i * 1.7); });
      wi.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    var wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2)); wg.setAttribute('aW', new THREE.Float32BufferAttribute(wa, 2)); wg.setIndex(wi);
    S.add(new THREE.Mesh(wg, new THREE.ShaderMaterial({
      uniforms: { uAwake: this.uAwake, uParty: this.uParty, uBeat: this.uBeat, uTime: fw.uTime },
      vertexShader: 'attribute vec2 aW; varying vec2 vUv, w; void main(){ vUv = uv; w = aW; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: [
        'uniform float uAwake, uParty, uBeat, uTime; varying vec2 vUv, w;',
        'float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q=p-a, d=b-a; return length(q - d*clamp(dot(q,d)/dot(d,d),0.0,1.0)) - r; }',
        'void main(){',
        '  float on = step(w.x, uAwake); vec2 p = (vUv-0.5)*vec2(1.2,1.0);',
        '  vec3 party = 0.55 + 0.45*cos(6.2832*(vec3(0.0,0.33,0.67) + w.y*0.37 + floor(uBeat)*0.17));',
        '  vec3 warm = mix(vec3(1.0,0.78,0.36), party*1.05, uParty);',
        '  vec3 c = mix(vec3(0.10,0.08,0.18), warm*(1.05-0.35*vUv.y*0.5), on);',
        '  float bob = mix(abs(sin(uTime*9.0+w.y))*0.03, abs(sin(uBeat*3.14159))*0.11, uParty);',
        '  float side = sin(uBeat*3.14159*0.5 + w.y)*0.09*uParty;',
        '  vec2 q = p - vec2(side, bob-0.12);',
        '  float d = min(length(q - vec2(0.0,0.14)) - 0.115, cap(q, vec2(-0.09,-0.30), vec2(0.09,-0.30), 0.19));',
        '  float arm = mix(0.33 + sin(uTime*16.0+w.y)*0.05, 0.36, uParty);',
        '  d = min(d, cap(q, vec2(0.17,-0.12), vec2(0.27,arm-0.10), 0.042)); d = min(d, length(q - vec2(0.27,arm-0.06)) - 0.062);',
        '  if (uParty > 0.5) d = min(d, cap(q, vec2(-0.17,-0.12), vec2(-0.27,arm-0.10), 0.042));',
        '  c = mix(c, vec3(0.10,0.05,0.13), on*(1.0-smoothstep(0.0,0.012,d)));',
        '  vec2 g = abs(fract(vUv*vec2(4.0,1.0))-0.5); float bar = step(0.462, g.x) * (1.0 - 0.0); float mid = step(abs(vUv.y-0.5), 0.02);',
        '  c = mix(c, vec3(0.13,0.09,0.17), max(bar*step(0.02,vUv.x)*step(vUv.x,0.98), mid)*0.9);',
        '  float fr = step(vUv.x,0.035)+step(0.965,vUv.x)+step(vUv.y,0.045)+step(0.955,vUv.y); c = mix(c, vec3(0.09,0.06,0.12), min(fr,1.0));',
        '  gl_FragColor = vec4(c,1.0);',
        '}'].join('\n')
    })));

    // --- Karatula ng tindahan ---
    var sign = Toon.canvasTex(768, 192, function (c, w, h) {
      c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.lineWidth = 14; c.strokeStyle = '#1a1220'; c.strokeRect(7, 7, w - 14, h - 14);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#d3122b'; c.font = '78px Chango'; c.fillText('SARI-SARI STORE', w / 2, 74, w - 60);
      c.fillStyle = '#1a1220'; c.font = '700 44px "Baloo 2"'; c.fillText('BAWAL UTANG HANGGANG ' + (CONFIG.year + 1), w / 2, 146, w - 60);
    });
    var sm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), Toon.flatTexMat(sign)); sm.position.set(sx, 3.62, Z + 1.34); S.add(sm);

    // --- Mga motor ---
    this.motors = CONFIG.motors.map(function (c, i) {
      var m = new Motor(c); m.place((i - 2) * 1.75, 0.1 + Math.abs(i - 2) * -0.05, 0.92); S.add(m.root); return m;
    });
    this.puffs = new Puffs(260); S.add(this.puffs.points);
    this.fwPoints = fw.makePoints(false); S.add(this.fwPoints);
  }

  /* ================= ENDING ================= */
  // Kinis na "umbok" ng letra para magmukhang tunay na ginto
  function textMaps(landscape) {
    var W = landscape ? 2048 : 1024, H = landscape ? 1024 : 1280;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    var lines = landscape ? ['HAPPY', 'NEW YEAR'] : ['HAPPY', 'NEW', 'YEAR'];
    var size = landscape ? 390 : 372, gap = landscape ? 400 : 355, y0 = landscape ? 400 : 345;
    function row(s, y, px, track) {
      x.font = '500 ' + px + 'px "Bodoni Moda"';
      var w = 0, i; for (i = 0; i < s.length; i++) w += x.measureText(s[i]).width + track; w -= track;
      var k = Math.min(1, (W - 90) / w); x.save(); x.translate(W / 2, y); x.scale(k, k); x.textAlign = 'left';
      var cx = -w / 2; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.lineWidth = px * 0.013;
      for (i = 0; i < s.length; i++) { x.fillText(s[i], cx, 0); x.strokeText(s[i], cx, 0); cx += x.measureText(s[i]).width + track; }
      x.restore(); return w * k;
    }
    lines.forEach(function (l, i) { row(l, y0 + i * gap, size, size * 0.045); });
    // Taon sa pagitan ng dalawang manipis na linya
    var yy = y0 + (lines.length - 1) * gap + (landscape ? 128 : 118), yw = row(String(CONFIG.year), yy, landscape ? 92 : 88, 26);
    var ln = landscape ? 330 : 190;
    [-1, 1].forEach(function (s) { x.fillRect(W / 2 + s * (yw / 2 + 50) + (s < 0 ? -ln : 0), yy - (landscape ? 33 : 32), ln, 6); });

    var blur = document.createElement('canvas'); blur.width = W; blur.height = H; var b = blur.getContext('2d');
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H); b.globalCompositeOperation = 'lighter'; b.globalAlpha = 1 / 25;
    var img = c; for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) b.drawImage(img, i * 2.4, j * 2.4);
    var d1 = x.getImageData(0, 0, W, H), d2 = b.getImageData(0, 0, W, H), pts = [];
    for (i = 0; i < d1.data.length; i += 4) d1.data[i + 1] = d2.data[i];
    var tries = 0, N = landscape ? 9000 : 8000;
    while (pts.length < N && tries++ < 4e6) { var px = Math.random() * W | 0, py = Math.random() * H | 0; if (d1.data[(py * W + px) * 4] > 128) pts.push([px / W - 0.5, 0.5 - py / H]); }
    x.putImageData(d1, 0, 0);
    var tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.generateMipmaps = true;
    return { tex: tex, pts: pts, ratio: W / H, texel: [1 / W, 1 / H] };
  }

  var WAVE = 'p.x += (sin(d*1.9 + uTime*1.6)*0.16 + sin(d*4.7 - uTime*2.3)*0.09)*(0.4+d*0.05);';

  function Calm(fw) {
    var S = this.scene = new THREE.Scene(); this.fw = fw;
    this.uShow = { value: 0 }; this.uT = { value: -1 }; this.uDust = { value: 0 };
    S.add(sky('#02040f', '#081230', '#1c2347', 1.1, fw.uTime));

    // Tubig
    var water = new THREE.Mesh(new THREE.PlaneGeometry(500, 300), new THREE.ShaderMaterial({
      uniforms: { uTime: fw.uTime, uFlash: U.uFlash },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [
        'uniform float uTime; uniform vec3 uFlash; varying vec3 vW;',
        'void main(){',
        '  float z = -vW.z; float f = smoothstep(0.0,150.0,z);',
        '  float w = sin(vW.z*2.2+uTime*1.1+sin(vW.x*0.35+uTime*0.4)*1.6)*sin(vW.x*0.55-uTime*0.5+vW.z*0.8);',
        '  float g = smoothstep(0.72,0.98,w)*(1.0-smoothstep(20.0,90.0,z));',
        '  vec3 c = mix(vec3(0.008,0.014,0.040), vec3(0.075,0.095,0.20), f*f);',
        '  c += g*vec3(0.05,0.06,0.10) + uFlash*(0.05+0.10*g+0.06*f);',
        '  gl_FragColor = vec4(c,1.0);',
        '}'].join('\n')
    }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -130); water.renderOrder = -6; S.add(water);

    // Malayong siyudad sa abot-tanaw, may ilaw at repleksyon
    var bp = [], ba = [], x = -120;
    while (x < 120) {
      var w = 1.6 + Math.random() * 3.4, c = Math.exp(-Math.pow((Math.abs(x) - 52) / 30, 2)), h = 0.8 + Math.random() * 1.8 + c * (1.2 + Math.random() * 4.6);
      [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (q) { bp.push(x + q[0] * w, q[1] * h, -118); ba.push(q[0] * w, q[1] * h); });
      x += w + (Math.random() < 0.3 ? Math.random() * 1.5 : 0);
    }
    [0, 1].forEach(function (mir) {
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ba, 2));
      var m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { uTime: fw.uTime, uM: { value: mir }, uFlash: U.uFlash }, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false,
        vertexShader: 'uniform float uM; varying vec2 q; varying vec3 vP; void main(){ q = uv; vec3 p = position; if (uM > 0.5) p.y = -p.y*2.4; vP = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
        fragmentShader: [
          'uniform float uTime, uM; uniform vec3 uFlash; varying vec2 q; varying vec3 vP;',
          'float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5453); }',
          'void main(){',
          '  vec2 s = q; if (uM > 0.5) s.x += sin(vP.y*3.0+uTime*1.5)*0.18;',
          '  vec2 c = floor(s*vec2(2.6,2.6) + floor(vP.x*0.2)*7.0), f = fract(s*vec2(2.6,2.6));',
          '  float r = h(c), on = step(0.70,r)*step(0.25,f.x)*step(f.x,0.75)*step(0.25,f.y)*step(f.y,0.7);',
          '  vec3 L = mix(vec3(1.0,0.72,0.36), vec3(0.75,0.85,1.0), step(0.92,r));',
          '  vec3 col = vec3(0.022,0.030,0.075) + uFlash*0.05 + on*L*0.62;',
          '  float a = 1.0; if (uM > 0.5) { col = on*L*0.30; a = 0.35*exp(vP.y*0.12); }',
          '  gl_FragColor = vec4(col, a);',
          '}'].join('\n')
      })); m.frustumCulled = false; m.renderOrder = mir ? -4 : -5; S.add(m);
    });

    S.add(fw.makePoints(false)); S.add(fw.makePoints(true));
    this.uLight = { value: new THREE.Vector2(0, 1) };
    this.group = new THREE.Group(); S.add(this.group);
    this.dustScale = fw.uScale;
  }

  Calm.prototype.layout = function (aspect, fovV, dist, camY) {
    var land = aspect > 1.05;
    if (this.land !== land) { if (this.maps) this.maps.tex.dispose(); this.maps = textMaps(land); this.land = land; }
    var g = this.group, fw = this.fw, m = this.maps;
    while (g.children.length) { var o = g.children[0]; g.remove(o); o.geometry.dispose(); o.material.dispose(); }
    var visH = 2 * dist * Math.tan(fovV * Math.PI / 360), visW = visH * aspect;
    var w = Math.min(visW * (land ? 0.80 : 0.94), visH * 0.62 * m.ratio), h = w / m.ratio;
    var y = Math.max(camY * 0.2 + h / 2 + 0.9, camY + visH * 0.19), self = this;
    this.center = new V3(0, y, -dist + 0);

    var GOLDF = [
      'uniform sampler2D t; uniform vec2 px; uniform float uShow, uTime, uM; varying vec2 vUv; varying float vY;',
      'vec3 ramp(float x){ vec3 a=vec3(0.20,0.085,0.02), b=vec3(0.72,0.42,0.11), c=vec3(1.0,0.80,0.40), d=vec3(1.12,1.04,0.84); return x<0.35?mix(a,b,x/0.35): x<0.72?mix(b,c,(x-0.35)/0.37):mix(c,d,(x-0.72)/0.28); }',
      'void main(){',
      '  vec2 u = vUv; vec4 s = texture2D(t,u); float a = smoothstep(0.04,0.60,s.r); if (a < 0.01) discard;',
      '  float hx = texture2D(t,u+vec2(px.x*2.0,0.0)).g - texture2D(t,u-vec2(px.x*2.0,0.0)).g;',
      '  float hy = texture2D(t,u+vec2(0.0,px.y*2.0)).g - texture2D(t,u-vec2(0.0,px.y*2.0)).g;',
      '  vec3 n = normalize(vec3(-hx*2.0,-hy*2.0,0.62));',
      '  float env = 0.50 + 0.42*n.y + 0.20*n.x + 0.14*sin(u.y*9.0 + n.y*3.0 + 0.6);',
      '  float sw = fract(uTime*0.10)*2.6 - 0.8; float sheen = exp(-pow((u.x + u.y*0.28 - sw)*9.0, 2.0));',
      '  vec3 c = ramp(clamp(env + sheen*0.42, 0.0, 1.0)) + sheen*vec3(0.30,0.24,0.14);',
      '  float rev = smoothstep(0.0, 0.35, uShow*1.35 - abs(u.x-0.5)*1.4);',
      '  float al = a*rev; if (uM > 0.5) { c *= 0.75; al *= 0.40*smoothstep(1.05,0.0,vY); }',
      '  gl_FragColor = vec4(c, al);',
      '}'].join('\n');
    [0, 1].forEach(function (mir) {
      var geo = new THREE.PlaneGeometry(w, h, 1, mir ? 90 : 1); geo.translate(0, y, -dist);
      var mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms: { t: { value: m.tex }, px: { value: new THREE.Vector2(m.texel[0], m.texel[1]) }, uShow: self.uShow, uTime: fw.uTime, uM: { value: mir }, top: { value: y + h / 2 } },
        vertexShader: 'uniform float uM, uTime, top; varying vec2 vUv; varying float vY; void main(){ vUv = uv; vec3 p = position; vY = p.y/top; if (uM > 0.5) { float d = p.y; p.y = -p.y; ' + WAVE + ' } gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
        fragmentShader: GOLDF, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide
      }));
      mesh.renderOrder = mir ? 7 : 9; mesh.frustumCulled = false; g.add(mesh);
    });

    // Gintong alikabok: sumasabog, tapos nagiging letra
    var P = m.pts, n = P.length, tgt = new Float32Array(n * 3), vel = new Float32Array(n * 3), rn = new Float32Array(n * 2);
    for (var i = 0; i < n; i++) {
      tgt[i * 3] = P[i][0] * w; tgt[i * 3 + 1] = y + P[i][1] * h; tgt[i * 3 + 2] = -dist;
      var u = Math.random() * 2 - 1, a = Math.random() * 6.2832, s = Math.sqrt(1 - u * u), sp = 5 + Math.pow(Math.random(), 0.6) * 9 * Math.min(1, aspect);
      vel[i * 3] = Math.cos(a) * s * sp; vel[i * 3 + 1] = u * sp; vel[i * 3 + 2] = Math.sin(a) * s * sp * 0.7;
      rn[i * 2] = Math.random(); rn[i * 2 + 1] = Math.abs(P[i][0]) * 1.5 + Math.random() * 0.35;
    }
    [0, 1].forEach(function (mir) {
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(tgt, 3)); geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3)); geo.setAttribute('aR', new THREE.BufferAttribute(rn, 2));
      var pt = new THREE.Points(geo, new THREE.ShaderMaterial({
        uniforms: { uT: self.uT, uTime: fw.uTime, uScale: fw.uScale, uShow: self.uShow, uC: { value: self.center }, uM: { value: mir } },
        vertexShader: [
          'attribute vec3 aVel; attribute vec2 aR; uniform float uT, uTime, uScale, uShow, uM; uniform vec3 uC; varying float a; varying float h;',
          'void main(){',
          '  if (uT < 0.0) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 0.0; a = 0.0; h = 0.0; return; }',
          '  float e = (1.0-exp(-1.5*uT))/1.5; vec3 b = uC + aVel*e; b.y -= 1.1*(uT-e)/1.5;',
          '  b += vec3(sin(uTime*0.8+aR.x*40.0), cos(uTime*0.7+aR.x*70.0), 0.0)*0.35*smoothstep(0.5,2.0,uT);',
          '  float m = smoothstep(0.0,1.0, clamp((uT-1.5-aR.y*1.3)/1.7,0.0,1.0)); m = m*m*(3.0-2.0*m);',
          '  vec3 p = mix(b, position, m); p.y += sin(m*3.1416)*1.4*(aR.x-0.3);',
          '  if (uM > 0.5) { float d = p.y; if (d < 0.0) d = 0.0; p.y = -d; ' + WAVE + ' }',
          '  float tw = 0.45 + 0.55*pow(0.5+0.5*sin(uTime*(3.0+aR.x*7.0)+aR.x*90.0), 3.0);',
          '  a = mix(1.0, tw, smoothstep(0.4,1.2,uT)) * (1.0 - 0.90*uShow) * (uM > 0.5 ? 0.35 : 1.0) * smoothstep(0.0,0.05,uT);',
          '  h = 1.0 - smoothstep(0.0,0.5,uT);',
          '  vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = clamp((0.20+0.16*aR.x)*uScale/-mv.z, 1.2, 14.0);',
          '}'].join('\n'),
        fragmentShader: 'varying float a, h; void main(){ float r = length(gl_PointCoord-0.5)*2.0; if (r>1.0) discard; float g = pow(1.0-r,1.8); gl_FragColor = vec4(mix(vec3(1.25,0.80,0.30), vec3(1.4,1.25,0.95), max(h, g*0.6))*g*a, 1.0); }',
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false
      }));
      pt.frustumCulled = false; pt.renderOrder = mir ? 8 : 10; g.add(pt);
    });
  };

  window.Street = Street; window.Calm = Calm;
})();
