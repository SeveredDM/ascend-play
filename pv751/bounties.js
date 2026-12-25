/* v4.4 bounties: daily and weekly tasks for doing specific things in the game.
   Progress is counted from the game's own tallies, measured from the moment the day or week began.
   Installs on the engine like the other modules: require('bounties.js')(Engine) in Node, or root.Engine in the app. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i;
  // key = tally name, n = [daily count, weekly count] (0 = not offered there), min = player level needed
  var POOL = [
    { key: 'quests', icon: 'scroll-unfurled', n: [3, 25], t: 'Finish {n} quests' },
    { key: 'kills', icon: 'crossed-swords', n: [15, 120], t: 'Defeat {n} creatures' },
    { key: 'wins', icon: 'sword-brandish', n: [4, 30], t: 'Win {n} battles' },
    { key: 'rooms', icon: 'dungeon-gate', n: [6, 40], t: 'Explore {n} chambers inside Gates' },
    { key: 'clears', icon: 'magic-portal', n: [1, 5], t: 'Clear {n} Gate{s} to the boss' },
    { key: 'wildFights', icon: 'flat-paw-print', n: [3, 20], t: 'Win {n} wild fights on the map' },
    { key: 'catches', icon: 'ghost-ally', n: [1, 4], t: 'Catch {n} wild Mythos{s}' },
    { key: 'bonds', icon: 'hearts', n: [2, 12], t: 'Bond with your Mythos {n} times' },
    { key: 'trains', icon: 'upgrade', n: [2, 10], t: 'Train a Mythos {n} times' },
    { key: 'fieldUses', icon: 'magic-swirl', n: [2, 10], t: 'Use field abilities {n} times', min: 10 },
    { key: 'shopBuys', icon: 'two-coins', n: [1, 6], t: 'Buy {n} thing{s} at the shop' },
    { key: 'contracts', icon: 'scroll-quill', n: [1, 5], t: 'Finish {n} contract{s}' },
    { key: 'townDailies', icon: 'village', n: [1, 4], t: 'Help a townsperson {n} time{s}' },
    { key: 'rifts', icon: 'vortex', n: [0, 1], t: 'Seal {n} Rift Gate{s}', min: 10 },
    { key: 'hardClears', icon: 'daemon-skull', n: [0, 2], t: 'Clear {n} Gate{s} on Hard', min: 15 },
    { key: 'allclear', icon: 'sun', n: [0, 5], t: 'Finish every daily quest on {n} days', always: true }
  ];
  var DAILY_N = 3, WEEKLY_N = 4;
  function tl(s, k) {
    if (k === 'allclear') return 0;
    return (s.tally && s.tally[k]) || 0;
  }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mul(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pickSet(s, slot, seedStr, count) {
    var L = E._i.plv(s), r = mul(hash(seedStr + ':' + (s.duelId || s.player.name || 'h')));
    var opts = POOL.filter(function (b) { return b.n[slot] > 0 && !b.always && (!b.min || L >= b.min); });
    var out = POOL.filter(function (b) { return slot === 1 && b.always; }).map(function (b) { return b.key; });
    while (out.length < count && opts.length) { var i = Math.floor(r() * opts.length); out.push(opts[i].key); opts.splice(i, 1); }
    return out;
  }
  function def(k) { return POOL.filter(function (b) { return b.key === k; })[0]; }
  function snap(s) { var o = {}; POOL.forEach(function (b) { o[b.key] = tl(s, b.key); }); return o; }
  function ensure(s) {
    var B = s.bounty = s.bounty || {}, day = E.dayKey(), wk = E.weekStart ? E.weekStart(day) : day;
    if (B.day !== day) { B.day = day; B.base = snap(s); B.picks = pickSet(s, 0, 'd' + day, DAILY_N); B.got = {}; B.bonus = false; }
    if (B.week !== wk) { B.week = wk; B.wbase = snap(s); B.wpicks = pickSet(s, 1, 'w' + wk, WEEKLY_N); B.wgot = {}; B.wbonus = false; }
    B.picks = (B.picks || []).filter(function (k) { return def(k); }); B.wpicks = (B.wpicks || []).filter(function (k) { return def(k); });
    return B;
  }
  function weekClears(s) {
    if (!E.habitWeeks) return 0;
    var W = E.habitWeeks(s, 1); return W.length ? W[W.length - 1].clears : 0;
  }
  function reward(s, slot, i) {
    var L = E._i.plv(s);
    if (slot === 0) {
      var kind = ['energy', 'potion', 'seal'][i % 3];
      return { cr: 15 + L, xp: 15 + L * 2, energy: kind === 'energy' ? 15 : 0, potions: kind === 'potion' ? 1 : 0, seals: kind === 'seal' ? 1 : 0 };
    }
    return { cr: 80 + L * 4, xp: 70 + L * 5, shards: 3, energy: 0, potions: i % 2 ? 2 : 0, seals: i % 2 ? 0 : 2 };
  }
  var BONUS = [
    function (s) { var L = E._i.plv(s); return { cr: 40 + L * 2, xp: 40 + L * 3, shards: 2, energy: 20, label: 'Daily chest' }; },
    function (s) { var L = E._i.plv(s); return { cr: 200 + L * 6, xp: 200 + L * 8, shards: 8, bag: 'tome', shield: 1, label: 'Weekly vault' }; }
  ];
  function list(s, slot) {
    var B = ensure(s), picks = slot ? B.wpicks : B.picks, base = slot ? B.wbase : B.base, got = slot ? B.wgot : B.got;
    return picks.map(function (k, i) {
      var d = def(k); if (!d) return null;
      var need = d.n[slot], have = k === 'allclear' ? weekClears(s) : Math.max(0, tl(s, k) - (base[k] || 0));
      return { slot: slot, i: i, key: k, icon: d.icon, text: d.t.replace('{n}', need).replace('{s}', need === 1 ? '' : 's').replace(/ 1 time$/, ' once'), need: need, have: Math.min(need, have),
        done: have >= need, claimed: !!got[i], reward: reward(s, slot, i) };
    }).filter(Boolean);
  }
  function give(s, r, ev) {
    var p = s.player;
    p.crystals += r.cr || 0;
    if (r.energy) p.energy = Math.min(100, (p.energy || 0) + r.energy);
    if (r.potions) p.potions = (p.potions || 0) + r.potions;
    if (r.seals) p.seals = (p.seals || 0) + r.seals;
    if (r.shards) p.shards = (p.shards || 0) + r.shards;
    if (r.shield) p.shields = Math.min(E.MAX_SHIELDS || 2, (p.shields || 0) + r.shield);
    if (r.bag) { p.bag = p.bag || {}; p.bag[r.bag] = (p.bag[r.bag] || 0) + 1; }
    if (r.xp) I.gainXp(s, r.xp, ev);
  }
  function claimBounty(s, slot, i) {
    slot = +slot ? 1 : 0; i = +i;
    var L = list(s, slot), b = L[i]; if (!b) return { error: 'No such bounty.' };
    if (!b.done) return { error: 'Not finished yet.' };
    if (b.claimed) return { error: 'Already claimed.' };
    var B = s.bounty, ev = [];
    (slot ? B.wgot : B.got)[i] = true;
    give(s, b.reward, ev); I.tally(s, 'bounties');
    I.logMsg(s, (slot ? 'Weekly' : 'Daily') + ' bounty: ' + b.text + ' (+' + b.reward.cr + ' crystals).');
    return { ok: true, bounty: b, reward: b.reward, events: ev };
  }
  function bonusState(s, slot) {
    var L = list(s, slot), B = ensure(s);
    var all = L.length && L.every(function (b) { return b.claimed; });
    return { ready: all && !(slot ? B.wbonus : B.bonus), claimed: !!(slot ? B.wbonus : B.bonus), left: L.filter(function (b) { return !b.claimed; }).length, reward: BONUS[slot](s) };
  }
  function claimBonus(s, slot) {
    slot = +slot ? 1 : 0;
    var st = bonusState(s, slot); if (!st.ready) return { error: st.claimed ? 'Already opened.' : 'Claim every bounty first.' };
    var ev = []; if (slot) s.bounty.wbonus = true; else s.bounty.bonus = true;
    give(s, st.reward, ev);
    I.logMsg(s, st.reward.label + ' opened (+' + st.reward.cr + ' crystals).');
    return { ok: true, reward: st.reward, events: ev };
  }
  function ready(s) {
    var n = 0;
    [0, 1].forEach(function (slot) { list(s, slot).forEach(function (b) { if (b.done && !b.claimed) n++; }); if (bonusState(s, slot).ready) n++; });
    return n;
  }
  function endsAt(slot) {
    var day = E.dayKey();
    if (!slot) return E.dayEnd ? E.dayEnd() : 0;
    var ws = E.weekStart ? E.weekStart(day) : day, k = E.addDays(ws, 6).split('-');
    return new Date(+k[0], +k[1] - 1, +k[2] + 1, E.getResetHour ? E.getResetHour() : 0, 0, 0, 0).getTime();
  }
  // Count the actions that have no tally of their own yet.
  var wrap = function (name, key, ok) {
    var f = E[name]; if (typeof f !== 'function') return;
    E[name] = function (s) { var r = f.apply(this, arguments); if (ok(r)) I.tally(s, key); return r; };
  };
  wrap('shopBuy', 'shopBuys', function (r) { return r && r.ok; });
  wrap('trainAlly', 'trains', function (r) { return !!r; });
  // v7.1: chambers are tallied by dungeonStep itself

  E.BOUNTY_POOL = POOL; E.bounties = list; E.bountyEnsure = ensure; E.claimBounty = claimBounty; E.bountyBonus = bonusState; E.claimBountyBonus = claimBonus;
  E.bountiesReady = ready; E.bountyEndsAt = endsAt;
  return E;
});
