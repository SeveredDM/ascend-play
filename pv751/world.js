/* Ascend v3.6: the world map, wild encounters, catching spirits with Binding Seals, and spirit essence tiers.
   Factory like classes.js: require('world.js')(Engine) in Node, or loaded after engine.js in the app.
   Map data comes from map.js (window.WORLD), written by tools/map_painter.py. Original game design for Ascend. */
(function (root) {
  'use strict';
  function install(E, W) {
    var I = E._i, hooks = E.hooks;
    W = W || root.WORLD;
    if (!W) return E;
    var rng = I.rng;
    // v7.0: one connected world. Every land is part of the same map now: the Shattered Isles lie past a ferry
    // and the Skyreach above a sky lift, and both open the way the lands always did (clear every Gate before them).
    W.land = 0;
    W.zones = W.zones || []; W.towns = W.towns || []; W.checkpoints = W.checkpoints || []; W.lairs = W.lairs || {}; W.spots = W.spots || {}; W.gateSites = W.gateSites || {};
    var REGION = {}; W.regions.forEach(function (r) { REGION[r.id] = r; });
    // v7.8: tall grass patches get natural, winding outlines instead of straight-edged blocks. Only '.' and 'g'
    // swap (both are walkable), never on a place, a checkpoint or inside a town, and the same way on every device.
    if (!W._gshaped && W.tiles && W.tiles.length) {
      W._gshaped = true;
      var gh = function (x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      var gn = function (x, y, c) {
        var gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var a = gh(gx, gy), b = gh(gx + 1, gy), cc = gh(gx, gy + 1), d = gh(gx + 1, gy + 1);
        return a + (b - a) * fx + (cc + (d - cc) * fx - a - (b - a) * fx) * fy;
      };
      var keep = {};
      (W.marks || []).forEach(function (m) { keep[m.x + ',' + m.y] = 1; });
      (W.checkpoints || []).forEach(function (c) { keep[c.x + ',' + c.y] = 1; });
      var inTownG = function (x, y) { for (var i = 0; i < W.towns.length; i++) { var t = W.towns[i]; if (x >= t.x - 1 && y >= t.y - 1 && x <= t.x + t.w && y <= t.y + t.h) return true; } return false; };
      var src = W.tiles.slice(), H = src.length, out = [];
      for (var y = 0; y < H; y++) {
        var row = src[y], chars = row.split(''), changed = false;
        for (var x = 0; x < row.length; x++) {
          var c0 = row.charAt(x); if (c0 !== '.' && c0 !== 'g') continue;
          var g = 0, tot = 0, mixed = false;
          for (var dy = -2; dy <= 2; dy++) { var r2 = src[y + dy]; if (!r2) continue; for (var dx = -2; dx <= 2; dx++) { var c2 = r2.charAt(x + dx); if (c2 !== '.' && c2 !== 'g') continue; var wgt = 3 - Math.max(Math.abs(dx), Math.abs(dy)); tot += wgt; if (c2 === 'g') g += wgt; if (c2 !== c0) mixed = true; } }
          if (!mixed || keep[x + ',' + y] || inTownG(x, y)) continue;
          var sc = g / tot + (gn(x, y, 4) - 0.5) * 0.9 + (gh(x * 7, y * 3) - 0.5) * 0.2, nc = sc > 0.5 ? 'g' : '.';
          if (nc !== c0) { chars[x] = nc; changed = true; }
        }
        out.push(changed ? chars.join('') : row);
      }
      W.tiles = out;
    }
    // v7.8.1: the hand-made map is kept as the base every seed grows from (seed 0 = the hand-made map itself)
    if (!W._base) { W._base = W.tiles; W._baseReg = W.reg; W._baseSpots = W.spots; W._baseGates = W.gateSites; W.seed = 0; W.gen = 0; }
    // legends' lairs are places on the map too
    Object.keys(W.lairs).forEach(function (id) { var L = W.lairs[id]; if (!W.marks.some(function (m) { return m.kind === 'lair' && m.hunt === id; })) W.marks.push({ kind: 'lair', hunt: id, x: L.x, y: L.y, region: L.region }); });
    function landMap() { return W; }
    function syncLand(s) { if (s && s.lands) s.lands.cur = 0; }
    function zoneObj(zid) {
      var z = W.zones[zid]; if (!z) return W.regions[1] || W.regions[0];
      if (z._o) return z._o;
      var r = REGION[z.id] || {};
      z._o = { id: z.id, zid: z.zid, name: z.name, region: r.name, lvl: z.lvl, biome: z.biome, els: z.els, gate: r.gate, gates: r.gates, land: z.land || 0, hub: r.hub };
      return z._o;
    }
    function regionAt(y, x) {
      var row = W.reg && W.reg[y], ch = row ? row.charAt(x === undefined ? 0 : x) : '';
      if (!ch) return zoneObj(0);
      return zoneObj(ch.charCodeAt(0) - 65);
    }
    function regionLand(rid) { var r = REGION[rid]; return r ? r.land || 0 : 0; }
    function hubOfLand(k) { for (var i = 0; i < W.regions.length; i++) if (W.regions[i].id && (W.regions[i].land || 0) === k) return W.regions[i]; return W.regions[1]; }
    function townById(id) { for (var i = 0; i < W.towns.length; i++) if (W.towns[i].id === id) return W.towns[i]; return null; }
    function townAt(x, y) { for (var i = 0; i < W.towns.length; i++) { var t = W.towns[i]; if (x >= t.x && y >= t.y && x < t.x + t.w && y < t.y + t.h) return t; } return null; }
    function townDoor(t, k) { var e = t.exits[k || 0]; return { x: e.wx, y: e.wy }; }
    function cpAt(x, y) { for (var i = 0; i < W.checkpoints.length; i++) { var c = W.checkpoints[i]; if (c.x === x && c.y === y) return c; } return null; }
    function travel(s, k) {
      k = +k || 0;
      if (!E.LANDS || !E.LANDS[k]) return { error: 'No such land.' };
      if (s.dungeon) return { error: 'Finish or leave the Gate you are in first.' };
      if (E.landOpen && !E.landOpen(s, k)) return { error: 'Clear every Gate of ' + E.LANDS[k - 1].name + ' first.' };
      var w = ensure(s), r = hubOfLand(k), t = townById(r.hub); if (!t) return { error: 'No town there yet.' };
      var d = townDoor(t); w.x = d.x; w.y = d.y; s.tw = null; reveal(s, 3);
      s.lands = s.lands || { cur: 0 }; s.lands.visited = s.lands.visited || {}; var first = !s.lands.visited[k];
      if (first) { s.lands.visited[k] = 1; I.tally(s, 'landsVisited'); }
      return { ok: true, land: E.LANDS[k], first: first };
    }
    function currentLand(s) { var w = s && s.world; if (!w) return 0; return regionAt(w.y, w.x).land || 0; }

    // tall grass is where most wild Mythos hide; open ground and water have a few; trails and bridges are safe
    var STEP_RATE = { '.': 0.02, g: 0.11, '=': 0, b: 0, '~': 0.06, '^': 0.05, '|': 0 };
    var WILD_COST = 2;           // energy per wild fight, so exploring stays tied to finishing real quests
    var SEAL_PRICE = 15, START_SEALS = 5;
    var TIER_MAX = 3, TIER_COST = [{ ess: 8, cr: 60 }, { ess: 20, cr: 180 }, { ess: 45, cr: 450 }];
    var RAR_ORDER = ['common', 'rare', 'epic', 'legendary'];

    function tile(x, y) { var row = W.tiles[y]; return row ? (row.charAt(x) || 'W') : 'W'; }
    // water and rocky ridges open up with the Ice Path and Shade Walk field abilities (abilities.js);
    // a checkpoint opens once its land is open
    function walkable(x, y, s) {
      if (x < 0 || y < 0 || x >= W.cols || y >= W.rows) return false;
      var t = tile(x, y);
      if (t === '.' || t === 'g' || t === '=' || t === 'b') return true;
      if (t === '~') return !!(s && E.hasField && E.hasField(s, 'icepath'));
      if (t === '^') return !!(s && E.hasField && E.hasField(s, 'shadewalk'));
      if (t === '|') { var c = cpAt(x, y); return !c || !s || !E.landOpen || E.landOpen(s, c.land); }
      return false;
    }
    function markAt(x, y) {
      for (var i = 0; i < W.marks.length; i++) { var m = W.marks[i]; if (m.x === x && m.y === y && !m.hidden) return m; }
      var pp = W.pois || [];
      for (var j = 0; j < pp.length; j++) if (pp[j].x === x && pp[j].y === y) return pp[j];
      return null;
    }
    // ----- fog: one bit for each 2x2 block of tiles, kept in the save as base64 -----
    var FC = Math.ceil(W.cols / 2), FR = Math.ceil(W.rows / 2);
    var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    function fogBytes(w) {
      var n = Math.ceil(FC * FR / 8);
      if (w._fb && w._fb.length === n && w._fs === w.fog) return w._fb;
      var b = new Uint8Array(n), f = w.fog || '';
      if (f.charAt(0) === '~' && f.length > 1) {
        var j = 0;
        for (var i = 1; i + 3 < f.length + 3 && j < n; i += 4) {
          var a0 = B64.indexOf(f.charAt(i)), a1 = B64.indexOf(f.charAt(i + 1)), a2 = B64.indexOf(f.charAt(i + 2)), a3 = B64.indexOf(f.charAt(i + 3));
          if (a0 < 0 || a1 < 0) break;
          var v = (a0 << 18) | (a1 << 12) | ((a2 < 0 ? 0 : a2) << 6) | (a3 < 0 ? 0 : a3);
          b[j++] = (v >> 16) & 255; if (j < n) b[j++] = (v >> 8) & 255; if (j < n) b[j++] = v & 255;
        }
      }
      Object.defineProperty(w, '_fb', { value: b, writable: true, configurable: true, enumerable: false });
      Object.defineProperty(w, '_fs', { value: w.fog, writable: true, configurable: true, enumerable: false });
      return b;
    }
    function fogEncode(b) {
      var o = '~';
      for (var i = 0; i < b.length; i += 3) {
        var v = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
        o += B64.charAt((v >> 18) & 63) + B64.charAt((v >> 12) & 63) + B64.charAt((v >> 6) & 63) + B64.charAt(v & 63);
      }
      return o;
    }
    function seenAt(s, x, y) { var w = s.world; if (!w || x < 0 || y < 0 || x >= W.cols || y >= W.rows) return false; var b = fogBytes(w), i = (y >> 1) * FC + (x >> 1); return !!(b[i >> 3] & (1 << (i & 7))); }
    function reveal(s, r) {
      var w = s.world; r = r || 3;
      var b = fogBytes(w), changed = !w.fog || w.fog.charAt(0) !== '~';
      for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
        var x = w.x + dx, y = w.y + dy; if (x < 0 || y < 0 || x >= W.cols || y >= W.rows || dx * dx + dy * dy > r * r + 1) continue;
        var i = (y >> 1) * FC + (x >> 1), m = 1 << (i & 7);
        if (!(b[i >> 3] & m)) { b[i >> 3] |= m; changed = true; }
      }
      if (changed) { w.fog = fogEncode(b); w._fs = w.fog; }
    }

    // v4.5: chests refill every day and move to a new random spot in their own region (v7.0: spots picked by the map maker)
    var chestDay = null;
    function hashStr(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    function placeChests() {
      var dk = I.dayKey(); if (chestDay === dk) return;
      chestDay = dk;
      var taken = {};
      W.marks.concat(W.pois || []).forEach(function (m) { if (m.kind !== 'chest' || m.fixed) taken[m.x + ',' + m.y] = 1; });
      (W.pois || []).forEach(function (c) {
        if (c.kind !== 'chest' || c.fixed) return;
        var sp = W.spots[c.region] || [], n = sp.length / 2; if (!n) return;
        for (var k = 0; k < 12; k++) {
          var q = (hashStr(dk + ':' + c.id + ':' + k) % n) * 2, x = sp[q], y = sp[q + 1];
          if (!taken[x + ',' + y]) { c.x = x; c.y = y; taken[x + ',' + y] = 1; break; }
        }
      });
    }
    function chestOpenToday(s, id) { var w = s.world; return !!(w.chestDay && w.chestDay[id] === I.dayKey()); }
    function nearestChest(s) {
      var w = ensure(s), best = null, bd = 1e9;
      (W.pois || []).forEach(function (c) {
        if (c.kind !== 'chest' || chestOpenToday(s, c.id) || (c.fixed && w.found[c.id])) return;
        var d = Math.abs(c.x - w.x) + Math.abs(c.y - w.y); if (d < bd) { bd = d; best = c; }
      });
      return best ? { id: best.id, x: best.x, y: best.y, region: best.region, dist: bd } : null;
    }
    var inEnsure = false;
    function ensure(s) {
      if (inEnsure && s.world) return s.world; // walkable() can ask for field abilities, which ask for the world again
      inEnsure = true;
      try { return ensure0(s); } finally { inEnsure = false; }
    }
    // v7.8.1: grow the map for this save's seed (once per seed; a new game or a fresh start gets a new seed)
    function applySeed(seed) {
      seed = seed | 0; if (W.seed === seed) return;
      W.spots = W._baseSpots; W.gateSites = W._baseGates;
      if (seed && root.WorldGen) {
        // the grown map is kept on the phone, so it is only grown once per seed
        var key = 'ascend_map_g' + (root.WorldGen.VERSION || 3) + '_' + seed, g = null, ls = null;
        try { ls = root.localStorage; var c = ls && ls.getItem(key); if (c) { c = JSON.parse(c); if (c.t && c.t.length === W.rows * W.cols && c.r && c.r.length === W.rows * W.cols) { var rows = [], rg = []; for (var y = 0; y < W.rows; y++) { rows.push(c.t.substr(y * W.cols, W.cols)); rg.push(c.r.substr(y * W.cols, W.cols)); } g = { tiles: rows, reg: rg, spots: c.s, gateSites: c.g }; } } } catch (e) { g = null; }
        if (!g) {
          g = root.WorldGen.generate(W, W._base, seed);
          try { if (ls) { for (var i = ls.length - 1; i >= 0; i--) { var k = ls.key(i); if (k && k.indexOf('ascend_map_') === 0) ls.removeItem(k); } ls.setItem(key, JSON.stringify({ t: g.tiles.join(''), r: g.reg.join(''), s: g.spots, g: g.gateSites })); } } catch (e) { }
        }
        W.tiles = g.tiles; W.reg = g.reg; W.spots = g.spots; W.gateSites = g.gateSites;
      }
      else { W.tiles = W._base; W.reg = W._baseReg; }
      W.seed = seed; W.gen = (W.gen || 0) + 1; chestDay = null;
    }
    function ensure0(s) {
      if (!s.world) s.world = { x: W.start.x, y: W.start.y, steps: 0, seen: {}, v7: 1, seed: root.WorldGen ? root.WorldGen.newSeed() : 0 };
      applySeed(s.world.seed);
      placeChests();
      if (s.player.seals === undefined) s.player.seals = START_SEALS;
      s.essence = s.essence || {};
      var w = s.world;
      if (!w.v7) { // v7.0: the old maps are gone. Start again on the road outside Veyl Harbor; finds and tallies stay.
        w.x = W.start.x; w.y = W.start.y; w.fog = ''; w.seen = {}; w.v7 = 1;
        if (s.lands) { delete s.lands.saved; s.lands.cur = 0; }
        s.tw = null;
      }
      w.seen = w.seen || {}; w.found = w.found || {}; w.towns = w.towns || {};
      if (!walkable(w.x, w.y, s)) { w.x = W.start.x; w.y = W.start.y; }
      w.seen[regionAt(w.y, w.x).id] = 1;
      if (!w.fog || w.fog.charAt(0) !== '~') reveal(s, 3);
      return w;
    }

    /** One step on the map. Returns {moved, tile, region, newRegion, encounter?, mark?, town?, closed?}. */
    function step(s, dx, dy) {
      var w = ensure(s), nx = w.x + dx, ny = w.y + dy;
      if (Math.abs(dx) + Math.abs(dy) !== 1) return { moved: false };
      // towns are part of the map: walk into one through its gate
      var tn = tile(nx, ny) === 'H' ? townAt(nx, ny) : null;
      if (tn) {
        var ex = null; tn.exits.forEach(function (e) { if (e.x === nx && e.y === ny) ex = e; });
        if (!ex) return { moved: false };
        w.towns[tn.id] = 1;
        return { moved: false, town: tn, local: { x: nx - tn.x, y: ny - tn.y } };
      }
      if (tile(nx, ny) === '|' && !walkable(nx, ny, s)) return { moved: false, closed: cpAt(nx, ny) };
      if (!walkable(nx, ny, s)) return { moved: false };
      var before = regionAt(w.y, w.x);
      w.x = nx; w.y = ny; w.steps += 1; reveal(s, 3);
      var reg = regionAt(ny, nx), out = { moved: true, tile: tile(nx, ny), region: reg, mark: markAt(nx, ny) };
      if (out.mark && out.mark.kind && 'chest lore shrine nest'.indexOf(out.mark.kind) >= 0) { out.poi = out.mark; if (out.mark.kind === 'chest' ? !chestOpenToday(s, out.mark.id) && !(out.mark.fixed && w.found[out.mark.id]) : !w.found[out.mark.id]) out.discover = true; }
      if (reg.id !== before.id) { out.newRegion = !w.seen[reg.id]; w.seen[reg.id] = 1; out.entered = REGION[reg.id]; }
      if (reg.zid !== before.zid) out.zone = reg;
      var rate = STEP_RATE[out.tile] || 0;
      if (w.calm > 0) { w.calm -= 1; rate = 0; }
      if (w.lure > 0) { w.lure -= 1; if (rate || out.tile === '=') rate = Math.min(0.5, rate * 3 + 0.08); }
      if (rate && rng() < rate) out.encounter = rollEncounter(s, reg, w.lure > 0);
      return out;
    }
    /** Shortest walkable path (BFS), as a list of [dx,dy] steps. Searches a window around you, so a tap on the
        screen is always cheap even on the big map. */
    function pathTo(s, tx, ty, lim) {
      var w = ensure(s); lim = lim || 40;
      var townGoal = tile(tx, ty) === 'H' ? townAt(tx, ty) : null, goals = {};
      if (townGoal) townGoal.exits.forEach(function (e) { goals[e.wx + ',' + e.wy] = [e.x - e.wx, e.y - e.wy]; });
      else if (!walkable(tx, ty, s)) return null;
      else goals[tx + ',' + ty] = null;
      var x0 = w.x - lim, y0 = w.y - lim, side = lim * 2 + 1, seen = new Uint8Array(side * side), prev = new Int32Array(side * side), q = [w.x, w.y], qi = 0, end = null;
      function id(x, y) { return (y - y0) * side + (x - x0); }
      seen[id(w.x, w.y)] = 1;
      while (qi < q.length) {
        var cx = q[qi++], cy = q[qi++], k = cx + ',' + cy;
        if (k in goals) { end = [cx, cy]; break; }
        for (var d = 0; d < 4; d++) {
          var nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < x0 || ny < y0 || nx >= x0 + side || ny >= y0 + side) continue;
          var ii = id(nx, ny); if (seen[ii] || !walkable(nx, ny, s)) continue;
          seen[ii] = 1; prev[ii] = id(cx, cy); q.push(nx, ny);
        }
      }
      if (!end) return null;
      var steps = [], cur = id(end[0], end[1]), startId = id(w.x, w.y);
      while (cur !== startId) { var p = prev[cur], px = p % side, py = (p - px) / side, cx2 = cur % side, cy2 = (cur - cx2) / side; steps.unshift([cx2 - px, cy2 - py]); cur = p; }
      var g = goals[end[0] + ',' + end[1]]; if (g) steps.push(g);
      return steps;
    }

    // v7.0: every zone of the map has its own roster of wild Mythos, picked by element and by how well the
    // zone's land suits it (water Mythos on the coast, shadow in the dark woods), so each place feels different.
    var rosterDone = false;
    // v7.3 clean-up: a Mythos also turns up where its own lore says it lives (sea, marsh, peaks, sand, ruins, deep woods...)
    var LORE_WORDS = {
      meadow: ['meadow', 'field', 'grass', 'farm', 'hill', 'burrow', 'flower'], marsh: ['marsh', 'bog', 'reed', 'fen', 'swamp', 'mire'],
      glass: ['glass', 'mine', 'forge', 'ore', 'badland', 'quarry', 'crystal'], badlands: ['badland', 'canyon', 'mesa', 'dust', 'ore', 'iron'],
      darkwood: ['forest', 'wood', 'tree', 'root', 'night', 'shadow', 'ash'], cinder: ['ash', 'ember', 'cinder', 'volcan', 'lava', 'burn'],
      coast: ['shore', 'coast', 'tide', 'wave', 'beach', 'drown', 'sea'], highland: ['peak', 'mountain', 'cliff', 'storm', 'thunder', 'highland'],
      dunes: ['sand', 'dune', 'desert', 'sun', 'oasis', 'mirage'], abyss: ['abyss', 'void', 'deep', 'dark', 'chasm', 'lamp'],
      reef: ['reef', 'coral', 'pearl', 'lagoon', 'isle'], saltglass: ['salt', 'grotto', 'frost', 'cave'], cays: ['cay', 'storm', 'gale', 'squall', 'isle'],
      caldera: ['caldera', 'volcan', 'magma', 'lava', 'smoke'], mangrove: ['mangrove', 'root', 'wraith', 'swamp', 'black water'],
      trench: ['trench', 'leviathan', 'whale', 'deep', 'abyss'], terrace: ['terrace', 'monk', 'cloud', 'bell', 'temple'],
      cliffs: ['cliff', 'gale', 'wind', 'roost'], spire: ['ice', 'glacier', 'snow', 'frost', 'giant', 'spire'], starfall: ['star', 'comet', 'storm', 'sky', 'throne']
    };
    function loreText(a) {
      var t = [a.name, a.desc];
      try { var L = (typeof self !== 'undefined' && self.SPIRIT_LORE) || {}; if (L[a.id]) t.push(L[a.id].lore || '', (L[a.id].forms || []).join(' ')); } catch (e) { }
      try { var X = E.EXTRA_LORE && E.EXTRA_LORE[a.id]; if (X) t.push(X.lore || '', (X.forms || []).join(' ')); } catch (e) { }
      return t.join(' ').toLowerCase();
    }
    function loreFit(txt, z) {
      var words = LORE_WORDS[z.biome] || [], n = 0, rg = REGION[z.id] || {};
      words.forEach(function (w) { if (txt.indexOf(w) >= 0) n++; });
      if (rg.name && txt.indexOf(rg.name.toLowerCase().split(' ')[0]) >= 0) n += 3;
      return Math.min(2, n * 0.45);
    }
    function buildRosters() {
      if (rosterDone) return; rosterDone = true;
      W.zones.forEach(function (z) { z.pool = []; });
      E.ALLIES.forEach(function (a) {
        if (a.mythic || a.legend || a.secret || (a.land || 0) < 0) return;
        var land = a.land || 0, minL = I.TRIAL_MIN_LVL[a.rarity] || 1;
        var cand = W.zones.filter(function (z) { return (z.land || 0) === land && z.els.indexOf(a.el) >= 0 && z.lvl[1] >= minL; });
        if (!cand.length) cand = W.zones.filter(function (z) { return (z.land || 0) === land && z.lvl[1] >= minL; });
        if (!cand.length) return;
        var txt = loreText(a);
        cand.sort(function (p, q) {
          var bp = ((BIOME_EL[p.biome] || {})[a.el] || 1) + loreFit(txt, p), bq = ((BIOME_EL[q.biome] || {})[a.el] || 1) + loreFit(txt, q);
          return (bq + (hashStr(a.id + q.name) % 100) / 120) - (bp + (hashStr(a.id + p.name) % 100) / 120);
        });
        var n = a.rarity === 'common' ? 3 : 2;
        cand.slice(0, n).forEach(function (z) { z.pool.push(a.id); });
      });
      // a thin zone borrows from the Mythos that fit it best, so every place has at least ten to find
      var used = {}; W.zones.forEach(function (z) { z.pool.forEach(function (id) { used[id] = (used[id] || 0) + 1; }); });
      W.zones.forEach(function (z) {
        if (z.pool.length >= 10) return;
        var extra = E.ALLIES.filter(function (a) { return !a.mythic && !a.legend && !a.secret && (a.land || 0) === (z.land || 0) && z.els.indexOf(a.el) >= 0 && (I.TRIAL_MIN_LVL[a.rarity] || 1) <= z.lvl[1] && z.pool.indexOf(a.id) < 0; });
        extra.sort(function (p, q) { return ((used[p.id] || 0) - (used[q.id] || 0)) || ((hashStr(p.id + z.name) % 997) - (hashStr(q.id + z.name) % 997)); });
        extra.slice(0, 10 - z.pool.length).forEach(function (a) { z.pool.push(a.id); used[a.id] = (used[a.id] || 0) + 1; });
      });
    }
    function wildPool(s, reg) {
      buildRosters();
      var L = I.plv(s), lvMax = reg.lvl[1], z = W.zones[reg.zid];
      var ids = z && z.pool && z.pool.length ? z.pool : null;
      return (ids ? ids.map(function (id) { return E.allyDef(id); }) : E.ALLIES).filter(function (a) {
        if (!a || a.mythic || a.legend) return false; // v5.9: legendaries come only from Legend Hunts
        if (!ids && (reg.els.indexOf(a.el) < 0 || (a.land || 0) !== (reg.land || 0))) return false;
        return (I.TRIAL_MIN_LVL[a.rarity] || 1) <= Math.max(L, lvMax);
      });
    }
    // v4.8: spirits turn up where they make sense: water spirits by the water, earth and frost up in the rocks,
    // fire in volcanic land, shadow in dark woods. Element weights from the land around you and the biome.
    var BIOME_EL = { meadow: { earth: 1.4, light: 1.2 }, marsh: { frost: 2, water: 1.6 }, glass: { light: 2, frost: 1.3 }, badlands: { earth: 2, fire: 1.6 },
      darkwood: { shadow: 2.2, earth: 1.2 }, cinder: { fire: 2.2, earth: 1.4 }, coast: { water: 2.4 }, highland: { storm: 2, earth: 1.5 }, dunes: { light: 1.8, fire: 1.4 },
      abyss: { shadow: 2, water: 1.2 }, reef: { water: 2.2, light: 1.3 }, saltglass: { frost: 2, water: 1.6 }, cays: { storm: 2, water: 1.5 }, caldera: { fire: 2.2, earth: 1.6 },
      mangrove: { shadow: 2, water: 1.6 }, trench: { water: 2.2, shadow: 1.5 }, terrace: { light: 1.8, water: 1.2 }, cliffs: { storm: 2, earth: 1.6 }, spire: { frost: 2.2, light: 1.3 },
      crater: { fire: 2, earth: 1.8 }, starfall: { shadow: 2, light: 1.5 }, throne: { storm: 2.2, frost: 1.3 } };
    function habitat(s, reg) {
      var w = s.world, out = {}, b = BIOME_EL[reg.biome] || {};
      Object.keys(b).forEach(function (k) { out[k] = b[k]; });
      if (!w) return out;
      var here = tile(w.x, w.y), near = { '~': 0, '^': 0, f: 0 };
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var t = tile(w.x + dx, w.y + dy); if (t === 'W') t = '~'; if (t === 'M') t = '^'; if (t === '#') t = 'f'; if (near[t] !== undefined) near[t]++; }
      function mul(el, k) { out[el] = (out[el] || 1) * k; }
      if (here === '~' || here === 'b' || near['~'] >= 2) { mul('water', 3); mul('fire', 0.4); } else mul('water', 0.35);
      if (here === '^' || near['^'] >= 2) { mul('earth', 2.2); mul('frost', 1.5); mul('storm', 1.4); }
      if (here === 'f' || near.f >= 3) { mul('earth', 1.4); mul('shadow', 1.4); mul('storm', 0.8); }
      if (here === '=' ) { mul('light', 1.2); }
      return out;
    }
    function rollEncounter(s, reg, lured, rareOnly) {
      if (s.player.energy < WILD_COST) return { tired: true };
      var spirit = lured || rareOnly || rng() < 0.55, pool = wildPool(s, reg);
      if (rareOnly) { var rp = pool.filter(function (a) { return a.rarity !== 'common'; }); if (rp.length) pool = rp; }
      if (spirit && pool.length) {
        var hab = habitat(s, reg);
        var weights = pool.map(function (a) { return (a.legend ? 0.15 : a.rarity === 'epic' ? 0.5 : a.rarity === 'rare' ? 1 : 1.6) * (hab[a.el] || 1) * (hooks.wildBoost ? hooks.wildBoost(s, a.id, reg) : 1); });
        var tot = weights.reduce(function (x, y) { return x + y; }, 0), r = rng() * tot, pick = pool[0];
        for (var i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { pick = pool[i]; break; } }
        return { kind: 'spirit', id: pick.id, region: reg.id, zid: reg.zid };
      }
      return { kind: 'pack', region: reg.id, zid: reg.zid };
    }
    function encLevel(s, reg) {
      var L = I.plv(s);
      return I.clamp(I.randInt(reg.lvl[0], reg.lvl[1]), reg.lvl[0], Math.max(reg.lvl[0], Math.min(reg.lvl[1], L + 4)));
    }
    /** Starts the battle for an encounter. */
    function startWild(s, enc) {
      if (!enc || enc.tired) return { error: 'Too tired to fight. Finish quests for energy.' };
      if (s.player.energy < WILD_COST) return { error: 'Too tired to fight. Finish quests for energy.' };
      if (!(E.jobPerk && rng() * 100 < E.jobPerk(s, 'energySave'))) s.player.energy -= WILD_COST;
      var reg = enc.zid != null && W.zones[enc.zid] ? zoneObj(enc.zid) : (W.regions[enc.region] || W.regions[1]), lv = encLevel(s, reg), b;
      var gi = reg.gate === null || reg.gate === undefined ? 0 : reg.gate;
      if (enc.kind === 'spirit') {
        var d = E.allyDef(enc.id), form = lv >= E.EVOLVE_AT[2] + 5 ? 2 : lv >= E.EVOLVE_AT[1] + 3 ? 1 : 0;
        var F = I.TRIAL_FOE[d.rarity] || I.TRIAL_FOE.common;
        var name = (E.ALLY_FORMS[d.id][form] || {}).name || d.name;
        var e = I.enemyUnit(name, lv, false, 'sp:' + d.id + ':' + form, d.el);
        e.hp = e.maxHp = Math.round(e.maxHp * F.hp * I.BOSS_TUNE.wildHp); e.atk *= F.atk * I.BOSS_TUNE.wildAtk; e.spirit = d.id; e.wildSpirit = true;
        b = I.newBattle(s, I.derived(s), { gate: gi, waves: 1, enemies: [e], title: 'Wild ' + name, wild: { kind: 'spirit', id: d.id, form: form, region: reg.id, lvl: lv } });
        b.log.unshift('A wild ' + name + ' (Lv ' + I.showLv(lv) + ') appears in ' + reg.name + '.' + (s.allies[d.id] ? ' You already have this Mythos, but fighting it gives essence.' : ' Weaken it, then throw a Binding Seal.'));
        hooks.spareSync(s, b);
      } else {
        var g = E.GATES[gi], foes = I.makeWave(g, 0).map(function (u) {
          var k = lv / Math.max(1, u.lvl); u.lvl = lv; u.hp = u.maxHp = Math.round(u.maxHp * k * I.BOSS_TUNE.packHp); u.atk *= Math.min(2.5, k) * I.BOSS_TUNE.packAtk; u.def *= Math.min(2, k);
          return u;
        });
        b = I.newBattle(s, I.derived(s), { gate: gi, waves: 1, enemies: foes, title: reg.name, wild: { kind: 'pack', region: reg.id, lvl: lv } });
        b.log.unshift('Creatures leap out at you in ' + reg.name + '!');
      }
      return { battle: b };
    }

    // v5.5: the opening fight. A young starter Mythos in the Guild's training yard: it cannot fall below 1 HP and the seal never misses.
    function startOpening(s, id) {
      if (E.STARTERS.indexOf(id) < 0) return { error: 'Pick one of the five.' };
      var d = E.allyDef(id), lv = 2, name = d.name;
      var e = I.enemyUnit(name, lv, false, 'sp:' + d.id + ':0', d.el);
      e.hp = e.maxHp = Math.round(e.maxHp * 0.9); e.atk *= 0.35; e.spirit = d.id; e.wildSpirit = true;
      s.player.seals = Math.max(3, s.player.seals || 0);
      var b = I.newBattle(s, I.derived(s), { gate: 0, waves: 1, enemies: [e], title: 'Training Yard: ' + name, wild: { kind: 'spirit', id: d.id, form: 0, region: 1, lvl: lv } });
      b.opening = id;
      b.log.unshift(name + ' bristles and squares up to you. Weaken it, then throw a Binding Seal.');
      floorHp(e); e.spare = true;
      return { battle: b };
    }
    E.startOpening = startOpening;
    // ----- catching -----
    // v7.7: only the player throws seals. Any Mythos foe can be sealed where it makes sense (the wild, Gates, Rifts, breaks,
    // legend lairs, the Heart), never an Alpha keeper, a tower floor, a contract, the weekly boss or someone else's Mythos.
    function sealPlace(b) { return !!(b && (b.wild || b.dungeon || b.breakWave || b.rift || b.legendHunt || b.god) && !b.tower && !b.contract && !b.weekly && !b.guild && !b.duel && !b.pvp); }
    function catchable(s, b, e) {
      if (!e || e.hp <= 0 || e.dead || e.caught || !e.spirit || e.alpha || e.noSeal) return false;
      if (!sealPlace(b)) return false;
      var d = E.allyDef(e.spirit); if (!d || d.mythic) return false;
      return !s.allies[e.spirit];
    }
    function catchTargets(s, b) { return (b && b.enemies || []).filter(function (e) { return catchable(s, b, e); }); }
    function catchChance(s, b, e) {
      if (b && b.opening) return 1;
      var d = E.allyDef(e.spirit), base = (E.SPIRIT_RARITY[d.rarity] || E.SPIRIT_RARITY.common).recruit * 0.9;
      if (e.god) base = 0.3; else if (e.legend || d.legend) base = 0.24; // the hardest fights in the game: a fair chance once they are worn down
      var f = e.hp / e.maxHp;
      var c = base * (1.5 - 1.2 * f);
      if (e.hp <= 1) c += 0.12;
      if (e.stun > 0) c += 0.12;
      c += 0.06 * (b.wildTries || 0);
      c += (I.derived(s).find || 0) / 500;
      if (E.jobPerk) c += E.jobPerk(s, 'catchPlus') / 100;
      if (E.questCharge) c += E.questCharge(s).catchPct / 100; // v7.6: tonight's real quests help you catch
      return Math.max(0.03, Math.min(0.95, c));
    }
    /** Binds a sealed Mythos at once (used where the fight goes on after the catch: packs, Gate rooms, Rifts, breaks). */
    function bindNow(s, b, e) {
      var lv = e.lvl || I.plv(s), cl = Math.max(1, Math.min(E.MAX_ALLY_LVL, I.showLv(lv * 0.85)));
      s.allies[e.spirit] = { lvl: cl, xp: 0, battles: 0, kills: 0 };
      if (E.ensureAlly) E.ensureAlly(s.allies[e.spirit]);
      giveEssence(s, e.spirit, 1);
      I.tally(s, 'recruits'); I.tally(s, 'catches');
      var nm = E.allyForm(e.spirit, cl).name;
      I.logMsg(s, 'Caught ' + nm + ' (Lv ' + cl + ')' + (b.title ? ' in ' + b.title : '') + '.');
      (b.caughtList = b.caughtList || []).push({ id: e.spirit, lvl: cl, name: nm });
      return { name: nm, lvl: cl };
    }
    hooks.catchAct = function (s, b, action, fx, msgs) {
      var list = catchTargets(s, b), t = action && action.target != null ? b.enemies[action.target] : null;
      var e = t && list.indexOf(t) >= 0 ? t : list[0];
      if (!e) {
        var any = (b.enemies || []).filter(function (x) { return x.hp > 0 && x.spirit; })[0];
        msgs.push(any && any.alpha ? 'An Alpha won\'t take a seal. Its kind can be caught in the wild.' : any && s.allies[any.spirit] ? 'You already have ' + any.name + '.' : 'There is nothing here to catch.');
        return null;
      }
      if ((s.player.seals || 0) <= 0) { msgs.push('You are out of Binding Seals.'); return null; }
      var sealKept = !!(E.jobPerk && rng() * 100 < E.jobPerk(s, 'sealSave'));
      if (!sealKept) s.player.seals -= 1; else msgs.push('Your seal comes back to your hand.');
      var ch = catchChance(s, b, e), ok = rng() < ch;
      b.wildTries = (b.wildTries || 0) + 1;
      fx({ k: 'seal', tgt: I.eid(b, e), ok: ok, chance: Math.round(ch * 100), el: e.el || (E.allyDef(e.spirit) || {}).el || '' });
      if (ok) {
        e.caught = true; e.spare = false; e.hp = 0; e.dead = true;
        var single = (b.wild && b.wild.kind === 'spirit') || b.legendHunt || b.god;
        if (single) { b.caughtId = e.spirit; msgs.push('The seal flares and holds. ' + e.name + ' is yours!'); return { caught: true }; }
        var got = bindNow(s, b, e);
        msgs.push('The seal flares and holds. ' + got.name + ' joins you at Lv ' + got.lvl + '!');
        var left = b.enemies.filter(function (x) { return x.hp > 0 && !x.dead; }).length;
        return { caught: true, cont: left > 0 };
      }
      msgs.push('The seal cracks. ' + e.name + ' breaks free! (' + Math.round(ch * 100) + '% chance)');
      return { caught: false };
    };
    // A Mythos you can still catch stays at 1 HP instead of falling, while you hold a seal: under auto battle with the
    // catch pause on (so auto can't spoil the chance), and always for legends and the Heart.
    function floorHp(e) {
      if (e._floor) return;
      var v = e.hp; e._floor = true;
      Object.defineProperty(e, 'hp', { enumerable: true, configurable: true, get: function () { return v; },
        set: function (n) { v = (e.spare && !e.caught && v >= 1 && n < 1) ? 1 : n; } });
    }
    hooks.spareSync = function (s, b) {
      var st = s.settings || {}, seals = (s.player.seals || 0) > 0;
      var autoHold = !!(st.autoBattle && st.catchPause !== false && !b.letAuto);
      (b.enemies || []).forEach(function (e) {
        if (!e.spirit) return;
        var can = catchable(s, b, e);
        if (!can && !e._floor) return;
        floorHp(e);
        e.spare = b.opening ? true : can && seals && (autoHold || e.legend || e.god);
      });
    };
    E.catchable = catchable; E.catchTargets = catchTargets;

    function giveEssence(s, id, n) { if (E.jobPerk && rng() * 100 < E.jobPerk(s, 'essPlus')) n *= 2; s.essence = s.essence || {}; s.essence[id] = (s.essence[id] || 0) + n; return n; }
    hooks.giveEssence = giveEssence;

    hooks.finishWild = function (s, b) {
      var wd = b.wild, L = I.plv(s), p = s.player, ev = [], lv = wd.lvl || L;
      var r = { cr: Math.round(6 + lv * 1.6), xp: Math.round(8 + lv * 1.8), events: ev, wild: { kind: wd.kind }, spirits: I.finishAllies(s, b) };
      if (wd.kind === 'spirit') {
        var d = E.allyDef(wd.id);
        r.wild.id = wd.id; r.wild.name = d.name;
        if (b.caughtId) {
          var cl = Math.max(1, Math.min(E.MAX_ALLY_LVL, I.showLv(lv * 0.85)));
          s.allies[wd.id] = { lvl: cl, xp: 0, battles: 0, kills: 0 };
          r.wild.caught = true; r.wild.lvl = cl; r.wild.name = E.allyForm(wd.id, cl).name;
          r.essence = giveEssence(s, wd.id, 1);
          I.tally(s, 'recruits'); I.tally(s, 'catches'); if (d.legend) I.tally(s, 'legends');
          I.logMsg(s, 'Caught ' + r.wild.name + ' (Lv ' + cl + ') in the wild.');
          r.line = 'CAUGHT! ' + r.wild.name + ' joins you at Lv ' + cl + '.';
          r.cr = Math.round(r.cr * 0.5);
          if (b.opening && s.needStarter) { delete s.allies[wd.id]; E.chooseStarter(s, wd.id); s.openingDone = 'caught'; r.wild.lvl = 1; r.wild.name = d.name; r.line = 'BOND FORMED! ' + d.name + ' is your first Mythos.'; }
        } else {
          var drop = rng() < 0.75 ? I.randInt(2, 4) + (d.rarity === 'epic' ? 1 : d.legend ? 2 : 0) : 0;
          if (drop) r.essence = giveEssence(s, wd.id, drop);
          I.tally(s, 'kills');
          r.line = 'The wild ' + d.name + ' fades back into the land.' + (drop ? ' It left ' + drop + ' ' + d.name + ' Essence.' : '');
        }
      } else {
        if (rng() < 0.18) { p.seals = (p.seals || 0) + 1; r.seal = 1; }
        r.line = 'The pack scatters. +' + r.cr + ' crystals, +' + r.xp + ' XP.' + (r.seal ? ' You found a Binding Seal.' : '');
      }
      p.crystals += r.cr; I.gainXp(s, r.xp, ev);
      I.tally(s, 'wildFights');
      ensure(s).calm = 4; // a few quiet steps after a fight
      return r;
    };

    // ----- points of interest: hidden chests, lore stones, shrines, spirit nests -----
    var UNIQUES = {
      1: { name: 'Burrowfang', slot: 'weapon', type: 'dagger', el: 'storm', bonus: { crit: 8 }, note: 'Found in a thicket in Burrow Meadows.' },
      2: { name: 'Rimeveil Coat', slot: 'armor', type: 'leather', res: 'frost', bonus: { dodge: 6 }, note: 'Wrapped in oilcloth under the Frostmarsh reeds.' },
      3: { name: 'Prismwake Edge', slot: 'weapon', type: 'sword', el: 'light', bonus: { crit: 10 }, note: 'A blade of living glass from the Glass Fields.' },
      4: { name: 'Slagheart Cleaver', slot: 'weapon', type: 'axe', el: 'fire', bonus: { double: 6 }, note: 'Still warm from an Ironroot furnace.' },
      5: { name: 'Nightbloom Robe', slot: 'armor', type: 'robe', res: 'shadow', bonus: { mp: 30 }, note: 'Woven in the Moonless Woods by no one you will ever meet.' },
      6: { name: 'Cinderwake Lance', slot: 'weapon', type: 'spear', el: 'fire', bonus: { double: 8 }, note: 'Its tip never stops glowing.' },
      7: { name: 'Tidecaller Staff', slot: 'weapon', type: 'staff', el: 'water', bonus: { mag: 20 }, note: 'Salt-crusted, humming with the tide.' },
      8: { name: 'Stormcrown Plate', slot: 'armor', type: 'plate', res: 'storm', bonus: { hp: 120 }, note: 'Lightning runs harmlessly across it.' },
      9: { name: 'Dawnsworn Blade', slot: 'weapon', type: 'sword', el: 'light', bonus: { crit: 14 }, note: 'Buried under the dunes, pointing at the sun.' },
      10: { name: 'Voidwalker Mantle', slot: 'armor', type: 'chain', res: 'shadow', bonus: { dodge: 10 }, note: 'Light seems to slide off it.' }
    };
    var LORE = {
      1: 'Before the Gates, the meadows were farmland. The farmers left the stone markers so their children could find home.',
      2: 'The marsh froze in a single night. The barracks soldiers were still singing when the ice took them.',
      3: 'Glass grows here like grass. The first hunters cut their hands harvesting it and called it the price of light.',
      4: 'Ironroot was a mine. Then it was a forge. Then something below the forge woke up and asked for more fire.',
      5: 'The moon has never risen over these woods. The trees remember it anyway, and lean toward where it should be.',
      6: 'A dragon slept under these wastes for a thousand years. The ash is what it dreamed.',
      7: 'The cathedral bells still ring at high tide. No one has found the bell ringer.',
      8: 'The highland shepherds say every storm is a hunter who never came home, still looking.',
      9: 'The sanctum priests worshiped a black sun. They were right to fear it, and wrong to love it.',
      10: 'At the edge of the abyss, the System\'s voice is quieter. Some hunters say that is the most dangerous part.'
    };
    var LAND_UNIQUES = {
      1: {
        1: { name: 'Coralheart Trident', slot: 'weapon', type: 'spear', el: 'water', bonus: { crit: 12 }, note: 'Grown, not forged, in the Coral Shallows.' },
        2: { name: 'Saltglass Aegis', slot: 'armor', type: 'plate', res: 'frost', bonus: { hp: 160 }, note: 'Clear as ice, harder than steel.' },
        3: { name: 'Squallsong Bow', slot: 'weapon', type: 'bow', el: 'storm', bonus: { double: 10 }, note: 'Its string hums before a storm.' },
        4: { name: 'Ashmaw Cutlass', slot: 'weapon', type: 'sword', el: 'fire', bonus: { crit: 14 }, note: 'Taken from a pirate who did not need it any more.' },
        5: { name: 'Widow\u2019s Veil', slot: 'armor', type: 'robe', res: 'shadow', bonus: { dodge: 12 }, note: 'Woven from mangrove mist.' },
        6: { name: 'Leviathan Scale', slot: 'armor', type: 'chain', res: 'water', bonus: { hp: 200 }, note: 'A single scale, big enough to wear.' }
      },
      2: {
        1: { name: 'Bellwarden Staff', slot: 'weapon', type: 'staff', el: 'light', bonus: { mag: 30 }, note: 'Rings softly when danger is near.' },
        2: { name: 'Galefang Claws', slot: 'weapon', type: 'dagger', el: 'storm', bonus: { double: 12 }, note: 'Pried from the cliffs where the alpha fell.' },
        3: { name: 'Jarl\u2019s Frostmail', slot: 'armor', type: 'plate', res: 'frost', bonus: { hp: 220 }, note: 'Cold to the touch, warm to the wearer.' },
        4: { name: 'Sunforge Maul', slot: 'weapon', type: 'axe', el: 'earth', bonus: { crit: 15 }, note: 'Still glowing from the crater forge.' },
        5: { name: 'Starless Cloak', slot: 'armor', type: 'leather', res: 'shadow', bonus: { dodge: 14 }, note: 'A piece of the night sky that fell to earth.' },
        6: { name: 'Crown of Storms', slot: 'armor', type: 'chain', res: 'storm', bonus: { mp: 60 }, note: 'Lightning bows to whoever wears it.' }
      }
    };
    var LAND_LORE = {
      1: {
        1: 'The Shattered Isles were one land once. Something under the sea pulled them apart, piece by piece.',
        2: 'Saltglass forms where the sea froze around a fallen star. Sailors steer by its glow.',
        3: 'The cays never see a clear day. The islanders say the storms are guarding something.',
        4: 'Emberkey was a pirate haven until the volcano woke. The pirates stayed anyway.',
        5: 'A queen drowned in these mangroves. The roots grew around her crown and never let it go.',
        6: 'Leviathan\u2019s Rest is not a name. It is a warning.'
      },
      2: {
        1: 'The monks of Cloudstep rang their bells every hour for a thousand years. When they stopped, the Gates opened.',
        2: 'The wind on these cliffs has teeth. Climbers tie themselves to the rock and pray.',
        3: 'Frostspire was a palace of ice built by giants. They still think it is theirs.',
        4: 'The Sunforge made the first weapons ever used against a Gate. It has been cold for an age, until now.',
        5: 'A star fell here and did not stop falling. It is still sinking through the world, one inch a year.',
        6: 'Whoever sits on the Throne of Storms commands the sky. No one has sat there and lived.'
      }
    };
    // v7.0: each hidden chest keeps the treasure of the old region it stands in (poi.u = [land, old region])
    function uniqueFor(poi) { var u = poi && poi.u; if (!u) return null; return u[0] ? (LAND_UNIQUES[u[0]] || {})[u[1]] : UNIQUES[u[1]]; }
    // three lore stones a region: the old stones' words and the Atlas's own account of the place
    var LORE7 = { 1: [['L', 0, 1], ['A', 0, 1, 0], ['A', 0, 0, 0]], 2: [['L', 0, 2], ['A', 0, 2, 0], ['E', 1]], 3: [['L', 0, 3], ['L', 0, 4], ['A', 0, 3, 1]], 4: [['L', 0, 5], ['L', 0, 6], ['A', 0, 4, 1]],
      5: [['L', 0, 7], ['A', 0, 5, 0], ['E', 2]], 6: [['L', 0, 8], ['A', 0, 6, 0], ['E', 3]], 7: [['L', 0, 9], ['A', 0, 7, 0], ['E', 0]], 8: [['L', 0, 10], ['A', 0, 8, 0], ['E', 4]],
      9: [['L', 1, 1], ['L', 1, 2], ['L', 1, 3]], 10: [['L', 1, 4], ['L', 1, 5], ['A', 1, 10, 1]], 11: [['L', 1, 6], ['A', 1, 11, 0], ['A', 1, 0, 0]],
      12: [['L', 2, 1], ['L', 2, 2], ['A', 2, 0, 0]], 13: [['L', 2, 3], ['L', 2, 4], ['A', 2, 13, 1]], 14: [['L', 2, 5], ['L', 2, 6], ['A', 2, 14, 1]] };
    function loreFor(poi) {
      var src = (LORE7[poi.region] || [])[poi.t || 0]; if (!src) return LORE[1];
      if (src[0] === 'L') return src[1] ? (LAND_LORE[src[1]] || {})[src[2]] : LORE[src[2]];
      var A = root.WORLD_LORE;
      if (src[0] === 'E') { var er = A && A.ERAS[src[1]]; return er ? er.name + ', ' + er.when + '. ' + er.text : LORE[1]; }
      var R = A && A.region(src[1], src[2]);
      return R ? ((R.parts || [])[src[3]] || R.text) : LORE[1];
    }
    var SHRINE_STAT = ['STR', 'AGI', 'VIT', 'INT', 'PER'];
    function poiInfo(s, poi) {
      var w = ensure(s), dk = I.dayKey(), done = poi.kind === 'nest' ? w.found[poi.id] === dk : poi.kind === 'chest' ? chestOpenToday(s, poi.id) : !!w.found[poi.id];
      var out = { poi: poi, done: done, region: REGION[poi.region] };
      if (poi.kind === 'chest') { out.item = uniqueFor(poi); out.unique = !w.found[poi.id] && !!out.item; if (poi.fixed && w.found[poi.id]) out.done = true; }
      if (poi.kind === 'lore') out.text = loreFor(poi);
      if (poi.kind === 'shrine') out.stat = SHRINE_STAT[poi.region % SHRINE_STAT.length];
      return out;
    }
    function usePoi(s, poi) {
      var info = poiInfo(s, poi), w = s.world, p = s.player, ev = [], L = I.plv(s), r = { kind: poi.kind, events: ev };
      if (info.done) return { error: poi.kind === 'nest' ? 'The nest is quiet until tomorrow.' : poi.kind === 'chest' ? 'Empty. It refills tomorrow somewhere new.' : 'Already found.' };
      if (poi.kind === 'chest' && !info.unique) {
        // daily refill: crystals, a piece of loot and a small extra
        var g2 = E.GATES[REGION[poi.region].gate] || E.GATES[0];
        // v4.6 balance: a daily chest is a nice find, not a second income (10 of them a day)
        r.cr = Math.round((8 + L + poi.region * 2) * (1 + (E.jobPerk ? E.jobPerk(s, 'chestPlus') : 0) / 100)); p.crystals += r.cr;
        if (rng() < 0.4) { var it2 = I.makeItem(s, g2.rank, rng() < 0.12 ? 'epic' : null); if (it2 && I.addItem(s, it2)) r.item = it2; else if (it2) r.bagFull = true; }
        var x = rng(); if (x < 0.5) r.extra = null; else if (x < 0.68) { p.potions = (p.potions || 0) + 1; r.extra = 'a Potion'; } else if (x < 0.85) { p.seals = (p.seals || 0) + 1; r.extra = 'a Binding Seal'; } else { p.shards = (p.shards || 0) + 2; r.extra = '2 Forge Shards'; }
        r.daily = true;
        w.chestDay = w.chestDay || {}; w.chestDay[poi.id] = I.dayKey(); I.tally(s, 'dailyChests');
        I.logMsg(s, 'Opened a treasure chest in ' + REGION[poi.region].name + ' (+' + r.cr + ' crystals).');
        return r;
      }
      if (poi.kind === 'chest') {
        var U = uniqueFor(poi), g = E.GATES[REGION[poi.region].gate] || E.GATES[0];
        var it = I.makeItem(s, g.rank, 'legendary', U.slot, U.type);
        it.name = U.name; it.unique = true; it.note = U.note;
        if (U.el) it.el = U.el; if (U.res) it.res = { el: U.res, v: 25 + poi.region * 3 };
        Object.keys(U.bonus).forEach(function (k) { it.bonus[k] = (it.bonus[k] || 0) + U.bonus[k]; });
        if (it.atk) it.atk = Math.round(it.atk * 1.15); if (it.def) it.def = Math.round(it.def * 1.15); if (it.hp) it.hp = Math.round(it.hp * 1.15);
        if (!I.addItem(s, it)) return { error: 'Your bag is full. Make room, then come back for the chest.' };
        r.item = it; I.tally(s, 'chests');
        w.chestDay = w.chestDay || {}; w.chestDay[poi.id] = I.dayKey();
        I.logMsg(s, 'Found a hidden chest: ' + it.name + '.');
      } else if (poi.kind === 'lore') {
        r.text = loreFor(poi); r.xp = 20 + L * 3; I.gainXp(s, r.xp, ev); I.tally(s, 'lore');
      } else if (poi.kind === 'shrine') {
        r.stat = SHRINE_STAT[poi.region % SHRINE_STAT.length]; p.stats[r.stat] = Math.min(E.STAT_CAP || 150, (p.stats[r.stat] || 0) + 1); I.tally(s, 'shrines');
        I.logMsg(s, 'A shrine in ' + REGION[poi.region].name + ' granted +1 ' + r.stat + '.');
      } else if (poi.kind === 'nest') {
        if (p.energy < WILD_COST) return { error: 'Too tired to fight. Finish quests for energy.' };
        r.encounter = rollEncounter(s, regionAt(poi.y, poi.x), true, true);
        w.found[poi.id] = I.dayKey();
        return r;
      }
      w.found[poi.id] = 1;
      return r;
    }
    function discovered(s) {
      var w = ensure(s), out = { total: 0, found: 0, chests: 0, chestTotal: 0 };
      (W.pois || []).forEach(function (p) { if (p.kind === 'chest' && !p.fixed) return; out.total++; if (p.kind === 'chest') out.chestTotal++; if (w.found[p.id]) { out.found++; if (p.kind === 'chest') out.chests++; } });
      return out;
    }

    function buySeals(s, n) {
      n = n || 1; var cost = SEAL_PRICE * n;
      if (s.player.crystals < cost) return { error: 'Not enough crystals.' };
      s.player.crystals -= cost; s.player.seals = (s.player.seals || 0) + n;
      return { ok: true, seals: s.player.seals };
    }

    // ----- essence tiers -----
    function tierOf(s, id) { var a = s.allies[id]; return (a && a.tier) || 0; }
    function tierRarity(id, tier) {
      var d = E.allyDef(id), i = RAR_ORDER.indexOf(d.rarity);
      return RAR_ORDER[Math.min(RAR_ORDER.length - 1, i + (tier || 0))];
    }
    function tierCost(s, id) { var t = tierOf(s, id); return t >= TIER_MAX ? null : TIER_COST[t]; }
    function raiseTier(s, id) {
      var a = s.allies[id]; if (!a) return { error: 'You do not have that Mythos.' };
      var c = tierCost(s, id); if (!c) return { error: 'Already at the highest tier.' };
      if ((s.essence[id] || 0) < c.ess) return { error: 'Not enough essence. Fight this Mythos in the wild or in a Trial.' };
      if (s.player.crystals < c.cr) return { error: 'Not enough crystals.' };
      s.essence[id] -= c.ess; s.player.crystals -= c.cr; a.tier = (a.tier || 0) + 1;
      I.tally(s, 'tierUps');
      I.logMsg(s, E.allyDef(id).name + ' rose to tier ' + a.tier + '.');
      return { ok: true, tier: a.tier, rarity: tierRarity(id, a.tier) };
    }

    E.WORLD = W; E.WILD_COST = WILD_COST; E.SEAL_PRICE = SEAL_PRICE; E.TIER_MAX = TIER_MAX; E.TIER_COST = TIER_COST;
    E.worldEnsure = ensure; E.worldApplySeed = applySeed; E.worldSeed = function (s) { return (s && s.world && s.world.seed) | 0; }; E.worldStep = step; E.worldPath = pathTo; E.worldTile = tile; E.worldWalkable = walkable; E.worldRegion = regionAt; E.worldMark = markAt;
    E.worldReveal = reveal; E.poiInfo = poiInfo; E.usePoi = usePoi; E.worldDiscovered = discovered; E.nearestChest = nearestChest; E.chestOpenToday = chestOpenToday; E.UNIQUES = UNIQUES;
    E.travelLand = travel; E.currentLand = currentLand; E.syncLand = syncLand;
    // v4.8: where a spirit lives, for the habitat preview on its page
    var PREFER = { water: 'water', frost: 'rocks', earth: 'rocks', storm: 'rocks', shadow: 'forest' };
    function spiritHabitat(id) {
      var a = E.allyDef(id); if (!a) return null;
      if (a.secret) return { secret: true };
      if (a.mythic) return { raid: true };
      var landName = function (k) { return E.LANDS && E.LANDS[k] ? E.LANDS[k].name : 'The Mainland'; };
      if (a.legend && E.LEGEND_HUNTS) { var lh = E.LEGEND_HUNTS.filter(function (h) { return h.id === id; })[0];
        if (lh) return { land: lh.land, landName: landName(lh.land), map: W, regions: [REGION[lh.region]].filter(Boolean), zones: [], prefer: null, minLvl: lh.lvl, el: a.el, legend: true, legendHunt: true, trials: false, lair: W.lairs[id] || null }; }
      buildRosters();
      var land = a.land || 0, zs = W.zones.filter(function (z) { return z.pool && z.pool.indexOf(id) >= 0; }).map(function (z) { return zoneObj(z.zid); });
      var minLvl = (I.TRIAL_MIN_LVL[a.rarity] || 1);
      return { land: land, landName: landName(land), map: W, regions: zs, zones: zs, prefer: PREFER[a.el] || null, minLvl: minLvl, el: a.el, legend: !!a.legend, trials: false };
    }
    // v7.6: how many of each area's wild Mythos you have caught, grouped by region (secrets never counted)
    function areaCounts(s) {
      buildRosters();
      var out = [], byR = {};
      W.zones.forEach(function (z) {
        var ids = (z.pool || []).filter(function (id) { var d = E.allyDef(id); return d && !d.secret && !d.mythic; });
        if (!ids.length) return;
        var r = REGION[z.id]; if (!r) return;
        var R = byR[r.id]; if (!R) { R = byR[r.id] = { id: r.id, name: r.name, land: r.land || 0, lvl: r.lvl, zones: [], ids: {} }; out.push(R); }
        var caught = ids.filter(function (id) { return !!s.allies[id]; }).length;
        R.zones.push({ zid: z.zid, name: z.name, lvl: z.lvl, ids: ids, caught: caught, total: ids.length });
        ids.forEach(function (id) { R.ids[id] = 1; });
      });
      out.forEach(function (R) { var all = Object.keys(R.ids); R.total = all.length; R.caught = all.filter(function (id) { return !!s.allies[id]; }).length; delete R.ids; });
      out.sort(function (a, b) { return (a.lvl ? a.lvl[0] : 0) - (b.lvl ? b.lvl[0] : 0); });
      return out;
    }
    E.areaCounts = areaCounts;
    E.spiritHabitat = spiritHabitat; E.landMap = landMap; E.worldZone = zoneObj; E.worldTownAt = townAt; E.worldTownById = townById; E.worldTownDoor = townDoor;
    E.worldSeenAt = seenAt; E.worldFogBytes = function (s) { return fogBytes(ensure(s)); }; E.WORLD_FOG_CELL = 2; E.worldCheckpointAt = cpAt; E.worldRegionDef = function (id) { return REGION[id]; }; E.worldRosters = function () { buildRosters(); return W.zones; };
    E.worldHabitat = habitat; E.startWild = startWild; E.catchChance = catchChance; E.buySeals = buySeals; E.wildPool = wildPool;
    E.giveEssence = giveEssence; E.tierOf = tierOf; E.tierRarity = tierRarity; E.tierCost = tierCost; E.raiseTier = raiseTier;
    return E;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = function (E, W) { return install(E, W || (function () { var g = {}; try { var src = require('fs').readFileSync(__dirname + '/map.js', 'utf8'); new Function('window', src)(g); } catch (e) { } return g.WORLD; })()); };
  else install(root.Engine, root.WORLD);
})(typeof window !== 'undefined' ? window : this);
