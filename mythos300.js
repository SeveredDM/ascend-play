/* Ascend v5.4: 92 new Mythos lines (the codex goes from 208 to 300) and a full overhaul of the evolution web.
   Loaded after every other species file (lands, raids, secrets) and lore.js, before the app starts.
   All names, looks and lore are original to Ascend. */
(function (root) {
  'use strict';
  var E = root.Engine, I = E && E._i, W = root.BRANCHES;
  if (!E || !I || !W) return;

  // [id, element, role, rarity, [3 form names], [3 icons], blurb, [3 looks]]
  var NEW = [
    // ---- fire ----
    ['emberferret', 'fire', 'Trickster', 'common', ['Fretti', 'Frettan', 'Frettanox'], ['rat', 'fox-tail', 'fox'], 'It steals coals from campfires and hides them in its den.', ['a slim ferret with a flickering flame tail', 'a long weasel wrapped in ribbons of fire', 'a sleek stoat of white-hot flame leaving burning paw prints']],
    ['lavatoad', 'fire', 'Tank', 'common', ['Paddo', 'Paddrak', 'Magorath'], ['toad-teeth', 'frog', 'frog-prince'], 'It sits in hot springs until its skin glows.', ['a squat toad with molten cracks in its back', 'a huge bullfrog with a lava-filled throat sac', 'a mountain-sized toad with a smoking volcano on its back']],
    ['pyrehorn', 'fire', 'Brawler', 'rare', ['Ibbo', 'Ibbrak', 'Ibbrakan'], ['goat', 'ram-profile', 'ram'], 'Its horns catch fire when it is angry, which is often.', ['a small goat with glowing ember horns', 'a stocky goat with burning curled horns', 'a mountain ibex with huge blazing horns and a mane of smoke']],
    ['cindercrane', 'fire', 'Healer', 'rare', ['Krani', 'Kranaru', 'Kranarion'], ['swan', 'swan-breeze', 'eagle-emblem'], 'Its ashes are warm, and wounds close when they fall on them.', ['a fluffy grey chick with ember-tipped down', 'a tall crane with ash-grey wings edged in flame', 'a graceful crane of gold fire with long trailing tail plumes']],
    ['flamejackal', 'fire', 'Assassin', 'common', ['Jakka', 'Jakkun', 'Jakkunor'], ['hyena-head', 'jumping-dog', 'hound'], 'It runs across dunes so fast the sand turns to glass.', ['a lanky desert pup with burning ear tips', 'a lean jackal with a blazing back stripe', 'a tall jackal of living flame with a golden collar']],
    ['smeltcrab', 'fire', 'Guardian', 'common', ['Krebi', 'Krebbor', 'Krebborun'], ['crab', 'crab', 'crab'], 'It lives in old forges and uses its shell as an anvil.', ['a small crab with a shell of glowing metal', 'a crab with an anvil-shaped shell and hammer claws', 'a giant crab carrying a working furnace on its back']],
    ['coalgolem', 'fire', 'Tank', 'rare', ['Karbo', 'Karbun', 'Karbunok'], ['rock-golem', 'golem-head', 'robot-golem'], 'Each lump of coal in its body is a memory of a fire.', ['a small sprite made of glowing coal lumps', 'a heavy golem of black coal with orange seams', 'a towering titan with a roaring furnace door in its chest']],
    ['blazemantis', 'fire', 'Striker', 'rare', ['Sizzo', 'Sizzaro', 'Sizzaroth'], ['praying-mantis', 'praying-mantis', 'praying-mantis'], 'It prays before it strikes, and its prayers are sparks.', ['a small red mantis nymph with ember wings', 'a sharp mantis with scythe arms of flame', 'a giant mantis with blazing blade arms and burning wings']],
    ['sunscale', 'fire', 'Dragon', 'epic', ['Solvi', 'Solvak', 'Solvakyr'], ['wyvern', 'dragon-head', 'spiked-dragon-head'], 'It basks on cliff tops until its scales hold the whole noon sun.', ['a round dragon hatchling with gold sun scales', 'a strong drake with shining orange-gold scales', 'a huge dragon with a sun disc behind its head and flaming wings']],
    ['candlewraith', 'fire', 'Caster', 'common', ['Flimmo', 'Flimmeli', 'Flimmelier'], ['floating-ghost', 'ghost', 'ghost-ally'], 'It lights the way for travelers, though not always the right way.', ['a tiny living candle with a smiling flame', 'a floating wraith of melted wax and blue flame', 'a grand specter shaped like a chandelier of many candles']],
    ['ashmonkey', 'fire', 'Brawler', 'common', ['Simi', 'Simarro', 'Simarrokh'], ['gorilla', 'gorilla', 'gorilla'], 'It drums on its chest and the ground starts to smoke.', ['a scruffy monkey with smoldering fur', 'a strong ape with fists like glowing coals', 'a giant ape with lava running down its shoulders']],
    ['pyreserpent', 'fire', 'Caster', 'epic', ['Vipri', 'Vipran', 'Vipragul'], ['snake', 'rattlesnake', 'hydra'], 'Its hood glows with old fire runes nobody can read.', ['a small red adder with spark scales', 'a cobra with a burning rune hood', 'a serpent sorcerer with a flaming hood and many fire runes around it']],
    ['magmaroller', 'fire', 'Guardian', 'rare', ['Armo', 'Armadun', 'Armadunar'], ['turtle-shell', 'turtle', 'turtle-shell'], 'It curls into a ball of molten rock and rolls down volcanoes for fun.', ['a small armadillo with a glowing lava shell', 'an armadillo with thick plates of cooled magma', 'a fortress-sized armadillo with an obsidian shell and lava cracks']],
    // ---- water ----
    ['harborseal', 'water', 'Healer', 'common', ['Phoki', 'Phokaro', 'Phokaria'], ['walrus-head', 'walrus-head', 'walrus-head'], 'Sailors say its song can calm a storm for an hour.', ['a round seal pup blowing bubbles', 'a sleek seal with a pearl on its brow', 'a large seal with a crown of sea foam and glowing tide marks']],
    ['inkcuttle', 'water', 'Trickster', 'common', ['Sepi', 'Sepiro', 'Sepirovan'], ['squid', 'giant-squid', 'octopus'], 'It paints pictures in the water with its ink to fool hunters.', ['a small cuttlefish with shifting color patterns', 'a cuttlefish surrounded by ink mirages', 'a large cuttlefish wizard with hypnotic glowing patterns']],
    ['anglerlamp', 'water', 'Caster', 'rare', ['Lykti', 'Lyktar', 'Lyktaron'], ['sea-serpent', 'sea-serpent', 'sea-dragon'], 'Its lantern can show you the way home, or the way down.', ['a tiny fish with a glowing lure', 'a toothy anglerfish with a bright blue lantern', 'a huge deep-sea angler with a crown of glowing lanterns']],
    ['kelpstrider', 'water', 'Guardian', 'rare', ['Tangi', 'Tangvar', 'Tangvarel'], ['kraken-tentacle', 'kraken-tentacle', 'tentacles-skull'], 'Kelp forests grow wherever it rests.', ['a small sprout of green kelp with eyes', 'a tall walking creature of woven kelp', 'a towering guardian made of a whole kelp forest with fish swimming in it']],
    ['rainheron', 'water', 'Striker', 'common', ['Ardi', 'Ardelo', 'Ardelorn'], ['swan-breeze', 'swan', 'swan'], 'It only fishes in the rain, and it never misses.', ['a fluffy blue chick with raindrop spots', 'a tall heron with a spear beak and rainy wings', 'a giant heron trailing storm rain with a lance-like beak']],
    ['riverbear', 'water', 'Brawler', 'rare', ['Brunno', 'Brunnesk', 'Brunneskesh'], ['polar-bear', 'polar-bear', 'polar-bear'], 'It catches fish with one paw and boulders with the other.', ['a wet brown cub splashing in a stream', 'a big bear with fur that ripples like water', 'a massive grizzly made of rushing river water']],
    ['pearlclam', 'water', 'Tank', 'common', ['Mollo', 'Mollath', 'Mollathion'], ['turtle-shell', 'turtle-shell', 'turtle-shell'], 'Its pearl is said to hold the reflection of the first moon.', ['a small clam with a glowing pearl inside', 'a clam creature with mother-of-pearl armor', 'a huge clam fortress holding a giant moon pearl']],
    ['brinewolf', 'water', 'Striker', 'rare', ['Haizo', 'Haizarn', 'Haizarnyr'], ['wolf-head', 'wolf-howl', 'direwolf'], 'It howls at low tide, and the sea comes back.', ['a small wolf pup with sea foam fur', 'a lean wolf with a mane of crashing waves', 'a huge wolf made of a breaking tsunami wave']],
    ['foamsprite', 'water', 'Healer', 'rare', ['Spuma', 'Spumul', 'Spumulax'], ['fairy', 'fairy', 'angel-wings'], 'It is born when a wave breaks just right.', ['a tiny sprite made of white sea foam', 'a nymph riding a curling surf wave', 'a graceful sea maiden with a dress of tides and a shell crown']],
    ['puddleooze', 'water', 'Tank', 'common', ['Gloopi', 'Gloopan', 'Gloopanis'], ['jellyfish', 'jellyfish', 'jellyfish'], 'Step in the wrong puddle and it says hello.', ['a tiny round droplet creature with big eyes', 'a wobbly blue ooze with a pebble inside', 'a giant clear ooze holding a whole little lake with lily pads']],
    ['whirlsteed', 'water', 'Assassin', 'epic', ['Kolki', 'Kolken', 'Kolkenul'], ['horse-head', 'horse-head', 'horse-head'], 'Do not ride it. It only goes down.', ['a small sea foal with a mane of spray', 'a sea horse steed with spinning water hooves', 'a dark kelpie with a whirlpool mane and glowing eyes']],
    ['trenchleviathan', 'water', 'Dragon', 'epic', ['Dhurro', 'Dhurran', 'Ulvashar, Sunken Leviathan'], ['sea-dragon', 'sea-serpent', 'sea-dragon'], 'It sleeps in the deepest trench, and its dreams are tides.', ['a small deep-sea dragon hatchling with glowing spots', 'a long sea serpent with armored plates and bioluminescent stripes', 'a colossal abyss leviathan with rows of glowing eyes']],
    ['lagoonsnail', 'water', 'Guardian', 'common', ['Snekko', 'Snekkir', 'Snekkiris'], ['turtle-shell', 'turtle-shell', 'turtle-shell'], 'Hermit crabs pay rent to live in its shell.', ['a small snail with a coral shell', 'a big snail with a tiny castle on its shell', 'a giant snail carrying a whole coral castle with towers']],
    // ---- earth ----
    ['pebblebun', 'earth', 'Trickster', 'common', ['Kiezo', 'Kiezul', 'Kiezulok'], ['rabbit', 'rabbit', 'rabbit'], 'It hides by sitting very still and pretending to be a rock.', ['a round bunny with a pebble back', 'a hare with a back of mossy boulders', 'a large hare with granite armor and crystal ears']],
    ['rootboar', 'earth', 'Brawler', 'common', ['Wurzo', 'Wurzen', 'Wurzenum'], ['boar', 'boar', 'boar'], 'Trees grow along the trails it digs.', ['a piglet with little roots for a tail', 'a boar with roots and saplings on its back', 'a huge boar carrying an ancient grove of trees']],
    ['clayguard', 'earth', 'Guardian', 'rare', ['Tonni', 'Tonnul', 'Tonnulis'], ['golem-head', 'golem-head', 'black-knight-helm'], 'An old army made it, and it is still waiting for orders.', ['a small clay figure with a painted face', 'a clay soldier with a shield and spear', 'a tall terracotta warlord with ornate armor and a halberd']],
    ['dunescarab', 'earth', 'Caster', 'rare', ['Ashku', 'Ashkar', 'Ashkarum'], ['scarab-beetle', 'gold-scarab', 'gold-scarab'], 'It rolls the sun across the desert, or so the scarab thinks.', ['a small sandy grub with a shiny head', 'a beetle with a sand-gold shell and glowing runes', 'a great scarab pushing a glowing sphere of sand and light']],
    ['quartzgecko', 'earth', 'Striker', 'rare', ['Gekki', 'Gekkesk', 'Gekkeskum'], ['lizardman', 'salamander', 'lizardman'], 'Its tail grows back as a new crystal every time.', ['a small gecko with quartz scales', 'a monitor lizard covered in crystal spikes', 'a big basilisk with prism crystals bursting from its back']],
    ['mudhippo', 'earth', 'Tank', 'common', ['Potta', 'Pottek', 'Pottekion'], ['bull', 'bull', 'charging-bull'], 'It loves mud baths more than anything else in the world.', ['a chubby hippo calf covered in mud', 'a big hippo with a crust of dried clay', 'a massive hippo with stone armor plates and a swamp on its back']],
    ['mosstortoise', 'earth', 'Healer', 'rare', ['Kroggi', 'Kroggek', 'Kroggekyr'], ['turtle', 'turtle', 'sea-turtle'], 'Flowers bloom on its shell, and bees follow it everywhere.', ['a tiny tortoise with a mossy shell', 'a tortoise with flowers and ferns on its shell', 'a giant tortoise carrying a small island with a waterfall']],
    ['ironbadger', 'earth', 'Assassin', 'common', ['Dakko', 'Dakkar', 'Dakkarum'], ['hedgehog', 'hedgehog', 'mole'], 'It digs under its enemies and pops up behind them.', ['a small badger kit with dusty fur', 'a badger with iron claws and stone stripes', 'a fierce badger whose claws crack the ground in waves']],
    ['canyonroc', 'earth', 'Striker', 'epic', ['Mesko', 'Meskan', 'Meskanum'], ['eagle-head', 'eagle-emblem', 'griffin-symbol'], 'It nests on mesas and carves canyons with its talons.', ['a fluffy sandy chick with big talons', 'a huge bird of prey with red rock feathers', 'a colossal roc with wings like canyon walls']],
    ['sporecap', 'earth', 'Caster', 'common', ['Mykko', 'Mykkund', 'Mykkundoth'], ['imp', 'monk-face', 'imp-laugh'], 'Its spores make you sleepy, then very hungry.', ['a little walking mushroom with a spotted cap', 'a mushroom warrior with a shield cap and spore sword', 'a giant crowned mushroom king with glowing spore clouds']],
    ['terrapede', 'earth', 'Brawler', 'rare', ['Myrri', 'Myrren', 'Myrreneth'], ['scorpion', 'scorpion', 'scorpion'], 'You can feel it walking from a mile away.', ['a small stony larva with many legs', 'a long centipede with stone plates', 'a giant centipede whose steps cause earthquakes']],
    ['obsidianrhino', 'earth', 'Tank', 'epic', ['Obsko', 'Obskar', 'Obskaroth'], ['charging-bull', 'charging-bull', 'charging-bull'], 'Its horn is sharper than any blade a smith has made.', ['a small rhino calf with a black glass horn', 'a heavy rhino with obsidian armor plates', 'a huge rhino with a volcanic glass horn and molten seams']],
    ['cragdrake', 'earth', 'Dragon', 'epic', ['Herza', 'Herzor', 'Herzoreth'], ['dragon-head', 'wyvern', 'double-dragon'], 'It sleeps inside mountains and wakes once a century.', ['a stony dragon hatchling with pebble scales', 'a drake with jagged cliff-rock scales', 'a colossal dragon whose back is a mountain ridge with a glowing heart gem']],
    // ---- storm ----
    ['zapsquirrel', 'storm', 'Trickster', 'common', ['Zirbi', 'Zirbor', 'Zirborax'], ['seated-mouse', 'mouse', 'seated-mouse'], 'It stores sparks in its cheeks for winter.', ['a small squirrel with a crackling tail', 'a squirrel with lightning stripes and puffed cheeks', 'a flying squirrel gliding on thunder wings']],
    ['gustfinch', 'storm', 'Striker', 'common', ['Swiffi', 'Swiffesk', 'Swiffeskis'], ['hummingbird', 'hummingbird', 'eagle-emblem'], 'It flies faster than the wind that carries it.', ['a tiny finch riding a puff of wind', 'a sharp swallow with storm-grey wings', 'a sleek swift wrapped in a small hurricane']],
    ['thunderyak', 'storm', 'Tank', 'rare', ['Yakka', 'Yakkir', 'Yakkiris'], ['bison', 'bison', 'bison'], 'Its long fur crackles so much that birds won\u2019t land on it.', ['a fluffy calf with static-puffed fur', 'a shaggy yak with lightning in its fur', 'a giant yak with storm cloud fur and horns that draw lightning']],
    ['arcweaver', 'storm', 'Caster', 'rare', ['Aranni', 'Arannul', 'Arannuleth'], ['hanging-spider', 'angular-spider', 'masked-spider'], 'Its webs hum like power lines.', ['a small spider with glowing blue legs', 'a spider spinning webs of lightning', 'a large spider queen in a web of crackling arcs']],
    ['nimbuswhale', 'storm', 'Healer', 'epic', ['Bulo', 'Bulen', 'Bulenis'], ['manta-ray', 'manta-ray', 'manta-ray'], 'It swims through the sky, and rain follows behind it.', ['a small whale calf made of fluffy cloud', 'a whale of storm clouds swimming in the sky', 'a colossal sky whale with thunderheads on its back and rain trailing']],
    ['voltroo', 'storm', 'Brawler', 'common', ['Hoppu', 'Hoppar', 'Hopparok'], ['rabbit', 'rabbit', 'rabbit'], 'It punches so hard the air crackles.', ['a small joey with spark-tipped ears', 'a kangaroo with glowing boxing gloves of lightning', 'a huge kangaroo boxer with thunder fists and a storm cape']],
    ['staticpanther', 'storm', 'Assassin', 'rare', ['Pantzi', 'Pantzan', 'Pantzanesh'], ['tiger', 'tiger-head', 'saber-toothed-cat-head'], 'You hear a crackle, and then it is behind you.', ['a small black cub with blue sparks', 'a sleek panther with lightning spots', 'a large panther made of dark storm cloud and lightning']],
    ['galekite', 'storm', 'Trickster', 'rare', ['Draki', 'Drakan', 'Drakanoth'], ['dragonfly', 'dragonfly', 'dragonfly'], 'It looks like a toy kite until it smiles.', ['a small kite-shaped creature with a ribbon tail', 'a living kite with sharp wind fins', 'a large kite spirit with lightning ribbons and storm eyes']],
    ['dynamogolem', 'storm', 'Guardian', 'rare', ['Dyno', 'Dynarn', 'Dynarnyr'], ['robot-golem', 'robot-golem', 'battle-mech'], 'Somebody built it to hold the lightning, and it learned to like the job.', ['a floating metal core crackling with energy', 'a brass golem with spinning dynamo coils', 'a huge colossus with lightning rods and a storm core chest']],
    ['rumblebeetle', 'storm', 'Tank', 'common', ['Grummo', 'Grummen', 'Grummenoth'], ['flying-beetle', 'flying-beetle', 'flying-beetle'], 'Its wings sound like distant thunder.', ['a small grub with a humming glow', 'a beetle with a thunder-blue shell', 'a big rhino beetle with a lightning horn']],
    ['skyserpent', 'storm', 'Dragon', 'epic', ['Himla', 'Siffaro', 'Himlathane'], ['dragon-spiral', 'dragon-spiral', 'double-dragon'], 'It coils around storm clouds and never touches the ground.', ['a small wingless dragon hatchling with cloud whiskers', 'a long serpent swimming through clouds', 'a vast dragon coiled in thunderclouds with a lightning pearl']],
    ['thunderowl', 'storm', 'Caster', 'common', ['Strixi', 'Strixan', 'Strixanane'], ['owl', 'barn-owl', 'owl'], 'It blinks, and somewhere far away lightning strikes.', ['a fluffy owlet with spark eyes', 'an owl with storm-blue feathers and glowing eyes', 'a great owl with a halo of lightning and cloud wings']],
    ['cyclonemink', 'storm', 'Striker', 'epic', ['Minzi', 'Minzarn', 'Minzarnion'], ['fox-tail', 'fox-head', 'fox'], 'It runs in circles until it becomes a whirlwind.', ['a small mink with wind-swept fur', 'a mink spinning in a small cyclone', 'a large white ermine at the eye of a typhoon']],
    // ---- frost ----
    ['snowbun', 'frost', 'Healer', 'common', ['Bunni', 'Bunnath', 'Bunnathane'], ['rabbit', 'rabbit', 'rabbit'], 'Its fur is so soft that snow forgets to be cold around it.', ['a round white bunny with snowflake ears', 'a hare with frost-blue fur and icicle whiskers', 'a large hare with a blizzard swirling around it']],
    ['iciclebat', 'frost', 'Assassin', 'common', ['Fladdi', 'Fladdar', 'Fladdaroth'], ['bat', 'evil-bat', 'bat-wing'], 'It hangs from cave ceilings and is mistaken for an icicle.', ['a small bat shaped like an icicle', 'a bat with frost-glass wings', 'a large bat with wings like sheets of glacier ice']],
    ['frostcrab', 'frost', 'Guardian', 'common', ['Krappek', 'Kraddund', 'Kraddundion'], ['crab', 'crab', 'crab'], 'It wears a piece of iceberg as a hat.', ['a small blue crab with frosty claws', 'a crab with a shell of solid glacier ice', 'a giant crab carrying an iceberg on its back']],
    ['sleetfox', 'frost', 'Trickster', 'rare', ['Hrimfo', 'Hrimfan', 'Hrimfanyr'], ['fox-head', 'fox', 'fox-tail'], 'Its tail paints the northern lights.', ['a fluffy white kit with icy blue paws', 'a sly fox with sleet-grey fur', 'an elegant fox with a tail of shimmering aurora lights']],
    ['tundramoose', 'frost', 'Tank', 'rare', ['Mamu', 'Tuvvar', 'Tuvvareth'], ['stag-head', 'deer', 'stag-head'], 'Its antlers hold up the snow so the forest below stays dry.', ['a gangly calf with frosted fur', 'a big moose with antlers of ice', 'a giant moose with glacier antlers and a frozen beard']],
    ['crystalfairy', 'frost', 'Caster', 'rare', ['Fryssa', 'Fryssir', 'Fryssiresh'], ['fairy', 'fairy', 'angel-wings'], 'Every snowflake it touches becomes unique, which is why they are.', ['a tiny fairy shaped like a snowflake', 'a fairy with crystal wings and an ice wand', 'a regal fairy queen with a crown of ice and a gown of snow']],
    ['rimeboar', 'frost', 'Brawler', 'common', ['Gelto', 'Geltath', 'Geltathane'], ['boar', 'boar', 'mammoth'], 'It charges through snowdrifts like they are not there.', ['a frosty piglet with tiny icicle tusks', 'a boar with a coat of rime and ice tusks', 'a huge boar with long glacier tusks and frozen armor']],
    ['snowpard', 'frost', 'Striker', 'rare', ['Irvo', 'Irvalen', 'Lavvarok'], ['lynx-head', 'tiger', 'tiger-head'], 'It moves so quietly that the snow does not notice it.', ['a fluffy spotted cub in the snow', 'a sleek leopard with blue spots', 'a powerful leopard leaping out of an avalanche']],
    ['floewhale', 'frost', 'Healer', 'epic', ['Djuvo', 'Djuvar', 'Djuvareth'], ['manta-ray', 'manta-ray', 'sea-dragon'], 'Its song keeps the polar ice from melting.', ['a small white whale calf with frosty spots', 'a big whale with an ice floe on its back', 'a colossal polar whale with glaciers growing from its back']],
    ['frostwing', 'frost', 'Dragon', 'epic', ['Hagli', 'Haglal', 'Haglalon'], ['wyvern', 'wyvern', 'spiked-dragon-head'], 'It flies through the coldest winds and leaves hail behind.', ['a small dragon hatchling with hailstone scales', 'a drake with frost-fringed wings', 'a fierce wyvern breathing a blizzard']],
    ['iceknight', 'frost', 'Guardian', 'epic', ['Riddi', 'Riddal', 'Riddalok'], ['black-knight-helm', 'mounted-knight', 'black-knight-helm'], 'It swore to guard the north, and it has never once been warm.', ['a small knight in a helmet of ice', 'a knight in frost plate with an icicle sword', 'a towering paladin in glacier armor with a frozen tower shield']],
    ['hailimp', 'frost', 'Trickster', 'common', ['Hakki', 'Hakkan', 'Hakkanane'], ['imp', 'imp-laugh', 'devil-mask'], 'It throws snowballs with rocks in them.', ['a small blue imp juggling hailstones', 'a grinning goblin in a sleet cloak', 'a capering jester spirit with a blizzard hat and ice bells']],
    ['frostnaga', 'frost', 'Caster', 'common', ['Slanzi', 'Slanzul', 'Slanzulon'], ['snake', 'rattlesnake', 'snake'], 'Its breath leaves frost flowers on every stone.', ['a small pale adder with frost scales', 'a long python with crystal ice patterns', 'a serpent sorcerer with a frozen crown and icy staff']],
    // ---- light ----
    ['halocat', 'light', 'Healer', 'common', ['Purri', 'Purrund', 'Purrundul'], ['cat', 'cat', 'hollow-cat'], 'It sleeps in temple windows where the light is warmest.', ['a small white kitten with a glowing tail tip', 'a cat with a small golden halo', 'an elegant temple cat with a sun disc and golden jewelry']],
    ['prismpeacock', 'light', 'Caster', 'rare', ['Pavvo', 'Pavven', 'Pavvenok'], ['parrot-head', 'parrot-head', 'parrot-head'], 'When it opens its tail, rainbows appear.', ['a small chick with prism feathers', 'a peacock with crystal tail feathers', 'a magnificent peacock with a tail of rainbow light']],
    ['dawnbee', 'light', 'Guardian', 'common', ['Hummi', 'Hummesk', 'Hummeskok'], ['bee', 'bee', 'beehive'], 'Its honey glows and tastes like a summer morning.', ['a small fuzzy bee with golden light', 'a bee knight with a honeycomb shield', 'a regal bee queen with a crown of sunlit honeycomb']],
    ['haloram', 'light', 'Tank', 'rare', ['Widdi', 'Widdarn', 'Widdarnyr'], ['ram', 'ram-profile', 'ram'], 'Its wool is so bright that it lights up the night pasture.', ['a fluffy lamb with a glowing halo', 'a ram with golden curled horns and shining wool', 'a ram with starlit wool and halo horns']],
    ['lanternbug', 'light', 'Striker', 'common', ['Lykko', 'Lykkan', 'Lykkanum'], ['flying-beetle', 'flying-beetle', 'scarab-beetle'], 'It flashes so bright it can blind a wolf.', ['a small bug with a lantern belly', 'a beetle with a glowing golden shell', 'a big beetle that blazes like a small sun']],
    ['auroradeer', 'light', 'Healer', 'rare', ['Revi', 'Reval', 'Revalum'], ['deer', 'deer', 'stag-head'], 'It only appears on the clearest nights.', ['a small fawn with starry spots', 'a deer with ribbons of aurora in its antlers', 'a majestic stag with antlers full of stars']],
    ['lumenknight', 'light', 'Guardian', 'rare', ['Paggi', 'Paggor', 'Paggoresh'], ['mounted-knight', 'black-knight-helm', 'angel-outfit'], 'It carries a lantern that never goes out.', ['a small page holding a glowing lantern', 'a knight in white armor with a lantern shield', 'a shining paladin with wings of light and a sun lance']],
    ['starling', 'light', 'Striker', 'rare', ['Stirri', 'Stirran', 'Stirranok'], ['hummingbird', 'hummingbird', 'eagle-emblem'], 'It flies in a streak of light, like a falling star.', ['a tiny chick with star-shaped feathers', 'a sleek starling with glittering wings', 'a bird of light trailing a comet tail']],
    ['templemonkey', 'light', 'Trickster', 'common', ['Mikko', 'Mikkul', 'Mikkulane'], ['gorilla', 'gorilla', 'monk-face'], 'It steals offerings from shrines but always returns them.', ['a small golden monkey with bright eyes', 'a monkey with temple jewelry and a staff', 'a wise monkey sage floating on a sun cloud']],
    ['crystalunicorn', 'light', 'Healer', 'epic', ['Einhi', 'Einhul', 'Einhulis'], ['unicorn', 'unicorn', 'pegasus'], 'Its horn can heal any wound, but only once a day.', ['a small foal with a tiny crystal horn', 'a unicorn with a clear crystal horn and shining mane', 'a radiant unicorn with a dawn-light mane and wings of light']],
    ['heliodrake', 'light', 'Dragon', 'epic', ['Helo', 'Helan', 'Helanyr'], ['dragon-head', 'wyvern', 'double-dragon'], 'It flies so high that it touches the sun, and comes back brighter.', ['a small white-gold dragon hatchling with sun rays', 'a drake with golden scales and a radiant crest', 'a majestic dragon with a crown of sunlight and golden wings']],
    ['mirrorwisp', 'light', 'Trickster', 'rare', ['Spieli', 'Spielarn', 'Spielarneth'], ['fairy', 'floating-ghost', 'star-swirl'], 'Look into it and you will see yourself waving back, a little late.', ['a small floating mote like a shard of mirror', 'a wisp made of many tiny mirrors', 'a large spirit of swirling mirror panes reflecting light']],
    ['sunjaguar', 'light', 'Assassin', 'epic', ['Jagga', 'Jaggath', 'Jaggathul'], ['tiger-head', 'tiger', 'tiger-head'], 'It hunts at noon, when shadows are shortest.', ['a small golden cub with sun spots', 'a jaguar with glowing golden rosettes', 'a fierce jaguar of pure sunlight with blazing eyes']],
    ['haloelephant', 'light', 'Tank', 'common', ['Olli', 'Ollarn', 'Ollarnesh'], ['elephant', 'elephant', 'elephant'], 'It never forgets a kindness.', ['a small elephant calf with a glowing forehead', 'an elephant with golden halo tusks', 'a huge elephant with a shrine on its back']],
    // ---- shadow ----
    ['gloomrat', 'shadow', 'Trickster', 'common', ['Ratti', 'Rattek', 'Rattekesh'], ['rat', 'rat', 'rat'], 'Where one of them goes, a hundred follow.', ['a small grey rat with glowing violet eyes', 'a ragged rat with a cloak of shadow', 'a crowned rat king on a throne of shadow rats']],
    ['hexowl', 'shadow', 'Caster', 'common', ['Hexi', 'Hexarn', 'Hexarnane'], ['barn-owl', 'owl', 'barn-owl'], 'It hoots once for each curse in the room.', ['a small dark owlet with rune eyes', 'an owl with violet hex marks on its wings', 'a large owl with a pointed hat of feathers and floating runes']],
    ['dreadhound', 'shadow', 'Striker', 'rare', ['Gurri', 'Gurresk', 'Gurreskis'], ['hound', 'hound', 'direwolf'], 'It follows the scent of fear.', ['a small black pup with red eyes', 'a lean hound with smoke fur and glowing eyes', 'a huge hound with a mane of black flame']],
    ['shademantis', 'shadow', 'Assassin', 'rare', ['Seggi', 'Seggar', 'Seggarax'], ['praying-mantis', 'praying-mantis', 'praying-mantis'], 'It is folded like a shadow until it strikes.', ['a small dark mantis nymph', 'a mantis with shadow scythes', 'a giant reaper mantis with eclipse blades and a dark halo']],
    ['tombgolem', 'shadow', 'Tank', 'rare', ['Grufto', 'Gruftul', 'Gruftulyr'], ['gargoyle', 'golem-head', 'gargoyle'], 'It was built to guard a tomb, and it still does, even after the tomb was gone.', ['a floating shard of tombstone with an eye', 'a golem of tombstones and violet fire', 'a colossal crypt guardian with a mausoleum on its back']],
    ['voidjelly', 'shadow', 'Caster', 'rare', ['Qualli', 'Quallath', 'Quallathul'], ['jellyfish', 'jellyfish', 'medusa-head'], 'It floats through the night air as if it were water.', ['a small dark jellyfish with starry spots', 'a jellyfish with long tentacles of night', 'a giant jellyfish whose bell holds a tiny galaxy']],
    ['banshee', 'shadow', 'Caster', 'epic', ['Klaggi', 'Klaggund', 'Klaggundum'], ['floating-ghost', 'witch-face', 'witch-face'], 'Its cry can be heard three valleys away.', ['a small wailing wisp of pale mist', 'a ghostly woman with flowing dark hair and a long cry', 'a ghost queen in a crown of wisps with a storm of ghosts']],
    ['marionette', 'shadow', 'Trickster', 'rare', ['Puppa', 'Puppek', 'Puppekis'], ['imp-laugh', 'imp-laugh', 'devil-mask'], 'Nobody knows who is pulling its strings.', ['a small puppet of shadow on thin strings', 'a creepy marionette with glowing joints', 'a puppeteer spirit with many dark strings and puppets']],
    ['nightmaresteed', 'shadow', 'Striker', 'epic', ['Mahri', 'Draugal', 'Draugalon'], ['horse-head', 'horse-head', 'horse-head'], 'Its hooves leave no prints, only bad dreams.', ['a small black foal with a smoky mane', 'a steed with a mane of black flame and burning eyes', 'a huge warhorse with dark armor and violet fire hooves']],
    ['grimtoad', 'shadow', 'Healer', 'common', ['Krotti', 'Krottan', 'Krottanul'], ['toad-teeth', 'frog', 'frog-prince'], 'Its warts are lucky, if you are a witch.', ['a small dark toad with violet spots', 'a toad with a cauldron-shaped back', 'a big witch toad with a pointed hat and potion bubbles']],
    ['umbradrake', 'shadow', 'Dragon', 'epic', ['Schatti', 'Schattath', 'Schattathul'], ['spiked-dragon-head', 'wyvern', 'double-dragon'], 'It hides the sun behind its wings when it is angry.', ['a small black dragon hatchling with violet eyes', 'a drake with shadow scales and smoke wings', 'a vast dragon with a dark sun behind its head']],
    ['boneknight', 'shadow', 'Guardian', 'common', ['Knochi', 'Knocharn', 'Knocharnyr'], ['skeleton', 'black-knight-helm', 'black-knight-helm'], 'It keeps its oath long after its life ran out.', ['a small skeleton squire with a rusty helmet', 'a skeleton knight in dark armor with a bone shield', 'a towering skeletal knight with a violet flame sword']],
    ['creepvine', 'shadow', 'Brawler', 'common', ['Kletta', 'Klettor', 'Klettoresh'], ['tentacles-skull', 'tentacles-skull', 'tentacles-skull'], 'It grows only in the dark, and it grows fast.', ['a small dark sprout with a single eye', 'a twisting vine creature with thorny tendrils', 'a huge treant with dark vines and glowing eyes']]
  ];

  var LORE = root.SPIRIT_LORE || (root.SPIRIT_LORE = {});
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var skipped = [];
  NEW.forEach(function (r, i) {
    if (E.allyDef(r[0])) { skipped.push(r[0]); return; }
    I.addSpirit([r[0], r[1], r[2], r[3], r[4], r[5], r[6]], false);
    var d = E.allyDef(r[0]); if (!d) return;
    d.land = 0; d.v54 = 1; d.looks = r[7];
    if (!LORE[r[0]]) LORE[r[0]] = { lore: r[6] + ' ' + ['Hunters in the old stories knew it well.', 'Few have seen one up close.', 'Townsfolk leave out small gifts for it.', 'It is easy to find and hard to keep.', 'The guild keeps notes on every one that is seen.'][i % 5],
      forms: [cap(r[7][0]) + '.', 'It grows into ' + r[7][1] + '.', 'At its peak it becomes ' + r[7][2] + '.'] };
  });

  // every Mythos form gets a name of its own: later lines that repeat an earlier name are renamed
  var renamed = [];
  (function () {
    var AF = I.ALLY_FORMS || {}, seen = {}, ADJ = { fire: ['Ember', 'Cinder', 'Scorch', 'Kiln', 'Flare'], water: ['Tide', 'Brine', 'Reef', 'Surf', 'Lagoon'], earth: ['Crag', 'Loam', 'Granite', 'Flint', 'Moss'],
      storm: ['Gale', 'Squall', 'Nimbus', 'Zephyr', 'Static'], frost: ['Rime', 'Floe', 'Sleet', 'Hail', 'Polar'], light: ['Gilded', 'Dawn', 'Lumen', 'Glimmer', 'Halo'], shadow: ['Gloom', 'Murk', 'Dusk', 'Hollow', 'Umbra'] };
    E.ALLIES.forEach(function (a) {
      var fs = AF[a.id]; if (!fs) return;
      [{ name: a.name, base: 1 }].concat(fs.slice(1)).forEach(function (F, fi) {
        if (!F || !F.name) return;
        if (!seen[F.name]) { seen[F.name] = 1; return; }
        var last = F.name.split(' ').slice(-1)[0], ad = ADJ[a.el] || ADJ.fire, nn = null;
        for (var k = 0; k < ad.length && !nn; k++) { var c = ad[k] + ' ' + last; if (!seen[c]) nn = c; }
        if (!nn) nn = ad[0] + ' ' + F.name;
        renamed.push(F.name + ' > ' + nn); if (F.base) a.name = nn; F.name = nn; seen[nn] = 1;
      });
    });
  })();

  // ---------- the overhaul: every line joins the web ----------
  var STYLES = ['fury', 'bulwark', 'swift', 'blight', 'radiant', 'tempest'];
  var ROLE_STYLE = { Tank: ['bulwark', 'radiant'], Guardian: ['bulwark', 'tempest'], Healer: ['radiant', 'bulwark'], Caster: ['blight', 'tempest'], Assassin: ['swift', 'blight'],
    Trickster: ['swift', 'radiant'], Striker: ['fury', 'swift'], Brawler: ['fury', 'bulwark'], Dragon: ['tempest', 'fury'] };
  var ELW = {
    fire: { a: ['Ember', 'Cinder', 'Ash', 'Magma', 'Flare', 'Pyre', 'Scorch', 'Kiln', 'Blaze', 'Char', 'Smolder', 'Brand'], f: ['glowing ember seams', 'a mane of slow flame', 'smoking coal plates', 'trails of sparks', 'a molten core showing through its chest'] },
    water: { a: ['Tide', 'Brine', 'Surf', 'Reef', 'Deep', 'Rain', 'Spray', 'Current', 'Lagoon', 'Foam', 'Riptide', 'Pearl'], f: ['streams of flowing water', 'coral growths', 'a cloak of sea foam', 'glowing deep-sea spots', 'pearl and shell armor'] },
    earth: { a: ['Stone', 'Crag', 'Moss', 'Granite', 'Root', 'Clay', 'Quartz', 'Dune', 'Boulder', 'Iron', 'Loam', 'Flint'], f: ['moss-covered stone plates', 'crystal growths', 'thick roots wrapped around it', 'cracked granite armor', 'glowing gem veins'] },
    storm: { a: ['Volt', 'Gale', 'Thunder', 'Static', 'Squall', 'Arc', 'Tempest', 'Spark', 'Cyclone', 'Nimbus', 'Zephyr', 'Bolt'], f: ['crackling blue lightning', 'storm clouds around it', 'wind spiraling around its body', 'glowing arc lines', 'a crown of thunderheads'] },
    frost: { a: ['Rime', 'Frost', 'Glacier', 'Sleet', 'Hail', 'Snow', 'Ice', 'Floe', 'Aurora', 'Winter', 'Crystal', 'Polar'], f: ['ice crystal spikes', 'a coat of frost', 'falling snow around it', 'glacier armor', 'aurora light along its back'] },
    light: { a: ['Halo', 'Dawn', 'Sun', 'Gilded', 'Radiant', 'Prism', 'Star', 'Lumen', 'Glimmer', 'Noon', 'Solar', 'Bright'], f: ['a golden halo', 'rays of holy light', 'gilded armor', 'prism feathers splitting light', 'a glowing sun sigil'] },
    shadow: { a: ['Umbra', 'Gloom', 'Dusk', 'Night', 'Hex', 'Shade', 'Void', 'Grave', 'Eclipse', 'Murk', 'Wraith', 'Hollow'], f: ['violet smoke', 'glowing rune marks', 'a cloak of shadow', 'dark wisps around it', 'eyes like violet embers'] }
  };
  var STYLE_W = {
    fury: { n: ['Ravager', 'Berserker', 'Warlord', 'Brute', 'Fang'], l: ['fierce', 'battle-scarred', 'muscular'] },
    bulwark: { n: ['Warden', 'Bulwark', 'Aegis', 'Sentinel', 'Bastion'], l: ['heavily armored', 'shield-bearing', 'stout'] },
    swift: { n: ['Strider', 'Phantom', 'Dancer', 'Runner', 'Blade'], l: ['sleek', 'slender', 'quick'] },
    blight: { n: ['Hexer', 'Witch', 'Bane', 'Curse', 'Mystic'], l: ['sinister', 'rune-marked', 'eerie'] },
    radiant: { n: ['Sage', 'Oracle', 'Saint', 'Keeper', 'Herald'], l: ['serene', 'glowing', 'graceful'] },
    tempest: { n: ['Tyrant', 'Sovereign', 'Overlord', 'Monarch', 'Colossus'], l: ['towering', 'majestic', 'overwhelming'] }
  };
  function h(t) { var x = 0; for (var i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) | 0; return Math.abs(x); }
  var taken = {};
  function seenName(n) { taken[n] = 1; }
  E.ALLIES.forEach(function (a) { ['0', '1', '2'].forEach(function (f) { var F = E.formOf(a.id, +f, 'a'); if (F) seenName(F.name); }); seenName(a.name); });
  Object.keys(W.ROUTES).forEach(function (k) { var R = W.ROUTES[k]; ['b1', 'b2', 'c2'].forEach(function (q) { if (R[q]) seenName(R[q].name); }); });
  Object.keys(W.CONV).forEach(function (k) { seenName(W.CONV[k].name); });
  Object.keys(W.ULT).forEach(function (k) { seenName(W.ULT[k].name); });
  function uniq(cands) { for (var i = 0; i < cands.length; i++) if (!taken[cands[i]]) { taken[cands[i]] = 1; return cands[i]; } var n = cands[0] + ' II'; taken[n] = 1; return n; }
  function bodyWord(a) {
    var n = (E.formOf(a.id, 0, 'a') || {}).name || a.name, w = n.replace(/,.*$/, '').split(' ');
    return w[w.length - 1];
  }
  function finalWord(a) { var n = (E.formOf(a.id, 2, 'a') || {}).name || a.name; var w = n.replace(/,.*$/, '').split(' '); return w[w.length - 1]; }
  var STAT_FOR = { fury: 'STR', bulwark: 'VIT', swift: 'AGI', blight: 'INT', radiant: 'INT', tempest: 'PER' };
  var lines = E.ALLIES.filter(function (a) { return !a.legend && !a.mythic && !a.secret && a.el; });
  var added = 0;
  lines.forEach(function (a) {
    W.LINE_EL[a.id] = W.LINE_EL[a.id] || a.el;
    if (W.ROUTES[a.id]) return;
    var hh = h(a.id), ew = ELW[a.el] || ELW.fire, st = ROLE_STYLE[a.role] || ['fury', 'swift'], sb = st[0], sc = st[1];
    var bw = bodyWord(a), fw = finalWord(a), A1 = ew.a[hh % ew.a.length], A2 = ew.a[(hh >> 3) % ew.a.length], A3 = ew.a[(hh >> 6) % ew.a.length];
    var nb1 = uniq([A1 + ' ' + bw, A2 + ' ' + bw, A1 + 'back ' + bw]);
    var nb2 = uniq([A1 + ' ' + STYLE_W[sb].n[hh % 5], A2 + ' ' + bw + ' ' + STYLE_W[sb].n[(hh >> 2) % 5], A3 + ' ' + STYLE_W[sb].n[(hh >> 4) % 5]]);
    var nc2 = uniq([A3 + ' ' + fw + ' ' + STYLE_W[sc].n[(hh >> 5) % 5], A2 + ' ' + STYLE_W[sc].n[(hh >> 1) % 5], A3 + ' ' + bw + ' ' + STYLE_W[sc].n[hh % 5]]);
    var body = bw.toLowerCase(), F1 = ew.f[hh % ew.f.length], F2 = ew.f[(hh >> 2) % ew.f.length], F3 = ew.f[(hh >> 4) % ew.f.length];
    var lb1 = 'a ' + STYLE_W[sb].l[hh % 3] + ' young ' + body + ' with ' + F1, lb2 = 'a ' + STYLE_W[sb].l[(hh >> 1) % 3] + ' ' + body + ' ' + STYLE_W[sb].n[hh % 5].toLowerCase() + ' with ' + F2, lc2 = 'a ' + STYLE_W[sc].l[(hh >> 2) % 3] + ' ' + body + ' ' + STYLE_W[sc].n[(hh >> 5) % 5].toLowerCase() + ' with ' + F3;
    var SB = W.STYLE[sb], SC = W.STYLE[sc], els = Object.keys(ELW).filter(function (e) { return e !== a.el; });
    var condB = (hh % 3 === 0) ? { t: 'el', el: els[hh % els.length] } : { t: 'stat', k: STAT_FOR[sb], n: 24 + hh % 8 };
    var condC = (hh % 2 === 0) ? { t: 'stat', k: STAT_FOR[sc], n: 34 + (hh >> 3) % 10 } : { t: 'bond', n: 6 + hh % 3 };
    W.ROUTES[a.id] = {
      b1: { r: 'b', stage: 1, name: nb1, look: lb1, style: sb, perks: SB.mid, desc: cap(lb1) + '. ' + SB.d[0], cond: condB, v54: 1 },
      b2: { r: 'b', stage: 2, name: nb2, look: lb2, style: sb, perks: SB.fin, desc: cap(lb2) + '. ' + SB.d[1], cond: { t: 'none' }, v54: 1 },
      c2: { r: 'c', stage: 2, name: nc2, look: lc2, style: sc, perks: SC.fin, desc: cap(lc2) + '. ' + SC.d[1], cond: condC, v54: 1 }
    };
    added++;
  });

  // shared final forms: two more per element, so every line has one
  var MORE_CONV = {
    magmabehemoth: { name: 'Ghorvulk', el: 'fire', look: 'a hulking beast of cooling magma with a volcano crown', style: 'bulwark', cond: { t: 'stat', k: 'VIT', n: 36 } },
    emberkitsune: { name: 'Kasuvri', el: 'fire', look: 'a nine-tailed flame fox spirit with lantern tails', style: 'swift', cond: { t: 'stat', k: 'AGI', n: 34 } },
    abyssalhydra: { name: 'Vorthalos', el: 'water', look: 'a five-headed sea hydra rising from a dark whirlpool', style: 'blight', cond: { t: 'stat', k: 'INT', n: 36 } },
    tidekirin: { name: 'Seikaru', el: 'water', look: 'a graceful kirin running across waves with a mane of spray', style: 'radiant', cond: { t: 'bond', n: 8 } },
    worldtortoise: { name: 'Ouroghal', el: 'earth', look: 'a giant tortoise carrying a small forest and a temple on its shell', style: 'radiant', cond: { t: 'bond', n: 8 } },
    quakemanticore: { name: 'Grondavar', el: 'earth', look: 'a manticore of stone with a crystal scorpion tail', style: 'fury', cond: { t: 'stat', k: 'STR', n: 36 } },
    thunderbird: { name: 'Tonathrul', el: 'storm', look: 'a huge thunderbird with lightning wings and a storm crest', style: 'fury', cond: { t: 'stat', k: 'STR', n: 36 } },
    voltwyrm: { name: 'Thrennix', el: 'storm', look: 'a long electric wyrm coiled around a storm cloud', style: 'blight', cond: { t: 'bond', n: 8 } },
    auroragolem: { name: 'Fjallgor', el: 'frost', look: 'a tall golem of clear ice with aurora light inside it', style: 'bulwark', cond: { t: 'bond', n: 8 } },
    snowsphinx: { name: 'Hjalmira', el: 'frost', look: 'a winged sphinx of snow and ice with a riddle in its eyes', style: 'radiant', cond: { t: 'stat', k: 'INT', n: 36 } },
    sunpegasus: { name: 'Halvarion', el: 'light', look: 'a white pegasus with wings of sunrise light', style: 'swift', cond: { t: 'stat', k: 'AGI', n: 36 } },
    celestialsphinx: { name: 'Sefirael', el: 'light', look: 'a golden sphinx with a starry mane and halo', style: 'bulwark', cond: { t: 'stat', k: 'VIT', n: 36 } },
    voidwraith: { name: 'Ombrathel', el: 'shadow', look: 'a tall wraith lord with a cloak of the night sky', style: 'blight', cond: { t: 'stat', k: 'INT', n: 36 } },
    shadowkirin: { name: 'Morrikai', el: 'shadow', look: 'a dark kirin with smoke hooves and a violet flame mane', style: 'swift', cond: { t: 'bond', n: 8 } }
  };
  Object.keys(MORE_CONV).forEach(function (k) { if (!W.CONV[k]) { W.CONV[k] = MORE_CONV[k]; seenName(MORE_CONV[k].name); } });

  // re-link the whole web: cross partners and shared forms for every line
  (function () {
    var RING = ['fire', 'earth', 'storm', 'water', 'frost', 'light', 'shadow'], byEl = {}, ids = lines.map(function (a) { return a.id; });
    ids.forEach(function (id) { var el = W.LINE_EL[id]; (byEl[el] = byEl[el] || []).push(id); });
    Object.keys(W.CROSS).forEach(function (k) { delete W.CROSS[k]; });
    ids.forEach(function (id) {
      var el = W.LINE_EL[id], list = byEl[el], i = list.indexOf(id), to;
      if (i % 2 === 0 && list.length > 1) to = list[(i + 1) % list.length];
      else { var nl = byEl[RING[(RING.indexOf(el) + 1) % RING.length]] || list; to = nl[(i * 3 + 1) % nl.length]; }
      if (to === id) to = list[(i + 2) % list.length];
      W.CROSS[id] = { to: to, cond: { t: 'with', id: to } };
    });
    var cbe = {}; Object.keys(W.CONV).forEach(function (k) { (cbe[W.CONV[k].el] = cbe[W.CONV[k].el] || []).push(k); });
    Object.keys(W.CONV_OF).forEach(function (k) { delete W.CONV_OF[k]; });
    var cnt = {};
    ids.forEach(function (id) { var el = W.LINE_EL[id], c = cbe[el]; if (!c) return; cnt[el] = (cnt[el] || 0) + 1; W.CONV_OF[id] = c[cnt[el] % c.length]; });
  })();

  // ultimate forms: every rare, epic, legendary and mythic line, each a brand-new Mythos of its own
  var ULT_ARCH = {
    fire: ['Phoenix', 'Ifrit', 'Chimera', 'Salamander King', 'Sun Wyrm', 'Volcano Titan', 'Flame Kirin', 'Pyre Seraph', 'Inferno Hydra', 'Paddrakon', 'Cinder Roc', 'Blaze Archon'],
    water: ['Leviathan', 'Sea Kirin', 'Tide Seraph', 'Kraken Emperor', 'Abyss Hydra', 'Coral Titan', 'Pearl Dragon', 'Maelstrom Archon', 'Ocean Sphinx', 'Deep Behemoth', 'Wave Roc', 'Tsunami Wyrm'],
    earth: ['World Titan', 'Gaia Behemoth', 'Stone Kirin', 'Crystal Wyrm', 'Mountain Archon', 'Root Colossus', 'Gem Sphinx', 'Quake Hydra', 'Meskan', 'Iron Chimera', 'Grove Seraph', 'Desert Emperor'],
    storm: ['Thunder Archon', 'Storm Kirin', 'Hvaloreth', 'Tempest Roc', 'Lightning Wyrm', 'Cyclone Titan', 'Volt Chimera', 'Storm Seraph', 'Thunder Hydra', 'Gale Sphinx', 'Heaven Behemoth', 'Arc Emperor'],
    frost: ['Glacier Titan', 'Ice Phoenix', 'Winter Kirin', 'Fylinuira', 'Frost Archon', 'Polar Behemoth', 'Snow Seraph', 'Blizzard Hydra', 'Crystal Sphinx', 'Rimebound Lord', 'Hail Roc', 'Permafrost Emperor'],
    light: ['Sun Seraph', 'Dawn Kirin', 'Halo Archon', 'Tindaros', 'Star Wyrm', 'Radiant Titan', 'Prism Sphinx', 'Holy Behemoth', 'Light Hydra', 'Gold Roc', 'Celestial Chimera', 'Noon Emperor'],
    shadow: ['Night Archon', 'Void Wyrm', 'Eclipse Seraph', 'Shadebound Lord', 'Grave Titan', 'Dread Hydra', 'Umbral Sphinx', 'Gloomborn Behemoth', 'Hex Chimera', 'Wraith Roc', 'Abyss Emperor', 'Gloom Phoenix']
  };
  var EPI = { fire: ['Eternal', 'Undying', 'Blazing', 'Crowned', 'Molten', 'First'], water: ['Endless', 'Abyssal', 'Ancient', 'Sunken', 'Tidal', 'Deep'], earth: ['Primeval', 'Ageless', 'Unbroken', 'Iron', 'Buried', 'Elder'], storm: ['Thundering', 'Boundless', 'Roaring', 'Skyborn', 'Wild', 'High'], frost: ['Everwinter', 'Silent', 'Frozen', 'Northern', 'Pale', 'Sleeping'], light: ['Radiant', 'Exalted', 'Dawnborn', 'Holy', 'Golden', 'Starborn'], shadow: ['Nameless', 'Hollow', 'Midnight', 'Forgotten', 'Veiled', 'Last'] };
  var ARCH_LOOK = { Phoenix: 'a giant firebird with long blazing tail plumes', Ifrit: 'a towering flame genie with horns and burning chains', Chimera: 'a three-headed chimera', 'Salamander King': 'a crowned giant salamander', 'Sun Wyrm': 'a long golden wyrm', 'Volcano Titan': 'a titan with a volcano for a head', 'Flame Kirin': 'a kirin with hooves of fire', 'Pyre Seraph': 'a six-winged seraph of flame', 'Inferno Hydra': 'a many-headed hydra of fire', 'Paddrakon': 'a colossal horned beast', 'Cinder Roc': 'a colossal bird of prey', 'Blaze Archon': 'an armored archon spirit with a crown of fire' };
  var STAT_U = ['STR', 'VIT', 'AGI', 'INT', 'PER'], used = {}, nu = 0;
  E.ALLIES.forEach(function (a) {
    if (W.ULT[a.id] || a.secret || !a.el) return;
    if (['rare', 'epic', 'legendary', 'mythic'].indexOf(a.rarity) < 0) return;
    var hh = h(a.id + 'u'), arch = ULT_ARCH[a.el] || ULT_ARCH.fire, ep = EPI[a.el] || EPI.fire, nm = null;
    for (var k = 0; k < arch.length * 6 && !nm; k++) { var cand = ep[(hh + Math.floor(k / arch.length)) % ep.length] + ' ' + arch[(hh + k) % arch.length]; if (!taken[cand] && !used[cand]) nm = cand; }
    if (!nm) nm = uniq([ep[0] + ' ' + arch[hh % arch.length] + ' of ' + bodyWord(a)]);
    used[nm] = 1; taken[nm] = 1;
    var ar = nm.split(' ').slice(1).join(' '), base = ARCH_LOOK[ar] || ('a colossal ' + ar.toLowerCase());
    var look = base + ' with ' + (ELW[a.el] || ELW.fire).f[hh % 5] + ', a brand new being born from the ' + bodyWord(a).toLowerCase() + ' line';
    var cond = a.rarity === 'rare' ? { t: 'stat', k: STAT_U[hh % 5], n: 50 + hh % 6 } : { t: 'bond', n: 9 + (a.legend || a.mythic ? 1 : 0) };
    W.ULT[a.id] = { name: nm, look: look, cond: cond, perks: { atkM: 1.2, hpM: 1.22, crit: 25, ward: 0.12, ult: true }, desc: cap(look) + '. Its ultimate form is a new Mythos of its own: far stronger, and it shields you as it fights.', v54: 1 };
    nu++;
  });
  W.V54 = { added: NEW.length - skipped.length, skipped: skipped, routes: added, ults: nu, renamed: renamed };
})(typeof window !== 'undefined' ? window : this);
