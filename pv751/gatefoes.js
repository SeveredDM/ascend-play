/* Ascend v7.7: every creature you fight is a Mythos you can catch somewhere.
   Gate foes, Gate bosses, Rift and break packs, contracts, the tower, wild packs, the weekly boss and guild bounties
   all use real Mythos lines that fit the Gate's place, element and level. Gate keepers are Alphas: bigger, stronger,
   marked ALPHA, and they can't be sealed (the same line lives in the wild). The people who lead some Gates stay people. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else factory(root.Engine);
}(typeof self !== 'undefined' ? self : this, function (E) {
  if (!E || !E._i) return E;
  var I = E._i, hooks = E.hooks;
  // per Gate, by the order of E.GATES: two foe lines, the keeper (null = a person leads this Gate), and a warden line
  // for Rift Wardens, Hollow Wardens and the weekly boss.
  var GF = [
    { m: ['sparkmouse', 'zapsquirrel'], b: 'rumblebeetle', w: 'thunderyak' },      // 0 Hollow Burrow
    { m: ['hailimp', 'archer'], b: 'iceknight', w: 'frostgolem' },                  // 1 Sunken Barracks
    { m: ['lanternbug', 'lumenknight'], b: null, w: 'solarbull' },                  // 2 Glass Catacombs: the Pale Abbot
    { m: ['clayguard', 'ironbadger'], b: 'colossus', w: 'obsidianrhino' },          // 3 Ironroot Forge
    { m: ['graveghost', 'hexowl'], b: null, w: 'banshee' },                         // 4 Moonless Spire: Countess Vael
    { m: ['salamander', 'flarebat'], b: 'wyrm', w: 'scorchion' },                   // 5 Throne of Cinders
    { m: ['anglerlamp', 'inkcuttle'], b: null, w: 'trenchleviathan' },              // 6 Drowned Cathedral: the Tide Bishop
    { m: ['thunderhawk', 'stormram'], b: null, w: 'skyserpent' },                   // 7 Stormcrown Peaks: Storm Khan Arvos
    { m: ['solgolem', 'haloram'], b: null, w: 'heliodrake' },                       // 8 Hollow Sun Sanctum: Hierarch Cassia
    { m: ['voidjelly', 'dreadhound'], b: null, w: 'umbradrake' },                   // 9 The Abyssal Gate: the Hollow King
    { m: ['shellsnap', 'eelwhip'], b: 'krakenite', w: 'triton' },                   // 10 Coral Labyrinth
    { m: ['snowcrab', 'icepuffin'], b: 'frostgolem', w: 'glacierwhale' },           // 11 Saltglass Grotto
    { m: ['stormgull', 'voltfish'], b: 'tempestwyrm', w: 'thunderape' },            // 12 Thunderhead Cay
    { m: ['cinderkey', 'flamecrab'], b: null, w: 'solflare' },                      // 13 Emberkey Caldera: Admiral Ashmaw
    { m: ['mangrovewisp', 'drownedknight'], b: null, w: 'siren' },                  // 14 Wraith Mangroves: the Mangrove Widow
    { m: ['inkling', 'coraldrake'], b: 'trenchleviathan', w: 'krakenite' },         // 15 Leviathan's Rest
    { m: ['cherub', 'prismowl'], b: null, w: 'sunpriest' },                         // 16 Cloudstep Monastery: the Unbroken Abbot
    { m: ['boltgriffin', 'zephyrkit'], b: 'ionwolf', w: 'stormdrake' },             // 17 Galefang Cliffs
    { m: ['icicleimp', 'glacierowl'], b: null, w: 'frostgiant' },                   // 18 Frostspire Vault: the Frozen Jarl
    { m: ['cliffgolem', 'oreworm'], b: 'mountaingiant', w: 'quartzbear' },          // 19 Sunforge Crater
    { m: ['voidraven', 'eclipselynx'], b: 'nightmare', w: 'gargoyleshade' },        // 20 Starfall Ruins
    { m: ['windserpent', 'thunderhawk'], b: 'stormdrake', w: 'skyserpent' }         // 21 Throne of Storms
  ];
  // the hidden vault keeps its own keeper; its halls hold ordinary tide Mythos
  var VAULT = { m: ['pearlclam', 'lagoonsnail'], b: undefined, w: 'whirlsteed' };
  function gf(gi) { var g = E.GATES[gi]; if (!g) return null; if (g.secret || gi >= GF.length) return VAULT; return GF[gi]; }
  // which form a foe shows at a level: the same rule as wild Mythos
  function formAt(lv) { var A = E.EVOLVE_AT; return lv >= A[2] + 5 ? 2 : lv >= A[1] + 3 ? 1 : 0; }
  function formName(id, form) {
    var F = E.ALLY_FORMS[id], d = E.allyDef(id);
    for (var f = form; f >= 0; f--) if (F && F[f] && F[f].name) return F[f].name;
    return d ? d.name : id;
  }
  function ok(id) { var d = E.allyDef(id); return d && !d.legend && !d.secret && !d.god && !d.mythic ? d : null; }
  /** Turns a Gate foe into its Mythos. Returns null to leave the foe as it is (a person, or a foe that already is a Mythos). */
  function mythFoe(name, lvl, boss, sprite) {
    var m = /^m(\d+)_(\d+)$/.exec(sprite || ''), bm = /^b(\d+)$/.exec(sprite || ''), gi, row, id, alpha = false, nm;
    if (m) {
      gi = +m[1]; row = gf(gi); if (!row) return null;
      var g = E.GATES[gi], k = +m[2], base = (g.minions || [])[k] || '';
      id = row.m[k % row.m.length]; if (!ok(id)) return null;
      var F = formName(id, formAt(lvl));
      nm = base && name.indexOf(base) >= 0 ? name.replace(base, F) : F;
    } else if (bm) {
      gi = +bm[1]; row = gf(gi); if (!row) return null;
      var g2 = E.GATES[gi], warden = /Warden/.test(name) || name !== g2.boss && name.indexOf(g2.boss) < 0;
      if (!warden) { if (!row.b) return null; id = row.b; }
      else id = row.w;
      if (!ok(id)) return null;
      var F2 = formName(id, Math.max(1, formAt(lvl)));
      alpha = true;
      if (/Rift Warden/.test(name)) nm = 'Rift Warden ' + F2;
      else if (/Hollow Warden/.test(name)) nm = 'Hollow Warden ' + F2;
      else nm = warden ? 'Alpha ' + F2 : g2.boss; // a Gate keeper keeps its title; the Alpha mark and its kind show beside it
    } else return null;
    var form = alpha ? Math.max(1, formAt(lvl)) : formAt(lvl);
    return { id: id, form: form, name: nm, sprite: 'sp:' + id + ':' + form, alpha: alpha, kind: alpha ? formName(id, form) : null };
  }
  hooks.mythFoe = mythFoe;

  // guild bounties: a Mythos gone rogue near town, by the bounty's element
  var BOUNTY = { water: ['brinewolf', 'kelpstrider'], shadow: ['cryptspider', 'dreadhound'], fire: ['pyreboar', 'flamejackal'], storm: ['staticpanther', 'galekite'],
    frost: ['rimeboar', 'sleetfox'], earth: ['rootboar', 'terrapede'], light: ['radianttiger', 'auroradeer'] };
  function bountyFoe(el, seed) { var L = BOUNTY[el] || BOUNTY.storm, id = L[(seed >>> 0) % L.length]; return ok(id) ? id : null; }
  E.bountyFoe = bountyFoe;
  // weekly boss: an Alpha of a strong line of the week's element
  var WEEKLY = { water: 'whirlsteed', shadow: 'nightmaresteed', fire: 'pyreserpent', storm: 'cyclonemink', frost: 'glacierstag', earth: 'canyonroc', light: 'crystalunicorn' };
  E.weeklyFoe = function (el) { var id = WEEKLY[el] || WEEKLY.storm; return ok(id) ? id : null; };
  E.gateFoeLines = function (gi) { return gf(gi); };
  E.foeFormName = formName; E.foeFormAt = formAt;
  /** The name a Gate foe shows (its Mythos form, or the person's own name). */
  E.foeLabel = function (gi, k, lvl, boss) { var g = E.GATES[gi] || E.GATES[0], nm = boss ? g.boss : (g.minions || [])[k % (g.minions.length || 1)] || '', r = mythFoe(nm, lvl, !!boss, boss ? 'b' + gi : 'm' + gi + '_' + k); return r ? r.name : nm; };
  return E;
}));
