/* v9.1: living Mythos. Puts a moving copy of a Mythos painting (motion.js) over its still picture, in fights and on the party
   and Mythos screens. The still picture stays underneath: if anything fails, or the phone asks for less motion, it simply shows. */
(function (root) {
  'use strict';
  var M = root.MOTION, list = [], raf = 0, last = 0, step = 1000 / 30, slow = 0, tick = 0, failed = 0, on = true;
  var GLOW = { fire: [1, .55, .2], water: [.35, .65, 1], earth: [1, .8, .45], frost: [.6, .9, 1], storm: [1, .92, .45], light: [1, .95, .7], shadow: [.75, .5, 1] };
  var CALM = '.pv-art .art, .pv-card .art, .sp-hero .art, .lore-big .art, .pslot .art', FIGHT = '.battle .stage .unit .spr img.pix[data-k], .pv-src .spr .art';
  var still = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function allowed() { return !!M && on && !still.matches && failed < 3; }
  // Android shows the app from files, and a page may not hand its own files to WebGL. The app passes the picture over as data instead.
  function source(img, done) {
    var u = img.getAttribute('src') || '';
    if (!u) return;
    if (/^data:|^blob:|^https?:/.test(u) || root.location.protocol !== 'file:') { return img.complete && img.naturalWidth ? done(img) : img.addEventListener('load', function () { done(img); }, { once: true }); }
    var d = ''; try { d = root.AndroidSystem && root.AndroidSystem.artData ? root.AndroidSystem.artData(u) : ''; } catch (e) { d = ''; }
    if (!d) return;
    var im = new Image(); im.onload = function () { done(im); }; im.src = d;
  }
  function place(o) {
    var i = o.img, w = i.offsetWidth, h = i.offsetHeight; if (!w || !h) return false;
    var p = M.PAD, s = o.m.canvas.style;
    if (o.w === w && o.x === i.offsetLeft && o.y === i.offsetTop) return true;
    o.w = w; o.x = i.offsetLeft; o.y = i.offsetTop;
    s.left = (o.x - w * p) + 'px'; s.top = (o.y - h * p) + 'px'; s.width = w * (1 + 2 * p) + 'px'; s.height = h * (1 + 2 * p) + 'px';
    return true;
  }
  function mount(o) {
    var i = o.img, box = i.parentNode; if (!box) return false;
    if (root.getComputedStyle(box).position === 'static') box.style.position = 'relative';
    if (i.nextSibling !== o.m.canvas) box.insertBefore(o.m.canvas, i.nextSibling);
    o.w = 0; if (!place(o)) return false;
    var z = root.getComputedStyle(i).zIndex; if (z !== 'auto') o.m.canvas.style.zIndex = z;
    if (!o.m.draw(now())) return false;
    i.classList.add('mv-on'); box.classList.add('mv-box'); return true;
  }
  function drop(o) { o.img.classList.remove('mv-on'); if (o.img.parentNode) o.img.parentNode.classList.remove('mv-box'); if (o.m.canvas.parentNode) o.m.canvas.parentNode.removeChild(o.m.canvas); o.m.free(); o.img.__mv = null; }
  function now() { return performance.now() / 1000; }
  function add(img, calm) {
    if (img.__mv) { if (img.__mv.m && !img.classList.contains('mv-on')) mount(img.__mv); return; }
    var u = img.getAttribute('src') || '', k = img.getAttribute('data-k') || '';
    if (!k || list.length > 11) return;
    img.__mv = { wait: 1 };
    source(img, function (pic) {
      if (!img.isConnected || !allowed()) { img.__mv = null; return; }
      try {
        var rig = img.hasAttribute('data-live') ? null : (root.MYTHOS_RIGS || {})[k], foe = !calm && !!(img.closest && img.closest('.unit.enemy'));
        var w = img.offsetWidth || 64, dpr = Math.min(2, root.devicePixelRatio || 1), u2 = img.closest && img.closest('[data-el]');
        var m = new M.Mythos(pic, { rig: rig, key: u.length > 300 ? k + (rig ? '' : ':live') : u, size: Math.min(440, Math.round(w * dpr)), calm: calm, seed: Math.random() * 9, glow: GLOW[u2 && u2.getAttribute('data-el')], dir: foe ? -1 : 1 });
        // pictures we know the direction of turn to face their opponent
        if (rig && foe) { m.canvas.style.transform = 'scaleX(-1)'; m.dir = 1; }
        m.canvas.className = 'mv'; m.canvas.setAttribute('aria-hidden', 'true');
        var o = img.__mv = { img: img, m: m, calm: calm };
        if (!list.length) { step = 1000 / 30; slow = 0; } // a fresh screen gets the full rate again
        list.push(o); if (!mount(o)) img.classList.remove('mv-on');
        run();
      } catch (e) { failed++; img.__mv = null; img.classList.remove('mv-on'); }
    });
  }
  function scan() {
    if (!allowed()) return;
    Array.prototype.forEach.call(document.querySelectorAll(FIGHT), function (i) { add(i, false); });
    Array.prototype.forEach.call(document.querySelectorAll(CALM), function (i) { add(i, true); });
  }
  function seen(o) { var r = o.img.getBoundingClientRect(); return r.width > 0 && r.bottom > -40 && r.top < root.innerHeight + 40 && r.right > -40 && r.left < root.innerWidth + 40; }
  function frame(t) {
    raf = 0; if (document.hidden || !list.length) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    if (last && t - last < step - 4) return;
    // a phone that can't keep up gets fewer frames, not a stuttering fight
    if (last) { slow = t - last > step * 1.7 ? slow + 1 : Math.max(0, slow - .25); if (slow > 25 && step < 60) { step = 1000 / 20; slow = 0; } }
    last = t; tick++;
    var inFight = !!document.querySelector('.battle'), T = now();
    for (var i = list.length - 1; i >= 0; i--) {
      var o = list[i];
      if (!o.img.isConnected) { if (!o.gone) o.gone = t; else if (t - o.gone > 400) { list.splice(i, 1); drop(o); } continue; }
      o.gone = 0;
      if (!o.img.classList.contains('mv-on')) { mount(o); continue; }
      if (tick % 12 === 0 || o.see == null) { o.see = seen(o) && !(inFight && o.calm); place(o); }
      if (o.see) try { o.m.draw(T); } catch (e) { failed++; list.splice(i, 1); drop(o); }
    }
  }
  function run() { if (!raf && list.length && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  function of(unit) { var i = unit && unit.querySelector && unit.querySelector('.spr img.mv-on'); return i && i.__mv && i.__mv.m && allowed() ? i.__mv : null; }
  root.Living = {
    scan: scan,
    has: function (u) { return !!of(u); },
    /** Plays attack, hit, cast or faint on a fighter over ms. Returns false when it has no moving picture. */
    act: function (u, name, ms) { var o = of(u); if (!o) return false; o.m.play(name, now(), ms / 1000); run(); return true; },
    reset: function (u) { var o = of(u); if (o) o.m.reset(); },
    enable: function (v) { on = v !== false; if (!on) { list.splice(0).forEach(drop); } else scan(); },
    stats: function () { return { n: list.length, fps: Math.round(1000 / step), failed: failed }; },
    MS: M ? { attack: M.DUR.attack * 1000, contact: M.CONTACT.attack * 1000, cast: M.DUR.cast * 1000, release: M.CONTACT.cast * 1000, hit: M.DUR.hit * 1000, faint: M.DUR.faint * 1000 } : {}
  };
  if (!M || !root.MutationObserver) return;
  var asked = 0;
  function start() {
    new MutationObserver(function () { if (!asked) { asked = 1; requestAnimationFrame(function () { asked = 0; scan(); }); } }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', run);
    if (still.addEventListener) still.addEventListener('change', function () { if (still.matches) list.splice(0).forEach(drop); else scan(); });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})(window);
