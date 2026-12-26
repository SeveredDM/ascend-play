/* Ascend game engine: pure logic, no DOM. Works in the app and in Node for tests. */
(function (root) {
  'use strict';

  var STATS = ['STR', 'AGI', 'VIT', 'INT', 'PER'];
  var STAT_INFO = {
    STR: 'Strength: raises attack damage.',
    AGI: 'Agility: raises dodge and the chance to strike twice.',
    VIT: 'Vitality: raises HP and defense.',
    INT: 'Intelligence: raises MP, MP regen and skill power.',
    PER: 'Perception: raises critical hits and crystals found.'
  };

  var RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
  var QUEST_REWARD = {
    E: { xp: 15, cr: 3, en: 5 },
    D: { xp: 25, cr: 5, en: 8 },
    C: { xp: 40, cr: 8, en: 10 },
    B: { xp: 60, cr: 12, en: 14 },
    A: { xp: 90, cr: 18, en: 18 },
    S: { xp: 140, cr: 30, en: 25 }
  };
  // v7.3: real-life quests keep their worth at every level: a share of a level's XP on top of the flat amount,
  // and crystals that grow with your level the way shop prices do
  var QUEST_PCT = { E: 0.02, D: 0.03, C: 0.045, B: 0.065, A: 0.09, S: 0.13 };
  function questReward(s, rank) {
    var r = QUEST_REWARD[rank] || QUEST_REWARD.D, L = (s && s.player && s.player.level) || 1, e = plv(s);
    // v8.1 final pass: a lift for real quests through Lv 10 to 100, where fights had pushed their share of the night's XP down to a quarter
    var lift = 1 + 0.5 * Math.max(0, 1 - Math.abs(L - 50) / 55);
    return { xp: Math.round(r.xp + QUEST_PCT[rank in QUEST_PCT ? rank : 'D'] * xpNeeded(L) * lift), cr: Math.round(r.cr * (1 + (e - 1) / 30)), en: r.en };
  }
  var MAX_ENERGY = 100;
  // v4.2: energy refills over time, 1 point every ENERGY_REGEN_MIN minutes up to MAX_ENERGY, even while the app is closed.
  var ENERGY_REGEN_MIN = 6, ENERGY_REGEN_MS = ENERGY_REGEN_MIN * 60000;
  function regenEnergy(s, now) {
    var p = s && s.player; if (!p) return 0;
    now = now || Date.now();
    if (!p.enAt || p.enAt > now) { p.enAt = now; return 0; }
    if (p.energy >= MAX_ENERGY) { p.enAt = now; return 0; }
    var n = Math.floor((now - p.enAt) / ENERGY_REGEN_MS);
    if (n <= 0) return 0;
    var add = Math.min(n, MAX_ENERGY - p.energy);
    p.energy += add;
    p.enAt = p.energy >= MAX_ENERGY ? now : p.enAt + n * ENERGY_REGEN_MS;
    return add;
  }
  function energyNextIn(s, now) {
    var p = s.player; now = now || Date.now();
    if (p.energy >= MAX_ENERGY) return 0;
    return Math.max(0, (p.enAt || now) + ENERGY_REGEN_MS - now);
  }
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  var GATES = [
    { rank: 'E', name: 'Hollow Burrow', el: 'storm', rec: 1, lvl: [1, 3], cost: 10, cr: 12, xp: 15, theme: 'beast',
      minions: ['Ash Rat', 'Cave Fang'], boss: 'Burrow Matriarch', color: '#5fd38a', icons: ['rat', 'long-legged-spider', 'mole'] },
    { rank: 'D', name: 'Sunken Barracks', el: 'frost', rec: 8, lvl: [7, 10], cost: 12, cr: 25, xp: 30, theme: 'goblin',
      minions: ['Rustblade Imp', 'Bog Raider'], boss: 'Warchief Grell', color: '#9fd35f', icons: ['goblin-head', 'orc-head', 'viking-head'] },
    { rank: 'C', name: 'Glass Catacombs', el: 'light', rec: 16, lvl: [15, 19], cost: 15, cr: 40, xp: 50, theme: 'undead',
      minions: ['Bone Sentry', 'Hollow Monk'], boss: 'The Pale Abbot', color: '#c9d6e8', icons: ['skeleton', 'monk-face', 'dread-skull'] },
    { rank: 'B', name: 'Ironroot Forge', el: 'earth', rec: 25, lvl: [24, 29], cost: 18, cr: 60, xp: 75, theme: 'golem',
      minions: ['Slag Golem', 'Forge Hound'], boss: 'Anvil Titan', color: '#ff9a4a', icons: ['rock-golem', 'wolf-head', 'metal-golem-head'] },
    { rank: 'A', name: 'Moonless Spire', el: 'shadow', rec: 35, lvl: [33, 39], cost: 22, cr: 85, xp: 110, theme: 'wraith',
      minions: ['Veil Stalker', 'Night Oracle'], boss: 'Countess Vael', color: '#b07cff', icons: ['hooded-figure', 'witch-face', 'vampire-cape'] },
    { rank: 'S', name: 'Throne of Cinders', el: 'fire', rec: 48, lvl: [46, 53], cost: 26, cr: 120, xp: 160, theme: 'dragon',
      minions: ['Cinder Drake', 'Flame Herald'], boss: 'Kaldrith the Unburnt', color: '#ff4a6a', icons: ['wyvern', 'fire-silhouette', 'spiked-dragon-head'] },
    // v3.0: four deeper Gates (Astral tier)
    { rank: 'S', key: 'S2', name: 'Drowned Cathedral', el: 'water', rec: 58, lvl: [56, 62], cost: 28, cr: 150, xp: 200, theme: 'drowned',
      minions: ['Drowned Chorister', 'Tide Horror'], boss: 'The Tide Bishop', color: '#5fb8ff', icons: ['shambling-zombie', 'octoman', 'triton-head'] },
    { rank: 'S', key: 'S3', name: 'Stormcrown Peaks', el: 'storm', rec: 68, lvl: [66, 72], cost: 30, cr: 185, xp: 245, theme: 'peaks',
      minions: ['Thunder Harpy', 'Peak Minotaur'], boss: 'Storm Khan Arvos', color: '#ffe14a', icons: ['bird-mask', 'minotaur', 'centaur'] },
    { rank: 'S', key: 'S4', name: 'Hollow Sun Sanctum', el: 'light', rec: 80, lvl: [78, 84], cost: 32, cr: 225, xp: 300, theme: 'sanctum',
      minions: ['Gilded Zealot', 'Sunforged Golem'], boss: 'Hierarch Cassia', color: '#fff1a6', icons: ['sun-priest', 'golem-head', 'medusa-head'] },
    { rank: 'S', key: 'S5', name: 'The Abyssal Gate', el: 'shadow', rec: 92, lvl: [90, 100], cost: 35, cr: 280, xp: 380, theme: 'abyss',
      minions: ['Void Horror', 'Abyss Knight'], boss: 'The Hollow King', color: '#7a4aff', icons: ['tentacles-skull', 'black-knight-helm', 'daemon-skull'] }
  ];

  var SKILLS = [
    { id: 'fang', name: 'Fang Strike', lvl: 1, mp: 10, desc: 'A heavy blow: 1.8x damage.' },
    { id: 'step', name: 'Phantom Step', lvl: 3, mp: 12, desc: 'Dodge the next attack and crit on your next hit.' },
    { id: 'dread', name: 'Dread Aura', lvl: 7, mp: 18, desc: 'All enemies deal 30% less damage for 3 turns.' },
    { id: 'rend', name: 'Abyssal Rend', lvl: 15, mp: 30, desc: '3.2x damage that ignores defense.' },
    { id: 'domain', name: 'Sovereign Domain', lvl: 28, mp: 45, desc: 'You and your allies deal 50% more damage for 3 turns.' },
    // v5.1: personal skills now run all the way to Lv 100
    { id: 'p_bind', name: 'Shadow Bind', lvl: 11, mp: 16, eff: { mult: 1.2, stun: 45 }, color: '#b07cff', desc: 'A grasping strike: 1.2x damage and a 45% chance to stun.' },
    { id: 'p_siphon', name: 'Siphon Strike', lvl: 20, mp: 24, eff: { mult: 1.6, lifesteal: 40 }, color: '#ff6a8a', desc: '1.6x damage, and you heal for 40% of it.' },
    { id: 'p_veil', name: 'Night Veil', lvl: 24, mp: 26, eff: { shield: 25 }, color: '#7fb2ff', desc: 'A barrier that absorbs damage worth 25% of your max HP.' },
    { id: 'p_rain', name: 'Umbral Rain', lvl: 33, mp: 34, eff: { mult: 1.3, aoe: true, magic: true }, color: '#9a7cff', desc: 'Dark rain hits every enemy for 1.3x magic damage.' },
    { id: 'p_wind', name: 'Second Wind', lvl: 38, mp: 36, eff: { heal: 32 }, color: '#5fd38a', desc: 'Recover 32% of your max HP.' },
    { id: 'p_focus', name: 'Hunter\u2019s Focus', lvl: 45, mp: 40, eff: { atk: 25, crit: 35, turns: 3 }, color: '#ffd36a', desc: '+25% attack and +35% crit chance for 3 turns.' },
    { id: 'p_lance', name: 'Rift Lance', lvl: 52, mp: 46, eff: { mult: 2.6, ignoreDef: true }, color: '#3fb8ff', desc: '2.6x damage that ignores defense.' },
    { id: 'p_call', name: 'Monarch\u2019s Call', lvl: 60, mp: 50, eff: { allyAtk: 60, def: 15, turns: 3 }, color: '#b07cff', desc: 'Your Mythos deal 60% more damage and you take less for 3 turns.' },
    { id: 'p_barrage', name: 'Eclipse Barrage', lvl: 68, mp: 54, eff: { mult: 0.95, hits: 4 }, color: '#c9a6ff', desc: 'Four quick strikes at 0.95x each.' },
    { id: 'p_ward', name: 'Abyss Ward', lvl: 76, mp: 58, eff: { shield: 40, def: 30, turns: 3 }, color: '#7fe8ff', desc: 'A barrier worth 40% of your max HP and +30% defense for 3 turns.' },
    { id: 'p_break', name: 'Worldbreaker', lvl: 86, mp: 66, eff: { mult: 2.2, aoe: true, ignoreDef: true }, color: '#ff7a2a', desc: '2.2x damage to every enemy, ignoring defense.' },
    { id: 'p_ascend', name: 'Ascendant Form', lvl: 95, mp: 80, eff: { atk: 50, def: 30, crit: 30, allyAtk: 50, turns: 4 }, color: '#fff1a6', desc: 'For 4 turns: +50% attack, +30% defense, +30% crit, and your Mythos hit 50% harder.' },
    // v7.5: six more skills from Lv 196 to Lv 250, each stronger than the last
    { id: 'p_nova', name: 'Starfall Nova', lvl: 103, mp: 72, eff: { mult: 1.8, aoe: true, magic: true, stun: 25 }, color: '#9fb8ff', desc: 'Falling stars hit every enemy for 1.8x magic damage, with a 25% chance to stun each.' },
    { id: 'p_reaper', name: 'Void Reaper', lvl: 108, mp: 78, eff: { mult: 3.4, ignoreDef: true, lifesteal: 35 }, color: '#c06aff', desc: '3.4x damage that ignores defense, and you heal for 35% of it.' },
    { id: 'p_bastion', name: 'Eternal Bastion', lvl: 113, mp: 84, eff: { shield: 55, heal: 20, def: 40, turns: 3 }, color: '#8fe8ff', desc: 'Heal 20%, a barrier worth 55% of your max HP, and +40% defense for 3 turns.' },
    { id: 'p_judgment', name: 'Thousand Judgments', lvl: 118, mp: 88, eff: { mult: 1.4, hits: 5, crit: 20 }, color: '#ffe08a', desc: 'Five strikes at 1.4x each, with +20% crit chance.' },
    { id: 'p_decree', name: 'Sovereign\u2019s Decree', lvl: 123, mp: 92, eff: { weak: 3, atk: 40, allyAtk: 80, turns: 3 }, color: '#ffb36a', desc: 'Every enemy deals 30% less for 3 turns, while you hit 40% harder and your Mythos 80% harder.' },
    { id: 'p_apex', name: 'Ascendant Apocalypse', lvl: 130, mp: 120, eff: { mult: 4.5, aoe: true, magic: true, ignoreDef: true }, color: '#fff6d6', desc: 'The Lv 250 skill: 4.5x magic damage to every enemy, ignoring defense.' }
  ];
  // v7.5: Ascendant Marks. Every 10 levels past Lv 110 (new scale) leaves a mark: +1% attack and +1% max HP each, and +1% crit for every fourth mark.
  function ascMarks(s) { return Math.max(0, Math.min(14, Math.floor(((s.player && s.player.level) || 1) - 110) / 10 | 0)); }
  function personalEffSkills(s) { var L = plv(s); return SKILLS.filter(function (k) { return k.eff && L >= k.lvl; }).map(function (k) { return { id: k.id, name: k.name, mp: k.mp, eff: k.eff, color: k.color, desc: k.desc, personal: true, rank: 1 }; }); }

  var ALLIES = [
    { id: 'squire', el: 'light', bond: { k: 'def', per: 1.5 }, name: 'Pellin', role: 'Tank', unlock: 25, call: 14, hp: 1.5, atk: 0.5, taunt: 0.6,
      desc: 'A loyal armored Mythos. Draws enemy attacks.', color: '#7fb2ff' },
    { id: 'wisp', el: 'fire', bond: { k: 'atk', per: 1.5 }, name: 'Tindi', role: 'Caster', unlock: 60, call: 18, hp: 0.6, atk: 0.8, burn: true,
      desc: 'A living flame. Its hits burn for 3 turns.', color: '#ff9a4a' },
    { id: 'archer', el: 'frost', bond: { k: 'crit', per: 1 }, name: 'Isvel', role: 'Striker', unlock: 120, call: 22, hp: 0.75, atk: 1.15,
      desc: 'A frozen archer that never misses.', color: '#7fe8ff' },
    { id: 'colossus', el: 'earth', bond: { k: 'res', per: 2.5 }, name: 'Gormun', role: 'Guardian', unlock: 200, call: 26, hp: 2.3, atk: 0.6, taunt: 0.75, guard: 0.3, ward: 0.2,
      desc: 'A walking fortress. Takes 30% less damage and shields you.', color: '#c79352' },
    { id: 'assassin', el: 'shadow', bond: { k: 'crit', per: 1.5 }, name: 'Kaith', role: 'Assassin', unlock: 320, call: 28, hp: 0.8, atk: 1.3, crit: 35,
      desc: 'Strikes from the dark with frequent critical hits.', color: '#b07cff' },
    { id: 'wyrm', el: 'fire', bond: { k: 'atk', per: 2 }, name: 'Vornel', role: 'Legend', unlock: 600, call: 40, hp: 1.6, atk: 1.5, aoe: true,
      desc: 'An ancient dragon Mythos. Breathes fire on every enemy.', color: '#ff4a6a' },
    // v1.7: twelve more spirits
    { id: 'moth', el: 'shadow', bond: { k: 'dodge', per: 1.2 }, name: 'Luski', role: 'Caster', unlock: 45, call: 16, hp: 0.6, atk: 0.7, stCh: 0.5,
      desc: 'Shakes poison dust. Its hits often poison.', color: '#9fd35f' },
    { id: 'stormhound', el: 'storm', bond: { k: 'crit', per: 1 }, name: 'Kesto', role: 'Striker', unlock: 80, call: 18, hp: 0.85, atk: 1.0, crit: 20,
      desc: 'A crackling wolf. Its bites can shock.', color: '#ffe14a' },
    { id: 'salamander', el: 'fire', bond: { k: 'def', per: 1.2 }, name: 'Magli', role: 'Tank', unlock: 95, call: 18, hp: 1.45, atk: 0.6, taunt: 0.55, guard: 0.15, burn: true,
      desc: 'A slow lava lizard. Soaks hits and burns what it bites.', color: '#ff7a2a' },
    { id: 'lumen', el: 'light', bond: { k: 'def', per: 1.5 }, name: 'Aeli', role: 'Healer', unlock: 110, call: 20, hp: 0.7, atk: 0.45, heal: 4, cleanse: true,
      desc: 'Heals you a little each turn and clears one status effect.', color: '#fff1a6' },
    { id: 'raven', el: 'shadow', bond: { k: 'crit', per: 1 }, name: 'Skarri', role: 'Striker', unlock: 140, call: 20, hp: 0.7, atk: 1.05, hits: 2, hitMult: 0.6,
      desc: 'Pecks twice a turn from the dark.', color: '#6a5a9a' },
    { id: 'frostgolem', el: 'frost', bond: { k: 'res', per: 2 }, name: 'Haldi', role: 'Guardian', unlock: 150, call: 24, hp: 2.0, atk: 0.55, taunt: 0.7, guard: 0.25,
      desc: 'A block of living ice. Draws attacks and can freeze foes.', color: '#9fe0ff' },
    { id: 'fox', el: 'fire', bond: { k: 'dodge', per: 1.2 }, name: 'Vixi', role: 'Trickster', unlock: 165, call: 20, hp: 0.7, atk: 0.95, burn: true, hits: 2, hitMult: 0.55,
      desc: 'A quick fire fox. Two burning bites a turn.', color: '#ff9a4a' },
    { id: 'imp', el: 'shadow', bond: { k: 'dodge', per: 1.5 }, name: 'Grikki', role: 'Trickster', unlock: 185, call: 16, hp: 0.6, atk: 0.6, curse: true, mpGift: 3,
      desc: 'Curses enemies so they hit softer, and feeds you MP.', color: '#c07cff' },
    { id: 'eel', el: 'storm', bond: { k: 'allyAtk', per: 3 }, name: 'Ondri', role: 'Caster', unlock: 230, call: 26, hp: 0.8, atk: 0.9, aoe: true, aoeMult: 0.55, stCh: 0.25,
      desc: 'Arcs lightning through every enemy.', color: '#7fe8ff' },
    { id: 'lion', el: 'light', bond: { k: 'atk', per: 2 }, name: 'Rahmi', role: 'Striker', unlock: 270, call: 26, hp: 1.1, atk: 1.2, crit: 25, cleanse: true,
      desc: 'A radiant hunter that also clears one status from you each turn.', color: '#ffd36a' },
    { id: 'yeti', el: 'frost', bond: { k: 'def', per: 1.5 }, name: 'Humla', role: 'Brawler', unlock: 290, call: 26, hp: 1.6, atk: 1.0, taunt: 0.5, stCh: 0.25,
      desc: 'A mountain of fur and ice. Big hits that can freeze.', color: '#e8f4ff' },
    { id: 'hawk', el: 'storm', bond: { k: 'crit', per: 1.5 }, name: 'Zirrik', role: 'Legend', unlock: 720, call: 38, hp: 1.3, atk: 1.5, aoe: true, aoeMult: 0.8, stCh: 0.35,
      desc: 'A storm with wings. Lightning strikes every enemy.', color: '#ffe14a' }
  ];
  var MAX_ALLY_LVL = 250;
  var MAX_PLAYER_LVL = 250;
  // v7.3: the hero and Mythos climb to Lv 250, and each stat to 150. The game's tables (Gates, regions, foes, legends,
  // skills, ranks) keep their old 1-130 scale: up to Lv 10 a level is a level, above it two new levels are one old one.
  // effLv() turns a level you see into the table scale, plv(s) is the hero's, showLv() turns a table level into one you see.
  var STAT_CAP = 150;
  function effLv(L) { L = L || 1; return L <= 10 ? L : (L + 10) / 2; }
  function showLv(l) { l = l || 1; return Math.round(l <= 10 ? l : 2 * l - 10); }
  function plv(s) { return effLv((s && s.player && s.player.level) || 1); }
  function pointsAt(L) { return 3 * (Math.min(L, 10) - 1) + 2 * Math.max(0, L - 10); }
  // Spirits grow on their own: they earn bond XP by fighting, and evolve at Lv 10 and Lv 20.
  var EVOLVE_AT = [1, 16, 45], ULT_AT = 110;
  // v5.1: each form has a level cap. Past it a spirit banks its experience until you choose to evolve it.
  var LVL_CAP = [20, 60, 250, 250], BANK_MAX = 6000, LEGACY_MAX = 60;
  var CUR = null; // the save the UI is showing, so form lookups can follow each spirit's route
  function webData() { var B = (typeof window !== 'undefined' && window.BRANCHES) || (typeof global !== 'undefined' && global.BRANCHES); if (!B && typeof require === 'function') { try { B = require('./branches.js'); } catch (e) { B = null; } } return B || {}; }
  function branchesData() { return webData().ROUTES || {}; }
  var FORM_MULT = [1, 1.3, 1.65, 2.05];
  var ALLY_FORMS = {
    squire: [null,
      { name: 'Pelland', desc: 'Heavier armor and a tower shield. Draws more attacks and shrugs off 15% of damage.', perks: { taunt: 0.7, guard: 0.15 } },
      { name: 'Pellandor', desc: 'Cannot stay down: rises once per battle at 40% HP, and guards you while it stands.', perks: { taunt: 0.8, guard: 0.25, ward: 0.15, revive: 1 }, color: '#ffd36a' }],
    wisp: [null,
      { name: 'Tindrel', desc: 'A roaring flame. Its burns hit far harder.', perks: { burnPct: 0.45 }, color: '#ff7a2a' },
      { name: 'Tindaros', desc: 'Sets every enemy ablaze at once, and is reborn from its ashes once per battle.', perks: { aoe: true, aoeMult: 0.6, burnPct: 0.5, revive: 1 }, color: '#ffd36a' }],
    archer: [null,
      { name: 'Isvane', desc: 'Looses two arrows each turn.', perks: { hits: 2, hitMult: 0.68 } },
      { name: 'Isvaneth', desc: 'Three frozen arrows a turn. Struck enemies are chilled and hit 30% softer.', perks: { hits: 3, hitMult: 0.55, chill: true }, color: '#bff4ff' }],
    colossus: [null,
      { name: 'Gormath', desc: 'A moving wall. Takes 40% less damage and shields you more.', perks: { guard: 0.4, taunt: 0.8, ward: 0.25 } },
      { name: 'Gormentar', desc: 'An unbreakable titan. Takes half damage and cuts the damage you take by 35%.', perks: { guard: 0.5, taunt: 0.85, ward: 0.35 }, color: '#e8d0a8' }],
    assassin: [null,
      { name: 'Kaithen', desc: 'Its crits land more often and cut deeper.', perks: { crit: 45, critMult: 2.1 } },
      { name: 'Kaithorin', desc: 'Strikes twice from the shadows, with crits that cut deeper still.', perks: { crit: 50, critMult: 2.3, hits: 2, hitMult: 0.7 }, color: '#e0b3ff' }],
    wyrm: [null,
      { name: 'Vornak', desc: 'Its breath now leaves every enemy burning.', perks: { burn: true, aoeMult: 0.85 } },
      { name: 'Vornakar', desc: 'An apocalypse with wings. Full-power fire on every enemy, with heavy burns.', perks: { burn: true, aoeMult: 1.05, burnPct: 0.35 }, color: '#ffb36a' }],
    moth: [null,
      { name: 'Luskar', desc: 'Its dust now drifts over every enemy.', perks: { aoe: true, aoeMult: 0.5, stCh: 0.4 } },
      { name: 'Luskavel', desc: 'A storm of poison wings over the whole field.', perks: { aoe: true, aoeMult: 0.75, stCh: 0.6 }, color: '#d8ff7a' }],
    stormhound: [null,
      { name: 'Kestrin', desc: 'Bites twice a turn.', perks: { hits: 2, hitMult: 0.65, crit: 25 } },
      { name: 'Kestaran', desc: 'Three lightning bites a turn, each likely to shock.', perks: { hits: 3, hitMult: 0.55, stCh: 0.4, crit: 30 }, color: '#fff6a6' }],
    salamander: [null,
      { name: 'Magoran', desc: 'Thicker scales and hotter burns.', perks: { guard: 0.25, taunt: 0.65, burnPct: 0.35 } },
      { name: 'Magorath', desc: 'A walking volcano that shields you with its bulk.', perks: { guard: 0.35, taunt: 0.75, burnPct: 0.45, ward: 0.15 }, color: '#ffb36a' }],
    lumen: [null,
      { name: 'Aelith', desc: 'Stronger healing each turn, and it clears a status from you.', perks: { heal: 6 } },
      { name: 'Aelithra', desc: 'Big heals every turn, clears a status, and rises once if it falls.', perks: { heal: 8, revive: 1, atk: 0.6 }, color: '#ffffff' }],
    raven: [null,
      { name: 'Skarrel', desc: 'Three pecks a turn.', perks: { hits: 3, hitMult: 0.5 } },
      { name: 'Skarrovan', desc: 'Three heavy strikes a turn that can poison.', perks: { hits: 3, hitMult: 0.62, stCh: 0.35 }, color: '#9a7cff' }],
    frostgolem: [null,
      { name: 'Haldrun', desc: 'Harder ice. Takes less damage and guards you.', perks: { guard: 0.35, taunt: 0.8, ward: 0.15 } },
      { name: 'Haldrumel', desc: 'An ice fortress that freezes attackers more often.', perks: { guard: 0.45, taunt: 0.85, ward: 0.25, stCh: 0.35 }, color: '#e8fbff' }],
    fox: [null,
      { name: 'Vixara', desc: 'Faster, hotter bites.', perks: { hits: 2, hitMult: 0.7, burnPct: 0.35 } },
      { name: 'Vixanthe', desc: 'Three burning strikes a turn.', perks: { hits: 3, hitMult: 0.6, burnPct: 0.4 }, color: '#ffd36a' }],
    imp: [null,
      { name: 'Grikkon', desc: 'Stronger curses and more MP for you.', perks: { mpGift: 5, atk: 0.75 } },
      { name: 'Grikkaroth', desc: 'Curses every enemy at once and pours MP into you.', perks: { mpGift: 8, aoe: true, aoeMult: 0.5 }, color: '#e0b3ff' }],
    eel: [null,
      { name: 'Ondrel', desc: 'Stronger lightning across every enemy.', perks: { aoeMult: 0.7 } },
      { name: 'Ondrathos', desc: 'A sea storm that shocks the whole field.', perks: { aoeMult: 0.9, stCh: 0.4 }, color: '#bff4ff' }],
    lion: [null,
      { name: 'Rahmar', desc: 'Crits more often and harder.', perks: { crit: 35, critMult: 2.0 } },
      { name: 'Rahmaran', desc: 'Two blazing strikes a turn with brutal crits.', perks: { crit: 40, critMult: 2.2, hits: 2, hitMult: 0.75 }, color: '#fff1a6' }],
    yeti: [null,
      { name: 'Humlor', desc: 'Two heavy blows a turn.', perks: { hits: 2, hitMult: 0.7 } },
      { name: 'Humlorun', desc: 'Two crushing blows that often freeze.', perks: { hits: 2, hitMult: 0.85, stCh: 0.4, guard: 0.15 }, color: '#ffffff' }],
    hawk: [null,
      { name: 'Zirrakor', desc: 'Bigger, louder lightning on every enemy.', perks: { aoeMult: 0.95 } },
      { name: "Zirraketh", desc: 'The sky itself, striking every enemy and shocking most of them.', perks: { aoeMult: 1.1, stCh: 0.5 }, color: '#fff6c8' }]
  };

  // ---------- elements and status effects (v1.7) ----------
  var ELEMENTS = {
    fire: { name: 'Fire', icon: '\uD83D\uDD25', color: '#ff7a2a', status: 'burn' },
    water: { name: 'Water', icon: '\uD83D\uDCA7', color: '#3d8bff', status: 'soak' },
    earth: { name: 'Earth', icon: '\u26F0\uFE0F', color: '#c79352', status: 'crush' },
    frost: { name: 'Frost', icon: '\u2744\uFE0F', color: '#7fe8ff', status: 'freeze' },
    storm: { name: 'Storm', icon: '\u26A1', color: '#ffe14a', status: 'shock' },
    light: { name: 'Light', icon: '\u2600\uFE0F', color: '#fff1a6', status: null },
    shadow: { name: 'Shadow', icon: '\uD83C\uDF19', color: '#b07cff', status: 'poison' }
  };
  var EL_KEYS = ['fire', 'water', 'earth', 'storm', 'frost', 'light', 'shadow'];
  // v4.5: seven elements. Water beats Fire, Fire beats Frost, Frost beats Earth, Earth beats Storm, Storm beats Water.
  // Light and Shadow beat each other.
  var BEATS = { water: 'fire', fire: 'frost', frost: 'earth', earth: 'storm', storm: 'water', light: 'shadow', shadow: 'light' };
  var STATUS = {
    burn: { name: 'Burn', icon: '\uD83D\uDD25', desc: 'Takes fire damage each turn for 3 turns.', turns: 3 },
    poison: { name: 'Poison', icon: '\u2620\uFE0F', desc: 'Takes damage each turn for 4 turns.', turns: 4 },
    freeze: { name: 'Freeze', icon: '\u2744\uFE0F', desc: 'Loses its next turn.', turns: 1 },
    shock: { name: 'Shock', icon: '\u26A1', desc: 'Takes 25% more damage for 2 turns.', turns: 2 },
    soak: { name: 'Soak', icon: '\uD83D\uDCA7', desc: 'Drenched: deals 30% less damage for 2 turns.', turns: 2 },
    crush: { name: 'Crush', icon: '\u26F0\uFE0F', desc: 'Armor cracked: takes 20% more damage and can\u2019t guard for 2 turns.', turns: 2 }
  };
  // ---------- v3.0 spirit roster: 64 spirit lines (66 from v4.5), each with three forms, and legendary spirits ----------
  var SPIRIT_RARITY = { common: { name: 'Common', mult: 0.92, unlock: 70, call: 16, recruit: 0.6, color: '#c9d6e8' }, rare: { name: 'Rare', mult: 1, unlock: 170, call: 20, recruit: 0.45, color: '#3fb8ff' },
    epic: { name: 'Epic', mult: 1.12, unlock: 340, call: 26, recruit: 0.3, color: '#b07cff' }, legendary: { name: 'Legendary', mult: 2.0, unlock: 900, call: 34, recruit: 0.15, color: '#ffd36a' },
    mythic: { name: 'Mythic', mult: 1.58, unlock: 9999, call: 44, recruit: 0, color: '#ff6ad5' } };
  var NEW_SPIRITS = [
    ["cinderpup", "fire", "Striker", "common", ["Brasko", "Braskar", "Braskathar"], ["sitting-dog", "hound", "hyena-head"], "A hearth-born pup that never stops running."],
    ["emberbeetle", "fire", "Guardian", "common", ["Khepi", "Khepra", "Kheprathis"], ["flying-beetle", "scarab-beetle", "gold-scarab"], "Its shell stays warm for a hundred years."],
    ["pyreboar", "fire", "Brawler", "rare", ["Grunno", "Grunnak", "Grunnathor"], ["boar", "boar", "mammoth"], "Charges first and thinks never."],
    ["flarebat", "fire", "Assassin", "common", ["Rhazzi", "Rhazzel", "Rhazzara"], ["bat", "evil-bat", "bat-wing"], "Hunts by the heat of a heartbeat."],
    ["kilngolem", "earth", "Tank", "rare", ["Brulo", "Bruldan", "Bruldanor"], ["rock-golem", "golem-head", "metal-golem-head"], "Brick and coal given a stubborn will."],
    ["hearthfinch", "fire", "Healer", "common", ["Pippet", "Pippora", "Pipporel"], ["hummingbird", "hummingbird", "parrot-head"], "Its song mends small wounds."],
    ["scorchion", "fire", "Assassin", "epic", ["Skorra", "Skorrath", "Skorrathane"], ["scorpion", "scorpion", "scorpio"], "A desert hunter with a burning tail."],
    ["frostfang", "frost", "Striker", "common", ["Rhenni", "Rhenvar", "Rhenvargal"], ["wolf-head", "wolf-howl", "direwolf"], "Runs with the first snow."],
    ["snowowl", "frost", "Healer", "common", ["Owlu", "Owlin", "Owlithe"], ["barn-owl", "owl", "owl"], "Watches over sleepers on cold nights."],
    ["glaciturtle", "water", "Tank", "rare", ["Tulvo", "Tulvoran", "Tulvorath"], ["turtle", "sea-turtle", "turtle-shell"], "Slow, patient and very hard to move."],
    ["penguin", "frost", "Trickster", "common", ["Pingu", "Pingren", "Pingorel"], ["penguin", "penguin", "penguin"], "Slides in, steals the spotlight, slides out."],
    ["mammoth", "frost", "Brawler", "epic", ["Mamu", "Mamurak", "Mamurathor"], ["elephant", "mammoth", "mammoth"], "Remembers every winter there ever was."],
    ["walrus", "water", "Guardian", "common", ["Tuskel", "Tuskelan", "Tuskelmar"], ["walrus-head", "walrus-head", "walrus-head"], "Guards the ice shelf like it owns it."],
    ["rimesquid", "water", "Caster", "rare", ["Kallo", "Kallorin", "Kallorax"], ["squid", "giant-squid", "kraken-tentacle"], "Ink that freezes on contact."],
    ["frostlynx", "frost", "Assassin", "rare", ["Sylka", "Sylkarr", "Sylkarrin"], ["lynx-head", "lynx-head", "saber-toothed-cat-head"], "You hear it only after it has gone."],
    ["glacierstag", "frost", "Guardian", "epic", ["Fjelli", "Fjellan", "Fjellmarr"], ["deer", "deer", "stag-head"], "Its antlers ring like ice bells."],
    ["sparkmouse", "storm", "Trickster", "common", ["Zippi", "Zippel", "Zippelmar"], ["mouse", "seated-mouse", "seated-mouse"], "Small, fast and full of static."],
    ["stormram", "storm", "Brawler", "rare", ["Ramzo", "Ramzar", "Ramzarok"], ["goat", "ram-profile", "ram-profile"], "Every head-butt is a thunderclap."],
    ["voltmantis", "storm", "Assassin", "rare", ["Klikk", "Klikkar", "Klikkarov"], ["praying-mantis", "praying-mantis", "praying-mantis"], "Its blades crackle before they strike."],
    ["galefly", "storm", "Striker", "common", ["Dazzi", "Dazzrin", "Dazzrinoth"], ["dragonfly", "dragonfly", "dragonfly"], "Rides the wind ahead of the rain."],
    ["stormjelly", "storm", "Caster", "common", ["Jubbi", "Jubbrel", "Jubbrelle"], ["jellyfish", "jellyfish", "jellyfish"], "A drifting cloud of tiny lightning."],
    ["boltbee", "storm", "Trickster", "common", ["Bizzi", "Bizzrak", "Bizzrava"], ["bee", "wasp-sting", "beehive"], "Buzzes louder than a power line."],
    ["thunderbison", "earth", "Tank", "rare", ["Bovri", "Bovrak", "Bovrakun"], ["bison", "bison", "bison"], "Its hooves sound like a coming storm."],
    ["skyray", "water", "Healer", "rare", ["Manti", "Mantiel", "Mantielle"], ["manta-ray", "manta-ray", "manta-ray"], "Glides through storms, gathering calm."],
    ["dawnhare", "light", "Trickster", "common", ["Lepi", "Lepira", "Lepiraun"], ["rabbit", "rabbit", "rabbit"], "Leaps between beams of morning light."],
    ["halohorn", "light", "Healer", "epic", ["Aurel", "Aurelind", "Aurelinthe"], ["horse-head", "unicorn", "pegasus"], "Its horn glows brighter near the hurt."],
    ["glimmerfly", "light", "Caster", "common", ["Flecki", "Fleckan", "Fleckaria"], ["butterfly", "butterfly", "butterfly-flower"], "Each wingbeat scatters little suns."],
    ["gildswan", "light", "Caster", "rare", ["Cygni", "Cygnel", "Cygnaria"], ["swan", "swan", "swan-breeze"], "Graceful on water, blinding in flight."],
    ["radianttiger", "light", "Striker", "rare", ["Taigo", "Taigran", "Taigranel"], ["tiger", "tiger", "tiger-head"], "Stripes of pure daylight."],
    ["sungargoyle", "earth", "Guardian", "rare", ["Gargi", "Gargoth", "Gargothane"], ["gargoyle", "gargoyle", "gargoyle"], "Stone by day, a shield by night."],
    ["glinthog", "earth", "Tank", "common", ["Spikki", "Spikkon", "Spikkelor"], ["hedgehog", "hedgehog", "hedgehog"], "Its quills catch and throw back light."],
    ["solarbull", "light", "Brawler", "epic", ["Torrel", "Torrhan", "Torrhanos"], ["bull", "bull", "charging-bull"], "Charges like the sun coming up."],
    ["shadecat", "shadow", "Assassin", "common", ["Mewli", "Mewlan", "Mewlath"], ["cat", "hollow-cat", "saber-toothed-cat-head"], "It was always in the room."],
    ["cryptspider", "shadow", "Caster", "common", ["Krypa", "Krypel", "Krypelda"], ["hanging-spider", "angular-spider", "masked-spider"], "Spins webs out of old shadows."],
    ["graveghost", "shadow", "Trickster", "common", ["Weeli", "Weelan", "Weelanore"], ["floating-ghost", "ghost", "ghost-ally"], "Whispers secrets that are mostly lies."],
    ["nightviper", "shadow", "Striker", "rare", ["Sessa", "Sessath", "Sessathra"], ["snake", "rattlesnake", "hydra"], "Strikes from wherever you are not looking."],
    ["bogfrog", "water", "Healer", "common", ["Plopp", "Ploppun", "Ploppunar"], ["frog", "toad-teeth", "frog-prince"], "Croaks a dark lullaby that soothes wounds."],
    ["miretroll", "earth", "Tank", "rare", ["Boggu", "Boggrum", "Boggrumak"], ["troll", "ogre", "cyclops"], "Big, mossy and surprisingly loyal."],
    ["abysscrab", "water", "Guardian", "common", ["Krabbi", "Krabbon", "Krabbonar"], ["crab", "crab", "crab"], "Sideways, armored and stubborn."],
    ["werewolf", "shadow", "Brawler", "epic", ["Nylu", "Nylgar", "Nylvaren"], ["wolf-head", "werewolf", "werewolf"], "Stronger every night the moon is gone."],
    // v5.3: new mainland lines to fill gaps (water and earth had few)
    ["tidefin", "water", "Striker", "common", ["Finno", "Finnrok", "Finnrokar"], ["sea-serpent", "sea-serpent", "sea-serpent"], "A little fish that bites far above its size."],
    ["mistotter", "water", "Trickster", "common", ["Ottel", "Ottelin", "Ottelvane"], ["fox", "fox-head", "fox-tail"], "It hides in fog and steals shiny things."],
    ["reefdrake", "water", "Dragon", "epic", ["Korri", "Korrilyn", "Korrilynth"], ["wyvern", "dragon-head", "spiked-dragon-head"], "Hatched in a coral reef, it guards the warm shallows."],
    ["thornbuck", "earth", "Striker", "rare", ["Brindl", "Brindlan", "Brindlanoc"], ["deer", "deer", "deer"], "Its antlers grow a new thorn for every fight it wins."],
    ["mossling", "earth", "Healer", "common", ["Mosli", "Moswin", "Moswinnel"], ["frog", "toad-teeth", "frog-prince"], "A walking clump of moss that heals whatever it sits on."],
    ["quarrymole", "earth", "Assassin", "common", ["Diggu", "Diggrun", "Diggrunel"], ["hedgehog", "hedgehog", "hedgehog"], "It strikes from under the ground and is gone before you turn."],
    ["sandwyrm", "earth", "Dragon", "epic", ["Dunlo", "Dunlorak", "Dunlorakun"], ["wyvern", "dragon-head", "spiked-dragon-head"], "It swims through sand the way fish swim through water."],
    ["geodeowl", "earth", "Caster", "rare", ["Geodi", "Geodrin", "Geodrinath"], ["raven", "crow-dive", "vulture"], "Its eyes are geodes, and it sees veins of crystal through stone."],
  ];
  var LEGEND_SPIRITS = [
    ["aurelion", "fire", ["Aurelion, Ember Hatchling", "Aurelion, Sunfire Phoenix", "Aurelion, Phoenix Eternal"], ["flame-spin", "fire-dash", "eagle-emblem"], "A phoenix that has burned and risen a thousand times.", "A legendary flame. Burns every enemy and rises once if it falls.", {"burnPct": 0.4}],
    ["glaciara", "frost", ["Glaciara, Frozen Wyrmling", "Glaciara, Glacier Leviathan", "Glaciara, Leviathan of the Pole"], ["seahorse", "sea-dragon", "sea-dragon"], "A sea serpent that sleeps beneath the ice of the world.", "Frost on every enemy, and it guards you while it stands.", {"ward": 0.2, "taunt": 0.5}],
    ["raijura", "storm", ["Raijura, Storm Drakeling", "Raijura, Thunder Dragon", "Raijura, Sky Sovereign"], ["dragon-spiral", "double-dragon", "spiked-dragon-head"], "A dragon born from the first thunderclap.", "Lightning on every enemy, most of them shocked.", {"stCh": 0.5}],
    ["seraphis", "light", ["Seraphis, Lantern Mythos", "Seraphis, Dawn Herald", "Seraphis, Seraph of First Light"], ["angel-wings", "angel-wings", "angel-outfit"], "The light that walked out of the first Gate.", "Radiant blasts on every enemy, and heals you each turn.", {"heal": 5, "cleanse": true}],
    ["noctyrr", "shadow", ["Noctyrr, Abyss Spawn", "Noctyrr, Deep Kraken", "Noctyrr, Kraken of the Endless Night"], ["octopus", "giant-squid", "kraken-tentacle"], "A hunger from the bottom of the dark sea.", "Curses every enemy and feeds you MP.", {"curse": true, "mpGift": 6}],
    ["aeris", "storm", ["Aeris, Sky Cub", "Aeris, Storm Griffin", "Aeris, Griffin of the High Winds"], ["griffin-symbol", "griffin-symbol", "griffin-shield"], "Half eagle, half lion, all storm.", "Strikes every enemy with wind and lightning, three times as fast.", {"hits": 1, "crit": 30}],
    ["marivane", "water", ["Marivane, Tide Hatchling", "Marivane, Tidal Hydra", "Marivane, Hydra of the Seven Seas"], ["sea-serpent", "hydra", "hydra"], "A hydra whose every head is a different sea.", "Floods every enemy, leaving most of them soaked, and heals you each turn.", {"heal": 4, "stCh": 0.45}],
    ["terrakon", "earth", ["Terrakon, Pebble Whelp", "Terrakon, Mountain Behemoth", "Terrakon, Titan of the Deep Earth"], ["dinosaur-rex", "dinosaur-rex", "dinosaur-rex"], "A beast as old as the bedrock, with mountains on its back.", "Quakes every enemy, cracking their armor, and shields you while it stands.", {"ward": 0.15, "taunt": 0.4, "stCh": 0.45}],
  ];
  // v4.7: the twelve zodiac spirits. Mythic (twice a legendary), found only by beating their raid boss (raids.js).
  var ZODIAC_SPIRITS = [
    ["ariox", "fire", ["Ariox, Ember Lamb", "Ariox, Starfire Ram", "Ariox, Ram of the First Spark"], ["ram", "ram-profile", "ram"], "The first star to ever catch fire, wearing the shape of a ram.", "Charges every enemy in starfire, burning them deep.", {"burnPct": 0.5, "crit": 20}],
    ["taurok", "earth", ["Taurok, Star Calf", "Taurok, Meteor Bull", "Taurok, Bull of the Unmoving Sky"], ["bull", "charging-bull", "bull"], "A bull of fallen stars that has never once taken a step back.", "Shakes the ground under every enemy and takes the hits meant for you.", {"taunt": 0.6, "ward": 0.25}],
    ["gemmira", "light", ["Gemmira, Twin Lights", "Gemmira, Mirror Twins", "Gemmira, Twins of Dawn and Dusk"], ["fairy", "angel-wings", "angel-outfit"], "Two lights that were one star, and still finish each other's spells.", "Two strikes on every enemy, healing and cleansing you each turn.", {"heal": 6, "cleanse": true, "hits": 1}],
    ["cancrys", "water", ["Cancrys, Tide Crab", "Cancrys, Moonshell Crab", "Cancrys, Crab of the Silver Tide"], ["crab", "crab", "crab"], "A crab whose shell holds the light of a sunken moon.", "Floods every enemy and shields you behind its moonshell.", {"ward": 0.3, "taunt": 0.4, "stCh": 0.5}],
    ["leonar", "fire", ["Leonar, Star Cub", "Leonar, Star Lion", "Leonar, Lion of the Blazing Crown"], ["lion", "tiger-head", "lion"], "A lion with a crown of sunfire that never sets.", "Roars fire across every enemy, with brutal critical hits.", {"crit": 35, "burnPct": 0.4}],
    ["virenne", "earth", ["Virenne, Seed Sprite", "Virenne, Harvest Dryad", "Virenne, Maiden of the Golden Field"], ["fairy", "woman-elf-face", "angel-outfit"], "The keeper of every harvest, older than the first field.", "Crushes every enemy with stone and thorn, and feeds you HP and MP.", {"heal": 7, "mpGift": 6}],
    ["librael", "shadow", ["Librael, Scale Wisp", "Librael, Balance Warden", "Librael, Arbiter of the Twin Scales"], ["star-altar", "guarded-tower", "star-altar"], "It weighs every fight, and always tips the scales your way.", "Curses every enemy and wards you against harm.", {"curse": true, "ward": 0.15}],
    ["scorvex", "shadow", ["Scorvex, Night Stinger", "Scorvex, Void Scorpion", "Scorvex, Scorpion of the Black Star"], ["scorpion", "scorpio", "scorpio"], "A scorpion carved out of the space between stars.", "Poisons every enemy with a sting from the void.", {"stCh": 0.7, "crit": 25}],
    ["sagitta", "storm", ["Sagitta, Comet Foal", "Sagitta, Thunder Archer", "Sagitta, Centaur of the Star Bow"], ["horse-head", "centaur", "centaur"], "A centaur who fires comets instead of arrows.", "Rains lightning arrows on every enemy, three times as fast.", {"hits": 1, "crit": 30}],
    ["capricel", "frost", ["Capricel, Frost Kid", "Capricel, Glacier Sea-Goat", "Capricel, Sea-Goat of the Winter Stars"], ["goat", "goat", "sea-dragon"], "Half mountain goat, half sea serpent, all winter.", "Freezes every enemy solid and wards you with ice.", {"stCh": 0.6, "ward": 0.2}],
    ["aquarion", "storm", ["Aquarion, Rain Sprite", "Aquarion, Storm Bearer", "Aquarion, Bearer of the Sky River"], ["jellyfish", "triton-head", "triton-head"], "It carries the river that runs across the night sky.", "Pours a lightning storm on every enemy and refills your MP.", {"stCh": 0.6, "mpGift": 8}],
    ["piscera", "water", ["Piscera, Twin Fry", "Piscera, Moon Koi", "Piscera, Koi of the Endless Current"], ["manta-ray", "sea-serpent", "sea-dragon"], "Two koi that chase each other around the world forever.", "Strikes every enemy twice in a rush of water, and heals you.", {"heal": 5, "hits": 1}]
  ];
  var OLD_SPIRIT_ART = {"squire": ["black-knight-helm", "black-knight-helm", "mounted-knight"], "wisp": ["fluffy-flame", "fire-silhouette", "fire-tail"], "archer": ["bowman", "archer", "archer"], "colossus": ["robot-golem", "robot-golem", "battle-mech"], "assassin": ["hooded-assassin", "ninja-heroic-stance", "running-ninja"], "wyrm": ["wyvern", "dragon-head", "spiked-dragon-head"], "moth": ["butterfly", "butterfly-flower", "butterfly"], "stormhound": ["labrador-head", "hyena-head", "hound"], "salamander": ["salamander", "lizardman", "dinosaur-rex"], "lumen": ["fairy", "fairy", "angel-wings"], "raven": ["raven", "crow-dive", "vulture"], "frostgolem": ["ice-golem", "ice-golem", "ice-golem"], "fox": ["fox", "fox-head", "fox-tail"], "imp": ["imp", "imp-laugh", "devil-mask"], "eel": ["sea-serpent", "sea-serpent", "sea-serpent"], "lion": ["lion", "lion", "lion"], "yeti": ["gorilla", "gorilla", "polar-bear"], "hawk": ["hawk-emblem", "eagle-head", "eagle-emblem"]};
  var OLD_SPIRIT_RARITY = {"squire": "rare", "wisp": "common", "archer": "rare", "colossus": "rare", "assassin": "epic", "wyrm": "epic", "moth": "common", "stormhound": "common", "salamander": "rare", "lumen": "rare", "raven": "rare", "frostgolem": "rare", "fox": "rare", "imp": "rare", "eel": "rare", "lion": "epic", "yeti": "epic", "hawk": "epic"};
  var ROLE_T = {
    Tank: { base: { hp: 1.5, atk: 0.55, taunt: 0.6, guard: 0.15 }, bond: { k: 'def', per: 1.3 },
      f: [{ taunt: 0.7, guard: 0.25 }, { taunt: 0.8, guard: 0.35, ward: 0.15 }],
      d: ['Draws enemy attacks and shrugs off some damage.', 'Tougher hide. Draws more attacks and takes 25% less damage.', 'An unmovable wall. Takes 35% less damage and shields you.'] },
    Guardian: { base: { hp: 2.0, atk: 0.55, taunt: 0.7, guard: 0.25 }, bond: { k: 'res', per: 2 },
      f: [{ guard: 0.35, taunt: 0.8, ward: 0.15 }, { guard: 0.45, taunt: 0.85, ward: 0.25 }],
      d: ['A living shield. Draws attacks and takes 25% less damage.', 'Shields you too, cutting the damage you take by 15%.', 'A fortress. Takes 45% less damage and cuts yours by 25%.'] },
    Striker: { base: { hp: 0.85, atk: 1.05, crit: 20 }, bond: { k: 'crit', per: 1 },
      f: [{ hits: 2, hitMult: 0.65, crit: 25 }, { hits: 3, hitMult: 0.55, crit: 30, stCh: 0.35 }],
      d: ['A quick hunter with sharp crits.', 'Strikes twice a turn.', 'Three strikes a turn, each likely to leave its element\'s mark.'] },
    Assassin: { base: { hp: 0.75, atk: 1.25, crit: 35 }, bond: { k: 'crit', per: 1.5 },
      f: [{ crit: 45, critMult: 2.1 }, { crit: 50, critMult: 2.3, hits: 2, hitMult: 0.7 }],
      d: ['Strikes from the dark with frequent critical hits.', 'Crits land more often and cut deeper.', 'Two strikes a turn with brutal crits.'] },
    Caster: { base: { hp: 0.7, atk: 0.85, aoe: true, aoeMult: 0.55, stCh: 0.3 }, bond: { k: 'allyAtk', per: 3 },
      f: [{ aoeMult: 0.7 }, { aoeMult: 0.9, stCh: 0.45 }],
      d: ['Hits every enemy at once.', 'Stronger blasts across every enemy.', 'A storm of power over the whole field, often leaving its mark.'] },
    Healer: { base: { hp: 0.75, atk: 0.45, heal: 4, cleanse: true }, bond: { k: 'def', per: 1.5 },
      f: [{ heal: 6 }, { heal: 8, revive: 1 }],
      d: ['Heals you a little each turn and clears one status effect.', 'Stronger healing every turn.', 'Big heals every turn, and it rises once if it falls.'] },
    Trickster: { base: { hp: 0.65, atk: 0.7, curse: true, mpGift: 3, hits: 2, hitMult: 0.5 }, bond: { k: 'dodge', per: 1.3 },
      f: [{ mpGift: 5, hitMult: 0.6 }, { mpGift: 7, hits: 3, hitMult: 0.55 }],
      d: ['Two quick hits that weaken foes, and it feeds you MP.', 'More MP for you each turn.', 'Three weakening hits a turn and a steady stream of MP.'] },
    Brawler: { base: { hp: 1.5, atk: 1.0, taunt: 0.45, stCh: 0.25 }, bond: { k: 'atk', per: 1.5 },
      f: [{ hits: 2, hitMult: 0.7 }, { hits: 2, hitMult: 0.85, stCh: 0.4, guard: 0.15 }],
      d: ['Big hits, and sturdy enough to take a few.', 'Two heavy blows a turn.', 'Two crushing blows that often leave its element\'s mark.'] },
    Legend: { base: { hp: 1.7, atk: 1.5, aoe: true, aoeMult: 0.8, stCh: 0.35 }, bond: { k: 'atk', per: 2.5 },
      f: [{ aoeMult: 0.95 }, { aoeMult: 1.1, stCh: 0.5, revive: 1 }],
      d: ['', '', ''] }
  };
  function copy(o) { var r = {}; Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; }); return r; }
  function addSpirit(row, legend, mythic) {
    var id = row[0], el = row[1], role = legend ? 'Legend' : row[2], rarity = mythic ? 'mythic' : legend ? 'legendary' : row[3];
    var names = legend ? row[2] : row[4], icons = legend ? row[3] : row[5], blurb = legend ? row[4] : row[6];
    var T = ROLE_T[role] || ROLE_T[role === 'Dragon' ? 'Legend' : 'Striker'], R = SPIRIT_RARITY[rarity], b = copy(T.base);
    b.hp = Math.round(b.hp * R.mult * 100) / 100; b.atk = Math.round(b.atk * R.mult * 100) / 100;
    var def = { id: id, el: el, bond: T.bond, name: names[0], role: legend ? 'Legendary' : role, unlock: R.unlock, call: R.call,
      desc: blurb + ' ' + (legend ? row[5] : T.d[0]), color: ELEMENTS[el].color, rarity: rarity, icons: icons, trialOnly: true, legend: !!legend && !mythic };
    if (mythic) { def.mythic = true; def.role = 'Mythic'; def.trialOnly = false; }
    Object.keys(b).forEach(function (k) { def[k] = b[k]; });
    if (legend) Object.keys(row[6] || {}).forEach(function (k) { def[k] = row[6][k]; });
    ALLIES.push(def);
    ALLY_FORMS[id] = [null,
      { name: names[1], desc: legend ? 'Awakened. Its power over every enemy grows.' : T.d[1], perks: T.f[0] },
      { name: names[2], desc: legend ? 'Ascended. Full power on every enemy, and it rises once if it falls.' : T.d[2], perks: T.f[1], color: mythic ? '#ff6ad5' : legend ? '#ffd36a' : undefined }];
  }
  ALLIES.forEach(function (a) {
    a.rarity = OLD_SPIRIT_RARITY[a.id] || 'rare'; a.icons = OLD_SPIRIT_ART[a.id]; a.bindable = true;
    if (a.role === 'Legend') a.role = 'Dragon';
  });
  NEW_SPIRITS.forEach(function (r) { addSpirit(r, false); });
  LEGEND_SPIRITS.forEach(function (r) { addSpirit(r, true); });
  ZODIAC_SPIRITS.forEach(function (r) { addSpirit(r, true, true); });
  // v7.6: in your party a zodiac Mythos is a stage weaker than a legendary: base 1.58x (legendary 2.0x), so a final-form
  // zodiac fights about like a legendary one form earlier. Raid bosses are built separately and keep their strength.
  // Their extra traits are held to the legendaries' range too.
  ALLIES.forEach(function (a) {
    if (!a.mythic) return;
    if (a.crit) a.crit = Math.min(a.crit, 20); if (a.heal) a.heal = Math.min(a.heal, 4); if (a.ward) a.ward = Math.min(a.ward, 0.15);
    if (a.mpGift) a.mpGift = Math.min(a.mpGift, 5); if (a.stCh) a.stCh = Math.min(a.stCh, 0.45); if (a.taunt) a.taunt = Math.min(a.taunt, 0.5);
    if (a.burnPct) a.burnPct = Math.min(a.burnPct, 0.4);
  });
  var TONIC_PRICE = 15;
  function elemMult(el, t) {
    if (!el || !t) return 1;
    var m = 1;
    if (t.el && BEATS[el] === t.el) m = 1.5;
    else if (t.el && BEATS[t.el] === el && !(el === 'light' || el === 'shadow')) m = 0.75;
    if (t.el === el) m *= 0.7;
    var r = (t.res && t.res[el]) || 0;
    return m * Math.max(0.1, 1 - r / 100);
  }

  // v7.4: old missions removed (Forge Shards come from contracts, Gates and bounties)
  var MAX_PLUS = 15;
  function itemUpgradeCost(it) {
    var ti = RANKS.indexOf(it.tier), pl = it.plus || 0;
    return { shards: Math.round((2 + pl * 2) * (1 + ti * 0.4)), cr: Math.round((4 + pl * 4) * (1 + ti * 0.3)) };
  }
  // v5.8: the Guild House Forge makes upgrades need fewer shards
  function upgradeCostFor(s, it) {
    var c = itemUpgradeCost(it), d = hooks.upgShardDisc ? hooks.upgShardDisc(s) : 0;
    if (d) c = { shards: Math.max(1, Math.round(c.shards * (1 - d / 100))), cr: c.cr };
    return c;
  }
  function upgradeItem(s, uid) {
    var it = itemByUid(s, uid); if (!it) return { ok: false, why: 'No such item.' };
    if ((it.plus || 0) >= MAX_PLUS) return { ok: false, why: 'Already at +' + MAX_PLUS + '.' };
    var c = upgradeCostFor(s, it), p = s.player;
    if ((p.shards || 0) < c.shards) return { ok: false, why: 'Not enough Forge Shards. Contracts, Gates and bounties give more.' };
    if (p.crystals < c.cr) return { ok: false, why: 'Not enough crystals.' };
    p.shards -= c.shards; p.crystals -= c.cr;
    it.plus = (it.plus || 0) + 1;
    tally(s, 'upgrades');
    logMsg(s, 'Upgraded ' + it.name + ' to +' + it.plus + '.');
    return { ok: true, plus: it.plus };
  }
  function plusMult(it) { return 1 + 0.08 * (it.plus || 0); }

  // ---------- random events (v1.7): optional, 24 hours, never touch the streak ----------
  var EVENTS = [
    { id: 'walk10', title: 'Take a 10-minute walk', stat: 'VIT' },
    { id: 'read5', title: 'Read 5 pages of a book', stat: 'INT' },
    { id: 'stretch10', title: 'Stretch for 10 minutes', stat: 'AGI' },
    { id: 'pushups10', title: 'Do 10 push-ups', stat: 'STR' },
    { id: 'squats15', title: 'Do 15 squats', stat: 'STR' },
    { id: 'plank', title: 'Hold a plank for 30 seconds', stat: 'STR' },
    { id: 'water2', title: 'Drink 2 extra glasses of water', stat: 'VIT' },
    { id: 'breathe5', title: 'Do 5 minutes of slow breathing', stat: 'INT' },
    { id: 'journal', title: 'Write 3 things you are grateful for', stat: 'INT' },
    { id: 'sunlight', title: 'Spend 10 minutes outside in daylight', stat: 'VIT' },
    { id: 'tidy10', title: 'Tidy one area for 10 minutes', stat: 'PER' },
    { id: 'fruit', title: 'Eat a piece of fruit or a vegetable', stat: 'VIT' },
    { id: 'stairs', title: 'Take the stairs or walk 5 extra minutes', stat: 'AGI' },
    { id: 'learn', title: 'Learn one new thing for 10 minutes', stat: 'INT' },
    { id: 'friend', title: 'Message a friend to check in', stat: 'PER' },
    { id: 'noscreen', title: 'Spend 20 minutes away from screens', stat: 'PER' },
    { id: 'posture', title: 'Do a 5-minute posture or mobility routine', stat: 'AGI' },
    { id: 'jumping', title: 'Do 30 jumping jacks', stat: 'AGI' },
    { id: 'meal', title: 'Cook or prep one healthy meal', stat: 'VIT' },
    { id: 'music', title: 'Listen to a full album or playlist and just relax', stat: 'PER' }
  ];
  var EVENT_HOURS = 24, EVENT_ROLL_GAP = 4 * 3600000, EVENT_COOLDOWN = 10 * 3600000, EVENT_CHANCE = 0.3;
  function eventReward(s) { return { cr: 15, shards: 3, xp: 20 + plv(s) * 2 }; }
  /** Expires an old event and, now and then, starts a new one. Returns an event that just started, or null. */
  function rollEvent(s, now) {
    now = now || Date.now();
    if (s.event && now >= s.event.end) {
      if (!s.event.done) logMsg(s, 'The event "' + s.event.title + '" ended.');
      s.eventEnded = now; s.event = null;
    }
    if (s.event) return null;
    if (s.eventEnded && now - s.eventEnded < EVENT_COOLDOWN) return null;
    if (s.eventRollAt && now - s.eventRollAt < EVENT_ROLL_GAP) return null;
    var h = (new Date(now).getHours() - RESET_HOUR + 24) % 24;
    if (h < 1 || h >= 14) return null; // only in the first waking hours of your day
    s.eventRollAt = now;
    if (rng() >= EVENT_CHANCE) return null;
    var pool = EVENTS.filter(function (e) { return !s.eventLastId || e.id !== s.eventLastId; });
    var ev = pool[Math.floor(rng() * pool.length)];
    s.event = { id: ev.id, title: ev.title, stat: ev.stat, start: now, end: now + EVENT_HOURS * 3600000, done: false };
    s.eventLastId = ev.id;
    logMsg(s, 'A random event appeared: ' + ev.title + '.');
    return s.event;
  }
  function completeEvent(s, now) {
    var e = s.event; now = now || Date.now();
    if (!e || e.done || now >= e.end) return null;
    e.done = true;
    var r = eventReward(s), p = s.player, ev = [];
    p.crystals += r.cr; p.shards = (p.shards || 0) + r.shards;
    if (e.stat && p.training[e.stat] !== undefined) {
      p.training[e.stat] += 1;
      if (p.training[e.stat] >= 10) { p.training[e.stat] -= 10; p.stats[e.stat] = Math.min(STAT_CAP, p.stats[e.stat] + 1); ev.push({ type: 'training', stat: e.stat }); }
    }
    gainXp(s, r.xp, ev);
    s.eventsDone = (s.eventsDone || 0) + 1;
    tally(s, 'events');
    logMsg(s, 'Event complete: ' + e.title + ' (+' + r.xp + ' XP, +' + r.cr + ' crystals, +' + r.shards + ' Forge Shards).');
    ev.unshift({ type: 'event', title: e.title, xp: r.xp, cr: r.cr, shards: r.shards });
    return ev;
  }
  function dismissEvent(s, now) {
    if (!s.event) return false;
    s.eventEnded = now || Date.now(); s.event = null; return true;
  }

  // ---------- spirit bonds (v1.7) ----------
  var MAX_BOND = 10, BOND_PLAYS = 3;
  function bondNeed(l) { return 60 + 40 * l; }
  function bondPlaysLeft(s) {
    var t = dayKey();
    if (!s.bondDay || s.bondDay.day !== t) s.bondDay = { day: t, n: 0 };
    return Math.max(0, BOND_PLAYS - s.bondDay.n);
  }
  /** Records a finished bond session. score is 0..10 from the mini-game. */
  function bondPlay(s, id, score) {
    var a = s.allies[id]; if (!a) return null;
    if (bondPlaysLeft(s) <= 0) return null;
    s.bondDay.n += 1;
    tally(s, 'bonds');
    ensureAlly(a);
    var gain = Math.round(12 + Math.max(0, Math.min(10, score)) * 6);
    var before = a.bond || 0;
    if ((a.bond || 0) < MAX_BOND) {
      gain = Math.round(gain * (1 + (api.jobPerk ? api.jobPerk(s, 'bondPlus') : 0) / 100));
      a.bondXp = (a.bondXp || 0) + gain;
      while ((a.bond || 0) < MAX_BOND && a.bondXp >= bondNeed(a.bond || 0)) { a.bondXp -= bondNeed(a.bond || 0); a.bond = (a.bond || 0) + 1; }
      if (a.bond >= MAX_BOND) a.bondXp = 0;
    }
    var F = allyForm(id, a.lvl);
    if (a.bond > before) logMsg(s, 'Your bond with ' + F.name + ' grew to ' + a.bond + '.');
    return { gain: gain, bond: a.bond || 0, up: (a.bond || 0) - before };
  }
  var BOND_LABEL = { atk: '% damage', def: '% damage taken reduction', crit: '% crit', dodge: '% dodge', allyAtk: '% Mythos damage', res: '% all-element resistance' };
  function bondBuff(id, bond) {
    var d = allyDef(id); if (!d || !d.bond || !bond) return null;
    var v = Math.round(d.bond.per * bond * 10) / 10, o = { name: 'Bond', bond: id, turns: 9999 };
    o[d.bond.k] = v;
    return o;
  }
  function bondText(id, bond) {
    var d = allyDef(id); if (!d || !d.bond) return '';
    return '+' + (Math.round(d.bond.per * (bond || 0) * 10) / 10) + BOND_LABEL[d.bond.k];
  }
  var hooks = {};
  var TUNE = { eh0: 60, eh1: 38, ea0: 7, ea1: 5.4, gf0: 0.9, gf1: 0.006, gfL: 0.008, gfM: 0.25, bossHp: 3, bossAtk: 1.3, mh0: 50, mh1: 12, ma0: 5, ma1: 2.2, mL: 0, mM: 1 };
  var MAX_ACTIVE_ALLIES = 2;
  var POTION_PRICE = 10;
  // v5.7: shop prices grow with your level, so supplies stay worth thinking about late in the game
  function shopMult(L) { return 1 + (Math.max(1, L || 1) - 1) / 20; }

  // ---------- helpers ----------
  var rng = Math.random;
  function setRng(f) { rng = f; }
  function rand(a, b) { return a + rng() * (b - a); }
  function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // v2.0: the game day can start at any hour (it can be set to the player's wake-up time). A day is named by the date it started on.
  var RESET_HOUR = 0;
  function setResetHour(h) { h = Math.round(Number(h) || 0); RESET_HOUR = h >= 0 && h <= 23 ? h : 0; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayKey(d) { d = d || new Date(); return ymd(new Date(d.getTime() - RESET_HOUR * 3600000)); }
  /** When the current game day ends, in ms. */
  function dayEnd(d) {
    d = d || new Date();
    var k = dayKey(d).split('-');
    return new Date(+k[0], +k[1] - 1, +k[2] + 1, RESET_HOUR, 0, 0, 0).getTime();
  }
  function addDays(key, n) {
    var p = key.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function dowOf(key) { var p = key.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }
  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'quest';
  }

  function xpOld(e) { return 60 + 25 * e + 1.5 * e * e; }
  // v7.3: half of an old level for each new one, so the climb to 250 takes about as long as the old climb to 130
  function xpNeeded(l) { var e = ((l || 1) + 10) / 2; return Math.round(xpOld(e) / 2); }
  // Original tier names. Internally tiers keep the keys E..S so old saves and items still work.
  var TIERS = {
    E: { name: 'Copper', num: 'I' }, D: { name: 'Iron', num: 'II' }, C: { name: 'Silver', num: 'III' },
    B: { name: 'Gold', num: 'IV' }, A: { name: 'Platinum', num: 'V' }, S: { name: 'Astral', num: 'VI' }
  };
  function tierName(k) { return (TIERS[k] || TIERS.E).name; }
  function tierNum(k) { return (TIERS[k] || TIERS.E).num; }
  var HUNTER_RANKS = [
    { name: 'Initiate', lv: 1, num: 'I' }, { name: 'Seeker', lv: 10, num: 'II' }, { name: 'Warden', lv: 20, num: 'III' },
    { name: 'Vanguard', lv: 30, num: 'IV' }, { name: 'Paragon', lv: 40, num: 'V' }, { name: 'Ascendant', lv: 55, num: 'VI' },
    { name: 'Sovereign', lv: 70, num: 'VII' }, { name: 'Eternal', lv: 85, num: 'VIII' }, { name: 'Apex', lv: 100, num: 'IX' }
  ];
  function hunterRankInfo(l) {
    var r = HUNTER_RANKS[0];
    HUNTER_RANKS.forEach(function (x) { if (l >= x.lv) r = x; });
    return r;
  }
  function hunterRank(l) { return hunterRankInfo(l).name; }

  // ---------- state ----------
  function newState() {
    var today = dayKey();
    var s = {
      v: 1,
      player: {
        name: 'Hunter', level: 1, xp: 0, points: 0,
        stats: { STR: 10, AGI: 10, VIT: 10, INT: 10, PER: 10 },
        training: { STR: 0, AGI: 0, VIT: 0, INT: 0, PER: 0 },
        crystals: 30, energy: 40, potions: 3, shields: 0, title: '', shards: 0, tonics: 1,
        streak: 0, bestStreak: 0, totalQuests: 0, gatesCleared: {}, firstClears: {}
      },
      quests: [],
      allies: {},
      log: [],
      lastDay: today,
      bonusDay: '',
      settings: { notifOn: true, hours: 4, quietStart: 22, quietEnd: 8, resetHour: 0, battleSpeed: 2 },
      seq: 1,
      inventory: [],
      equip: { weapon: null, armor: null },
      shop: null,
      story: { read: {}, seen: {} },
      ach: {},
      titles: [],
      party: { ids: [], best: 1 },
      needStarter: true, stepQuestAdded: true, medStreakSet: true, v250: 1
    };
    giveStarterGear(s);
    addQuest(s, { id: 'starter-water', title: 'Drink 8 glasses of water', rank: 'E', type: 'daily', stat: 'VIT' }, 'app');
    addQuest(s, { id: 'starter-move', title: '20 minutes of exercise', rank: 'C', type: 'daily', stat: 'STR' }, 'app');
    addQuest(s, { id: 'starter-read', title: 'Read 10 pages', rank: 'D', type: 'daily', stat: 'INT' }, 'app');
    s.log = [];
    logMsg(s, 'The System has chosen you. Welcome, Hunter.');
    return s;
  }

  function migrate(s) {
    var base = newState();
    if (!s || typeof s !== 'object' || !s.player) { CUR = base; return base; }
    CUR = s;
    // v7.6: Mythos have new names; saved text (logs, history, quest and errand lines, team names) is turned over once. Nicknames stay as typed.
    try {
      var RN = (typeof window !== 'undefined' ? window : globalThis).ASCEND_RENAME_TEXT;
      if (RN && !s.nm76) {
        var walk = function (o, depth) {
          if (!o || typeof o !== 'object' || depth > 8) return;
          Object.keys(o).forEach(function (k) {
            if (k === 'nick' || (o === s.player && k === 'name')) return;
            var v = o[k];
            if (typeof v === 'string') { var nv = RN(v); if (nv !== v) o[k] = nv; }
            else if (v && typeof v === 'object') walk(v, depth + 1);
          });
        };
        walk(s, 0); s.nm76 = 1; s.nm76new = 1;
      }
    } catch (e) { }
    try { Object.keys(s.allies || {}).forEach(function (k) { if (s.allies[k]) ensureAlly(s.allies[k]); }); } catch (e) { }
    s.player = Object.assign({}, base.player, s.player);
    s.player.stats = Object.assign({}, base.player.stats, s.player.stats);
    s.player.training = Object.assign({}, base.player.training, s.player.training);
    regenEnergy(s);
    var hadReset = !!(s.settings && s.settings.resetHour !== undefined);
    s.settings = Object.assign({}, base.settings, s.settings || {});
    if (!hadReset) s.settings.resetHour = 19; // v2.0: older saves from before this setting start their day at 7 PM
    setResetHour(s.settings.resetHour);
    // if the save already moved to a later day than the new clock says, keep what was done
    var nowKey = dayKey();
    if (s.lastDay && s.lastDay > nowKey) {
      var lk = s.lastDay;
      (s.quests || []).forEach(function (q) { if (q.lastDone === lk) q.lastDone = nowKey; });
      if (s.bonusDay === lk) s.bonusDay = nowKey;
      s.lastDay = nowKey;
    }
    s.quests = Array.isArray(s.quests) ? s.quests : [];
    s.allies = s.allies || {};
    Object.keys(s.allies).forEach(function (k) { if (s.allies[k]) ensureAlly(s.allies[k]); });
    if (!Array.isArray(s.pendingEvo)) s.pendingEvo = [];
    s.log = Array.isArray(s.log) ? s.log : [];
    s.seq = s.seq || 1;
    s.lastDay = s.lastDay || dayKey();
    s.bonusDay = s.bonusDay || '';
    s.story = s.story || { read: {}, seen: {} };
    s.ach = s.ach || {};
    s.titles = s.titles || [];
    if (s.player.shields === undefined) s.player.shields = 0;
    if (s.player.shards === undefined) s.player.shards = 0;
    if (s.player.tonics === undefined) s.player.tonics = 2;
    // v2.1: step quest for saves linked to a watch, with Friday and Saturday nights off
    if (!s.stepQuestAdded && s.live && s.live.repo) {
      s.stepQuestAdded = true;
      if (!s.quests.some(function (q) { return q.steps; }))
        addQuest(s, { id: 'steps', title: 'Walk 12,000 steps', note: 'Counted by your watch. Rest on Friday and Saturday nights.', rank: 'C', type: 'weekly', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'], stat: 'AGI', steps: 12000 }, 'claude');
    }
    // v2.1: per-quest streaks; a quest's own streak can pay Intelligence
    (s.quests || []).forEach(function (q) {
      if (!q.qs) q.qs = { count: q.lastDone ? 1 : 0, last: q.lastDone || '', best: q.lastDone ? 1 : 0 };
      if (q.streakStat === undefined) q.streakStat = '';
    });
    if (!s.medStreakSet) {
      s.medStreakSet = true;
      s.quests.forEach(function (q) { if (q.id === 'meditate' && !q.streakStat) q.streakStat = 'INT'; });
    }
    if (!Array.isArray(s.inventory)) { s.inventory = []; s.equip = { weapon: null, armor: null }; giveStarterGear(s); }
    s.equip = s.equip || { weapon: null, armor: null };
    // v7.3: the level cap went from 100 to 250. Your hero and Mythos keep their place in the world: above Lv 10 each
    // old level becomes two. Stat points you would have earned on the new scale are added, and stats stop at 150.
    if (!s.v75spd) { s.v75spd = 1; s.settings = s.settings || {}; if (!s.settings.battleSpeed || s.settings.battleSpeed === 1) s.settings.battleSpeed = 2; } // v7.5: battles start at 2x speed
    if (!s.v250) {
      s.v250 = 1;
      var p = s.player, ol = Math.max(1, p.level | 0), frac = Math.min(0.99, (p.xp || 0) / Math.max(1, xpOld(ol)));
      p.level = Math.min(MAX_PLAYER_LVL, showLv(ol)); p.xp = Math.round(frac * xpNeeded(p.level));
      var extra = Math.max(0, pointsAt(p.level) - 3 * (ol - 1));
      if (extra) p.points = (p.points || 0) + extra;
      STATS.forEach(function (k) { if (p.stats[k] > STAT_CAP) { p.points = (p.points || 0) + p.stats[k] - STAT_CAP; p.stats[k] = STAT_CAP; } });
      Object.keys(s.allies || {}).forEach(function (k) { var a = s.allies[k]; if (a && a.lvl) { a.lvl = Math.min(MAX_ALLY_LVL, showLv(a.lvl)); a.xp = 0; } });
      if (extra) logMsg(s, 'The level cap is now 250. Your levels were carried over and you got ' + extra + ' extra stat points to assign.');
    }
    ensureParty(s);
    return s;
  }

  function giveStarterGear(s) {
    var w = { uid: 'i' + (s.seq++), slot: 'weapon', type: 'sword', tier: 'E', rarity: 'common', name: 'Training Blade', atk: 3, bonus: {} };
    var a = { uid: 'i' + (s.seq++), slot: 'armor', type: 'leather', tier: 'E', rarity: 'common', name: 'Hunter\'s Coat', def: 2, hp: 12, bonus: { dodge: 2 } };
    s.inventory.push(w, a);
    s.equip = { weapon: w.uid, armor: a.uid };
  }

  function logMsg(s, msg) {
    s.log.unshift({ t: Date.now(), m: msg });
    if (s.log.length > 120) s.log.length = 120;
  }

  // ---------- derived stats ----------
  function derived(s) {
    var p = s.player, st = p.stats, L = plv(s);
    var g = s.inventory ? gearBonus(s) : { atk: 0, def: 0, hp: 0, crit: 0, dodge: 0, mag: 0, mp: 0, find: 0, double: 0 };
    var c = hooks.classBonus ? hooks.classBonus(s) : {};
    var mk = ascMarks(s);
    if (mk) { var c2 = {}; Object.keys(c).forEach(function (k) { c2[k] = c[k]; }); c2.hpPct = (c2.hpPct || 0) + mk; c2.atkPct = (c2.atkPct || 0) + mk; c2.crit = (c2.crit || 0) + Math.floor(mk / 4); c = c2; }
    var cb = function (k) { return c[k] || 0; };
    return {
      maxHp: Math.round((100 + st.VIT * 10 + L * 8 + g.hp) * (1 + cb('hpPct') / 100)),
      maxMp: Math.round((30 + st.INT * 5 + L * 2) * (1 + cb('mpPct') / 100)),
      atk: (4 + st.STR * 2 + L * 1.5 + g.atk) * (1 + cb('atkPct') / 100),
      mag: (st.INT * 2 + L * 1.5 + g.mag) * (1 + cb('magPct') / 100),
      def: (st.VIT * 1.2 + L * 0.5 + g.def) * (1 + cb('defPct') / 100),
      crit: Math.min(70, 5 + st.PER * 0.5 + g.crit + cb('crit')),
      dodge: Math.max(0, Math.min(45, st.AGI * 0.35 + g.dodge + cb('dodge'))),
      double: Math.min(45, Math.max(0, (st.AGI - 10) * 0.5 + g.double + cb('double'))),
      mpRegen: Math.round(4 + st.INT * 0.2 + g.mp + cb('mpRegen')),
      find: Math.round(st.PER + g.find + cb('find')),
      lifesteal: cb('lifesteal') + (g.lifesteal || 0), critDmg: cb('critDmg') + (g.critDmg || 0), allyAtk: cb('allyAtk') + cb('allySlots') * 10, allyHp: cb('allyHp') + cb('allySlots') * 10, allySlots: 0, freeCall: cb('freeCall'),
      wEl: g.el || '', res: g.res || {},
      gear: g, cls: c
    };
  }

  // ---------- quests ----------
  function normRank(r) {
    var t = String(r === undefined || r === null ? 'D' : r).trim();
    var up = t.toUpperCase();
    if (RANKS.indexOf(up) >= 0) return up;
    var keys = Object.keys(TIERS);
    for (var i = 0; i < keys.length; i++) {
      var T = TIERS[keys[i]];
      if (T.name.toUpperCase() === up || T.num === up) return keys[i];
    }
    var n = parseInt(t, 10);
    if (n >= 1 && n <= 6) return RANKS[n - 1];
    return 'D';
  }
  function normType(t) {
    t = String(t || 'daily').toLowerCase().trim();
    if (t === 'one-time' || t === 'onetime' || t === 'one time' || t === 'single') t = 'once';
    return ['daily', 'once', 'weekly'].indexOf(t) >= 0 ? t : 'daily';
  }
  function normStat(x) { x = String(x || '').toUpperCase().trim(); return STATS.indexOf(x) >= 0 ? x : ''; }
  /** Reminder time as "HH:MM" (24 h). Accepts "21:00", "9:00 PM", "9pm", "2130". Empty = no reminder. */
  function normRemind(t) {
    if (t === undefined || t === null || t === false) return '';
    t = String(t).trim().toLowerCase().replace(/\s+/g, '');
    if (!t || t === 'none' || t === 'off') return '';
    var m = t.match(/^(\d{1,2})(?::?(\d{2}))?(am|pm|a|p)?$/);
    if (!m) return '';
    var h = parseInt(m[1], 10), mi = m[2] ? parseInt(m[2], 10) : 0, ap = m[3];
    if (ap) { if (h < 1 || h > 12) return ''; if (ap[0] === 'p' && h < 12) h += 12; if (ap[0] === 'a' && h === 12) h = 0; }
    if (h > 23 || mi > 59) return '';
    return pad(h) + ':' + pad(mi);
  }
  /** Step goal for a step quest, 0 = not a step quest. */
  function normSteps(n) { n = Math.round(Number(n) || 0); return n <= 0 ? 0 : Math.max(500, Math.min(100000, n)); }
  /** Timer length in whole minutes, 0 = not a timed quest. */
  function normTimer(m) { var n = Math.round(Number(m) || 0); return n <= 0 ? 0 : Math.min(600, n); }
  function remindLabel(t) {
    if (!t) return '';
    var h = parseInt(t.slice(0, 2), 10), m = t.slice(3, 5);
    return (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function normDays(d) {
    if (!Array.isArray(d)) return [];
    var out = [];
    d.forEach(function (v) {
      var n = -1;
      if (typeof v === 'number') n = v;
      else {
        var k = String(v).slice(0, 3).toLowerCase();
        n = DAYS.map(function (x) { return x.toLowerCase(); }).indexOf(k);
      }
      if (n >= 0 && n <= 6 && out.indexOf(n) < 0) out.push(n);
    });
    return out.sort();
  }

  function uniqueId(s, want) {
    var base = slug(want), id = base, i = 2;
    while (s.quests.some(function (q) { return q.id === id; })) id = base + '-' + (i++);
    return id;
  }

  function addQuest(s, o, source) {
    var title = String(o.title || '').trim();
    if (!title) return null;
    var q = {
      id: uniqueId(s, o.id || title),
      title: title.slice(0, 80),
      note: String(o.note || '').slice(0, 200),
      rank: normRank(o.rank),
      type: normType(o.type),
      days: normDays(o.days),
      stat: normStat(o.stat),
      remind: normRemind(o.remind), timer: normTimer(o.timer), timerEnd: 0, steps: normSteps(o.steps),
      streakStat: normStreakStat(o.streakStat), qs: { count: 0, last: '', best: 0 },
      lastDone: '', done: false, created: Date.now(), source: source || 'app'
    };
    if (q.type === 'weekly' && !q.days.length) q.days = [dowOf(dayKey())];
    s.quests.push(q);
    return q;
  }

  function editQuest(s, q, o) {
    if (o.title !== undefined && String(o.title).trim()) q.title = String(o.title).trim().slice(0, 80);
    if (o.note !== undefined) q.note = String(o.note).slice(0, 200);
    if (o.rank !== undefined) q.rank = normRank(o.rank);
    if (o.type !== undefined) q.type = normType(o.type);
    if (o.days !== undefined) q.days = normDays(o.days);
    if (o.stat !== undefined) q.stat = normStat(o.stat);
    if (o.remind !== undefined) q.remind = normRemind(o.remind);
    if (o.timer !== undefined) { q.timer = normTimer(o.timer); if (!q.timer) q.timerEnd = 0; }
    if (o.steps !== undefined) q.steps = normSteps(o.steps);
    if (o.streakStat !== undefined) q.streakStat = normStreakStat(o.streakStat);
    if (q.type === 'weekly' && !q.days.length) q.days = [dowOf(dayKey())];
    return q;
  }

  // ---------- quest streaks (v2.1): a quest's own streak pays a chosen stat at milestones ----------
  function normStreakStat(v) { v = String(v || '').toUpperCase(); return STATS.indexOf(v) >= 0 ? v : ''; }
  function isStreakMilestone(n) { return n === 3 || n === 7 || n === 14 || (n >= 30 && n % 30 === 0); }
  function nextStreakMilestone(n) { var m = n + 1; while (!isStreakMilestone(m)) m++; return m; }
  /** The scheduled day before `day` for this quest (yesterday for dailies). */
  function prevQuestDay(q, day) {
    var d = addDays(day, -1);
    if (q.type !== 'weekly' || !q.days.length) return d;
    for (var i = 0; i < 7 && q.days.indexOf(dowOf(d)) < 0; i++) d = addDays(d, -1);
    return d;
  }
  /** Current streak: still alive if done today or on the last scheduled day before today. */
  function questStreak(q, today) {
    today = today || dayKey();
    var st = q.qs || { count: 0, last: '' };
    if (!st.last) return 0;
    return st.last === today || st.last === prevQuestDay(q, today) ? st.count : 0;
  }
  function bumpQuestStreak(s, q, today, events) {
    if (q.type === 'once') return null;
    if (!q.qs) q.qs = { count: 0, last: '', best: 0 };
    var st = q.qs, undo = { count: st.count, last: st.last, best: st.best || 0, paid: '' };
    if (st.last === today) return undo;
    st.count = st.last && st.last === prevQuestDay(q, today) ? st.count + 1 : 1;
    st.last = today; st.best = Math.max(st.best || 0, st.count);
    if (q.streakStat && isStreakMilestone(st.count)) {
      s.player.stats[q.streakStat] = Math.min(STAT_CAP, s.player.stats[q.streakStat] + 1); undo.paid = q.streakStat;
      events.push({ type: 'qstreak', title: q.title, days: st.count, stat: q.streakStat });
      logMsg(s, q.title + ' streak ' + st.count + ' days: ' + q.streakStat + ' +1.');
    }
    return undo;
  }

  // ---------- steps (v2.1): counted by the watch, +1 AGI at each milestone, step quests finish themselves ----------
  var STEP_MILESTONES = [5000, 10000, 15000, 20000];
  function stepsToday(s) { var l = s.stepLog; return l && l.day === dayKey() ? l.count : 0; }
  /** Takes a step count for a day. Returns events (milestones, quest completions). */
  function applySteps(s, day, count) {
    var today = dayKey(), ev = [];
    count = Math.max(0, Math.round(Number(count) || 0));
    if (day !== today) return ev;
    if (!s.stepLog || s.stepLog.day !== today) s.stepLog = { day: today, count: 0, ms: 0 };
    var L = s.stepLog;
    if (count <= L.count) return ev;
    L.count = count;
    while (L.ms < STEP_MILESTONES.length && count >= STEP_MILESTONES[L.ms]) {
      s.player.stats.AGI = Math.min(STAT_CAP, s.player.stats.AGI + 1);
      ev.push({ type: 'steps', milestone: STEP_MILESTONES[L.ms], stat: 'AGI' });
      logMsg(s, STEP_MILESTONES[L.ms].toLocaleString('en-US') + ' steps: Agility +1.');
      L.ms += 1;
    }
    s.quests.forEach(function (q) {
      if (q.steps && count >= q.steps && isScheduledToday(q, today) && !isDoneToday(q, today)) { ev = ev.concat(completeQuest(s, q.id, today)); q.proofDay = today; q.proofKind = 'steps'; }
    });
    return ev;
  }

  // ---------- timed quests ----------
  function startTimer(s, id, now) {
    var q = s.quests.filter(function (x) { return x.id === id; })[0];
    if (!q || !q.timer || isDoneToday(q, dayKey())) return false;
    q.timerEnd = (now || Date.now()) + q.timer * 60000;
    logMsg(s, 'Timer started: ' + q.title + ' (' + q.timer + ' min).');
    return true;
  }
  function stopTimer(s, id) {
    var q = s.quests.filter(function (x) { return x.id === id; })[0];
    if (!q || !q.timerEnd) return false;
    q.timerEnd = 0; return true;
  }
  /** Finishes any timed quest whose timer has run out. Returns the quest events. */
  function checkTimers(s, now) {
    now = now || Date.now();
    var out = [];
    s.quests.forEach(function (q) {
      if (q.timerEnd && q.timerEnd <= now) {
        q.timerEnd = 0;
        var day = dayKey(new Date(now));
        if (!isDoneToday(q, day)) { out = out.concat(completeQuest(s, q.id, day)); q.proofDay = day; q.proofKind = 'timer'; }
      }
    });
    return out;
  }

  function findQuest(s, ref) {
    if (!ref) return null;
    if (ref.id) {
      var byId = s.quests.filter(function (q) { return q.id === ref.id; })[0];
      if (byId) return byId;
    }
    var t = String(ref.match || ref.title || '').toLowerCase().trim();
    if (!t) return null;
    var exact = s.quests.filter(function (q) { return q.title.toLowerCase() === t; });
    if (exact.length === 1) return exact[0];
    var part = s.quests.filter(function (q) { return q.title.toLowerCase().indexOf(t) >= 0; });
    return part.length === 1 ? part[0] : null;
  }

  function removeQuest(s, q) { s.quests = s.quests.filter(function (x) { return x !== q; }); }

  function isScheduledToday(q, today) {
    if (q.type === 'weekly') return q.days.indexOf(dowOf(today)) >= 0;
    return true;
  }
  function isDoneToday(q, today) {
    if (q.type === 'once') return q.done;
    return q.lastDone === today;
  }
  function todaysQuests(s, today) {
    today = today || dayKey();
    return s.quests.filter(function (q) {
      if (q.type === 'once') return !q.done || q.lastDone === today;
      return isScheduledToday(q, today);
    });
  }
  function recurringToday(s, today) {
    return s.quests.filter(function (q) { return q.type !== 'once' && isScheduledToday(q, today); });
  }

  // ---------- v7.6: Tonight's Charge. Your real quests power up the game until the day resets ----------
  // Every real quest you finish tonight adds a step of charge (up to 5). Clearing every scheduled quest fills it.
  // A night with nothing scheduled starts half charged. The charge is worked out from the quests themselves,
  // so undoing a quest takes its step back, and nothing is paid twice.
  var CHARGE = { max: 5, rewardPct: 6, catchPct: 2, restSteps: 3, verPct: 2, verMax: 6 };
  function questCharge(s, today) {
    today = today || dayKey();
    var rec = recurringToday(s, today), recDone = rec.filter(function (q) { return q.lastDone === today; }).length;
    var sideDone = s.quests.filter(function (q) { return q.type === 'once' && q.done && q.lastDone === today; }).length;
    var all = rec.length > 0 && recDone === rec.length;
    var n = all ? CHARGE.max : Math.min(CHARGE.max - (rec.length ? 1 : 0), recDone + sideDone);
    var rest = !rec.length;
    if (rest) n = Math.max(n, CHARGE.restSteps);
    // v7.6: a quest with a photo or a note (or steps and timers, checked by themselves) adds a small extra. Optional.
    var ver = s.settings && s.settings.proofs === false ? 0 : s.quests.filter(function (q) { return q.proofDay === today && (q.lastDone === today); }).length;
    var extra = Math.min(CHARGE.verMax, ver * CHARGE.verPct);
    return { n: n, max: CHARGE.max, all: all, rest: rest, done: recDone, total: rec.length, side: sideDone, verified: ver, verPct: extra,
      rewardPct: n * CHARGE.rewardPct + extra, catchPct: n * CHARGE.catchPct, nextRewardPct: Math.min(CHARGE.max, n + 1) * CHARGE.rewardPct + extra };
  }
  /** Adds tonight's charge to a battle's rewards (crystals and XP already paid by the fight). */
  function applyCharge(s, b, r) {
    if (!r || r.charge || b.pvp || b.friendDuel) return;
    var c = questCharge(s); if (!c.n) return;
    var xcr = Math.round((r.cr || 0) * c.rewardPct / 100), xxp = Math.round((r.xp || 0) * c.rewardPct / 100);
    if (!xcr && !xxp) return;
    s.player.crystals += xcr; if (xxp) gainXp(s, xxp, r.events || (r.events = []));
    r.charge = { n: c.n, pct: c.rewardPct, cr: xcr, xp: xxp };
  }

  function gainXp(s, amt, events) {
    var p = s.player;
    if (p.level >= MAX_PLAYER_LVL) { p.xp = 0; return; }
    if (p.prestige) amt = Math.round(amt * (1 + Math.min(0.5, 0.1 * p.prestige)));
    if (hooks.xpMult) { try { amt = Math.round(amt * hooks.xpMult(s)); } catch (e) { } }
    if (hooks.onXp) { try { hooks.onXp(s, amt, events); } catch (e) { } }
    p.xp += amt;
    while (p.level < MAX_PLAYER_LVL && p.xp >= xpNeeded(p.level)) {
      p.xp -= xpNeeded(p.level);
      p.level += 1;
      var gotPts = p.level <= 10 ? 3 : 2; p.points += gotPts;
      var e0 = effLv(p.level - 1), e1 = effLv(p.level), sk = SKILLS.filter(function (k) { return k.lvl > e0 && k.lvl <= e1; })[0];
      events.push({ type: 'level', level: p.level, skill: sk ? sk.name : null });
      if (hooks.onLevel) hooks.onLevel(s, p.level, events);
      logMsg(s, 'LEVEL UP! You reached level ' + p.level + '. +' + gotPts + ' stat points.' + (sk ? ' New skill: ' + sk.name + '.' : ''));
    }
  }

  // v7.6: what a quest really pays (streak XP bonus and gear crystal find included), so the list and the pop-up agree
  function questPayout(s, rank) {
    var r = questReward(s, rank);
    return { xp: Math.round(r.xp * (1 + streakXpBonus(s))), cr: Math.round(r.cr * (1 + derived(s).find / 100)), en: r.en };
  }
  function completeQuest(s, id, today) {
    today = today || dayKey();
    var q = s.quests.filter(function (x) { return x.id === id; })[0];
    var events = [];
    if (!q || isDoneToday(q, today)) return events;
    var r = questReward(s, q.rank);
    var p = s.player;
    var cr = questPayout(s, q.rank).cr;
    var before = { level: p.level, xp: p.xp, cr: cr, en: Math.min(r.en, MAX_ENERGY - p.energy), training: null };
    if (q.type === 'once') q.done = true;
    q.lastDone = today;
    q.timerEnd = 0;
    p.crystals += cr;
    p.energy = Math.min(MAX_ENERGY, p.energy + r.en);
    p.totalQuests += 1;
    tally(s, 'quests');
    var bonus = streakXpBonus(s), xp = questPayout(s, q.rank).xp;
    events.push({ type: 'quest', title: q.title, xp: xp, cr: cr, en: r.en, bonus: Math.round(bonus * 100) });
    logMsg(s, 'Quest complete: ' + q.title + ' (+' + xp + ' XP, +' + cr + ' crystals, +' + r.en + ' energy)');
    if (q.stat) {
      p.training[q.stat] += 1;
      if (p.training[q.stat] >= 10) {
        p.training[q.stat] -= 10;
        p.stats[q.stat] = Math.min(STAT_CAP, p.stats[q.stat] + 1);
        before.training = q.stat;
        events.push({ type: 'training', stat: q.stat });
        logMsg(s, 'Training paid off: ' + q.stat + ' +1.');
      } else before.training = '+' + q.stat;
    }
    before.qs = bumpQuestStreak(s, q, today, events);
    gainXp(s, xp, events);
    q.undo = before;
    checkDailyBonus(s, today, events);
    return events;
  }

  /** Undo a completion done today, if it did not cause a level up. */
  function undoQuest(s, id, today) {
    today = today || dayKey();
    var q = s.quests.filter(function (x) { return x.id === id; })[0];
    if (!q || q.lastDone !== today || !q.undo) return { ok: false, why: 'Nothing to undo.' };
    var u = q.undo, p = s.player;
    if (p.level !== u.level) return { ok: false, why: 'This quest gave you a level up, so it can\'t be undone.' };
    if (s.bonusDay === today && q.type !== 'once') return { ok: false, why: 'The daily bonus was already claimed, so it can\'t be undone.' };
    p.xp = u.xp;
    p.crystals = Math.max(0, p.crystals - u.cr);
    p.energy = Math.max(0, p.energy - u.en);
    p.totalQuests = Math.max(0, p.totalQuests - 1);
    if (u.training === '+' + q.stat) p.training[q.stat] = Math.max(0, p.training[q.stat] - 1);
    else if (u.training && u.training === q.stat) { p.stats[q.stat] -= 1; p.training[q.stat] = 9; }
    if (u.qs && q.qs) { if (u.qs.paid) p.stats[u.qs.paid] = Math.max(1, p.stats[u.qs.paid] - 1); q.qs.count = u.qs.count; q.qs.last = u.qs.last; q.qs.best = u.qs.best; }
    q.lastDone = '';
    if (q.type === 'once') q.done = false;
    q.undo = null; q.proofDay = ''; q.proofKind = '';
    logMsg(s, 'Undid: ' + q.title);
    return { ok: true };
  }

  // ---------- streak rewards ----------
  var STREAK_CYCLE = [
    { cr: 15, label: '15 crystals' },
    { cr: 10, potions: 1, label: '10 crystals + potion' },
    { cr: 25, en: 15, label: '25 crystals + 15 energy' },
    { cr: 15, potions: 2, label: '15 crystals + 2 potions' },
    { cr: 40, label: '40 crystals' },
    { cr: 20, en: 25, label: '20 crystals + 25 energy' },
    { cr: 30, item: 'epic', shield: 1, label: 'Epic gear + streak shield' }
  ];
  var STREAK_MILESTONES = [
    { day: 3, cr: 30, label: '30 crystals' },
    { day: 14, cr: 100, item: 'epic', label: '100 crystals + Epic gear' },
    { day: 30, cr: 200, item: 'legendary', title: 'The Unbroken', label: 'Legendary gear + title' },
    { day: 60, cr: 350, item: 'legendary', shield: 1, label: 'Legendary gear + shield' },
    { day: 100, cr: 600, item: 'legendary', title: 'Hundred-Day Hunter', label: 'Legendary gear + title' }
  ];
  var MAX_SHIELDS = 2;
  /** What tonight's Nightly Chest holds (for the preview and the payout). */
  function nightlyChest(s) {
    var L = plv(s), st = (s.player.streak || 0) + (s.bonusDay === dayKey() ? 0 : 1), cyc = STREAK_CYCLE[(Math.max(1, st) - 1) % 7];
    var sm = 1 + Math.min(0.5, st * 0.02); // a longer streak fills it more, up to +50%
    // v7.6 review: XP now grows with the level curve (about 15% of a level), so it stays the best daily chest at every level
    return { cr: Math.round((cyc.cr + 40 + L * 3) * sm), xp: Math.round((60 + L * 4 + 0.15 * xpNeeded(s.player.level || 1)) * sm), shards: 3 + Math.floor(L / 30), seals: 1 + (st % 7 === 0 ? 1 : 0), en: 25,
      extra: cyc.label.replace(/^\d+ crystals( \+ )?/, ''), streakPct: Math.round((sm - 1) * 100) };
  }
  function streakXpBonus(s) { return Math.min(0.3, s.player.streak * 0.02); }

  function grantReward(s, r, list) {
    var p = s.player;
    if (r.cr) { p.crystals += r.cr; list.push('+' + r.cr + ' crystals'); }
    if (r.en) { p.energy = Math.min(MAX_ENERGY, p.energy + r.en); list.push('+' + r.en + ' energy'); }
    if (r.potions) { p.potions += r.potions; list.push('+' + r.potions + ' potion' + (r.potions > 1 ? 's' : '')); }
    if (r.shield) { var before = p.shields || 0; p.shields = Math.min(MAX_SHIELDS, before + r.shield); if (p.shields > before) list.push('+1 streak shield'); }
    if (r.title) { s.titles = s.titles || []; if (s.titles.indexOf(r.title) < 0) s.titles.push(r.title); list.push('Title: ' + r.title); }
    var item = null;
    if (r.item) {
      item = makeItem(s, RANKS[Math.min(RANKS.length - 1, highestTier(s) + 1)], r.item);
      if (addItem(s, item)) list.push(item.name); else item = null;
    }
    return item;
  }

  function checkDailyBonus(s, today, events) {
    if (s.bonusDay === today) return;
    var rec = recurringToday(s, today);
    if (!rec.length) return;
    if (!rec.every(function (q) { return q.lastDone === today; })) return;
    var p = s.player;
    p.streak += 1;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    s.bonusDay = today;
    // v7.6: the Nightly Chest, the best daily chest in the game. It grows with your level and your streak.
    var nc = nightlyChest(s), got = [];
    p.energy = Math.min(MAX_ENERGY, p.energy + nc.en); got.push('+' + nc.en + ' energy');
    p.crystals += nc.cr; got.push('+' + nc.cr + ' crystals');
    p.shards = (p.shards || 0) + nc.shards; got.push('+' + nc.shards + ' Forge Shards');
    p.seals = (p.seals || 0) + nc.seals; got.push('+' + nc.seals + ' Binding Seal' + (nc.seals > 1 ? 's' : ''));
    var cycleDay = (p.streak - 1) % 7;
    var cyc = {}; Object.keys(STREAK_CYCLE[cycleDay]).forEach(function (k) { if (k !== 'cr' && k !== 'label') cyc[k] = STREAK_CYCLE[cycleDay][k]; });
    var item = grantReward(s, cyc, got);
    gainXp(s, nc.xp, events); got.push('+' + nc.xp + ' XP');
    var ms = STREAK_MILESTONES.filter(function (m) { return m.day === p.streak; })[0];
    var msGot = [];
    var msItem = ms ? grantReward(s, ms, msGot) : null;
    events.push({ type: 'daily', streak: p.streak, cycleDay: cycleDay + 1, got: got, item: item || msItem, milestone: ms ? { day: ms.day, got: msGot } : null });
    logMsg(s, 'DAILY QUEST COMPLETE. Streak ' + p.streak + '. ' + got.join(', ') + (ms ? ' | ' + ms.day + '-day milestone: ' + msGot.join(', ') : '') + '.');
  }

  function dayDiff(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 86400000);
  }

  /** Call on app open/focus. Handles the day change, shields and streak. */
  function rollover(s, today) {
    today = today || dayKey();
    var events = [];
    if (s.lastDay === today) return events;
    var yesterday = addDays(today, -1);
    var p = s.player;
    if (p.streak > 0 && s.bonusDay !== yesterday && s.bonusDay !== today) {
      var missed = s.bonusDay ? dayDiff(s.bonusDay, today) - 1 : 99;
      if (missed > 0 && (p.shields || 0) >= missed) {
        p.shields -= missed;
        s.bonusDay = yesterday;
        events.push({ type: 'shield', used: missed, left: p.shields, streak: p.streak });
        logMsg(s, 'A streak shield absorbed ' + missed + ' missed day' + (missed > 1 ? 's' : '') + '. Streak of ' + p.streak + ' saved.');
      } else {
        events.push({ type: 'penalty', lost: p.streak });
        logMsg(s, 'Daily quests were left unfinished. Streak of ' + p.streak + ' lost.');
        p.streak = 0;
      }
    }
    s.quests.forEach(function (q) { q.undo = null; });
    s.lastDay = today;
    events.push({ type: 'newday' });
    return events;
  }

  function assignPoint(s, stat, n) {
    n = n || 1;
    var p = s.player;
    if (STATS.indexOf(stat) < 0) return false;
    n = Math.min(n, p.points, STAT_CAP - (p.stats[stat] || 0));
    if (n <= 0) return false;
    p.points -= n;
    p.stats[stat] += n;
    return true;
  }

  // ---------- System orders (how Claude edits quests) ----------
  function parseOrders(text) {
    if (!text) return null;
    var t = String(text).trim();
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try {
      var o = JSON.parse(t.slice(a, b + 1));
      if (!o || !o.ascend || !Array.isArray(o.ops)) return null;
      return o;
    } catch (e) { return null; }
  }

  /** Returns a plan: [{op, label, ok, why}] and applies if apply=true. */
  function runOrders(s, orders, apply) {
    var work = apply ? s : JSON.parse(JSON.stringify(s));
    var plan = [];
    (orders.ops || []).slice(0, 100).forEach(function (op) {
      var kind = String(op.op || '').toLowerCase();
      if (kind === 'add') {
        var q = addQuest(work, op, 'claude');
        plan.push(q ? { op: 'add', label: q.title + ' (' + tierName(q.rank) + ' ' + q.type + ')', ok: true }
                    : { op: 'add', label: '(no title)', ok: false, why: 'Missing title' });
      } else if (kind === 'edit' || kind === 'update') {
        var e = findQuest(work, op);
        if (!e) { plan.push({ op: 'edit', label: op.id || op.match || op.title || '?', ok: false, why: 'Quest not found' }); return; }
        var old = e.title;
        var set = op.set || op;
        var fields = {};
        ['title', 'note', 'rank', 'type', 'days', 'stat', 'remind', 'timer', 'steps', 'streakStat'].forEach(function (k) {
          if (set[k] !== undefined && !(set === op && k === 'title' && !op.set && !op.id && op.match === undefined)) fields[k] = set[k];
        });
        editQuest(work, e, fields);
        plan.push({ op: 'edit', label: old + (e.title !== old ? ' \u2192 ' + e.title : ''), ok: true });
      } else if (kind === 'remove' || kind === 'delete') {
        var r = findQuest(work, op);
        if (!r) { plan.push({ op: 'remove', label: op.id || op.match || op.title || '?', ok: false, why: 'Quest not found' }); return; }
        removeQuest(work, r);
        plan.push({ op: 'remove', label: r.title, ok: true });
      } else if (kind === 'complete') {
        var c = findQuest(work, op);
        if (!c) { plan.push({ op: 'complete', label: op.id || op.title || '?', ok: false, why: 'Quest not found' }); return; }
        completeQuest(work, c.id);
        plan.push({ op: 'complete', label: c.title, ok: true });
      } else if (kind === 'refill') {
        // v7.7.1: test refills for the owner's own linked app. They arrive only through the live link (never by copy-paste),
        // so the friends' and iPhone copies, which have no link, can never get them.
        var what = String(op.what || '').toLowerCase(), wp = work.player;
        if (!orders.remote) { plan.push({ op: 'refill', label: what || '?', ok: false, why: 'Only through the live link' }); return; }
        if (what === 'bonds') { bondPlaysLeft(work); work.bondDay.n = 0; plan.push({ op: 'refill', label: 'Bond plays refilled (' + BOND_PLAYS + ')', ok: true }); }
        else if (what === 'energy') { wp.energy = Math.max(wp.energy, MAX_ENERGY); wp.enAt = Date.now(); plan.push({ op: 'refill', label: 'Energy refilled (' + MAX_ENERGY + ')', ok: true }); }
        else if (what === 'crystals') { var nc = Math.max(1, Math.min(100000, Math.round(+op.n || 500))); wp.crystals = (wp.crystals || 0) + nc; plan.push({ op: 'refill', label: '+' + nc + ' crystals', ok: true }); }
        else plan.push({ op: 'refill', label: what || '?', ok: false, why: 'Unknown refill' });
      } else if (kind === 'link') {
        var repo = String(op.repo || '').trim();
        if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) { plan.push({ op: 'link', label: repo || '?', ok: false, why: 'Bad repo name' }); return; }
        if (orders.remote) { plan.push({ op: 'link', label: repo, ok: false, why: 'Only allowed by copy-paste' }); return; }
        var same = work.live && work.live.repo === repo;
        work.live = same ? work.live : { repo: repo, seq: 0 };
        plan.push({ op: 'link', label: 'Live link to ' + repo, ok: true });
      } else {
        plan.push({ op: kind || '?', label: '', ok: false, why: 'Unknown order' });
      }
    });
    if (apply) {
      var n = plan.filter(function (x) { return x.ok; }).length;
      logMsg(s, 'Received ' + n + ' order' + (n === 1 ? '' : 's') + ' from Claude.');
    }
    return plan;
  }

  /** Text the user pastes back to Claude so it knows the current list. */
  function exportReport(s) {
    var today = dayKey();
    var p = s.player;
    return JSON.stringify({
      ascendReport: 1,
      date: today,
      player: { level: p.level, rank: api.playerRank ? api.playerRank(s).name : hunterRank(p.level), streak: p.streak, crystals: p.crystals },
      quests: s.quests.map(function (q) {
        var o = { id: q.id, title: q.title, rank: tierName(q.rank), type: q.type };
        if (q.type === 'weekly') o.days = q.days.map(function (d) { return DAYS[d]; });
        if (q.stat) o.stat = q.stat;
        if (q.note) o.note = q.note;
        if (q.remind) o.remind = q.remind;
        if (q.timer) o.timer = q.timer;
        if (q.steps) o.steps = q.steps;
        if (q.streakStat) o.streakStat = q.streakStat;
        if (q.type !== 'once') o.streak = questStreak(q, today);
        o.doneToday = isDoneToday(q, today);
        return o;
      })
    });
  }

  /** Small list for the native reminder service. */
  function reminderList(s) {
    return s.quests.map(function (q) {
      return { id: q.id, title: q.title, type: q.type, days: q.days, lastDone: q.lastDone, done: q.done,
        remind: q.remind || '', timerEnd: q.timerEnd || 0, timer: q.timer || 0,
        streak: questStreak(q), streakStat: q.streakStat || '' };
    });
  }

  // ---------- allies ----------
  function allyDef(id) { return ALLIES.filter(function (a) { return a.id === id; })[0]; }
  // v4.0: nicknames for your spirits. Empty clears it; the species name still shows under it.
  function setNickname(s, id, nick) {
    var a = s.allies && s.allies[id]; if (!a) return { error: 'You don\u2019t have that Mythos.' };
    var n = String(nick == null ? '' : nick).replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (n) a.nick = n; else delete a.nick;
    return { ok: true, nick: a.nick || '' };
  }
  function spiritName(s, id) { var a = s.allies && s.allies[id]; return (a && a.nick) || (a ? allyForm(id, a.lvl).name : (allyDef(id) || {}).name); }
  // v7.7: Mythos levels follow the hero's own curve to Lv 250, so a Mythos fighting at your level keeps pace with you (a little faster, so a new catch can catch up)
  var ALLY_XP_K = 0.63; // v7.8.1: Mythos level about 20 to 25% faster than the hero (was 0.62)
  function allyXpNeeded(lvl) { return Math.max(12, Math.round(xpNeeded(lvl || 1) * ALLY_XP_K)); }
  // v7.8.1: a lift through the middle levels (shown Lv 40 to 90), where the hero's curve steepens, so Mythos keep their lead there too
  // v7.8.1: extra Mythos XP by foe level (table levels), so Mythos keep at least a 15% lead over the hero at every level
  var ALLY_LIFT = [[1, 1], [6, 1], [12, 1.2], [20, 1.22], [25, 1.38], [30, 1.3], [42, 1.34], [52, 1.38], [56, 1.3], [62, 1.1], [70, 1.02], [85, 1.06], [95, 1.1], [110, 1.06], [140, 1.06]]; // v8.1: evened out after the final-pass sim
  function allyMidLift(L) {
    var T = ALLY_LIFT; if (L <= T[0][0]) return T[0][1];
    for (var i = 1; i < T.length; i++) if (L <= T[i][0]) { var a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (L - a[0]) / (b[0] - a[0]); }
    return T[T.length - 1][1];
  }
  function allyFightXp(L) { L = Math.max(1, L); return (12 + 0.88 * L) * allyMidLift(L); }
  function allyFormIdx(lvl) { return lvl >= EVOLVE_AT[2] ? 2 : lvl >= EVOLVE_AT[1] ? 1 : 0; }
  /** v5.1: one form of a line. Route a = the forms it always had; b and c = the branch forms (branches.js). */
  function formOf(id, stage, r) {
    var d = allyDef(id) || {}, R = branchesData()[id], F;
    r = r || 'a';
    var Wb = webData(), extra = {};
    if (stage === 3) {
      var U = Wb.ULT && Wb.ULT[id]; r = 'u';
      F = U ? { name: U.name, desc: U.desc, perks: U.perks, color: '#ff6ad5' } : null;
    }
    else if (stage === 1 && r === 'b' && R) F = R.b1;
    else if (stage === 2 && r === 'b' && R) F = R.b2;
    else if (stage === 2 && r === 'c' && R) F = R.c2;
    else if (stage === 2 && r === 'x' && Wb.CROSS && Wb.CROSS[id]) {
      // v5.3: crossed into another species' final form
      var to = Wb.CROSS[id].to, tf = (ALLY_FORMS[to] || [])[2], td = allyDef(to) || {}, st = (Wb.CROSS_STYLE || {})[td.role] || 'fury', SP = (Wb.STYLE || {})[st] || {};
      // v5.3.1: a hybrid with its own name, so it never repeats the other line's final form
      var own2 = ((ALLY_FORMS[id] || [])[2] || {}).name || (allyDef(id) || {}).name || '', tn = tf ? tf.name : td.name;
      var w1 = own2.split(' ')[0], w2 = tn.split(' ').slice(-1)[0], hn = w1 + ' ' + w2;
      if (!formOf._taken) {
        var tk = formOf._taken = {};
        Object.keys(ALLY_FORMS).forEach(function (k) { (ALLY_FORMS[k] || []).forEach(function (q) { if (q && q.name) tk[q.name] = 1; }); var dd = allyDef(k); if (dd) tk[dd.name] = 1; });
        Object.keys(Wb.ROUTES || {}).forEach(function (k) { var RR = Wb.ROUTES[k]; ['b1', 'b2', 'c2'].forEach(function (q) { if (RR[q] && RR[q].name) tk[RR[q].name] = 1; }); });
        Object.keys(Wb.CONV || {}).forEach(function (k) { tk[Wb.CONV[k].name] = 1; }); Object.keys(Wb.ULT || {}).forEach(function (k) { tk[Wb.ULT[k].name] = 1; });
      }
      var own1 = own2.split(' ').slice(-1)[0] || w1, t1 = tn.split(' ')[0];
      if (formOf._taken[hn] || w1 === w2) hn = t1 + ' ' + own1;
      if (formOf._taken[hn] || t1 === own1) hn = w1 + ' ' + w2 + ' Hybrid';
      if (!formOf._xs) { formOf._xs = {}; Object.keys(Wb.CROSS).sort().forEach(function (k) { formOf(k, 2, 'x'); }); }
      var XS = formOf._xs;
      if (XS[hn] && XS[hn] !== id) { var alt = [t1 + ' ' + own1, w1 + ' ' + w2 + ' Hybrid', own1 + ' ' + w2, w1 + ' ' + tn.split(' ').slice(-1)[0] + ' of the ' + (td.el ? td.el.charAt(0).toUpperCase() + td.el.slice(1) : 'Wild')]; for (var ai = 0; ai < alt.length; ai++) if ((!XS[alt[ai]] || XS[alt[ai]] === id) && !formOf._taken[alt[ai]]) { hn = alt[ai]; break; } }
      if (Wb.XNAME && Wb.XNAME[id]) hn = Wb.XNAME[id]; // v7.6: every cross form has its own name
      XS[hn] = id;
      F = { name: hn, desc: 'Half ' + own2 + ', half ' + tn + ': it crossed over and grew into something new. ' + ((SP.d || [])[1] || ''), perks: SP.fin || {}, style: st, color: td.color };
      extra.cross = to;
    }
    else if (stage === 2 && r === 'v' && Wb.CONV_OF && Wb.CONV_OF[id]) {
      var cid = Wb.CONV_OF[id], C = Wb.CONV[cid], SP2 = (Wb.STYLE || {})[C.style] || {};
      F = { name: C.name, desc: C.look.charAt(0).toUpperCase() + C.look.slice(1) + '. ' + ((SP2.d || [])[1] || ''), perks: SP2.fin || {}, style: C.style };
      extra.conv = cid;
    }
    else { r = 'a'; F = (ALLY_FORMS[id] || [])[stage]; }
    var art = stage + (r !== 'a' ? r : '');
    var o = { idx: stage, route: r, art: art, name: F ? F.name : d.name, desc: F ? F.desc : d.desc, color: (F && F.color) || d.color,
      key: stage ? id + '_' + art : id, perks: (F && F.perks) || {}, style: F && F.style, branch: r !== 'a' };
    if (extra.cross) o.cross = extra.cross; if (extra.conv) o.conv = extra.conv;
    return o;
  }
  function routeOf(a) { var st = a.stage | 0; return st === 0 ? 'a' : st === 3 ? 'u' : st === 1 ? ((a.route && a.route[1]) || 'a') : ((a.route && a.route[2]) || ((a.route && a.route[1] === 'b') ? 'b' : 'a')); }
  function allyFormA(id, a) { ensureAlly(a); return formOf(id, a.stage | 0, routeOf(a)); }
  function allyForm(id, lvl) {
    var a = CUR && CUR.allies && CUR.allies[id];
    if (a && a.lvl === lvl) return allyFormA(id, a);
    return formOf(id, allyFormIdx(lvl), 'a');
  }
  function allyNextForm(id, lvl) {
    var a = CUR && CUR.allies && CUR.allies[id], f = a && a.lvl === lvl ? (ensureAlly(a).stage | 0) : allyFormIdx(lvl);
    if (f >= 2) return null; // v5.3: ultimate forms are shown on the route web, not here
    var r = a && a.lvl === lvl && f === 1 && routeOf(a) === 'b' ? 'b' : 'a', F = formOf(id, f + 1, r);
    return { idx: f + 1, name: F.name, desc: F.desc, at: EVOLVE_AT[f + 1] };
  }
  function ensureAlly(a) {
    if (a.xp === undefined) {
      // v1.6: old Empower levels were twice as strong, so each old level counts as two new ones.
      a.lvl = Math.min(MAX_ALLY_LVL, 1 + Math.round(Math.max(0, (a.lvl || 1) - 1) * 2.5));
      a.xp = 0; a.battles = a.battles || 0; a.kills = a.kills || 0;
    }
    // v5.1: the form is stored now (spirits from before keep the form their level gave them, on the main route)
    if (a.stage === undefined) { a.stage = allyFormIdx(a.lvl || 1); a.route = a.route || {}; }
    if (!a.route) a.route = {};
    if (!a.seen) a.seen = {};
    return a;
  }
  /** v5.1: the forms this spirit can evolve into next, with what each needs. */
  function evolveOptions(s, id) {
    var a = s.allies && s.allies[id]; if (!a) return null;
    ensureAlly(a); CUR = s;
    var d = allyDef(id), st = a.stage | 0, Wb = webData();
    var hasUlt = !!(Wb.ULT && Wb.ULT[id]);
    if (st >= 3 || (st === 2 && !hasUlt)) return { stage: st, max: true, options: [] };
    var need = st === 2 ? 50 : EVOLVE_AT[st + 1], R = branchesData()[id], single = !R || d.legend || d.mythic;
    var routes = st === 0 ? ['a', 'b'] : (routeOf(a) === 'b' ? ['b'] : ['a', 'c']);
    if (single) routes = ['a'];
    if (st === 1 && routeOf(a) === 'a' && !d.legend && !d.mythic) {
      if (Wb.CROSS && Wb.CROSS[id]) routes.push('x');
      if (Wb.CONV_OF && Wb.CONV_OF[id]) routes.push('v');
    }
    if (st === 2) routes = ['u'];
    var party = (s.party && s.party.ids || []).filter(function (x) { return x !== id && s.allies[x]; });
    var opts = routes.map(function (r) {
      var F = formOf(id, st + 1, r), seen = !!a.seen[F.key], c = st === 0 ? (R && r === 'b' ? R.b1.cond : null) : st === 2 ? Wb.ULT[id].cond : r === 'x' ? Wb.CROSS[id].cond : r === 'v' ? Wb.CONV[Wb.CONV_OF[id]].cond : (R && r === 'c' ? R.c2.cond : null);
      var ok = true, why = '', hint = '';
      if (c && c.t !== 'none') {
        if (c.t === 'el') { ok = party.some(function (x) { var dd = allyDef(x); return dd && dd.el === c.el; }); hint = 'A ' + ELEMENTS[c.el].name + ' Mythos in your party'; }
        else if (c.t === 'with') { ok = party.indexOf(c.id) >= 0; var wd = allyDef(c.id); hint = (wd ? wd.name : c.id) + ' in your party'; }
        else if (c.t === 'stat') { ok = (s.player.stats[c.k] || 0) >= c.n; hint = 'Your ' + c.k + ' at ' + c.n + ' or more'; }
        else if (c.t === 'bond') { ok = (a.bond || 0) >= c.n; hint = 'Bond ' + c.n + ' with this Mythos'; }
        if (seen) { ok = true; why = 'Reached before'; }
        else if (!ok) why = hint;
      }
      return { r: r, key: F.key, art: F.art, name: F.name, desc: F.desc, style: F.style, ok: ok, why: why, hint: hint, seen: seen, main: r === 'a', cross: F.cross, conv: F.conv, ult: r === 'u' };
    });
    return { stage: st, need: need, lvlOk: a.lvl >= need, cap: LVL_CAP[st], atCap: a.lvl >= LVL_CAP[st], options: opts };
  }
  function evolveSpirit(s, id, r) {
    var o = evolveOptions(s, id); if (!o) return { error: 'You don\u2019t have that Mythos.' };
    if (o.max) return { error: 'Already in its final form.' };
    if (!o.lvlOk) return { error: 'It can evolve at Lv ' + o.need + '.' };
    var opt = o.options.filter(function (x) { return x.r === r; })[0];
    if (!opt) return { error: 'That route isn\u2019t open for this Mythos.' };
    if (!opt.ok) return { error: 'Needs: ' + opt.why + '.' };
    var a = s.allies[id], prev = allyFormA(id, a);
    a.stage = o.stage + 1; a.route[a.stage] = r; a.seen[opt.key] = 1; a.evoNote = 0;
    if (a.stage === 3) a.route.from = (a.route[2] || 'a');
    if (a.stage === 1 && r === 'b') a.route[2] = 'b';
    if (a.stage === 1 && r !== 'b') delete a.route[2];
    var bank = a.bank || 0; a.bank = 0;
    var gained = bank ? addAllyXp(s, id, bank) : null;
    tally(s, 'evolves');
    var F = allyFormA(id, a);
    logMsg(s, prev.name + ' evolved into ' + F.name + '!');
    return { ok: true, prev: prev.name, form: F, bankLevels: gained ? gained.up : 0 };
  }
  /** v5.1: rebirth. Back to its first form at Lv 1, keeping part of its strength for good. */
  function rebirthGain(a) {
    var st = a.stage | 0; if (st < 1) return 0;
    var l = effLv(a.lvl); return st === 3 ? Math.round((6 + l * 0.16) * 10) / 10 : st === 2 ? Math.round((2 + l * 0.16) * 10) / 10 : Math.round((1 + l * 0.08) * 10) / 10;
  }
  function rebirthSpirit(s, id) {
    var a = s.allies && s.allies[id]; if (!a) return { error: 'You don\u2019t have that Mythos.' };
    ensureAlly(a);
    var d = allyDef(id);
    if ((a.stage | 0) < 1) return { error: 'Only an evolved Mythos can be reborn.' };
    var prev = allyFormA(id, a), gain = Math.min(rebirthGain(a), Math.max(0, LEGACY_MAX - (a.legacy || 0)));
    a.legacy = Math.round(((a.legacy || 0) + gain) * 10) / 10;
    a.rebirths = (a.rebirths || 0) + 1;
    a.peak = Math.max(a.peak || 0, a.lvl); // v7.8.1: triple XP until it is back to the level it was reborn at
    a.lvl = 1; a.xp = 0; a.bank = 0; a.stage = 0; a.route = {}; a.evoNote = 0;
    tally(s, 'rebirths');
    logMsg(s, prev.name + ' was reborn as ' + d.name + '. It keeps +' + gain + '% strength and earns triple XP until it is back to Lv ' + a.peak + '.');
    return { ok: true, prev: prev.name, name: d.name, gain: gain, legacy: a.legacy, peak: a.peak };
  }
  var CATCHUP = 3;
  // v8.1: evens the Mythos lead out to about 24 percent fewer fights per level than the hero, by the Mythos's own level (from the final-pass sim)
  var ALLY_TRIM = [[5, 0.845], [8, 1.055], [10, 1.008], [15, 1.033], [20, 0.892], [25, 0.974], [30, 0.996], [35, 0.895], [40, 0.997], [45, 1.021], [50, 0.993], [52, 0.84], [55, 0.758], [60, 0.799], [65, 0.855], [67, 0.876], [70, 0.947], [75, 1.064], [80, 0.932], [90, 0.986], [95, 1.047], [100, 0.843], [115, 0.897], [130, 0.955], [145, 0.949], [160, 1.049], [175, 1.012], [182, 0.853], [190, 0.828], [205, 0.914], [220, 0.931], [235, 1.044], [248, 1.049]];
  function allyTrim(L) {
    var T = ALLY_TRIM; if (L <= T[0][0]) return T[0][1];
    for (var i = 1; i < T.length; i++) if (L <= T[i][0]) { var a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (L - a[0]) / (b[0] - a[0]); }
    return T[T.length - 1][1];
  }
  function addAllyXp(s, id, amt, out) {
    var a = s.allies[id]; if (!a) return;
    if (a.peak && a.lvl < a.peak && amt > 0) amt = Math.round(amt * CATCHUP);
    if (amt > 0) amt = Math.max(1, Math.round(amt * allyTrim(a.lvl)));
    if (hooks.allyXpMult && amt > 0) { try { amt = Math.round(amt * hooks.allyXpMult(s)); } catch (e) { } } // v8.1: Binder crests count for Mythos too
    ensureAlly(a);
    var before = a.lvl, cap = LVL_CAP[a.stage | 0] || MAX_ALLY_LVL, banked = 0;
    if (a.lvl >= cap) {
      // v5.1: at its form's cap it banks experience until you evolve it (or it is fully grown)
      if (cap < MAX_ALLY_LVL) { var nb = Math.min(BANK_MAX, (a.bank || 0) + amt); banked = nb - (a.bank || 0); a.bank = nb; }
      a.xp = 0;
    } else {
      a.xp += amt;
      while (a.lvl < cap && a.xp >= allyXpNeeded(a.lvl)) { a.xp -= allyXpNeeded(a.lvl); a.lvl += 1; }
      if (a.lvl >= cap) { if (cap < MAX_ALLY_LVL) a.bank = Math.min(BANK_MAX, (a.bank || 0) + a.xp); a.xp = 0; }
    }
    var F = allyFormA(id, a);
    var r = { id: id, name: a.nick || F.name, key: F.key, xp: amt, lvl: a.lvl, from: before, up: a.lvl - before, evolved: 0, banked: banked, cap: a.lvl >= cap };
    var st = a.stage | 0;
    var ultReady = st === 2 && a.lvl >= ULT_AT && webData().ULT && webData().ULT[id];
    if ((st < 2 && a.lvl >= EVOLVE_AT[st + 1] || ultReady) && (a.evoNote | 0) !== st + 1) {
      a.evoNote = st + 1; r.canEvolve = st + 1;
      s.pendingEvo = (s.pendingEvo || []).concat([{ id: id, ready: true, stage: st + 1, name: a.nick || F.name, key: F.key }]);
      logMsg(s, F.name + ' is ready to evolve.');
    } else if (r.up) logMsg(s, F.name + ' reached Lv ' + a.lvl + '.');
    if (out) out.push(r);
    return r;
  }
  function trainCost(def, lvl) { return Math.round(def.unlock * 0.1 * (effLv(lvl) + 1)); }
  function upgradeCost(def, lvl) { return trainCost(def, lvl); }
  function unlockAlly(s, id) {
    var d = allyDef(id); if (!d || s.allies[id] || !d.bindable) return false;
    if (s.player.crystals < d.unlock) return false;
    s.player.crystals -= d.unlock;
    s.allies[id] = { lvl: 1, xp: 0, battles: 0, kills: 0 };
    logMsg(s, 'Bound a new Mythos: ' + d.name + '.');
    return true;
  }
  // Train: spend crystals for half a level of bond XP. Fighting is still the main way spirits grow.
  function upgradeAlly(s, id) {
    var d = allyDef(id), a = s.allies[id];
    if (!d || !a) return false;
    ensureAlly(a);
    if (a.lvl >= MAX_ALLY_LVL || a.lvl >= (LVL_CAP[a.stage | 0] || MAX_ALLY_LVL)) return false;
    var c = trainCost(d, a.lvl);
    if (s.player.crystals < c) return false;
    s.player.crystals -= c;
    return addAllyXp(s, id, Math.ceil(allyXpNeeded(a.lvl) / 2), null) || true;
  }
  function trainAlly(s, id) { return upgradeAlly(s, id); }
  function finishAllies(s, b) {
    if (b.spiritsDone) return b.spiritXp;
    b.spiritsDone = true;
    var out = [], st = b.spStats || {}, foeL = (b.enemies || []).reduce(function (m, e) { return Math.max(m, e.lvl || 0); }, 0) || plv(s);
    (b.called || []).forEach(function (id) {
      var t = st[id] || { hits: 0, kills: 0 };
      var amt = (10 + Math.min(t.hits, 16) * 1.5 + Math.min(t.kills, 8) * 4 + (b.won ? 15 : 0)) / 10 * allyFightXp(foeL);
      if (!b.won) amt *= 0.5;
      amt = Math.round(amt);
      var a = s.allies[id]; if (!a) return;
      ensureAlly(a); a.battles = (a.battles || 0) + 1; a.kills = (a.kills || 0) + t.kills;
      addAllyXp(s, id, Math.round(amt * (1 + (api.jobPerk ? api.jobPerk(s, 'spiritXp') : 0) / 100)), out);
    });
    if (hooks.afterAllies) { try { hooks.afterAllies(s, b, out); } catch (e) { } }
    b.spiritXp = out;
    return out;
  }
  function buyTonic(s) {
    if (s.player.crystals < TONIC_PRICE) return false;
    s.player.crystals -= TONIC_PRICE; s.player.tonics = (s.player.tonics || 0) + 1; return true;
  }
  function buyPotion(s) {
    if (s.player.crystals < POTION_PRICE) return false;
    s.player.crystals -= POTION_PRICE; s.player.potions += 1; return true;
  }
  function allyUnit(s, id) {
    var d = allyDef(id), a = ensureAlly(s.allies[id]);
    var F = allyFormA(id, a), fm = FORM_MULT[F.idx];
    // v5.6: a Mythos fights at most COMMAND_GAP levels above its Binder, and the hero's level no longer stacks on top of its own
    var L0 = plv(s), cl = Math.min(effLv(a.lvl), L0 + COMMAND_GAP);
    // v7.3: past the old Lv 50 cap a Mythos keeps growing, but at half the pace, so the climb to 250 stays a climb
    var pw = TUNE.mL * L0 + TUNE.mM * (cl <= 50 ? cl : 50 + (cl - 50) * 0.5);
    var dv = derived(s);
    var hp = Math.round((TUNE.mh0 + TUNE.mh1 * pw) * d.hp * fm * (1 + dv.allyHp / 100));
    var u = {
      id: id, key: F.key, form: F.idx, lvl: a.lvl, cmd: cl, name: a.nick || F.name, color: F.color, hp: hp, maxHp: hp,
      atk: (TUNE.ma0 + TUNE.ma1 * pw) * d.atk * fm * (1 + dv.allyAtk / 100), def: (1.5 + pw) * (d.guard ? 1.5 : 1) * (1 + F.idx * 0.25),
      taunt: d.taunt || 0.2, guard: d.guard || 0, burn: !!d.burn, crit: d.crit || 10, aoe: !!d.aoe,
      aoeMult: 0.75, hits: 1, hitMult: 1, critMult: 1.8, ward: d.ward || 0, revive: 0, chill: false, burnPct: 0.25,
      el: d.el || '', stCh: 0.15, heal: 0, cleanse: false, mpGift: 0, curse: false, bond: a.bond || 0
    };
    ['hits', 'hitMult', 'stCh', 'heal', 'cleanse', 'mpGift', 'curse', 'aoeMult'].forEach(function (k) { if (d[k] !== undefined) u[k] = d[k]; });
    var P = F.perks || {};
    Object.keys(P).forEach(function (k) { if (k === 'atk') u.atk *= P[k] / d.atk; else if (k === 'atkM') u.atk *= P[k]; else if (k === 'hpM') { u.hp = u.maxHp = Math.round(u.maxHp * P[k]); } else u[k] = P[k]; });
    if (a.legacy) { var lg = 1 + a.legacy / 100; u.hp = u.maxHp = Math.round(u.maxHp * lg); u.atk *= lg; u.legacy = a.legacy; }
    if (s.starter === id) { u.hp = u.maxHp = Math.round(u.maxHp * 1.2); u.atk *= 1.15; u.starter = true; }
    if (a.tier) { var tb = 1 + 0.2 * a.tier; u.hp = u.maxHp = Math.round(u.maxHp * tb); u.atk *= tb; u.def *= 1 + 0.1 * a.tier; u.tier = a.tier; } // v3.6: essence tiers // v3.1: your first spirit fights harder for you
    return u;
  }

  // ---------- equipment ----------
  var RARITIES = [
    { id: 'common', name: 'Common', mult: 1, affix: 0, w: 50, price: 1, color: '#c9d6e8' },
    { id: 'rare', name: 'Rare', mult: 1.3, affix: 1, w: 32, price: 1.8, color: '#3fb8ff' },
    { id: 'epic', name: 'Epic', mult: 1.7, affix: 2, w: 14, price: 3, color: '#b07cff' },
    { id: 'legendary', name: 'Legendary', mult: 2.2, affix: 3, w: 4, price: 5, color: '#ffd36a' }
  ];
  var TIER_POWER = { E: 3, D: 7, C: 12, B: 19, A: 27, S: 37 };
  var TIER_PRICE = { E: 35, D: 70, C: 130, B: 210, A: 320, S: 480 };
  var WEAPON_TYPES = {
    dagger: { name: 'Dagger', atk: 0.8, crit: 6, names: ['Rusted Shiv', 'Iron Fang', 'Glasswing Kris', 'Emberedge Dirk', 'Moonfang', 'Cinderheart Fang'] },
    sword: { name: 'Sword', atk: 1.0, names: ['Worn Blade', 'Hunter\'s Saber', 'Paleglass Sword', 'Forgeborn Blade', 'Nightsilver Edge', 'Kingsbane'] },
    axe: { name: 'Axe', atk: 1.2, crit: -2, names: ['Chipped Hatchet', 'Bog Cleaver', 'Bonesplitter', 'Slagbreaker', 'Duskreaver', 'Wyrmcleaver'] },
    spear: { name: 'Spear', atk: 1.05, double: 4, names: ['Ash Pike', 'Raider\'s Spear', 'Abbot\'s Lance', 'Ironroot Glaive', 'Veilpiercer', 'Skyfire Lance'] },
    staff: { name: 'Staff', atk: 0.7, mag: 1.3, names: ['Gnarled Rod', 'Bogwood Staff', 'Requiem Staff', 'Emberheart Rod', 'Oracle\'s Eye', 'Staff of Cinders'] }
  };
  var ARMOR_TYPES = {
    robe: { name: 'Robe', def: 0.6, hp: 0.7, mp: 1, names: ['Frayed Robe', 'Marsh Vestment', 'Abbey Shroud', 'Ashen Mantle', 'Starless Robe', 'Phoenix Raiment'] },
    leather: { name: 'Leather', def: 0.8, hp: 0.9, dodge: 3, names: ['Hide Jerkin', 'Raider Leathers', 'Gravewalker Coat', 'Forge-tanned Vest', 'Shadowweave Coat', 'Drakeskin Coat'] },
    chain: { name: 'Chainmail', def: 1.0, hp: 1.0, names: ['Rusty Links', 'Barracks Mail', 'Bone-ring Hauberk', 'Slagforged Mail', 'Moonlink Hauberk', 'Cinderscale Mail'] },
    plate: { name: 'Plate', def: 1.3, hp: 1.2, dodge: -2, names: ['Dented Plate', 'Warband Plate', 'Sepulcher Plate', 'Titanforged Plate', 'Nightguard Plate', 'Sovereign Plate'] }
  };
  var AFFIXES = [
    { k: 'crit', label: 'Critical', f: function (t) { return 2 + t; }, unit: '%' },
    { k: 'dodge', label: 'Dodge', f: function (t) { return 1.5 + t * 0.7; }, unit: '%' },
    { k: 'hp', label: 'HP', f: function (t) { return 15 + t * 18; }, unit: '' },
    { k: 'mag', label: 'Skill power', f: function (t) { return 3 + t * 4; }, unit: '' },
    { k: 'mp', label: 'MP regen', f: function (t) { return 1 + Math.floor(t / 2); }, unit: '' },
    { k: 'find', label: 'Crystal find', f: function (t) { return 4 + t * 2; }, unit: '%' },
    { k: 'double', label: 'Double strike', f: function (t) { return 2 + t * 0.8; }, unit: '%' }
  ];
  var LEGEND_SUFFIX = [' of the Sovereign', ' of Endless Night', ' of the First Gate', ' of the Abyss'];
  var MAX_INV = 40;

  function pickWeighted(list, key) {
    var tot = 0; list.forEach(function (x) { tot += x[key]; });
    var r = rng() * tot;
    for (var i = 0; i < list.length; i++) { r -= list[i][key]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  function rarityById(id) { return RARITIES.filter(function (r) { return r.id === id; })[0] || RARITIES[0]; }

  // v7.8.1: top-tier (S) gear keeps growing with the level it is found at, so gear from later regions is stronger
  var GEAR_GROW = 0.024;
  function makeItem(s, tier, rarityId, slot, type, ilv) {
    tier = RANKS.indexOf(tier) >= 0 ? tier : 'E';
    var ti = RANKS.indexOf(tier);
    ilv = ilv || plv(s);
    var rar = rarityId ? rarityById(rarityId) : pickWeighted(RARITIES, 'w');
    slot = slot || (rng() < 0.5 ? 'weapon' : 'armor');
    var types = slot === 'weapon' ? WEAPON_TYPES : ARMOR_TYPES;
    var keys = Object.keys(types);
    type = types[type] ? type : keys[Math.floor(rng() * keys.length)];
    var grow = tier === 'S' ? 1 + Math.max(0, ilv - 46) * GEAR_GROW : 1;
    var T = types[type], pw = TIER_POWER[tier] * rar.mult * rand(0.92, 1.08) * grow;
    var it = { uid: 'i' + (s.seq++), slot: slot, type: type, tier: tier, rarity: rar.id, bonus: {} };
    if (grow > 1) it.ilv = showLv(ilv);
    it.name = T.names[ti] + (rar.id === 'legendary' ? LEGEND_SUFFIX[Math.floor(rng() * LEGEND_SUFFIX.length)] : '');
    if (rar.id !== 'common' && rng() < (rar.id === 'rare' ? 0.45 : 0.8)) {
      var ek = EL_KEYS[Math.floor(rng() * EL_KEYS.length)];
      if (slot === 'weapon') it.el = ek;
      else it.res = { el: ek, v: Math.round(10 + ti * 3 + rar.affix * 4) };
    }
    if (slot === 'weapon') {
      it.atk = Math.max(1, Math.round(pw * T.atk));
      if (T.crit) it.bonus.crit = T.crit;
      if (T.double) it.bonus.double = T.double;
      if (T.mag) it.bonus.mag = Math.round(pw * T.mag);
    } else {
      it.def = Math.max(1, Math.round(pw * 0.55 * T.def));
      it.hp = Math.round(pw * 4 * T.hp);
      if (T.dodge) it.bonus.dodge = T.dodge;
      if (T.mp) it.bonus.mp = T.mp;
    }
    var pool = AFFIXES.slice();
    for (var a = 0; a < rar.affix && pool.length; a++) {
      var af = pool.splice(Math.floor(rng() * pool.length), 1)[0];
      var v = af.f(ti) * (0.85 + rng() * 0.3);
      v = af.k === 'hp' || af.k === 'mag' || af.k === 'mp' || af.k === 'find' ? Math.round(v) : Math.round(v * 10) / 10;
      it.bonus[af.k] = Math.round(((it.bonus[af.k] || 0) + v) * 10) / 10;
    }
    return it;
  }
  function itemPrice(it) { return Math.round(TIER_PRICE[it.tier] * rarityById(it.rarity).price); }
  // v5.7: selling returns 30% of the price plus part of what you spent upgrading it (crystals and shards at 8 crystals each).
  function upgradeSpent(it) { var c = 0, pl = it.plus || 0; for (var k = 0; k < pl; k++) { var u = itemUpgradeCost({ tier: it.tier, plus: k }); c += u.cr + u.shards * 8; } return c; }
  function sellPrice(it) { return Math.max(1, Math.round(itemPrice(it) * 0.3 + upgradeSpent(it) * 0.4)); }
  function addItem(s, it) {
    if (s.inventory.length >= MAX_INV) return false;
    s.inventory.push(it); return true;
  }
  function itemByUid(s, uid) { return s.inventory.filter(function (i) { return i.uid === uid; })[0]; }
  function equipped(s, slot) { return s.equip[slot] ? itemByUid(s, s.equip[slot]) : null; }
  function equipItem(s, uid) {
    var it = itemByUid(s, uid); if (!it) return false;
    s.equip[it.slot] = uid; return true;
  }
  function unequip(s, slot) { s.equip[slot] = null; }
  function sellItem(s, uid) {
    var it = itemByUid(s, uid); if (!it) return 0;
    if (s.equip[it.slot] === uid) return 0;
    var v = sellPrice(it);
    s.inventory = s.inventory.filter(function (x) { return x !== it; });
    s.player.crystals += v;
    logMsg(s, 'Sold ' + it.name + ' for ' + v + ' crystals.');
    return v;
  }
  function sellItems(s, uids) {
    var total = 0, n = 0;
    (uids || []).forEach(function (u) {
      var it = itemByUid(s, u); if (!it || it.locked) return;
      var v = sellItem(s, u); if (v) { total += v; n++; }
    });
    return { n: n, total: total };
  }
  function toggleLock(s, uid) { var it = itemByUid(s, uid); if (!it) return false; it.locked = !it.locked; return it.locked; }
  /** Unequipped, unlocked items that are weaker than what you wear in the same slot. */
  function weakerItems(s) {
    return s.inventory.filter(function (it) {
      if (it.locked || s.equip[it.slot] === it.uid) return false;
      var cur = equipped(s, it.slot); if (!cur) return false;
      return it.slot === 'weapon' ? it.atk <= cur.atk : it.def <= cur.def;
    });
  }
  function highestTier(s) {
    var best = 0;
    RANKS.forEach(function (r, i) { if (s.player.firstClears[r]) best = i; });
    return best;
  }
  // v5.7 Armory: 6 pieces (3 weapons, 3 armor) at your level's tier, one "stretch" piece a tier higher once you have
  // cleared Gates of that tier's lower neighbour, and one Featured piece (always Epic, 6% Legendary, always elemental).
  // Restocks every 12 hours from your day start; a paid restock is allowed twice in 24 hours.
  var ARMORY_HOURS = 12, ARMORY_N = 6;
  function armorySlot(now) { var st = dayEnd(new Date(now)) - 86400000; return now - st >= ARMORY_HOURS * 3600000 ? st + ARMORY_HOURS * 3600000 : st; }
  function armoryNext(now) { return armorySlot(now) + ARMORY_HOURS * 3600000; }
  function armoryRoll(s, now) {
    var L = plv(s), base = RANKS.indexOf(lootTier(L)), cap = Math.min(RANKS.length - 1, Math.max(base, highestTier(s) + 1));
    var items = [];
    for (var i = 0; i < ARMORY_N; i++) {
      var slot = i % 2 ? 'armor' : 'weapon', featured = i === 0, stretch = i === 1 && cap > base;
      var t = RANKS[stretch ? Math.min(cap, base + 1) : i >= 4 ? Math.max(0, base - 1) : base];
      var rar = featured ? (rng() < 0.06 ? 'legendary' : 'epic') : pickWeighted([{ id: 'common', w: 40 }, { id: 'rare', w: 45 }, { id: 'epic', w: 15 }], 'w').id;
      var it = makeItem(s, t, rar, slot);
      if (featured && !it.el && !it.res) { var ek = EL_KEYS[Math.floor(rng() * EL_KEYS.length)]; if (slot === 'weapon') it.el = ek; else it.res = { el: ek, v: Math.round(10 + RANKS.indexOf(t) * 3 + 8) }; }
      it.price = Math.round(itemPrice(it) * (featured ? 1.25 : stretch ? 1.15 : 1) * (1 - (api.jobPerk ? api.jobPerk(s, 'shopDisc') : 0) / 100));
      if (featured) it.featured = true; if (stretch) it.stretch = true;
      items.push(it);
    }
    return items;
  }
  /** Armory stock for the current 12-hour window. */
  function shopStock(s, now) {
    now = typeof now === 'number' ? now : Date.now();
    var slot = armorySlot(now);
    if (s.shop && s.shop.slot === slot && Array.isArray(s.shop.items)) return s.shop.items;
    s.shop = { slot: slot, items: armoryRoll(s, now), restocks: (s.shop && s.shop.restocks) || [] };
    return s.shop.items;
  }
  function restockPrice(s) { return Math.round(40 * shopMult(plv(s))); }
  function restockInfo(s, now) {
    now = now || Date.now(); shopStock(s, now);
    var R = (s.shop.restocks || []).filter(function (x) { return x > now - 86400000; }); s.shop.restocks = R;
    return { price: restockPrice(s), left: Math.max(0, 2 - R.length), nextAt: R.length >= 2 ? Math.min.apply(null, R) + 86400000 : 0, refreshAt: armoryNext(now) };
  }
  function restockArmory(s, now) {
    now = now || Date.now(); var ri = restockInfo(s, now);
    if (!ri.left) return { error: 'The smith can only restock twice a day.' };
    if (s.player.crystals < ri.price) return { error: 'Not enough crystals.' };
    s.player.crystals -= ri.price; s.shop.restocks.push(now); s.shop.items = armoryRoll(s, now);
    logMsg(s, 'Paid ' + ri.price + ' crystals for a fresh Armory stock.');
    return { ok: true, items: s.shop.items };
  }
  function buyItem(s, uid) {
    var items = shopStock(s);
    var it = items.filter(function (x) { return x.uid === uid; })[0];
    if (!it || it.sold) return { ok: false, why: 'Already sold.' };
    if (s.player.crystals < it.price) return { ok: false, why: 'Not enough crystals.' };
    if (s.inventory.length >= MAX_INV) return { ok: false, why: 'Your bag is full. Sell something first.' };
    s.player.crystals -= it.price;
    it.sold = true;
    var copy = JSON.parse(JSON.stringify(it)); delete copy.price; delete copy.sold; delete copy.featured; delete copy.stretch;
    addItem(s, copy);
    logMsg(s, 'Bought ' + copy.name + '.');
    return { ok: true, item: copy };
  }
  function gearBonus(s) {
    var g = { atk: 0, def: 0, hp: 0, crit: 0, dodge: 0, mag: 0, mp: 0, find: 0, double: 0 };
    ['weapon', 'armor'].forEach(function (slot) {
      var it = equipped(s, slot); if (!it) return;
      var pm = plusMult(it);
      g.atk += Math.round((it.atk || 0) * pm); g.def += Math.round((it.def || 0) * pm); g.hp += Math.round((it.hp || 0) * pm);
      if (it.el && slot === 'weapon') g.el = it.el;
      if (it.res) { g.res = g.res || {}; g.res[it.res.el] = (g.res[it.res.el] || 0) + it.res.v; }
      Object.keys(it.bonus || {}).forEach(function (k) { g[k] = (g[k] || 0) + it.bonus[k]; });
      // v7.8.3: a smith's enchantment (an element, a resistance or one bonus)
      var en = it.ench;
      if (en) { if (en.el && slot === 'weapon') g.el = en.el; if (en.res) { g.res = g.res || {}; g.res[en.res.el] = (g.res[en.res.el] || 0) + en.res.v; } if (en.k) g[en.k] = (g[en.k] || 0) + en.v; }
    });
    return g;
  }
  function itemLines(it) {
    var out = [];
    var pm = plusMult(it);
    if (it.plus) out.push('Upgraded +' + it.plus + ' (+' + Math.round((pm - 1) * 100) + '% base stats)');
    if (it.el) out.push(ELEMENTS[it.el].name + ' element: strong vs ' + ELEMENTS[BEATS[it.el]].name);
    if (it.atk) out.push('Attack +' + Math.round(it.atk * pm));
    if (it.def) out.push('Defense +' + Math.round(it.def * pm));
    if (it.hp) out.push('HP +' + Math.round(it.hp * pm));
    if (it.res) out.push(ELEMENTS[it.res.el].name + ' resistance +' + it.res.v + '%');
    Object.keys(it.bonus || {}).forEach(function (k) {
      var af = AFFIXES.filter(function (a) { return a.k === k; })[0];
      var v = it.bonus[k];
      var lb = af ? [af.label, af.unit] : ({ lifesteal: ['Lifesteal', '%'], critDmg: ['Critical damage', '%'] }[k] || [k, '']);
      out.push(lb[0] + ' ' + (v >= 0 ? '+' : '') + v + lb[1]);
    });
    if (it.ench && api.enchLine) out.push(api.enchLine(it.ench));
    if (it.mw) out.push('Masterwork by ' + it.mw);
    return out;
  }


  // ======================================================================
  // v3.0: Spirit Trials, Haven side quests, Rift Gates, Contracts, tallies
  // ======================================================================
  function seedRand(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000003) / 1000003; };
  }
  function dayNum(key) { var p = key.split('-'); return Math.round(new Date(+p[0], +p[1] - 1, +p[2]).getTime() / 86400000); }
  function lootTier(lvl) { return lvl < 8 ? 'E' : lvl < 16 ? 'D' : lvl < 25 ? 'C' : lvl < 35 ? 'B' : lvl < 46 ? 'A' : 'S'; }

  // ---------- tallies (for side quests) ----------
  function tally(s, k, n) { s.tally = s.tally || {}; s.tally[k] = (s.tally[k] || 0) + (n === undefined ? 1 : n); }
  function tallyGet(s, k) { return (s.tally || {})[k] || 0; }

  // ---------- Spirit Trials: beat a wild spirit, then a chance to recruit it ----------
  var TRIAL_MIN_LVL = { common: 1, rare: 6, epic: 15, legendary: 25 };
  var TRIAL_FOE = { common: { hp: 2.2, atk: 1.0, up: 1 }, rare: { hp: 2.6, atk: 1.1, up: 1 }, epic: { hp: 3.0, atk: 1.2, up: 2 }, legendary: { hp: 4.0, atk: 1.4, up: 4 } };
  // v5.6: one place to tune the single big foes (trials, duels, weekly boss, rank trials, raids, contracts)
  var BOSS_TUNE = { trialHp: 2, trialAtk: 1.3, contractHp: 1.8, contractAtk: 1.2, weekly: { hp0: 2.4, hpL: 0.004, atk0: 1.2, atkL: 0.002 }, garrick: { hp0: 2.2, hpL: 0, atk0: 1.2, atkL: 0.002 }, rank: { hp0: 2, hp1: 2, hpL: 0.002, atk0: 1, atkR: 0.08 }, raid: { hp0: 2.5, hpL: 0.01, hpMax: 6, atk0: 1 }, wildHp: 1.2, wildAtk: 1, packHp: 1.4, packAtk: 1, riftHp: 1.15, riftAtk: 1.1 };
  // v7.6.1: Mythos Trials removed (they bound a Mythos for winning). Catching is by seal only.


  // ---------- Rift Gates: random, time-limited, harder, better rewards; scaled to your rank ----------
  var RIFT_HOURS = 6, RIFT_ROLL_GAP = 3 * 3600000, RIFT_COOLDOWN = 8 * 3600000, RIFT_CHANCE = 0.4;
  var RIFT_NAMES = ['Shattered', 'Crimson', 'Howling', 'Starless', 'Fractured', 'Burning', 'Weeping', 'Hollow'];
  function riftEnergy(r) { return 14 + (r.rankIdx || 0) * 2; }
  function riftReward(r) {
    var L = r.lvl;
    return { cr: Math.round((30 + L * 4) * 2.2), xp: Math.round((15 + L * 3) * 2), shards: 6 + Math.floor(L / 6), potions: 1 };
  }
  function rollRift(s, now, force) {
    now = now || Date.now();
    if (s.rift && now >= s.rift.end) {
      if (!s.rift.cleared) logMsg(s, 'The Rift "' + s.rift.name + '" closed.');
      s.riftEnded = now; s.rift = null;
    }
    if (s.rift) return null;
    if (!force) {
      if (plv(s) < 3) return null;
      if (s.riftEnded && now - s.riftEnded < RIFT_COOLDOWN) return null;
      if (s.riftRollAt && now - s.riftRollAt < RIFT_ROLL_GAP) return null;
      s.riftRollAt = now;
      if (rng() >= RIFT_CHANCE) return null;
    }
    var lvl = plv(s), info = hunterRankInfo(lvl), ri = HUNTER_RANKS.indexOf(info);
    var top = 0; GATES.forEach(function (g, i) { if (!g.region && lvl + 6 >= g.lvl[0]) top = i; });
    var gi = Math.floor(rng() * (top + 1)), el = EL_KEYS[Math.floor(rng() * EL_KEYS.length)];
    s.rift = { id: 'r' + now, name: RIFT_NAMES[Math.floor(rng() * RIFT_NAMES.length)] + ' Rift', gate: gi, el: el, lvl: lvl + 4, rank: tierName(lootTier(lvl + 4)), rankIdx: ri,
      start: now, end: now + RIFT_HOURS * 3600000, cleared: false, tries: 0, tier: lootTier(lvl + 4) };
    logMsg(s, 'A Rift Gate opened: ' + s.rift.name + ' (' + s.rift.rank + ' rank). It closes in ' + RIFT_HOURS + ' hours.');
    return s.rift;
  }
  function riftWave(r, w) {
    var g = GATES[r.gate], out = [];
    if (w === 2) {
      var bo = enemyUnit('Rift Warden ' + g.boss.split(' ').pop(), r.lvl + 2, true, 'b' + r.gate, r.el);
      bo.hp = bo.maxHp = Math.round(bo.maxHp * BOSS_TUNE.riftHp); bo.atk *= BOSS_TUNE.riftAtk; bo.elite = true;
      return [bo];
    }
    for (var i = 0; i < 2; i++) {
      var k = (i + w) % g.minions.length, e = enemyUnit('Rift ' + g.minions[k], r.lvl + w, false, 'm' + r.gate + '_' + k, r.el);
      e.hp = e.maxHp = Math.round(e.maxHp * BOSS_TUNE.riftHp); e.atk *= BOSS_TUNE.riftAtk; e.elite = true; out.push(e);
    }
    return out;
  }
  function startRift(s, now) {
    now = now || Date.now();
    var r = s.rift;
    if (!r || now >= r.end) return { error: 'There is no open Rift right now.' };
    if (r.cleared) return { error: 'You already sealed this Rift.' };
    var cost = riftEnergy(r);
    if (s.player.energy < cost) return { error: 'Not enough energy (' + cost + ' needed). Finish quests to earn more.' };
    s.player.energy -= cost; r.tries += 1;
    var b = newBattle(s, derived(s), { gate: r.gate, rift: true, title: r.name, waves: 3, enemies: riftWave(r, 0) });
    b.log.unshift('You step into the ' + r.name + '. The air is wrong here. Everything hits harder.');
    return { battle: b };
  }
  function finishRift(s, b) {
    var r = s.rift, p = s.player, ev = [];
    var rw = riftReward(r || { lvl: plv(s) });
    p.crystals += rw.cr; p.shards = (p.shards || 0) + rw.shards; p.potions += rw.potions;
    gainXp(s, rw.xp, ev);
    var roll = rng(), rar = roll < 0.08 ? 'legendary' : roll < 0.4 ? 'epic' : 'rare';
    var loot = makeItem(s, (r && r.tier) || lootTier(plv(s)), rar), kept = addItem(s, loot);
    if (r) r.cleared = true;
    tally(s, 'rifts');
    logMsg(s, 'Sealed ' + (r ? r.name : 'a Rift') + ': +' + rw.cr + ' crystals, +' + rw.shards + ' Forge Shards' + (kept ? ', found ' + loot.name : '') + '.');
    return { cr: rw.cr, xp: rw.xp, shards: rw.shards, potion: rw.potions, events: ev, item: kept ? loot : null, bagFull: !kept, rift: true, spirits: finishAllies(s, b) };
  }

  // ---------- Contracts (missions, reworked): a daily board of four jobs ----------
  var CONTRACT_TYPES = {
    hunt: { name: 'Hunt', icon: 'crossed-swords', cost: 4, foes: 2, waves: 2, hp: 0.8, atk: 0.85, pay: 1, desc: 'Clear two packs of {el} creatures.' },
    elite: { name: 'Elite Bounty', icon: 'trophy', cost: 6, foes: 1, waves: 1, hp: 2.6, atk: 1.25, pay: 1.8, elite: true, item: 0.35, desc: 'Bring down one dangerous {el} elite. It may drop gear.' },
    hold: { name: 'Hold the Line', icon: 'checked-shield', cost: 5, foes: 2, waves: 1, hp: 0.7, atk: 0.8, pay: 1.4, hold: 5, desc: 'Survive 5 turns while {el} creatures keep coming.' },
    swift: { name: 'Swift Strike', icon: 'stopwatch', cost: 4, foes: 2, waves: 1, hp: 0.7, atk: 0.8, pay: 1, swift: 4, desc: 'Win within 4 turns to earn double shards.' }
  };
  var CONTRACT_ORDER = ['hunt', 'elite', 'hold', 'swift'];
  function contractLevel(s) { return Math.max(1, plv(s)); }
  function contractBoard(s, now) {
    var day = dayKey(new Date(now || Date.now()));
    s.contracts = s.contracts || {};
    if (s.contracts.day !== day) s.contracts = { day: day, done: {} };
    var rnd = seedRand(day + '|contracts'), lvl = contractLevel(s), top = 0;
    GATES.forEach(function (g, i) { if (!g.region && lvl + 4 >= g.lvl[0]) top = i; });
    return CONTRACT_ORDER.map(function (t, i) {
      var T = CONTRACT_TYPES[t], gi = Math.floor(rnd() * (top + 1)), el = EL_KEYS[Math.floor(rnd() * EL_KEYS.length)];
      var g = GATES[gi], id = t + i;
      return { id: id, type: t, name: T.name + ': ' + g.name, icon: T.icon, el: el, gate: gi, cost: T.cost,
        desc: T.desc.replace('{el}', ELEMENTS[el].name.toLowerCase()), reward: contractReward(s, t), firstToday: !s.contracts.done[id] };
    });
  }
  function contractReward(s, t) {
    var L = contractLevel(s), T = CONTRACT_TYPES[t] || CONTRACT_TYPES.hunt;
    return { shards: Math.round((2 + Math.floor(L / 12)) * T.pay), cr: Math.round((3 + Math.floor(L / 8)) * T.pay), xp: Math.round((6 + Math.floor(L * 0.6)) * T.pay) };
  }
  function contractFoes(c, L, w) {
    var T = CONTRACT_TYPES[c.type], g = GATES[c.gate], out = [];
    for (var i = 0; i < T.foes; i++) {
      var k = (i + w) % g.minions.length;
      var e = enemyUnit((T.elite ? 'Elite ' : '') + g.minions[k], Math.max(1, L - 1 + i), false, 'm' + c.gate + '_' + k, c.el);
      e.hp = e.maxHp = Math.round(e.maxHp * T.hp * BOSS_TUNE.contractHp); e.atk *= T.atk * BOSS_TUNE.contractAtk; if (T.elite) { e.elite = true; e.boss = true; }
      out.push(e);
    }
    return out;
  }
  function startContract(s, id, now) {
    var c = contractBoard(s, now).filter(function (x) { return x.id === id; })[0];
    if (!c) return { error: 'No such contract.' };
    if (s.player.energy < c.cost) return { error: 'Not enough energy. Finish quests to earn more.' };
    s.player.energy -= c.cost;
    var T = CONTRACT_TYPES[c.type], L = contractLevel(s);
    var b = newBattle(s, derived(s), { gate: c.gate, contract: c, title: c.name, waves: T.waves, enemies: contractFoes(c, L, 0) });
    if (T.hold) b.hold = T.hold;
    if (T.swift) b.swift = T.swift;
    b.log.unshift('Contract: ' + c.name + '. ' + c.desc);
    return { battle: b };
  }
  function finishContract(s, b) {
    var c = b.contract, T = CONTRACT_TYPES[c.type], rw = contractReward(s, c.type), p = s.player, ev = [];
    var bonus = !s.contracts || !s.contracts.done || !s.contracts.done[c.id];
    var shards = rw.shards * (bonus ? 1.5 : 1) * (b.swift && b.turn <= b.swift ? 2 : 1);
    shards = Math.round(shards);
    p.shards = (p.shards || 0) + shards; p.crystals += rw.cr;
    gainXp(s, rw.xp, ev);
    if (s.contracts && s.contracts.done) s.contracts.done[c.id] = true;
    s.missionsDone = (s.missionsDone || 0) + 1;
    tally(s, 'contracts');
    var item = null, kept = false;
    if (T.item && rng() < T.item) { item = makeItem(s, lootTier(plv(s)), null); kept = addItem(s, item); }
    logMsg(s, 'Contract ' + c.name + ': +' + shards + ' Forge Shards, +' + rw.cr + ' crystals.');
    return { cr: rw.cr, xp: rw.xp, shards: shards, potion: 0, events: ev, item: kept ? item : null, mission: true, swiftDone: !!(b.swift && b.turn <= b.swift), firstBonus: bonus, spirits: finishAllies(s, b) };
  }

  // ---------- Haven: townsfolk with side quests ----------
  // goal types: kills, clears, trialWins, recruits, contracts, upgrades, bonds, evolves, quests, rifts, events (all counted from when you accept),
  // and level, spirits, streak, gate (absolute).
  var NPCS = [
    { id: 'maren', name: 'Maren Oake', title: 'Lantern Guild Captain', icon: 'warlock-hood', color: '#3fb8ff', lvl: 1,
      greet: 'Maren looks up from a map pinned with blue thread. "Every Gate we close buys this town another quiet night. I could use a hunter who finishes what they start."',
      quests: [
        { id: 'm1', title: 'Thin the Burrow', goal: { t: 'kills', n: 8 }, reward: { cr: 40, xp: 40, potions: 1 },
          ask: '"The burrow beasts are spilling into the drainage tunnels. Put down eight of them, anywhere you find them."', done: '"Eight. Good. The night crews will sleep easier."' },
        { id: 'm2', title: 'Proof of Nerve', goal: { t: 'clears', n: 2 }, reward: { cr: 70, xp: 70, shards: 4 },
          ask: '"Clearing one Gate can be luck. Clear two and I will believe it is you."', done: '"Two Gates sealed. You are on the Guild roster now, whether you like it or not."' },
        { id: 'm3', title: 'Rift Watch', goal: { t: 'rifts', n: 1 }, reward: { cr: 150, xp: 120, item: 'epic' },
          ask: '"Rifts are opening without warning, and they close just as fast. When one appears near you, go in and seal it."', done: '"You sealed a Rift. Most of my veterans would not have gone in."' },
        { id: 'm4', title: 'Lantern Bearer', goal: { t: 'clears', n: 15 }, reward: { cr: 400, xp: 300, item: 'legendary' },
          ask: '"Fifteen Gate clears. That is what the Guild asks of a Lantern Bearer. Bring the light back with you."', done: 'Maren pins a small silver lantern to your coat. "Welcome, Lantern Bearer."' }
      ] },
    { id: 'tobin', name: 'Old Tobin', title: 'Harbor Fisherman', icon: 'lucky-fisherman', color: '#5fd38a', lvl: 1,
      greet: 'Tobin is mending a net on an overturned crate. "Strength is a slow tide, kid. You do not see it rise. You just wake up one day and the boats are floating."',
      quests: [
        { id: 't1', title: 'Small Things', goal: { t: 'quests', n: 5 }, reward: { cr: 30, xp: 50 },
          ask: '"Finish five of your daily quests. Water, walking, reading, whatever the voice gave you. Then come tell me about it."', done: '"Five small things. That is how a net gets made. One knot at a time."' },
        { id: 't2', title: 'The Long Week', goal: { t: 'streak', n: 3 }, reward: { cr: 60, xp: 80, potions: 2 },
          ask: '"Three days in a row without dropping a single one. The tide does not skip days."', done: '"Three days. The tide is turning in your favor."' },
        { id: 't3', title: 'A Steady Hand', goal: { t: 'quests', n: 30 }, reward: { cr: 150, xp: 200, tonics: 3 },
          ask: '"Thirty more quests. No rush. I will be right here, same crate, same net."', done: '"Thirty. You know what I see? Someone who keeps going. That is rarer than any sword."' },
        { id: 't4', title: 'High Tide', goal: { t: 'streak', n: 14 }, reward: { cr: 350, xp: 400, item: 'epic' },
          ask: '"Two weeks without a miss. Do that, and I will give you the thing I pulled out of the harbor the night the Gates opened."', done: 'Tobin hands you something wrapped in oilcloth. "Found it in my net. Never felt right keeping it."' }
      ] },
    { id: 'kit', name: 'Kit Marrow', title: 'Mythos Scholar', icon: 'woman-elf-face', color: '#b07cff', lvl: 2,
      greet: 'Kit is surrounded by sketches of creatures that should not exist. "Mythos are not tools, you know. They choose. You just have to give them a reason."',
      quests: [
        { id: 'k1', title: 'A First Meeting', goal: { t: 'catches', n: 1 }, reward: { cr: 40, xp: 40, potions: 1 },
          ask: '"Catch a wild Mythos out on the map. Weaken it, throw a seal, and see if it decides you are worth following. Might."', done: '"You caught one! Did it fight the seal? Either way, it will remember you."' },
        { id: 'k2', title: 'The Gathering', goal: { t: 'recruits', n: 2 }, reward: { cr: 100, xp: 90, shards: 5 },
          ask: '"Bring two more Mythos into your company. I want to see how they act around someone new."', done: '"Two new companions. Look at them, they are already competing for your attention."' },
        { id: 'k3', title: 'Bonded', goal: { t: 'bonds', n: 6 }, reward: { cr: 120, xp: 120, tonics: 2 },
          ask: '"Spend time with your Mythos. Six bonding sessions. They fight harder for someone who knows them."', done: '"You can feel it now, right? That pull, when they are near."' },
        { id: 'k4', title: 'The Great Codex', goal: { t: 'spirits', n: 15 }, reward: { cr: 500, xp: 400, item: 'legendary' },
          ask: '"Fifteen Mythos. Get me to fifteen and my codex will finally be worth publishing."', done: '"Fifteen! The Academy is going to lose its mind. Here, you earned this."' }
      ] },
    { id: 'dorran', name: 'Dorran Vey', title: 'Smith of the Lower Docks', icon: 'dwarf-king', color: '#ff9a4a', lvl: 3,
      greet: 'The forge roars behind Dorran. He does not stop hammering. "If you are here to talk, talk loud. If you are here to work, grab a contract."',
      quests: [
        { id: 'd1', title: 'Honest Work', goal: { t: 'contracts', n: 3 }, reward: { cr: 50, xp: 50, shards: 6 },
          ask: '"Finish three contracts off the board. They pay in shards, and shards are what I need."', done: '"Three. You work like a smith. That is a compliment."' },
        { id: 'd2', title: 'Sharper Steel', goal: { t: 'upgrades', n: 3 }, reward: { cr: 80, xp: 70, shards: 8 },
          ask: '"Bring your gear to the anvil. Three upgrades. I want to see how it takes the heat."', done: '"Good steel. It hums when you swing it now."' },
        { id: 'd3', title: 'Bounty Board', goal: { t: 'contracts', n: 12 }, reward: { cr: 160, xp: 150, item: 'epic' },
          ask: '"Twelve more contracts. The docks are crawling with things that need killing."', done: '"Twelve. Here, I made this from the scrap you brought in."' },
        { id: 'd4', title: 'Masterwork', goal: { t: 'upgrades', n: 15 }, reward: { cr: 300, xp: 300, shards: 30 },
          ask: '"Fifteen upgrades. Push your gear as far as it will go. Then push it again."', done: 'Dorran finally puts the hammer down. "Now that is a hunter\'s kit."' }
      ] },
    { id: 'ilsabet', name: 'Sister Ilsabet', title: 'Keeper of the Harbor Chapel', icon: 'sun-priest', color: '#fff1a6', lvl: 5,
      greet: 'Candles flicker in the rebuilt chapel. Ilsabet smiles without looking up from her ledger. "The Pale Abbot kept this place once. I intend to keep it better."',
      quests: [
        { id: 'i1', title: 'Quiet Mind', goal: { t: 'events', n: 1 }, reward: { cr: 40, xp: 60, tonics: 1 },
          ask: '"When the System offers you one of its little challenges, take it. A walk, a page, a breath. Finish one."', done: '"Did it help? It usually does."' },
        { id: 'i2', title: 'The Bells Again', goal: { t: 'gate', n: 2 }, reward: { cr: 120, xp: 120, potions: 3 },
          ask: '"The Glass Catacombs still ring at night. Clear them, so the dead can finally rest."', done: '"The bells stopped. Thank you. I mean that."' },
        { id: 'i3', title: 'Renewal', goal: { t: 'evolves', n: 1 }, reward: { cr: 150, xp: 150, shards: 8 },
          ask: '"Help one of your Mythos become what it is meant to be. Lead it until it evolves."', done: '"Change is frightening, even for Mythos. It trusted you through it."' },
        { id: 'i4', title: 'A Lantern in the Dark', goal: { t: 'level', n: 30 }, reward: { cr: 400, xp: 0, item: 'legendary' },
          ask: '"Reach level thirty. Whatever waits in the deeper Gates, you will need to be ready for it."', done: '"You have grown so much. Go carefully. The deeper Gates do not forgive."' }
      ] },
    { id: 'rook', name: 'Rook', title: 'Courier in Black', icon: 'cowled', color: '#ff4a6a', lvl: 12,
      greet: 'A figure in a black coat leans against the wall of an alley that was not there yesterday. "You are the one the Archivist talks about. I deliver things. Sometimes the things are you."',
      quests: [
        { id: 'r1', title: 'Through the Crack', goal: { t: 'rifts', n: 2 }, reward: { cr: 150, xp: 150, shards: 10 },
          ask: '"Rifts are cracks. Something on the other side is pushing. Seal two and tell me what you saw."', done: '"Wardens, every time? Interesting. Someone is guarding those doors."' },
        { id: 'r2', title: 'Hunter of Hunters', goal: { t: 'kills', n: 60 }, reward: { cr: 220, xp: 220, item: 'epic' },
          ask: '"Sixty kills. Gates, Rifts, contracts, I do not care where. I need to know you can keep swinging."', done: '"Sixty. You did not even slow down."' },
        { id: 'r3', title: 'Legend Hunter', goal: { t: 'legends', n: 1 }, reward: { cr: 600, xp: 500, item: 'legendary' },
          ask: '"There are Mythos older than the Gates. Track one down. The rumors start in the harbor, and they never lead anywhere easy."', done: 'Rook is quiet for a long time. "So the old ones are choosing sides now. Good. Make sure they chose right."' }
      ] }
  ];
  var ABS_GOALS = { level: 1, spirits: 1, streak: 1, gate: 1 };
  function goalValue(s, t, gate) {
    if (t === 'level') return s.player.level;
    if (t === 'spirits') return Object.keys(s.allies).filter(function (k) { return s.allies[k]; }).length;
    if (t === 'streak') return Math.max(s.player.streak || 0, s.player.bestStreak || 0);
    if (t === 'gate') { var g = GATES[gate]; return g && s.player.firstClears[g.key || g.rank] ? 1 : 0; }
    return tallyGet(s, t);
  }
  function npcState(s, id) { s.npc = s.npc || {}; return s.npc[id] || (s.npc[id] = { i: 0, on: false, start: 0 }); }
  // v3.5: once a townsperson's story quests are done, they hand out one random daily quest.
  var DAILY_T = {
    kills: { n: [6, 12], w: 1, title: 'Night Cull', ask: 'Put down {n} creatures today, anywhere you find them.' },
    clears: { n: [1, 2], w: 1.4, title: 'Gate Patrol', ask: 'Clear {n} Gate{s} today.' },
    contracts: { n: [1, 2], w: 1.1, title: 'Odd Jobs', ask: 'Finish {n} contract{s} today.' },
    quests: { n: [2, 4], w: 1.2, title: 'Keep Your Word', ask: 'Finish {n} of your own daily quests today. Real life counts.' },
    bonds: { n: [1, 2], w: 0.9, title: 'Kindred Time', ask: 'Bond with your Mythos {n} time{s} today.' },
    upgrades: { n: [1, 1], w: 1, title: 'Sharpen Up', ask: 'Upgrade a piece of gear {n} time today.' },
    hardClears: { n: [1, 1], w: 2, lvl: 10, title: 'No Easy Doors', ask: 'Clear {n} Gate on Hard today.' }
  };
  var DAILY_NPC = {
    maren: { t: ['kills', 'clears', 'hardClears'], bonus: 'item', line: '"The Guild never sleeps, and neither do the Gates."', done: '"Good work. Same time tomorrow."' },
    tobin: { t: ['quests', 'kills', 'bonds'], bonus: 'potions', line: '"Small things, done every day. That is how the tide turns."', done: '"See? Floating already."' },
    kit: { t: ['bonds', 'clears', 'quests'], bonus: 'tonics', line: '"I have a theory, and you are going to help me test it."', done: '"Fascinating. Write that down. No, I will write it down."' },
    dorran: { t: ['upgrades', 'contracts', 'clears'], bonus: 'shards', line: '"Work is work. Here is today\'s."', done: '"Hm. Not bad. Take these."' },
    ilsabet: { t: ['quests', 'bonds', 'clears'], bonus: 'potions', line: '"Every candle lit is a promise kept. Keep one for me today."', done: '"Thank you. The chapel is brighter for it."' },
    rook: { t: ['kills', 'hardClears', 'contracts'], bonus: 'crystals', line: '"I have a delivery. You are the delivery."', done: '"Delivered. Pleasure doing business."' }
  };
  function npcDaily(s, n, st) {
    var dk = dayKey(), D = DAILY_NPC[n.id] || DAILY_NPC.maren;
    if (!st.daily || st.daily.day !== dk) {
      var opts = D.t.filter(function (k) { return !DAILY_T[k].lvl || plv(s) >= DAILY_T[k].lvl; });
      var k = opts[Math.floor(rng() * opts.length)], T = DAILY_T[k];
      st.daily = { day: dk, t: k, n: randInt(T.n[0], T.n[1]), on: false, start: 0, claimed: false };
    }
    var dd = st.daily, T2 = DAILY_T[dd.t], L = plv(s);
    var r = { cr: Math.round((24 + L * 3) * T2.w), xp: Math.round((20 + L * 3.2) * T2.w) };
    if (D.bonus === 'potions') r.potions = 1;
    else if (D.bonus === 'tonics') r.tonics = 1;
    else if (D.bonus === 'shards') r.shards = 3 + Math.floor(L / 15);
    else if (D.bonus === 'crystals') r.cr = Math.round(r.cr * 1.5);
    else if (D.bonus === 'item' && rng() < 0.35) r.item = 'rare';
    if (dd.item === undefined) dd.item = r.item || null; else r.item = dd.item;
    var q = { id: 'daily-' + n.id, daily: true, title: T2.title, goal: { t: dd.t, n: dd.n }, reward: r,
      ask: D.line + ' ' + T2.ask.replace('{n}', dd.n).replace('{s}', dd.n === 1 ? '' : 's'), done: D.done };
    return q;
  }
  function npcQuest(s, id) {
    var n = NPCS.filter(function (x) { return x.id === id; })[0]; if (!n) return null;
    var st = npcState(s, id), q = n.quests[st.i];
    if (!q && plv(s) >= n.lvl) {
      var dq = npcDaily(s, n, st), dst = st.daily;
      if (dst.claimed) return { npc: n, st: dst, q: null, finished: true, daily: true, dailyDone: true, next: dayEnd() };
      var dnow = goalValue(s, dq.goal.t), dhave = dst.on ? dnow - dst.start : 0;
      return { npc: n, st: dst, q: dq, daily: true, have: Math.min(dq.goal.n, dhave), need: dq.goal.n, ready: dst.on && dhave >= dq.goal.n, locked: false };
    }
    if (!q) return { npc: n, st: st, q: null, finished: true };
    var g = q.goal, abs = ABS_GOALS[g.t], now = goalValue(s, g.t, g.n);
    var need = g.t === 'gate' ? 1 : g.n, have = abs ? (g.t === 'gate' ? now : now) : (st.on ? now - st.start : 0);
    return { npc: n, st: st, q: q, have: Math.min(need, have), need: need, ready: st.on && have >= need, locked: plv(s) < n.lvl };
  }
  function acceptNpc(s, id) {
    var x = npcQuest(s, id); if (!x || !x.q || x.st.on || x.locked) return false;
    x.st.on = true; x.st.start = ABS_GOALS[x.q.goal.t] ? 0 : goalValue(s, x.q.goal.t);
    logMsg(s, 'Side quest accepted: ' + x.q.title + ' (' + x.npc.name + ').');
    return true;
  }
  function claimNpc(s, id) {
    var x = npcQuest(s, id); if (!x || !x.ready) return null;
    var r = x.q.reward, p = s.player, ev = [], out = { cr: r.cr || 0, xp: r.xp || 0, shards: r.shards || 0, potions: r.potions || 0, tonics: r.tonics || 0, item: null };
    p.crystals += out.cr; p.shards = (p.shards || 0) + out.shards; p.potions += out.potions; p.tonics = (p.tonics || 0) + out.tonics;
    if (r.item) { var it = makeItem(s, lootTier(plv(s)), r.item); if (addItem(s, it)) out.item = it; }
    if (out.xp) gainXp(s, out.xp, ev);
    if (x.daily) { x.st.claimed = true; x.st.on = false; tally(s, 'townDailies'); }
    else { x.st.i += 1; x.st.on = false; x.st.start = 0; }
    tally(s, 'sideQuests');
    logMsg(s, 'Side quest complete: ' + x.q.title + '.');
    out.events = ev; out.title = x.q.title; out.done = x.q.done; out.npc = x.npc.name;
    return out;
  }
  function havenReady(s) { return NPCS.filter(function (n) { var x = npcQuest(s, n.id); return x && x.ready; }).length; }

  // ---------- v3.5: wandering visitors ----------
  // Now and then someone passes through Veyl Harbor for the day. Each visitor has one thing to offer.
  var VISITORS = [
    { id: 'vessa', name: 'Vessa the Peddler', title: 'Wandering Merchant', kind: 'shop', color: '#ffb347', minLvl: 2,
      greet: 'A cart piled with crates rattles into the square. "Bargains for hunters, today only. Tomorrow I am three towns away."',
      scene: [['*', 'A painted cart creaks to a stop. Bells on its awning chime.'], ['n', 'Ah, a hunter. You have the look of someone who spends crystals faster than they earn them.'], ['h', 'Is that a sales pitch?'], ['n', 'It is a compliment. Come, look. Everything is cheaper than the harbor shops, and nothing is cursed. Mostly.']] },
    { id: 'garrick', name: 'Garrick Ashblade', title: 'Wandering Duelist', kind: 'duel', color: '#ff6a4a', minLvl: 3,
      greet: 'A scarred swordsman sits on the fountain edge, polishing a blade. "They say the System picked you. Show me why."',
      scene: [['*', 'A man with a burned sleeve and a long blade waits by the fountain.'], ['n', 'I walk from town to town and cross blades with whoever the town is proudest of.'], ['h', 'And today that is me.'], ['n', 'Today that is you. One duel. Win, and I will leave you something worth having.']] },
    { id: 'oriel', name: 'Madame Oriel', title: 'Traveling Fortune Teller', kind: 'fortune', color: '#c79bff', minLvl: 2,
      greet: 'A tent of violet silk has appeared overnight. Inside, three cards lie face down. "Pick one. Fate pays out, eventually."',
      scene: [['*', 'Candle smoke curls through a tent that was not here yesterday.'], ['n', 'Sit, sit. The cards have been waiting for you since before you woke.'], ['h', 'That is unsettling.'], ['n', 'That is the job. Three cards. Choose one, and take what it gives you.']] },
    { id: 'pip', name: 'Pip', title: 'Lost Harbor Kid', kind: 'errand', color: '#7fe8ff', minLvl: 1,
      greet: 'A small kid tugs at your coat. "I got turned around. Can you help? My ma says hunters always keep their promises."',
      scene: [['*', 'Someone small is tugging at your sleeve.'], ['n', 'Are you a real hunter? Ma says real hunters always do what they say they will.'], ['h', 'I try to.'], ['n', 'Then promise you\'ll finish your chores today, and I\'ll find my own way home. Deal?']] }
  ];
  var VISITOR_CHANCE = 0.45;
  function visitorDef(id) { return VISITORS.filter(function (v) { return v.id === id; })[0]; }
  function rollVisitor(s, now) {
    now = now || Date.now();
    var dk = dayKey(new Date(now));
    if (s.visitor && s.visitor.day !== dk) { if (!s.visitor.done) logMsg(s, visitorDef(s.visitor.id).name + ' moved on.'); s.visitor = null; }
    if (s.visitorDay === dk) return null;
    s.visitorDay = dk;
    if (rng() >= VISITOR_CHANCE) return null;
    var pool = VISITORS.filter(function (v) { return v.id !== s.visitorLast && plv(s) >= v.minLvl; });
    if (!pool.length) return null;
    var v = pool[Math.floor(rng() * pool.length)];
    var L = plv(s), vs = { id: v.id, day: dk, end: dayEnd(new Date(now)), done: false, met: false };
    if (v.kind === 'shop') {
      var it = makeItem(s, lootTier(L), rng() < 0.3 ? 'epic' : 'rare');
      vs.deals = [
        { k: 'potions', n: 3, price: Math.round(POTION_PRICE * shopMult(L) * 3 * 0.6), bought: false },
        { k: 'tonics', n: 2, price: Math.round(TONIC_PRICE * shopMult(L) * 2 * 0.6), bought: false },
        { k: 'item', item: it, price: Math.round(itemPrice(it) * 0.7), bought: false }
      ];
    } else if (v.kind === 'errand') { vs.need = L < 10 ? 2 : 3; vs.start = tallyGet(s, 'quests'); }
    else if (v.kind === 'fortune') { vs.cards = [0, 1, 2].map(function () { return Math.floor(rng() * 5); }); }
    s.visitor = vs; s.visitorLast = v.id;
    logMsg(s, v.name + ' arrived in Veyl Harbor for the day.');
    return vs;
  }
  function visitorInfo(s, now) {
    var vs = s.visitor; now = now || Date.now();
    if (!vs || now >= vs.end) return null;
    var v = visitorDef(vs.id); if (!v) return null;
    var out = { v: v, st: vs, left: vs.end - now };
    if (v.kind === 'errand') { out.have = Math.min(vs.need, tallyGet(s, 'quests') - vs.start); out.ready = !vs.done && out.have >= vs.need; }
    return out;
  }
  function visitorBuy(s, i) {
    var x = visitorInfo(s); if (!x || x.v.kind !== 'shop') return { error: 'The peddler has gone.' };
    var dl = x.st.deals[i]; if (!dl || dl.bought) return { error: 'Already sold.' };
    var p = s.player; if (p.crystals < dl.price) return { error: 'Not enough crystals.' };
    if (dl.k === 'item' && !addItem(s, dl.item)) return { error: 'Your bag is full.' };
    p.crystals -= dl.price; dl.bought = true;
    if (dl.k === 'potions') p.potions += dl.n;
    if (dl.k === 'tonics') p.tonics = (p.tonics || 0) + dl.n;
    if (x.st.deals.every(function (z) { return z.bought; })) x.st.done = true;
    logMsg(s, 'Bought from Vessa: ' + (dl.k === 'item' ? dl.item.name : dl.n + ' ' + dl.k) + '.');
    return { ok: true, deal: dl };
  }
  var FORTUNES = [
    { name: 'The Hoard', text: 'Crystals spill from the card.' }, { name: 'The Teacher', text: 'Knowledge floods in.' },
    { name: 'The Anvil', text: 'Forge Shards clink into your palm.' }, { name: 'The Healer', text: 'Warm light settles into a few small bottles.' },
    { name: 'The Crown', text: 'Something glitters in the folds of the tent.' }
  ];
  function visitorFortune(s, i) {
    var x = visitorInfo(s); if (!x || x.v.kind !== 'fortune' || x.st.done) return null;
    var f = x.st.cards[i] === undefined ? 0 : x.st.cards[i], L = plv(s), p = s.player, ev = [];
    var out = { card: FORTUNES[f].name, text: FORTUNES[f].text, cr: 0, xp: 0, shards: 0, potions: 0, tonics: 0, item: null };
    if (f === 0) out.cr = 60 + L * 8;
    if (f === 1) out.xp = 50 + L * 7;
    if (f === 2) out.shards = 6 + Math.floor(L / 6);
    if (f === 3) { out.potions = 2; out.tonics = 1; }
    if (f === 4) { var it = makeItem(s, lootTier(L), rng() < 0.15 ? 'legendary' : 'epic'); if (addItem(s, it)) out.item = it; else out.cr = 80 + L * 8; }
    p.crystals += out.cr; p.shards = (p.shards || 0) + out.shards; p.potions += out.potions; p.tonics = (p.tonics || 0) + out.tonics;
    if (out.xp) gainXp(s, out.xp, ev);
    out.events = ev; x.st.done = true; x.st.pick = i;
    logMsg(s, 'Madame Oriel turned over ' + out.card + '.');
    return out;
  }
  function visitorErrand(s) {
    var x = visitorInfo(s); if (!x || x.v.kind !== 'errand' || !x.ready) return null;
    var L = plv(s), p = s.player, ev = [], out = { cr: 40 + L * 5, xp: 40 + L * 5, potions: 1 };
    p.crystals += out.cr; p.potions += 1; gainXp(s, out.xp, ev);
    out.events = ev; x.st.done = true;
    logMsg(s, 'Pip found the way home.');
    return out;
  }
  function startVisitorDuel(s) {
    var x = visitorInfo(s); if (!x || x.v.kind !== 'duel' || x.st.done) return { error: 'Garrick has moved on.' };
    var L = plv(s), el = EL_KEYS[Math.floor(rng() * EL_KEYS.length)];
    var e = enemyUnit('Garrick Ashblade', L + 2, true, 'v:garrick', el);
    var GT = BOSS_TUNE.garrick; e.hp = e.maxHp = Math.round(e.maxHp * (GT.hp0 + L * GT.hpL)); e.atk *= GT.atk0 + L * GT.atkL; e.def *= 1.2;
    var b = newBattle(s, derived(s), { gate: highestGateIdx(s), waves: 1, enemies: [e], title: 'Duel: Garrick Ashblade', visitor: 'garrick' });
    b.log.unshift('Garrick draws his blade. "No tricks. Just steel."');
    return { battle: b };
  }
  function highestGateIdx(s) { var gi = 0; GATES.forEach(function (g, i) { if (!g.region && plv(s) >= g.rec) gi = i; }); return gi; }
  function finishDuel(s, b) {
    var x = s.visitor, L = plv(s), p = s.player, ev = [];
    var it = makeItem(s, lootTier(L), 'epic'), kept = addItem(s, it);
    var r = { cr: 80 + L * 6, xp: 70 + L * 6, item: kept ? it : null, events: ev, spirits: finishAllies(s, b), duel: true };
    p.crystals += r.cr; gainXp(s, r.xp, ev);
    if (x) x.done = true;
    tally(s, 'duels');
    logMsg(s, 'Beat Garrick Ashblade in a duel.');
    return r;
  }

  // ---------- combat ----------
  function enemyUnit(name, lvl, boss, sprite, el) {
    // v7.7: Gate foes are real Mythos (gatefoes.js); people who lead Gates stay people
    var mf = hooks.mythFoe ? hooks.mythFoe(name, lvl, boss, sprite) : null;
    if (mf) { name = mf.name; sprite = mf.sprite; }
    var gf = TUNE.gf0 + TUNE.gf1 * lvl + TUNE.gfL * Math.max(0, lvl - 50) + TUNE.gfM * Math.max(0, Math.min(1, (lvl - 45) / 20)); // v5.6: foes grow a little faster than linear; v7.5: and faster again past old Lv 50, for the long climb to 250
    var hp = Math.round((TUNE.eh0 + TUNE.eh1 * lvl) * gf * (boss ? TUNE.bossHp : 1));
    return {
      name: name, lvl: lvl, boss: !!boss, hp: hp, maxHp: hp, sprite: sprite,
      atk: (TUNE.ea0 + TUNE.ea1 * lvl) * gf * (boss ? TUNE.bossAtk : 1), def: 2 + 1.2 * lvl,
      weak: 0, burn: 0, burnDmg: 0, poison: 0, poisonDmg: 0, shock: 0, el: mf && allyDef(mf.id) ? allyDef(mf.id).el : el || '', res: {},
      spirit: mf ? mf.id : undefined, alpha: mf && mf.alpha ? true : undefined, alphaOf: mf && mf.kind && mf.kind !== mf.name && mf.name.indexOf(mf.kind) < 0 ? mf.kind : undefined, mythFoe: mf ? true : undefined
    };
  }

  // v3.5 Hard mode: unlocked by a normal clear. Tougher, higher-level foes (all elemental), richer rewards.
  var HARD = { lvl: 4, hp: 1.6, atk: 1.35, def: 1.25, cost: 1.5, cr: 2.2, xp: 1.8, potion: 0.7 };
  function hardUnit(u, gi) {
    gi = Math.min(9, gi || 0);
    u.hp = u.maxHp = Math.round(u.maxHp * (HARD.hp + 0.22 * gi)); u.atk *= HARD.atk + 0.16 * gi; u.def *= HARD.def; u.elite = true; return u;
  }
  function hardUnlocked(s, gi) { var g = GATES[gi]; return !!(g && s.player.firstClears[g.key || g.rank]); }
  function hardCost(g) { return Math.ceil(g.cost * HARD.cost); }
  // v4.9: Gates in the far lands hit harder than their level alone says
  var LAND_SCALE = [null, { hp: 1.2, atk: 1.1 }, { hp: 1.4, atk: 1.2 }];
  // v7.8.1: Gate foes hit a little harder from the middle levels on, so an at-level Gate run costs about half your HP
  // (sims: typical gear for the region, a party of four, packs, an elite, a rest camp and the boss)
  var GATE_TUNE = [[1, 1, 1], [12, 1, 1], [24, 1.1, 1.25], [60, 1.25, 1.45], [90, 1.5, 1.6], [150, 1.9, 1.8], [200, 2.1, 1.9], [250, 2.1, 1.9]];
  var GATE_ADJ = { 9: 0.88, 10: 0.94, 11: 0.92, 12: 0.93, 13: 0.86, 14: 0.88, 15: 0.93, 17: 0.9, 21: 0.94 }; // a few Gates whose foes ran harder than the Gate after them
  function gateTuneAt(L) { var T = GATE_TUNE; if (L <= T[0][0]) return T[0]; for (var i = 1; i < T.length; i++) if (L <= T[i][0]) { var a = T[i - 1], b = T[i], f = (L - a[0]) / (b[0] - a[0]); return [L, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; } return T[T.length - 1]; }
  function landUnit(u, g) { var k = g && g.land && LAND_SCALE[g.land]; if (k) { u.hp = u.maxHp = Math.round(u.maxHp * k.hp); u.atk *= k.atk; } var t = gateTuneAt(showLv(u.lvl)), ad = g ? GATE_ADJ[GATES.indexOf(g)] || 1 : 1; u.hp = u.maxHp = Math.round(u.maxHp * t[1] * ad); u.atk *= t[2] * ad; return u; }
  function makeWave(g, w, hard) {
    var lo = g.lvl[0], hi = g.lvl[1], up = hard ? HARD.lvl + Math.round(hi * 0.06) : 0;
    var gi = GATES.indexOf(g);
    if (w === 2) { var bu = landUnit(enemyUnit(g.boss, hi + up, true, 'b' + gi, g.el), g); return [hard ? hardUnit(bu, gi) : bu]; }
    var out = [];
    for (var i = 0; i < 2; i++) {
      var lv = clamp(randInt(lo, lo + Math.ceil((hi - lo) * (w + 1) / 3)), lo, hi) + up;
      var k = (i + w) % g.minions.length;
      var mu = landUnit(enemyUnit(g.minions[k], lv, false, 'm' + gi + '_' + k, (w === 0 && i === 1 && !hard) ? '' : g.el), g);
      out.push(hard ? hardUnit(mu, gi) : mu);
    }
    return out;
  }

  function startBattle(s, gateIdx, hard) {
    var g = GATES[gateIdx];
    if (!g) return { error: 'No such gate.' };
    if (hard && !hardUnlocked(s, gateIdx)) return { error: 'Clear this Gate once to unlock Hard mode.' };
    var cost = hard ? hardCost(g) : g.cost;
    if (s.player.energy < cost) return { error: 'Not enough energy. Finish quests to earn more.' };
    s.player.energy -= cost;
    var d = derived(s);
    var b = newBattle(s, d, { gate: gateIdx, waves: 3, enemies: makeWave(g, 0, hard), hard: !!hard, title: hard ? g.name + ' (Hard)' : '' });
    b.log.unshift(hard ? 'You step through the ' + tierName(g.rank) + ' Gate on Hard: ' + g.name + '. Everything here hits harder.' : 'You step through the ' + tierName(g.rank) + ' Gate: ' + g.name + '.');
    logMsg(s, 'Entered ' + tierName(g.rank) + ' Gate: ' + g.name + '.');
    return { battle: b };
  }
  function newBattle(s, d, o) {
    var b = {
      gate: o.gate || 0, wave: 0, waves: o.waves || 3, turn: 1, over: false, won: false,
      hp: d.maxHp, mp: d.maxMp, d: d, st: {}, surge: 0,
      buffs: { dodge: false, critNext: false, domain: 0, guard: false },
      enemies: o.enemies, allies: [], called: [], fx: [], log: [], potionsUsed: 0, crystalsSpent: 0
    };
    if (o.title) b.title = o.title;
    ['trial', 'rift', 'contract', 'hard', 'visitor', 'wild'].forEach(function (k) { if (o[k]) b[k] = o[k]; });
    if (o.rift && s.rift) b.riftData = JSON.parse(JSON.stringify(s.rift));
    if (o.noGap) b.noGap = true;
    if (o.allyFrac) b.allyFrac = o.allyFrac;
    prepFoes(s, b);
    kindredCall(s, b, d);
    return b;
  }
  // v3.0: enemies show what they will do next (attack, heavy blow, element strike or guard).
  function rollIntent(e) {
    var r = rng(), hasSt = !!(e.el && ELEMENTS[e.el] && ELEMENTS[e.el].status);
    if (e.boss && e.phase === 2) e.intent = r < 0.24 ? 'heavy' : r < 0.42 ? 'sweep' : (r < 0.52 && hasSt) ? 'status' : (r < 0.6 && (e.rallies || 0) < (e.lvl >= 20 ? 3 : 1)) ? 'rally' : r < 0.66 ? 'guard' : 'atk';
    else if (e.boss) e.intent = r < 0.3 ? 'heavy' : (r < 0.45 && hasSt) ? 'status' : r < 0.55 ? 'guard' : 'atk';
    else e.intent = (r < 0.14 && hasSt) ? 'status' : r < 0.24 ? 'guard' : 'atk';
    if (e.sig) { e.sigN = (e.sigN || 0) + 1; if (e.sigN % 3 === 0) e.intent = 'heavy'; } // v8.0: a rival Binder's lead uses its signature move every third turn
  }
  var SURGE_MAX = 100;
  // v7.6: team finishers. With a full Surge and a Mythos on the field at bond 5 or more, you can strike together.
  // mult is your share (like a skill), ally is the Mythos' share of its own attack. Bond past 5 adds 4% a step.
  var FINISH_BOND = 5;
  var FINISHERS = {
    fire: { name: 'Twin Inferno', mult: 2.6, ally: 2.2, aoe: true, magic: true, burn: 60, desc: 'A storm of fire over every foe that leaves them burning.' },
    water: { name: 'Tidal Requiem', mult: 2.4, ally: 2.0, aoe: true, magic: true, heal: 25, desc: 'A great wave hits every foe and heals you and your Mythos.' },
    earth: { name: 'Worldbreaker', mult: 4.2, ally: 3.6, ignoreDef: true, stun: 70, crush: true, desc: 'One crushing blow through any armor that can stun.' },
    storm: { name: 'Thunder Duet', mult: 1.1, ally: 0.9, hits: 4, aoe: true, shock: true, stun: 25, desc: 'Four lightning strikes on every foe.' },
    frost: { name: 'Absolute Waltz', mult: 2.3, ally: 2.0, aoe: true, magic: true, stun: 50, shield: 20, desc: 'Ice over the whole field: may freeze every foe, and shields you.' },
    light: { name: 'Dawn Covenant', mult: 2.2, ally: 1.8, aoe: true, magic: true, heal: 20, buff: 30, cleanse: true, desc: 'Light strikes every foe, heals, clears ailments and raises your attack.' },
    shadow: { name: 'Eclipse Pact', mult: 4.6, ally: 3.8, ignoreDef: true, crit: true, life: 35, desc: 'A sure critical strike from the dark that heals you.' }
  };
  function finisherAlly(s, b, idx) {
    var al = living(b.allies).filter(function (a) { return (a.bond || 0) >= FINISH_BOND && a.el; });
    if (idx != null && b.allies[idx] && al.indexOf(b.allies[idx]) >= 0) return b.allies[idx];
    return al.sort(function (x, y) { return (y.bond || 0) - (x.bond || 0); })[0] || null;
  }

  // Kindred Call (Beastcaller route): your strongest spirits answer at the start, for free.
  // v3.1: spirit party. Party spirits start every battle at your side, free. Slots open as you level (kept through prestige).
  var PARTY_UNLOCK = [1, 8, 18, 30, 45];
  var STARTERS = ['cinderpup', 'frostfang', 'sparkmouse', 'dawnhare', 'werewolf'];
  function ensureParty(s) {
    if (!s.party || typeof s.party !== 'object') {
      // older saves: start the party with your strongest spirits
      s.party = { ids: [], best: plv(s) };
      s.party.ids = Object.keys(s.allies || {}).filter(function (id) { return s.allies[id] && allyDef(id); })
        .sort(function (x, y) { return (s.allies[y].lvl || 1) - (s.allies[x].lvl || 1); }).slice(0, partySlotsRaw(s.party.best));
    }
    s.party.best = Math.max(s.party.best || 1, plv(s));
    var seen = {};
    s.party.ids = (Array.isArray(s.party.ids) ? s.party.ids : []).filter(function (id) {
      if (seen[id] || !allyDef(id) || !s.allies[id]) return false; seen[id] = true; return true;
    }).slice(0, partySlotsRaw(s.party.best));
    return s.party;
  }
  function partySlotsRaw(best) { return PARTY_UNLOCK.filter(function (l) { return best >= l; }).length; }
  function partySlots(s) { return partySlotsRaw(ensureParty(s).best); }
  function nextPartyUnlock(s) { var n = partySlots(s); return n < PARTY_UNLOCK.length ? PARTY_UNLOCK[n] : 0; }
  function setPartySlot(s, idx, id) {
    var P = ensureParty(s), n = partySlots(s);
    if (idx < 0 || idx >= n) return { ok: false, why: 'That slot is still locked.' };
    if (id && !s.allies[id]) return { ok: false, why: 'You have not bound that Mythos.' };
    var ids = P.ids.slice();
    if (id) { var at = ids.indexOf(id); if (at >= 0) ids.splice(at, 1); }
    if (id) { if (idx >= ids.length) ids.push(id); else ids.splice(idx, 0, id); if (ids.length > n) ids.length = n; }
    else if (idx < ids.length) ids.splice(idx, 1);
    if (!ids.length) return { ok: false, why: 'Keep at least one Mythos in your party.' };
    P.ids = ids;
    return { ok: true };
  }
  function chooseStarter(s, id) {
    if (STARTERS.indexOf(id) < 0 || !allyDef(id)) return { ok: false, why: 'Pick one of the five starters.' };
    if (!s.needStarter) return { ok: false, why: 'You already have a starter.' };
    s.allies[id] = { lvl: 1, xp: 0, battles: 0, kills: 0 };
    ensureAlly(s.allies[id]);
    ensureParty(s).ids = [id];
    s.needStarter = false; s.starter = id;
    logMsg(s, allyDef(id).name + ' chose you back. Your first Mythos is at your side.');
    return { ok: true };
  }
  // v5.6: only Mythos in your party can fight, and at most two stand on your side at once.
  var FIELD_MAX = 2, COMMAND_GAP = 5;
  function inParty(s, id) { return ensureParty(s).ids.indexOf(id) >= 0; }
  function maxActive(s, d) { return FIELD_MAX; }
  // v5.6: foes far above your level hit harder and take longer to bring down (3 levels of grace).
  var GAP = { grace: 3, hp: 0.16, atk: 0.14, def: 1 }; // v7.5: steeper again for the late climb // v7.3: a little steeper, so being far below a Gate stays dangerous late on
  function gapOf(s, e) { return Math.max(0, (e.lvl || 1) - plv(s) - GAP.grace); }
  function gapScale(s, b, e) {
    if (e._gap !== undefined || b.noGap) return e;
    var g = gapOf(s, e); e._gap = g;
    if (g > 0) { e.hp = e.maxHp = Math.round(e.maxHp * (1 + GAP.hp * g)); e.atk *= 1 + GAP.atk * g; e.def += GAP.def * g; }
    return e;
  }
  function prepFoes(s, b) {
    b.enemies.forEach(function (e) { gapScale(s, b, e); rollIntent(e); });
    var top = 0; b.enemies.forEach(function (e) { top = Math.max(top, e._gap || 0); });
    if (top >= 4 && !b.gapWarned) { b.gapWarned = true; b.log.push('These foes are far above your level. They hit much harder and take far more to bring down.'); }
  }
  function deployParty(s, b) {
    ensureParty(s).ids.forEach(function (id) {
      if (b.called.indexOf(id) >= 0 || living(b.allies).length >= FIELD_MAX) return;
      if (b.allyFrac && b.allyFrac[id] === 0) return; // fallen earlier in this Gate run
      var au = allyUnit(s, id); au.party = true;
      if (b.allyFrac && b.allyFrac[id] != null) au.hp = Math.max(1, Math.round(au.maxHp * b.allyFrac[id]));
      b.allies.push(au); b.called.push(id); addBondBuff(b, au);
    });
    if (b.allies.length) b.log.push('Your party takes the field: ' + b.allies.map(function (a) { return a.name; }).join(', ') + '.');
  }
  function kindredCall(s, b, d) {
    deployParty(s, b);
    if (d.freeCall > 0) b.freeSwap = d.freeCall; // v5.6: Kindred Call now brings in a benched party Mythos for free
    return;
    var room = maxActive(s, d) - b.allies.length;
    var lead = Object.keys(s.allies).filter(function (id) { return allyDef(id) && s.allies[id] && b.called.indexOf(id) < 0; }).sort(function (x, y) {
      var ax = ensureAlly(s.allies[x]), ay = ensureAlly(s.allies[y]);
      return (ay.lvl - ax.lvl) || (allyDef(y).unlock - allyDef(x).unlock);
    }).slice(0, Math.max(0, Math.min(d.freeCall, room)));
    lead.forEach(function (id) {
      var au = allyUnit(s, id); b.allies.push(au); b.called.push(id); addBondBuff(b, au);
      b.log.push('Kindred Call: ' + au.name + ' answers without being asked.');
    });
  }
  function addBondBuff(b, au) {
    var bb = bondBuff(au.id, au.bond);
    if (bb) { b.buffs.list = b.buffs.list || []; b.buffs.list.push(bb); }
  }
  function dropBondBuff(b, au) { if (b.buffs.list) b.buffs.list = b.buffs.list.filter(function (x) { return x.bond !== au.id; }); }
  function dmgCalc(atk, def) { return Math.max(1, Math.round(atk * 100 / (100 + def) * rand(0.9, 1.1))); }

  function living(arr) { return arr.filter(function (u) { return u.hp > 0; }); }

  function buffSum(b, k) {
    var t = 0; (b.buffs.list || []).forEach(function (x) { t += x[k] || 0; }); return t;
  }
  var TIMING_PERFECT = 1.1;
  // v7.5: Break bar. Hits on an enemy's weakness fill it fast, crits add a little, other hits a sliver. Full: the enemy is
  // stunned for its next turn and takes 50% more damage until the end of the following one. Bosses fill slower.
  var BREAK = { weak: 24, crit: 6, hit: 2, bossMul: 0.6, dmg: 1.5, turns: 2 };
  function breakFill(em, crit, boss) { return ((em >= 1.3 ? BREAK.weak : BREAK.hit) + (crit ? BREAK.crit : 0)) * (boss ? BREAK.bossMul : 1); }
  function breakHit(b, t, em, crit) {
    if (!t || t.hp <= 0 || t.broken > 0 || t.noBreak) return false;
    t.brk = (t.brk || 0) + breakFill(em, crit, t.boss) * (t.brkMul || 1);
    if (t.brk < 100) return false;
    t.brk = 0; t.broken = BREAK.turns; t.stun = Math.max(t.stun || 0, 1); t.guarding = false;
    b.breaks = (b.breaks || 0) + 1;
    if (b.fx) b.fx.push({ k: 'break', tgt: eid(b, t), name: t.name });
    if (b.log) b.log.push(t.name + ' is BROKEN! It loses its next turn and takes extra damage.');
    return true;
  }
  function brokenMul(t) { return t && t.broken > 0 ? BREAK.dmg : 1; }
  function playerHit(b, target, mult, ignoreDef, forceCrit, magic, critBonus) {
    var d = b.d;
    var crit = forceCrit || rng() * 100 < d.crit + buffSum(b, 'crit') + (critBonus || 0);
    var base = (b.tmNow || 1) * (magic ? (d.atk * 0.5 + d.mag * 1.4) * mult : (mult > 1 ? d.atk + d.mag * 0.6 : d.atk) * mult);
    if (b.buffs.domain > 0) base *= 1.5;
    base *= Math.max(0.2, 1 + buffSum(b, 'atk') / 100);
    var em = elemMult(b.atkEl, target) * (target.shock > 0 ? 1.25 : 1) * (target.crush > 0 ? 1.2 : 1);
    if (b.st && b.st.soak > 0) base *= 0.7;
    var dmg = Math.max(1, Math.round(dmgCalc(base, ignoreDef ? 0 : target.def) * em));
    if (crit) dmg = Math.round(dmg * (1.8 + (d.critDmg || 0) / 100));
    if (target.guarding) dmg = Math.max(1, Math.round(dmg * 0.5));
    dmg = Math.round(dmg * brokenMul(target));
    target.hp = Math.max(0, target.hp - dmg);
    breakHit(b, target, em, crit);
    var heal = 0;
    if (d.lifesteal) { heal = Math.round(dmg * d.lifesteal / 100); b.hp = Math.min(d.maxHp, b.hp + heal); }
    var stn = null;
    if (b.atkEl && target.hp > 0 && rng() < 0.2) stn = applyEnemyStatus(target, b.atkEl, d.atk);
    if (stn && b.log) b.log.push(target.name + ' is ' + STATUS_PAST[stn] + '!');
    var eff = em >= 1.3 ? 'weak' : em <= 0.8 ? 'resist' : '';
    return { dmg: dmg, crit: crit, heal: heal, eff: eff, st: stn };
  }

  var STATUS_PAST = { burn: 'burning', poison: 'poisoned', freeze: 'frozen', shock: 'shocked', soak: 'soaked', crush: 'crushed' };
  /** Puts an element's status on an enemy. Returns the status name, or null. */
  function applyEnemyStatus(e, el, power) {
    var st = ELEMENTS[el] && ELEMENTS[el].status;
    if (!st || e.hp <= 0 || e.el === el) return null;
    if (st === 'burn') { e.burn = 3; e.burnDmg = Math.max(1, Math.round(power * 0.25)); }
    else if (st === 'poison') { e.poison = 4; e.poisonDmg = Math.max(1, Math.round(power * 0.2)); }
    else if (st === 'freeze') { if (e.boss && rng() < 0.5) return null; e.stun = 1; }
    else if (st === 'shock') e.shock = 2;
    else if (st === 'soak') e.weak = Math.max(e.weak || 0, 2);
    else if (st === 'crush') { e.crush = 2; e.guarding = false; }
    return st;
  }
  /** Puts a status on the player. */
  function applyPlayerStatus(b, st) {
    var d = b.d;
    b.st = b.st || {};
    if (st === 'burn') { b.st.burn = 3; b.st.burnDmg = Math.max(1, Math.round(d.maxHp * 0.05)); }
    else if (st === 'poison') { b.st.poison = 4; b.st.poisonDmg = Math.max(1, Math.round(d.maxHp * 0.04)); }
    else if (st === 'freeze') b.st.freeze = 1;
    else if (st === 'shock') b.st.shock = 2;
    else if (st === 'soak') b.st.soak = 2;
    else if (st === 'crush') b.st.crush = 2;
  }
  function playerStatuses(b) { var o = []; ['freeze', 'poison', 'burn', 'shock', 'soak', 'crush'].forEach(function (k) { if (b.st && b.st[k] > 0) o.push(k); }); return o; }
  function cleanseOne(b) {
    var l = playerStatuses(b); if (!l.length) return null;
    b.st[l[0]] = 0; return l[0];
  }

  /** Runs a class skill's effect (hits, buffs, heals, shields). */
  function runClassSkill(s, b, sk, target, fx, msgs) {
    var e = sk.eff, d = b.d, wt = 'cls';
    b.atkEl = sk.el || d.wEl || '';
    if (e.mult) {
      var targets = e.aoe ? living(b.enemies) : [target];
      var forced = b.buffs.critNext; b.buffs.critNext = false;
      var hitsA = [];
      targets.forEach(function (t) {
        for (var h = 0; h < (e.hits || 1); h++) {
          if (t.hp <= 0) break;
          var r = playerHit(b, t, e.mult, e.ignoreDef, forced && h === 0, e.magic, e.crit);
          var extra = '';
          if (e.lifesteal) { var hl = Math.round(r.dmg * e.lifesteal / 100); b.hp = Math.min(d.maxHp, b.hp + hl); extra = ' You heal ' + hl + '.'; }
          if (e.burn && t.hp > 0) { t.burn = 3; t.burnDmg = Math.max(1, Math.round(d.atk * e.burn / 100)); }
          var stunned = false;
          if (e.stun && t.hp > 0 && rng() * 100 < e.stun) { t.stun = 1; stunned = true; }
          if (e.aoe) hitsA.push({ tgt: eid(b, t), dmg: r.dmg, hp: t.hp, crit: r.crit, eff: r.eff, st: r.st });
          else fx({ k: 'atk', src: 'P', tgt: eid(b, t), dmg: r.dmg, crit: r.crit, hp: t.hp, kind: 'cls', color: sk.color, php: b.hp, eff: r.eff, st: r.st, el: b.atkEl });
          msgs.push(sk.name + ' hits ' + t.name + ' for ' + r.dmg + (r.crit ? ' (CRITICAL)' : '') + '.' + extra + (stunned ? ' ' + t.name + ' is stunned!' : ''));
        }
      });
      if (e.aoe) fx({ k: 'aoe', src: 'P', hits: hitsA, kind: 'cls', color: sk.color, php: b.hp });
    }
    if (e.heal) {
      var amt = Math.round(d.maxHp * e.heal / 100); b.hp = Math.min(d.maxHp, b.hp + amt);
      fx({ k: 'heal', tgt: 'P', amt: amt, hp: b.hp, mp: b.mp }); msgs.push('You recover ' + amt + ' HP.');
    }
    if (e.shield) {
      b.shield = (b.shield || 0) + Math.round(d.maxHp * e.shield / 100);
      fx({ k: 'buff', tgt: 'P', kind: 'guard', mp: b.mp }); msgs.push('A barrier absorbs the next ' + b.shield + ' damage.');
    }
    if (e.weak) { living(b.enemies).forEach(function (x) { x.weak = Math.max(x.weak || 0, e.weak + 1); }); fx({ k: 'buff', tgt: 'E', kind: 'dread' }); msgs.push('The enemies are weakened.'); }
    if (e.turns && (e.atk && !e.mult || e.def || e.dodge || e.allyAtk || (e.crit && !e.mult))) {
      b.buffs.list = b.buffs.list || [];
      b.buffs.list.push({ name: sk.name, atk: e.mult ? 0 : (e.atk || 0), def: e.def || 0, dodge: e.dodge || 0, crit: e.mult ? 0 : (e.crit || 0), allyAtk: e.allyAtk || 0, turns: e.turns + 1 });
      fx({ k: 'buff', tgt: 'P', kind: e.allyAtk ? 'domain' : 'cast', mp: b.mp });
      msgs.push(sk.name + ' takes hold for ' + e.turns + ' turns.');
    }
  }

  function eid(b, e) { return 'E' + b.enemies.indexOf(e); }
  function aid(b, a) { return 'A' + b.allies.indexOf(a); }
  function snapEnemies(b) {
    return b.enemies.map(function (e) { return { name: e.name, lvl: e.lvl, boss: e.boss, hp: e.hp, maxHp: e.maxHp, sprite: e.sprite, el: e.el }; });
  }

  // ---------- v3.5: tactical auto battle ----------
  /** Picks the most useful move for the hero this turn by weighing every option against this fight:
   * enemy elements and resistances, who is about to hit hard, who is guarding or stunned, kills,
   * AoE value, statuses, how long the fight will last and how much MP to keep for healing.
   * o: { cls: class skills, skills: bool, potions: bool, call: bool }. Returns an action plus a short reason. */
  function autoPlan(s, b, o) {
    o = o || {};
    if (b.noPotion && o.potions) { var o2 = {}; Object.keys(o).forEach(function (k) { o2[k] = o[k]; }); o2.potions = false; o = o2; }
    var d = b.d, p = s.player, foes = living(b.enemies), allies = living(b.allies);
    if (!foes.length) return { type: 'attack', target: 0, why: '' };
    var cls = (o.cls || []).filter(function (k) { return k.mp <= b.mp; });
    var bs = function (k) { return buffSum(b, k); };
    var critP = function (bonus) { return b.buffs.critNext ? 1 : Math.min(1, (d.crit + bs('crit') + (bonus || 0)) / 100); };
    var critX = 0.8 + (d.critDmg || 0) / 100;
    function hitDmg(t, mult, ignoreDef, magic, el, critB) {
      var base = magic ? (d.atk * 0.5 + d.mag * 1.4) * mult : (mult > 1 ? d.atk + d.mag * 0.6 : d.atk) * mult;
      if (b.buffs.domain > 0) base *= 1.5;
      if (b.st && b.st.soak > 0) base *= 0.7;
      base *= Math.max(0.2, 1 + bs('atk') / 100);
      var dm = base * 100 / (100 + (ignoreDef ? 0 : t.def)) * elemMult(el, t) * (t.shock > 0 ? 1.25 : 1) * (t.crush > 0 ? 1.2 : 1) * brokenMul(t);
      dm *= 1 + critP(critB) * critX;
      if (t.guarding) dm *= 0.5;
      return dm;
    }
    var allyWard = 0; allies.forEach(function (a) { allyWard = Math.max(allyWard, a.ward || 0); });
    var tauntMiss = 1; allies.forEach(function (a) { tauntMiss *= 1 - (a.taunt || 0); });
    function incoming(e) {
      if (e.hp <= 0 || e.stun > 0 || e.intent === 'guard' || e.intent === 'rally') return 0;
      var a = e.atk * (e.weak > 0 ? 0.7 : 1) * (e.intent === 'heavy' ? 1.7 : e.intent === 'status' ? 0.85 : e.intent === 'sweep' ? 0.75 / Math.max(0.3, tauntMiss) : 1);
      var dm = a * 100 / (100 + d.def) * Math.min(1.5, Math.max(0.25, 1 - bs('def') / 100));
      var pres = e.el ? Math.min(80, (d.res[e.el] || 0) + bs('res')) : 0;
      dm *= (1 - pres / 100) * (b.st && b.st.shock > 0 ? 1.25 : 1) * (b.st && b.st.crush > 0 ? 1.2 : 1) * (1 - allyWard);
      return dm * tauntMiss;
    }
    var inc = 0, worst = null, worstInc = 0;
    foes.forEach(function (e) { var v = incoming(e); inc += v; if (v > worstInc) { worstInc = v; worst = e; } });
    var dodge = Math.min(0.6, (d.dodge + bs('dodge')) / 100);
    inc = inc * (1 - dodge) - (b.shield || 0);
    if (b.buffs.dodge && worst) inc -= worstInc * 0.8;
    var dot = ((b.st && b.st.burn > 0) ? (b.st.burnDmg || 0) : 0) + ((b.st && b.st.poison > 0) ? (b.st.poisonDmg || 0) : 0);
    inc = Math.max(0, inc) + dot;
    var hp = b.hp, maxHp = d.maxHp, hpF = hp / maxHp;
    var lethal = inc >= hp * 0.92, danger = inc / Math.max(1, hp);
    // how long this fight will run with plain attacks plus the spirits already out
    var avgDef = foes.reduce(function (a, e) { return a + e.def; }, 0) / foes.length;
    var allyDps = allies.reduce(function (a, u) {
      var em = foes.reduce(function (m, e) { return m + elemMult(u.el, e); }, 0) / foes.length;
      return a + u.atk * 100 / (100 + avgDef) * em * (u.aoe ? Math.max(1, foes.length * (u.aoeMult || 0.75)) : 1) * (u.hits || 1) * (u.hitMult || 1);
    }, 0);
    var bestBasic = 0; foes.forEach(function (e) { bestBasic = Math.max(bestBasic, hitDmg(e, 1, false, false, d.wEl || '', 0)); });
    var wavesLeft = Math.max(0, (b.waves || 1) - (b.wave || 0) - 1);
    var foeHp = foes.reduce(function (a, e) { return a + e.hp; }, 0);
    var turnsLeft = foeHp * (1 + wavesLeft * 0.9) / Math.max(1, bestBasic + allyDps);
    var healSk = cls.filter(function (k) { return k.eff.heal; }).sort(function (x, y) { return y.eff.heal - x.eff.heal; })[0];
    var has = function (id) { var k = SKILLS.filter(function (x) { return x.id === id; })[0]; return o.skills && k && plv(s) >= k.lvl && b.mp >= k.mp; };
    var EL = function (el) { return ELEMENTS[el] ? ELEMENTS[el].name : ''; };

    // 1) offensive options, scored as damage done this turn (+ kills, stuns, burns), minus what the MP is worth
    var mpWorth = bestBasic * 0.035 * Math.min(1, turnsLeft / 4) * (healSk && hpF < 0.6 ? 2 : 1);
    var opts = [];
    function addOpt(kind, id, mult, extra) {
      extra = extra || {};
      var el = extra.el !== undefined ? extra.el : (d.wEl || '');
      var targets = extra.aoe ? foes : foes;
      targets.forEach(function (t) {
        var hit = extra.aoe ? foes : [t], v = 0, kills = 0, note = '';
        hit.forEach(function (x) {
          var dm = hitDmg(x, mult, extra.ignoreDef, extra.magic, el, extra.crit) * (extra.hits || 1);
          v += Math.min(dm, x.hp);
          if (dm >= x.hp) { kills++; v += incoming(x) * 1.6 + x.maxHp * 0.08; }
          else {
            if (extra.stun) v += incoming(x) * Math.min(1, extra.stun / 100) * (x.intent === 'heavy' ? 1.4 : 1);
            if (extra.burn) v += d.atk * extra.burn / 100 * 3 * 0.8;
            if (extra.life) v += Math.min(maxHp - hp, dm * extra.life / 100) * (hpF < 0.6 ? 1 : 0.3);
          }
          if (elemMult(el, x) >= 1.3) note = EL(el) + ' hits ' + x.name + '\'s weakness';
          if (dm < x.hp && !(x.broken > 0)) { // progress on the Break bar is worth the turn it takes away, and the extra damage after
            var fill = breakFill(elemMult(el, x), critP(extra.crit) > 0.5, x.boss) * (x.brkMul || 1) * (extra.hits || 1);
            v += Math.min(1, fill / 100) * (incoming(x) + bestBasic * 0.4);
            if ((x.brk || 0) + fill >= 100) { v += incoming(x) * 0.8 + bestBasic * 0.5; note = 'breaks ' + x.name; }
          }
          if (x.broken > 0 && dm < x.hp) note = note || x.name + ' is broken, so big hits land harder';
        });
        if (!extra.aoe && t.boss) v *= 1.05;
        if (!extra.aoe && worst === t && t.intent === 'heavy') v *= 1.1;
        var sc = v - (extra.mp || 0) * mpWorth;
        opts.push({ type: kind, skill: id, target: b.enemies.indexOf(t), score: sc, kills: kills, aoe: !!extra.aoe, mp: extra.mp || 0,
          why: kills ? (kills > 1 ? 'finishes ' + kills + ' enemies' : 'finishes ' + t.name) : note ? note : extra.aoe ? 'hits all ' + foes.length + ' enemies' : extra.why || '' });
        if (extra.aoe) return;
      });
    }
    addOpt('attack', null, 1, { why: 'saves MP' });
    if (o.skills) {
      if (has('fang')) addOpt('skill', 'fang', 1.8, { mp: 10 });
      if (has('rend')) addOpt('skill', 'rend', 3.2, { mp: 30, ignoreDef: true, el: 'shadow', why: 'ignores armor' });
      cls.filter(function (k) { return k.eff.mult; }).forEach(function (k) {
        var e = k.eff;
        addOpt('skill', k.id, e.mult, { mp: k.mp, hits: e.hits, aoe: e.aoe, ignoreDef: e.ignoreDef, magic: e.magic, crit: e.crit, stun: e.stun, burn: e.burn, life: e.lifesteal, el: k.el || d.wEl || '' });
        if (e.allyAtk || e.atk) { var last = opts[opts.length - 1]; last.score += (bestBasic + allyDps) * (e.allyAtk || 0) / 100 * Math.min(e.turns || 0, turnsLeft); }
      });
      if ((b.surge || 0) >= SURGE_MAX) {
        var sEl = (hooks.classEl && hooks.classEl(s)) || d.wEl || 'light';
        addOpt('surge', null, 2.4, { aoe: true, ignoreDef: true, el: sEl, why: 'Surge is full' });
        var so = opts[opts.length - 1]; if (b.st && playerStatuses(b).length) so.score += maxHp * 0.06;
        var fa0 = finisherAlly(s, b);
        if (fa0) {
          var F0 = FINISHERS[fa0.el] || FINISHERS.light, bm0 = 1 + 0.04 * Math.max(0, (fa0.bond || 0) - FINISH_BOND);
          addOpt('finisher', null, F0.mult * bm0, { aoe: F0.aoe, ignoreDef: F0.ignoreDef, magic: F0.magic, hits: F0.hits, stun: F0.stun, burn: F0.burn, el: fa0.el, crit: F0.crit ? 100 : 0, why: 'team finisher with ' + fa0.name });
          var fo = opts[opts.length - 1]; fo.ally = b.allies.indexOf(fa0);
          fo.score += foes.reduce(function (m, e) { return m + Math.min(e.hp, fa0.atk * F0.ally * bm0 * 100 / (100 + (F0.ignoreDef ? 0 : e.def)) * elemMult(fa0.el, e)); }, 0) * (F0.aoe ? 1 : 1 / Math.max(1, foes.length)) * (F0.hits || 1);
          if (F0.heal) fo.score += Math.min(maxHp - hp, maxHp * F0.heal / 100);
        }
      }
    }
    opts.sort(function (x, y) { return y.score - x.score; });
    var best = opts[0];
    var wipe = opts.filter(function (x) { return x.kills >= foes.length; }).sort(function (x, y) { return x.mp - y.mp; })[0];
    if (wipe) return finish(wipe, foes.length > 1 ? 'clears the wave' : 'finishes ' + foes[0].name);

    // 2) staying alive comes first when the next enemy turn could drop you
    var killsWorst = worst && opts.filter(function (x) { return x.target === b.enemies.indexOf(worst) && x.kills > 0; }).sort(function (x, y) { return x.mp - y.mp; })[0];
    var safeAfterKill = killsWorst && (inc - worstInc * (1 - dodge)) < hp * 0.6;
    if ((lethal || (hpF < 0.32 && danger > 0.12)) && !safeAfterKill) {
      if (healSk && (maxHp * healSk.eff.heal / 100 > inc * 0.6 || hpF < 0.25)) return { type: 'skill', skill: healSk.id, target: best.target, why: 'heals before a big hit' };
      if (o.potions && p.potions > 0) return { type: 'potion', why: lethal ? 'the next hit could knock you out' : 'HP is low' };
      if (has('step') && worst && worstInc > inc * 0.5) return { type: 'skill', skill: 'step', target: best.target, why: 'dodges ' + worst.name + '\'s heavy blow' };
      var shieldSk = cls.filter(function (k) { return k.eff.shield; })[0];
      if (shieldSk) return { type: 'skill', skill: shieldSk.id, target: best.target, why: 'blocks the next hit' };
      if (has('dread') && foes.filter(function (e) { return !(e.weak > 0); }).length >= 1 && foes.length > 1) return { type: 'skill', skill: 'dread', target: best.target, why: 'weakens every enemy' };
      if (lethal && !killsWorst) return { type: 'guard', why: 'braces for a hit it can\'t survive' };
    }
    if (safeAfterKill && (lethal || hpF < 0.32)) return finish(killsWorst, 'takes out ' + worst.name + ' before it strikes');
    if (o.potions && b.st && b.st.freeze > 0 && (p.tonics || 0) > 0) return { type: 'tonic', why: 'thaws you so you keep your turn' };
    if (o.potions && (p.tonics || 0) > 0 && dot * 3 > maxHp * 0.15 && hpF < 0.7) return { type: 'tonic', why: 'cures burn or poison' };
    if (o.potions && p.potions > 0 && hpF < 0.3 && turnsLeft > 1.5) return { type: 'potion', why: 'HP is low' };
    if (healSk && hpF < 0.45 && turnsLeft > 1.5) return { type: 'skill', skill: healSk.id, target: best.target, why: 'HP is low' };

    // 3) calling a spirit pays off over a longer fight: pick the one that fits this fight
    if (o.call && allies.length < maxActive(s, d) && turnsLeft >= 2.2) {
      var reserve = healSk && hpF < 0.7 ? healSk.mp : 0;
      var cands = ALLIES.filter(function (a) { return s.allies[a.id] && inParty(s, a.id) && b.called.indexOf(a.id) < 0 && !(b.allyFrac && b.allyFrac[a.id] === 0) && (b.freeSwap > 0 || a.call <= b.mp - reserve); });
      var stNow = b.st ? playerStatuses(b).length : 0;
      var scored = cands.map(function (a) {
        var u = allyUnit(s, a.id);
        var off = foes.reduce(function (m, e) { return m + elemMult(u.el, e); }, 0) / foes.length;
        var takes = foes.reduce(function (m, e) { return m + elemMult(e.el, u); }, 0) / foes.length;
        var dps = u.atk * 100 / (100 + avgDef) * off * (u.aoe ? Math.max(1, foes.length * (u.aoeMult || 0.75)) : 1) * (u.hits || 1) * (u.hitMult || 1) * (1 + (u.crit || 0) / 100 * 0.8);
        var span = Math.min(turnsLeft, 6);
        var v = dps * span;
        var why = off >= 1.3 ? EL(u.el) + ' beats ' + EL(foes[0].el) : u.aoe && foes.length > 1 ? 'hits every enemy' : '';
        if (danger > 0.15) { v += inc * (u.taunt || 0) * span * 0.8 / Math.max(0.6, takes); if (u.taunt >= 0.5 && !why) why = 'draws enemy attacks'; }
        if (u.ward) v += inc * u.ward * span;
        if (u.heal && hpF < 0.8) { v += maxHp * u.heal / 100 * span * 0.7; if (!why) why = 'heals you'; }
        if (u.cleanse && stNow) { v += maxHp * 0.08 * span; if (!why) why = 'clears your statuses'; }
        if (u.mpGift) v += u.mpGift * bestBasic * 0.03 * span;
        v *= Math.min(1.2, u.maxHp / Math.max(1, (inc / Math.max(1, tauntMiss)) * 2.5)) / Math.max(0.7, takes);
        return { a: a, u: u, v: v - a.call * mpWorth, why: why || 'adds steady damage' };
      }).sort(function (x, y) { return y.v - x.v; });
      var pick = scored[0];
      if (pick && !b.noSpirit && pick.v > best.score * 0.9) return { type: 'summon', ally: pick.a.id, why: pick.why };
    }

    // 4) buffs and debuffs that pay off over the next turns
    if (o.skills && turnsLeft >= 2.5) {
      var span3 = Math.min(3, turnsLeft - 1);
      if (has('domain') && b.buffs.domain === 0) {
        var dv = (best.score + allyDps) * 0.5 * span3 - 45 * mpWorth;
        if (dv > best.score) return { type: 'skill', skill: 'domain', target: best.target, why: 'boosts you and your Mythos for a long fight' };
      }
      if (has('dread') && danger > 0.14 && foes.filter(function (e) { return !(e.weak > 0); }).length) {
        var wv = inc * 0.3 * span3 * (hpF < 0.6 ? 1.6 : 1) - 18 * mpWorth;
        if (wv > best.score * 0.8) return { type: 'skill', skill: 'dread', target: best.target, why: 'enemies hit hard, so it weakens them' };
      }
      var active = (b.buffs.list || []).map(function (x) { return x.name; });
      var buffs = cls.filter(function (k) { return !k.eff.mult && !k.eff.heal && k.eff.turns && active.indexOf(k.name) < 0; }).map(function (k) {
        var e = k.eff, sp = Math.min(e.turns, turnsLeft - 1);
        var v = (bestBasic * (e.atk || 0) / 100 + (bestBasic + allyDps) * (e.allyAtk || 0) / 100 + bestBasic * (e.crit || 0) / 100 * critX) * sp +
          inc * ((e.def || 0) / 100 + (e.dodge || 0) / 100) * sp * (hpF < 0.7 ? 1.5 : 0.7) + (e.shield ? maxHp * e.shield / 100 * (danger > 0.1 ? 1 : 0.3) : 0);
        return { k: k, v: v - k.mp * mpWorth };
      }).sort(function (x, y) { return y.v - x.v; })[0];
      if (buffs && buffs.v > best.score) return { type: 'skill', skill: buffs.k.id, target: best.target, why: buffs.k.eff.def || buffs.k.eff.dodge ? 'toughens you up for a long fight' : 'powers up a long fight' };
    }
    return finish(best, best.why);
    function finish(x, why) { return { type: x.type, skill: x.skill, target: x.target, ally: x.ally, why: why || '' }; }
  }

  function act(s, b, action) {
    if (b.over) return b;
    if (hooks.spareSync) hooks.spareSync(s, b); // v7.6.1: keeps a catchable Mythos at 1 HP when it should be
    b.fx = [];
    var fx = function (o) { b.fx.push(o); };
    var d = b.d, foes = living(b.enemies), msgs = b.log;
    var target = b.enemies[action.target] && b.enemies[action.target].hp > 0 ? b.enemies[action.target] : foes[0];
    b.buffs.guard = false;
    var acted = true;
    // v7.5 timed strike: a perfect tap on Attack or a skill hits a little harder (auto battle never times)
    b.tmNow = action.timing === 'perfect' ? TIMING_PERFECT : 1;
    var wType = action.weapon || 'sword';
    b.st = b.st || {};
    b.atkEl = d.wEl || '';
    if (b.wild && hooks.spareSync) hooks.spareSync(s, b);
    if (b.st.freeze > 0 && action.type !== 'tonic') {
      b.st.freeze = 0;
      fx({ k: 'stunned', tgt: 'P' });
      msgs.push('You are frozen solid and lose your turn. (A Cleansing Tonic thaws you without losing it.)');
      action = { type: 'frozen' };
    }

    if (action.type === 'attack') {
      var hits = 1 + (rng() * 100 < d.double ? 1 : 0);
      var forced = b.buffs.critNext;
      for (var h = 0; h < hits; h++) {
        if (target.hp <= 0) target = living(b.enemies)[0];
        if (!target) break;
        var r = playerHit(b, target, 1, false, forced && h === 0);
        fx({ k: 'atk', src: 'P', tgt: eid(b, target), dmg: r.dmg, crit: r.crit, hp: target.hp, kind: 'slash', weapon: wType, php: b.hp, eff: r.eff, st: r.st, el: b.atkEl });
        msgs.push('You strike ' + target.name + ' for ' + r.dmg + (r.crit ? ' (CRITICAL)' : '') + (h > 0 ? ' with a second blow' : '') + '.');
      }
      if (forced) b.buffs.critNext = false;
    } else if (action.type === 'skill') {
      var sk = SKILLS.filter(function (k) { return k.id === action.skill; })[0] || (hooks.findSkill && hooks.findSkill(s, action.skill));
      if (sk && sk.cls) {
        if (b.mp < sk.mp) { msgs.push('Not enough MP.'); acted = false; }
        else { b.mp -= sk.mp; fx({ k: 'cast', src: 'P', name: sk.name, skill: sk.id, mp: b.mp, color: sk.color }); runClassSkill(s, b, sk, target, fx, msgs); }
      } else if (!sk || plv(s) < sk.lvl) { msgs.push('That skill is locked.'); acted = false; }
      else if (b.mp < sk.mp) { msgs.push('Not enough MP.'); acted = false; }
      else {
        b.mp -= sk.mp;
        fx({ k: 'cast', src: 'P', name: sk.name, skill: sk.id, mp: b.mp });
        if (sk.id === 'fang') {
          var r1 = playerHit(b, target, 1.8, false, b.buffs.critNext); b.buffs.critNext = false;
          fx({ k: 'atk', src: 'P', tgt: eid(b, target), dmg: r1.dmg, crit: r1.crit, hp: target.hp, kind: 'fang', weapon: wType, eff: r1.eff, st: r1.st, el: b.atkEl });
          msgs.push('Fang Strike hits ' + target.name + ' for ' + r1.dmg + (r1.crit ? ' (CRITICAL)' : '') + '.');
        } else if (sk.id === 'step') {
          b.buffs.dodge = true; b.buffs.critNext = true;
          fx({ k: 'buff', tgt: 'P', kind: 'step' });
          msgs.push('You vanish into a Phantom Step. The next attack will miss you.');
        } else if (sk.id === 'dread') {
          living(b.enemies).forEach(function (e) { e.weak = 3; });
          fx({ k: 'buff', tgt: 'E', kind: 'dread' });
          msgs.push('A Dread Aura washes over the enemies. Their attacks weaken.');
        } else if (sk.id === 'rend') {
          b.atkEl = 'shadow';
          var r2 = playerHit(b, target, 3.2, true, b.buffs.critNext); b.buffs.critNext = false;
          fx({ k: 'atk', src: 'P', tgt: eid(b, target), dmg: r2.dmg, crit: r2.crit, hp: target.hp, kind: 'rend', weapon: wType, eff: r2.eff, st: r2.st, el: 'shadow' });
          msgs.push('Abyssal Rend tears into ' + target.name + ' for ' + r2.dmg + (r2.crit ? ' (CRITICAL)' : '') + '.');
        } else if (sk.id === 'domain') {
          b.buffs.domain = 3;
          fx({ k: 'buff', tgt: 'P', kind: 'domain' });
          msgs.push('Your Sovereign Domain spreads. All allied damage +50%.');
        } else if (sk.eff) {
          runClassSkill(s, b, sk, target, fx, msgs);
        }
      }
    } else if (action.type === 'guard') {
      b.buffs.guard = true;
      b.mp = Math.min(d.maxMp, b.mp + d.mpRegen);
      fx({ k: 'buff', tgt: 'P', kind: 'guard', mp: b.mp });
      msgs.push('You brace yourself. Damage taken is halved this turn.');
    } else if (action.type === 'tonic') {
      if ((s.player.tonics || 0) <= 0) { msgs.push('No Cleansing Tonics left.'); acted = false; }
      else {
        s.player.tonics -= 1;
        var had = playerStatuses(b);
        b.st = {};
        fx({ k: 'cleanse', tgt: 'P', cured: had });
        msgs.push(had.length ? 'The tonic washes away: ' + had.map(function (k) { return STATUS[k].name; }).join(', ') + '.' : 'You drink a Cleansing Tonic. Nothing to cure.');
      }
    } else if (action.type === 'potion' && b.noPotion) {
      msgs.push('The Hollow Depth forbids it: potions turn to dust here.');
      acted = false;
    } else if (action.type === 'potion') {
      if (s.player.potions <= 0) { msgs.push('No potions left.'); acted = false; }
      else {
        s.player.potions -= 1; b.potionsUsed += 1;
        if (b.st.burn || b.st.poison) { b.st.burn = 0; b.st.poison = 0; msgs.push('The potion also cures burn and poison.'); }
        var heal = Math.round(d.maxHp * 0.45);
        b.hp = Math.min(d.maxHp, b.hp + heal);
        b.mp = Math.min(d.maxMp, b.mp + Math.round(d.maxMp * 0.25));
        fx({ k: 'heal', tgt: 'P', amt: heal, hp: b.hp, mp: b.mp });
        msgs.push('You drink a potion: +' + heal + ' HP.');
      }
    } else if (action.type === 'summon' && b.noSpirit) {
      msgs.push('The Hollow Depth forbids it: no Mythos can follow you here.');
      acted = false;
    } else if (action.type === 'summon') {
      var def = allyDef(action.ally);
      if (!def || !s.allies[action.ally]) { msgs.push('You have not bound that Mythos.'); acted = false; }
      else if (!inParty(s, action.ally)) { msgs.push('Only Mythos in your party can join a battle.'); acted = false; }
      else if (b.allyFrac && b.allyFrac[action.ally] === 0) { msgs.push('That Mythos is too hurt to fight until you rest.'); acted = false; }
      else if (b.called.indexOf(action.ally) >= 0) { msgs.push(allyForm(action.ally, ensureAlly(s.allies[action.ally]).lvl).name + ' was already called this battle.'); acted = false; }
      else if (living(b.allies).length >= maxActive(s, d)) { msgs.push('You can only hold ' + maxActive(s, d) + ' Mythos at once.'); acted = false; }
      else if (!(b.freeSwap > 0) && b.mp < def.call) { msgs.push('Not enough MP to call ' + allyForm(action.ally, ensureAlly(s.allies[action.ally]).lvl).name + '.'); acted = false; }
      else {
        var freeC = b.freeSwap > 0; if (freeC) b.freeSwap -= 1; else b.mp -= def.call;
        var au = allyUnit(s, action.ally);
        if (b.allyFrac && b.allyFrac[action.ally] != null) au.hp = Math.max(1, Math.round(au.maxHp * b.allyFrac[action.ally]));
        b.allies.push(au); b.called.push(action.ally); addBondBuff(b, au);
        fx({ k: 'summon', tgt: aid(b, au), ally: { id: au.id, key: au.key, form: au.form, name: au.name, hp: au.hp, maxHp: au.maxHp, color: au.color }, mp: b.mp });
        msgs.push('Rise, ' + au.name + '! ' + (freeC ? '(Kindred Call: free)' : '(-' + def.call + ' MP)') + (au.bond ? ' Bond ' + au.bond + ': ' + bondText(au.id, au.bond) + '.' : ''));
      }
    } else if (action.type === 'surge') {
      if ((b.surge || 0) < SURGE_MAX) { msgs.push('Your Surge is not full yet.'); acted = false; }
      else {
        b.surge = 0;
        var sEl = (hooks.classEl && hooks.classEl(s)) || d.wEl || 'light';
        b.atkEl = sEl;
        var sh = [];
        living(b.enemies).forEach(function (e) {
          e.guarding = false;
          var rs = playerHit(b, e, 2.4, true, false, true);
          sh.push({ tgt: eid(b, e), dmg: rs.dmg, hp: e.hp, crit: rs.crit, eff: rs.eff, st: rs.st });
        });
        var hadSt = playerStatuses(b); b.st = {};
        fx({ k: 'aoe', src: 'P', hits: sh, kind: sEl, surge: true, php: b.hp });
        msgs.push('ASCENDANT SURGE! Power floods out of you and strikes every enemy.' + (hadSt.length ? ' Your ailments burn away.' : ''));
      }
    } else if (action.type === 'finisher') {
      // v7.6: team finisher. Spends a full Surge with a Mythos you are closely bonded with; each element has its own.
      var fa = finisherAlly(s, b, action.ally);
      if ((b.surge || 0) < SURGE_MAX || !fa) { msgs.push('No team finisher is ready.'); acted = false; }
      else {
        b.surge = 0;
        var FN = FINISHERS[fa.el] || FINISHERS.light, bondM = 1 + 0.04 * Math.max(0, (fa.bond || 0) - FINISH_BOND);
        b.atkEl = fa.el || 'light';
        var ftg = FN.aoe ? living(b.enemies) : [b.enemies[action.target] && b.enemies[action.target].hp > 0 ? b.enemies[action.target] : living(b.enemies)[0]];
        var fh = [];
        ftg.forEach(function (e) {
          e.guarding = false;
          var tot = 0, cr = false, ef = '';
          for (var hh = 0; hh < (FN.hits || 1); hh++) {
            if (e.hp <= 0) break;
            var rf = playerHit(b, e, FN.mult * bondM, FN.ignoreDef, FN.crit && hh === 0, FN.magic);
            var ad = Math.max(1, Math.round(dmgCalc(fa.atk * FN.ally * bondM, FN.ignoreDef ? 0 : e.def) * elemMult(fa.el, e) * brokenMul(e) * (e.god ? 0.5 : 1)));
            e.hp = Math.max(0, e.hp - ad); tot += rf.dmg + ad; cr = cr || rf.crit; ef = rf.eff || ef;
          }
          if (e.hp > 0) {
            if (FN.stun && rng() * 100 < FN.stun) e.stun = Math.max(e.stun || 0, 1);
            if (FN.burn) { e.burn = 3; e.burnDmg = Math.max(1, Math.round(d.atk * FN.burn / 100)); }
            if (FN.weak) e.weak = Math.max(e.weak || 0, FN.weak + 1);
            if (FN.shock) e.shock = 2;
            if (FN.crush) { e.crush = 2; e.guarding = false; }
          }
          fh.push({ tgt: eid(b, e), dmg: tot, hp: e.hp, crit: cr, eff: ef });
        });
        if (FN.heal) { var fhl = Math.round(d.maxHp * FN.heal / 100); b.hp = Math.min(d.maxHp, b.hp + fhl); living(b.allies).forEach(function (x) { x.hp = Math.min(x.maxHp, x.hp + Math.round(x.maxHp * FN.heal / 100)); }); }
        if (FN.shield) b.shield = (b.shield || 0) + Math.round(d.maxHp * FN.shield / 100);
        if (FN.life) { var fl = Math.round(fh.reduce(function (m, x) { return m + x.dmg; }, 0) * FN.life / 100); b.hp = Math.min(d.maxHp, b.hp + fl); }
        if (FN.buff) { b.buffs.list = b.buffs.list || []; b.buffs.list.push({ name: FN.name, atk: FN.buff, def: 0, dodge: 0, crit: 0, allyAtk: FN.buff, turns: 4 }); }
        if (FN.cleanse) b.st = {};
        fx({ k: 'aoe', src: 'P', hits: fh, kind: fa.el || 'light', surge: true, finisher: FN.name, ally: aid(b, fa), php: b.hp });
        msgs.push('TEAM FINISHER: ' + FN.name + '! You and ' + fa.name + ' strike as one.');
      }
    } else if (action.type === 'order') {
      // v3.7: tell a spirit which ability to use on its next move. Takes no turn.
      var oa = b.allies[action.ally];
      if (!oa || oa.hp <= 0 || !hooks.orderOk || !hooks.orderOk(b, oa, action.ability)) { msgs.push('That Mythos can\'t use it right now.'); }
      else { b.orders = b.orders || {}; b.orders[oa.id] = action.ability; msgs.push(oa.name + ' gets ready to use its ability.'); }
      acted = false;
    } else if (action.type === 'catch') {
      // v3.6: throw a Binding Seal at a wild spirit (world.js decides the odds)
      var cr = hooks.catchAct ? hooks.catchAct(s, b, action, fx, msgs) : null;
      if (!cr) acted = false;
      else if (cr.caught && !cr.cont) return nextWave(s, b);
    } else if (action.type === 'flee' && b.sealed) {
      fx({ k: 'flee', ok: false });
      msgs.push('The Crimson Seal holds. There is no way out but through.');
      acted = false;
    } else if (action.type === 'flee') {
      var g = GATES[b.gate];
      var bossWave = b.wave === b.waves - 1 && !b.contract && b.droom == null;
      if (rng() < (bossWave ? 0.4 : 0.75)) {
        b.over = true; b.won = false; b.fled = true;
        finishAllies(s, b);
        fx({ k: 'flee', ok: true });
        msgs.push('You escape the ' + (b.title || g.name) + '.');
        logMsg(s, 'Fled from ' + (b.title || g.name) + '.');
        return b;
      }
      fx({ k: 'flee', ok: false });
      msgs.push('You fail to escape!');
    }
    if (!acted) return b;

    // allies act
    b.spStats = b.spStats || {};
    function spStat(a) { return b.spStats[a.id] || (b.spStats[a.id] = { hits: 0, kills: 0 }); }
    function allyStrike(a, e, base, foes) {
      var dm = Math.max(1, Math.round(dmgCalc(base, e.def) * elemMult(a.el, e) * (e.shock > 0 ? 1.25 : 1) * (e.crush > 0 ? 1.2 : 1)));
      var cr = rng() * 100 < a.crit;
      if (cr) dm = Math.round(dm * a.critMult);
      if (e.guarding) dm = Math.max(1, Math.round(dm * 0.5));
      dm = Math.round(dm * brokenMul(e));
      var was = e.hp;
      e.hp = Math.max(0, e.hp - dm);
      breakHit(b, e, elemMult(a.el, e), cr);
      var st = spStat(a); st.hits += 1; if (was > 0 && e.hp <= 0) st.kills += 1;
      if (a.burn && e.hp > 0) { e.burn = 3; e.burnDmg = Math.max(1, Math.round(a.atk * a.burnPct)); e.burnBy = a.id; }
      if (a.chill && e.hp > 0) e.weak = Math.max(e.weak || 0, 2);
      if (a.curse && e.hp > 0) e.weak = Math.max(e.weak || 0, 2);
      var stn = null;
      if (a.el && e.hp > 0 && rng() < a.stCh) { stn = applyEnemyStatus(e, a.el, a.atk); if (stn === 'burn') e.burnBy = a.id; if (stn === 'poison') e.poisonBy = a.id; }
      if (stn) msgs.push(e.name + ' is ' + STATUS_PAST[stn] + '!');
      var em = elemMult(a.el, e);
      return { dm: dm, cr: cr, eff: em >= 1.3 ? 'weak' : em <= 0.8 ? 'resist' : '', st: stn };
    }
    living(b.allies).forEach(function (a) {
      if (a.heal && b.hp < d.maxHp) {
        var ha = Math.min(d.maxHp - b.hp, Math.round(d.maxHp * a.heal / 100)); b.hp += ha;
        fx({ k: 'heal', tgt: 'P', amt: ha, hp: b.hp, mp: b.mp, src: aid(b, a) }); msgs.push(a.name + ' heals you for ' + ha + '.');
      }
      if (a.cleanse) { var cu = cleanseOne(b); if (cu) { fx({ k: 'cleanse', tgt: 'P', cured: [cu], src: aid(b, a) }); msgs.push(a.name + ' clears your ' + STATUS[cu].name + '.'); } }
      if (a.mpGift && b.mp < d.maxMp) { b.mp = Math.min(d.maxMp, b.mp + a.mpGift); fx({ k: 'regen', mp: b.mp }); msgs.push(a.name + ' gives you ' + a.mpGift + ' MP.'); }
      var foesNow = living(b.enemies); if (!foesNow.length) return;
      var mult = (b.buffs.domain > 0 ? 1.5 : 1) * (1 + buffSum(b, 'allyAtk') / 100);
      if (hooks.allyTick) hooks.allyTick(a);
      if (hooks.allyAbility && hooks.allyAbility(s, b, a, foesNow, fx, msgs, allyStrike, mult)) return; // v3.7 spirit abilities
      if (a.aoe) {
        var hitsA = [];
        foesNow.forEach(function (e) {
          var r = allyStrike(a, e, a.atk * a.aoeMult * mult);
          hitsA.push({ tgt: eid(b, e), dmg: r.dm, hp: e.hp, crit: r.cr, eff: r.eff, st: r.st });
        });
        fx({ k: 'aoe', src: aid(b, a), hits: hitsA, kind: a.el === 'fire' || !a.el ? 'fire' : a.el, form: a.form });
        msgs.push(a.name + ({ fire: ' engulfs every enemy in flame.', storm: ' strikes every enemy with lightning.', shadow: ' spreads a dark curse over every enemy.', frost: ' blasts every enemy with frost.', light: ' bathes every enemy in light.' }[a.el] || ' hits every enemy.'));
      } else {
        for (var hi = 0; hi < a.hits; hi++) {
          var alive2 = living(b.enemies); if (!alive2.length) break;
          var t = alive2.filter(function (e) { return e === target; })[0] || alive2[0];
          var r = allyStrike(a, t, a.atk * a.hitMult * mult);
          fx({ k: 'atk', src: aid(b, a), tgt: eid(b, t), dmg: r.dm, crit: r.cr, hp: t.hp, kind: a.id, form: a.form, eff: r.eff, st: r.st, el: a.el });
          msgs.push(a.name + ' hits ' + t.name + ' for ' + r.dm + (r.cr ? ' (CRITICAL)' : '') + '.');
        }
      }
    });

    // burns tick
    living(b.enemies).forEach(function (e) {
      if (e.burn > 0) {
        e.hp = Math.max(0, e.hp - e.burnDmg); e.burn -= 1;
        if (e.hp <= 0 && e.burnBy && b.spStats && b.spStats[e.burnBy]) b.spStats[e.burnBy].kills += 1;
      }
      if (e.hp > 0 && e.poison > 0) {
        e.hp = Math.max(0, e.hp - e.poisonDmg); e.poison -= 1;
        fx({ k: 'burn', tgt: eid(b, e), dmg: e.poisonDmg, hp: e.hp, kind: 'poison' });
        msgs.push(e.name + ' takes ' + e.poisonDmg + ' poison damage.');
        if (e.hp <= 0 && e.poisonBy && b.spStats && b.spStats[e.poisonBy]) b.spStats[e.poisonBy].kills += 1;
      }
      if (e.shock > 0) e.shock -= 1;
      if (e.crush > 0) { e.crush -= 1; e.guarding = false; }
      if (false) {
        fx({ k: 'burn', tgt: eid(b, e), dmg: e.burnDmg, hp: e.hp });
        msgs.push(e.name + ' burns for ' + e.burnDmg + '.');
      }
    });

    b.enemies.forEach(function (e) {
      if (e.hp <= 0 && !e.dead) { e.dead = true; tally(s, 'kills'); fx({ k: 'die', tgt: eid(b, e) }); msgs.push(e.name + ' falls.'); }
    });

    if (!living(b.enemies).length) return nextWave(s, b);

    b.tmNow = 1;
    // v7.5: bosses change at half health: new moves (a sweep over the whole field, a rally), harder hits, and the music steps up
    living(b.enemies).forEach(function (e) {
      if (!e.boss || e.phase || e.hp > e.maxHp * 0.5) return;
      e.phase = 2; e.atk *= e.lvl >= 20 ? 1.15 : 1.05; e.def *= 1.1; e.weak = 0; e.brk = 0;
      e.intent = 'sweep';
      fx({ k: 'phase', tgt: eid(b, e), name: e.name });
      msgs.push(e.name + ' changes! It grows fiercer and readies new moves.');
    });
    // enemies act
    living(b.enemies).forEach(function (e) {
      if (b.hp <= 0) return;
      var src = eid(b, e);
      e.guarding = false;
      if (e.broken > 0) e.broken -= 1;
      if (e.stun > 0) { e.stun -= 1; fx({ k: 'stunned', tgt: src }); msgs.push(e.name + ' is stunned and can\'t act.'); if (e.weak > 0) e.weak -= 1; return; }
      var intent = e.intent || 'atk';
      if (intent === 'guard') {
        e.guarding = true; rollIntent(e);
        fx({ k: 'eguard', tgt: src });
        msgs.push(e.name + ' raises its guard. Your hits on it deal half damage this turn.');
        if (e.weak > 0) e.weak -= 1;
        return;
      }
      var atk = e.atk * (e.weak > 0 ? 0.7 : 1);
      var allyT = null, alive = living(b.allies);
      for (var i = 0; i < alive.length; i++) if (rng() < alive[i].taunt) { allyT = alive[i]; break; }
      var heavy = false, stMul = 1;
      if (intent === 'heavy') { atk *= 1.7; heavy = true; msgs.push(e.sig ? e.name + ' uses ' + e.sig + '!' : e.name + ' unleashes a crushing attack!'); }
      if (intent === 'status') { atk *= 0.85; stMul = 3; }
      if (intent === 'rally') {
        rollIntent(e);
        var rh = Math.round(e.maxHp * 0.06); e.hp = Math.min(e.maxHp, e.hp + rh); e.rallies = (e.rallies || 0) + 1; e.atk *= 1.08; e.weak = 0;
        fx({ k: 'heal', tgt: src, amt: rh, hp: e.hp }); fx({ k: 'buff', tgt: src, kind: 'cast' });
        msgs.push(e.name + ' gathers its strength: it heals ' + rh + ' and hits harder.');
        return;
      }
      if (intent === 'sweep') {
        atk *= 0.75; allyT = null;
        living(b.allies).forEach(function (al) {
          var dS = Math.max(1, Math.round(dmgCalc(atk, al.def) * elemMult(e.el, al))); if (al.guard) dS = Math.round(dS * (1 - al.guard));
          al.hp = Math.max(0, al.hp - dS);
          fx({ k: 'atk', src: src, tgt: aid(b, al), dmg: dS, hp: al.hp, kind: 'heavy' });
          if (al.hp <= 0 && al.revive > 0) { al.revive -= 1; al.hp = Math.round(al.maxHp * 0.4); fx({ k: 'heal', tgt: aid(b, al), amt: al.hp, hp: al.hp, revive: true }); msgs.push(al.name + ' refuses to fall and rises again!'); }
          else if (al.hp <= 0) { dropBondBuff(b, al); fx({ k: 'die', tgt: aid(b, al) }); msgs.push(al.name + ' fades back into the dark.'); }
        });
        msgs.push(e.name + ' sweeps the whole field!');
      }
      rollIntent(e);
      if (allyT) {
        var dmA = Math.max(1, Math.round(dmgCalc(atk, allyT.def) * elemMult(e.el, allyT)));
        if (allyT.guard) dmA = Math.round(dmA * (1 - allyT.guard));
        allyT.hp = Math.max(0, allyT.hp - dmA);
        fx({ k: 'atk', src: src, tgt: aid(b, allyT), dmg: dmA, hp: allyT.hp, kind: heavy ? 'heavy' : 'claw' });
        msgs.push(e.name + ' hits ' + allyT.name + ' for ' + dmA + '.');
        if (allyT.hp <= 0 && !(allyT.revive > 0)) dropBondBuff(b, allyT);
        if (allyT.hp <= 0 && allyT.revive > 0) {
          allyT.revive -= 1; allyT.hp = Math.round(allyT.maxHp * 0.4);
          fx({ k: 'heal', tgt: aid(b, allyT), amt: allyT.hp, hp: allyT.hp, revive: true });
          msgs.push(allyT.name + ' refuses to fall and rises again!');
        } else if (allyT.hp <= 0) { fx({ k: 'die', tgt: aid(b, allyT) }); msgs.push(allyT.name + ' fades back into the dark.'); }
      } else if (b.buffs.dodge) {
        fx({ k: 'miss', src: src, tgt: 'P', kind: 'step' });
        msgs.push(e.name + ' strikes at nothing. You are already behind it.');
        b.buffs.dodge = false;
      } else if (rng() * 100 < d.dodge + buffSum(b, 'dodge')) {
        fx({ k: 'miss', src: src, tgt: 'P' });
        msgs.push('You dodge ' + e.name + '\'s attack.');
      } else {
        var dm = dmgCalc(atk, d.def);
        dm = Math.round(dm * Math.min(1.5, Math.max(0.25, 1 - buffSum(b, 'def') / 100)));
        var pres = e.el ? Math.min(80, (d.res[e.el] || 0) + buffSum(b, 'res')) : 0;
        if (pres) dm = Math.max(1, Math.round(dm * (1 - pres / 100)));
        if (b.st.shock > 0) dm = Math.round(dm * 1.25);
        if (b.st.crush > 0) dm = Math.round(dm * 1.2);
        if (b.buffs.guard) dm = Math.round(dm * 0.5);
        if (b.shield > 0) { var ab = Math.min(b.shield, dm); b.shield -= ab; dm -= ab; if (ab) msgs.push('Your barrier absorbs ' + ab + '.'); }
        var ward = 0; alive.forEach(function (a) { if (a.hp > 0) ward = Math.max(ward, a.ward || 0); });
        if (ward) dm = Math.round(dm * (1 - ward));
        b.hp = Math.max(0, b.hp - dm);
        var pst = null, est = e.el && ELEMENTS[e.el].status;
        if (est && b.hp > 0 && !b.buffs.guard && rng() < Math.min(0.7, (e.boss ? 0.22 : 0.12) * stMul) * (est === 'freeze' ? 0.5 : 1) * (1 - pres / 100)) { applyPlayerStatus(b, est); pst = est; }
        fx({ k: 'atk', src: src, tgt: 'P', dmg: dm, hp: b.hp, kind: heavy ? 'heavy' : 'claw', guard: b.buffs.guard, el: e.el, st: pst });
        msgs.push(e.name + ' hits you for ' + dm + '.' + (pst ? ' You are ' + STATUS_PAST[pst] + '!' : ''));
      }
      if (e.weak > 0) e.weak -= 1;
    });
    // your own status effects tick
    ['burn', 'poison'].forEach(function (k) {
      if (b.hp > 0 && b.st[k] > 0) {
        var sd = b.st[k + 'Dmg'] || 1; b.hp = Math.max(0, b.hp - sd); b.st[k] -= 1;
        fx({ k: 'burn', tgt: 'P', dmg: sd, hp: b.hp, kind: k });
        msgs.push('You take ' + sd + ' ' + (k === 'burn' ? 'burn' : 'poison') + ' damage.');
      }
    });
    if (b.st.shock > 0) b.st.shock -= 1;
    if (b.st.soak > 0) b.st.soak -= 1;
    if (b.st.crush > 0) b.st.crush -= 1;
    if (b.buffs.domain > 0) b.buffs.domain -= 1;
    if (b.buffs.list) b.buffs.list = b.buffs.list.filter(function (x) { x.turns -= 1; return x.turns > 0; });

    if (b.hp <= 0) {
      b.over = true; b.won = false;
      fx({ k: 'die', tgt: 'P' });
      fx({ k: 'lose' });
      msgs.push('You have fallen. The Gate casts you out.');
      finishAllies(s, b);
      logMsg(s, 'Defeated in ' + (b.title || GATES[b.gate].name) + '.');
      return b;
    }
    b.fx.forEach(function (f) {
      if ((f.k === 'atk' || f.k === 'aoe') && f.src === 'P' && !f.surge) b.surge += 9;
      else if (f.k === 'atk' && f.tgt === 'P' && f.dmg) b.surge += 6;
      else if ((f.k === 'atk' || f.k === 'aoe') && f.src && f.src.charAt(0) === 'A') b.surge += 3;
    });
    b.surge = Math.min(SURGE_MAX, b.surge || 0);
    if (b.hold && b.turn >= b.hold) { b.wave = b.waves - 1; return nextWave(s, b, true); }
    b.mp = Math.min(d.maxMp, b.mp + d.mpRegen);
    fx({ k: 'regen', mp: b.mp, surge: b.surge });
    b.turn += 1;
    return b;
  }

  function winOther(s, b, r, line) {
    b.over = true; b.won = true; tally(s, 'wins'); applyCharge(s, b, r); b.rewards = r; b.log.push(line);
    if (r && r.charge) b.log.push('Tonight\u2019s Charge: +' + r.charge.cr + ' crystals, +' + r.charge.xp + ' XP.');
    b.fx.push({ k: 'win' });
    return b;
  }
  function nextWave(s, b, holdDone) {
    var g = GATES[b.gate];
    if (b.hold && !holdDone) {
      var c0 = b.contract;
      b.enemies = contractFoes(c0, contractLevel(s), b.turn); prepFoes(s, b);
      b.fx.push({ k: 'wave', wave: b.wave, boss: false, enemies: snapEnemies(b), hp: b.hp, mp: b.mp });
      b.log.push('More creatures pour in. Hold on until turn ' + b.hold + '.');
      return b;
    }
    b.wave += 1;
    if (b.wave >= b.waves && b.wild && hooks.finishWild) {
      var wr = hooks.finishWild(s, b);
      return winOther(s, b, wr, wr.line);
    }
    if (b.wave >= b.waves && b.finishHook && hooks[b.finishHook]) {
      var fh = hooks[b.finishHook](s, b);
      return winOther(s, b, fh, fh.line || 'Victory.');
    }
    if (b.wave >= b.waves && b.raid && hooks.finishRaid) {
      var rdr = hooks.finishRaid(s, b);
      return winOther(s, b, rdr, 'RAID BOSS DEFEATED! +' + rdr.cr + ' crystals, +' + rdr.shards + ' Forge Shards.' + (rdr.caught ? ' ' + rdr.caught + ' joins you!' : ''));
    }
    if (b.wave >= b.waves && b.weekly && hooks.finishWeekly) {
      var wk = hooks.finishWeekly(s, b);
      return winOther(s, b, wk, 'WEEKLY BOSS DOWN. +' + wk.cr + ' crystals, +' + wk.shards + ' Forge Shards, +' + wk.xp + ' XP.');
    }
    if (b.wave >= b.waves && b.friendDuel && hooks.finishFriendDuel) {
      var fdr = hooks.finishFriendDuel(s, b);
      return winOther(s, b, fdr, 'DUEL WON against ' + b.friendDuel.name + '.' + (fdr.paid ? ' +' + fdr.cr + ' crystals, +' + fdr.xp + ' XP.' : ' (No more duel rewards today.)'));
    }
    if (b.wave >= b.waves && b.droom != null && hooks.finishRoom) {
      var fr = hooks.finishRoom(s, b);
      return winOther(s, b, fr.r, fr.line);
    }
    if (b.wave >= b.waves && b.visitor) {
      var vr = finishDuel(s, b);
      return winOther(s, b, vr, 'DUEL WON. Garrick laughs and sheathes his blade. +' + vr.cr + ' crystals, +' + vr.xp + ' XP.');
    }
    if (b.wave >= b.waves && b.rift) {
      var rr = finishRift(s, b);
      return winOther(s, b, rr, 'RIFT SEALED. +' + rr.cr + ' crystals, +' + rr.shards + ' Forge Shards, +' + rr.xp + ' XP.');
    }
    if (b.wave >= b.waves && b.contract) {
      var cr0 = finishContract(s, b);
      return winOther(s, b, cr0, 'CONTRACT COMPLETE. +' + cr0.shards + ' Forge Shards, +' + cr0.cr + ' crystals, +' + cr0.xp + ' XP.');
    }
    if (b.rift && b.wave < b.waves) {
      b.hp = Math.min(b.d.maxHp, b.hp + Math.round(b.d.maxHp * 0.1));
      b.enemies = riftWave(b.riftData || s.rift, b.wave); prepFoes(s, b);
      b.fx.push({ k: 'wave', wave: b.wave, boss: b.wave === b.waves - 1, enemies: snapEnemies(b), hp: b.hp, mp: b.mp });
      b.log.push(b.wave === b.waves - 1 ? 'The Rift Warden steps out of the dark.' : 'The Rift pulses. More come through.');
      return b;
    }
    if (b.contract && b.wave < b.waves) {
      b.enemies = contractFoes(b.contract, contractLevel(s), b.wave); prepFoes(s, b);
      b.fx.push({ k: 'wave', wave: b.wave, boss: false, enemies: snapEnemies(b), hp: b.hp, mp: b.mp });
      b.log.push('A second pack closes in.');
      return b;
    }
    if (b.wave >= b.waves) {
      b.over = true; b.won = true; tally(s, 'wins');
      var p = s.player;
      var gk = g.key || g.rank;
      var hardRun = !!b.hard;
      p.hardClears = p.hardClears || {};
      var first = hardRun ? !p.hardClears[gk] : !p.firstClears[gk];
      tally(s, 'clears');
      if (hardRun) tally(s, 'hardClears');
      var gb = gearBonus(s);
      var cr = Math.round(g.cr * (1 + (p.stats.PER + gb.find) / 100) * (first ? 2 : 1) * (hardRun ? HARD.cr : 1));
      var potion = rng() < (hardRun ? HARD.potion : 0.4) ? 1 : 0;
      var gxp = Math.round(g.xp * (hardRun ? HARD.xp : 1));
      p.crystals += cr; p.potions += potion;
      if (hardRun) p.hardClears[gk] = (p.hardClears[gk] || 0) + 1;
      else { p.gatesCleared[gk] = (p.gatesCleared[gk] || 0) + 1; p.firstClears[gk] = true; }
      var lootR = hardRun ? (first ? pickWeighted(RARITIES.slice(2), 'w').id : pickWeighted(RARITIES.slice(1), 'w').id) : (first ? pickWeighted(RARITIES.slice(1), 'w').id : null);
      var loot = makeItem(s, g.rank, lootR);
      var kept = addItem(s, loot);
      var ev = [];
      gainXp(s, gxp, ev);
      var spx = finishAllies(s, b);
      b.rewards = { cr: cr, xp: gxp, potion: potion, first: first, hard: hardRun, events: ev, item: kept ? loot : null, bagFull: !kept, spirits: spx };
      applyCharge(s, b, b.rewards);
      b.log.push((hardRun ? 'HARD GATE CLEARED. +' : 'GATE CLEARED. +') + cr + ' crystals, +' + gxp + ' XP' + (potion ? ', +1 potion' : '') + (first ? (hardRun ? ' (first Hard clear bonus x2)' : ' (first clear bonus x2)') : '') + '.');
      if (kept) b.log.push('Loot: ' + loot.name + ' (' + rarityById(loot.rarity).name + ').');
      else b.log.push('Your bag is full, so the loot was left behind.');
      logMsg(s, 'Cleared ' + g.name + (hardRun ? ' on Hard' : '') + ': +' + cr + ' crystals, +' + g.xp + ' XP' + (kept ? ', found ' + loot.name : '') + '.');
      if (b.dboss && hooks.finishDungeon) hooks.finishDungeon(s, b);
      b.fx.push({ k: 'win' });
      return b;
    }
    b.hp = Math.min(b.d.maxHp, b.hp + Math.round(b.d.maxHp * 0.15));
    b.mp = Math.min(b.d.maxMp, b.mp + Math.round(b.d.maxMp * 0.2));
    b.enemies = makeWave(g, b.wave, b.hard); prepFoes(s, b);
    b.fx.push({ k: 'wave', wave: b.wave, boss: b.wave === b.waves - 1, enemies: snapEnemies(b), hp: b.hp, mp: b.mp });
    b.log.push(b.wave === b.waves - 1 ? 'The air turns heavy. The boss, ' + g.boss + ', appears!' : 'Wave ' + (b.wave + 1) + ' approaches. You catch your breath (+15% HP).');
    return b;
  }

  var internals = { allyFightXp: allyFightXp, plv: plv, effLv: effLv, showLv: showLv, allyUnit: allyUnit, enemyUnit: enemyUnit, newBattle: newBattle, makeWave: makeWave, finishAllies: finishAllies, tally: tally, tallyGet: tallyGet, gainXp: gainXp,
    logMsg: logMsg, makeItem: makeItem, addItem: addItem, lootTier: lootTier, rng: function () { return rng(); }, randInt: randInt, clamp: clamp, rollIntent: rollIntent,
    derived: derived, gapScale: gapScale, gapOf: gapOf, inParty: inParty, FIELD_MAX: FIELD_MAX, COMMAND_GAP: COMMAND_GAP, GAP: GAP, addSpirit: addSpirit, landUnit: landUnit, GATE_TUNE: GATE_TUNE, GEAR: function (v) { if (v !== undefined) GEAR_GROW = v; return GEAR_GROW; }, allyFormIdx: allyFormIdx, living: living, eid: eid, dayKey: dayKey, TRIAL_FOE: TRIAL_FOE, BOSS_TUNE: BOSS_TUNE, TRIAL_MIN_LVL: TRIAL_MIN_LVL, ALLY_FORMS: ALLY_FORMS };
  var api = {
    _i: internals,
    STATS: STATS, STAT_INFO: STAT_INFO, RANKS: RANKS, QUEST_REWARD: QUEST_REWARD, questReward: questReward, questPayout: questPayout, questCharge: questCharge, nightlyChest: nightlyChest, CHARGE: CHARGE, GATES: GATES, SKILLS: SKILLS,
    normRemind: normRemind, normTimer: normTimer, normSteps: normSteps, applySteps: applySteps, stepsToday: stepsToday, STEP_MILESTONES: STEP_MILESTONES, remindLabel: remindLabel, startTimer: startTimer, stopTimer: stopTimer, checkTimers: checkTimers,
    autoPlan: autoPlan, HARD: HARD, hardUnlocked: hardUnlocked, hardCost: hardCost, VISITORS: VISITORS, visitorDef: visitorDef, rollVisitor: rollVisitor, visitorInfo: visitorInfo, visitorBuy: visitorBuy, visitorFortune: visitorFortune, visitorErrand: visitorErrand, startVisitorDuel: startVisitorDuel, FORTUNES: FORTUNES, DAILY_T: DAILY_T, ELEMENTS: ELEMENTS, EL_KEYS: EL_KEYS, BEATS: BEATS, STATUS: STATUS, TONIC_PRICE: TONIC_PRICE, elemMult: elemMult, buyTonic: buyTonic, playerStatuses: playerStatuses,
    MAX_PLUS: MAX_PLUS, itemUpgradeCost: itemUpgradeCost, upgradeCostFor: upgradeCostFor, upgradeItem: upgradeItem, plusMult: plusMult,
    MAX_PLAYER_LVL: MAX_PLAYER_LVL, TIMING_PERFECT: TIMING_PERFECT, ascMarks: ascMarks, BREAK: BREAK, FINISHERS: FINISHERS, FINISH_BOND: FINISH_BOND, finisherAlly: finisherAlly,
    MAX_BOND: MAX_BOND, BOND_PLAYS: BOND_PLAYS, bondNeed: bondNeed, bondPlaysLeft: bondPlaysLeft, bondPlay: bondPlay, bondBuff: bondBuff, bondText: bondText,
    EVENTS: EVENTS, rollEvent: rollEvent, completeEvent: completeEvent, dismissEvent: dismissEvent, eventReward: eventReward,
    sellItems: sellItems, toggleLock: toggleLock, weakerItems: weakerItems,
    ALLIES: ALLIES, DAYS: DAYS, MAX_ENERGY: MAX_ENERGY, regenEnergy: regenEnergy, energyNextIn: energyNextIn, ENERGY_REGEN_MIN: ENERGY_REGEN_MIN, MAX_ALLY_LVL: MAX_ALLY_LVL, POTION_PRICE: POTION_PRICE, shopMult: shopMult, restockInfo: restockInfo, restockArmory: restockArmory, armoryNext: armoryNext,
    MAX_ACTIVE_ALLIES: MAX_ACTIVE_ALLIES, TUNE: TUNE, hooks: hooks, buffSum: buffSum, STREAK_CYCLE: STREAK_CYCLE, STREAK_MILESTONES: STREAK_MILESTONES, MAX_SHIELDS: MAX_SHIELDS,
    streakXpBonus: streakXpBonus, grantReward: grantReward, dayDiff: dayDiff, highestTier: highestTier, RARITIES: RARITIES, WEAPON_TYPES: WEAPON_TYPES, ARMOR_TYPES: ARMOR_TYPES, MAX_INV: MAX_INV,
    makeItem: makeItem, itemPrice: itemPrice, sellPrice: sellPrice, addItem: addItem, itemByUid: itemByUid, equipped: equipped,
    equipItem: equipItem, unequip: unequip, sellItem: sellItem, shopStock: shopStock, buyItem: buyItem, gearBonus: gearBonus,
    itemLines: itemLines, rarityById: rarityById,
    PARTY_UNLOCK: PARTY_UNLOCK, STARTERS: STARTERS, ensureParty: ensureParty, partySlots: partySlots, nextPartyUnlock: nextPartyUnlock, setPartySlot: setPartySlot, chooseStarter: chooseStarter, maxActive: maxActive, FIELD_MAX: FIELD_MAX, COMMAND_GAP: COMMAND_GAP, inParty: inParty, gapOf: gapOf,
    setRng: setRng, dayKey: dayKey, dayEnd: dayEnd, setResetHour: setResetHour, getResetHour: function () { return RESET_HOUR; }, ymd: ymd, addDays: addDays, xpNeeded: xpNeeded, hunterRank: hunterRank,
    TIERS: TIERS, tierName: tierName, tierNum: tierNum, HUNTER_RANKS: HUNTER_RANKS, hunterRankInfo: hunterRankInfo,
    newState: newState, migrate: migrate, derived: derived, logMsg: logMsg,
    questStreak: questStreak, nextStreakMilestone: nextStreakMilestone, normStreakStat: normStreakStat,
    addQuest: addQuest, editQuest: editQuest, removeQuest: removeQuest, findQuest: findQuest,
    completeQuest: completeQuest, undoQuest: undoQuest, rollover: rollover, todaysQuests: todaysQuests,
    isDoneToday: isDoneToday, isScheduledToday: isScheduledToday, assignPoint: assignPoint,
    parseOrders: parseOrders, runOrders: runOrders, exportReport: exportReport, reminderList: reminderList,
    allyDef: allyDef, setNickname: setNickname, spiritName: spiritName, unlockAlly: unlockAlly, upgradeAlly: upgradeAlly, upgradeCost: upgradeCost, trainAlly: trainAlly, trainCost: trainCost,
    allyXpNeeded: allyXpNeeded, allyForm: allyForm, allyNextForm: allyNextForm, allyFormIdx: allyFormIdx, addAllyXp: addAllyXp, finishAllies: finishAllies,
    personalEffSkills: personalEffSkills, formOf: formOf, allyFormA: allyFormA, evolveOptions: evolveOptions, evolveSpirit: evolveSpirit, rebirthSpirit: rebirthSpirit, rebirthGain: rebirthGain, LVL_CAP: LVL_CAP, bindState: function (s) { CUR = s; },
    ALLY_FORMS: ALLY_FORMS, EVOLVE_AT: EVOLVE_AT, ULT_AT: ULT_AT, STAT_CAP: STAT_CAP, effLv: effLv, showLv: showLv, plv: plv, pointsAt: pointsAt, xpOld: xpOld, ensureAlly: ensureAlly, buyPotion: buyPotion,
    startBattle: startBattle, act: act, living: living,
    SPIRIT_RARITY: SPIRIT_RARITY, ROLE_T: ROLE_T, 
    TRIAL_MIN_LVL: TRIAL_MIN_LVL,
    rollRift: rollRift, startRift: startRift, riftReward: riftReward, riftEnergy: riftEnergy, RIFT_HOURS: RIFT_HOURS,
    CONTRACT_TYPES: CONTRACT_TYPES, contractBoard: contractBoard, startContract: startContract, contractReward: contractReward,
    NPCS: NPCS, npcQuest: npcQuest, acceptNpc: acceptNpc, claimNpc: claimNpc, havenReady: havenReady, tally: tally, tallyGet: tallyGet,
    SURGE_MAX: SURGE_MAX, BOSS_TUNE: BOSS_TUNE, lootTier: lootTier, seedRand: seedRand
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(this);
