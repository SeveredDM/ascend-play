/* v4.9 / v5.0 new lands: The Shattered Isles and The Skyreach. Each land has its own map (map2.js, map3.js), six Gates,
   a small town and 60 spirit lines found only there. A land opens once every Gate of the land before it is cleared.
   Installs like the other modules, after engine.js and before world.js. Original content for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i;
  // [id, element, role, rarity, [three form names], [three icons], blurb]
  var ISLES = [
    ['reefpup', 'water', 'Striker', 'common', ['Ruko', 'Rukonai', 'Rukonaren'], ['sitting-dog', 'hound', 'jumping-dog'], 'A sea-dog that rides the foam in after every storm.'],
    ['shellsnap', 'water', 'Tank', 'common', ['Kalu', 'Kalumo', 'Kalumoros'], ['crab', 'crab', 'crab'], 'Its shell is grown from a hundred drowned anchors.'],
    ['tidepip', 'water', 'Healer', 'common', ['Pilu', 'Piluna', 'Pilunaia'], ['fairy', 'fairy', 'angel-wings'], 'Leaves a cool mist on every wound it passes.'],
    ['inkling', 'water', 'Trickster', 'common', ['Mokki', 'Mokkiru', 'Mokkiruva'], ['squid', 'octopus', 'giant-squid'], 'Paints the water black and vanishes into it.'],
    ['sealark', 'water', 'Caster', 'common', ['Wela', 'Welanu', 'Welanoa'], ['swan', 'swan-breeze', 'eagle-head'], 'It sings the tide in and the tide out.'],
    ['pearlseal', 'water', 'Guardian', 'common', ['Mopo', 'Mopelo', 'Mopelonu'], ['seated-mouse', 'walrus-head', 'walrus-head'], 'It guards a pearl it found as a pup and never lets go.'],
    ['eelwhip', 'water', 'Assassin', 'rare', ['Wiro', 'Wiroku', 'Wirokuan'], ['snake', 'rattlesnake', 'sea-serpent'], 'Strikes from the undertow and is gone before the splash.'],
    ['coraldrake', 'water', 'Brawler', 'rare', ['Rakoa', 'Korrilyn', 'Rakonuira'], ['dragon-head', 'spiked-dragon-head', 'sea-dragon'], 'Coral grows on its scales as it ages, harder than iron.'],
    ['kelpie', 'water', 'Caster', 'rare', ['Marro', 'Marrona', 'Marrokai'], ['horse-head', 'horse-head', 'unicorn'], 'A horse of seaweed and foam that runs on the waves.'],
    ['mantaglide', 'water', 'Striker', 'rare', ['Malo', 'Malohai', 'Malohaku'], ['manta-ray', 'manta-ray', 'manta-ray'], 'Glides under ships at night, lit by its own glowing spots.'],
    ['triton', 'water', 'Guardian', 'epic', ['Tavu', 'Tavumar', 'Tavumarei'], ['triton-head', 'triton-head', 'triton-head'], 'The last guard of a city that sank before the Gates opened.'],
    ['krakenite', 'water', 'Brawler', 'epic', ['Okoa', 'Okoaru', 'Okoarunei'], ['kraken-tentacle', 'tentacles-skull', 'kraken-tentacle'], 'One arm of something far too big to see all at once.'],
    ['seahorse', 'water', 'Healer', 'rare', ['Selun', 'Selundar', 'Selundrine'], ['seahorse', 'seahorse', 'seahorse'], 'Carries lost swimmers back to shore on its back.'],
    ['turtlemoss', 'water', 'Tank', 'common', ['Tuma', 'Tumavai', 'Tumavaiko'], ['turtle', 'sea-turtle', 'turtle-shell'], 'A whole little island grows on the shell of the oldest ones.'],
    ['stormgull', 'storm', 'Striker', 'common', ['Kawi', 'Kawiro', 'Kawirokai'], ['crow-dive', 'hawk-emblem', 'eagle-emblem'], 'Dives into lightning for the fun of it.'],
    ['voltfish', 'storm', 'Caster', 'common', ['Zappu', 'Zappuel', 'Zappuelan'], ['jellyfish', 'snake', 'sea-serpent'], 'Lights up the shallows when it is scared.'],
    ['sparkcrab', 'storm', 'Guardian', 'common', ['Krizzi', 'Krizzaro', 'Krizzaroth'], ['crab', 'crab', 'scorpion'], 'Its claws crackle with every snap.'],
    ['gustling', 'storm', 'Trickster', 'common', ['Whiru', 'Whirupa', 'Whirupazhin'], ['imp', 'imp-laugh', 'fire-silhouette'], 'Steals hats, sails and the occasional sailor.'],
    ['thunderape', 'storm', 'Brawler', 'rare', ['Bomu', 'Bomurak', 'Bomurakai'], ['gorilla', 'gorilla', 'gorilla'], 'Drums its chest and the clouds answer.'],
    ['jolthare', 'storm', 'Assassin', 'common', ['Jilu', 'Jiluka', 'Jilukari'], ['rabbit', 'rabbit', 'rabbit'], 'Too fast to see, and it leaves a smell of burnt air.'],
    ['skyrayeel', 'storm', 'Striker', 'rare', ['Raiwa', 'Raiwanu', 'Raiwanuvel'], ['manta-ray', 'bat-wing', 'manta-ray'], 'Flies out of the sea when the storm is at its worst.'],
    ['tempestwyrm', 'storm', 'Caster', 'epic', ['Vaitu', 'Vaituran', 'Vaituranei'], ['wyvern', 'dragon-breath', 'double-dragon'], 'Every hurricane has one sleeping in its eye.'],
    ['cinderkey', 'fire', 'Striker', 'common', ['Kekko', 'Kekkaro', 'Kekkarono'], ['salamander', 'lizardman', 'salamander'], 'Basks on cooling lava like it is a warm beach.'],
    ['flamecrab', 'fire', 'Tank', 'common', ['Kuho', 'Kuhomo', 'Kuhomoka'], ['crab', 'crab', 'turtle-shell'], 'Lives in a seashell it keeps glowing hot.'],
    ['pyrekoi', 'fire', 'Healer', 'common', ['Nuri', 'Nurika', 'Nurikaia'], ['manta-ray', 'seahorse', 'fire-tail'], 'Swims up waterfalls of molten rock.'],
    ['ashparrot', 'fire', 'Trickster', 'common', ['Rawi', 'Rawikau', 'Rawikauni'], ['parrot-head', 'parrot-head', 'parrot-head'], 'Repeats every curse a pirate ever shouted, in fire.'],
    ['magmaboar', 'fire', 'Brawler', 'rare', ['Bakka', 'Bakkaru', 'Bakkaruma'], ['boar', 'boar', 'mammoth'], 'Digs its burrow in still-warm lava tubes.'],
    ['brandfox', 'fire', 'Assassin', 'rare', ['Kova', 'Kovaro', 'Kovaroka'], ['fox-head', 'fox', 'fox-tail'], 'Its tail leaves a trail of sparks that never quite go out.'],
    ['solflare', 'fire', 'Caster', 'epic', ['Lahi', 'Lahiko', 'Lahikona'], ['fluffy-flame', 'flame-spin', 'sun'], 'A sliver of the sun that fell into the sea and did not go out.'],
    ['geyserback', 'fire', 'Guardian', 'rare', ['Huvu', 'Huvuto', 'Huvutoka'], ['turtle', 'turtle-shell', 'turtle-shell'], 'Hot springs bubble up wherever it naps.'],
    ['coralgolem', 'earth', 'Tank', 'common', ['Kolu', 'Koluku', 'Kolukuma'], ['rock-golem', 'golem-head', 'rock-golem'], 'A heap of reef stone that wanted to walk.'],
    ['sandmole', 'earth', 'Trickster', 'common', ['Pokka', 'Pokkeli', 'Pokkelina'], ['mole', 'mole', 'mole'], 'Tunnels under beaches and pops up behind you.'],
    ['shellbison', 'earth', 'Brawler', 'common', ['Mukka', 'Mukkaro', 'Mukkaroka'], ['bison', 'bull', 'charging-bull'], 'Charges across sandbars at low tide.'],
    ['amberbee', 'earth', 'Healer', 'common', ['Zumi', 'Zumehi', 'Zumehiana'], ['bee', 'beehive', 'wasp-sting'], 'Its honey sets into healing amber.'],
    ['basaltram', 'earth', 'Striker', 'rare', ['Pakko', 'Pakkora', 'Pakkorani'], ['goat', 'ram', 'ram-profile'], 'Climbs sea cliffs no other creature can.'],
    ['rockcrab', 'earth', 'Guardian', 'rare', ['Klakko', 'Klakkuma', 'Klakkumora'], ['crab', 'crab', 'crab'], 'Looks exactly like a rock, right up until it moves.'],
    ['geodemoth', 'earth', 'Caster', 'rare', ['Faru', 'Faruri', 'Farurina'], ['butterfly', 'butterfly-flower', 'butterfly'], 'Its wings are thin slices of geode that sing in the wind.'],
    ['isleguard', 'earth', 'Tank', 'epic', ['Totu', 'Toturo', 'Toturona'], ['stone-tower', 'guarded-tower', 'castle'], 'The islanders carved it to stand watch. One day it opened its eyes.'],
    ['mangrovewisp', 'shadow', 'Trickster', 'common', ['Glummi', 'Glummul', 'Glummulis'], ['floating-ghost', 'ghost', 'ghost-ally'], 'A light in the mangroves that leads you the wrong way.'],
    ['gloomcrab', 'shadow', 'Tank', 'common', ['Krabbon', 'Grakkul', 'Grakkulyr'], ['crab', 'scorpion', 'crab'], 'Only comes out on moonless nights.'],
    ['bilgerat', 'shadow', 'Assassin', 'common', ['Bilzo', 'Bilzan', 'Bilzanis'], ['rat', 'rat', 'rat'], 'Every shipwreck has one, and it always survives.'],
    ['wraithgull', 'shadow', 'Striker', 'common', ['Larri', 'Larrar', 'Larrarum'], ['raven', 'crow-dive', 'vulture'], 'Its cry means a ship will not come home.'],
    ['deepangler', 'shadow', 'Caster', 'rare', ['Lurri', 'Lurran', 'Lurranesh'], ['jellyfish', 'octopus', 'tentacles-skull'], 'The light on its head is the last thing many fish see.'],
    ['drownedknight', 'shadow', 'Guardian', 'rare', ['Drunno', 'Drunnesk', 'Drunneskyr'], ['black-knight-helm', 'black-knight-helm', 'skeleton'], 'Still keeps the oath he swore to a ship long sunk.'],
    ['nightray', 'shadow', 'Assassin', 'rare', ['Rokka', 'Rokkir', 'Rokkirion'], ['manta-ray', 'bat-wing', 'manta-ray'], 'A ray of pure darkness that swims through the air at night.'],
    ['siren', 'shadow', 'Caster', 'epic', ['Lorvi', 'Lorvan', 'Lorvaneth'], ['medusa-head', 'witch-face', 'medusa-head'], 'Her song can pull a ship onto the rocks, or a hunter out of despair.'],
    ['lumenjelly', 'light', 'Healer', 'common', ['Medzi', 'Medzath', 'Medzathyr'], ['jellyfish', 'jellyfish', 'jellyfish'], 'Drifts in glowing clouds that heal what they touch.'],
    ['dawnpelican', 'light', 'Guardian', 'common', ['Kropi', 'Kropesk', 'Kropeskesh'], ['swan', 'swan', 'swan-breeze'], 'Carries lost things home in its golden beak.'],
    ['glintfish', 'light', 'Striker', 'common', ['Barro', 'Barrarn', 'Barrarnok'], ['seahorse', 'sea-serpent', 'sea-dragon'], 'Flashes like a mirror as it strikes.'],
    ['pearlunicorn', 'light', 'Caster', 'rare', ['Unna', 'Unnek', 'Unnekane'], ['unicorn', 'unicorn', 'pegasus'], 'Walks on the water when the moon is full.'],
    ['beaconowl', 'light', 'Trickster', 'rare', ['Fyrri', 'Fyrran', 'Fyrranion'], ['owl', 'barn-owl', 'owl'], 'Nests in lighthouses and keeps their flames burning.'],
    ['halocrab', 'light', 'Tank', 'common', ['Pazzo', 'Pazzesk', 'Pazzeskum'], ['crab', 'gold-scarab', 'crab'], 'Its shell shines so bright that darkness backs away.'],
    ['seraphray', 'light', 'Healer', 'epic', ['Serri', 'Serrarn', 'Serrarnyr'], ['manta-ray', 'angel-wings', 'angel-outfit'], 'Six glowing wings, and a song that heals the sea.'],
    ['icebergbear', 'frost', 'Tank', 'common', ['Bjorri', 'Bjorrath', 'Bjorrathok'], ['polar-bear', 'polar-bear', 'polar-bear'], 'Rides icebergs south and swims home when they melt.'],
    ['rimeotter', 'frost', 'Trickster', 'common', ['Lontri', 'Lontrund', 'Lontrundum'], ['seated-mouse', 'hedgehog', 'seated-mouse'], 'Juggles ice cubes. Badly. On purpose.'],
    ['snowcrab', 'frost', 'Guardian', 'common', ['Krappi', 'Krappek', 'Krappekion'], ['crab', 'crab', 'crab'], 'It freezes the sand around its burrow solid.'],
    ['glacierwhale', 'frost', 'Brawler', 'epic', ['Orkko', 'Orkkan', 'Orkkanion'], ['walrus-head', 'sea-dragon', 'kraken-tentacle'], 'Breaks pack ice with a single breach.'],
    ['frostnarwhal', 'frost', 'Striker', 'rare', ['Nalvi', 'Nalval', 'Nalvalis'], ['seahorse', 'unicorn', 'sea-serpent'], 'Its horn is a spear of ice that never melts.'],
    ['icepuffin', 'frost', 'Healer', 'rare', ['Papli', 'Paplesk', 'Papleskax'], ['penguin', 'penguin', 'penguin'], 'Waddles into the cold so others can stay warm.'],
    ['soleviathan', 'water', 'Legend', 'legendary', ['Ulvashar, Brine Fry', 'Ulvashar, Sunken Leviathan', 'Ulvashar, Lord of the Shattered Sea'], ['sea-serpent', 'sea-dragon', 'kraken-tentacle'], 'When it turns over in its sleep, new islands rise.'],
    ['stormroc', 'storm', 'Legend', 'legendary', ['Kaskarr, Squall Chick', 'Kaskarr, Tempest Roc', 'Kaskarr, Wings of the Endless Storm'], ['eagle-head', 'eagle-emblem', 'griffin-symbol'], 'A bird so large its wingbeats are the thunder.'],
    ['drownedqueen', 'shadow', 'Legend', 'legendary', ['Velunna, Tide Princess', 'Velunna, Mangrove Queen', 'Velunna, Queen Under the Tide'], ['witch-face', 'medusa-head', 'tentacles-skull'], 'Ruled a kingdom that the sea took. She means to take it back.']
  ];
  var SKY = [
    ['zephyrkit', 'storm', 'Striker', 'common', ['Fela', 'Felari', 'Felarion'], ['cat', 'lynx-head', 'saber-toothed-cat-head'], 'Rides the updrafts from peak to peak.'],
    ['cloudram', 'storm', 'Tank', 'common', ['Nefi', 'Ramzar', 'Ramzarok'], ['ram', 'ram-profile', 'ram'], 'Its wool is made of thunderclouds.'],
    ['sparkmoth', 'storm', 'Healer', 'common', ['Fyli', 'Fylira', 'Fyliraun'], ['butterfly', 'butterfly-warning', 'butterfly'], 'Its wing dust stings first and soothes after.'],
    ['galeimp', 'storm', 'Trickster', 'common', ['Skivi', 'Skivaro', 'Skivarel'], ['imp', 'imp-laugh', 'imp'], 'Unties every knot it finds, for fun.'],
    ['thunderhawk', 'storm', 'Assassin', 'rare', ['Thrako', 'Thrakori', 'Thrakoridon'], ['hawk-emblem', 'eagle-head', 'eagle-emblem'], 'Strikes like lightning and leaves the same scorch mark.'],
    ['boltgriffin', 'storm', 'Brawler', 'rare', ['Grivo', 'Grivorn', 'Grivornis'], ['griffin-symbol', 'griffin-shield', 'griffin-symbol'], 'Half eagle, half lion, all storm.'],
    ['cumulus', 'storm', 'Guardian', 'common', ['Nimbel', 'Nimbelor', 'Nimbelorach'], ['floating-ghost', 'ghost', 'ghost-ally'], 'A small cloud that follows you home and rains on your enemies.'],
    ['windserpent', 'storm', 'Caster', 'rare', ['Siffa', 'Siffaro', 'Siffarion'], ['snake', 'sea-serpent', 'dragon-spiral'], 'Swims through the sky the way a fish swims through water.'],
    ['ionwolf', 'storm', 'Striker', 'common', ['Kveli', 'Kvelan', 'Kvelaran'], ['wolf-head', 'wolf-howl', 'direwolf'], 'Its howl makes your hair stand on end.'],
    ['stormdrake', 'storm', 'Caster', 'epic', ['Valdi', 'Valdrak', 'Valdrakis'], ['wyvern', 'dragon-head', 'dragon-breath'], 'Nests on the highest peak, inside the cloud that never leaves it.'],
    ['sunlark', 'light', 'Healer', 'common', ['Lirri', 'Lirrala', 'Lirralis'], ['hummingbird', 'swan', 'angel-wings'], 'Sings the sun up over the peaks every morning.'],
    ['halostag', 'light', 'Guardian', 'common', ['Hjori', 'Hjoran', 'Hjoranar'], ['deer', 'stag-head', 'stag-head'], 'Its antlers glow like a crown at dawn.'],
    ['glimmerfox', 'light', 'Trickster', 'common', ['Priski', 'Priskan', 'Priskarel'], ['fox', 'fox-head', 'fox-tail'], 'Bends light so you see it where it is not.'],
    ['radiantlion', 'light', 'Brawler', 'rare', ['Taigo', 'Leiroran', 'Leirorvane'], ['lion', 'lion', 'lion'], 'Its roar sounds like a temple bell.'],
    ['cherub', 'light', 'Caster', 'rare', ['Elio', 'Eliodan', 'Eliodanthe'], ['fairy', 'angel-wings', 'angel-outfit'], 'A little winged light that sat too long on an altar and woke up.'],
    ['solgolem', 'light', 'Tank', 'common', ['Ostro', 'Ostrovan', 'Ostrovanar'], ['rock-golem', 'golem-head', 'robot-golem'], 'Stores sunlight all day and glows warm all night.'],
    ['prismowl', 'light', 'Striker', 'common', ['Hukka', 'Hukkaris', 'Hukkarisse'], ['owl', 'barn-owl', 'owl'], 'Its stare splits into a hundred colored beams.'],
    ['lightpegasus', 'light', 'Assassin', 'rare', ['Alavi', 'Halvarion', 'Alavielle'], ['horse-head', 'pegasus', 'pegasus'], 'Faster than its own shadow.'],
    ['sunpriest', 'light', 'Healer', 'epic', ['Teomi', 'Teomar', 'Teomaron'], ['sun-priest', 'monk-face', 'sun-priest'], 'A Mythos of a priest who climbed too close to the sun and stayed there.'],
    ['solarbeetle', 'light', 'Guardian', 'rare', ['Tsani', 'Tsanor', 'Tsanoreth'], ['scarab-beetle', 'gold-scarab', 'gold-scarab'], 'Rolls the morning sun across the peaks.'],
    ['snowhare', 'frost', 'Trickster', 'common', ['Firri', 'Firrel', 'Firrelix'], ['rabbit', 'rabbit', 'rabbit'], 'Vanishes into any snowbank.'],
    ['icicleimp', 'frost', 'Striker', 'common', ['Klinni', 'Klinnaro', 'Klinnagast'], ['imp', 'imp-laugh', 'ice-golem'], 'Drops icicles on travelers and laughs about it.'],
    ['yeti', 'frost', 'Brawler', 'rare', ['Yeti Cub', 'Yeti', 'Yeti Chieftain'], ['gorilla', 'gorilla', 'gorilla'], 'Shy, enormous, and very protective of its cave.'],
    ['frostmoth', 'frost', 'Healer', 'common', ['Rimi', 'Rimiel', 'Rimielle'], ['butterfly', 'butterfly-flower', 'butterfly'], 'Where it lands, frostbite heals.'],
    ['glacierowl', 'frost', 'Caster', 'common', ['Uglo', 'Uglavi', 'Uglavinn'], ['owl', 'barn-owl', 'owl'], 'Reads the future in the cracks of glaciers.'],
    ['iceram', 'frost', 'Tank', 'common', ['Kuldo', 'Kuldar', 'Kuldaros'], ['goat', 'ram', 'ram-profile'], 'Butts its head against glaciers to break off chunks for its young.'],
    ['snowleopard', 'frost', 'Assassin', 'rare', ['Irvo', 'Irvalen', 'Irvalenne'], ['saber-toothed-cat-head', 'lynx-head', 'tiger-head'], 'You never see it. You only see its tracks.'],
    ['frostgiant', 'frost', 'Guardian', 'epic', ['Jarro', 'Jarrund', 'Jarrundar'], ['cyclops', 'troll', 'ogre'], 'Sleeps under the glacier and wakes once a century, hungry.'],
    ['icewyvern', 'frost', 'Striker', 'rare', ['Frisa', 'Frisarn', 'Frisarnos'], ['wyvern', 'wyvern', 'spiked-dragon-head'], 'Breathes a wind that freezes the air solid.'],
    ['crystalgoat', 'earth', 'Striker', 'common', ['Lustri', 'Lustrak', 'Lustrakoth'], ['goat', 'goat', 'ram'], 'Grows gemstones in its horns.'],
    ['cliffgolem', 'earth', 'Tank', 'common', ['Klippo', 'Klippar', 'Klipparund'], ['rock-golem', 'golem-head', 'rock-golem'], 'A piece of the mountain that got up to look around.'],
    ['oreworm', 'earth', 'Brawler', 'common', ['Erzo', 'Erzolin', 'Erzolinth'], ['snake', 'sea-serpent', 'dragon-spiral'], 'Eats rock and leaves tunnels lined with iron.'],
    ['gemmole', 'earth', 'Trickster', 'common', ['Jemmi', 'Jemmaro', 'Jemmarund'], ['mole', 'mole', 'mole'], 'Hoards anything that sparkles.'],
    ['quartzbear', 'earth', 'Guardian', 'rare', ['Medvo', 'Medvoran', 'Medvorund'], ['polar-bear', 'polar-bear', 'polar-bear'], 'Its fur turns to crystal as it gets older.'],
    ['mountaingiant', 'earth', 'Brawler', 'epic', ['Bergo', 'Bergrund', 'Bergrundal'], ['troll', 'ogre', 'cyclops'], 'Some of the peaks are just giants who sat down to rest.'],
    ['amberstag', 'earth', 'Healer', 'rare', ['Ambro', 'Ambrel', 'Ambrelor'], ['deer', 'stag-head', 'stag-head'], 'Its antlers drip tree amber that seals wounds.'],
    ['geodecrab', 'earth', 'Tank', 'common', ['Aggi', 'Aggaron', 'Aggaronth'], ['crab', 'crab', 'crab'], 'Cracks open to show purple crystal inside.'],
    ['ravinehawk', 'earth', 'Assassin', 'rare', ['Kanyo', 'Kanyorr', 'Kanyorrak'], ['hawk-emblem', 'eagle-head', 'vulture'], 'Dives from the cliffs at prey far below.'],
    ['forgefinch', 'fire', 'Healer', 'common', ['Smeddi', 'Smedko', 'Smedkonox'], ['hummingbird', 'parrot-head', 'fire-tail'], 'Nests in the chimneys of mountain forges.'],
    ['peakdrake', 'fire', 'Striker', 'common', ['Spirri', 'Spirrak', 'Spirrakor'], ['dragon-head', 'spiked-dragon-head', 'dragon-breath'], 'Sunbathes on the hot rocks near the volcano rim.'],
    ['lavagoat', 'fire', 'Brawler', 'common', ['Kapri', 'Kaprun', 'Kaprunor'], ['goat', 'ram', 'ram-profile'], 'Leaps across lava rivers without singeing a hair.'],
    ['emberowl', 'fire', 'Caster', 'rare', ['Uhri', 'Uhrrol', 'Uhrrolan'], ['owl', 'barn-owl', 'owl'], 'Its eyes are two coals that never cool.'],
    ['ashgriffin', 'fire', 'Assassin', 'rare', ['Askel', 'Askelor', 'Askeloran'], ['griffin-symbol', 'griffin-shield', 'griffin-symbol'], 'Wings of smoke, claws of hot iron.'],
    ['volcanotortoise', 'fire', 'Tank', 'common', ['Vulko', 'Vulkaro', 'Vulkarone'], ['turtle', 'turtle-shell', 'turtle-shell'], 'A small volcano grows on its back.'],
    ['phoenixchick', 'fire', 'Healer', 'epic', ['Aithi', 'Aithon', 'Aithonel'], ['fire-tail', 'flame-spin', 'fire-breath'], 'Burns out every hundred years and hatches again from the ash.'],
    ['duskbat', 'shadow', 'Assassin', 'common', ['Vespi', 'Vespran', 'Vespravel'], ['bat', 'evil-bat', 'bat-wing'], 'Flies only in the shadows the mountains cast.'],
    ['shadegoat', 'shadow', 'Trickster', 'common', ['Kozza', 'Kozzarn', 'Kozzarnax'], ['goat', 'goat', 'ram-profile'], 'Its shadow walks a step behind it, and sometimes ahead.'],
    ['voidraven', 'shadow', 'Caster', 'common', ['Hraffo', 'Hraffen', 'Hraffenel'], ['raven', 'crow-dive', 'raven'], 'Collects the last light of every sunset.'],
    ['eclipselynx', 'shadow', 'Striker', 'rare', ['Ekli', 'Eklor', 'Eklorath'], ['lynx-head', 'cat', 'tiger-head'], 'Its fur swallows light.'],
    ['gargoyleshade', 'shadow', 'Guardian', 'rare', ['Grotti', 'Grottan', 'Grottanor'], ['gargoyle', 'gargoyle', 'gargoyle'], 'Watches over the ruined sky temples at night.'],
    ['nightmare', 'shadow', 'Brawler', 'epic', ['Mahri', 'Mahren', 'Mahrenoth'], ['horse-head', 'horse-head', 'unicorn'], 'Gallops through dreams and leaves hoofprints in the morning frost.'],
    ['wraithowl', 'shadow', 'Tank', 'common', ['Vaulo', 'Vaulorn', 'Vaulornis'], ['owl', 'barn-owl', 'owl'], 'Silent, patient, and older than the temples.'],
    ['cloudwhale', 'water', 'Tank', 'common', ['Hvalo', 'Hvalora', 'Hvaloreth'], ['walrus-head', 'sea-dragon', 'kraken-tentacle'], 'Swims through the clouds and sings in the rain.'],
    ['rainfrog', 'water', 'Healer', 'common', ['Regni', 'Regnollo', 'Regnollan'], ['frog', 'toad-teeth', 'frog-prince'], 'Croaks and the rain comes.'],
    ['mistheron', 'water', 'Caster', 'rare', ['Hegri', 'Hegrimor', 'Hegrivane'], ['swan', 'swan-breeze', 'swan'], 'Stands in the cloud sea like it is a lake.'],
    ['waterfallcarp', 'water', 'Striker', 'common', ['Karpu', 'Karpura', 'Karpurion'], ['seahorse', 'sea-serpent', 'sea-dragon'], 'Swims up waterfalls. If it reaches the top, it becomes a dragon.'],
    ['dewsprite', 'water', 'Trickster', 'common', ['Duggi', 'Duggela', 'Duggelin'], ['fairy', 'fairy', 'angel-wings'], 'Hides in the morning dew on mountain flowers.'],
    ['skyotter', 'water', 'Brawler', 'rare', ['Otti', 'Ottaro', 'Ottaroven'], ['seated-mouse', 'hedgehog', 'seated-mouse'], 'Floats on its back across the cloud sea, cracking hailstones.'],
    ['skyreachking', 'storm', 'Legend', 'legendary', ['Valkoryn, Thunder Cub', 'Valkoryn, Storm Regent', 'Valkoryn, the Storm King'], ['tiger', 'tiger-head', 'lightning-helix'], 'The storm that sits on the highest peak. It has a face, if you dare look.'],
    ['dawnseraph', 'light', 'Legend', 'legendary', ['Solenne, First Light', 'Aelith', 'Solenne, Herald of the First Dawn'], ['angel-wings', 'angel-outfit', 'sun-priest'], 'It brought the first sunrise to the world and stayed to watch the rest.'],
    ['glacierwyrm', 'frost', 'Legend', 'legendary', ['Skadirn, Rime Hatchling', 'Skadirn, Ice Wyrm', 'Skadirn, Wyrm of the Long Winter'], ['dragon-head', 'spiked-dragon-head', 'double-dragon'], 'Its sleep is the glacier, and its breath is the winter.']
  ];
  // Legendaries need the legend row shape: [id, el, names, icons, blurb, power, passives]
  var LEG_POWER = {
    soleviathan: ['Floods the field: hits every enemy and heals you.', { aoe: 1, aoeMult: 0.75, heal: 4, stCh: 0.4 }],
    stormroc: ['Wingbeat thunder: hits every enemy and shocks them.', { aoe: 1, aoeMult: 0.8, stCh: 0.5, crit: 15 }],
    drownedqueen: ['Pulls enemies under: soaks every enemy and drains them.', { aoe: 1, aoeMult: 0.7, stCh: 0.5, lifesteal: 0.15 }],
    skyreachking: ['Lightning on every enemy, and the strongest bolt on the biggest.', { aoe: 1, aoeMult: 0.85, stCh: 0.45, crit: 20 }],
    dawnseraph: ['Dawn light: heals you, cleanses, and burns every shadow.', { aoe: 1, aoeMult: 0.7, heal: 5, stCh: 0.35 }],
    glacierwyrm: ['Endless winter: freezes the field and hits every enemy.', { aoe: 1, aoeMult: 0.8, stCh: 0.5, ward: 0.15 }]
  };
  function install(rows, land) {
    rows.forEach(function (r) {
      if (E.allyDef(r[0])) return;
      if (r[2] === 'Legend') { var lp = LEG_POWER[r[0]]; I.addSpirit([r[0], r[1], r[4], r[5], r[6], lp[0], lp[1]], true); }
      else I.addSpirit(r, false);
      var d = E.allyDef(r[0]); d.land = land; d.trialOnly = false;
    });
  }
  install(ISLES, 1); install(SKY, 2);
  // Six Gates for each land, after the ten on the mainland. scene = which mainland Gate's rooms they borrow.
  var G0 = E.GATES.length;
  var NEW_GATES = [
    { key: 'I1', rank: 'S', name: 'Coral Labyrinth', el: 'water', rec: 92, lvl: [90, 94], cost: 24, cr: 230, xp: 300, theme: 'beast', land: 1, scene: 6,
      minions: ['Reef Lurker', 'Coral Biter'], boss: 'The Coral Matron', color: '#3dd0ff', icons: ['crab', 'giant-squid', 'kraken-tentacle'] },
    { key: 'I2', rank: 'S', name: 'Saltglass Grotto', el: 'frost', rec: 94, lvl: [93, 97], cost: 24, cr: 245, xp: 320, theme: 'construct', land: 1, scene: 2,
      minions: ['Saltglass Shard', 'Brine Sentinel'], boss: 'Saltglass Colossus', color: '#bfe8ff', icons: ['ice-golem', 'crystal-growth', 'ice-golem'] },
    { key: 'I3', rank: 'S', name: 'Thunderhead Cay', el: 'storm', rec: 96, lvl: [95, 99], cost: 25, cr: 260, xp: 340, theme: 'beast', land: 1, scene: 7,
      minions: ['Squall Harpy', 'Spark Leech'], boss: 'Thunderhead Matriarch', color: '#ffe14a', icons: ['eagle-head', 'jellyfish', 'griffin-symbol'] },
    { key: 'I4', rank: 'S', name: 'Emberkey Caldera', el: 'fire', rec: 98, lvl: [97, 101], cost: 25, cr: 275, xp: 360, theme: 'demon', land: 1, scene: 5,
      minions: ['Cinder Corsair', 'Magma Leech'], boss: 'Admiral Ashmaw', color: '#ff6a2a', icons: ['fire-silhouette', 'salamander', 'devil-mask'] },
    { key: 'I5', rank: 'S', name: 'Wraith Mangroves', el: 'shadow', rec: 100, lvl: [99, 103], cost: 26, cr: 290, xp: 380, theme: 'undead', land: 1, scene: 4,
      minions: ['Mire Wraith', 'Drowned Deckhand'], boss: 'The Mangrove Widow', color: '#8a5aff', icons: ['floating-ghost', 'skeleton', 'witch-face'] },
    { key: 'I6', rank: 'S', name: 'Leviathan\u2019s Rest', el: 'water', rec: 100, lvl: [102, 106], cost: 28, cr: 320, xp: 420, theme: 'dragon', land: 1, scene: 9,
      minions: ['Abyss Spawn', 'Tide Wyrmling'], boss: 'Herald of the Leviathan', color: '#1e7aff', icons: ['sea-serpent', 'tentacles-skull', 'sea-dragon'] },
    { key: 'K1', rank: 'S', name: 'Cloudstep Monastery', el: 'light', rec: 100, lvl: [104, 108], cost: 28, cr: 340, xp: 440, theme: 'undead', land: 2, scene: 2,
      minions: ['Hollow Acolyte', 'Klongo'], boss: 'The Unbroken Abbot', color: '#ffe9a8', icons: ['monk-face', 'floating-ghost', 'sun-priest'] },
    { key: 'K2', rank: 'S', name: 'Galefang Cliffs', el: 'storm', rec: 100, lvl: [107, 111], cost: 29, cr: 360, xp: 460, theme: 'beast', land: 2, scene: 7,
      minions: ['Cliff Harpy', 'Gale Wolf'], boss: 'Galefang Alpha', color: '#ffd23a', icons: ['wolf-head', 'eagle-head', 'direwolf'] },
    { key: 'K3', rank: 'S', name: 'Frostspire Vault', el: 'frost', rec: 100, lvl: [110, 114], cost: 29, cr: 380, xp: 480, theme: 'construct', land: 2, scene: 1,
      minions: ['Rime Sentinel', 'Ice Revenant'], boss: 'The Frozen Jarl', color: '#9ad8ff', icons: ['ice-golem', 'troll', 'cyclops'] },
    { key: 'K4', rank: 'S', name: 'Sunforge Crater', el: 'earth', rec: 100, lvl: [113, 117], cost: 30, cr: 400, xp: 500, theme: 'construct', land: 2, scene: 3,
      minions: ['Forge Golem', 'Slag Hound'], boss: 'The Sunforge Titan', color: '#d89a52', icons: ['rock-golem', 'anvil', 'robot-golem'] },
    { key: 'K5', rank: 'S', name: 'Starfall Ruins', el: 'shadow', rec: 100, lvl: [116, 120], cost: 30, cr: 420, xp: 520, theme: 'demon', land: 2, scene: 4,
      minions: ['Void Shard', 'Starless Stalker'], boss: 'The Fallen Star', color: '#7a4aff', icons: ['evil-moon', 'dread-skull', 'star-swirl'] },
    { key: 'K6', rank: 'S', name: 'Throne of Storms', el: 'storm', rec: 100, lvl: [119, 124], cost: 32, cr: 460, xp: 560, theme: 'dragon', land: 2, scene: 9,
      minions: ['Storm Wyvern', 'Thunder Herald'], boss: 'The Storm Regent', color: '#fff26a', icons: ['wyvern', 'lightning-helix', 'double-dragon'] }
  ];
  NEW_GATES.forEach(function (g) { g.region = g.land; E.GATES.push(g); });
  // room names and the story told on first entry for each new Gate
  var WORDS_TALES = {
    I1: [{ a: ['Coral', 'Twisting', 'Glowing', 'Tidal', 'Sharp', 'Pink', 'Branching', 'Sunlit'], n: ['Passage', 'Grotto', 'Lagoon', 'Reef Hall', 'Shell Room', 'Pool', 'Arch', 'Spiral'], boss: "Matron's Bloom" },
      ['The Coral Labyrinth grew around a sunken fortress. The walls move a little with every tide, so no map of it is ever right twice.', 'Captain Marrow warns you at the dock. "The Matron grows the maze. Kill her and it stops growing. That is the theory, anyway."']],
    I2: [{ a: ['Saltglass', 'Frozen', 'Clear', 'Ringing', 'Crystal', 'Pale', 'Brittle', 'Cold'], n: ['Gallery', 'Cavern', 'Mirror Hall', 'Shelf', 'Chamber', 'Vault', 'Corridor', 'Spire'], boss: "Colossus's Heart" },
      ['Saltglass forms where the sea froze around a fallen star. The grotto under it hums like a struck bell.', 'An Alpha frost golem walks the deepest cave, huge and clear as the walls. You can see straight through it, right up until it hits you.']],
    I3: [{ a: ['Storm', 'Wet', 'Crackling', 'Windy', 'Thunder', 'Dark', 'Drenched', 'Flashing'], n: ['Beach', 'Rookery', 'Cliff', 'Nest', 'Cove', 'Sandbar', 'Ledge', 'Shoal'], boss: "Matriarch's Eyrie" },
      ['Thunderhead Cay has not seen a clear sky in living memory. The birds that nest there are made of the storm.', 'At the top of the cay, an Alpha storm wyrm the islanders call the Matriarch coils around eggs that crackle with lightning.']],
    I4: [{ a: ['Molten', 'Smoking', 'Pirate', 'Sulfur', 'Ashen', 'Hot', 'Cracked', 'Glowing'], n: ['Hideout', 'Tunnel', 'Treasure Hall', 'Lava Shelf', 'Brig', 'Galley', 'Vent', 'Dock'], boss: "Ashmaw's Throne" },
      ['Pirates hid their gold in the Emberkey caldera. Then the volcano woke, and the pirates did not leave.', 'Admiral Ashmaw rules what is left of her crew from a throne of cooling rock. She does not like visitors.']],
    I5: [{ a: ['Rotting', 'Misty', 'Tangled', 'Drowned', 'Silent', 'Moonlit', 'Root-choked', 'Murky'], n: ['Boardwalk', 'Hollow', 'Root Hall', 'Pool', 'Shrine', 'Hut', 'Channel', 'Grove'], boss: "Widow's Bower" },
      ['A queen drowned in these mangroves long ago. The roots grew around her crown, and something else grew around her grief.', 'The Widow sings in the mist. Hunters who follow the song do not come back.']],
    I6: [{ a: ['Abyssal', 'Crushing', 'Black', 'Ancient', 'Echoing', 'Bone', 'Deep', 'Cold'], n: ['Trench', 'Ribcage', 'Shelf', 'Cavern', 'Ruin', 'Altar', 'Abyss', 'Maw'], boss: "Herald's Altar" },
      ['Leviathan\u2019s Rest is not a place. It is a body, so vast it became the sea floor.', 'Its herald guards the way down. Beyond it, something very large is starting to wake.']],
    K1: [{ a: ['Silent', 'Cloud', 'Bell', 'Prayer', 'Broken', 'Golden', 'Windy', 'Empty'], n: ['Cloister', 'Bell Tower', 'Courtyard', 'Garden', 'Dormitory', 'Shrine', 'Stair', 'Library'], boss: "Abbot's Bell" },
      ['The monks of Cloudstep rang their bells every hour for a thousand years. When they stopped, the Gates on the terraces began to open.', 'The abbot never left. He is still waiting for the hour to ring.']],
    K2: [{ a: ['Howling', 'Sheer', 'Windswept', 'Narrow', 'Jagged', 'High', 'Frozen', 'Crumbling'], n: ['Ledge', 'Den', 'Bridge', 'Cliff Path', 'Cave', 'Ridge', 'Overhang', 'Pass'], boss: "Alpha's Crag" },
      ['The wind on the Galefang Cliffs has teeth. So do the wolves that ride it.', 'Their Alpha is as big as a horse, and it has never lost a fight.']],
    K3: [{ a: ['Frozen', 'Giant', 'Ice', 'Shimmering', 'Cold', 'Vaulted', 'Rime', 'Blue'], n: ['Hall', 'Throne Room', 'Armory', 'Feast Hall', 'Stair', 'Gallery', 'Crypt', 'Vault'], boss: "Jarl's Throne" },
      ['Giants built Frostspire as a palace of ice. They left, but one of them stayed behind and froze on his throne.', 'He is not dead. He is waiting for summer, and he is very angry that it never comes.']],
    K4: [{ a: ['Glowing', 'Forge', 'Molten', 'Iron', 'Clanging', 'Golden', 'Hot', 'Ancient'], n: ['Forge', 'Crucible', 'Anvil Hall', 'Cooling Pit', 'Ore Vein', 'Bellows', 'Furnace', 'Gear Room'], boss: "Titan's Anvil" },
      ['The Sunforge made the first weapons ever used against a Gate. It has been cold for an age.', 'Now the fires are lit again, and the titan who works them has started making weapons of its own.']],
    K5: [{ a: ['Starless', 'Falling', 'Void', 'Shattered', 'Floating', 'Dark', 'Silent', 'Glittering'], n: ['Crater', 'Ruin', 'Shard', 'Hall', 'Observatory', 'Rift', 'Stair', 'Pit'], boss: "Star's Heart" },
      ['A star fell here and never stopped falling. It is still sinking through the world, an inch a year.', 'Something lives inside it. It remembers the sky, and it wants it back.']],
    K6: [{ a: ['Thunder', 'Royal', 'Storm', 'Lightning', 'Cloud', 'Towering', 'Roaring', 'Electric'], n: ['Throne Path', 'Hall', 'Stair', 'Balcony', 'Spire', 'Court', 'Tower', 'Gate'], boss: "Throne of Storms" },
      ['Whoever sits on the Throne of Storms commands the sky. No one has sat there and lived.', 'The Storm Regent has been keeping the seat warm. It would like you to try.']]
  };
  NEW_GATES.forEach(function (g) {
    var wt = WORDS_TALES[g.key]; if (!wt) return;
    g.words = wt[0];
    if (E.GATE_TALES) E.GATE_TALES[E.GATES.indexOf(g)] = { title: g.name, text: wt[1] };
  });
  // short lore for every land spirit: its blurb, where it lives, and one line per form shaped by its role
  var ROLE_LINES = {
    Striker: ['Quick and curious, it darts at anything that moves.', 'It has learned to strike first and strike hard.', 'Few things in its land are faster, and none hit harder.'],
    Tank: ['Slow and stubborn, it plants itself and will not move.', 'Its body has hardened into a living wall.', 'Storms break on it. So do Gate monsters.'],
    Guardian: ['It picks someone to protect and follows them everywhere.', 'It stands between you and harm without being asked.', 'A sworn guardian now. It would rather fall than let you.'],
    Healer: ['It cannot bear to see anything hurt.', 'Its gentle light closes wounds as it passes.', 'Where it goes, the sick get up and walk.'],
    Trickster: ['A prankster that never quite gets caught.', 'Its tricks have teeth now.', 'Enemies spend whole fights swinging at shadows it left behind.'],
    Brawler: ['It picks fights with things three times its size.', 'It has started winning them.', 'A champion brawler. It only wants a worthy opponent.'],
    Caster: ['It hums with power it does not understand yet.', 'It has learned to shape that power into spells.', 'The very air bends when it speaks.'],
    Assassin: ['Shy and silent, it watches from cover.', 'It hunts without a sound.', 'By the time you see it, the fight is already over.']
  };
  var LAND_WORD = { 1: 'the Shattered Isles', 2: 'the Skyreach' };
  E.EXTRA_LORE = E.EXTRA_LORE || {};
  E.ALLIES.forEach(function (a) {
    if (!a.land || E.EXTRA_LORE[a.id]) return;
    var row = (a.land === 1 ? ISLES : SKY).filter(function (r) { return r[0] === a.id; })[0]; if (!row) return;
    var blurb = row[2] === 'Legend' ? row[6] : row[6];
    var lines = a.legend ? ['A young legend, still learning how big it is.', 'Awake now, it remembers what it was born to do.', 'The whole of ' + LAND_WORD[a.land] + ' knows its name.'] : (ROLE_LINES[row[2]] || ROLE_LINES.Striker);
    E.EXTRA_LORE[a.id] = { lore: blurb + ' It is found only in ' + LAND_WORD[a.land] + '.', forms: lines };
  });
  var LANDS = [
    { id: 0, name: 'The Mainland', town: 'veyl', gates: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
    { id: 1, name: 'The Shattered Isles', town: 'cindral', gates: [G0, G0 + 1, G0 + 2, G0 + 3, G0 + 4, G0 + 5], color: '#3dd0ff',
      blurb: 'A broken chain of islands past the edge of the old charts, where the sea goes strange.' },
    { id: 2, name: 'The Skyreach', town: 'aerie', gates: [G0 + 6, G0 + 7, G0 + 8, G0 + 9, G0 + 10, G0 + 11], color: '#ffe14a',
      blurb: 'Mountains so high they stand in the clouds, crowned with ruined sky temples.' }
  ];
  function gateKey(g) { return g.key || g.rank; }
  function landCleared(s, k) { var L = LANDS[k]; return L.gates.every(function (gi) { return !!(s.player.firstClears || {})[gateKey(E.GATES[gi])]; }); }
  function landOpen(s, k) { return k === 0 || landCleared(s, k - 1); }
  function landProgress(s, k) { var L = LANDS[k], n = L.gates.filter(function (gi) { return !!(s.player.firstClears || {})[gateKey(E.GATES[gi])]; }).length; return { done: n, total: L.gates.length }; }
  E.LANDS = LANDS; E.landOpen = landOpen; E.landCleared = landCleared; E.landProgress = landProgress; E.LAND_ROWS = { 1: ISLES, 2: SKY };
  return E;
});
