/* Ascend v7.1: the Heart. Kept quiet on purpose: nothing in the app points straight at it.
   The world learns it bit by bit, through townsfolk rumors, lore stones and the legends' own lore.
   Installs after legends.js, town.js, world.js, dungeon.js and lore.js. Original content for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  var GOD = 'vaelthys';
  // a rarity above legendary, used by one Mythos only
  E.SPIRIT_RARITY.divine = { name: 'Divine', mult: 3.4, unlock: 9999, call: 52, recruit: 0, color: '#fff1a6' };
  if (!E.allyDef(GOD)) {
    I.addSpirit([GOD, 'light', ['Vaelthys, the Sleeping Heart', 'Vaelthys, the Waking Heart', 'Vaelthys, Heart of All Gates'], ['sun', 'sun', 'sun'],
      'The dream the land had of itself, older than kings and Gates.', 'Strikes every enemy with light that remembers every element, heals you and itself, and cannot be stunned.',
      { hits: 2, hitMult: 0.75, crit: 35, heal: 6, aoeMult: 1.1 }], true);
    var d = E.allyDef(GOD), legM = E.SPIRIT_RARITY.legendary.mult;
    d.rarity = 'divine'; d.legend = false; d.god = true; d.secret = true; d.land = -1; d.trialOnly = false; d.role = 'Divine'; d.color = '#fff1a6';
    d.hp = Math.round(d.hp / legM * 3.4 * 100) / 100; d.atk = Math.round(d.atk / legM * 3.4 * 100) / 100; d.noStun = true;
    var F = E.ALLY_FORMS[GOD];
    F[1].desc = 'Waking. Its light reaches every enemy and mends its Binder.'; F[2].desc = 'Whole again. Light that remembers every element, and it rises once if it falls.'; F[2].color = '#fff1a6';
    E.EXTRA_LORE = E.EXTRA_LORE || {};
    E.EXTRA_LORE[GOD] = {
      lore: 'Before there were kings, before the Gates, the land dreamed of itself, and the dream had a shape. The first people of Aurendal called it Vaelthys and built their cathedral over the place where it slept. Three hundred years ago the last kings tried to put it in chains. It broke into fourteen pieces rather than be held, and the city sank into the sea. Every Gate since has been a crack in the place where it tore.',
      forms: [
        'A sleeping light at the bottom of the world, curled around a wound. It dreams of the fourteen and waits for them to come home.',
        'Awake now, and watching. Its light bends around it like heat over stone, and every Gate in the land flickers when it breathes.',
        'Whole again, and calm in the way the sea is calm. It chose its Binder not for winning, but for what they did after. It remembers every element, because every element was once a part of it.'
      ]
    };
  }
  var FINAL_GATE = 21, FINAL_ENERGY = 30;
  E.FINAL_WORDS = { a: ['Dreaming', 'Golden', 'Weightless', 'Silent', 'Sunken', 'Singing', 'Drowned', 'First'], n: ['Nave', 'Choir', 'Reliquary', 'Heartwalk', 'Vault', 'Garden', 'Stair', 'Cloister'], boss: 'The Heart of All Gates' };
  E.FINAL_ENTRY = 'The Drowned Stair';
  function legendsBound(s) { return (E.LEGEND_HUNTS || []).filter(function (h) { return s.allies && s.allies[h.id]; }).length; }
  function heartOpen(s) { return legendsBound(s) >= 14 && !(s.finale && s.finale.done); }
  function startHeart(s) {
    if (!heartOpen(s)) return { error: 'Only dark water.' };
    if (s.dungeon) return { error: 'Finish or leave the Gate you are in first.' };
    if (s.player.energy < FINAL_ENERGY) return { error: 'You need ' + FINAL_ENERGY + ' energy.' };
    s.player.energy -= FINAL_ENERGY;
    s.finale = s.finale || {}; s.finale.tries = (s.finale.tries || 0) + 1;
    var seed = Math.floor(I.rng() * 2147483647);
    s.dungeon = E.dungeonNewRun(s, FINAL_GATE, false, seed, { final: true, size: [3, 3], noSeal: true, rid: 1 });
    I.logMsg(s, 'Followed the light down into the drowned cathedral.');
    return { dungeon: s.dungeon };
  }
  hooks.finalBoss = function (s, run, d, roomName) {
    var lv = Math.max(130, I.plv(s)), e = I.enemyUnit('Vaelthys, the Waking Heart', lv, true, 'sp:' + GOD + ':1', 'light');
    e.brkMul = 0.5; e.hp = e.maxHp = Math.round(e.maxHp * 13); e.atk *= 2.2; e.def *= 1.6; e.boss = true; e.legend = true; e.god = true; e.noStun = true; e.spirit = GOD;
    var b = I.newBattle(s, d, { allyFrac: run.allyFrac, gate: FINAL_GATE, waves: 1, enemies: [e], title: 'The Heart of All Gates' });
    b.wave = 0; b.finishHook = 'finishGod'; b.noLoot = true; b.droom = 'god'; b.dkind = 'god'; b.god = true;
    b.log.unshift('Light pours through the drowned cathedral. Vaelthys opens its eyes, and every Gate in the land holds its breath.');
    b.log.push('Vaelthys will not be held by strength alone. Wear it down, then throw a Binding Seal.');
    if (I.gapScale) I.gapScale(s, b, e); if (I.rollIntent) I.rollIntent(e);
    if (hooks.spareSync) hooks.spareSync(s, b);
    return b;
  };
  hooks.finishGod = function (s, b) {
    var p = s.player, ev = [], lvl = Math.max(10, Math.min(E.MAX_ALLY_LVL, p.level));
    if (!b.caughtId) {
      // v7.6.1: winning alone doesn't bind it. It fades back into the light and waits for you.
      var cr0 = 800, xp0 = 600; p.crystals += cr0; I.gainXp(s, xp0, ev);
      s.finale = s.finale || {}; s.finale.beaten = (s.finale.beaten || 0) + 1;
      I.logMsg(s, 'Vaelthys fell back into the light. It is still waiting under the bay.');
      delete s.dungeon;
      return { cr: cr0, xp: xp0, events: ev, spirits: I.finishAllies(s, b), line: 'Vaelthys folds back into its own light. It is not gone. Come back with Binding Seals.' };
    }
    s.allies[GOD] = { lvl: lvl, xp: 0, battles: 0, kills: 0 };
    if (E.ensureAlly) E.ensureAlly(s.allies[GOD]);
    s.allies[GOD].stage = 2;
    s.finale = s.finale || {}; s.finale.done = Date.now();
    var cr = 5000, xp = 4000; p.crystals += cr; I.gainXp(s, xp, ev); p.shards = (p.shards || 0) + 40;
    if (s.guild) { p.stone = (p.stone | 0) + 60; I.tally(s, 'stone', 60); }
    if (s.titles && s.titles.indexOf('Heart-Bound') < 0) s.titles.push('Heart-Bound');
    I.tally(s, 'recruits'); I.tally(s, 'heart');
    I.logMsg(s, 'Vaelthys, Heart of All Gates, chose to walk with you.');
    delete s.dungeon;
    return { cr: cr, xp: xp, shards: 40, events: ev, god: true, spirits: I.finishAllies(s, b), title: 'Heart-Bound',
      line: 'Vaelthys lowers its light. It does not bow. It steps beside you, and stays.' };
  };

  // ----- the world tells it in pieces -----
  // what townsfolk say, a little clearer the more legends you have found
  var RUMORS = [
    ['My grandmother said the Gates are a wound, and wounds always have a body attached.', 'The old songs count the legends on your fingers and toes, and you run out of fingers.', 'There was a city where the bay is now. The fishers still pull up roof tiles in their nets.'],
    ['They say each legend ran as far from the old capital as it could get. Funny how none of them ever ran into the sea.', 'Have you seen the old cathedral spire, out in the bay? On a calm day, from the middle pier.', 'A priest told me the legends are not guardians. He said they are pieces.'],
    ['The lamps at the Lantern Guild flickered the night you bound that legend. Everyone in Veyl noticed.', 'Fourteen, the songs say. One for every road out of the old city.', 'My boy swears he saw a light moving under the water past the middle pier. Fishers say it only happens when the legends stir.'],
    ['Something under the bay hums at night now. You can feel it through the boards of the middle pier.', 'If you have found nearly all of them, I would stay close to home. Whatever they belong to is close to home.', 'The Guildmaster stands on the middle pier every morning now, just looking down.']
  ];
  var talk0 = E.townTalk;
  if (talk0) E.townTalk = function (s, town, id) {
    var r = talk0.apply(this, arguments);
    if (r && r.ok && r.talked >= 2) {
      var h = 0, k = town + ':' + id; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
      if (((h >>> 0) + r.talked) % 3 === 0) {
        var n = legendsBound(s), tier = n >= 12 ? 3 : n >= 7 ? 2 : n >= 3 ? 1 : 0, pool = RUMORS[tier];
        r.line = pool[((h >>> 0) + r.talked) % pool.length]; r.rumor = true;
      }
    }
    return r;
  };
  // some lore stones remember the night the Light broke
  var STONES = [
    'Under the old words, newer ones are scratched in a hurry: "It did not die. It came apart. Count them."',
    'At the foot of the stone someone carved fourteen small suns in a ring, and one large sun in the middle with no face.',
    'The stone is warm on one side only, the side that faces Veyl Harbor.',
    '"The kings pulled the chains and the Light came apart in their hands. Fourteen sparks fled to the fourteen corners. The cathedral went down with the city." That is all it says.',
    '"When the fourteen come home, the lantern will be lit." The carving of a lantern beside it has been polished smooth by many hands.',
    'A pilgrim scratched a map here: a bay, a middle pier, and a spire under the water.'
  ];
  function stoneHint(poi) { if (!poi || poi.kind !== 'lore') return null; var id = String(poi.id || (poi.x + ',' + poi.y)), h = 0; for (var i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) | 0; h = h >>> 0; return h % 4 === 1 ? STONES[(h >> 3) % STONES.length] : null; }
  var info0 = E.poiInfo, use0 = E.usePoi;
  if (info0) E.poiInfo = function (s, poi) { var r = info0.apply(this, arguments), hint = stoneHint(poi); if (r && r.done && hint && r.text && r.text.indexOf(hint) < 0) r.text += ' ' + hint; return r; };
  if (use0) E.usePoi = function (s, poi) { var r = use0.apply(this, arguments), hint = stoneHint(poi); if (r && r.kind === 'lore' && hint && r.text) r.text += ' ' + hint; return r; };
  // each legend's own lore ends with the same thread
  var LEGEND_THREAD = 'It does not remember being born. It remembers being torn away from something larger, and running, and the sound of a city going under the sea.';
  E.LEGEND_THREAD = LEGEND_THREAD;
  var BOUND_NEWS = ['Far away, the lamps of Veyl Harbor flicker once.', 'For a moment you hear bells under water.', 'Something under the sea turns over in its sleep.'];
  var fl0 = hooks.finishLegend;
  if (fl0) hooks.finishLegend = function (s, b) {
    var r = fl0.apply(this, arguments), n = legendsBound(s);
    if (r && r.line && !r.legendEscaped) r.line += n >= 14 ? ' Far away in Veyl Harbor, every lamp burns gold.' : ' ' + BOUND_NEWS[n % BOUND_NEWS.length];
    return r;
  };

  E.heartOpen = heartOpen; E.startHeart = startHeart; E.legendsBound = legendsBound; E.GOD_ID = GOD;
  return E;
});
if (typeof window !== 'undefined') { window.BRANCH_ART = window.BRANCH_ART || {}; ['vaelthys_0', 'vaelthys_1', 'vaelthys_2'].forEach(function (k) { window.BRANCH_ART[k] = 1; }); }
