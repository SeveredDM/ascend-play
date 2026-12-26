/* Ascend v7.1: Gates as explorable cave maps.
   Every run builds a fresh map from a seed: chambers joined by branching tunnels, dead ends, loops, wild Mythos that
   fit the Gate, pick-ups on the floor, chests, a rest camp, sometimes a shrine, elites standing guard, and a boss
   chamber tucked away at the end of one of the branches (sometimes behind a door that needs the Gate's sigil).
   HP, MP and your Mythos' HP carry through the run. Original design for Ascend.
   Installs on the engine: require('dungeon.js')(Engine) in Node, root.Engine in the app. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(this, function (E) {
  var I = E._i, hooks = E.hooks, GATES = E.GATES;

  var KINDS = {
    entry: { name: 'Entrance', icon: 'dungeon-gate' },
    fight: { name: 'Fight', icon: 'crossed-swords' },
    elite: { name: 'Elite', icon: 'dread-skull' },
    treasure: { name: 'Treasure', icon: 'open-treasure-chest' },
    rest: { name: 'Rest camp', icon: 'heart-plus' },
    shrine: { name: 'Shrine', icon: 'star-swirl' },
    mystery: { name: 'Unknown', icon: 'magic-swirl' },
    boss: { name: 'Boss', icon: 'crown' }
  };
  // Chamber names per Gate theme, so every run reads like the same place in a new shape.
  var WORDS = [
    { a: ['Damp', 'Gnawed', 'Mossy', 'Twisting', 'Collapsed', 'Glowworm', 'Root-choked', 'Muddy'], n: ['Tunnel', 'Den', 'Warren', 'Hollow', 'Burrow', 'Root Hall', 'Nest Pit', 'Crawlway'], boss: "Matriarch's Nest" },
    { a: ['Flooded', 'Rusted', 'Frozen', 'Sunken', 'Broken', 'Silent', 'Icebound', 'Leaking'], n: ['Barracks', 'Armory', 'Mess Hall', 'Drill Yard', 'Guard Post', 'Cell Block', 'Stairwell', 'Officer Quarters'], boss: 'War Room' },
    { a: ['Glass', 'Whispering', 'Bone-lined', 'Candlelit', 'Shattered', 'Pale', 'Echoing', 'Dusty'], n: ['Ossuary', 'Crypt', 'Nave', 'Reliquary', 'Tomb Row', 'Cloister', 'Vault', 'Hall of Saints'], boss: "Abbot's Chapel" },
    { a: ['Smoking', 'Molten', 'Iron', 'Clanging', 'Slag-filled', 'Scorched', 'Bellows', 'Soot-black'], n: ['Smelter', 'Foundry', 'Pipe Hall', 'Anvil Row', 'Cooling Pit', 'Ore Chute', 'Furnace', 'Gear Room'], boss: 'Great Anvil' },
    { a: ['Moonless', 'Veiled', 'Silent', 'Starless', 'Mirrored', 'Hushed', 'Drifting', 'Ink-dark'], n: ['Stair', 'Gallery', 'Observatory', 'Landing', 'Chamber', 'Balcony', 'Spire Walk', 'Library'], boss: "Countess's Crown" },
    { a: ['Ember', 'Ashen', 'Burning', 'Cindered', 'Blistered', 'Smoldering', 'Red', 'Charred'], n: ['Causeway', 'Hall', 'Cauldron', 'Throne Steps', 'Lava Shelf', 'Brazier Hall', 'Gallery', 'Hoard Room'], boss: 'Throne of Cinders' },
    { a: ['Drowned', 'Tidal', 'Coral', 'Sunken', 'Choir', 'Bell', 'Kelp-hung', 'Brine'], n: ['Aisle', 'Choir Loft', 'Font', 'Chapel', 'Undercroft', 'Bell Tower', 'Sacristy', 'Nave'], boss: "Bishop's Altar" },
    { a: ['Windswept', 'Thunder', 'Cloud', 'Frost-rimed', 'Howling', 'Lightning', 'High', 'Cracked'], n: ['Ledge', 'Pass', 'Bridge', 'Eyrie', 'Cliff Path', 'Summit Camp', 'Ridge', 'Storm Shelf'], boss: "Khan's Summit" },
    { a: ['Gilded', 'Sunlit', 'Golden', 'Radiant', 'Hollow', 'Blinding', 'Holy', 'Gleaming'], n: ['Court', 'Colonnade', 'Atrium', 'Prayer Hall', 'Sun Dial', 'Archive', 'Garden', 'Sanctum'], boss: "Hierarch's Sun Seat" },
    { a: ['Void', 'Shattered', 'Endless', 'Floating', 'Whispering', 'Broken', 'Starving', 'Hollow'], n: ['Rift', 'Isle', 'Span', 'Pit', 'Spiral', 'Edge', 'Throne Path', 'Maw'], boss: "Hollow King's Seat" }
  ];
  var FLAVOR = {
    fight: 'Creatures of this Gate block the way.',
    elite: 'Something stronger stands guard here. Better loot if you win.',
    treasure: 'An old chest sits in the open.',
    rest: 'A quiet corner. You can catch your breath.',
    shrine: 'A shrine hums with power. It blesses you for this run.',
    mystery: 'You can\u2019t tell what waits in here.',
    boss: 'The air turns heavy. The master of this Gate is inside.'
  };
  var BLESS = [
    { id: 'atk', name: 'Blessing of Might', text: '+15% damage for the rest of this run' },
    { id: 'def', name: 'Blessing of Stone', text: '+20% defense for the rest of this run' },
    { id: 'crit', name: 'Blessing of Focus', text: '+10% critical chance for the rest of this run' },
    { id: 'mp', name: 'Blessing of Flow', text: 'MP fully restored, +25% MP regen for the rest of this run' }
  ];
  // things lying on the floor of a Gate
  var PICKS = [
    { id: 'potion', name: 'Healing Potion', w: 28 },
    { id: 'seal', name: 'Binding Seal', w: 22 },
    { id: 'crystals', name: 'Crystal Cluster', w: 24 },
    { id: 'shards', name: 'Forge Shards', w: 12 },
    { id: 'stone', name: 'Gate Stone', w: 9 },
    { id: 'ether', name: 'Ether Moss', w: 5 }
  ];

  function mulberry(seed) {
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

  // v4.5: two rare twists. A Crimson Seal locks the Gate until its boss falls; a Hollow Depth is a second,
  // harder dungeon hidden under the boss room.
  var CRIMSON_CHANCE = 0.08, CRIMSON_HARD = 0.08, DEPTH_CHANCE = 0.15, TWIST_MIN_LVL = 10;
  var DEPTH_RULES = [
    { id: 'nopotion', name: 'Rule of Thirst', text: 'Potions turn to dust down here.' },
    { id: 'drain', name: 'Rule of Toll', text: 'Every new chamber you reach takes 6% of your HP.' },
    { id: 'nospirit', name: 'Rule of Solitude', text: 'Your Mythos cannot follow you. You fight alone.' }
  ];
  var DEPTH_WORDS = { a: ['Hollow', 'Mirrored', 'Upside-down', 'Silent', 'Statue', 'Sunless', 'Weeping', 'Forgotten'], n: ['Gallery', 'Stair', 'Hall', 'Shrine', 'Vault', 'Court', 'Crossing', 'Pit'], boss: 'Seat of the Hollow Warden' };

  // ---------- the cave map ----------
  // Tiles: '#' rock, '.' floor, ',' rough ground (moss, rubble, shallow water: wild Mythos lurk there), 'D' sealed door.
  var CELL_W = 11, CELL_H = 10, CACHE = {};
  function caveGen(gi, hard, seed, depth, opt) {
    opt = opt || {};
    var key = gi + ':' + (hard ? 1 : 0) + ':' + seed + ':' + (depth ? 1 : 0) + ':' + (opt.size || '') + ':' + (opt.words ? 'w' : '');
    if (CACHE[key]) return CACHE[key];
    var r = mulberry(seed), g0 = GATES[gi] || GATES[0], Wd = opt.words || (depth ? DEPTH_WORDS : (WORDS[gi] || (g0 && g0.words) || WORDS[gi % WORDS.length]));
    var CX = opt.size ? opt.size[0] : depth ? 3 : (gi < 2 ? 3 : 4), CY = opt.size ? opt.size[1] : depth ? 3 : (gi < 2 ? 3 : 4) + (hard ? 1 : 0);
    var W = CX * CELL_W + 2, H = CY * CELL_H + 2, g = [], y, x;
    for (y = 0; y < H; y++) { g.push([]); for (x = 0; x < W; x++) g[y].push('#'); }
    function cellBox(cx, cy) { return { x0: 1 + cx * CELL_W, y0: 1 + cy * CELL_H, x1: cx * CELL_W + CELL_W, y1: cy * CELL_H + CELL_H }; }
    var nodes = [], at = {}, usedNames = {};
    function name() {
      for (var k = 0; k < 12; k++) { var nm = pick(r, Wd.a) + ' ' + pick(r, Wd.n); if (!usedNames[nm]) { usedNames[nm] = 1; return nm; } }
      return pick(r, Wd.a) + ' ' + pick(r, Wd.n);
    }
    var entryCx = Math.floor(r() * CX);
    for (var cy = 0; cy < CY; cy++) for (var cx = 0; cx < CX; cx++) {
      var B = cellBox(cx, cy), isEntry = cy === CY - 1 && cx === entryCx;
      var small = !isEntry && r() < 0.14; // some cells are only a bend in a tunnel
      var rw = small ? 1 : 4 + Math.floor(r() * 4), rh = small ? 1 : 3 + Math.floor(r() * 3);
      var x0 = B.x0 + 1 + Math.floor(r() * Math.max(1, (B.x1 - B.x0 - 1) - rw)), y0 = B.y0 + 1 + Math.floor(r() * Math.max(1, (B.y1 - B.y0 - 1) - rh));
      var n = { id: nodes.length, cx: cx, cy: cy, x0: x0, y0: y0, x1: x0 + rw - 1, y1: y0 + rh - 1, small: small, links: [] };
      n.mx = Math.round((n.x0 + n.x1) / 2); n.my = Math.round((n.y0 + n.y1) / 2);
      nodes.push(n); at[cx + ',' + cy] = n;
    }
    var entry = at[entryCx + ',' + (CY - 1)];
    // a random spanning tree from the entrance, then a few extra tunnels so routes branch and loop
    var seen = {}, stack = [entry], edges = [], ekey = {};
    function addEdge(a, b, tree) { var k = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id); if (ekey[k]) return; ekey[k] = 1; edges.push({ a: a, b: b, tree: tree }); a.links.push(b.id); b.links.push(a.id); }
    seen[entry.id] = 1;
    while (stack.length) {
      var cur = stack[stack.length - 1], opts = [];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nb = at[(cur.cx + d[0]) + ',' + (cur.cy + d[1])]; if (nb && !seen[nb.id]) opts.push(nb); });
      if (!opts.length) { stack.pop(); continue; }
      var nx = pick(r, opts); seen[nx.id] = 1; addEdge(cur, nx, true); stack.push(nx);
    }
    nodes.forEach(function (a) {
      [[1, 0], [0, 1]].forEach(function (d) { var b = at[(a.cx + d[0]) + ',' + (a.cy + d[1])]; if (b && r() < 0.16) addEdge(a, b, false); });
    });
    var dist = {}; dist[entry.id] = 0; var q = [entry];
    while (q.length) { var c = q.shift(); c.links.forEach(function (id) { if (dist[id] === undefined) { dist[id] = dist[c.id] + 1; q.push(nodes[id]); } }); }
    var maxD = 0; nodes.forEach(function (n) { n.d = dist[n.id]; if (n.d > maxD) maxD = n.d; });
    // the boss hides in one of the far dead ends (not always the farthest)
    var leaves = nodes.filter(function (n) { return n !== entry && n.links.length === 1; }).sort(function (a, b) { return b.d - a.d; });
    var bossN = leaves.length ? leaves[Math.floor(r() * Math.min(3, leaves.length))] : nodes.slice().sort(function (a, b) { return b.d - a.d; })[0];
    if (bossN.d < 2 && leaves.length > 1) bossN = leaves[0];
    var BB = cellBox(bossN.cx, bossN.cy), bw = Math.min(7, BB.x1 - BB.x0 - 1), bh = Math.min(5, BB.y1 - BB.y0 - 1);
    bossN.small = false; bossN.x0 = BB.x0 + 1 + Math.floor((BB.x1 - BB.x0 - 1 - bw) / 2); bossN.y0 = BB.y0 + 1 + Math.floor((BB.y1 - BB.y0 - 1 - bh) / 2);
    bossN.x1 = bossN.x0 + bw - 1; bossN.y1 = bossN.y0 + bh - 1; bossN.mx = Math.round((bossN.x0 + bossN.x1) / 2); bossN.my = Math.round((bossN.y0 + bossN.y1) / 2); bossN.boss = true;
    nodes.forEach(function (n) {
      var B = cellBox(n.cx, n.cy);
      for (var yy = n.y0; yy <= n.y1; yy++) for (var xx = n.x0; xx <= n.x1; xx++) g[yy][xx] = '.';
      if (n.small || n.boss) return;
      for (yy = n.y0 - 1; yy <= n.y1 + 1; yy++) for (xx = n.x0 - 1; xx <= n.x1 + 1; xx++) {
        if (xx <= B.x0 || yy <= B.y0 || xx >= B.x1 || yy >= B.y1) continue;
        if (g[yy][xx] === '#' && r() < 0.3) g[yy][xx] = '.';
      }
    });
    // tunnels: an L from centre to centre, sometimes two tiles wide; the boss tunnel is cut last so its doorway is known
    var corr = {}, doorAt = null;
    function carve(xx, yy, k) { if (g[yy][xx] === '#') { g[yy][xx] = '.'; corr[xx + ',' + yy] = k; } }
    edges.sort(function (e1, e2) { return (e1.a.boss || e1.b.boss ? 1 : 0) - (e2.a.boss || e2.b.boss ? 1 : 0); });
    edges.forEach(function (e, ei) {
      var a = e.a.boss ? e.b : e.a, b = e.a.boss ? e.a : e.b, wide = !e.a.boss && !e.b.boss && r() < 0.3, hFirst = r() < 0.5;
      var xx = a.mx, yy = a.my, path = [];
      function stepTo(tx, ty) {
        while (xx !== tx) { xx += xx < tx ? 1 : -1; path.push([xx, yy]); }
        while (yy !== ty) { yy += yy < ty ? 1 : -1; path.push([xx, yy]); }
      }
      if (hFirst) { stepTo(b.mx, a.my); stepTo(b.mx, b.my); } else { stepTo(a.mx, b.my); stepTo(b.mx, b.my); }
      e.path = [];
      path.forEach(function (p) {
        var wasRock = g[p[1]][p[0]] === '#';
        carve(p[0], p[1], ei); if (wasRock) e.path.push(p);
        if (wide) { if (hFirst) { if (p[1] + 1 < H - 1) carve(p[0], p[1] + 1, ei); } else if (p[0] + 1 < W - 1) carve(p[0] + 1, p[1], ei); }
      });
      if (b.boss) {
        for (var i = path.length - 1; i >= 0; i--) { var p = path[i]; if (p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.y0 && p[1] <= b.y1) continue; doorAt = p; break; }
      }
    });
    // rough ground: moss, rubble, puddles. Wild Mythos like it.
    nodes.forEach(function (n) {
      if (n === entry || n.boss || n.small || r() < 0.3) return;
      var bx = n.x0 + Math.floor(r() * (n.x1 - n.x0 + 1)), by = n.y0 + Math.floor(r() * (n.y1 - n.y0 + 1)), rad = 1 + Math.floor(r() * 2);
      for (var yy = by - rad - 1; yy <= by + rad + 1; yy++) for (var xx = bx - rad - 1; xx <= bx + rad + 1; xx++) {
        if (yy < 1 || xx < 1 || yy >= H - 1 || xx >= W - 1 || g[yy][xx] !== '.') continue;
        if (Math.abs(xx - bx) + Math.abs(yy - by) <= rad + (r() < 0.4 ? 1 : 0)) g[yy][xx] = ',';
      }
    });
    Object.keys(corr).forEach(function (k) { if (r() < 0.12) { var p = k.split(','); g[+p[1]][+p[0]] = ','; } });
    // objects
    var objs = [], taken = {};
    function free(xx, yy) { return g[yy] && (g[yy][xx] === '.' || g[yy][xx] === ',') && !taken[xx + ',' + yy]; }
    function put(o) { o.id = 'o' + objs.length; objs.push(o); taken[o.x + ',' + o.y] = o; return o; }
    function spotIn(n, tries) {
      for (var t = 0; t < (tries || 30); t++) {
        var xx = n.x0 + Math.floor(r() * (n.x1 - n.x0 + 1)), yy = n.y0 + Math.floor(r() * (n.y1 - n.y0 + 1));
        if (free(xx, yy)) return [xx, yy];
      }
      return null;
    }
    put({ t: 'exit', x: entry.mx, y: entry.y1 });
    var boss = put({ t: 'boss', x: bossN.mx, y: Math.max(bossN.y0, bossN.my - 1), node: bossN.id });
    var sealed = !depth && !opt.noSeal && r() < 0.4 && doorAt && leaves.length > 1;
    var keyLeaf = null;
    if (sealed) {
      var kl = leaves.filter(function (n) { return n !== bossN && !n.small; });
      if (!kl.length) sealed = false; else keyLeaf = kl[Math.floor(r() * kl.length)];
    }
    if (sealed) {
      var ks = spotIn(keyLeaf);
      if (ks) { g[doorAt[1]][doorAt[0]] = 'D'; put({ t: 'door', x: doorAt[0], y: doorAt[1] }); put({ t: 'key', x: ks[0], y: ks[1], node: keyLeaf.id }); }
      else sealed = false;
    }
    var rooms = nodes.filter(function (n) { return !n.small && n !== entry && !n.boss; });
    var chestN = rooms.filter(function (n) { return n.links.length === 1 && n !== keyLeaf; }).concat(rooms.filter(function (n) { return n.links.length > 1; }));
    var nChest = 1 + (gi >= 3 ? 1 : 0) + (hard ? 1 : 0) + (depth ? 1 : 0);
    for (var ci = 0; ci < nChest && chestN.length; ci++) { var cn = chestN.splice(Math.floor(r() * Math.min(chestN.length, 3)), 1)[0], sp = spotIn(cn); if (sp) put({ t: 'chest', x: sp[0], y: sp[1], node: cn.id }); }
    var mid = rooms.filter(function (n) { return n.d >= Math.max(1, Math.floor(maxD * 0.35)) && n.d <= Math.ceil(maxD * 0.75); });
    var campPool = mid.length ? mid : rooms, campN = campPool[Math.floor(r() * campPool.length)];
    if (campN) { var cs = spotIn(campN); if (cs) put({ t: 'camp', x: cs[0], y: cs[1], node: campN.id }); }
    if (r() < 0.6 && rooms.length > 2) { var sn = rooms[Math.floor(r() * rooms.length)], ss = spotIn(sn); if (ss) put({ t: 'shrine', x: ss[0], y: ss[1], node: sn.id }); }
    // elites stand in tunnels between chambers, partway in
    var nElite = (depth ? 2 : 2 + (gi >= 4 ? 1 : 0)) + (hard ? 1 : 0), eCand = edges.filter(function (e) { return e.path && e.path.length >= 3 && !e.a.boss && !e.b.boss && e.a !== entry && e.b !== entry; });
    for (var ei2 = 0; ei2 < nElite && eCand.length; ei2++) {
      var ee = eCand.splice(Math.floor(r() * eCand.length), 1)[0], pm = ee.path[Math.floor(ee.path.length / 2)];
      if (free(pm[0], pm[1])) put({ t: 'elite', x: pm[0], y: pm[1] });
    }
    var nItem = 5 + Math.floor(r() * 4) + (depth ? 0 : Math.min(3, Math.floor(gi / 4)));
    var tot = PICKS.reduce(function (a, b) { return a + b.w; }, 0);
    for (var ii = 0, guard = 0; ii < nItem && guard < 200; guard++) {
      var nn = nodes[Math.floor(r() * nodes.length)]; if (nn === entry || nn.boss) continue;
      var is = spotIn(nn, 6); if (!is) continue;
      var roll = r() * tot, it = PICKS[0];
      for (var pi = 0; pi < PICKS.length; pi++) { roll -= PICKS[pi].w; if (roll <= 0) { it = PICKS[pi]; break; } }
      put({ t: 'item', x: is[0], y: is[1], item: it.id }); ii++;
    }
    // tile distance from the entrance (foes grow stronger the deeper you go)
    var td = [], tq = [[entry.mx, entry.y1]], maxT = 1;
    for (y = 0; y < H; y++) { td.push([]); for (x = 0; x < W; x++) td[y].push(-1); }
    td[entry.y1][entry.mx] = 0;
    while (tq.length) {
      var tc = tq.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x2 = tc[0] + d[0], y2 = tc[1] + d[1]; if (g[y2] && g[y2][x2] && g[y2][x2] !== '#' && td[y2][x2] < 0) { td[y2][x2] = td[tc[1]][tc[0]] + 1; if (td[y2][x2] > maxT) maxT = td[y2][x2]; tq.push([x2, y2]); } });
    }
    var names = nodes.map(function (n) { return n === entry ? (depth ? 'Broken Stair' : (opt.entryName || 'Gate Entrance')) : n.boss ? Wd.boss : n.small ? 'Tunnel' : name(); });
    // v7.8.2: a hidden treasure room behind a cracked wall. The crack is visible on the wall if you look; walk
    // into it to break through. Placed after everything else, so a run you are in keeps its rooms and finds.
    var vault = null;
    if (!opt.words && r() < (depth ? 0.4 : hard ? 0.7 : 0.55)) {
      var vr = nodes.filter(function (n) { return !n.small && n !== entry && !n.boss; });
      for (var vt = 0; vt < 40 && !vault && vr.length; vt++) {
        var vn = vr[Math.floor(r() * vr.length)], side = Math.floor(r() * 4), dxy = [[0, -1], [1, 0], [0, 1], [-1, 0]][side];
        // a wall tile just outside the room, then a 3 x 3 room beyond it, all in solid rock with a rim of rock
        var wx, wy;
        if (side === 0) { wx = vn.x0 + 1 + Math.floor(r() * Math.max(1, vn.x1 - vn.x0 - 1)); wy = vn.y0 - 1; }
        else if (side === 2) { wx = vn.x0 + 1 + Math.floor(r() * Math.max(1, vn.x1 - vn.x0 - 1)); wy = vn.y1 + 1; }
        else if (side === 1) { wx = vn.x1 + 1; wy = vn.y0 + 1 + Math.floor(r() * Math.max(1, vn.y1 - vn.y0 - 1)); }
        else { wx = vn.x0 - 1; wy = vn.y0 + 1 + Math.floor(r() * Math.max(1, vn.y1 - vn.y0 - 1)); }
        var ix = wx - dxy[0], iy = wy - dxy[1];
        if (!g[iy] || g[iy][ix] !== '.' || !g[wy] || g[wy][wx] !== '#') continue;
        var cx0 = wx + dxy[0] * 2, cy0 = wy + dxy[1] * 2, bx0 = cx0 - 1, by0 = cy0 - 1, bx1 = cx0 + 1, by1 = cy0 + 1, ok = true;
        for (var yy2 = by0 - 1; yy2 <= by1 + 1 && ok; yy2++) for (var xx2 = bx0 - 1; xx2 <= bx1 + 1 && ok; xx2++) {
          if (yy2 < 1 || xx2 < 1 || yy2 >= H - 1 || xx2 >= W - 1) { ok = false; break; }
          if (g[yy2][xx2] !== '#' && !(xx2 === wx && yy2 === wy)) ok = false;
        }
        // the tile between the crack and the room must be rock too (so the room is only reached through the crack)
        var mx2 = wx + dxy[0], my2 = wy + dxy[1];
        if (!ok || g[my2][mx2] !== '#') continue;
        g[my2][mx2] = '.';
        for (yy2 = by0; yy2 <= by1; yy2++) for (xx2 = bx0; xx2 <= bx1; xx2++) g[yy2][xx2] = '.';
        g[wy][wx] = 'C';
        vault = { x0: Math.min(bx0, mx2), y0: Math.min(by0, my2), x1: Math.max(bx1, mx2), y1: Math.max(by1, my2), cx: wx, cy: wy, from: [ix, iy] };
        put({ t: 'crack', x: wx, y: wy });
        put({ t: 'chest', x: cx0, y: cy0, vault: true });
        if (r() < 0.6) put({ t: 'chest', x: cx0 + (dxy[0] ? 0 : (r() < 0.5 ? -1 : 1)), y: cy0 + (dxy[1] ? 0 : (r() < 0.5 ? -1 : 1)), vault: true, small: true });
        var ps = [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].filter(function (q) { return !taken[q[0] + ',' + q[1]]; });
        if (ps.length) { var pq = ps[Math.floor(r() * ps.length)]; put({ t: 'item', x: pq[0], y: pq[1], item: r() < 0.5 ? 'stone' : 'shards' }); }
        for (yy2 = vault.y0; yy2 <= vault.y1; yy2++) for (xx2 = vault.x0; xx2 <= vault.x1; xx2++) td[yy2][xx2] = maxT;
      }
    }
    var cave = { W: W, H: H, rows: g.map(function (row) { return row.join(''); }), nodes: nodes.map(function (n) { return { id: n.id, x0: n.x0, y0: n.y0, x1: n.x1, y1: n.y1, d: n.d, small: n.small, boss: !!n.boss, name: names[n.id] }; }),
      objs: objs, entry: { x: entry.mx, y: entry.y1 }, boss: boss, sealed: !!sealed, td: td, maxT: maxT, chambers: nodes.filter(function (n) { return !n.small; }).length, vault: vault };
    CACHE[key] = cave;
    return cave;
  }
  function caveOf(run) { return caveGen(run.gi, run.hard, run.seed, run.hollow, run.size || run.final ? { size: run.size, noSeal: run.noSeal, words: run.final ? E.FINAL_WORDS : null, entryName: run.final ? E.FINAL_ENTRY : null } : null); }
  function tileAt(cave, x, y) { var row = cave.rows[y]; return row ? (row.charAt(x) || '#') : '#'; }
  function nodeAt(cave, x, y) { for (var i = 0; i < cave.nodes.length; i++) { var n = cave.nodes[i]; if (x >= n.x0 && x <= n.x1 && y >= n.y0 && y <= n.y1) return n; } return null; }
  function objAt(run, x, y) {
    var cave = caveOf(run);
    for (var i = 0; i < cave.objs.length; i++) { var o = cave.objs[i]; if (o.x === x && o.y === y && !(run.taken && run.taken[o.id])) return o; }
    return null;
  }
  // fog: one bit a tile, stored as hex nibbles
  function nib(ch) { var c = ch.charCodeAt(0); return c >= 97 ? c - 87 : c - 48; }
  function seenGet(run, x, y) { var cave = caveOf(run); if (x < 0 || y < 0 || x >= cave.W || y >= cave.H) return false; var i = y * cave.W + x; return !!(nib(run.fog.charAt(i >> 2) || '0') & (1 << (i & 3))); }
  function vaultShut(run, cave) { var v = cave.vault; if (!v) return false; var o = crackObj(cave); return !(o && run.taken && run.taken[o.id]); }
  function crackObj(cave) { for (var i = 0; i < cave.objs.length; i++) if (cave.objs[i].t === 'crack') return cave.objs[i]; return null; }
  function inVault(cave, x, y) { var v = cave.vault; return v && x >= v.x0 && x <= v.x1 && y >= v.y0 && y <= v.y1; }
  function reveal(run, rad) {
    var cave = caveOf(run), arr = run.fog.split(''), R = rad || 3, shut = vaultShut(run, cave);
    for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R + 1) continue;
      var x = run.x + dx, y = run.y + dy; if (x < 0 || y < 0 || x >= cave.W || y >= cave.H) continue;
      if (shut && inVault(cave, x, y)) continue;
      var i = y * cave.W + x, v = nib(arr[i >> 2]) | (1 << (i & 3)); arr[i >> 2] = v.toString(16);
    }
    run.fog = arr.join('');
  }
  function fogNew(cave) { return new Array(Math.ceil(cave.W * cave.H / 4) + 1).join('0'); }
  function explored(run) {
    var cave = caveOf(run), floor = 0, seen = 0;
    var shut = vaultShut(run, cave);
    for (var y = 0; y < cave.H; y++) for (var x = 0; x < cave.W; x++) { var t0 = tileAt(cave, x, y); if (t0 === '#' || t0 === 'C' || (shut && inVault(cave, x, y))) continue; floor++; if (seenGet(run, x, y)) seen++; }
    return floor ? Math.round(seen / floor * 100) : 0;
  }

  // ---------- runs ----------
  function newRun(s, gi, hard, seed, extra) {
    var d = I.derived(s), run = { v: 2, gi: gi, hard: !!hard, seed: seed, hp: d.maxHp, mp: d.maxMp, bless: [], taken: {}, cham: {}, steps: 0, calm: 3,
      got: { cr: 0, xp: 0, potions: 0, items: [], picks: 0 }, last: null, started: Date.now() };
    for (var k in (extra || {})) if (extra[k] !== undefined) run[k] = extra[k];
    var cave = caveOf(run);
    run.x = cave.entry.x; run.y = cave.entry.y - 1; run.dir = 'up';
    if (tileAt(cave, run.x, run.y) === '#' || objAt(run, run.x, run.y)) run.y = cave.entry.y;
    run.fog = fogNew(cave); reveal(run, 3);
    var n0 = nodeAt(cave, run.x, run.y); if (n0) run.cham[n0.id] = 1;
    return run;
  }
  function startDungeon(s, gi, hard, opt) {
    var g = GATES[gi]; opt = opt || {};
    if (!g) return { error: 'No such gate.' };
    if (hard && !E.hardUnlocked(s, gi)) return { error: 'Clear this Gate once to unlock Hard mode.' };
    if (s.dungeon) return { error: 'You are already inside ' + GATES[s.dungeon.gi].name + '.' };
    var cost = hard ? E.hardCost(g) : g.cost;
    if (s.player.energy < cost) return { error: 'Not enough energy. Finish quests to earn more.' };
    s.player.energy -= cost;
    var seed = Math.floor(I.rng() * 2147483647);
    var crimson = I.plv(s) >= TWIST_MIN_LVL && I.rng() < (hard ? CRIMSON_HARD : CRIMSON_CHANCE);
    s.dungeon = newRun(s, gi, hard, seed, { crimson: crimson || undefined, rid: opt.rid || 0, site: opt.site, unstable: opt.unstable });
    I.logMsg(s, 'Entered ' + E.tierName(g.rank) + ' Gate' + (hard ? ' on Hard' : '') + ': ' + g.name + '.' + (crimson ? ' A Crimson Seal closed behind you.' : ''));
    if (crimson) I.tally(s, 'crimson');
    return { dungeon: s.dungeon };
  }
  function lvlAt(run, x, y) {
    var g = GATES[run.gi], cave = caveOf(run), lo = g.lvl[0], hi = g.lvl[1], t = Math.max(0, (cave.td[y] && cave.td[y][x]) || 0) / Math.max(1, cave.maxT);
    var up = run.hard ? E.HARD.lvl + Math.round(hi * 0.06) : 0;
    if (run.final) return hi + Math.round(t * 6);
    if (run.hollow) return hi + 3 + Math.round(t * 4) + up;
    if (run.crimson) up += 3;
    return Math.max(1, Math.round(lo + (hi - lo) * t * 0.9) - 1 + up);
  }
  function packFoes(run, lv, elite, depthT) {
    var g = GATES[run.gi], out = [];
    var n = elite ? 1 : (depthT > 0.6 ? (I.rng() < 0.5 ? 3 : 2) : depthT < 0.2 ? 1 + (I.rng() < 0.5 ? 1 : 0) : 2);
    for (var i = 0; i < n; i++) {
      var k = Math.floor(I.rng() * g.minions.length);
      var u = I.enemyUnit(g.minions[k], lv + (elite ? 2 : 0), false, 'm' + run.gi + '_' + k, (i === 1 && !run.hard && depthT < 0.2) ? '' : g.el);
      var soft = elite ? 1 : 0.72 + 0.28 * depthT;
      u.hp = u.maxHp = Math.max(1, Math.round(u.maxHp * soft)); u.atk *= 0.85 + 0.15 * soft;
      if (elite) { u.hp = u.maxHp = Math.round(u.maxHp * 2.3); u.atk *= 1.22; u.def *= 1.15; u.elite = true; u.name = 'Elite ' + u.name; }
      if (I.landUnit) I.landUnit(u, g);
      if (run.hard) { var hg = Math.min(9, run.gi); u.hp = u.maxHp = Math.round(u.maxHp * (E.HARD.hp + 0.22 * hg) * 0.85); u.atk *= E.HARD.atk + 0.12 * hg; u.def *= E.HARD.def; }
      if (run.crimson) { u.hp = u.maxHp = Math.round(u.maxHp * 1.25); u.atk *= 1.2; u.name = 'Crimson ' + u.name; }
      if (run.hollow) { u.hp = u.maxHp = Math.round(u.maxHp * 1.35); u.atk *= 1.15; u.name = 'Hollow ' + u.name; }
      if (run.final) { u.hp = u.maxHp = Math.round(u.maxHp * 1.5); u.atk *= 1.3; u.def *= 1.2; }
      out.push(u);
    }
    return out;
  }
  function applyRun(s, b, run) {
    b.hp = Math.max(1, Math.min(b.d.maxHp, run.hp)); b.mp = Math.min(b.d.maxMp, run.mp);
    run.bless.forEach(function (k) {
      if (k === 'atk') b.d.atk *= 1.15;
      else if (k === 'def') b.d.def *= 1.2;
      else if (k === 'crit') b.d.crit = (b.d.crit || 0) + 10;
      else if (k === 'mp') b.d.mpRegen = Math.round((b.d.mpRegen || 0) * 1.25 + 1);
    });
    var lays = ['corridor', 'chamber', 'cavern', 'bridge'];
    b.dungeon = { gi: run.gi, lay: lays[(run.x * 7 + run.y * 3) % 4], flip: (run.x + run.y) % 2 === 0 };
    b.hard = run.hard || undefined;
    if (run.crimson) b.sealed = true;
    if (run.hollow && run.rule === 'nopotion') b.noPotion = true;
    if (run.hollow && run.rule === 'nospirit') { b.allies = []; b.noSpirit = true; }
  }
  // wild Mythos that fit this Gate: its element, from the land around it first, then the wider world
  function gatePool(s, run) {
    var g = GATES[run.gi], tier = Math.min(4, Math.floor(run.gi / 2)), out = [];
    var rare = { common: 1, rare: tier >= 1, epic: tier >= 3 };
    var zones = E.worldRosters ? E.worldRosters() : [];
    zones.forEach(function (z) {
      if (run.rid && z.id !== run.rid) return;
      (z.pool || []).forEach(function (id) { var a = E.allyDef(id); if (a && out.indexOf(a) < 0 && a.el === g.el) out.push(a); });
    });
    if (out.length < 5) {
      E.ALLIES.forEach(function (a) {
        if (out.length >= 12 || a.legend || a.mythic || a.secret || a.god || out.indexOf(a) >= 0 || a.el !== g.el) return;
        if ((a.land || 0) !== (g.land || 0) || !rare[a.rarity]) return;
        out.push(a);
      });
    }
    return out.filter(function (a) { return !a.legend && !a.mythic && !a.secret && !a.god; });
  }
  function wildBattle(s, run, lv) {
    var pool = gatePool(s, run); if (!pool.length) return null;
    var weights = pool.map(function (a) { return a.rarity === 'epic' ? 0.4 : a.rarity === 'rare' ? 1 : 1.8; });
    var tot = weights.reduce(function (x, y) { return x + y; }, 0), rr = I.rng() * tot, d = pool[0];
    for (var i = 0; i < pool.length; i++) { rr -= weights[i]; if (rr <= 0) { d = pool[i]; break; } }
    var form = lv >= E.EVOLVE_AT[2] + 5 ? 2 : lv >= E.EVOLVE_AT[1] + 3 ? 1 : 0, F = I.TRIAL_FOE[d.rarity] || I.TRIAL_FOE.common;
    var nm = (E.ALLY_FORMS[d.id] && E.ALLY_FORMS[d.id][form] || {}).name || d.name;
    var e = I.enemyUnit(nm, lv, false, 'sp:' + d.id + ':' + form, d.el);
    e.hp = e.maxHp = Math.round(e.maxHp * F.hp * I.BOSS_TUNE.wildHp * (run.hard ? 1.25 : 1)); e.atk *= F.atk * I.BOSS_TUNE.wildAtk * (run.hard ? 1.15 : 1); e.spirit = d.id; e.wildSpirit = true;
    var b = I.newBattle(s, I.derived(s), { allyFrac: run.allyFrac, gate: run.gi, waves: 1, enemies: [e], title: 'Wild ' + nm + ' \u00B7 ' + GATES[run.gi].name, wild: { kind: 'spirit', id: d.id, form: form, region: run.rid || 0, lvl: lv, gate: true } });
    b.log.unshift('A wild ' + nm + ' (Lv ' + I.showLv(lv) + ') lunges out of the dark.' + (s.allies[d.id] ? ' You already have this Mythos, but fighting it gives essence.' : ' Weaken it, then throw a Binding Seal.'));
    if (hooks.spareSync) hooks.spareSync(s, b);
    return b;
  }
  function battleAt(s, run, kind, obj) {
    var g = GATES[run.gi], d = I.derived(s), b = null, cave = caveOf(run);
    var lv = lvlAt(run, obj ? obj.x : run.x, obj ? obj.y : run.y), depthT = Math.max(0, (cave.td[run.y] && cave.td[run.y][run.x]) || 0) / Math.max(1, cave.maxT);
    run.allyFrac = run.allyFrac || {}; // v5.6: Mythos HP carries through the run
    if (kind === 'boss' && run.final && hooks.finalBoss) {
      b = hooks.finalBoss(s, run, d, cave.nodes[obj.node].name);
    } else if (kind === 'boss') {
      b = I.newBattle(s, d, { allyFrac: run.allyFrac, gate: run.gi, waves: 1, enemies: I.makeWave(g, 2, run.hard), hard: run.hard, title: g.name + (run.hard ? ' (Hard)' : '') + ': ' + cave.nodes[obj.node].name });
      b.wave = 0; b.dboss = true;
      b.log.unshift('The air turns heavy. The boss, ' + g.boss + ', rises to meet you!');
      if (run.hollow) {
        var lv0 = lvlAt(run, obj.x, obj.y) + 2;
        b.enemies = b.enemies.slice(0, 1).map(function () {
          var u = I.enemyUnit('Hollow Warden', lv0, true, 'b' + run.gi, g.el);
          u.hp = u.maxHp = Math.round(u.maxHp * 2.6 * (run.hard ? 1.4 : 1)); u.atk *= 1.45; u.def *= 1.2; u.hollowBoss = true;
          return u;
        });
        b.enemies.forEach(function (e1) { I.gapScale(s, b, e1); I.rollIntent(e1); });
        b.title = 'Hollow Depth: ' + cave.nodes[obj.node].name; b.log[0] = 'A statue opens its eyes. The Hollow Warden rises.';
      } else if (run.crimson) {
        b.enemies.forEach(function (e0) { e0.hp = e0.maxHp = Math.round(e0.maxHp * 1.3); e0.atk *= 1.2; });
      }
      if (run.unstable) b.enemies.forEach(function (e0) { e0.hp = e0.maxHp = Math.round(e0.maxHp * 1.15); e0.atk *= 1.08; });
    } else if (kind === 'wild') {
      b = run.final ? null : wildBattle(s, run, lv);
      if (!b) kind = 'pack';
      else { b.droom = 'wild'; b.dkind = 'wild'; }
    }
    if (kind === 'pack' || kind === 'elite') {
      b = I.newBattle(s, d, { allyFrac: run.allyFrac, gate: run.gi, waves: 1, enemies: packFoes(run, lv, kind === 'elite', depthT), title: (kind === 'elite' ? 'Elite \u00B7 ' : '') + g.name });
      b.droom = kind; b.dkind = kind;
      b.log.unshift(kind === 'elite' ? 'An elite of the Gate stands in your way.' : 'Creatures of the Gate close in from the dark.');
    }
    if (obj) b.dobj = obj.id;
    applyRun(s, b, run);
    run.pending = { k: kind, o: obj ? obj.id : null };
    return b;
  }

  // ---------- moving ----------
  var STEP_RATE = { '.': 0.035, ',': 0.11 };
  function step(s, dx, dy) {
    var run = s.dungeon; if (!run || run.v !== 2) return { error: 'You are not in a Gate.' };
    if (run.pending) return { error: 'Finish the fight first.' };
    var cave = caveOf(run), nx = run.x + dx, ny = run.y + dy, t = tileAt(cave, nx, ny), out = { moved: false };
    run.dir = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right';
    if (t === '#') return { blocked: true };
    var o = objAt(run, nx, ny);
    if (o) {
      if (o.t === 'crack') {
        run.taken[o.id] = 1; I.tally(s, 'vaults'); var rx = run.x, ry = run.y; run.x = nx + (nx - rx); run.y = ny + (ny - ry); reveal(run, 2); run.x = rx; run.y = ry;
        return { cracked: true, obj: o };
      }
      if (o.t === 'door') {
        if (!run.key) return { locked: true, obj: o };
        run.taken[o.id] = 1; out.opened = true;
      } else if (o.t === 'elite' || o.t === 'boss') {
        out.battle = battleAt(s, run, o.t, o); out.obj = o; return out;
      } else if (o.t === 'chest' || o.t === 'camp' || o.t === 'shrine') {
        out.result = use(s, run, o); out.obj = o; return out;
      } else if (o.t === 'exit') {
        return { exit: true, obj: o };
      }
    }
    run.x = nx; run.y = ny; run.steps++; out.moved = true;
    reveal(run, 3);
    var n = nodeAt(cave, nx, ny);
    if (n && !n.small && !run.cham[n.id]) {
      run.cham[n.id] = 1; out.newRoom = n; I.tally(s, 'rooms');
      if (run.hollow && run.rule === 'drain') { var dd0 = I.derived(s), toll = Math.round(dd0.maxHp * 0.06); run.hp = Math.max(1, run.hp - toll); out.toll = toll; }
      if (n.boss) out.bossRoom = true;
    }
    if (o && (o.t === 'item' || o.t === 'key')) out.result = use(s, run, o);
    if (out.result || out.bossRoom) return out;
    if (run.calm > 0) { run.calm--; return out; }
    var rate = STEP_RATE[tileAt(cave, nx, ny)] || 0;
    if (run.ward > 0) { run.ward--; rate = 0; }
    if (rate && I.rng() < rate) {
      out.battle = battleAt(s, run, I.rng() < 0.62 ? 'wild' : 'pack', null);
      run.calm = 3;
    }
    return out;
  }
  function use(s, run, o) {
    var g = GATES[run.gi], p = s.player, tw = run.hollow ? 2.2 : run.crimson ? 1.8 : run.final ? 2.5 : 1, cave = caveOf(run), depthT = Math.max(0, (cave.td[o.y] && cave.td[o.y][o.x]) || 0) / Math.max(1, cave.maxT), res;
    run.taken[o.id] = 1;
    if (o.t === 'item') {
      var it = o.item; res = { kind: 'pick', item: it };
      if (it === 'potion') { p.potions += 1; run.got.potions += 1; res.n = 1; res.name = 'Healing Potion'; }
      else if (it === 'seal') { p.seals = (p.seals || 0) + 1; res.n = 1; res.name = 'Binding Seal'; }
      else if (it === 'crystals') { var c = Math.max(5, Math.round(g.cr * (0.08 + 0.08 * depthT) * (run.hard ? 1.5 : 1) * tw)); p.crystals += c; run.got.cr += c; res.n = c; res.name = 'crystals'; }
      else if (it === 'shards') { var sh = 1 + Math.floor(run.gi / 4) + (run.hard ? 1 : 0); p.shards = (p.shards || 0) + sh; res.n = sh; res.name = 'Forge Shards'; }
      else if (it === 'stone') { var st = 1 + Math.floor(run.gi / 5); if (s.guild) { p.stone = (p.stone | 0) + st; I.tally(s, 'stone', st); res.n = st; res.name = 'Gate Stone'; } else { p.crystals += 20; res.n = 20; res.name = 'crystals'; } }
      else if (it === 'ether') { var d0 = I.derived(s); run.mp = Math.min(d0.maxMp, run.mp + Math.round(d0.maxMp * 0.5)); res.name = 'Ether Moss'; res.mp = true; }
      run.got.picks++;
      I.tally(s, 'gatePicks');
    } else if (o.t === 'key') {
      run.key = true; res = { kind: 'key' };
    } else if (o.t === 'chest' && o.vault) {
      // a hidden room's chest: more crystals and always a piece of good gear (the small one: crystals and a potion)
      var vcr = Math.round(g.cr * (o.small ? 0.35 : 0.6) * (run.hard ? 1.6 : 1) * tw);
      p.crystals += vcr; run.got.cr += vcr;
      res = { kind: 'treasure', cr: vcr, potion: 0, item: null, vault: true };
      if (o.small) { p.potions += 1; run.got.potions += 1; res.potion = 1; }
      else {
        var vr2 = I.rng() < (run.hard ? 0.35 : 0.15) ? 'legendary' : 'epic';
        var vitem = I.makeItem(s, g.rank, vr2);
        if (I.addItem(s, vitem)) { res.item = vitem; run.got.items.push(vitem.name); } else { var vx = Math.round(vcr * 0.6); p.crystals += vx; run.got.cr += vx; res.cr += vx; res.bagFull = true; }
      }
      I.tally(s, 'vaultChests');
    } else if (o.t === 'chest') {
      var cr = Math.round(g.cr * (0.22 + 0.25 * depthT) * (run.hard ? 1.6 : 1) * tw);
      p.crystals += cr; run.got.cr += cr;
      res = { kind: 'treasure', cr: cr, potion: 0, item: null };
      if (I.rng() < 0.35) { p.potions += 1; run.got.potions += 1; res.potion = 1; }
      if (I.rng() < (run.hard ? 0.65 : 0.45)) {
        var rar = E.RARITIES[Math.min(E.RARITIES.length - 2, 1 + (I.rng() < 0.3 ? 1 : 0) + (run.hard ? 1 : 0))].id;
        var item = I.makeItem(s, g.rank, rar);
        if (I.addItem(s, item)) { res.item = item; run.got.items.push(item.name); }
      }
    } else if (o.t === 'camp') {
      var rp = 1 + (E.jobPerk ? E.jobPerk(s, 'restPlus') : 0) / 100, d = I.derived(s), hb = Math.round(d.maxHp * 0.45 * rp), mb = Math.round(d.maxMp * 0.45 * rp);
      run.hp = Math.min(d.maxHp, run.hp + hb); run.mp = Math.min(d.maxMp, run.mp + mb);
      if (run.allyFrac) Object.keys(run.allyFrac).forEach(function (id) { run.allyFrac[id] = Math.min(1, run.allyFrac[id] + 0.45 * rp); });
      res = { kind: 'rest', hp: hb, mp: mb };
    } else if (o.t === 'shrine') {
      var left = BLESS.filter(function (bl) { return run.bless.indexOf(bl.id) < 0; });
      var bl = left.length ? left[Math.floor(I.rng() * left.length)] : BLESS[0];
      if (run.bless.indexOf(bl.id) < 0) run.bless.push(bl.id);
      if (bl.id === 'mp') run.mp = I.derived(s).maxMp;
      res = { kind: 'shrine', bless: bl };
    }
    run.last = res;
    return res;
  }

  // A fight inside the Gate was won: carry HP over, pay out, and clear the elite off the map.
  hooks.finishRoom = function (s, b) {
    var run = s.dungeon, g = GATES[b.gate], ev = [], elite = b.dkind === 'elite';
    var tw = run && run.hollow ? 2.2 : run && run.crimson ? 1.8 : run && run.final ? 2.5 : 1;
    var cr = Math.max(2, Math.round(g.cr * (elite ? 0.45 : 0.14) * (b.hard ? 1.6 : 1) * tw)), xp = Math.max(2, Math.round(g.xp * (elite ? 0.4 : 0.14) * (b.hard ? 1.5 : 1) * tw));
    s.player.crystals += cr; I.gainXp(s, xp, ev);
    var item = null;
    if (elite && I.rng() < 0.5) { item = I.makeItem(s, g.rank, E.RARITIES[Math.min(E.RARITIES.length - 2, 2 + (b.hard ? 1 : 0))].id); if (!I.addItem(s, item)) item = null; }
    if (run) {
      run.hp = b.hp; run.mp = b.mp; saveAllies(run, b); if (b.dobj) run.taken[b.dobj] = 1; run.pending = null; run.got.cr += cr; run.got.xp += xp;
      if (item) run.got.items.push(item.name);
      run.last = { kind: 'fight', cr: cr, xp: xp, item: item };
    }
    if (elite) I.tally(s, 'elites');
    var r = { cr: cr, xp: xp, potion: 0, events: ev, item: item, room: true, spirits: I.finishAllies(s, b) };
    return { r: r, line: (elite ? 'ELITE DOWN. +' : 'THE PACK SCATTERS. +') + cr + ' crystals, +' + xp + ' XP.' + (item ? ' Loot: ' + item.name + '.' : '') };
  };
  // Boss beaten: the normal Gate clear rewards are already in b.rewards; add the run summary and close the run.
  hooks.finishDungeon = function (s, b) {
    var run = s.dungeon; if (!run) return;
    var g = GATES[run.gi], p = s.player, ev = b.rewards.events || (b.rewards.events = []);
    b.rewards.dungeon = { explored: explored(run), chambers: Object.keys(run.cham).length, of: caveOf(run).chambers, picks: run.got.picks, cr: run.got.cr, xp: run.got.xp, potions: run.got.potions, items: run.got.items.slice() };
    if (run.crimson || run.hollow) {
      var bonusCr = Math.round(b.rewards.cr * (run.hollow ? 2.5 : 1.5)), bonusXp = Math.round(g.xp * (run.hollow ? 3 : 2) * (run.hard ? 1.5 : 1));
      p.crystals += bonusCr; I.gainXp(s, bonusXp, ev); p.shards = (p.shards || 0) + (run.hollow ? 8 : 4);
      var it = I.makeItem(s, g.rank, run.hollow ? 'legendary' : 'epic'); if (it && !I.addItem(s, it)) it = null;
      b.rewards.twist = { kind: run.hollow ? 'hollow' : 'crimson', cr: bonusCr, xp: bonusXp, shards: run.hollow ? 8 : 4, item: it, title: null };
      var title = run.hollow ? 'Hollow Walker' : 'Sealbreaker';
      if (s.titles && s.titles.indexOf(title) < 0) { s.titles.push(title); b.rewards.twist.title = title; }
      I.tally(s, run.hollow ? 'hollowClears' : 'crimsonClears');
      I.logMsg(s, (run.hollow ? 'Cleared a Hollow Depth' : 'Broke a Crimson Seal') + ' in ' + g.name + ' (+' + bonusCr + ' crystals).');
    }
    if (hooks.gateCleared) hooks.gateCleared(s, run, b);
    if (!run.hollow && !run.final && I.plv(s) >= TWIST_MIN_LVL && I.rng() < DEPTH_CHANCE) {
      var seed = Math.floor(I.rng() * 2147483647), rule = DEPTH_RULES[Math.floor(I.rng() * DEPTH_RULES.length)];
      var nr = newRun(s, run.gi, run.hard, seed, { hollow: true, rule: rule.id, rid: run.rid });
      nr.hp = Math.max(1, b.hp); nr.mp = b.mp; nr.allyFrac = run.allyFrac;
      s.dungeon = nr;
      b.rewards.hollowFound = { rule: rule };
      I.tally(s, 'hollowFound');
      I.logMsg(s, 'The floor of ' + g.name + ' cracked open. A Hollow Depth lies below.');
      return;
    }
    delete s.dungeon;
  };
  function saveAllies(run, b) {
    run.allyFrac = run.allyFrac || {};
    (b.allies || []).forEach(function (a) { if (a && a.id) run.allyFrac[a.id] = a.hp > 0 ? Math.round(a.hp / a.maxHp * 1000) / 1000 : 0; });
  }
  // After any Gate battle closes: a loss ends the run; running away keeps you where you stood.
  function afterBattle(s, b) {
    var run = s.dungeon; if (!run || !(b.droom != null || b.dboss)) return null;
    if (b.won) {
      if (b.dkind === 'wild') { run.hp = Math.max(1, b.hp); run.mp = b.mp; saveAllies(run, b); run.pending = null; }
      return { won: true };
    }
    if (b.fled) {
      run.pending = null; run.hp = Math.max(1, b.hp); run.mp = b.mp; saveAllies(run, b); run.calm = 4;
      return { fled: true };
    }
    var sum = { lost: true, rooms: Object.keys(run.cham).length, cr: run.got.cr };
    delete s.dungeon;
    return sum;
  }
  function leaveDungeon(s) {
    var run = s.dungeon; if (!run) return null;
    if (run.crimson) return { error: 'The Crimson Seal holds the entrance shut. Beat the boss to break it.' };
    var sum = { rooms: Object.keys(run.cham || {}).length, cr: run.got.cr, xp: run.got.xp, explored: run.v === 2 ? explored(run) : 0 };
    I.logMsg(s, 'Left ' + GATES[run.gi].name + ' after exploring ' + sum.explored + '% of it.');
    delete s.dungeon;
    return sum;
  }
  // A fight was open when the app closed: it never happened, you are where you stood.
  function resume(s) {
    var run = s.dungeon; if (!run) return null;
    if (run.v !== 2) {
      // a run from before v7.1: give the energy back and close it
      var g = GATES[run.gi]; if (g) s.player.energy = Math.min(E.ENERGY_MAX || 100, s.player.energy + (run.hard ? E.hardCost(g) : g.cost));
      delete s.dungeon; return null;
    }
    if (run.pending) run.pending = null;
    return run;
  }
  function drinkPotion(s) {
    var run = s.dungeon; if (!run || s.player.potions <= 0) return false;
    if (run.hollow && run.rule === 'nopotion') return false;
    var d = I.derived(s); if (run.hp >= d.maxHp) return false;
    s.player.potions -= 1; run.hp = Math.min(d.maxHp, run.hp + Math.round(d.maxHp * 0.45));
    return true;
  }
  function progress(s) {
    var run = s.dungeon; if (!run || run.v !== 2) return null;
    var pct = explored(run), cave = caveOf(run);
    return { room: Object.keys(run.cham).length, of: cave.chambers, pct: pct, explored: pct, cleared: Object.keys(run.taken).length };
  }
  function here(s) {
    var run = s.dungeon; if (!run || run.v !== 2) return null;
    var cave = caveOf(run), n = nodeAt(cave, run.x, run.y);
    return { name: n ? n.name : 'Tunnel', boss: !!(n && n.boss), node: n };
  }

  E.DUNGEON_KINDS = KINDS; E.DEPTH_RULES = DEPTH_RULES; E.dungeonRule = function (s) { var run = s.dungeon; return run && run.hollow ? DEPTH_RULES.filter(function (x) { return x.id === run.rule; })[0] : null; };
  E.DUNGEON_FLAVOR = FLAVOR; E.DUNGEON_BLESS = BLESS; E.DUNGEON_WORDS = WORDS; E.DUNGEON_PICKS = PICKS;
  E.dungeonGenerate = caveGen; E.dungeonCave = function (s) { return s.dungeon && s.dungeon.v === 2 ? caveOf(s.dungeon) : null; };
  E.startDungeon = startDungeon; E.dungeonNewRun = newRun; E.dungeonProgress = progress; E.dungeonHere = here;
  E.dungeonStep = step; E.dungeonObjAt = function (s, x, y) { return s.dungeon ? objAt(s.dungeon, x, y) : null; };
  E.dungeonSeen = function (s, x, y) { return s.dungeon ? seenGet(s.dungeon, x, y) : false; };
  E.dungeonTile = function (s, x, y) { return s.dungeon ? tileAt(caveOf(s.dungeon), x, y) : '#'; };
  E.dungeonVaultOpen = function (s) { var run = s.dungeon; if (!run) return false; var cave = caveOf(run); return !!cave.vault && !vaultShut(run, cave); };
  E.dungeonAfterBattle = afterBattle; E.dungeonLeave = leaveDungeon; E.dungeonResume = resume; E.dungeonPotion = drinkPotion;
  E.dungeonPool = function (s) { return s.dungeon ? gatePool(s, s.dungeon) : []; };
  E.dungeonExplored = function (s) { return s.dungeon ? explored(s.dungeon) : 0; };
  E.dungeonChoices = function () { return []; };
  return E;
});
