/* Ascend v7.6: the Endless Spire. A tower of floors that only gets harder.
   Every floor is a fight; every 5th floor has a boss. The first clear of a floor pays crystals, and
   milestone floors add Forge Shards, gear and titles. It gives no XP and only a few tries a day,
   so your daily quests stay the main way to grow. Installs after engine.js (uses Engine._i).
   Original content for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  var TRIES = 5, UNLOCK = 10; // tries a day; opens at Lv 10 (old scale) once the hero has a class
  var TITLES = { 25: 'Spire Climber', 50: 'Spire Warden', 100: 'Spire Master', 150: 'Spire Sovereign', 200: 'Spire Eternal' };
  var CAP_FLOOR = 200;

  function ensure(s) {
    if (!s.tower || typeof s.tower !== 'object') s.tower = { best: 0, day: '', used: 0, wins: 0 };
    var T = s.tower, dk = E.dayKey();
    if (T.day !== dk) { T.day = dk; T.used = 0; }
    return T;
  }
  /** Enemy level (old 1..130 scale) on a floor. Floor 200 matches the level cap; past it foes keep getting tougher. */
  function floorLevel(n) { return Math.min(130, Math.round(2 + n * 0.64)); }
  var TOWER_HP = 2.6, TOWER_ATK = 1.5; // the Spire's foes are sturdier than wild ones of the same level
  function floorBoost(n) { return n > CAP_FLOOR ? 1 + 0.06 * (n - CAP_FLOOR) : 1; }
  function isBoss(n) { return n % 5 === 0; }
  /** The Gate whose creatures guard this floor: one near the floor's level, varied floor to floor. */
  function floorGate(n) {
    var L = floorLevel(n), order = E.GATES.map(function (g, i) { return { i: i, d: Math.abs((g.lvl[0] + g.lvl[1]) / 2 - L) }; })
      .filter(function (x) { return !E.GATES[x.i].secret; }).sort(function (a, b) { return a.d - b.d || a.i - b.i; });
    var pool = order.filter(function (x, k) { return k < 3 && (k === 0 || x.d <= 8); });
    return pool[n % pool.length].i;
  }
  function reward(n) {
    var r = { cr: 4 + Math.round(n / 4) };
    if (n % 10 === 0) { r.shards = 1 + Math.floor(n / 20); r.potion = 1; }
    if (n % 25 === 0) r.item = n >= 100 ? 'legendary' : 'epic';
    if (TITLES[n]) r.title = TITLES[n];
    return r;
  }
  function info(s) {
    var T = ensure(s), next = T.best + 1, gi = floorGate(next), g = E.GATES[gi];
    var nextMilestone = 0; for (var k = next; k < next + 30; k++) { var rk = reward(k); if (rk.shards || rk.item || rk.title) { nextMilestone = k; break; } }
    return { best: T.best, next: next, level: floorLevel(next), boss: isBoss(next), gate: gi, gateName: g.name, foe: E.foeLabel ? E.foeLabel(gi, next % g.minions.length, floorLevel(next), isBoss(next)) : isBoss(next) ? g.boss : g.minions[next % g.minions.length],
      el: g.el, triesLeft: Math.max(0, TRIES - T.used), tries: TRIES, reward: reward(next), milestone: nextMilestone, milestoneReward: nextMilestone ? reward(nextMilestone) : null,
      locked: I.plv(s) < UNLOCK, unlockLvl: UNLOCK, wins: T.wins || 0, beyond: next > CAP_FLOOR };
  }
  function foes(n) {
    var gi = floorGate(n), g = E.GATES[gi], L = floorLevel(n), m = floorBoost(n), out = [];
    if (isBoss(n)) {
      var bu = I.landUnit(I.enemyUnit(g.boss, L + 2, true, 'b' + gi, g.el), g);
      if (n % 25 === 0) { bu.hp = bu.maxHp = Math.round(bu.maxHp * 1.25); bu.atk *= 1.06; }
      out.push(bu);
    } else {
      var cnt = n % 3 === 0 ? 3 : 2;
      for (var i = 0; i < cnt; i++) {
        var k = (n + i) % g.minions.length;
        var mu = I.landUnit(I.enemyUnit(g.minions[k], L - (i === 2 ? 2 : 0), false, 'm' + gi + '_' + k, i === 1 && n % 2 ? '' : g.el), g);
        if (i === 0 && n % 4 === 0) { mu.elite = true; mu.hp = mu.maxHp = Math.round(mu.maxHp * 1.5); mu.atk *= 1.1; }
        out.push(mu);
      }
    }
    out.forEach(function (e) { e.hp = e.maxHp = Math.round(e.maxHp * m * TOWER_HP); e.atk *= Math.sqrt(m) * TOWER_ATK; });
    return out;
  }
  function startTower(s) {
    var T = ensure(s), x = info(s);
    if (x.locked) return { error: 'The Spire opens at Lv ' + E.showLv(UNLOCK) + '.' };
    if (x.triesLeft <= 0) return { error: 'No Spire tries left today. They come back when your day resets.' };
    T.used += 1;
    var n = x.next, g = E.GATES[x.gate];
    var b = I.newBattle(s, I.derived(s), { gate: x.gate, waves: 1, enemies: foes(n), title: 'Endless Spire \u00B7 Floor ' + n });
    b.wave = 0; b.tower = n; b.finishHook = 'finishTower'; b.noLoot = true;
    b.log.unshift(isBoss(n) ? 'Floor ' + n + '. Something from ' + g.name + ' waits at the top of the stairs.' : 'Floor ' + n + '. Creatures from ' + g.name + ' bar the way up.');
    return { battle: b };
  }
  hooks.finishTower = function (s, b) {
    var T = ensure(s), p = s.player, n = b.tower, L = I.plv(s), out = { cr: 0, xp: 0, shards: 0, potion: 0, events: [], tower: n, spirits: I.finishAllies(s, b) };
    T.wins = (T.wins || 0) + 1;
    if (n > T.best) {
      T.best = n; var r = reward(n);
      out.cr = r.cr; p.crystals += r.cr;
      if (r.shards) { out.shards = r.shards; p.shards = (p.shards || 0) + r.shards; }
      if (r.potion) { out.potion = r.potion; p.potions += r.potion; }
      if (r.item) { var it = I.makeItem(s, I.lootTier(L), r.item); if (I.addItem(s, it)) out.item = it; else out.bagFull = true; }
      if (r.title) { s.titles = s.titles || []; if (s.titles.indexOf(r.title) < 0) { s.titles.push(r.title); out.title = r.title; } }
      out.fresh = true;
      I.logMsg(s, 'Cleared Endless Spire floor ' + n + '.');
    }
    I.tally(s, 'towerFloors');
    out.line = 'FLOOR ' + n + ' CLEARED.' + (out.fresh ? ' +' + out.cr + ' crystals' + (out.shards ? ', +' + out.shards + ' Forge Shards' : '') + '.' : '');
    return out;
  };
  E.towerInfo = info; E.startTower = startTower; E.TOWER = { TRIES: TRIES, UNLOCK: UNLOCK, TITLES: TITLES, floorLevel: floorLevel, reward: reward, foes: foes };
  return E;
});
