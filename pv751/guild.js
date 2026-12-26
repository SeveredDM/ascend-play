/* v4.8 the Lantern Guild of Veyl Harbor. Join at Lv 5, earn merit from almost everything you do, pass a rank trial
   at each step, and climb from Recruit to Guild Master. From Initiate up the guild can recruit townsfolk; recruits
   go on timed expeditions (real time, also while the app is closed) and come back with loot, merit and experience.
   Installs like the other modules, after town.js. Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  var JOIN_LVL = 5;
  // merit = total needed, lvl = highest level reached, slots = recruits you can keep, exp = expeditions at once,
  // pay = base of the daily stipend, examiner = who tests you for this rank (a resident of Veyl Harbor, or Maren).
  // v7.6: the road runs to the Lv 250 cap. The first seven ranks keep their places (old saves keep their rank), their
  // level and merit needs are spread out, and four ranks past Guild Master lead the Lantern halls of every land.
  var RANKS = [
    { name: 'Recruit', merit: 0, lvl: 5, slots: 0, exp: 0, pay: 15 },
    { name: 'Initiate', merit: 100, lvl: 8, slots: 2, exp: 1, pay: 30, examiner: 'wyll', title: 'Lantern Initiate' },
    { name: 'Warden', merit: 400, lvl: 16, slots: 3, exp: 1, pay: 50, examiner: 'hesper', title: 'Lantern Warden' },
    { name: 'Officer', merit: 1000, lvl: 26, slots: 4, exp: 2, pay: 75, examiner: 'draven', title: 'Lantern Officer' },
    { name: 'Captain', merit: 2000, lvl: 38, slots: 6, exp: 2, pay: 110, examiner: 'maren', title: 'Lantern Captain' },
    { name: 'Commander', merit: 3500, lvl: 52, slots: 8, exp: 3, pay: 150, examiner: 'ysolde', title: 'Lantern Commander' },
    { name: 'Guild Master', merit: 5500, lvl: 66, slots: 10, exp: 4, pay: 220, examiner: 'aldric', title: 'Guild Master' },
    { name: 'Tide Marshal', merit: 8500, lvl: 82, slots: 10, exp: 4, pay: 280, examiner: 'marrow', exTown: 'cindral', title: 'Tide Marshal', far: 'the Shattered Isles' },
    { name: 'Sky Marshal', merit: 12500, lvl: 98, slots: 10, exp: 4, pay: 340, examiner: 'halvard', exTown: 'aerie', title: 'Sky Marshal', far: 'Skyreach' },
    { name: 'High Lantern', merit: 17500, lvl: 114, slots: 10, exp: 4, pay: 410, examiner: 'aldric', title: 'High Lantern' },
    { name: 'Lantern Eternal', merit: 24000, lvl: 130, slots: 10, exp: 4, pay: 500, examiner: 'aldric', title: 'Lantern Eternal' }
  ];
  // Merit for things the game already counts, so everything you do after joining moves you up.
  var MERIT = { quests: 4, clears: 25, hardClears: 40, rifts: 40, wildFights: 2, raidFights: 10, raidWins: 50, bounties: 8, contracts: 10,
    townDailies: 6, sideQuests: 15, weeklyBoss: 60, crimson: 30, hollowFound: 30, trialWins: 10, dailyChests: 3, catches: 5, legendSteps: 25 };
  var EXPEDITIONS = [
    { id: 'patrol', name: 'Coastal Patrol', icon: 'stone-tower', hours: 1, need: 10, pref: 'shield', rank: 1, merit: 10, cr: [25, 1], desc: 'Walk the cliffs and chase off whatever crawled out of the surf.' },
    { id: 'salvage', name: 'Wreck Salvage', icon: 'open-treasure-chest', hours: 3, need: 28, pref: 'scout', rank: 1, merit: 22, cr: [60, 2], shards: 3, desc: 'Gate storms keep dropping ships on the reef. Get there first.' },
    { id: 'ward', name: 'Fever Ward', icon: 'heart-plus', hours: 3, need: 28, pref: 'healer', rank: 2, merit: 26, cr: [45, 2], potions: 2, desc: 'Run the sick ward in the old quarter through a fever night.' },
    { id: 'cull', name: 'Beast Cull', icon: 'wolf-head', hours: 6, need: 55, pref: 'blade', rank: 2, merit: 40, cr: [110, 3], shards: 4, item: 0.35, desc: 'Thin out a beast pack before it reaches the farms.' },
    { id: 'ruins', name: 'Drowned Ruins', icon: 'medieval-gate', hours: 6, need: 55, pref: 'arcane', rank: 3, merit: 45, cr: [100, 3], seals: 2, item: 0.35, desc: 'Read the old wards and bring back what they guard.' },
    { id: 'escort', name: 'Caravan Escort', icon: 'horse-head', hours: 8, need: 75, pref: 'shield', rank: 4, merit: 60, cr: [170, 4], shards: 5, potions: 2, desc: 'Take a supply caravan safely over the pass.' },
    { id: 'scout', name: 'Gate Scouting', icon: 'magic-portal', hours: 12, need: 110, pref: 'scout', rank: 5, merit: 95, cr: [260, 6], shards: 8, item: 0.6, epic: true, desc: 'Map a Gate before the Guild sends hunters in.' }
  ];
  var BOARD_N = 3, MAX_RECRUIT_LVL = 50;
  // Rank trials are timed sparring matches: bring the examiner down inside the turn limit.
  var TRIAL_TURNS = 15, TRIAL_ENERGY = 5, TRIAL_HP = [2.2, 0.2, 0.22], TRIAL_ATK = [1.1, 0.15];

  function rankIdx(G) { return Math.max(0, Math.min(RANKS.length - 1, G.rank | 0)); }
  function peak(s) { var p = s.player; return Math.max(I.plv(s), (p.prestige || 0) > 0 ? 50 : 0, (s.guild && s.guild.peak) || 0); }
  function snap(s) { var o = {}; Object.keys(MERIT).forEach(function (k) { o[k] = (s.tally && s.tally[k]) || 0; }); return o; }
  function ensure(s) {
    var G = s.guild;
    if (!G) return null;
    G.recruits = G.recruits || []; G.exps = G.exps || []; G.base = G.base || snap(s); G.bonus = G.bonus || 0;
    G.peak = Math.max(G.peak || 0, I.plv(s));
    var day = E.dayKey();
    if (G.day !== day) { G.day = day; G.paid = false; G.board = boardFor(s, day); G.boardDone = {}; }
    return G;
  }
  function merit(s) {
    var G = s.guild; if (!G) return 0;
    var m = 0;
    Object.keys(MERIT).forEach(function (k) { m += MERIT[k] * Math.max(0, ((s.tally && s.tally[k]) || 0) - ((G.base && G.base[k]) || 0)); });
    m *= 1 + (E.jobPerk ? E.jobPerk(s, 'meritPlus') : 0) / 100;
    return Math.floor(m + (G.bonus || 0));
  }
  function join(s) {
    if (s.guild) return { error: 'You are already in the Lantern Guild.' };
    if (peak(s) < JOIN_LVL) return { error: 'The Guild takes hunters from Lv ' + I.showLv(JOIN_LVL) + '.' };
    s.guild = { rank: 0, joined: Date.now() };
    ensure(s); I.tally(s, 'guildJoin');
    I.logMsg(s, 'You joined the Lantern Guild of Veyl Harbor as a Recruit.');
    return { ok: true };
  }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // Daily guild board: three orders. Hunts are fights; donations trade crystals or shards for merit.
  var FOES = [
    ['Reef Ghoul', 'water'], ['Harbor Wight', 'shadow'], ['Cinder Smuggler', 'fire'], ['Gale Harpy', 'storm'], ['Rime Lurker', 'frost'],
    ['Quarry Brute', 'earth'], ['Lantern Thief', 'shadow'], ['Gilded Mimic', 'light'], ['Tide Leech', 'water'], ['Ash Hound', 'fire']
  ];
  function boardFor(s, day) {
    var h = hash('gb' + day + (s.player.name || '')), out = [];
    for (var i = 0; i < BOARD_N; i++) {
      var r = (h >>> (i * 7)) & 127, kind = i === 0 ? 'hunt' : i === 1 ? 'donate' : (h & 1 ? 'hunt' : 'shards');
      var f = FOES[(h + i * 3) % FOES.length];
      out.push(kind === 'hunt' ? { kind: 'hunt', foe: f[0], el: f[1] } : { kind: kind });
    }
    return out;
  }
  function orderInfo(s, i) {
    var G = ensure(s), o = G.board[i], L = I.plv(s), R = rankIdx(G); if (!o) return null;
    var done = !!G.boardDone[i];
    if (o.kind === 'hunt') {
      // v7.7: bounties are Mythos gone rogue near town, never made-up beasts
      var bid = E.bountyFoe ? E.bountyFoe(o.el, hash(o.foe + i + (G.day || ''))) : null;
      if (bid) { var bl = Math.max(1, I.plv(s) + 1), bf = E.foeFormAt(bl); o.mid = bid; o.mform = bf; o.mname = 'Rogue ' + E.foeFormName(bid, bf); }
    }
    if (o.kind === 'hunt') return { i: i, kind: 'hunt', title: 'Bounty: ' + (o.mname || o.foe), text: 'A ' + (o.mname || o.foe) + ' is scaring people near the harbor. Drive it back into the wild.', energy: 4, merit: 30 + R * 5, cr: 40 + L * 2, foe: o.mname || o.foe, el: o.el, done: done };
    if (o.kind === 'donate') { var c = 60 + L * 3; return { i: i, kind: 'donate', title: 'Supply the Guild', text: 'Pay for lamp oil, rope and potions for the night crews.', cost: c, merit: 25 + R * 4, done: done }; }
    return { i: i, kind: 'shards', title: 'Arm the Guild', text: 'Hand over Forge Shards for the Guild armory.', cost: 3, merit: 35 + R * 5, done: done };
  }
  function doOrder(s, i) {
    var G = ensure(s); if (!G) return { error: 'Join the Guild first.' };
    var o = orderInfo(s, +i), p = s.player; if (!o) return { error: 'No such order.' };
    if (o.done) return { error: 'That order is done for today.' };
    if (o.kind === 'donate') {
      if (p.crystals < o.cost) return { error: 'Not enough crystals.' };
      p.crystals -= o.cost; G.boardDone[o.i] = true; G.bonus += o.merit; I.tally(s, 'guildOrders');
      I.logMsg(s, 'Guild order: ' + o.title + ' (+' + o.merit + ' merit).'); return { ok: true, order: o };
    }
    if (o.kind === 'shards') {
      if ((p.shards || 0) < o.cost) return { error: 'You need ' + o.cost + ' Forge Shards.' };
      p.shards -= o.cost; G.boardDone[o.i] = true; G.bonus += o.merit; I.tally(s, 'guildOrders');
      I.logMsg(s, 'Guild order: ' + o.title + ' (+' + o.merit + ' merit).'); return { ok: true, order: o };
    }
    if ((p.energy || 0) < o.energy) return { error: 'You need ' + o.energy + ' energy.' };
    p.energy -= o.energy;
    var lv = Math.max(1, I.plv(s) + 1), e = I.enemyUnit(o.mname || o.foe, lv, true, o.mid ? 'sp:' + o.mid + ':' + o.mform : null, o.el);
    if (o.mid) { e.spirit = o.mid; e.el = (E.allyDef(o.mid) || {}).el || o.el; }
    e.hp = e.maxHp = Math.round(e.maxHp * 1.6);
    var b = I.newBattle(s, I.derived(s), { gate: 0, waves: 1, enemies: [e], title: o.title });
    b.wave = 0; b.guild = { kind: 'order', i: o.i }; b.finishHook = 'finishGuild'; b.noLoot = true;
    b.log.unshift('Guild bounty: ' + (o.mname || o.foe) + '.');
    return { battle: b };
  }
  function canPromote(s) {
    var G = ensure(s); if (!G) return { ok: false, why: 'join' };
    var R = rankIdx(G), nx = RANKS[R + 1]; if (!nx) return { ok: false, why: 'top' };
    var m = merit(s);
    if (m < nx.merit) return { ok: false, why: 'merit', need: nx.merit - m, next: nx };
    if (peak(s) < nx.lvl) return { ok: false, why: 'level', need: nx.lvl, next: nx };
    return { ok: true, next: nx };
  }
  function examiner(r) { var id = RANKS[r].examiner; if (RANKS[r].exTown) return E.townPerson(RANKS[r].exTown, id) || E.townPerson('veyl', 'aldric'); return id === 'maren' ? (E.NPCS.filter(function (n) { return n.id === 'maren'; })[0] || { id: 'maren', name: 'Maren Oake' }) : E.townPerson('veyl', id); }
  function startTrial(s) {
    var c = canPromote(s); if (!c.ok) return { error: c.why === 'merit' ? 'You need ' + c.need + ' more merit.' : c.why === 'level' ? 'You need to reach Lv ' + I.showLv(c.need) + ' first.' : c.why === 'top' ? 'You already lead the Guild.' : 'Join the Guild first.' };
    if ((s.player.energy || 0) < TRIAL_ENERGY) return { error: 'A rank trial costs ' + TRIAL_ENERGY + ' energy.' };
    s.player.energy -= TRIAL_ENERGY;
    var G = s.guild, R = rankIdx(G) + 1, ex = examiner(R), id = RANKS[R].examiner;
    var lv = Math.min(128, Math.max(peak(s), I.plv(s)) + 2 + R), e = I.enemyUnit(ex.name, lv, true, id === 'maren' ? 'v:maren' : 't:veyl/' + id, ex.el || 'light');
    var RT = I.BOSS_TUNE.rank; e.hp = e.maxHp = Math.round(e.maxHp * Math.max(RT.hp0, RT.hp1 + lv * RT.hpL)); e.atk *= RT.atk0 + R * RT.atkR; e.noStun = R >= 4;
    var b = I.newBattle(s, I.derived(s), { gate: 0, waves: 1, enemies: [e], title: 'Rank Trial: ' + RANKS[R].name });
    b.wave = 0; b.guild = { kind: 'trial', rank: R, who: ex.name, turns: TRIAL_TURNS }; b.finishHook = 'finishGuild'; b.noLoot = true; b.noFlee = false;
    b.log.unshift(ex.name + ' steps into the training ring. "Show me ' + (/^[AEIOU]/.test(RANKS[R].name) ? 'an ' : 'a ') + RANKS[R].name + '. You have ' + TRIAL_TURNS + ' turns."');
    return { battle: b };
  }
  hooks.finishGuild = function (s, b) {
    var G = ensure(s), p = s.player, L = I.plv(s), ev = [], g = b.guild, out = { cr: 0, xp: 0, shards: 0, potion: 0, events: ev, guild: g };
    if (g.kind === 'order') {
      var o = orderInfo(s, g.i);
      G.boardDone[g.i] = true; G.bonus += o.merit; I.tally(s, 'guildOrders');
      out.cr = o.cr; out.xp = 30 + L * 2; out.merit = o.merit; p.crystals += out.cr; I.gainXp(s, out.xp, ev);
      out.line = 'Bounty done. +' + out.cr + ' crystals, +' + o.merit + ' guild merit.';
    } else {
      var R = g.rank, rk = RANKS[R];
      G.rank = R; out.rank = R; out.rankName = rk.name;
      out.cr = 100 + R * 60 + L * 3; out.xp = 80 + R * 40 + L * 4; out.shards = 2 + R;
      p.crystals += out.cr; p.shards = (p.shards || 0) + out.shards; I.gainXp(s, out.xp, ev);
      if (rk.title && s.titles && s.titles.indexOf(rk.title) < 0) { s.titles.push(rk.title); out.title = rk.title; }
      if (R >= 3) { var it = I.makeItem(s, I.lootTier(L), R >= 5 ? 'legendary' : 'epic'); if (I.addItem(s, it)) out.item = it; }
      I.tally(s, 'guildRanks');
      I.logMsg(s, 'Promoted to ' + rk.name + ' of the Lantern Guild.');
      out.line = R === 6 ? 'Grandmaster Aldric lowers his staff. "The chair is yours, Guild Master."' : R === RANKS.length - 1 ? 'Aldric bows to you, the first time anyone has seen him bow. "Every lantern in every land answers to you now."' : rk.far ? 'Promoted to ' + rk.name + '! The halls of ' + rk.far + ' follow your lantern now. +' + out.cr + ' crystals.' : 'Promoted to ' + rk.name + '! +' + out.cr + ' crystals.';
    }
    out.spirits = I.finishAllies(s, b);
    return out;
  };
  function stipend(s) {
    var G = ensure(s); if (!G) return null;
    var R = rankIdx(G), L = I.plv(s);
    return { ready: !G.paid, cr: Math.round((RANKS[R].pay + L) * (hooks.stipendMult ? hooks.stipendMult(s) : 1)), energy: R >= 2 ? 10 + R * 2 : 0, seals: R >= 4 ? 1 : 0 };
  }
  function claimStipend(s) {
    var st = stipend(s); if (!st) return { error: 'Join the Guild first.' };
    if (!st.ready) return { error: 'You already collected today\u2019s stipend.' };
    var p = s.player; s.guild.paid = true;
    p.crystals += st.cr; if (st.energy) p.energy = Math.min(100, (p.energy || 0) + st.energy); if (st.seals) p.seals = (p.seals || 0) + st.seals;
    I.logMsg(s, 'Guild stipend: +' + st.cr + ' crystals.');
    return { ok: true, stipend: st };
  }
  // ---------- recruits ----------
  function recruitCost(P0) { return 40 + P0.lvl * 12; }
  function recruitInfo(s, town, id) {
    var G = ensure(s), P0 = E.townPerson(town, id); if (!P0) return null;
    var have = G && G.recruits.filter(function (r) { return r.town === town && r.id === id; })[0];
    var out = { person: P0, recruitable: P0.rank >= 0, have: have || null, cost: recruitCost(P0), needRank: P0.rank, talked: E.townMet(s, town, id) > 0 };
    if (!G) { out.why = 'Join the Lantern Guild to recruit townsfolk.'; return out; }
    if (P0.rank < 0) { out.why = P0.name.split(' ')[0] + ' has work of their own in town.'; return out; }
    var R = rankIdx(G), slots = RANKS[R].slots;
    if (have) out.why = 'Already in your guild.';
    else if (R < Math.max(1, P0.rank)) out.why = 'Needs guild rank ' + RANKS[Math.max(1, P0.rank)].name + '.';
    else if (G.recruits.length >= slots) out.why = 'No free recruit slots (' + slots + ' at ' + RANKS[R].name + ').';
    else if (!out.talked) out.why = 'Talk to ' + P0.name.split(' ')[0] + ' first.';
    else out.can = true;
    return out;
  }
  function recruit(s, town, id) {
    var x = recruitInfo(s, town, id); if (!x) return { error: 'Nobody by that name.' };
    if (!x.can) return { error: x.why };
    if (s.player.crystals < x.cost) return { error: 'Recruiting costs ' + x.cost + ' crystals.' };
    s.player.crystals -= x.cost;
    var r = { town: town, id: id, lvl: Math.max(1, x.person.lvl), xp: 0, trips: 0 };
    s.guild.recruits.push(r); I.tally(s, 'guildRecruits');
    I.logMsg(s, x.person.name + ' joined your guild crew.');
    return { ok: true, recruit: r, person: x.person };
  }
  function dismiss(s, town, id) {
    var G = ensure(s); if (!G) return { error: 'Join the Guild first.' };
    if (busy(G, town, id)) return { error: 'They are out on an expedition.' };
    var n = G.recruits.length; G.recruits = G.recruits.filter(function (r) { return !(r.town === town && r.id === id); });
    return n === G.recruits.length ? { error: 'Not in your crew.' } : { ok: true };
  }
  function busy(G, town, id) { return G.exps.some(function (x) { return x.crew.some(function (c) { return c.town === town && c.id === id; }); }); }
  function power(s, crew, ex) {
    return crew.reduce(function (a, c) { var P0 = E.townPerson(c.town, c.id), r = findRecruit(s, c.town, c.id); return a + (r ? r.lvl : 1) * (P0 && P0.type === ex.pref ? 1.5 : 1); }, 0);
  }
  function findRecruit(s, town, id) { return (s.guild.recruits || []).filter(function (r) { return r.town === town && r.id === id; })[0]; }
  function expDef(id) { return EXPEDITIONS.filter(function (e) { return e.id === id; })[0]; }
  function chanceOf(s, crew, ex) { return Math.max(0.2, Math.min(0.95, 0.3 + 0.65 * power(s, crew, ex) / ex.need)); }
  function sendExp(s, expId, crewIds, now) {
    var G = ensure(s); if (!G) return { error: 'Join the Guild first.' };
    var ex = expDef(expId), R = rankIdx(G); if (!ex) return { error: 'No such expedition.' };
    if (R < ex.rank) return { error: 'Needs guild rank ' + RANKS[ex.rank].name + '.' };
    if (G.exps.length >= RANKS[R].exp) return { error: 'Your guild can run ' + RANKS[R].exp + ' expedition' + (RANKS[R].exp === 1 ? '' : 's') + ' at once at this rank.' };
    if (G.exps.some(function (x) { return x.id === expId; })) return { error: 'That expedition is already out.' };
    var crew = (crewIds || []).map(function (k) { var p = String(k).split('/'); return { town: p[0], id: p[1] }; }).filter(function (c) { return findRecruit(s, c.town, c.id); });
    if (!crew.length) return { error: 'Pick at least one recruit.' };
    if (crew.length > 3) return { error: 'Three recruits at most.' };
    if (crew.some(function (c) { return busy(G, c.town, c.id); })) return { error: 'Someone in that crew is already away.' };
    now = now || Date.now();
    var x = { id: expId, crew: crew, start: now, end: now + Math.round(ex.hours * 3600000 * (1 - (E.jobPerk ? E.jobPerk(s, 'expFast') : 0) / 100)), chance: chanceOf(s, crew, ex) };
    G.exps.push(x); I.tally(s, 'expeditions');
    I.logMsg(s, 'Sent ' + crew.length + ' recruit' + (crew.length === 1 ? '' : 's') + ' on ' + ex.name + '.');
    return { ok: true, exp: x };
  }
  function expList(s, now) {
    var G = ensure(s); if (!G) return [];
    now = now || Date.now();
    return G.exps.map(function (x, i) { var ex = expDef(x.id); return { i: i, def: ex, crew: x.crew, end: x.end, left: Math.max(0, x.end - now), done: now >= x.end, chance: x.chance }; });
  }
  function collectExp(s, i, now) {
    var G = ensure(s); if (!G) return { error: 'Join the Guild first.' };
    now = now || Date.now();
    var x = G.exps[+i]; if (!x) return { error: 'No such expedition.' };
    if (now < x.end) return { error: 'They are not back yet.' };
    var ex = expDef(x.id), p = s.player, L = I.plv(s), ok = I.rng() < x.chance, f = ok ? 1 : 0.4, out = { def: ex, success: ok, levels: [] };
    out.cr = Math.round((ex.cr[0] + ex.cr[1] * L) * f); p.crystals += out.cr;
    out.merit = Math.round(ex.merit * f); G.bonus += out.merit;
    if (ex.shards) { out.shards = Math.round(ex.shards * f); p.shards = (p.shards || 0) + out.shards; }
    if (ex.potions && ok) { out.potions = ex.potions; p.potions = (p.potions || 0) + ex.potions; }
    if (ex.seals && ok) { out.seals = ex.seals; p.seals = (p.seals || 0) + ex.seals; }
    if (ex.item && ok && I.rng() < ex.item) { var it = I.makeItem(s, I.lootTier(L), ex.epic && I.rng() < 0.5 ? 'epic' : 'rare'); if (I.addItem(s, it)) out.item = it; else { p.crystals += 60; out.cr += 60; } }
    x.crew.forEach(function (c) {
      var r = findRecruit(s, c.town, c.id); if (!r) return;
      r.trips = (r.trips || 0) + 1; r.xp += ex.hours * (ok ? 14 : 8);
      var lv0 = r.lvl;
      while (r.lvl < MAX_RECRUIT_LVL && r.xp >= 30 + r.lvl * 12) { r.xp -= 30 + r.lvl * 12; r.lvl++; }
      if (r.lvl > lv0) out.levels.push({ id: c.id, town: c.town, name: (E.townPerson(c.town, c.id) || {}).name, lvl: r.lvl });
    });
    G.exps.splice(+i, 1); I.tally(s, ok ? 'expWins' : 'expFails');
    I.logMsg(s, ex.name + (ok ? ' went well' : ' went badly') + ' (+' + out.cr + ' crystals, +' + out.merit + ' merit).');
    return { ok: true, result: out };
  }
  function info(s, now) {
    var G = ensure(s), p = s.player;
    if (!G) return { joined: false, canJoin: peak(s) >= JOIN_LVL, joinLvl: JOIN_LVL, ranks: RANKS };
    var R = rankIdx(G), m = merit(s), nx = RANKS[R + 1];
    return { joined: true, rank: R, rankName: RANKS[R].name, merit: m, next: nx || null, prev: RANKS[R], promote: canPromote(s), ranks: RANKS,
      slots: RANKS[R].slots, expMax: RANKS[R].exp, recruits: G.recruits.map(function (r) { return { r: r, person: E.townPerson(r.town, r.id), busy: busy(G, r.town, r.id) }; }),
      exps: expList(s, now), board: [0, 1, 2].map(function (i) { return orderInfo(s, i); }).filter(Boolean), stipend: stipend(s),
      expeditions: EXPEDITIONS.map(function (e) { return { def: e, locked: R < e.rank, out: G.exps.some(function (x) { return x.id === e.id; }) }; }),
      examiner: nx ? examiner(R + 1) : null, master: R === RANKS.length - 1 };
  }
  function ready(s, now) {
    var G = ensure(s); if (!G) return peak(s) >= JOIN_LVL ? 1 : 0;
    now = now || Date.now();
    var n = 0;
    if (!G.paid) n++;
    if (canPromote(s).ok) n++;
    G.exps.forEach(function (x) { if (now >= x.end) n++; });
    return n;
  }
  var act0 = E.act;
  E.act = function (s, b) {
    var r = act0.apply(this, arguments);
    if (b && b.guild && b.guild.kind === 'trial' && !b.over && b.turn >= b.guild.turns) {
      b.over = true; b.won = false; b.guildTimeout = true;
      b.log.push(b.guild.who + ' lowers their guard. "Time. Not today, but soon."');
      I.finishAllies(s, b);
    }
    if (b && b.guild && b.enemies && b.enemies[0] && b.enemies[0].noStun) b.enemies[0].stun = 0;
    return r;
  };
  // v5.7: your hunter rank is your Lantern Guild rank, everywhere it shows (header, Hero, Journey's Hunter's Road, reports).
  var NUMS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  RANKS.forEach(function (r, i) { r.num = NUMS[i]; });
  E.playerRank = function (s) {
    var G = s && s.guild;
    if (!G) return { idx: -1, name: 'Unranked', num: '\u2013', joined: false };
    var R = rankIdx(G); return { idx: R, name: RANKS[R].name, num: RANKS[R].num, joined: true };
  };
  E.GUILD_RANKS = RANKS; E.GUILD_TRIAL_TURNS = TRIAL_TURNS; E.GUILD_TRIAL_ENERGY = TRIAL_ENERGY; E.GUILD_EXPEDITIONS = EXPEDITIONS; E.GUILD_MERIT = MERIT; E.GUILD_JOIN = JOIN_LVL;
  E.guildInfo = info; E.guildJoin = join; E.guildMerit = merit; E.guildOrder = doOrder; E.guildTrial = startTrial; E.guildStipend = claimStipend;
  E.guildRecruitInfo = recruitInfo; E.guildRecruit = recruit; E.guildDismiss = dismiss; E.guildSend = sendExp; E.guildCollect = collectExp; E.guildReady = ready;
  E.guildChance = function (s, expId, crewIds) { var ex = expDef(expId); if (!ex || !s.guild) return 0; var crew = crewIds.map(function (k) { var p = String(k).split('/'); return { town: p[0], id: p[1] }; }).filter(function (c) { return findRecruit(s, c.town, c.id); }); return crew.length ? chanceOf(s, crew, ex) : 0; };
  return E;
});
