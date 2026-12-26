/* Original SVG art for Ascend: monsters, spirits and icons. */
(function (root) {
  'use strict';
  function glowDefs(id, c) {
    return '<defs><filter id="g' + id + '" x="-50%" y="-50%" width="200%" height="200%">' +
      '<feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<radialGradient id="r' + id + '" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="' + c + '" stop-opacity=".9"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity=".9"/></radialGradient></defs>';
  }
  var uid = 0;
  var BODIES = {
    beast: function (c) {
      return '<path d="M14 66 Q10 44 26 36 L22 20 L34 31 Q50 26 66 31 L78 20 L74 36 Q90 44 86 66 Q70 84 50 84 Q30 84 14 66Z" fill="url(#R)" stroke="' + c + '" stroke-width="2.5"/>' +
        '<path d="M36 66 L42 72 L48 66 M52 66 L58 72 L64 66" fill="none" stroke="#fff" stroke-width="2"/>';
    },
    goblin: function (c) {
      return '<path d="M30 40 L8 30 L24 50 Q22 78 50 86 Q78 78 76 50 L92 30 L70 40 Q50 22 30 40Z" fill="url(#R)" stroke="' + c + '" stroke-width="2.5"/>' +
        '<path d="M38 68 Q50 76 62 68" fill="none" stroke="#fff" stroke-width="2"/><path d="M44 70 L46 75 M56 70 L54 75" stroke="#fff" stroke-width="1.5"/>';
    },
    undead: function (c) {
      return '<path d="M26 46 Q26 16 50 16 Q74 16 74 46 Q74 60 66 64 L66 78 L34 78 L34 64 Q26 60 26 46Z" fill="url(#R)" stroke="' + c + '" stroke-width="2.5"/>' +
        '<path d="M40 70 V78 M47 70 V78 M53 70 V78 M60 70 V78" stroke="' + c + '" stroke-width="2"/><path d="M48 52 L50 58 L52 52Z" fill="' + c + '"/>';
    },
    golem: function (c) {
      return '<path d="M22 30 L78 30 L86 54 L76 84 L24 84 L14 54Z" fill="url(#R)" stroke="' + c + '" stroke-width="2.5"/>' +
        '<path d="M30 40 L44 52 M70 40 L56 60 M40 72 L60 72" stroke="' + c + '" stroke-width="2" opacity=".8"/>';
    },
    wraith: function (c) {
      return '<path d="M50 12 Q78 20 78 50 L84 88 L70 78 L62 90 L50 80 L38 90 L30 78 L16 88 L22 50 Q22 20 50 12Z" fill="url(#R)" stroke="' + c + '" stroke-width="2.5"/>';
    },
    dragon: function (c) {
      return '<path d="M50 88 Q24 80 22 54 L6 40 L26 40 L30 22 L42 34 L50 14 L58 34 L70 22 L74 40 L94 40 L78 54 Q76 80 50 88Z" fill="url(#R)" stroke="' + c + '" stroke-width="2.5"/>' +
        '<path d="M40 70 Q50 78 60 70" fill="none" stroke="#fff" stroke-width="2"/>';
    }
  };
  var EYES = {
    beast: [[38, 52], [62, 52]], goblin: [[40, 54], [60, 54]], undead: [[40, 42], [60, 42]],
    golem: [[38, 48], [62, 48]], wraith: [[40, 44], [60, 44]], dragon: [[38, 56], [62, 56]]
  };

  function monster(theme, color, boss, variant) {
    var id = ++uid;
    var c = color || '#ff5a72';
    var body = (BODIES[theme] || BODIES.beast)(c).replace(/url\(#R\)/g, 'url(#r' + id + ')');
    var eyeC = boss ? '#ff3355' : '#ffe9a8';
    var eyes = (EYES[theme] || EYES.beast).map(function (p) {
      return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + (boss ? 5 : 4) + '" ry="' + (variant ? 2.4 : 3.2) + '" fill="' + eyeC + '" filter="url(#g' + id + ')"/>';
    }).join('');
    var crown = boss ? '<path d="M34 14 L40 4 L46 12 L50 2 L54 12 L60 4 L66 14Z" fill="#ffd36a" stroke="#fff3c4" stroke-width="1" filter="url(#g' + id + ')"/>' : '';
    return '<svg viewBox="0 0 100 100">' + glowDefs(id, c) + '<g filter="url(#g' + id + ')">' + body + '</g>' + eyes + crown + '</svg>';
  }

  function spirit(color) {
    var id = ++uid;
    var c = color || '#7fd4ff';
    return '<svg viewBox="0 0 100 100">' + glowDefs(id, c) +
      '<g filter="url(#g' + id + ')"><path d="M50 8 Q70 30 66 46 Q82 42 80 62 Q76 88 50 92 Q24 88 20 62 Q18 42 34 46 Q30 30 50 8Z" fill="url(#r' + id + ')" stroke="' + c + '" stroke-width="2.5"/></g>' +
      '<path d="M38 58 L46 62 L38 64Z M62 58 L54 62 L62 64Z" fill="#fff" filter="url(#g' + id + ')"/></svg>';
  }

  var ICONS = {
    quests: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    journey: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h11l5 4v12H4z"/><path d="M8 9h7M8 13h8M8 17h5"/></svg>',
    status: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
    gates: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="12" rx="7" ry="9"/><ellipse cx="12" cy="12" rx="3" ry="5"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 3l2 2-11 11-3 1 1-3z"/><path d="M5 15l4 4M4 20l2-2"/></svg>',
    altar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l3 6-3 4-3-4z"/><path d="M5 22h14M7 22l2-8h6l2 8"/></svg>',
    system: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9l3 2-3 2M12 14h5"/></svg>'
  };

  root.Art = { monster: monster, spirit: spirit, ICONS: ICONS };
})(this);
