/* v4.7 zodiac raids. A raid boss rotates every 3 days through the 12 zodiac spirits. Raids use their own stamina
   (Raid Sigils). Each fight has a turn limit; damage you deal adds up over the 3-day cycle and unlocks tiered rewards.
   Beating the boss inside the limit rolls a catch: 3% the first time, +2% for every earlier win against that boss,
   up to 25%. In its last quarter of HP the boss rages. Installs like the other modules. Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  var ORDER = ['ariox', 'taurok', 'gemmira', 'cancrys', 'leonar', 'virenne', 'librael', 'scorvex', 'sagitta', 'capricel', 'aquarion', 'piscera'];
  var CYCLE_DAYS = 3, UNLOCK_LVL = 10, TURNS = 12;
  var SIG_MAX = 3, SIG_HOURS = 8, SIG_MS = SIG_HOURS * 3600000;
  var CATCH_BASE = 0.03, CATCH_STEP = 0.02, CATCH_CAP = 0.25;
  var RAGE_AT = 0.25, RAGE_ATK = 1.6;
  // Cycle damage goals, as multiples of the boss's max HP (one fight that wins deals 1.0).
  var TIERS = [
    { at: 0.5, name: 'Scout', r: function (L) { return { cr: 50 + L * 2, shards: 2 }; } },
    { at: 1.5, name: 'Challenger', r: function (L) { return { cr: 90 + L * 3, shards: 3, bag: 'energy_s' }; } },
    { at: 3, name: 'Starbreaker', r: function (L) { return { cr: 140 + L * 4, shards: 5, bag: 'tome' }; } },
    { at: 5, name: 'Constellation Hunter', r: function (L) { return { cr: 200 + L * 5, shards: 6, item: 'legendary' }; } },
    { at: 8, name: 'Zodiac Slayer', r: function (L) { return { cr: 300 + L * 8, shards: 10, item: 'legendary', title: 'Zodiac Slayer' }; } }
  ];

  function dayNum(day) { var p = day.split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function dayFromNum(n) { var d = new Date(n * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function cycleOf(day) { return Math.floor(dayNum(day) / CYCLE_DAYS); }
  function ensure(s, now) {
    now = now || Date.now();
    var R = s.raid = s.raid || { sig: SIG_MAX, sigAt: now, defeats: {}, wins: 0 };
    R.defeats = R.defeats || {};
    // sigils refill over time, also while the app is closed
    if (R.sig >= SIG_MAX) R.sigAt = now;
    else { var n = Math.floor((now - (R.sigAt || now)) / SIG_MS); if (n > 0) { R.sig = Math.min(SIG_MAX, R.sig + n); R.sigAt = R.sig >= SIG_MAX ? now : R.sigAt + n * SIG_MS; } }
    var c = cycleOf(E.dayKey());
    if (R.cycle !== c) { R.cycle = c; R.dmg = 0; R.got = {}; R.kills = 0; }
    return R;
  }
  function bossId(s) { return ORDER[((cycleOf(E.dayKey()) % ORDER.length) + ORDER.length) % ORDER.length]; }
  function bossLevel(s) { return Math.min(128, Math.max(12, I.plv(s) + 4)); }
  function catchChance(s, id) { var R = ensure(s); return Math.min(CATCH_CAP, CATCH_BASE + CATCH_STEP * (R.defeats[id] || 0)); }
  function makeBoss(s) {
    var id = bossId(s), d = E.allyDef(id), lv = bossLevel(s);
    var u = I.enemyUnit(d.name.split(',')[0], lv, true, 'sp:' + id + ':2', d.el);
    var RT = I.BOSS_TUNE.raid; u.hp = u.maxHp = Math.round(u.maxHp * Math.min(RT.hpMax, RT.hp0 + lv * RT.hpL)); u.atk *= RT.atk0 + Math.min(0.3, lv / 300); u.def *= 1.15; u.raidBoss = true; u.noStun = true;
    return u;
  }
  function info(s, now) {
    var R = ensure(s, now), id = bossId(s), d = E.allyDef(id), c = cycleOf(E.dayKey());
    var endDay = dayFromNum((c + 1) * CYCLE_DAYS), k = endDay.split('-');
    var ends = new Date(+k[0], +k[1] - 1, +k[2], E.getResetHour ? E.getResetHour() : 0, 0, 0, 0).getTime();
    var hp = makeBoss(s).maxHp;
    return { id: id, def: d, name: d.name.split(',')[0], form: d.name, el: d.el, level: bossLevel(s), maxHp: hp, sig: R.sig, sigMax: SIG_MAX,
      nextSig: R.sig >= SIG_MAX ? 0 : Math.max(0, R.sigAt + SIG_MS - (now || Date.now())), dmg: R.dmg || 0, pct: (R.dmg || 0) / hp,
      tiers: TIERS.map(function (t, i) { return { i: i, at: t.at, name: t.name, reward: t.r(I.plv(s)), reached: (R.dmg || 0) >= t.at * hp, claimed: !!R.got[i] }; }),
      chance: catchChance(s, id), defeats: R.defeats[id] || 0, owned: !!s.allies[id], kills: R.kills || 0, endsAt: ends,
      locked: I.plv(s) < UNLOCK_LVL, unlockLvl: UNLOCK_LVL, turns: TURNS, next: ORDER[(ORDER.indexOf(id) + 1) % ORDER.length] };
  }
  function start(s) {
    var R = ensure(s);
    if (I.plv(s) < UNLOCK_LVL) return { error: 'Raids open at Lv ' + I.showLv(UNLOCK_LVL) + '.' };
    if (R.sig <= 0) return { error: 'No Raid Sigils left. One refills every ' + SIG_HOURS + ' hours.' };
    var boss = makeBoss(s), id = bossId(s), d = E.allyDef(id), dd = I.derived(s);
    if (R.sig >= SIG_MAX) R.sigAt = Date.now();
    R.sig -= 1;
    var b = I.newBattle(s, dd, { noGap: true, gate: 0, waves: 1, enemies: [boss], title: 'Raid: ' + d.name.split(',')[0] });
    b.wave = 0; b.raid = { id: id, start: boss.maxHp, turns: TURNS, dealt: 0 }; b.noLoot = true;
    b.log.unshift('The stars align. ' + d.name.split(',')[0] + ', one of the Twelve who kept the sky shut, descends to test you. You have ' + TURNS + ' turns.');
    I.logMsg(s, 'Raid on ' + d.name.split(',')[0] + '.');
    return { battle: b };
  }
  function commit(s, b) {
    if (!b.raid || b.raid.done) return;
    var e = b.enemies[0], dealt = Math.max(0, Math.round(b.raid.start - Math.max(0, e.hp)));
    b.raid.dealt = dealt; b.raid.done = true;
    var R = ensure(s); R.dmg = (R.dmg || 0) + dealt;
    I.tally(s, 'raidFights'); I.tally(s, 'raidDamage', dealt);
  }
  hooks.finishRaid = function (s, b) {
    commit(s, b);
    var R = ensure(s), id = b.raid.id, d = E.allyDef(id), p = s.player, L = I.plv(s), ev = [];
    var chance = catchChance(s, id), caught = null;
    if (!s.allies[id] && I.rng() < chance) {
      s.allies[id] = { lvl: Math.max(1, Math.min(E.MAX_ALLY_LVL, Math.round(p.level * 0.6))), xp: 0, bond: 0 };
      caught = d.name.split(',')[0]; I.tally(s, 'zodiac');
      I.logMsg(s, caught + ', a zodiac Mythos, joined you!');
    } else if (s.allies[id]) {
      s.essence = s.essence || {}; s.essence[id] = (s.essence[id] || 0) + 6;
    }
    R.defeats[id] = (R.defeats[id] || 0) + 1; R.kills = (R.kills || 0) + 1; R.wins = (R.wins || 0) + 1;
    I.tally(s, 'raidWins');
    var cr = 120 + L * 4, shards = 4, xp = 150 + L * 6;
    p.crystals += cr; p.shards = (p.shards || 0) + shards; I.gainXp(s, xp, ev);
    return { cr: cr, xp: xp, shards: shards, potion: 0, events: ev, item: null, raid: true, caught: caught, chance: chance, owned: !caught && !!s.allies[id],
      dealt: b.raid.dealt, spirits: I.finishAllies(s, b) };
  };
  function claimTier(s, i) {
    var inf = info(s), t = inf.tiers[+i];
    if (!t) return { error: 'No such reward.' };
    if (!t.reached) return { error: 'Deal more damage to reach it.' };
    if (t.claimed) return { error: 'Already claimed.' };
    var p = s.player, r = t.reward, ev = [], out = { cr: r.cr, shards: r.shards };
    s.raid.got[t.i] = true;
    p.crystals += r.cr; p.shards = (p.shards || 0) + (r.shards || 0);
    if (r.bag) { p.bag = p.bag || {}; p.bag[r.bag] = (p.bag[r.bag] || 0) + 1; out.bag = r.bag; }
    if (r.item) { var it = I.makeItem(s, I.lootTier(I.plv(s)), r.item); if (I.addItem(s, it)) out.item = it; else p.crystals += 150; }
    if (r.title && s.titles && s.titles.indexOf(r.title) < 0) { s.titles.push(r.title); out.title = r.title; }
    I.logMsg(s, 'Raid reward: ' + t.name + ' (+' + r.cr + ' crystals).');
    return { ok: true, tier: t, reward: out, events: ev };
  }
  // The turn limit and the rage boost ride on every action of a raid battle.
  var act0 = E.act;
  E.act = function (s, b, a) {
    var r = act0.apply(this, arguments);
    if (b && b.raid && !b.raid.done) {
      var e = b.enemies[0];
      if (e && e.hp > 0 && !e.rage && e.hp <= e.maxHp * RAGE_AT) {
        e.rage = true; e.atk *= RAGE_ATK; e.def *= 0.9; e.stun = 0;
        b.log.push(e.name + ' flies into a RAGE! Its attacks hit far harder.');
        b.fx = b.fx || []; b.fx.push({ k: 'rage', tgt: 'E0' });
      }
      if (e && e.stun > 0 && e.noStun) e.stun = 0;
      if (!b.over && b.turn >= b.raid.turns) {
        b.over = true; b.won = false; b.raidTimeout = true;
        b.log.push('The stars shift. ' + e.name + ' withdraws into the sky.');
        I.finishAllies(s, b);
      }
      if (b.over) commit(s, b);
    }
    return r;
  };
  E.RAID_ORDER = ORDER; E.RAID_TIERS = TIERS; E.RAID_SIG_MAX = SIG_MAX; E.RAID_SIG_HOURS = SIG_HOURS; E.RAID_UNLOCK = UNLOCK_LVL; E.RAID_CYCLE_DAYS = CYCLE_DAYS;
  E.raidInfo = info; E.startRaid = start; E.claimRaidTier = claimTier; E.raidEnsure = ensure; E.raidCatchChance = catchChance;
  return E;
});
