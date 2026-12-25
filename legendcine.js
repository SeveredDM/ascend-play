/* Ascend v7.6: short scenes before the first fight with each legend and with the god Mythos.
   Each scene is built from that Mythos's own lore and home region. Beats: { t: text, fx, cam, tint, grade (colour of the scene), light (weather or light layer), sil (the Mythos as a shape only), at (where it stands), from (where it enters), move, art: 0|1|2 (show the
   Mythos at that form), flash, title, kicker, sound }. Text is kept short on purpose. Original content for Ascend. */
(function (root) {
  root.LEGEND_CINE = {
    aeris: { fx: 'sparks', tint: 'rgba(20,30,60,.35)', beats: [
      { title: 'Aeris', kicker: 'Burrow Meadows', cam: 'in', fx: 'motes', grade: 'dusk' },
      { t: 'The grass of the meadow lies flat in perfect circles, as if something huge set down and lifted off again.', cam: 'left', grade: 'dusk', light: 'fog' },
      { t: 'A storm cloud drifts against the wind. Two gold eyes open inside it.', cam: 'up', tint: 'rgba(30,30,70,.45)', grade: 'storm', light: 'lightning', sil: 1, at: 'high' },
      { t: 'Half eagle, half lion, all storm. Aeris lands on the hill and looks at you the way a rider is chosen.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'storm', light: 'lightning', at: 'mid', move: 'sway' },
      { t: 'The wind goes still. It wants to know if you can keep your feet.', art: 1, cam: 'still', grade: 'dusk', at: 'close', move: 'breathe', fx: 'sparks' }
    ] },
    terrakon: { fx: 'motes', tint: 'rgba(40,24,10,.4)', beats: [
      { title: 'Terrakon', kicker: 'Ironroot Badlands', cam: 'out', grade: 'dusk', light: 'fog' },
      { t: 'The boulders in the sunken quarry hum when you pass, low and slow, like breathing.', cam: 'right', grade: 'dusk' },
      { t: 'The hill ahead moves. The ore veins in the cliff move with it.', cam: 'down', tint: 'rgba(60,30,10,.45)', shake: 1, grade: 'ember', sil: 1, at: 'low', from: 'below', light: 'fog' },
      { t: 'Terrakon was asleep before the first mountain. The mountains grew on its back while it dreamed.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'dusk', at: 'mid' },
      { t: 'It opens its eyes for the first time in an age. The ground remembers it is alive.', art: 1, cam: 'still', grade: 'dusk', at: 'close', move: 'breathe', light: 'glow' }
    ] },
    glaciara: { fx: 'snow', tint: 'rgba(10,30,50,.35)', beats: [
      { title: 'Glaciara', kicker: 'Frostmarsh', cam: 'in', grade: 'cold', light: 'aurora' },
      { t: 'Ice flowers grow in a line across the marsh, toward the north pools, and none of them melt.', cam: 'left', grade: 'cold' },
      { t: 'The pools freeze over while you watch. Under the ice, something is singing.', cam: 'down', tint: 'rgba(10,40,70,.45)', grade: 'night', light: 'caustics', sil: 1, at: 'low', from: 'below' },
      { t: 'The ice cracks open. Glaciara rises, and the cold sea she dreams of comes up with her.', art: 1, cam: 'up', flash: 1, sound: 'boss', grade: 'cold', at: 'mid', light: 'aurora' },
      { t: 'Her song stops. She waits to see if you will freeze too.', art: 1, cam: 'still', grade: 'cold', at: 'close', move: 'breathe', light: 'aurora' }
    ] },
    aurelion: { fx: 'embers', tint: 'rgba(60,20,6,.4)', beats: [
      { title: 'Aurelion', kicker: 'Cinder Wastes', cam: 'in', grade: 'ember', light: 'heat' },
      { t: 'Ash falls upward here. Feathers of living flame are caught on the black rocks.', cam: 'up', grade: 'ember' },
      { t: 'At the edge of the glowing caldera, a pile of cinders stirs, and breathes, and catches.', cam: 'down', tint: 'rgba(80,30,6,.45)', grade: 'night', light: 'heat', sil: 1, at: 'far' },
      { t: 'Aurelion rises out of its own ashes. It has burned a thousand times and remembers every one.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'ember', at: 'mid', light: 'godrays' },
      { t: 'It spared the scout who found it. It wants to know if you are worth sparing too.', art: 1, cam: 'still', grade: 'ember', at: 'close', move: 'breathe', light: 'heat' }
    ] },
    marivane: { fx: 'bubbles', tint: 'rgba(4,30,50,.4)', beats: [
      { title: 'Marivane', kicker: 'Drowned Coast', cam: 'out', grade: 'deep', light: 'caustics' },
      { t: 'Shells stacked into towers line the beach. Three sets of tracks lead into the surf and stop.', cam: 'left', grade: 'deep', light: 'fog' },
      { t: 'The tide rises against the wind. Then it rises again, from three directions at once.', cam: 'down', tint: 'rgba(0,30,60,.5)', grade: 'storm', sil: 1, at: 'left', from: 'left', move: 'sway' },
      { t: 'Marivane comes up out of the tide caves, every head remembering a different ocean.', art: 1, cam: 'up', flash: 1, sound: 'boss', grade: 'deep', at: 'mid', light: 'caustics' },
      { t: 'For once, all of its heads agree about something. You.', art: 1, cam: 'still', grade: 'deep', at: 'close', light: 'caustics', move: 'sway' }
    ] },
    raijura: { fx: 'rain', tint: 'rgba(14,18,40,.45)', beats: [
      { title: 'Raijura', kicker: 'Stormcrown Highlands', cam: 'up', grade: 'storm', light: 'lightning' },
      { t: 'Rocks fused to glass by lightning make a path up the peaks. Someone laid it out on purpose.', cam: 'left', grade: 'storm' },
      { t: 'The same thunderhead has sat over the crown for forty nights. Tonight it lowers its head.', cam: 'down', tint: 'rgba(20,20,60,.5)', grade: 'night', light: 'lightning', sil: 1, at: 'high', from: 'above' },
      { t: 'Raijura was born from the first thunderclap. Every storm since has been it turning in its sleep.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'storm', light: 'lightning', at: 'mid' },
      { t: 'It is awake now. The air tastes of metal.', art: 1, cam: 'still', grade: 'storm', light: 'lightning', at: 'close', move: 'breathe' }
    ] },
    seraphis: { fx: 'motes', tint: 'rgba(40,30,10,.3)', beats: [
      { title: 'Seraphis', kicker: 'Sun Sanctum Dunes', cam: 'in', grade: 'night' },
      { t: 'Lights move over the dunes at night, always in the shape of a door.', cam: 'right', grade: 'night', light: 'glow' },
      { t: 'Under the sand, the buried temple is lit. A lantern burns in the middle of it, held by no hand at all.', cam: 'down', tint: 'rgba(50,40,10,.35)', grade: 'night', light: 'glow', sil: 1, at: 'far' },
      { t: 'When the first Gate opened, a light walked out of it before anything else. Its name is Seraphis.', art: 1, cam: 'up', flash: 1, sound: 'boss', grade: 'gold', light: 'godrays', at: 'mid' },
      { t: 'It has spent every year since trying to close the Gates. It wants to see whose side you are on.', art: 1, cam: 'still', grade: 'gold', light: 'godrays', at: 'close', move: 'breathe' }
    ] },
    noctyrr: { fx: 'shade', tint: 'rgba(10,4,20,.55)', beats: [
      { title: 'Noctyrr', kicker: 'Abyss Edge', cam: 'in', grade: 'night', light: 'eclipse' },
      { t: 'Here the shadows fall the wrong way. All of them point to the edge of the world.', cam: 'left', grade: 'void', light: 'eclipse' },
      { t: 'At the last cliff, the dark below is breathing. It knows your name. Someone wrote it down for it.', cam: 'down', tint: 'rgba(6,0,16,.6)', grade: 'void', light: 'voidglow', sil: 1, at: 'low', from: 'below' },
      { t: 'Noctyrr has never seen light, and it does not want to. It only wants to be fed.', art: 1, cam: 'up', flash: 1, sound: 'boss', grade: 'void', light: 'voidglow', at: 'mid' },
      { t: 'It climbs over the edge, slowly, the way a tide comes in.', art: 1, cam: 'still', grade: 'void', light: 'eclipse', at: 'close', move: 'breathe' }
    ] },
    stormroc: { fx: 'rain', tint: 'rgba(10,24,40,.45)', beats: [
      { title: 'Kaskarr', kicker: 'Thunderhead Cays', cam: 'out', grade: 'storm', light: 'fog' },
      { t: 'Feathers as long as a fishing boat wash up after every storm. The net-menders keep them as roof beams.', cam: 'left', grade: 'storm' },
      { t: 'On the tallest cay the storm never ends. Under the thunder there is a heartbeat.', cam: 'up', tint: 'rgba(10,20,50,.5)', grade: 'storm', light: 'lightning', sil: 1, at: 'far', from: 'far' },
      { t: 'The cloud opens its wings.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'storm', light: 'lightning', at: 'high' },
      { t: 'It dives.', art: 1, cam: 'down', grade: 'storm', light: 'lightning', at: 'close', move: 'dive' }
    ] },
    drownedqueen: { fx: 'bubbles', tint: 'rgba(10,20,24,.5)', beats: [
      { title: 'Velunna', kicker: 'Wraith Mangroves', cam: 'in', grade: 'deep', light: 'fog' },
      { t: 'Rusted crowns hang in the mangrove roots, one for every town the sea has taken.', cam: 'left', grade: 'deep', light: 'fog' },
      { t: 'Under the black water, a crowned woman walks from room to room, looking for her kingdom.', cam: 'down', tint: 'rgba(0,20,26,.55)', grade: 'void', light: 'caustics', sil: 1, at: 'far', move: 'sway' },
      { t: 'She finds you instead.', art: 1, cam: 'up', flash: 1, sound: 'boss', grade: 'deep', light: 'fog', at: 'close', move: 'breathe' },
      { t: 'The water rises to her shoulders and stops, as if it is waiting for her word.', art: 1, cam: 'still', grade: 'deep', light: 'caustics', at: 'mid' }
    ] },
    soleviathan: { fx: 'bubbles', tint: 'rgba(0,20,40,.45)', beats: [
      { title: 'Ulvashar', kicker: 'Leviathan\u2019s Rest', cam: 'out', grade: 'deep', light: 'caustics' },
      { t: 'The lighthouse keeper was right. This sea is not named for a story. It is named for a sleeper.', cam: 'right', grade: 'deep' },
      { t: 'A new island rose here last month. It has scales, and it is breathing.', cam: 'down', tint: 'rgba(0,26,50,.5)', shake: 1, grade: 'night', light: 'caustics', sil: 1, at: 'low', from: 'below' },
      { t: 'The island turns over. An eye the size of a harbor opens and finds you on the water.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'deep', light: 'caustics', at: 'close' },
      { t: 'The whole trench rises with it.', art: 1, cam: 'up', grade: 'deep', light: 'godrays', at: 'mid', move: 'breathe' }
    ] },
    dawnseraph: { fx: 'motes', tint: 'rgba(50,36,14,.25)', beats: [
      { title: 'Solenne', kicker: 'Cloudstep Terraces', cam: 'up', grade: 'night' },
      { t: 'Dawn comes early on the highest terrace. The monks say the first sunrise was carried up these steps by hand.', cam: 'left', grade: 'night', light: 'dawn' },
      { t: 'The shadows on the terrace kneel. Yours does too, before you do.', cam: 'down', tint: 'rgba(60,40,10,.3)', grade: 'dawn', light: 'dawn', sil: 1, at: 'far' },
      { t: 'The hands that carried the sunrise never left. They open their wings.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'gold', light: 'godrays', at: 'mid', from: 'above' },
      { t: 'The light is warm, and it is not gentle.', art: 1, cam: 'still', grade: 'gold', light: 'dawn', at: 'close', move: 'breathe' }
    ] },
    glacierwyrm: { fx: 'snow', tint: 'rgba(14,30,50,.4)', beats: [
      { title: 'Skadirn', kicker: 'Frostspire', cam: 'in', grade: 'cold', light: 'fog' },
      { t: 'Cracks in the ice breathe out fog, in and out, slow as sleep.', cam: 'down', grade: 'cold', light: 'fog' },
      { t: 'A climber came down from here missing two fingers. He swore the glacier opened one eye.', cam: 'left', tint: 'rgba(20,40,70,.45)', grade: 'night', light: 'fog', sil: 1, at: 'far' },
      { t: 'It opens both.', art: 1, cam: 'up', flash: 1, sound: 'boss', grade: 'cold', light: 'aurora', at: 'close' },
      { t: 'The frozen heart of Frostspire is not a place. It is a living thing, and it is waking up.', art: 1, cam: 'still', grade: 'cold', light: 'fog', at: 'mid', move: 'breathe' }
    ] },
    skyreachking: { fx: 'rain', tint: 'rgba(16,14,40,.5)', beats: [
      { title: 'Valkoryn', kicker: 'Throne of Storms', cam: 'up', grade: 'storm', light: 'lightning' },
      { t: 'Lightning strikes the same stones, in the same order, every night. It is counting.', cam: 'right', grade: 'night', light: 'lightning' },
      { t: 'The storm over the throne has a face. Tonight it looks down.', cam: 'down', tint: 'rgba(20,16,60,.55)', grade: 'storm', light: 'lightning', sil: 1, at: 'high' },
      { t: 'The highest peak in the world has a king, and it has come down from its seat.', art: 1, cam: 'in', flash: 1, sound: 'boss', grade: 'storm', light: 'godrays', at: 'mid', from: 'above' },
      { t: 'Thunder rolls once, like a question.', art: 1, cam: 'still', grade: 'storm', light: 'lightning', at: 'close', move: 'breathe' }
    ] }
  };
  // the god Mythos: a longer scene, told only once the player is already there
  root.GOD_CINE = { fx: 'motes', tint: 'rgba(30,24,8,.35)', beats: [
    { title: 'The Heart', kicker: 'Under the bay', cam: 'in', fx: 'bubbles', grade: 'deep', light: 'caustics' },
    { t: 'Bells ring under the water. The cathedral of Aurendal is not dead. It is waiting.', cam: 'down', fx: 'bubbles', tint: 'rgba(0,20,40,.45)', grade: 'deep', light: 'caustics' },
    { t: 'The fourteen walk beside you down the drowned nave. None of them look afraid. They look like they are coming home.', cam: 'left', grade: 'night', light: 'fog' },
    { t: 'At the altar, the chains the kings forged still hang, broken, three hundred years rusted.', cam: 'still', tint: 'rgba(30,10,10,.4)', grade: 'void', light: 'eclipse' },
    { t: 'Light gathers where the chains meet. It remembers every element. It remembers being whole.', art: 1, cam: 'up', flash: 1, sound: 'boss', fx: 'sparks', grade: 'night', light: 'glow', sil: 1, at: 'far', from: 'far' },
    { t: 'Vaelthys, the dream the land had of itself, opens its eyes and sees you.', art: 1, cam: 'in', fx: 'sparks', grade: 'gold', light: 'godrays', at: 'mid' },
    { t: 'It does not ask who you are. It asks if you can hold it.', art: 1, cam: 'still', fx: 'sparks', grade: 'gold', light: 'aurora', at: 'close', move: 'breathe' }
  ] };
})(typeof window !== 'undefined' ? window : this);
