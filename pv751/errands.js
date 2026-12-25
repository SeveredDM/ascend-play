/* v5.2 errands, reworked in v7.2: townsfolk ask for favours. One offer per person per day, up to four at a time.
   Most progress comes from things the game already counts. v7.2 adds errands that send you out into the world:
   carry something to someone in another town (travel), or go to a shrine, lore stone or nest somewhere out
   on the map and bring something back (fetch). Installs like the other modules. Original content for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i;
  var MAX_ACTIVE = 4;
  // tally: what counts; n: [min, max] needed; text: what they ask (# = number or person)
  var KINDS = [
    { k: 'wins', tally: 'wins', n: [3, 6], text: ['Something keeps scaring the carts on the road. Win # battles out there and the drivers will relax.', 'My cousin bet me you couldn\u2019t win # fights before supper. Prove him wrong?'] },
    { k: 'kills', tally: 'kills', n: [8, 15], text: ['The wilds are crawling this season. Bring down # of them for me?', 'Clear # beasts off the trails and I\u2019ll sleep easier.'] },
    { k: 'catch', tally: 'catches', n: [1, 1], text: ['I\u2019ve never seen a wild Mythos up close. Catch one and tell me what it was like?', 'Catch a wild Mythos for the town\u2019s records, would you?'] },
    { k: 'travel', n: [1, 1], text: [] },
    { k: 'quests', tally: 'quests', n: [2, 4], text: ['A hunter who keeps their own promises is a hunter I can trust. Finish # of your own quests.', 'Get # of your own tasks done today. Small things add up, believe me.'] },
    { k: 'deliver', n: [1, 1], text: ['Could you take this parcel to #? I can\u2019t leave my post.', 'Would you carry this letter to # for me? They\u2019ll know what it\u2019s about.'] },
    { k: 'bond', tally: 'bonds', n: [1, 2], text: ['Your Mythos look like they need a little attention. Spend time bonding with them # time(s)?', 'A happy partner fights better. Bond with your Mythos # time(s) for me.'] },
    { k: 'travel', n: [1, 1], text: [] },
    { k: 'travel', n: [1, 1], text: [] },
    { k: 'deliver', n: [1, 1], text: ['Could you take this parcel to #? I can\u2019t leave my post.', 'Would you carry this letter to # for me? They\u2019ll know what it\u2019s about.'] },
    { k: 'deliver', n: [1, 1], text: ['Could you take this parcel to #? I can\u2019t leave my post.', 'Would you carry this letter to # for me? They\u2019ll know what it\u2019s about.'] }
  ];
  var ITEMS = ['a wrapped parcel', 'a sealed letter', 'a jar of honey', 'a borrowed book', 'a pouch of seeds', 'a tin of tea', 'a knitted scarf', 'a bottle of plum wine', 'a carved charm'];
  var FETCH = {
    shrine: { name: 'the old shrine', items: ['a flask of shrine water', 'a candle lit at the shrine', 'a pinch of shrine ash'] },
    lore: { name: 'the lore stone', items: ['a rubbing of the lore stone', 'a copy of the stone\u2019s words', 'moss from the lore stone'] },
    nest: { name: 'the Mythos nest', items: ['a shed feather from the Mythos nest', 'a fallen scale from the Mythos nest', 'a tuft of down from the Mythos nest'] }
  };
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function st(s) { s.town = s.town || {}; s.town.err = s.town.err || {}; s.town.errDone = s.town.errDone || {}; return s.town; }
  function people(town) { var t = E.TOWNS && E.TOWNS[town]; return t ? t.people : []; }
  function active(s) { var T = st(s); return Object.keys(T.err).map(function (k) { return T.err[k]; }); }
  // v7.7: no errand sends you hunting for things on the map. One taken before then counts as done, so it can be handed in.
  function retire(s) { var T = st(s); if (T.v77) return; T.v77 = 1; Object.keys(T.err).forEach(function (k) { var e = T.err[k]; if (e.k === 'fetch') { e.got = true; delete e.tx; delete e.ty; } if (e.k === 'chest') { e.k = 'quests'; e.tally = 'quests'; e.base = -99; } }); }
  function tname(t) { return E.TOWNS && E.TOWNS[t] ? E.TOWNS[t].name : t; }
  function townOpen(s, t) { var T = E.TOWNS && E.TOWNS[t]; return !!T && (!E.landOpen || E.landOpen(s, T.land || 0)); }
  function visited(s, t) { return t === 'veyl' || !!(s.world && s.world.towns && s.world.towns[t]); }
  function dir(dx, dy) {
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return 'near';
    var a = Math.atan2(dy, dx) * 180 / Math.PI, n = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
    return n[(Math.round(a / 45) + 8) % 8];
  }
  function townPos(t) { var W = E.WORLD, tn = W && W.towns ? W.towns.filter(function (x) { return x.id === t; })[0] : null; return tn ? [tn.x + (tn.w >> 1), tn.y + (tn.h >> 1)] : null; }
  // someone in another town you have been to; family and friends first
  function travelTarget(s, town, id, h) {
    var me = E.townPerson(town, id), kin = me && me.kin ? me.kin[0].split('/') : null;
    if (kin && kin[0] !== town && townOpen(s, kin[0]) && visited(s, kin[0]) && h % 3 !== 0) { var kp = E.townPerson(kin[0], kin[1]); if (kp) return { p: kp, town: kin[0], rel: me.kin[1] }; }
    var c = [];
    Object.keys(E.TOWNS || {}).forEach(function (t) {
      if (t === town || !townOpen(s, t) || !visited(s, t)) return;
      people(t).forEach(function (p) { if (!p.wander) c.push({ p: p, town: t }); });
    });
    return c.length ? c[(h >>> 5) % c.length] : null;
  }
  // a shrine, lore stone or nest in a region you have walked, close to the giver if possible
  function fetchTarget(s, town, h) {
    var W = E.WORLD, seen = (s.world && s.world.seen) || {}, home = E.TOWNS[town], from = townPos(town);
    if (!W || !W.pois || !from) return null;
    var c = W.pois.filter(function (q) { return FETCH[q.kind] && seen[q.region] && (!E.worldRegionDef || !E.landOpen || E.landOpen(s, (E.worldRegionDef(q.region) || {}).land || 0)); });
    if (!c.length) return null;
    var mine = c.filter(function (q) { return home && q.region === home.region; });
    if (mine.length && h % 4 !== 0) c = mine;
    c.sort(function (a, b) { return (Math.abs(a.x - from[0]) + Math.abs(a.y - from[1])) - (Math.abs(b.x - from[0]) + Math.abs(b.y - from[1])); });
    c = c.slice(0, 8);
    var q = c[(h >>> 7) % c.length];
    return { q: q, dir: dir(q.x - from[0], q.y - from[1]), dist: Math.abs(q.x - from[0]) + Math.abs(q.y - from[1]) };
  }
  function offerFor(s, town, id) {
    var day = E.dayKey(), key = town + ':' + id, h = hash(day + key);
    if (h % 100 >= 62) return null; // not everyone needs a hand every day
    var K = KINDS[h % KINDS.length], ppl = people(town).filter(function (p) { return p.id !== id && !p.wander; });
    var lvl = s.player.level || 1, base = Math.round(18 + E._i.plv(s) * 1.4), xpBase = E.xpNeeded ? E.xpNeeded(lvl) : 100;
    var o = { key: key, town: town, id: id, k: K.k, tally: K.tally || null, need: 1, day: day };
    if (K.k === 'travel') {
      var tt = travelTarget(s, town, id, h);
      if (!tt) K = KINDS[(h >>> 3) % 2 ? 10 : 0];
      else {
        var item = ITEMS[(h >>> 16) % ITEMS.length], who = tt.rel ? 'my ' + tt.rel + ', ' + tt.p.name + ',' : tt.p.name;
        o.target = tt.p.id; o.targetName = tt.p.name; o.ttown = tt.town; o.item = item;
        o.text = ['Would you take ' + item + ' to ' + who + ' in ' + tname(tt.town) + '? It\u2019s a long way, I know.',
          'If your road takes you to ' + tname(tt.town) + ', could you bring ' + item + ' to ' + who + ' for me?'][(h >>> 4) % 2];
        o.cr = Math.round(base * 2); o.xp = Math.round(xpBase * 0.25);
        return o;
      }
    }
    if (K.k === 'fetch') {
      var ft = fetchTarget(s, town, h);
      if (!ft) K = KINDS[(h >>> 3) % 2 ? 0 : 1];
      else {
        var F = FETCH[ft.q.kind], it = F.items[(h >>> 9) % F.items.length], reg = E.worldRegionDef ? E.worldRegionDef(ft.q.region) : null, where = ft.dir === 'near' ? 'just outside ' + tname(town) : ft.dir + ' of ' + tname(town);
        o.item = it; o.tx = ft.q.x; o.ty = ft.q.y; o.poi = ft.q.id; o.place = F.name; o.region = reg ? reg.name : ''; o.where = where;
        o.text = ['I need ' + it + '. You\u2019ll find ' + F.name + ' ' + where + (reg && reg.id !== (E.TOWNS[town] || {}).region ? ', in ' + reg.name : '') + '. Bring it back to me?',
          'Could you fetch ' + it + ' for me? Go to ' + F.name + ' ' + where + ', then come back here.'][(h >>> 4) % 2];
        o.cr = Math.round(base * (1.5 + Math.min(1, ft.dist / 120))); o.xp = Math.round(xpBase * 0.22);
        return o;
      }
    }
    if (K.k === 'deliver' && !ppl.length) K = KINDS[0];
    o.k = K.k; o.tally = K.tally || null;
    var n = K.n[0] + ((h >>> 8) % (K.n[1] - K.n[0] + 1)), tgt = K.k === 'deliver' ? ppl[(h >>> 12) % ppl.length] : null;
    o.need = n;
    o.cr = Math.round(base * (K.k === 'deliver' ? 0.8 : 1) * (1 + (n - K.n[0]) * 0.15));
    o.xp = Math.round(xpBase * (K.k === 'quests' ? 0.2 : 0.12));
    if (tgt) { o.target = tgt.id; o.targetName = tgt.name; o.ttown = town; o.item = ITEMS[(h >>> 16) % ITEMS.length]; }
    o.text = K.text[(h >>> 4) % K.text.length].replace('#', tgt ? tgt.name : String(n));
    return o;
  }
  function carry(e) { return e.k === 'deliver' || e.k === 'travel'; }
  function progress(s, e) {
    if (carry(e)) return e.delivered ? 1 : 0;
    if (e.k === 'fetch') return e.got ? 1 : 0;
    return Math.min(e.need, I.tallyGet(s, e.tally) - (e.base || 0));
  }
  /** What a townsperson has for you: an errand you took from them, one they would like to offer, or nothing. */
  function info(s, town, id) {
    retire(s); var T = st(s), key = town + ':' + id, e = T.err[key];
    if (e) { var p = progress(s, e); return { active: e, prog: p, need: e.need, ready: p >= e.need }; }
    var o = offerFor(s, town, id);
    if (!o || T.errDone[key] === o.day) return { none: true };
    return { offer: o, full: active(s).length >= MAX_ACTIVE };
  }
  function accept(s, town, id) {
    var x = info(s, town, id); if (!x.offer) return { error: 'They don\u2019t need anything right now.' };
    if (x.full) return { error: 'You already have ' + MAX_ACTIVE + ' errands. Finish one first.' };
    var e = x.offer; e.base = e.tally ? I.tallyGet(s, e.tally) : 0; e.taken = Date.now();
    st(s).err[e.key] = e; return { ok: true, errand: e };
  }
  /** Talking to someone may finish a delivery that another person asked for. town is where they live. */
  function talkedTo(s, town, id) {
    var out = [];
    active(s).forEach(function (e) { if (carry(e) && !e.delivered && (e.ttown || e.town) === town && e.target === id) { e.delivered = true; out.push(e); } });
    return out;
  }
  /** Walking onto a place out on the map may pick up something you were sent for. */
  function stepAt(s, x, y) {
    var out = [];
    active(s).forEach(function (e) { if (e.k === 'fetch' && !e.got && e.tx === x && e.ty === y) { e.got = true; out.push(e); } });
    return out;
  }
  function turnIn(s, town, id) {
    var T = st(s), key = town + ':' + id, e = T.err[key]; if (!e) return { error: 'No errand from them.' };
    if (progress(s, e) < e.need) return { error: 'Not done yet.' };
    delete T.err[key]; T.errDone[key] = E.dayKey();
    var events = [], far = e.k === 'travel' || e.k === 'fetch';
    s.player.crystals += e.cr; I.gainXp(s, e.xp, events);
    var merit = far ? 8 : 4;
    if (s.guild) s.guild.bonus = (s.guild.bonus || 0) + merit;
    var extra = null, h = hash(key + e.day);
    if (far) { if (h % 3 === 0) { s.player.shards = (s.player.shards || 0) + 2; extra = '2 Forge Shards'; } else if (h % 3 === 1) { s.player.seals = (s.player.seals || 0) + 2; extra = '2 Binding Seals'; } else { s.player.potions = (s.player.potions || 0) + 2; extra = '2 Potions'; } }
    else if (h % 4 === 0) { s.player.potions = (s.player.potions || 0) + 1; extra = 'a Potion'; }
    else if (h % 4 === 1) { s.player.seals = (s.player.seals || 0) + 1; extra = 'a Binding Seal'; }
    I.tally(s, 'errands'); if (far) I.tally(s, 'farErrands');
    return { ok: true, errand: e, cr: e.cr, xp: e.xp, extra: extra, merit: s.guild ? merit : 0, events: events };
  }
  function drop(s, town, id) { var T = st(s), key = town + ':' + id; if (!T.err[key]) return { error: 'No errand from them.' }; delete T.err[key]; T.errDone[key] = E.dayKey(); return { ok: true }; }
  function list(s) { retire(s); return active(s).map(function (e) { var p = progress(s, e); return { e: e, prog: p, ready: p >= e.need }; }); }
  // the world map tells you when you reach the place
  var step0 = E.worldStep;
  if (step0) E.worldStep = function (s, dx, dy) {
    var r = step0.apply(this, arguments);
    if (r && r.moved && s.world) { var got = stepAt(s, s.world.x, s.world.y); if (got.length) r.fetched = got; }
    return r;
  };
  E.ERRAND_MAX = MAX_ACTIVE; E.errandInfo = info; E.errandAccept = accept; E.errandTalked = talkedTo; E.errandTurnIn = turnIn; E.errandDrop = drop; E.errandList = list; E.errandStepAt = stepAt;
  return E;
});
