/* Ascend job classes: 5 base classes, each branching into 2 advanced classes, each with its own master class.
   Original names and design. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(this, function (E) {
  'use strict';

  var TIER_LEVEL = { 1: 5, 2: 20, 3: 40, 4: 60, 5: 80, 6: 100 }; // old scale: Lv 5, 30, 70, 110, 150, 190
  var MAX_TIER = 6;
  var TIER_NAMES = ['', 'Class', 'Advanced', 'Master', 'Exalted', 'Transcendent', 'Eternal'];
  var MAX_SKILL_RANK = 3;
  var RESET_COST = 300;

  // passive keys: atkPct defPct hpPct mpPct magPct crit dodge double mpRegen find lifesteal critDmg allyAtk allyHp allySlots
  // active eff keys: mult hits aoe magic ignoreDef crit burn stun lifesteal heal shield weak turns atk def dodge allyAtk
  var C = {
    // ----- Warrior line -----
    warrior: { name: 'Warrior', tier: 1, color: '#ff6a4a', stat: 'STR', next: ['berserker', 'warlord'],
      desc: 'A frontline fighter who hits hard and stands firm.', passive: { atkPct: 8, hpPct: 5 },
      skills: [
        { id: 'w_cleave', name: 'Cleave', mp: 12, eff: { mult: 1.4, aoe: true }, per: { mult: 0.2 }, desc: 'Sweep every enemy.' },
        { id: 'w_iron', name: 'Iron Body', passive: true, per: { hpPct: 5, defPct: 3 }, desc: 'More HP and defense.' }] },
    berserker: { name: 'Berserker', tier: 2, from: 'warrior', color: '#ff3b3b', next: ['bloodreaver'],
      desc: 'Trades safety for overwhelming fury.', passive: { atkPct: 10, crit: 4 },
      skills: [
        { id: 'b_frenzy', name: 'Blood Frenzy', mp: 16, eff: { atk: 40, def: -15, turns: 3 }, per: { atk: 10 }, desc: 'Attack up, defense down for 3 turns.' },
        { id: 'b_lust', name: 'Bloodlust', passive: true, per: { lifesteal: 4 }, desc: 'Heal for part of the damage you deal.' }] },
    bloodreaver: { name: 'Bloodreaver', tier: 3, from: 'berserker', color: '#c40c3c', next: [],
      desc: 'A storm of crimson steel that feeds on battle.', passive: { atkPct: 15, lifesteal: 6 },
      skills: [
        { id: 'br_ruin', name: 'Crimson Ruin', mp: 30, eff: { mult: 3.0, lifesteal: 30 }, per: { mult: 0.4 }, desc: 'A devastating blow that heals you.' },
        { id: 'br_undying', name: 'Undying', passive: true, per: { hpPct: 6 }, desc: 'Much more HP.' }] },
    warlord: { name: 'Warlord', tier: 2, from: 'warrior', color: '#ff9a4a', next: ['warmarshal'],
      desc: 'Leads Mythos into battle and makes them fiercer.', passive: { defPct: 8, allyAtk: 15 },
      skills: [
        { id: 'wl_cry', name: 'War Cry', mp: 18, eff: { atk: 25, allyAtk: 50, turns: 3 }, per: { atk: 8, allyAtk: 10 }, desc: 'You and your Mythos hit harder for 3 turns.' },
        { id: 'wl_cmd', name: 'Command', passive: true, per: { allyAtk: 10 }, desc: 'Summoned Mythos deal more damage.' }] },
    warmarshal: { name: 'Warmarshal', tier: 3, from: 'warlord', color: '#ffb36a', next: [],
      desc: 'A general whose banner turns any skirmish into a rout.', passive: { allyAtk: 25, atkPct: 8 },
      skills: [
        { id: 'wm_banner', name: 'Banner of Ruin', mp: 32, eff: { atk: 40, def: 25, allyAtk: 80, turns: 4 }, per: { atk: 10, allyAtk: 15 }, desc: 'Huge boost to you and your Mythos for 4 turns.' },
        { id: 'wm_legion', name: 'Legion', passive: true, per: { allyHp: 15 }, desc: 'Summoned Mythos have more HP.' }] },

    // ----- Rogue line -----
    rogue: { name: 'Rogue', tier: 1, color: '#5fe3a1', stat: 'AGI', next: ['duelist', 'shadowblade'],
      desc: 'Quick and slippery, striking twice where others strike once.', passive: { dodge: 5, double: 6, atkPct: 6 },
      skills: [
        { id: 'r_twin', name: 'Twin Fangs', mp: 12, eff: { mult: 1.0, hits: 2 }, per: { mult: 0.2 }, desc: 'Two fast strikes.' },
        { id: 'r_feet', name: 'Light Feet', passive: true, per: { dodge: 2 }, desc: 'Dodge more attacks.' }] },
    duelist: { name: 'Duelist', tier: 2, from: 'rogue', color: '#9fffd0', next: ['bladedancer'],
      desc: 'A precise fencer who turns every opening into a critical hit.', passive: { crit: 6, double: 5, atkPct: 6 },
      skills: [
        { id: 'd_riposte', name: 'Riposte Stance', mp: 14, eff: { dodge: 30, crit: 20, turns: 2 }, per: { dodge: 5, crit: 5 }, desc: 'Big dodge and crit boost for 2 turns.' },
        { id: 'd_prec', name: 'Precision', passive: true, per: { crit: 3 }, desc: 'More critical hits.' }] },
    bladedancer: { name: 'Bladedancer', tier: 3, from: 'duelist', color: '#c9fff0', next: [],
      desc: 'Moves like water and cuts like wind.', passive: { double: 10, crit: 6 },
      skills: [
        { id: 'bd_cuts', name: 'Thousand Cuts', mp: 30, eff: { mult: 0.9, hits: 5 }, per: { mult: 0.12 }, desc: 'Five rapid strikes.' },
        { id: 'bd_flow', name: 'Flow', passive: true, per: { double: 3 }, desc: 'Strike twice more often.' }] },
    shadowblade: { name: 'Shadowblade', tier: 2, from: 'rogue', color: '#4aa87a', next: ['nightstalker'],
      desc: 'Fights from the dark with poisoned steel.', passive: { dodge: 6, atkPct: 10 },
      skills: [
        { id: 'sb_venom', name: 'Venom Edge', mp: 14, eff: { mult: 1.2, burn: 40 }, per: { mult: 0.2, burn: 10 }, desc: 'A strike that poisons for 3 turns.' },
        { id: 'sb_veil', name: 'Veil', passive: true, per: { dodge: 2 }, desc: 'Harder to hit.' }] },
    nightstalker: { name: 'Nightstalker', tier: 3, from: 'shadowblade', color: '#2f7a5a', next: [],
      desc: 'The last thing a monster never sees.', passive: { dodge: 8, crit: 8 },
      skills: [
        { id: 'ns_mark', name: 'Death Mark', mp: 28, eff: { mult: 2.6, ignoreDef: true, stun: 35 }, per: { mult: 0.3, stun: 5 }, desc: 'Ignores defense and may stun.' },
        { id: 'ns_unseen', name: 'Unseen', passive: true, per: { crit: 2, dodge: 1 }, desc: 'More crits and dodge.' }] },

    // ----- Mage line -----
    mage: { name: 'Mage', tier: 1, color: '#7f8bff', stat: 'INT', next: ['pyromancer', 'frostweaver'],
      desc: 'Bends raw mana into destructive spells.', passive: { mpPct: 15, magPct: 10 },
      skills: [
        { id: 'm_bolt', name: 'Arcane Bolt', mp: 10, eff: { mult: 1.7, magic: true }, per: { mult: 0.25 }, desc: 'A spell powered by skill power.' },
        { id: 'm_focus', name: 'Focus', passive: true, per: { mpRegen: 1 }, desc: 'More MP each turn.' }] },
    pyromancer: { name: 'Pyromancer', tier: 2, from: 'mage', color: '#ff7a2a', next: ['infernosage'],
      desc: 'Sets the whole battlefield ablaze.', passive: { magPct: 15 },
      skills: [
        { id: 'p_storm', name: 'Firestorm', mp: 22, eff: { mult: 1.3, aoe: true, magic: true, burn: 30 }, per: { mult: 0.2 }, desc: 'Burns every enemy.' },
        { id: 'p_kindle', name: 'Kindling', passive: true, per: { magPct: 6 }, desc: 'More skill power.' }] },
    infernosage: { name: 'Inferno Sage', tier: 3, from: 'pyromancer', color: '#ffb36a', next: [],
      desc: 'Calls fire down from the sky.', passive: { magPct: 25 },
      skills: [
        { id: 'is_meteor', name: 'Meteor', mp: 38, eff: { mult: 3.0, aoe: true, magic: true }, per: { mult: 0.4 }, desc: 'Crushes every enemy.' },
        { id: 'is_soul', name: 'Ember Soul', passive: true, per: { magPct: 6, mpRegen: 1 }, desc: 'More skill power and MP.' }] },
    frostweaver: { name: 'Frostweaver', tier: 2, from: 'mage', color: '#9fe8ff', next: ['glaciersage'],
      desc: 'Weaves ice into shields and chains.', passive: { defPct: 10, magPct: 8 },
      skills: [
        { id: 'f_ward', name: 'Glacial Ward', mp: 18, eff: { shield: 25, weak: 2 }, per: { shield: 5 }, desc: 'A shield of ice, and enemies weaken.' },
        { id: 'f_rime', name: 'Rime', passive: true, per: { defPct: 4 }, desc: 'More defense.' }] },
    glaciersage: { name: 'Glacier Sage', tier: 3, from: 'frostweaver', color: '#d8f6ff', next: [],
      desc: 'Stops time itself under a sheet of ice.', passive: { defPct: 15, magPct: 15 },
      skills: [
        { id: 'gs_zero', name: 'Absolute Zero', mp: 36, eff: { mult: 2.0, aoe: true, magic: true, stun: 50 }, per: { mult: 0.3, stun: 5 }, desc: 'Freezes every enemy, may stun.' },
        { id: 'gs_perma', name: 'Permafrost', passive: true, per: { hpPct: 5, defPct: 2 }, desc: 'More HP and defense.' }] },

    // ----- Guardian line -----
    guardian: { name: 'Guardian', tier: 1, color: '#ffd36a', stat: 'VIT', next: ['paladin', 'juggernaut'],
      desc: 'An unbreakable wall between monsters and the city.', passive: { defPct: 10, hpPct: 8 },
      skills: [
        { id: 'g_wall', name: 'Shield Wall', mp: 12, eff: { def: 40, shield: 10, turns: 2 }, per: { def: 10 }, desc: 'Take far less damage for 2 turns.' },
        { id: 'g_fort', name: 'Fortitude', passive: true, per: { hpPct: 5 }, desc: 'More HP.' }] },
    paladin: { name: 'Paladin', tier: 2, from: 'guardian', color: '#fff3c4', next: ['lightwarden'],
      desc: 'A holy knight who heals through any fight.', passive: { hpPct: 10, mpRegen: 2 },
      skills: [
        { id: 'pl_light', name: 'Holy Light', mp: 18, eff: { heal: 30 }, per: { heal: 6 }, desc: 'Heal a large part of your HP.' },
        { id: 'pl_bless', name: 'Blessed', passive: true, per: { defPct: 4 }, desc: 'More defense.' }] },
    lightwarden: { name: 'Lightwarden', tier: 3, from: 'paladin', color: '#ffffff', next: [],
      desc: 'A beacon that no darkness can put out.', passive: { hpPct: 15, defPct: 10 },
      skills: [
        { id: 'lw_sanct', name: 'Sanctuary', mp: 30, eff: { heal: 30, shield: 25, def: 30, turns: 3 }, per: { heal: 5, shield: 5 }, desc: 'Heal, shield and protect for 3 turns.' },
        { id: 'lw_rad', name: 'Radiance', passive: true, per: { atkPct: 4 }, desc: 'More attack.' }] },
    juggernaut: { name: 'Juggernaut', tier: 2, from: 'guardian', color: '#c9a24a', next: ['bastion'],
      desc: 'Armor so heavy it becomes a weapon.', passive: { defPct: 12, atkPct: 6 },
      skills: [
        { id: 'j_charge', name: 'Crushing Charge', mp: 16, eff: { mult: 1.8, stun: 40 }, per: { mult: 0.25 }, desc: 'A charge that may stun.' },
        { id: 'j_mom', name: 'Momentum', passive: true, per: { atkPct: 4 }, desc: 'More attack.' }] },
    bastion: { name: 'Bastion', tier: 3, from: 'juggernaut', color: '#a08030', next: [],
      desc: 'A living fortress.', passive: { defPct: 20, hpPct: 10 },
      skills: [
        { id: 'bs_unb', name: 'Unbreakable', mp: 28, eff: { def: 70, shield: 25, turns: 3 }, per: { def: 5, shield: 5 }, desc: 'Nearly immune to damage for 3 turns.' },
        { id: 'bs_wall', name: 'Bulwark', passive: true, per: { defPct: 5 }, desc: 'More defense.' }] },

    // ----- Ranger line -----
    ranger: { name: 'Ranger', tier: 1, color: '#7fe8ff', stat: 'PER', next: ['marksman', 'beastcaller'],
      desc: 'A sharp-eyed hunter who never misses a weak spot.', passive: { crit: 5, find: 5, atkPct: 5 },
      skills: [
        { id: 'rg_pierce', name: 'Piercing Shot', mp: 12, eff: { mult: 1.6, ignoreDef: true }, per: { mult: 0.2 }, desc: 'A shot that ignores defense.' },
        { id: 'rg_eye', name: 'Keen Eye', passive: true, per: { crit: 2, find: 3 }, desc: 'More crits and crystals found.' }] },
    marksman: { name: 'Marksman', tier: 2, from: 'ranger', color: '#3fb8ff', next: ['deadeye'],
      desc: 'One breath, one shot.', passive: { crit: 8 },
      skills: [
        { id: 'mk_aim', name: 'Aimed Shot', mp: 18, eff: { mult: 2.3, crit: 40 }, per: { mult: 0.3 }, desc: 'A heavy shot with a high crit chance.' },
        { id: 'mk_steady', name: 'Steady Aim', passive: true, per: { crit: 2, atkPct: 2 }, desc: 'More crits and attack.' }] },
    deadeye: { name: 'Deadeye', tier: 3, from: 'marksman', color: '#1e6fff', next: [],
      desc: 'Never needs a second arrow.', passive: { crit: 12, atkPct: 8 },
      skills: [
        { id: 'de_final', name: 'Final Arrow', mp: 34, eff: { mult: 3.6, ignoreDef: true, crit: 30 }, per: { mult: 0.5 }, desc: 'An enormous shot that ignores defense.' },
        { id: 'de_snipe', name: 'Sniper', passive: true, per: { critDmg: 10 }, desc: 'Critical hits deal more damage.' }] },
    beastcaller: { name: 'Beastcaller', tier: 2, from: 'ranger', color: '#5fd38a', next: ['spiritherald'],
      desc: 'Hunts alongside the Mythos as one pack. Kindred Call: once a battle, a benched party Mythos steps in for free.', passive: { allyAtk: 20, allyHp: 15, freeCall: 1 },
      skills: [
        { id: 'bc_pack', name: 'Pack Call', mp: 16, eff: { allyAtk: 60, turns: 3 }, per: { allyAtk: 15 }, desc: 'Your Mythos hit much harder for 3 turns.' },
        { id: 'bc_bond', name: 'Bond', passive: true, per: { allyHp: 10 }, desc: 'Summoned Mythos have more HP.' }] },
    spiritherald: { name: 'Mythos Herald', tier: 3, from: 'beastcaller', color: '#b0ffcf', next: [],
      desc: 'Speaks for the Mythos. Your Mythos fight harder and last longer, and twice a battle a benched party Mythos steps in for free.', passive: { allyAtk: 45, allyHp: 35, freeCall: 2 },
      skills: [
        { id: 'sh_tide', name: 'Mythos Tide', mp: 30, eff: { mult: 1.5, aoe: true, allyAtk: 80, turns: 3 }, per: { mult: 0.2, allyAtk: 10 }, desc: 'Hit every enemy and empower your Mythos.' },
        { id: 'sh_kin', name: 'Kinship', passive: true, per: { allyAtk: 10 }, desc: 'Summoned Mythos deal more damage.' }] }
  };
  // ---------- v7.5: three more job steps for the climb to Lv 250 (Exalted at Lv 110, Transcendent at Lv 150, Eternal at Lv 190) ----------
  // Each master class now carries on in a straight line. Older saves keep their path; the new steps simply open after the master class.
  var LATE_CLS = [
    ['bloodreaver', [
      { id: 'crimsonlord', name: 'Crimson Lord', color: '#d81e4a', desc: 'Rules the battlefield through blood and will.', passive: { atkPct: 10, lifesteal: 4 },
        a: { id: 'cl_tide', name: 'Crimson Tide', mp: 36, eff: { mult: 3.2, lifesteal: 35 }, per: { mult: 0.4 }, desc: 'A crushing blow that drinks deep.' },
        p: { id: 'cl_vein', name: 'Iron Veins', per: { hpPct: 5, lifesteal: 2 }, desc: 'More HP and more healing from hits.' },
        perk: { energySave: 10 }, perkText: 'Relentless: 10% more wild fights cost no energy.',
        ab: { name: 'Blood Oath', mp: 50, eff: { atk: 60, lifesteal: 30, turns: 3 }, desc: 'Attack up 60% and heal from every hit for 3 turns.' } },
      { id: 'ruinbringer', name: 'Ruinbringer', color: '#ee2f3a', desc: 'Every swing leaves the ground broken.', passive: { atkPct: 12, critDmg: 15 },
        a: { id: 'rb_fall', name: 'Ruinfall', mp: 44, eff: { mult: 2.2, aoe: true, lifesteal: 25 }, per: { mult: 0.3 }, desc: 'Bring the sky down on every foe.' },
        p: { id: 'rb_wrath', name: 'Wrath', per: { atkPct: 4, crit: 2 }, desc: 'Harder hits and more crits.' },
        perk: { chestPlus: 15 }, perkText: 'Spoils of ruin: map chests give 15% more crystals.',
        ab: { name: 'Last Stand', mp: 56, eff: { heal: 30, atk: 50, def: 20, turns: 3 }, desc: 'Heal 30%, then fight harder and take less damage for 3 turns.' } },
      { id: 'worldrender', name: 'Worldrender', color: '#ff4060', desc: 'A legend whose blade splits mountains.', passive: { atkPct: 15, lifesteal: 6, hpPct: 8 },
        a: { id: 'wr_rend', name: 'Rend the World', mp: 54, eff: { mult: 5.0, ignoreDef: true, lifesteal: 40 }, per: { mult: 0.6 }, desc: 'One cut through armor, earth and sky.' },
        p: { id: 'wr_heart', name: 'Heart of Ruin', per: { hpPct: 5, atkPct: 4 }, desc: 'More HP and attack.' },
        perk: { meritPlus: 15 }, perkText: 'Living legend: 15% more guild merit.',
        ab: { name: 'Red Eclipse', mp: 70, eff: { mult: 2.6, aoe: true, lifesteal: 30, weak: 2 }, desc: 'A red wave over every foe that weakens them.' } }]],
    ['warmarshal', [
      { id: 'grandmarshal', name: 'Grand Marshal', color: '#ffc27a', desc: 'Turns any band of Mythos into an army.', passive: { allyAtk: 20, defPct: 6 },
        a: { id: 'gm_charge', name: 'Grand Charge', mp: 36, eff: { mult: 1.6, aoe: true, allyAtk: 60, turns: 3 }, per: { mult: 0.2, allyAtk: 10 }, desc: 'Lead the charge into every foe.' },
        p: { id: 'gm_drill', name: 'Drillmaster', per: { allyAtk: 8, allyHp: 6 }, desc: 'Stronger, tougher Mythos.' },
        perk: { expFast: 10 }, perkText: 'Quick orders: guild expeditions finish 10% faster.',
        ab: { name: 'Shield Wall', mp: 48, eff: { shield: 30, def: 30, allyAtk: 40, turns: 3 }, desc: 'A barrier, 30% less damage and stronger Mythos for 3 turns.' } },
      { id: 'hostlord', name: 'Hostlord', color: '#ffd08a', desc: 'Commands a host that never breaks.', passive: { allyAtk: 25, atkPct: 8 },
        a: { id: 'hl_host', name: 'Call of the Host', mp: 44, eff: { atk: 40, def: 25, allyAtk: 100, turns: 4 }, per: { allyAtk: 15 }, desc: 'You and your Mythos fight as one for 4 turns.' },
        p: { id: 'hl_sworn', name: 'Sworn Host', per: { allyHp: 8, allyAtk: 6 }, desc: 'Your Mythos last longer and hit harder.' },
        perk: { meritPlus: 15 }, perkText: 'Banner bearer: 15% more guild merit.',
        ab: { name: 'Spearhead', mp: 56, eff: { mult: 2.8, crit: 30, allyAtk: 50, turns: 2 }, desc: 'A sharp blow that spurs your Mythos on.' } },
      { id: 'legionking', name: 'Legion King', color: '#ffe0a0', desc: 'Every Mythos in the land would follow this banner.', passive: { allyAtk: 35, hpPct: 8, atkPct: 8 },
        a: { id: 'lk_crown', name: 'Crown of Legions', mp: 54, eff: { mult: 2.4, aoe: true, allyAtk: 120, atk: 40, turns: 4 }, per: { mult: 0.3, allyAtk: 15 }, desc: 'Strike every foe and raise your whole side.' },
        p: { id: 'lk_throne', name: 'Iron Throne', per: { defPct: 4, allyAtk: 8 }, desc: 'More defense and Mythos damage.' },
        perk: { expFast: 15 }, perkText: 'Royal roads: guild expeditions finish 15% faster.',
        ab: { name: 'Unbroken Line', mp: 68, eff: { heal: 30, shield: 35, allyAtk: 60, turns: 3 }, desc: 'Heal 30%, a big barrier and stronger Mythos for 3 turns.' } }]],
    ['bladedancer', [
      { id: 'tempestdancer', name: 'Tempest Dancer', color: '#4ad0ff', desc: 'Moves like a storm over open water.', passive: { dodge: 5, double: 6 },
        a: { id: 'td_gale', name: 'Gale Waltz', mp: 36, eff: { mult: 1.2, hits: 3, aoe: true }, per: { mult: 0.15 }, desc: 'Three spinning cuts across every enemy.' },
        p: { id: 'td_flow', name: 'Flowing Step', per: { dodge: 3, double: 3 }, desc: 'More dodge and double strikes.' },
        perk: { energySave: 10 }, perkText: 'Wind at your back: 10% more wild fights cost no energy.',
        ab: { name: 'Riptide', mp: 48, eff: { mult: 1.4, hits: 4, crit: 20 }, desc: 'Four quick cuts with sharper crits.' } },
      { id: 'moonblade', name: 'Moonblade', color: '#8ad8ff', desc: 'Strikes that fall like moonlight: soft, then all at once.', passive: { crit: 6, critDmg: 20 },
        a: { id: 'mb_crescent', name: 'Crescent Arc', mp: 44, eff: { mult: 1.5, hits: 3, aoe: true, crit: 20 }, per: { mult: 0.2 }, desc: 'Three silver arcs over every foe.' },
        p: { id: 'mb_tide', name: 'Moon Tide', per: { critDmg: 8, crit: 2 }, desc: 'Crits land more often and harder.' },
        perk: { chestPlus: 15 }, perkText: 'Moonlit eyes: map chests give 15% more crystals.',
        ab: { name: 'Mirror Dance', mp: 58, eff: { dodge: 50, atk: 40, turns: 3 }, desc: '+50% dodge and +40% attack for 3 turns.' } },
      { id: 'eternaledge', name: 'Eternal Edge', color: '#c0f0ff', desc: 'A blade that has never been touched in a duel.', passive: { atkPct: 12, double: 10, dodge: 6 },
        a: { id: 'ee_thousand', name: 'Thousand Cuts', mp: 54, eff: { mult: 1.1, hits: 7, crit: 25 }, per: { mult: 0.12 }, desc: 'Seven cuts faster than the eye can follow.' },
        p: { id: 'ee_still', name: 'Still Water', per: { dodge: 3, critDmg: 8 }, desc: 'More dodge and crit damage.' },
        perk: { sealSave: 15 }, perkText: 'Light hands: 15% chance a Binding Seal is not used up.',
        ab: { name: 'Maelstrom', mp: 70, eff: { mult: 1.6, hits: 3, aoe: true, weak: 2 }, desc: 'A whirlpool of steel that weakens every foe.' } }]],
    ['nightstalker', [
      { id: 'umbralreaper', name: 'Umbral Reaper', color: '#9a5cff', desc: 'Gathers the fallen before they know they fell.', passive: { crit: 6, critDmg: 20 },
        a: { id: 'ur_harvest', name: 'Shadow Harvest', mp: 38, eff: { mult: 3.4, ignoreDef: true, crit: 20 }, per: { mult: 0.4 }, desc: 'A strike from the dark through any armor.' },
        p: { id: 'ur_veil', name: 'Umbral Veil', per: { dodge: 3, crit: 2 }, desc: 'More dodge and crits.' },
        perk: { catchPlus: 5 }, perkText: 'Soft steps: +5% chance to catch wild Mythos.',
        ab: { name: 'Night Shroud', mp: 48, eff: { dodge: 55, weak: 3, turns: 3 }, desc: '+55% dodge and weakened enemies for 3 turns.' } },
      { id: 'voidwalker', name: 'Voidwalker', color: '#7a4ae0', desc: 'Steps between one shadow and the next.', passive: { atkPct: 10, dodge: 6 },
        a: { id: 'vw_step', name: 'Void Step', mp: 46, eff: { mult: 1.7, hits: 2, aoe: true, ignoreDef: true }, per: { mult: 0.2 }, desc: 'Appear beside every foe at once.' },
        p: { id: 'vw_hunger', name: 'Void Hunger', per: { lifesteal: 3, critDmg: 6 }, desc: 'Heal from hits and crit harder.' },
        perk: { sealSave: 15 }, perkText: 'Pocket void: 15% chance a Binding Seal is not used up.',
        ab: { name: 'Severance', mp: 60, eff: { mult: 4.2, crit: 50 }, desc: 'One clean cut at 4.2x with +50% crit chance.' } },
      { id: 'lordofdusk', name: 'Lord of Dusk', color: '#b07aff', desc: 'When the light fades, this hunter is already there.', passive: { atkPct: 14, crit: 8, critDmg: 25 },
        a: { id: 'ld_night', name: 'Endless Night', mp: 56, eff: { mult: 5.4, ignoreDef: true, crit: 40 }, per: { mult: 0.6 }, desc: 'The last thing a foe sees is the dark.' },
        p: { id: 'ld_crown', name: 'Dusk Crown', per: { crit: 2, atkPct: 4 }, desc: 'More crits and attack.' },
        perk: { catchPlus: 5 }, perkText: 'Twilight lure: +5% chance to catch wild Mythos.',
        ab: { name: 'Eclipse Veil', mp: 70, eff: { mult: 2.0, aoe: true, ignoreDef: true, stun: 40 }, desc: 'Darkness falls on every foe and may stun them.' } }]],
    ['infernosage', [
      { id: 'pyrearchon', name: 'Pyre Archon', color: '#ff7a2a', desc: 'Keeper of the flame that started the world.', passive: { magPct: 12, mpRegen: 2 },
        a: { id: 'pa_storm', name: 'Pyre Storm', mp: 40, eff: { mult: 1.9, aoe: true, magic: true, burn: 50 }, per: { mult: 0.25 }, desc: 'A storm of fire over every foe.' },
        p: { id: 'pa_core', name: 'Ember Core', per: { magPct: 5 }, desc: 'More skill power.' },
        perk: { essPlus: 15 }, perkText: 'Ash harvest: 15% chance for double essence.',
        ab: { name: 'Flame Lance', mp: 50, eff: { mult: 3.4, magic: true, burn: 40 }, desc: 'A spear of fire at 3.4x skill power.' } },
      { id: 'sunforged', name: 'Sunforged', color: '#ffa53a', desc: 'Tempered in the heart of the sun.', passive: { magPct: 14, hpPct: 6 },
        a: { id: 'sf_corona', name: 'Corona', mp: 48, eff: { mult: 2.4, aoe: true, magic: true, burn: 55 }, per: { mult: 0.3 }, desc: 'A ring of solar fire around the field.' },
        p: { id: 'sf_heart', name: 'Sunheart', per: { magPct: 4, mpPct: 5 }, desc: 'More skill power and MP.' },
        perk: { spiritXp: 10 }, perkText: 'Warm teacher: your Mythos earn 10% more experience.',
        ab: { name: 'Solar Ward', mp: 56, eff: { shield: 30, heal: 15, atk: 30, turns: 3 }, desc: 'A barrier, a heal and +30% attack for 3 turns.' } },
      { id: 'starfiremagus', name: 'Starfire Magus', color: '#ffd04a', desc: 'Calls down the fire of distant stars.', passive: { magPct: 18, mpRegen: 3, crit: 4 },
        a: { id: 'sm_nova', name: 'Starfire Nova', mp: 60, eff: { mult: 3.0, aoe: true, magic: true, burn: 60, ignoreDef: true }, per: { mult: 0.35 }, desc: 'A star bursts over the field.' },
        p: { id: 'sm_flare', name: 'Stellar Flare', per: { magPct: 5, crit: 1 }, desc: 'More skill power and crits.' },
        perk: { essPlus: 15 }, perkText: 'Stardust: 15% chance for double essence.',
        ab: { name: 'Falling Sky', mp: 72, eff: { mult: 1.3, hits: 4, aoe: true, magic: true }, desc: 'Four falling stars on every foe.' } }]],
    ['glaciersage', [
      { id: 'rimearchon', name: 'Rime Archon', color: '#7ad8ff', desc: 'Speaks, and the air turns to ice.', passive: { magPct: 10, defPct: 6 },
        a: { id: 'ra_spear', name: 'Rime Spear', mp: 38, eff: { mult: 3.0, magic: true, stun: 50 }, per: { mult: 0.35 }, desc: 'A spear of ice that can freeze its target.' },
        p: { id: 'ra_shell', name: 'Frost Shell', per: { defPct: 4, hpPct: 3 }, desc: 'More defense and HP.' },
        perk: { restPlus: 20 }, perkText: 'Cool head: dungeon rest camps heal 20% more.',
        ab: { name: 'Glacier Wall', mp: 48, eff: { shield: 35, def: 30, turns: 3 }, desc: 'A wall of ice: a big barrier and 30% less damage for 3 turns.' } },
      { id: 'winterheart', name: 'Winterheart', color: '#a0e4ff', desc: 'Holds the stillness of the deepest winter.', passive: { magPct: 14, mpPct: 10 },
        a: { id: 'wh_blizzard', name: 'Blizzard', mp: 46, eff: { mult: 2.0, aoe: true, magic: true, stun: 35, weak: 2 }, per: { mult: 0.25 }, desc: 'A whiteout over every foe.' },
        p: { id: 'wh_still', name: 'Stillness', per: { magPct: 4, defPct: 3 }, desc: 'More skill power and defense.' },
        perk: { essPlus: 15 }, perkText: 'Frost harvest: 15% chance for double essence.',
        ab: { name: 'Frozen Time', mp: 60, eff: { mult: 1.5, aoe: true, magic: true, stun: 70 }, desc: 'Freeze the whole field, with a 70% stun.' } },
      { id: 'frostcrown', name: 'Frostcrown Oracle', color: '#d0f4ff', desc: 'Sees the future written in the frost.', passive: { magPct: 17, defPct: 8, hpPct: 6 },
        a: { id: 'fc_crown', name: 'Crown of Winter', mp: 58, eff: { mult: 2.8, aoe: true, magic: true, stun: 45, shield: 25 }, per: { mult: 0.35 }, desc: 'Ice crashes down on every foe and armors you.' },
        p: { id: 'fc_sight', name: 'Far Frost', per: { magPct: 5, mpRegen: 1 }, desc: 'More skill power and MP each turn.' },
        perk: { restPlus: 20 }, perkText: 'Winter rest: dungeon rest camps heal 20% more.',
        ab: { name: 'White Silence', mp: 70, eff: { mult: 4.6, magic: true, ignoreDef: true, weak: 3 }, desc: 'One silent blast through any armor.' } }]],
    ['lightwarden', [
      { id: 'dawnkeeper', name: 'Dawnkeeper', color: '#fff08a', desc: 'Keeps the first light burning through the longest night.', passive: { hpPct: 10, defPct: 6 },
        a: { id: 'dk_flare', name: 'Dawn Flare', mp: 36, eff: { mult: 2.6, magic: true, heal: 20 }, per: { mult: 0.3, heal: 4 }, desc: 'A flash of dawn that strikes and heals.' },
        p: { id: 'dk_grace', name: 'Grace', per: { hpPct: 4, mpRegen: 1 }, desc: 'More HP and MP each turn.' },
        perk: { bondPlus: 15 }, perkText: 'Warm heart: bond with your Mythos grows 15% faster.',
        ab: { name: 'Sanctuary', mp: 50, eff: { heal: 30, shield: 30, def: 25, turns: 3 }, desc: 'Heal 30%, a barrier and 25% less damage for 3 turns.' } },
      { id: 'radiantsaint', name: 'Radiant Saint', color: '#fff5b0', desc: 'Walks in a light that heals friends and burns foes.', passive: { magPct: 10, hpPct: 10 },
        a: { id: 'rs_halo', name: 'Halo Burst', mp: 46, eff: { mult: 2.0, aoe: true, magic: true, heal: 20 }, per: { mult: 0.25 }, desc: 'A ring of light over every foe that heals you.' },
        p: { id: 'rs_vow', name: "Saint's Vow", per: { hpPct: 4, allyHp: 6 }, desc: 'More HP for you and your Mythos.' },
        perk: { restPlus: 20 }, perkText: 'Blessed camp: dungeon rest camps heal 20% more.',
        ab: { name: 'Judgment Light', mp: 58, eff: { mult: 3.8, magic: true, weak: 2 }, desc: 'A pillar of light at 3.8x that weakens the foe.' } },
      { id: 'everdawn', name: 'Everdawn Saint', color: '#ffffff', desc: 'A dawn that will never set again.', passive: { hpPct: 15, magPct: 12, defPct: 8 },
        a: { id: 'ed_dawn', name: 'Endless Dawn', mp: 58, eff: { mult: 2.6, aoe: true, magic: true, heal: 30, shield: 20 }, per: { mult: 0.3 }, desc: 'Sunrise over the field: strike all, heal and shield.' },
        p: { id: 'ed_light', name: 'Undimmed', per: { hpPct: 5, defPct: 3 }, desc: 'More HP and defense.' },
        perk: { bondPlus: 15 }, perkText: 'Beacon: bond with your Mythos grows 15% faster.',
        ab: { name: 'Second Sunrise', mp: 72, eff: { heal: 50, shield: 40, allyAtk: 40, turns: 3 }, desc: 'Heal 50%, a big barrier and stronger Mythos for 3 turns.' } }]],
    ['bastion', [
      { id: 'ironcolossus', name: 'Gormun', color: '#c8a878', desc: 'A walking fortress that nothing moves.', passive: { defPct: 12, hpPct: 8 },
        a: { id: 'ic_slam', name: 'Colossus Slam', mp: 36, eff: { mult: 2.6, stun: 45 }, per: { mult: 0.3 }, desc: 'A crushing slam that can stun.' },
        p: { id: 'ic_plate', name: 'Plated', per: { defPct: 4, hpPct: 4 }, desc: 'More defense and HP.' },
        perk: { meritPlus: 10 }, perkText: 'Pillar of the guild: 10% more guild merit.',
        ab: { name: 'Unmovable', mp: 48, eff: { def: 60, shield: 25, turns: 3 }, desc: '60% less damage and a barrier for 3 turns.' } },
      { id: 'mountainheart', name: 'Mountainheart', color: '#d8b888', desc: 'Has the patience and weight of a mountain.', passive: { hpPct: 14, defPct: 8 },
        a: { id: 'mh_wrath', name: "Mountain's Wrath", mp: 44, eff: { mult: 1.9, aoe: true, stun: 35 }, per: { mult: 0.25 }, desc: 'The ground heaves under every foe.' },
        p: { id: 'mh_stone', name: 'Living Stone', per: { hpPct: 5, defPct: 3 }, desc: 'More HP and defense.' },
        perk: { expFast: 10 }, perkText: 'Sure roads: guild expeditions finish 10% faster.',
        ab: { name: 'Avalanche', mp: 58, eff: { mult: 3.4, weak: 2, stun: 30 }, desc: 'Bury one foe at 3.4x and weaken it.' } },
      { id: 'worldpillar', name: 'World Pillar', color: '#ecd0a0', desc: 'Some say the sky rests on these shoulders.', passive: { hpPct: 18, defPct: 12, atkPct: 6 },
        a: { id: 'wp_pillar', name: 'Pillar of the World', mp: 54, eff: { mult: 2.4, aoe: true, stun: 40, shield: 30 }, per: { mult: 0.3 }, desc: 'Strike all foes and raise a stone barrier.' },
        p: { id: 'wp_root', name: 'Deep Roots', per: { hpPct: 5, defPct: 4 }, desc: 'More HP and defense.' },
        perk: { meritPlus: 10 }, perkText: 'Cornerstone: 10% more guild merit.',
        ab: { name: 'Earthen Aegis', mp: 70, eff: { def: 50, shield: 40, heal: 25, allyAtk: 30, turns: 3 }, desc: 'Less damage, a barrier, a heal and stronger Mythos for 3 turns.' } }]],
    ['deadeye', [
      { id: 'stormsight', name: 'Stormsight', color: '#8ae0ff', desc: 'Reads the wind and the storm before the shot.', passive: { crit: 6, atkPct: 8 },
        a: { id: 'ss_bolt', name: 'Thunder Shot', mp: 38, eff: { mult: 3.2, crit: 30, stun: 30 }, per: { mult: 0.4 }, desc: 'An arrow wrapped in lightning.' },
        p: { id: 'ss_eye', name: 'Storm Eye', per: { crit: 2, critDmg: 6 }, desc: 'More crits that hit harder.' },
        perk: { chestPlus: 10 }, perkText: 'Sharp eye: map chests give 10% more crystals.',
        ab: { name: 'Chain Lightning', mp: 48, eff: { mult: 1.5, aoe: true, stun: 30 }, desc: 'Lightning jumps through every foe.' } },
      { id: 'skypiercer', name: 'Skypiercer', color: '#a8ecff', desc: 'Has shot birds from beyond the clouds.', passive: { critDmg: 25, crit: 4 },
        a: { id: 'sp_lance', name: 'Sky Lance', mp: 46, eff: { mult: 4.0, ignoreDef: true, crit: 30 }, per: { mult: 0.45 }, desc: 'A shot that falls from the sky through any armor.' },
        p: { id: 'sp_wind', name: 'Tailwind', per: { double: 3, crit: 2 }, desc: 'More double strikes and crits.' },
        perk: { sealSave: 10 }, perkText: 'Steady aim: 10% chance a Binding Seal is not used up.',
        ab: { name: 'Arrow Storm', mp: 58, eff: { mult: 0.9, hits: 5, aoe: true }, desc: 'Five volleys over the whole field.' } },
      { id: 'horizonbreaker', name: 'Horizon Breaker', color: '#d8f6ff', desc: 'No distance is too far for this bow.', passive: { atkPct: 12, crit: 8, critDmg: 30 },
        a: { id: 'hb_break', name: 'Break the Horizon', mp: 56, eff: { mult: 5.2, ignoreDef: true, crit: 50 }, per: { mult: 0.6 }, desc: 'One arrow from the edge of the world.' },
        p: { id: 'hb_far', name: 'Farsight', per: { crit: 2, atkPct: 4 }, desc: 'More crits and attack.' },
        perk: { chestPlus: 10 }, perkText: 'Far sight: map chests give 10% more crystals.',
        ab: { name: 'Stormfall Volley', mp: 70, eff: { mult: 2.4, aoe: true, crit: 30, stun: 35 }, desc: 'A storm of arrows over every foe.' } }]],
    ['spiritherald', [
      { id: 'wildsoul', name: 'Wildsoul Herald', color: '#9af0c0', desc: 'Every wild Mythos answers this voice.', passive: { allyAtk: 20, allyHp: 10 },
        a: { id: 'ws_call', name: 'Wild Call', mp: 36, eff: { allyAtk: 90, heal: 15, turns: 3 }, per: { allyAtk: 15 }, desc: 'Your Mythos hit far harder for 3 turns, and you heal.' },
        p: { id: 'ws_kin', name: 'Kinship', per: { allyHp: 6, allyAtk: 6 }, desc: 'Tougher, stronger Mythos.' },
        perk: { spiritXp: 10 }, perkText: 'Wild teacher: your Mythos earn 10% more experience.',
        ab: { name: 'Pack Ward', mp: 48, eff: { shield: 30, allyAtk: 50, turns: 3 }, desc: 'A barrier and stronger Mythos for 3 turns.' } },
      { id: 'primalchoir', name: 'Primal Choir', color: '#b0f6d0', desc: 'Sings the oldest songs of the Mythos.', passive: { allyAtk: 28, mpRegen: 2 },
        a: { id: 'pc_song', name: 'Primal Song', mp: 44, eff: { mult: 1.8, aoe: true, magic: true, allyAtk: 80, turns: 3 }, per: { mult: 0.2, allyAtk: 10 }, desc: 'A song that strikes all foes and stirs your Mythos.' },
        p: { id: 'pc_echo', name: 'Echo', per: { allyAtk: 8 }, desc: 'Your Mythos deal more damage.' },
        perk: { catchPlus: 5 }, perkText: 'Old song: +5% chance to catch wild Mythos.',
        ab: { name: 'Chorus Heal', mp: 56, eff: { heal: 35, allyAtk: 40, turns: 2 }, desc: 'Heal 35% and stronger Mythos for 2 turns.' } },
      { id: 'mythcrown', name: 'Mythcrown Warden', color: '#d0fff0', desc: 'Wears the trust of every Mythos as a crown.', passive: { allyAtk: 40, allyHp: 15, hpPct: 6 },
        a: { id: 'mc_crown', name: 'Crown of Mythos', mp: 54, eff: { mult: 2.2, aoe: true, magic: true, allyAtk: 140, shield: 20, turns: 4 }, per: { mult: 0.3, allyAtk: 15 }, desc: 'Strike every foe and lift your Mythos to their peak.' },
        p: { id: 'mc_heart', name: 'Heart of the Wild', per: { allyAtk: 8, allyHp: 6 }, desc: 'Stronger, tougher Mythos.' },
        perk: { spiritXp: 10 }, perkText: 'Crowned teacher: your Mythos earn 10% more experience.',
        ab: { name: 'Grand Summons', mp: 70, eff: { allyAtk: 120, heal: 25, shield: 25, turns: 3 }, desc: 'Your Mythos at full might, plus a heal and a barrier, for 3 turns.' } }]]
  ];
  LATE_CLS.forEach(function (ln) {
    var prev = ln[0];
    ln[1].forEach(function (d, i) {
      C[d.id] = { name: d.name, tier: 4 + i, from: prev, color: d.color, next: [], desc: d.desc, passive: d.passive, skills: [d.a, { id: d.p.id, name: d.p.name, passive: true, per: d.p.per, desc: d.p.desc }] };
      C[prev].next = [d.id];
      d.a.per = d.a.per || {};
      prev = d.id;
    });
  });
  Object.keys(C).forEach(function (k) { C[k].id = k; });
  var BASES = ['warrior', 'rogue', 'mage', 'guardian', 'ranger'];
  var SKILL_INDEX = {};
  // v1.7: class skills carry an element (v4.5: seven elements, see BEATS in engine.js).
  var CLASS_EL = { mage: 'fire', pyromancer: 'fire', infernosage: 'fire', frostweaver: 'frost', glaciersage: 'frost',
    guardian: 'light', paladin: 'light', lightwarden: 'light', rogue: 'shadow', shadowblade: 'shadow', nightstalker: 'shadow',
    ranger: 'storm', marksman: 'storm', deadeye: 'storm', beastcaller: 'storm', spiritherald: 'light', duelist: 'water', bladedancer: 'water', juggernaut: 'earth', bastion: 'earth',
    berserker: 'fire', bloodreaver: 'shadow' };
  Object.keys(C).forEach(function (k) { if (C[k].tier > 3 && !CLASS_EL[k]) { var up = C[k]; while (up && up.tier > 3) up = C[up.from]; if (up && CLASS_EL[up.id]) CLASS_EL[k] = CLASS_EL[up.id]; } });
  Object.keys(C).forEach(function (k) { C[k].skills.forEach(function (sk) { sk.cls = k; SKILL_INDEX[sk.id] = sk; if (!sk.passive && CLASS_EL[k]) sk.el = CLASS_EL[k]; }); });

  function ensure(s) {
    var p = s.player;
    if (!p.cls) p.cls = [];
    if (!p.jobs) { try { jobs(s); } catch (e) { } }
    if (!p.skills) p.skills = {};
    if (p.sp === undefined) p.sp = Math.max(0, Math.floor(E._i.plv(s)) - 4);
    if (!p.legacy) p.legacy = [];
    if (!p.prestige) p.prestige = 0;
    return p;
  }
  // ---------- v3.0 prestige: start a new class line at Lv 1 and keep every skill from earlier lines ----------
  // v7.5: prestige opens at Lv 150 (new scale) and pays more the higher you climb first: +2 to every stat, +1 more for each 25 levels past 150 (up to +6 at Lv 250)
  var PRESTIGE_LEVEL = 80, PRESTIGE_STATS = 2, MAX_PRESTIGE = 8;
  function prestigeStats(s) { var L = (s.player && s.player.level) || 1; return PRESTIGE_STATS + Math.max(0, Math.min(4, Math.floor((L - 150) / 25))); }
  function masterOf(id) { var c = C[id]; while (c && c.next && c.next.length) c = C[c.next[0]]; return c ? c.id : id; }
  function mastersUnder(id) {
    var c = C[id]; if (!c) return [];
    if (c.tier >= 3) { while (c && c.tier > 3) c = C[c.from]; return c ? [c.id] : []; }
    var out = []; c.next.forEach(function (n) { out = out.concat(mastersUnder(n)); }); return out;
  }
  function doneMasters(s) { return ensure(s).legacy.filter(function (id) { return C[id] && C[id].tier === 3; }); }
  function stillOpen(s, id) { var done = doneMasters(s); return mastersUnder(id).some(function (m) { return done.indexOf(m) < 0; }); }
  function canPrestige(s) {
    var p = ensure(s);
    if (p.prestige >= MAX_PRESTIGE) return { ok: false, why: 'You have reached the highest prestige.' };
    if (p.cls.length < 3) return { ok: false, why: 'Reach a master class (third job change at Lv ' + E.showLv(TIER_LEVEL[3]) + ') first.' };
    if (E._i.plv(s) < PRESTIGE_LEVEL) return { ok: false, why: 'Reach Lv ' + E.showLv(PRESTIGE_LEVEL) + ' first.' };
    var left = BASES.filter(function (b) { return stillOpen({ player: { legacy: p.legacy.concat(p.cls) } }, b); });
    if (!left.length) return { ok: false, why: 'You have mastered every class line.' };
    return { ok: true };
  }
  function prestige(s) {
    var c = canPrestige(s); if (!c.ok) return c;
    var p = ensure(s);
    p.cls.forEach(function (id) { if (p.legacy.indexOf(id) < 0) p.legacy.push(id); });
    p.peakLevel = Math.max(p.peakLevel || 0, p.level);
    p.cls = []; p.level = 1; p.xp = 0; p.sp = 0;
    p.prestige += 1;
    var gain = prestigeStats(s);
    E.STATS.forEach(function (k) { p.stats[k] = Math.min(E.STAT_CAP || 150, p.stats[k] + gain); });
    E.logMsg(s, 'PRESTIGE ' + p.prestige + ': you start a new class line at Lv 1, keeping every skill you learned. +' + gain + ' to every stat.');
    return { ok: true, prestige: p.prestige, gain: gain };
  }
  function legacyPath(s) { return ensure(s).legacy.filter(function (id) { return !!C[id]; }); }
  function path(s) { return ensure(s).cls.slice(); }
  function className(s) { var pa = path(s); return pa.length ? C[pa[pa.length - 1]].name : 'Hunter'; }
  function classColor(s) { var pa = path(s); return pa.length ? C[pa[pa.length - 1]].color : '#7fd4ff'; }
  /** What the player may pick now: { tier, options } or null. */
  function choice(s) {
    var p = ensure(s), pa = p.cls;
    var tier = pa.length + 1;
    if (tier > MAX_TIER || E._i.plv(s) < TIER_LEVEL[tier]) return null;
    if (tier > 1 && jobLvl(s, pa[pa.length - 1]) < JOB_REQ[tier]) return null;
    var opts = (tier === 1 ? BASES : C[pa[pa.length - 1]].next).filter(function (id) { return stillOpen(s, id); });
    return opts.length ? { tier: tier, options: opts } : null;
  }
  function nextUnlock(s) {
    var pa = path(s), tier = pa.length + 1;
    if (tier > MAX_TIER) return null;
    var cur = pa[pa.length - 1];
    return { tier: tier, level: TIER_LEVEL[tier], job: tier > 1 ? { id: cur, name: C[cur].name, need: JOB_REQ[tier], have: jobLvl(s, cur) } : null };
  }
  function choose(s, id) {
    var c = choice(s);
    if (!c || c.options.indexOf(id) < 0) return false;
    s.player.cls.push(id);
    var J = jobs(s); if (!J[id]) J[id] = { lvl: 1, xp: 0 };
    E.logMsg(s, 'Job change: you are now a ' + C[id].name + '.');
    return true;
  }
  function rank(s, id) { return ensure(s).skills[id] || 0; }
  function upgradeCost(r) { return r + 1; }
  function canUpgrade(s, id) {
    var sk = SKILL_INDEX[id], r = rank(s, id);
    return !!sk && path(s).indexOf(sk.cls) >= 0 && r < MAX_SKILL_RANK && s.player.sp >= upgradeCost(r);
  }
  function upgrade(s, id) {
    if (!canUpgrade(s, id)) return false;
    var r = rank(s, id);
    s.player.sp -= upgradeCost(r);
    s.player.skills[id] = r + 1;
    return true;
  }
  function reset(s) {
    var p = ensure(s);
    if (!p.cls.length || p.crystals < RESET_COST) return false;
    p.crystals -= RESET_COST;
    var refund = 0;
    var legacySk = {};
    legacyPath(s).forEach(function (id) { C[id].skills.forEach(function (sk) { if (p.skills[sk.id] && p.cls.indexOf(id) < 0) legacySk[sk.id] = p.skills[sk.id]; }); });
    Object.keys(p.skills).forEach(function (k) { if (legacySk[k]) return; for (var r = 0; r < p.skills[k]; r++) refund += upgradeCost(r); });
    p.sp += refund; p.skills = legacySk; p.cls = [];
    E.logMsg(s, 'Your class path was reforged. ' + refund + ' skill points returned.');
    return true;
  }
  /** Sum of class passives and passive skill ranks on the current path. */
  function bonus(s) {
    var out = {};
    function add(o, m) { Object.keys(o).forEach(function (k) { out[k] = (out[k] || 0) + o[k] * (m || 1); }); }
    path(s).forEach(function (id) {
      var c = C[id]; add(c.passive, 1 + 0.02 * Math.max(0, jobLvl(s, id) - 1));
      c.skills.forEach(function (sk) { var r = rank(s, sk.id); if (sk.passive && r) add(sk.per, r); });
    });
    legacyPath(s).forEach(function (id) {
      if (path(s).indexOf(id) >= 0) return;
      var c = C[id]; add(c.passive, 0.5);
      c.skills.forEach(function (sk) { var r = rank(s, sk.id); if (sk.passive && r) add(sk.per, r); });
    });
    var mseen = {};
    path(s).concat(legacyPath(s)).forEach(function (id) { if (mseen[id]) return; mseen[id] = true; if (jobLvl(s, id) >= JOB_MASTER_AT) add(JOB_MASTERY, 1); });
    Object.keys(out).forEach(function (k) { out[k] = Math.round(out[k] * 10) / 10; });
    return out;
  }
  /** Active class skills the player has learned, with effects scaled to rank. */
  function activeSkills(s) {
    var out = [], seen = {};
    path(s).concat(legacyPath(s)).forEach(function (id) {
      if (seen[id]) return; seen[id] = true;
      C[id].skills.forEach(function (sk) {
        var r = rank(s, sk.id);
        if (sk.passive || !r) return;
        var eff = {};
        Object.keys(sk.eff).forEach(function (k) {
          var v = sk.eff[k];
          eff[k] = typeof v === 'number' ? Math.round((v + (sk.per[k] || 0) * (r - 1)) * 100) / 100 : v;
        });
        out.push({ id: sk.id, name: sk.name, mp: sk.mp, eff: eff, cls: true, rank: r, color: C[id].color, desc: sk.desc, el: sk.el || '', legacy: path(s).indexOf(id) < 0 });
      });
    });
    return out.concat(jobAbilities(s));
  }
  function onLevel(s, level, events) {
    ensure(s);
    // v7.3: above Lv 10 the hero gains a skill point and job changes on the old scale (one per two levels)
    var e0 = E.effLv(level - 1), e1 = E.effLv(level);
    if (e1 >= 5) s.player.sp += Math.floor(e1) - Math.floor(Math.max(4, e0));
    Object.keys(TIER_LEVEL).forEach(function (t) { t = +t; if (TIER_LEVEL[t] > e0 && TIER_LEVEL[t] <= e1) events.push({ type: 'jobchange', tier: t }); });
  }
  function effText(sk, r) {
    r = Math.max(1, r || 1);
    var rnd = function (v) { return Math.round(v * 100) / 100; };
    var e = {};
    if (sk.passive) { Object.keys(sk.per).forEach(function (k) { e[k] = rnd(sk.per[k] * r); }); return passiveText(e); }
    Object.keys(sk.eff).forEach(function (k) { var v = sk.eff[k]; e[k] = typeof v === 'number' ? rnd(v + (sk.per[k] || 0) * (r - 1)) : v; });
    var parts = [];
    if (e.mult) parts.push(e.mult + 'x damage' + (e.hits > 1 ? ' x' + e.hits + ' hits' : '') + (e.aoe ? ' to all' : '') + (e.magic ? ' (skill power)' : ''));
    if (e.ignoreDef) parts.push('ignores defense');
    if (e.crit) parts.push('+' + e.crit + '% crit chance');
    if (e.burn) parts.push('burns ' + e.burn + '% of attack per turn');
    if (e.stun) parts.push(e.stun + '% stun');
    if (e.lifesteal) parts.push('heals ' + e.lifesteal + '% of damage');
    if (e.heal) parts.push('heals ' + e.heal + '% HP');
    if (e.shield) parts.push(e.shield + '% HP shield');
    if (e.weak) parts.push('weakens enemies');
    if (e.atk && !e.mult) parts.push((e.atk > 0 ? '+' : '') + e.atk + '% attack');
    if (e.def) parts.push(e.def > 0 ? e.def + '% less damage taken' : (-e.def) + '% more damage taken');
    if (e.dodge) parts.push('+' + e.dodge + '% dodge');
    if (e.allyAtk) parts.push('+' + e.allyAtk + '% Mythos damage');
    if (e.turns) parts.push('for ' + e.turns + ' turns');
    return parts.join(', ');
  }
  var PLABEL = { freeCall: ' free Mythos swap a battle (Kindred Call)', atkPct: '% attack', defPct: '% defense', hpPct: '% HP', mpPct: '% MP', magPct: '% skill power', crit: '% crit', dodge: '% dodge',
    double: '% double strike', mpRegen: ' MP per turn', find: '% crystals found', lifesteal: '% lifesteal', critDmg: '% crit damage',
    allyAtk: '% Mythos damage', allyHp: '% Mythos HP', allySlots: '0% Mythos power' };
  function passiveText(o) { return Object.keys(o).map(function (k) { return '+' + o[k] + (PLABEL[k] || ' ' + k); }).join(', '); }

  // ---------- v5.1: job levels. Every class levels on its own, has its own job ability, and a use outside battle. ----------
  var JOB_MAX = 20, JOB_REQ = { 2: 10, 3: 15, 4: 15, 5: 15, 6: 15 }, JOB_ABILITY_AT = 10, JOB_PERK_AT = 5;
  // v7.5: two more job milestones. Job Lv 15: the job ability grows 20% stronger. Job Lv 20: a lasting mastery bonus that stays with you on later classes and prestige lines.
  var JOB_ADEPT_AT = 15, JOB_MASTER_AT = 20, JOB_MASTERY = { atkPct: 3, hpPct: 3, magPct: 3 };
  // perk keys: energySave chestPlus meritPlus expFast shopDisc sealSave catchPlus spiritXp essPlus restPlus bondPlus (all in %)
  var JOBS = {
    warrior: { perk: { energySave: 15 }, perkText: 'Hardy: 15% of wild fights cost no energy.', ab: { id: 'j_warrior', name: 'Shield Bash', mp: 16, eff: { mult: 1.3, stun: 60 }, desc: 'Bash with your guard up: 1.3x damage and a 60% stun.' } },
    berserker: { perk: { chestPlus: 25 }, perkText: 'Smash and grab: map chests give 25% more crystals.', ab: { id: 'j_berserker', name: 'Rampage', mp: 26, eff: { mult: 0.8, hits: 4, lifesteal: 15 }, desc: 'Four wild swings at 0.8x that heal you a little.' } },
    bloodreaver: { perk: { energySave: 25 }, perkText: 'Endless hunt: 25% of wild fights cost no energy.', ab: { id: 'j_bloodreaver', name: 'Sanguine Tide', mp: 40, eff: { mult: 1.8, aoe: true, lifesteal: 25 }, desc: 'A red wave: 1.8x damage to all, healing for a quarter of it.' } },
    warlord: { perk: { meritPlus: 20 }, perkText: 'Born leader: 20% more guild merit.', ab: { id: 'j_warlord', name: 'Rally', mp: 24, eff: { heal: 18, allyAtk: 40, turns: 2 }, desc: 'Heal 18% and your Mythos hit 40% harder for 2 turns.' } },
    warmarshal: { perk: { expFast: 25 }, perkText: 'Field marshal: guild expeditions finish 25% faster.', ab: { id: 'j_warmarshal', name: 'Phalanx', mp: 42, eff: { shield: 35, allyAtk: 40, turns: 3 }, desc: 'A 35% HP barrier and stronger Mythos for 3 turns.' } },
    rogue: { perk: { shopDisc: 10 }, perkText: 'Haggler: 10% off in every shop.', ab: { id: 'j_rogue', name: 'Pickpocket Strike', mp: 14, eff: { mult: 1.4, crit: 30 }, desc: 'A quick cut at 1.4x with +30% crit chance.' } },
    duelist: { perk: { chestPlus: 20 }, perkText: 'Keen eye: map chests give 20% more crystals.', ab: { id: 'j_duelist', name: 'Flurry Lunge', mp: 24, eff: { mult: 1.1, hits: 3, crit: 15 }, desc: 'Three lunges at 1.1x with sharper crits.' } },
    bladedancer: { perk: { energySave: 20 }, perkText: 'Light step: 20% of wild fights cost no energy.', ab: { id: 'j_bladedancer', name: 'Petal Storm', mp: 38, eff: { mult: 1.2, hits: 2, aoe: true }, desc: 'Two spinning cuts across every enemy.' } },
    shadowblade: { perk: { sealSave: 25 }, perkText: 'Sleight of hand: 25% chance a Binding Seal is not used up.', ab: { id: 'j_shadowblade', name: 'Smoke Bomb', mp: 22, eff: { dodge: 45, weak: 2, turns: 2 }, desc: 'Vanish in smoke: +45% dodge and weakened enemies for 2 turns.' } },
    nightstalker: { perk: { catchPlus: 10 }, perkText: 'Silent approach: +10% chance to catch wild Mythos.', ab: { id: 'j_nightstalker', name: 'Death Mark', mp: 44, eff: { mult: 3.2, ignoreDef: true }, desc: 'One perfect strike: 3.2x damage through any armor.' } },
    mage: { perk: { spiritXp: 10 }, perkText: 'Tutor: your Mythos earn 10% more experience.', ab: { id: 'j_mage', name: 'Arcane Missiles', mp: 20, eff: { mult: 0.7, hits: 3, magic: true }, desc: 'Three bolts of skill power at 0.7x each.' } },
    pyromancer: { perk: { essPlus: 25 }, perkText: 'Ember harvest: 25% chance for double essence.', ab: { id: 'j_pyromancer', name: 'Firewall', mp: 32, eff: { mult: 1.0, aoe: true, magic: true, burn: 45 }, desc: 'A wall of flame: hits all and burns hard.' } },
    infernosage: { perk: { spiritXp: 20 }, perkText: 'Master tutor: your Mythos earn 20% more experience.', ab: { id: 'j_infernosage', name: 'Sunfall', mp: 50, eff: { mult: 2.4, aoe: true, magic: true, burn: 50 }, desc: 'A falling star: 2.4x skill power to all, with burns.' } },
    frostweaver: { perk: { restPlus: 50 }, perkText: 'Cold comfort: dungeon rest camps heal 50% more.', ab: { id: 'j_frostweaver', name: 'Ice Prison', mp: 28, eff: { mult: 1.1, magic: true, stun: 70 }, desc: 'Freeze one foe solid: 1.1x and a 70% stun.' } },
    glaciersage: { perk: { essPlus: 40 }, perkText: 'Crystal harvest: 40% chance for double essence.', ab: { id: 'j_glaciersage', name: 'Absolute Zero', mp: 48, eff: { shield: 30, weak: 3, mult: 1.4, aoe: true, magic: true }, desc: 'Freeze the field: hits all, weakens them and shields you.' } },
    guardian: { perk: { restPlus: 30 }, perkText: 'Camp keeper: dungeon rest camps heal 30% more.', ab: { id: 'j_guardian', name: 'Taunting Roar', mp: 18, eff: { def: 35, weak: 2, turns: 2 }, desc: 'Take 35% less damage and weaken enemies for 2 turns.' } },
    paladin: { perk: { bondPlus: 30 }, perkText: 'Kind heart: bond with your Mythos grows 30% faster.', ab: { id: 'j_paladin', name: 'Holy Smite', mp: 26, eff: { mult: 1.6, magic: true, heal: 12 }, desc: 'Strike with light for 1.6x skill power and heal 12%.' } },
    lightwarden: { perk: { bondPlus: 50 }, perkText: 'Beloved: bond with your Mythos grows 50% faster.', ab: { id: 'j_lightwarden', name: 'Dawn Aegis', mp: 46, eff: { heal: 25, shield: 30, allyAtk: 30, turns: 3 }, desc: 'Heal 25%, a 30% barrier and stronger Mythos for 3 turns.' } },
    juggernaut: { perk: { meritPlus: 15 }, perkText: 'Reliable: 15% more guild merit.', ab: { id: 'j_juggernaut', name: 'Earthshaker', mp: 30, eff: { mult: 1.3, aoe: true, stun: 35 }, desc: 'Slam the ground: 1.3x to all with a 35% stun.' } },
    bastion: { perk: { expFast: 20 }, perkText: 'Quartermaster: guild expeditions finish 20% faster.', ab: { id: 'j_bastion', name: 'Iron Citadel', mp: 44, eff: { def: 55, shield: 20, allyAtk: 25, turns: 3 }, desc: '55% less damage, a barrier and stronger Mythos for 3 turns.' } },
    ranger: { perk: { catchPlus: 8 }, perkText: 'Tracker: +8% chance to catch wild Mythos.', ab: { id: 'j_ranger', name: 'Volley', mp: 18, eff: { mult: 0.9, aoe: true }, desc: 'A rain of arrows across every enemy.' } },
    marksman: { perk: { sealSave: 20 }, perkText: 'Sure hand: 20% chance a Binding Seal is not used up.', ab: { id: 'j_marksman', name: 'Pinning Shot', mp: 26, eff: { mult: 1.7, stun: 50 }, desc: 'A shot that pins its target: 1.7x and a 50% stun.' } },
    deadeye: { perk: { chestPlus: 30 }, perkText: 'Treasure sight: map chests give 30% more crystals.', ab: { id: 'j_deadeye', name: 'Heartseeker', mp: 44, eff: { mult: 2.8, crit: 60, ignoreDef: true }, desc: '2.8x through armor with +60% crit chance.' } },
    beastcaller: { perk: { catchPlus: 12 }, perkText: 'Wild friend: +12% chance to catch wild Mythos.', ab: { id: 'j_beastcaller', name: 'Pack Howl', mp: 24, eff: { allyAtk: 50, heal: 10, turns: 3 }, desc: 'Your Mythos hit 50% harder for 3 turns, and you heal 10%.' } },
    spiritherald: { perk: { spiritXp: 25 }, perkText: 'Mythos herald: your Mythos earn 25% more experience.', ab: { id: 'j_spiritherald', name: 'Chorus of Mythos', mp: 46, eff: { allyAtk: 80, shield: 20, turns: 3 }, desc: 'Your Mythos hit 80% harder for 3 turns, and you gain a 20% barrier.' } }
  };
  LATE_CLS.forEach(function (ln) { ln[1].forEach(function (d) { JOBS[d.id] = { perk: d.perk, perkText: d.perkText, ab: { id: 'j_' + d.id, name: d.ab.name, mp: d.ab.mp, eff: d.ab.eff, desc: d.ab.desc } }; }); });
  // balance: perks from several classes on one path stack, up to these caps
  var PERK_CAP = { energySave: 30, chestPlus: 50, shopDisc: 20, sealSave: 40, catchPlus: 20, spiritXp: 40, essPlus: 50, restPlus: 80, bondPlus: 80, meritPlus: 35, expFast: 40 };
  function jobNeed(l) { return 40 + 15 * l; }
  function jobs(s) {
    var p = s.player;
    if (!p.jobs) {
      p.jobs = {};
      // older saves: classes already passed count as meeting the next step; the current one starts where your level suggests
      (p.cls || []).forEach(function (id, i, a) {
        var t = i + 1, lvl = i < a.length - 1 ? JOB_REQ[t + 1] : Math.max(1, Math.min(JOB_MAX, 1 + Math.floor((E._i.plv(s) - TIER_LEVEL[t]) / 2)));
        p.jobs[id] = { lvl: lvl, xp: 0 };
      });
      (p.legacy || []).forEach(function (id) { if (!p.jobs[id]) p.jobs[id] = { lvl: 15, xp: 0 }; });
    }
    return p.jobs;
  }
  function jobOf(s, id) { var J = jobs(s); return J[id] || { lvl: id && path(s).indexOf(id) >= 0 ? 1 : 0, xp: 0 }; }
  function jobLvl(s, id) { return jobOf(s, id).lvl || 0; }
  function curClass(s) { var pa = path(s); return pa.length ? pa[pa.length - 1] : null; }
  /** Job experience follows hero experience: each 1% of a hero level is 1 job XP for your current class. */
  function gainJobXp(s, amt, events) {
    var id = curClass(s); if (!id || amt <= 0) return;
    var J = jobs(s), j = J[id] || (J[id] = { lvl: 1, xp: 0 });
    if (j.lvl >= JOB_MAX) { j.xp = 0; return; }
    var need = E.xpOld ? E.xpOld(E._i.plv(s)) : 100;
    j.xp += Math.max(1, Math.round(amt / need * 100));
    while (j.lvl < JOB_MAX && j.xp >= jobNeed(j.lvl)) {
      j.xp -= jobNeed(j.lvl); j.lvl += 1;
      if (events) events.push({ type: 'joblevel', cls: id, name: C[id].name, lvl: j.lvl, perk: j.lvl === JOB_PERK_AT, ability: j.lvl === JOB_ABILITY_AT, ready: (C[id].next || []).length && JOB_REQ[C[id].tier + 1] === j.lvl, adept: j.lvl === JOB_ADEPT_AT, master: j.lvl === JOB_MASTER_AT });
    }
    if (j.lvl >= JOB_MAX) j.xp = 0;
  }
  /** Sum of the out-of-battle perks from every class on your path (and earlier prestige lines) at job Lv 5+. */
  function jobPerk(s, key) {
    var n = 0, seen = {};
    path(s).concat(legacyPath(s)).forEach(function (id) {
      if (seen[id]) return; seen[id] = true;
      var J = JOBS[id]; if (J && J.perk[key] && jobLvl(s, id) >= JOB_PERK_AT) n += J.perk[key];
    });
    return Math.min(n, PERK_CAP[key] || n);
  }
  function jobAbilities(s) {
    var out = [], seen = {};
    path(s).concat(legacyPath(s)).forEach(function (id) {
      if (seen[id]) return; seen[id] = true;
      var J = JOBS[id]; if (!J || jobLvl(s, id) < JOB_ABILITY_AT) return;
      var a = J.ab, ad = jobLvl(s, id) >= JOB_ADEPT_AT, eff = a.eff;
      if (ad) { eff = {}; Object.keys(a.eff).forEach(function (k) { var v = a.eff[k]; eff[k] = typeof v === 'number' && k !== 'turns' && k !== 'hits' && k !== 'weak' ? Math.round(v * 1.2 * 100) / 100 : v; }); }
      out.push({ id: a.id, name: a.name, mp: a.mp, eff: eff, cls: true, rank: ad ? 2 : 1, color: C[id].color, desc: a.desc, el: '', job: true });
    });
    return out;
  }
  E.CLASSES = C; E.CLASS_BASES = BASES; E.CLASS_TIER_LEVEL = TIER_LEVEL; E.MAX_SKILL_RANK = MAX_SKILL_RANK; E.CLASS_RESET_COST = RESET_COST;
  E.classPath = path; E.className = className; E.classColor = classColor; E.classChoice = choice; E.classNextUnlock = nextUnlock;
  E.chooseClass = choose; E.skillRank = rank; E.skillUpgradeCost = upgradeCost; E.canUpgradeSkill = canUpgrade; E.upgradeSkill = upgrade;
  E.resetClass = reset; E.classBonus = bonus; E.classActiveSkills = activeSkills; E.skillEffText = effText; E.passiveText = passiveText;
  E.hooks.classBonus = bonus; E.hooks.onLevel = onLevel; E.hooks.findSkill = function (s, id) { return activeSkills(s).filter(function (x) { return x.id === id; })[0]; };
  E.hooks.ensure = ensure;
  E.hooks.onXp = gainJobXp;
  E.JOBS = JOBS; E.JOB_ADEPT_AT = JOB_ADEPT_AT; E.JOB_MASTER_AT = JOB_MASTER_AT; E.JOB_MASTERY = JOB_MASTERY; E.CLASS_MAX_TIER = MAX_TIER; E.CLASS_TIER_NAMES = TIER_NAMES; E.JOB_MAX = JOB_MAX; E.JOB_REQ = JOB_REQ; E.JOB_PERK_AT = JOB_PERK_AT; E.JOB_ABILITY_AT = JOB_ABILITY_AT;
  E.jobLvl = jobLvl; E.jobOf = jobOf; E.jobNeed = jobNeed; E.jobPerk = jobPerk; E.jobAbilities = jobAbilities; E.gainJobXp = gainJobXp;
  E.hooks.classEl = function (s) { var pa = path(s); for (var i = pa.length - 1; i >= 0; i--) if (CLASS_EL[pa[i]]) return CLASS_EL[pa[i]]; return ''; };
  E.canPrestige = canPrestige; E.prestige = prestige; E.legacyPath = legacyPath; E.PRESTIGE_LEVEL = PRESTIGE_LEVEL; E.PRESTIGE_STATS = PRESTIGE_STATS; E.prestigeStats = prestigeStats; E.MAX_PRESTIGE = MAX_PRESTIGE;
  E.CLASS_EL = CLASS_EL; E.classBase = function (s) { var pa = path(s); return pa.length ? pa[0] : ''; };
  return E;
});
