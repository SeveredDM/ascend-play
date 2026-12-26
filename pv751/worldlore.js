/* v6.0 World lore: the Atlas of the known world (lands, regions, towns, landmarks, history) and the expanded Mythos lore.
   Every Mythos tale is tied to the places it lives, and every form's chapter carries on from the form before it.
   Hidden Mythos keep only their own lore here. Original writing for Ascend. */
(function (root) {
  'use strict';
  var ERAS = [
    { id: 'kingdom', name: 'The Old Kingdom', when: 'more than 300 years ago',
      text: 'Before the Gates, the kingdom of Aurendal ran from the harbor to the high passes. Mythos lived beside people as wild neighbors, and village Binders were midwives, shepherds and storytellers more than warriors. Its cathedral was built over something the first people called the Light, and the old songs say the Light was the reason the land was kind.' },
    { id: 'opening', name: 'The First Opening', when: '300 years ago',
      text: 'The last kings of Aurendal tried to chain the Light under their cathedral. Whatever happened that night, the songs agree on two things: fourteen lights fled into the land, and the first Gates opened over Aurendal, doorways of cold fire leading somewhere that should not exist.' },
    { id: 'break', name: 'The Night of the Break', when: '300 years ago',
      text: 'One Gate in the capital was left burning too long. It broke, the city of Aurendal fell in a single night, and the sea rose over its streets. The cathedral spire still stands under Veyl Harbor, and on calm days you can see it.' },
    { id: 'oath', name: 'The Lantern Oath', when: 'the years after the Break',
      text: 'The survivors who could bind Mythos swore by lantern light that no Gate would be left burning. They became the Lantern Guild, built their hall on the cliffs above the drowned city, and named the new town Veyl Harbor.' },
    { id: 'quiet', name: 'The Long Quiet', when: 'the last hundred years',
      text: 'The Gates grew fewer, then smaller, then stopped. The Guild shrank to a few old Binders, the Mythos went back to the wild places, and children began to think the Gates were only stories.' },
    { id: 'split', name: 'The Splitting Sky', when: 'three weeks ago',
      text: 'The sky over Veyl Harbor split open and the Gates came back, over the meadows, the islands and the peaks. Now they drift: a cleared Gate tears open again somewhere else as a Rift, and one left burning too long breaks. Something deep below the world is stirring, and the Mythos feel it first.' },
    { id: 'twelve', name: 'The Twelve Who Watch', when: 'since the sky split',
      text: 'On the night the sky split, the star-watchers in Veyl\u2019s harbor tower counted twelve stars missing. The oldest charts call them the Watchers: twelve Mythos of the night sky who kept its seam shut while the land slept. Now the seam is torn, and every few days one of them comes down to test the Binders who answer the Gates. They do not hate the world. They are looking for hands steady enough to hold a lantern, and when one is beaten it may choose to follow.' },
    { id: 'fourteen', name: 'The Fourteen', when: 'always',
      text: 'Every region has a song about its legend, and every song ends the same way: the legend is waiting for someone. Old Binders argued about who. The pilgrims who leave offerings at the harbor say it is not a someone at all, but a somewhere.' }
  ];
  // v7.0: regions keyed by the connected world's region ids (1-14); parts keeps each older account of the place
  var LANDS = [
    { id: 0, name: 'the Aurendal Reach', short: 'the Reach', town: 'Veyl Harbor',
      text: 'The mainland that was once the kingdom of Aurendal, from the drowned capital under Veyl Harbor north to the cliffs of Abyss Edge.',
      regions: {
        0: { lm: ['the Lantern Hall', 'the Drowned Spire', 'the Fishmarket Steps'], text: 'Built on the cliffs above the drowned capital. The Lantern Hall\u2019s lamp burns blue when a Binder walks in.', parts: ['Built on the cliffs above the drowned capital. The Lantern Hall\u2019s lamp burns blue when a Binder walks in.'] },
        1: { lm: ['Thistledown', 'the Shepherd\u2019s Ring', 'the Old Mile Road'], text: 'Rolling green hills and old stone walls. Thistledown\u2019s shepherds still leave a bowl of milk out for any Mythos that guards the flock.', parts: ['Rolling green hills and old stone walls. Thistledown\u2019s shepherds still leave a bowl of milk out for any Mythos that guards the flock.'] },
        2: { lm: ['Hollowfen', 'the Lantern Ferry', 'the North Pools'], text: 'A cold marsh of reeds and black water. The stilt village of Hollowfen keeps a ferry that has crossed the marsh every night for three hundred years.', parts: ['A cold marsh of reeds and black water. The stilt village of Hollowfen keeps a ferry that has crossed the marsh every night for three hundred years.'] },
        3: { lm: ['Brightwell', 'the Mirror Road', 'the Sunken Quarry'], text: 'Fields where the Break rained molten sand that cooled into glass. The glassblowers of Brightwell sell what the ground grows. Red rock, iron roots and dry riverbeds. Aurendal\u2019s great forges stood here, and the mining camp at Cinderford still digs out their bones.', parts: ['Fields where the Break rained molten sand that cooled into glass. The glassblowers of Brightwell sell what the ground grows.', 'Red rock, iron roots and dry riverbeds. Aurendal\u2019s great forges stood here, and the mining camp at Cinderford still digs out their bones.'] },
        4: { lm: ['Grimhollow', 'Ashkeep', 'the Glowing Caldera'], text: 'A forest where the moon never seems to rise. The woodcutters of Grimhollow hang lamps in the trees and never cut one that has a lamp in it. Black ash plains around a caldera that never cooled. Ashkeep was the kingdom\u2019s last fort, and its walls are still warm.', parts: ['A forest where the moon never seems to rise. The woodcutters of Grimhollow hang lamps in the trees and never cut one that has a lamp in it.', 'Black ash plains around a caldera that never cooled. Ashkeep was the kingdom\u2019s last fort, and its walls are still warm.'] },
        5: { lm: ['Saltmere', 'the Bell Reef', 'the Tide Caves'], text: 'Grey cliffs and wrecked ships. On stormy nights the drowned bells of the Bell Reef ring under the waves, and the fishers of Saltmere count them.', parts: ['Grey cliffs and wrecked ships. On stormy nights the drowned bells of the Bell Reef ring under the waves, and the fishers of Saltmere count them.'] },
        6: { lm: ['Highwatch', 'the Thunder Steps', 'the Stormcrown'], text: 'Highlands of wind and lightning. The signal tower of Highwatch was built to warn the kingdom, and it still has a keeper.', parts: ['Highlands of wind and lightning. The signal tower of Highwatch was built to warn the kingdom, and it still has a keeper.'] },
        7: { lm: ['Mirage Well', 'the Buried Temple', 'the Sunken Road'], text: 'Golden dunes over a temple older than the kingdom. Travellers at Mirage Well say the sand sings at noon.', parts: ['Golden dunes over a temple older than the kingdom. Travellers at Mirage Well say the sand sings at noon.'] },
        8: { lm: ['the Last Lamp', 'the Edge Stair', 'the World\u2019s Cliff'], text: 'The edge of the known world, where the land simply stops. The Guild\u2019s outpost at the Last Lamp is the last light before the dark.', parts: ['The edge of the known world, where the land simply stops. The Guild\u2019s outpost at the Last Lamp is the last light before the dark.'] }
      } },
    { id: 1, name: 'the Shattered Isles', short: 'the Isles', town: 'Port Cindral',
      text: 'A broken chain of islands past the edge of the old charts. The old sailors say the coast cracked during the Break and drifted out to sea in pieces.',
      regions: {
        0: { lm: ['Port Cindral', 'the Lighthouse of Cindral', 'the Smugglers\u2019 Stair'], text: 'A port built by smugglers who outran the Break. It trades with anyone and asks nothing, and its lighthouse never goes out.', parts: ['A port built by smugglers who outran the Break. It trades with anyone and asks nothing, and its lighthouse never goes out.'] },
        9: { lm: ['Reefwatch', 'Saltglass Point', 'the Thunder Cays'], text: 'Warm clear water over coral that glows at night. The divers of Reefwatch read the coral like a calendar. Reefs of salt crystal as sharp as knives. The Glass Lagoon freezes over on the hottest nights and nobody knows why. Small islands under a storm that never moves. The fishers of Stormnet hang nets of copper wire to catch the lightning.', parts: ['Warm clear water over coral that glows at night. The divers of Reefwatch read the coral like a calendar.', 'Reefs of salt crystal as sharp as knives. The Glass Lagoon freezes over on the hottest nights and nobody knows why.', 'Small islands under a storm that never moves. The fishers of Stormnet hang nets of copper wire to catch the lightning.'] },
        10: { lm: ['Smoke Key', 'the Hanging Crowns', 'the Drowned Throne'], text: 'Volcanic islands that smoke and rumble. Smoke Key\u2019s hot springs are said to heal anything but pride. Dark mangroves over a sunken kingdom. Rusted crowns hang in the roots, one for every town the sea has taken.', parts: ['Volcanic islands that smoke and rumble. Smoke Key\u2019s hot springs are said to heal anything but pride.', 'Dark mangroves over a sunken kingdom. Rusted crowns hang in the roots, one for every town the sea has taken.'] },
        11: { lm: ['the Sleeping Isle', 'the Deep Trench', 'the Whale Road'], text: 'The open sea at the end of the Isles. Last month a new island rose there, and it breathes.', parts: ['The open sea at the end of the Isles. Last month a new island rose there, and it breathes.'] }
      } },
    { id: 2, name: 'the Skyreach', short: 'the Skyreach', town: 'Aerie Hold',
      text: 'Mountains so high they stand in the clouds, crowned with ruined sky temples older than Aurendal. The monks of Aerie Hold say the peaks were here before the world was finished.',
      regions: {
        0: { lm: ['Aerie Hold', 'the Rope Bridges', 'the Bell of Clouds'], text: 'A fortress monastery hanging off a cliff. Its bell is rung once at each dawn, and it has never missed one.', parts: ['A fortress monastery hanging off a cliff. Its bell is rung once at each dawn, and it has never missed one.'] },
        12: { lm: ['the Dawn Monastery', 'the Galefang Bridges', 'the Kneeling Stones'], text: 'Terraced gardens above the clouds. The monks say the first sunrise was carried up these steps by hand. Sheer cliffs and screaming wind. Rope bridges span the gaps, and only the brave or the foolish cross them in a gale.', parts: ['Terraced gardens above the clouds. The monks say the first sunrise was carried up these steps by hand.', 'Sheer cliffs and screaming wind. Rope bridges span the gaps, and only the brave or the foolish cross them in a gale.'] },
        13: { lm: ['the White Stair', 'Frostspire Peak', 'the Sky Forges'], text: 'A frozen spire where the ice breathes out fog, in and out, slow as sleep. Peaks where the sun is so close the rock glows. The sky forges here made the Lantern Guild\u2019s first lamps.', parts: ['A frozen spire where the ice breathes out fog, in and out, slow as sleep.', 'Peaks where the sun is so close the rock glows. The sky forges here made the Lantern Guild\u2019s first lamps.'] },
        14: { lm: ['Starfall Crater', 'the Lightning Stair', 'the Throne of Storms'], text: 'A crater where a star came down. The glass at its heart shows the night sky even at noon. The highest peak of all, wrapped in a storm that has a face. Nobody who climbed to the top came back the same.', parts: ['A crater where a star came down. The glass at its heart shows the night sky even at noon.', 'The highest peak of all, wrapped in a storm that has a face. Nobody who climbed to the top came back the same.'] }
      } }
  ];
  // ---------- sentence banks (deterministic picks per Mythos) ----------
  var EL_TALE = {
    fire: ['In {land}, fire-born Mythos are counted as good luck in winter and bad luck in a dry summer.', 'The forge-folk of {town} still toss a coal into the hearth for it before they light the bellows.', 'Hunters say you can find where it sleeps by the ring of melted frost around {lm}.', "Travellers crossing {region} warm their hands at the stones where it has rested.", "The old Aurendal word for it meant 'the coal that walks', and {town} still uses it.", "A burn scar shaped like its paw marks the lintel of more than one house in {town}."],
    water: ['Fishers in {land} leave the first fish of the season on the rocks for it, and swear the nets fill faster after.', 'In {town} they say it remembers the streets of drowned Aurendal, and swims them still.', 'It follows the tides around {lm}, and the tide follows it back.', "Wells in {region} that run sweet are said to be ones it has drunk from.", "Every captain in {town} can tell a story about it, and no two stories agree.", "Its song carries for miles over still water, and {lm} is where it sings loudest."],
    frost: ['The marsh-folk of {land} say a cold snap in summer means it has woken up.', 'In {town} children are warned not to follow it onto the ice, and every child does anyway.', 'Its tracks stay frozen for days around {lm}, even in the sun.', "Hunters in {region} follow its cold breath like a compass.", "The ice-cutters of {town} leave the clearest block of the year for it.", "Frost ferns grow in a ring wherever it has slept, and {lm} is covered in them."],
    storm: ['When thunder rolls over {region} without rain, the shepherds say it is only playing.', 'Old signal keepers in {land} learned to read the weather from the way it flies.', 'Lightning strikes {lm} more than anywhere else, and the locals blame it fondly.', "The bells of {town} hum on their own when it passes overhead.", "In {region} a sudden gust that steals your hat is blamed on it, and nobody minds.", "It nests where the wind is loudest, and nothing is louder than {lm}."],
    earth: ['Miners in {land} knock twice on the rock before they dig, in case it is sleeping inside.', 'The stoneworkers of {town} say every wall they build is a little bit borrowed from it.', 'Paths around {lm} shift a little every night, and the farmers say it is rearranging things.', "Herders in {region} lean on it like a hill and only later notice the hill is breathing.", "The oldest standing stones of {land} are said to be places where it once sat down to rest.", "Crops grow thick around {lm}, and the farmers thank it every harvest."],
    light: ['In {land} a lamp left in the window is said to call it home.', 'The chapel keepers of {town} write its sightings in a book they have kept since the Break.', 'At dawn it is seen near {lm}, and the sun seems to rise a little faster for it.', "Lost travellers in {region} follow its glow home, and many owe it their lives.", "In the Old Kingdom its feathers or scales were used to light the cathedral of Aurendal.", "Pilgrims walk to {lm} at sunrise just to see it catch the light."],
    shadow: ['In {land} nobody says its name after dark, just in case.', 'The night watch in {town} claims it once walked a lost child home and vanished before anyone could thank it.', 'Shadows around {lm} lean the wrong way when it is near.', "Thieves in {town} swear it has caught more of them than the night watch ever has.", "In {region} it is said to keep the secrets people whisper to the dark.", "Lamps go dim around {lm} when it passes, then flare bright again once it is gone."]
  };
  var ERA_TALE = {
    kingdom: 'In the days of the Old Kingdom it was a common sight, and Aurendal\u2019s Binders knew it by name.',
    opening: 'When the First Opening came 300 years ago, it was one of the first to feel the cold fire, and it fled to {region}.',
    break: 'On the Night of the Break it was seen fleeing the drowned capital, and it has never trusted a city since.',
    oath: 'The first Lantern Guild Binders wrote about it in their oath-books, as a Mythos that chose its Binders carefully.',
    quiet: 'Through the Long Quiet it kept to {region}, and most people forgot it was ever more than a story.',
    split: 'Since the sky split three weeks ago it has been restless, and it is seen far more often around {lm}.'
  };
  var ROLE_TALE = {
    Striker: 'It hunts in quick bursts and trusts speed over size.', Guardian: 'It is slow to anger and impossible to move once it decides to protect something.',
    Caster: 'It shapes its element the way a scholar shapes words, carefully and with intent.', Trickster: 'It would rather confuse a fight than finish one, and it laughs while it does.',
    Brawler: 'It settles every argument up close, and it never forgets who started it.', Legend: 'Whole regions shift their weather around it, and the old maps mark where it sleeps.',
    Legendary: 'Whole regions shift their weather around it, and the old maps mark where it sleeps.', Mythic: 'It belongs to the night sky as much as to the world, and the stars move a little when it does.'
  };
  // a chapter for each step of growth, carrying on from the one before
  var CONT = [
    null,
    ['Everything {prev} was is still there, only bigger and surer of itself.', '{prev} learned to trust a Binder, and this form is the first thing that trust built.', 'The habits of {prev} stay with it, but now they have teeth.', 'It still keeps the curiosity it had as {prev}, but it no longer runs from what it does not know.'],
    ['The {prev} it used to be would not recognise this power, but it would recognise the loyalty.', 'Every fight it fought as {prev} is written into this form.', 'What started as {prev}\u2019s stubbornness has become something close to a vow.', 'Those who knew it as {prev} say its eyes are the only thing that did not change.'],
    ['It has outgrown {prev} the way a river outgrows a spring, and it still carries the same water.', 'Old Guild books have only rumors of forms like this. {prev} was the last step anyone wrote down before it.', 'The world itself seems to make room for it, the way it once made room for {prev}.']
  ];
  var STAGE_WORLD = [
    ['Young ones like this are often found near {lm}.', 'Children in {town} draw this shape on their doorsteps for luck.', 'The shepherds of {land} know this form well and mostly leave it be.'],
    ['Hunters of the Lantern Guild record this form in {region} more than anywhere else.', 'In {town} a sighting of this form is told at the inn for a week.', 'Travellers on the road near {lm} have learned to give this form a wide berth.', 'The Guild\u2019s oath-books note this form as a sign that a Gate is near.'],
    ['Only a handful of Binders since the Break have raised one this far.', 'When this form passes through {region}, the weather changes to suit it.', 'The keepers of {lm} carve its shape over their doors to keep the Gates away.', 'In the Old Kingdom a form like this would have had its own shrine. Some of those shrines still stand in {region}.'],
    ['Nothing in the Guild\u2019s records matches it. Grandmaster Aldric asked to see it twice.', 'Its presence alone seems to quiet the Gates around {region}.', 'The oldest songs of Aurendal mention something like it, and none of them end the same way.']
  ];
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(arr, seed) { return arr[seed % arr.length]; }
  function fill(t, o) { return t.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function E() { return root.Engine; }
  function home(id) {
    var en = E(), d = en && en.allyDef(id); if (!d) return null;
    var hb = en.spiritHabitat ? en.spiritHabitat(id) : null, land = d.land > 0 ? d.land : 0;
    var regs = hb && hb.regions && hb.regions.length ? hb.regions : null, h = hash(id);
    var reg = regs ? regs[h % regs.length] : null;
    if (!reg) { // no wild home: raid Mythos and the like live near the town
      return { land: LANDS[land], region: { id: 0, name: LANDS[land].town }, lm: LANDS[land].regions[0].lm[h % 3] };
    }
    var L = LANDS[hb.land || land] || LANDS[0], R = L.regions[reg.id] || L.regions[0];
    return { land: L, region: reg, lm: R.lm[(h >>> 3) % R.lm.length] };
  }
  function ctx(id) {
    var hm = home(id); if (!hm) return null;
    var en = E(), rd = en && en.worldRegionDef ? en.worldRegionDef(hm.region.id) : null, tw = rd && en.worldTownById ? en.worldTownById(rd.hub) : null;
    return { land: hm.land.name, town: tw ? tw.name : hm.land.town, region: hm.region.region || hm.region.name, lm: hm.lm, landObj: hm.land, regionId: hm.region.id };
  }
  function hidden(id) { var en = E(), d = en && en.allyDef(id); return !d || d.secret || d.land < 0; }
  /** The Mythos's tale, about twice the old length, tied to the places it lives. */
  function tale(id, base) {
    if (hidden(id)) return base || '';
    var en = E(), d = en.allyDef(id), c = ctx(id); if (!c) return base || '';
    var h = hash(id + ':tale'), eraIds = ['kingdom', 'opening', 'break', 'oath', 'quiet', 'split'];
    var out = [base || d.desc || ''];
    if (en.LEGEND_HUNTS) { var lh = en.LEGEND_HUNTS.filter(function (x) { return x.id === id; })[0]; if (lh) {
      out.push('In ' + lh.town + ' the rumor of it is told by ' + lh.teller + ': ' + lh.rumor.charAt(0).toLowerCase() + lh.rumor.slice(1));
      out.push('Its lair is said to be ' + lh.lair + '.');
      return out.join(' '); } }
    out.push(fill(pick(EL_TALE[d.el] || EL_TALE.light, h), c));
    out.push(fill(ERA_TALE[pick(eraIds, h >>> 5)], c));
    if (ROLE_TALE[d.role]) out.push(ROLE_TALE[d.role]);
    return out.join(' ');
  }
  /** A form's chapter: its own text, what it carries from the form before, and where the world sees it. */
  function form(id, F, base, prevName) {
    if (hidden(id) || !F) return base || '';
    var c = ctx(id); if (!c) return base || '';
    var idx = Math.min(3, F.idx | 0), h = hash(id + ':' + (F.key || F.name || idx));
    var out = [base || ''];
    if (idx > 0 && prevName) out.push(fill(pick(CONT[idx], h), { prev: prevName }));
    out.push(fill(pick(STAGE_WORLD[idx], h >>> 4), c));
    return out.join(' ').trim();
  }
  function region(land, id) { var L = LANDS[land]; return L && L.regions[id]; }
  root.WORLD_LORE = { ERAS: ERAS, LANDS: LANDS, tale: tale, form: form, region: region, ctx: ctx };
})(typeof window !== 'undefined' ? window : this);
