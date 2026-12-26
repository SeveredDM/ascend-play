/* v4.8 hidden things. Nothing in the app lists these: they are found by playing. Secret spirits stay out of the codex
   until they are yours. Progress shows only as a percentage in Journey > Milestones > Secrets.
   Installs like the other modules, after world.js, raids.js and town.js. Original content for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  var ROWS = [
    ['chantling', 'storm', 'Trickster', 'epic', ['Chimla', 'Chimlavoce', 'Chimlarunde'], ['fairy', 'imp-laugh', 'angel-wings'], 'Born from a rhyme the harbor children have chanted for a hundred years.'],
    ['chestmaw', 'earth', 'Brawler', 'epic', ['Mawko', 'Mawkrak', 'Mawkrakor'], ['open-treasure-chest', 'open-treasure-chest', 'open-treasure-chest'], 'It pretended to be treasure for so long that it forgot it was not.'],
    ['lanternmoth', 'light', 'Healer', 'epic', ['Phaelo', 'Phaelovar', 'Phaelovarel'], ['butterfly', 'butterfly-flower', 'butterfly'], 'Follows lamplighters after midnight, looking for a light that went out long ago.'],
    ['bellwraith', 'shadow', 'Caster', 'epic', ['Klongo', 'Klongaru', 'Klongarund'], ['floating-ghost', 'ghost', 'dread-skull'], 'It rang the harbor bell the night the first Gate opened, and it never stopped.'],
    ['cometpup', 'light', 'Striker', 'epic', ['Stellko', 'Stellkarn', 'Stellkarnis'], ['sitting-dog', 'jumping-dog', 'star-swirl'], 'Fell out of the sky during a raid and decided to stay.']
  ];
  ROWS.forEach(function (r) { if (!E.allyDef(r[0])) { I.addSpirit(r, false); var d = E.allyDef(r[0]); d.secret = true; d.land = -1; d.trialOnly = false; } });
  var SECRET_LORE = {
    chantling: { lore: 'Every child in Veyl Harbor learns the same rhyme. Nobody remembers who taught it to the first one. The rhyme remembers.', forms: ['A giggle that floats a little above the cobbles.', 'It hums the rhyme back to you, slightly wrong, on purpose.', 'The whole harbor seems to sing along when it is near.'] },
    chestmaw: { lore: 'Treasure hunters have been bitten by chests for as long as there have been chests. Most of them were careless. Some of them were not.', forms: ['A small chest with too many teeth.', 'It keeps a single gold coin on its tongue as bait.', 'A vault on legs. It is very proud of its lock.'] },
    lanternmoth: { lore: 'The first lamplighter of Veyl Harbor walked the shore every night until she was very old. When she died, her last lantern went out. Something has been looking for it ever since.', forms: ['A moth with a faint glow on its wings.', 'It lights a little path wherever it flies.', 'It found the lantern. It became the lantern.'] },
    bellwraith: { lore: 'Beneath the harbor there is a vault, and in the vault there is a bell. It rang when the first Gate opened. It is still ringing, under the water, where no one can hear it.', forms: ['A cold shape that hums at one low note.', 'Each time it moves, somewhere a bell tolls.', 'The bell and the ringer are the same thing now.'] },
    cometpup: { lore: 'When a zodiac Mythos falls fast enough, a little of the sky falls with it. Once, the little piece of sky had a tail, and it wagged.', forms: ['A puppy made of warm starlight.', 'It leaves glittering paw prints that fade by morning.', 'It runs across the night sky, and the stars run with it.'] }
  };
  E.EXTRA_LORE = E.EXTRA_LORE || {}; Object.keys(SECRET_LORE).forEach(function (k) { E.EXTRA_LORE[k] = SECRET_LORE[k]; });

  var IDS = ['chant', 'mimic', 'moth', 'vault', 'ouma', 'comet'];
  var NAMES = { chant: 'The Harbor Rhyme', mimic: 'Not a Chest', moth: 'After Midnight', vault: 'The Undertow Vault', ouma: 'Ouma\u2019s Week', comet: 'Faster Than Starlight' };
  // the hidden Gate under the harbor
  var VAULT = { key: 'X1', rank: 'B', name: 'The Undertow Vault', el: 'water', rec: 30, lvl: [30, 36], cost: 16, cr: 90, xp: 110, theme: 'undead', scene: 6, secret: true, region: 9,
    minions: ['Drowned Bellringer', 'Barnacle Wight'], boss: 'Klongarund', color: '#2ad0c0', icons: ['skeleton', 'floating-ghost', 'dread-skull'] };
  VAULT.words = { a: ['Flooded', 'Bell-hung', 'Silent', 'Barnacled', 'Sunken', 'Echoing', 'Green', 'Cold'], n: ['Cellar', 'Cistern', 'Vault', 'Stair', 'Bell Room', 'Archive', 'Crypt', 'Tunnel'], boss: 'The Bell Chamber' };
  E.GATES.push(VAULT);
  var VAULT_GI = E.GATES.length - 1;
  if (E.GATE_TALES) E.GATE_TALES[VAULT_GI] = { title: 'The Undertow Vault', text: ['Under the harbor, past the fish market drains, there is a door that every lore stone on the mainland points to. Nobody living has opened it.', 'Behind it, water drips onto stone in a slow, steady rhythm, like a bell that never stops ringing.'] };
  // v7.0: one connected world. The mainland's stones are the ones in its regions; the old spot is now by Veyl's bay.
  var MAIN = E.WORLD ? { marks: E.WORLD.marks, pois: (E.WORLD.pois || []).filter(function (p) { var r = E.worldRegionDef ? E.worldRegionDef(p.region) : null; return !r || !r.land; }) } : null;
  var vaultSpot = E.WORLD && E.WORLD.vaultSpot ? E.WORLD.vaultSpot : null;
  function nearVeyl(s) {
    var w = s.world, vt = E.worldTownById ? E.worldTownById('veyl') : null;
    if (s.tw) return String(s.tw.map).split(':')[0] === 'veyl';
    return !!(w && vt && w.x >= vt.x - 6 && w.x < vt.x + vt.w + 6 && w.y >= vt.y - 6 && w.y < vt.y + vt.h + 12);
  }
  function sec(s) { s.secrets = s.secrets || { found: {}, news: [] }; s.secrets.found = s.secrets.found || {}; s.secrets.news = s.secrets.news || []; return s.secrets; }
  function mainWorld(s) { return s.world; }
  function loreRead(s) {
    var w = mainWorld(s); if (!w || !MAIN) return 0;
    return MAIN.pois.filter(function (p) { return p.kind === 'lore' && w.found && w.found[p.id]; }).length;
  }
  function loreTotal() { return MAIN ? MAIN.pois.filter(function (p) { return p.kind === 'lore'; }).length : 99; }
  function vaultOpen(s) { return loreRead(s) >= loreTotal(); }
  function syncVaultMark(s) {
    if (!MAIN || !vaultSpot) return;
    var has = MAIN.marks.some(function (m) { return m.secret; }), want = vaultOpen(s);
    if (want && !has) MAIN.marks.push({ kind: 'gate', gate: VAULT_GI, x: vaultSpot.x, y: vaultSpot.y, secret: true });
    else if (!want && has) { var i = MAIN.marks.map(function (m) { return !!m.secret; }).indexOf(true); MAIN.marks.splice(i, 1); }
  }
  function giveSpirit(s, id, lvl) {
    if (s.allies[id]) { s.essence = s.essence || {}; s.essence[id] = (s.essence[id] || 0) + 10; return false; }
    s.allies[id] = { lvl: Math.max(1, Math.min(E.MAX_ALLY_LVL, lvl)), xp: 0, bond: 0 }; I.tally(s, 'recruits'); return true;
  }
  function mark(s, id) {
    var S2 = sec(s); if (S2.found[id]) return false;
    S2.found[id] = Date.now(); S2.news.push(id); I.tally(s, 'secrets');
    if (count(s) >= IDS.length && !S2.allNews) { S2.allNews = true; S2.news.push('all'); }
    I.logMsg(s, 'Secret found: ' + NAMES[id] + '.');
    return true;
  }
  function check(s) {
    var S2 = sec(s), p = s.player;
    if (s.allies && s.allies.chestmaw) mark(s, 'mimic');
    if (s.allies && s.allies.lanternmoth) mark(s, 'moth');
    if ((p.firstClears || {}).X1 && !S2.found.vault) {
      giveSpirit(s, 'bellwraith', Math.round(p.level * 0.7));
      var it = I.makeItem(s, 'B', 'legendary', 'weapon', 'staff');
      it.name = 'Bellringer\u2019s Rod'; it.unique = true; it.note = 'Still rings, faintly, when a Gate is near.'; it.el = 'shadow'; it.bonus.mag = (it.bonus.mag || 0) + 25;
      if (!I.addItem(s, it)) p.crystals += 400;
      mark(s, 'vault');
    }
    syncVaultMark(s);
    return S2;
  }
  function count(s) { var f = sec(s).found; return IDS.filter(function (k) { return f[k]; }).length; }
  function pct(s) { check(s); return Math.floor(count(s) / IDS.length * 100); }
  function news(s) {
    var S2 = check(s), out = S2.news.slice(); S2.news = [];
    return out.map(function (id) { return id === 'all' ? { id: 'all', name: 'Every secret', all: true } : { id: id, name: NAMES[id], pct: pct(s) }; });
  }
  // 1. a rhyme on the move arrows, in town
  var CHANT = ['0,-1', '0,-1', '0,1', '0,1', '-1,0', '1,0', '-1,0', '1,0'], buf = [];
  function chantStep(s, dx, dy) {
    buf.push(dx + ',' + dy); if (buf.length > CHANT.length) buf.shift();
    if (buf.join('|') !== CHANT.join('|')) return null;
    buf = [];
    var w = s.world; if (!w || !nearVeyl(s)) return null;
    if (sec(s).found.chant) return null;
    giveSpirit(s, 'chantling', Math.round(s.player.level * 0.7) + 2); s.player.crystals += 300;
    if (s.titles && s.titles.indexOf('Harbor Kid') < 0) s.titles.push('Harbor Kid');
    mark(s, 'chant');
    return { ok: true };
  }
  // 2. some chests bite
  var use0 = E.usePoi;
  if (use0) E.usePoi = function (s, poi) {
    if (poi && poi.kind === 'chest' && E.poiInfo) {
      var inf = E.poiInfo(s, poi);
      if (!inf.done && !inf.unique && I.rng() < 0.04) {
        s.world.chestDay = s.world.chestDay || {}; s.world.chestDay[poi.id] = I.dayKey();
        return { kind: 'chest', mimic: true, events: [], encounter: { kind: 'secret', id: 'chestmaw' } };
      }
    }
    return use0.apply(this, arguments);
  };
  // 3. something follows the lamplighters after midnight
  var step0 = E.worldStep;
  if (step0) E.worldStep = function (s, dx, dy) {
    var r = step0.apply(this, arguments);
    if (r && r.moved && !r.encounter && nearVeyl(s)) {
      var hr = new Date().getHours();
      if (hr >= 0 && hr < 3 && I.rng() < 0.1 && s.player.energy >= (E.WILD_COST || 2)) r.encounter = { kind: 'secret', id: 'lanternmoth' };
    }
    return r;
  };
  var wild0 = E.startWild;
  if (wild0) E.startWild = function (s, enc) {
    if (!enc || enc.kind !== 'secret') return wild0.apply(this, arguments);
    var cost = E.WILD_COST || 2;
    if (s.player.energy < cost) return { error: 'Too tired to fight. Finish quests for energy.' };
    s.player.energy -= cost;
    var d = E.allyDef(enc.id), lv = Math.max(3, Math.min(128, I.plv(s) + 1)), form = I.showLv(lv) >= E.EVOLVE_AT[2] + 5 ? 2 : I.showLv(lv) >= E.EVOLVE_AT[1] + 3 ? 1 : 0;
    var name = (E.ALLY_FORMS[d.id][form] || {}).name || d.name;
    var e = I.enemyUnit(name, lv, false, 'sp:' + d.id + ':' + form, d.el);
    e.hp = e.maxHp = Math.round(e.maxHp * 2.2); e.atk *= 1.05; e.spirit = d.id; e.wildSpirit = true;
    var b = I.newBattle(s, I.derived(s), { gate: 0, waves: 1, enemies: [e], title: name, wild: { kind: 'spirit', id: d.id, form: form, region: 0, lvl: lv } });
    b.secret = d.id;
    b.log.unshift(enc.id === 'chestmaw' ? 'The chest grins at you. It has teeth.' : 'A soft light drifts out of the dark and circles your head.');
    if (hooks.spareSync) hooks.spareSync(s, b);
    return { battle: b };
  };
  // 4. Ouma asks for a week of your company
  var talk0 = E.townTalk;
  if (talk0) E.townTalk = function (s, town, id) {
    var r = talk0.apply(this, arguments);
    if (!r || r.error || town !== 'veyl' || id !== 'ouma') return r;
    var S2 = sec(s), q = S2.ouma = S2.ouma || {};
    if (S2.found.ouma) return r;
    var healers = Object.keys(s.allies).filter(function (k) { var d = E.allyDef(k); return d && d.role === 'Healer'; }).length;
    if (!q.started && E.townMet(s, town, id) >= 7) { q.started = true; r.line = '"Seven days you came to see an old woman. Most hunters don\u2019t come twice. Bring three healing Mythos to me, and I\u2019ll give you something I made for my own daughter."'; }
    else if (q.started && healers >= 3) {
      var it = I.makeItem(s, I.lootTier(I.plv(s)), 'legendary', 'armor', 'robe');
      it.name = 'Ouma\u2019s Moss Shawl'; it.unique = true; it.note = 'Smells of rain and old herbs. Mends you slowly.'; it.bonus.hp = (it.bonus.hp || 0) + 150;
      if (!I.addItem(s, it)) s.player.crystals += 400; else r.item = it;
      if (s.titles && s.titles.indexOf('Ouma\u2019s Favorite') < 0) s.titles.push('Ouma\u2019s Favorite');
      r.line = '"Three healers. Good. You listen. Here, take this. Wear it when the nights are long."';
      mark(s, 'ouma');
    } else if (q.started) r.line = '"Three healing Mythos, dear. You have ' + healers + '. Off you go."';
    return r;
  };
  // 5. beat a zodiac raid boss very quickly
  var raidFin = hooks.finishRaid;
  if (raidFin) hooks.finishRaid = function (s, b) {
    var r = raidFin.apply(this, arguments);
    if (b && b.turn <= 5 && !sec(s).found.comet) {
      giveSpirit(s, 'cometpup', Math.round(s.player.level * 0.7) + 2);
      mark(s, 'comet'); r.comet = true;
    }
    return r;
  };
  // the Secrets milestone: percent found, with prizes that exist nowhere else
  function uniqueItem(s, name, slot, type, note, bonus, el) {
    var it = I.makeItem(s, I.lootTier(Math.max(10, I.plv(s))), 'legendary', slot, type);
    it.name = name; it.unique = true; it.note = note; if (el) it.el = el;
    Object.keys(bonus).forEach(function (k) { it.bonus[k] = (it.bonus[k] || 0) + bonus[k]; });
    if (!I.addItem(s, it)) { s.player.crystals += 500; return null; }
    return it;
  }
  var PRIZES = {
    16: { text: 'the Seeker\u2019s Cloak', give: function (s) { return uniqueItem(s, 'Seeker\u2019s Cloak', 'armor', 'leather', 'For people who look under things.', { dodge: 8, find: 15 }); } },
    33: { text: 'a bag of rare supplies', give: function (s) { var b = s.player.bag = s.player.bag || {}; b.tome = (b.tome || 0) + 2; b.energy_l = (b.energy_l || 0) + 3; s.player.seals = (s.player.seals || 0) + 5; return null; } },
    50: { text: 'the Whisperblade', give: function (s) { return uniqueItem(s, 'Whisperblade', 'weapon', 'dagger', 'It tells you where things are hidden. Quietly.', { crit: 12, double: 6 }, 'shadow'); } },
    66: { text: '+1 to every stat', give: function (s) { Object.keys(s.player.stats).forEach(function (k) { s.player.stats[k] = Math.min(E.STAT_CAP || 150, s.player.stats[k] + 1); }); return null; } },
    83: { text: 'the Lantern of Lost Things', give: function (s) { return uniqueItem(s, 'Lantern of Lost Things', 'weapon', 'staff', 'Its light shows what others missed.', { mag: 30, find: 20 }, 'light'); } },
    100: { text: 'the Mantle of Hidden Things', give: function (s) { s.player.crystals += 1000; return uniqueItem(s, 'Mantle of Hidden Things', 'armor', 'chain', 'Woven from every secret you found.', { hp: 200, dodge: 10, crit: 8 }); } }
  };
  if (E.TRACKS && E.TRACK_CATS) {
    if (!E.TRACK_CATS.some(function (c) { return c[0] === 'secrets'; })) E.TRACK_CATS.push(['secrets', 'Secrets', 'sparkles']);
    E.TRACKS.push({ id: 'secrets', cat: 'secrets', icon: 'sparkles', name: 'Secrets', what: 'of the secrets found', unit: '%', f: pct,
      goals: [16, 33, 50, 66, 83, 100], titles: { 50: 'Seeker', 100: 'Keeper of Secrets' },
      bonus: Object.keys(PRIZES).reduce(function (o, k) { o[k] = PRIZES[k].text; return o; }, {}),
      reward: function (s, goal) { var P0 = PRIZES[goal]; return P0 ? { text: P0.text, item: P0.give(s) } : null; } });
  }
  E.secretNews = news; E.secretPct = pct; E.secretChant = chantStep; E.secretCheck = check; E.SECRET_COUNT = IDS.length;
  return E;
});
