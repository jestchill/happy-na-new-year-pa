/* Direktor ng palabas: loading -> motor -> isang fireworks -> video -> esmiringhoy -> Happy New Year */
(function () {
  var C = window.CONFIG, D = window.AUDIO_DATA, $ = function (id) { return document.getElementById(id); };
  var V3 = THREE.Vector3, rnd = Fireworks.rnd, rgb = Fireworks.rgb;
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var out = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var calmMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  /* ---------- Media ---------- */
  var video = $('video'), motorA = new Audio(), danceA = [new Audio(), new Audio()];
  var media = [motorA, danceA[0], danceA[1], video];
  media.forEach(function (m) { m.preload = 'auto'; });

  /* ---------- 3D ---------- */
  var renderer, post, fw, street, calm, camera, active;
  var pr = 1, prTop = 1, msaa = 0, W = 1, H = 1, aspect = 0;

  function setup3D() {
    renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x05030b, 1);
    camera = new THREE.PerspectiveCamera(50, 1, 0.05, 400);
    fw = new Fireworks(coarse ? 60000 : 110000, coarse ? 0.6 : 1);
    street = new Street(fw); calm = new Calm(fw);
    pr = prTop = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75);

    post = new Post(renderer);
    active = street.scene;
  }

  function resize() {
    W = window.innerWidth || 1; H = window.innerHeight || 1;
    quality(); camera.aspect = W / H;
    if (aspect !== W / H) { aspect = W / H; calm.layout(aspect, 45, 40, 3.4); }
    fitWords();
  }
  function quality() {
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    post.setSize(W * pr, H * pr, msaa); Toon.U.uRes.value.set(W * pr, H * pr);
  }
  // Sinusukat ang lakas ng device sa mabigat na kuha, habang nasa loading pa
  function bench() {
    var gl = renderer.getContext(), px = new Uint8Array(4);
    function ms() { // pinakamabilis na frame ang batayan, para hindi maloko ng ibang ginagawa ng device
      var best = 1e9;
      for (var i = 0; i < 12; i++) {
        var t0 = performance.now();
        post.render(street.scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (i > 1) best = Math.min(best, performance.now() - t0);
      }
      return best;
    }
    msaa = 4; quality(); if (ms() < 9) return;
    msaa = 0; quality(); var t = ms();
    if (t > 13) { pr = clamp(pr * Math.sqrt(13 / t), Math.min(pr, 0.6), pr); quality(); }
  }

  /* ---------- Kamera ---------- */
  var cam = { p: new V3(0, 1.5, 8), l: new V3(0, 1, 0), fov: 50, roll: 0, shake: 0 };
  function fovFor(v) { // sa patayong phone, panatilihing pasok ang lapad
    var a = W / H; if (a >= 1.45) return v;
    var h = 2 * Math.atan(Math.tan(v * Math.PI / 360) * 1.45 / a) * 180 / Math.PI;
    return Math.min(h, v + 34);
  }
  function applyCam(t, rawFov) {
    var tall = !rawFov && W / H < 1;
    var s = cam.shake * (calmMotion ? 0.15 : 1);
    // Sa patayong phone: umaatras nang kaunti para kasya ang mga motor
    camera.position.set(cam.p.x + Math.sin(t * 47) * s * 0.05, cam.p.y + Math.sin(t * 61 + 1) * s * 0.05, cam.p.z * (tall && cam.p.z > 5 ? 1.3 : 1));
    camera.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
    camera.lookAt(cam.l.x + Math.sin(t * 53 + 2) * s * 0.05, cam.l.y * (tall && cam.l.y > 1.4 ? 1.4 : 1) + Math.sin(t * 43) * s * 0.05, cam.l.z);
    camera.fov = rawFov ? cam.fov : fovFor(cam.fov); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    var px = H * pr / (2 * Math.tan(camera.fov * Math.PI / 360));
    fw.uScale.value = px; street.puffs.scale.value = px;
  }
  var tmp = new V3(), tmp2 = new V3(), tmp3 = new V3();
  function toScreen(v) { tmp3.copy(v).project(camera); return { x: (tmp3.x * 0.5 + 0.5) * W, y: (0.5 - tmp3.y * 0.5) * H, ok: tmp3.z < 1 }; }

  /* ---------- DOM effects ---------- */
  var fx = $('fx'), cap = $('caption'), hud = $('hud'), card = $('card'), wordsEl = $('words'), flashEl = $('flash');
  var flashV = 0;
  function pop(cls, text, x, y, vars, life) {
    var e = document.createElement('div'); e.className = cls; e.textContent = text;
    e.style.left = x + 'px'; e.style.top = y + 'px';
    for (var k in vars) e.style.setProperty(k, vars[k]);
    fx.appendChild(e); setTimeout(function () { e.remove(); }, life);
    return e;
  }
  function caption(t) { if (t) { cap.textContent = t; cap.classList.add('on'); } else cap.classList.remove('on'); }
  var ANGC = ['#ffd21f', '#ff4f9e', '#ffffff', '#6fe3ff', '#ff8a2b'], angI = 0;
  function angPop(m, power) {
    m.pipeWorld(tmp); var s = toScreen(tmp); if (!s.ok) return;
    m.pipeDirWorld(tmp2).multiplyScalar(0.8).add(tmp); var e = toScreen(tmp2);
    var dx = e.x - s.x, dy = e.y - s.y, L = Math.hypot(dx, dy) || 1, u = Math.min(W, H), txt = C.angs[angI++ % C.angs.length];
    var size = Math.min(u * (0.075 + power * 0.085) * (txt.length > 6 ? 0.8 : 1.15), W * 0.8 / (txt.length * 0.56)), half = size * txt.length * 0.27;
    var x = clamp(s.x + dx / L * u * 0.06, half + 12, W - half - 12), y = clamp(s.y - u * rnd(0.02, 0.14), H * 0.16, H * 0.8);
    pop('ang', txt, x, y, { '--s': size, '--c': ANGC[angI % ANGC.length], '--r': rnd(-13, 9) + 'deg', '--dx': clamp(dx / L * u * 0.14, half + 12 - x, W - half - 12 - x) + 'px', '--dy': -u * 0.10 + 'px' }, 720);
  }
  function bubble(text, used, top) {
    var best = null;
    street.windows.forEach(function (w) {
      if (w.rank > street.uAwake.value) return;
      var s = toScreen(tmp.set(w[0], w[1] + 0.35, w[2]));
      if (!s.ok || s.x < W * 0.14 || s.x > W * 0.86 || s.y < H * (top || 0.2) || s.y > H * (top ? 0.84 : 0.75)) return;
      var far = 1e9; used.forEach(function (u) { far = Math.min(far, Math.hypot(u.x - s.x, u.y - s.y)); });
      var sc = Math.min(far, W * 0.4) + Math.random() * 60; if (!best || sc > best.sc) best = { x: s.x, y: s.y, sc: sc };
    });
    if (!best) best = { x: W * (0.25 + 0.5 * Math.random()), y: H * Math.max(0.34, top || 0) };
    used.push(best); if (used.length > 3) used.shift();
    var hw = Math.min(W * 0.22, 180) + 8;
    pop('bula', text, clamp(best.x, hw, W - hw), best.y, {}, 2500);
  }

  /* ---------- Usok at apoy ng tambutso ---------- */
  function exhaust(m, dt, rev) {
    m.acc = (m.acc || 0) + dt * (4 + rev * 20);
    while (m.acc > 1) {
      m.acc -= 1; m.pipeWorld(tmp); m.pipeDirWorld(tmp2);
      tmp2.multiplyScalar(1.3 + rev * 3.0); tmp2.x += rnd(-.7, .1); tmp2.y += rnd(0, .45); tmp2.z += rnd(-1.1, -.1);
      street.puffs.add(tmp, tmp2, rnd(0.10, 0.17) + rev * 0.11, rnd(0.4, 0.75), false);
    }
    if (rev > 0.72 && Math.random() < dt * 26) flame(m, 1 + rev);
  }
  function flame(m, k) {
    m.pipeWorld(tmp); m.pipeDirWorld(tmp2);
    for (var i = 0; i < 9; i++) { tmp3.copy(tmp2).multiplyScalar((0.5 + i * 0.62) * k); tmp3.y += rnd(-0.12, 0.2); street.puffs.add(tmp, tmp3, (0.27 - i * 0.024) * k * 0.66, 0.12 + i * 0.006, true, i / 8); }
  }

  function env(d, t) { var x = clamp(t, 0, d.length - 0.05) * D.hz, i = Math.floor(x), a = parseInt(d.env[Math.min(i, d.env.length - 1)], 36), b = parseInt(d.env[Math.min(i + 1, d.env.length - 1)], 36); return (a + (b - a) * (x - i)) / 35; }

  /* ================= EKSENA 1: MGA MOTOR ================= */
  var S = {};
  var INTRO = [1.0, 4.0, 7.0, 9.3, 11.5], LINE = 13.5;
  // [posisyon ng kamera mula sa motor, tinitingnan, fov]
  var SHOTS = [
    [[-0.75, 1.0, 2.95], [0.05, 0.62, 0], 42], [[0.35, 0.62, 2.85], [0.05, 0.62, 0], 42], [[2.3, 0.9, 2.5], [0.0, 0.62, 0], 42],
    [[-1.7, 0.42, 1.9], [0.1, 0.62, 0], 46], [[0.7, 1.75, 2.6], [0.05, 0.55, 0], 42]
  ];
  S.motor = {
    enter: function () {
      show('gl'); setLook('street'); hud.hidden = false; this.t = 0; this.a = 0; this.g = 0; this.n = 0; this.used = []; this.shown = -1;
      street.uAwake.value = 0; street.uParty.value = 0;
      street.motors.forEach(function (m) { m.root.visible = false; m.wheelie = 0; m.root.position.copy(m.home); m.root.rotation.set(0, m.ry, 0); m.root.scale.set(1, 1, 1); });
      hud.querySelector('.n').textContent = '0';
      this.end = Math.min(C.motorSeconds || 1e9, motorA.duration || D.motor.length);
      motorA.currentTime = 0; play(motorA);
    },
    update: function (dt) {
      var t = this.t = follow(this.t, motorA, dt), r = env(D.motor, t), M = street.motors, self = this, i;
      if (t < 0.7) r = 0;
      // Ilaw ng poste na kumukurap sa umpisa
      Toon.U.uDim.value = t < 0.9 ? (Math.sin(t * 60) > 0.2 && t > 0.35 ? 0.85 : 0.42) : 1; street.gU.uPool.value = t < 0.9 ? Toon.U.uDim.value - 0.2 : 1;

      M.forEach(function (m, i) {
        var a = t - INTRO[i]; m.root.visible = a > 0; if (a <= 0) return;
        var k = out(a / 0.62), fx = Math.cos(m.ry), fz = -Math.sin(m.ry), back = (1 - k) * 9;
        m.root.position.set(m.home.x - fx * back, 0, m.home.z - fz * back);
        var brake = a > 0.32 && a < 1.0 ? Math.sin((a - 0.32) / 0.68 * Math.PI) : 0;
        m.wheelie = -brake * 0.13; m.root.rotation.y = m.ry + (1 - k) * 0.5 - brake * 0.06;
        // Sabay-sabay na wheelie sa line-up
        if (t > LINE) { var q = (t - 16.2 - i * 0.12); if (q > 0 && q < 1.7) m.wheelie = Math.sin(q / 1.7 * Math.PI) * 0.62; }
        m.update(dt, t + i, a < 0.6 ? 0.9 : r, a < 0.62 ? 40 * (1 - k) + 6 : undefined);
        exhaust(m, dt, a < 0.6 ? 1 : r);
      });

      var idx = -1; for (i = 0; i < 5; i++) if (t >= INTRO[i]) idx = i;
      if (t < INTRO[0]) {
        cam.p.set(-1.5 + t * 0.4, 1.7, 8.6 - t * 0.5); cam.l.set(-1, 2.2, -4); cam.fov = 48; cam.roll = 0;
      } else if (t < LINE) {
        var m = M[idx], s = SHOTS[idx], a = t - INTRO[idx], z = 1 + 0.24 * (1 - out(a / 0.9)) - a * 0.022;
        cam.p.set(m.home.x + s[0][0] * z, s[0][1] * (0.9 + 0.1 * z), m.home.z + s[0][2] * z); cam.l.set(m.home.x + s[1][0], s[1][1], m.home.z); cam.fov = s[2];
        cam.roll = (idx % 2 ? -1 : 1) * 0.055 * (1 - out(a / 1.4));
        if (this.shown !== idx) { this.shown = idx; showCard(C.motors[idx], idx); }
        var next = idx < 4 ? INTRO[idx + 1] : LINE; if (t > next - 0.28) hideCard();
      } else {
        hideCard(); var b = t - LINE, L = ease(b / 1.2);
        cam.p.set(-2.6 + b * 0.5, 1.0 + 0.3 * L, 5.6 + 0.7 * L); cam.l.set(-0.1, 1.45, -1.2); cam.fov = 48; cam.roll = 0;
      }
      cam.shake = idx >= 0 ? 0.15 + r * (t > LINE ? 0.8 : 0.5) : 0;

      while (this.a < D.motor.angs.length && D.motor.angs[this.a] <= t) {
        this.a++; if (idx < 0) continue;
        if (t > LINE) { angPop(M[Math.floor(Math.random() * 5)], r); if (this.a % 2) angPop(M[this.a % 5], r * 0.7); } else angPop(M[idx], r);
      }
      // Nagigising ang mga kapitbahay
      var w = clamp((t - 2) / 16, 0, 1); street.uAwake.value = t < 2 ? 0 : 1 + w * 15;
      this.n = Math.round(Math.pow(w, 1.7) * 247 + (t > 2 ? 1 : 0)); hud.querySelector('.n').textContent = this.n;
      if (this.g < C.galit.length && t > LINE + 0.5 + this.g * 1.12) bubble(C.galit[this.g++], self.used);

      if (t >= this.end - 0.02 || (motorA.ended && t > 5)) go('solo');
    },
    exit: function () { stop(motorA); hud.hidden = true; hideCard(true); Toon.U.uDim.value = 1; street.gU.uPool.value = 1; }
  };
  function showCard(c, i) {
    var pale = c.panel === '#2a2630', el = card.firstElementChild;
    card.hidden = true; el.className = 'card-in'; el.children[0].textContent = c.name; el.children[1].textContent = c.spec;
    el.style.setProperty('--c', pale ? c.led : c.panel); el.style.setProperty('--t', i === 0 || pale ? '#fff' : '#17131c');
    void card.offsetWidth; card.hidden = false;
  }
  function hideCard(now) { if (now) card.hidden = true; else if (!card.hidden) card.firstElementChild.classList.add('out'); }

  /* ================= EKSENA 2: ISANG FIREWORKS LANG ================= */
  var BP = [1.0, 22.5, -34];
  S.solo = {
    enter: function () {
      show('gl'); setLook('street'); this.t = 0; this.k = 0; this.b0 = null;
      street.motors.forEach(function (m) { m.root.visible = true; m.wheelie = 0; m.root.position.copy(m.home); m.root.rotation.set(0, m.ry, 0); });
      street.uAwake.value = 16; street.uParty.value = 0; Sound.crickets(true);
      cam.p.set(-0.2, 1.5, 7.5); cam.l.set(0, 1.55, -1.2); cam.fov = 48; cam.roll = 0;
    },
    update: function (dt) {
      var t = this.t += dt, M = street.motors, L = 2.5, B = L + 2.1, m0 = M[2];
      M.forEach(function (m, i) { m.update(dt, t * 0.35, 0.02, 0); if (t < 1.4) exhaust(m, dt * 0.35, 0); m.wheelie = ease((t - L - 0.15 - Math.abs(i - 2) * 0.08) / 0.5) * 0.34 * (1 - ease((t - B - 2.4) / 0.6)); });
      if (this.k === 0 && t > 0.35) { this.k = 1; caption(C.solo.tahimik); }
      if (this.k === 1 && t > L) {
        this.k = 2; caption(); Sound.crickets(false); Sound.putok(0.8); Sound.whistle(2.0, 0.12);
        m0.pipeWorld(tmp); flame(m0, 2.4); for (var i = 0; i < 16; i++) { m0.pipeDirWorld(tmp2); tmp2.multiplyScalar(rnd(1, 4)); tmp2.x += rnd(-1, 1); tmp2.y += rnd(0, 1.4); m0.pipeWorld(tmp); street.puffs.add(tmp, tmp2, rnd(.3, .55), rnd(.6, 1.2), false); }
        m0.pipeWorld(tmp);
        fw.launch(tmp.toArray(), BP, fw.time + B - L, 'willow', { size: 1.5, sound: 1.0, light: 1.2, onBurst: function () { cam.shake = 1.6; Sound.crackle(0.25); } });
      }
      var up = ease((t - L - 0.05) / 1.7);
      cam.p.set(-0.2, 1.5 - up * 0.45, 7.5 + up * 1.4); cam.l.set(up * 0.8, 1.55 + up * 9.6, -1.2 - up * 26); cam.fov = 48 + up * 10;
      cam.shake = Math.max(0, cam.shake - dt * 2.4);
      if (this.k === 2 && t > B + 1.7) { this.k = 3; caption(C.solo.isa); }
      if (this.k === 3 && t > C.soloSeconds - 0.2 && !this.x) { this.x = 1; caption(C.solo.teka); }
      if (t > C.soloSeconds + 1.3) go('video');
    },
    exit: function () { caption(); Sound.crickets(false); this.x = 0; }
  };

  /* ================= EKSENA 3: VIDEO ================= */
  var glow = $('videoGlow').getContext('2d');
  S.video = {
    enter: function () {
      show('video'); flashV = calmMotion ? 0.4 : 0.9; fw.clear(); this.t = 0; this.stuck = 0; this.last = 0;
      video.currentTime = 0; play(video);
    },
    update: function (dt) {
      this.t += dt; if (video.readyState >= 2) { try { glow.drawImage(video, 0, 0, 64, 36); } catch (e) {} }
      // Kung ayaw tumuloy ng video, huwag ma-stuck ang palabas
      this.stuck = video.currentTime > this.last ? 0 : this.stuck + dt; this.last = video.currentTime;
      if (video.ended || video.error || this.stuck > 5) go('dance');
    },
    exit: function () { stop(video); }
  };

  /* ================= EKSENA 4: ESMIRINGHOY ================= */
  var PAL = ['#ff2e93', '#8a5cff', '#22d0ff', '#9dff3c', '#ffd21f', '#ff7a1f', '#ff3b3b', '#ffffff'];
  var TYPES = ['peony', 'crackle', 'ring', 'peony', 'palm', 'willow', 'smile', 'crackle', 'motor', 'peony', 'heart', 'ring', 'star', 'motor', 'smile'];
  function pick2() { var a = Math.floor(Math.random() * PAL.length), b = (a + 1 + Math.floor(Math.random() * (PAL.length - 1))) % PAL.length; return [rgb(PAL[a], 1.15), rgb(PAL[b], 1.15)]; }
  var burstSide = 1;
  function skyBurst(at, type, size, snd) {
    size *= 1.3;
    var c = pick2(), hf = camera.fov * Math.PI / 360, hw = 44 * Math.tan(hf) * W / H, top = 41 * Math.tan(Math.min(0.30 + hf, 1.08)), shape = type === 'smile' || type === 'motor' || type === 'heart' || type === 'star';
    var to = [(burstSide = -burstSide) * rnd(0.02, 1) * Math.min(hw, 48), rnd(25, Math.max(44, top)), rnd(-54, -42)];
    if (type === 'motor') { c = [rgb('#ffffff', 1.1), rgb('#ff2e93', 1.35)]; size *= 1.25; }
    if (type === 'smile') { c = [rgb('#ffd21f', 1.2), rgb('#ff4f3b', 1.3)]; size *= 1.15; }
    if (type === 'heart') c = [rgb('#ff2e6e', 1.3), rgb('#ffffff', 1.1)];
    if (shape) to[1] = rnd(30, Math.max(40, top * 0.9));
    var o = { c1: type === 'willow' ? null : c[0], c2: type === 'willow' ? null : c[1], size: size, sound: snd, light: 0.42, trail: c[0] };
    if (at - fw.time < 0.35) fw.burst(to, at, type, o); else fw.launch([to[0] * 0.75 + rnd(-3, 3), 3, to[2] + 4], to, at, type, o);
  }
  var MODES = ['slam', 'wave', 'bagsak', 'kembot', 'rows', 'slam', 'ghosts', 'wave'];
  var DN = D.dance, BEAT = 60 / DN.bpm;
  S.dance = {
    enter: function () {
      show('gl'); setLook('street'); flashV = calmMotion ? 0.3 : 0.85; wordsEl.hidden = false; hud.hidden = true;
      this.t = 0; this.tr = 0; this.loop = 0; this.cur = 0; this.wi = -1; this.g = 0; this.used = []; this.beat0 = 0; this.lastBeat = 0;
      street.uAwake.value = 20; street.uParty.value = 1; this.reps = 0;
      street.motors.forEach(function (m) { m.root.visible = true; m.wheelie = 0; });
      danceA.forEach(function (a) { a.volume = 1; }); danceA[0].currentTime = 0; play(danceA[0]); danceA[1].currentTime = DN.loopIn;
      // Listahan ng lahat ng putok, nakatapat sa mga bagsak ng kanta
      this.once = !C.danceSeconds; this.tot = C.danceSeconds || (isFinite(danceA[0].duration) && danceA[0].duration) || DN.length;
      var ev = [], tot = this.tot, rush = Math.min(7, tot * 0.26), k = 0, off = 0, i = 0;
      while (off < tot) { DN.hits.forEach(function (h) { var T = off + (k ? h - DN.loopIn : h); if (T > 1.2 && T < tot - 1.2) ev.push(T); }); off += k ? DN.loopOut - DN.loopIn : DN.loopOut; k++; }
      this.ev = ev.map(function (T) { return { t: T, n: T > tot - rush ? 3 : i % 6 === 5 ? 5 : i % 2 ? 2 : 3, type: TYPES[i++ % TYPES.length] }; });
      this.e = 0; this.fin = tot - rush;
      for (i = 0; i < 9; i++) skyBurst(fw.time + 0.02 + i * 0.05, ['peony', 'crackle', 'willow', 'ring', 'peony', 'smile', 'palm', 'peony', 'motor'][i], rnd(0.95, 1.2), i % 3 ? 0 : 0.45);
    },
    update: function (dt) {
      var au = danceA[this.cur], self = this;
      this.tr = follow(this.tr, au, dt);
      var t = this.t = this.once ? this.tr : this.t + dt;
      if (!this.once && (this.tr >= DN.loopOut || au.ended)) { // ulitin nang walang patid
        var nx = danceA[1 - this.cur]; if (Math.abs(nx.currentTime - DN.loopIn) > 0.05) nx.currentTime = DN.loopIn;
        play(nx); stop(au); this.cur = 1 - this.cur; this.tr = DN.loopIn; this.beat0 += Math.round((DN.loopOut - DN.loopIn) / BEAT);
        setTimeout(function () { au.currentTime = DN.loopIn; }, 60);
      }
      var tot = this.tot;
      if (!this.once) { var vol = clamp((tot - t) / 1.6, 0, 1); danceA[this.cur].volume = vol * vol; }
      var r = env(DN, this.tr), beat = (this.tr - DN.phase) / BEAT + this.beat0, bf = beat - Math.floor(beat), pulse = Math.pow(1 - bf, 3);
      street.uBeat.value = beat; wordsEl.style.setProperty('--beat', (calmMotion ? pulse * 0.3 : pulse).toFixed(3));

      while (this.e < this.ev.length && this.ev[this.e].t - t < 1.05) {
        var E = this.ev[this.e++]; for (var n = 0; n < E.n; n++) skyBurst(fw.time + Math.max(0.05, E.t - t) + n * 0.06, n ? ['peony', 'willow', 'crackle', 'ring'][(this.e + n) % 4] : E.type, rnd(0.85, 1.2), n ? 0 : 0.34);
      }
      if (t > this.fin && t < tot - 1.4) { this.fin += 0.16; skyBurst(fw.time + 0.7, ['peony', 'crackle', 'peony', 'willow', 'palm', 'ring'][Math.floor(Math.random() * 6)], rnd(0.9, 1.3), Math.random() < 0.4 ? 0.3 : 0); }

      this.choreo(beat, pulse, r, dt, t);

      // Mga salitang paulit-ulit
      var wi = Math.floor(Math.max(0, beat) / 4);
      if (t > tot - 0.9) { wordsEl.hidden = true; } else if (wi !== this.wi) { this.wi = wi; word(this.reps++); }
      if (this.g < C.payag.length * 2 && t > 4 + this.g * 4.6 && this.shot !== 1) { bubble(C.payag[this.g % C.payag.length], self.used, 0.62); this.g++; }

      post.fade = clamp((tot - t) / 0.8, 0, 1);
      // Kapag isang beses lang, hinihintay ang mismong dulo ng tunog para walang putol
      if (this.once ? (au.ended && t > 2) || t >= tot + 0.25 : t >= tot) go('ending');
    },
    choreo: function (beat, pulse, r, dt, t) {
      var phrase = Math.floor(Math.max(0, beat) / 8), mv = phrase % 5, M = street.motors;
      M.forEach(function (m, i) {
        var b = beat - i * (mv === 2 ? 0.5 : 0), s = Math.sin(b * Math.PI), hop = Math.abs(s), sgn = i % 2 ? -1 : 1;
        var y = hop * 0.12, ry = m.ry, wl = 0, rx = 0, x = m.home.x, z = m.home.z, st = 0;
        if (mv === 0) { ry += Math.sin(b * Math.PI) * 0.30 * sgn; rx = Math.sin(b * Math.PI) * 0.16; }
        if (mv === 1) { wl = 0.18 + 0.42 * hop; ry += Math.sin(b * Math.PI / 2) * 0.22; }
        if (mv === 2) { y = Math.pow(hop, 0.8) * 0.75; wl = Math.sin(b * Math.PI * 2) * 0.14; }
        if (mv === 3) { ry += ease((beat % 8) / 8) * Math.PI * 4 * sgn; wl = 0.25; y = 0.05; }
        if (mv === 4) { x += Math.sin(b * Math.PI / 2) * 0.42; rx = -Math.cos(b * Math.PI / 2) * 0.2; st = Math.sin(b * Math.PI) * 0.6; }
        m.steerTo = st; m.wheelie = calmMotion ? wl * 0.4 : wl;
        m.root.position.set(x, y, z); m.root.rotation.set(rx, ry, 0, 'YXZ');
        m.root.scale.set(1 + (0.5 - hop) * 0.06, 1 - (0.5 - hop) * 0.13, 1 + (0.5 - hop) * 0.06);
        m.update(dt, t + i, 0.15 + pulse * 0.5, 8); exhaust(m, dt * 0.45, pulse * 0.7);
      });
      // Palit-palit ang kuha ng kamera
      var shot = this.shot = [0, 0, 2, 0, 1, 0, 3, 0][phrase % 8], u = (beat % 8) / 8;
      if (shot === 0) { cam.p.set(Math.sin(t * 0.22) * 1.6, 1.15, 9.0); cam.l.set(0, 7.7, -12); cam.fov = 56; }
      if (shot === 1) { cam.p.set(0, 1.3, 10); cam.l.set(0, 13, -20); cam.fov = 60; }
      if (shot === 2) { cam.p.set(-4.2 + u * 8.4, 0.42, 4.9); cam.l.set(-2.2 + u * 4.4, 4.2, -6); cam.fov = 56; }
      if (shot === 3) { var a = -0.55 + u * 1.1; cam.p.set(Math.sin(a) * 7.8, 0.6, Math.cos(a) * 7.8); cam.l.set(0, 5.0, -6); cam.fov = 60; }
      cam.roll = Math.sin(beat * Math.PI / 4) * 0.022; cam.shake = pulse * 0.25;
    },
    exit: function () { danceA.forEach(stop); wordsEl.hidden = true; wordsEl.textContent = ''; street.motors.forEach(function (m) { m.steerTo = 0; m.root.scale.set(1, 1, 1); m.root.rotation.set(0, m.ry, 0); }); }
  };

  var curWord = null;
  function buildWord(set, cls) {
    var e = document.createElement('div'); e.className = 'w ' + cls; var i = 0;
    var tall = W / H < 1.05, lines = [['HAPPY NEW', 'hn']]; if (tall) set.forEach(function (s) { lines.push([s, '']); }); else lines.push([set.join(''), '']);
    lines.forEach(function (l) {
      var d = document.createElement('span'); d.className = 'ln ' + l[1];
      l[0].split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = c === ' ' ? '\u00a0' : c; d.appendChild(s); });
      e.appendChild(d);
    });
    return e;
  }
  function fitWords() {
    if (!curWord) return;
    curWord.forEach(function (e) {
      e.style.setProperty('--fs', 100); e.style.setProperty('--hn', W / H < 1.05 ? 0.62 : 0.56);
      var w = e.offsetWidth || 600, h = e.offsetHeight || 200, cap = W / H < 1.05 ? 0.40 : 0.46;
      e.style.setProperty('--fs', Math.min(W * 0.90 / w * 100, H * cap / h * 100));
    });
  }
  function word(i) {
    var set = C.words[i % C.words.length], cls = i % 2 ? 'jer' : 'hoy', mode = MODES[Math.floor(i / 2) % MODES.length], full = 'HAPPY NEW ' + set.join('');
    wordsEl.textContent = ''; curWord = null;
    if (mode === 'rows') {
      var R = document.createElement('div'); R.className = 'rows'; var rf = clamp(W * 0.075, 40, H * 0.105), n = Math.max(4, Math.round(H * 1.1 / (rf * 1.5)));
      for (var j = 0; j < n; j++) {
        var p = document.createElement('p'), k = Math.ceil(W * 1.3 / (rf * full.length * 0.78)) * 2, s = '';
        for (var q = 0; q < k; q++) s += full + '\u2002'; p.textContent = s; p.style.setProperty('--k', ['#ffe11f', '#ff5aa8', '#7dfbff', '#ffffff'][(j + i) % 4]); R.appendChild(p);
      }
      R.style.setProperty('--rf', rf); wordsEl.appendChild(R); return;
    }
    var tilt = [-3, 2.5, -1.5, 3][i % 4] + 'deg', list = [];
    if (mode === 'ghosts') for (var g = 0; g < 4; g++) { var x = buildWord(set, cls + ' ghost'); x.style.setProperty('--g', g); list.push(x); }
    list.push(buildWord(set, cls + ' ' + (mode === 'ghosts' ? 'slam' : mode)));
    list.forEach(function (e) { e.style.setProperty('--tilt', tilt); wordsEl.appendChild(e); });
    curWord = list; fitWords();
  }

  /* ================= EKSENA 5: HAPPY NEW YEAR ================= */
  S.ending = {
    enter: function () {
      show('gl'); setLook('calm'); fw.clear(); this.t = 0; this.k = 0; this.next = 12.5; this.side = 1; flashV = 0;
      calm.uShow.value = 0; calm.uT.value = -1; $('srEnding').textContent = '';
      cam.p.set(0, 3.4, 0); cam.fov = 45; cam.roll = 0; cam.shake = 0;
    },
    update: function (dt) {
      var t = this.t += dt, B = 5.6, c = calm.center;
      post.fade = ease((t - 0.9) / 2.2);
      if (this.k === 0 && t > 1.3) { this.k = 1; if (C.endingMusic) Sound.startEnding(); }
      if (this.k === 1 && t > 3.0) {
        this.k = 2; // isang gintong kwitis lang, tahimik na umaakyat
        fw.launch([0, 0.2, c.z], [c.x, c.y, c.z], fw.time + B - t, 'peony', { size: 0.9, c1: Fireworks.GOLD, c2: [1.3, 1.05, 0.7], sound: 0.5, soft: true, light: 1.0 });
      }
      if (t > B) calm.uT.value = t - B;
      calm.uShow.value = ease((t - B - 4.1) / 2.4);
      if (this.k === 2 && t > B + 4.6) { this.k = 3; $('srEnding').textContent = 'HAPPY NEW YEAR ' + C.year; }
      if (this.k === 3 && t > 17) { this.k = 4; $('replay').hidden = false; }
      if (t > this.next) {
        // Mabagal at marangal na fireworks sa magkabilang gilid
        var a = W / H, vw = 45 * Math.tan(22.5 * Math.PI / 180) * a, sd = this.side = -this.side, z = rnd(-78, -62), kx = -z / 45;
        var ty = ['willow', 'peony', 'willow', 'crackle', 'willow'][Math.floor(Math.random() * 5)], pal = [[1.35, 0.86, 0.32], [1.2, 1.12, 0.95], [0.62, 0.78, 1.3], [1.3, 0.62, 0.5]][Math.floor(Math.random() * 4)];
        var to = [sd * vw * kx * rnd(0.35, 0.92), rnd(20, 34) * (a < 1 ? 1.25 : 1), z];
        fw.launch([to[0] * 0.92, 0.2, z], to, fw.time + 1.9, ty, { size: rnd(1.1, 1.6), c1: ty === 'willow' ? null : pal, c2: ty === 'willow' ? [1.05, 0.52, 0.16] : [1.2, 1.0, 0.7], sound: 0.22, soft: true, light: 0.32 });
        this.next = t + (Math.random() < 0.3 ? 0.5 : rnd(1.5, 2.7));
      }
      var d = ease((t - 3) / 14); cam.p.set(Math.sin(t * 0.07) * 0.7, 3.4, 1.8 - d * 1.8);
      cam.l.set(Math.sin(t * 0.07) * 0.25, 3.4 + 40 * Math.tan(7.6 * Math.PI / 180), -40);
    },
    exit: function () { Sound.stopEnding(); $('replay').hidden = true; $('srEnding').textContent = ''; }
  };

  /* ================= MAKINA NG PALABAS ================= */
  var scene = null, sceneName = '', silent = false;
  function show(which) { $('videoScene').hidden = which !== 'video'; $('gl').style.visibility = which === 'video' ? 'hidden' : 'visible'; }
  function setLook(n) {
    var st = n === 'street'; active = st ? street.scene : calm.scene;
    post.strength = st ? 0.30 : 0.42; post.threshold = st ? 0.92 : 0.78; post.vig = st ? 0.35 : 0.5; post.fade = 1;
  }
  function play(m) { if (silent) return; var p = m.play(); if (p && p.catch) p.catch(function () {}); }
  function stop(m) { m.pause(); }
  // Orasan na sumusunod sa mismong tunog, pero makinis
  function follow(t, a, dt) {
    if (silent || a.paused || a.readyState < 3) return t + dt;
    var e = a.currentTime - (t + dt); return Math.abs(e) > 0.12 ? a.currentTime : t + dt + e * 0.12;
  }
  function go(n) {
    // Bagong eksena: subukang linawin ulit, baka lumuwag na ang device
    if (scene && !msaa && pr < prTop) { pr = Math.min(prTop, pr * 1.2); quality(); }
    slow = cnt = 0;
    if (scene) scene.exit(); sceneName = n; scene = S[n]; if (n !== 'ending') cam.shake = 0; scene.enter(); }

  function step(dt) {
    if (scene) scene.update(dt);
    fw.update(dt); street.puffs.update(dt);
    Toon.U.uFlash.value.set(fw.flash[0], fw.flash[1], fw.flash[2]);
    flashV = Math.max(0, flashV - dt * 1.7);
  }
  function render() {
    flashEl.style.opacity = flashV > 0.003 ? flashV.toFixed(3) : 0;
    if (sceneName === 'video') return;
    applyCam(fw.time, sceneName === 'ending'); post.time = fw.time % 10; fw.commit(); post.render(active, camera);
  }

  var last = 0, paused = false, slow = 0, cnt = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (paused || window.__manual) { last = now; return; }
    var raw = (now - last) / 1000, dt = Math.min(raw, 0.1); last = now;
    step(dt); render();
    // Kusang binabaan ang resolution kapag hirap ang device
    if (sceneName !== 'video' && raw < 0.5) { slow += Math.min(raw, 0.1); if (++cnt >= 30) { var avg = slow / cnt; if (avg > 0.0225 && (msaa || pr > 0.6)) { if (msaa) msaa = 0; else pr = Math.max(0.6, pr * 0.85); quality(); } slow = cnt = 0; } }
  }

  // Kapag lumipat ng tab, humihinto lahat at tutuloy pagbalik
  var held = [];
  document.addEventListener('visibilitychange', function () {
    if (!scene) return;
    if (document.hidden) { paused = true; held = media.filter(function (m) { return !m.paused; }); held.forEach(stop); Sound.suspend(); }
    else { paused = false; held.forEach(play); held = []; Sound.resume(); }
  });

  /* ---------- LOADING ---------- */
  function loadOne(els, url, report) {
    function direct() { // kapag binuksan lang ang file (walang server)
      return Promise.all(els.map(function (el) {
        return new Promise(function (ok) {
          var done = function () { clearTimeout(tm); ok(!el.error); }, tm = setTimeout(done, 20000);
          el.addEventListener('canplaythrough', done, { once: true }); el.addEventListener('error', done, { once: true });
          el.src = url; el.load();
        });
      })).then(function (r) { report(1); return r[0]; });
    }
    if (!/^http/.test(location.protocol) || !window.fetch || !window.ReadableStream) return direct();
    // Buong file ang kinukuha bago magsimula, kaya hindi mapuputol sa gitna
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      var tot = +r.headers.get('content-length') || 0, got = 0, parts = [], rd = r.body.getReader(), type = r.headers.get('content-type') || (/mp4$/.test(url) ? 'video/mp4' : 'audio/mpeg');
      return (function pump() { return rd.read().then(function (x) { if (x.done) return new Blob(parts, { type: type }); parts.push(x.value); got += x.value.length; if (tot) report(Math.min(0.98, got / tot)); return pump(); }); })();
    }).then(function (b) {
      var u = URL.createObjectURL(b);
      return Promise.all(els.map(function (el) { return new Promise(function (ok) { var tm = setTimeout(function () { ok(true); }, 8000), d = function () { clearTimeout(tm); ok(!el.error); }; el.addEventListener('canplaythrough', d, { once: true }); el.addEventListener('error', d, { once: true }); el.src = u; el.load(); }); })).then(function (r) { report(1); return r[0]; });
    }).catch(direct);
  }

  var prog = { shown: 0, parts: [0, 0, 0, 0, 0], w: [0.18, 0.28, 0.18, 0.08, 0.28], done: false };
  function target() { return prog.parts.reduce(function (s, p, i) { return s + p * prog.w[i]; }, 0); }
  function loaderTick(now) {
    if (prog.done) return;
    var dt = Math.min(0.05, (now - (loaderTick.l || now)) / 1000); loaderTick.l = now;
    // Pinakamabilis na 3 segundo para mabasa ang mga biro
    prog.shown = Math.min(target(), prog.shown + dt / 3);
    var p = prog.shown > 0.999 ? 1 : prog.shown, n = Math.floor(p * 100);
    $('bar').style.setProperty('--p', p); $('pct').textContent = n; $('bar').setAttribute('aria-valuenow', n);
    var j = C.loading[Math.min(C.loading.length - 1, Math.floor(p * C.loading.length))]; if ($('joke').textContent !== j) $('joke').textContent = j;
    if (p >= 1) { prog.done = true; ready(); } else requestAnimationFrame(loaderTick);
  }
  function ready() {
    $('joke').textContent = missing.length ? 'May kulang na file: ' + missing.join(', ') : 'Ayos! Umaandar na.';
    $('ready').textContent = C.ready; $('loader').classList.add('ready'); $('start').disabled = false;
  }
  var missing = [];

  $('start').addEventListener('click', function () {
    this.disabled = true; Sound.init(); Sound.putok(0.5);
    // "Binubuksan" ang bawat media habang may pindot, para payagan ng iPhone na tumugtog mamaya
    media.forEach(function (m) { if (m === motorA) return; var p = m.play(); m.pause(); if (p && p.catch) p.catch(function () {}); });
    $('loader').classList.add('bye'); $('mute').hidden = false;
    setTimeout(function () { $('loader').hidden = true; }, 650);
    var h = location.hash.slice(1); last = performance.now(); go(S[h] ? h : 'motor'); requestAnimationFrame(frame);
  });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !$('start').disabled && document.activeElement !== $('start')) { e.preventDefault(); $('start').click(); } });
  $('replay').addEventListener('click', function () { fw.clear(); go('motor'); });
  $('mute').addEventListener('click', function () {
    var m = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', m); this.setAttribute('aria-label', m ? 'Buksan ang tunog' : 'Patayin ang tunog');
    media.forEach(function (x) { x.muted = m; }); Sound.mute(m);
  });

  requestAnimationFrame(loaderTick);
  var fontsReady = document.fonts && document.fonts.load ? Promise.all(['400 40px Knewave', '400 40px Chango', '700 40px "Baloo 2"', '500 40px "Bodoni Moda"'].map(function (f) { return document.fonts.load(f, 'HAPPY 2027'); })) : Promise.resolve();
  fontsReady.catch(function () {}).then(function () {
    prog.parts[3] = 1;
    var jobs = [[[motorA], C.files.motor, 0], [[video], C.files.video, 1], [danceA, C.files.dance, 2]].map(function (j) {
      return loadOne(j[0], j[1], function (p) { prog.parts[j[2]] = p; }).then(function (ok) { if (!ok) missing.push(j[1]); });
    });
    // Binubuo ang 3D at pinapainit ang shaders para walang lag sa simula
    setTimeout(function () {
      try {
        setup3D(); prog.parts[4] = 0.4; window.addEventListener('resize', resize); resize();
        setTimeout(function () {
          street.motors.forEach(function (m) { m.root.visible = true; });
          fw.burst([0, 10, -40], 0.01, 'peony', {}); fw.update(0.05); fw.commit();
          cam.p.set(0, 2, 9); cam.l.set(0, 2, 0); setLook('street'); applyCam(0); post.render(active, camera); prog.parts[4] = 0.7;
          setTimeout(function () { calm.uT.value = 1; setLook('calm'); post.render(active, camera); calm.uT.value = -1; setLook('street'); bench(); fw.clear(); prog.parts[4] = 1; }, 30);
        }, 30);
      } catch (e) {
        console.error(e); prog.done = true;
        $('joke').textContent = 'Hindi kaya ng browser na ito ang 3D. Subukan sa bagong Chrome, Edge, o Safari.';
      }
    }, 60);
    return Promise.all(jobs);
  });

  // Para sa pagsubok: SHOW.jump('dance', 12) sa console
  window.SHOW = {
    jump: function (n, sec, mute) { silent = !!mute; if (n) go(n); for (var i = 0; i < sec * 60; i++) step(1 / 60); render(); },
    render: render, state: function () { return { scene: sceneName, t: scene && scene.t, tr: scene && scene.tr, pr: +pr.toFixed(2), msaa: msaa }; }
  };
})();
