/* Ascend v5.1: branching evolution routes, level caps and rebirth. All names and forms are original to Ascend.
   Each regular spirit line has three routes:
     A: the forms it always had (base -> form 1 -> form 2)
     B: base -> form 1b -> form 2b   (form 1b opens with condition B; form 2b follows on its own)
     C: base -> form 1  -> form 2c   (form 2c opens with condition C)
   Conditions: el:<element> another spirit of that element in your party; with:<id> that spirit in your party;
   stat:<STAT>:<n> your hero stat at least n; bond:<n> this spirit's bond at least n. */
(function (root) {
  var E = root.Engine || (typeof module !== 'undefined' && module.exports ? null : null);
  // id: [1b name, 1b look, 2b name, 2b look, 2c name, 2c look, B style, C style, B condition, C condition]
  var T = {
    squire: ['Pellum', 'a knight in soot-grey plate with a lantern shield', 'Pellumar', 'a towering warden whose chest holds a burning lantern', 'Pellanthe', 'a pale knight with banner wings and a bell for a helm', 'bulwark', 'radiant', 'el:fire', 'stat:VIT:34'],
    wisp: ['Tilla', 'a moth made of slow orange flame', 'Tillaris', 'a great fire moth with stained-glass flame wings', 'Tinzhar', 'a calm flame Mythos with folded arms and a ring of coals', 'blight', 'radiant', 'el:shadow', 'bond:6'],
    archer: ['Skeli', 'a hooded frost hunter crouched low with a short bow', 'Skelvaine', 'a long-limbed ice archer with a crystal longbow and scope eye', 'Isgarde', 'an armored frost archer with a quiver of six bows', 'fury', 'tempest', 'stat:PER:26', 'el:storm'],
    colossus: ['Gorrik', 'a hunched golem of cracked brown stone', 'Gorrikath', 'a whale-sized stone beast with a mountain on its back', 'Gormgard', 'a bronze fortress golem with gate doors in its chest', 'tempest', 'bulwark', 'el:water', 'stat:VIT:38'],
    assassin: ['Kaivel', 'a slim shadow figure trailing grey smoke ribbons', 'Kaivelane', 'a shadow duelist with many floating dark blades', 'Kaithzar', 'a masked shadow reaper with a crescent blade', 'swift', 'fury', 'stat:AGI:28', 'with:shadecat'],
    wyrm: ['Vorska', 'a squat drake with glowing cracks along its back', 'Vorskathul', 'a huge armored fire dragon with chimney spines', 'Vornyx', 'a sleek fire wyvern leaving spiral flame trails', 'bulwark', 'tempest', 'el:earth', 'el:storm'],
    moth: ['Lusel', 'a soft grey moth with lantern eye-spots', 'Luselle', 'a giant pale moth glowing with moonlit dust', 'Luskorr', 'a dark moth with toxic green smoke wings', 'radiant', 'blight', 'el:light', 'bond:5'],
    stormhound: ['Kesvi', 'a lean wind dog with streaming silver fur', 'Kesvira', 'a long-legged wolf wrapped in a turning cyclone', 'Kestgrul', 'a heavy storm wolf with a lightning mane', 'swift', 'fury', 'stat:AGI:26', 'with:frostfang'],
    salamander: ['Zalvo', 'a quick red newt with flame frills', 'Zalvira', 'a nimble fire lizard dashing on its hind legs', 'Magorrok', 'a black glass lizard with a lava core', 'swift', 'bulwark', 'el:storm', 'stat:VIT:36'],
    lumen: ['Lumo', 'a tiny glowing Mythos holding a lantern seed', 'Aelorin', 'a floating light Mythos with a lantern in its chest and veils of light', 'Aelvaris', 'an armored winged light Mythos with a sun spear', 'radiant', 'fury', 'bond:5', 'stat:STR:38'],
    raven: ['Skrix', 'a crow with glowing purple rune feathers', 'Skrixal', 'a large dark corvid with orbiting rune circles', 'Skarleth', 'a sleek dark falcon diving with blade wings', 'blight', 'swift', 'el:shadow', 'stat:AGI:36'],
    frostgolem: ['Hasko', 'a round snow golem with icicle fists', 'Haskorrun', 'a rolling ice golem with grinding snow wheels', 'Haldiris', 'a tall clear-ice golem refracting rainbow light', 'tempest', 'radiant', 'el:storm', 'el:light'],
    fox: ['Vilu', 'a red fox carrying a paper lantern in its tail', 'Vilunae', 'an elegant fox with blue and orange twin flames', 'Vixrak', 'a sly black fox with ember-tipped ears', 'radiant', 'blight', 'el:light', 'el:shadow'],
    imp: ['Gibbo', 'a mischievous imp with a too-wide grin', 'Gibbolan', 'a capering fiend in a ragged harlequin cloak', 'Grikmaul', 'a horned fiend in a smoking crown and cape', 'swift', 'tempest', 'stat:AGI:26', 'el:fire'],
    eel: ['Oskel', 'a ringed eel with glowing suction mouth', 'Oskelvor', 'a long deep-sea serpent with glowing rings', 'Ondriva', 'a long serpent swimming through storm clouds', 'blight', 'tempest', 'el:water', 'bond:6'],
    lion: ['Rahko', 'a stocky golden cub with a rising-sun mane', 'Rahkorn', 'a lion in golden shield armor with a halo mane', 'Rahmvir', 'a sleek lion with blazing claws mid-pounce', 'bulwark', 'fury', 'stat:VIT:28', 'stat:STR:42'],
    yeti: ['Hulli', 'a small white yeti with a staff and prayer beads', 'Hullimar', 'a huge calm yeti meditating on floating ice', 'Humgrask', 'a roaring yeti with ice gauntlets', 'radiant', 'fury', 'bond:5', 'stat:STR:40'],
    hawk: ['Zikka', 'a small storm hawk crackling with blue sparks', 'Zikkaro', 'a slim falcon tracing zigzag lightning', 'Zirvaunt', 'a huge eagle with a crown of thunderheads', 'swift', 'tempest', 'stat:AGI:28', 'el:water'],
    cinderpup: ['Morbras', 'a grey pup with smoldering ember spots', 'Morbraskul', 'a shadowy wolf made of embers and drifting smoke', 'Aurbrask', 'a noble golden fire dog with a halo of flame', 'blight', 'radiant', 'el:shadow', 'el:light'],
    emberbeetle: ['Khollo', 'a round beetle rolling a glowing coal ball', 'Khollorak', 'a heavy rhino beetle with a red-hot horn', 'Khepessa', 'a regal golden scarab with a sun disk', 'fury', 'radiant', 'stat:STR:26', 'el:light'],
    pyreboar: ['Grisso', 'a boar puffing smoke from its tusks', 'Grissorak', 'a giant boar trailing a black ash storm', 'Grunvox', 'a boar with molten armor plates charging', 'tempest', 'fury', 'el:storm', 'stat:STR:40'],
    flarebat: ['Rhilo', 'a round bat with glowing ear lanterns', 'Rhiloven', 'a large bat with orange and violet wings', 'Rhazmor', 'a fierce red bat with burning fangs', 'radiant', 'fury', 'el:light', 'stat:AGI:38'],
    kilngolem: ['Kilri', 'a cheerful golem made of stacked clay pots', 'Kilriveth', 'a walking clay fortress with glazed tile armor', 'Brulvant', 'a dark iron golem with a glowing forge belly', 'bulwark', 'tempest', 'bond:5', 'el:fire'],
    hearthfinch: ['Pibbin', 'a tiny bird with spark-tipped feathers', 'Pibbinova', 'a bright bird bursting with colorful sparks', 'Pipphira', 'a young phoenix in a crown of soft flame', 'tempest', 'radiant', 'el:storm', 'bond:6'],
    scorchion: ['Sennik', 'a pale desert scorpion with a glass stinger', 'Sennikor', 'a massive armored scorpion half buried in sand', 'Skorvenna', 'a scorpion with a dripping burning venom tail', 'bulwark', 'blight', 'el:earth', 'el:shadow'],
    frostfang: ['Nebri', 'a pale blue pup wrapped in cold fog', 'Nebrivane', 'a ghostly wolf that is half mist', 'Rhengard', 'a heavy ice wolf with crystal armor fangs', 'swift', 'bulwark', 'stat:AGI:26', 'stat:VIT:38'],
    snowowl: ['Hoari', 'a fluffy owlet with frost-tipped feathers', 'Hoarisk', 'a sharp-eyed owl leaving swirling snow', 'Owlistel', 'a serene owl with constellation wings', 'tempest', 'radiant', 'el:storm', 'el:light'],
    glaciturtle: ['Pelvo', 'a small turtle with a shell full of tidepools', 'Pelvorine', 'a huge turtle with a coral reef on its shell', 'Tulmaelo', 'a tortoise spinning inside a water vortex', 'radiant', 'tempest', 'el:light', 'el:storm'],
    penguin: ['Slippi', 'a penguin belly-sliding with a scarf', 'Slippetar', 'a penguin captain with an ice-axe and coat', 'Pingauro', 'a regal penguin with aurora-colored crest', 'fury', 'radiant', 'stat:STR:26', 'el:light'],
    mammoth: ['Wullo', 'a shaggy brown calf with tiny tusks', 'Wullomar', 'a mammoth in ice-plate war armor', 'Mamuthun', 'a mammoth with lightning-crackling fur', 'bulwark', 'tempest', 'stat:VIT:28', 'el:storm'],
    walrus: ['Bubbo', 'a plump walrus blowing water bubbles', 'Bubbolan', 'a walrus elder holding a coral staff', 'Tuskferro', 'a scarred walrus with metal tusk caps', 'radiant', 'fury', 'el:light', 'stat:STR:38'],
    rimesquid: ['Inksa', 'a small squid trailing black ink clouds', 'Inksavor', 'a dark kraken with glowing violet eyes', 'Kalnauti', 'a spiral-shelled nautilus glowing pearl white', 'blight', 'radiant', 'el:shadow', 'el:light'],
    frostlynx: ['Whissa', 'a white lynx fading into snowfall', 'Whissaret', 'a translucent ghost lynx with frost eyes', 'Sylbrenn', 'a muscular lynx with ice blade claws', 'swift', 'fury', 'stat:AGI:28', 'stat:STR:40'],
    glacierstag: ['Florri', 'a fawn with frost flowers on its antlers', 'Florrirel', 'an ancient stag whose antlers are a frozen forest', 'Fjellkrona', 'a proud stag with huge crystal antlers', 'radiant', 'fury', 'bond:5', 'stat:STR:42'],
    sparkmouse: ['Fuzzo', 'a mouse with a sparking fuse tail', 'Fuzzorbo', 'a round mouse curled in a ball of lightning', 'Zipteso', 'a fluffy squirrel with coil-shaped tail', 'tempest', 'swift', 'el:fire', 'stat:AGI:36'],
    stormram: ['Fliri', 'a fluffy ram with storm-cloud wool', 'Flirinda', 'a giant ram whose wool is a raining thundercloud', 'Ramkorr', 'a ram with huge metal-banded horns charging', 'tempest', 'fury', 'el:water', 'stat:STR:40'],
    voltmantis: ['Cirro', 'a green mantis with glowing circuit lines', 'Cirrovik', 'a sleek mantis with four lightning scythes', 'Klikmun', 'a calm mantis with a halo of sparks', 'swift', 'radiant', 'stat:AGI:28', 'bond:6'],
    galefly: ['Brizi', 'a dragonfly with leaf-shaped wings', 'Brizimon', 'a large dragonfly dripping rain from its wings', 'Dazzvenk', 'a dragonfly with a spear-like lightning tail', 'tempest', 'fury', 'el:water', 'stat:PER:38'],
    stormjelly: ['Glubi', 'a pink jellyfish glowing softly', 'Glubiane', 'a huge jellyfish with ribbon tentacles of aurora light', 'Jubzzar', 'a long chain jellyfish sparking blue', 'radiant', 'tempest', 'el:light', 'el:storm'],
    boltbee: ['Honni', 'a round bee carrying glowing honey', 'Honnimara', 'a large bee with a honeycomb crown', 'Bizztek', 'a sharp yellow wasp with a lightning stinger', 'radiant', 'swift', 'bond:5', 'stat:AGI:36'],
    thunderbison: ['Tumbo', 'a calf kicking up a dust storm', 'Tumbovar', 'a great bison inside a roaring sandstorm', 'Bovgren', 'a bison with layered stone armor horns', 'tempest', 'bulwark', 'el:storm', 'stat:VIT:40'],
    skyray: ['Misro', 'a pale manta gliding through mist', 'Misrovane', 'a huge manta with rainbow-edged fins', 'Mantorra', 'a manta riding a cresting wave', 'radiant', 'tempest', 'el:light', 'el:storm'],
    dawnhare: ['Ombri', 'a lavender hare with star speckles', 'Ombrilope', 'a hare with crystal antlers at twilight', 'Lepiskai', 'a lean golden hare running in a streak of light', 'blight', 'swift', 'el:shadow', 'stat:AGI:36'],
    halohorn: ['Astri', 'a small foal with a star on its brow', 'Astrikir', 'a scaled light steed with a comet tail mane', 'Aurevale', 'an armored white horse with a glowing horn lance', 'tempest', 'bulwark', 'el:storm', 'stat:VIT:42'],
    glimmerfly: ['Dewi', 'a butterfly with dewdrop-clear wings', 'Dewimira', 'a butterfly whose wings scatter rainbow mirages', 'Flecksol', 'a blazing gold moth', 'radiant', 'fury', 'bond:5', 'el:fire'],
    gildswan: ['Perli', 'a white cygnet with pearl feathers', 'Perlunea', 'a silver swan gliding on a moonlit lake', 'Cygzar', 'a golden swan with lightning-edged wings', 'radiant', 'tempest', 'el:water', 'el:storm'],
    radianttiger: ['Prizo', 'a white cub with prismatic stripes', 'Prizauror', 'a tiger with flowing aurora stripes', 'Taigvorn', 'a muscular tiger in golden war paint', 'radiant', 'fury', 'el:frost', 'stat:STR:40'],
    sungargoyle: ['Verdi', 'a gargoyle overgrown with moss and flowers', 'Verdiwen', 'a large gargoyle with a garden growing on its wings', 'Gargzul', 'a gargoyle with a lightning rod horn', 'radiant', 'tempest', 'el:light', 'el:storm'],
    glinthog: ['Pebbo', 'a hedgehog with smooth pebble spines', 'Pebborch', 'a big round hedgehog with boulder spikes', 'Spikzar', 'a porcupine shooting gem quills', 'bulwark', 'tempest', 'stat:VIT:28', 'el:light'],
    solarbull: ['Brazzo', 'a calf with smoldering horns', 'Brazzotor', 'a bull carrying a giant brazier on its back', 'Tormino', 'a towering bull with a sun-disk horn crown', 'tempest', 'fury', 'el:fire', 'stat:STR:42'],
    shadecat: ['Smoki', 'a kitten made of curling smoke', 'Smokiven', 'a ghostly cat with nine floating tails', 'Mewkesh', 'a black panther with crescent claw blades', 'blight', 'fury', 'bond:5', 'stat:AGI:38'],
    cryptspider: ['Kindra', 'a spider with a glowing lantern abdomen', 'Kindravel', 'a large spider weaving webs of light', 'Kryposs', 'a bone-armored giant tarantula', 'radiant', 'bulwark', 'el:light', 'stat:VIT:38'],
    graveghost: ['Glimmo', 'a small ghost carrying a candle', 'Glimmorn', 'a ghost lord surrounded by floating wisps', 'Weelchor', 'three wailing ghost faces in tattered veils', 'radiant', 'tempest', 'el:light', 'el:storm'],
    nightviper: ['Verssk', 'a green viper with leaf scales', 'Versskarn', 'a huge basilisk with frilled leafy crest', 'Sesskhara', 'a black cobra with a solar eclipse hood', 'bulwark', 'fury', 'el:earth', 'stat:STR:40'],
    bogfrog: ['Lilli', 'a frog wearing a lily pad hat', 'Lillupa', 'a large toad meditating on a giant lotus', 'Ploprumm', 'a frog with storm cloud throat sac', 'radiant', 'tempest', 'bond:5', 'el:storm'],
    miretroll: ['Funga', 'a troll covered in glowing mushrooms', 'Fungarr', 'a giant troll whose back is a mushroom forest', 'Boggron', 'an ogre in rusted iron armor', 'blight', 'bulwark', 'el:shadow', 'stat:VIT:40'],
    abysscrab: ['Rillo', 'a crab with a coral garden shell', 'Rillorex', 'a giant crab with a coral crown and pearl claws', 'Krabhammur', 'a crab with a massive hammer claw', 'radiant', 'fury', 'el:light', 'stat:STR:40'],
    werewolf: ['Nylis', 'a silver-furred young lycan under moonlight', 'Nyliseth', 'a great silver lycan with a moon sigil on its chest', 'Nylgrath', 'a huge lycan with a red moon glow', 'radiant', 'fury', 'el:light', 'stat:STR:42']
  };
  var STYLE = {
    fury: { tag: 'Fury', mid: { atkM: 1.2, crit: 25 }, fin: { atkM: 1.35, crit: 35, critMult: 2.1 }, d: ['Hits much harder, and lands crits more often.', 'Its blows land with crushing force, and its crits cut deep.'] },
    bulwark: { tag: 'Bulwark', mid: { hpM: 1.25, guard: 0.2, taunt: 0.6 }, fin: { hpM: 1.4, guard: 0.3, taunt: 0.75, ward: 0.15 }, d: ['Sturdier. Draws attacks and shrugs off 20% of damage.', 'A living wall: draws attacks, shrugs off 30% and shields you.'] },
    swift: { tag: 'Swift', mid: { hits: 2, hitMult: 0.65 }, fin: { hits: 3, hitMult: 0.55, crit: 20 }, d: ['Strikes twice each turn.', 'Strikes three times a turn, quick and precise.'] },
    blight: { tag: 'Blight', mid: { curse: true, stCh: 0.3 }, fin: { curse: true, stCh: 0.45, aoe: true, aoeMult: 0.5 }, d: ['Curses what it hits and spreads its element more often.', 'Curses every enemy at once and spreads its element widely.'] },
    radiant: { tag: 'Radiant', mid: { heal: 5, cleanse: true }, fin: { heal: 7, cleanse: true, ward: 0.1, revive: 1 }, d: ['Heals you each turn and clears bad effects.', 'Heals and shields you, clears bad effects, and rises once if it falls.'] },
    tempest: { tag: 'Tempest', mid: { aoe: true, aoeMult: 0.6 }, fin: { aoe: true, aoeMult: 0.75, stCh: 0.25 }, d: ['Hits every enemy at once.', 'Sweeps every enemy with heavy blows that spread its element.'] }
  };
  var EL_NAME = { fire: 'Fire', water: 'Water', earth: 'Earth', storm: 'Storm', frost: 'Frost', light: 'Light', shadow: 'Shadow' };
  function parse(c) {
    var p = String(c).split(':');
    if (p[0] === 'el') return { t: 'el', el: p[1] };
    if (p[0] === 'with') return { t: 'with', id: p[1] };
    if (p[0] === 'stat') return { t: 'stat', k: p[1], n: +p[2] };
    if (p[0] === 'bond') return { t: 'bond', n: +p[1] };
    return { t: 'none' };
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var ROUTES = {};
  Object.keys(T).forEach(function (id) {
    var r = T[id], sb = STYLE[r[6]], sc = STYLE[r[7]];
    ROUTES[id] = {
      b1: { r: 'b', stage: 1, name: r[0], look: r[1], style: r[6], perks: sb.mid, desc: cap(r[1]) + '. ' + sb.d[0], cond: parse(r[8]) },
      b2: { r: 'b', stage: 2, name: r[2], look: r[3], style: r[6], perks: sb.fin, desc: cap(r[3]) + '. ' + sb.d[1], cond: { t: 'none' } },
      c2: { r: 'c', stage: 2, name: r[4], look: r[5], style: r[7], perks: sc.fin, desc: cap(r[5]) + '. ' + sc.d[1], cond: parse(r[9]) }
    };
  });
  // ---------- v5.3: new lines, a web across species, shared final forms and ultimate forms ----------
  // New mainland lines (their base data is in engine.js NEW_SPIRITS); these are their branch routes.
  var T2 = {
    tidefin: ['Darri', 'a sleek blue fish with coral fins', 'Darrovek', 'a shark with coral sword fins along its back', 'Finnwhirr', 'a shark wrapped in a spinning ring of water', 'swift', 'tempest', 'stat:AGI:26', 'el:storm'],
    mistotter: ['Puddi', 'an otter splashing in a glowing puddle', 'Puddivow', 'an otter riding a small rainbow arc', 'Ottelmur', 'a ghostly otter made of drifting fog', 'radiant', 'blight', 'bond:5', 'el:shadow'],
    reefdrake: ['Nacri', 'a small dragon with pearl scales', 'Nacrivane', 'a long dragon covered in shining pearl plates', 'Korrisurr', 'a sea dragon with thunderclouds around its horns', 'bulwark', 'tempest', 'el:light', 'el:storm'],
    thornbuck: ['Briari', 'a fawn with little thorny antlers', 'Briarvald', 'a great stag whose antlers grow into a thorn hedge', 'Brindfyre', 'an elk with antlers of crackling flame', 'bulwark', 'fury', 'stat:VIT:30', 'el:fire'],
    mossling: ['Sporu', 'a round puffball creature with mossy hair', 'Sporumir', 'a gentle old mushroom creature with a lantern cap', 'Mosblom', 'a deer-shaped treant covered in flowers', 'blight', 'radiant', 'el:shadow', 'bond:6'],
    quarrymole: ['Kolbo', 'a mole with soot-black fur and ember claws', 'Kolbrask', 'a big mole with glowing magma claws', 'Diggleo', 'a mole armored in clear diamond plates', 'fury', 'bulwark', 'el:fire', 'stat:VIT:32'],
    sandwyrm: ['Vitro', 'a sand worm with glassy segments', 'Vitrorin', 'a long wyrm with stained-glass scales', 'Dunsharr', 'a giant wyrm swimming through a sandstorm', 'radiant', 'tempest', 'el:light', 'el:storm'],
    geodeowl: ['Quarzi', 'an owlet with quartz feather tips', 'Quarzimeth', 'an owl with purple amethyst wings', 'Geovesh', 'a black glass owl with glowing rune eyes', 'radiant', 'blight', 'stat:INT:28', 'el:shadow']
  };
  Object.keys(T2).forEach(function (id) {
    var r = T2[id], sb = STYLE[r[6]], sc = STYLE[r[7]];
    ROUTES[id] = {
      b1: { r: 'b', stage: 1, name: r[0], look: r[1], style: r[6], perks: sb.mid, desc: cap(r[1]) + '. ' + sb.d[0], cond: parse(r[8]) },
      b2: { r: 'b', stage: 2, name: r[2], look: r[3], style: r[6], perks: sb.fin, desc: cap(r[3]) + '. ' + sb.d[1], cond: { t: 'none' } },
      c2: { r: 'c', stage: 2, name: r[4], look: r[5], style: r[7], perks: sc.fin, desc: cap(r[5]) + '. ' + sc.d[1], cond: parse(r[9]) }
    };
  });
  var LINE_EL = { squire: 'light', wisp: 'fire', archer: 'frost', colossus: 'earth', assassin: 'shadow', wyrm: 'fire', moth: 'shadow', stormhound: 'storm', salamander: 'fire', lumen: 'light', raven: 'shadow', frostgolem: 'frost', fox: 'fire', imp: 'shadow', eel: 'storm', lion: 'light', yeti: 'frost', hawk: 'storm', cinderpup: 'fire', emberbeetle: 'fire', pyreboar: 'fire', flarebat: 'fire', kilngolem: 'earth', hearthfinch: 'fire', scorchion: 'fire', frostfang: 'frost', snowowl: 'frost', glaciturtle: 'water', penguin: 'frost', mammoth: 'frost', walrus: 'water', rimesquid: 'water', frostlynx: 'frost', glacierstag: 'frost', sparkmouse: 'storm', stormram: 'storm', voltmantis: 'storm', galefly: 'storm', stormjelly: 'storm', boltbee: 'storm', thunderbison: 'earth', skyray: 'water', dawnhare: 'light', halohorn: 'light', glimmerfly: 'light', gildswan: 'light', radianttiger: 'light', sungargoyle: 'earth', glinthog: 'earth', solarbull: 'light', shadecat: 'shadow', cryptspider: 'shadow', graveghost: 'shadow', nightviper: 'shadow', bogfrog: 'water', miretroll: 'earth', abysscrab: 'water', werewolf: 'shadow',
    tidefin: 'water', mistotter: 'water', reefdrake: 'water', thornbuck: 'earth', mossling: 'earth', quarrymole: 'earth', sandwyrm: 'earth', geodeowl: 'earth' };
  // Cross routes: a line's second form can cross into another species' final form when that species fights beside it.
  // Partners are neighbours in an element ring, so the routes join up into a web across every element.
  var RING = ['fire', 'earth', 'storm', 'water', 'frost', 'light', 'shadow'];
  var CROSS = {};
  (function () {
    var byEl = {}; Object.keys(LINE_EL).forEach(function (id) { (byEl[LINE_EL[id]] = byEl[LINE_EL[id]] || []).push(id); });
    Object.keys(LINE_EL).forEach(function (id, n) {
      var el = LINE_EL[id], list = byEl[el], i = list.indexOf(id);
      // every other line crosses inside its element, the rest into the next element on the ring
      var to;
      if (i % 2 === 0 && list.length > 1) to = list[(i + 1) % list.length];
      else { var nl = byEl[RING[(RING.indexOf(el) + 1) % RING.length]]; to = nl[i % nl.length]; }
      if (to === id) to = list[(i + 2) % list.length];
      CROSS[id] = { to: to, cond: { t: 'with', id: to } };
    });
  })();
  // Shared final forms: several species of one element can grow into the same form.
  var CONV = {
    pyrechimera: { name: 'Pyrrakor', el: 'fire', look: 'a three-headed lion, goat and serpent chimera wreathed in flame', style: 'tempest', cond: { t: 'stat', k: 'STR', n: 36 } },
    sunroc: { name: 'Aurekai', el: 'fire', look: 'a giant bird of prey with wings of molten gold fire', style: 'fury', cond: { t: 'bond', n: 7 } },
    tidalchimera: { name: 'Maelivar', el: 'water', look: 'a chimera of shark, crab and sea serpent made of surf', style: 'tempest', cond: { t: 'stat', k: 'VIT', n: 34 } },
    coralcolossus: { name: 'Rhodrakor', el: 'water', look: 'a huge sea turtle carrying a living coral castle', style: 'bulwark', cond: { t: 'bond', n: 7 } },
    ironroot: { name: 'Dravvagor', el: 'earth', look: 'a giant beast of stone and iron roots with moss on its back', style: 'bulwark', cond: { t: 'stat', k: 'VIT', n: 38 } },
    gemback: { name: 'Bazmorath', el: 'earth', look: 'a great lizard with a ridge of glowing gemstones', style: 'blight', cond: { t: 'bond', n: 7 } },
    thunderchimera: { name: 'Zarkhimon', el: 'storm', look: 'a chimera of wolf, ram and eagle crackling with lightning', style: 'tempest', cond: { t: 'stat', k: 'AGI', n: 36 } },
    stormqilin: { name: 'Raishuun', el: 'storm', look: 'a qilin with a crown of storm clouds and lightning hooves', style: 'swift', cond: { t: 'bond', n: 7 } },
    rimechimera: { name: 'Vintrax', el: 'frost', look: 'a chimera of bear, owl and serpent carved from blue ice', style: 'tempest', cond: { t: 'stat', k: 'VIT', n: 36 } },
    frostwyvern: { name: 'Vyskal', el: 'frost', look: 'a white wyvern with wings like sheets of frost', style: 'fury', cond: { t: 'bond', n: 7 } },
    dawnqilin: { name: 'Eoshiran', el: 'light', look: 'a golden qilin with a mane of sunrise light', style: 'radiant', cond: { t: 'stat', k: 'INT', n: 34 } },
    prismgriffin: { name: 'Iridrael', el: 'light', look: 'a griffin with prism crystal feathers splitting light into rainbows', style: 'swift', cond: { t: 'bond', n: 7 } },
    umbralchimera: { name: 'Nokthrax', el: 'shadow', look: 'a chimera of panther, bat and viper made of living shadow', style: 'blight', cond: { t: 'stat', k: 'AGI', n: 34 } },
    nightmanticore: { name: 'Draumoth', el: 'shadow', look: 'a manticore with bat wings and a scorpion tail of violet smoke', style: 'fury', cond: { t: 'bond', n: 7 } }
  };
  var CONV_OF = {};
  (function () {
    var byEl = {}; Object.keys(CONV).forEach(function (k) { (byEl[CONV[k].el] = byEl[CONV[k].el] || []).push(k); });
    var cnt = {};
    Object.keys(LINE_EL).forEach(function (id) { var el = LINE_EL[id], c = byEl[el]; if (!c) return; cnt[el] = (cnt[el] || 0) + 1; CONV_OF[id] = c[cnt[el] % c.length]; });
  })();
  // Ultimate forms: a 4th stage for the strongest lines, reached at Lv 50 from any of the line's own final forms.
  // [name, look, condition]
  var ULT = {
    squire: ['Pellandrion', 'a towering knight king in radiant plate with a cathedral-shaped shield', 'bond:8'],
    archer: ['Isvaurel', 'a frost archer spirit with wings of aurora light and a bow of ice', 'stat:PER:50'],
    colossus: ['Gormarul', 'a colossal stone and steel titan carrying a mountain range', 'stat:VIT:55'],
    assassin: ['Kaithanox', 'a shadow reaper wrapped in a black sun with a crescent scythe', 'stat:AGI:55'],
    wyrm: ['Vornakhul', 'a gigantic black and red dragon with volcano spines and burning wings', 'bond:9'],
    salamander: ['Magolith', 'a huge lizard leviathan swimming through rivers of lava', 'bond:8'],
    lumen: ['Aelithiel', 'a radiant six-winged seraph creature of pure light and halos', 'stat:INT:50'],
    raven: ['Skarrovath', 'a gigantic black roc with a solar eclipse halo', 'bond:8'],
    frostgolem: ['Haldrungard', 'a walking ice fortress with glowing blue cores', 'stat:VIT:52'],
    fox: ['Vixanthalor', 'a radiant fox with nine tails of white fire and a star crown', 'bond:9'],
    imp: ['Grikkazul', 'a winged shadow fiend lord with a crown of black horns', 'stat:INT:52'],
    eel: ['Ondrathune', 'a sky-spanning serpent made of thunderclouds and lightning', 'bond:8'],
    lion: ['Rahmaranth', 'a giant lion with a mane like the sun and golden armor', 'stat:STR:55'],
    yeti: ['Humlorthane', 'a mountain-sized yeti with ice armor and a storm of snow', 'stat:STR:52'],
    hawk: ['Zirrathul', 'a colossal roc whose wings split the sky with lightning', 'bond:9'],
    pyreboar: ['Grunnathrax', 'a huge armored boar with a volcano on its back', 'stat:STR:50'],
    kilngolem: ['Bruldanthas', 'a golem titan with a star burning in its forge chest', 'stat:VIT:50'],
    scorchion: ['Skorrathex', 'a giant golden scorpion with a sun in its tail', 'stat:AGI:52'],
    glaciturtle: ['Tulvoraine', 'a giant tortoise carrying a whole glacier island', 'bond:8'],
    mammoth: ['Mamurathane', 'a colossal mammoth with tusks of glowing ice and aurora fur', 'stat:VIT:55'],
    rimesquid: ['Kalloraxis', 'a giant kraken of deep blue ice with glowing tentacles', 'stat:INT:50'],
    frostlynx: ['Sylkarreth', 'a sabre-toothed lynx made of swirling blizzard', 'stat:AGI:52'],
    glacierstag: ['Fjellanor', 'a huge white stag with crystal antlers that hold the northern lights', 'bond:9'],
    stormram: ['Ramzaroth', 'a giant ram with horns of living lightning on a stormy peak', 'stat:STR:50'],
    voltmantis: ['Klikkaravel', 'a mantis with scythes of pure lightning', 'stat:AGI:52'],
    thunderbison: ['Bovrakthun', 'a colossal bison whose hooves shake the ground with thunder', 'stat:VIT:52'],
    skyray: ['Mantiellon', 'a gigantic manta ray gliding through the stars', 'bond:8'],
    halohorn: ['Aurelinthos', 'a radiant winged unicorn with a crown of halos', 'bond:9'],
    gildswan: ['Cygnarion', 'a swan of golden fire with sunrise wings', 'stat:INT:50'],
    radianttiger: ['Taigranoth', 'a tiger made of sunrise light with golden stripes', 'stat:STR:52'],
    sungargoyle: ['Gargothedral', 'a walking gargoyle cathedral with stained-glass wings', 'stat:VIT:52'],
    solarbull: ['Torrhanex', 'a colossal bull carrying a blazing sun between its horns', 'stat:STR:55'],
    nightviper: ['Sessathine', 'a seven-headed shadow hydra with violet crowns', 'bond:8'],
    miretroll: ['Boggrumox', 'a giant one-eyed swamp king covered in moss and glowing fungi', 'stat:VIT:52'],
    werewolf: ['Nylkhar', 'a gigantic lycan lord under a blood red moon with shadow armor', 'bond:9'],
    reefdrake: ['Korrilynthos', 'a colossal sea dragon with a crown of coral and pearls', 'bond:9'],
    thornbuck: ['Brindlanoth', 'a giant elk whose antlers are a whole forest canopy', 'bond:8'],
    sandwyrm: ['Dunlorakesh', 'a gigantic sand wyrm with a glowing sun in its throat', 'stat:STR:52'],
    geodeowl: ['Geodrimael', 'a great owl of glowing crystal with star-map eyes', 'stat:INT:52'],
    aurelion: ['Aurelion, Phoenix of the Endless Dawn', 'a colossal phoenix of white gold fire with a sun halo', 'bond:9'],
    glaciara: ['Glaciara, Leviathan of the Frozen Stars', 'a giant ice leviathan with a sky of stars inside its body', 'bond:9'],
    raijura: ['Raijura, Thunder God Dragon', 'a gigantic eastern thunder dragon with drums of lightning', 'bond:9'],
    seraphis: ['Seraphis, Seraph of the Last Light', 'a vast seraph creature of light with twelve wings', 'bond:9'],
    noctyrr: ['Noctyrr, Kraken of the Black Abyss', 'a colossal shadow kraken with galaxy eyes', 'bond:9'],
    aeris: ['Aeris, Griffin of the Sky Throne', 'a gigantic golden griffin with a crown of storm clouds', 'bond:9'],
    marivane: ['Marivane, Hydra of the World Ocean', 'a nine-headed ocean hydra with tidal wave manes', 'bond:9'],
    terrakon: ['Terrakon, Titan of the World Core', 'a colossal earth titan with a glowing core of magma', 'bond:9'],
    ariox: ['Ariox, Ram of the Burning Cosmos', 'a starry ram with horns of blazing nebula', 'bond:10'],
    taurok: ['Taurok, Bull of the Falling Heavens', 'a celestial bull made of meteors and stardust', 'bond:10'],
    gemmira: ['Gemmira, Twins of the Eternal Mirror', 'two celestial spirit foxes joined by a mirror of light', 'bond:10'],
    cancrys: ['Cancrys, Crab of the Moon Sea', 'a giant celestial crab carrying the moon on its shell', 'bond:10'],
    leonar: ['Leonar, Lion of the Seven Suns', 'a celestial lion with seven small suns in its mane', 'bond:10'],
    virenne: ['Virenne, Spirit of the World Garden', 'a giant celestial deer covered in a blooming garden', 'bond:10'],
    librael: ['Librael, Arbiter of All Scales', 'a celestial owl creature holding golden scales of light', 'bond:10'],
    scorvex: ['Scorvex, Scorpion of the Dying Star', 'a celestial scorpion with a collapsing star in its tail', 'bond:10'],
    sagitta: ['Sagitta, Stag of the Star Bow', 'a celestial stag whose antlers form a bow of starlight', 'bond:10'],
    capricel: ['Capricel, Sea-Goat of the Frozen Cosmos', 'a celestial sea-goat swimming through a frozen galaxy', 'bond:10'],
    aquarion: ['Aquarion, Bearer of the Star River', 'a celestial heron carrying a river of stars', 'bond:10'],
    piscera: ['Piscera, Koi of the Infinite Tide', 'twin celestial koi circling a whirlpool of galaxies', 'bond:10']
  };
  var ULT_PERKS = { atkM: 1.2, hpM: 1.22, crit: 25, ward: 0.12, ult: true };
  Object.keys(ULT).forEach(function (id) { var u = ULT[id]; ULT[id] = { name: u[0], look: u[1], cond: parse(u[2]), perks: ULT_PERKS, desc: cap(u[1]) + '. Its ultimate form: far stronger in every way, and it shields you as it fights.' }; });
  var CROSS_STYLE = { Tank: 'bulwark', Guardian: 'bulwark', Healer: 'radiant', Assassin: 'swift', Trickster: 'swift', Caster: 'blight', Striker: 'fury', Brawler: 'fury', Dragon: 'tempest' };
  // v5.1: a lore chapter for each route form, written from what changed it and how it fights.
  var STAT_WORD = { STR: 'raw strength', AGI: 'speed', VIT: 'toughness', INT: 'focus', PER: 'sharp eyes' };
  var EL_LINE = {
    fire: ['Embers drift off it when it breathes.', 'Whatever it touches stays warm for hours.'],
    water: ['It smells of rain and deep water.', 'Puddles ripple when it walks past.'],
    earth: ['Dust and small stones cling to it like a coat.', 'The ground hums when it is near.'],
    storm: ['Static crackles along its body before a fight.', 'Its eyes flash like distant lightning.'],
    frost: ['Frost spreads in rings wherever it rests.', 'Its breath hangs in the air like smoke on a cold night.'],
    light: ['It glows softly in the dark, like a lantern left on.', 'Shadows lean away from it.'],
    shadow: ['It is easy to lose sight of, even in daylight.', 'Lamps flicker and dim when it passes.']
  };
  var STYLE_LINE = {
    fury: ['It fights to end things fast, and it hits harder than it looks.', 'It never holds back a blow.'],
    bulwark: ['It plants itself in front of its partner and takes the hits meant for them.', 'Nothing gets past it while it still stands.'],
    swift: ['It moves faster than the eye can follow.', 'It has struck twice before an enemy has finished turning.'],
    blight: ['Where it walks, its element lingers and eats at its enemies.', 'Its foes feel weaker long after it has touched them.'],
    radiant: ['It mends its partner\u2019s wounds and has risen again after falling.', 'People say that a hurt hunter heals faster near one.'],
    tempest: ['It fights the whole field at once, never just one foe.', 'It sweeps through a crowd like weather.']
  };
  function pick(a, n) { return a[n % a.length]; }
  function hash(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  /** names: { base, prev, el, withName } */
  function loreFor(id, which, names) {
    var R = ROUTES[id]; if (!R) return '';
    var F = R[which], n = hash(id + which), c = F.cond, out;
    if (which === 'b2') out = names.prev + ' keeps walking the road it chose, and one day it becomes ' + F.name + ': ' + F.look + '.';
    else if (c.t === 'el') out = pick(['Any ' + names.base + ' that travels beside a ' + EL_NAME[c.el] + ' Mythos slowly takes on its touch. ', 'Fight after fight next to ' + EL_NAME[c.el] + ' Mythos leaves its mark on ' + names.base + '. '], n) + 'In time it becomes ' + F.name + ': ' + F.look + '.';
    else if (c.t === 'with') out = names.base + ' and ' + (names.withName || 'a certain Mythos') + ' share a bond nobody taught them. Fighting side by side changes it into ' + F.name + ': ' + F.look + '.';
    else if (c.t === 'stat') out = names.base + ' learns by watching its partner. A hunter with ' + (STAT_WORD[c.k] || 'skill') + ' like yours pushes it toward a new shape: ' + F.name + ', ' + F.look + '.';
    else if (c.t === 'bond') out = 'Only the ' + names.base + ' that trusts its partner completely takes this road. It becomes ' + F.name + ', ' + F.look + '.';
    else out = names.base + ' becomes ' + F.name + ': ' + F.look + '.';
    return out + ' ' + pick(EL_LINE[names.el] || EL_LINE.fire, n >> 3) + ' ' + pick(STYLE_LINE[F.style] || STYLE_LINE.fury, n >> 5);
  }
  function loreWeb(id, which, names) {
    var n = hash(id + which), out;
    if (which === 'x') out = names.prev + ' fought beside ' + names.other + ' for so long that it began to take its shape. In the end it grew into a ' + names.name + ' of its own, though it never forgot where it came from.';
    else if (which === 'v') out = 'Many kinds of Mythos can become the ' + names.name + '. Hunters argue about why. This one was a ' + names.prev + ' before it grew into ' + CONV[names.cid].look + '.';
    else out = 'Only a handful of ' + names.base + ' ever reach this form, and only beside a partner they trust with everything. It becomes ' + names.name + ': ' + ULT[id].look + '.';
    return out + ' ' + pick(EL_LINE[names.el] || EL_LINE.fire, n >> 3);
  }
  var api = { ROUTES: ROUTES, STYLE: STYLE, EL_NAME: EL_NAME, loreFor: loreFor, loreWeb: loreWeb, CROSS: CROSS, CONV: CONV, CONV_OF: CONV_OF, ULT: ULT, CROSS_STYLE: CROSS_STYLE, LINE_EL: LINE_EL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BRANCHES = api;
})(typeof window !== 'undefined' ? window : this);
