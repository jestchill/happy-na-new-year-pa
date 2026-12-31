/* Mga sound effect na gawa ng WebAudio: putok, sipol ng kwitis, kuliglig, at ang musika ng ending. */
(function () {
  var ctx = null, master, wet, noiseBuf, muted = false, endingTimer = 0, crickets = null;

  function init() {
    if (ctx) { ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    var lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -10; lim.ratio.value = 8;
    master.connect(lim); lim.connect(ctx.destination);

    var n = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

    // Reverb para malawak ang tunog ng ending
    var len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var ch = ir.getChannelData(c);
      for (var j = 0; j < len; j++) ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 2.6);
    }
    var conv = ctx.createConvolver(); conv.buffer = ir;
    wet = ctx.createGain(); wet.gain.value = 0.5;
    wet.connect(conv); conv.connect(master);
  }

  function noise(t, dur, type, f0, f1, q, vol, dest) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  function tone(t, dur, type, f0, f1, vol, dest) {
    var o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function boom(vol, soft) {
    if (!ctx) return;
    var t = ctx.currentTime, r = 0.85 + Math.random() * 0.3;
    tone(t, soft ? 1.6 : 1.0, 'sine', 95 * r, 32, vol, soft ? wet : master);
    noise(t, soft ? 1.8 : 0.9, 'lowpass', soft ? 420 : 1600 * r, 90, 0.5, vol * 0.8, soft ? wet : master);
  }

  function crackle(vol) {
    if (!ctx) return;
    for (var i = 0; i < 26; i++) {
      noise(ctx.currentTime + 0.5 + Math.random() * 1.1, 0.03, 'highpass', 3000, 2500, 0.8, vol * (0.3 + Math.random() * 0.7));
    }
  }

  function whistle(dur, vol) {
    if (!ctx) return;
    var t = ctx.currentTime;
    noise(t, 0.25, 'lowpass', 900, 120, 1, 0.5);
    var o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(700, t);
    o.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.8);
    o.frequency.exponentialRampToValueAtTime(1900, t + dur);
    l.frequency.value = 17; lg.gain.value = 55; l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + dur); l.stop(t + dur);
  }

  function putok(vol) {
    if (!ctx) return;
    var t = ctx.currentTime;
    noise(t, 0.16, 'bandpass', 900, 200, 0.6, vol);
    tone(t, 0.18, 'square', 130, 45, vol * 0.4);
  }

  function setCrickets(on) {
    if (!ctx) return;
    if (crickets) { clearInterval(crickets); crickets = null; }
    if (!on) return;
    var chirp = function () {
      if (ctx.state !== 'running') return;
      for (var i = 0; i < 4; i++) tone(ctx.currentTime + i * 0.055, 0.04, 'sine', 4300, 4150, 0.045);
    };
    chirp(); crickets = setInterval(chirp, 620);
  }

  /* Auld Lang Syne (tradisyonal, public domain) na parang music box */
  var N = { C4: 60, D4: 62, F4: 65, G4: 67, A4: 69, C5: 72, D5: 74, F5: 77 };
  var MELODY = [
    ['C4', 1],
    ['F4', 1.5], ['F4', .5], ['F4', 1], ['A4', 1], ['G4', 1.5], ['F4', .5], ['G4', 1], ['A4', 1],
    ['F4', 1.5], ['F4', .5], ['A4', 1], ['C5', 1], ['D5', 3], ['D5', 1],
    ['C5', 1.5], ['A4', .5], ['A4', 1], ['F4', 1], ['G4', 1.5], ['F4', .5], ['G4', 1], ['A4', 1],
    ['F4', 1.5], ['D4', .5], ['D4', 1], ['C4', 1], ['F4', 3], ['D5', 1],
    ['C5', 1.5], ['A4', .5], ['A4', 1], ['F4', 1], ['G4', 1.5], ['F4', .5], ['G4', 1], ['D5', 1],
    ['C5', 1.5], ['A4', .5], ['A4', 1], ['C5', 1], ['D5', 3], ['F5', 1],
    ['C5', 1.5], ['A4', .5], ['A4', 1], ['F4', 1], ['G4', 1.5], ['F4', .5], ['G4', 1], ['A4', 1],
    ['F4', 1.5], ['D4', .5], ['D4', 1], ['C4', 1], ['F4', 3]
  ];
  var F = [41, 57, 60, 65], C = [36, 55, 58, 64], Bb = [34, 58, 62, 65], Dm = [38, 57, 62, 65];
  var CHORDS = [F, C, F, Bb, F, C, Bb, F, F, C, F, Bb, F, C, Dm, F];
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  function bell(t, m, vol) {
    [[1, 1, 2.6], [2, 0.32, 1.6], [4.02, 0.1, 0.7]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz(m + 12) * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * p[1], t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); g.connect(master); g.connect(wet);
      o.start(t); o.stop(t + p[2] + 0.05);
    });
  }

  function pad(t, notes, dur) {
    notes.forEach(function (m, i) {
      [-5, 5].forEach(function (det) {
        var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det;
        f.type = 'lowpass'; f.frequency.value = i ? 900 : 380;
        var v = i ? 0.018 : 0.05;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v, t + dur * 0.4);
        g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.35);
        o.connect(f); f.connect(g); g.connect(master); g.connect(wet);
        o.start(t); o.stop(t + dur * 1.4);
      });
    });
  }

  function startEnding() {
    if (!ctx) return;
    stopEnding();
    var beat = 60 / 76, bar = beat * 4, i = 0, mel = 0, tM = ctx.currentTime + 0.6, tC = tM + beat;
    // Nagsusulat lang ng ilang segundo sa unahan para puwedeng itigil anumang oras
    endingTimer = setInterval(function () {
      var ahead = ctx.currentTime + 1.2;
      while (tM < ahead) {
        var n = MELODY[mel];
        bell(tM, N[n[0]], 0.13);
        tM += n[1] * beat; mel++;
        if (mel >= MELODY.length) { mel = 0; }
      }
      while (tC < ahead) { pad(tC, CHORDS[i % CHORDS.length], bar); tC += bar; i++; }
    }, 200);
  }
  function stopEnding() { clearInterval(endingTimer); endingTimer = 0; }

  window.Sound = {
    init: init, boom: boom, crackle: crackle, whistle: whistle, putok: putok, crickets: setCrickets,
    startEnding: startEnding, stopEnding: stopEnding,
    suspend: function () { if (ctx) ctx.suspend(); },
    resume: function () { if (ctx) ctx.resume(); },
    mute: function (m) { muted = m; if (master) master.gain.value = m ? 0 : 1; }
  };
})();
