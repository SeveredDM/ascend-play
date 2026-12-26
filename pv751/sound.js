/* Ascend v7.5: music and sound effects, made in code with the Web Audio API (no sound files). Original music.
   window.SFX.play(name), SFX.fx(battleEvent), SFX.music(mood).
   Moods: town, dungeon, wild, gate, boss, rift, legend, raid, duel, god (and 'battle', the same as wild).
   Settings live in the app (sfx, music); this file only makes the sounds. */
(function (root) {
  var ctx = null, master = null, sfxBus = null, musBus = null;
  var on = { sfx: true, music: true }, vol = { sfx: 0.55, music: 0.22 };
  function init() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = vol.music; musBus.connect(master);
    // v7.5: a short echo on effects so every sound sits in the same space
    try { var dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter(); dl.delayTime.value = 0.16; fb.gain.value = 0.28; wet.gain.value = 0.18; lp.type = 'lowpass'; lp.frequency.value = 2600;
      sfxBus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(master); } catch (e) { }
    return ctx;
  }
  // phones (and Safari) only let sound start after a tap
  function unlock() {
    var c = init(); if (!c) return;
    if (c.state === 'suspended') { try { c.resume().then(function () { if (want && !timer) startMusic(want); }); } catch (e) { } }
    // iOS: a silent one-sample buffer played inside the tap opens the audio path
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { }
    if (want && !timer) startMusic(want);
  }
  if (root.document) ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(function (ev) { root.document.addEventListener(ev, unlock, { passive: true }); });

  function tone(o) {
    var c = init(); if (!c) return;
    if (o.music ? !on.music : !on.sfx) return;
    var t = (o.at || c.currentTime) + (o.delay || 0), dur = o.dur || 0.15;
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.detune) osc.detune.value = o.detune;
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur);
    var a = o.attack || 0.005, peak = (o.vol || 0.3) * (o.k || 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var out = g;
    if (o.lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; }
    osc.connect(g); out.connect(o.music ? musBus : sfxBus);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  var nbuf = null;
  function noise(o) {
    var c = init(); if (!c) return;
    if (o.music ? !on.music : !on.sfx) return;
    var t = (o.at || c.currentTime) + (o.delay || 0), dur = o.dur || 0.12;
    if (!nbuf) { var len = c.sampleRate, d; nbuf = c.createBuffer(1, len, c.sampleRate); d = nbuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    var src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    src.buffer = nbuf; f.type = o.hp ? 'highpass' : o.bp ? 'bandpass' : 'lowpass'; f.frequency.value = o.freq || 1800; if (o.q) f.Q.value = o.q;
    var v = (o.vol || 0.3) * (o.k || 1);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.music ? musBus : sfxBus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }
  var N = function (semi) { return 440 * Math.pow(2, (semi - 9) / 12); }; // semitones from C4
  function arp(list, o) { list.forEach(function (s, i) { tone({ f: N(s), dur: o.dur || 0.2, vol: o.vol || 0.12, type: o.type || 'triangle', delay: (o.delay || 0) + i * (o.gap || 0.05), lp: o.lp, k: o.k }); }); }

  // ---- element layers: each element has its own sound, used by skills and Mythos moves ----
  var ELS = {
    fire: function (k) { noise({ dur: 0.32, freq: 2200, vol: 0.22, k: k }); noise({ dur: 0.18, freq: 5200, hp: true, vol: 0.08, delay: 0.05, k: k }); tone({ f: 240, f2: 85, dur: 0.3, vol: 0.2, type: 'sawtooth', lp: 1200, k: k }); },
    water: function (k) { [0, 0.06, 0.13].forEach(function (d, i) { tone({ f: 520 + i * 160, f2: 1100 + i * 220, dur: 0.09, vol: 0.14, type: 'sine', delay: d, k: k }); }); noise({ dur: 0.28, freq: 900, vol: 0.16, delay: 0.04, k: k }); },
    earth: function (k) { tone({ f: 95, f2: 38, dur: 0.32, vol: 0.38, type: 'square', lp: 380, k: k }); noise({ dur: 0.26, freq: 320, vol: 0.3, k: k }); noise({ dur: 0.12, freq: 1200, vol: 0.1, delay: 0.1, k: k }); },
    storm: function (k) { tone({ f: 1900, f2: 180, dur: 0.14, vol: 0.18, type: 'square', lp: 5000, k: k }); noise({ dur: 0.12, freq: 4200, hp: true, vol: 0.2, k: k }); tone({ f: 1400, f2: 240, dur: 0.1, vol: 0.12, type: 'sawtooth', delay: 0.09, k: k }); },
    frost: function (k) { [0, 0.04, 0.09, 0.15].forEach(function (d, i) { tone({ f: [2093, 2637, 3136, 2349][i], dur: 0.35, vol: 0.07, type: 'triangle', delay: d, k: k }); }); noise({ dur: 0.2, freq: 6500, hp: true, vol: 0.08, k: k }); },
    light: function (k) { arp([24, 28, 31, 36], { dur: 0.55, vol: 0.09, type: 'sine', gap: 0.035, k: k }); tone({ f: N(36), dur: 0.8, vol: 0.05, type: 'triangle', delay: 0.05, k: k }); },
    shadow: function (k) { tone({ f: 170, f2: 55, dur: 0.42, vol: 0.2, type: 'sawtooth', lp: 650, k: k }); tone({ f: 176, f2: 58, dur: 0.42, vol: 0.16, type: 'sawtooth', lp: 650, k: k }); noise({ dur: 0.35, freq: 500, bp: true, q: 3, vol: 0.12, k: k }); }
  };
  function elSound(el, k) { var f = ELS[el]; if (f) try { f(k || 1); } catch (e) { } }

  var SOUNDS = {
    tap: function () { tone({ f: 880, dur: 0.05, vol: 0.12, type: 'triangle' }); },
    hit: function () { noise({ dur: 0.09, freq: 1400, vol: 0.35 }); tone({ f: 180, f2: 70, dur: 0.12, vol: 0.35, type: 'square', lp: 900 }); },
    crit: function () { noise({ dur: 0.14, freq: 2600, vol: 0.4 }); tone({ f: 260, f2: 60, dur: 0.2, vol: 0.4, type: 'sawtooth', lp: 1400 }); tone({ f: 1320, dur: 0.12, vol: 0.18, type: 'triangle', delay: 0.02 }); },
    hurt: function () { tone({ f: 140, f2: 55, dur: 0.18, vol: 0.4, type: 'square', lp: 700 }); noise({ dur: 0.08, freq: 900, vol: 0.2 }); },
    heavy: function () { tone({ f: 110, f2: 35, dur: 0.32, vol: 0.45, type: 'square', lp: 500 }); noise({ dur: 0.22, freq: 600, vol: 0.32 }); },
    miss: function () { noise({ dur: 0.18, freq: 3000, vol: 0.15, hp: true }); },
    whoosh: function () { noise({ dur: 0.16, freq: 1800, bp: true, q: 1.2, vol: 0.22 }); noise({ dur: 0.1, freq: 3200, bp: true, q: 2, vol: 0.12, delay: 0.05 }); },
    slash: function () { noise({ dur: 0.1, freq: 3400, bp: true, q: 1.5, vol: 0.25 }); },
    pierce: function () { noise({ dur: 0.05, freq: 4000, hp: true, vol: 0.2 }); tone({ f: 900, f2: 300, dur: 0.07, vol: 0.12, type: 'square', lp: 3000 }); },
    guard: function () { tone({ f: 620, dur: 0.12, vol: 0.14, type: 'square', lp: 2500 }); tone({ f: 930, dur: 0.22, vol: 0.1, type: 'triangle', delay: 0.02 }); noise({ dur: 0.06, freq: 3000, vol: 0.1 }); },
    buff: function () { arp([12, 16, 19, 24], { dur: 0.18, vol: 0.11, type: 'square', lp: 2600, gap: 0.05 }); },
    debuff: function () { arp([12, 11, 7, 6], { dur: 0.2, vol: 0.11, type: 'sawtooth', lp: 1400, gap: 0.06 }); },
    cast: function () { [0, 4, 7, 12].forEach(function (s, i) { tone({ f: N(12 + s), dur: 0.22, vol: 0.12, type: 'triangle', delay: i * 0.04 }); }); },
    heal: function () { [7, 12, 16].forEach(function (s, i) { tone({ f: N(12 + s), dur: 0.35, vol: 0.12, type: 'sine', delay: i * 0.07 }); }); },
    summon: function () { tone({ f: 220, f2: 880, dur: 0.4, vol: 0.18, type: 'sawtooth', lp: 1600 }); tone({ f: N(19), dur: 0.4, vol: 0.12, delay: 0.25, type: 'triangle' }); },
    surge: function () { tone({ f: 80, f2: 640, dur: 0.7, vol: 0.22, type: 'sawtooth', lp: 2400 }); arp([12, 19, 24, 28, 31, 36], { dur: 0.5, vol: 0.1, type: 'square', lp: 3000, gap: 0.06, delay: 0.5 }); noise({ dur: 0.6, freq: 400, vol: 0.18, delay: 0.6 }); },
    rumble: function () { noise({ dur: 0.5, freq: 260, vol: 0.28 }); tone({ f: 60, f2: 40, dur: 0.5, vol: 0.25, type: 'sine' }); },
    shatter: function () { noise({ dur: 0.3, freq: 5200, hp: true, vol: 0.32 }); [0, 5, 11, 16].forEach(function (s, i) { tone({ f: N(s + 24), f2: N(s + 12), dur: 0.22, vol: 0.12, type: 'square', lp: 5000, delay: i * 0.03 }); }); tone({ f: 120, f2: 40, dur: 0.35, vol: 0.34, type: 'sine', delay: 0.02 }); },
    phase: function () { tone({ f: 55, f2: 41, dur: 0.9, vol: 0.34, type: 'sawtooth', lp: 900 }); noise({ dur: 0.7, freq: 300, vol: 0.2, at: undefined }); [0, 3, 7, 12].forEach(function (s, i) { tone({ f: N(s), dur: 0.4, vol: 0.12, type: 'sawtooth', lp: 1800, delay: 0.25 + i * 0.09 }); }); },
    perfect: function () { tone({ f: N(31), dur: 0.12, vol: 0.16, type: 'square', lp: 4000 }); tone({ f: N(36), dur: 0.3, vol: 0.14, type: 'triangle', delay: 0.06 }); },
    good: function () { tone({ f: N(24), dur: 0.1, vol: 0.12, type: 'triangle' }); },
    tick: function () { tone({ f: 1500, dur: 0.03, vol: 0.06, type: 'square', lp: 4000 }); },
    die: function () { tone({ f: 300, f2: 40, dur: 0.45, vol: 0.3, type: 'sawtooth', lp: 900 }); },
    wave: function () { tone({ f: 110, dur: 0.5, vol: 0.3, type: 'sawtooth', lp: 500 }); tone({ f: 116.5, dur: 0.5, vol: 0.25, type: 'sawtooth', lp: 500 }); },
    seal: function () { [0, 7, 12, 19, 24].forEach(function (s, i) { tone({ f: N(s + 7), dur: 0.18, vol: 0.13, type: 'triangle', delay: i * 0.06 }); }); },
    catch: function () { [0, 4, 7, 12, 16, 19, 24].forEach(function (s, i) { tone({ f: N(s + 12), dur: 0.25, vol: 0.14, type: 'triangle', delay: i * 0.07 }); }); },
    win: function () { [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [7, 0.5], [12, 0.62]].forEach(function (x) { tone({ f: N(x[0] + 12), dur: x[1] > 0.5 ? 0.6 : 0.2, vol: 0.18, type: 'square', lp: 2400, delay: x[1] }); }); },
    lose: function () { [[7, 0], [6, 0.25], [5, 0.5], [0, 0.8]].forEach(function (x) { tone({ f: N(x[0]), dur: 0.4, vol: 0.18, type: 'triangle', delay: x[1] }); }); },
    levelup: function () { [0, 4, 7, 12, 16, 19, 24].forEach(function (s, i) { tone({ f: N(s + 12), dur: 0.3, vol: 0.16, type: 'square', lp: 3000, delay: i * 0.08 }); }); tone({ f: N(36), dur: 0.9, vol: 0.12, type: 'triangle', delay: 0.6 }); },
    evolve: function () { tone({ f: 110, f2: 1760, dur: 1.2, vol: 0.18, type: 'sawtooth', lp: 2200 }); [12, 16, 19, 24, 28, 31].forEach(function (s, i) { tone({ f: N(s + 12), dur: 0.5, vol: 0.12, type: 'triangle', delay: 1.0 + i * 0.06 }); }); },
    coin: function () { tone({ f: 1320, dur: 0.08, vol: 0.15, type: 'square', lp: 4000 }); tone({ f: 1760, dur: 0.18, vol: 0.15, type: 'square', lp: 4000, delay: 0.07 }); },
    quest: function () { tone({ f: N(19), dur: 0.12, vol: 0.15, type: 'triangle' }); tone({ f: N(24), dur: 0.25, vol: 0.15, type: 'triangle', delay: 0.09 }); },
    gate: function () { tone({ f: 55, dur: 1.4, vol: 0.35, type: 'sawtooth', lp: 300 }); tone({ f: 58, dur: 1.4, vol: 0.3, type: 'sawtooth', lp: 300 }); noise({ dur: 0.8, freq: 400, vol: 0.2 }); },
    door: function () { tone({ f: 90, f2: 60, dur: 0.5, vol: 0.25, type: 'triangle', lp: 600 }); noise({ dur: 0.3, freq: 800, vol: 0.12 }); },
    boss: function () { [0, 0.35, 0.7].forEach(function (d) { tone({ f: 49, dur: 0.3, vol: 0.4, type: 'square', lp: 260, delay: d }); }); tone({ f: N(-5), dur: 1.4, vol: 0.18, type: 'sawtooth', lp: 900, delay: 1.0 }); }
  };
  ['fire', 'water', 'earth', 'storm', 'frost', 'light', 'shadow'].forEach(function (el) { SOUNDS['el_' + el] = function () { elSound(el, 1); }; });
  // v7.5: the rest of the game's sounds, remade to share one palette (soft bells, warm brass, A minor and C major)
  function bell(semi, o) { o = o || {}; tone({ f: N(semi), dur: o.dur || 0.5, vol: (o.vol || 0.1), type: 'sine', delay: o.delay || 0, attack: 0.004 }); tone({ f: N(semi + 19), dur: (o.dur || 0.5) * 0.6, vol: (o.vol || 0.1) * 0.35, type: 'sine', delay: o.delay || 0 }); }
  function brass(semi, o) { o = o || {}; tone({ f: N(semi), dur: o.dur || 0.3, vol: o.vol || 0.13, type: 'sawtooth', lp: o.lp || 1800, delay: o.delay || 0, attack: 0.03 }); tone({ f: N(semi), dur: o.dur || 0.3, vol: (o.vol || 0.13) * 0.5, type: 'square', lp: 900, delay: o.delay || 0, attack: 0.03, detune: 7 }); }
  var UI = {
    tap: function () { tone({ f: 1250, dur: 0.035, vol: 0.07, type: 'triangle' }); },
    tab: function () { tone({ f: 980, dur: 0.04, vol: 0.06, type: 'triangle' }); tone({ f: 1470, dur: 0.05, vol: 0.04, type: 'sine', delay: 0.025 }); },
    open: function () { tone({ f: 520, f2: 900, dur: 0.09, vol: 0.07, type: 'sine' }); bell(31, { vol: 0.03, dur: 0.25, delay: 0.04 }); },
    close: function () { tone({ f: 860, f2: 480, dur: 0.08, vol: 0.06, type: 'sine' }); },
    toggle: function () { tone({ f: 700, dur: 0.03, vol: 0.07, type: 'square', lp: 2400 }); tone({ f: 1050, dur: 0.04, vol: 0.05, type: 'triangle', delay: 0.03 }); },
    talk: function () { tone({ f: 420 + Math.random() * 120, dur: 0.035, vol: 0.035, type: 'triangle', lp: 1800 }); },
    coin: function () { bell(28, { vol: 0.1, dur: 0.25 }); bell(33, { vol: 0.1, dur: 0.45, delay: 0.07 }); noise({ dur: 0.12, freq: 7000, hp: true, vol: 0.03, delay: 0.05 }); },
    quest: function () { [0, 4, 7].forEach(function (s, i) { bell(19 + s, { vol: 0.1, dur: 0.35, delay: i * 0.07 }); }); brass(12, { dur: 0.45, vol: 0.07, delay: 0.21 }); },
    heal: function () { [16, 19, 24, 28].forEach(function (s, i) { bell(s, { vol: 0.07, dur: 0.5, delay: i * 0.06 }); }); },
    levelup: function () { [[0, 0], [4, 0.1], [7, 0.2], [12, 0.3]].forEach(function (x) { brass(x[0] + 12, { dur: 0.22, vol: 0.12, delay: x[1] }); }); brass(24, { dur: 0.9, vol: 0.13, delay: 0.42, lp: 2600 }); [24, 28, 31, 36].forEach(function (s, i) { bell(s + 12, { vol: 0.05, dur: 0.6, delay: 0.45 + i * 0.05 }); }); tone({ f: 70, f2: 40, dur: 0.3, vol: 0.25, type: 'sine', delay: 0.42 }); },
    evolve: function () { tone({ f: 110, f2: 1760, dur: 1.3, vol: 0.14, type: 'sawtooth', lp: 2000 }); noise({ dur: 1.2, freq: 900, bp: true, q: 0.8, vol: 0.08 }); [0, 4, 7, 12, 16].forEach(function (s, i) { bell(24 + s, { vol: 0.08, dur: 0.9, delay: 1.1 + i * 0.07 }); }); [0, 7, 12].forEach(function (s) { tone({ f: N(s), dur: 1.6, vol: 0.05, type: 'sine', delay: 1.1, attack: 0.2 }); }); },
    gate: function () { tone({ f: 55, dur: 1.5, vol: 0.32, type: 'sawtooth', lp: 280 }); tone({ f: 58.3, dur: 1.5, vol: 0.26, type: 'sawtooth', lp: 280 }); noise({ dur: 1.1, freq: 500, bp: true, q: 1.5, vol: 0.14 }); tone({ f: 200, f2: 1200, dur: 1.0, vol: 0.05, type: 'sine', delay: 0.4 }); },
    door: function () { tone({ f: 180, f2: 120, dur: 0.35, vol: 0.08, type: 'sawtooth', lp: 700 }); tone({ f: 70, f2: 50, dur: 0.18, vol: 0.25, type: 'sine', delay: 0.3 }); noise({ dur: 0.12, freq: 600, vol: 0.12, delay: 0.3 }); },
    boss: function () { [0, 0.32, 0.64].forEach(function (d) { tone({ f: 49, dur: 0.3, vol: 0.38, type: 'sine', delay: d }); noise({ dur: 0.2, freq: 300, vol: 0.18, delay: d }); }); brass(-15, { dur: 1.4, vol: 0.16, delay: 0.95, lp: 800 }); brass(-14, { dur: 1.4, vol: 0.12, delay: 0.95, lp: 800 }); },
    chest: function () { tone({ f: 160, f2: 110, dur: 0.2, vol: 0.12, type: 'sawtooth', lp: 900 }); [28, 31, 36, 40].forEach(function (s, i) { bell(s, { vol: 0.07, dur: 0.4, delay: 0.18 + i * 0.05 }); }); },
    travel: function () { noise({ dur: 0.6, freq: 1200, bp: true, q: 0.7, vol: 0.12 }); tone({ f: 300, f2: 900, dur: 0.5, vol: 0.06, type: 'sine' }); },
    error: function () { tone({ f: 220, dur: 0.09, vol: 0.09, type: 'square', lp: 1200 }); tone({ f: 185, dur: 0.14, vol: 0.09, type: 'square', lp: 1200, delay: 0.09 }); },
    win: function () { [[0, 0], [4, 0.11], [7, 0.22], [12, 0.33]].forEach(function (x) { brass(x[0] + 12, { dur: 0.2, vol: 0.12, delay: x[1] }); }); brass(19, { dur: 0.25, vol: 0.12, delay: 0.46 }); brass(24, { dur: 0.8, vol: 0.13, delay: 0.6, lp: 2600 }); bell(36, { vol: 0.05, dur: 0.8, delay: 0.62 }); },
    lose: function () { [[7, 0], [6, 0.28], [3, 0.56], [0, 0.9]].forEach(function (x) { brass(x[0] - 12, { dur: 0.5, vol: 0.1, delay: x[1], lp: 900 }); }); }
  };
  Object.keys(UI).forEach(function (k) { SOUNDS[k] = UI[k]; });
  function play(name) { if (!on.sfx) return; var c = init(); if (!c) return; if (c.state === 'suspended') try { c.resume(); } catch (e) { } try { (SOUNDS[name] || SOUNDS.tap)(); } catch (e) { } }
  // a skill's sound from its name: shields clang, heals chime, blades slash, and the element adds its own layer
  var SKILL_WORDS = [[/heal|mend|renew|bless|prayer|grace|life/i, 'heal'], [/guard|shield|wall|bulwark|aegis|stand|fort|ward|bastion|iron skin/i, 'guard'],
    [/roar|cry|focus|rage|might|fury|battle|war|stance|aura|domain|haste|sharpen|resolve/i, 'buff'], [/curse|hex|weaken|break|sunder|shatter|poison|venom/i, 'debuff'],
    [/arrow|shot|volley|pierce|thrust|lance|spear|needle|fang|bite/i, 'pierce'], [/slash|blade|cut|edge|cleave|strike|sword|reap/i, 'slash'],
    [/step|dash|shadowstep|phantom|blink|evade/i, 'whoosh']];
  var NAME_EL = [[/fire|flame|blaze|ember|inferno|burn|pyre|sun/i, 'fire'], [/water|tide|wave|torrent|rain|aqua|mist/i, 'water'], [/earth|stone|rock|quake|terra|iron|ground/i, 'earth'],
    [/storm|thunder|lightning|bolt|spark|volt|gale|wind/i, 'storm'], [/frost|ice|frozen|glacier|snow|cold|rime/i, 'frost'], [/light|holy|radiant|dawn|halo|star/i, 'light'], [/shadow|dark|void|night|death|gloom|soul/i, 'shadow']];
  function fromName(name, list) { for (var i = 0; i < list.length; i++) if (list[i][0].test(name || '')) return list[i][1]; return null; }
  var EL_KINDS = { fire: 1, water: 1, earth: 1, storm: 1, frost: 1, light: 1, shadow: 1 };
  function fx(ev) {
    if (!on.sfx || !ev) return;
    var k = ev.k;
    if (k === 'break') return play('shatter');
    if (k === 'phase') return play('phase');
    if (k === 'atk' || k === 'aoe') {
      if (ev.miss) return play('miss');
      var el = EL_KINDS[ev.kind] ? ev.kind : ev.el;
      if (ev.surge) play('surge');
      if (ev.kind === 'slash' || ev.kind === 'rend') play('slash'); else if (ev.kind === 'fang') play('pierce');
      if (el) elSound(el, k === 'aoe' ? 1 : 0.6);
      if (k === 'aoe') play('rumble');
      if (ev.src && ev.src.charAt && ev.src.charAt(0) === 'E') play(ev.heavy || ev.crit ? 'heavy' : 'hurt');
      else play(ev.crit ? 'crit' : ev.tgt === 'P' ? 'hurt' : 'hit');
    }
    else if (k === 'miss' || k === 'dodge') play(k === 'dodge' ? 'whoosh' : 'miss');
    else if (k === 'cast') { var w = fromName(ev.name, SKILL_WORDS), ne = fromName(ev.name, NAME_EL); if (ne) elSound(ne, 0.7); play(w === 'pierce' || w === 'slash' || w === 'whoosh' ? 'cast' : w || 'cast'); }
    else if (k === 'buff') play('buff');
    else if (k === 'def' || k === 'eguard') play('guard');
    else if (k === 'heal' || k === 'cleanse' || k === 'regen') play('heal');
    else if (k === 'burn') elSound('fire', 0.35); else if (k === 'stunned') elSound('frost', 0.4); else if (k === 'soaked') elSound('water', 0.4); else if (k === 'shocked') elSound('storm', 0.4);
    else if (k === 'summon') play('summon');
    else if (k === 'die') play('die');
    else if (k === 'wave') play(ev.boss ? 'boss' : 'wave');
    else if (k === 'seal') play(ev.ok || ev.caught ? 'catch' : 'seal');
    else if (k === 'win') play('win');
    else if (k === 'lose') play('lose');
  }

  // ---- music: a generative loop per mood (pad chords, bass line, lead melody from chord tones, drums), scheduled ahead in time.
  // lead: chord-tone index per eighth note (0-2 = chord tones, 3 = root an octave up, 4 = passing step above the root, -1 = rest)
  // drums: per eighth note, K = kick, S = snare, H = hat, . = nothing (16 steps = 2 bars)
  var MOODS = {
    town: { bpm: 84, prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], root: -12, lead: [0, -1, 1, -1, 2, 1, -1, -1, 3, -1, 2, -1, 1, -1, 0, -1], wave: 'triangle', bassWave: 'sine', lp: 1800, drums: '................', bass: [0, -1, -1, -1, 0, -1, -1, -1] },
    dungeon: { bpm: 70, prog: [[-3, 0, 3], [-4, -1, 3], [-6, -3, 1], [-4, -1, 2]], root: -15, lead: [0, -1, -1, 2, -1, -1, 1, -1, -1, -1, 0, -1, -1, -1, -1, -1], wave: 'sine', bassWave: 'triangle', lp: 900, drums: 'K.......K.......', bass: [0, -1, -1, -1, -1, -1, -1, -1] },
    wild: { bpm: 126, prog: [[-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-5, -1, 2]], root: -12, lead: [2, 1, 0, 1, 2, -1, 3, -1, 2, 1, 2, 4, 3, -1, 2, -1], wave: 'square', bassWave: 'sawtooth', lp: 1700, drums: 'K.H.S.H.K.HKS.H.', bass: [0, 0, -1, 0, 1, -1, 0, -1] },
    gate: { bpm: 108, prog: [[2, 5, 9], [-2, 2, 5], [0, 3, 7], [-1, 2, 7]], root: -12, lead: [0, -1, -1, 1, -1, 2, -1, -1, 1, -1, 0, -1, -1, 4, 2, -1], wave: 'sawtooth', bassWave: 'square', lp: 1100, drums: 'K..H..S.K.KH..S.', bass: [0, -1, 0, -1, 0, 0, -1, 1] },
    boss: { bpm: 152, prog: [[4, 7, 11], [0, 4, 7], [2, 5, 9], [-1, 3, 6]], root: -12, lead: [3, 2, 1, 2, 3, -1, 3, 4, 3, 2, 1, 0, 1, -1, 2, -1], wave: 'sawtooth', bassWave: 'sawtooth', lp: 2200, drums: 'KKH.SKH.KKH.SHSS', bass: [0, 0, 1, 0, 0, 0, 2, 1] },
    rift: { bpm: 138, prog: [[0, 4, 8], [2, 6, 10], [-2, 2, 6], [1, 5, 9]], root: -12, lead: [0, 2, 1, -1, 3, -1, 1, 2, 0, -1, 2, 3, -1, 1, -1, 4], wave: 'square', bassWave: 'sawtooth', lp: 1500, drums: 'K.HSK.H.K.HSKHS.', bass: [0, -1, 1, -1, 0, 2, -1, 0], detune: 18 },
    legend: { bpm: 116, prog: [[-3, 0, 4], [-8, -5, -1], [-5, -2, 2], [-1, 2, 6]], root: -12, lead: [0, -1, 1, 2, 3, -1, -1, 2, 1, -1, 2, 1, 0, -1, -1, -1], wave: 'sawtooth', bassWave: 'triangle', lp: 1600, drums: 'K...S..KK...S.SS', bass: [0, -1, -1, 0, -1, -1, 1, -1], pad: 0.06 },
    raid: { bpm: 142, prog: [[-1, 2, 6], [-5, -1, 2], [-3, 0, 4], [-1, 3, 6]], root: -12, lead: [2, 2, 3, 2, 1, -1, 0, 1, 2, -1, 4, 3, 2, 1, 0, -1], wave: 'square', bassWave: 'sawtooth', lp: 2000, drums: 'K.HSKKHSK.HSKSSS', bass: [0, 0, 0, 1, 0, 0, 2, 0] },
    duel: { bpm: 130, prog: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], root: -12, lead: [0, 1, 2, 3, 2, 1, -1, 2, 3, 4, 3, 2, 1, -1, 0, -1], wave: 'square', bassWave: 'triangle', lp: 2400, drums: 'K.H.SKH.K.H.S.HH', bass: [0, -1, 1, -1, 2, -1, 1, -1] },
    god: { bpm: 92, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]], root: -12, lead: [3, -1, -1, 2, -1, 1, -1, -1, 2, -1, 3, -1, 4, -1, -1, -1], wave: 'triangle', bassWave: 'sawtooth', lp: 1400, drums: 'K.......S...K.K.', bass: [0, -1, -1, -1, 1, -1, -1, -1], pad: 0.07 }
  };
  MOODS.battle = MOODS.wild;
  // v7.5: when a boss changes at half health the music steps up: faster, a key higher, busier drums
  ['boss', 'legend', 'god', 'raid', 'gate', 'rift'].forEach(function (k) {
    var m = MOODS[k], o = {}; Object.keys(m).forEach(function (x) { o[x] = m[x]; });
    o.bpm = Math.round(m.bpm * 1.12); o.root = m.root + 2; o.lp = (m.lp || 1500) + 500; o.pad = (m.pad || 0) + 0.02;
    o.drums = m.drums.split('').map(function (c, i) { return c === '.' ? (i % 2 ? 'H' : '.') : c; }).join('');
    MOODS[k + '2'] = o;
  });
  var want = null, cur = null, timer = null, step = 0, nextT = 0;
  function drum(ch, t, m) {
    if (ch === 'K') tone({ f: 130, f2: 42, dur: 0.16, vol: 0.32, type: 'sine', at: t, music: true });
    else if (ch === 'S') { noise({ dur: 0.13, freq: 1800, hp: true, vol: 0.16, at: t, music: true }); tone({ f: 200, f2: 120, dur: 0.08, vol: 0.12, type: 'triangle', at: t, music: true }); }
    else if (ch === 'H') noise({ dur: 0.035, freq: 7500, hp: true, vol: 0.06, at: t, music: true });
  }
  function startMusic(mood) {
    var c = init(); if (!c || !on.music || !MOODS[mood]) return;
    if (c.state === 'suspended') return; // waits for the first tap (unlock)
    cur = mood; step = 0; nextT = c.currentTime + 0.1;
    clearInterval(timer);
    timer = setInterval(function () {
      var m = MOODS[cur]; if (!m || !on.music) return;
      var spb = 60 / m.bpm / 2; // eighth notes
      while (nextT < c.currentTime + 0.4) {
        var bar = Math.floor(step / 8) % m.prog.length, ch = m.prog[bar], i = step % 8, j = step % 16;
        var li = m.lead[j];
        if (li >= 0) {
          var n = li === 3 ? ch[0] + 12 : li === 4 ? ch[0] + 14 : ch[Math.min(li, ch.length - 1)];
          tone({ f: N(n + 12), dur: spb * 1.5, vol: 0.075, type: m.wave, lp: m.lp, at: nextT, music: true, attack: 0.01, detune: m.detune ? (j % 2 ? m.detune : -m.detune) : 0 });
        }
        var bi = m.bass[i];
        if (bi >= 0) tone({ f: N(ch[bi] + m.root), dur: spb * (bi === 0 && i === 0 ? 3.5 : 0.9), vol: 0.15, type: m.bassWave, lp: 480, at: nextT, music: true, attack: 0.02 });
        if (i === 0) ch.forEach(function (x) { tone({ f: N(x), dur: spb * 7.8, vol: m.pad || 0.035, type: 'sine', at: nextT, music: true, attack: 0.3 }); });
        drum(m.drums.charAt(j), nextT, m);
        nextT += spb; step++;
      }
    }, 120);
  }
  function music(mood) {
    want = mood || null;
    if (!want || !on.music) { clearInterval(timer); timer = null; cur = null; return; }
    if (cur === want && timer) return;
    clearInterval(timer); timer = null; startMusic(want);
  }
  function set(o) {
    if ('sfx' in o) on.sfx = !!o.sfx;
    if ('music' in o) { on.music = !!o.music; if (!on.music) { clearInterval(timer); timer = null; cur = null; } else if (want) music(want); }
    if ('musicVol' in o) { vol.music = o.musicVol; if (musBus) musBus.gain.value = vol.music; }
    if ('sfxVol' in o) { vol.sfx = o.sfxVol; if (sfxBus) sfxBus.gain.value = vol.sfx; }
  }
  function pause() { clearInterval(timer); timer = null; cur = null; if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume().then(function () { if (want) music(want); }); else if (want) music(want); }
  // v5.1: Mythos cries. Each line gets its own voice from its id; later forms are deeper, louder and rougher, and the element sets the timbre.
  function hashStr(k) { var h = 2166136261; for (var i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function voice(o) {
    var c = init(); if (!c || !on.sfx) return;
    var t = c.currentTime + (o.delay || 0), dur = o.dur;
    var osc = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain();
    osc.type = o.type; osc.frequency.setValueAtTime(o.f, t);
    if (o.fMid) osc.frequency.linearRampToValueAtTime(o.fMid, t + dur * 0.35);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + dur);
    lfo.frequency.value = o.vib || 6; lg.gain.value = o.f * (o.vibAmt || 0.03); lfo.connect(lg); lg.connect(osc.frequency);
    f.type = 'bandpass'; f.frequency.value = o.formant || o.f * 2.2; f.Q.value = o.q || 1.4;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + (o.attack || 0.03));
    g.gain.setValueAtTime(o.vol * 0.8, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(f); f.connect(g); g.connect(sfxBus);
    osc.start(t); lfo.start(t); osc.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  var CRY_EL = {
    fire: { type: 'sawtooth', vib: 9, vibAmt: 0.025, q: 1.2, nz: { hp: true, freq: 2500, vol: 0.06 } },
    water: { type: 'sine', vib: 14, vibAmt: 0.06, q: 2.5 },
    earth: { type: 'square', vib: 4, vibAmt: 0.02, q: 1, low: 0.7, nz: { freq: 400, vol: 0.12 } },
    storm: { type: 'square', vib: 18, vibAmt: 0.04, q: 1.6, nz: { hp: true, freq: 3500, vol: 0.08 } },
    frost: { type: 'triangle', vib: 7, vibAmt: 0.02, q: 3, high: 1.3, chime: true },
    light: { type: 'sine', vib: 5, vibAmt: 0.015, q: 2, high: 1.15, chime: true },
    shadow: { type: 'sawtooth', vib: 3, vibAmt: 0.05, q: 0.9, low: 0.8, fall: true }
  };
  function cry(key, el, stage, legend, route) {
    var c = init(); if (!c || !on.sfx) return;
    if (c.state === 'suspended') c.resume();
    var h = hashStr(String(key)), E = CRY_EL[el] || CRY_EL.fire; stage = Math.max(0, Math.min(2, stage | 0)); if (legend) stage = 2;
    var base = (320 + (h % 560)) * (E.low || 1) * (E.high || 1) / (1 + 0.38 * stage) * (route === 'b' ? 1.12 : route === 'c' ? 0.9 : 1);
    var syl = 1 + ((h >> 4) % 3), shape = (h >> 7) % 4, gap = 0, vol = 0.22 + 0.06 * stage;
    for (var i = 0; i < syl; i++) {
      var d = (0.16 + ((h >> (9 + i * 3)) % 5) * 0.04) * (1 + 0.25 * stage) * (i === syl - 1 ? 1.5 : 1);
      var up = shape === 0 ? 1.35 : shape === 1 ? 0.7 : shape === 2 ? (i % 2 ? 0.75 : 1.3) : (i === syl - 1 ? 0.6 : 1.15);
      if (E.fall) up = Math.min(up, 0.8);
      var f0 = base * (1 + ((h >> (12 + i)) % 3) * 0.08);
      voice({ f: f0, fMid: f0 * (up > 1 ? up * 1.08 : 1.1), f2: f0 * up, dur: d, delay: gap, type: E.type, vib: E.vib, vibAmt: E.vibAmt * (1 + stage * 0.5), q: E.q, vol: vol });
      if (stage >= 1) voice({ f: f0 / 2, f2: f0 * up / 2, dur: d, delay: gap, type: 'sawtooth', vib: E.vib / 2, vibAmt: 0.02, q: 0.8, formant: f0 * 1.2, vol: vol * (stage === 2 ? 0.6 : 0.35) });
      if (E.nz && stage >= 1) noise({ delay: gap, dur: d * 0.8, freq: E.nz.freq, hp: E.nz.hp, vol: E.nz.vol * stage });
      gap += d * 0.85 + 0.03;
    }
    if (E.chime) tone({ f: base * 3, f2: base * 3.1, dur: 0.5 + 0.2 * stage, vol: 0.05 + 0.03 * stage, type: 'sine', delay: gap * 0.6 });
    if (stage === 2) noise({ delay: 0, dur: 0.25, freq: 300, vol: 0.1 });
    return gap;
  }
  root.SFX = { play: play, fx: fx, music: music, set: set, pause: pause, resume: resume, SOUNDS: SOUNDS, cry: cry, el: elSound, MOODS: MOODS };
})(this);
