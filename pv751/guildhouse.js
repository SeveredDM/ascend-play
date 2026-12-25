/* v5.8 the Guild House: rooms you build and upgrade inside the Lantern Guild hall, each with a lasting perk.
   Rooms cost crystals and Gate Stone (a new material from Gates, Rifts, bosses, raids, jobs and expeditions) and take
   real time to build, one room at a time. Higher guild ranks unlock more rooms and higher room levels.
   Installs after guild.js. Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  var MULT = [1, 2.5, 5], HOURS = [1, 4, 12], MAX = 3;
  // rank = guild rank needed for level 1 (level 2 needs one rank more, level 3 two more, capped at Guild Master)
  var ROOMS = [
    { id: 'forge', name: 'Forge', icon: 'anvil', color: '#ff9a4a', rank: 0, cr: 250, st: 15, vals: [10, 20, 30],
      perk: function (v) { return 'Gear upgrades cost ' + v + '% fewer Forge Shards.'; } },
    { id: 'garden', name: 'Herb Garden', icon: 'health-potion', color: '#5fd38a', rank: 1, cr: 300, st: 20, vals: [2, 3, 4],
      perk: function (v, l) { return 'Harvest ' + v + ' Health Potions' + (l >= 2 ? ' and ' + (l - 1) + ' Cleansing Tonic' + (l > 2 ? 's' : '') : '') + ' every day.'; } },
    { id: 'den', name: 'Mythos Den', icon: 'wolf-head', color: '#b07cff', rank: 1, cr: 400, st: 25, vals: [30, 50, 70],
      perk: function (v, l) { return 'Party Mythos who sit out a fight still earn ' + v + '% of the XP' + (l >= 3 ? ', and every other Mythos you own earns 20%' : '') + '.'; } },
    { id: 'treasury', name: 'Treasury', icon: 'two-coins', color: '#ffd36a', rank: 2, cr: 500, st: 30, vals: [25, 50, 75],
      perk: function (v) { return 'Your daily guild stipend pays ' + v + '% more crystals.'; } },
    { id: 'library', name: 'Library', icon: 'open-book', color: '#7fd4ff', rank: 3, cr: 700, st: 40, vals: [5, 10, 15],
      perk: function (v) { return '+' + v + '% hero XP from everything.'; } },
    { id: 'quarter', name: 'Quartermaster', icon: 'round-potion', color: '#9fe8b0', rank: 4, cr: 800, st: 45, vals: [5, 10, 15],
      perk: function (v) { return 'Shop and Armory prices are ' + v + '% lower.'; } },
    { id: 'training', name: 'Training Hall', icon: 'crossed-swords', color: '#ff6a8a', rank: 5, cr: 1100, st: 60, vals: [5, 10, 15],
      perk: function (v) { return 'Your Mythos fight with +' + v + '% attack and HP.'; } },
    { id: 'spire', name: 'Lantern Spire', icon: 'stone-tower', color: '#fff1a6', rank: 6, cr: 1400, st: 70, vals: [10, 20, 30],
      perk: function (v) { return 'Expeditions return ' + v + '% faster and you earn ' + Math.round(v / 2) + '% more guild merit.'; } }
  ];
  function room(id) { for (var i = 0; i < ROOMS.length; i++) if (ROOMS[i].id === id) return ROOMS[i]; return null; }
  function house(s) {
    if (!s.guild) return null;
    var H = s.guild.house; if (!H || typeof H !== 'object') H = s.guild.house = {};
    H.rooms = H.rooms || {}; return H;
  }
  /** Finish a build whose timer has run out. */
  function settle(s, now) {
    var H = house(s); if (!H || !H.build) return H;
    now = now || Date.now();
    if (now >= H.build.end) {
      var b = H.build, r = room(b.id); H.rooms[b.id] = b.lvl; H.build = null;
      I.logMsg(s, 'Guild House: the ' + (r ? r.name : b.id) + ' is now level ' + b.lvl + '.');
      (H.done = H.done || []).push({ id: b.id, lvl: b.lvl });
    }
    return H;
  }
  function lvl(s, id) { var H = s && s.guild && s.guild.house; return (H && H.rooms && H.rooms[id]) | 0; }
  function val(s, id) { var r = room(id), l = lvl(s, id); return r && l ? r.vals[l - 1] : 0; }
  function needRank(r, nextLvl) { return Math.min(6, r.rank + nextLvl - 1); }
  function cost(r, nextLvl) { var m = MULT[nextLvl - 1]; return { cr: Math.round(r.cr * m), st: Math.round(r.st * m), hours: HOURS[nextLvl - 1] }; }
  function rank(s) { return s.guild ? (s.guild.rank | 0) : -1; }
  function stone(s) { return s.player.stone | 0; }

  function info(s, now) {
    var H = settle(s, now); if (!H) return null;
    now = now || Date.now();
    var R = rank(s);
    return {
      stone: stone(s), build: H.build ? { id: H.build.id, lvl: H.build.lvl, end: H.build.end, left: Math.max(0, H.build.end - now), room: room(H.build.id) } : null,
      harvest: gardenReady(s),
      rooms: ROOMS.map(function (r) {
        var l = lvl(s, r.id), nl = l + 1, c = nl <= MAX ? cost(r, nl) : null, nr = nl <= MAX ? needRank(r, nl) : null;
        return { def: r, lvl: l, max: MAX, now: l ? r.perk(r.vals[l - 1], l) : '', next: nl <= MAX ? r.perk(r.vals[nl - 1], nl) : '', cost: c,
          needRank: nr, needRankName: nr != null ? E.GUILD_RANKS[nr].name : '', locked: nr != null && R < nr,
          building: !!(H.build && H.build.id === r.id) };
      })
    };
  }
  function build(s, id, now) {
    var H = settle(s, now); if (!H) return { error: 'Join the Lantern Guild first.' };
    now = now || Date.now();
    var r = room(id); if (!r) return { error: 'No such room.' };
    if (H.build) return { error: 'The builders are busy with the ' + room(H.build.id).name + '.' };
    var nl = lvl(s, id) + 1; if (nl > MAX) return { error: 'The ' + r.name + ' is already at its best.' };
    var nr = needRank(r, nl); if (rank(s) < nr) return { error: 'Needs guild rank ' + E.GUILD_RANKS[nr].name + '.' };
    var c = cost(r, nl), p = s.player;
    if (p.crystals < c.cr) return { error: 'Not enough crystals.' };
    if (stone(s) < c.st) return { error: 'You need ' + (c.st - stone(s)) + ' more Gate Stone.' };
    p.crystals -= c.cr; p.stone = stone(s) - c.st;
    H.build = { id: id, lvl: nl, start: now, end: now + c.hours * 3600000 };
    I.tally(s, 'houseBuilds');
    I.logMsg(s, 'Guild House: started work on the ' + r.name + ' (level ' + nl + ').');
    return { ok: true, build: H.build };
  }
  // ---------- garden ----------
  function gardenReady(s) { var H = house(s); return !!(H && lvl(s, 'garden') && H.harvestDay !== E.dayKey()); }
  function harvest(s) {
    var H = settle(s); if (!H) return { error: 'Join the Lantern Guild first.' };
    var l = lvl(s, 'garden'); if (!l) return { error: 'Build the Herb Garden first.' };
    if (H.harvestDay === E.dayKey()) return { error: 'You already harvested today.' };
    H.harvestDay = E.dayKey();
    var p = s.player, pot = room('garden').vals[l - 1], ton = Math.max(0, l - 1);
    p.potions = (p.potions || 0) + pot; p.tonics = (p.tonics || 0) + ton;
    I.logMsg(s, 'Herb Garden harvest: +' + pot + ' potions' + (ton ? ', +' + ton + ' tonics' : '') + '.');
    return { ok: true, potions: pot, tonics: ton };
  }
  // ---------- Gate Stone drops ----------
  function addStone(s, n) { if (!n || !s.guild) return 0; s.player.stone = stone(s) + n; I.tally(s, 'stone', n); return n; }
  function battleStone(s, b) {
    if (!s.guild || !b || !b.won || b.stoneDone) return 0;
    var n = 0, gi = b.gate || 0;
    if (b.rewards && b.rewards.first != null && !b.rift && !b.contract) n = Math.round((2 + gi) * (b.rewards.first ? 2 : 1) * (b.rewards.hard ? 1.5 : 1));
    else if (b.rift) n = 5 + gi;
    else if (b.weekly) n = 15;
    else if (b.raid) n = 4;
    else if (b.contract) n = 2;
    else if (b.guild && b.guild.kind === 'order') n = 2;
    else if (b.guild && b.guild.kind === 'trial') n = 10;
    b.stoneDone = true;
    if (n) { addStone(s, n); b.stone = n; if (b.rewards) b.rewards.stone = n; if (b.log) b.log.push('+' + n + ' Gate Stone for the Guild House.'); }
    return n;
  }
  var act0 = E.act;
  E.act = function (s, b) {
    var r = act0.apply(this, arguments);
    try { if (b && b.over && b.won) battleStone(s, b); } catch (e) { }
    return r;
  };
  var collect0 = E.guildCollect;
  if (collect0) E.guildCollect = function (s, i, now) {
    var x = s.guild && s.guild.exps && s.guild.exps[+i], hours = x ? ((E.GUILD_EXPEDITIONS.filter(function (e) { return e.id === x.id; })[0] || {}).hours || 1) : 0;
    var r = collect0.apply(this, arguments);
    if (r && r.ok && r.result) { var n = Math.max(1, Math.round(hours / 2)) * (r.result.success ? 1 : 0.5); r.result.stone = addStone(s, Math.max(1, Math.round(n))); }
    return r;
  };
  // ---------- perks ----------
  var jp0 = E.jobPerk;
  E.jobPerk = function (s, key) {
    var n = jp0 ? jp0.apply(this, arguments) : 0;
    if (!s || !s.guild) return n;
    if (key === 'shopDisc') n += val(s, 'quarter');
    else if (key === 'expFast') n += val(s, 'spire');
    else if (key === 'meritPlus') n += Math.round(val(s, 'spire') / 2);
    return n;
  };
  var cb0 = hooks.classBonus;
  hooks.classBonus = function (s) {
    var c = cb0 ? cb0(s) : {}, t = s && s.guild ? val(s, 'training') : 0;
    if (!t) return c;
    var o = {}; Object.keys(c).forEach(function (k) { o[k] = c[k]; });
    o.allyAtk = (o.allyAtk || 0) + t; o.allyHp = (o.allyHp || 0) + t;
    return o;
  };
  hooks.xpMult = function (s) { return 1 + val(s, 'library') / 100; };
  hooks.upgShardDisc = function (s) { return val(s, 'forge'); };
  hooks.stipendMult = function (s) { return 1 + val(s, 'treasury') / 100; };
  // Mythos Den: share XP with party Mythos who sat out (and everyone else at level 3)
  hooks.afterAllies = function (s, b, out) {
    var l = lvl(s, 'den'); if (!l || !b || !(b.called || []).length) return;
    var got = (out || []).map(function (o) { return o.xp || o.amt || 0; }).filter(function (x) { return x > 0; });
    var avg = got.length ? got.reduce(function (a, c) { return a + c; }, 0) / got.length : 0;
    if (!avg) {
      var gi = b.gate || 0; avg = (10 + (b.won ? 15 : 0)) * (1 + gi * 0.35);
    }
    var share = room('den').vals[l - 1] / 100, party = (s.party && s.party.ids) || [], called = {};
    b.called.forEach(function (id) { called[id] = true; });
    Object.keys(s.allies || {}).forEach(function (id) {
      if (called[id]) return;
      var f = party.indexOf(id) >= 0 ? share : l >= 3 ? 0.2 : 0;
      if (f > 0 && E.addAllyXp) E.addAllyXp(s, id, Math.max(1, Math.round(avg * f)), null);
    });
  };
  var ready0 = E.guildReady;
  if (ready0) E.guildReady = function (s, now) { var n = ready0.apply(this, arguments); if (s.guild) { settle(s, now); if (gardenReady(s)) n++; } return n; };
  E.HOUSE_ROOMS = ROOMS; E.houseInfo = info; E.houseBuild = build; E.houseHarvest = harvest; E.houseLvl = lvl; E.houseVal = val; E.houseSettle = settle;
  E.houseAddStone = addStone;
  return E;
});
