/* Ascend v3.7: spirit abilities.
   Battle: every spirit learns three abilities as it levels (Lv 5, 15 and 25), picked by its role and named for its element.
   It uses them on its own in battle when they help, each with a cooldown.
   Map: a spirit of each element that reaches Lv 10 teaches a field ability (cross water, pass mountains, ward off fights,
   lure wild spirits, fly to places you've been). Factory like classes.js. Original game design for Ascend. */
(function (root) {
  'use strict';
  function install(E) {
    var I = E._i, hooks = E.hooks, rng = I.rng;
    var LEARN = [5, 20, 40, 70, 100, 140, 180, 220]; // v7.5: eight abilities on the Lv 250 scale, each stronger than the last
    var EL_WORD = { fire: 'Blazing', water: 'Tidal', earth: 'Stone', frost: 'Frozen', storm: 'Thunder', light: 'Radiant', shadow: 'Umbral' };
    // k: what it does. m: damage multiplier. cd: turns between uses.
    var LADDER = {
      Striker: [{ n: 'Pounce', k: 'hit', m: 1.9, cd: 3 }, { n: 'Flurry', k: 'multi', m: 0.6, hits: 4, cd: 4 }, { n: 'Finishing Fang', k: 'finish', m: 3, cd: 5 }],
      Assassin: [{ n: 'Ambush', k: 'hit', m: 2.2, crit: true, cd: 4 }, { n: 'Venom Edge', k: 'hit', m: 1.4, st: 'poison', cd: 3 }, { n: 'Execution', k: 'finish', m: 4, cd: 5 }],
      Caster: [{ n: 'Burst', k: 'aoe', m: 0.9, stCh: 0.6, cd: 3 }, { n: 'Hex', k: 'weaken', turns: 2, cd: 5 }, { n: 'Cataclysm', k: 'aoe', m: 1.6, cd: 6 }],
      Tank: [{ n: 'Bulwark', k: 'shield', v: 15, cd: 4 }, { n: 'Provoke', k: 'provoke', turns: 2, cd: 5 }, { n: 'Aegis', k: 'shield', v: 30, cleanse: true, cd: 6 }],
      Guardian: [{ n: 'Bulwark', k: 'shield', v: 18, cd: 4 }, { n: 'Provoke', k: 'provoke', turns: 2, cd: 5 }, { n: 'Aegis', k: 'shield', v: 35, cleanse: true, cd: 6 }],
      Healer: [{ n: 'Mend', k: 'heal', v: 20, cd: 3 }, { n: 'Purify', k: 'heal', v: 10, cleanse: true, cd: 4 }, { n: 'Renewal', k: 'heal', v: 35, mp: 20, cd: 6 }],
      Brawler: [{ n: 'Slam', k: 'hit', m: 1.6, stun: 0.3, cd: 3 }, { n: 'Rampage', k: 'multi', m: 0.8, hits: 3, cd: 4 }, { n: 'Earthshaker', k: 'aoe', m: 1.2, stun: 0.25, cd: 6 }],
      Trickster: [{ n: 'Jinx', k: 'weaken', turns: 2, one: true, cd: 3 }, { n: 'Mirror Veil', k: 'veil', cd: 4 }, { n: 'Chaos', k: 'aoe', m: 1.0, stCh: 0.8, mp: 15, cd: 5 }],
      Legend: [{ n: 'Ancient Roar', k: 'aoe', m: 1.2, cd: 3 }, { n: 'Sovereign Breath', k: 'aoe', m: 1.8, stCh: 0.5, cd: 5 }, { n: 'Ascension', k: 'domain', turns: 2, cd: 7 }]
    };
    // v7.5: five more abilities per role, learned at Lv 70, 100, 140, 180 and 220. Each one hits harder or does more than the one before.
    var LATE = {
      Striker: [{ n: 'Rending Rush', k: 'hit', m: 2.6, stun: 0.2, cd: 3 }, { n: 'Hundred Claws', k: 'multi', m: 0.75, hits: 5, cd: 4 }, { n: 'Apex Hunt', k: 'finish', m: 4.5, cd: 5 }, { n: 'Storm of Fangs', k: 'multi', m: 0.9, hits: 6, cd: 5 }, { n: 'Endless Hunt', k: 'hit', m: 4.2, crit: true, cd: 5 }],
      Assassin: [{ n: 'Shadow Mark', k: 'hit', m: 2.6, crit: true, st: 'poison', cd: 4 }, { n: 'Thousand Cuts', k: 'multi', m: 0.7, hits: 6, cd: 4 }, { n: 'Silent End', k: 'finish', m: 5.5, cd: 5 }, { n: 'Night Bloom', k: 'aoe', m: 1.6, stCh: 0.6, cd: 5 }, { n: 'Last Whisper', k: 'finish', m: 7, cd: 6 }],
      Caster: [{ n: 'Arcane Rain', k: 'aoe', m: 1.3, stCh: 0.7, cd: 4 }, { n: 'Grand Hex', k: 'weaken', turns: 3, cd: 5 }, { n: 'Starfall', k: 'aoe', m: 2.0, cd: 6 }, { n: 'Mana Tide', k: 'aoe', m: 1.6, mp: 20, cd: 5 }, { n: 'Worldbreak', k: 'aoe', m: 2.6, stCh: 0.8, cd: 7 }],
      Tank: [{ n: 'Iron Wall', k: 'shield', v: 40, cd: 5 }, { n: 'Challenge', k: 'provoke', turns: 3, cd: 5 }, { n: 'Fortress', k: 'shield', v: 50, cleanse: true, cd: 6 }, { n: 'Crushing Guard', k: 'aoe', m: 1.2, stun: 0.35, cd: 5 }, { n: 'Unbreakable', k: 'shield', v: 65, cleanse: true, cd: 7 }],
      Guardian: [{ n: 'Iron Wall', k: 'shield', v: 45, cd: 5 }, { n: 'Challenge', k: 'provoke', turns: 3, cd: 5 }, { n: 'Fortress', k: 'shield', v: 55, cleanse: true, cd: 6 }, { n: 'Warden Strike', k: 'hit', m: 2.8, stun: 0.4, cd: 4 }, { n: 'Unbreakable', k: 'shield', v: 70, cleanse: true, cd: 7 }],
      Healer: [{ n: 'Greater Mend', k: 'heal', v: 40, cd: 4 }, { n: 'Sanctuary', k: 'heal', v: 25, cleanse: true, mp: 15, cd: 4 }, { n: 'Radiant Bloom', k: 'heal', v: 55, cleanse: true, cd: 6 }, { n: 'Holy Ward', k: 'shield', v: 40, cleanse: true, cd: 5 }, { n: 'Miracle', k: 'heal', v: 80, mp: 40, cleanse: true, cd: 8 }],
      Brawler: [{ n: 'Ground Pound', k: 'aoe', m: 1.4, stun: 0.3, cd: 4 }, { n: 'Haymaker', k: 'hit', m: 3.2, stun: 0.4, cd: 4 }, { n: 'Avalanche', k: 'multi', m: 1.0, hits: 4, cd: 5 }, { n: 'Titan Slam', k: 'aoe', m: 1.9, stun: 0.35, cd: 6 }, { n: 'Cataclysm Fist', k: 'hit', m: 5, stun: 0.5, cd: 6 }],
      Trickster: [{ n: 'Smoke Veil', k: 'veil', cd: 4 }, { n: 'Grand Jinx', k: 'weaken', turns: 3, cd: 5 }, { n: 'Pandemonium', k: 'aoe', m: 1.5, stCh: 0.9, mp: 20, cd: 5 }, { n: 'Hex Storm', k: 'aoe', m: 2.0, stCh: 1, cd: 6 }, { n: 'Reality Twist', k: 'weaken', turns: 4, cd: 6 }],
      Legend: [{ n: 'Primal Storm', k: 'aoe', m: 2.2, stCh: 0.6, cd: 4 }, { n: 'Sovereign Will', k: 'domain', turns: 3, cd: 7 }, { n: 'Eclipse Breath', k: 'aoe', m: 2.6, cd: 5 }, { n: 'Mythic Wrath', k: 'hit', m: 5, crit: true, cd: 5 }, { n: 'Genesis', k: 'aoe', m: 3.2, stCh: 0.8, cd: 7 }]
    };
    Object.keys(LATE).forEach(function (r) { if (LADDER[r]) LADDER[r] = LADDER[r].concat(LATE[r]); });
    LADDER.Legendary = LADDER.Dragon = LADDER.Legend;
    // v4.7: each zodiac spirit has its own three abilities.
    var ZODIAC_LADDER = {
      ariox: [{ n: 'Starfire Charge', k: 'hit', m: 3.2, cd: 3 }, { n: 'Spark of Creation', k: 'aoe', m: 1.6, stCh: 0.8, cd: 4 }, { n: 'First Flame', k: 'domain', turns: 2, cd: 6 }],
      taurok: [{ n: 'Meteor Hide', k: 'shield', v: 30, cd: 3 }, { n: 'Stampede', k: 'aoe', m: 1.5, stun: 0.35, cd: 4 }, { n: 'Unmoving Sky', k: 'provoke', turns: 3, cd: 6 }],
      gemmira: [{ n: 'Twin Mend', k: 'heal', v: 25, cleanse: true, cd: 3 }, { n: 'Mirror Strike', k: 'multi', m: 1.1, hits: 4, cd: 4 }, { n: 'Dawn and Dusk', k: 'heal', v: 45, mp: 30, cd: 6 }],
      cancrys: [{ n: 'Moonshell', k: 'shield', v: 35, cleanse: true, cd: 3 }, { n: 'Silver Tide', k: 'aoe', m: 1.4, stCh: 0.9, cd: 4 }, { n: 'Pincer Lock', k: 'weaken', turns: 3, cd: 5 }],
      leonar: [{ n: 'Crown Roar', k: 'weaken', turns: 2, cd: 3 }, { n: 'Solar Pounce', k: 'hit', m: 3.0, crit: true, cd: 4 }, { n: 'Blazing Crown', k: 'aoe', m: 2.2, stCh: 0.7, cd: 6 }],
      virenne: [{ n: 'Golden Harvest', k: 'heal', v: 30, mp: 15, cd: 3 }, { n: 'Thorn Field', k: 'aoe', m: 1.4, stCh: 0.7, cd: 4 }, { n: 'Rebirth of Spring', k: 'heal', v: 50, cleanse: true, cd: 6 }],
      librael: [{ n: 'Weighing', k: 'weaken', turns: 3, cd: 3 }, { n: 'Judgment', k: 'finish', m: 5, cd: 4 }, { n: 'Perfect Balance', k: 'domain', turns: 2, cd: 6 }],
      scorvex: [{ n: 'Void Sting', k: 'hit', m: 2.4, st: 'poison', crit: true, cd: 3 }, { n: 'Black Star Swarm', k: 'aoe', m: 1.5, stCh: 0.9, cd: 4 }, { n: 'Final Sting', k: 'finish', m: 6, cd: 5 }],
      sagitta: [{ n: 'Comet Volley', k: 'multi', m: 0.9, hits: 5, cd: 3 }, { n: 'Thunder Shot', k: 'hit', m: 3.4, crit: true, cd: 4 }, { n: 'Star Bow Rain', k: 'aoe', m: 2.0, stCh: 0.6, cd: 6 }],
      capricel: [{ n: 'Winter Horn', k: 'hit', m: 2.4, stun: 0.5, cd: 3 }, { n: 'Glacier Wall', k: 'shield', v: 35, cd: 4 }, { n: 'Winter Stars', k: 'aoe', m: 1.8, stun: 0.4, cd: 6 }],
      aquarion: [{ n: 'Sky River', k: 'aoe', m: 1.4, stCh: 0.8, cd: 3 }, { n: 'Rain of Calm', k: 'heal', v: 20, mp: 25, cd: 4 }, { n: 'Storm Pour', k: 'aoe', m: 2.2, cd: 6 }],
      piscera: [{ n: 'Current Rush', k: 'multi', m: 1.0, hits: 4, cd: 3 }, { n: 'Moon Pool', k: 'heal', v: 30, cleanse: true, cd: 4 }, { n: 'Endless Current', k: 'aoe', m: 2.0, stCh: 0.7, cd: 6 }]
    };
    var DESC = {
      hit: function (x) { return 'A heavy strike for ' + x.m + 'x damage' + (x.crit ? ' that always crits' : '') + (x.st ? ' and inflicts poison' : '') + (x.stun ? ', with a ' + Math.round(x.stun * 100) + '% chance to stun' : '') + '.'; },
      multi: function (x) { return x.hits + ' quick hits for ' + x.m + 'x each.'; },
      finish: function (x) { return 'Goes for the weakest enemy: ' + x.m + 'x damage when it is below 35% HP, half that otherwise.'; },
      aoe: function (x) { return 'Hits every enemy for ' + x.m + 'x' + (x.stCh ? ', likely leaving its element\'s mark' : '') + (x.stun ? ', with a ' + Math.round(x.stun * 100) + '% chance to stun each' : '') + (x.mp ? ', and gives you ' + x.mp + ' MP' : '') + '.'; },
      weaken: function (x) { return (x.one ? 'One enemy' : 'Every enemy') + ' deals 30% less damage for ' + x.turns + ' turns.'; },
      shield: function (x) { return 'Shields you for ' + x.v + '% of your max HP' + (x.cleanse ? ' and clears a status' : '') + '.'; },
      provoke: function (x) { return 'Draws every attack to itself for ' + x.turns + ' turns.'; },
      heal: function (x) { return 'Heals you for ' + x.v + '% of your max HP' + (x.cleanse ? ' and clears a status' : '') + (x.mp ? ', and restores ' + x.mp + ' MP' : '') + '.'; },
      veil: function () { return 'Hides you: the next attack on you misses.'; },
      domain: function (x) { return 'You and your Mythos deal 50% more damage for ' + x.turns + ' turns.'; }
    };
    function ladderOf(id) { var d = E.allyDef(id), base = LADDER[d.role] || LADDER.Striker; return ZODIAC_LADDER[id] ? ZODIAC_LADDER[id].concat(base.slice(3)) : base; }
    function abilitiesOf(id, lvl) {
      var d = E.allyDef(id), w = ZODIAC_LADDER[id] ? '' : (EL_WORD[d.el] || '');
      return ladderOf(id).map(function (x, i) {
        return { i: i, at: LEARN[i], name: (w ? w + ' ' : '') + x.n, k: x.k, x: x, cd: x.cd, learned: (lvl || 0) >= LEARN[i], desc: DESC[x.k](x) };
      });
    }

    // Uses one ready ability in place of a normal attack, when it helps. Returns true if it acted.
    hooks.allyAbility = function (s, b, a, foes, fx, msgs, strike, mult) {
      a.cd = a.cd || {};
      var d = b.d, list = abilitiesOf(a.id, a.lvl).filter(function (ab) { return ab.learned && !(a.cd[ab.i] > 0); });
      Object.keys(a.cd).forEach(function (k) { if (a.cd[k] > 0) a.cd[k] -= 1; });
      if (!list.length || !foes.length) return false;
      var ordered = b.orders && b.orders[a.id] !== undefined ? list.filter(function (ab) { return ab.i === b.orders[a.id]; })[0] : null;
      if (b.orders) delete b.orders[a.id];
      var hpF = b.hp / d.maxHp, sts = E.playerStatuses(b).length, many = foes.length > 1;
      var weakest = foes.slice().sort(function (x, y) { return x.hp / x.maxHp - y.hp / y.maxHp; })[0];
      var heavy = foes.some(function (e) { return e.intent === 'heavy' || e.boss; });
      var useful = list.filter(function (ab) {
        var x = ab.x;
        if (x.k === 'heal') return hpF < 0.65 || (x.cleanse && sts);
        if (x.k === 'shield') return hpF < 0.75 || heavy;
        if (x.k === 'provoke') return hpF < 0.6 || heavy;
        if (x.k === 'veil') return heavy && !b.buffs.dodge;
        if (x.k === 'weaken') return heavy || many;
        if (x.k === 'domain') return b.buffs.domain <= 0 && (many || heavy);
        if (x.k === 'aoe') return many || foes[0].boss;
        if (x.k === 'finish') return weakest.hp / weakest.maxHp < 0.35;
        return true;
      });
      if (ordered) useful = [ordered];
      else if (b.noAutoAbilities) return false;
      if (!useful.length) return false;
      var ab = useful[useful.length - 1], x = ab.x; // the strongest useful one
      a.cd[ab.i] = x.cd;
      var src = 'A' + b.allies.indexOf(a), tag = a.name + ' uses ' + ab.name + '!';
      fx({ k: 'cast', src: src, name: ab.name, skill: 'sp-' + x.k, color: a.color, mp: b.mp });
      if (x.k === 'hit' || x.k === 'finish') {
        var t = x.k === 'finish' ? weakest : (foes.filter(function (e) { return e.boss; })[0] || foes[0]);
        var m = x.k === 'finish' ? (t.hp / t.maxHp < 0.35 ? x.m : x.m / 2) : x.m;
        var keepCrit = a.crit; if (x.crit) a.crit = 100;
        var r = strike(a, t, a.atk * m * mult); a.crit = keepCrit;
        if (x.st === 'poison' && t.hp > 0) { t.poison = 4; t.poisonDmg = Math.max(1, Math.round(a.atk * 0.3)); t.poisonBy = a.id; }
        var stn = x.stun && t.hp > 0 && rng() < x.stun; if (stn) t.stun = 1;
        fx({ k: 'atk', src: src, tgt: 'E' + b.enemies.indexOf(t), dmg: r.dm, crit: r.cr, hp: t.hp, kind: a.id, form: a.form, eff: r.eff, st: r.st, el: a.el });
        msgs.push(tag + ' ' + t.name + ' takes ' + r.dm + (r.cr ? ' (CRITICAL)' : '') + '.' + (stn ? ' ' + t.name + ' is stunned!' : ''));
      } else if (x.k === 'multi') {
        for (var h = 0; h < x.hits; h++) {
          var al = I.living(b.enemies); if (!al.length) break;
          var tt = al[Math.floor(rng() * al.length)], rr = strike(a, tt, a.atk * x.m * mult);
          fx({ k: 'atk', src: src, tgt: 'E' + b.enemies.indexOf(tt), dmg: rr.dm, crit: rr.cr, hp: tt.hp, kind: a.id, form: a.form, eff: rr.eff, st: rr.st, el: a.el });
        }
        msgs.push(tag + ' ' + x.hits + ' hits land.');
      } else if (x.k === 'aoe') {
        var hitsA = [], keep = a.stCh; if (x.stCh) a.stCh = x.stCh;
        foes.forEach(function (e) {
          var r2 = strike(a, e, a.atk * x.m * mult);
          if (x.stun && e.hp > 0 && rng() < x.stun) e.stun = 1;
          hitsA.push({ tgt: 'E' + b.enemies.indexOf(e), dmg: r2.dm, hp: e.hp, crit: r2.cr, eff: r2.eff, st: r2.st });
        });
        a.stCh = keep;
        if (x.mp) b.mp = Math.min(d.maxMp, b.mp + x.mp);
        fx({ k: 'aoe', src: src, hits: hitsA, kind: a.el || 'fire', form: a.form });
        msgs.push(tag + ' It hits every enemy.' + (x.mp ? ' You gain ' + x.mp + ' MP.' : ''));
      } else if (x.k === 'weaken') {
        (x.one ? [heavy ? foes.filter(function (e) { return e.intent === 'heavy' || e.boss; })[0] || foes[0] : foes[0]] : foes).forEach(function (e) { e.weak = Math.max(e.weak || 0, x.turns + 1); });
        fx({ k: 'buff', tgt: 'E', kind: 'dread' });
        msgs.push(tag + ' The enemies weaken.');
      } else if (x.k === 'shield') {
        b.shield = (b.shield || 0) + Math.round(d.maxHp * x.v / 100);
        var cu = x.cleanse && sts ? E.playerStatuses(b)[0] : null; if (cu) b.st[cu] = 0;
        fx({ k: 'buff', tgt: 'P', kind: 'guard', mp: b.mp });
        msgs.push(tag + ' A barrier covers you.' + (cu ? ' It also clears your ' + E.STATUS[cu].name + '.' : ''));
      } else if (x.k === 'provoke') {
        a.provoke = x.turns + 1; a.tauntBase = a.tauntBase === undefined ? a.taunt : a.tauntBase; a.taunt = 1;
        fx({ k: 'buff', tgt: src, kind: 'guard' });
        msgs.push(tag + ' Every enemy turns on it.');
      } else if (x.k === 'heal') {
        var amt = Math.min(d.maxHp - b.hp, Math.round(d.maxHp * x.v / 100)); b.hp += amt;
        var cu2 = x.cleanse && sts ? E.playerStatuses(b)[0] : null; if (cu2) b.st[cu2] = 0;
        if (x.mp) b.mp = Math.min(d.maxMp, b.mp + x.mp);
        fx({ k: 'heal', tgt: 'P', amt: amt, hp: b.hp, mp: b.mp, src: src });
        msgs.push(tag + ' You recover ' + amt + ' HP.' + (cu2 ? ' Your ' + E.STATUS[cu2].name + ' clears.' : ''));
      } else if (x.k === 'veil') {
        b.buffs.dodge = true;
        fx({ k: 'buff', tgt: 'P', kind: 'step' });
        msgs.push(tag + ' The next attack on you will miss.');
      } else if (x.k === 'domain') {
        b.buffs.domain = Math.max(b.buffs.domain || 0, x.turns + 1);
        fx({ k: 'buff', tgt: 'P', kind: 'domain' });
        msgs.push(tag + ' Power floods your side of the field.');
      }
      return true;
    };
    hooks.orderOk = function (b, a, i) {
      var ab = abilitiesOf(a.id, a.lvl)[i];
      return !!(ab && ab.learned && !((a.cd || {})[i] > 0));
    };
    // provoke wears off
    hooks.allyTick = function (a) { if (a.provoke > 0) { a.provoke -= 1; if (!a.provoke && a.tauntBase !== undefined) a.taunt = a.tauntBase; } };

    // ---------- field abilities on the world map ----------
    var FIELD_LVL = 10;
    var FIELD = {
      frost: { id: 'icepath', name: 'Ice Path', passive: true, desc: 'Freeze the water as you walk. You can cross rivers and the sea.' },
      shadow: { id: 'shadewalk', name: 'Shade Walk', passive: true, desc: 'Slip through stone. You can walk across mountains.' },
      light: { id: 'ward', name: 'Warding Glow', uses: 3, desc: 'No wild fights for your next 40 steps.' },
      fire: { id: 'lure', name: 'Ember Lure', uses: 3, desc: 'Draws wild Mythos to you: your next 12 steps meet far more of them.' },
      storm: { id: 'skyride', name: 'Skyrider', uses: 5, desc: 'Fly to any Gate you have found on the map (towns you have visited are free to travel to).' },
      water: { id: 'spring', name: 'Healing Spring', uses: 2, desc: 'Inside a Gate run, heal to full HP and MP between rooms.' },
      earth: { id: 'sense', name: 'Treasure Sense', uses: 3, desc: 'Feel the ground for treasure: shows the nearest unopened chest on the map today.' }
    };
    function fieldTeacher(s, el) {
      var best = null;
      E.ALLIES.forEach(function (a) { var o = s.allies[a.id]; if (o && a.el === el && o.lvl >= FIELD_LVL && (!best || o.lvl > s.allies[best.id].lvl)) best = a; });
      return best;
    }
    function fieldAbilities(s) {
      var w = E.worldEnsure(s), dk = I.dayKey();
      if (!w.fu || w.fu.day !== dk) w.fu = { day: dk };
      return Object.keys(FIELD).map(function (el) {
        var f = FIELD[el], t = fieldTeacher(s, el);
        return { el: el, id: f.id, name: f.name, desc: f.desc, passive: !!f.passive, uses: f.uses || 0, left: f.uses ? f.uses - (w.fu[f.id] || 0) : 0, teacher: t ? t.id : null, learned: !!t };
      });
    }
    function hasField(s, id) { return fieldAbilities(s).some(function (f) { return f.id === id && f.learned; }); }
    function useField(s, id, arg) {
      var f = fieldAbilities(s).filter(function (x) { return x.id === id; })[0], w = s.world;
      if (!f || !f.learned) return { error: 'No Mythos of yours knows that yet. A ' + (f ? E.ELEMENTS[f.el].name : '') + ' Mythos learns it at Lv ' + FIELD_LVL + '.' };
      if (f.passive) return { error: f.name + ' is always on.' };
      if (f.left <= 0) return { error: 'Used up for today.' };
      if (id === 'ward') { w.calm = Math.max(w.calm || 0, 40); w.lure = 0; }
      else if (id === 'lure') { w.lure = 12; w.calm = 0; }
      else if (id === 'spring') {
        if (!s.dungeon) return { error: 'Use it inside a Gate run, between rooms.' };
        var dd = I.derived(s); if (s.dungeon.hp >= dd.maxHp && s.dungeon.mp >= dd.maxMp) return { error: 'You are already at full strength.' };
        s.dungeon.hp = dd.maxHp; s.dungeon.mp = dd.maxMp;
      }
      else if (id === 'sense') {
        var near = E.nearestChest ? E.nearestChest(s) : null;
        if (!near) return { error: 'Every chest is already open today.' };
        w.sensed = w.sensed || {}; w.sensed[near.id] = I.dayKey();
        var out = { ok: true, name: f.name, teacher: f.teacher, chest: near };
        w.fu[id] = (w.fu[id] || 0) + 1; I.tally(s, 'fieldUses');
        return out;
      }
      else if (id === 'skyride') {
        // v7.0: fly to a Gate you have seen on the big map
        var xy = String(arg).split(','), gm = null;
        if (xy.length === 2) { var mk = E.worldMark(+xy[0], +xy[1]); if (mk && mk.kind === 'gate') gm = { x: +xy[0], y: +xy[1] }; } // v7.1: open Gates and Rifts by place
        else gm = E.WORLD.marks.filter(function (m) { return m.kind === 'gate' && String(m.gate) === String(arg) && !m.hidden; })[0];
        if (!gm || !(E.worldSeenAt && E.worldSeenAt(s, gm.x, gm.y))) return { error: 'You can only fly to Gates you have found.' };
        w.x = gm.x; w.y = gm.y; s.tw = null;
      }
      w.fu[id] = (w.fu[id] || 0) + 1;
      I.tally(s, 'fieldUses');
      return { ok: true, name: f.name, teacher: f.teacher };
    }

    E.SPIRIT_LEARN = LEARN; E.FIELD_LVL = FIELD_LVL; E.FIELD = FIELD;
    E.spiritAbilities = abilitiesOf; E.fieldAbilities = fieldAbilities; E.hasField = hasField; E.useField = useField;
    return E;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = install;
  else install(root.Engine);
})(typeof window !== 'undefined' ? window : this);
