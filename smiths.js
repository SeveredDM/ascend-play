/* Ascend v7.8.3: a blacksmith in every town.
   Each town's smith has a stock of their own that changes every 8 hours (better gear in higher regions),
   upgrades your gear for less than the Gear tab, takes it past +15 (Masterwork, up to +16 to +20 by region),
   and puts an enchantment of their own craft on it. Each smith also has three requests: bring parts that a named
   Mythos sheds in a named area (a shed scale, an ember, a horn shard; never the creature itself). The first two lower
   their prices; the third earns a weapon that only they can forge. Nothing here is hidden: every request names the
   Mythos and where it lives, the Mythos turns up more often while you are looking for it, and progress is always shown.
   Installs after world.js and outdoors.js. Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  if (!I || !E.TOWNS) return E;
  var rng = I.rng;
  var STOCK_HOURS = 8, STOCK_N = 5;
  // loot tier of a region (0 first meadows ... 4 the Skyreach): sets Masterwork caps, enchant strength and rarity odds
  var TIER = { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 3, 9: 3, 10: 3, 11: 3, 12: 4, 13: 4, 14: 4 };

  // r: [species, part name, how many]; the three requests in order. u: the weapon only this smith forges.
  function R(id, part, n) { return { id: id, part: part, n: n }; }
  var SMITHS = {
    veyl: { id: 'dorran', name: 'Dorran Vey', title: 'Smith of the Lower Docks', npc: true, portrait: 'npcs/dorran.webp', walk: 'walk/npcs/dorran.webp',
      forge: "Dorran's Forge", w: ['sword', 'spear'], a: ['chain', 'plate'],
      hello: ['"Harbor iron. Salt in it, so it bends before it breaks."', '"Hask! Bellows! We have a customer."', '"Show me what you carry. I can always make it better."'],
      ench: [{ id: 'tide', name: 'Tide-tempered', el: 'water', d: 'Quenched in the harbor at high tide. The weapon strikes with water.' }, { id: 'keen', name: 'Dock-keen', k: 'crit', v: 4, d: 'An edge you could shave a rope with.' }],
      r: [R('mossling', 'moss tuft', 4), R('colossus', 'stone flake', 4), R('thornbuck', 'shed antler', 3)],
      u: { name: 'Harborwarden', type: 'sword', el: 'earth', bonus: { crit: 6, hp: 40 }, look: 'a broad harbor-iron sword with a thornbuck-antler hilt and a moss-green wrap',
        story: 'Dorran made his first good sword from antler and harbor iron. He says this one is better. He says that about every sword.' } },
    hollowfen: { id: 'wenna', name: 'Dagny Bogiron', title: 'Bog-iron smith', portrait: 'town/hollowfen/smith_wenna.webp', walk: 'walk/town/hollowfen/smith_wenna.webp',
      forge: "Dagny's Bog Forge", w: ['spear', 'dagger'], a: ['leather', 'chain'], gender: 'woman',
      look: 'wiry marsh smith woman with a soot-dark braid wrapped round her head, rolled sleeves, a mud-stained leather apron, a long pair of tongs',
      hello: ['"Bog iron. Ugly ore, honest blade."', '"The marsh gives me iron if I ask it nicely. I never ask nicely."', '"Mind the steam. Everything here is wet, even the fire."'],
      ench: [{ id: 'rime', name: 'Rime-bitten', el: 'frost', d: 'Cooled in marsh ice. The weapon strikes with frost.' }, { id: 'reed', name: 'Reed-light', k: 'dodge', v: 3, d: 'Lighter than it looks. So are you.' }],
      r: [R('snowowl', 'snow feather', 4), R('frostlynx', 'rime whisker', 4), R('sleetfox', 'sleet tuft', 3)],
      u: { name: 'Marshwhisper', type: 'spear', el: 'frost', bonus: { dodge: 5, double: 5 }, look: 'a slender bog-iron spear with a frost-blue head and sleet-fox fur bound below the blade',
        story: 'Dagny says the sleetfox never makes a sound when it hunts. Neither does this spear.' } },
    cinderford: { id: 'ruk', name: 'Ruk Emberhand', title: 'Badlands smith', portrait: 'town/cinderford/smith_ruk.webp', walk: 'walk/town/cinderford/smith_ruk.webp',
      forge: "Ruk's Slag Forge", w: ['axe', 'sword'], a: ['plate', 'chain'], gender: 'man',
      look: 'huge bald smith man with a burn-scarred forearm and a short black beard, sleeveless leather jerkin, a heavy sledgehammer',
      hello: ['"The great anvil in the square was my grandmother\'s. This one is mine."', '"Heat, then hit. Most problems work the same way."', '"You want an axe. Everyone in the Badlands wants an axe."'],
      ench: [{ id: 'brand', name: 'Emberbranded', el: 'fire', d: 'Branded with a wisp\'s ember. The weapon strikes with fire.' }, { id: 'heft', name: 'Slag-hefted', k: 'critDmg', v: 12, d: 'Weighted with slag. Critical hits land much harder.' }],
      r: [R('wisp', 'cooled ember', 4), R('salamander', 'shed skin', 4), R('wyrm', 'wyrm scale', 3)],
      u: { name: 'Wyrmbrand Cleaver', type: 'axe', el: 'fire', bonus: { critDmg: 20, crit: 4 }, look: 'a wide cleaver-axe of dark slag iron, its edge glowing like a coal, wyrm scales set along the haft',
        story: 'Ruk quenched it in the fire it was forged in. He insists that is possible. Nobody argues with Ruk.' } },
    ashkeep: { id: 'cinna', name: 'Cinna Ashveil', title: 'Obsidian smith', portrait: 'town/ashkeep/smith_cinna.webp', walk: 'walk/town/ashkeep/smith_cinna.webp',
      forge: "Cinna's Glass Forge", w: ['dagger', 'staff'], a: ['leather', 'robe'], gender: 'woman',
      look: 'calm smith woman with short ash-grey hair and dark eyes, a charcoal robe tied up at the waist, black obsidian chips at her belt, thick gloves',
      hello: ['"Obsidian is glass that remembers the fire. Treat it kindly."', '"Ashkeep makes quiet blades. I make the quietest."', '"Sit. The forge is warm, and the chapel bell is not for a while."'],
      ench: [{ id: 'dusk', name: 'Duskglass', el: 'shadow', d: 'Black glass laid along the edge. The weapon strikes with shadow.' }, { id: 'thirst', name: 'Thirsting', k: 'lifesteal', v: 4, d: 'You heal for a little of the damage you deal.' }],
      r: [R('shadecat', 'shade whisker', 4), R('raven', 'night feather', 4), R('assassin', 'shadow ribbon', 3)],
      u: { name: 'Nightglass Kris', type: 'dagger', el: 'shadow', bonus: { lifesteal: 6, crit: 6 }, look: 'a wavy black obsidian dagger wrapped in a dark ribbon, faint violet light inside the glass',
        story: 'Cinna works the obsidian only after the chapel bell has rung. She says the glass listens better then.' } },
    saltmere: { nowalk: true, id: 'marlow', name: 'Marlow Tidewright', title: 'Harpoon smith', portrait: 'town/saltmere/smith_marlow.webp', walk: 'walk/town/saltmere/smith_marlow.webp',
      forge: "Marlow's Harpoon Works", w: ['spear', 'axe'], a: ['chain', 'leather'], gender: 'man',
      look: 'weathered old smith man with a white sea-captain beard and a knitted cap, oilskin apron over a striped shirt, a harpoon head in his hand',
      hello: ['"Every harpoon on this coast came through my door. Every good one, anyway."', '"Salt eats iron. So I put in more iron."', '"The anchor in the square? Mine. Took eleven of us to lift."'],
      ench: [{ id: 'swell', name: 'Swell-forged', el: 'water', d: 'Forged with sea water on the anvil. The weapon strikes with water.' }, { id: 'under', name: 'Undertow', k: 'double', v: 4, d: 'It pulls you into a second strike.' }],
      r: [R('abysscrab', 'moulted shell', 4), R('kelpstrider', 'kelp strand', 4), R('reefdrake', 'reef scale', 3)],
      u: { name: 'Bellreef Harpoon', type: 'spear', el: 'water', bonus: { double: 8, hp: 60 }, look: 'a barbed harpoon-spear of sea-green steel with reef-drake scales set along the shaft and a coiled line',
        story: 'Marlow forged it for a whale he never caught. He says the whale is still out there, and still afraid of it.' } },
    highwatch: { id: 'ingrid', name: 'Ingrid Stormanvil', title: 'Highland smith', portrait: 'town/highwatch/smith_ingrid.webp', walk: 'walk/town/highwatch/smith_ingrid.webp',
      forge: "Ingrid's Storm Forge", w: ['axe', 'spear'], a: ['plate', 'chain'], gender: 'woman',
      look: 'tall highland smith woman with braided blonde hair and a fur-trimmed leather apron, blue tattoo lines on her arms, a hammer with a copper head',
      hello: ['"Lightning hit my anvil once. Best weld I ever made."', '"Highland steel. It sings when it\'s angry."', '"Mind the copper. It bites."'],
      ench: [{ id: 'bolt', name: 'Boltstruck', el: 'storm', d: 'Struck by lightning on the anvil. The weapon strikes with storm.' }, { id: 'thunder', name: 'Thunderclap', k: 'critDmg', v: 14, d: 'Critical hits land with a crack of thunder.' }],
      r: [R('boltbee', 'spark wax cell', 4), R('stormram', 'horn shard', 4), R('hawk', 'storm feather', 3)],
      u: { name: 'Skyfall Bardiche', type: 'axe', el: 'storm', bonus: { critDmg: 22, double: 4 }, look: 'a long-hafted bardiche axe of blue steel with copper inlay, storm feathers tied below the blade, sparks along the edge',
        story: 'Ingrid waited three storms for the right strike of lightning. She says the third storm apologised.' } },
    miragewell: { nowalk: true, id: 'saffa', name: 'Saffa Brightforge', title: 'Sunsteel smith', portrait: 'town/miragewell/smith_saffa.webp', walk: 'walk/town/miragewell/smith_saffa.webp',
      forge: "Saffa's Sun Forge", w: ['sword', 'staff'], a: ['robe', 'leather'], gender: 'woman',
      look: 'bright-eyed desert smith woman with a sun-gold headscarf and warm brown skin, a white wrap shirt with copper bangles, a gleaming curved blade',
      hello: ['"I forge at noon. The sun does half the work."', '"Sunsteel never tarnishes. Neither does my temper. Mostly."', '"Out of the heat, quick. Water is on the left."'],
      ench: [{ id: 'sun', name: 'Sunkissed', el: 'light', d: 'Polished in the noon sun. The weapon strikes with light.' }, { id: 'mirage', name: 'Mirage-wrought', k: 'dodge', v: 4, d: 'Blows seem to land where you were a moment ago.' }],
      r: [R('dawnhare', 'dawn tuft', 4), R('gildswan', 'gilded feather', 4), R('solarbull', 'sun-horn shard', 3)],
      u: { name: 'Noonbright Scimitar', type: 'sword', el: 'light', bonus: { crit: 8, dodge: 4 }, look: 'a curved golden sunsteel scimitar with a sun-horn grip and a faint heat shimmer around the blade',
        story: 'Saffa forged it at noon on the longest day of the year. It is warm to the touch even at night.' } },
    lastlamp: { id: 'morrow', name: 'Morrow Vane', title: 'Lamplight smith', portrait: 'town/lastlamp/smith_morrow.webp', walk: 'walk/town/lastlamp/smith_morrow.webp',
      forge: "Morrow's Lamp Forge", w: ['staff', 'dagger'], a: ['robe', 'chain'], gender: 'man',
      look: 'gaunt pale smith man with long black hair tied back and violet eyes, a long dark coat with brass buttons, a lantern-shaped hammer',
      hello: ['"Down here, a smith keeps the light burning. The rest is just iron."', '"Violet fire. The only kind that works this close to the Edge."', '"Don\'t look into the forge too long. It looks back."'],
      ench: [{ id: 'void', name: 'Voidtouched', el: 'shadow', d: 'Tempered in violet flame. The weapon strikes with shadow.' }, { id: 'siphon', name: 'Soul-siphon', k: 'lifesteal', v: 5, d: 'You heal for some of the damage you deal.' }],
      r: [R('hexowl', 'hex feather', 4), R('imp', 'imp ember', 4), R('nightmaresteed', 'dusk mane hair', 3)],
      u: { name: 'Lastlight Staff', type: 'staff', el: 'shadow', bonus: { mag: 40, lifesteal: 5 }, look: 'a tall black iron staff topped with a caged violet lantern flame, dusk-mane hair wound around the grip',
        story: 'Morrow says the flame in its cage was lit from the Last Lamp itself. The Lamp, he says, did not mind.' } },
    cindral: { id: 'bree', name: 'Bree Coalgrin', title: 'Dockside smith', portrait: 'town/cindral/smith_bree.webp', walk: 'walk/town/cindral/smith_bree.webp',
      forge: "Bree's Dockside Forge", w: ['dagger', 'sword'], a: ['leather', 'chain'], gender: 'woman',
      look: 'grinning young smith woman with wild copper curls and soot on her freckled cheeks, a sailcloth apron over a vest, goggles pushed up on her head',
      hello: ['"Sailors want knives that don\'t rust. Pirates want knives that don\'t miss. I sell to both."', '"Mind the sparks, they\'re friendly."', '"Storm coming. Good. Storms are good for business."'],
      ench: [{ id: 'squall', name: 'Squall-forged', el: 'storm', d: 'Forged in a storm off the Cays. The weapon strikes with storm.' }, { id: 'quick', name: 'Quickdraw', k: 'double', v: 5, d: 'Fast enough for a second strike.' }],
      r: [R('voltfish', 'charged scale', 4), R('thunderape', 'storm-singed tuft', 4), R('tempestwyrm', 'tempest scale', 3)],
      u: { name: 'Squallbite', type: 'dagger', el: 'storm', bonus: { double: 9, crit: 6 }, look: 'a pair-length storm-steel dirk with tempest scales on the grip, little sparks crawling along the blade',
        story: 'Bree says she caught the lightning in a bottle first. Nobody has seen the bottle.' } },
    mangrove: { id: 'nessa', name: 'Nessa Rootsmith', title: 'Rootwood smith', portrait: 'town/mangrove/smith_nessa.webp', walk: 'walk/town/mangrove/smith_nessa.webp',
      forge: "Nessa's Root Forge", w: ['staff', 'spear'], a: ['leather', 'robe'], gender: 'woman',
      look: 'serene smith woman with long dark green-black hair woven with roots and leaves, a bark-brown wrap and leather gloves, a mallet of black ebony wood',
      hello: ['"Ebony from the heart-tree, iron from the atoll. Together they hold."', '"The mangroves give me wood that never rots. I give them my patience."', '"Step softly. The floor is mostly root."'],
      ench: [{ id: 'root', name: 'Rootbound', el: 'earth', d: 'Bound with living ebony root. The weapon strikes with earth.' }, { id: 'bark', name: 'Barkskin', k: 'hp', v: 80, d: 'Tough as old bark. More health.' }],
      r: [R('sandmole', 'dig stone', 4), R('rockcrab', 'moulted shell', 4), R('siren', 'siren pearl', 3)],
      u: { name: 'Heartwood Glaive', type: 'spear', el: 'earth', bonus: { hp: 120, double: 5 }, look: 'a glaive with a shaft of black ebony heartwood, an atoll-iron blade and a siren pearl set where they meet',
        story: 'Nessa carved the shaft from a branch the heart-tree dropped on its own. She waited eleven years for it.' } },
    whaleroad: { id: 'haakon', name: 'Haakon Ribforge', title: 'Whalebone smith', portrait: 'town/whaleroad/smith_haakon.webp', walk: 'walk/town/whaleroad/smith_haakon.webp',
      forge: "Haakon's Rib Forge", w: ['spear', 'axe'], a: ['chain', 'plate'], gender: 'man',
      look: 'broad grey-bearded smith man with a weathered tanned face and a sailor\'s braid, a heavy hide apron, a hammer carved from old bone and iron',
      hello: ['"The whales left their ribs for the arch. I only borrow the shed teeth."', '"Deep-sea iron. Heavy, cold, and stubborn. Like me."', '"Leviathan\'s Rest is quiet today. I don\'t trust it."'],
      ench: [{ id: 'deep', name: 'Deepwater', el: 'water', d: 'Quenched in water from the deep road. The weapon strikes with water.' }, { id: 'ward', name: 'Leviathan-warded', k: 'hp', v: 100, d: 'Heavy as the deep. More health.' }],
      r: [R('inkling', 'ink drop', 4), R('coraldrake', 'coral scale', 4), R('krakenite', 'kraken pearl', 3)],
      u: { name: 'Leviathan\u2019s Oath', type: 'spear', el: 'water', bonus: { hp: 140, crit: 6 }, look: 'a heavy trident-spear of dark deep-sea iron, coral scales along the shaft and a kraken pearl glowing in the crossguard',
        story: 'Haakon swore an oath to the deep when he forged it. He will not say what he promised.' } },
    aerie: { id: 'greta', name: 'Greta Forgehand', title: 'Mountain smith', folk: true, portrait: 'town/aerie/greta.webp', walk: 'walk/town/aerie/greta.webp',
      forge: "Greta's Star Forge", w: ['axe', 'sword'], a: ['plate', 'chain'],
      hello: ['"The Sunforge is waking up. I can feel it through the anvil."', '"Bjorn Hearth? He makes nice candlesticks."', '"Mountain fire, star-iron, and a strong arm. That is all a smith needs."'],
      ench: [{ id: 'star', name: 'Star-iron', el: 'light', d: 'Laid with star-iron from the crater. The weapon strikes with light.' }, { id: 'peak', name: 'Peakforged', k: 'critDmg', v: 16, d: 'Critical hits land like a falling rock.' }],
      r: [R('cliffgolem', 'cliff ore chunk', 4), R('boltgriffin', 'griffin quill', 4), R('stormdrake', 'drake scale', 3)],
      u: { name: 'Summitbreaker', type: 'axe', el: 'storm', bonus: { critDmg: 24, hp: 80 }, look: 'a double-bladed axe of pale star-iron with storm-drake scales on the haft and griffin quills tied at the head',
        story: 'Greta forged it to settle a bet with Bjorn Hearth. She will not say what the bet was. Bjorn will, if you let him.' } },
    whitestair: { id: 'bjorn', name: 'Bjorn Hearth', title: 'Forge-monk', folk: true, portrait: 'town/whitestair/bjorn.webp', walk: 'walk/town/whitestair/bjorn.webp',
      forge: "The Stair Forge", w: ['sword', 'staff'], a: ['robe', 'plate'],
      hello: ['"The forge at the top of the Stair has never gone out. Not once."', '"Greta Forgehand thinks she is the better smith. She is wrong. Mostly."', '"Breathe with the bellows. In, out. Now hit."'],
      ench: [{ id: 'frostfire', name: 'Frostfire', el: 'frost', d: 'Forged in fire and quenched in snow. The weapon strikes with frost.' }, { id: 'calm', name: 'Monk\'s Calm', k: 'mp', v: 4, d: 'A quiet blade. More MP back each turn.' }],
      r: [R('frostmoth', 'frost wing scale', 4), R('snowleopard', 'snow pelt', 4), R('mountaingiant', 'star-iron chip', 3)],
      u: { name: 'Thousandstep Blade', type: 'sword', el: 'frost', bonus: { crit: 8, mp: 4, hp: 60 }, look: 'a long straight monk\'s sword of frost-blue steel with a white wrapped hilt and a star-iron pommel',
        story: 'Bjorn struck it once for every step of the White Stair. It took him a winter. He says Greta could not have done it in two.' } },
    stormwatch: { nowalk: true, id: 'vael', name: 'Vael Thunderwright', title: 'Storm-camp smith', portrait: 'town/stormwatch/smith_vael.webp', walk: 'walk/town/stormwatch/smith_vael.webp',
      forge: "Vael's Lightning Forge", w: ['spear', 'sword'], a: ['plate', 'chain'], gender: 'man',
      look: 'lean smith man with a lightning-scarred jaw and short white hair standing on end, a copper-studded leather apron, a hammer crackling with blue sparks',
      hello: ['"Up here the lightning does the hammering. I just hold the iron."', '"Every blade I make has been struck at least nine times."', '"Hair standing up? Good. Means the forge is happy."'],
      ench: [{ id: 'crown', name: 'Stormcrowned', el: 'storm', d: 'Crowned by the storm over the Throne. The weapon strikes with storm.' }, { id: 'sky', name: 'Skybreaker', k: 'critDmg', v: 18, d: 'Critical hits strike like lightning.' }],
      r: [R('cloudram', 'cloud fleece', 4), R('windserpent', 'wind scale', 4), R('sunpriest', 'sunglass bead', 3)],
      u: { name: 'Throneshatter Lance', type: 'spear', el: 'storm', bonus: { critDmg: 22, double: 6, crit: 4 }, look: 'a long lance of blue storm-steel with a sunglass bead in the guard and wind-serpent scales spiralling up the shaft, lightning along the tip',
        story: 'Vael held it up on the highest rock of the Throne and waited. The storm came. The lance is still humming.' } }
  };
  Object.keys(SMITHS).forEach(function (t) { SMITHS[t].town = t; });

  function region(tid) { var T = E.TOWNS[tid]; return (E.townRegion ? E.townRegion(tid) : 0) || (T && T.region) || 1; }
  function tierOf(tid) { return TIER[region(tid)] | 0; }
  function regLv(tid) { var d = E.worldRegionDef ? E.worldRegionDef(region(tid)) : null; return d && d.lvl ? d.lvl : [1, 7]; }
  // the level the smith forges at: your level, kept inside the town's region range
  function ilvAt(s, tid) { var r = regLv(tid), L = I.plv(s); return Math.max(r[0], Math.min(r[1], L)); }
  function st(s) {
    var m = s.smith; if (!m || typeof m !== 'object') m = s.smith = {};
    m.stock = m.stock || {}; m.q = m.q || {}; m.parts = m.parts || {}; m.miss = m.miss || {}; m.made = m.made || {};
    return m;
  }
  function smith(tid) { return SMITHS[tid] || null; }
  function partsKey(tid) { return tid; }
  // requests: q[tid] = { stage: 0..3, on: true while a request is taken }; stage 3 means all three are done
  function reqState(s, tid) {
    var m = st(s), q = m.q[tid] || (m.q[tid] = { stage: 0, on: false }), S0 = smith(tid);
    var cur = q.stage < 3 ? S0.r[q.stage] : null;
    return { stage: q.stage, on: !!q.on && !!cur, cur: cur, have: m.parts[tid] | 0, done: q.stage >= 3 };
  }
  function discount(s, tid) { var q = st(s).q[tid]; var n = q ? q.stage : 0; return n >= 2 ? 20 : n >= 1 ? 10 : 0; }

  // ---------- stock ----------
  function slotStart(now) { var d = new Date(now), st0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); return st0 + Math.floor((now - st0) / (STOCK_HOURS * 3600000)) * STOCK_HOURS * 3600000; }
  function rarityRoll(t) {
    // higher regions: better odds; smiths never sell Common
    var w = [['rare', 62 - t * 7], ['epic', 34 + t * 5], ['legendary', 4 + t * 2]], tot = 0, i;
    for (i = 0; i < w.length; i++) tot += w[i][1];
    var r = rng() * tot; for (i = 0; i < w.length; i++) { r -= w[i][1]; if (r <= 0) return w[i][0]; }
    return 'rare';
  }
  function price(s, tid, it) { return Math.round(E.itemPrice(it) * 1.35 * (1 - discount(s, tid) / 100) * (1 + tierOf(tid) * 0.15)); }
  function stock(s, tid, now) {
    now = now || Date.now();
    var S0 = smith(tid); if (!S0) return null;
    var m = st(s), sl = slotStart(now), cur = m.stock[tid];
    if (!cur || cur.slot !== sl) {
      var ilv = ilvAt(s, tid), tier = I.lootTier(ilv), t = tierOf(tid), items = [];
      for (var i = 0; i < STOCK_N; i++) {
        // three of the five are the smith's own speciality; one weapon and one armour always
        var slot = i === 0 ? 'weapon' : i === 1 ? 'armor' : rng() < 0.5 ? 'weapon' : 'armor';
        var types = slot === 'weapon' ? S0.w : S0.a, own = i < 3;
        var type = own ? types[Math.floor(rng() * types.length)] : null;
        var it = I.makeItem(s, tier, rarityRoll(t), slot, type, ilv);
        it.smith = tid; it.ilv = it.ilv || I.showLv(ilv);
        items.push(it);
      }
      cur = m.stock[tid] = { slot: sl, items: items, sold: {} };
    }
    cur.items.forEach(function (it) { it.price = price(s, tid, it); it.sold = !!cur.sold[it.uid]; });
    return { items: cur.items, refreshAt: sl + STOCK_HOURS * 3600000, disc: discount(s, tid), ilv: I.showLv(ilvAt(s, tid)) };
  }
  function buy(s, tid, uid) {
    var k = stock(s, tid); if (!k) return { ok: false, why: 'No smith here.' };
    var it = k.items.filter(function (x) { return x.uid === uid; })[0]; if (!it) return { ok: false, why: 'That piece is gone.' };
    if (it.sold) return { ok: false, why: 'Already sold.' };
    if (s.player.crystals < it.price) return { ok: false, why: 'Not enough crystals.' };
    if (s.inventory.length >= (E.MAX_INV || 40)) return { ok: false, why: 'Your bag is full. Sell something first.' };
    var copy = JSON.parse(JSON.stringify(it)); delete copy.price; delete copy.sold;
    copy.uid = 'i' + (s.seq++);
    s.player.crystals -= it.price; st(s).stock[tid].sold[it.uid] = 1;
    I.addItem(s, copy); I.tally(s, 'smithBuys');
    I.logMsg(s, 'Bought ' + copy.name + ' from ' + smith(tid).name + '.');
    return { ok: true, item: copy, price: it.price };
  }

  // ---------- upgrades: cheaper here, and past +15 ----------
  function mwCap(tid) { return 16 + tierOf(tid); }
  function upCost(s, tid, it) {
    var pl = it.plus || 0, base = E.upgradeCostFor ? E.upgradeCostFor(s, it) : E.itemUpgradeCost(it);
    var off = 0.2 + discount(s, tid) / 100;
    if (pl >= E.MAX_PLUS) {
      // Masterwork: each step past +15 costs more, and only a smith can do it
      var k = 1.6 + (pl - E.MAX_PLUS) * 0.35;
      return { shards: Math.round(base.shards * k * (1 - off * 0.5)), cr: Math.round(base.cr * k * 2 * (1 - off * 0.5)), mw: true };
    }
    return { shards: Math.max(1, Math.round(base.shards * (1 - off))), cr: Math.max(1, Math.round(base.cr * (1 - off))), mw: false };
  }
  function upgrade(s, tid, uid) {
    var it = E.itemByUid(s, uid); if (!it) return { ok: false, why: 'No such item.' };
    var cap = mwCap(tid), pl = it.plus || 0;
    if (pl >= cap) return { ok: false, why: smith(tid).name + ' can take it to +' + cap + ' at most. Smiths in higher regions go further.' };
    var c = upCost(s, tid, it), p = s.player;
    if ((p.shards || 0) < c.shards) return { ok: false, why: 'Not enough Forge Shards.' };
    if (p.crystals < c.cr) return { ok: false, why: 'Not enough crystals.' };
    p.shards -= c.shards; p.crystals -= c.cr; it.plus = pl + 1;
    if (it.plus > E.MAX_PLUS) it.mw = smith(tid).name;
    I.tally(s, 'upgrades');
    I.logMsg(s, smith(tid).name + ' upgraded ' + it.name + ' to +' + it.plus + '.');
    return { ok: true, plus: it.plus, mw: c.mw };
  }

  // ---------- enchanting ----------
  function enchVal(e, tid) { return e.k ? Math.round(e.v * (1 + tierOf(tid) * 0.6) * (e.k === 'hp' ? 1 : 1)) : 0; }
  function enchCost(s, tid, it) { var t = tierOf(tid), ti = E.RANKS.indexOf(it.tier); return { cr: Math.round((50 + ti * 30) * (1 + t * 0.8) * (1 - discount(s, tid) / 100)), shards: Math.round((5 + ti * 2) * (1 + t * 0.5)) }; }
  function enchant(s, tid, uid, eid) {
    var S0 = smith(tid), it = E.itemByUid(s, uid); if (!S0 || !it) return { ok: false, why: 'No such item.' };
    var e = S0.ench.filter(function (x) { return x.id === eid; })[0]; if (!e) return { ok: false, why: 'Unknown enchantment.' };
    var c = enchCost(s, tid, it), p = s.player;
    if ((p.shards || 0) < c.shards) return { ok: false, why: 'Not enough Forge Shards.' };
    if (p.crystals < c.cr) return { ok: false, why: 'Not enough crystals.' };
    p.shards -= c.shards; p.crystals -= c.cr;
    var en = { by: tid, id: e.id, name: e.name };
    // an element enchantment: the weapon strikes with it; on armour it becomes a resistance
    if (e.el) { if (it.slot === 'weapon') en.el = e.el; else en.res = { el: e.el, v: 10 + tierOf(tid) * 4 }; }
    if (e.k) { en.k = e.k; en.v = enchVal(e, tid); }
    it.ench = en;
    I.tally(s, 'enchants');
    I.logMsg(s, S0.name + ' enchanted ' + it.name + ': ' + e.name + '.');
    return { ok: true, ench: en };
  }
  function enchLine(en) {
    if (!en) return '';
    var L = { crit: ['Critical', '%'], dodge: ['Dodge', '%'], double: ['Double strike', '%'], lifesteal: ['Lifesteal', '%'], critDmg: ['Critical damage', '%'], hp: ['HP', ''], mp: ['MP regen', ''], mag: ['Skill power', ''] };
    var bits = [];
    if (en.el) bits.push(E.ELEMENTS[en.el].name + ' strikes');
    if (en.res) bits.push(E.ELEMENTS[en.res.el].name + ' resistance +' + en.res.v + '%');
    if (en.k) bits.push((L[en.k] || [en.k, ''])[0] + ' +' + en.v + (L[en.k] || ['', ''])[1]);
    return 'Enchanted: ' + en.name + ' (' + bits.join(', ') + ')';
  }

  // ---------- requests ----------
  function reqInfo(s, tid) {
    var S0 = smith(tid), rq = reqState(s, tid);
    if (rq.done) return { done: true, made: st(s).made[tid] };
    var c = rq.cur, d = E.allyDef(c.id), where = E.spiritHabitat ? E.spiritHabitat(c.id) : null;
    var zones = where && where.zones ? where.zones.filter(function (z) { return z.id === region(tid); }) : [];
    var reg = E.worldRegionDef ? E.worldRegionDef(region(tid)) : null;
    var zname = zones.length ? zones.map(function (z) { return z.name; }).join(' or ') : (reg ? reg.name : '');
    var rewards = ['10% off everything here', '20% off everything here', S0.u.name + ', a weapon only ' + S0.name.split(' ')[0] + ' can forge'];
    return { done: false, stage: rq.stage, on: rq.on, id: c.id, mythos: d ? d.name : c.id, part: c.part, need: c.n, have: Math.min(rq.have, c.n), ready: rq.have >= c.n,
      where: zname, region: reg ? reg.name : '', parts: plural(c.part), place: placeText(zname, reg ? reg.name : ''), reward: rewards[rq.stage], fee: rq.stage === 2 ? fee(tid) : 0 };
  }
  // v7.8.3: proper plurals for part names ("spark wax" -> "spark waxes", "fang" -> "fangs")
  function plural(w) { w = String(w || ''); var m = /^(.*?)( of .*)?$/.exec(w), h = m[1], t = m[2] || '';
    h = /(s|x|z|sh|ch)$/.test(h) ? h + 'es' : /[^aeiou]y$/.test(h) ? h.slice(0, -1) + 'ies' : h + 's'; return h + t; }
  // the place, with the region added only when the zone names don't already say it
  function placeText(where, regName) { if (!regName) return where; if (!where) return regName;
    var key = regName.split(' ')[0].toLowerCase(); return where.toLowerCase().indexOf(key) >= 0 ? where : where + ', ' + regName; }
  function fee(tid) { var r = regLv(tid); return Math.round(120 + r[1] * 9); }
  function reqTake(s, tid) { var rq = reqState(s, tid); if (rq.done) return { ok: false }; var q = st(s).q[tid]; q.on = true; return { ok: true }; }
  function reqDrop(s, tid) { var q = st(s).q[tid]; if (q) q.on = false; return { ok: true }; }
  function reqTurnIn(s, tid) {
    var S0 = smith(tid), m = st(s), rq = reqState(s, tid), info = reqInfo(s, tid);
    if (rq.done || !rq.on) return { ok: false, why: 'Nothing to hand in.' };
    if (!info.ready) return { ok: false, why: 'Bring ' + info.need + ' ' + (info.need === 1 ? info.part : info.parts) + ' first (' + info.have + ' so far).' };
    if (info.fee && s.player.crystals < info.fee) return { ok: false, why: 'The forging fee is ' + info.fee + ' crystals.' };
    if (rq.stage === 2 && s.inventory.length >= (E.MAX_INV || 40)) return { ok: false, why: 'Your bag is full. Sell something first.' };
    if (info.fee) s.player.crystals -= info.fee;
    m.parts[tid] = 0; m.miss[tid] = 0;
    var q = m.q[tid], out = { ok: true, stage: q.stage };
    if (q.stage === 2) out.item = forgeUnique(s, tid);
    q.stage += 1; q.on = q.stage < 3;
    I.tally(s, 'smithRequests');
    I.logMsg(s, S0.name + ': request ' + q.stage + ' of 3 done.' + (out.item ? ' Forged ' + out.item.name + '.' : ''));
    out.disc = discount(s, tid);
    return out;
  }
  // the weapon only this smith forges: Epic power at the top of the town's region, the smith's element and a
  // signature bonus. Strong for its region, but below the Gates' Legendary drops.
  function forgeUnique(s, tid) {
    var S0 = smith(tid), U = S0.u, r = regLv(tid), ilv = Math.max(r[1], Math.min(I.plv(s), r[1] + 6));
    var it = I.makeItem(s, I.lootTier(ilv), 'epic', 'weapon', U.type, ilv);
    it.name = U.name; it.el = U.el; it.unique = tid; it.locked = true;
    it.bonus = {}; Object.keys(U.bonus).forEach(function (k) { it.bonus[k] = Math.round(U.bonus[k] * (1 + tierOf(tid) * 0.15)); });
    it.ilv = it.ilv || I.showLv(ilv); it.story = U.story; it.look = U.look;
    I.addItem(s, it); st(s).made[tid] = it.uid;
    return it;
  }
  // parts: a defeated or caught Mythos of the requested line, in the smith's region, leaves one most of the time;
  // after a miss the next one always does
  function onWild(s, b, r) {
    var wd = b.wild; if (!wd || wd.kind !== 'spirit') return;
    var m = st(s), got = [];
    Object.keys(SMITHS).forEach(function (tid) {
      var rq = reqState(s, tid); if (!rq.on || !rq.cur || rq.cur.id !== wd.id) return;
      if (wd.region && region(tid) !== wd.region) return;
      if ((m.parts[tid] | 0) >= rq.cur.n) return;
      var hit = b.caughtId || (m.miss[tid] | 0) >= 1 || rng() < 0.7;
      if (!hit) { m.miss[tid] = (m.miss[tid] | 0) + 1; return; }
      m.miss[tid] = 0; m.parts[tid] = (m.parts[tid] | 0) + 1;
      got.push({ town: tid, part: rq.cur.part, have: m.parts[tid], need: rq.cur.n, smith: SMITHS[tid].name });
    });
    if (got.length) {
      r.smithParts = got;
      r.line = (r.line || '') + got.map(function (g) { return ' You took a ' + g.part + ' for ' + g.smith + ' (' + g.have + '/' + g.need + ').'; }).join('');
    }
  }
  var finish0 = hooks.finishWild;
  if (finish0) hooks.finishWild = function (s, b) { var r = finish0(s, b); try { onWild(s, b, r); } catch (e) { } return r; };
  // the Mythos you are looking for turns up far more often in its region while the request is taken
  hooks.wildBoost = function (s, id, reg) {
    var m = s.smith; if (!m || !m.q) return 1;
    var boost = 1;
    Object.keys(m.q).forEach(function (tid) {
      var S0 = SMITHS[tid], q = m.q[tid]; if (!S0 || !q || !q.on || q.stage >= 3) return;
      var c = S0.r[q.stage]; if (c.id === id && (!reg || region(tid) === reg.id) && (m.parts[tid] | 0) < c.n) boost = 6;
    });
    return boost;
  };
  function active(s) {
    var m = st(s), out = [];
    Object.keys(SMITHS).forEach(function (tid) { var rq = reqState(s, tid); if (rq.on && rq.cur) out.push({ town: tid, smith: SMITHS[tid].name, info: reqInfo(s, tid) }); });
    return out;
  }
  function smithOfTown(tid) { return SMITHS[tid] || null; }
  function smithPeople() { var o = {}; Object.keys(SMITHS).forEach(function (t) { o[t] = SMITHS[t].id; }); return o; }

  E.SMITHS = SMITHS; E.smith = smithOfTown; E.smithStock = stock; E.smithBuy = buy; E.smithUpCost = upCost; E.smithUpgrade = upgrade; E.smithCap = mwCap;
  E.smithEnchant = enchant; E.smithEnchCost = enchCost; E.smithEnchVal = enchVal; E.enchLine = enchLine; E.smithReq = reqInfo; E.smithReqTake = reqTake;
  E.smithReqDrop = reqDrop; E.smithReqTurnIn = reqTurnIn; E.smithDisc = discount; E.smithActive = active; E.smithTier = tierOf; E.smithIlv = ilvAt;
  E.smithPeople = smithPeople; E.smithRegion = region; E.STOCK_HOURS = STOCK_HOURS;
  return E;
});
