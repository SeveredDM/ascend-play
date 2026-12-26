/* Ascend v4.3: habit history (for the stats page), the weekly boss and friend duels.
   Installs on the engine like world.js: require('extras.js')(Engine) in Node, root.Engine in the app. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(this, function (E) {
  var I = E._i, hooks = E.hooks;

  // ---------- habit history: one small record per game day ----------
  function hist(s) { if (!s.hist || typeof s.hist !== 'object') s.hist = {}; return s.hist; }
  /** Records today's quest progress. Called on every save, so the last state of each day stays. */
  function markDay(s, day) {
    day = day || E.dayKey();
    var h = hist(s), todays = E.todaysQuests(s, day);
    var rec = todays.filter(function (q) { return q.type !== 'once'; });
    var done = todays.filter(function (q) { return E.isDoneToday(q, day); }).length;
    var recDone = rec.filter(function (q) { return q.lastDone === day; }).length;
    h[day] = { d: done, t: todays.length, r: rec.length, rd: recDone, c: rec.length > 0 && recDone === rec.length ? 1 : 0, st: E.stepsToday(s) || 0 };
    if (!s.histStart) s.histStart = day;
    var keys = Object.keys(h).sort();
    if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(function (k) { delete h[k]; });
    return h[day];
  }
  function weekStart(day) { var p = day.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); var dow = (d.getDay() + 6) % 7; return E.addDays(day, -dow); } // Monday
  /** Was every daily quest done on this day? The streak run proves it for days the history missed. */
  function dayCleared(s, day) {
    var h = hist(s)[day];
    if (h && h.c) return true;
    var p = s.player;
    if (p.streak > 0 && s.bonusDay) {
      var first = E.addDays(s.bonusDay, -(p.streak - 1));
      if (day >= first && day <= s.bonusDay) return true;
    }
    // days before this feature existed count, so the first week is fair
    if (s.wbStart && day < s.wbStart && day >= weekStart(s.wbStart)) return true;
    return false;
  }
  /** Weekly stats for the last n weeks, oldest first. */
  function weeks(s, n) {
    n = n || 8;
    var today = E.dayKey(), out = [], h = hist(s);
    var ws = weekStart(today);
    for (var w = n - 1; w >= 0; w--) {
      var start = E.addDays(ws, -7 * w), o = { start: start, quests: 0, clears: 0, steps: 0, stepDays: 0, days: 0 };
      for (var i = 0; i < 7; i++) {
        var d = E.addDays(start, i); if (d > today) break;
        var r = h[d]; o.days++;
        if (r) { o.quests += r.d; if (r.c) o.clears++; if (r.st) { o.steps += r.st; o.stepDays++; } }
      }
      out.push(o);
    }
    return out;
  }

  // ---------- weekly boss ----------
  var BOSSES = [
    { name: 'The Seven-Day Tyrant', line: 'It feeds on unfinished days. You left it nothing to eat.' },
    { name: 'Grimweek Colossus', line: 'A giant of stone and broken promises rises to test you.' },
    { name: 'Lord of Unfinished Things', line: 'Every chore you ever skipped forms its armor. Not this week.' },
    { name: 'The Procrastination Wyrm', line: 'It coils around tomorrow. You chose today.' },
    { name: 'Dawnless Juggernaut', line: 'It marches only for hunters who kept their word all week.' },
    { name: 'Hydra of Habits', line: 'Cut one head, two return. Good thing you came prepared.' }
  ];
  function weekNo(ws) { var p = ws.split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / (7 * 86400000)); }
  /** This week's progress, and whether a boss is waiting (earned by a full week, fought by the end of the next). */
  function weeklyBoss(s) {
    if (!s.wbStart) s.wbStart = E.dayKey();
    var today = E.dayKey(), ws = weekStart(today), last = E.addDays(ws, -7);
    var days = [];
    for (var i = 0; i < 7; i++) { var d = E.addDays(ws, i); days.push({ day: d, future: d > today, today: d === today, ok: d <= today && dayCleared(s, d) }); }
    var lastWeekFull = true;
    for (var j = 0; j < 7; j++) if (!dayCleared(s, E.addDays(last, j))) { lastWeekFull = false; break; }
    var beat = s.wbBeat || {};
    var thisFull = days.every(function (x) { return x.ok; });
    var earnedWeek = thisFull ? ws : lastWeekFull ? last : null;
    var avail = earnedWeek && !beat[earnedWeek] ? earnedWeek : null;
    var B = BOSSES[weekNo(avail || ws) % BOSSES.length];
    return { days: days, cleared: days.filter(function (x) { return x.ok; }).length, available: !!avail, week: avail, name: B.name, line: B.line,
      beatThisWeek: !!(beat[ws]), endsAt: E.addDays(ws, avail === last ? 7 : 14) };
  }
  function startWeeklyBoss(s) {
    var wb = weeklyBoss(s); if (!wb.available) return { error: 'Clear every daily quest all week to call the weekly boss.' };
    var L = I.plv(s), gi = 0;
    E.GATES.forEach(function (g, i) { if (!g.region && L >= g.rec) gi = i; });
    var el = E.EL_KEYS[weekNo(wb.week) % E.EL_KEYS.length];
    var e = I.enemyUnit(wb.name, L + 4, true, 'b' + gi, el);
    // v7.7: the weekly boss is an Alpha of a strong line of the week's element; it keeps its title, its kind shows beside it
    var wid = E.weeklyFoe ? E.weeklyFoe(el) : null;
    if (wid) { var wf = E.foeFormAt ? Math.max(1, E.foeFormAt(L + 4)) : 2; e.sprite = 'sp:' + wid + ':' + wf; e.spirit = wid; e.alpha = true; e.mythFoe = true; e.name = wb.name; e.alphaOf = E.foeFormName ? E.foeFormName(wid, wf) : undefined; }
    var WT = I.BOSS_TUNE.weekly; e.hp = e.maxHp = Math.round(e.maxHp * (WT.hp0 + L * WT.hpL)); e.atk *= WT.atk0 + L * WT.atkL; e.def *= 1.25; e.elite = true;
    var b = I.newBattle(s, I.derived(s), { gate: gi, waves: 1, enemies: [e], title: 'Weekly Boss: ' + wb.name });
    b.weekly = wb.week;
    b.log.unshift(wb.line);
    return { battle: b };
  }
  hooks.finishWeekly = function (s, b) {
    var L = I.plv(s), p = s.player, ev = [];
    s.wbBeat = s.wbBeat || {}; s.wbBeat[b.weekly] = 1;
    var it = I.makeItem(s, I.lootTier(L), 'legendary'), kept = I.addItem(s, it);
    var r = { cr: 200 + L * 12, xp: 150 + L * 10, shards: 10, potion: 2, item: kept ? it : null, bagFull: !kept, events: ev, spirits: I.finishAllies(s, b), weekly: true };
    p.crystals += r.cr; p.shards = (p.shards || 0) + r.shards; p.potions += r.potion; I.gainXp(s, r.xp, ev);
    I.tally(s, 'weeklyBoss');
    if ((s.titles || []).indexOf('Habit Slayer') < 0) { s.titles = s.titles || []; s.titles.push('Habit Slayer'); r.title = 'Habit Slayer'; }
    I.logMsg(s, 'Beat the weekly boss ' + b.title.replace('Weekly Boss: ', '') + '.');
    return r;
  };

  // ---------- friend duels: a short code holds your hero and party; nothing else is shared ----------
  function b64e(str) { try { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; } }
  function b64d(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '=';
    try { return decodeURIComponent(escape(atob(str))); } catch (e) { return ''; }
  }
  function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return (h % 46656).toString(36); }
  function duelId(s) { if (!s.duelId) s.duelId = Math.floor(I.rng() * 2176782336).toString(36); return s.duelId; }
  function duelCode(s, portrait) {
    var p = s.player, d = I.derived(s), party = (E.ensureParty(s).ids || []).filter(function (id) { return s.allies[id]; }).slice(0, E.partySlots(s));
    var o = { v: 1, i: duelId(s), n: String(p.name || 'Hunter').slice(0, 24), l: p.level, p: portrait || 'original', c: E.className(s), e: d.wEl || '',
      h: Math.round(d.maxHp), a: Math.round(d.atk * 10) / 10, f: Math.round(d.def * 10) / 10, r: Math.round(d.crit),
      s: party.slice(0, 3).map(function (id) { var a = s.allies[id]; return [id, a.lvl, a.tier || 0, a.nick || '']; }) };
    var body = b64e(JSON.stringify(o));
    return 'ASCEND-DUEL.' + body + '.' + hash(body);
  }
  function readDuel(code) {
    var m = /ASCEND-DUEL\.([A-Za-z0-9_-]+)\.([a-z0-9]+)/.exec(String(code || ''));
    if (!m) return { error: 'That isn\u2019t a duel code. It starts with ASCEND-DUEL.' };
    if (hash(m[1]) !== m[2]) return { error: 'Part of that code is missing or changed. Copy it again.' };
    var o; try { o = JSON.parse(b64d(m[1])); } catch (e) { return { error: 'That code can\u2019t be read.' }; }
    if (!o || o.v !== 1 || !o.n) return { error: 'That code is from a newer Ascend.' };
    var num = function (x, lo, hi) { x = +x; return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : lo; };
    o.n = String(o.n).replace(/[<>\u0000-\u001f]/g, '').slice(0, 24); o.l = num(o.l, 1, 100); o.h = num(o.h, 50, 99999); o.a = num(o.a, 1, 9999); o.f = num(o.f, 0, 9999); o.r = num(o.r, 0, 70);
    o.s = (Array.isArray(o.s) ? o.s : []).filter(function (x) { return Array.isArray(x) && E.allyDef(x[0]); }).slice(0, 3)
      .map(function (x) { return [x[0], num(x[1], 1, E.MAX_ALLY_LVL), num(x[2], 0, 3), String(x[3] || '').replace(/[<>\u0000-\u001f]/g, '').slice(0, 18)]; });
    o.c = String(o.c || 'Hunter').slice(0, 30); o.p = String(o.p || 'original').replace(/[^a-z]/g, '').slice(0, 20); o.i = String(o.i || '').slice(0, 12);
    return { ok: true, friend: o };
  }
  var DUEL_REWARDS = 3;
  function duelState(s) { var t = E.dayKey(); if (!s.duels || s.duels.day !== t) s.duels = { day: t, paid: 0, rec: (s.duels && s.duels.rec) || {} }; return s.duels; }
  function startFriendDuel(s, code) {
    var r = readDuel(code); if (r.error) return r;
    var f = r.friend;
    if (f.i && f.i === s.duelId) return { error: 'That\u2019s your own code. Swap codes with a friend.' };
    var hero = I.enemyUnit(f.n, f.l, true, 'p:' + f.p, f.e || '');
    hero.hp = hero.maxHp = Math.round(f.h * 2.4); hero.atk = f.a * 0.85; hero.def = f.f; hero.crit = f.r; hero.friend = true;
    var foes = [hero];
    f.s.forEach(function (x) {
      var d = E.allyDef(x[0]), form = I.allyFormIdx(x[1]), F = E.allyForm(x[0], x[1]);
      var u = I.enemyUnit(x[3] || F.name, x[1], false, 'sp:' + x[0] + ':' + form, d.el);
      var tm = 1 + 0.2 * x[2]; u.hp = u.maxHp = Math.round(u.maxHp * 1.2 * d.hp * tm); u.atk *= d.atk * tm;
      foes.push(u);
    });
    var gi = 0; E.GATES.forEach(function (g, i) { if (!g.region && f.l >= g.rec) gi = i; });
    var b = I.newBattle(s, I.derived(s), { gate: gi, waves: 1, enemies: foes, title: 'Friend Duel: ' + f.n });
    b.friendDuel = { id: f.i || hash(f.n), name: f.n, lvl: f.l };
    b.log.unshift(f.n + ' (Lv ' + f.l + ' ' + f.c + ') steps into the arena.');
    return { battle: b, friend: f };
  }
  hooks.finishFriendDuel = function (s, b) {
    var st = duelState(s), L = I.plv(s), ev = [], fd = b.friendDuel;
    var rec = st.rec[fd.id] = st.rec[fd.id] || { name: fd.name, w: 0, l: 0 };
    rec.w += 1; rec.name = fd.name;
    var paid = st.paid < DUEL_REWARDS;
    var r = { cr: paid ? 40 + Math.max(L, fd.lvl) * 4 : 0, xp: paid ? 30 + Math.max(L, fd.lvl) * 3 : 0, potion: 0, events: ev, spirits: I.finishAllies(s, b), friendDuel: true, paid: paid };
    if (paid) { st.paid += 1; s.player.crystals += r.cr; I.gainXp(s, r.xp, ev); }
    I.tally(s, 'friendDuels');
    I.logMsg(s, 'Won a friend duel against ' + fd.name + '.');
    return r;
  };
  function friendDuelLost(s, b) {
    if (!b || !b.friendDuel || b.won) return;
    var st = duelState(s), fd = b.friendDuel, rec = st.rec[fd.id] = st.rec[fd.id] || { name: fd.name, w: 0, l: 0 };
    if (!b._counted) { rec.l += 1; b._counted = true; }
  }

  E.markDay = markDay; E.habitWeeks = weeks; E.weekStart = weekStart; E.dayCleared = dayCleared;
  E.weeklyBoss = weeklyBoss; E.startWeeklyBoss = startWeeklyBoss; E.WEEKLY_BOSSES = BOSSES;
  E.duelCode = duelCode; E.readDuel = readDuel; E.startFriendDuel = startFriendDuel; E.duelState = duelState; E.friendDuelLost = friendDuelLost; E.DUEL_REWARDS = DUEL_REWARDS;
  return E;
});
