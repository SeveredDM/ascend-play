/* Ascend v7.8.2: fishing and places of interest out in the world.
   Fishing: make your own pole with Netta in Veyl Harbor, then master anglers in Saltmere, Port Cindral and Whaleroad
   upgrade it. Each region has its own fish, and the higher the region, the better the treasure on the line
   (rarer gear, more shards and stone). Now and then a water Mythos bites instead, and you fight it like any wild one.
   Places: fishing spots on the shore, campfires (cook your fish into a meal that helps the next fights), lookouts
   (clear the fog around you), herb patches and ore veins (a small harvest once a day). They are all visible on the
   map once you have been near them: nothing here is hidden. In towns: each town's centrepiece gives a small blessing
   once a day, and the piers of harbor towns are fishing spots too.
   Places are picked fresh for every generated map (seed), the same way on every device. Installs after world.js.
   Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks, W = E.WORLD;
  if (!W || !E.worldRegion) return E;
  var rng = I.rng;
  function hashStr(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  var CAST_COST = E.WILD_COST || 2;

  // ---------- the fish of each region: two common, one uncommon, one prized ----------
  var FISH = {
    1: ['Brook Minnow', 'Clover Perch', 'Goldfin Dace', 'Meadow King Carp'],
    2: ['Reed Pike', 'Slushgill', 'Rimefin Eel', 'Old Whitejaw'],
    3: ['Rustfin', 'Pebble Loach', 'Glassback Darter', 'Ironscale Sturgeon'],
    4: ['Ashgill', 'Charfin', 'Emberback Bass', 'Cinder Gar'],
    5: ['Tidecod', 'Bell Mackerel', 'Silver Drowner', 'Wreck Grouper'],
    6: ['Tarn Trout', 'Cliff Char', 'Thunder Grayling', 'Crownfin'],
    7: ['Oasis Tetra', 'Sandsnout', 'Mirage Koi', 'Sunscale Arowana'],
    8: ['Lampjaw', 'Gloomfin', 'Void Hatchetfish', 'Lantern Eye'],
    9: ['Reef Wrasse', 'Squall Snapper', 'Pearl Ray', 'Galefin Marlin'],
    10: ['Rootgill', 'Bog Snakehead', 'Wisp Eel', 'Mangrove Mourner'],
    11: ['Trench Hake', 'Deepscale', 'Whalebone Angler', 'Elder Coelacanth'],
    12: ['Bell Carp', 'Cloud Minnow', 'Monk\u2019s Koi', 'Mistcrest Koi'],
    13: ['Icefin', 'Glacier Char', 'Spire Pike', 'Frostcrown Sturgeon'],
    14: ['Stormdart', 'Static Eel', 'Starfall Ray', 'Thronecaller']
  };
  var FISH_SIZE = [[8, 22], [10, 30], [24, 60], [60, 160]];      // cm, by rank
  var FISH_RANK = ['common', 'common', 'uncommon', 'prized'];
  var JUNK = ['an old boot', 'a tangle of fishing line', 'a waterlogged plank', 'a rusty kettle', 'a cracked jar', 'a clump of weed'];
  var RODS = [
    null,
    { name: 'Willow Pole', who: 'Netta Brine, Veyl Harbor' },
    { name: 'Frostline Rod', who: 'Corra Vane, Saltmere', town: 'saltmere', id: 'corra', catches: 8, cr: 400 },
    { name: 'Reef Reel', who: 'Bodo Netmender, Port Cindral', town: 'cindral', id: 'bodo', catches: 25, cr: 1500, need: 'uncommon' },
    { name: 'Leviathan Line', who: 'Bryn Hookhand, Whaleroad', town: 'whaleroad', id: 'bryn', catches: 50, cr: 4000, need: 'prized' }
  ];
  var ANGLERS = { 'veyl/netta': 1, 'saltmere/corra': 2, 'cindral/bodo': 3, 'whaleroad/bryn': 4 };

  function regDef(id) { return E.worldRegionDef ? E.worldRegionDef(id) : null; }
  // loot tier of a region: 0 the first meadows and marsh, up to 4 in the Skyreach
  var TIER = { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 3, 9: 3, 10: 3, 11: 3, 12: 4, 13: 4, 14: 4 };
  function tierOf(rid) { return TIER[rid] | 0; }
  function fishSt(s) {
    var f = s.fish; if (!f || typeof f !== 'object') f = s.fish = {};
    f.rod = f.rod | 0; f.n = f.n | 0; f.fresh = f.fresh | 0; f.log = f.log || {}; f.best = f.best || {}; f.ranks = f.ranks || {};
    return f;
  }
  function outSt(s) { var o = s.outs; if (!o || typeof o !== 'object') o = s.outs = {}; o.day = o.day || {}; o.seen = o.seen || {}; return o; }

  // ---------- placing the places, once per generated map ----------
  var WALK = { '.': 1, g: 1, '=': 1, b: 1, '|': 1 };
  var placedGen = -1;
  function tileAt(x, y) { var r = W.tiles[y]; return r ? (r.charAt(x) || 'W') : 'W'; }
  function regAt(x, y) { return E.worldRegion(y, x).id; }
  function footReach() {
    var C = W.cols, R = W.rows, seen = new Uint8Array(C * R), q = new Int32Array(C * R), h = 0, t = 0, s0 = W.start.x + W.start.y * C;
    seen[s0] = 1; q[t++] = s0;
    while (h < t) {
      var i = q[h++], x = i % C, y = (i - x) / C;
      for (var d = 0; d < 4; d++) {
        var nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= C || ny >= R) continue;
        var j = nx + ny * C; if (seen[j]) continue;
        var ch = W.tiles[ny].charAt(nx);
        if (!WALK[ch]) { if (ch === 'H') { var tn = E.worldTownAt(nx, ny); if (tn && tn.exits.some(function (e) { return e.x === nx && e.y === ny; })) { seen[j] = 1; tn.exits.forEach(function (e) { var k = e.wx + e.wy * W.cols; if (!seen[k]) { seen[k] = 1; q[t++] = k; } }); } } continue; }
        seen[j] = 1; q[t++] = j;
      }
    }
    return seen;
  }
  function placeOuts() {
    if (placedGen === W.gen && W.outs) return W.outs;
    placedGen = W.gen;
    var C = W.cols, R = W.rows, seed = W.seed | 0, foot = footReach(), block = new Uint8Array(C * R), out = [];
    function blockAround(x, y, r) { for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < C && Y < R) block[X + Y * C] = 1; } }
    (W.marks || []).forEach(function (m) { blockAround(m.x, m.y, 2); });
    (W.pois || []).forEach(function (p) { if (p.kind !== 'chest' || p.fixed) blockAround(p.x, p.y, 2); });
    (W.checkpoints || []).forEach(function (c) { blockAround(c.x, c.y, 2); });
    Object.keys(W.lairs || {}).forEach(function (k) { blockAround(W.lairs[k].x, W.lairs[k].y, 2); });
    if (W.vaultSpot) blockAround(W.vaultSpot.x, W.vaultSpot.y, 2);
    blockAround(W.start.x, W.start.y, 1);
    (W.towns || []).forEach(function (t) { for (var y = t.y - 3; y < t.y + t.h + 3; y++) for (var x = t.x - 3; x < t.x + t.w + 3; x++) if (x >= 0 && y >= 0 && x < C && y < R) block[x + y * C] = 1; });
    // daily chest spots stay free for chests
    Object.keys(W.spots || {}).forEach(function (k) { var sp = W.spots[k] || []; for (var i = 0; i + 1 < sp.length; i += 2) block[sp[i] + sp[i + 1] * C] = 1; });
    var cand = {}; // region -> kind -> [idx]
    function near(x, y, chars, r) { for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { if (!dx && !dy) continue; if (chars.indexOf(tileAt(x + dx, y + dy)) >= 0) return true; } return false; }
    function open8(x, y) { for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) if (!WALK[tileAt(x + dx, y + dy)] || tileAt(x + dx, y + dy) === '|') return false; return true; }
    for (var y = 2; y < R - 2; y++) for (var x = 2; x < C - 2; x++) {
      var i = x + y * C, c = tileAt(x, y);
      if (!foot[i] || block[i] || (c !== '.' && c !== 'g')) continue;
      var rid = regAt(x, y); if (!rid) continue;
      var K = cand[rid] || (cand[rid] = { fish: [], fish2: [], camp: [], lookout: [], lookout2: [], herbs: [], ore: [], ore2: [], ore3: [] });
      var wN = '~W'.indexOf(tileAt(x + 1, y)) >= 0 || '~W'.indexOf(tileAt(x - 1, y)) >= 0 || '~W'.indexOf(tileAt(x, y + 1)) >= 0 || '~W'.indexOf(tileAt(x, y - 1)) >= 0;
      if (wN && c === '.') { K.fish.push(i); continue; }
      // grassy banks count when a region has few plain ones
      if (wN) { K.fish2.push(i); continue; }
      var dry = !near(x, y, '~W', 2), o8 = open8(x, y);
      if (c === '.' && o8 && dry) K.camp.push(i);
      // a lookout stands on high ground by rocks or ridges; on the islands, on a dry rise away from the shore
      if (o8 && dry && near(x, y, '^M', 2)) K.lookout.push(i); else if (o8 && dry && near(x, y, '#', 2)) K.lookout2.push(i);
      if (c === 'g' && !near(x, y, '^M', 1)) K.herbs.push(i);
      if (near(x, y, '^M', 1)) K.ore.push(i); else if (near(x, y, '#', 1) && dry) K.ore2.push(i); else if (dry && c === '.') K.ore3.push(i);
    }
    var used = [];
    function farEnough(i, d) { var x = i % C, y = (i - x) / C; for (var k = 0; k < used.length; k++) { var u = used[k]; if (Math.abs(u[0] - x) + Math.abs(u[1] - y) < d) return false; } return true; }
    var have = {};
    function pick(rid, kind, list, n, gap) {
      var hk = rid + kind, got = have[hk] | 0; if (got >= n) return got; if (!list.length) return got;
      var start = hashStr(seed + ':' + rid + ':' + kind) % list.length, step = 7919 % list.length || 1;
      for (var tries = 0; tries < list.length && got < n; tries++) {
        var i = list[(start + tries * step) % list.length];
        if (!farEnough(i, gap)) continue;
        var x = i % C, y = (i - x) / C;
        used.push([x, y]); out.push({ id: 'o' + rid + kind.charAt(0) + got, kind: kind, x: x, y: y, region: rid, out: 1 });
        got++;
      }
      have[hk] = got;
      return got;
    }
    Object.keys(cand).map(Number).sort(function (a, b) { return a - b; }).forEach(function (rid) {
      var K = cand[rid];
      if (pick(rid, 'fish', K.fish, 3, 22) < 3 && pick(rid, 'fish', K.fish, 3, 10) < 3) pick(rid, 'fish', K.fish2, 3, 10);
      pick(rid, 'camp', K.camp, 1, 18) || pick(rid, 'camp', K.camp, 1, 8) || pick(rid, 'camp', K.herbs, 1, 6);
      pick(rid, 'lookout', K.lookout, 1, 18) || pick(rid, 'lookout', K.lookout2, 1, 18) || pick(rid, 'lookout', K.lookout.concat(K.lookout2), 1, 8) || pick(rid, 'lookout', K.camp, 1, 12) || pick(rid, 'lookout', K.camp.concat(K.herbs), 1, 4);
      pick(rid, 'herbs', K.herbs, 1, 18) || pick(rid, 'herbs', K.herbs, 1, 8) || pick(rid, 'herbs', K.camp.concat(K.ore3), 1, 4);
      pick(rid, 'ore', K.ore, 1, 18) || pick(rid, 'ore', K.ore2, 1, 18) || pick(rid, 'ore', K.ore3, 1, 18) || pick(rid, 'ore', K.ore.concat(K.ore2, K.ore3), 1, 8);
    });
    W.outs = out; W._outIdx = {};
    out.forEach(function (o) { W._outIdx[o.x + ',' + o.y] = o; });
    return out;
  }
  function outAt(x, y) { placeOuts(); return W._outIdx[x + ',' + y] || null; }
  var mark0 = E.worldMark;
  E.worldMark = function (x, y) { return mark0(x, y) || outAt(x, y); };
  // v7.8.2: places on the map are used from the tile beside them: walking into one stops you there, facing it
  var step0 = E.worldStep;
  E.worldStep = function (s, dx, dy, passing) {
    var w = E.worldEnsure(s), o = !passing && Math.abs(dx) + Math.abs(dy) === 1 ? outAt(w.x + dx, w.y + dy) : null;
    if (o && !mark0(w.x, w.y)) return { moved: false, faced: o };
    return step0(s, dx, dy);
  };
  /** The place beside the hero: the one they face first, then any next to them. */
  function outBeside(s, face) {
    var w = E.worldEnsure(s), D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, f = D[face] || D.down;
    var o = outAt(w.x + f[0], w.y + f[1]); if (o) return { out: o, dir: face };
    for (var k in D) { o = outAt(w.x + D[k][0], w.y + D[k][1]); if (o) return { out: o, dir: k }; }
    return null;
  }
  E.outBeside = outBeside;

  // ---------- fishing ----------
  function regionLv(s, rid) { var r = regDef(rid), L = I.plv(s); if (!r || !r.lvl) return L; return Math.max(r.lvl[0], Math.min(r.lvl[1], L)); }
  function luckOf(s) { var f = fishSt(s); return Math.max(0, f.rod - 1) + (f.luckDay === I.dayKey() ? 1 : 0); }
  /** Chances for one cast, in percent: junk, fish (common, uncommon, prized), treasure, Mythos bite. */
  function odds(rod, rid, luck) {
    luck = luck === undefined ? Math.max(0, (rod | 0) - 1) : luck;
    var t = tierOf(rid);
    var bite = 9 + luck, junk = Math.max(3, 16 - 4 * luck), treasure = 6 + 3 * luck + t;
    var fish = 100 - bite - junk - treasure;
    var prized = Math.round(fish * (0.03 + 0.015 * luck) * 10) / 10, unc = Math.round(fish * (0.17 + 0.03 * luck) * 10) / 10;
    return { junk: junk, common: Math.round((fish - prized - unc) * 10) / 10, uncommon: unc, prized: prized, treasure: treasure, bite: bite, tier: t };
  }
  function treasureTable(t) {
    // weights; higher regions pay out rarer gear and more shards and stone
    return [
      { k: 'crystals', w: 30 }, { k: 'potions', w: 16 }, { k: 'seals', w: 13 }, { k: 'shards', w: 14 },
      { k: 'gear', w: 17 + t * 2 }, { k: 'stone', w: t >= 1 ? 8 + t : 0 }, { k: 'tonics', w: 6 }
    ];
  }
  function gearRarity(t) {
    var r = rng();
    if (t <= 0) return r < 0.85 ? 'rare' : 'epic';
    if (t === 1) return r < 0.6 ? 'rare' : 'epic';
    if (t === 2) return r < 0.3 ? 'rare' : r < 0.94 ? 'epic' : 'legendary';
    if (t === 3) return r < 0.8 ? 'epic' : 'legendary';
    return r < 0.65 ? 'epic' : 'legendary';
  }
  function pickW(list) { var tot = 0; list.forEach(function (x) { tot += x.w; }); var r = rng() * tot; for (var i = 0; i < list.length; i++) { r -= list[i].w; if (r <= 0) return list[i]; } return list[0]; }
  function waterPool(s, rid) {
    var reg = E.worldRegion(s.world.y, s.world.x);
    if (reg.id !== rid) { var t = (W.towns || []).filter(function (x) { return regDef(rid) && x.id === regDef(rid).hub; })[0]; if (t) reg = E.worldRegion(t.exits[0].wy, t.exits[0].wx); }
    var pool = E.wildPool ? E.wildPool(s, reg) : [];
    var wet = pool.filter(function (a) { return a.el === 'water'; });
    if (!wet.length) wet = pool.filter(function (a) { return a.el === 'frost' || a.el === 'storm'; });
    return { reg: reg, pool: wet };
  }
  /** One cast. where = { region } (a spot on the map or a town pier). */
  function cast(s, where) {
    var f = fishSt(s), p = s.player, rid = where.region;
    if (!f.rod) return { error: 'You need a fishing pole. Netta Brine in Veyl Harbor can help you make one.' };
    if (p.energy < CAST_COST) return { error: 'Too tired to fish. Finish quests for energy.' };
    var luck = luckOf(s), o = odds(f.rod, rid, luck), r = rng() * 100, L = regionLv(s, rid), ev = [], out = { events: ev, region: rid, tier: o.tier };
    // rewards follow the region's level; a hero above it gets only a small rise (1% a level, 20% at most), so the first pond is never worth farming
    var over = Math.max(0, I.plv(s) - L), rise = 1 + Math.min(0.2, over * 0.01);
    var wcr = (6 + L * 1.6) * rise, wxp = (8 + L * 1.8) * rise;
    // a water Mythos bites: it is a wild fight like any other (the fight takes the energy)
    if (r < o.bite) {
      var wp = waterPool(s, rid);
      if (wp.pool.length) {
        var a = wp.pool[Math.floor(rng() * wp.pool.length)];
        f.bites = (f.bites | 0) + 1;
        out.kind = 'bite'; out.encounter = { kind: 'spirit', id: a.id, region: wp.reg.id, zid: wp.reg.zid };
        return out;
      }
    }
    // no water Mythos here: the bite is just a fish after all
    if (r < o.bite) r = o.bite + o.junk + o.treasure + rng() * (o.common + o.uncommon + o.prized);
    p.energy -= CAST_COST;
    r -= o.bite;
    var c = I.questCharge ? I.questCharge(s) : { rewardPct: 0 }, boost = 1 + (c.rewardPct || 0) / 100;
    if (r < o.junk) {
      out.kind = 'junk'; out.what = JUNK[Math.floor(rng() * JUNK.length)]; out.cr = 1 + Math.floor(rng() * 3); p.crystals += out.cr;
      I.tally(s, 'fishJunk');
      return out;
    }
    r -= o.junk;
    if (r < o.treasure) {
      var tt = pickW(treasureTable(o.tier)), g = E.GATES[(regDef(rid) || {}).gate] || E.GATES[0];
      out.kind = 'treasure'; out.t = tt.k;
      if (tt.k === 'crystals') { out.cr = Math.round(wcr * (2.5 + rng() * 1.5) * boost); p.crystals += out.cr; out.what = 'a sunken coin purse'; }
      else if (tt.k === 'potions') { out.n = 2; p.potions = (p.potions || 0) + 2; out.what = 'two sealed Health Potions'; }
      else if (tt.k === 'tonics') { out.n = 1; p.tonics = (p.tonics || 0) + 1; out.what = 'a Cleansing Tonic in a corked bottle'; }
      else if (tt.k === 'seals') { out.n = 1 + (rng() < 0.35 ? 1 : 0); p.seals = (p.seals || 0) + out.n; out.what = out.n > 1 ? 'two Binding Seals' : 'a Binding Seal'; }
      else if (tt.k === 'shards') { out.n = 2 + o.tier + Math.floor(rng() * 2); p.shards = (p.shards || 0) + out.n; out.what = out.n + ' Forge Shards'; }
      else if (tt.k === 'stone') { out.n = 1 + Math.floor(o.tier / 2); if (E.houseInfo && s.guild) { p.stone = (p.stone | 0) + out.n; I.tally(s, 'stone', out.n); out.what = out.n + ' Gate Stone'; } else { out.t = 'shards'; out.n += 2; p.shards = (p.shards || 0) + out.n; out.what = out.n + ' Forge Shards'; } }
      else {
        var it = I.makeItem(s, g.rank, gearRarity(o.tier));
        if (it && I.addItem(s, it)) { out.item = it; out.what = it.name; }
        else { out.bagFull = true; out.cr = Math.round(wcr * 2); p.crystals += out.cr; out.what = 'a sunken chest (your bag was full, so you sold the gear)'; }
      }
      f.treasure = (f.treasure | 0) + 1; I.tally(s, 'fishTreasure');
      I.logMsg(s, 'Fished up ' + out.what + ' in ' + (regDef(rid) || {}).name + '.');
      return out;
    }
    r -= o.treasure;
    var rank = r < o.prized ? 3 : r < o.prized + o.uncommon ? 2 : rng() < 0.5 ? 1 : 0;
    var names = FISH[rid] || FISH[1], name = names[rank], sz = FISH_SIZE[rank], cm = Math.round(sz[0] + (sz[1] - sz[0]) * Math.pow(rng(), 1.6));
    var mult = [0.74, 0.74, 1.4, 3.0][rank], xm = [0.6, 0.6, 1, 2][rank];
    out.kind = 'fish'; out.name = name; out.rank = FISH_RANK[rank]; out.cm = cm;
    out.cr = Math.round(wcr * mult * boost); out.xp = Math.round(wxp * xm * boost);
    p.crystals += out.cr; I.gainXp(s, out.xp, ev);
    f.n += 1; f.log[name] = (f.log[name] | 0) + 1; f.ranks[FISH_RANK[rank]] = (f.ranks[FISH_RANK[rank]] | 0) + 1;
    out.first = f.log[name] === 1; out.best = !f.best[name] || cm > f.best[name]; if (out.best) f.best[name] = cm;
    if (f.fresh < 9) { f.fresh += 1; out.fresh = true; }
    I.tally(s, 'fish');
    return out;
  }
  function fishTotal() { var n = 0; Object.keys(FISH).forEach(function (k) { n += FISH[k].length; }); return n; }

  // ---------- the anglers ----------
  function anglerInfo(s, town, id) {
    var k = ANGLERS[town + '/' + id]; if (!k) return null;
    var f = fishSt(s), out = { rodTier: k, rod: RODS[k], have: f.rod >= k };
    if (k === 1) {
      var q = f.pole;
      if (f.rod >= 1) { out.state = 'done'; out.text = 'Netta checks your knots. \u201CHolding up? Good. The fish here bite best near reeds.\u201D'; return out; }
      if (!q) { out.state = 'offer'; out.text = '\u201CYou\u2019ve no pole? Then we\u2019ll make one. Bring me a willow switch from the herb patch in Burrow Meadows, and win three fights out there: the wild packs drop bone you can carve into hooks. I\u2019ll do the line.\u201D'; return out; }
      var wins = (I.tallyGet ? I.tallyGet(s, 'wins') : 0) - (q.wins0 | 0);
      out.state = 'active'; out.willow = !!q.willow; out.wins = Math.min(3, Math.max(0, wins)); out.ready = out.willow && out.wins >= 3;
      out.text = out.ready ? '\u201CWillow and bone, just what I asked. Sit, I\u2019ll show you the knot.\u201D' : '\u201CA willow switch from the herb patch in Burrow Meadows, and three wins out in the wild for hook bone.\u201D';
      return out;
    }
    var R = RODS[k];
    if (f.rod >= k) { out.state = 'done'; out.text = 'They tap your ' + R.name + '. \u201CLook after it. It\u2019ll look after you.\u201D'; return out; }
    out.need = { catches: R.catches, cr: R.cr, rod: k - 1, rank: R.need || null };
    out.has = { catches: f.n, cr: s.player.crystals, rod: f.rod, rank: R.need ? (f.ranks[R.need] | 0) + (R.need === 'uncommon' ? (f.ranks.prized | 0) : 0) : 1 };
    out.state = f.rod < k - 1 ? 'early' : 'offer';
    out.ready = out.state === 'offer' && f.n >= R.catches && s.player.crystals >= R.cr && out.has.rank > 0;
    out.text = out.state === 'early' ? '\u201CCome back with a better rod than that and I\u2019ll make it great. Start with the anglers closer to home.\u201D' :
      '\u201CI can rebuild that into a ' + R.name + '. Land ' + R.catches + ' fish in all' + (R.need ? ', at least one of them ' + (R.need === 'prized' ? 'a prized catch' : 'uncommon or better') : '') + ', and bring ' + R.cr.toLocaleString() + ' crystals for the parts.\u201D';
    return out;
  }
  function anglerAct(s, town, id) {
    var a = anglerInfo(s, town, id); if (!a) return { error: 'Nothing to do here.' };
    var f = fishSt(s);
    if (a.rodTier === 1) {
      if (a.state === 'offer') {
        f.pole = { wins0: I.tallyGet ? I.tallyGet(s, 'wins') : 0, willow: false };
        // the herb patch Netta means is shown on your map straight away
        var hp = placeOuts().filter(function (o) { return o.kind === 'herbs' && o.region === 1; })[0], w = s.world;
        if (hp && w && E.worldReveal) { var ox = w.x, oy = w.y; w.x = hp.x; w.y = hp.y; E.worldReveal(s, 4); w.x = ox; w.y = oy; }
        return { ok: true, started: true };
      }
      if (a.state === 'active' && a.ready) { f.rod = 1; delete f.pole; I.tally(s, 'rods'); I.logMsg(s, 'Netta helped you make a Willow Pole.'); return { ok: true, rod: RODS[1] }; }
      return { error: 'Not yet.' };
    }
    if (!a.ready) return { error: a.state === 'early' ? 'You need the earlier rod first.' : 'Not ready yet.' };
    s.player.crystals -= a.need.cr; f.rod = a.rodTier; I.tally(s, 'rods');
    I.logMsg(s, 'Your rod became a ' + a.rod.name + '.');
    return { ok: true, rod: a.rod };
  }

  // ---------- places on the map ----------
  var OUT_NAMES = { fish: 'Fishing spot', camp: 'Campfire', lookout: 'Lookout', herbs: 'Herb patch', ore: 'Ore vein' };
  function outInfo(s, o) {
    var st = outSt(s), f = fishSt(s), dk = I.dayKey(), r = regDef(o.region) || {}, t = tierOf(o.region), out = { o: o, kind: o.kind, name: OUT_NAMES[o.kind], region: r, tier: t };
    if (o.kind === 'fish') {
      out.can = f.rod > 0; out.done = false;
      out.desc = f.rod ? 'Cast a line here. ' + (FISH[o.region] || FISH[1]).slice(0, 3).join(', ') + ' and more swim in ' + r.name + '.' : 'Fish gather by this shore. You need a pole first: Netta Brine in Veyl Harbor helps you make one.';
    } else if (o.kind === 'camp') {
      var meal = f.meal && f.meal.n > 0;
      out.cook = f.fresh > 0 && !meal; out.rest = st.day[o.id] !== dk; out.done = !out.cook && !out.rest;
      out.desc = meal ? 'Your last meal still warms you (' + f.meal.n + ' fights left).' : f.fresh ? 'Cook ' + Math.min(3, f.fresh) + ' fresh fish into a meal: more XP and crystals from your next 8 wild fights.' : 'Bring fresh fish to cook a meal here.';
      if (out.rest) out.desc += ' You can also rest by the fire once a day.';
    } else if (o.kind === 'lookout') {
      out.done = !!st.seen[o.id];
      out.desc = out.done ? 'You can see a long way from up here.' : 'Climb up for a look over ' + r.name + '. It clears the fog around you.';
    } else if (o.kind === 'herbs') {
      out.done = st.day[o.id] === dk && !(f.pole && !f.pole.willow && o.region === 1);
      out.desc = f.pole && !f.pole.willow && o.region === 1 ? 'Willow grows here. Cut a switch for Netta\u2019s pole.' : out.done ? 'Picked clean. It grows back tomorrow.' : 'Healing herbs grow here. Pick some once a day.';
    } else if (o.kind === 'ore') {
      out.done = st.day[o.id] === dk;
      out.desc = out.done ? 'You took what you could. More shows tomorrow.' : 'Ore glints in the rock. Chip some out once a day for Forge Shards.';
    }
    return out;
  }
  function useOut(s, o, how) {
    var info = outInfo(s, o), st = outSt(s), f = fishSt(s), p = s.player, dk = I.dayKey(), L = I.plv(s), ev = [], r = { kind: o.kind, events: ev };
    if (o.kind === 'fish') { var c = cast(s, { region: o.region }); c.spot = o.id; return c; }
    if (o.kind === 'camp') {
      if (how !== 'rest' && info.cook) {
        var n = Math.min(3, f.fresh); f.fresh -= n; f.meal = { n: 8, pct: 5 * n }; r.cooked = n; r.pct = 5 * n; I.tally(s, 'meals');
        return r;
      }
      if (!info.rest) return { error: info.cook ? 'Cook first, or come back tomorrow to rest.' : 'You have rested here today. Bring fish to cook.' };
      st.day[o.id] = dk; p.potions = (p.potions || 0) + 1; r.rest = true; r.potions = 1; return r;
    }
    if (o.kind === 'lookout') {
      if (E.worldReveal) E.worldReveal(s, 18);
      if (!st.seen[o.id]) { st.seen[o.id] = 1; r.xp = 20 + Math.round(regionLv(s, o.region) * 2); I.gainXp(s, r.xp, ev); I.tally(s, 'lookouts'); r.first = true; }
      return r;
    }
    if (o.kind === 'herbs') {
      if (f.pole && !f.pole.willow && o.region === 1) { f.pole.willow = true; r.willow = true; if (st.day[o.id] === dk) return r; }
      if (st.day[o.id] === dk) return { error: 'Picked clean. It grows back tomorrow.' };
      st.day[o.id] = dk; r.potions = info.tier >= 2 ? 2 : 1; r.tonics = info.tier >= 1 ? 1 : 0;
      p.potions = (p.potions || 0) + r.potions; p.tonics = (p.tonics || 0) + r.tonics; I.tally(s, 'herbs');
      return r;
    }
    if (o.kind === 'ore') {
      if (st.day[o.id] === dk) return { error: 'You took what you could. More shows tomorrow.' };
      st.day[o.id] = dk; r.shards = 2 + info.tier; p.shards = (p.shards || 0) + r.shards;
      if (info.tier >= 2 && s.guild) { r.stone = 1; p.stone = (p.stone | 0) + 1; I.tally(s, 'stone', 1); }
      I.tally(s, 'ore');
      return r;
    }
    return { error: 'Nothing here.' };
  }
  // a cooked meal adds to the next wild fights
  var finish0 = hooks.finishWild;
  if (finish0) hooks.finishWild = function (s, b) {
    var r = finish0(s, b), f = s.fish;
    if (r && f && f.meal && f.meal.n > 0) {
      var k = f.meal.pct / 100, xc = Math.round((r.cr || 0) * k), xx = Math.round((r.xp || 0) * k);
      s.player.crystals += xc; if (xx) I.gainXp(s, xx, r.events || (r.events = []));
      r.cr = (r.cr || 0) + xc; r.xp = (r.xp || 0) + xx; r.meal = { pct: f.meal.pct, left: f.meal.n - 1 };
      f.meal.n -= 1; if (f.meal.n <= 0) delete f.meal;
    }
    return r;
  };

  // ---------- town places: each town's centrepiece gives a small blessing once a day ----------
  var CENTRES = {
    veyl: { name: 'The Harbor Lantern', verb: 'Trim the wick', give: 'luck', line: 'The great lantern burns brighter. The fish will be curious tonight.' },
    hollowfen: { name: 'The Mossy Well', verb: 'Draw water', give: 'potions', line: 'The water is cold and clear. You fill two flasks.' },
    cinderford: { name: 'The Great Anvil', verb: 'Strike the anvil', give: 'shards', line: 'The anvil rings, and a few flakes of good metal fall loose.' },
    ashkeep: { name: 'The Ember Obelisk', verb: 'Touch the stone', give: 'xp', line: 'Heat runs up your arm. You remember old fights more clearly.' },
    saltmere: { name: 'The Old Anchor', verb: 'Coil the rope', give: 'luck', line: 'Sailors say a neat coil brings a full net.' },
    highwatch: { name: 'The Beacon Totem', verb: 'Feed the beacon', give: 'seal', line: 'The beacon flares. Someone left a Binding Seal in the offering bowl for travellers.' },
    miragewell: { name: 'The Oasis Well', verb: 'Drink', give: 'tonic', line: 'Sweet water under the canopy. You feel steady again.' },
    lastlamp: { name: 'The Last Lamp', verb: 'Light a violet flame', give: 'xp', line: 'Three violet lights, and for a moment the dark feels further away.' },
    mangrove: { name: 'The Heart-Tree', verb: 'Rest a hand on the bark', give: 'potions', line: 'The old tree hums. Sap beads into two flasks.' },
    whaleroad: { name: 'The Whale Ribs', verb: 'Walk under the ribs', give: 'luck', line: 'Every angler here walks under the ribs before a cast.' },
    whitestair: { name: 'The Ice Crystal', verb: 'Breathe on the crystal', give: 'shards', line: 'Frost blooms and flakes away into hard, bright shards.' },
    stormwatch: { name: 'The Lightning Mast', verb: 'Touch the coil', give: 'stone', line: 'A spark jumps to your hand. The copper coil sheds a chip of charged stone.' },
    aerie: { name: 'The Wind Shrine', verb: 'Tie a prayer banner', give: 'xp', line: 'The vane turns toward you. The wind carries your banner high.' }
  };
  function centreInfo(s, tid) {
    var c = CENTRES[tid]; if (!c) return null;
    var st = outSt(s), k = 'c:' + tid;
    return { tid: tid, name: c.name, verb: c.verb, give: c.give, done: st.day[k] === I.dayKey(),
      desc: { luck: 'Better catches for the rest of today.', potions: 'Two Health Potions.', shards: 'A few Forge Shards.', xp: 'A little hero XP.', seal: 'A Binding Seal.', tonic: 'A Cleansing Tonic and a Potion.', stone: 'Gate Stone (Forge Shards before you join the guild).' }[c.give] };
  }
  function centreUse(s, tid) {
    var ci = centreInfo(s, tid); if (!ci) return { error: 'Nothing here.' };
    if (ci.done) return { error: 'You have done that today. Come back tomorrow.' };
    var st = outSt(s), p = s.player, L = regionLv(s, townRegion(tid)), r = { name: ci.name, line: CENTRES[tid].line, events: [] };
    st.day['c:' + tid] = I.dayKey();
    if (ci.give === 'luck') { fishSt(s).luckDay = I.dayKey(); r.luck = true; }
    else if (ci.give === 'potions') { p.potions = (p.potions || 0) + 2; r.got = '+2 Health Potions'; }
    else if (ci.give === 'shards') { var n = 3 + Math.floor(L / 40); p.shards = (p.shards || 0) + n; r.got = '+' + n + ' Forge Shards'; }
    else if (ci.give === 'xp') { var xp = 15 + L * 2; I.gainXp(s, xp, r.events); r.got = '+' + xp + ' XP'; }
    else if (ci.give === 'seal') { p.seals = (p.seals || 0) + 1; r.got = '+1 Binding Seal'; }
    else if (ci.give === 'tonic') { p.tonics = (p.tonics || 0) + 1; p.potions = (p.potions || 0) + 1; r.got = '+1 Cleansing Tonic, +1 Health Potion'; }
    else if (ci.give === 'stone') { if (s.guild) { p.stone = (p.stone | 0) + 2; I.tally(s, 'stone', 2); r.got = '+2 Gate Stone'; } else { p.shards = (p.shards || 0) + 3; r.got = '+3 Forge Shards'; } }
    if (r.luck) r.got = 'Lucky catches for the rest of today';
    I.tally(s, 'townBlessings');
    return r;
  }
  // which region a town's pier fishes in
  function townRegion(tid) { var t = E.worldTownById ? E.worldTownById(tid) : null; return t ? t.region || ((W.regions || []).filter(function (r) { return r.hub === tid; })[0] || {}).id || 1 : 1; }

  function fishInfo(s) {
    var f = fishSt(s), names = [];
    Object.keys(FISH).forEach(function (k) { FISH[k].forEach(function (nm, i) { names.push({ name: nm, region: +k, rank: FISH_RANK[i], n: f.log[nm] | 0, best: f.best[nm] | 0 }); }); });
    return { rod: f.rod, rodName: f.rod ? RODS[f.rod].name : null, next: RODS[f.rod + 1] || null, n: f.n, fresh: f.fresh, meal: f.meal || null, luck: luckOf(s), lucky: f.luckDay === I.dayKey(),
      kinds: names.filter(function (x) { return x.n; }).length, total: names.length, log: names, pole: f.pole || null };
  }

  E.FISH = FISH; E.RODS = RODS; E.FISH_CAST_COST = CAST_COST; E.OUT_NAMES = OUT_NAMES;
  E.outsPlace = placeOuts; E.outAt = outAt; E.outInfo = outInfo; E.useOut = useOut;
  E.fishCast = cast; E.fishOdds = odds; E.fishInfo = fishInfo; E.fishTreasureTable = treasureTable; E.fishTier = tierOf;
  E.anglerInfo = anglerInfo; E.anglerAct = anglerAct; E.townCentre = centreInfo; E.townCentreUse = centreUse; E.townRegion = townRegion;
  return E;
});
