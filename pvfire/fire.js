/* Ascend v9.0 "fire look": the drawn parts of the UI (iron lantern, quest flame, tier gem, element marks). */
(function (root) {
  'use strict';
  var O = 'M50 0C74 34 86 52 86 76A36 36 0 0 1 14 76C14 56 34 46 50 0z', M = 'M50 30C64 54 72 64 72 82A22 22 0 0 1 28 82C28 68 42 60 50 30z', I = 'M50 60C58 74 62 80 62 90A12 12 0 0 1 38 90C38 82 46 78 50 60z';
  function grads(k) {
    return '<linearGradient id="fo' + k + '" x2="0" y2="1"><stop offset="0" stop-color="#7E3FA8" stop-opacity=".85"/><stop offset=".2" stop-color="#B8406A"/><stop offset=".42" stop-color="#F0592A"/><stop offset="1" stop-color="#FF8A2A"/></linearGradient>' +
      '<linearGradient id="fm' + k + '" x2="0" y2="1"><stop offset="0" stop-color="#FF8A34"/><stop offset=".5" stop-color="#FFC04E"/><stop offset="1" stop-color="#FFD97A"/></linearGradient>';
  }
  function body(k) { return '<path d="' + O + '" fill="url(#fo' + k + ')"/><path d="' + M + '" fill="url(#fm' + k + ')"/><path d="' + I + '" fill="#FFF8E2"/>'; }
  var n = 0;
  /** The flame beside a quest: a cold iron outline until the quest is done, then lit. */
  function flame(on, cls) {
    if (!on) return '<svg class="fl' + (cls ? ' ' + cls : '') + '" viewBox="8 -4 84 120" aria-hidden="true"><path d="' + O + '" fill="#191517" stroke="#8C8080" stroke-width="5"/></svg>';
    var k = 'f' + (n = (n + 1) % 1000);
    return '<svg class="fl lit' + (cls ? ' ' + cls : '') + '" viewBox="8 -4 84 120" aria-hidden="true"><defs>' + grads(k) + '</defs>' + body(k) + '</svg>';
  }
  /** The big iron lantern on the Quests page. pct 0..1 = how much of tonight is done. */
  function lantern(pct) {
    pct = Math.max(0, Math.min(1, pct || 0));
    var top = 322 - 176 * pct * 0.94, sc = 0.55 + 0.45 * pct;
    return '<svg class="ln-svg" viewBox="20 6 300 392" aria-hidden="true"><defs>' + grads('L') +
      '<linearGradient id="lni" x2="1"><stop offset="0" stop-color="#161416"/><stop offset=".3" stop-color="#78716F"/><stop offset=".5" stop-color="#3F3A3A"/><stop offset="1" stop-color="#1A1818"/></linearGradient>' +
      '<linearGradient id="lnv" x2="0" y2="1"><stop offset="0" stop-color="' + (pct ? '#2B1A3D' : '#17131A') + '"/><stop offset=".55" stop-color="' + (pct ? '#5A2436' : '#1C1618') + '"/><stop offset="1" stop-color="' + (pct ? '#8A3418' : '#241A18') + '"/></linearGradient>' +
      '<linearGradient id="lnf" x2="0" y2="1"><stop offset="0" stop-color="#FF8A2E"/><stop offset=".45" stop-color="#FFB03E"/><stop offset="1" stop-color="#FFE08A"/></linearGradient>' +
      '<clipPath id="lnc"><path d="M78 136h144l14 186H64z"/></clipPath></defs><g transform="translate(20 20)">' +
      '<path d="M118 62a32 32 0 1 1 64 0" fill="none" stroke="url(#lni)" stroke-width="13"/><path d="M132 56h36v26h-36z M62 128Q78 84 150 80Q222 84 238 128z" fill="url(#lni)"/>' +
      '<path d="M78 136h144l14 186H64z" fill="url(#lnv)"/><g clip-path="url(#lnc)">' +
      (pct > 0 && pct < 1 ? '<path class="ln-fuel" d="M60 ' + (top + 8) + 'Q84 ' + (top - 6) + ' 112 ' + (top + 6) + 'T168 ' + (top + 6) + 'T240 ' + top + 'V330H60z" fill="url(#lnf)"/>' : pct >= 1 ? '<rect x="60" y="136" width="180" height="194" fill="url(#lnf)"/>' : '') + '</g>' +
      (pct > 0 ? '<g transform="translate(150 ' + (146 + 140) + ') scale(' + (1.1 * sc).toFixed(3) + ' ' + (1.2 * sc).toFixed(3) + ') translate(-50 -112)"><g class="ln-fl">' + body('L') + '</g></g>'
        : '<g transform="translate(150 286) scale(.6 .66) translate(-50 -112)"><path d="' + O + '" fill="#120F11" stroke="#6E6464" stroke-width="5"/></g>') +
      '<path d="M78 136h144l14 186H64z M122 136l-8 186 M178 136l8 186 M72 228h156" fill="none" stroke="url(#lni)" stroke-width="9"/><path d="M50 124h200v18H50z M44 318h212v20H44z M76 338h148l-14 24H90z" fill="url(#lni)"/>' +
      '<g fill="#B8AFA9"><circle cx="64" cy="133" r="4"/><circle cx="236" cy="133" r="4"/><circle cx="60" cy="328" r="5"/><circle cx="240" cy="328" r="5"/><circle cx="150" cy="328" r="5"/></g></g></svg>';
  }
  var GEM = { E: ['#F0A070', '#B8653A', '#7A3A20'], D: ['#A9B2BF', '#6A7482', '#3E4652'], C: ['#FFFFFF', '#C2CBDB', '#8791A8'], B: ['#FFE9A0', '#F2B632', '#B8791A'], A: ['#E2FFFA', '#7FDCD0', '#3F9A92'], S: ['#F0D8FF', '#B07CFF', '#6E3FC0'] };
  /** A cut stone in the quest's tier color: Copper, Iron, Silver, Gold, Platinum, Astral. */
  function gem(rank) {
    var g = GEM[rank] || GEM.E;
    return '<svg class="gem" viewBox="0 0 40 44" aria-hidden="true"><path d="M20 1L38 11V33L20 43L2 33V11z" fill="' + g[1] + '"/><path d="M20 1L38 11L20 21L2 11z" fill="' + g[0] + '"/><path d="M38 11V33L20 43V21z" fill="' + g[2] + '"/>' +
      '<path d="M20 11L29 16V27L20 32L11 27V16z" fill="' + g[1] + '"/><path d="M20 11L29 16L20 21L11 16z" fill="#fff" opacity=".75"/><path d="M29 16V27L20 32V21z" fill="' + g[2] + '" opacity=".55"/></svg>';
  }
  function embers(k) { var h = '<div class="embers" aria-hidden="true">'; for (var i = 0; i < k; i++) h += '<i></i>'; return h + '</div>'; }
  root.Fire = { flame: flame, lantern: lantern, gem: gem, embers: embers };
})(window);
