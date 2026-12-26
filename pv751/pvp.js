/* v6.1 Live PvP rules. Both phones build the same duel from the two fighters and a shared seed, each player picks
   their own move every turn, and both phones resolve the turn the same way and compare a fingerprint of the result.
   This file holds only the rules (no network); app.js carries the moves between phones. Original design for Ascend. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  var I = E._i;
  var PVP_V = 1, MAX_TURNS = 30, POTIONS = 2, TURN_SECS = 30;
  function num(x, lo, hi) { x = +x; return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : lo; }
  function txt(x, n) { return String(x == null ? '' : x).replace(/[<>\u0000-\u001f]/g, '').slice(0, n); }
  function el(x) { return E.ELEMENTS && E.ELEMENTS[x] ? x : ''; }
  // ---------- your fighter, as sent to the other phone ----------
  function snapshot(s) {
    var p = s.player, d = I.derived(s), sk = [];
    try { sk = (E.classActiveSkills(s) || []).concat(E.personalEffSkills ? E.personalEffSkills(s) : []); } catch (e) { }
    var party = (E.ensureParty(s).ids || []).filter(function (id) { return s.allies[id]; }).slice(0, 2);
    return {
      v: PVP_V, n: txt(p.name || 'Hunter', 24), l: p.level, c: txt(E.className ? E.className(s) : 'Hunter', 30), p: txt(p.portrait || 'original', 20),
      hp: Math.round(d.maxHp), mp: Math.round(d.maxMp), atk: Math.round(d.atk), mag: Math.round(d.mag), def: Math.round(d.def), crit: Math.round(d.crit), dodge: Math.round(d.dodge), el: d.wEl || '',
      sk: sk.slice(0, 6).map(function (x) { var e = x.eff || {}; return { id: txt(x.id, 24), n: txt(x.name, 30), mp: x.mp | 0, mult: e.mult || 0, hits: e.hits || 1, aoe: !!e.aoe, magic: !!e.magic, ls: e.lifesteal || 0,
        burn: e.burn || 0, stun: e.stun || 0, ig: !!e.ignoreDef, heal: e.heal || 0, atk: e.atk || 0, def: e.def || 0, crit: e.crit || 0, dodge: e.dodge || 0, aa: e.allyAtk || 0, turns: e.turns || 0 }; }),
      my: party.map(function (id) { var u = I.allyUnit(s, id), a = s.allies[id]; return { id: id, n: txt(a.nick || E.allyForm(id, a.lvl).name, 30), l: a.lvl, f: I.allyFormIdx(a.lvl), hp: Math.round(u.maxHp), atk: Math.round(u.atk), el: E.allyDef(id).el }; })
    };
  }
  /** Clamp whatever the other phone sent to sensible limits for its level, so a changed app can't send a giant. */
  function validate(o) {
    if (!o || o.v !== PVP_V) return { error: 'Your friend has a different version of Ascend. Both of you need the same update.' };
    var L = num(o.l, 1, 120);
    var f = { v: PVP_V, n: txt(o.n, 24) || 'Hunter', l: L, c: txt(o.c, 30), p: txt(o.p, 20).replace(/[^a-z]/g, '') || 'original',
      hp: num(o.hp, 50, 300 + L * 160), mp: num(o.mp, 10, 60 + L * 30), atk: num(o.atk, 1, 30 + L * 26), mag: num(o.mag, 0, 30 + L * 26), def: num(o.def, 0, 20 + L * 14),
      crit: num(o.crit, 0, 70), dodge: num(o.dodge, 0, 45), el: el(o.el) };
    f.sk = (Array.isArray(o.sk) ? o.sk : []).slice(0, 6).map(function (x) {
      return { id: txt(x.id, 24), n: txt(x.n, 30) || 'Skill', mp: num(x.mp, 0, 200), mult: num(x.mult, 0, 6), hits: Math.round(num(x.hits, 1, 6)), aoe: !!x.aoe, magic: !!x.magic, ls: num(x.ls, 0, 60),
        burn: num(x.burn, 0, 80), stun: num(x.stun, 0, 35), ig: !!x.ig, heal: num(x.heal, 0, 60), atk: num(x.atk, -50, 120), def: num(x.def, -50, 120), crit: num(x.crit, 0, 60), dodge: num(x.dodge, 0, 40), aa: num(x.aa, 0, 120), turns: Math.round(num(x.turns, 0, 5)) };
    });
    f.my = (Array.isArray(o.my) ? o.my : []).filter(function (x) { return x && E.allyDef(x.id); }).slice(0, 2).map(function (x) {
      var ml = num(x.l, 1, E.MAX_ALLY_LVL || 50); return { id: x.id, n: txt(x.n, 30) || E.allyDef(x.id).name, l: ml, f: Math.round(num(x.f, 0, 3)), hp: num(x.hp, 20, 400 + ml * 260), atk: num(x.atk, 1, 20 + ml * 40), el: E.allyDef(x.id).el };
    });
    return { ok: true, fighter: f };
  }
  // ---------- the duel ----------
  function rng32(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function side(f) {
    return { f: f, hp: f.hp, maxHp: f.hp, mp: f.mp, maxMp: f.mp, potions: POTIONS, buffs: [], burn: null, stun: 0, guard: false, lastStun: false,
      my: f.my.map(function (m) { return { id: m.id, n: m.n, el: m.el, f: m.f, l: m.l, hp: m.hp, maxHp: m.hp, atk: m.atk, def: Math.round(m.l * 1.5) }; }) };
  }
  function newDuel(a, b, seed) { return { seed: seed >>> 0, n: 0, turn: 1, sides: [side(a), side(b)], log: [], over: false, winner: -1, rs: seed >>> 0 }; }
  function buff(sd, k) { return sd.buffs.reduce(function (t, x) { return t + (x[k] || 0); }, 0); }
  function legal(D, who, a) {
    var sd = D.sides[who], op = D.sides[1 - who];
    if (!a || typeof a !== 'object') return false;
    if (a.k === 'guard') return true;
    if (a.k === 'potion') return sd.potions > 0 && sd.hp < sd.maxHp;
    var tgtOk = a.t === 'h' || (a.t === 0 || a.t === 1) && op.my[a.t] && op.my[a.t].hp > 0;
    if (a.k === 'attack') return !!tgtOk;
    if (a.k === 'skill') { var sk = sd.f.sk[a.i]; if (!sk || sd.mp < sk.mp) return false; return !!tgtOk || !(sk.mult > 0); }
    return false;
  }
  function elemMult(at, df) { return at && df && E.elemMult ? E.elemMult(at, df) : 1; }
  function heroHit(D, R, who, a, out) {
    var sd = D.sides[who], op = D.sides[1 - who], sk = a.k === 'skill' ? sd.f.sk[a.i] : null;
    var nm = sd.f.n;
    if (sk) {
      sd.mp -= sk.mp;
      if (sk.atk || sk.def || sk.crit || sk.dodge || sk.aa) { sd.buffs.push({ atk: sk.atk, def: sk.def, crit: sk.crit, dodge: sk.dodge, aa: sk.aa, turns: Math.max(1, sk.turns) + 1 }); }
      if (sk.heal) { var hv = Math.round(sd.maxHp * sk.heal / 100); sd.hp = Math.min(sd.maxHp, sd.hp + hv); out.push(nm + ' uses ' + sk.n + ' and heals ' + hv + '.'); }
      if (!(sk.mult > 0)) { if (!sk.heal) out.push(nm + ' uses ' + sk.n + '.'); return; }
    }
    var mult = sk ? sk.mult : 1, hits = sk ? sk.hits : 1, base = sk && sk.magic ? Math.max(sd.f.mag, sd.f.atk * 0.6) : sd.f.atk;
    base *= 1 + buff(sd, 'atk') / 100;
    var crit = Math.min(75, sd.f.crit + buff(sd, 'crit')), total = 0, targets = [a.t];
    if (sk && sk.aoe) { targets = ['h']; op.my.forEach(function (m, i) { if (m.hp > 0) targets.push(i); }); }
    targets.forEach(function (t) {
      var aoeM = sk && sk.aoe ? 0.75 : 1;
      for (var k = 0; k < hits; k++) {
        var isH = t === 'h', tgt = isH ? op : op.my[t]; if (!tgt || tgt.hp <= 0) continue;
        var dodge = isH ? Math.min(40, op.f.dodge + buff(op, 'dodge')) : 5;
        if (R() * 100 < dodge) { out.push((isH ? op.f.n : tgt.n) + ' dodges.'); continue; }
        var def = isH ? op.f.def * (1 + buff(op, 'def') / 100) : tgt.def;
        var c = R() * 100 < crit, dmg = base * mult * aoeM * (c ? 1.6 : 1) * elemMult(sd.f.el, isH ? op.f.el : tgt.el) * (0.92 + R() * 0.16);
        dmg = Math.max(1, Math.round(dmg - (sk && sk.ig ? 0 : def * 0.5)));
        if (isH && op.guard) dmg = Math.round(dmg * 0.5);
        tgt.hp = Math.max(0, tgt.hp - dmg); total += dmg;
        out.push(nm + (sk ? ' (' + sk.n + ')' : '') + ' hits ' + (isH ? op.f.n : tgt.n) + ' for ' + dmg + (c ? ', a critical hit' : '') + '.');
      }
      if (sk && sk.burn && t === 'h' && op.hp > 0) op.burn = { dmg: Math.max(1, Math.round(base * sk.burn / 100 * 0.35)), turns: 3 };
      if (sk && sk.stun && t === 'h' && op.hp > 0 && !op.lastStun && !op.stunNow && R() * 100 < sk.stun) { op.stun = 1; out.push(op.f.n + ' is stunned.'); }
    });
    if (sk && sk.ls && total) { var heal = Math.round(total * sk.ls / 100); sd.hp = Math.min(sd.maxHp, sd.hp + heal); }
  }
  function mythosHit(D, R, who, out) {
    var sd = D.sides[who], op = D.sides[1 - who], aa = buff(sd, 'aa');
    sd.my.forEach(function (m) {
      if (m.hp <= 0 || op.hp <= 0) return;
      var alive = op.my.map(function (x, i) { return x.hp > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      var t = alive.length && R() < 0.6 ? alive[Math.floor(R() * alive.length)] : 'h', isH = t === 'h', tgt = isH ? op : op.my[t];
      var dmg = m.atk * (1 + aa / 100) * elemMult(m.el, isH ? op.f.el : tgt.el) * (0.9 + R() * 0.2) - (isH ? op.f.def * 0.35 : tgt.def * 0.5);
      dmg = Math.max(1, Math.round(dmg)); if (isH && op.guard) dmg = Math.round(dmg * 0.5);
      tgt.hp = Math.max(0, tgt.hp - dmg);
      out.push(m.n + ' hits ' + (isH ? op.f.n : tgt.n) + ' for ' + dmg + '.');
    });
  }
  /** Resolve one turn from both players' moves. Moves that aren't allowed become Guard, the same on both phones. */
  function resolve(D, a0, a1) {
    if (D.over) return D;
    var R = rng32(D.rs ^ Math.imul(D.turn, 2654435761)), out = [], acts = [legal(D, 0, a0) ? a0 : { k: 'guard' }, legal(D, 1, a1) ? a1 : { k: 'guard' }];
    D.sides.forEach(function (sd) { sd.stunNow = !!sd.stun; sd.stun = 0; });
    D.sides.forEach(function (sd, i) { if (sd.stunNow) acts[i] = { k: 'stunned' }; });
    D.sides.forEach(function (sd, i) { sd.guard = acts[i].k === 'guard'; if (sd.guard) { sd.mp = Math.min(sd.maxMp, sd.mp + Math.round(sd.maxMp * 0.08)); out.push(sd.f.n + ' guards.'); } });
    D.sides.forEach(function (sd, i) { if (acts[i].k === 'potion') { sd.potions--; var h = Math.round(sd.maxHp * 0.35); sd.hp = Math.min(sd.maxHp, sd.hp + h); out.push(sd.f.n + ' drinks a potion (+' + h + ' HP).'); } });
    var sp = D.sides.map(function (sd) { return sd.f.dodge + buff(sd, 'dodge') + sd.f.l * 0.3 + R() * 10; }), order = sp[0] >= sp[1] ? [0, 1] : [1, 0];
    order.forEach(function (i) {
      var sd = D.sides[i], a = acts[i];
      if (sd.hp <= 0 || D.sides[1 - i].hp <= 0) return;
      if (sd.stunNow) { out.push(sd.f.n + ' is stunned and cannot move.'); return; }
      if (a.k === 'attack' || a.k === 'skill') heroHit(D, R, i, a, out);
    });
    order.forEach(function (i) { if (D.sides[i].hp > 0) mythosHit(D, R, i, out); });
    D.sides.forEach(function (sd) {
      if (sd.burn && sd.hp > 0) { sd.hp = Math.max(0, sd.hp - sd.burn.dmg); out.push(sd.f.n + ' takes ' + sd.burn.dmg + ' burn damage.'); if (--sd.burn.turns <= 0) sd.burn = null; }
      sd.lastStun = !!sd.stunNow;
      sd.buffs = sd.buffs.filter(function (b) { return --b.turns > 0; });
      sd.mp = Math.min(sd.maxMp, sd.mp + Math.round(sd.maxMp * 0.05));
    });
    D.log = out; D.turn++;
    var dead = D.sides.map(function (sd) { return sd.hp <= 0; });
    if (dead[0] || dead[1]) { D.over = true; D.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0; }
    else if (D.turn > MAX_TURNS) { D.over = true; var r0 = D.sides[0].hp / D.sides[0].maxHp, r1 = D.sides[1].hp / D.sides[1].maxHp; D.winner = Math.abs(r0 - r1) < 0.001 ? -1 : r0 > r1 ? 0 : 1; D.timeUp = true; }
    return D;
  }
  /** A short fingerprint of the duel, compared between phones after every turn. */
  function fingerprint(D) {
    var s = D.turn + '|' + D.sides.map(function (sd) { return [sd.hp, sd.mp, sd.potions, sd.stun ? 1 : 0, sd.my.map(function (m) { return m.hp; }).join(',')].join(':'); }).join('/');
    var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36);
  }
  function hashMove(a, salt) { var s = JSON.stringify(a) + '#' + salt, h = 5381; for (var i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  // ---------- rewards: same daily limit as friend duels ----------
  function reward(s, won, foeLvl) {
    var st = E.duelState ? E.duelState(s) : { paid: 0 }, L = E._i.plv(s), paid = won && st.paid < (E.DUEL_REWARDS || 3), ev = [];
    var r = { cr: 0, xp: 0, paid: paid, events: ev };
    if (paid) { st.paid++; r.cr = 50 + Math.max(L, foeLvl) * 5; r.xp = 40 + Math.max(L, foeLvl) * 4; s.player.crystals += r.cr; I.gainXp(s, r.xp, ev); }
    I.tally(s, won ? 'pvpWins' : 'pvpGames');
    if (won) I.tally(s, 'pvpGames');
    return r;
  }
  E.PVP = { V: PVP_V, MAX_TURNS: MAX_TURNS, POTIONS: POTIONS, TURN_SECS: TURN_SECS, snapshot: snapshot, validate: validate, newDuel: newDuel, legal: legal, resolve: resolve,
    fingerprint: fingerprint, hashMove: hashMove, reward: reward, buff: buff };
  return E;
});
