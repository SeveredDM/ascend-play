/* Ascend pixel sprites: drawn from simple shapes, then auto-shaded and outlined.
   All art is original. Enemies face left, the player and spirits face right. */
(function (root) {
  'use strict';

  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function toHex(r) { return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function lighten(c, a) { var r = hex(c); return toHex(r.map(function (v) { return v + (255 - v) * a; })); }
  function darken(c, a) { var r = hex(c); return toHex(r.map(function (v) { return v * (1 - a); })); }
  function mix(c1, c2, a) { var x = hex(c1), y = hex(c2); return toHex(x.map(function (v, i) { return v + (y[i] - v) * a; })); }

  // Sprites are described with simple shapes and painted smoothly at high resolution
  // (gradient shading, soft outline, glowing details) instead of as a pixel grid.
  var HD = 4;
  function Pix(w, h) { this.w = w; this.h = h; this.ops = []; this.ol = '#090b14'; }
  Pix.prototype.push = function (o) { this.ops.push(o); return this; };
  Pix.prototype.set = function (x, y, c, ns) { return this.push({ t: 'rect', x: Math.floor(x), y: Math.floor(y), w: 1, h: 1, c: c, ns: !!ns }); };
  Pix.prototype.rect = function (x, y, w, h, c, ns) { return this.push({ t: 'rect', x: x, y: y, w: w, h: h, c: c, ns: !!ns }); };
  Pix.prototype.ell = function (cx, cy, rx, ry, c, ns) { return this.push({ t: 'ell', x: cx, y: cy, rx: rx, ry: ry, c: c, ns: !!ns }); };
  Pix.prototype.poly = function (pts, c, ns) { return this.push({ t: 'poly', pts: pts, c: c, ns: !!ns }); };
  Pix.prototype.line = function (x0, y0, x1, y1, c, th, ns) { return this.push({ t: 'line', x0: x0 + 0.5, y0: y0 + 0.5, x1: x1 + 0.5, y1: y1 + 0.5, c: c, th: th || 1, ns: !!ns }); };
  Pix.prototype.dot = function (x, y, c) { return this.push({ t: 'dot', x: x + 0.5, y: y + 0.5, c: c, ns: true }); };
  Pix.prototype.ring = function (cx, cy, rx, ry, c, th) { return this.push({ t: 'ring', x: cx, y: cy, rx: rx, ry: ry, c: c, th: th || 1.2 }); };
  Pix.prototype.finish = function (outline) { if (outline) this.ol = outline; return this; };
  Pix.prototype.get = function () { return undefined; };

  function bbox(o) {
    if (o.t === 'rect') return [o.x, o.y, o.x + o.w, o.y + o.h];
    if (o.t === 'ell' || o.t === 'ring') return [o.x - o.rx, o.y - o.ry, o.x + o.rx, o.y + o.ry];
    if (o.t === 'poly') { var a = [1e9, 1e9, -1e9, -1e9]; o.pts.forEach(function (p) { a[0] = Math.min(a[0], p[0]); a[1] = Math.min(a[1], p[1]); a[2] = Math.max(a[2], p[0]); a[3] = Math.max(a[3], p[1]); }); return a; }
    if (o.t === 'line') return [Math.min(o.x0, o.x1) - o.th, Math.min(o.y0, o.y1) - o.th, Math.max(o.x0, o.x1) + o.th, Math.max(o.y0, o.y1) + o.th];
    return [o.x - 1, o.y - 1, o.x + 1, o.y + 1];
  }
  function trace(cx, o) {
    cx.beginPath();
    if (o.t === 'rect') cx.rect(o.x, o.y, o.w, o.h);
    else if (o.t === 'ell') cx.ellipse(o.x, o.y, Math.max(0.3, o.rx), Math.max(0.3, o.ry), 0, 0, Math.PI * 2);
    else if (o.t === 'poly') { o.pts.forEach(function (p, i) { if (i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); }); cx.closePath(); }
    else if (o.t === 'dot') cx.arc(o.x, o.y, 0.62, 0, Math.PI * 2);
    else if (o.t === 'line') { cx.moveTo(o.x0, o.y0); cx.lineTo(o.x1, o.y1); }
    else if (o.t === 'ring') cx.ellipse(o.x, o.y, Math.max(0.3, o.rx - o.th / 2), Math.max(0.3, o.ry - o.th / 2), 0, 0, Math.PI * 2);
  }
  function isStroke(o) { return o.t === 'line' || o.t === 'ring'; }
  function paintFill(cx, o, col) {
    trace(cx, o);
    if (isStroke(o)) { cx.lineWidth = o.th; cx.lineCap = 'round'; cx.strokeStyle = col; cx.stroke(); }
    else { cx.fillStyle = col; cx.fill(); }
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  Pix.prototype.url = function () {
    var W = this.w * HD, H = this.h * HD;
    var A = canvas(W, H), B = canvas(W, H), ca = A.getContext('2d'), cb = B.getContext('2d');
    ca.scale(HD, HD); cb.scale(HD, HD);
    ca.lineJoin = cb.lineJoin = 'round';
    var ol = this.ol;
    // pass 1: soft dark outline around the whole figure
    this.ops.forEach(function (o) {
      if (!o.c) { ca.globalCompositeOperation = 'destination-out'; paintFill(ca, o, '#000'); ca.globalCompositeOperation = 'source-over'; return; }
      trace(ca, o);
      ca.strokeStyle = ol; ca.lineCap = 'round';
      if (isStroke(o)) { ca.lineWidth = o.th + 1.5; ca.stroke(); }
      else { ca.lineWidth = 1.5; ca.stroke(); ca.fillStyle = ol; ca.fill(); }
    });
    // pass 2: shaded shapes, glowing details
    this.ops.forEach(function (o) {
      if (!o.c) { cb.globalCompositeOperation = 'destination-out'; paintFill(cb, o, '#000'); cb.globalCompositeOperation = 'source-over'; return; }
      if (o.ns) {
        cb.save(); cb.shadowColor = o.c; cb.shadowBlur = 2.2 * HD; paintFill(cb, o, o.c); cb.restore();
        return;
      }
      var bb = bbox(o), g = cb.createLinearGradient(bb[0], bb[1], bb[0] + (bb[2] - bb[0]) * 0.35, bb[3]);
      g.addColorStop(0, lighten(o.c, 0.32)); g.addColorStop(0.45, o.c); g.addColorStop(1, darken(o.c, 0.34));
      paintFill(cb, o, g);
      if (!isStroke(o) && (bb[2] - bb[0]) > 3 && (bb[3] - bb[1]) > 3) {
        // a soft highlight on the upper left of each larger shape
        cb.save(); trace(cb, o); cb.clip();
        var r = cb.createRadialGradient(bb[0] + (bb[2] - bb[0]) * 0.3, bb[1] + (bb[3] - bb[1]) * 0.25, 0, bb[0] + (bb[2] - bb[0]) * 0.3, bb[1] + (bb[3] - bb[1]) * 0.25, Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.6);
        r.addColorStop(0, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        cb.fillStyle = r; cb.fillRect(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]); cb.restore();
      }
    });
    ca.setTransform(1, 0, 0, 1, 0, 0);
    ca.drawImage(B, 0, 0);
    return A.toDataURL();
  };

  var RARITY_BLADE = { common: '#c9d1dc', rare: '#7fd4ff', epic: '#c9a0ff', legendary: '#ffd36a' };
  var ARMOR_BASE = { leather: '#3b3346', robe: '#2f3f7a', chain: '#7c8594', plate: '#a9b3c2' };
  var RARITY_TINT = { common: 0, rare: 0.25, epic: 0.3, legendary: 0.35 };
  var RARITY_COLOR = { common: '#c9d6e8', rare: '#3fb8ff', epic: '#b07cff', legendary: '#ffd36a' };

  // ---------- player ----------
  function player(o) {
    o = o || {};
    var wt = o.weapon || 'sword', at = o.armor || 'leather';
    var wr = o.weaponRarity || 'common', ar = o.armorRarity || 'common';
    var P = new Pix(34, 34);
    var skin = '#f0c9a8', hair = '#20232e', pants = '#1c2333', boot = '#14171f';
    var armorC = mix(ARMOR_BASE[at] || ARMOR_BASE.leather, RARITY_COLOR[ar], RARITY_TINT[ar]);
    var blade = RARITY_BLADE[wr], wood = '#6b4a2f';
    // coat tail behind
    if (at !== 'robe') P.poly([[12, 15], [15, 15], [12, 29], [8, 29]], darken(armorC, 0.35));
    // back arm
    P.rect(11, 16, 2, 7, darken(armorC, 0.25));
    // legs
    P.rect(13, 24, 3, 6, pants).rect(18, 24, 3, 6, pants);
    P.rect(12, 29, 4, 2, boot).rect(18, 29, 4, 2, boot);
    // torso
    if (at === 'robe') {
      P.poly([[12, 14], [22, 14], [25, 31], [10, 31]], armorC);
      P.line(17, 15, 17, 30, lighten(armorC, 0.35), 1, true);
      P.rect(12, 21, 11, 1, RARITY_COLOR[ar], true);
    } else if (at === 'plate') {
      P.rect(12, 14, 11, 11, armorC);
      P.ell(12, 15, 3, 2.2, lighten(armorC, 0.1)).ell(23, 15, 3, 2.2, lighten(armorC, 0.1));
      P.line(14, 17, 20, 17, lighten(armorC, 0.4), 1, true);
      P.rect(12, 23, 11, 1, darken(armorC, 0.4), true);
    } else if (at === 'chain') {
      P.rect(12, 14, 11, 11, armorC);
      for (var cy = 15; cy < 24; cy += 2) for (var cx = 13 + (cy % 4 === 1 ? 1 : 0); cx < 22; cx += 2) P.dot(cx, cy, darken(armorC, 0.3));
      P.rect(12, 23, 11, 1, '#4a3424', true);
    } else {
      P.rect(12, 14, 11, 11, armorC);
      P.line(17, 14, 17, 22, darken(armorC, 0.45), 1, true);
      P.rect(12, 22, 11, 1, '#5a3c26', true);
      P.dot(17, 22, '#c9a24a');
    }
    // head
    P.ell(17.5, 9, 4.5, 5, skin);
    P.ell(16.5, 5.5, 5.2, 3.6, hair);
    P.rect(12, 5, 3, 7, hair);
    P.poly([[13, 3], [15, 0], [17, 3]], hair).poly([[17, 3], [20, 1], [21, 4]], hair).poly([[11, 6], [9, 4], [12, 9]], hair);
    P.dot(19, 9, '#7fe8ff').dot(20, 9, '#bff4ff');
    P.dot(19, 12, darken(skin, 0.25));
    // front arm
    P.rect(21, 16, 3, 6, armorC);
    P.ell(23.5, 22.5, 1.6, 1.6, skin);
    // weapon
    if (wt === 'sword') {
      P.line(24, 21, 30, 5, blade, 2);
      P.line(22, 20, 26, 23, '#8a7040', 1);
      P.line(23, 23, 22, 26, wood, 1);
      P.dot(30, 4, lighten(blade, 0.5));
    } else if (wt === 'dagger') {
      P.line(24, 20, 27, 12, blade, 2);
      P.line(22, 20, 26, 21, '#8a7040');
      P.line(23, 23, 22, 25, wood);
    } else if (wt === 'axe') {
      P.line(21, 27, 27, 6, wood, 2);
      P.poly([[26, 4], [33, 6], [33, 14], [27, 11]], blade);
    } else if (wt === 'spear') {
      P.line(20, 31, 30, 4, wood, 1);
      P.poly([[28, 6], [31, 0], [32, 6]], blade);
    } else if (wt === 'staff') {
      P.line(23, 30, 26, 6, wood, 2);
      P.ell(26.5, 4.5, 2.8, 2.8, blade, true);
      P.dot(26, 4, '#ffffff');
    }
    return P.finish();
  }

  // ---------- monsters (face left) ----------
  var M = {};
  M.m0_0 = function () { // Ash Rat
    var P = new Pix(32, 32), c = '#8a8f99';
    P.line(26, 23, 31, 14, '#d99aa8', 1);
    P.ell(18, 22, 9, 6, c).ell(9, 20, 5.5, 4.5, c);
    P.ell(11, 14, 2.6, 3.2, '#c99aa5');
    P.poly([[2, 21], [6, 18], [6, 23]], c);
    P.dot(2, 21, '#ff8fa3').dot(8, 18, '#ff3b3b').dot(4, 23, '#ffffff');
    P.rect(11, 27, 2, 3, '#5a5e68').rect(22, 27, 2, 3, '#5a5e68');
    return P.finish();
  };
  M.m0_1 = function () { // Cave Fang
    var P = new Pix(32, 32), c = '#7a5a3a';
    P.poly([[26, 17], [31, 11], [30, 19]], c);
    P.ell(19, 19, 9, 5.5, c);
    P.rect(11, 22, 2, 7, c).rect(15, 22, 2, 7, c).rect(22, 22, 2, 7, c).rect(25, 22, 2, 7, c);
    P.ell(9, 15, 5, 4.5, c).poly([[1, 17], [7, 13], [8, 19], [2, 19]], c);
    P.poly([[8, 8], [11, 12], [6, 12]], c).poly([[12, 8], [14, 13], [10, 12]], c);
    P.ell(20, 21, 6, 2, '#a88a62');
    P.dot(7, 14, '#ffd36a').dot(3, 19, '#ffffff').dot(5, 19, '#ffffff').dot(1, 17, '#2a1a10');
    return P.finish();
  };
  M.b0 = function () { // Burrow Matriarch
    var P = new Pix(48, 48), c = '#6d6a7a';
    P.line(40, 34, 47, 20, '#d99aa8', 2);
    for (var i = 0; i < 6; i++) P.poly([[20 + i * 4, 23 - (i % 2)], [23 + i * 4, 14 + (i % 2) * 2], [26 + i * 4, 23]], '#4a4656');
    P.ell(28, 32, 16, 11, c);
    P.ell(13, 28, 9.5, 8, c);
    P.ell(17, 18, 4, 5, '#b98a96');
    P.poly([[2, 30], [8, 26], [8, 34]], c);
    P.ell(30, 36, 10, 5, '#8f8b9e');
    P.rect(10, 38, 5, 7, '#57546a').rect(34, 39, 5, 6, '#57546a');
    P.dot(10, 45, '#e8e4d4').dot(12, 45, '#e8e4d4').dot(14, 45, '#e8e4d4');
    P.dot(9, 25, '#ff2f4f').dot(10, 25, '#ff2f4f').dot(9, 26, '#ff2f4f').dot(10, 26, '#ff8090');
    P.dot(2, 30, '#ff8fa3').dot(5, 33, '#ffffff').dot(7, 33, '#ffffff');
    return P.finish();
  };
  M.m1_0 = function () { // Rustblade Imp
    var P = new Pix(32, 32), g = '#5f9e4a';
    P.line(8, 20, 1, 9, '#a0704a', 2);
    P.rect(11, 18, 8, 8, '#6b4a2f');
    P.rect(12, 26, 2, 4, g).rect(16, 26, 2, 4, g);
    P.ell(14, 12, 6, 5.5, g);
    P.poly([[9, 10], [2, 6], [9, 14]], g).poly([[19, 10], [26, 6], [19, 14]], g);
    P.rect(8, 19, 3, 2, g);
    P.dot(11, 11, '#ffe14a').dot(15, 11, '#ffe14a').line(11, 15, 15, 15, '#2a3a1a', 1, true).dot(12, 16, '#ffffff');
    return P.finish();
  };
  M.m1_1 = function () { // Bog Raider
    var P = new Pix(32, 32), g = '#4f8a44';
    P.line(6, 31, 6, 3, '#6b4a2f', 1);
    P.poly([[5, 4], [6, 0], [8, 4]], '#b8c0cc');
    P.ell(22, 21, 4, 5.5, '#7a5230');
    P.rect(10, 17, 10, 9, '#3e5a3a');
    P.rect(11, 26, 3, 5, '#2e3a2a').rect(16, 26, 3, 5, '#2e3a2a');
    P.ell(14, 12, 5.5, 5, g);
    P.ell(14, 8.5, 6.5, 3.5, '#7a7f86');
    P.rect(7, 18, 3, 2, g);
    P.rect(10, 22, 10, 1, '#6b4a2f', true);
    P.dot(11, 12, '#ffe14a').dot(14, 12, '#ffe14a').dot(10, 15, '#ffffff');
    return P.finish();
  };
  M.b1 = function () { // Warchief Grell
    var P = new Pix(48, 48), g = '#4f8a44';
    P.line(9, 44, 12, 8, '#6b4a2f', 2);
    P.poly([[3, 5], [12, 8], [12, 17], [2, 17]], '#b8c0cc');
    P.ell(27, 30, 12, 12, '#5a4030');
    P.rect(19, 40, 6, 7, '#3a2a20').rect(30, 40, 6, 7, '#3a2a20');
    P.ell(14, 27, 4, 4, g);
    P.ell(19, 17, 8, 7, g);
    P.ell(19, 11, 8.5, 4, '#6f7680');
    P.poly([[12, 11], [6, 2], [14, 8]], '#e8e4d4').poly([[26, 11], [32, 2], [24, 8]], '#e8e4d4');
    P.ell(27, 32, 7, 6, '#7a5a40');
    P.rect(16, 37, 22, 2, '#2a1a10', true);
    P.dot(15, 16, '#ff5a2a').dot(16, 16, '#ff5a2a').dot(21, 16, '#ff5a2a').dot(22, 16, '#ff5a2a');
    P.dot(15, 21, '#ffffff').dot(15, 22, '#ffffff').dot(21, 21, '#ffffff').dot(21, 22, '#ffffff');
    return P.finish();
  };
  M.m2_0 = function () { // Bone Sentry
    var P = new Pix(32, 32), b = '#e8e4d4';
    P.line(14, 24, 12, 30, b, 2).line(18, 24, 20, 30, b, 2);
    P.rect(12, 16, 8, 7, b);
    for (var y = 17; y < 23; y += 2) P.line(13, y, 18, y, '#5a5650', 1, true);
    P.rect(13, 23, 6, 2, b);
    P.ell(15, 9, 5, 5, b).rect(13, 13, 5, 2, b);
    P.dot(13, 9, '#ff3b3b').dot(16, 9, '#ff3b3b').dot(14, 11, '#3a3630');
    P.ell(7, 20, 4.5, 6, '#5a6a80');
    P.dot(7, 20, '#c9a24a');
    return P.finish();
  };
  M.m2_1 = function () { // Hollow Monk
    var P = new Pix(32, 32), r = '#3a3550';
    P.poly([[10, 9], [20, 9], [25, 31], [6, 31]], r);
    P.ell(15, 10, 6, 6.5, r);
    P.ell(13, 11, 3.6, 3.8, '#0a0a14', true);
    P.dot(12, 11, '#9fe8ff').dot(14, 11, '#9fe8ff');
    P.line(7, 21, 7, 13, '#5a4630', 1);
    P.ell(7, 12, 2, 2.2, '#ffd36a', true);
    P.dot(8, 21, '#d8d0c0').dot(9, 21, '#d8d0c0');
    P.line(15, 18, 15, 30, darken(r, 0.4), 1, true);
    return P.finish();
  };
  M.b2 = function () { // The Pale Abbot
    var P = new Pix(48, 48), r = '#cfd6e6';
    P.ring(24, 6, 9, 2.6, '#ffe9a8', 1.3);
    P.line(9, 47, 9, 10, '#6b5a4a', 2);
    P.ell(9, 8, 3.4, 3.4, '#b07cff', true).dot(9, 8, '#ffffff');
    P.poly([[16, 15], [32, 15], [40, 47], [8, 47]], r);
    P.ell(24, 15, 8, 8, r);
    P.ell(22, 16, 5, 5.5, '#14121c', true);
    P.dot(20, 16, '#b07cff').dot(21, 16, '#e0c0ff').dot(24, 16, '#b07cff').dot(25, 16, '#e0c0ff');
    P.rect(17, 30, 15, 2, '#c9a24a', true);
    P.line(24, 24, 24, 46, darken(r, 0.25), 1, true);
    P.ell(11, 24, 2.4, 2.4, '#e8e4d4');
    return P.finish();
  };
  M.m3_0 = function () { // Slag Golem
    var P = new Pix(32, 32), c = '#5a4a44';
    P.poly([[6, 12], [12, 5], [22, 4], [28, 11], [29, 24], [24, 30], [9, 30], [4, 22]], c);
    P.ell(5, 20, 4, 5, c).ell(27, 22, 3.5, 4.5, c);
    P.line(12, 10, 16, 16, '#ff7a2a', 1, true).line(16, 16, 14, 22, '#ff7a2a', 1, true).line(22, 14, 25, 24, '#ff7a2a', 1, true);
    P.dot(10, 12, '#ffd36a').dot(11, 12, '#ffd36a').dot(16, 12, '#ffd36a').dot(17, 12, '#ffd36a');
    return P.finish();
  };
  M.m3_1 = function () { // Forge Hound
    var P = new Pix(32, 32), c = '#7a8290';
    P.poly([[14, 13], [18, 4], [20, 12], [24, 5], [26, 14]], '#ff9a4a', true);
    P.poly([[16, 13], [19, 8], [21, 13]], '#ffd36a', true);
    P.ell(19, 18, 9, 5.5, c);
    P.rect(11, 21, 2, 8, c).rect(15, 21, 2, 8, c).rect(22, 21, 2, 8, c).rect(25, 21, 2, 8, c);
    P.poly([[26, 16], [31, 13], [30, 19]], c);
    P.ell(9, 15, 5, 4.5, c).poly([[1, 16], [7, 13], [8, 19], [2, 19]], c);
    P.poly([[9, 8], [11, 12], [7, 12]], c);
    P.dot(7, 14, '#ff3b3b').dot(1, 16, '#ff9a4a');
    P.line(14, 18, 24, 18, darken(c, 0.35), 1, true);
    return P.finish();
  };
  M.b3 = function () { // Anvil Titan
    var P = new Pix(48, 48), c = '#8a93a3';
    P.line(10, 40, 10, 14, '#5a4630', 2);
    P.rect(3, 7, 15, 9, '#5a5f6a');
    P.rect(15, 16, 22, 20, c);
    P.ell(15, 18, 5, 4, lighten(c, 0.1)).ell(37, 18, 5, 4, lighten(c, 0.1));
    P.rect(11, 20, 5, 14, c).rect(36, 20, 5, 12, c);
    P.rect(18, 36, 7, 11, darken(c, 0.2)).rect(28, 36, 7, 11, darken(c, 0.2));
    P.rect(20, 8, 12, 9, c);
    P.rect(21, 11, 10, 2, '#ff7a2a', true);
    P.line(19, 24, 33, 24, darken(c, 0.4), 1, true).line(26, 18, 26, 34, darken(c, 0.4), 1, true);
    P.ell(26, 29, 3, 3, '#ff9a4a', true);
    return P.finish();
  };
  M.m4_0 = function () { // Veil Stalker
    var P = new Pix(32, 32), c = '#2a2340';
    P.poly([[10, 8], [20, 8], [24, 24], [22, 31], [19, 26], [16, 31], [13, 26], [10, 31], [7, 24]], c);
    P.ell(15, 9, 5, 5.5, c);
    P.line(9, 16, 2, 10, '#b07cff', 1, true).line(9, 18, 1, 20, '#b07cff', 1, true);
    P.line(10, 16, 8, 17, c, 2);
    P.dot(12, 9, '#e0b3ff').dot(15, 9, '#e0b3ff');
    return P.finish('#140f22');
  };
  M.m4_1 = function () { // Night Oracle
    var P = new Pix(32, 32), c = '#3b2a5a';
    for (var i = 0; i < 4; i++) P.line(10 + i * 4, 22, 9 + i * 4 + (i % 2 ? 2 : -2), 31, darken(c, 0.2), 1);
    P.ell(16, 14, 10, 9.5, c);
    P.ell(14, 14, 5.5, 4.5, '#f0e8ff', true);
    P.ell(13, 14, 2.6, 2.8, '#b07cff', true);
    P.dot(12, 14, '#14081c').dot(13, 14, '#14081c');
    P.line(8, 8, 11, 6, lighten(c, 0.3), 1, true);
    return P.finish();
  };
  M.b4 = function () { // Countess Vael
    var P = new Pix(48, 48), c = '#7a1a3a';
    P.poly([[24, 14], [46, 4], [42, 14], [47, 20], [40, 22], [43, 30], [30, 26]], '#2a1a3a');
    P.poly([[22, 14], [3, 6], [8, 15], [2, 21], [9, 22], [6, 30], [18, 26]], '#2a1a3a');
    P.poly([[16, 18], [30, 18], [36, 47], [10, 47]], c);
    P.poly([[15, 13], [18, 20], [12, 20]], '#3a0a1a').poly([[31, 13], [28, 20], [34, 20]], '#3a0a1a');
    P.ell(23, 11, 5.5, 6, '#e8d6e0');
    P.ell(23, 7, 6, 3.4, '#1a1020');
    P.poly([[18, 5], [19, 0], [21, 4], [23, -1], [25, 4], [27, 0], [28, 5]], '#ffd36a', true);
    P.dot(20, 11, '#ff2f4f').dot(24, 11, '#ff2f4f').dot(22, 14, '#9a2a4a');
    P.line(23, 20, 23, 46, darken(c, 0.35), 1, true);
    return P.finish();
  };
  M.m5_0 = function () { // Cinder Drake
    var P = new Pix(32, 32), c = '#b8333f';
    P.poly([[14, 14], [20, 2], [26, 10], [22, 16]], '#7a1f2a');
    P.poly([[24, 20], [31, 15], [30, 24]], c);
    P.ell(18, 20, 8, 5.5, c);
    P.ell(18, 23, 5, 2.4, '#ffb36a');
    P.rect(13, 24, 2, 5, c).rect(21, 24, 2, 5, c);
    P.ell(8, 14, 4.5, 3.8, c).poly([[1, 15], [6, 12], [6, 17]], c);
    P.line(10, 16, 13, 19, c, 3);
    P.poly([[9, 9], [12, 6], [11, 11]], '#e8e4d4');
    P.dot(7, 13, '#ffe14a').dot(1, 15, '#ff9a4a');
    return P.finish();
  };
  M.m5_1 = function () { // Flame Herald
    var P = new Pix(32, 32), c = '#ff7a2a';
    P.poly([[16, 1], [22, 10], [24, 6], [26, 18], [22, 31], [10, 31], [6, 18], [8, 7], [11, 12]], c, true);
    P.poly([[16, 9], [20, 18], [19, 30], [13, 30], [12, 18]], '#ffd36a', true);
    P.line(9, 18, 3, 14, c, 2, true);
    P.ell(3, 13, 2, 2, '#fff3c4', true);
    P.dot(13, 15, '#ffffff').dot(17, 15, '#ffffff');
    return P.finish('#3a1004');
  };
  M.b5 = function () { // Kaldrith the Unburnt
    var P = new Pix(48, 48), c = '#5a1a24';
    P.poly([[22, 18], [30, 0], [46, 6], [40, 14], [47, 20], [34, 24]], '#3a0e16');
    P.line(30, 2, 26, 20, '#2a0a10', 1, true).line(40, 10, 30, 22, '#2a0a10', 1, true);
    P.poly([[34, 34], [47, 30], [44, 42]], c);
    P.ell(30, 34, 13, 9, c);
    P.ell(28, 38, 8, 4, '#c94a2a');
    P.rect(20, 40, 5, 7, c).rect(33, 41, 5, 6, c);
    P.line(20, 30, 12, 20, c, 5);
    P.ell(10, 16, 8, 6, c).poly([[0, 18], [6, 13], [8, 22], [1, 22]], c);
    P.poly([[11, 10], [16, 3], [15, 12]], '#e8e4d4').poly([[7, 11], [9, 4], [10, 12]], '#e8e4d4');
    P.line(22, 30, 34, 36, '#ff7a2a', 1, true).line(26, 28, 28, 40, '#ff7a2a', 1, true);
    P.dot(7, 15, '#ffe14a').dot(8, 15, '#ffe14a').dot(7, 14, '#fff3c4');
    P.dot(0, 20, '#ff9a4a').dot(1, 21, '#ffd36a').dot(2, 22, '#ff9a4a');
    return P.finish();
  };

  // ---------- spirits (face right) ----------
  var SP = {};
  SP.squire = function () {
    var P = new Pix(32, 32), c = '#5a7ac8';
    P.line(23, 22, 29, 6, '#bfe0ff', 2);
    P.rect(11, 14, 10, 10, c);
    P.rect(12, 24, 3, 6, darken(c, 0.2)).rect(17, 24, 3, 6, darken(c, 0.2));
    P.ell(16, 9, 5, 5, lighten(c, 0.15));
    P.rect(16, 8, 5, 2, '#7fe8ff', true);
    P.poly([[14, 4], [16, 0], [18, 4]], '#7fd4ff');
    P.ell(22, 19, 4, 5.5, '#3a5aa8');
    P.dot(22, 19, '#bfe0ff');
    return P.finish('#0a1430');
  };
  SP.wisp = function () {
    var P = new Pix(32, 32);
    P.poly([[16, 2], [20, 10], [24, 6], [26, 18], [22, 29], [10, 29], [6, 18], [9, 8], [12, 12]], '#ff9a4a', true);
    P.poly([[16, 10], [20, 18], [19, 28], [13, 28], [12, 18]], '#ffd36a', true);
    P.dot(14, 18, '#3a1004').dot(18, 18, '#3a1004').dot(14, 19, '#3a1004').dot(18, 19, '#3a1004');
    return P.finish('#3a1004');
  };
  SP.archer = function () {
    var P = new Pix(32, 32), c = '#5fb8d8';
    P.ring(23, 16, 4, 11, '#bff4ff', 1.3);
    P.rect(19, 5, 4, 22, undefined);
    P.line(23, 5, 23, 27, '#e8fbff', 1, true);
    P.poly([[11, 12], [19, 12], [21, 30], [9, 30]], c);
    P.ell(15, 9, 5, 5.5, darken(c, 0.2));
    P.ell(16, 10, 3, 3, '#0a1a24', true);
    P.dot(17, 10, '#bff4ff');
    P.line(19, 16, 23, 16, c, 2);
    return P.finish('#08202a');
  };
  SP.colossus = function () {
    var P = new Pix(32, 32), c = '#9aa4b4';
    P.rect(8, 10, 16, 14, c);
    P.ell(8, 12, 4, 3.5, lighten(c, 0.1)).ell(24, 12, 4, 3.5, lighten(c, 0.1));
    P.rect(5, 14, 4, 11, c).rect(23, 14, 4, 11, c);
    P.rect(10, 24, 5, 7, darken(c, 0.2)).rect(17, 24, 5, 7, darken(c, 0.2));
    P.rect(12, 3, 8, 7, c);
    P.rect(13, 5, 6, 2, '#7fe8ff', true);
    P.ell(16, 17, 2.4, 2.4, '#7fe8ff', true);
    return P.finish();
  };
  SP.assassin = function () {
    var P = new Pix(32, 32), c = '#4a2f6a';
    P.poly([[10, 10], [20, 10], [23, 30], [7, 30]], c);
    P.ell(15, 9, 5.5, 6, c);
    P.ell(16, 10, 3.2, 3, '#0a0614', true);
    P.dot(17, 10, '#e0b3ff').dot(18, 10, '#e0b3ff');
    P.line(21, 17, 28, 12, '#d8c0ff', 1, true).line(20, 21, 28, 22, '#d8c0ff', 1, true);
    P.line(19, 17, 21, 17, c, 2);
    P.rect(10, 22, 13, 1, '#b07cff', true);
    return P.finish('#120a1e');
  };
  SP.wyrm = function () {
    var P = new Pix(32, 32), c = '#c93a3a';
    P.ell(9, 25, 6, 4, c).ell(16, 22, 5, 4.5, c).ell(20, 15, 4.5, 4.5, c);
    P.poly([[14, 16], [6, 6], [16, 11]], '#7a1f2a');
    P.ell(25, 9, 5, 4, c).poly([[28, 8], [32, 10], [28, 12]], c);
    P.poly([[22, 5], [21, 0], [25, 5]], '#e8e4d4');
    P.dot(26, 8, '#ffe14a').dot(31, 10, '#ff9a4a');
    P.ell(16, 24, 3, 1.6, '#ffb36a');
    return P.finish();
  };

  // ---------- evolved spirit forms (bigger canvases, face right) ----------
  SP.squire_1 = function () { // Pelland
    var P = new Pix(40, 40), c = '#4f6db8', cape = '#2a1f4a';
    P.poly([[12, 12], [20, 12], [16, 38], [5, 38]], cape);
    P.line(28, 26, 37, 4, '#cfe6ff', 2).line(25, 24, 31, 28, '#8a7040', 2);
    P.rect(13, 15, 13, 13, c).ell(13, 16, 3.5, 3, lighten(c, 0.15)).ell(26, 16, 3.5, 3, lighten(c, 0.15));
    P.rect(14, 28, 4, 9, darken(c, 0.25)).rect(21, 28, 4, 9, darken(c, 0.25));
    P.ell(19.5, 10, 5.5, 5.5, lighten(c, 0.1));
    P.poly([[14, 7], [10, 0], [16, 5]], '#e8e4d4').poly([[25, 7], [29, 0], [23, 5]], '#e8e4d4');
    P.rect(19, 9, 6, 2, '#7fe8ff', true);
    P.poly([[24, 17], [33, 17], [33, 30], [28.5, 35], [24, 30]], '#34509a');
    P.line(28.5, 19, 28.5, 31, '#9fd0ff', 1, true).line(26, 23, 31, 23, '#9fd0ff', 1, true);
    return P.finish('#08102a');
  };
  SP.squire_2 = function () { // Pellandor
    var P = new Pix(48, 48), c = '#c9d4e8', gold = '#ffd36a';
    P.poly([[16, 14], [26, 14], [22, 46], [4, 46], [8, 30]], '#3a6bd8', true);
    P.poly([[16, 18], [24, 18], [20, 44], [8, 44]], '#7fb2ff', true);
    P.line(34, 32, 45, 2, '#fff6c8', 3, true).line(31, 30, 39, 34, gold, 2);
    P.rect(16, 18, 16, 15, c).ell(16, 19, 4.5, 4, lighten(c, 0.1)).ell(32, 19, 4.5, 4, lighten(c, 0.1));
    P.rect(18, 22, 12, 2, gold, true).rect(23, 18, 2, 14, gold, true);
    P.rect(17, 33, 5, 11, darken(c, 0.2)).rect(26, 33, 5, 11, darken(c, 0.2));
    P.rect(17, 42, 6, 3, gold).rect(26, 42, 6, 3, gold);
    P.ell(24, 12, 6.5, 6.5, c);
    P.poly([[18, 9], [24, 1], [30, 9]], gold);
    P.rect(23, 11, 8, 2, '#fff6c8', true);
    P.ring(24, 4, 8, 2.2, gold, 1.2);
    P.poly([[30, 21], [41, 21], [41, 36], [35.5, 42], [30, 36]], '#e8c060');
    P.poly([[32, 23], [39, 23], [39, 35], [35.5, 39], [32, 35]], '#fff1c0');
    P.line(35.5, 25, 35.5, 37, '#c99a30', 1, true).line(33, 29, 38, 29, '#c99a30', 1, true);
    return P.finish('#1a1406');
  };
  SP.wisp_1 = function () { // Tindrel
    var P = new Pix(40, 40);
    P.poly([[20, 1], [25, 11], [31, 5], [34, 20], [29, 37], [11, 37], [6, 20], [10, 6], [15, 13]], '#e8501a', true);
    P.poly([[20, 9], [26, 20], [24, 35], [16, 35], [14, 20]], '#ff9a4a', true);
    P.poly([[20, 16], [23, 24], [22, 33], [18, 33], [17, 24]], '#ffe14a', true);
    P.poly([[8, 22], [2, 18], [6, 26]], '#ff7a2a', true).poly([[32, 22], [38, 18], [34, 26]], '#ff7a2a', true);
    P.poly([[13, 9], [11, 2], [16, 8]], '#3a1004').poly([[27, 9], [29, 2], [24, 8]], '#3a1004');
    P.rect(15, 20, 3, 2, '#3a1004', true).rect(22, 20, 3, 2, '#3a1004', true);
    P.dot(16, 20, '#fff6c8').dot(23, 20, '#fff6c8');
    P.line(17, 26, 23, 26, '#3a1004', 1, true);
    P.dot(4, 10, '#ffd36a').dot(35, 12, '#ffd36a').dot(9, 33, '#ff9a4a').dot(32, 31, '#ff9a4a');
    return P.finish('#2a0802');
  };
  SP.wisp_2 = function () { // Tindaros
    var P = new Pix(48, 48);
    P.poly([[16, 26], [2, 6], [8, 8], [6, 2], [14, 8], [16, 3], [22, 16], [24, 22]], '#ff7a2a', true);
    P.poly([[18, 25], [8, 10], [16, 13], [22, 20]], '#ffd36a', true);
    P.poly([[28, 22], [40, 4], [40, 10], [46, 6], [40, 18], [44, 18], [32, 28]], '#ff7a2a', true);
    P.poly([[30, 23], [38, 12], [38, 18], [33, 25]], '#ffd36a', true);
    P.poly([[18, 32], [6, 46], [14, 42], [16, 47], [20, 40], [24, 46], [26, 34]], '#e8501a', true);
    P.poly([[19, 34], [12, 44], [20, 39], [24, 44], [24, 34]], '#ffb36a', true);
    P.ell(23, 27, 7, 8, '#ff9a4a');
    P.ell(23, 28, 4, 5.5, '#ffe14a', true);
    P.ell(31, 17, 4.5, 4, '#ff9a4a');
    P.poly([[34, 16], [40, 18], [34, 20]], '#ffd36a');
    P.poly([[29, 13], [28, 6], [32, 12]], '#ffe14a', true).poly([[31, 13], [33, 7], [34, 13]], '#fff6c8', true);
    P.dot(32, 16, '#3a1004').dot(33, 16, '#fff6c8');
    P.ring(23, 27, 12, 12, '#ffe14a', 1);
    return P.finish('#3a1004');
  };
  SP.archer_1 = function () { // Isvane
    var P = new Pix(40, 40), c = '#3f8cb8';
    P.poly([[12, 13], [21, 13], [24, 38], [6, 38]], darken(c, 0.25));
    P.ring(29, 20, 5, 15, '#bff4ff', 1.4);
    P.rect(24, 4, 5, 32, undefined);
    P.line(29, 5, 29, 35, '#e8fbff', 1, true);
    P.line(18, 20, 36, 20, '#e8fbff', 1, true).poly([[36, 18], [39, 20], [36, 22]], '#bff4ff', true);
    P.poly([[13, 14], [22, 14], [25, 37], [10, 37]], c);
    P.poly([[10, 13], [18, 2], [25, 13], [21, 16], [13, 16]], darken(c, 0.15));
    P.ell(18.5, 12, 3.5, 3.5, '#06121a', true);
    P.dot(19, 11, '#bff4ff').dot(21, 11, '#bff4ff');
    P.poly([[10, 15], [7, 10], [12, 13]], '#bff4ff').poly([[12, 14], [11, 8], [14, 12]], '#e8fbff');
    P.line(21, 20, 27, 20, c, 2);
    P.rect(12, 27, 13, 1, '#7fe8ff', true);
    return P.finish('#06202a');
  };
  SP.archer_2 = function () { // Isvaneth
    var P = new Pix(48, 48), c = '#7fd4ee';
    P.poly([[16, 16], [2, 6], [6, 16], [1, 20], [8, 24], [4, 30], [14, 28]], '#bff4ff', true);
    P.poly([[14, 18], [6, 10], [9, 18], [6, 22], [13, 24]], '#e8fbff', true);
    P.ring(35, 24, 6, 19, '#e8fbff', 1.6);
    P.rect(29, 3, 6, 42, undefined);
    P.line(35, 6, 35, 42, '#ffffff', 1, true);
    P.line(22, 24, 44, 24, '#ffffff', 1, true).poly([[43, 21], [47, 24], [43, 27]], '#7fe8ff', true);
    P.poly([[16, 17], [27, 17], [31, 46], [12, 46]], c);
    P.poly([[18, 22], [25, 22], [27, 44], [16, 44]], '#3f8cb8');
    P.ell(21.5, 12, 5, 5.5, '#e8fbff');
    P.ell(22.5, 13, 3, 2.6, '#06121a', true);
    P.dot(23, 12, '#7fe8ff').dot(25, 12, '#7fe8ff');
    P.poly([[16, 8], [17, 1], [19, 6], [21.5, 0], [24, 6], [26, 1], [27, 8]], '#ffffff');
    P.line(25, 24, 32, 24, c, 2);
    P.poly([[40, 6], [42, 2], [43, 7]], '#bff4ff', true).poly([[8, 38], [10, 34], [11, 39]], '#bff4ff', true).poly([[42, 40], [44, 36], [45, 41]], '#bff4ff', true);
    return P.finish('#06202a');
  };
  SP.colossus_1 = function () { // Gormath
    var P = new Pix(40, 40), c = '#8a94a6';
    P.rect(9, 12, 22, 17, c);
    P.ell(9, 14, 5, 4.5, lighten(c, 0.1)).ell(31, 14, 5, 4.5, lighten(c, 0.1));
    P.poly([[5, 11], [6, 4], [10, 10]], '#d8dee8').poly([[35, 11], [34, 4], [30, 10]], '#d8dee8');
    P.rect(4, 17, 6, 13, c).rect(30, 17, 6, 13, c);
    P.rect(3, 29, 8, 5, darken(c, 0.2)).rect(29, 29, 8, 5, darken(c, 0.2));
    P.rect(11, 29, 7, 10, darken(c, 0.25)).rect(22, 29, 7, 10, darken(c, 0.25));
    P.rect(14, 3, 12, 9, c).rect(16, 6, 8, 2, '#7fe8ff', true);
    P.ell(20, 20, 3.5, 3.5, '#7fe8ff', true).ell(20, 20, 1.6, 1.6, '#e8fbff', true);
    P.line(12, 25, 28, 25, darken(c, 0.35), 1, true);
    return P.finish();
  };
  SP.colossus_2 = function () { // Gormentar
    var P = new Pix(48, 48), c = '#c4ccd8', gold = '#ffd36a';
    P.ring(24, 9, 12, 6, gold, 1.2);
    P.rect(10, 14, 28, 20, c);
    P.ell(10, 16, 6.5, 5.5, lighten(c, 0.1)).ell(38, 16, 6.5, 5.5, lighten(c, 0.1));
    P.poly([[5, 13], [4, 4], [10, 11]], gold).poly([[43, 13], [44, 4], [38, 11]], gold);
    P.rect(3, 20, 8, 15, c).rect(37, 20, 8, 15, c);
    P.ell(7, 37, 5.5, 4.5, darken(c, 0.15)).ell(41, 37, 5.5, 4.5, darken(c, 0.15));
    P.rect(13, 34, 9, 13, darken(c, 0.2)).rect(26, 34, 9, 13, darken(c, 0.2));
    P.rect(17, 3, 14, 11, c).rect(19, 7, 10, 2, '#fff6c8', true);
    P.ell(24, 23, 4.5, 4.5, gold, true).ell(24, 23, 2.2, 2.2, '#ffffff', true);
    P.line(14, 18, 20, 23, gold, 1, true).line(34, 18, 28, 23, gold, 1, true).line(24, 28, 24, 33, gold, 1, true);
    P.line(15, 40, 20, 40, gold, 1, true).line(28, 40, 33, 40, gold, 1, true);
    return P.finish('#141006');
  };
  SP.assassin_1 = function () { // Kaithen
    var P = new Pix(40, 40), c = '#3e2660';
    P.line(30, 38, 30, 2, '#6b4a2f', 2);
    P.poly([[30, 2], [38, 5], [39, 14], [35, 8], [30, 5]], '#d8c0ff');
    P.poly([[12, 12], [24, 12], [28, 38], [6, 38]], c);
    P.poly([[6, 38], [9, 33], [12, 38], [16, 33], [20, 38], [24, 33], [28, 38]], darken(c, 0.3));
    P.ell(18, 11, 6.5, 7, c);
    P.poly([[12, 9], [18, 1], [24, 9]], c);
    P.ell(19, 12, 4, 3.5, '#07040f', true);
    P.dot(19, 12, '#e0b3ff').dot(21, 12, '#e0b3ff').dot(20, 12, '#ffffff');
    P.line(23, 20, 30, 20, c, 2);
    P.rect(12, 27, 15, 1, '#b07cff', true);
    return P.finish('#0c0616');
  };
  SP.assassin_2 = function () { // Kaithorin
    var P = new Pix(48, 48), c = '#2a1640';
    P.ell(22, 18, 15, 15, '#120a1e', true);
    P.ring(22, 18, 15, 15, '#e0b3ff', 1.4);
    P.ring(22, 18, 13.6, 13.6, '#b07cff', 1);
    P.poly([[14, 16], [30, 16], [36, 46], [6, 46]], c);
    P.poly([[6, 46], [10, 40], [13, 46], [17, 39], [21, 46], [25, 40], [29, 46], [33, 40], [36, 46]], darken(c, 0.3));
    P.ell(22, 15, 7, 7.5, c);
    P.poly([[15, 13], [22, 4], [29, 13]], c);
    P.ell(23, 16, 4.5, 3.8, '#050208', true);
    P.dot(22, 16, '#ffffff').dot(25, 16, '#ffffff').dot(23, 15, '#e0b3ff').dot(24, 17, '#e0b3ff');
    P.line(30, 25, 44, 16, '#f0e0ff', 1, true).line(31, 26, 45, 17, '#b07cff', 1, true);
    P.line(29, 31, 45, 32, '#f0e0ff', 1, true).line(29, 32, 45, 33, '#b07cff', 1, true);
    P.line(27, 25, 31, 25, c, 2).line(26, 31, 30, 31, c, 2);
    P.rect(14, 34, 18, 1, '#e0b3ff', true);
    return P.finish('#08040e');
  };
  SP.wyrm_1 = function () { // Vornak
    var P = new Pix(40, 40), c = '#b0302f';
    P.poly([[18, 18], [4, 2], [8, 10], [2, 10], [10, 20]], '#6a1a26');
    P.poly([[16, 18], [8, 8], [12, 16]], '#8a2a30');
    P.ell(10, 32, 7, 5, c).ell(18, 28, 6.5, 5.5, c).ell(24, 19, 5.5, 5.5, c);
    P.poly([[4, 33], [0, 38], [8, 36]], c);
    P.ell(31, 12, 6, 4.8, c).poly([[35, 10], [40, 13], [35, 16]], c);
    P.poly([[27, 8], [25, 1], [30, 7]], '#e8e4d4').poly([[31, 7], [32, 0], [34, 7]], '#e8e4d4');
    P.dot(32, 11, '#ffe14a').dot(33, 11, '#ffe14a');
    P.ell(18, 30, 4, 2, '#ffb36a');
    P.line(22, 24, 28, 24, '#ff9a4a', 1, true);
    P.dot(39, 13, '#ff9a4a').dot(39, 15, '#ffd36a');
    return P.finish();
  };
  SP.wyrm_2 = function () { // Vornakar
    var P = new Pix(48, 48), c = '#3a1418', lava = '#ff7a2a';
    P.poly([[22, 22], [2, 0], [6, 10], [0, 12], [6, 18], [1, 22], [12, 26]], '#24080c');
    P.line(22, 22, 3, 2, lava, 1, true).line(18, 22, 4, 14, lava, 1, true);
    P.ell(12, 39, 8.5, 6, c).ell(21, 34, 8, 7, c).ell(28, 23, 6.5, 7, c);
    P.poly([[5, 40], [0, 47], [10, 43]], c);
    P.line(8, 40, 15, 37, lava, 1, true).line(17, 36, 25, 31, lava, 1, true).line(26, 27, 29, 21, lava, 1, true);
    P.ell(36, 15, 7.5, 5.8, c).poly([[41, 12], [47, 15], [41, 19]], c);
    P.poly([[31, 11], [26, 1], [34, 9]], '#e8e4d4').poly([[36, 10], [37, 0], [40, 10]], '#e8e4d4');
    P.dot(37, 14, '#ffe14a').dot(38, 14, '#ffe14a').dot(39, 14, '#fff6c8');
    P.ell(21, 36, 4.5, 2.5, '#ffb36a', true);
    P.dot(46, 15, '#ffd36a').dot(46, 17, lava).dot(45, 19, lava);
    return P.finish('#120406');
  };

  // ---------- v1.7 spirits: one design per spirit, drawn bigger and fiercer at each form ----------
  function Scaled(f) {
    var W = [32, 40, 48][f], k = W / 32, P = new Pix(W, W);
    function sc(a) { return a.map(function (v) { return v * k; }); }
    return {
      P: P, k: k,
      ell: function (x, y, rx, ry, c, ns) { P.ell(x * k, y * k, rx * k, ry * k, c, ns); return this; },
      rect: function (x, y, w, h, c, ns) { P.rect(x * k, y * k, w * k, h * k, c, ns); return this; },
      poly: function (pts, c, ns) { P.poly(pts.map(sc), c, ns); return this; },
      line: function (x0, y0, x1, y1, c, th, ns) { P.line(x0 * k - 0.5, y0 * k - 0.5, x1 * k - 0.5, y1 * k - 0.5, c, (th || 1) * k, ns); return this; },
      dot: function (x, y, c) { P.ell(x * k + 0.5 * k, y * k + 0.5 * k, 0.7 * k, 0.7 * k, c, true); return this; },
      ring: function (x, y, rx, ry, c, th) { P.ring(x * k, y * k, rx * k, ry * k, c, (th || 1.2) * k); return this; },
      done: function (ol) { return P.finish(ol); }
    };
  }
  function spark(S, pts, c) { pts.forEach(function (p) { S.poly([[p[0], p[1] - 1.4], [p[0] + 0.6, p[1]], [p[0], p[1] + 1.4], [p[0] - 0.6, p[1]]], c, true); }); }
  var NEW_SP = {
    moth: function (f) {
      var S = Scaled(f), wing = ['#6fae4a', '#8ad35f', '#c8ff6a'][f], body = ['#3a2a4a', '#2a1a3a', '#1a0a2a'][f];
      S.poly([[15, 16], [3, 4], [2, 14], [8, 20]], wing).poly([[15, 18], [4, 22], [6, 29], [13, 23]], darken(wing, 0.2));
      S.poly([[17, 16], [29, 4], [30, 14], [24, 20]], lighten(wing, 0.1)).poly([[17, 18], [28, 22], [26, 29], [19, 23]], wing);
      S.ell(6, 11, 2, 2, '#e8ff9a', true).ell(26, 11, 2, 2, '#e8ff9a', true);
      if (f >= 1) S.ell(7, 24, 1.5, 1.5, '#e8ff9a', true).ell(25, 24, 1.5, 1.5, '#e8ff9a', true);
      S.ell(16, 18, 2.6, 8, body).ell(16, 9, 3, 3, body);
      S.line(15, 7, 12, 1, body, 0.8).line(17, 7, 20, 1, body, 0.8);
      S.dot(15, 8.5, '#ff4a8a').dot(17, 8.5, '#ff4a8a');
      if (f === 2) { S.poly([[13, 6], [16, 2.5], [19, 6]], '#ffd36a'); spark(S, [[4, 30], [28, 2], [30, 26]], '#d8ff7a'); }
      if (f >= 1) spark(S, [[9, 28], [24, 30]], '#c8ff6a');
      return S.done('#0e1408');
    },
    stormhound: function (f) {
      var S = Scaled(f), c = ['#5a6a8a', '#3e4e78', '#2a3460'][f], bolt = '#ffe14a';
      S.poly([[3, 14], [0, 10], [6, 13]], c);
      S.ell(13, 19, 9, 5.5, c);
      S.rect(7, 22, 2.5, 8, darken(c, 0.2)).rect(11, 22, 2.5, 8, c).rect(17, 22, 2.5, 8, darken(c, 0.2)).rect(20, 22, 2.5, 8, c);
      S.ell(23, 13, 5, 4.5, c).poly([[26, 12], [31, 15], [26, 17]], c);
      S.poly([[20, 10], [21, 3], [24, 9]], c).poly([[23, 9], [26, 3], [27, 10]], lighten(c, 0.1));
      S.dot(25, 12, bolt);
      S.poly([[9, 15], [12, 10], [11, 14], [15, 13], [12, 18]], bolt, true);
      if (f >= 1) { S.poly([[3, 18], [6, 16], [5, 20], [8, 19]], bolt, true); S.poly([[18, 15], [20, 12], [20, 16]], bolt, true); }
      if (f === 2) { S.ring(16, 18, 15, 13, '#fff6a6', 0.7); spark(S, [[2, 4], [30, 4], [6, 30]], '#fff6a6'); S.poly([[22, 9], [24, 0], [25, 8]], '#fff6a6'); }
      return S.done('#080a18');
    },
    salamander: function (f) {
      var S = Scaled(f), c = ['#8a2a1a', '#6a1a10', '#4a1208'][f], lava = ['#ff7a2a', '#ff9a2a', '#ffd36a'][f];
      S.ell(6, 24, 6, 3, c).poly([[1, 25], [-1, 22], [3, 23]], c);
      S.ell(15, 22, 8, 5.5, c);
      S.rect(9, 25, 3, 5, darken(c, 0.2)).rect(18, 25, 3, 5, darken(c, 0.2));
      S.ell(25, 19, 6, 4.5, c);
      S.line(9, 20, 22, 20, lava, 1.2, true).line(12, 24, 19, 24, lava, 0.8, true);
      S.dot(27, 17.5, '#ffe14a');
      S.line(25, 22, 31, 22, lava, 0.7, true);
      if (f >= 1) { S.poly([[10, 17], [12, 13], [14, 17]], '#3a0a04').poly([[15, 17], [17, 12], [19, 17]], '#3a0a04'); }
      if (f === 2) { S.poly([[20, 17], [22, 11], [24, 16]], '#3a0a04'); S.ell(14, 12, 3, 2, lava, true); S.ell(18, 9, 2, 1.5, '#ffe14a', true); S.ell(11, 8, 1.5, 1.2, lava, true); }
      return S.done('#180402');
    },
    lumen: function (f) {
      var S = Scaled(f), glow = ['#fff1a6', '#fff6c8', '#ffffff'][f];
      if (f >= 1) { S.poly([[14, 14], [2, 6], [4, 16], [12, 19]], '#fff6c8', true).poly([[18, 14], [30, 6], [28, 16], [20, 19]], '#fff6c8', true); }
      if (f === 2) { S.poly([[14, 17], [3, 18], [6, 24], [13, 21]], '#ffe7a6', true).poly([[18, 17], [29, 18], [26, 24], [19, 21]], '#ffe7a6', true); }
      S.ell(16, 16, f ? 6 : 7, f ? 9 : 7, glow, true);
      S.ell(16, 16, 3.5, 4, '#ffd36a', true);
      if (f >= 1) S.ell(16, 8, 3.2, 3.2, '#ffe7c0');
      S.dot(f ? 15 : 14.5, f ? 7.5 : 15, '#6a4a10').dot(f ? 17 : 17.5, f ? 7.5 : 15, '#6a4a10');
      S.ring(16, f ? 3.5 : 7, 4, 1.3, '#ffd36a', 0.8);
      spark(S, [[5, 26], [27, 27], [9, 4]], glow);
      return S.done('#4a3a10');
    },
    raven: function (f) {
      var S = Scaled(f), c = ['#2a2440', '#1e1830', '#140e24'][f], eye = ['#b07cff', '#d0a0ff', '#ffffff'][f];
      S.poly([[14, 14], [1, 6 - f * 2], [5, 16], [2, 20], [12, 20]], darken(c, 0.1));
      S.ell(16, 18, 7, 6, c);
      S.poly([[10, 22], [4, 30], [10, 27], [12, 30], [14, 24]], c);
      S.ell(22, 11, 4.5, 4.2, c);
      S.poly([[25, 10], [31, 12], [25, 13.5]], '#c9b07c');
      S.dot(22.5, 10, eye);
      S.line(15, 24, 15, 29, '#c9b07c', 0.8).line(18, 24, 18, 29, '#c9b07c', 0.8);
      if (f >= 1) S.poly([[19, 8], [20, 3], [22, 7]], c).poly([[22, 7], [24, 2], [24, 7]], c);
      if (f === 2) { S.ring(16, 16, 15, 15, '#9a7cff', 0.8); spark(S, [[4, 28], [28, 26], [29, 4]], '#9a7cff'); }
      return S.done('#06040c');
    },
    frostgolem: function (f) {
      var S = Scaled(f), c = ['#8fcbe8', '#a8dcf4', '#d8f4ff'][f], core = '#e8fbff';
      S.poly([[8, 10], [24, 10], [27, 24], [5, 24]], c);
      S.poly([[3, 12], [9, 11], [8, 25], [2, 24]], darken(c, 0.1)).poly([[23, 11], [29, 12], [30, 24], [24, 25]], darken(c, 0.1));
      S.rect(9, 24, 6, 7, darken(c, 0.2)).rect(17, 24, 6, 7, darken(c, 0.2));
      S.poly([[11, 3], [21, 3], [22, 10], [10, 10]], c);
      S.rect(13, 5.5, 6, 1.5, '#2a7aff', true);
      S.ell(16, 17, 2.8, 2.8, core, true);
      S.poly([[6, 10], [7, 5], [9, 10]], '#ffffff').poly([[23, 10], [25, 5], [26, 10]], '#ffffff');
      if (f >= 1) S.poly([[13, 3], [14, -0.5], [15, 3]], '#ffffff').poly([[17, 3], [18, -0.5], [19, 3]], '#ffffff');
      if (f === 2) { S.poly([[1, 14], [-1, 6], [4, 12]], '#ffffff').poly([[31, 14], [33, 6], [28, 12]], '#ffffff'); spark(S, [[4, 30], [28, 30], [16, 28]], '#e8fbff'); }
      return S.done('#0a2030');
    },
    fox: function (f) {
      var S = Scaled(f), c = ['#e86a2a', '#ff7a2a', '#ffb02a'][f], tail = ['#ffb36a', '#ffd36a', '#fff1a6'][f];
      var tails = f === 2 ? 3 : f === 1 ? 2 : 1;
      for (var i = 0; i < tails; i++) S.poly([[10, 18], [1 + i * 2, 6 + i * 4 - (f ? 2 : 0)], [3 + i * 3, 4 + i * 5], [12, 15]], i % 2 ? c : tail, f === 2);
      S.ell(15, 20, 7, 4.5, c);
      S.rect(10, 22, 2, 7, darken(c, 0.2)).rect(13, 22, 2, 7, c).rect(18, 22, 2, 7, darken(c, 0.2)).rect(20.5, 22, 2, 7, c);
      S.ell(23, 14, 4.5, 4, c).poly([[26, 13], [31, 16], [26, 17]], c);
      S.poly([[20, 11], [21, 4], [23.5, 10]], c).poly([[23.5, 10], [26, 4], [26.5, 11]], c);
      S.poly([[21, 9.5], [21.5, 6], [22.8, 9.5]], '#3a1004', true);
      S.ell(16, 22, 4, 2, '#fff1d0');
      S.dot(24.5, 13, '#3a1004');
      if (f >= 1) spark(S, [[5, 28], [28, 6]], '#ffe14a');
      return S.done('#2a0a02');
    },
    imp: function (f) {
      var S = Scaled(f), c = ['#7a3a9a', '#6a2a8a', '#4a1a6a'][f];
      if (f >= 1) { S.poly([[12, 14], [2, 8], [5, 16], [3, 20], [11, 18]], '#3a1a4a'); S.poly([[20, 14], [30, 8], [27, 16], [29, 20], [21, 18]], '#3a1a4a'); }
      S.ell(16, 19, 5, 6, c);
      S.line(13, 24, 11, 29, c, 1.4).line(19, 24, 21, 29, c, 1.4);
      S.line(20, 20, 25, 25, c, 1).poly([[24, 24], [28, 26], [25, 28]], c);
      S.ell(16, 11, 5, 4.6, c);
      S.poly([[12, 9], [10, 3], [14, 7]], '#2a0a3a').poly([[20, 9], [22, 3], [18, 7]], '#2a0a3a');
      S.dot(14, 11, '#ffe14a').dot(17.5, 11, '#ffe14a');
      S.line(14, 14, 18, 14, '#2a0a3a', 0.7, true);
      S.ell(26, 12, 2, 2, '#e0b3ff', true);
      if (f === 2) { S.ell(5, 24, 1.8, 1.8, '#e0b3ff', true); S.ell(27, 4, 1.5, 1.5, '#e0b3ff', true); S.ring(16, 11, 8, 2, '#b07cff', 0.7); }
      return S.done('#0e0414');
    },
    eel: function (f) {
      var S = Scaled(f), c = ['#2a6a8a', '#1e5a8a', '#12407a'][f], belly = '#bff4ff';
      S.ell(6, 26, 5, 3, c).ell(12, 22, 5, 4, c).ell(18, 17, 5, 4.5, c).ell(23, 11, 5, 4.5, c);
      S.poly([[1, 26], [-1, 22], [-1, 30]], c);
      S.ell(12, 24, 3, 1.5, belly).ell(18, 19, 3, 1.5, belly);
      S.poly([[26, 10], [31, 9], [27, 13]], c);
      S.dot(25, 9.5, '#ffe14a');
      S.poly([[19, 7], [23, 3], [22, 8]], '#7fe8ff', true).poly([[13, 13], [16, 10], [16, 14]], '#7fe8ff', true);
      S.poly([[24, 16], [28, 18], [25, 19], [29, 23]], '#ffe14a', true);
      if (f >= 1) S.poly([[8, 20], [10, 16], [11, 20]], '#7fe8ff', true);
      if (f === 2) { S.poly([[21, 7], [20, 1], [23, 6]], '#e8e4d4').poly([[24, 6], [25, 0], [26, 7]], '#e8e4d4'); S.ring(16, 18, 15, 12, '#7fe8ff', 0.7); }
      return S.done('#04101a');
    },
    lion: function (f) {
      var S = Scaled(f), c = ['#e8b04a', '#f0c050', '#fff0a0'][f], mane = ['#c86a1a', '#ff9a2a', '#ffd36a'][f];
      S.poly([[4, 14], [1, 10], [6, 13]], c);
      S.ell(13, 20, 9, 5.5, c);
      S.rect(6, 22, 3, 8, darken(c, 0.2)).rect(10, 23, 3, 7, c).rect(16, 22, 3, 8, darken(c, 0.2)).rect(19.5, 23, 3, 7, c);
      S.ell(23, 13, 7, 7, mane);
      S.ell(25, 14, 4, 3.8, c).poly([[27, 13], [31, 15], [27, 17]], c);
      S.dot(26, 12.5, '#6a2a04');
      if (f >= 1) S.ring(23, 13, 8.5, 8.5, '#ffe7a6', 0.7);
      if (f === 2) { S.poly([[19, 5], [21, 1], [23, 4], [25, 0.5], [26, 5]], '#ffffff'); spark(S, [[3, 4], [10, 2], [30, 28]], '#fff6c8'); }
      return S.done('#2a1404');
    },
    yeti: function (f) {
      var S = Scaled(f), c = ['#d8e4f0', '#e8f0fa', '#ffffff'][f], skin = '#7fa8c8';
      S.ell(15, 17, 10, 10, c);
      S.ell(5, 18, 4, 7, c).ell(26, 18, 4, 7, c);
      S.ell(5, 25, 3.5, 3, skin).ell(27, 25, 3.5, 3, skin);
      S.rect(9, 25, 5, 6, darken(c, 0.1)).rect(17, 25, 5, 6, darken(c, 0.1));
      S.ell(17, 10, 5, 4.5, skin);
      S.dot(15.5, 9, '#0a2a4a').dot(18.5, 9, '#0a2a4a');
      S.line(15, 12.5, 19, 12.5, '#0a2a4a', 0.7, true);
      if (f >= 1) S.poly([[12, 6], [10, 0], [14, 4]], '#bff4ff').poly([[22, 6], [24, 0], [20, 4]], '#bff4ff');
      if (f === 2) { S.ring(16, 16, 15, 15, '#bff4ff', 0.7); spark(S, [[2, 4], [30, 4], [30, 30]], '#e8fbff'); }
      return S.done('#14243a');
    },
    hawk: function (f) {
      var S = Scaled(f), c = ['#c8a03a', '#e8c04a', '#fff0a0'][f], wing = ['#8a6a1a', '#c89a2a', '#ffd36a'][f];
      S.poly([[14, 16], [0, 2], [3, 10], [0, 12], [5, 18], [12, 20]], wing);
      S.poly([[18, 15], [30, 2], [28, 11], [31, 13], [24, 19]], lighten(wing, 0.1));
      S.ell(16, 19, 6, 6, c);
      S.poly([[12, 23], [8, 31], [16, 26], [20, 31], [19, 23]], wing);
      S.ell(22, 12, 4, 3.6, c);
      S.poly([[25, 11], [30, 13], [25, 14]], '#e8e4d4');
      S.dot(23, 11, '#2a7aff');
      S.poly([[5, 8], [9, 5], [8, 9], [12, 8]], '#fff6a6', true).poly([[24, 6], [27, 3], [26, 7], [29, 6]], '#fff6a6', true);
      if (f >= 1) S.poly([[19, 9], [19, 4], [21, 8]], '#fff6a6');
      if (f === 2) { S.ring(16, 17, 15.5, 14, '#fff6a6', 0.8); spark(S, [[2, 28], [30, 28], [16, 1]], '#ffffff'); }
      return S.done('#140c02');
    }
  };
  Object.keys(NEW_SP).forEach(function (id) {
    SP[id] = function () { return NEW_SP[id](0); };
    SP[id + '_1'] = function () { return NEW_SP[id](1); };
    SP[id + '_2'] = function () { return NEW_SP[id](2); };
  });

  var cache = {};
  function get(key, opts) {
    var k = key + (opts ? JSON.stringify(opts) : '');
    if (cache[k]) return cache[k];
    var P;
    if (key === 'player') P = player(opts);
    else if (M[key]) P = M[key]();
    else if (SP[key]) P = SP[key]();
    else P = M.m0_0();
    cache[k] = { url: P.url(), w: P.w, h: P.h };
    return cache[k];
  }

  function itemIcon(it) {
    var k = 'icon:' + it.slot + it.type + it.rarity;
    if (cache[k]) return cache[k];
    var P = new Pix(18, 18), bl = RARITY_BLADE[it.rarity] || '#c9d1dc', wood = '#6b4a2f';
    if (it.slot === 'weapon') {
      if (it.type === 'sword') P.line(3, 15, 15, 3, bl, 2).line(3, 11, 7, 15, '#8a7040').line(2, 16, 3, 15, wood, 2);
      else if (it.type === 'dagger') P.line(5, 13, 13, 5, bl, 2).line(4, 10, 8, 14, '#8a7040').line(2, 16, 4, 14, wood, 2);
      else if (it.type === 'axe') P.line(3, 16, 13, 4, wood, 2).poly([[10, 1], [17, 4], [15, 11], [11, 7]], bl);
      else if (it.type === 'spear') P.line(1, 17, 13, 5, wood, 1).poly([[11, 4], [17, 1], [14, 7]], bl);
      else P.line(3, 16, 12, 5, wood, 2).ell(13.5, 4, 3, 3, bl, true);
    } else {
      var ac = mix(ARMOR_BASE[it.type] || ARMOR_BASE.leather, RARITY_COLOR[it.rarity], RARITY_TINT[it.rarity] + 0.1);
      if (it.type === 'robe') P.poly([[5, 2], [13, 2], [16, 16], [2, 16]], ac).line(9, 3, 9, 15, lighten(ac, 0.4), 1, true);
      else {
        P.rect(4, 3, 10, 12, ac).ell(4, 4, 3, 2.4, ac).ell(14, 4, 3, 2.4, ac);
        if (it.type === 'plate') P.line(6, 7, 12, 7, lighten(ac, 0.45), 1, true);
        if (it.type === 'chain') for (var y = 5; y < 14; y += 2) for (var x = 5 + (y % 4 === 1 ? 1 : 0); x < 13; x += 2) P.dot(x, y, darken(ac, 0.3));
        if (it.type === 'leather') P.line(9, 3, 9, 14, darken(ac, 0.45), 1, true);
      }
    }
    P.finish();
    cache[k] = { url: P.url(), w: 18, h: 18 };
    return cache[k];
  }

  root.Sprites = { get: get, itemIcon: itemIcon, RARITY_COLOR: RARITY_COLOR, KEYS: Object.keys(M), SPIRITS: Object.keys(SP) };
})(this);
