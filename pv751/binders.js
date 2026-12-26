/* Ascend v8.0: rival Binders.
   Binders are rare. Now and then a map fight turns out to be another Binder with a team of their own: eight named
   Binders who each tell a short story over four meetings, and nameless wandering Binders. Their team is the size of
   yours and their Mythos evolve to keep pace. You can flee, and seals can't be thrown at another Binder's Mythos.
   Wins pay about twice a wild fight, give a crest for each meeting (bronze, silver, gold, star) and sometimes a
   Lantern Seal, a rare seal that throws truer. Each new game draws every Binder's signature Mythos from a short list.
   Installs after world.js, smiths.js and secrets.js. Original characters for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, hooks = E.hooks;
  if (!I || !hooks || !E.startWild) return E;
  function rng() { return I.rng ? I.rng() : Math.random(); }

  var TIER = ['Bronze', 'Silver', 'Gold', 'Star'];
  // home: map regions where they turn up; pool: signature lines (one drawn per new game); lead: level rule
  var CAST = [
    { id: 'kael', name: 'Kael Varrow', title: 'Rival Binder', gender: 'man', color: '#ff6a6a', home: 'all', lead: 'player', plus: 1, pool: 'counter',
      look: 'lean young man, silver-white undercut, a scar through one eyebrow, long navy Guild coat worn open, red scarf',
      gate: [3, 25, 60, 100],
      meet: [
        [['n', 'You\u2019re the one the lantern burned blue for? Huh. I thought you\u2019d be taller.'], ['h', 'And you are?'], ['n', 'Kael Varrow. I walked out of the Guild the day they told me to wait my turn. Show me what you\u2019ve got.']],
        [['n', 'Still at it? Good. I\u2019d hate to be the only one taking this seriously.'], ['n', 'My partner and I trained every night since we last met. Let\u2019s see whose nights were longer.']],
        [['n', 'They\u2019re starting to talk about you in the taverns. Not about me.'], ['h', 'Does that bother you?'], ['n', 'It makes me want to win. Come on.']],
        [['n', 'I think I left the Guild because I was scared I\u2019d never be good enough to stay.'], ['n', 'You never once looked scared. One more, for real this time.']]
      ],
      win: ['Tch. Again. Next time, then.', 'Fine. You earned that.', 'Not bad. Not bad at all.', 'You\u2019re the real thing. Thanks for not holding back.'],
      lose: 'Train harder. I\u2019ll be waiting.' },
    { id: 'brynn', name: 'Brynn Fenwick', title: 'Meadow Binder', gender: 'woman', color: '#9fe870', home: [1, 2], lead: 'region', plus: 0, pool: ['mossling', 'glimmerfly', 'hearthfinch'],
      look: 'freckled young woman in her twenties, sandy ponytail, straw hat, green work dress, a satchel over one shoulder',
      meet: [
        [['n', 'Oh! A new Binder! Sorry, I don\u2019t meet many out here. Want to trade a friendly round?'], ['n', 'Don\u2019t worry, I\u2019ll go easy. Mostly.']],
        [['n', 'You again! I\u2019ve been teaching the farm kids about Mythos. They wanted to know who beat me.'], ['n', 'Help me give them a better story this time?']],
        [['n', 'The marsh folk say a Binder used to walk these roads every spring. I\u2019d like that to be me one day.'], ['n', 'So I need the practice.']],
        [['n', 'I think I\u2019m going to stay here and look after the meadows. Somebody should.'], ['n', 'One last round before you go somewhere I can\u2019t follow?']]
      ],
      win: ['Ha! You really are good.', 'Wow. The kids are going to love this.', 'One day I\u2019ll get you.', 'Go on, then. Go save the world for me.'],
      lose: 'Don\u2019t worry, everyone has off days. Come back soon!' },
    { id: 'torvald', name: 'Torvald Grisk', title: 'Deep-shaft Binder', gender: 'man', color: '#d08a4a', home: [3, 4], lead: 'region', plus: 0, pool: ['kilngolem', 'pyreboar', 'quarrymole'],
      look: 'huge bearded former miner, soot-black hair and beard, lamp helmet, leather apron, a pickaxe across his back',
      meet: [
        [['n', 'You\u2019ve got the look. A Binder. Down in the shafts my partner here pulled six men out of a cave-in.'], ['n', 'Let\u2019s see if you hit as hard as falling rock.']],
        [['n', 'The badlands are getting worse. Mythos coming up from places we never dug.'], ['n', 'A good fight clears the head. You in?']],
        [['n', 'I quit the mines last week. My partner and I are going to walk the Wastes and see what\u2019s waking up.'], ['n', 'First, though. Round three.']],
        [['n', 'Found the bottom of the Wastes. Didn\u2019t like what was down there.'], ['n', 'You\u2019ll be going there one day. So I\u2019ll make sure you\u2019re ready.']]
      ],
      win: ['Ha! Solid.', 'You hit like a landslide.', 'Good. You\u2019re getting heavier.', 'Go on, then. Mind the deep places.'],
      lose: 'Get up. Dust yourself off. That\u2019s all mining is, too.' },
    { id: 'odalys', name: 'Odalys Wrenhollow', title: 'Sea-captain Binder', gender: 'woman', color: '#4ab0ff', home: [5, 6], lead: 'region', plus: 2, pool: ['reefdrake', 'eel', 'rimesquid'],
      look: 'sea captain in her forties, long auburn braid, tricorn hat, blue greatcoat with brass buttons, a cutlass at her hip',
      meet: [
        [['n', 'A Binder on my coast and nobody told me? Captain Odalys Wrenhollow. My ship sank, but my crew didn\u2019t.'], ['n', 'Let\u2019s see what you\u2019re made of.']],
        [['n', 'Storms off the Highlands have been eating fishing boats. My partner and I pull out who we can.'], ['n', 'Spar with me. It\u2019s the only rest I get.']],
        [['n', 'I found my old ship on the reef. Something had made a nest in the hold.'], ['n', 'I left it there. Some things should keep what they find. Now, en garde.']],
        [['n', 'I\u2019m building a new ship. Bigger. I\u2019ll name it after the next Binder who beats me.'], ['h', 'Then I\u2019d better win.'], ['n', 'Ha! Then show me.']]
      ],
      win: ['Well sailed.', 'You\u2019ve got sea legs after all.', 'Hah! A fair wind to you.', 'I\u2019ll paint your name on the bow.'],
      lose: 'The sea doesn\u2019t care who\u2019s brave. Get your breath back.' },
    { id: 'ozren', name: 'Ozren Halim', title: 'Pilgrim Binder', gender: 'man', color: '#ffd36a', home: [7], lead: 'region', plus: 2, pool: ['solarbull', 'radianttiger', 'scorchion'],
      look: 'desert pilgrim monk with dark skin and a shaved head, white and gold robes, a tall staff topped with a sun disc',
      meet: [
        [['n', 'Peace, traveller. I walk the dunes to learn patience from the sun.'], ['n', 'And from Binders who cross my path. Will you teach me something today?']],
        [['n', 'The sun does not hurry, yet it is never late. I am trying to fight like that.'], ['n', 'Shall we see whether I have learned?']],
        [['n', 'I found a shrine half buried in the sand. Someone had left a lamp burning there. I do not know who.'], ['n', 'Let us honour them with a good match.']],
        [['n', 'My pilgrimage ends soon. I will go home and teach what the desert taught me.'], ['n', 'Give me one more lesson to carry back.']]
      ],
      win: ['Well struck. I am grateful.', 'You fight like a clear morning.', 'A good lesson.', 'Go well, and keep your lamp lit.'],
      lose: 'Rest in the shade. The dunes will still be here.' },
    { id: 'selene', name: 'Selene Duskmere', title: 'Shadow Binder', gender: 'woman', color: '#b07cff', home: [8, 10], lead: 'region', plus: 3, pool: ['assassin', 'nightviper', 'werewolf'],
      look: 'pale young woman with a sleek black bob and violet eyes, black lace cloak with a silver moth clasp, dark gloves',
      meet: [
        [['n', 'Hush. The Edge listens. You came all this way with your light still burning? Brave, or foolish.'], ['n', 'Let\u2019s find out which.']],
        [['n', 'The shadows here are old. Older than the Gates. My partner was born in one.'], ['n', 'It wants to meet yours.']],
        [['n', 'People think the dark is cruel. It isn\u2019t. It\u2019s only quiet.'], ['n', 'Make some noise with me.']],
        [['n', 'I lit a lamp last night. First time in years. I didn\u2019t hate it.'], ['n', 'That\u2019s your fault. One more fight, and then I\u2019ll forgive you.']]
      ],
      win: ['Hm. Brave, then.', 'You don\u2019t flinch. I like that.', 'Noisy. Good.', 'Keep your light. It suits you.'],
      lose: 'The dark is patient. So am I.' },
    { id: 'taveo', name: 'Taveo Skylark', title: 'Sky-pirate Binder', gender: 'man', color: '#7fd6ff', home: [9, 11], lead: 'region', plus: 3, pool: ['hawk', 'stormram', 'voltmantis'],
      look: 'grinning sky pirate with windswept black curls, brass goggles on his forehead, a long coat with brass buttons, a feather in his hat',
      meet: [
        [['n', 'Ahoy below! Taveo Skylark, captain of nothing yet, terror of the Cays soon.'], ['n', 'Let\u2019s see if a Binder from the mainland can keep up!']],
        [['n', 'I tried to ride a thunderhead across the Cays. It went about as well as you\u2019d think.'], ['n', 'Cheer me up. Fight me!']],
        [['n', 'There\u2019s something huge sleeping under the deep water. I flew over it and my compass spun.'], ['n', 'Best not think about it. Round three!']],
        [['n', 'I\u2019ve got a ship now. A real one. It flies, mostly.'], ['n', 'Come aboard any time. After I win, obviously.']]
      ],
      win: ['Whoa! Nice!', 'You fly better than my ship.', 'Ha! Well played!', 'Fair winds, mainlander.'],
      lose: 'Ha! Don\u2019t worry, the sky knocks everyone down once.' },
    { id: 'hilde', name: 'Hilde Ashgrave', title: 'Guild Champion', gender: 'woman', color: '#e0e8ff', home: [12, 13, 14], lead: 'player', plus: 4, pool: ['glacierstag', 'mammoth', 'sandwyrm'],
      look: 'old woman Guild champion with white hair in a crown braid, a leather eye patch, fur-trimmed steel armour, a long blue cape',
      meet: [
        [['n', 'So you\u2019re the one. I bound my first Mythos the year the Gates closed. I was the last of us for a long time.'], ['n', 'Show an old woman you\u2019re worth the wait.']],
        [['n', 'I lost the eye at the Throne of Storms. Kept everything else. Mostly.'], ['n', 'Again. I want to see you think under pressure.']],
        [['n', 'The Guild offered me the Grandmaster\u2019s chair once. I said no. Chairs don\u2019t fight.'], ['n', 'Come. Let\u2019s make some noise on the mountain.']],
        [['n', 'I think I\u2019ve been waiting for someone to pass this on to.'], ['h', 'Pass what on?'], ['n', 'The job. Beat me properly and it\u2019s yours.']]
      ],
      win: ['Good. Very good.', 'You think fast. Keep it.', 'There. That\u2019s a Binder.', 'Then it\u2019s yours. Look after it.'],
      lose: 'Again tomorrow. That\u2019s how I learned too.' }
  ];
  var BY = {}; CAST.forEach(function (c) { BY[c.id] = c; });
  var COUNTER = { cinderpup: ['tidefin', 'mistotter', 'abysscrab'], frostfang: ['cinderpup'], sparkmouse: ['thornbuck', 'glinthog', 'quarrymole'], dawnhare: ['werewolf'], werewolf: ['dawnhare'] };
  var WANDER_FIRST = ['Arlo', 'Bessa', 'Corin', 'Della', 'Emric', 'Fenna', 'Gideon', 'Holle', 'Ivo', 'Juna', 'Kit', 'Lark', 'Mabe', 'Nils', 'Orrin', 'Pella', 'Quint', 'Rhoda', 'Sim', 'Tilde'];
  var WANDER_TITLE = ['Wandering Binder', 'Travelling Binder', 'Young Binder', 'Road Binder'];
  var RATE = 1 / 28, GAP = 12; // after a gap of twelve fights, about one in twenty-eight: one map fight in forty overall

  function st(s) {
    var b = s.binders = s.binders || {};
    b.met = b.met || {}; b.last = b.last || {}; b.crest = b.crest || {}; b.sig = b.sig || {};
    if (b.since == null) b.since = 0; if (b.wins == null) b.wins = 0;
    return b;
  }
  function hashStr(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function starterOf(s) {
    if (s.starter && E.allyDef(s.starter)) return s.starter;
    var ids = (s.party && s.party.ids) || Object.keys(s.allies || {}); return ids[0] || 'cinderpup';
  }
  // the signature line of a named Binder in this save
  function sigOf(s, c) {
    var B = st(s); if (B.sig[c.id] && E.allyDef(B.sig[c.id])) return B.sig[c.id];
    var pool;
    if (c.pool === 'counter') {
      var sid = starterOf(s), d0 = E.allyDef(sid) || {};
      pool = COUNTER[sid] || E.ALLIES.filter(function (a) { return E.BEATS[a.el] === d0.el && !a.mythic && !a.legend && !a.secret && a.rarity !== 'legendary'; }).map(function (a) { return a.id; });
    } else pool = c.pool;
    pool = pool.filter(function (id) { return E.allyDef(id); });
    if (!pool.length) pool = ['cinderpup'];
    var seed = (s.player && s.player.created) || (s.world && s.world.seed) || 1;
    B.sig[c.id] = pool[hashStr(c.id + ':' + seed) % pool.length];
    return B.sig[c.id];
  }
  function homeHas(c, rid) { return c.home === 'all' || c.home.indexOf(rid) >= 0; }
  function homeRange(c) {
    if (c.gate) return c.gate;
    var lo = 999, hi = 0;
    c.home.forEach(function (rid) { var R = E.worldRegionDef ? E.worldRegionDef(rid) : null; if (R && R.lvl) { lo = Math.min(lo, R.lvl[0]); hi = Math.max(hi, R.lvl[1]); } });
    if (hi === 0) { lo = 1; hi = 20; }
    return [lo, Math.round(lo + (hi - lo) / 3), Math.round(lo + (hi - lo) * 2 / 3), hi];
  }
  function today() { return E.dayKey ? E.dayKey() : new Date().toDateString(); }
  function formFor(lv) { return lv >= E.EVOLVE_AT[2] + 5 ? 2 : lv >= E.EVOLVE_AT[1] + 3 ? 1 : 0; }
  // a trained Binder's Mythos is tougher than a wild one of the same level
  var TUNE_B = { named: { hp: 1.25, atk: 1.12 }, wander: { hp: 1.1, atk: 1.05 }, lead: 1.1 };
  if (typeof process !== 'undefined' && process.env && process.env.BT) { try { TUNE_B = JSON.parse(process.env.BT); } catch (e) { } }
  function mythUnit(id, lv, mul, named) {
    lv = Math.max(1, Math.round(lv)); var T = named ? TUNE_B.named : TUNE_B.wander; mul = (mul || 1) * T.hp;
    var d = E.allyDef(id), form = formFor(lv), F = I.TRIAL_FOE[d.rarity] || I.TRIAL_FOE.common;
    var nm = ((E.ALLY_FORMS[d.id] || [])[form] || {}).name || d.name;
    var e = I.enemyUnit(nm, lv, false, 'sp:' + d.id + ':' + form, d.el);
    e.hp = e.maxHp = Math.round(e.maxHp * F.hp * I.BOSS_TUNE.wildHp * mul); e.atk *= F.atk * I.BOSS_TUNE.wildAtk * T.atk;
    e.spirit = d.id; e.noSeal = true; e.binderMythos = true;
    return e;
  }
  // as many as your party, up to three on the field (the battle screen holds three foes)
  function teamSize(s) { return Math.max(1, Math.min(3, E.partySlots ? E.partySlots(s) : 2)); }
  function mates(s, lead, els, reg, n) {
    var pool = [];
    if (reg && E.wildPool) { try { pool = E.wildPool(s, reg).filter(function (a) { return a && a.id !== lead; }).map(function (a) { return a.id; }); } catch (e) { pool = []; } }
    var fit = pool.filter(function (id) { return els.indexOf((E.allyDef(id) || {}).el) >= 0; });
    var src = fit.length >= n ? fit : fit.concat(pool.filter(function (id) { return fit.indexOf(id) < 0; }));
    if (src.length < n) src = src.concat(E.ALLIES.filter(function (a) { return els.indexOf(a.el) >= 0 && !a.mythic && !a.legend && !a.secret && a.rarity !== 'legendary' && a.id !== lead && src.indexOf(a.id) < 0; }).map(function (a) { return a.id; }));
    var out = [];
    while (out.length < n && src.length) { var k = Math.floor(rng() * src.length); out.push(src.splice(k, 1)[0]); }
    return out;
  }

  // ---------- who turns up ----------
  function namedChoices(s, reg) {
    var B = st(s), L = I.plv(s), d = today();
    return CAST.filter(function (c) {
      if (!homeHas(c, reg.id) || B.last[c.id] === d) return false;
      var m = B.met[c.id] | 0;
      if (m >= 4) return true; // rematches after the story
      return L >= homeRange(c)[m];
    });
  }
  function canMeet(s) {
    var n = 0; Object.keys(s.allies || {}).forEach(function () { n++; });
    return n >= 2 && !s.needStarter;
  }
  function pick(s, reg) {
    var opts = namedChoices(s, reg), B = st(s);
    // a Binder whose story is done turns up half as often as one with something left to say
    var w = opts.map(function (c) { return ((B.met[c.id] | 0) >= 4 ? 0.5 : 1.5) * (c.id === 'kael' ? 0.8 : 1); });
    var tot = w.reduce(function (a, b) { return a + b; }, 0), wander = 1;
    var r = rng() * (tot + wander);
    for (var i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) return opts[i]; }
    return null; // a wandering Binder
  }

  function build(s, reg, gi, wildLv, c) {
    var B = st(s), L = I.plv(s), n = teamSize(s), lv, team, els, lead, title, who, lines, meeting = -1;
    var regTop = reg && reg.lvl ? reg.lvl[1] : L;
    if (c) {
      meeting = Math.min(3, B.met[c.id] | 0);
      lead = sigOf(s, c);
      lv = c.lead === 'player' ? L + c.plus : Math.max(Math.min(L + (meeting >= 2 ? 1 : 0), regTop + c.plus), reg && reg.lvl ? reg.lvl[0] : 1);
      lv = Math.max(1, Math.min(E.MAX_PLAYER_LVL || 250, Math.round(lv)));
      els = [E.allyDef(lead).el];
      if (c.pool !== 'counter') c.pool.forEach(function (id) { var d = E.allyDef(id); if (d && els.indexOf(d.el) < 0) els.push(d.el); });
      else if (reg && reg.els) els = els.concat(reg.els);
      team = [mythUnit(lead, lv, TUNE_B.lead, true)]; team[0].atk *= TUNE_B.lead;
      team[0].sig = signature(lead); team[0].lead = true;
      var others = c.pool !== 'counter' ? c.pool.filter(function (id) { return id !== lead && E.allyDef(id); }) : [];
      others = others.concat(mates(s, lead, els, reg, n));
      var seen = {}; seen[lead] = 1;
      others.forEach(function (id) { if (team.length < n && !seen[id]) { seen[id] = 1; team.push(mythUnit(id, Math.max(1, lv - 2 - Math.floor(rng() * 3)), 1, true)); } });
      title = c.name; // the BINDER tag beside it says what this is
      who = { id: 'binder_' + c.id, name: c.name, color: c.color, place: reg ? reg.name : '', face: 'img/binders/' + c.id + '.webp' };
      lines = (B.met[c.id] | 0) >= 4 ? [['n', 'Back for more? Good. I am too.']] : c.meet[meeting];
    } else {
      var nm = WANDER_FIRST[Math.floor(rng() * WANDER_FIRST.length)], tt = WANDER_TITLE[Math.floor(rng() * WANDER_TITLE.length)];
      lv = wildLv || L;
      els = reg && reg.els && reg.els.length ? reg.els : ['earth'];
      var ids = mates(s, null, els, reg, n);
      team = ids.map(function (id, i) { return mythUnit(id, Math.max(1, lv - (i ? 1 + Math.floor(rng() * 2) : 0)), 1); });
      if (!team.length) team = [mythUnit('cinderpup', lv, 1)];
      title = nm + ', ' + tt.toLowerCase();
      who = { id: 'binder_wander', name: nm, color: '#9aa4b8', place: reg ? reg.name : '', face: 'img/binders/wander.webp' };
      lines = [['n', ['Hey! Another Binder! You don\u2019t see many of us. Fancy a match?', 'Hold up, Binder. My partner\u2019s been itching for a real fight.', 'A Binder on this road? Let\u2019s see who trained harder.'][Math.floor(rng() * 3)]]];
    }
    var b = I.newBattle(s, I.derived(s), { gate: gi || 0, waves: 1, enemies: team, title: title });
    b.finishHook = 'finishBinder';
    b.binder = { id: c ? c.id : 'wander', name: who.name, named: !!c, meeting: meeting, lvl: lv, region: reg ? reg.id : null, n: team.length };
    b.log.unshift((c ? c.name : 'The Binder ' + who.name) + ' sends out ' + team.map(function (e) { return e.name; }).join(', ') + '.');
    if (team[0].sig) b.log.push(team[0].name + ' knows a signature move: ' + team[0].sig + '.');
    return { battle: b, binderScene: { who: who, lines: lines } };
  }
  var SIG = { fire: 'Ember Crown', water: 'Undertow', earth: 'Bedrock Slam', storm: 'Arc Lash', frost: 'Rime Fang', light: 'Dawn Lance', shadow: 'Night Bite' };
  function signature(id) { var d = E.allyDef(id) || {}; return SIG[d.el] || 'Signature Strike'; }

  // ---------- the wrapper on map fights ----------
  var wild0 = E.startWild;
  E.startWild = function (s, enc) {
    var r = wild0(s, enc);
    try {
      if (!r || !r.battle || !r.battle.wild || r.battle.opening || (enc && (enc.lured || enc.noBinder || enc.legend || enc.nest))) return r;
      var B = st(s); B.since = (B.since | 0) + 1;
      var force = enc && enc.binder;
      if (!force && (!canMeet(s) || B.since < GAP || rng() >= RATE)) return r;
      var wd = r.battle.wild, reg = (E.worldRegionDef && E.worldRegionDef(wd.region)) || null;
      if (!reg) return r;
      var c = force && force !== true ? BY[force] || null : pick(s, reg);
      var out = build(s, reg, r.battle.gate, wd.lvl, c);
      B.since = 0;
      if (c) B.last[c.id] = today();
      return out;
    } catch (e) { return r; }
  };
  E.startBinder = function (s, id, regId) {
    var reg = (E.worldRegionDef && E.worldRegionDef(regId != null ? regId : (s.world && s.world.region) || 1)) || E.worldRegionDef(1);
    var c = BY[id] || null, B = st(s);
    if (c) B.last[c.id] = today();
    return build(s, reg, reg.gate || 0, reg.lvl ? Math.max(reg.lvl[0], Math.min(reg.lvl[1], I.plv(s))) : I.plv(s), c);
  };

  // ---------- after the fight ----------
  hooks.finishBinder = function (s, b) {
    var bd = b.binder || {}, B = st(s), p = s.player, ev = [], lv = bd.lvl || I.plv(s), k = bd.named ? 2.2 : 1.5;
    var cr = Math.round((6 + lv * 1.6) * (bd.named ? 2 : 1.5) * (1 + 0.15 * Math.max(0, (bd.n || 1) - 1)));
    var xp = Math.round((8 + lv * 1.8) * k * (1 + 0.15 * Math.max(0, (bd.n || 1) - 1)));
    var r = { cr: cr, xp: xp, events: ev, spirits: I.finishAllies(s, b), binder: { id: bd.id, name: bd.name, named: !!bd.named } };
    var c = BY[bd.id], line;
    if (c) {
      var m = B.met[c.id] | 0;
      if (m < 4) {
        B.met[c.id] = m + 1; B.crest[c.id] = m + 1;
        r.binder.crest = TIER[m]; r.binder.meeting = m + 1;
        line = c.name + ': \u201C' + c.win[m] + '\u201D You earned the ' + TIER[m] + ' ' + c.name.split(' ')[0] + ' Crest.';
      } else line = c.name + ': \u201CYou\u2019re still the real thing.\u201D';
    } else line = 'The Binder ' + (bd.name || '') + ' tips their hat. Good fight.';
    var lch = bd.named ? 0.35 : 0.1;
    if (rng() < lch) { p.lseals = (p.lseals || 0) + 1; r.lseal = 1; line += ' They hand you a Lantern Seal.'; }
    p.crystals += cr; I.gainXp(s, xp, ev);
    B.wins = (B.wins | 0) + 1;
    I.tally(s, 'binderWins'); I.tally(s, 'wildFights');
    I.logMsg(s, 'Beat ' + (b.title || 'a Binder') + '.');
    r.line = 'BINDER DEFEATED. ' + line + ' +' + cr + ' crystals, +' + xp + ' XP.';
    if (r.binder.meeting === 4 && c) r.binder.storyDone = true;
    return r;
  };

  // ---------- crests: +0.25% XP each (32 at most, so +8% at the very end) ----------
  function crestCount(s) { var c = st(s).crest, n = 0; Object.keys(c).forEach(function (k) { n += Math.min(4, c[k] | 0); }); return n; }
  var xpm0 = hooks.xpMult;
  hooks.xpMult = function (s) { var m = xpm0 ? xpm0(s) : 1; return m * (1 + 0.0025 * crestCount(s)); };
  var axm0 = hooks.allyXpMult;
  hooks.allyXpMult = function (s) { var m = axm0 ? axm0(s) : 1; return m * (1 + 0.0025 * crestCount(s)); };

  // ---------- Lantern Seals: the throw is your choice; a Lantern Seal adds 20% to it ----------
  var LANTERN = 0.2, catch0 = hooks.catchAct;
  if (catch0) hooks.catchAct = function (s, b, action, fx, msgs) {
    if (!action || !action.lantern || !((s.player.lseals | 0) > 0)) return catch0(s, b, action, fx, msgs);
    var p = s.player, before = p.seals || 0, bump = LANTERN / 0.06;
    p.seals = before + 1; b.wildTries = (b.wildTries || 0) + bump;
    var res = catch0(s, b, action, fx, msgs);
    b.wildTries = Math.max(0, (b.wildTries || 0) - bump);
    if (p.seals !== before + 1) { p.lseals -= 1; msgs.push('The Lantern Seal flares as it flies.'); }
    p.seals = before;
    return res;
  };
  E.lanternChance = function (s, b, e) { return Math.min(0.95, E.catchChance(s, b, e) + LANTERN); };

  E.BINDERS = CAST; E.binderState = st; E.binderSig = sigOf; E.binderCrests = crestCount; E.BINDER_TIERS = TIER; E.binderHome = homeRange;
  E.binderList = function (s) {
    var B = st(s);
    return CAST.map(function (c) { var d = E.allyDef(sigOf(s, c)); return { id: c.id, name: c.name, title: c.title, color: c.color, met: B.met[c.id] | 0, crest: B.crest[c.id] | 0, sig: d ? d.name : '', sigId: d ? d.id : '', home: c.home }; });
  };
  return E;
});
