/* Ascend v5.3: an animated effect for every skill and move.
   Each move gets its own look: a shape (slash arcs, claws, bolts, beams, pillars, rings, rain,
   vortex, shards, nova, waves, orbits, meteors, chains, petals), its own particles, count,
   spin, size and angle, coloured by element. Named hero skills are hand-set; every other move
   (job abilities, class skills, each Mythos's own attack and abilities) gets a fixed look worked
   out from its id, so the same move always looks the same and no two look alike. */
(function () {
  'use strict';
  var EC = {
    fire: ['#ff7a2a', '#ffd36a', '#ff3a00'], water: ['#4ab8ff', '#bff0ff', '#1a6aff'], earth: ['#c8954a', '#f0dca8', '#6a4a20'],
    storm: ['#ffe14a', '#ffffff', '#b0a0ff'], frost: ['#9feeff', '#ffffff', '#4aa8ff'], light: ['#fff1a6', '#ffd36a', '#ffffff'],
    shadow: ['#b07cff', '#ff6ad5', '#3a0a7a'], none: ['#cfe6ff', '#ffffff', '#7fb8ff']
  };
  var SHAPES = ['arc', 'claw', 'bolt', 'beam', 'pillar', 'ring', 'rain', 'vortex', 'shards', 'nova', 'wave', 'orbit', 'meteor', 'chain', 'petal'];
  var PARTS = ['dot', 'dia', 'line', 'star', 'ring', 'shard'];
  var FIX = {
    fang: { s: 'claw', n: 3, part: 'line', size: 1.1 }, step: { s: 'orbit', part: 'dot', buff: 'phase' }, dread: { s: 'vortex', part: 'ring', buff: 'dread', el: 'shadow' },
    rend: { s: 'arc', n: 3, part: 'shard', size: 1.5, el: 'shadow' }, domain: { s: 'nova', part: 'star', buff: 'crown', el: 'shadow' },
    p_bind: { s: 'chain', part: 'dia', el: 'shadow' }, p_siphon: { s: 'beam', part: 'dot', el: 'shadow', back: true }, p_veil: { s: 'orbit', part: 'ring', buff: 'dome', el: 'shadow' },
    p_rain: { s: 'rain', n: 4, part: 'line', el: 'shadow' }, p_wind: { s: 'petal', part: 'dot', buff: 'heal', el: 'light' }, p_focus: { s: 'ring', part: 'star', buff: 'eye', el: 'light' },
    p_lance: { s: 'beam', part: 'shard', size: 1.4 }, p_call: { s: 'pillar', part: 'star', el: 'shadow' }, p_barrage: { s: 'shards', n: 4, part: 'dia' },
    p_ward: { s: 'nova', part: 'ring', buff: 'dome' }, p_break: { s: 'meteor', part: 'shard', size: 1.5 }, p_ascend: { s: 'pillar', part: 'star', buff: 'crown', size: 1.5, el: 'light' }
  };
  function hash(k) { var h = 2166136261; k = String(k); for (var i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); return h >>> 0; }
  function profile(key, el, color) {
    var h = hash(key), f = FIX[key] || {}, e = EC[f.el || el] || EC.none;
    return {
      key: key, s: f.s || SHAPES[h % SHAPES.length], n: f.n || 1 + ((h >>> 5) % 4), part: f.part || PARTS[(h >>> 9) % PARTS.length],
      c1: color || e[0], c2: e[1], c3: e[2], spin: (h >>> 13) % 2 ? 1 : -1, size: f.size || 0.85 + ((h >>> 15) % 5) * 0.1,
      ang: ((h >>> 18) % 100) - 50, buff: f.buff || ['dome', 'heal', 'crown', 'eye', 'phase'][(h >>> 22) % 5], back: !!f.back
    };
  }

  function make(api) {
    var spawn = api.spawn, animate = api.animate, center = api.center, wait = api.wait;
    function part(p, x, y, life, scale, col) {
      var d = spawn('mp mp-' + p.part, x, y, '', life || 700);
      var c = col || (Math.random() < 0.6 ? p.c1 : p.c2);
      d.style.setProperty('--c', c); d.style.setProperty('--s', ((scale || 1) * p.size).toFixed(2));
      return d;
    }
    function go(d, frames, ms, ease) { return animate(d, frames, ms, ease); }
    var T = 'translate(-50%,-50%)';
    function mv(x, y, extra) { return 'translate(calc(-50% + ' + x.toFixed(1) + 'px), calc(-50% + ' + y.toFixed(1) + 'px))' + (extra || ''); }
    function sparks(p, c, n, r, ms) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, rr = (r || 34) * (0.5 + Math.random() * 0.7), d = part(p, c.x, c.y, ms || 600, 0.6 + Math.random() * 0.6);
        go(d, [{ transform: T + ' scale(1)', opacity: 1 }, { transform: mv(Math.cos(a) * rr, Math.sin(a) * rr, ' scale(.2) rotate(' + (p.spin * 180) + 'deg)'), opacity: 0 }], ms || 560);
      }
    }
    function ringAt(p, c, big, ms, col) {
      var d = spawn('mp mp-ringfx', c.x, c.y, '', ms || 600); d.style.setProperty('--c', col || p.c1); d.style.setProperty('--s', ((big || 1) * p.size).toFixed(2));
      return go(d, [{ transform: T + ' scale(.15)', opacity: 1 }, { transform: T + ' scale(1)', opacity: 0 }], ms || 560);
    }
    function trail(p, a, b, ms, n) {
      n = n || 6;
      for (var i = 0; i < n; i++) (function (i) {
        setTimeout(function () { var t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; var d = part(p, x, y, 420, 0.5); go(d, [{ opacity: .9, transform: T }, { opacity: 0, transform: T + ' scale(.2)' }], 380); }, i * ms / n * api.spd());
      })(i);
    }
    var R = {};
    R.arc = function (p, s, t) {
      var c = center(t), all = [];
      for (var i = 0; i < p.n; i++) (function (i) {
        all.push(wait(i * 90).then(function () {
          var d = spawn('mp mp-arc', c.x + (i - (p.n - 1) / 2) * 10, c.y, '', 420); d.style.setProperty('--c', i % 2 ? p.c2 : p.c1); d.style.setProperty('--s', p.size.toFixed(2));
          var r = p.ang + i * 38 * p.spin;
          return go(d, [{ transform: T + ' rotate(' + r + 'deg) scale(.3)', opacity: 1 }, { transform: T + ' rotate(' + (r + 40 * p.spin) + 'deg) scale(1.2)', opacity: 0 }], 360);
        }));
      })(i);
      sparks(p, c, 6 + p.n * 2, 40);
      return Promise.all(all);
    };
    R.claw = function (p, s, t) {
      var c = center(t), all = [];
      for (var i = 0; i < Math.max(3, p.n); i++) {
        var d = spawn('mp mp-claw', c.x + (i - 1) * 14 * p.size, c.y, '', 420); d.style.setProperty('--c', p.c1); d.style.setProperty('--s', p.size.toFixed(2));
        all.push(go(d, [{ transform: T + ' rotate(' + (25 + p.ang / 4) + 'deg) scaleY(0)', opacity: 1 }, { transform: T + ' rotate(' + (25 + p.ang / 4) + 'deg) scaleY(1)', opacity: 1, offset: .5 }, { transform: T + ' rotate(' + (25 + p.ang / 4) + 'deg) scaleY(1)', opacity: 0 }], 380));
      }
      sparks(p, c, 8, 36);
      return Promise.all(all);
    };
    R.bolt = function (p, s, t) {
      var a = center(s), b = center(t), d = part(p, a.x, a.y, 500, 2.4, p.c1); d.classList.add('mp-orb');
      trail(p, a, b, 340, 7);
      return go(d, [{ transform: T + ' scale(.6)' }, { transform: mv(b.x - a.x, b.y - a.y, ' scale(1.2) rotate(' + (p.spin * 360) + 'deg)') }], 360, 'ease-in').then(function () { ringAt(p, b, 1); sparks(p, b, 10, 46); });
    };
    R.beam = function (p, s, t) {
      var a = center(s), b = center(t); if (p.back) { var tmp = a; a = b; b = tmp; }
      var len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      var d = spawn('mp mp-beam', a.x, a.y, '', 620); d.style.setProperty('--c', p.c1); d.style.setProperty('--c2', p.c2); d.style.width = len + 'px'; d.style.setProperty('--s', p.size.toFixed(2));
      d.style.transformOrigin = '0 50%';
      sparks(p, center(p.back ? s : t), 12, 40, 700);
      return go(d, [{ transform: 'translate(0,-50%) rotate(' + ang + 'deg) scaleX(0)', opacity: 1 }, { transform: 'translate(0,-50%) rotate(' + ang + 'deg) scaleX(1)', opacity: 1, offset: .35 }, { transform: 'translate(0,-50%) rotate(' + ang + 'deg) scaleX(1) scaleY(.2)', opacity: 0 }], 560);
    };
    R.pillar = function (p, s, t) {
      var c = center(t), d = spawn('mp mp-pillar', c.x, c.y + c.h / 2, '', 700); d.style.setProperty('--c', p.c1); d.style.setProperty('--c2', p.c2); d.style.setProperty('--s', p.size.toFixed(2));
      d.style.transformOrigin = '50% 100%';
      for (var i = 0; i < 8; i++) (function (i) { setTimeout(function () { var q = part(p, c.x + (Math.random() - .5) * 40, c.y + c.h / 2, 600, .7); go(q, [{ transform: T, opacity: 1 }, { transform: mv(0, -90 - Math.random() * 60), opacity: 0 }], 560); }, i * 40 * api.spd()); })(i);
      return go(d, [{ transform: 'translate(-50%,-100%) scaleX(.1) scaleY(0)', opacity: 1 }, { transform: 'translate(-50%,-100%) scaleX(1) scaleY(1)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-100%) scaleX(.2) scaleY(1)', opacity: 0 }], 620);
    };
    R.ring = function (p, s, t) {
      var c = center(t), all = [];
      for (var i = 0; i < p.n; i++) all.push(wait(i * 110).then(function () { return ringAt(p, c, 1.2); }));
      sparks(p, c, 10, 50); return Promise.all(all);
    };
    R.rain = function (p, s, t) {
      var c = center(t), all = [], n = 6 + p.n * 3;
      for (var i = 0; i < n; i++) (function (i) {
        all.push(wait(i * 40).then(function () {
          var x = c.x + (Math.random() - .5) * 70, d = part(p, x, c.y - 120, 400, 1); d.classList.add('mp-fall');
          return go(d, [{ transform: mv(-20 * p.spin, 0, ' rotate(' + (20 * p.spin) + 'deg)'), opacity: 0 }, { transform: mv(0, 120, ' rotate(' + (20 * p.spin) + 'deg)'), opacity: 1 }], 300, 'ease-in').then(function () { sparks(p, { x: x, y: c.y }, 2, 16, 300); });
        }));
      })(i);
      return Promise.all(all);
    };
    R.vortex = function (p, s, t) {
      var c = center(t), all = [], n = 10 + p.n * 2;
      var d = spawn('mp mp-vort', c.x, c.y, '', 760); d.style.setProperty('--c', p.c1); d.style.setProperty('--c2', p.c3); d.style.setProperty('--s', p.size.toFixed(2));
      all.push(go(d, [{ transform: T + ' rotate(0) scale(.3)', opacity: 0 }, { transform: T + ' rotate(' + (p.spin * 360) + 'deg) scale(1)', opacity: 1, offset: .5 }, { transform: T + ' rotate(' + (p.spin * 720) + 'deg) scale(.2)', opacity: 0 }], 700));
      for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, q = part(p, c.x + Math.cos(a) * 60, c.y + Math.sin(a) * 60, 700, .7); go(q, [{ transform: T, opacity: 1 }, { transform: mv(-Math.cos(a + p.spin) * 60, -Math.sin(a + p.spin) * 60, ' scale(.2)'), opacity: 0 }], 640, 'ease-in'); }
      return Promise.all(all);
    };
    R.shards = function (p, s, t) {
      var a = center(s), b = center(t), all = [], n = 3 + p.n * 2;
      for (var i = 0; i < n; i++) (function (i) {
        all.push(wait(i * 50).then(function () {
          var oy = (Math.random() - .5) * 60, d = part(p, a.x, a.y + oy, 400, 1.1), ang = Math.atan2(b.y - a.y - oy, b.x - a.x) * 180 / Math.PI;
          return go(d, [{ transform: T + ' rotate(' + ang + 'deg)' }, { transform: mv(b.x - a.x + (Math.random() - .5) * 30, b.y - a.y - oy + (Math.random() - .5) * 30, ' rotate(' + ang + 'deg)') }], 280, 'ease-in');
        }));
      })(i);
      return Promise.all(all).then(function () { sparks(p, b, 10, 40); });
    };
    R.nova = function (p, s, t) {
      var c = center(s || t); ringAt(p, c, 3.2, 700, p.c1); return wait(120).then(function () { sparks(p, c, 16, 120, 700); return ringAt(p, c, 2.2, 600, p.c2); });
    };
    R.wave = function (p, s, t) {
      var c = center(t), a = center(s || t), d = spawn('mp mp-wave', c.x, c.y, '', 640); d.style.setProperty('--c', p.c1); d.style.setProperty('--c2', p.c2); d.style.setProperty('--s', p.size.toFixed(2));
      var dir = c.x >= a.x ? 1 : -1;
      return go(d, [{ transform: mv(-80 * dir, 0, ' scaleX(' + dir + ') scale(.5)'), opacity: 0 }, { transform: mv(0, 0, ' scaleX(' + dir + ') scale(1)'), opacity: 1, offset: .55 }, { transform: mv(40 * dir, 0, ' scaleX(' + dir + ') scale(1.1)'), opacity: 0 }], 560).then(function () { sparks(p, c, 6, 30); });
    };
    R.orbit = function (p, s, t) {
      var c = center(t), all = [], n = 4 + p.n;
      for (var i = 0; i < n; i++) {
        var a0 = i / n * 360, q = part(p, c.x, c.y, 760, 1);
        all.push(go(q, [{ transform: T + ' rotate(' + a0 + 'deg) translateX(46px) rotate(-' + a0 + 'deg)', opacity: 0 }, { transform: T + ' rotate(' + (a0 + 200 * p.spin) + 'deg) translateX(40px)', opacity: 1, offset: .6 }, { transform: T + ' rotate(' + (a0 + 320 * p.spin) + 'deg) translateX(0) scale(.2)', opacity: 0 }], 700));
      }
      return Promise.all(all).then(function () { ringAt(p, c, .9, 380); });
    };
    R.meteor = function (p, s, t) {
      var c = center(t), sx = c.x - 120 * p.spin, sy = c.y - 170, d = part(p, sx, sy, 520, 3, p.c1); d.classList.add('mp-orb');
      trail(p, { x: sx, y: sy }, c, 360, 8);
      return go(d, [{ transform: T + ' scale(.7)' }, { transform: mv(c.x - sx, c.y - sy, ' scale(1.3)') }], 380, 'ease-in').then(function () { ringAt(p, c, 2, 600); sparks(p, c, 18, 70, 700); });
    };
    R.chain = function (p, s, t) {
      var a = center(s), b = center(t), all = [], n = 9;
      for (var i = 0; i < n; i++) (function (i) {
        var x = a.x + (b.x - a.x) * i / (n - 1), y = a.y + (b.y - a.y) * i / (n - 1) + Math.sin(i * 1.3) * 10, d = spawn('mp mp-link', x, y, '', 640);
        d.style.setProperty('--c', i % 2 ? p.c2 : p.c1);
        all.push(go(d, [{ transform: T + ' scale(0)', opacity: 0 }, { transform: T + ' scale(1) rotate(' + (i * 40) + 'deg)', opacity: 1, offset: .2 + i * 0.04 }, { transform: T + ' scale(1)', opacity: 1, offset: .75 }, { transform: T + ' scale(.4)', opacity: 0 }], 600));
      })(i);
      return Promise.all(all).then(function () { ringAt(p, b, 1); });
    };
    R.petal = function (p, s, t) {
      var c = center(t), all = [], n = 8 + p.n * 2;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 30, dx = Math.cos(a) * r, dy = Math.sin(a) * r - 30, q = part(p, c.x + dx, c.y + dy, 760, 1.1); q.classList.add('mp-petal');
        all.push(go(q, [{ transform: T + ' rotate(0)', opacity: 0 }, { transform: T + ' rotate(' + (p.spin * 160) + 'deg)', opacity: 1, offset: .3 }, { transform: mv(-dx, -dy + 10, ' rotate(' + (p.spin * 400) + 'deg) scale(.3)'), opacity: 0 }], 700, 'ease-in'));
      }
      return Promise.all(all).then(function () { sparks(p, c, 8, 34); });
    };

    // buffs, shields and heals on the user's own side
    function buffFx(p, el) {
      if (!el || api.skipped()) return Promise.resolve();
      var c = center(el), k = p.buff;
      if (k === 'heal') { for (var i = 0; i < 12; i++) (function (i) { setTimeout(function () { var q = part(p, c.x + (Math.random() - .5) * 60, c.y + c.h / 3, 800, 1, i % 2 ? '#7dffb0' : p.c2); q.classList.add('mp-plus'); go(q, [{ transform: T, opacity: 0 }, { transform: mv(0, -30), opacity: 1, offset: .3 }, { transform: mv(0, -80), opacity: 0 }], 760); }, i * 50 * api.spd()); })(i); return wait(500); }
      if (k === 'crown') { ringAt(p, { x: c.x, y: c.y + c.h / 2 - 6 }, 1.4, 700); var cr = spawn('mp mp-crown', c.x, c.y - c.h / 2 - 8, '\u2726', 900); cr.style.setProperty('--c', p.c1); go(cr, [{ transform: T + ' scale(.2)', opacity: 0 }, { transform: T + ' scale(1.3)', opacity: 1, offset: .3 }, { transform: mv(0, -16, ' scale(1)'), opacity: 0 }], 880); return wait(520); }
      if (k === 'eye') { var ey = spawn('mp mp-eye', c.x, c.y, '', 800); ey.style.setProperty('--c', p.c1); go(ey, [{ transform: T + ' scaleY(0)', opacity: 0 }, { transform: T + ' scaleY(1)', opacity: 1, offset: .35 }, { transform: T + ' scale(1.6)', opacity: 0 }], 760); return wait(480); }
      if (k === 'phase') { for (var j = 0; j < 3; j++) { var gh = spawn('mp mp-ghost', c.x + (j - 1) * 18, c.y, '', 600); gh.style.setProperty('--c', p.c1); go(gh, [{ opacity: .7, transform: T }, { opacity: 0, transform: mv((j - 1) * 30, 0) }], 560); } return wait(420); }
      if (k === 'dread') { return R.vortex(p, null, el); }
      var dm = spawn('mp mp-dome', c.x, c.y, '', 900); dm.style.setProperty('--c', p.c1); dm.style.setProperty('--c2', p.c2);
      go(dm, [{ transform: T + ' scale(.2)', opacity: 0 }, { transform: T + ' scale(1.1)', opacity: .9, offset: .35 }, { transform: T + ' scale(1)', opacity: .7, offset: .7 }, { transform: T + ' scale(1.25)', opacity: 0 }], 860);
      return wait(500);
    }

    function play(p, srcEl, tgtEls, light) {
      if (api.skipped() || !tgtEls || !tgtEls.length) return Promise.resolve();
      var f = R[p.s] || R.arc, q = p;
      if (light) { q = {}; for (var k in p) q[k] = p[k]; q.n = 1; q.size = p.size * 0.75; }
      if (p.s === 'nova') return f(q, srcEl, tgtEls[0]);
      return Promise.all(tgtEls.filter(Boolean).map(function (t, i) { return wait(i * 60).then(function () { return f(q, srcEl || t, t); }); }));
    }
    return { profile: profile, play: play, buff: buffFx };
  }
  window.MoveFx = { make: make, profile: profile, SHAPES: SHAPES };
})();
