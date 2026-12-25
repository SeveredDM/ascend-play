/* v4.8 towns. Each town has its own people, each with their own portrait (img/town/<town>/<id>.webp).
   Talk to anyone once a day; some can be recruited into the Lantern Guild once your rank allows it.
   Types decide what a recruit is good at on guild expeditions: blade, shield, arcane, scout, healer.
   Installs like the other modules. Original characters for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i;
  var TYPES = {
    blade: { name: 'Blade', icon: 'crossed-swords', color: '#ff6a4a', desc: 'Fighters. Best on hunts and culls.' },
    shield: { name: 'Shield', icon: 'checked-shield', color: '#c79352', desc: 'Guards. Best on patrols and escorts.' },
    arcane: { name: 'Arcane', icon: 'magic-swirl', color: '#b06aff', desc: 'Casters. Best in ruins and sealed places.' },
    scout: { name: 'Scout', icon: 'footprint', color: '#5fd38a', desc: 'Trackers. Best at salvage and scouting.' },
    healer: { name: 'Healer', icon: 'heart-plus', color: '#ffd36a', desc: 'Menders. Best at wards and rescues.' }
  };
  // r = lowest guild rank (0-6) that may recruit them; r: -1 = not recruitable. lv = starting level as a recruit.
  // look = how they are painted.
  function P(id, name, role, type, el, r, lv, look, talk) { return { id: id, name: name, role: role, type: type, el: el, rank: r, lvl: lv, look: look, talk: talk }; }
  var VEYL = [
    P('wyll', 'Sergeant Wyll', 'Guild drill sergeant', 'shield', 'earth', -1, 0, 'stern middle-aged drill sergeant with a grey crew cut and a broken nose, lantern badge on a brown leather harness',
      ['"Recruits who skip drills end up as stories. Show up, hunter."', '"Your footwork is sloppy. Your nerve is not. We can fix footwork."']),
    P('hesper', 'Warden Hesper', 'Guild warden', 'arcane', 'light', -1, 0, 'serene woman warden with short white hair and gold tattoos on her cheeks, white and gold mantle with a lantern clasp',
      ['"The lanterns of the Guild are lit by oath, not oil. Remember that when it gets dark."', '"I keep the Guild roll. Your name has started to come up."', '"Every lore stone on the mainland holds a piece of the same old story. Read them all and the harbor may answer you."']),
    P('draven', 'Officer Draven', 'Guild officer', 'blade', 'shadow', -1, 0, 'sharp-featured officer with slicked black hair and a thin scar across his nose, dark long coat with silver lantern pins',
      ['"Officers lead from the front. The ones who lead from behind don\'t stay officers long."', '"Ambition is fine. Just make sure it can swing a sword."', '"They say a hunter once brought down a zodiac before it could take five breaths. Do it that fast and the stars notice."']),
    P('ysolde', 'Commander Ysolde', 'Guild commander', 'shield', 'water', -1, 0, 'tall commanding woman with a long dark braid and a sea-blue cloak over polished plate armor, calm grey eyes',
      ['"A guild is people who choose to stand in the same storm. I make sure they keep choosing it."', '"Grandmaster Aldric is tired. One day soon, someone will have to take his chair."']),
    P('aldric', 'Grandmaster Aldric Vane', 'Guild Master', 'arcane', 'storm', -1, 0, 'old grandmaster with a long silver beard and bright storm-blue eyes, heavy dark robe with a glowing lantern pendant',
      ['"I have led the Lantern Guild for forty winters. I would like to rest before the fiftieth."', '"Climb, hunter. The chair at the top of this hall is lonely, but it is not empty for long."']),
    P('brannoc', 'Brannoc Hale', 'Dockhand', 'shield', 'earth', 1, 4, 'burly bald dockhand with thick forearms and a short brown beard, rope coiled over one shoulder, leather apron',
      ['"Crates don\'t lift themselves. Neither do Gate monsters, I reckon."', '"You ever need a back to carry the loot, you know where the docks are."']),
    P('lysa', 'Lysa Quill', 'Harbor scribe', 'arcane', 'light', 1, 3, 'young woman scribe with round spectacles and a braided auburn plait, ink-stained fingers, quill tucked behind her ear',
      ['"I copy every Gate report that comes through the harbor. Yours are the only ones that end well."', '"There are old wards in the drowned ruins. I could read them, if someone got me there alive."']),
    P('corvin', 'Corvin Black', 'Reformed smuggler', 'scout', 'shadow', 2, 9, 'lean man with a scarred lip and a sly grin, dark hooded coat, a single gold earring',
      ['"Reformed. Mostly. I still know every cove on this coast, if that helps."', '"Wrecks wash up after a Gate storm. First to them gets the good stuff."']),
    P('netta', 'Netta Brine', 'Net weaver', 'healer', 'water', 1, 3, 'sun-browned middle-aged woman with salt-white curls under a red headscarf, shell necklace, kind crinkled eyes',
      ['"Mending nets and mending people are not so different. Both need patience."', '"Bring me a torn hunter and I\'ll send back a whole one."', '"Tamsin swears a moth follows her lantern after midnight. I told her to get more sleep."']),
    P('hask', 'Hask Ironjaw', 'Smith\'s striker', 'blade', 'fire', 1, 5, 'muscular young smith with soot on his face and a red headband, singed apron, heavy hammer on his shoulder',
      ['"Dorran says I hit like a landslide. He says it like it\'s a complaint."', '"Put me on a beast cull. I\'m tired of hitting metal that doesn\'t hit back."', '"Dorran says one of the treasure chests out on the map bit him. I think he tripped."']),
    P('ouma', 'Grandmother Ouma', 'Herbalist', 'healer', 'earth', 2, 8, 'very old herbalist with deep wrinkles and long grey braids, mossy green shawl, dried herbs woven into her hair',
      ['"Chew this. No, don\'t ask what it is. Chew."', '"The fever comes after every Gate break. Somebody has to keep the sick ward running."', '"Come and see me every day for a week, and I might teach you something. Might."']),
    P('tamsin', 'Tamsin Reed', 'Lamplighter', 'scout', 'light', 0, 1, 'freckled teenage lamplighter with a messy ginger bob, patched blue jacket, long pole lantern',
      ['"I light every lamp on the harbor road. I know every shortcut too."', '"Can I come on a patrol? I\'m fast. Really fast."', '"The harbor kids have a chant for luck. Up, up, down, down, left, right, left, right. They say it only works in town."']),
    P('sela', 'Sela Windward', 'Sailmaker', 'scout', 'storm', 1, 4, 'tall woman with windswept silver hair and a weathered face, canvas vest, needle and twine at her collar',
      ['"I read the wind for a living. It says another storm is coming off the Gates."', '"Sails, maps, signals. If it catches the wind, I can make it."']),
    P('kestra', 'Kestra Vey', 'Retired duelist', 'blade', 'water', 4, 22, 'elegant older swordswoman with a silver braid and a black eyepatch, long sea-blue coat, a slim rapier at her hip',
      ['"I retired after my thirty-first duel. Thirty wins. You can guess about the last one."', '"Make me an offer worthy of an officer of the Guild, and I may pick up the blade again."']),
    P('senna', 'Senna Frost', 'Ice merchant', 'arcane', 'frost', 3, 15, 'pale merchant with frosted white hair and pale blue eyes, white fur collar, blue gloves, misting breath',
      ['"Ice from the north, sealed with a little magic. Keeps the fish cold and the thieves colder."', '"Frost runes are my trade. Guild ruins are full of them."']),
    P('gideon', 'Gideon Ash', 'Watch sergeant', 'shield', 'fire', 3, 16, 'stern town watch sergeant with a square jaw and short red hair, dented steel helm under his arm, red tabard',
      ['"The town watch keeps the peace. The Guild keeps the monsters out. We need each other."', '"Half my watchmen want to join the Guild now. I wonder whose fault that is."']),
    P('thane', 'Thane Corrow', 'Old soldier', 'blade', 'earth', 4, 24, 'one-armed veteran soldier with a weathered scarred face and a short grey beard, tattered military coat with old medals',
      ['"Lost the arm at the first Gate break, forty years back. Kept the temper."', '"Give me a cull and a good recruit to teach. That\'s all I want now."']),
    P('nyx', 'Nyx Halloway', 'Bounty tracker', 'scout', 'shadow', 4, 23, 'sharp-eyed tracker woman with a black bob haircut and a cat-like gaze, dark leather armor, small crossbow on her back',
      ['"I find people who don\'t want to be found. Monsters are easier. They don\'t lie."', '"An officer\'s posting. That\'s my price."']),
    P('ilka', 'Ilka Starling', 'Astronomer', 'arcane', 'light', 5, 32, 'gentle astronomer with silver-streaked dark hair and starry eyes, midnight blue robe, a brass star chart',
      ['"The zodiac stars have been restless. They come down every three days now."', '"Scouting a Gate is just astronomy pointed downward."']),
    P('roan', 'Roan Ironside', 'Wandering knight', 'shield', 'light', 6, 40, 'battle-worn knight with a strong jaw and kind eyes, cropped brown hair, gleaming silver armor with a sun crest',
      ['"I serve only the Guild Master in person. Old oath. Strict oath."', '"When you take the chair, I\'ll take the knee. Not before."'])
  ];
  var CINDRAL = [
    P('marrow', 'Captain Isa Marrow', 'Harbormaster of Port Cindral', 'shield', 'water', -1, 0, 'weathered island harbormaster woman with dark skin, short grey locs and a gold tooth, faded teal coat with brass buttons',
      ['"Ships don\'t come this far out on purpose. You did. That makes you either brave or lost."', '"The isles move a little every year. My charts are always wrong by Tuesday."']),
    P('koa', 'Koa Reefwalker', 'Pearl diver', 'scout', 'water', 4, 34, 'young island pearl diver man with long wet black hair and shell tattoos on his shoulders, woven sea-green wrap',
      ['"I\'ve dived the Coral Labyrinth. Twice. The second time I came back out."', '"Something huge breathes under Leviathan\'s Rest. You can feel it in your chest."']),
    P('tilde', 'Mother Tilde', 'Island healer', 'healer', 'light', 4, 36, 'serene elderly island healer woman with white braids threaded with shells, sun-bleached robe, glowing jellyfish lantern',
      ['"Salt water heals most things. The rest, I heal."', '"Bring me your wounded. Bring me your sunburnt, too. Especially the sunburnt."']),
    P('rook2', 'Ash-Eye Brann', 'Retired pirate', 'blade', 'fire', 5, 40, 'grizzled retired pirate with a burn scar over one eye and a braided red beard, battered tricorn hat, cutlass at his hip',
      ['"I sailed with Ashmaw before she went down into that volcano. She owes me forty crowns."', '"Pirating\'s honest work, if you squint."']),
    P('sable', 'Sable Wren', 'Tidecaller', 'arcane', 'water', 5, 42, 'mysterious tidecaller woman with long silver-blue hair floating as if underwater, dark robes covered in shimmering scales',
      ['"The tide speaks if you listen. Mostly it complains."', '"I can turn a storm, but not a stubborn hunter."']),
    P('bodo', 'Bodo Netmender', 'Fisher', 'shield', 'earth', -1, 0, 'cheerful stocky island fisherman with a round sunburnt face and a straw hat, rope net over his shoulder',
      ['"Caught a fish with two mouths this morning. Both of them bit me."', '"Cindral\'s small, but nobody here locks their door. Mostly because the doors blew away."']),
    P('vey', 'Vey the Lantern-Maker', 'Lantern maker', 'arcane', 'light', -1, 0, 'gentle young lantern maker with ink-black hair tied up, paper lanterns hanging around her, glowing fingertips',
      ['"Each lantern I make is for someone lost at sea. I\'ve made a lot of lanterns."', '"Your Guild uses lanterns too? Then you understand."']),
    P('grell2', 'Old Shellback', 'Hermit of the reef', 'scout', 'shadow', 6, 46, 'ancient hermit with barnacles on his shoulders and a tangled white beard full of seaweed, eyes like black pearls',
      ['"I have watched these islands drift for two hundred years. I have seen what pulls them."', '"Become master of your Guild, and I will show you the deep paths."'])
  ];
  var AERIE = [
    P('halvard', 'Warden Halvard', 'Keeper of Aerie Hold', 'shield', 'storm', -1, 0, 'tall mountain guard with a thick braided blond beard and wind-burned cheeks, heavy fur cloak over storm-grey armor',
      ['"Up here, the sky is close enough to hit back."', '"The monks left the monastery a long time ago. Something else lives there now."']),
    P('suri', 'Suri Cloudstep', 'Sky courier', 'scout', 'storm', 5, 40, 'nimble young sky courier woman with short white hair and goggles, wind-swept scarf, small glider wings on her back',
      ['"I deliver letters between the peaks. On a glider. In the wind. Every day."', '"The Galefang pack nearly caught me once. Nearly."']),
    P('brother_oth', 'Brother Oth', 'Last monk of Cloudstep', 'healer', 'light', 5, 42, 'old monk with a long white moustache and calm closed eyes, saffron and white robes, small bronze bell',
      ['"I rang the bells for sixty years. My ears still ring for the ones I missed."', '"Peace is a muscle. Train it."']),
    P('greta', 'Greta Forgehand', 'Mountain smith', 'blade', 'fire', 5, 44, 'broad mountain smith woman with soot-streaked arms and a red braid, thick leather apron, glowing hammer',
      ['"The Sunforge is waking up. I can feel it through the anvil."', '"Bring me star-iron from the crater and I\'ll make you something worth dying for. Or worth not dying."']),
    P('ilsa', 'Ilsa Frostweaver', 'Frost seer', 'arcane', 'frost', 6, 48, 'pale frost seer with ice-blue eyes and long white hair with frost crystals, robe of layered white furs',
      ['"The giants under Frostspire dream of summer. I hope they never wake to find it."', '"I see the future in ice. Yours is very cold, and very bright."']),
    P('pim', 'Pim', 'Goat herder', 'scout', 'earth', -1, 0, 'small cheerful goat herder child with rosy cheeks and a big wool hat, a crook taller than they are',
      ['"My goats climb higher than you. No offense."', '"One of my goats ate a star once. It glows now."']),
    P('olvar', 'Olvar the Mapmaker', 'Cartographer', 'arcane', 'light', -1, 0, 'eccentric old cartographer with wild grey hair and many spectacles, scrolls tucked under both arms',
      ['"Every map of the Skyreach is wrong. Mine is just less wrong."', '"The Throne of Storms does not stay where I draw it."']),
    P('kaida', 'Kaida Stormborn', 'Storm knight', 'blade', 'storm', 6, 50, 'fierce storm knight woman with a lightning-shaped scar and dark short hair, silver armor crackling with sparks',
      ['"I was born in a lightning strike. My mother still won\'t talk about it."', '"Lead your Guild, and my blade is yours."'])
  ];
  var TOWNS = {
    veyl: { id: 'veyl', name: 'Veyl Harbor', region: 1, land: 0, color: '#3fb8ff', people: VEYL },
    cindral: { id: 'cindral', name: 'Port Cindral', region: 9, land: 1, color: '#3dd0ff', people: CINDRAL },
    aerie: { id: 'aerie', name: 'Aerie Hold', region: 12, land: 2, color: '#ffe14a', people: AERIE },
    // v7.0: the hub villages of the connected world (their folk move in with the next update)
    hollowfen: { id: 'hollowfen', name: 'Hollowfen', region: 2, land: 0, color: '#8fc8d8', people: [] },
    cinderford: { id: 'cinderford', name: 'Cinderford', region: 3, land: 0, color: '#e09a5a', people: [] },
    ashkeep: { id: 'ashkeep', name: 'Ashkeep', region: 4, land: 0, color: '#ff7a4a', people: [] },
    saltmere: { id: 'saltmere', name: 'Saltmere', region: 5, land: 0, color: '#5ab0e0', people: [] },
    highwatch: { id: 'highwatch', name: 'Highwatch', region: 6, land: 0, color: '#b0a0ff', people: [] },
    miragewell: { id: 'miragewell', name: 'Mirage Well', region: 7, land: 0, color: '#ffd36a', people: [] },
    lastlamp: { id: 'lastlamp', name: 'the Last Lamp', region: 8, land: 0, color: '#9a8aff', people: [] },
    mangrove: { id: 'mangrove', name: 'Mangrove Hollow', region: 10, land: 1, color: '#6ad0a0', people: [] },
    whaleroad: { id: 'whaleroad', name: 'Whaleroad', region: 11, land: 1, color: '#4a9aff', people: [] },
    whitestair: { id: 'whitestair', name: 'the White Stair', region: 13, land: 2, color: '#cfe8ff', people: [] },
    stormwatch: { id: 'stormwatch', name: 'Stormwatch Camp', region: 14, land: 2, color: '#a0b4ff', people: [] }
  };
  function townList() { return Object.keys(TOWNS).map(function (k) { return TOWNS[k]; }); }
  function person(town, id) {
    var t = TOWNS[town]; if (!t) return null;
    for (var i = 0; i < t.people.length; i++) if (t.people[i].id === id) return t.people[i];
    return null;
  }
  function tstate(s) { s.town = s.town || {}; s.town.talk = s.town.talk || {}; s.town.met = s.town.met || {}; return s.town; }
  function talkTo(s, town, id) {
    var P0 = person(town, id); if (!P0) return { error: 'Nobody by that name here.' };
    var T = tstate(s), key = town + ':' + id, day = E.dayKey(), first = !T.met[key];
    var n = T.met[key] || 0, line = P0.talk[n % P0.talk.length], gift = 0;
    if (T.talk[key] !== day) {
      T.talk[key] = day; T.met[key] = n + 1; I.tally(s, 'townTalks');
      if (first) { gift = 5 + Math.min(20, P0.lvl); s.player.crystals += gift; }
    }
    return { ok: true, person: P0, line: line, first: first, gift: gift, talked: T.met[key] || 0 };
  }
  function talkedToday(s, town, id) { return tstate(s).talk[town + ':' + id] === E.dayKey(); }
  function metCount(s, town, id) { return tstate(s).met[town + ':' + id] || 0; }
  E.TOWN_TYPES = TYPES; E.TOWNS = TOWNS; E.townList = townList; E.townPerson = person; E.townTalk = talkTo; E.townTalkedToday = talkedToday; E.townMet = metCount;
  return E;
});
