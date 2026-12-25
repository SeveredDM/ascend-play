/* Ascend v7.1: Gates that come and go, unstable Gates and dungeon breaks.
   Story Gates stand at their fixed places until you clear them once. After that, Rifts open and close at random spots
   in every region you have walked through: a Rift is a Gate you have already beaten, opening somewhere new for a while.
   Some Rifts are unstable. Left alone for 48 hours, an unstable Rift breaks: creatures pour out into its region,
   prices climb while the region is unsafe, and three escaped packs have to be driven back before it calms down.
   Installs after world.js and dungeon.js. Original design for Ascend. */
(function (root) {
  'use strict';
  function install(E) {
    var I = E._i, hooks = E.hooks, W = E.WORLD; if (!W || !E.worldEnsure) return E;
    var rng = I.rng, HOUR = 3600000;
    var REG = {}; W.regions.forEach(function (r) { if (r) REG[r.id] = r; });
    var BREAK_HOURS = 48, BREAK_LIFE = 5 * 24 * HOUR, UNSTABLE_CHANCE = 0.2, PER_REGION = 2;
    var lastS = null;
    function now() { return Date.now(); }
    function rand(a, b) { return a + rng() * (b - a); }
    function st(s) {
      var w = E.worldEnsure(s);
      w.rifts = w.rifts || []; w.rcd = w.rcd || {}; w.breaks = w.breaks || {}; w.rv = w.rv || {};
      if (!w.rv[1]) w.rv[1] = 1;
      return w;
    }
    function cleared(s, gi) { var g = E.GATES[gi]; return !!(g && s.player.firstClears[g.key || g.rank]); }
    function storyGateOpen(s, m) { return m.kind === 'gate' && !cleared(s, m.gate); }
    function occupied(w, x, y) {
      return w.rifts.some(function (r) { return r.x === x && r.y === y; }) || W.marks.some(function (m) { return m.x === x && m.y === y; });
    }
    function spawn(s, w, rid, t) {
      var R = REG[rid]; if (!R || !R.gates) return null;
      var tpl = R.gates.filter(function (gi) { return cleared(s, gi); }); if (!tpl.length) return null;
      var sites = (W.gateSites[rid] || []).filter(function (p) { return !occupied(w, p[0], p[1]); }); if (!sites.length) return null;
      var site = sites[Math.floor(rng() * sites.length)], gi = tpl[Math.floor(rng() * tpl.length)], g = E.GATES[gi];
      var inst = { id: 'r' + t.toString(36) + Math.floor(rng() * 1296).toString(36), rid: rid, gi: gi, x: site[0], y: site[1], born: t, ends: t + rand(6, 30) * HOUR };
      var unstableNow = w.rifts.filter(function (r) { return r.unstable; }).length;
      if (I.plv(s) >= g.lvl[0] - 3 && !w.breaks[rid] && unstableNow < 2 && rng() < UNSTABLE_CHANCE) { inst.unstable = true; inst.breakAt = t + BREAK_HOURS * HOUR; inst.ends = inst.breakAt; }
      w.rifts.push(inst);
      return inst;
    }
    function startBreak(s, w, inst, t) {
      var spots = W.spots[inst.rid] || [], pts = [], tries = 0;
      while (pts.length < 3 && tries++ < 60 && spots.length >= 2) {
        var k = Math.floor(rng() * (spots.length / 2)) * 2, x = spots[k], y = spots[k + 1];
        if (!occupied(w, x, y) && !pts.some(function (p) { return Math.abs(p[0] - x) + Math.abs(p[1] - y) < 6; })) pts.push([x, y]);
      }
      if (!pts.length) pts.push([inst.x, inst.y]);
      w.breaks[inst.rid] = { gi: inst.gi, at: t, ends: t + BREAK_LIFE, spots: pts, left: pts.length, of: pts.length };
      w.newBreak = inst.rid;
      I.tally(s, 'breaksFailed');
      I.logMsg(s, 'DUNGEON BREAK: ' + E.GATES[inst.gi].name + ' tore open in ' + REG[inst.rid].name + '. Creatures are loose in the region.');
    }
    // runs every minute or so while the game is open, and catches up after the app was closed
    function tick(s, force) {
      var w = st(s), t = now();
      if (!force && w.gt && t - w.gt < 60000) return w;
      w.gt = t;
      w.rifts = w.rifts.filter(function (r) {
        if (s.dungeon && s.dungeon.site === r.id) return true; // never pull the floor out from under you
        if (r.unstable && t >= r.breakAt) { startBreak(s, w, r, t); w.rcd[r.rid] = t + rand(2, 6) * HOUR; return false; }
        if (!r.unstable && t >= r.ends) { w.rcd[r.rid] = Math.max(w.rcd[r.rid] || 0, t + rand(0.5, 4) * HOUR); return false; }
        return true;
      });
      Object.keys(w.breaks).forEach(function (rid) {
        var b = w.breaks[rid];
        if (t >= b.ends) { delete w.breaks[rid]; I.logMsg(s, 'The break in ' + REG[rid].name + ' burned itself out. The last creatures slipped away into the wild.'); }
      });
      Object.keys(w.rv).forEach(function (rid) {
        rid = +rid; if (!REG[rid]) return;
        var have = w.rifts.filter(function (r) { return r.rid === rid; }).length;
        if (have < PER_REGION && t >= (w.rcd[rid] || 0)) {
          if (spawn(s, w, rid, t)) w.rcd[rid] = t + rand(0.5, 3) * HOUR;
        }
      });
      return w;
    }
    function riftAt(s, x, y) { var w = st(s); for (var i = 0; i < w.rifts.length; i++) if (w.rifts[i].x === x && w.rifts[i].y === y) return w.rifts[i]; return null; }
    function breakAt(s, x, y) {
      var w = st(s), out = null;
      Object.keys(w.breaks).forEach(function (rid) { w.breaks[rid].spots.forEach(function (p, i) { if (p && p[0] === x && p[1] === y) out = { kind: 'break', rid: +rid, i: i, br: w.breaks[rid] }; }); });
      return out;
    }

    // ----- the map: story Gates close once cleared, Rifts and break spots show up -----
    var ensure0 = E.worldEnsure, step0 = E.worldStep, mark0 = E.worldMark;
    E.worldEnsure = function (s) { var w = ensure0.apply(this, arguments); if (s && s.player) lastS = s; return w; };
    E.worldMark = function (x, y) {
      var s = lastS, m = mark0.apply(this, arguments);
      if (m && m.kind === 'gate' && s && !storyGateOpen(s, m)) m = null;
      if (!m && s && s.world) {
        var r = riftAt(s, x, y); if (r) return { kind: 'gate', gate: r.gi, x: x, y: y, rift: r };
        var b = breakAt(s, x, y); if (b) return { kind: 'break', x: x, y: y, rid: b.rid, i: b.i };
      }
      return m;
    };
    E.worldStep = function (s, dx, dy) {
      lastS = s;
      var w = tick(s), out = step0.apply(this, arguments);
      if (out && out.moved) {
        var reg = E.worldRegion(w.y, w.x); if (reg && reg.id && !w.rv[reg.id]) { w.rv[reg.id] = 1; tick(s, true); }
        out.mark = E.worldMark(w.x, w.y);
        // a broken region is crawling with what escaped
        var br = reg && w.breaks[reg.id];
        if (br && !out.encounter && !out.mark && (out.tile === 'g' || out.tile === '.') && rng() < 0.05) out.encounter = { kind: 'escaped', rid: reg.id, gi: br.gi, zid: reg.zid };
        else if (br && out.encounter && out.encounter.kind !== 'escaped' && rng() < 0.35) out.encounter = { kind: 'escaped', rid: reg.id, gi: br.gi, zid: reg.zid };
      }
      return out;
    };
    // escaped creatures: a pack of the broken Gate's creatures, a little above the land's level
    var wild0 = E.startWild;
    E.startWild = function (s, enc) {
      if (!enc || enc.kind !== 'escaped') return wild0.apply(this, arguments);
      if (s.player.energy < E.WILD_COST) return { error: 'Too tired to fight. Finish quests for energy.' };
      s.player.energy -= E.WILD_COST;
      var z = E.worldZone(enc.zid), g = E.GATES[enc.gi], lv = Math.max(z.lvl[1], g.lvl[0]) + 2;
      var foes = [0, 1].map(function (i) {
        var k = (i + Math.floor(rng() * 3)) % g.minions.length, u = I.enemyUnit('Escaped ' + g.minions[k], lv, false, 'm' + enc.gi + '_' + k, g.el);
        u.hp = u.maxHp = Math.round(u.maxHp * 1.1); return u;
      });
      var b = I.newBattle(s, I.derived(s), { gate: enc.gi, waves: 1, enemies: foes, title: 'Escaped from ' + g.name, wild: { kind: 'pack', region: enc.rid, lvl: lv } });
      b.log.unshift('Creatures from the broken Gate ' + g.name + ' block your path!');
      return { battle: b };
    };
    // which Gate you walk into: the Rift you stand on, or the region around you
    var start0 = E.startDungeon;
    E.startDungeon = function (s, gi, hard, opt) {
      if (!opt && s.world) {
        var r = riftAt(s, s.world.x, s.world.y), reg = E.worldRegion(s.world.y, s.world.x);
        opt = r && r.gi === gi ? { rid: r.rid, site: r.id, unstable: r.unstable } : { rid: reg ? reg.id : 0 };
      }
      return start0.call(this, s, gi, hard, opt);
    };
    hooks.gateCleared = function (s, run, b) {
      if (!run.site) return;
      var w = st(s), t = now();
      w.rifts = w.rifts.filter(function (r) { return r.id !== run.site; });
      w.rcd[run.rid] = Math.max(w.rcd[run.rid] || 0, t + rand(1, 4) * HOUR);
      I.tally(s, 'rifts');
      var g = E.GATES[run.gi], cr = Math.round(g.cr * (run.unstable ? 0.8 : 0.3)), p = s.player;
      p.crystals += cr;
      var extra = { cr: cr, unstable: !!run.unstable };
      if (run.unstable) {
        var stn = 3 + Math.floor(run.gi / 3); if (s.guild) { p.stone = (p.stone | 0) + stn; I.tally(s, 'stone', stn); extra.stone = stn; }
        p.shards = (p.shards || 0) + 3; extra.shards = 3;
        I.tally(s, 'breaksStopped');
        I.logMsg(s, 'Sealed an unstable Rift before it broke: ' + g.name + '.');
      }
      b.rewards.rift = extra;
    };
    // ----- driving a break back -----
    function startBreakWave(s, rid, i) {
      var w = st(s), br = w.breaks[rid]; if (!br || !br.spots[i]) return { error: 'There is nothing here any more.' };
      var g = E.GATES[br.gi], last = br.left === 1, lv = g.lvl[1] + 2, n = last ? 3 : 2, foes = [];
      for (var k = 0; k < n; k++) {
        var mk = k % g.minions.length, u = I.enemyUnit('Escaped ' + g.minions[mk], lv, false, 'm' + br.gi + '_' + mk, g.el);
        if (last && k === 0) { u.hp = u.maxHp = Math.round(u.maxHp * 2.2); u.atk *= 1.25; u.elite = true; u.name = u.name.replace(/^Escaped /, 'Breakleader '); }
        if (I.landUnit) I.landUnit(u, g);
        foes.push(u);
      }
      var b = I.newBattle(s, I.derived(s), { gate: br.gi, waves: 1, enemies: foes, title: 'Dungeon Break \u00B7 ' + REG[rid].name });
      b.finishHook = 'finishBreak'; b.breakWave = { rid: rid, i: i };
      b.log.unshift(last ? 'The last of the escaped creatures make their stand, led by something bigger.' : 'A pack of escaped creatures turns on you.');
      return { battle: b };
    }
    hooks.finishBreak = function (s, b) {
      var w = st(s), bw = b.breakWave, br = w.breaks[bw.rid], ev = [], p = s.player, g = E.GATES[b.gate];
      var cr = Math.round(g.cr * 0.3), xp = Math.round(g.xp * 0.3), r = { cr: cr, xp: xp, events: ev, spirits: I.finishAllies(s, b) };
      p.crystals += cr; I.gainXp(s, xp, ev);
      if (br) {
        br.spots[bw.i] = null; br.left = br.spots.filter(Boolean).length;
        if (!br.left) {
          delete w.breaks[bw.rid];
          var bonus = Math.round(g.cr * 1.2), stn = 6 + Math.floor(b.gate / 2);
          p.crystals += bonus; r.cr += bonus; if (s.guild) { p.stone = (p.stone | 0) + stn; I.tally(s, 'stone', stn); r.stone = stn; }
          r.breakEnded = REG[bw.rid].name;
          I.tally(s, 'breaksCleared');
          if (s.titles && s.titles.indexOf('Breakwarden') < 0) { s.titles.push('Breakwarden'); r.title = 'Breakwarden'; }
          I.logMsg(s, 'Drove back the dungeon break in ' + REG[bw.rid].name + '.');
          r.line = 'THE BREAK IS OVER. ' + REG[bw.rid].name + ' is safe again. +' + r.cr + ' crystals, +' + xp + ' XP.';
          return r;
        }
      }
      r.line = 'PACK DRIVEN BACK. +' + cr + ' crystals, +' + xp + ' XP.' + (br ? ' ' + br.left + ' left in ' + REG[bw.rid].name + '.' : '');
      return r;
    };
    // what a break costs while it lasts: prices go up 10% for each broken region (at most 30%)
    E.breakPriceMult = function (s) { var w = s && s.world && s.world.breaks; var n = w ? Object.keys(w).length : 0; return 1 + Math.min(0.3, 0.1 * n); };
    function info(s) {
      var w = tick(s), t = now();
      return {
        rifts: w.rifts.map(function (r) { return { id: r.id, rid: r.rid, region: REG[r.rid] && REG[r.rid].name, gi: r.gi, x: r.x, y: r.y, left: Math.max(0, (r.unstable ? r.breakAt : r.ends) - t), unstable: !!r.unstable, seen: E.worldSeenAt(s, r.x, r.y) }; }),
        breaks: Object.keys(w.breaks).map(function (rid) { var b = w.breaks[rid]; return { rid: +rid, region: REG[rid].name, gi: b.gi, left: b.left, of: b.of, ends: Math.max(0, b.ends - t), spots: b.spots }; })
      };
    }
    E.gatesTick = tick; E.gatesInfo = info; E.startBreakWave = startBreakWave; E.riftAt = riftAt;
    E.gatesTakeNews = function (s) { var w = st(s), r = w.newBreak; w.newBreak = null; return r ? REG[r] : null; };
    E.storyGateOpen = function (s, gi) { return !cleared(s, gi); };
    return E;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = install;
  if (root && root.Engine) install(root.Engine);
})(typeof window !== 'undefined' ? window : this);
