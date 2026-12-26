/* Ascend story chapters, milestones and the hunter's road. Original writing. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(this, function (E) {
  'use strict';

  function gatesTotal(s) { var n = 0; Object.keys(s.player.gatesCleared).forEach(function (k) { n += s.player.gatesCleared[k]; }); return n; }
  function bossesSlain(s) { return Object.keys(s.player.firstClears).length; }


  // ---------- v3.0: a story told the first time you enter each Gate ----------
  var GATE_TALES = [
    { title: 'The Burrow Beneath the Meadows', text: [
      'The first Gate of the new age opened in the burrows under Burrow Meadows, an hour\'s walk from Veyl Harbor. Farmers had heard scratching under their fields for weeks before the blue light came. Gates like it still open and close all over the meadows, never twice in the same place.',
      'Maren Oake meets you at the tunnel mouth with a lantern and a warning. "Something down there has been feeding. The little spark Mythos that used to live in the hedges have gone wild. They answer to her now, an Alpha in the deep chamber, bigger than any of her kind should grow. We call her the Matriarch."',
      'The walls are lined with claw marks that spiral inward, like a map drawn by something that cannot read. Every few steps the dark breathes back at you.',
      '[ ARCHIVIST: THIS IS WHERE MOST HUNTERS LEARN WHETHER THEY ARE HUNTERS. GO SLOWLY. COME BACK. ]',
      'You find the first sign of her a hundred paces in: a nest built from fence posts, fishing line and old plough blades. Something small and fast watches you from inside it, then scatters into the walls.',
      'Further down, the tunnel opens into a chamber that was never on any farmer\'s map. The floor is soft. The air is warm. Somewhere ahead, a heartbeat as slow as a tide shakes dust from the ceiling.',
      'You tighten your grip and step through. The Gate hums behind you, and the meadows above go quiet.'
    ] },
    { title: 'Orders from a Drowned Fort', text: [
      'Fort Calder sank into the Frostmarsh during the storm that brought the Gates. For three weeks it stayed under. Then one morning it was standing in the frozen shallows again, dripping, with lights in the windows. Its Gate has opened in a different corner of the marsh every season since.',
      'The hail imps that live there now wear the drowned soldiers\' helmets and drill in the yard, wrong, as if they learned it from the water. Their leader is an Alpha frost knight, a Mythos in a captain\'s rusted armor. The fishers call it Warchief Grell.',
      'Tobin the fisherman rowed you as close as he dared. "My brother was posted there," he said, not looking at you. "If you find a man named Edrin Tobin, tell him the boat is still waiting."',
      'Inside, the barracks still smell of salt and rust. Bunks are made with military corners. Boots stand in pairs by every bed, filled with sand. The Mythos have kept everything exactly as it was, like a museum built by people who do not understand what a museum is for.',
      'Grell\'s war drum echoes through the halls, and with every beat the water in the flooded basement rises a little higher.',
      'At the gate of the fort someone has painted a single word on the stones, over and over: BELOW. BELOW. BELOW.',
      '[ ARCHIVIST: THE WATER REMEMBERS WHAT IT TOOK. LISTEN TO IT. ]'
    ] },
    { title: 'A Chapel Made of Glass', text: [
      'Under the harbor chapel there were catacombs, and under the catacombs there was a door the old Abbot was never supposed to open. When the Gates came, he opened it.',
      'Now the tunnels are glass. Bones are sealed inside the walls like insects in amber, and every footstep rings a bell somewhere far away. Lantern Mythos drift the halls, and knights of living light march in neat rows, still keeping the hours of prayer.',
      'Sister Ilsabet gives you a candle that does not go out. "The Abbot was a kind man," she says. "He wanted to save everyone. That kind of wanting can be used against you."',
      'You pass rows of glass coffins, and in each one a sleeper with their hands folded. Some of them are new. One still wears a Lantern Guild badge.',
      'At the end of the longest hall hangs a portrait of the Abbot as he was: a gentle face, tired eyes, a hand raised in blessing. Someone has scratched the eyes out of it, carefully, from the inside of the glass.',
      'The first bell rings as you cross the threshold. Then the second. By the third, you can hear something singing under the glass, a voice too deep and too patient to belong to anything alive.',
      '[ ARCHIVIST: DO NOT LISTEN TO THE SINGING. OR DO. BUT REMEMBER WHO YOU ARE WHILE YOU LISTEN. ]'
    ] },
    { title: 'The Forge That Woke Up', text: [
      'Ironroot was the oldest foundry in the Ironroot Badlands, cold for forty years. The night its Gate opened, every furnace lit at once, and the people living nearby woke to the sound of hammers with no one holding them.',
      'Dorran Vey apprenticed there as a boy. "The old masters said the forge had a heart," he tells you, wiping his hands on a rag that only makes them dirtier. "We thought it was a story. Turns out the heart was asleep."',
      'Clay guardian Mythos patrol the furnace floor, and iron badgers run between them with sparks in their fur. At the center, an Alpha colossus sits in the heat while plates of iron grow over it, one at a time. The smiths called it the Anvil Titan.',
      'The deeper you go, the hotter it gets. Molds the size of houses line the walls, each one shaped like a piece of a giant: a gauntlet, a knee, a helmet with no face.',
      'On the foreman\'s desk you find a work order written in a hand that is not human. It lists the parts, ticks off the finished ones, and at the bottom, in letters pressed so hard they cut the page: FOR THE KING WHO WAITS BELOW.',
      'Dorran presses a hammer into your hand, small and heavy. "If it is not finished yet," he says, "maybe you can make sure it never is."',
      '[ ARCHIVIST: WHAT IS BUILT IN A GATE WANTS TO LEAVE IT. ]'
    ] },
    { title: 'The Tower with No Moon', text: [
      'The Moonless Spire rose out of an old observatory in the Cinder Wastes in a single night. Since then, the moon has not been seen over the eastern wastes, and the people of Ashkeep have stopped sleeping well.',
      'Countess Vael rules the tower. She was a stargazer once, a woman who wanted to see the far side of the sky. She found a Gate instead, and through it, someone who promised her the stars in exchange for the moon.',
      'Rook meets you at the base of the spire, leaning on nothing. "Her owls see a little of what is coming," they say. "Ask them about the Unburnt. Then get out of their sight before they ask you anything back."',
      'Hex owls drift between the landings, murmuring futures to no one. One of them turns its head all the way round as you pass and says your name, and then the name of every person you have ever loved, in order.',
      'At the top, behind a door of black glass, something pale and round is breathing. It might be the moon. It might be an eye.',
      'Inside, the stairs go up farther than the tower is tall. The walls are painted with constellations that move when you are not looking.',
      '[ ARCHIVIST: SHE IS NOT THE ONE WHO TOOK THE MOON. SHE ONLY HOLDS IT FOR HIM. ]'
    ] },
    { title: 'The Throne of Cinders', text: [
      'Every road has led here. The Pale Abbot whispered his name, the Countess served him, and the forge built his armor. Kaldrith the Unburnt, the oldest fire wyrm alive, an Alpha that has been waiting beneath the deepest Gate for a door wide enough to walk through.',
      'The Gate itself is a wound in the Cinder Wastes, far from any town, ringed with black glass. Heat rolls off it in waves you can see. Birds will not fly over it.',
      'The whole Lantern Guild has come to see you off. Maren does not make a speech. She just puts her hand on your shoulder, nods once, and steps back.',
      'Inside, the throne room is a cathedral of embers. Kaldrith lies coiled around a throne of melted swords, its scales plated with the armor the forge made for it, crowned with a ring of fire that has not gone out in a thousand years.',
      'It does not rise when you enter. It only lifts its head, as if it has been expecting you for a very long time, and the fire around it bends toward you like a bow.',
      '"Strength is only the small things, repeated," the Archivist reminds you, quieter than usual. "You have done the small things. Every day. Now do this one."',
      'You walk into the fire, and the fire parts for you.'
    ] },
    { title: 'Bells Under the Sea', text: [
      'After Kaldrith fell, the deeper Gates began to wake. The first was found by the divers of Saltmere: a chapel sunk off the Drowned Coast, older than any town on that shore, its bells still ringing under the water.',
      'Something is singing the drowned to their feet. They file into the pews in their sodden coats and sing back, a choir of thousands, all facing a figure in a crown of coral. The Tide Bishop.',
      'Tobin\'s hands shake as he gives you a small brass bell. "Found this in my net the night my brother went missing," he says. "Same sound. Exactly the same."',
      'Angler Mythos with lantern lures drift through the nave. Hymnals float open, their pages swaying like seaweed. Every pew is full, and every face turns to watch you walk the aisle.',
      'Halfway to the altar you see him: a sailor in a faded coat, younger than his brother but with the same stubborn jaw. Edrin Tobin. He is singing with the others. He does not know your face.',
      'The Gate opens onto a staircase that spirals down into dark, cold water. You breathe in, expecting to drown. You do not.',
      '[ ARCHIVIST: KALDRITH WAS NOT THE END. THE WOUND GOES DEEPER THAN HIS THRONE. ]'
    ] },
    { title: 'Where the Thunder Lives', text: [
      'The Stormcrown Peaks should not exist. Above the Highlands a new range of mountains has risen in three weeks, wrapped in a storm that never moves and never ends.',
      'The thunder hawks that nest on the cliffs scream in voices stolen from the sailors they took. The storm rams that guard the passes strike sparks off the rock with their horns, and the scorch marks look like tallies. There are many marks.',
      'At the summit rides the Storm Khan Arvos, a warlord who came through a Gate from somewhere else and wants this sky for his own. Kit Marrow says the wild Mythos of the peaks follow him out of fear. "Some of them might be willing to leave him," she says. "If someone gave them a reason."',
      'The path up the mountain is carved with the names of fallen hunters, and the wind reads them aloud as you climb. Some of the names are older than Veyl. Some of them are from last week.',
      'Halfway up, a Mythos of pure lightning drops onto the path in front of you. It studies you for a long moment, crackling, curious. Then it steps aside and lets you pass.',
      'Lightning strikes the ground beside you as you step through, close enough to smell.',
      '[ ARCHIVIST: THE STORM IS TESTING YOU. IT TESTS EVERYONE. FEW ARE WORTH ITS RESPECT. ]'
    ] },
    { title: 'The Hollow Sun', text: [
      'The sky over the Sun Sanctum Dunes now has two suns. One of them is false. It hangs in the west at all hours, never setting, and under it a buried temple has risen out of the sand as a sanctum of white gold.',
      'Its people are kind. That is what frightens Sister Ilsabet. "They smile," she says, "and they invite you in, and they offer to take your pain away. And then you stop being able to feel anything at all."',
      'Hierarch Cassia leads them. She speaks gently, and everything she says sounds true. She wants a world with no suffering. She is willing to remove anything that might suffer to get it.',
      'Inside, sun golem Mythos stand guard in perfect rows, and halo rams graze in courtyards that should be desert. Robed zealots hand out cups of golden water to the travelers who wander in from Mirage Well. Everyone who drinks smiles. No one who drinks ever leaves.',
      'Cassia\'s voice fills the halls, soft as a lullaby. "You are tired," she says. "You have carried so much for so long. Put it down. Let me carry it for you." For one terrible moment, you want to.',
      'You step into the light. It is warm and kind and wrong.',
      '[ ARCHIVIST: SOME LIGHTS ARE MEANT TO GUIDE. OTHERS ARE MEANT TO BLIND. YOU HAVE LEARNED THE DIFFERENCE. TRUST IT. ]'
    ] },
    { title: 'The Abyssal Gate', text: [
      'Of every crack the old wound has opened, this one goes deepest. Every Rift on the mainland leans toward it, the way water leans toward a drain.',
      'It sits at the last cliff of Abyss Edge, where the land simply stops and the dark begins. On the other side waits the Hollow King, a ruler of nothing, who has hungered for so long that hunger is all that is left of him.',
      'The Archivist is quiet for a long time before it speaks. [ I HAVE KEPT THE RECORD OF EVERY HUNTER WHO WAS CHOSEN. MOST STOPPED. SOME FELL. NONE REACHED THIS DOOR. ]',
      '[ YOU DID. NOT BECAUSE YOU WERE THE STRONGEST. BECAUSE YOU KEPT GOING. ]',
      'Behind you stand the people you met along the way. Maren with her lantern. Tobin and his brother. Dorran with soot on his face. Sister Ilsabet, Kit with her sketchbook, and Rook, almost smiling. They cannot follow you through. They came anyway.',
      'The Gate opens. The dark beyond it is not empty. It is hungry, and it has been waiting for someone exactly like you.',
      'You think about water and walking and reading, all the small things, all the days in a row. Then you step through.'
    ] }
  ];

  // ---------- story (v7.1: the main story of the Heart and the fourteen legends) ----------
  var STORY = [
    { id: 'c0', title: 'The Awakening', req: { t: 'start' }, cr: 10, text: [
      'Three weeks ago the sky over Veyl Harbor split open, and the Gates came back. Doorways of cold fire, opening in the hills, the marshes, out over the islands and up among the peaks.',
      'You were nobody in particular. You carried water for the old fishers on the pier and kept your small promises to yourself. Then a voice spoke inside your head, cold and clear as glass.',
      '[ BINDER REGISTERED: {name}. YOU HAVE BEEN CHOSEN TO ASCEND. ]',
      'A panel of light hung in the air before you. It listed small things. Drink water. Move your body. Read. Ordinary tasks, written like orders from a war.',
      'Grandmaster Aldric says the System has not chosen anyone in a hundred years. He also says it never chooses without a reason, and that he does not yet know what this one is.'
    ] },
    { id: 'c1', title: 'First Blood', req: { t: 'gate', v: 'E' }, cr: 25, text: [
      'The Hollow Burrow stank of wet earth and old bones. The wild spark Mythos inside were twice their usual size, and their Alpha, the Matriarch, was the size of a cart.',
      'When she fell, the Gate folded shut behind you like a closing eye. Aldric was waiting outside with his arms folded.',
      '"Good. Now watch," he said. "A cleared Gate does not die. It drifts. In a day or a week it will tear open somewhere else in the meadows, as a Rift."',
      '"Then what is the point of clearing them?"',
      '"Leave one burning long enough and it breaks. Clear it, and it only drifts. That is the whole difference between a town and a ruin."'
    ] },
    { id: 'c2', title: 'The Archivist', req: { t: 'level', v: 5 }, cr: 30, text: [
      'At level five the voice changed. It grew warmer, almost curious.',
      '[ YOU MAY CALL ME THE ARCHIVIST. I KEEP THE RECORD OF THOSE WHO ASCEND. ]',
      '"Why me?" you asked the empty room.',
      '[ BECAUSE YOU DO THE SMALL THINGS WHEN NO ONE IS WATCHING. STRENGTH IS ONLY THE SMALL THINGS, REPEATED. ]',
      '[ AND BECAUSE SOMETHING IS WAKING. I WOULD RATHER IT WAS MET BY SOMEONE WHO KEEPS THEIR PROMISES. ]'
    ] },
    { id: 'c3', title: 'The Discipline', req: { t: 'quests', v: 25 }, cr: 40, text: [
      'Twenty-five quests. The Archivist marked each one in a ledger only you could see, lines of silver ink that never faded.',
      'Maren Oake, the Guild\u2019s quartermaster, found you at the market. She did not ask how you were getting stronger.',
      '"Whatever you are doing, do not stop," she said. "The old Binders had a saying. The Gates are a wound, and wounds do not close on their own."',
      '"A wound in what?"',
      'She shrugged, but she did not quite meet your eyes. "Ask the Archivist. It is older than any of us."'
    ] },
    { id: 'c4', title: 'Rust and Bog', req: { t: 'gate', v: 'D' }, cr: 50, text: [
      'The Sunken Barracks had been a soldiers\u2019 post before the water took it. Now it belonged to Warchief Grell, who wore the drowned soldiers\u2019 helmets as trophies.',
      'Among the wreckage you found a soldier\u2019s journal, three hundred years old and somehow dry.',
      '"The king says the Light under the cathedral will make us the greatest kingdom that ever lived. The priests say it does not want to be held. Tonight they try to bind it anyway."',
      'The next page was only a drawing: a radiant shape, and fourteen smaller lights flying away from it like sparks.',
      '[ ARCHIVIST: RECORD NOTED. YOU ARE BEGINNING TO SEE THE SHAPE OF IT. ]'
    ] },
    { id: 'c5', title: 'Iron Will', req: { t: 'streak', v: 7 }, cr: 60, text: [
      'Seven days without missing a single quest.',
      '[ ARCHIVIST: MOST WHO ARE CHOSEN DO NOT REACH THIS DAY. ]',
      '"What happened to them?" you asked.',
      '[ NOTHING HAPPENED TO THEM. THAT WAS THE PROBLEM. ]',
      'A thin band of light settled around your wrist and hardened into a bracer etched with seven marks. A shield, the Archivist said, against the day you stumble. Everyone stumbles. The ones who ascend get back up.'
    ] },
    { id: 'c6', title: 'Bells of the Glass Catacombs', req: { t: 'gate', v: 'C' }, cr: 70, text: [
      'Every bell in the Glass Catacombs rang at once when you entered, though there was no wind.',
      'The Pale Abbot had been a priest of old Aurendal, one of the ones who begged the king not to do it. He had been bound to his Gate for three hundred years.',
      'In his last moment his eyes cleared. "Fourteen," he whispered. "It broke into fourteen, and the fourteen ran to the ends of the land so it could never be held again."',
      '"What broke?" you asked. But the glass went dark, and the bells finally fell silent.'
    ] },
    { id: 'c7', title: 'The Forge Remembers', req: { t: 'gate', v: 'B' }, cr: 90, text: [
      'Ironroot Forge was older than the city. Its walls were covered in carvings, and one wall told a single story from left to right.',
      'A city with a cathedral at its heart. A great light beneath the cathedral, curled like something asleep. Men in crowns pulling chains around it.',
      'Then the light tearing apart. Fourteen shapes fleeing in every direction: a griffin, a titan, a serpent of ice, a bird of fire. The city sinking into the sea.',
      'And at the very end of the wall, one small figure with glowing eyes, standing in the water with fourteen lights around it.',
      'Maren traced it with her fingers. "The Guild always said that panel was a prophecy," she said quietly. "I always thought it was a warning."'
    ] },
    { id: 'cz', title: 'Twelve Missing Stars', req: { t: 'raid', v: 1 }, cr: 80, text: [
      'Ilka met you on the steps of the harbor tower with a star chart under her arm and ink on both hands.',
      '"Twelve," she said. "Twelve stars gone the night the sky split. I thought I had counted wrong. Then the first one came down over the meadows and looked straight at me."',
      '"The old charts call them the Watchers. They held the sky shut while the Light slept under the bay. Now the seam is torn and they are coming down one by one, every few days, to see who answers the Gates."',
      '"They are not here to burn the world. I think they are looking for someone. Someone steady enough to hold the lantern when the fourteen come home."',
      '[ ARCHIVIST: TWELVE WATCHERS. FOURTEEN LIGHTS. THE SKY AND THE SEA ARE ASKING THE SAME QUESTION. ]'
    ] },
    { id: 'c8', title: 'A Night Without Moon', req: { t: 'gate', v: 'A' }, cr: 120, text: [
      'Countess Vael had been a lady of the old court. She held one of the chains, the night the kings tried to bind the Light.',
      '"You are going after them, aren\u2019t you? The fourteen," she hissed as her spire crumbled. "Every legend you bind, the wound feels it. It remembers being whole."',
      '"And when it is whole?"',
      'She laughed until there was nothing left of her to laugh. "Then it decides what to do about the people who broke it."',
      '[ ARCHIVIST: SHE IS NOT WRONG. SHE IS NOT RIGHT EITHER. IT WILL DECIDE ABOUT YOU. NOT ABOUT THEM. ]'
    ] },
    { id: 'c9', title: 'The Unburnt King', req: { t: 'gate', v: 'S' }, cr: 200, text: [
      'Kaldrith the Unburnt had sat on his Throne of Cinders since the night Aurendal fell, feeding on the heat that leaks out of the wound.',
      '"Small one," he rumbled. "I have watched a hundred chosen climb. All of them stopped eventually. The Heart will sleep until the end of the world, and I will be warm."',
      '"I know," you said. "That is why I did my quests this morning."',
      'When the last ember of the Unburnt went cold, the Gates did not close. They flickered, and for one moment you felt something enormous turn over in its sleep, somewhere far below your feet.',
      '[ ARCHIVIST: RECORD CONTINUED. ]'
    ] },
    { id: 'c10', title: 'Sovereign', req: { t: 'level', v: 55 }, cr: 300, text: [
      'The Lantern Guild carved your name over its doors, though you asked them not to.',
      'Aldric took you up to the bell tower and pointed at the bay. "On a calm day you can still see the cathedral spire down there," he said. "I have looked at it every morning for sixty years."',
      '"The legends of the old songs are real, every one of them. Out in the regions, waiting. I used to think they were guarding the world from what lies down there."',
      '"And now?"',
      '"Now I think they are waiting for someone to bring them home."',
      '[ ARCHIVIST: FOURTEEN LIGHTS. ONE LANTERN. I HAVE WAITED A LONG TIME TO WRITE THIS PART. ]'
    ] },
    { id: 'c11', title: 'Fourteen Lights', req: { t: 'legends', v: 14 }, cr: 500, text: [
      'The last legend bowed its head and joined the others. For a moment all fourteen stood around you in a ring, silent, looking at the same place on the horizon.',
      'Far away, in Veyl Harbor, every lamp in the Lantern Guild went out at once. Then they lit again by themselves, burning gold.',
      'That night the fishers on the pier saw light rising from under the water of the bay, where the old spire stands.',
      '[ ARCHIVIST: IT IS AWAKE. IT IS WAITING. GO HOME, {name}. ]'
    ] },
    { id: 'c12', title: 'The Heart of All Gates', req: { t: 'heart' }, cr: 1000, text: [
      'Vaelthys was the dream the land had of itself, long before there were kings or Gates or anyone to name it. The kings of Aurendal tried to chain it, and it broke into fourteen rather than be held.',
      'Every Gate since has been a crack in the place where it tore. Every legend was a piece of it, running as far from chains as the land would let it.',
      'You did not chain it. You walked into the dark with all fourteen of its pieces at your side, and you stood your ground, and then you lowered your hands.',
      'It chose you. Not because you won, but because of what you did afterwards.',
      'The Gates still open sometimes, smaller now, drifting across the world. The wound is healing, the way wounds do: slowly, and one day at a time.',
      'Each morning the panel of light still appears, listing small things. You do them anyway. You always will. That was the whole secret.'
    ] }
  ];

  function reqMet(s, r) {
    var p = s.player;
    if (r.t === 'start') return true;
    if (r.t === 'gate') return !!p.firstClears[r.v];
    if (r.t === 'level') return E._i.plv(s) >= r.v;
    if (r.t === 'quests') return p.totalQuests >= r.v;
    if (r.t === 'streak') return p.bestStreak >= r.v;
    if (r.t === 'legends') return (E.LEGEND_HUNTS || []).filter(function (h) { return s.allies && s.allies[h.id]; }).length >= r.v;
    if (r.t === 'heart') return !!(s.finale && s.finale.done);
    if (r.t === 'raid') return ((s.tally && s.tally.raidFights) || 0) >= r.v;
    return false;
  }
  function reqText(r) {
    if (r.t === 'gate') { var g = E.GATES.filter(function (x) { return x.rank === r.v; })[0]; return 'Clear the ' + E.tierName(r.v) + ' Gate (' + g.name + ')'; }
    if (r.t === 'level') return 'Reach level ' + E.showLv(r.v);
    if (r.t === 'quests') return 'Complete ' + r.v + ' quests';
    if (r.t === 'streak') return 'Reach a ' + r.v + '-day streak';
    if (r.t === 'legends') return 'The old songs speak of fourteen';
    if (r.t === 'heart') return 'Go home';
    if (r.t === 'raid') return 'Face a zodiac raid boss (Hunt \u203A Raid)';
    return '';
  }
  function chapterText(s, ch) {
    return ch.text.map(function (t) { return t.replace(/\{name\}/g, s.player.name.toUpperCase()); });
  }
  /** Chapters that just became readable. Marks them as seen. */
  function newChapters(s) {
    var out = [];
    STORY.forEach(function (ch) {
      if (!s.story.seen[ch.id] && reqMet(s, ch.req)) { s.story.seen[ch.id] = true; out.push(ch); }
    });
    return out;
  }
  function readChapter(s, id) {
    var ch = STORY.filter(function (c) { return c.id === id; })[0];
    if (!ch || !reqMet(s, ch.req)) return null;
    var first = !s.story.read[id];
    if (first) { s.story.read[id] = true; s.player.crystals += ch.cr; E.logMsg(s, 'Chapter read: ' + ch.title + ' (+' + ch.cr + ' crystals).'); }
    return { ch: ch, first: first };
  }
  function unreadCount(s) { return STORY.filter(function (c) { return reqMet(s, c.req) && !s.story.read[c.id]; }).length; }

  // ---------- milestones ----------
  // v4.4: milestones cover everything up to v4.3 (map, Gates as dungeons, catching, evolving, weekly boss, duels, bounties).
  function tl(s, k) { return (s.tally && s.tally[k]) || 0; }
  function perfectDays(s) { var n = 0, h = s.hist || {}; Object.keys(h).forEach(function (d) { if (h[d] && h[d].c) n++; }); return n; }
  var TRACK_CATS = [['habits', 'Habits', 'sun'], ['growth', 'Growth', 'upgrade'], ['hunt', 'Hunt', 'crossed-swords'], ['spirits', 'Mythos', 'wolf-head'], ['world', 'World', 'treasure-map'], ['bonds', 'Town & Arena', 'trophy']];
  var TRACKS = [
    { id: 'quests', cat: 'habits', icon: 'scroll-unfurled', name: 'Quest Hunter', what: 'quests completed', f: function (s) { return s.player.totalQuests; },
      goals: [10, 25, 50, 100, 250, 500, 1000, 2500], titles: { 100: 'Relentless', 500: 'The Disciplined', 2500: 'Living Legend' } },
    { id: 'streak', cat: 'habits', icon: 'fire', name: 'Unbroken', what: 'best streak (days)', f: function (s) { return s.player.bestStreak; },
      goals: [3, 7, 14, 30, 60, 100, 200, 365], titles: { 14: 'Steadfast', 100: 'Ironwill', 365: 'Year Without Fail' } },
    { id: 'perfect', cat: 'habits', icon: 'sun', name: 'Perfect Days', what: 'days with every daily quest done', f: perfectDays,
      goals: [1, 7, 21, 50, 100, 250], titles: { 50: 'Dawnkeeper' } },
    { id: 'weekly', cat: 'habits', icon: 'crown', name: 'Habit Slayer', what: 'weekly bosses defeated', f: function (s) { return tl(s, 'weeklyBoss'); },
      goals: [1, 4, 12, 26, 52], titles: { 12: 'Tyrant Breaker', 52: 'Master of Weeks' } },
    { id: 'level', cat: 'growth', icon: 'upgrade', name: 'Ascension', what: 'level', f: function (s) { return s.player.level; },
      goals: [5, 10, 25, 50, 75, 100, 125, 150, 200, 250], titles: { 50: 'Risen', 150: 'Sovereign', 250: 'Peak of the Road' } },
    { id: 'prestige', cat: 'growth', icon: 'star-swirl', name: 'Reborn', what: 'times you prestiged', f: function (s) { return s.player.prestige || 0; },
      goals: [1, 2, 3, 4, 5], titles: { 1: 'Twice Born', 5: 'Eternal' } },
    { id: 'bounties', cat: 'growth', icon: 'round-star', name: 'Bounty Hunter', what: 'daily and weekly bounties finished', f: function (s) { return tl(s, 'bounties'); },
      goals: [5, 25, 75, 150, 300, 600], titles: { 75: 'Bounty Hunter', 600: 'Contract Legend' } },
    { id: 'gates', cat: 'hunt', icon: 'magic-portal', name: 'Gatebreaker', what: 'Gates cleared', f: gatesTotal,
      goals: [1, 5, 15, 30, 60, 100, 250], titles: { 30: 'Gatebreaker' } },
    { id: 'bosses', cat: 'hunt', icon: 'dread-skull', name: 'Slayer', what: 'Gate bosses defeated (first clears)', f: bossesSlain,
      goals: [1, 2, 3, 4, 5, 6, 8, 10], titles: { 6: 'Bane of the Unburnt', 10: 'Gate Sovereign' } },
    { id: 'hard', cat: 'hunt', icon: 'daemon-skull', name: 'Hardened', what: 'Hard mode Gate clears', f: function (s) { return tl(s, 'hardClears'); },
      goals: [1, 5, 15, 40, 100], titles: { 15: 'Hardened' } },
    { id: 'rooms', cat: 'hunt', icon: 'dungeon-gate', name: 'Deep Delver', what: 'chambers explored inside Gates', f: function (s) { return tl(s, 'rooms'); },
      goals: [10, 50, 150, 400, 1000, 2500], titles: { 400: 'Deep Delver' } },
    { id: 'rifts', cat: 'hunt', icon: 'vortex', name: 'Riftwalker', what: 'Rift Gates sealed', f: function (s) { return tl(s, 'rifts'); },
      goals: [1, 5, 15, 40, 100], titles: { 15: 'Riftwalker' } },
    { id: 'kills', cat: 'hunt', icon: 'crossed-swords', name: 'Monster Bane', what: 'creatures defeated', f: function (s) { return tl(s, 'kills'); },
      goals: [50, 250, 1000, 3000, 8000, 20000], titles: { 1000: 'Thousand Cuts', 20000: 'Endless Blade' } },
    { id: 'twists', cat: 'hunt', icon: 'dread-skull', name: 'Sealbreaker', what: 'Crimson Seals broken and Hollow Depths cleared', f: function (s) { return tl(s, 'crimsonClears') + tl(s, 'hollowClears'); },
      goals: [1, 3, 10, 25, 60], titles: { 10: 'Crimson Breaker', 60: 'Lord of the Hollow' } },
    { id: 'raids', cat: 'hunt', icon: 'crown', name: 'Star Raider', what: 'zodiac raid bosses defeated', f: function (s) { return tl(s, 'raidWins'); },
      goals: [1, 5, 15, 40, 100], titles: { 15: 'Star Raider', 100: 'Breaker of Constellations' } },
    { id: 'contracts', cat: 'hunt', icon: 'scroll-quill', name: 'Contractor', what: 'contracts completed', f: function (s) { return tl(s, 'contracts'); },
      goals: [1, 10, 30, 80, 200], titles: { 80: 'Hired Blade' } },
    { id: 'spirits', cat: 'spirits', icon: 'wolf-head', name: 'Summoner', what: 'Mythos bound', f: function (s) { return Object.keys(s.allies).length; },
      goals: [1, 3, 6, 10, 20, 35, 50, 66, 78], titles: { 6: 'Lord of Mythos', 35: 'Mythos Keeper', 78: 'Keeper of All' } },
    { id: 'zodiac', cat: 'spirits', icon: 'star-swirl', name: 'Zodiac Keeper', what: 'zodiac Mythos caught', f: function (s) { return tl(s, 'zodiac'); },
      goals: [1, 3, 6, 12], titles: { 1: 'Starbound', 12: 'Keeper of the Zodiac' } },
    { id: 'catches', cat: 'spirits', icon: 'ghost-ally', name: 'Wild Binder', what: 'wild Mythos caught with seals', f: function (s) { return tl(s, 'catches'); },
      goals: [1, 5, 15, 30, 60], titles: { 30: 'Wild Binder' } },
    { id: 'evolves', cat: 'spirits', icon: 'spark-spirit', name: 'Shapeshifter', what: 'Mythos evolutions', f: function (s) { return tl(s, 'evolves'); },
      goals: [1, 5, 15, 40, 100], titles: { 15: 'Shapeshifter' } },
    { id: 'legends', cat: 'spirits', icon: 'dragon-head', name: 'Legend Bearer', what: 'legendary Mythos recruited', f: function (s) { return tl(s, 'legends'); },
      goals: [1, 3, 6], titles: { 1: 'Legend Bearer', 6: 'Mythkeeper' } },
    { id: 'bonded', cat: 'spirits', icon: 'hearts', name: 'Kindred', what: 'Mythos bonds', f: function (s) { return tl(s, 'bonds'); },
      goals: [5, 25, 75, 200, 500], titles: { 200: 'Kindred Soul' } },
    { id: 'tiers', cat: 'spirits', icon: 'crystal-shine', name: 'Essence Smith', what: 'Mythos tier-ups with essence', f: function (s) { return tl(s, 'tierUps'); },
      goals: [1, 5, 15, 40], titles: { 40: 'Essence Smith' } },
    { id: 'wild', cat: 'world', icon: 'flat-paw-print', name: 'Wanderer', what: 'wild fights won on the map', f: function (s) { return tl(s, 'wildFights'); },
      goals: [5, 25, 75, 200, 500], titles: { 200: 'Wanderer' } },
    { id: 'field', cat: 'world', icon: 'magic-swirl', name: 'Pathfinder', what: 'field abilities used', f: function (s) { return tl(s, 'fieldUses'); },
      goals: [1, 10, 40, 100], titles: { 100: 'Pathfinder' } },
    { id: 'town', cat: 'bonds', icon: 'village', name: 'Good Neighbor', what: 'townsfolk quests done', f: function (s) { return tl(s, 'sideQuests'); },
      goals: [1, 5, 15, 30, 60, 120], titles: { 30: 'Pillar of Haven' } },
    { id: 'duels', cat: 'bonds', icon: 'trophy', name: 'Arena Champion', what: 'friend duels won', f: function (s) { return tl(s, 'friendDuels'); },
      goals: [1, 5, 20, 50, 120], titles: { 20: 'Arena Champion', 120: 'Undefeated' } },
    { id: 'spire', cat: 'hunt', icon: 'stone-tower', name: 'Endless Spire', what: 'best Spire floor', f: function (s) { return (s.tower && s.tower.best) || 0; },
      goals: [10, 25, 50, 100, 150, 200], titles: {} },
    { id: 'guild', cat: 'bonds', icon: 'guarded-tower', name: 'Lantern Guild', what: 'guild rank reached', f: function (s) { return s.guild ? (s.guild.rank | 0) + 1 : 0; },
      goals: [1, 2, 4, 6, 7, 9, 11], titles: {} },
    { id: 'crew', cat: 'bonds', icon: 'village', name: 'Crew Builder', what: 'townsfolk recruited', f: function (s) { return tl(s, 'guildRecruits'); },
      goals: [1, 3, 6, 10], titles: {} },
    { id: 'expeditions', cat: 'bonds', icon: 'treasure-map', name: 'Expedition Leader', what: 'expeditions sent', f: function (s) { return tl(s, 'expeditions'); },
      goals: [1, 10, 40, 120], titles: { 120: 'Expedition Master' } },
    { id: 'townsfolk', cat: 'bonds', icon: 'tavern-sign', name: 'Friend of the Harbor', what: 'talks with townsfolk', f: function (s) { return tl(s, 'townTalks'); },
      goals: [5, 25, 100, 300], titles: { 300: 'Friend of the Harbor' } },
    { id: 'trials', cat: 'bonds', icon: 'dragon-head', name: 'Legend Tracker', what: 'Legend Hunt steps finished', f: function (s) { return tl(s, 'legendSteps'); },
      goals: [1, 5, 15, 40, 70], titles: { 40: 'Legend Tracker' } },
    { id: 'shop', cat: 'bonds', icon: 'two-coins', name: 'Patron', what: 'shop purchases', f: function (s) { return tl(s, 'shopBuys'); },
      goals: [1, 10, 30, 80], titles: { 80: 'Vessa\u2019s Favorite' } }
  ];
  function goalReward(track, i) { return Math.round(20 * Math.pow(1.7, i)); }
  function trackState(s, t) {
    var v = t.f(s), out = [];
    t.goals.forEach(function (g, i) {
      var key = t.id + ':' + g;
      out.push({ key: key, goal: g, done: v >= g, claimed: !!s.ach[key], cr: goalReward(t, i), title: (t.titles || {})[g] || null, bonus: (t.bonus || {})[g] || null });
    });
    return { value: v, steps: out, next: out.filter(function (x) { return !x.done; })[0] || null };
  }
  function claimable(s) {
    var n = 0;
    TRACKS.forEach(function (t) { trackState(s, t).steps.forEach(function (x) { if (x.done && !x.claimed) n++; }); });
    return n;
  }
  function claim(s, key) {
    if (s.ach[key]) return null;
    var parts = key.split(':'), t = TRACKS.filter(function (x) { return x.id === parts[0]; })[0];
    if (!t) return null;
    var st = trackState(s, t).steps.filter(function (x) { return x.key === key; })[0];
    if (!st || !st.done) return null;
    s.ach[key] = true;
    s.player.crystals += st.cr;
    if (st.title && s.titles.indexOf(st.title) < 0) s.titles.push(st.title);
    if (t.reward) st.gift = t.reward(s, st.goal);
    E.logMsg(s, 'Milestone: ' + t.name + ' ' + st.goal + ' (+' + st.cr + ' crystals' + (st.title ? ', title ' + st.title : '') + ').');
    return st;
  }

  // ---------- hunter's road ----------
  // v5.7: the road is the Lantern Guild's ranks, so it always matches the guild hall.
  // Each step needs merit (earned by almost everything you do after joining), a level, then the rank trial at the guild hall.
  function road(s) {
    var R = E.GUILD_RANKS || [], L = E._i.plv(s);
    var stops = R.map(function (x) { return { r: x.num, name: x.name, lv: x.lvl, merit: x.merit }; });
    var pr = E.playerRank ? E.playerRank(s) : { idx: -1 }, cur = pr.idx;
    if (cur < 0) {
      var jl = E.GUILD_JOIN || 5;
      return { stops: stops, cur: -1, joined: false, next: stops[0] || null, pct: Math.min(1, L / jl), joinLvl: jl, merit: 0 };
    }
    var next = stops[cur + 1] || null, m = E.guildMerit ? E.guildMerit(s) : 0, pct = 1;
    if (next) {
      var mp = next.merit > stops[cur].merit ? (m - stops[cur].merit) / (next.merit - stops[cur].merit) : 1;
      var lp = next.lv > stops[cur].lv ? (L - stops[cur].lv) / (next.lv - stops[cur].lv) : 1;
      pct = Math.max(0, Math.min(1, Math.min(mp, lp)));
    }
    return { stops: stops, cur: cur, joined: true, next: next, pct: pct, merit: m,
      needMerit: next ? Math.max(0, next.merit - m) : 0, needLvl: next ? Math.max(0, next.lv - L) : 0,
      trialReady: !!(next && m >= next.merit && L >= next.lv) };
  }
  /** One line on how to reach the next rank. */
  function roadLine(s, r) {
    r = r || road(s);
    if (!r.joined) return E._i.plv(s) >= r.joinLvl ? 'Join the Lantern Guild at the guild hall in Veyl to start your rank.' : 'The Lantern Guild takes hunters from Lv ' + E.showLv(r.joinLvl) + ' (' + Math.max(1, E.showLv(r.joinLvl) - s.player.level) + ' to go).';
    if (!r.next) return 'You lead the Lantern Guild. Top of the road.';
    if (r.trialReady) return r.next.name + ': take the rank trial at the guild hall.';
    var bits = [];
    if (r.needMerit) bits.push(r.needMerit + ' more merit');
    if (r.needLvl) bits.push('Lv ' + E.showLv(r.next.lv) + ' (' + Math.max(1, E.showLv(r.next.lv) - s.player.level) + ' to go)');
    return r.next.name + ': ' + bits.join(' and ') + ', then the rank trial.';
  }

  /** The single most useful "what's next" line. */
  function nextGoal(s) {
    var locked = STORY.filter(function (c) { return !reqMet(s, c.req); })[0];
    var r = road(s);
    var opts = [];
    if (locked) opts.push('Next chapter, "' + locked.title + '": ' + reqText(locked.req) + '.');
    if (r.next) opts.push(roadLine(s, r));
    return opts;
  }

  E.GATE_TALES = GATE_TALES; E.STORY = STORY; E.reqMet = reqMet; E.reqText = reqText; E.chapterText = chapterText; E.newChapters = newChapters;
  E.readChapter = readChapter; E.unreadCount = unreadCount; E.TRACKS = TRACKS; E.TRACK_CATS = TRACK_CATS; E.trackState = trackState;
  E.claimable = claimable; E.claim = claim; E.road = road; E.roadLine = roadLine; E.nextGoal = nextGoal;
  return E;
});
