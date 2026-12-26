/* Ascend v7.2: the people of the world. Folk for the eleven hub villages, a background for everyone,
   travellers who walk between towns, townsfolk who visit kin on certain days, and villagers who flee to
   Veyl Harbor while a dungeon break burns in their region. Installs after town.js and gates7.js.
   Original characters for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i, TOWNS = E.TOWNS;
  if (!TOWNS) return E;
  // id, name, role, type, element, lowest guild rank to recruit (-1 never), recruit level, look, talk lines, background, kin
  function P(id, name, role, type, el, r, lv, look, talk, bio, kin) { return { id: id, name: name, role: role, type: type, el: el, rank: r, lvl: lv, look: look, talk: talk, bio: bio, kin: kin || null }; }
  var FOLK = {
    hollowfen: [
      P('odda', 'Reeve Odda Marsh', 'Headwoman of Hollowfen', 'shield', 'water', -1, 0, 'stout headwoman with brown hair in a tight bun, hooded brown oilskin cloak over a moss-green dress, a ring of iron keys',
        ['"Mind the boardwalks. The marsh keeps what falls in."', '"Hollowfen is small, but it has never once closed its doors to a traveller."'],
        'Became reeve when the old reeve walked into the fog after a Gate break and never came back. She keeps the boardwalks mended and the lamps lit.'),
      P('fen', 'Fen Corrigan', 'Eel catcher', 'scout', 'water', 0, 3, 'wiry young eel catcher with messy black hair, brown leather vest over a rolled-up cream shirt, mud-streaked trousers, a woven eel trap on his back',
        ['"I can find my way through the reeds with my eyes shut. Done it, too, on a bet."', '"Eels bite. Marsh Mythos bite harder. Both taste fine smoked."'],
        'Grew up on the boardwalks and knows every channel in the marsh. His cousin Brannoc left for the Veyl docks and writes twice a year.', ['veyl/brannoc', 'cousin']),
      P('wenna', 'Wenna Lowe', 'Reed weaver', 'healer', 'frost', 1, 5, 'calm young woman with one long copper-auburn braid and frost-pink cheeks, woven reed shawl over an ochre dress, a bundle of dried reeds in one arm',
        ['"Reed mats, reed baskets, reed splints. Mostly splints, lately."', '"Set Fen\u2019s leg twice now. Next time I\u2019m charging him."'],
        'Weaves mats, baskets and splints from frost reeds. She is the closest thing Hollowfen has to a healer, and she knows it.'),
      P('tavish', 'Tavish Moor', 'Bog-lantern keeper', 'arcane', 'light', 1, 6, 'sturdy round-faced old man with a full white beard and kind eyes, long hooded grey coat over a brown tunic, a tall pole with a glowing lantern',
        ['"Follow my lights on the marsh road. Not the other ones."', '"One of the wrong lights followed me home last winter. I gave it a cup of tea."'],
        'Keeps the lanterns along the marsh road so travellers follow the right lights. He swears some of the wrong lights are lonely.'),
      P('brisk', 'Brisk Hollen', 'Frost trapper', 'blade', 'frost', 2, 9, 'hard-faced woman with blonde hair under a white fur hood, freckles and a frostbite scar on her chin, long white fur coat with leather straps, trapping spear',
        ['"I used to hunt Gates. Now I hunt rabbits. Rabbits don\u2019t take your partner."', '"If you\u2019re going into the Frostmarsh Gate, keep your back to the wall."'],
        'A former Guild hunter who quit after losing her partner in the Frostmarsh Gate. She traps for fur now and won\u2019t say if she misses the work.')
    ],
    cinderford: [
      P('marta', 'Foreman Marta Gale', 'Mine foreman', 'shield', 'earth', -1, 0, 'broad-shouldered mine foreman woman with short soot-black hair and a lamp helmet, leather vest, a tally slate on a cord',
        ['"I count my miners in and I count them out. Every shift."', '"The badlands are generous. They just want something back."'],
        'Runs the deep shafts under the Ironroot Badlands. She has counted every miner in and out for nineteen years and never once lost count.'),
      P('quill', 'Ossian Quill', 'Glassblower', 'arcane', 'fire', 2, 14, 'portly glassblower with round spectacles and a curly ginger beard, scorched leather apron, a long glass pipe',
        ['"Black sand, white heat, and a little breath. That\u2019s glass."', '"My niece Lysa wears my lenses. Best spectacles in Veyl, she says. She\u2019s biased."'],
        'Blows glass from the black sand of the badlands. His niece Lysa copies Gate reports in Veyl Harbor, and he makes the lenses for her spectacles.', ['veyl/lysa', 'niece']),
      P('rusk', 'Rusk Ironhand', 'Ore hauler', 'blade', 'earth', 2, 16, 'huge ore hauler with a shaved head and a thick braided black beard, bare scarred arms, iron bracers',
        ['"Pulled a cart out of a cave-in once. Three miners in it. You\u2019ve heard? Everyone\u2019s heard."', '"Hauling ore is just carrying rocks with ambition."'],
        'Pulled a loaded cart out of a collapsed shaft with three miners still in it. He tells the story often, and it gets heavier every time.'),
      P('pell', 'Pell Ashby', 'Prospector', 'scout', 'storm', 1, 13, 'sun-dried old prospector with a wild grey moustache and a battered wide hat, dusty duster coat, a pick over his shoulder',
        ['"Star-iron. It\u2019s out there. I\u2019ve smelled it."', '"My mule\u2019s better company than most folk. Present company excepted. Maybe."'],
        'Spends weeks alone in the badlands hunting for star-iron. He talks to his mule more than to people, and says the mule listens better.'),
      P('gisa', 'Gisa Tenn', 'Mine medic', 'healer', 'light', 3, 22, 'brisk woman medic with dark curly hair tied back with a cloth, white apron over a brown dress, a satchel of bandages',
        ['"Breathe in. Now cough. Yes, that\u2019s lung-dust. Everyone here has it."', '"Grandmother Ouma trained me in Veyl. She still sends herbs, and notes about my handwriting."'],
        'Came out from Veyl Harbor to treat lung-dust in the mines and stayed eleven years. Grandmother Ouma trained her and still writes to scold her.', ['veyl/ouma', 'old teacher'])
    ],
    ashkeep: [
      P('castellan', 'Castellan Rhoswen Ash', 'Keeper of Ashkeep', 'shield', 'fire', -1, 0, 'tall stern noblewoman with short ash-grey hair and a burn scar on her neck, charred red cloak over black plate armor',
        ['"Ashkeep has stood nine generations. It will stand a tenth."', '"The Wastes are quiet tonight. I don\u2019t trust quiet."'],
        'Holds the old fortress that guards the road into the Cinder Wastes. Her family has held it for nine generations, through two fires and one siege.'),
      P('collier', 'Dunstan Coal', 'Charcoal burner', 'blade', 'fire', 2, 26, 'soot-covered charcoal burner with a bushy black beard and white teeth, leather cap, a long fire iron',
        ['"The forest burned for a reason. I\u2019m only finishing the job."', '"Good charcoal sings when you break it. Listen."'],
        'Burns charcoal from the dead trees of the Wastes. He is the only man in Ashkeep who likes the smell of smoke.'),
      P('vesper', 'Vesper Thorne', 'Shadow warden', 'scout', 'shadow', 3, 32, 'lean woman warden with a dark braid and a thin scar across one eyebrow, black hooded leathers, twin short blades',
        ['"I walk the darkwood at night, when the shadow Mythos come out to hunt."', '"Officer Draven trained me in Veyl. Ask him about my eyebrow."'],
        'Patrols the darkwood at night. Officer Draven trained her in Veyl, and she has not forgiven him for the scar.', ['veyl/draven', 'old trainer']),
      P('hollis', 'Hollis Graywick', 'Chaplain', 'healer', 'light', 3, 34, 'quiet balding chaplain with a short grey beard and gentle eyes, grey robe with a small sun pendant',
        ['"I keep a list of every hunter who passed through and didn\u2019t come back. I\u2019d rather not add you."', '"The chapel bell is cracked. It still rings true."'],
        'Tends the chapel and the graves behind it. He keeps a list of every hunter who passed through Ashkeep and never came back.'),
      P('rime', 'Rime Halloran', 'Ice-runner', 'arcane', 'frost', 4, 40, 'pale young woman runner with icy white bobbed hair and frost on her lashes, light blue running coat, a sealed message tube',
        ['"Frost-sealed letters, across the hottest ground in the world. I\u2019ve never melted one."', '"Everyone here is too warm. Everyone but me."'],
        'Carries frost-sealed messages across the hot Wastes. She is the only person in Ashkeep who is never too warm.')
    ],
    saltmere: [
      P('merrow', 'Old Merrow', 'Salt warden', 'shield', 'water', -1, 0, 'very old salt warden with a white beard down to his belt and a weathered face, blue fisherman\u2019s sweater, a tide staff',
        ['"This was farmland when I was a boy. Then the first Gate broke, and the sea came in."', '"Tide\u2019s turning. It always does."'],
        'Watches the salt pans and the tide tables. He remembers when the Drowned Coast was farmland, before the sea came in.'),
      P('liesl', 'Liesl Brack', 'Wreck diver', 'scout', 'water', 3, 42, 'athletic wreck diver woman with wet dark hair slicked back and a sunburned nose, sealskin suit, brass diving goggles on her forehead',
        ['"There are whole villages under the water here. Bells and all."', '"Corvin Black in Veyl buys what I find. He pays less than he should, and I let him."'],
        'Dives the drowned villages for anything worth saving. Corvin Black in Veyl Harbor buys her finds, honestly, mostly.', ['veyl/corvin', 'buyer']),
      P('aubin', 'Aubin Lark', 'Lighthouse keeper', 'arcane', 'light', 4, 46, 'thin man with a long blond ponytail and pale squinting eyes, a heavy knitted sweater, brass spyglass',
        ['"Four years in the tower. The view hasn\u2019t got old."', '"I see Rifts open on the water from up here. Little sparks of wrong."'],
        'Keeps the Saltmere light burning. He has not left the tower in four years and has his groceries pulled up in a basket.'),
      P('tess', 'Tess Galloway', 'Salt farmer', 'shield', 'earth', 3, 44, 'strong salt farmer woman with sun-browned skin and a red kerchief over brown curls, rolled sleeves, a salt rake',
        ['"Rake, dry, sack, sell. Rake, dry, sack, sell."', '"My boy wants to join the Guild. I want him to get off these pans. We agree, for once."'],
        'Rakes salt from dawn to dusk. She wants her son to join the Guild so he can leave the pans behind.'),
      P('corra', 'Corra Vane', 'Frost-netter', 'blade', 'frost', 4, 50, 'sharp-featured woman with storm-blue eyes and a silver-streaked dark braid, frost-rimed oilskins, a barbed harpoon',
        ['"Yes, Vane, like the Grandmaster. Distant cousin. Don\u2019t bring it up."', '"Frost eels come in on the cold tide. Fast, mean and delicious."'],
        'A distant cousin of Grandmaster Aldric who doesn\u2019t care for the name. She hunts frost eels with a harpoon.', ['veyl/aldric', 'distant cousin'])
    ],
    highwatch: [
      P('beacon', 'Beaconmaster Hale Strand', 'Keeper of the beacons', 'shield', 'storm', -1, 0, 'grizzled beaconmaster with a short white beard and a soot-black face, storm-grey greatcoat, a lit torch',
        ['"When a Gate breaks, my fires carry the news to Veyl in a single night."', '"Every beacon has a keeper. Every keeper has a story. Most of them are about wind."'],
        'Runs the chain of beacon towers along the highlands. His fires can carry word from the mountains to Veyl Harbor in one night.'),
      P('arlo', 'Arlo Peak', 'Goatherd', 'scout', 'earth', 4, 50, 'lanky young goatherd with a mop of curly brown hair and rosy cheeks, wool poncho, a tall crook',
        ['"Storm goats. They like lightning. I don\u2019t ask why."', '"My little cousin Pim herds goats up in Aerie Hold. Pim thinks those goats are better. Pim is wrong."'],
        'Herds storm goats along the cliff paths. Pim, the goat herder of Aerie Hold, is his little cousin.', ['aerie/pim', 'little cousin']),
      P('maud', 'Maud Kettleburn', 'Tower cook', 'healer', 'fire', 4, 52, 'round cheerful cook with flour on her cheeks and grey hair in a messy bun, stained apron, a huge ladle',
        ['"Eat. Then talk. Then eat again."', '"I feed every beacon crew from one kettle. I have opinions about all of them."'],
        'Feeds every beacon crew from one enormous kettle. She has opinions about everyone, and they are mostly right.'),
      P('stig', 'Stig Halberd', 'Old soldier', 'blade', 'storm', 5, 56, 'tough old soldier with a grey crew cut, an eyepatch and a jutting chin, dented breastplate, a long halberd',
        ['"Served with Thane Corrow at the first break. I saved his life. He says otherwise."', '"The highlands teach you to stand your ground. The wind teaches you to lean."'],
        'Served beside Thane Corrow of Veyl in the first Gate break. They still argue by letter about who saved whom.', ['veyl/thane', 'old comrade']),
      P('aveline', 'Aveline Rook', 'Weather reader', 'arcane', 'storm', 5, 58, 'striking woman with wild dark hair streaked with white and violet eyes, long dark coat with copper wires sewn in',
        ['"Every storm has a color. A Gate storm is the color of a bruise."', '"Lightning writes in a hand you can learn to read. It mostly writes \u201Cduck\u201D."'],
        'Reads lightning the way scholars read books. She claims she can tell a Gate is opening by the color of the storm above it.')
    ],
    miragewell: [
      P('zahra', 'Well-keeper Zahra Sund', 'Keeper of the sweet well', 'healer', 'water', -1, 0, 'dignified woman with deep brown skin and silver-streaked braids under a blue headwrap, flowing white robes, a brass water jug',
        ['"Drink. Then tell me where you\u2019ve been."', '"Caravans that cheat me find the water tastes of salt. I couldn\u2019t say why."'],
        'Keeps the only sweet well for three days in any direction. Caravans that cheat her find the water mysteriously bitter.'),
      P('idris', 'Idris Dunewalker', 'Caravan guide', 'scout', 'fire', 4, 56, 'lean desert guide with dark skin and a close black beard, sand-colored scarf over his head, keen squinting eyes',
        ['"Eighty crossings. Lost once. We don\u2019t talk about once."', '"Follow the old stones. The sand moves. The stones don\u2019t."'],
        'Has crossed the dunes eighty times and been lost in them once. He does not talk about the once.'),
      P('sabine', 'Sabine of the Sun', 'Sanctum priestess', 'arcane', 'light', 5, 62, 'serene priestess with golden-brown skin and a shaved head painted with gold sun lines, white and gold robes',
        ['"This flame was lit before the kings. I intend for it to outlast them."', '"The Sanctum remembers a light older than ours. It hums when no one is listening."'],
        'One of the last priestesses of the Sun Sanctum. She tends a flame she says was lit before the old kings.'),
      P('kofi', 'Kofi Brass', 'Merchant', 'shield', 'earth', 4, 58, 'jolly merchant with a round face and a neat beard, embroidered orange vest, rings on every finger',
        ['"Spice, glass, gossip. Two of those are free."', '"I buy Ossian Quill\u2019s glass in Cinderford and sell it here for triple. Don\u2019t tell him."'],
        'Trades spice, glass and gossip. He buys Ossian Quill\u2019s glass in Cinderford and sells it here for three times the price.', ['cinderford/quill', 'supplier']),
      P('nadia', 'Nadia Saltwind', 'Sword dancer', 'blade', 'storm', 5, 66, 'graceful sword dancer with long black hair in a high ponytail and kohl-lined eyes, red silk wraps, two curved blades',
        ['"Kestra Vey beat me once. Once. I have been practicing for eleven years."', '"A dance and a duel are the same thing, if you\u2019re honest."'],
        'Dances with two curved blades at the oasis festival. Kestra Vey of Veyl Harbor beat her in a duel once, and she has been practicing ever since.', ['veyl/kestra', 'old rival'])
    ],
    lastlamp: [
      P('lampwright', 'Lampwright Eda Morrow', 'Keeper of the Last Lamp', 'arcane', 'light', -1, 0, 'thin elderly woman with a cloud of white hair and gold-flecked eyes, heavy black coat, a lantern hanging from her neck',
        ['"Past this lamp, there is nothing but the dark. So the lamp stays lit."', '"Warden Hesper lit my first lantern for me. I was nine. I\u2019ve kept one burning ever since."'],
        'Keeps the great lantern at the edge of the Abyss burning. Warden Hesper of the Lantern Guild lit her first lantern when she was a girl.', ['veyl/hesper', 'old friend']),
      P('grim', 'Grim Dacey', 'Abyss watchman', 'shield', 'shadow', 5, 66, 'massive watchman with a pale scarred face and a black beard, heavy dark armor, a tower shield',
        ['"I watch the dark. Things climb up the cliff. None get over."', '"My name\u2019s Grim. I\u2019m actually quite cheerful."'],
        'Stands on the wall above the Abyss every night. Things have climbed up the cliff, and none of them have got over.'),
      P('sorrel', 'Sorrel Ashdown', 'Ferryman of the black lake', 'scout', 'water', 5, 68, 'hollow-cheeked ferryman with a long grey braid and a wide-brimmed hat, dark oilskin coat, a long pole',
        ['"One coin to cross. Two to come back. Most pay the two."', '"The lake is very still. Don\u2019t lean over to look."'],
        'Poles a flat boat across the black lake below the cliffs. He charges one coin to cross and two to come back.'),
      P('mira', 'Mira Clove', 'Lamp-oil seller', 'healer', 'light', 6, 72, 'young woman with honey-blonde curls and a sly smile, apron covered in oil stains, glass bottles of glowing oil',
        ['"My oil burns a little brighter than it should. Trade secret."', '"Out here, light is worth more than gold."'],
        'Sells lamp oil that burns brighter than it should. She won\u2019t say what she mixes into it.'),
      P('ashtom', 'Ashen Tom', 'Former Gate thief', 'blade', 'shadow', 6, 74, 'wiry man with grey stubble and a crooked grin, patched dark coat full of pockets, a hooked knife',
        ['"I used to rob Gates before the Guild could clear them. Now I guard the folk I used to rob."', '"Penance pays worse than thieving. Sleeps better, though."'],
        'Used to strip Gates before the Guild could clear them. Now he guards the people of the Last Lamp, and calls it penance.')
    ],
    mangrove: [
      P('bramble', 'Elder Bramble', 'Eldest of the Hollow', 'healer', 'earth', -1, 0, 'tiny ancient woman with skin like bark and long white hair tangled with leaves, a moss shawl, a gnarled cane',
        ['"I remember when the mangroves still had leaves."', '"The wisps are only sad. Sad things still bite."'],
        'The oldest person in the Hollow, maybe on all the Isles. She remembers when the mangroves still had leaves.'),
      P('jory', 'Jory Stilts', 'Stilt builder', 'shield', 'earth', 5, 70, 'tall lanky builder with sawdust in his brown hair and a pencil behind one ear, patched work clothes, a mallet',
        ['"Six times I\u2019ve rebuilt my house. Call it practice."', '"Black water rots everything. Except my stilts. I hope."'],
        'Builds the stilt houses that keep the Hollow above the black water. He has rebuilt his own house six times.'),
      P('nell', 'Nell Wick', 'Wisp-lantern seller', 'arcane', 'shadow', 6, 74, 'pale young woman with black hair cut straight at the chin and violet eyes, dark shawl, small glowing purple lanterns',
        ['"These lanterns keep the wisps at arm\u2019s length. Not further. Arm\u2019s length."', '"Vey in Port Cindral taught me lantern-craft. She\u2019s far kinder than me."'],
        'Sells lanterns that keep the mangrove wisps at a distance. Vey the Lantern-Maker of Port Cindral taught her the craft.', ['cindral/vey', 'teacher']),
      P('drift', 'Drift', 'Foundling', 'scout', 'water', 5, 72, 'barefoot boy of about twelve with sea-green eyes and tangled sun-bleached hair, ragged shirt, a shell necklace',
        ['"I came out of the water in a basket. Nobody knows from where. I don\u2019t mind."', '"The Mythos here like me. The grown-ups don\u2019t like that they like me."'],
        'Washed up in a basket twelve years ago and nobody knows from where. He has a way with Mythos that unsettles the adults.'),
      P('kaleb', 'Kaleb Fume', 'Swamp hunter', 'blade', 'fire', 6, 78, 'scowling young hunter with a red braided beard and a burn on one cheek, scorched leathers, a torch and a hatchet',
        ['"I burn paths. The mangroves grow back. We have an understanding."', '"Ash-Eye Brann in Port Cindral? Never heard of him. Who told you that?"'],
        'Burns paths through the mangroves with a torch and a temper. Ash-Eye Brann of Port Cindral is his father, though both pretend otherwise.', ['cindral/rook2', 'father'])
    ],
    whaleroad: [
      P('harpa', 'Harbor-mother Harpa', 'Head of Whaleroad', 'shield', 'water', -1, 0, 'imposing woman with a grey braid wound around her head and sea-weathered skin, whalebone armor, a carved bone staff',
        ['"Whaleroad is built on a whale bigger than any ship. Show it respect."', '"I decide who docks here. Today, you do."'],
        'Runs Whaleroad, a town built on the bones of a whale bigger than any ship. She decides who docks there, and who doesn\u2019t.'),
      P('tor', 'Tor Bonecarver', 'Bone carver', 'arcane', 'shadow', 6, 78, 'quiet man with a shaved head covered in carved-looking tattoos and pale eyes, bone beads, a fine carving knife',
        ['"Every charm I carve from the old bones remembers a song."', '"Hold this. Hear it? No? Hold it longer."'],
        'Carves charms from the old whale bones of the town. Each one, he says, remembers a song.'),
      P('lune', 'Lune Seaborne', 'Song-sailor', 'healer', 'water', 6, 80, 'soft-spoken young woman with sea-blue hair and freckles, flowing sailcloth dress, a conch shell',
        ['"I sing to the leviathans when ships pass over the Rest. They like the old hymns."', '"I lost my voice for a winter once. The sea was very angry."'],
        'Sings to the leviathans to calm them when ships pass over the Rest. When she lost her voice one winter, the sea was very angry.'),
      P('kerrick', 'Kerrick Gale', 'Storm-rigger', 'scout', 'storm', 6, 80, 'agile sailor with short spiky white hair and lightning-scarred arms, open vest, ropes over both shoulders',
        ['"I climb the masts in lightning. Somebody has to cut the fouled rigging."', '"Sela Windward in Veyl makes my sails. I\u2019ll pay her. Soon. Probably."'],
        'Climbs the masts in lightning storms to cut fouled rigging. Sela Windward of Veyl makes his sails, and he has never once paid on time.', ['veyl/sela', 'sailmaker']),
      P('bryn', 'Bryn Hookhand', 'Trench hunter', 'blade', 'water', 6, 82, 'tough woman with cropped grey hair and a scarred jaw, sealskin coat, an iron whaling hook in place of her left hand',
        ['"Lost the hand to a trench Mythos. Replaced it with a hook. Fishing\u2019s easier now."', '"Leviathan\u2019s Rest is deep enough to hide anything."'],
        'Lost a hand to a deep-trench Mythos and replaced it with a whaling hook. She says she is a better fisher for it.')
    ],
    whitestair: [
      P('abbess', 'Abbess Ingrid White', 'Keeper of the Stair', 'healer', 'light', -1, 0, 'tall serene abbess with silver hair cropped short and clear grey eyes, white wool robes, prayer beads of blue ice',
        ['"A thousand steps. We sweep every one, every morning."', '"Brother Oth of Aerie Hold taught me patience. It took him nine years."'],
        'Leads the monks who sweep the thousand steps of the White Stair. Brother Oth of Aerie Hold was her teacher.', ['aerie/brother_oth', 'teacher']),
      P('haldor', 'Haldor Icecarver', 'Ice sculptor', 'arcane', 'frost', 6, 84, 'big gentle sculptor with a frosted blond beard and blue-tinted fingers, thick fur coat, a chisel and mallet',
        ['"Each statue on the Stair is a monk who climbed it before. I only carve what they left."', '"Ice is patient. So am I."'],
        'Carves the ice statues that line the Stair. He says each one is a monk who climbed it before him.'),
      P('senka', 'Senka Fell', 'Stair-runner', 'scout', 'earth', 6, 84, 'small quick woman with cropped black hair and bright eyes, light grey running clothes, spiked boots',
        ['"A thousand steps up, a thousand down. Before breakfast."', '"I have never once taken the stairs one at a time."'],
        'Runs messages up and down the Stair faster than anyone alive. She has never taken the steps one at a time.'),
      P('bjorn', 'Bjorn Hearth', 'Forge-monk', 'blade', 'fire', 6, 86, 'burly monk with a red beard and a shaved scalp, singed white robes tied up at the waist, a glowing hammer',
        ['"The forge at the top of the Stair has never gone out. Not once."', '"Greta Forgehand in Aerie Hold thinks she\u2019s the better smith. She\u2019s wrong. Mostly."'],
        'Keeps the forge burning at the top of the White Stair. Greta Forgehand of Aerie Hold is his rival, and he is losing.', ['aerie/greta', 'rival']),
      P('yeva', 'Yeva Snowveil', 'Ice scholar', 'shield', 'frost', 6, 88, 'young scholar with white hair in two long braids and pale blue eyes, layered white furs, a notebook rimed with frost',
        ['"The giants under Frostspire are asleep. Almost certainly asleep."', '"Ilsa Frostweaver and I write to each other about the giants. One of them blinked."'],
        'Studies the frozen giants under Frostspire with Ilsa Frostweaver of Aerie Hold. She is sure one of them blinked.', ['aerie/ilsa', 'fellow scholar'])
    ],
    stormwatch: [
      P('marshal', 'Marshal Corvane Steel', 'Commander of Stormwatch', 'shield', 'storm', -1, 0, 'grim old marshal with a steel-grey beard and a lightning scar across his face, storm-blue cloak over battered plate',
        ['"Beyond this camp is the Throne of Storms. Beyond that, nobody knows."', '"Ysolde was my best student. Tell her I said her letters are too short."'],
        'Commands the last camp before the Throne of Storms. Commander Ysolde of the Lantern Guild was his student.', ['veyl/ysolde', 'student']),
      P('zeph', 'Zeph Lightning-Eye', 'Storm hunter', 'blade', 'storm', 6, 88, 'wild-haired man with a white streak through black hair and one glowing blue eye, sparking armor, a crackling spear',
        ['"Struck by lightning three times. Fourth time, I strike back."', '"The storm up here is alive. Don\u2019t let it hear you being afraid."'],
        'Has been struck by lightning three times and kept walking. He says the fourth time, he will strike back.'),
      P('oriana', 'Oriana Starfall', 'Star-glass gatherer', 'arcane', 'light', 6, 90, 'elegant woman with dark skin and white hair full of tiny glittering crystals, starry blue cloak, a satchel of glowing glass',
        ['"After every storm, star-glass falls on the Throne. I gather it before it melts."', '"Ilka Starling in Veyl buys every piece I send. She says it hums."'],
        'Gathers the star-glass that falls on the Throne of Storms. Ilka Starling of Veyl Harbor buys every piece she sends.', ['veyl/ilka', 'buyer']),
      P('wren', 'Wren Tallow', 'Quartermaster', 'healer', 'fire', 6, 88, 'sturdy quartermaster with short auburn hair and freckles, practical brown coat full of pockets, a ledger and a pencil',
        ['"I keep this camp fed, patched and paid. In that order."', '"I have a list of debts going back to the first storm. You\u2019re not on it. Yet."'],
        'Keeps Stormwatch Camp fed, patched and paid. Her ledger of debts goes back to the first storm.'),
      P('kade', 'Kade Nightwing', 'Sky scout', 'scout', 'shadow', 6, 92, 'daring young scout with messy black hair and goggles, dark flight jacket, folded glider wings on his back',
        ['"I fly into the storm wall to map it. The map is mostly the word \u201Cno\u201D."', '"Suri Cloudstep taught me to glide. She says she regrets it daily."'],
        'Flies a glider into the storm wall to map it. Suri Cloudstep of Aerie Hold taught him, and swears she regrets it.', ['aerie/suri', 'teacher'])
    ]
  };
  // travellers: they live on the road and stay two days in each town on their route
  var WANDER = [
    { p: P('mirela', 'Mirela Thistledown', 'Travelling tinker', 'scout', 'earth', 1, 8, 'cheerful middle-aged tinker woman with frizzy grey-brown hair and a patched green coat, pots and tools hanging from her pack',
      ['"Pots, locks and the odd broken heart. I fix all three."', '"I\u2019ll be somewhere else in a day or two. The road gets lonely if I don\u2019t keep it company."'],
      'Fixes pots, locks and the odd broken heart from town to town. Her cart has more drawers than anyone has managed to count.'),
      route: ['veyl', 'hollowfen', 'cinderford', 'highwatch', 'ashkeep', 'saltmere', 'lastlamp', 'miragewell'] },
    { p: P('calloway', 'Calloway Finch', 'Wandering bard', 'healer', 'light', 2, 14, 'handsome bard with a feathered cap over chestnut curls and a sly smile, colorful patched doublet, a lute on his back',
      ['"I sing the old songs in any inn that will have me. And a few that won\u2019t."', '"There\u2019s a verse about fourteen lights coming home. I swear I didn\u2019t write it. Nobody did."'],
      'Sings the old songs about the land in every inn that will have him. Some of the verses, he swears, nobody ever wrote.'),
      route: ['veyl', 'saltmere', 'miragewell', 'ashkeep', 'cinderford', 'hollowfen'] },
    { p: P('orla', 'Sister Orla', 'Pilgrim', 'healer', 'light', 3, 24, 'kind-faced old pilgrim woman with grey hair in a low bun and a sunburned nose, cream robe under a brown hooded shawl with crossed straps, many ribbons tied around one wrist',
      ['"I walk from shrine to shrine and pray for the ones the Gates took."', '"Every ribbon on my wrist is a name. Would you like to hear them?"'],
      'Walks from shrine to shrine praying for the people lost to Gate breaks. She keeps their names on ribbons around her wrist.'),
      route: ['hollowfen', 'highwatch', 'ashkeep', 'lastlamp', 'miragewell', 'saltmere', 'veyl'] },
    { p: P('garran', 'Garran Two-Wheels', 'Caravan driver', 'shield', 'earth', 2, 18, 'big jovial caravan driver with a bushy brown beard and a red nose, dusty leather coat, a coiled whip',
      ['"Lost a wheel in every region. Named the cart after the two I\u2019ve got left."', '"Ore out of Cinderford, salt out of Saltmere, rumors out of everywhere."'],
      'Drives the ore caravan between the badlands and the coast. He has lost a wheel in every region and named his cart after the two he has left.'),
      route: ['cinderford', 'veyl', 'saltmere', 'miragewell', 'highwatch'] },
    { p: P('pellam', 'Pellam Vask', 'Guild courier', 'scout', 'storm', 4, 40, 'lean courier with short sandy hair and a windburned face, Lantern Guild blue coat with a courier sash, a leather dispatch bag',
      ['"Guild dispatches, every hub in the world. I\u2019ve ridden that sky lift more times than I\u2019ve slept in a bed."', '"Nobody reads the dispatches as fast as I carry them."'],
      'Carries Lantern Guild dispatches to every hub in the world, by road, ferry and sky lift.'),
      route: ['veyl', 'highwatch', 'lastlamp', 'cindral', 'mangrove', 'whaleroad', 'aerie', 'whitestair', 'stormwatch'] },
    { p: P('ysmay', 'Ysmay Hollowell', 'Rift scholar', 'arcane', 'shadow', 3, 30, 'bookish young woman with a messy black bun stuck through with pencils and ink on her nose, long purple coat, an overstuffed notebook',
      ['"I study Gates the way other people study birds. Closely, and from behind a rock."', '"Wherever a Gate breaks, I turn up a day later. People have started to find that suspicious."'],
      'Studies Gates the way other people study birds. Wherever a Gate breaks, she turns up a day later with a notebook.'),
      route: ['veyl', 'ashkeep', 'lastlamp', 'hollowfen', 'saltmere'], chase: true }
  ];
  // backgrounds for the folk who were already here
  var BIOS = {
    'veyl/wyll': 'Has drilled three generations of Guild recruits. He says he can tell a hunter\u2019s future from how they tie their boots.',
    'veyl/hesper': 'Keeps the Guild roll and the lanterns of the hall. She lit her first lantern at seven, and lit one for little Eda Morrow of the Last Lamp too.',
    'veyl/draven': 'Rose from recruit to officer in five years, faster than anyone. Some say he wants the Grandmaster\u2019s chair. He trained Vesper Thorne of Ashkeep.',
    'veyl/ysolde': 'Commands the Guild\u2019s hunters in the field. She trained under Marshal Corvane at Stormwatch Camp and still writes to him.',
    'veyl/aldric': 'Has led the Lantern Guild for forty winters and buried more friends than he can count. He is looking for someone to hand the lantern to.',
    'veyl/brannoc': 'Works the Veyl docks. He grew up in Hollowfen with his cousin Fen and left for the harbor at fifteen.',
    'veyl/lysa': 'Copies every Gate report that comes through the harbor. Her uncle Ossian blows glass in Cinderford and makes her spectacles.',
    'veyl/corvin': 'Smuggled salvage along the coast for twenty years. These days he buys wreck finds from Liesl Brack in Saltmere, honestly, mostly.',
    'veyl/netta': 'Mends nets on the harbor wall and patches up hunters on the side. She has more or less adopted Tamsin the lamplighter.',
    'veyl/hask': 'Strikes iron for Dorran the smith. He wants to hit things that hit back.',
    'veyl/ouma': 'Has run the sick ward for longer than anyone remembers. She trained Gisa Tenn, the mine medic in Cinderford.',
    'veyl/tamsin': 'Lights every lamp on the harbor road at dusk. She has no family, and Netta Brine is the closest thing she has to a mother.',
    'veyl/sela': 'Makes sails for half the ships in Veyl, and for Kerrick Gale in Whaleroad, who never pays on time.',
    'veyl/kestra': 'Retired after thirty-one duels. She won\u2019t talk about the last one. Her old rival Nadia Saltwind of Mirage Well talks about it constantly.',
    'veyl/senna': 'Brings ice down from the north, sealed with frost runes she learned from her mother.',
    'veyl/gideon': 'Sergeant of the harbor watch. Half his watchmen want to join the Guild now, and he blames you.',
    'veyl/thane': 'Lost his arm in the first Gate break forty years ago. He and Stig Halberd of Highwatch still argue by letter about that day.',
    'veyl/nyx': 'A bounty tracker who has never lost a mark. She says monsters are easier than people, because they don\u2019t lie.',
    'veyl/ilka': 'Watches the zodiac from the harbor tower. Oriana Starfall at Stormwatch Camp sends her star-glass.',
    'veyl/roan': 'A wandering knight bound by an old oath to serve only a Guild Master, in person.',
    'cindral/marrow': 'Harbormaster of Port Cindral for twenty years. The isles drift, so she redraws her charts every week.',
    'cindral/koa': 'Dives for pearls in the coral. He has been into the Coral Labyrinth twice and come out once with more than he took in.',
    'cindral/tilde': 'The healer of the isles. She heals with salt water, patience and a jellyfish lantern.',
    'cindral/rook2': 'Sailed with the pirate queen Ashmaw. His son Kaleb hunts the Wraith Mangroves, though neither will admit to the other.',
    'cindral/sable': 'A tidecaller who can turn a storm with a song. She learned on the reefs, from someone she won\u2019t name.',
    'cindral/bodo': 'Has caught every kind of fish in the isles and been bitten by most of them.',
    'cindral/vey': 'Makes a lantern for every soul lost at sea. She taught Nell Wick of Mangrove Hollow the craft.',
    'cindral/grell2': 'Has watched the isles drift for two hundred years. Nobody is quite sure what he is.',
    'aerie/halvard': 'Keeper of Aerie Hold, the highest town in the world. He has never been afraid of heights, only of falling.',
    'aerie/suri': 'Delivers letters between the peaks by glider. She taught Kade Nightwing of Stormwatch to fly and regrets it daily.',
    'aerie/brother_oth': 'The last monk of Cloudstep Monastery. He taught Abbess Ingrid of the White Stair everything she knows about patience.',
    'aerie/greta': 'Forges with mountain fire and star-iron. Bjorn Hearth of the White Stair thinks he is the better smith.',
    'aerie/ilsa': 'Reads the future in ice. She and Yeva Snowveil study the sleeping giants under Frostspire.',
    'aerie/pim': 'Knows every goat path on the mountain. Arlo Peak of Highwatch is Pim\u2019s big cousin.',
    'aerie/olvar': 'A cartographer whose maps of the Skyreach are less wrong than anyone else\u2019s.',
    'aerie/kaida': 'A storm knight born in a lightning strike. She will serve only a Guild Master.'
  };
  // townsfolk who visit someone on certain weekdays (0 = Sunday)
  var VISITS = [
    { at: 'veyl/lysa', to: 'cinderford', days: [6], why: 'Lysa visits her uncle Ossian in Cinderford on Saturdays.' },
    { at: 'veyl/corvin', to: 'saltmere', days: [2, 3], why: 'Corvin goes down to Saltmere midweek to buy salvage from Liesl.' },
    { at: 'veyl/brannoc', to: 'hollowfen', days: [0], why: 'Brannoc goes home to Hollowfen on Sundays to see his cousin Fen.' },
    { at: 'veyl/kestra', to: 'miragewell', days: [4], why: 'Kestra travels to Mirage Well on Thursdays. Nadia says it is to lose to her.' },
    { at: 'cinderford/gisa', to: 'veyl', days: [3], why: 'Gisa comes to Veyl on Wednesdays for herbs from Grandmother Ouma.' },
    { at: 'highwatch/arlo', to: 'aerie', days: [1], why: 'Arlo drives goats up to his cousin Pim in Aerie Hold on Mondays.' },
    { at: 'miragewell/kofi', to: 'cinderford', days: [5], why: 'Kofi goes to Cinderford on Fridays to buy glass from Ossian.' },
    { at: 'aerie/greta', to: 'whitestair', days: [2], why: 'Greta goes to the White Stair on Tuesdays to prove a point to Bjorn.' }
  ];

  // ----- install the new folk -----
  Object.keys(FOLK).forEach(function (tid) { if (TOWNS[tid] && !TOWNS[tid].people.length) TOWNS[tid].people = FOLK[tid]; });
  WANDER.forEach(function (w) { var home = w.route[0]; w.p.wander = w.route; w.p.chase = !!w.chase; if (TOWNS[home] && !E.townPerson(home, w.p.id)) TOWNS[home].people.push(w.p); });
  Object.keys(TOWNS).forEach(function (tid) { TOWNS[tid].people.forEach(function (p) { p.home = tid; if (!p.bio && BIOS[tid + '/' + p.id]) p.bio = BIOS[tid + '/' + p.id]; }); });
  var VISIT = {}; VISITS.forEach(function (v) { VISIT[v.at] = v; });

  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function dayNum() { var k = E.dayKey().split('-'); return Math.floor(Date.UTC(+k[0], +k[1] - 1, +k[2]) / 86400000); }
  function weekday() { return (dayNum() + 4) % 7; } // 1970-01-01 was a Thursday
  function townOpen(s, tid) { var t = TOWNS[tid]; return !!t && (!E.landOpen || E.landOpen(s, t.land || 0)); }
  function hubOf(rid) { var d = E.worldRegionDef ? E.worldRegionDef(+rid) : null; return d && d.hub; }
  function breaks(s) { return (s.world && s.world.breaks) || {}; }
  /** Where someone is today, and why, if they are away from home. */
  function whereIs(s, p) {
    var home = p.home, key = home + '/' + p.id, br = breaks(s);
    // a dungeon break drives one villager from its hub to Veyl Harbor until it is over
    var fled = null;
    Object.keys(br).forEach(function (rid) { var hub = hubOf(rid); if (hub && hub === home && hub !== 'veyl' && refugeeOf(hub) === p.id) fled = rid; });
    if (fled) return { town: 'veyl', why: 'fled', rid: +fled };
    if (p.wander) {
      if (p.chase) { var bk = Object.keys(br).map(hubOf).filter(function (h) { return h && townOpen(s, h); })[0]; if (bk) return { town: bk, why: 'chase' }; }
      var route = p.wander.filter(function (t) { return townOpen(s, t); });
      if (!route.length) return { town: home };
      var i = Math.floor(dayNum() / 2 + hash(p.id) % route.length) % route.length;
      return { town: route[i], why: 'road', next: route[(i + 1) % route.length] };
    }
    var v = VISIT[key];
    if (v && v.days.indexOf(weekday()) >= 0 && townOpen(s, v.to)) return { town: v.to, why: 'visit', text: v.why };
    return { town: home };
  }
  function refugeeOf(hub) { var t = TOWNS[hub]; if (!t) return null; var c = t.people.filter(function (p) { return p.rank >= 0 && !p.wander; }); return c.length ? c[c.length - 1].id : null; }
  function townOf(s, home, id) { var p = E.townPerson(home, id); return p ? whereIs(s, p).town : home; }
  /** Everyone who is in this town today: the folk who live here and are home, and visitors from elsewhere. */
  function townPeople(s, tid) {
    var out = [];
    Object.keys(TOWNS).forEach(function (k) { TOWNS[k].people.forEach(function (p) { if (whereIs(s, p).town === tid) out.push(p); }); });
    // home folk first, in their usual order, then visitors
    return out.filter(function (p) { return p.home === tid; }).concat(out.filter(function (p) { return p.home !== tid; }));
  }
  function townName(tid) { return TOWNS[tid] ? TOWNS[tid].name : tid; }
  /** A few words about someone for their card: background, where they live and why they are here. */
  function personNote(s, home, id) {
    var p = E.townPerson(home, id); if (!p) return null;
    var w = whereIs(s, p), out = { bio: p.bio || '', home: home, homeName: townName(home), here: w.town, hereName: townName(w.town), away: w.town !== home, why: w.why || null };
    if (w.why === 'fled') out.line = 'Fled ' + townName(home) + ' when a Gate broke in ' + (E.worldRegionDef(w.rid) || {}).name + '. Staying in ' + townName(w.town) + ' until it is safe to go home.';
    else if (w.why === 'road') out.line = 'On the road. In ' + townName(w.town) + ' for now, ' + townName(w.next) + ' next.';
    else if (w.why === 'chase') out.line = 'Came to ' + townName(w.town) + ' to study the dungeon break.';
    else if (w.why === 'visit') out.line = w.text;
    if (p.kin) { var kp = E.townPerson(p.kin[0].split('/')[0], p.kin[0].split('/')[1]); if (kp) out.kin = { name: kp.name, rel: p.kin[1], town: townName(kp.home) }; }
    return out;
  }
  // what people say depends on what is happening around them
  var talk0 = E.townTalk;
  E.townTalk = function (s, town, id) {
    var r = talk0.apply(this, arguments); if (!r || !r.ok) return r;
    var p = r.person, w = whereIs(s, p), br = breaks(s), h = hash(E.dayKey() + town + id) % 4;
    var reg = E.worldRegionDef && TOWNS[p.home] ? E.worldRegionDef(TOWNS[p.home].region) : null;
    if (w.why === 'fled') r.line = '"I left ' + townName(p.home) + ' with what I could carry when the Gate broke. Drive those things back, and I\u2019ll go home."';
    else if (w.why === 'chase') r.line = '"A real dungeon break! Do you know how rare these are? Please don\u2019t tell me to leave. Please do go and stop it, though."';
    else if (w.why === 'visit' && h < 2) r.line = '"Only here for the day. ' + w.text.replace(/^[A-Z][a-z]+ /, 'I ').replace(/ his | her /, ' my ').replace(/^I goes/, 'I go').replace(/^I comes/, 'I come').replace(/^I visits/, 'I visit').replace(/^I travels/, 'I travel').replace(/^I drives/, 'I drive') + '"';
    else if (reg && br[reg.id] && !r.rumor && h < 3) r.line = '"Creatures from the broken Gate are loose all over ' + reg.name + '. We keep the doors barred at night now."';
    else if (!r.rumor && h === 1 && E.raidInfo && !E.raidInfo(s).locked && (hash(E.dayKey() + id) % 5) === 0) r.line = ['"Ilka at the harbor tower says another star came down. Twelve went missing the night the sky split."', '"My grandmother called them the Watchers. Said they held the sky shut. Somebody let go."', '"Saw a light fall past the cliffs last night. Not a Gate. Brighter. It looked like it was looking for someone."'][hash(id) % 3];
    else if (reg && reg.legend && s.allies && s.allies[reg.legend] && !r.rumor && h === 0) r.line = '"Word is you found the great Mythos of ' + reg.name + '. The old folk say the land feels lighter."';
    r.where = w;
    return r;
  };
  E.FOLK_WANDER = WANDER.map(function (w) { return w.p.id; });
  E.townPeople = townPeople; E.townOf = townOf; E.townWhere = function (s, home, id) { var p = E.townPerson(home, id); return p ? whereIs(s, p) : null; };
  E.personNote = personNote; E.townRefugee = refugeeOf;
  return E;
});
