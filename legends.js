/* v5.9 Legend Hunts. Legendary Mythos are never random: each one is tracked down through five steps
   (a rumor, signs in its home region, proof at its Gate, an offering, and a final fight in its lair).
   Win the last fight and it joins you. Replaces the old Mythos Trials. Installs after world.js and guildhouse.js.
   Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  // land, home region id in that land's map, Gate index for the proof, level for the rumor, where the rumor is heard
  var HUNTS = [
    { id: 'aeris', land: 0, region: 1, gate: 0, lvl: 25, town: 'Veyl Harbor', teller: 'a shepherd at the harbor market',
      rumor: 'A shepherd swears a storm cloud followed her flock across Burrow Meadows, and that it had eyes.',
      signs: 'Scorched rings in the meadow grass, all of them perfect circles.', lair: 'the lightning-scarred hill above Burrow Meadows' },
    { id: 'terrakon', land: 0, region: 3, gate: 3, lvl: 30, town: 'Cinderford', teller: 'the smiths of the old forge quarter',
      rumor: 'Miners in the Ironroot Badlands say a hill moved in the night, and the ore veins moved with it.',
      signs: 'Boulders that hum when you touch them, and footprints the size of carts.', lair: 'the sunken quarry at the heart of the Badlands' },
    { id: 'glaciara', land: 0, region: 2, gate: 1, lvl: 36, town: 'Hollowfen', teller: 'the ferryman who crosses the marsh',
      rumor: 'The ferryman says Frostmarsh froze solid in high summer for one night, and something sang under the ice.',
      signs: 'Ice flowers that never melt, growing in a trail toward the north pools.', lair: 'the north pools of Frostmarsh' },
    { id: 'aurelion', land: 0, region: 4, gate: 5, lvl: 46, town: 'Ashkeep', teller: 'a burned scout home from the Wastes',
      rumor: 'A scout came back from the Cinder Wastes with burns shaped like feathers, swearing a bird of fire spared her.',
      signs: 'Ash that falls upward, and feathers of living flame caught on the black rocks.', lair: 'the caldera where the Cinder Wastes still glow' },
    { id: 'marivane', land: 0, region: 5, gate: 6, lvl: 56, town: 'Saltmere', teller: 'the harbor master',
      rumor: 'Ships off the Drowned Coast report a tide that rises against the wind, with more than one head in it.',
      signs: 'Shells stacked into towers on the beach, and three sets of tracks that end in the surf.', lair: 'the tide caves under the Drowned Coast cliffs' },
    { id: 'raijura', land: 0, region: 6, gate: 7, lvl: 66, town: 'Highwatch', teller: 'the Guild\u2019s storm-watchers',
      rumor: 'The storm-watchers have counted the same thunderhead over the Stormcrown Highlands for forty nights.',
      signs: 'Rocks fused to glass by lightning, laid out like a path up the peaks.', lair: 'the crown of the Stormcrown Highlands' },
    { id: 'seraphis', land: 0, region: 7, gate: 8, lvl: 78, town: 'Mirage Well', teller: 'the chapel keeper',
      rumor: 'The chapel keeper dreams of a lantern burning in the Sun Sanctum Dunes, held by no hand at all.',
      signs: 'Lights moving over the dunes at night, always in the shape of a door.', lair: 'the buried temple under the Sun Sanctum Dunes' },
    { id: 'noctyrr', land: 0, region: 8, gate: 9, lvl: 88, town: 'the Last Lamp', teller: 'nobody who will give their name',
      rumor: 'Someone left a note at the Guild: the dark at Abyss Edge is breathing, and it has learned your name.',
      signs: 'Shadows that fall the wrong way, pointing to the edge of the world.', lair: 'the last cliff of Abyss Edge' },
    { id: 'stormroc', land: 1, region: 9, gate: 12, lvl: 93, town: 'Port Cindral', teller: 'the net-menders of Port Cindral',
      rumor: 'Fishers of the Thunderhead Cays say the storms there have a heartbeat, and wings.',
      signs: 'Feathers as long as a boat, washed up after every storm.', lair: 'the tallest cay, where the storm never ends' },
    { id: 'drownedqueen', land: 1, region: 10, gate: 14, lvl: 98, town: 'Mangrove Hollow', teller: 'an old pearl diver',
      rumor: 'The pearl diver saw a crowned woman walking under the water of the Wraith Mangroves, looking for her kingdom.',
      signs: 'Rusted crowns hung in the mangrove roots, one for each lost town.', lair: 'the drowned throne room under the Wraith Mangroves' },
    { id: 'soleviathan', land: 1, region: 11, gate: 15, lvl: 102, town: 'Whaleroad', teller: 'the lighthouse keeper',
      rumor: 'The lighthouse keeper says Leviathan\u2019s Rest is not named for a story. It is named for a sleeper.',
      signs: 'A new island rose last month, and it has scales.', lair: 'the trench at the heart of Leviathan\u2019s Rest' },
    { id: 'dawnseraph', land: 2, region: 12, gate: 16, lvl: 104, town: 'Aerie Hold', teller: 'the monks of Aerie Hold',
      rumor: 'The monks say the first sunrise was carried up the Cloudstep Terraces by hand, and the hands never left.',
      signs: 'Dawn comes early on one terrace, and the shadows there kneel.', lair: 'the highest terrace of Cloudstep' },
    { id: 'glacierwyrm', land: 2, region: 13, gate: 18, lvl: 110, town: 'the White Stair', teller: 'a frostbitten climber',
      rumor: 'A climber came down from Frostspire missing two fingers and swearing the glacier opened one eye.',
      signs: 'Cracks in the ice that breathe out cold fog, in and out, slow as sleep.', lair: 'the frozen heart of Frostspire' },
    { id: 'skyreachking', land: 2, region: 14, gate: 21, lvl: 119, town: 'Stormwatch Camp', teller: 'the Warden of Aerie Hold',
      rumor: 'The Warden of Aerie Hold says the storm over the Throne of Storms has a face, and it has started to look down.',
      signs: 'Lightning strikes the same stones, in the same order, every night.', lair: 'the Throne of Storms itself' }
  ];
  var SIGNS_N = 8, CHALLENGE_ENERGY = 15, LEG_TUNE = { up: 3, hp: 10, atk: 2.6 };
  var STEPS = ['Hear the rumor', 'Find its signs', 'Prove yourself at its Gate', 'Make an offering', 'Seal it in its lair'];
  function hunt(id) { for (var i = 0; i < HUNTS.length; i++) if (HUNTS[i].id === id) return HUNTS[i]; return null; }
  function st(s, id) { s.legends = s.legends || {}; return s.legends[id] || (s.legends[id] = { step: 0 }); }
  function regionName(h) { var r = E.worldRegionDef ? E.worldRegionDef(h.region) : null; return r ? r.name : 'the wilds'; }
  // v7.0: each legend has a lair on the map, in its own region
  function lairOf(h) { return E.WORLD && E.WORLD.lairs ? E.WORLD.lairs[h.id] : null; }
  function atLair(s, h) { var L = lairOf(h), w = s.world; if (!L || !w || s.tw) return false; return Math.abs(w.x - L.x) + Math.abs(w.y - L.y) <= 2; }
  function gateKey(gi) { var g = E.GATES[gi]; return g.key || g.rank; }
  function cleared(s, gi) { var p = s.player; return ((p.gatesCleared || {})[gateKey(gi)] || 0) + ((p.hardClears || {})[gateKey(gi)] || 0); }
  function offering(h) { return { cr: 300 + h.lvl * 25, seals: 3, el: E.allyDef(h.id).el, elLvl: I.showLv(Math.max(10, h.lvl - 10)) }; }
  function hereRegion(s) {
    if (!s.world || !E.worldRegion) return null;
    var r = E.worldRegion(s.world.y, s.world.x); return { land: r ? r.land || 0 : 0, id: r ? r.id : 0 };
  }
  function partyHasEl(s, el, lvl) {
    var ids = (s.party && s.party.ids) || [];
    return ids.some(function (id) { var d = E.allyDef(id), a = s.allies[id]; return d && a && d.el === el && a.lvl >= lvl; });
  }
  function landOpen(s, land) { return !land || (E.landOpen ? E.landOpen(s, land) : true); }
  /** Move a hunt forward when its condition is met. Called whenever the list is read. */
  function advance(s, h) {
    var t = st(s, h.id), p = s.player;
    if (s.allies[h.id]) { t.step = 5; t.done = true; return t; }
    if (t.step === 0 && I.plv(s) >= h.lvl && landOpen(s, h.land)) { t.step = 1; t.signs = 0; I.logMsg(s, 'Legend Hunt: you heard a rumor about ' + E.allyDef(h.id).name.split(',')[0] + '.'); I.tally(s, 'legendSteps'); }
    if (t.step === 1 && (t.signs || 0) >= SIGNS_N) { t.step = 2; t.clears0 = cleared(s, h.gate); I.tally(s, 'legendSteps'); }
    if (t.step === 2 && t.clears0 == null) t.clears0 = cleared(s, h.gate);
    if (t.step === 2 && cleared(s, h.gate) > t.clears0) { t.step = 3; I.tally(s, 'legendSteps'); }
    return t;
  }
  function info(s, now) {
    return HUNTS.filter(function (h) { return E.allyDef(h.id); }).map(function (h) {
      var t = advance(s, h), d = E.allyDef(h.id), o = offering(h), here = hereRegion(s);
      var steps = STEPS.map(function (name, i) {
        var text = '';
        if (i === 0) text = 'Reach Lv ' + I.showLv(h.lvl) + (h.land ? ' and open ' + (E.LANDS[h.land] ? E.LANDS[h.land].name : 'its land') : '') + '. The rumor is told in ' + h.town + ' by ' + h.teller + '.';
        if (i === 1) text = 'Win ' + SIGNS_N + ' wild fights in ' + regionName(h) + ' (' + Math.min(SIGNS_N, t.signs || 0) + ' / ' + SIGNS_N + ').';
        if (i === 2) text = 'Clear ' + E.GATES[h.gate].name + ' (Normal or Hard).';
        if (i === 3) text = 'Bring ' + o.cr + ' crystals and ' + o.seals + ' Binding Seals, with a ' + E.ELEMENTS[o.el].name + ' Mythos of Lv ' + o.elLvl + '+ in your party.';
        if (i === 4) text = 'Find its lair in ' + regionName(h) + ' (marked on the map) and face it in ' + h.lair + '. Costs ' + CHALLENGE_ENERGY + ' energy a try.';
        return { name: name, text: text, done: t.step > i, cur: t.step === i };
      });
      return { id: h.id, def: d, hunt: h, step: t.step, done: !!t.done, steps: steps, regionName: regionName(h), offering: o,
        known: t.step >= 1, rumor: h.rumor, signs: h.signs, lair: h.lair,
        canOffer: t.step === 3 && s.player.crystals >= o.cr && (s.player.seals || 0) >= o.seals && partyHasEl(s, o.el, o.elLvl),
        inLair: atLair(s, h), lairAt: lairOf(h), canFight: t.step === 4 && atLair(s, h) && (s.player.energy || 0) >= CHALLENGE_ENERGY,
        tries: t.tries || 0 };
    });
  }
  function offer(s, id) {
    var h = hunt(id); if (!h) return { error: 'No such hunt.' };
    var t = advance(s, h), o = offering(h), p = s.player;
    if (t.step !== 3) return { error: 'Not yet.' };
    if (p.crystals < o.cr) return { error: 'You need ' + o.cr + ' crystals.' };
    if ((p.seals || 0) < o.seals) return { error: 'You need ' + o.seals + ' Binding Seals.' };
    if (!partyHasEl(s, o.el, o.elLvl)) return { error: 'Bring a ' + E.ELEMENTS[o.el].name + ' Mythos of Lv ' + o.elLvl + ' or higher in your party.' };
    p.crystals -= o.cr; p.seals -= o.seals; t.step = 4; I.tally(s, 'legendSteps');
    I.logMsg(s, 'Legend Hunt: you made the offering for ' + E.allyDef(id).name.split(',')[0] + '.');
    return { ok: true };
  }
  // The legend at full strength: a hard boss fight scaled to you. v7.6.1: winning alone doesn't bind it. Wear it down and
  // throw a seal (it stays at 1 HP while you hold one). If it gets away, its lair stays open: fight it again without redoing the hunt.
  function challenge(s, id) {
    var h = hunt(id); if (!h) return { error: 'No such hunt.' };
    var t = advance(s, h), here = hereRegion(s), p = s.player;
    if (t.step !== 4) return { error: 'Not yet.' };
    if (!atLair(s, h)) return { error: 'Find its lair in ' + regionName(h) + ' on the map first.' };
    if ((p.energy || 0) < CHALLENGE_ENERGY) return { error: 'You need ' + CHALLENGE_ENERGY + ' energy.' };
    p.energy -= CHALLENGE_ENERGY; t.tries = (t.tries || 0) + 1;
    var d = E.allyDef(id), lv = Math.max(h.lvl, I.plv(s)) + LEG_TUNE.up, form = 2, name = E.allyForm(id, E.EVOLVE_AT[2]).name;
    var e = I.enemyUnit(name, lv, false, 'sp:' + id + ':' + form, d.el);
    e.hp = e.maxHp = Math.round(e.maxHp * LEG_TUNE.hp); e.atk *= LEG_TUNE.atk; e.boss = true; e.spirit = id; e.noStun = true; e.legend = true;
    var b = I.newBattle(s, I.derived(s), { gate: h.gate, waves: 1, enemies: [e], title: 'Legend: ' + name });
    b.wave = 0; b.legendHunt = id; b.finishHook = 'finishLegend'; b.noLoot = true;
    b.log.unshift(name + ' rises in ' + h.lair + '. It has been waiting to see what you are. Wear it down, then throw a Binding Seal.');
    if (hooks.spareSync) hooks.spareSync(s, b);
    return { battle: b };
  }
  hooks.finishLegend = function (s, b) {
    var id = b.legendHunt, h = hunt(id), t = st(s, id), p = s.player, ev = [];
    if (!b.caughtId) {
      // knocked out with no seal in hand: it slips back into its lair
      var cr0 = 40 + h.lvl * 3, xp0 = 40 + h.lvl * 3; p.crystals += cr0; I.gainXp(s, xp0, ev);
      var nm0 = E.allyForm(id, E.EVOLVE_AT[2]).name;
      I.logMsg(s, 'Legend Hunt: ' + nm0 + ' slipped away. Its lair is still open.');
      return { cr: cr0, xp: xp0, events: ev, legendEscaped: { id: id, name: nm0 }, spirits: I.finishAllies(s, b), line: nm0 + ' slips back into ' + h.lair + '. Bring Binding Seals and face it again: the hunt is still done.' };
    }
    var lvl = Math.max(10, Math.min(E.MAX_ALLY_LVL, p.level - 4));
    s.allies[id] = { lvl: lvl, xp: 0, battles: 0, kills: 0 };
    if (E.ensureAlly) E.ensureAlly(s.allies[id]);
    var a = s.allies[id]; a.stage = lvl >= E.EVOLVE_AT[2] ? 2 : lvl >= E.EVOLVE_AT[1] ? 1 : 0;
    t.step = 5; t.done = true; I.tally(s, 'legendSteps'); I.tally(s, 'recruits'); I.tally(s, 'legends');
    var cr = 200 + h.lvl * 10, xp = 150 + h.lvl * 8; p.crystals += cr; I.gainXp(s, xp, ev);
    var nm = E.allyForm(id, lvl).name;
    I.logMsg(s, 'Legend Hunt: ' + nm + ' joined you at Lv ' + lvl + '.');
    return { cr: cr, xp: xp, events: ev, legend: { id: id, name: nm, lvl: lvl }, spirits: I.finishAllies(s, b), line: 'LEGEND BOUND. ' + nm + ' bows its head and follows you (Lv ' + lvl + ').' };
  };
  // count wild wins in each hunted legend's home region
  var act0 = E.act;
  E.act = function (s, b) {
    var r = act0.apply(this, arguments);
    try {
      if (b && b.over && b.won && b.wild && !b.legendCounted && b.wild.region != null) {
        b.legendCounted = true;
        HUNTS.forEach(function (h) { var t = s.legends && s.legends[h.id]; if (t && t.step === 1 && h.region === b.wild.region) { t.signs = (t.signs || 0) + 1; if (t.signs === SIGNS_N && b.log) b.log.push('You found the last sign of a legend. Check Hunt \u203A Legends.'); } });
      }
    } catch (e) { }
    return r;
  };
  function ready(s) { return info(s).filter(function (x) { return !x.done && (x.canOffer || x.canFight); }).length; }
  E.legendAtLair = function (s, id) { var h = hunt(id); return !!(h && atLair(s, h)); };
  E.LEGEND_HUNTS = HUNTS; E.LEGEND_STEPS = STEPS; E.legendInfo = info; E.legendOffer = offer; E.legendChallenge = challenge; E.legendReady = ready; E.LEGEND_SIGNS = SIGNS_N; E.LEG_TUNE = LEG_TUNE;
  return E;
});
