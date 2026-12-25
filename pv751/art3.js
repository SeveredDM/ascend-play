/* Ascend v3 art: glowing spirit, monster and hero sprites built from game-icons.net silhouettes (CC BY 3.0)
   with original colours, gradients, auras and evolution effects. Returns the same {url, w, h} shape as Sprites.get. */
(function (root) {
  'use strict';
  var EL = { fire: '#ff7a2a', frost: '#7fe8ff', storm: '#ffe14a', light: '#fff1a6', shadow: '#b07cff', '': '#9fb4d8' };
  var RAR = { common: '#c9d6e8', rare: '#3fb8ff', epic: '#b07cff', legendary: '#ffd36a' };
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function toHex(r) { return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function lighten(c, a) { return toHex(hex(c).map(function (v) { return v + (255 - v) * a; })); }
  function darken(c, a) { return toHex(hex(c).map(function (v) { return v * (1 - a); })); }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return toHex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  // v7.7.1: names that were never in the icon set (they drew an empty space) now map to one that is,
  // and any other unknown name falls back to a sparkle rather than nothing
  var ALIAS = { 'key': 'padlock', 'exit-door': 'medieval-gate', 'water-splash': 'heart-plus', 'sparkle': 'sparkles', 'campfire': 'moon',
    'wingfoot': 'footprint', 'ball': 'jumping-dog', 'meat': 'heart-plus', 'feather': 'flat-paw-print' };
  function paths(name, attrs) {
    var I = root.ICONS || {}, d = I[name] || I[ALIAS[name]] || (name ? I['sparkles'] : null);
    if (!d) return '';
    return d.split('|').map(function (p) { return '<path d="' + p + '" ' + attrs + '/>'; }).join('');
  }
  function url(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
  var cache = {};

  function rays(n, r0, r1, col, op, w) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, a1 = a - w, a2 = a + w;
      s += '<path d="M' + (100 + Math.cos(a1) * r0).toFixed(1) + ' ' + (100 + Math.sin(a1) * r0).toFixed(1) + ' L' + (100 + Math.cos(a) * r1).toFixed(1) + ' ' +
        (100 + Math.sin(a) * r1).toFixed(1) + ' L' + (100 + Math.cos(a2) * r0).toFixed(1) + ' ' + (100 + Math.sin(a2) * r0).toFixed(1) + 'Z" fill="' + col + '" opacity="' + op + '"/>';
    }
    return s;
  }
  function sparkle(x, y, r, col, op) {
    return '<path d="M' + x + ' ' + (y - r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + col + '" opacity="' + op + '"/>';
  }

  /** A spirit: element-coloured glowing silhouette. form 0..2 adds rings, rays and sparkles. */
  function spirit(o) {
    var key = 'sp|' + o.icon + '|' + o.el + '|' + o.form + '|' + o.rarity + '|' + (o.flip ? 1 : 0);
    if (cache[key]) return cache[key];
    var c = o.color || EL[o.el || ''] || EL[''], f = o.form || 0, leg = o.rarity === 'legendary', epic = o.rarity === 'epic';
    var hi = lighten(c, 0.7), lo = darken(c, 0.55), rim = leg ? '#ffe7a3' : lighten(c, 0.35);
    var sc = [0.27, 0.31, 0.34][f] * (leg ? 1.04 : 1);
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs>' +
      '<radialGradient id="a" cx="50%" cy="52%" r="50%"><stop offset="0" stop-color="' + c + '" stop-opacity="' + (0.42 + f * 0.1) + '"/><stop offset=".6" stop-color="' + c + '" stop-opacity="' + (0.12 + f * 0.05) + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="f" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="' + hi + '"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + lo + '"/></linearGradient>' +
      (leg ? '<linearGradient id="L" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d6"/><stop offset=".35" stop-color="#ffd36a"/><stop offset=".65" stop-color="' + c + '"/><stop offset="1" stop-color="#ff7ab8"/></linearGradient>' : '') +
      '<filter id="g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="' + (3 + f * 1.5) + '" result="b"/><feFlood flood-color="' + rim + '" flood-opacity=".95"/><feComposite in2="b" operator="in" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs>';
    s += '<ellipse cx="100" cy="182" rx="' + (44 + f * 8) + '" ry="8" fill="#000" opacity=".35"/>';
    s += '<circle cx="100" cy="100" r="' + (78 + f * 8) + '" fill="url(#a)"/>';
    if (f >= 2 || leg) s += rays(leg ? 16 : 12, 46, leg ? 98 : 92, leg ? '#ffd36a' : hi, leg ? 0.28 : 0.2, 0.07);
    if (f >= 1 || epic || leg) s += '<circle cx="100" cy="100" r="' + (70 + f * 6) + '" fill="none" stroke="' + (leg ? '#ffd36a' : rim) + '" stroke-width="' + (leg ? 2.4 : 1.6) + '" stroke-dasharray="' + (f >= 2 ? '2 5' : '10 8') + '" opacity=".6"/>';
    if (f >= 2 || leg) s += '<circle cx="100" cy="100" r="' + (58 + f * 4) + '" fill="none" stroke="' + hi + '" stroke-width="1" opacity=".35"/>';
    var g = 'translate(100 ' + (104 - f) + ') scale(' + (o.flip ? -sc : sc) + ' ' + sc + ') translate(-256 -256)';
    s += '<g transform="' + g + '" filter="url(#g)">' + paths(o.icon, 'fill="url(#' + (leg && f >= 1 ? 'L' : 'f') + ')" stroke="' + darken(c, 0.75) + '" stroke-width="7" paint-order="stroke"') + '</g>';
    var sp = [[34, 46, 6], [168, 60, 5], [158, 150, 7], [42, 140, 4], [100, 18, 5], [180, 112, 4]];
    var nsp = leg ? 6 : f === 2 ? 5 : f === 1 ? 3 : epic ? 2 : 0;
    for (var i = 0; i < nsp; i++) s += sparkle(sp[i][0], sp[i][1], sp[i][2] + (leg ? 2 : 0), leg ? '#fff6d6' : hi, 0.85);
    s += '</svg>';
    var w = 40 + f * 4;
    return (cache[key] = { url: url(s), w: w, h: w, svg: s });
  }

  /** A monster: dark silhouette with an element-coloured rim glow. Bosses get a crown of spikes. */
  function monster(o) {
    var key = 'mo|' + o.icon + '|' + o.el + '|' + (o.boss ? 1 : 0) + '|' + (o.elite ? 1 : 0) + '|' + (o.color || '');
    if (cache[key]) return cache[key];
    var c = EL[o.el || ''] || o.color || EL[''], gc = o.color || c;
    var boss = !!o.boss, elite = !!o.elite;
    var sc = boss ? 0.4 : 0.35;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs>' +
      '<linearGradient id="f" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="' + mix('#55607f', c, 0.45) + '"/><stop offset=".5" stop-color="' + mix('#252b45', c, 0.12) + '"/><stop offset="1" stop-color="#0b0d18"/></linearGradient>' +
      '<radialGradient id="a" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="' + (boss ? '#ff3b5c' : gc) + '" stop-opacity="' + (boss ? 0.4 : 0.22) + '"/><stop offset="1" stop-color="' + gc + '" stop-opacity="0"/></radialGradient>' +
      '<filter id="g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="' + (boss ? 5 : 3.5) + '" result="b"/><feFlood flood-color="' + c + '" flood-opacity="1"/><feComposite in2="b" operator="in" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs>';
    s += '<ellipse cx="100" cy="184" rx="' + (boss ? 64 : 48) + '" ry="9" fill="#000" opacity=".45"/>';
    s += '<circle cx="100" cy="104" r="' + (boss ? 92 : 74) + '" fill="url(#a)"/>';
    if (boss) s += rays(14, 52, 96, '#ff3b5c', 0.22, 0.06);
    if (elite) s += '<circle cx="100" cy="104" r="80" fill="none" stroke="#ff9a4a" stroke-width="2" stroke-dasharray="4 6" opacity=".7"/>';
    var g = 'translate(100 104) scale(' + (o.flip ? -sc : sc) + ' ' + sc + ') translate(-256 -256)';
    s += '<g transform="' + g + '" filter="url(#g)">' + paths(o.icon, 'fill="url(#f)" stroke="' + lighten(c, 0.2) + '" stroke-width="5" paint-order="stroke"') + '</g>';
    s += '</svg>';
    var w = boss ? 48 : 40;
    return (cache[key] = { url: url(s), w: w, h: w, svg: s });
  }

  /** The hero: a silhouette for the class family, lit in the class colour. */
  var HERO = { warrior: 'swordman', rogue: 'hooded-assassin', mage: 'robe', guardian: 'pikeman', ranger: 'bowman', '': 'swordwoman' };
  function hero(o) {
    var icon = HERO[o.base || ''] || HERO[''];
    var key = 'he|' + icon + '|' + o.color + '|' + (o.legacy || 0);
    if (cache[key]) return cache[key];
    var c = o.color || '#7fd4ff';
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs>' +
      '<linearGradient id="f" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="' + lighten(c, 0.85) + '"/><stop offset=".45" stop-color="' + lighten(c, 0.25) + '"/><stop offset="1" stop-color="' + darken(c, 0.6) + '"/></linearGradient>' +
      '<radialGradient id="a" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="' + c + '" stop-opacity=".35"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>' +
      '<filter id="g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/><feFlood flood-color="' + c + '"/><feComposite in2="b" operator="in" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs><ellipse cx="100" cy="184" rx="46" ry="8" fill="#000" opacity=".4"/><circle cx="100" cy="104" r="78" fill="url(#a)"/>';
    if (o.legacy) s += '<circle cx="100" cy="104" r="74" fill="none" stroke="#ffd36a" stroke-width="1.6" stroke-dasharray="3 6" opacity=".7"/>';
    s += '<g transform="translate(100 102) scale(.33) translate(-256 -256)" filter="url(#g)">' + paths(icon, 'fill="url(#f)" stroke="' + darken(c, 0.8) + '" stroke-width="6" paint-order="stroke"') + '</g></svg>';
    return (cache[key] = { url: url(s), w: 42, h: 42, svg: s });
  }

  /** An inline UI icon. */
  function icon(name, color, size, cls) {
    return '<svg class="gi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 512 512" width="' + (size || 20) + '" height="' + (size || 20) + '" aria-hidden="true">' +
      paths(name, 'fill="' + (color || 'currentColor') + '"') + '</svg>';
  }
  /** A round portrait badge for NPCs and codex entries. */
  function badge(name, color, size) {
    var c = color || '#7fd4ff';
    return '<span class="gib" style="--bc:' + c + ';width:' + size + 'px;height:' + size + 'px">' + icon(name, lighten(c, 0.35), Math.round(size * 0.66)) + '</span>';
  }

  root.Art3 = { spirit: spirit, monster: monster, hero: hero, icon: icon, badge: badge, EL: EL, RAR: RAR, lighten: lighten, darken: darken, mix: mix };
})(this);
